-- IBVS: cultos da semana e eventos. Colar no Supabase em "SQL Editor" e clicar em "Run".
-- Pode rodar de novo sem problema. Antes disto, o supabase.sql já precisa ter sido rodado.

create table if not exists public.encontros (
  id   bigint generated always as identity primary key,
  dia  smallint not null check (dia between 0 and 6),   -- 0 = domingo
  hora time not null,
  nome text not null check (char_length(nome) between 1 and 80),
  nota text not null default '' check (char_length(nota) <= 40)
);

create table if not exists public.eventos (
  id    bigint generated always as identity primary key,
  data  date not null,
  texto text not null check (char_length(texto) between 1 and 200)
);

alter table public.encontros enable row level security;
alter table public.eventos enable row level security;

-- qualquer visitante lê (é a agenda do site); só o administrador muda
drop policy if exists "ler encontros" on public.encontros;
create policy "ler encontros" on public.encontros for select to anon, authenticated using (true);
drop policy if exists "admin muda encontros" on public.encontros;
create policy "admin muda encontros" on public.encontros for all to authenticated
  using (public.meu_papel() = 'admin') with check (public.meu_papel() = 'admin');

drop policy if exists "ler eventos" on public.eventos;
create policy "ler eventos" on public.eventos for select to anon, authenticated using (true);
drop policy if exists "admin muda eventos" on public.eventos;
create policy "admin muda eventos" on public.eventos for all to authenticated
  using (public.meu_papel() = 'admin') with check (public.meu_papel() = 'admin');

revoke all on public.encontros, public.eventos from anon, authenticated;
grant select on public.encontros, public.eventos to anon, authenticated;
grant insert, update, delete on public.encontros, public.eventos to authenticated;

-- começa com o que já está no site (só se a tabela estiver vazia)
insert into public.encontros (dia, hora, nome, nota)
select * from (values
  (0::smallint, '10:30'::time, 'Culto de celebração', 'Manhã'),
  (0::smallint, '18:30'::time, 'Culto de celebração', 'Noite'),
  (2::smallint, '14:00'::time, 'Círculo de oração', ''),
  (3::smallint, '19:30'::time, 'Culto de edificação', ''),
  (6::smallint, '06:00'::time, 'Consagração', ''),
  (6::smallint, '19:30'::time, 'Redes', '')
) as inicial (dia, hora, nome, nota)
where not exists (select 1 from public.encontros);

insert into public.eventos (data, texto)
select * from (values
  ('2026-10-30'::date, 'Acampamento Imersão 2026, em Guabiraba (vai até 2 de novembro).'),
  ('2026-11-20'::date, 'Última Rede Lumi do ano, às 19h30.')
) as inicial (data, texto)
where not exists (select 1 from public.eventos);
