# IBVS — core
Static site (HTML/CSS/JS puro, sem build/npm/framework). Igreja Batista Vale do Senhor, Recife/PE. Idioma do projeto: português (classes, vars, comentários, commits).
- Páginas na raiz (index, sobre, ministerios, agenda, oracao, contribua, contato, 404); assets em `assets/{css/style.css,js/main.js,img,video}`. Sem pasta `pages/`.
- `CLAUDE.md` na raiz é a fonte de verdade de convenções/identidade; ler antes de mexer.
- Público: Android, dados limitados -> peso e legibilidade mobile primeiro.
- Dados faltantes: marcador `<!-- TROCAR: ... -->`; nunca inventar horário, endereço, CNPJ, PIX, pastor, data.
- Nav e rodapé duplicados em cada HTML (sem include): alterar em todas.
- Sem dependência nova sem perguntar.
- Regras do usuário: sempre usar Serena e a skill frontend-design.
- Convenções e armadilhas: `mem:conventions`. Checklist de término: `mem:task_completion`. Comandos: `mem:suggested_commands`. Stack: `mem:tech_stack`.
