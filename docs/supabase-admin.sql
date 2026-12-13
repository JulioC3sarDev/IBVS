-- IBVS: ministérios e tela de administração. Colar no Supabase em "SQL Editor" e clicar em "Run".
-- Pode rodar de novo sem problema. Antes disto, o supabase.sql já precisa ter sido rodado.

-- 1) Ministérios de cada pessoa. O site não dá a ninguém permissão de alterar direto esta coluna.
alter table public.perfis
  add column if not exists ministerios text[] not null default '{}'
  check (ministerios <@ array['imersao', 'arca', 'lumi', 'mulheres', 'louvor', 'acao-social']);

-- 2) Lista de quem tem conta, com e-mail. Só o administrador recebe.
create or replace function public.pessoas()
returns table (id uuid, nome text, email text, tempo text, nascimento date, papel public.papel, ministerios text[])
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.meu_papel() is distinct from 'admin'::public.papel then
    raise exception 'Só o administrador.';
  end if;
  return query
    select p.id, p.nome, u.email::text, p.tempo, p.nascimento, p.papel, p.ministerios
    from public.perfis p join auth.users u on u.id = p.id
    order by lower(p.nome);
end $$;

-- 3) Mudar papel e ministérios. Só o administrador; o papel de administrador não se dá nem se tira por aqui.
create or replace function public.definir_pessoa(alvo uuid, novo public.papel, novos text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  atual public.papel;
begin
  if public.meu_papel() is distinct from 'admin'::public.papel then
    raise exception 'Só o administrador.';
  end if;
  select p.papel into atual from public.perfis p where p.id = alvo for update;
  if atual is null then raise exception 'Pessoa não encontrada.'; end if;
  if novo is null or (novo is distinct from atual and 'admin'::public.papel in (novo, atual)) then
    raise exception 'O papel de administrador só muda pelo SQL.';
  end if;
  update public.perfis p set papel = novo, ministerios = coalesce(novos, '{}') where p.id = alvo;
end $$;

revoke all on function public.pessoas() from public, anon;
revoke all on function public.definir_pessoa(uuid, public.papel, text[]) from public, anon;
grant execute on function public.pessoas() to authenticated;
grant execute on function public.definir_pessoa(uuid, public.papel, text[]) to authenticated;

-- 4) Virar administrador (trocar o e-mail). Depois, sair da conta no site e entrar de novo.
update public.perfis set papel = 'admin'
  where id = (select id from auth.users where email = 'SEU_EMAIL_AQUI');
