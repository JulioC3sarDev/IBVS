# Convenções
- Tudo em português; BEM em português: `.bloco__elemento`, `.bloco--variante` (ex. `.faixa--noite`, `.lista-arco`, `var(--ambar)`, `encerrar()`).
- CSS: seções numeradas com cabeçalho em comentário; token novo vai em `:root` no topo.
- Armadilha de especificidade: `.proximo p` (0,1,1) vence `.proximo__hora` (0,1,0) se for `<p>`. Para modificador `<p>` escrever `.bloco .bloco__modificador`. Com `<span class="so-leitor">` antes dos irmãos, usar `:nth-of-type`. `main > .faixa:not(:first-child)` é (0,2,1): exceções precisam de `main > .faixa.faixa--x`.
- Identidade "porta aberta" (redesign 2026-12): laranja da igreja #F48333 (--ambar), índigo --noite #15142A, fundos --pedra #F5F3F8. Texto sobre o laranja usa --tinta-sol (branco reprova contraste). Fontes: Bricolage Grotesque + Figtree.
- Seções = folhas empilhadas (margem negativa + cantos arredondados); cabeçalho é pílula flutuante sobre a abertura (`.alvorada` com margin-top -76px). Forma recorrente: arco de porta.
- Nomes das redes: Imersão (jovens; só em ministerios.html, sem página própria), Arca (homens), Lumi (crianças), Rede de mulheres.
- Vinheta nova (2026-12): porta que se abre, 4,4s; animationend da logo borbulha até `.vinheta__porta`. Testar congelando com `document.getAnimations()` após limpar `sessionStorage` `ibvs-vinheta`.
- Pendências: formulários não enviam; mapa em contato.html já aponta para a igreja (-7.988558, -34.9187438), endereço real já preenchido (Rua Compositor Raul Valença, 73, CEP 52160-295); `assets/video/` obsoleto; dados reais marcados `TROCAR`.
