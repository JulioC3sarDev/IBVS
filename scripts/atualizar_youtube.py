#!/usr/bin/env python3
"""Acrescenta a dados/aovivo.json os vídeos novos do canal da igreja no YouTube.

Roda no GitHub Actions (.github/workflows/youtube.yml), várias vezes ao dia. Não usa chave
nem conta: lê o feed público do canal (os 15 vídeos mais recentes) e só usa a biblioteca padrão.

Cada linha de dados/aovivo.json é [id, título, descrição, filtro, data ISO], a mais nova primeiro.
O título do YouTube costuma terminar com a data ("Culto de Edificação IBVS - 16.12.26") e, nas
mensagens, trazer o pregador ("... | Pr. Edja Bernardo 13.12.26"). Daí saem o título limpo, a
descrição (só a data, "13 de dezembro de 2026": o nome do pregador não vai para o site) e a data. O filtro vem de palavras do título.
Só entra vídeo que ainda não está na lista; nada é apagado nem alterado.
"""
import http.client, json, os, re, sys, time, urllib.request
import xml.etree.ElementTree as ET

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARQUIVO = os.path.join(RAIZ, "dados", "aovivo.json")
CANAL = "UCkRlJ3Hdl5txRkcqrfHOSuQ"  # @ibvs-igrejabatistavaledose6900
FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=" + CANAL
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto",
         "setembro", "outubro", "novembro", "dezembro"]
# primeira palavra que bater define o filtro (só no começo de palavra: "coração" não é "oração"); sem nenhuma, é Celebração (as mensagens de domingo)
FILTROS = [("edifica", "Edificação"), ("mulheres", "Mulheres"), ("valiosas", "Mulheres"), ("oração", "Oração"),
           ("oracao", "Oração"), ("jovens", "Jovens"), ("imersão", "Jovens"), ("homens", "Homens"),
           (r"arca\b", "Homens"), ("casais", "Casais"), ("estudo", "Estudos"), ("escola bíblica", "Estudos")]
DATA = re.compile(r"(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})")
# parte do título que começa assim é o nome de quem pregou: fica de fora
PREGADOR = re.compile(r"(?i)(pr|pra|pastora?|ap|miss|mission[aá]ri[oa]|dr|pb|di[aá]cono)\b\.?\s*")
EMOJI = re.compile("[\U0001F000-\U0001FFFF\u2600-\u27BF\uFE0F]")


def limpa(t):
    t = EMOJI.sub("", t)
    return re.sub(r"\s+", " ", t).strip(" -–|·")


def interpreta(titulo, publicado):
    """Devolve (título, descrição, filtro, data ISO) a partir do título do YouTube."""
    m = None
    for m in DATA.finditer(titulo):
        pass  # a última data do título
    if m:
        d, mes, a = int(m.group(1)), int(m.group(2)), int(m.group(3))
        a += 2000 if a < 100 else 0
        resto = titulo[:m.start()] + titulo[m.end():]
    else:
        d, mes, a = int(publicado[8:10]), int(publicado[5:7]), int(publicado[:4])
        resto = titulo
    if not (1 <= mes <= 12 and 1 <= d <= 31):
        d, mes, a = int(publicado[8:10]), int(publicado[5:7]), int(publicado[:4])
    extenso = f"{d} de {MESES[mes - 1]} de {a}"
    partes = [limpa(p) for p in re.split(r"\s+[|\-–]\s+", resto) if limpa(p)]
    ehpreg = lambda p: PREGADOR.match(p)
    nome = " - ".join(p for p in partes if not ehpreg(p)) or limpa(resto)
    baixo = nome.lower()
    filtro = next((f for k, f in FILTROS if re.search(r"\b" + k, baixo)), "Celebração")
    return nome, extenso, filtro, f"{a:04d}-{mes:02d}-{d:02d}"


def baixa_feed(tentativas=4):
    """O feed do YouTube falha de vez em quando: espera e tenta de novo antes de desistir."""
    req = urllib.request.Request(FEED, headers={"User-Agent": "Mozilla/5.0"})
    for n in range(1, tentativas + 1):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return ET.fromstring(r.read())
        except (OSError, http.client.HTTPException, ET.ParseError) as erro:
            print(f"tentativa {n} de {tentativas} falhou: {erro}")
            if n == tentativas:
                raise
            time.sleep(20 * n)


def main():
    with open(ARQUIVO, encoding="utf-8") as f:
        lista = json.load(f)
    conhecidos = {x[0] for x in lista}
    raiz = baixa_feed()
    novos = []
    for e in raiz.findall("a:entry", NS):
        vid = e.findtext("yt:videoId", namespaces=NS)
        titulo = e.findtext("a:title", namespaces=NS) or ""
        publicado = e.findtext("a:published", namespaces=NS) or ""
        if not vid or vid in conhecidos or not publicado:
            continue
        nome, descricao, filtro, data = interpreta(titulo, publicado)
        if not nome:
            continue
        novos.append([vid, nome, descricao, filtro, data])
        print(f"novo: {vid} | {nome} | {descricao} | {filtro} | {data}")
    if not novos:
        print("nenhum vídeo novo")
        return 0
    lista = sorted(novos, key=lambda x: x[4], reverse=True) + lista
    lista.sort(key=lambda x: x[4], reverse=True)  # estável: empate de data mantém a ordem
    with open(ARQUIVO, "w", encoding="utf-8", newline="\n") as f:
        f.write("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in lista) + "\n]\n")
    print(f"{len(novos)} vídeo(s) acrescentado(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
