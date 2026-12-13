-- IBVS: apagar sozinho os eventos que já passaram. Colar no Supabase em "SQL Editor" e clicar em "Run".
-- Pode rodar de novo sem problema. Antes disto, o supabase-agenda.sql já precisa ter sido rodado.

-- 1) Último dia, para evento que dura mais de um (acampamento, conferência).
alter table public.eventos add column if not exists fim date check (fim >= data);

-- 2) Todo dia, logo depois da meia-noite do Recife (03:10 no relógio do banco), apaga o que já acabou.
create extension if not exists pg_cron;
select cron.schedule(
  'apagar-eventos-passados',
  '10 3 * * *',
  $$delete from public.eventos where coalesce(fim, data) < (now() at time zone 'America/Recife')::date$$
);

-- 3) Já limpa agora o que passou. Apagado não volta.
delete from public.eventos where coalesce(fim, data) < (now() at time zone 'America/Recife')::date;
