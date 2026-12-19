#!/usr/bin/env python3
"""Atualiza dados/reels.json com os Reels novos dos perfis dos ministérios no Instagram.

Roda no GitHub Actions (.github/workflows/youtube.yml), junto com a busca de vídeos do YouTube.
Usa a API oficial do Instagram com um token por perfil, guardado como "secret" do repositório
(os mesmos tokens de scripts/atualizar_novidades.py; o das Valiosas é opcional). Só a biblioteca
padrão; se o Pillow estiver instalado, reduz as capas.

Regras (a igreja manda no que aparece no site, como nas novidades):
- só entra Reel cuja legenda tenha a hashtag #site (mude HASHTAG para None para entrar todos);
- o título é a primeira linha da legenda (sem hashtags), o texto é o resto, em até 220 letras;
- a capa é baixada para assets/img/artes/reels/ (os links do Instagram expiram);
- o que já estava no arquivo fica (até MAXIMO por perfil): um Reel que sai da primeira página da
  API não some do site. O main.js mostra no alto da grade só os Reels que a página ainda não tem.
"""
import json, os, re, sys, urllib.parse, urllib.request
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from atualizar_novidades import API, baixar_json, limpar_legenda, renovar_token  # noqa: E402

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARQUIVO = os.path.join(RAIZ, "dados", "reels.json")
PASTA_CAPAS = os.path.join(RAIZ, "assets", "img", "artes", "reels")
HASHTAG = "#site"
MAXIMO = 8

# (nome do secret, perfil, renovar o token aqui?) -- Arca e Imersão são renovados pelas novidades
PERFIS = [
    ("IG_TOKEN_ARCA", "arcaibvs", False),
    ("IG_TOKEN_IMERSAO", "imersaoibvs", False),
    ("IG_TOKEN_VALIOSAS", "valiosasibvs", True),
]
CODIGO = re.compile(r"/(?:reel|reels|p)/([\w-]+)")


def buscar(token):
    campos = "id,caption,media_type,media_product_type,thumbnail_url,permalink,timestamp"
    url = API + "/me/media?" + urllib.parse.urlencode({"fields": campos, "limit": 30, "access_token": token})
    return baixar_json(url).get("data", [])


def salvar_capa(codigo, url):
    if not url:
        return ""
    os.makedirs(PASTA_CAPAS, exist_ok=True)
    destino = os.path.join(PASTA_CAPAS, codigo + ".jpg")
    if not os.path.exists(destino):
        with urllib.request.urlopen(url, timeout=60) as r:
            dados = r.read()
        try:
            from io import BytesIO
            from PIL import Image
            im = Image.open(BytesIO(dados)).convert("RGB")
            im.thumbnail((360, 640))
            im.save(destino, "JPEG", quality=76, optimize=True, progressive=True)
        except ImportError:
            with open(destino, "wb") as f:
                f.write(dados)
    return "assets/img/artes/reels/" + codigo + ".jpg"


def main():
    try:
        with open(ARQUIVO, encoding="utf-8") as f:
            atual = json.load(f)
    except (OSError, ValueError):
        atual = {}
    perfis = dict(atual.get("perfis") or {})
    usou_token = falhou = mudou = False

    for secret, perfil, renovar in PERFIS:
        token = os.environ.get(secret)
        if not token:
            print(f"{perfil}: sem {secret}, pulando")
            continue
        usou_token = True
        print(f"{perfil}:")
        if renovar and not renovar_token(secret, token):
            falhou = True
        try:
            posts = buscar(token)
        except Exception as e:  # noqa: BLE001
            print(f"  ERRO ao buscar ({type(e).__name__})")  # sem a URL, que leva o token
            falhou = True
            continue
        reels = [p for p in posts if p.get("media_product_type") == "REELS" or p.get("media_type") == "VIDEO"]
        if HASHTAG:
            reels = [p for p in reels if HASHTAG in (p.get("caption") or "").lower()]
        print(f"  {len(posts)} publicações, {len(reels)} Reels elegíveis")
        antigos = {r["codigo"]: r for r in perfis.get(perfil, [])}
        for p in reels:
            m = CODIGO.search(p.get("permalink", ""))
            if not m:
                continue
            codigo = m.group(1)
            if codigo in antigos:
                continue
            try:
                capa = salvar_capa(codigo, p.get("thumbnail_url"))
            except Exception as e:  # noqa: BLE001
                print(f"  capa de {codigo} falhou ({type(e).__name__}), ficou de fora")
                continue
            if not capa:
                continue
            titulo, texto = limpar_legenda(p.get("caption"))
            antigos[codigo] = {"codigo": codigo, "titulo": titulo, "texto": texto, "capa": capa,
                               "data": p["timestamp"][:10]}
            mudou = True
            print(f"  novo: {codigo} | {titulo}")
        lista = sorted(antigos.values(), key=lambda r: r["data"], reverse=True)[:MAXIMO]
        perfis[perfil] = lista

    if not usou_token:
        print("Nenhum token configurado: nada a fazer.")
        return 0
    if mudou:
        saida = {"atualizado": datetime.now(timezone.utc).strftime("%Y-%m-%d"), "perfis": perfis}
        with open(ARQUIVO, "w", encoding="utf-8", newline="\n") as f:
            json.dump(saida, f, ensure_ascii=False, indent=2)
            f.write("\n")
        print("dados/reels.json atualizado")
    else:
        print("nenhum Reel novo")
    return 1 if falhou else 0


if __name__ == "__main__":
    sys.exit(main())
