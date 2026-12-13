# Área do membro da IBVS: plano de implementação

> **13/12/2026:** a área que vinha depois do login foi apagada para ser reformulada. O que está abaixo sobre telas vale como ideia, não como o que existe.

Versão 1, 13/12/2026. Hoje existe só uma demonstração (`paginas/entrar.html`): os dados são
inventados, ficam no aparelho e nada é enviado. Este plano é para ela passar a funcionar de verdade.

## 1. As ideias organizadas

### Quem usa

| Pessoa | O que faz |
|---|---|
| **Membro** | Vê a agenda, a mensagem do dia e a própria célula; pede para conversar com o pastor |
| **Voluntário** | É um membro que também serve: vê as escalas, confirma presença e fala com o líder |
| **Líder de célula** | Cadastra e aprova pessoas na célula; recebe os pedidos de conversa com o pastor |
| **Líder de ministério** | Aprova voluntários, monta as escalas e conversa com eles |
| **Pastor** | Atende os discípulos nas seções de conversa |
| **Secretaria** | Cria células, escolhe os líderes e cuida da agenda |

"Líder de ministério" e "Secretaria" não estavam na lista, mas alguém precisa montar as escalas
e nomear os líderes.

### Entrada na igreja

Há dois caminhos, que terminam no **mesmo cadastro** (o e-mail evita pessoa repetida):

1. **A própria pessoa entra:** informa nome, e-mail, há quanto tempo está na igreja ou se é novo
   convertido (com a data aproximada) e escolhe a célula, ou a célula em que já está. O líder aprova.
2. **O líder cadastra:** nome, data de nascimento, onde mora, e-mail e, se a igreja decidir manter,
   CPF e RG. A pessoa recebe um convite por e-mail e assume o cadastro.

O cadastro pede a data de nascimento, e a idade é calculada a partir dela (decidido em 13/12/2026).

### O que o membro recebe

- **Agenda** semanal, mensal e anual: os cultos da igreja e os encontros da célula.
- **Aniversário de conversão:** uma vez por mês, o membro e o líder são lembrados de quem faz anos
  de convertido naquele mês.
- **Mensagem bíblica diária** por e-mail, só para quem pedir.

### Conversa com o pastor

1. O discípulo escolhe a seção (novos convertidos, casais, jovens...).
2. Escreve o motivo.
3. O pedido vai para o líder, que aprova ou recusa.
4. Aprovado, a conversa abre.

### Voluntários

Pedido para servir, aprovação do líder, escalas, confirmação de presença e chat com o líder.

## 2. Decisões em aberto

O plano segue a coluna "Sugestão" até alguém decidir diferente.

| Pergunta | Sugestão | Por quê |
|---|---|---|
| A conversa com o pastor é privada ou em grupo? | Privada, organizada por seção | Assunto pessoal não deve ser lido por outros membros |
| Quem lê as mensagens? | Só o discípulo e o pastor. O líder vê apenas o pedido | Na demonstração, todo líder lê tudo; isso muda |
| Menor de 18 anos pode conversar em particular? | Não. Só com o responsável autorizando e acompanhando | Proteção de crianças e adolescentes, para eles e para a igreja |
| Guardamos CPF e RG? | Não, a menos que haja uso concreto | Ligados à fé da pessoa, um vazamento pesa mais (LGPD) |
| Quem escreve as mensagens diárias? | Pastor ou equipe, com pelo menos 30 para começar | A demonstração tem 7. Conferir o limite de uso da NVI |
| O lembrete de conversão é anual (no mês) ou de todo mês? | Anual, avisado no início do mês | A lista diz "cada mês tem lembrete" |

## 3. Como vai funcionar por dentro

- **Site:** continua estático, como hoje.
- **Servidor:** [Supabase](https://supabase.com) para login, banco de dados, permissões e chat.
  É uma dependência nova no projeto (só nas páginas da área do membro).
- **Login com e-mail e senha** (decidido em 13/12/2026).
- **E-mails:** um serviço de envio ([Brevo](https://www.brevo.com) ou [Resend](https://resend.com)),
  que exige um domínio da igreja.
- **E-mails com o visual da igreja** (confirmação de conta, convite, mensagem diária, lembretes). No
  Supabase grátis, projetos novos só podem editar os modelos com o serviço de envio próprio
  configurado, então ele entra já na etapa 1. Por causa disso o Supabase foi preferido ao
  Firebase, cujo painel limita a edição do texto. No plano grátis da Brevo, os e-mails levam a
  marca "Sent with Brevo".
- **Permissões no banco de dados,** não só na tela: cada papel só consegue ler o que é seu.

Principais dados: pessoas, células, ministérios, participações, escalas, encontros, pedidos,
conversas, mensagens, mensagens diárias e consentimentos.

O `area.js` de hoje precisa ser reorganizado: ele lê os dados na hora, direto do aparelho, e com
servidor tudo passa a esperar resposta. O desenho das telas é aproveitado.

## 4. Etapas

Cada etapa só começa quando a anterior passar no teste, sempre com dados inventados.

### Etapa 0: preparar
- [ ] Responder às decisões da seção 2.
- [ ] Criar a conta do Supabase com um e-mail da igreja.
- [ ] Registrar o domínio e escolher a hospedagem.
- [ ] Criar a conta do serviço de e-mail e verificar o domínio nele.
- [ ] Indicar um responsável pelos dados (LGPD) e a primeira célula do piloto.

**Pronto quando:** as contas existem e as decisões estão anotadas aqui.

### Etapa 1: entrar e se cadastrar
- [ ] Banco de pessoas, células e papéis, com as permissões.
- [x] Telas de login e cadastro (nome, data de nascimento, e-mail, tempo de igreja) e botão "Quero servir"
      nos ministérios. Funcionam em demonstração; o `assets/js/conta.js` já fala com o Supabase.
- [ ] Ligar o Supabase (endereço e chave pública no `conta.js`) e testar com contas de verdade.
- [x] "Esqueci a senha" (com servidor, envia o link por e-mail; falta testar com o Supabase).

- [ ] Antes de publicar: ligar o Supabase com **"Confirm email" ativo** (sem servidor o "Esqueci a senha" não envia nada; com a confirmação desligada o cadastro revela quais e-mails já têm conta).
- [ ] Foto de perfil (feita e depois apagada junto com a área antiga; decidir se volta e quem pode ver).
- [ ] Convite feito pelo líder.
- [ ] Aprovação de pessoas pelo líder.
- [ ] Tela da secretaria para criar células e nomear líderes.
- [ ] Aviso de privacidade, consentimento e pedido de exclusão da conta.

**Pronto quando:** um membro de teste não consegue ler dados de outra célula, nem forçando.

### Etapa 2: célula, agenda e aniversários
- [ ] Minha célula, com dia, local e participantes.
- [ ] Agenda semanal, mensal e anual com os encontros da célula.
- [ ] Aniversários de conversão do mês na tela.

**Pronto quando:** o líder muda o horário da célula e o membro vê no celular dele.

### Etapa 3: voluntários
- [ ] Pedido para servir, com aprovação (na demonstração, libera na hora).
- [ ] O líder cria e edita escalas.
- [ ] O voluntário confirma ou avisa que não pode.

**Pronto quando:** uma escala de domingo é montada e confirmada em dois celulares.

### Etapa 4: conversas
- [ ] Pedido com motivo e aprovação do líder.
- [ ] Conversa entre discípulo e pastor.
- [ ] Chat entre voluntários e líder.
- [ ] Aviso de mensagem nova por e-mail, sem o texto da mensagem.

**Pronto quando:** as mensagens chegam entre dois celulares e o líder não lê a conversa do pastor.

### Etapa 5: e-mails programados
- [ ] Mensagem bíblica diária, com link para parar de receber.
- [ ] Lembrete mensal de aniversários.

**Pronto quando:** os e-mails chegam por uma semana sem cair no spam.

### Etapa 6: piloto e lançamento
- [ ] Usar com uma célula por 2 a 4 semanas e ajustar.
- [ ] Ligar a cópia de segurança.
- [ ] Voltar o botão "Entrar" ao menu e abrir para as outras células.

## 5. Custos e limites

Conferir os valores nas páginas oficiais antes de contratar; vieram de buscas em 13/12/2026.

- **Supabase grátis:** o projeto é pausado após uma semana sem uso e **não tem cópia de segurança
  automática**. O plano pago custa cerca de US$ 25 por mês. Para o piloto, o grátis basta.
- **E-mail grátis:** Brevo, 300 por dia; Resend, 100 por dia. A mensagem diária conta um e-mail por
  pessoa, e a confirmação de conta também.
- **Domínio:** pago por ano.
- **Manutenção:** alguém precisa aprovar pedidos, montar escalas, escrever as mensagens e responder
  às conversas. Sem isso, a área fica vazia.

## 6. Fica para depois

Notificação no celular, contribuições pela área, lista de presença e relatórios.
