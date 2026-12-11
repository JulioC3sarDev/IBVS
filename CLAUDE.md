# CLAUDE.md — Site da IBVS

Contexto para o Claude Code trabalhar neste projeto.

## O que é

Site institucional da **IBVS — Igreja Batista Vale do Senhor**, em Dois Unidos,
Recife/PE. Site estático: HTML, CSS e JavaScript puros. **Sem build, sem npm,
sem framework, sem dependência de runtime.** Abrir `index.html` no navegador já
mostra o site funcionando.

Público: gente do bairro, maioria em celular Android, muitos com dados móveis
limitados. Peso da página e legibilidade em tela pequena importam mais do que
sofisticação técnica.

- Instagram: @ibvsoficial
- YouTube: @ibvs-igrejabatistavaledose6900

## Estrutura

```
IBVS/
├── index.html          Abertura, próximo encontro, semana, Jesus no centro, primeira visita, redes, eventos
├── sobre.html          História, missão, no que cremos, liderança
├── ministerios.html    Cartões dos 6 ministérios, cada um leva à sua página
├── ministerios/        Uma página por ministério (Lumi tem CSS próprio) (tema próprio): imersao, arca, lumi,
│                       mulheres, louvor, acao-social
├── agenda.html         Abas Semana / Mês / Ano (calendário montado por JS a partir de #eventos-dados)
├── oracao.html         Formulário de pedido de oração
├── contribua.html      PIX e dados bancários
├── contato.html        Endereço, contatos, formulário e mapa
├── 404.html
├── robots.txt
├── CLAUDE.md           Este arquivo
├── docs/
│   ├── README.md       Documentação para quem for editar sem programar
│   └── CONTEUDO.md     Checklist do que a igreja ainda precisa mandar
└── assets/
    ├── css/style.css       Estilo do site inteiro, em seções numeradas
    ├── css/ministerios.css Temas e arte das páginas de ministério
    ├── css/lumi.css        Visual infantil da página da Lumi
    ├── js/main.js          Tudo em uma IIFE
    └── img/                logo.svg, logo-escuro.svg, favicon.png, ícones
```

As páginas da raiz usam `assets/...`; as de `ministerios/` usam `../assets/...` e
`../index.html` (cabeçalho e rodapé são copiados com o prefixo `../`).

Não existe pasta `pages/`: as páginas ficam na raiz para que os caminhos
relativos de `assets/` sejam iguais em todas.

## Convenções

- **Tudo em português**: nomes de classe, variáveis, comentários, commits.
  `.alvorada`, `.faixa--noite`, `.lista-arco`, `var(--ambar)`, `encerrar()`.
  Não traduzir para inglês nem misturar os dois.
- **BEM em português**: `.bloco__elemento` e `.bloco--variante`.
- **O que falta preencher** está marcado com `<!-- TROCAR: ... -->` no HTML, ou
  aparece como `00h00`, `Nome do evento`, `(81) 00000-0000`. Nunca inventar
  horário, endereço, CNPJ, chave PIX, nome de pastor ou data de fundação —
  manter o marcador até alguém da igreja passar o dado real.
- **CSS em seções numeradas** com cabeçalho em comentário. Token novo entra no
  `:root`, no topo do arquivo.
- **Sem framework e sem dependência nova.** Se parecer que precisa de uma,
  perguntar antes.
- O `<nav>` e o rodapé se repetem em cada HTML (não há include). Ao mexer na
  navegação, **alterar em todas as páginas**.

### Armadilha de especificidade

Já quebrou o layout três vezes. Regras como `.proximo p` (0,1,1) vencem
`.proximo__hora` (0,1,0) quando o elemento é um `<p>`. Ao estilizar um
modificador que é `<p>`, escrever `.bloco .bloco__modificador`. O mesmo vale
para `:nth-child` quando há um `<span class="so-leitor">` antes dos irmãos —
usar `:nth-of-type`.

## Identidade visual

Sistema **"a porta aberta"**: o laranja da igreja, **#F48333**, é o sol que
nasce. Em volta, o índigo da madrugada e fundos claros e frios. A forma que se
repete é o **arco de porta** (sol subindo, porta aberta): na abertura da home,
na data dos eventos, nos cartões das redes e na banda de título das páginas
internas. As seções são **folhas empilhadas** com os cantos de cima
arredondados (`main > .faixa`), no lugar dos arcos antigos (`.arco` segue no
CSS como `display:none`).

| Token | Valor | Uso |
|---|---|---|
| `--ambar` | `#F48333` | **a cor da igreja**, acento principal |
| `--ambar-meio` | `#E06D1B` | sombra do laranja |
| `--ambar-claro` | `#FFB07A` | laranja em texto sobre o escuro |
| `--aurora` | `#FFE6D3` | tinta clara do laranja |
| `--brasa` | `#B24A00` | laranja escuro, texto no claro |
| `--noite` | `#15142A` | índigo, fundo escuro |
| `--pedra` | `#F5F3F8` | base clara |
| `--grafite` | `#17162B` | texto no claro |
| `--tinta-sol` | `#1D0F02` | texto **sobre** o laranja |

Texto branco sobre `--ambar` não passa no contraste: sobre o laranja, usar
`--tinta-sol`.

Tipos: **Bricolage Grotesque** (títulos, horários, botões) e **Figtree**
(texto), via Google Fonts, com fallback do sistema.

A logo é **vetor**: fica como `<symbol id="ibvs-marca">` no começo de cada
página e é reaproveitada com `<svg><use href="#ibvs-marca"></use></svg>`. Herda
`currentColor`. `assets/img/logo.svg` é o mesmo desenho em arquivo.

## Abertura (vinheta)

"A porta se abre para o amanhecer", só em CSS e vetor, na home, em 6 atos com
os princípios da animação clássica (antecipação, esticar e achatar, passar do
ponto e assentar): estrelas e câmera que avança; o sol agacha e sobe do chão;
vira a porta (arco laranja) que brota com elástico; a logo abre as asas entre
raios, anéis e faíscas; IBVS pula letra por letra com quique; a câmera
atravessa a porta e o laranja inunda a tela. Só `transform`/`opacity`. Dura 6s (variável
`--tempo` em `.vinheta`), roda uma vez por sessão via `sessionStorage`, tem
botão "Pular" e é desligada em `prefers-reduced-motion`. O JS encerra quando a
animação de `.vinheta__porta` termina (`e.target === porta`, porque a logo
dentro dela também dispara `animationend`). Para rever: apagar a chave
`ibvs-vinheta` do `sessionStorage`.

Versões anteriores: vídeo recortado da gravação (baixa resolução) e depois a
vinheta de raios de prisma RGB, ambas trocadas por esta.

## Ministérios (um HTML por ministério)

Cada página tem `<body class="tema-NOME">`. O tema (em `ministerios.css`) só troca os
tokens de cor (`--ambar`, `--noite`, `--pedra`, `--ambar-rgb`, `--claro-rgb`,
`--noite-rgb`...), e o site inteiro se repinta. Brilhos e sombras usam
`rgba(var(--ambar-rgb), .3)`: **nunca escrever `rgba(244,131,51,...)` direto**.
Cada página tem também a sua arte no topo (`.mhero__arte`): Imersão = águas e
palavra em contorno; Arca = arca balançando e arco-íris; Lumi = estrelas, luz e
bolhas; Mulheres = flor e pétalas; Louvor = barras de som; Ação social = coração.
Imersão, Arca e Lumi seguem o Instagram deles. **Mulheres, Louvor e Ação social
têm paleta provisória** (rosé, turquesa, coral), até a liderança definir.
**A Lumi é exceção:** estética infantil e bíblica própria, em `assets/css/lumi.css` (só carregada em `ministerios/lumi.html`): céu de dia, sol sorridente, ovelhinha, pomba, estrelas, cartões de figurinha e fonte Fredoka. "Lumi" = luz, e o versículo de cada seção gira em torno disso. As figurinhas SVG ficam num sprite no começo da página (`#l-ovelha`, `#l-pomba`...).
Para criar outro ministério, copie uma página de `ministerios/`, adicione o tema e
o cartão em `ministerios.html`.

## Elementos bíblicos (seção 11e do CSS)

Jesus é o centro: ícones `.icone--cruz/--biblia/--chama` (máscaras SVG em
`--i-cruz`...), cruz na porta das páginas internas, na fita e no
rodapé (o sol da home ficou sem cruz, a pedido), seção "Jesus no centro" (`#jesus`) e versículo no rodapé. Versículos na
Almeida Revista e Corrigida (domínio público). Não inventar versículo nem
doutrina: o lema da própria igreja continua `TROCAR`.

## Movimento (seção 11d do CSS)

- Próximo encontro: cartão de vidro **dentro da abertura da home**, sobre o sol (data em arco, contagem regressiva, botão `.ics`). O mesmo script marca `.encontro--proximo` na lista "A semana na igreja". Programação real (vinda da arte oficial): dom 10h30 e 18h30, ter 14h, qua 19h30, sáb 06h e 19h30.
- Agenda: abas com pílula deslizante; a troca é em três tempos (painel atual some em .2s, `.palco` anima a altura, o novo entra), sem dois painéis juntos, e `.palco` fica fora do "aparecer ao rolar"; o Mês lê os cultos fixos da aba Semana e deixa clicar num dia.
- Entrada da home: sol nasce, logo, frase em linhas que sobem, botões elásticos.
  Fica em espera enquanto `body.vinheta-ativa:not(.vinheta-fim)`; use
  `backwards` (não `both`) para o estado final não travar o `:hover`.
- Aparecer ao rolar: `main.js` marca elementos com `.revela` (cascata por `--i`) e
  tira a classe depois. Só vale com `<html class="js">`. Usa as propriedades
  `translate`/`scale` para não brigar com `transform` (inclinação dos cartões).
- Brasas, fita em movimento (`.faixa--fita`), barra de leitura, cabeçalho que
  ganha corpo, inclinação 3D dos cartões (só mouse), transição entre páginas
  (`@view-transition`). Tudo some com `prefers-reduced-motion`.
- Tokens: `--mola` (elástico) e `--suave` (freia devagar). Trocamos o branco por
  `--marfim` (texto no escuro) e `--pedra`/`--pedra-2`/`--pessego` (tons de pêssego).
  Evite `#fff` novo.

## Espaçamento (seção 11f do CSS)

Uma escala só: `--e1` .5rem, `--e2` .75, `--e3` 1, `--e4` 1.5, `--e5` 2.5, `--e6` 4rem, mais
`--respiro` (entre seções) e `--miolo` (respiro interno dos cartões). Ordem em toda seção:
título, frase de apoio, conteúdo (`--e5`), ação. Não escrever margens soltas: usar os tokens.
Armadilha: a regra global `svg { max-width:100% }` encolhe SVG com `width:200%` (ondas
animadas); nesses casos usar `max-width: none`.
Ícones de ação: setas (`.seta`, `.voltar__seta`). **Não usar a cruz como seta ou ícone de link.**

## Conteúdo vindo do Instagram

Só o que é público no perfil @ibvsoficial: "Uma família chamada igreja" (bio, usada na abertura da
home), cartões em "Novidades da igreja" (Imersão 2026, última Rede Lumi, Conferência Valiosas) e o
grupo de WhatsApp divulgado no perfil (rodapé). A igreja **autorizou pegar o conteúdo de todos os perfis** (@ibvsoficial, @imersaoibvs, @arcaibvs, @lumi.ibvs).
Foram salvos só os **cartazes** (artes de divulgação) em `assets/img/artes/`, em JPEG leve (600px, ~40-140 KB,
`loading="lazy"`). Fotos com rostos de crianças e adolescentes ficaram de fora de propósito (cuidado com
menores); só entram com ok dos responsáveis. Textos vêm das bios e legendas. Dados reais usados:
Imersão = adolescentes e jovens, todo terceiro sábado do mês às 19h; Lumi tem site próprio (lumiibvs.com)
e mascotes; Arca = "Homens de fé. Construindo caráter, propósito e comunhão". Ao atualizar,
reescrever em poucas linhas e linkar o perfil. Para salvar um cartaz: abrir a imagem, `zoom` com `save_to_disk`
(sem o cursor em cima) e reduzir com Pillow.

## O que ainda não existe

- **Área de membros (fase 2):** login, células, chat com pastor/líder, escalas, e-mails. Exige back-end; ver `.serena/memories/roadmap.md`. CPF/RG só nessa fase.
- **Formulários não enviam.** `oracao.html` e `contato.html` validam e mostram
  aviso na tela, só isso. Decidir entre link `wa.me`, Formspree ou back-end.
- **Mapa** em `contato.html` já usa a localização real (-7.988558, -34.9187438),
  com botões "Traçar rota" e "Abrir no Google Maps". Endereço: Rua Compositor Raul Valença, 73, Dois Unidos, Recife/PE, CEP 52160-295.
- **Contribua**: PIX = CNPJ 31.366.714/0001-41; Itaú ag. 9249, conta 33571-3 (dados vindos da arte oficial da igreja).
- **Hospedagem** ainda não definida. Sendo estático, cabe em GitHub Pages,
  Netlify ou Vercel.
- Não há testes automatizados nem linter.

## Antes de dizer que terminou

1. Abrir a página alterada e conferir se não há erro no console.
2. Conferir em 390px de largura: nenhuma rolagem horizontal.
3. Navegar pelo teclado: foco visível, Esc fecha o menu.
4. Se mexeu no menu ou no rodapé, conferir se replicou em todas as páginas.
5. Se mexeu no CSS, reler a seção "Armadilha de especificidade" acima.

## Banner, versículos e vídeos (seção 11g do CSS)

- `assets/img/artes/banner-ibvs.jpg`: banner oficial ("Uma família chamada igreja", Pra. Edja e Pr. Eliezer Bernardo). Usado em `sobre.html`; os nomes dos pastores na liderança vêm dele.
- Versículo: só CSS. `.jesus__versiculo` e `.m-versiculo blockquote` viram arco com aspas grandes laranja e a referência numa etiqueta; `.rodape__versiculo` ganha filete e etiqueta.
- Vídeos: seção `#assista` na home, três vídeos do YouTube da igreja. Facade `.video__tocar[data-yt]`: a miniatura vem do YouTube e o iframe (`youtube-nocookie`) só é criado ao tocar (JS em `main.js`). Para trocar, mudar o `data-yt` e a miniatura. Vídeos do Instagram não dá para baixar nem salvar; o site linka os Reels.
- Menu: **Sobre fica por último** (depois de Contato, antes do botão "Sou novo aqui") em todas as páginas, menos a 404 (sem menu). Em `sobre.html` o banner é uma faixa cheia (`.faixa--banner`), seguido dos pastores (`.lider`, retratos recortados do banner em `pr-eliezer.jpg` e `pastora-edja.jpg`).

## Novidades automáticas (Instagram)

`#novidades` na home é montada por `main.js` a partir de `dados/novidades.json`; os cartões do HTML são só
reserva. `scripts/atualizar_novidades.py` (Python, só roda no GitHub Actions, `.github/workflows/novidades.yml`)
busca os posts via API do Instagram, aceita só os que têm `#site` na legenda e baixa a imagem para
`assets/img/novidades/`. Tokens ficam em secrets do GitHub. Passo a passo em `docs/NOVIDADES.md`. Não testado com a API real.
