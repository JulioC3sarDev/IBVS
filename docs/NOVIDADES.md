# Novidades automáticas do Instagram

A seção "Novidades da igreja" da home lê `dados/novidades.json`. Todo dia, às 6h (Recife), uma rotina
do GitHub (`.github/workflows/novidades.yml`) busca as publicações dos perfis e atualiza esse arquivo e
as imagens em `assets/img/novidades/`. Cada cartão vale até a data do campo `ate` (sem ele, 60 dias);
sem nenhum em dia, ou se o arquivo não carregar, a seção não aparece.

## Quem decide o que aparece

Só entra no site a publicação cuja **legenda tiver a hashtag `#site`**. Assim a igreja escolhe o que
publicar e fotos de crianças e adolescentes não vão parar no site sem querer.
- 1ª linha da legenda = título; o resto = texto (as hashtags somem).
- A imagem é a da publicação (em vídeo, a capa). Os cartões ficam com os 6 mais recentes.

## Configuração (uma vez só)

Cada perfil (@ibvsoficial, @imersaoibvs, @arcaibvs, @lumi.ibvs) precisa ser **Comercial ou Criador**
(Instagram > Configurações > Tipo de conta). Depois, quem administra cada perfil:

1. Em developers.facebook.com, criar um app do tipo "Negócios" e adicionar o produto
   **API do Instagram** com login do Instagram.
2. Adicionar o perfil como testador/conta do app e gerar um **token de acesso de longa duração** (60 dias).
3. No GitHub, em Settings > Secrets and variables > Actions, criar um secret por perfil:
   `IG_TOKEN_IBVSOFICIAL`, `IG_TOKEN_IMERSAO`, `IG_TOKEN_ARCA`, `IG_TOKEN_LUMI`.
   Perfil sem secret é ignorado.
4. Na aba Actions, rodar "Atualizar novidades do Instagram" com **Run workflow** para testar.

O token é renovado a cada execução. Para o token novo ser guardado, crie também o secret `GH_PAT`: um token do GitHub (fine-grained, só este repositório, permissão "Secrets: read and write"). Sem ele, a rotina avisa e termina com erro quando o token mudar. Se ficar mais de 60 dias
parada, gere outro token. Tokens são senhas: nunca colocar no código nem no chat.

## Observações

- Os passos de configuração acima seguem a documentação da Meta e podem mudar de nome; a rotina
  só foi testada com respostas simuladas, não com a API real.
- Para trocar o horário, editar o `cron` do workflow. Para mudar a hashtag, `HASHTAG` no script.
- O Pages/hospedagem precisa servir o arquivo `dados/novidades.json` (qualquer hospedagem estática serve).
