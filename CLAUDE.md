# CLAUDE.md — Site da IBVS

Regras que valem hoje. O histórico de decisões (inclusive as desfeitas) está em
`docs/HISTORICO-DECISOES.md`: **só ler quando o dono pedir** ou para descobrir por que
algo foi feito de certo jeito. Se este arquivo e o histórico divergirem, vale este.

## O que é

Site da **IBVS — Igreja Batista Vale do Senhor** (Dois Unidos, Recife/PE). Estático:
HTML, CSS e JavaScript puros. **Sem build, sem npm, sem framework, sem dependência
nova** (perguntar antes). Público: bairro, maioria em Android com dados limitados;
peso e legibilidade em tela pequena pesam mais que sofisticação.
Instagram @ibvsoficial · YouTube @ibvs-igrejabatistavaledose6900.

## Como trabalhar aqui

- **Usar o Serena para tudo** (ler, buscar, editar): `initial_instructions`, depois
  `serena_repl`. Nunca abrir `main.js` ou `dados/aovivo.json` inteiros, nem vários arquivos de CSS de uma vez.
  Skill `frontend-design` para trabalho visual.
- **Tudo em português**: classes (BEM: `.bloco__elemento`, `.bloco--variante`),
  variáveis, comentários, commits.
- **Nunca inventar** horário, endereço, CNPJ, PIX, nome de pastor ou data. O que falta
  fica como `<!-- TROCAR: ... -->` ou `00h00`.
- **Commit e push só quando o dono pedir.** `git push` no `main` publica tudo
  (GitHub Pages, `julioc3sardev.github.io/IBVS/`).
- Não conferir no navegador ajustes pequenos de CSS se o dono pedir economia.
  Preview: `python -m http.server 5599` na pasta do projeto.
- Nunca guardar no repositório `service_role`, senha do banco/SMTP ou tokens do
  Instagram (só secrets do GitHub). Não criar contas de teste no Supabase real.

## Economia de tokens

- CSS do site: consultar `docs/INDICE-CSS.md` (arquivo → seção) e ler só o arquivo da
  seção (ou Grep). Nunca ler `HISTORICO-DECISOES.md` nem `aovivo.json`
  sem o dono pedir.
- Uma tarefa por sessão; `/clear` ao trocar de assunto, `/compact` perto de 100 mil tokens.
- Sem screenshots para ajustes pequenos; sem subagentes salvo pedido.
- Servidores MCP sem uso aqui (shadcn, 21st, Claude Docs, Artifacts, um dos Chrome)
  podem ficar desativados em `/mcp`.

## Estrutura

```
index.html (Quem somos, entrada do site), inicio.html (home), 404.html   na raiz
paginas/                      agenda, assista, oracao, contribua, contato, entrar,
                              membro, admin, ministerios + ministerios/ (6 páginas)
assets/css/                   style, style-2-acabamento … style-5-vidro (site, 5 arquivos
                              em pilha, nesta ordem), area, ministerios, lumi
assets/js/                    main, conteudo, agenda, banco; conta, campos, area,
                              membro, chat, caixa; admin, admin-site, saude
assets/img/                   logo, artes/
dados/                        novidades.json, videos.json, aovivo.json, reels.json
scripts/                      atualizar_novidades.py, atualizar_youtube.py, atualizar_reels.py
docs/                         SUPABASE, NOVIDADES, supabase*.sql, emails/, HISTORICO-DECISOES
```

Caminhos: raiz `assets/...`; em `paginas/` `../assets/...`; em `paginas/ministerios/`
`../../assets/...`. O `<nav>` se repete em cada HTML (sem include): **mudar em todas**. O mesmo vale para os 5 `<link>` do site
(`style.css` … `style-5-vidro.css`), sempre juntos e nessa ordem.
Menu: Quem somos, A igreja, Ministérios, Agenda, Assista, Oração, Contribua, Contato + botão
Entrar (vira "Minha área" com sessão). O site abre em "Quem somos" (`index.html`); a home é
  `inicio.html` (aba "A igreja").
Aba: sempre só `IBVS`, em todas as páginas. Rodapé só na home.

## Visual

- **Tema escuro único** (sem botão claro/escuro): fundo `#1B1714`, cartões `#26211D`,
  barra `#231E1A`, texto `#F6EFE6`, secundário `#B5A89D`. Laranja `--ambar #D96E30`
  (nunca em degradê; nunca atrás de texto pequeno: botão com texto branco usa
  `--sol-fundo #B8541D`). Uma cor só além dos neutros, sem azul.
- Títulos em **Brygada 1918** (`--serif`), texto e botões em **Figtree**; Lumi usa
  Fredoka, Imersão usa Anton.
- **Liquid Glass** (seções 11bk a 11bn, em `style-5-vidro.css`): vidro só nas camadas que
  flutuam e se tocam (navbar, menu do celular, cartão do próximo encontro, botões
  secundários, abas). Cartões de conteúdo têm só brilho leve, sem desfoque. Borda de
  luz pelo `::after` (`--vidro-luz`, `--vidro-aro`). Sem manchas laranja nos cartões.
- **Abertura da home**: foto única da Bíblia (`banner-home-2000.jpg` / `-1200.jpg`)
  à direita, esmaecendo para o título; botões "Planeje sua visita" (→ Agenda) e
  "Assistir última mensagem" (sem ícone; abre o culto ao vivo mais recente).
  Páginas internas: a mesma foto atrás da navbar (seção 11bg), posição fixa.
  Sem sol, sem montanha, sem vinheta, sem contagem regressiva no próximo encontro.
- **Movimento mínimo**: entre páginas só um esmaecimento de 0,22 s (antiga e nova
  juntas, sem espera); sem outra animação de entrada; nada surge ao rolar. Sem elástico nos botões.
  Tudo respeita `prefers-reduced-motion`.
- Espaçamento pelos tokens `--e1`…`--e6`, `--respiro`, `--meio-vao`.
- Cada ministério tem `<body class="tema-NOME">` (tokens em `ministerios.css`).
  Arca, Imersão e Lumi têm paleta própria; Valiosas (mulheres), Louvor e Ação social
  seguem o marrom da igreja. Nunca escrever `rgba(244,131,51,…)` direto: usar
  `rgba(var(--ambar-rgb), .3)`.

## Armadilhas

- Especificidade: regra `.proximo p` vence `.proximo__hora` num `<p>`; escrever
  `.bloco .bloco__modificador`. Usar `:nth-of-type` se houver `<span>` antes.
- O CSS é uma pilha de camadas (seções 11xx, `:not(#_)`): **editar a regra que já
  existe** em vez de empilhar outra. Antes de apagar CSS, conferir a classe com busca
  e lembrar que algumas são montadas em JS (`dados/novidades.json`).
- Nome de variável novo em `main.js` pode colidir (mesmo escopo): buscar antes.
- Ao trocar um `.jpg` que tem `.webp` ou `-320/-450` ao lado, refazer a versão leve.
- SVG com `width:200%` precisa de `max-width:none`.

## Dados e automação

- **Vídeos:** `dados/aovivo.json` (`[id, título, descrição, filtro, data]`, mais novo
  primeiro) é a lista da página Assista e do botão da última mensagem.
  `scripts/atualizar_youtube.py` acrescenta os novos; roda a cada 3 h por
  `.github/workflows/youtube.yml` **depois do push**. `dados/videos.json` é reserva.
- **Reels:** `scripts/atualizar_reels.py` grava `dados/reels.json` e as capas em
  `assets/img/artes/reels/`; `main.js` põe os novos no alto da grade das páginas
  Arca, Imersão e Mulheres. Precisa dos secrets `IG_TOKEN_ARCA`, `IG_TOKEN_IMERSAO`,
  `IG_TOKEN_VALIOSAS` (**ainda não criados; nunca testado com a API real**).
- **Culto ao vivo:** `main.js` consulta a API do YouTube no navegador e mostra o aviso `.transmissao`
  (seção 11bx). Só funciona com `CHAVE_YOUTUBE` preenchida (chave travada para o endereço do site).
- **Novidades** da home: `dados/novidades.json` (posts com `#site`), `docs/NOVIDADES.md`.
- **Agenda, avisos, textos e vídeos editáveis** pelo admin vêm do Supabase
  (`assets/js/banco.js`, `conteudo.js`, `docs/SUPABASE.md`). Texto editável novo leva
  `data-texto="pagina.chave"`. Hierarquia: administrador > pastor > líder > membro.
  Conta nova só vale depois de aprovada. Pedido de oração: só pastor e administrador.
  No SQL Editor, sempre nomear e salvar a consulta.
- Instagram/YouTube e qualquer link externo abrem em outra aba (`target="_blank" rel="noopener"`).
- Fotos de crianças e adolescentes só com autorização dos responsáveis.

## Dados reais conhecidos

PIX: CNPJ 31.366.714/0001-41; Itaú ag. 9249, conta 33571-3. Endereço: Rua Compositor
Raul Valença, 73, Dois Unidos, Recife/PE, 52160-295. Programação: dom 10h30 e 18h30,
ter 14h, qua 19h30, sáb 06h e 19h30. Imersão: todo terceiro sábado, 19h. Versículos na
NVI® (© Biblica), só trechos curtos.

## Antes de dizer que terminou

1. Sem erro no console; 2. sem rolagem horizontal em 390 px; 3. foco visível pelo
teclado e Esc fecha o menu; 4. menu ou rodapé mudado: replicar em todas as páginas.
