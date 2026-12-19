# Site da IBVS — Igreja Batista Vale do Senhor

Dois Unidos, Recife/PE.
Instagram: @ibvsoficial · YouTube: @ibvs-igrejabatistavaledose6900

Site estático: HTML, CSS e JavaScript puros, sem build e sem dependências.
Abra o `index.html` no navegador para ver.

## Sistema visual: "o amanhecer"

A logo da igreja é um par de asas abrindo sobre um sol que nasce. O site segue
esse mesmo movimento: começa na noite da vinheta e vai clareando conforme a
pessoa desce a página. O arco do sol é o elemento que separa as seções, no
lugar de linhas retas.

**Cores** (todas no bloco `:root`, no topo do CSS — é só mexer ali):

| Token | Valor | Onde aparece |
|---|---|---|
| `--noite` | `#0b0806` | Topo da página, cabeçalho, rodapé |
| `--brasa` | `#8a4300` | Horários em destaque, data dos eventos |
| `--ambar` | `#ff9800` | **O laranja do 🧡** — botões, sublinhados, foco |
| `--ambar-meio` | `#f77e00` | Sombra do mesmo laranja |
| `--ambar-claro` | `#ffbd52` | Links e rótulos sobre fundo escuro |
| `--pedra` | `#e9e6e1` | Base clara, pé da página |
| `--grafite` | `#201c19` | Texto sobre fundo claro |

**A logo é vetor.** Fica como `<symbol>` no começo de cada página e é
reaproveitada com `<use>`, então é nítida em qualquer tamanho e assume a cor da
faixa onde está. `assets/img/logo.svg` é o mesmo desenho em arquivo.

**Tipos:** Bricolage Grotesque (títulos, horários, botões) e Source Serif 4
(texto corrido), carregados do Google Fonts. Sem internet, o navegador cai nas
fontes do sistema e o site continua legível.

## Estrutura

```
IBVS/
├── index.html          Abertura, próximo encontro, semana, primeira visita, eventos
├── paginas/            As outras páginas:
│   ├── sobre.html          História, missão, no que cremos, liderança
│   ├── ministerios.html    Lista dos ministérios com dia, horário e responsável
│   ├── ministerios/        Uma página por ministério
│   ├── agenda.html         Programação semanal + eventos
│   ├── oracao.html         Formulário de pedido de oração
│   ├── contribua.html      PIX e dados bancários
│   └── contato.html        Endereço, contatos, formulário e mapa
├── 404.html / robots.txt
├── CONTEUDO.md         Checklist do que ainda falta preencher
├── CLAUDE.md           Contexto para o Claude Code
└── assets/
    ├── css/style*.css  Estilo do site em 5 arquivos empilhados (tokens no topo de style.css)
    ├── js/main.js      Vinheta, menu, formulários, copiar PIX
    ├── img/            logo.svg, favicon e ícones
    └── video/          Versão antiga da vinheta (não é mais usada)
```

## Como editar

Tudo que falta preencher está marcado com `TROCAR` nos comentários do HTML, ou
aparece como `00h00`, `Nome do evento`, `(81) 00000-0000`.

- **Cores e fontes:** bloco `:root` no começo de `assets/css/style.css`.
- **Menu:** o `<nav>` se repete em cada página. Ao criar uma página nova,
  acrescente o link em todas.
- **Novo horário:** copie um bloco `.encontro`.
- **Novo evento:** copie um bloco `.evento`.
- **Novo ministério:** copie um `<li>` da `.lista-arco`.

## Abertura (vinheta)

É a vinheta dos vídeos do YouTube, redesenhada em CSS e SVG: os raios de
prisma, o estouro de luz e a logo se formando a partir da separação de cores
até assentar branca sobre a brasa.

As três camadas da logo (vermelha, verde e azul) somam em `mix-blend-mode:
screen` — quando se encontram, dão branco. É a mesma física da aberração
cromática do vídeo, e por ser vetor fica nítida em qualquer tela.

- Dura 4,2 s — variável `--tempo` na regra `.vinheta` do CSS
- Roda **uma vez por sessão** do navegador. Para rodar sempre, troque a linha
  do `sessionStorage` em `main.js` por `var jaViu = false;`
- Tem botão "Pular abertura" e é desligada para quem usa "reduzir movimento"

A versão antiga em vídeo foi removida.

## Pendências técnicas

- **Formulários** de oração e contato vão para Administração > Mensagens (tabela `mensagens`).
- **Mapa** em `contato.html` já mostra a localização da igreja, com os botões
  "Traçar rota" e "Abrir no Google Maps".
- **Hospedagem:** por ser estático, roda de graça no GitHub Pages, Netlify ou
  Vercel.

## Acessibilidade

Contraste conferido nas duas faixas, foco visível em tudo que é clicável, menu
operável pelo teclado (Esc fecha), `prefers-reduced-motion` respeitado e
nenhuma rolagem horizontal no celular.


## Ministérios

Cada ministério tem a sua página em `paginas/ministerios/` (Imersão, Arca, Lumi, Mulheres, Louvor, Ação social) com cores e arte próprias. Para editar dia, horário e líder, procure `TROCAR` dentro da página dele e no cartão em `ministerios.html`.
