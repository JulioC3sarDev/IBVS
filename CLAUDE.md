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
├── index.html          Abertura (sem a logo no topo, a pedido), próximo encontro, semana, Jesus no centro, primeira visita, eventos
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
Imersão, Arca e Lumi seguem o Instagram deles. **Mulheres, Louvor e Ação social usam a
identidade da igreja** (branco e laranja) e se distinguem só pela arte do topo.
Tiveram rosé, turquesa e coral inventados aqui, que repintavam a página
inteira, cabeçalho incluído; eram a coisa mais artificial do site e saíram.
Se a liderança definir uma cor própria para algum deles, é só voltar a criar o
bloco `.tema-NOME` com os tokens.
**A Lumi é exceção:** estética infantil e bíblica própria, em `assets/css/lumi.css` (só carregada em `ministerios/lumi.html`): céu de dia, sol sorridente, ovelhinha, pomba, estrelas, cartões de figurinha e fonte Fredoka. "Lumi" = luz, e o versículo de cada seção gira em torno disso. As figurinhas SVG ficam num sprite no começo da página (`#l-ovelha`, `#l-pomba`...).
Para criar outro ministério, copie uma página de `ministerios/`, adicione o tema e
o cartão em `ministerios.html`.

## Elementos bíblicos (seção 11e do CSS)

Jesus é o centro: ícones `.icone--cruz/--biblia/--chama` (máscaras SVG em
`--i-cruz`...), cruz na porta das páginas internas, na fita e no
rodapé (o sol da home ficou sem cruz, a pedido), seção "Jesus no centro" (`#jesus`) e versículo no rodapé. Versículos na
Nova Versão Internacional (NVI®, © Biblica; pedido do usuário; crédito no rodapé de todas as páginas; só trechos curtos, conferidos em bibliaonline.com.br). Não inventar versículo nem
doutrina: o lema da própria igreja continua `TROCAR`.

## Movimento (seção 11d do CSS)

- Próximo encontro: cartão de vidro **dentro da abertura da home**, sobre o sol (data em arco, contagem regressiva, botão `.ics`). O mesmo script marca `.encontro--proximo` na lista "A semana na igreja". Programação real (vinda da arte oficial): dom 10h30 e 18h30, ter 14h, qua 19h30, sáb 06h e 19h30.
- Agenda: abas com pílula deslizante; a troca é em três tempos (painel atual some em .2s, `.palco` anima a altura, o novo entra), sem dois painéis juntos, e `.palco` fica fora do "aparecer ao rolar"; o Mês lê os cultos fixos da aba Semana e deixa clicar num dia.
- Entrada da home: sol nasce, logo, frase em linhas que sobem, botões elásticos.
  Fica em espera enquanto `body.vinheta-ativa:not(.vinheta-fim)`; use
  `backwards` (não `both`) para o estado final não travar o `:hover`.
- **Sem animação ao rolar** (a pedido): o "aparecer ao rolar" (`.revela`) e a paralaxe do sol foram removidos; tudo já aparece parado. Não reintroduzir. Ficam só a barra de leitura e o cabeçalho que ganha corpo.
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

- **Área de membros (fase 2): só protótipo.** `entrar.html` e `membro.html` (+ `assets/js/area.js`, `assets/css/area.css`) funcionam com dados **fictícios** em `localStorage`, sem servidor (login por perfil de demonstração, primeiro acesso, célula, aniversário de conversão, mensagem do dia, chat com pastor por seções com aprovação do líder, voluntários, cadastro pelo líder com CPF/RG mascarados e aviso LGPD). Tudo passa pela camada `Dados` no topo do `area.js`: no back-end real, só ela muda. E-mail/notificação, login seguro e chat entre aparelhos ainda exigem servidor (serviço não escolhido). Nunca guardar CPF/RG reais no protótipo.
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
- Menu: **Sobre fica por último** (depois de Contato, antes do botão "Sou novo aqui") em todas as páginas, menos a 404 (sem menu). Em `sobre.html` o banner é uma faixa cheia (`.faixa--banner`), seguido da foto do casal pastoral (`.casal`, `pastores-casal.jpg`, do post DDAj2yIvAwV do @ibvsoficial).

## Novidades automáticas (Instagram)

`#novidades` na home é montada por `main.js` a partir de `dados/novidades.json`; os cartões do HTML são só
reserva. `scripts/atualizar_novidades.py` (Python, só roda no GitHub Actions, `.github/workflows/novidades.yml`)
busca os posts via API do Instagram, aceita só os que têm `#site` na legenda e baixa a imagem para
`assets/img/novidades/`. Tokens ficam em secrets do GitHub. Passo a passo em `docs/NOVIDADES.md`. Não testado com a API real.

## Assista e vídeos (seções 11j do CSS)

- `assista.html`: aba "Assista" no menu (depois de Agenda, em todas as páginas menos a 404). Lista os vídeos de `dados/videos.json` (YouTube da igreja) com filtro por assunto e "Ver mais mensagens". Facade: o player só carrega ao tocar.
- Home (`#assista`): o atalho é o mesmo, mas `.videos[data-rodizio="3"]` troca os 3 vídeos a cada visita (índice em `localStorage` `ibvs-video-ini`). O HTML escrito é só reserva.
- Para incluir um vídeo: acrescentar `{id, titulo, texto, tag}` em `dados/videos.json` (tag = Cultos, Conferências, Homens, Mulheres ou Jovens).
- O menu agora tem 6 itens (ver "Menu agrupado" no fim deste arquivo); a compactação antiga de 925px a 1746px deixou de ser necessária, mas as regras continuam no CSS.

## Direto do Instagram (Arca e Imersão)

Grade `.insta-grade`: cada cartão leva ao post (`Ver no Instagram`). Reels (`.insta__tocar[data-ig]`) abrem o player oficial `instagram.com/reel/CÓDIGO/embed` só ao tocar (traz scripts do Instagram). Vídeo do Instagram não é baixado nem salvo. Só cartazes/artes são salvos em `assets/img/artes/`; fotos de rostos ficam de fora. Cartaz do Seminário (Arca) está ligado ao reel DQwTwnNkS_v por dedução; conferir se a igreja quiser.

## Vidro líquido e mapa (seção 11k do CSS)

- Tokens `--vidro-fundo/-borda/-sombra/-desfoque`. Aplicado em `.quadro`, `.oracao__lado`, `.mcard`, `.rede` e `.filtro` dentro de folhas índigo; as folhas ganham dois focos de luz (laranja e lavanda) atrás, senão o vidro não aparece. No celular o desfoque cai para 10px.
- Aparecer ao rolar ficou mais rápido: .45s/.6s, atraso de 45ms por irmão, sem elástico. A aba Oração não tem mais coluna fixa (sticky).
- Mapa de `contato.html`: `.mapa-caixa` em arco com cartão de vidro `.mapa-vidro` (endereço e botões) sobre o mapa; no celular o cartão desce para baixo do mapa.

## Movimento das abas e páginas (seção 11l do CSS)

- Troca de página (`@view-transition`): a nova página sobe de baixo num arco (`clip-path`, 0,6s) por cima da antiga, que recua e escurece; o cabeçalho (`topo`) fica parado. É o único "momento" de movimento do site; o resto é discreto.
- Abas da agenda: o painel atual sai em .14s, o novo entra com desfoque leve e os filhos sobem em cascata. Filtros do Assista: os cartões entram em cascata (`.video--entra`); no "Ver mais" só os novos.
- Tudo desligado em `prefers-reduced-motion`.

## Direção atual: clássico, laranja e branco (seções 11n e 11o do CSS)

Retorno de quem viu o site: "muito escuro", "parece muito IA, mais clássico e menos futurista" e "as cores principais podem ser o laranja e o branco". Por isso **estas seções valem sobre as anteriores** (o vidro das 11k/11m ficou só como nome de variável, sem desfoque):
- Cores: base branca (`--pedra` #FFFFFF), laranja suave nas faixas alternadas (`--pessego`), laranja pleno nas bandas de título (`faixa--noite.faixa--titulo`, menos a Agenda). O escuro virou um marrom quente (`--noite` #26160B) e fica só em acentos: cabeçalho, abertura da home, "Jesus no centro", redes da home, banner/rodapé. O índigo e o lavanda saíram.
- Tipos: títulos em **EB Garamond** (`--serif`); interface (botões, horários, etiquetas) em Figtree (`--display` agora aponta para ela). Bricolage Grotesque foi removida do Google Fonts de todas as páginas.
- Superfícies: cartão branco com fio laranja e sombra suave. Sem `backdrop-filter`, sem brasas, sem inclinação 3D, sem reflexo no botão. Troca de página em fundido simples.
- Páginas internas: o conteúdo fica em `faixa--pedra`/`faixa--clara`. Componentes feitos para o escuro precisam de variante clara (`.faixa--pedra .encontro`, `.video`, `.pastores`...), senão o texto some.
- Ainda escuros: Agenda (título + abas na mesma folha), "Jesus no centro" e as redes da home. Ministérios com tema próprio (Imersão, Arca, Lumi...) mantêm as paletas deles.

## Mais claro (seção 11p do CSS)

A pedido ("tudo que for muito escuro, mais claro e agradável"), **nada fica escuro por padrão**: cabeçalho (`.topo`), abertura da home (`.alvorada`, céu de amanhecer), "Jesus no centro", redes da home, Agenda, rodapé, cabeçalhos das páginas de ministério e a vinheta (agora marrom-alaranjado quente). Técnica: dentro de `.faixa--noite:not(.faixa--titulo)`, `.faixa--agenda`, `.rodape` e `.alvorada` os tokens `--noite`, `--noite-2`, `--marfim`, `--ambar-claro`, `--fumaca` são **invertidos**, então tudo que já usava esses tokens acompanha. Cor escrita direto (`rgba(255,239,226,...)`) precisa de override. Esta seção vale sobre as anteriores (inclui a lista "ainda escuros" da 11o, que não vale mais).

## Imersão: estética de cartaz (fim de `ministerios.css`)

A pedido, `ministerios/imersao.html` segue as artes do @imersaoibvs: colagem de cartaz com papel de jornal (`--pedra` #F6F1E6), tinta preta, rosa (#FF4DA6, `--ambar`), laranja e amarelo-fita. Títulos em **Anton** (`--cartaz`, só carregada nessa página), cartões com borda preta e sombra dura, fita adesiva, traço de marca-texto sob o h2, papel rasgado na base da abertura. Cor forte só em detalhes; texto corrido em papel claro. Substitui a versão amarela (que "doía os olhos"). Ministérios continuam com paleta própria.

## Botões simples (seção 11q do CSS)

A pedido: botões (`.acao`) sem entrada elástica, sem subir/crescer no hover e sem encolher ao clicar. Só troca suave de cor; na home os botões entram num fundido (`entra-simples`). Não reintroduzir `entra-pop`, brilho ou `scale` nos botões.

## Texto claro sobre o laranja (seção 11r do CSS)

Texto preto sobre laranja foi recusado. Onde o laranja é fundo de texto (bandas de título, fita, botões `.acao--sol`, "Sou novo aqui", abas, filtros, data do próximo encontro) usa-se `--sol-fundo` (#C75709, laranja queimado) com `--sol-texto` (branco), contraste 4,8:1. O laranja da igreja `--ambar` (#F48333) fica em ícones, fios, sol e detalhes, nunca atrás de texto. Os temas de ministério repõem os tokens `--sol-*` pela própria cor (fim de `ministerios.css`). Isto substitui a regra antiga "sobre o laranja usar `--tinta-sol`".

## Minimalista (seção 11s do CSS e fim de `ministerios.css`)

A pedido ("moderno, minimalista, sem informação bombardeando"): vale sobre as seções anteriores. Cartões viram **linhas finas** (`--areia`) sem caixa nem sombra; cartões de ministério só com etiqueta, nome, uma frase e "Conhecer" (sem ilustração nem "Dia e horário em breve"). Sem porta decorativa nas bandas de título, sem "IBVS" gigante no rodapé, sem partículas nos topos dos ministérios (menos Lumi e Imersão). **Home enxuta:** saíram a fita em movimento, os 3 cartões de "Jesus no centro" (ficou o versículo), o cartão laranja de "primeira vez", a seção de redes (duplicava Ministérios) e "Acompanhe a gente" (já está no menu e rodapé). Novidades mostram só tag, título e 2 linhas. Ao criar seção nova: título, uma frase, conteúdo, uma ação.

## Branco manda (seção 11t do CSS)

Retorno: "parece efeito invertido" (blocos cheios de laranja queimado com texto branco numa página clara). Agora bandas de título e chamadas (`faixa--sol`) são pêssego bem claro (`--pessego` #FFF6EC) com texto escuro e um fio laranja sob o h1; o laranja (`--sol-fundo`, texto branco) fica só em botões e detalhes. Vale sobre a 11r para fundos de faixa.

## Paleta final: branco, laranja e um neutro quente (seção 11u do CSS)

Esta é a paleta que vale. As rodadas anteriores foram de um extremo ao outro —
primeiro tudo marrom e pêssego ("parece um filtro invertido"), depois tudo
cinza azulado com texto azul-marinho (ficou frio e artificial, porque azul e
laranja são opostos e disputam a atenção). O meio-termo:

| Token | Valor | Uso |
|---|---|---|
| `--pedra` | `#FFFFFF` | base: branco manda |
| `--pessego` | `#F7F4F0` | neutro quente, quase branco, para as faixas alternadas |
| `--pedra-2` | `#FBF9F7` | cartões |
| `--grafite` | `#231E1B` | tinta: preto quente, nunca azul |
| `--grafite-2` | `#6B625C` | texto secundário |
| `--areia` | `rgba(35,30,27,.13)` | divisórias e fios de cartão |
| `--ambar` | `#F48333` | o laranja da igreja: ícones, sol, fios, arte. **Nunca atrás de texto** |
| `--brasa` | `#B8500A` | texto laranja no claro — 5,0:1 com branco |
| `--sol-fundo` | `#C2500A` | fundo laranja com texto branco — 4,7:1 |

Uma cor só além dos neutros. Não acrescentar azul, verde, roxo nem uma
segunda cor de apoio: foi exatamente isso que deixou o site artificial.
Regra 60-30-10: ~60% branco, ~30% neutro quente, ~10% laranja, e só onde há ação.

## Hover calmo (seção 11w do CSS)

Esta seção já pôs azul-marinho no texto e cinza azulado nas superfícies, pela
teoria das cores. **Foi desfeito** (ver 11u): na tela ficou frio e artificial.
Sobrou aqui só o que era comportamento: etiquetas de novidades sem cores
soltas, e cartões que não sobem nem ganham sombra no hover.

## Abertura simples (seção 11x do CSS)

A pedido, a vinheta virou só o nome **IBVS** em serifa azul-marinho sobre branco, com um traço laranja que se desenha embaixo (~2,5 s, fundido na saída), uma vez por sessão (`sessionStorage` `ibvs-vinheta`), desligada em `prefers-reduced-motion`. O JS encerra no fim da animação de `.vinheta__nome` (rede de segurança 3,2 s). **Substitui** a descrição das "portas/raios em 6 atos" acima, que não vale mais; sem botão "Pular". As regras antigas `.vinheta__*` seguem no CSS, sem uso.


## Menu (decisão final)

Foi testado agrupar **Sobre** e **Ministérios** numa gaveta "A igreja", como
fazem o Igreja do Amor e a Atitude. **Recusado:** Ministérios é das páginas
mais procuradas e não pode ficar escondido atrás de um clique. Com Ministérios
de fora sobrava só Sobre na gaveta, o que não justifica uma gaveta — então o
menu voltou a ser plano e a seção 11y do CSS e o JS do grupo foram apagados.

Menu atual, 8 itens: Início, Ministérios, Agenda, Assista, Oração, Contribua,
Contato, Sobre, mais o botão "Sou novo aqui" e os ícones das redes. O
"Início" chegou a sair (a logo já leva para a home), mas foi **pedido de
volta** — não tirar de novo. Sobre continua por último. Cabe numa linha até
930px; abaixo disso o menu vira gaveta.

Está nas 14 páginas (8 da raiz + 6 de `ministerios/`). A 404 não tem menu.
Ao mexer, replicar em todas.

Não existe página de Redes/células: foi avaliada e descartada.


## Varredura estética (seções 11u, 11w e 11y do CSS)

Revisão página por página, as 15, em desktop e celular. O que mudou:

- **Paleta** refeita na raiz, não em mais uma camada: saiu o azul-marinho e o
  cinza azulado, entrou o neutro quente. Ver 11u acima.
- **Cartão do PIX** (`contribua.html`): era uma placa laranja inteira com texto
  branco no meio de uma página branca — a mesma inversão já recusada nas
  faixas, sobrevivendo num canto. Virou cartão branco com fio laranja em cima,
  título em `--brasa` e botão laranja (seção 11y).
- **Banner do Sobre**: a altura fixa cortava a arte pelo meio. O arquivo é 6:1;
  no desktop aparece inteiro, e no celular recorta no lado do letreiro
  (`object-position: 4%`), senão ficaria ilegível de tão baixo.
- **Três ministérios** unificados na identidade da igreja (ver acima).
- **Arte do topo dos ministérios** clareia para 45% abaixo de 700px, onde ela
  passa por trás do texto.

Contraste conferido por script nas 14 páginas com menu, medindo cor do texto
contra o fundo real: nenhuma reprovação. Dois alertas eram erro do medidor
(fundo em gradiente na Lumi e a pílula deslizante das abas da Agenda) e foram
conferidos na tela.


## Topo da home sem a logo

A logo saiu do topo da home, a pedido: a abertura começa direto no título
"Jesus é a porta". A logo continua no cabeçalho, no rodapé e na 404. A regra
`.alvorada .alvorada__marca` no CSS existe só por causa da 404, que ainda usa
essa classe.

## Laranja chapado (seção 11z do CSS)

A pedido ("um laranja sem ser degradê"): laranja é sempre cor única, sem `linear/radial-gradient`. Sol da home, barra de leitura e selos em `--ambar`; botões, abas e data do encontro em `--sol-fundo`. Saíram os raios giratórios e o brilho atrás do sol. Não reintroduzir degradê em laranja.

## Um laranja só (seção 11ab do CSS)

A pedido, fundos laranja (botões, abas, data do encontro) usam o mesmo `--ambar` #F48333 do sol (`--sol-fundo` agora é igual a ele). Texto branco nesses fundos tem contraste ~2,6:1, por isso em negrito. Texto laranja pequeno no claro segue em `--brasa`. Substitui a tabela de contraste da 11u para `--sol-fundo`.

## Rodapé simples e teste de fundo branco (seção 11ac do CSS)

Rodapé em uma linha: marca + endereço, links (WhatsApp, Instagram, YouTube, e-mail) e direitos; horários e versículo saíram (estão na Agenda/home). O teste de fundo bege (11aa) foi **removido** e o fundo voltou a branco (`--pedra`) com faixas alternadas cinza quente quase branco (`--pessego` #F7F4F0); `theme-color` = #FFFFFF.

**Atualização:** as faixas cinza/bege alternadas saíram (ficavam esquisitas). Fundo 100% branco (`--pessego` = #FFFFFF), com um fio fino (`--areia`) no topo de cada folha para marcar o ritmo.

## Versículos em NVI

Todos os versículos do site estão na NVI (a pedido). João 10:9 está só até "...será salvo." (o resto "Entrará, sairá e encontrará pastagem" aparece como nota na fonte; confirmar numa NVI impressa antes de ampliar). Textos conferidos: Jo 10:9, Mt 25:40, Js 24:15, 1Tm 4:12, Sl 150:6, Jo 8:12, Mt 5:14, Sl 119:105, Mc 10:14, Pv 31:30, Fp 4:6. Crédito "Textos bíblicos: NVI®, © Biblica" na linha de direitos do rodapé.

## Botão do menu: "Entrar"

A pedido, o botão laranja do menu (`.menu__cta`) deixou de ser "Sou novo aqui" e virou **"Entrar"**, levando a `entrar.html` (login e primeiro acesso da área do membro), em todas as páginas com menu. A seção "Se for sua primeira vez" (`#primeira-vez`) continua na home.

## Espaço sob o título (seção 11ad do CSS)

Entre a banda de título e o primeiro bloco de cada página interna há 64px (eram ~116). A regra repete classes de propósito para vencer o `padding-top: var(--respiro)` da seção 1480.

## Ritmo vertical da home (seção 11ae do CSS)

Vão entre seções da home padronizado em ~100px (antes 104 a 175px). Cada seção termina com `--e6`; a seguinte começa com a sobreposição de 48px da folha empilhada. O versículo (`#jesus`) tem regras próprias da seção anterior.

## Efeitos do sol de volta (seção 11af do CSS)

A pedido, voltaram os raios que giram devagar atrás do sol da home e os dois anéis de luz ao redor do disco. O disco continua em laranja chapado (11z); o brilho esfumaçado (glow) e o degradê do disco **não** voltaram. Desligado em `prefers-reduced-motion`.

## Moderno e minimalista (seção 11ag do CSS)

A pedido ("mescla de modernidade e minimalismo no site todo"): títulos com tracking negativo e `text-wrap: balance`, linhas curtas, raio único de 16px nos cartões, sombras só no cabeçalho, botões com a mesma altura, foco visível em grafite. Cartões de ministério com fio neutro (laranja só ao apontar), no lugar das cores soltas de cada um. Ministérios com tema próprio (Imersão, Arca, Lumi) mantêm a paleta dentro das próprias páginas.

## Celular: áreas de toque (seção 11ah do CSS)

Auditoria em 390px nas 16 páginas: nenhuma rolagem lateral, mas links de texto tinham 18 a 28px de altura. Agora links do rodapé, "Ver no Instagram", "Todos os ministérios", contatos, filtros e campos têm no mínimo 44px de área de toque (campos com fonte de 16px, para o iPhone não dar zoom).

## Rodapé só na home

A pedido, o rodapé existe **somente em `index.html`**; as demais páginas terminam no conteúdo. A frase da abertura da home agora é "Jesus é a porta e espera você entrar." (sem o "só"). Atenção: o crédito da NVI e o link "Área do membro" moravam no rodapé; fora da home, o acesso à área é o botão "Entrar" do menu.

## Abertura da home no celular (seção 11ai do CSS)

Até 620px: título em 2 linhas ("Jesus é a porta" / "e espera você entrar."), botões da abertura e do cartão do encontro com a mesma largura, e a hora do encontro separada por um fio. Conferido em 369px, a largura do celular do usuário.

## Versículo da home no celular (seção 11aj do CSS)

Até 760px: a Bíblia vem primeiro, centralizada (13rem), e o versículo vem centralizado, com um traço laranja em cima (no lugar do fio lateral), em 1.6 a 2rem.

## Botão do menu no celular (seção 11ak do CSS)

Saiu o hambúrguer de três linhas que virava X. Agora: botão redondo com duas linhas de tamanhos diferentes; aberto, fica laranja e a linha curta se alonga (sem X). Usa `--ambar-rgb` e `--sol-fundo`, então acompanha o tema dos ministérios.

## Linguagem de Ministérios nas outras páginas (seção 11al do CSS)

A pedido ("deixar algumas estéticas mais modernas como a tela de ministérios"): liderança do Sobre, cartão do PIX e campos de formulário seguem o mesmo vocabulário de Ministérios: item aberto com fio fino em cima (`--areia`), sem caixa nem sombra, fio laranja só ao apontar; campos só com linha embaixo (laranja no foco). Ao testar CSS no preview local, recarregar com cache limpo.

## Cartões de Ministérios: laranja só ao apontar (seção 11am do CSS)

Testamos cartões cheios de laranja em repouso e **recusamos** (seis blocos iguais, contraste de ~2,6:1 no texto pequeno, volta o efeito invertido). Ficou: fio fino em repouso e, no hover/foco, o cartão enche de laranja chapado `--ambar` com texto branco em negrito. No celular (`hover: none`) o fio de cima fica laranja e grosso.
