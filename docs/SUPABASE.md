# Ligar o Supabase

Passo a passo para as contas e os papéis passarem a valer de verdade.

**Situação em 13/12/2026:** projeto ligado, "Confirm email" ativo, envio de e-mail próprio (SMTP)
configurado, e os SQL das seções 2, 7, 8, 9, 10 e 11 já rodados. O que falta: acrescentar em
Redirect URLs o endereço definitivo do site, quando houver.

## 1. Criar o projeto

1. Entre em supabase.com e crie a sua conta. Ative a **verificação em duas etapas**.
2. Crie um projeto (região: **South America (São Paulo)**). Guarde a senha do banco em lugar seguro.

## 2. Criar as tabelas

Em **SQL Editor**, cole todo o conteúdo de `docs/supabase.sql` e clique em **Run**.

## 3. Ajustar o login

- **Authentication > Sign In / Providers > Email:** deixe **Confirm email** ligado.
- **Authentication > URL Configuration > Redirect URLs:** acrescente o endereço da página
  `entrar.html` (no computador: `http://127.0.0.1:5500/paginas/entrar.html`).

## 4. Passar os dois dados para o site

Em **Project Settings > API**, copie:

- o **endereço do projeto** (`https://....supabase.co`);
- a chave **anon** ou **publishable**.

Eles vão em `assets/js/banco.js`. A chave **service_role** ou **secret** nunca vai
para o site nem para conversa nenhuma.

## 5. E-mails com a cara do site

No plano grátis, o Supabase só deixa editar os e-mails depois de ligar um envio próprio (SMTP).
Com uma conta Gmail (de preferência uma da igreja, porque o endereço aparece para os membros):

1. Ative a verificação em duas etapas na conta Google e crie uma **senha de app** em
   `myaccount.google.com/apppasswords`.
2. No Supabase, **Authentication > Emails > SMTP Settings**: host `smtp.gmail.com`, porta `465`,
   usuário e "sender email" = o endereço do Gmail, senha = a senha de app,
   "sender name" = `IBVS · Vale do Senhor`. A senha de app só é digitada ali.
3. Em **Authentication > Emails > Templates**, cole o conteúdo inteiro do arquivo no modelo
   e ponha o assunto. Os modelos repetem o desenho do site; a logo vem de
   `assets/img/logo-email.png` no site publicado.

| Modelo (endereço no painel) | Assunto | Arquivo |
|---|---|---|
| `confirm-sign-up` | Confirme sua conta na IBVS | `docs/emails/confirmar-conta.html` |
| `invite-user` | Seu convite para a área do membro da IBVS | `docs/emails/convite.html` |
| `magic-link-or-otp` | Seu link para entrar na IBVS | `docs/emails/link-de-acesso.html` |
| `change-email-address` | Confirme o seu novo e-mail | `docs/emails/trocar-email.html` |
| `reset-password` | Crie uma senha nova | `docs/emails/trocar-senha.html` |
| `reauthentication` | Seu código de confirmação na IBVS | `docs/emails/codigo.html` |
| `password-changed` | Sua senha foi trocada | `docs/emails/aviso-senha.html` |
| `email-address-changed` | O e-mail da sua conta mudou | `docs/emails/aviso-email.html` |
| `phone-number-changed` | O telefone da sua conta mudou | `docs/emails/aviso-telefone.html` |
| `sign-in-method-linked` | Nova forma de entrar na sua conta | `docs/emails/aviso-acesso-novo.html` |
| `sign-in-method-removed` | Uma forma de entrar foi removida | `docs/emails/aviso-acesso-removido.html` |
| `mfa-method-added` | Verificação em duas etapas adicionada | `docs/emails/aviso-duas-etapas-nova.html` |
| `mfa-method-removed` | Verificação em duas etapas removida | `docs/emails/aviso-duas-etapas-removida.html` |

O que está entre `{{ }}` é preenchido pelo Supabase: não mexer. Os avisos de segurança
(`aviso-*`) só são enviados se a chave de cada um estiver ligada no painel.

## 6. Virar administrador

Depois de criar a sua conta pelo site e confirmar o e-mail, rode no **SQL Editor**, trocando
pelo seu e-mail:

```sql
update public.perfis set papel = 'admin'
where id = (select id from auth.users where email = 'SEU_EMAIL_AQUI');
```

## 7. Tela de administração

Rodar `docs/supabase-admin.sql` (com o seu e-mail no passo 4) e entrar de novo no site. No menu do perfil aparece
"Administração" (`paginas/admin.html`): quem tem conta, o papel e os ministérios de cada pessoa.

## 8. Agenda pelo site

Rodar `docs/supabase-agenda.sql`. Depois, em Administração > Agenda, mudar cultos e eventos.
O endereço e a chave do projeto ficam em `assets/js/banco.js`.

## 9. Novidades e avisos

Rodar `docs/supabase-avisos.sql` (cria a tabela e o lugar dos cartazes). Depois, em Administração > Avisos.

## 10. Limpeza de eventos

Rodar `docs/supabase-limpeza.sql` (cria o campo "Último dia" e a limpeza diária dos eventos que já passaram). Apagado não volta.

## 11. Mensagens, textos do site, vídeos, células e contas

Rodar `docs/supabase-completo.sql`. Libera, em Administração: Mensagens, Site, Vídeos, Células,
bloquear e apagar contas, e o registro de erros na aba Problemas.

## 12. Dois tipos de líder

Rodar `docs/supabase-lideres.sql`. Líder de ministério é o papel "Líder de ministério" em Pessoas; líder de célula é quem está como líder numa célula (Administração > Células).
