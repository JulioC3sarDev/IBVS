-- IBVS: contas e papéis. Colar no Supabase em "SQL Editor" e clicar em "Run" (uma vez só).
-- Rodado no projeto da igreja em 13/12/2026. Não rodar de novo: daria erro de "já existe".

-- a ordem importa: quem vem depois manda mais
create type public.papel as enum ('membro', 'lider', 'pastor', 'admin');

create table public.perfis (
  id         uuid primary key references auth.users (id) on delete cascade,
  nome       text not null default '',
  nascimento date,
  tempo      text not null default '',
  papel      public.papel not null default 'membro',
  criado     timestamptz not null default now()
);

alter table public.perfis enable row level security;

-- cada conta nova ganha um perfil de membro. O papel NUNCA vem dos dados do cadastro.
create function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome, nascimento, tempo)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'nome', ''), 120),
    case when new.raw_user_meta_data ->> 'nascimento' ~ '^\d{4}-\d{2}-\d{2}$'
         then (new.raw_user_meta_data ->> 'nascimento')::date end,
    left(coalesce(new.raw_user_meta_data ->> 'tempo', ''), 40)
  );
  return new;
end $$;

create trigger ao_criar_conta after insert on auth.users
  for each row execute function public.criar_perfil();

create function public.meu_papel() returns public.papel
language sql stable security definer set search_path = '' as $$
  select papel from public.perfis where id = auth.uid()
$$;

-- cada pessoa vê o próprio perfil; pastor e administrador veem todos
create policy "ver perfis" on public.perfis for select to authenticated
  using (id = auth.uid() or public.meu_papel() >= 'pastor');

create policy "editar o proprio perfil" on public.perfis for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ninguém mexe no próprio papel: só estas colunas podem ser alteradas pelo site
revoke all on public.perfis from anon, authenticated;
grant select on public.perfis to authenticated;
grant update (nome, nascimento, tempo) on public.perfis to authenticated;

-- promover ou tirar: só pastor e administrador, e só quem (e até onde) está abaixo deles
create function public.definir_papel(alvo uuid, novo public.papel) returns void
language plpgsql security definer set search_path = '' as $$
declare
  meu public.papel := public.meu_papel();
  atual public.papel;
begin
  select papel into atual from public.perfis where id = alvo for update;
  if atual is null then raise exception 'Pessoa não encontrada.'; end if;
  if meu is null or meu < 'pastor' or atual >= meu or novo >= meu then
    raise exception 'Sem permissão.';
  end if;
  update public.perfis set papel = novo where id = alvo;
end $$;

revoke all on function public.definir_papel(uuid, public.papel) from public, anon;
grant execute on function public.definir_papel(uuid, public.papel) to authenticated;
revoke all on function public.meu_papel() from public, anon;
grant execute on function public.meu_papel() to authenticated;
revoke all on function public.criar_perfil() from public, anon, authenticated;
