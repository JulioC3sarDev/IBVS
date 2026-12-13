-- IBVS: a conversa de cada célula. Só quem é da célula (e quem lidera) lê e escreve.
-- Colar no Supabase em "SQL Editor" e clicar em "Run". Pode rodar de novo sem problema.
-- Antes disto: supabase-celula.sql.

create table if not exists public.celula_mensagens (
  id      bigint generated always as identity primary key,
  celula  bigint not null references public.celulas (id) on delete cascade,
  usuario uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  nome    text not null default '',
  texto   text not null check (char_length(btrim(texto)) between 1 and 1000),
  criado  timestamptz not null default now()
);
create index if not exists celula_mensagens_por_celula on public.celula_mensagens (celula, id);
alter table public.celula_mensagens enable row level security;

-- quem manda não escolhe nome, autor nem hora; e há um limite contra enxurrada
create or replace function public.receber_conversa() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.usuario := auth.uid(); new.criado := now();
  new.nome := coalesce((select p.nome from public.perfis p where p.id = auth.uid()), '');
  if (select count(*) from public.celula_mensagens m where m.usuario = auth.uid() and m.criado > now() - interval '1 minute') >= 20 then
    raise exception 'Muitas mensagens seguidas. Espere um minuto.';
  end if;
  return new;
end $$;
drop trigger if exists ao_receber_conversa on public.celula_mensagens;
create trigger ao_receber_conversa before insert on public.celula_mensagens
  for each row execute function public.receber_conversa();
revoke execute on function public.receber_conversa() from public, anon, authenticated;

drop policy if exists "ler conversa" on public.celula_mensagens;
create policy "ler conversa" on public.celula_mensagens for select to authenticated
  using (celula = any (public.celulas_onde_estou()));
drop policy if exists "escrever conversa" on public.celula_mensagens;
create policy "escrever conversa" on public.celula_mensagens for insert to authenticated
  with check (usuario = auth.uid() and celula = any (public.celulas_onde_estou()));
-- cada um apaga a sua; quem lidera a célula apaga qualquer uma dela
drop policy if exists "apagar conversa" on public.celula_mensagens;
create policy "apagar conversa" on public.celula_mensagens for delete to authenticated using (
  (usuario = auth.uid() and celula = any (public.celulas_onde_estou())) or celula = any (public.celulas_que_lidero()));

revoke all on public.celula_mensagens from anon, authenticated;
grant select, delete on public.celula_mensagens to authenticated;
grant insert (celula, texto) on public.celula_mensagens to authenticated;
