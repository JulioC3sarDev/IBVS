#!/usr/bin/env python3
"""Atualiza dados/novidades.json com as publicações dos perfis da igreja no Instagram.

Roda no GitHub Actions (.github/workflows/novidades.yml), não no navegador. Só usa a
biblioteca padrão do Python; se o Pillow estiver instalado, reduz as imagens.

Regras (a igreja manda no que aparece no site):
- só entra publicação cuja legenda tenha a hashtag #site;
- o título é a primeira linha da legenda (sem as hashtags), o texto é o resto;
- a imagem é baixada para assets/img/novidades/ (os links do Instagram expiram);
- cada perfil usa um token guardado como "secret" do repositório.
"""
import json, os, re, subprocess, sys, urllib.parse, urllib.request
from datetime import datetime, timezone

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARQUIVO = os.path.join(RAIZ, "dados", "novidades.json")
PASTA_IMG = os.path.join(RAIZ, "assets", "img", "novidades")
API = "https://graph.instagram.com"
HASHTAG = "#site"
MAXIMO = 6

# (nome do secret, perfil, tema, etiqueta)
PERFIS = [
    ("IG_TOKEN_IBVSOFICIAL", "ibvsoficial", "igreja", "Igreja"),
    ("IG_TOKEN_IMERSAO", "imersaoibvs", "imersao", "Imersão"),
    ("IG_TOKEN_ARCA", "arcaibvs", "arca", "Arca"),
    ("IG_TOKEN_LUMI", "lumi.ibvs", "lumi", "Lumi"),
]
ROTULO_LINK = {"igreja": "da igreja", "imersao": "do Imersão", "arca": "da Arca", "lumi": "do Lumi"}


def baixar_json(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r)


def renovar_token(secret, token):
    """Estende o token (vale 60 dias) e guarda o novo no secret. Devolve False se não deu."""
    try:
        url = API + "/refresh_access_token?" + urllib.parse.urlencode(
            {"grant_type": "ig_refresh_token", "access_token": token})
        resposta = baixar_json(url)
        print(f"  token renovado, vale mais {resposta.get('expires_in', 0) // 86400} dias")
        novo = resposta.get("access_token")
        if not novo or novo == token:
            return True
        # precisa do secret GH_PAT (permissão de escrever secrets do repositório)
        if not os.environ.get("GH_TOKEN"):
            print(f"  AVISO: o token mudou e não há GH_PAT para gravar {secret}")
            return False
        subprocess.run(["gh", "secret", "set", secret], input=novo, text=True, check=True)
        print(f"  {secret} atualizado")
        return True
    except Exception as e:  # noqa: BLE001
        print(f"  ERRO ao renovar o token ({type(e).__name__})")
        return False


def buscar_posts(token):
    campos = "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp"
    url = API + "/me/media?" + urllib.parse.urlencode(
        {"fields": campos, "limit": 25, "access_token": token})
    return baixar_json(url).get("data", [])


def limpar_legenda(legenda):
    """Devolve (titulo, texto) sem hashtags nem menções soltas no fim."""
    sem_tags = re.sub(r"(?:^|\s)#\w+", " ", legenda or "")
    linhas = [l.strip() for l in sem_tags.splitlines() if l.strip()]
    if not linhas:
        return "Novidade no Instagram", ""
    titulo = linhas[0][:90]
    texto = " ".join(linhas[1:])
    if len(texto) > 220:
        texto = texto[:217].rsplit(" ", 1)[0] + "…"
    return titulo, texto


def salvar_imagem(post):
    url = post.get("media_url") if post["media_type"] != "VIDEO" else post.get("thumbnail_url")
    if not url:
        return ""
    os.makedirs(PASTA_IMG, exist_ok=True)
    destino = os.path.join(PASTA_IMG, post["id"] + ".jpg")
    if not os.path.exists(destino):
        with urllib.request.urlopen(url, timeout=60) as r:
            dados = r.read()
        try:
            from io import BytesIO
            from PIL import Image
            im = Image.open(BytesIO(dados)).convert("RGB")
            im.thumbnail((600, 750))
            im.save(destino, "JPEG", quality=76, optimize=True, progressive=True)
        except ImportError:
            with open(destino, "wb") as f:
                f.write(dados)
    return "assets/img/novidades/" + post["id"] + ".jpg"


def converter(post, perfil, tema, etiqueta):
    titulo, texto = limpar_legenda(post.get("caption"))
    return {
        "id": post["id"], "perfil": perfil, "tema": tema, "etiqueta": etiqueta,
        "titulo": titulo, "texto": texto,
        "meta": "Vídeo no Instagram" if post["media_type"] == "VIDEO" else "",
        "imagem": salvar_imagem(post), "alt": titulo,
        "link": post["permalink"],
        "data": post["timestamp"][:10],
    }


def main():
    with open(ARQUIVO, encoding="utf-8") as f:
        atual = json.load(f)
    sementes = [i for i in atual["itens"] if i.get("semente")]
    novos, usou_token, falhou = [], False, False

    for secret, perfil, tema, etiqueta in PERFIS:
        token = os.environ.get(secret)
        if not token:
            print(f"{perfil}: sem {secret}, pulando")
            continue
        usou_token = True
        print(f"{perfil}:")
        if not renovar_token(secret, token):
            falhou = True
        try:
            posts = buscar_posts(token)
        except Exception as e:  # noqa: BLE001
            print(f"  ERRO ao buscar publicações: {type(e).__name__}")   # sem a URL, que leva o token
            falhou = True
            continue
        escolhidos = [p for p in posts if HASHTAG in (p.get("caption") or "").lower()]
        print(f"  {len(posts)} publicações, {len(escolhidos)} com {HASHTAG}")
        novos += [converter(p, perfil, tema, etiqueta) for p in escolhidos]

    if not usou_token:
        print("Nenhum token configurado: nada a fazer.")
        return 0
    if not novos:
        print("Nenhuma publicação com a hashtag: mantendo o arquivo como está.")
        return 1 if falhou else 0

    novos.sort(key=lambda i: i["data"], reverse=True)
    itens = novos[:MAXIMO]
    # completa com os cartões de semente enquanto houver poucas publicações
    for s in sementes:
        if len(itens) >= 3:
            break
        itens.append(s)

    saida = {"atualizado": datetime.now(timezone.utc).strftime("%Y-%m-%d"), "itens": itens}
    with open(ARQUIVO, "w", encoding="utf-8") as f:
        json.dump(saida, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"Gravado: {len(itens)} itens.")
    return 1 if falhou else 0


if __name__ == "__main__":
    sys.exit(main())
