-- IBVS: novidades e avisos. Colar no Supabase em "SQL Editor" e clicar em "Run".
-- Pode rodar de novo sem problema. Antes disto, o supabase.sql já precisa ter sido rodado.

create table if not exists public.avisos (
  id      bigint generated always as identity primary key,
  titulo  text not null check (char_length(titulo) between 1 and 80),
  texto   text not null default '' check (char_length(texto) <= 500),
  imagem  text not null default '',
  link    text not null default '' check (link = '' or link like 'https://%'),
  publico text not null default 'todos' check (publico in ('todos', 'membros')),
  ate     date not null,
  criado  timestamptz not null default now()
);

alter table public.avisos enable row level security;

-- visitante vê só o que é para todo mundo e ainda está no ar (data do Recife)
drop policy if exists "visitante le avisos" on public.avisos;
create policy "visitante le avisos" on public.avisos for select to anon
  using (publico = 'todos' and ate >= (now() at time zone 'America/Recife')::date);
-- quem entrou na conta vê também os de membros
drop policy if exists "membro le avisos" on public.avisos;
create policy "membro le avisos" on public.avisos for select to authenticated
  using (ate >= (now() at time zone 'America/Recife')::date);
-- só o administrador publica, muda, apaga (e vê os vencidos)
drop policy if exists "admin muda avisos" on public.avisos;
create policy "admin muda avisos" on public.avisos for all to authenticated
  using (public.meu_papel() = 'admin') with check (public.meu_papel() = 'admin');

revoke all on public.avisos from anon, authenticated;
grant select on public.avisos to anon, authenticated;
grant insert, update, delete on public.avisos to authenticated;

-- lugar dos cartazes: qualquer um abre a imagem, só o administrador envia ou apaga
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cartazes', 'cartazes', true, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "admin ve cartazes" on storage.objects;
create policy "admin ve cartazes" on storage.objects for select to authenticated
  using (bucket_id = 'cartazes' and public.meu_papel() = 'admin');
drop policy if exists "admin envia cartazes" on storage.objects;
create policy "admin envia cartazes" on storage.objects for insert to authenticated
  with check (bucket_id = 'cartazes' and public.meu_papel() = 'admin');
drop policy if exists "admin apaga cartazes" on storage.objects;
create policy "admin apaga cartazes" on storage.objects for delete to authenticated
  using (bucket_id = 'cartazes' and public.meu_papel() = 'admin');
