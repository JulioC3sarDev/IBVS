-- IBVS: escala de quem serve em cada dia. O líder de ministério (e o pastor) monta;
-- cada pessoa vê os próprios dias no calendário da área do membro.
-- Colar no Supabase em "SQL Editor" e clicar em "Run". Pode rodar de novo sem problema.
-- Antes disto: supabase-respostas.sql.

create table if not exists public.escalas (
  id         bigint generated always as identity primary key,
  ministerio text not null check (ministerio in ('imersao', 'arca', 'lumi', 'mulheres', 'louvor', 'acao-social')),
  data       date not null,
  hora       time,
  usuario    uuid not null references public.perfis (id) on delete cascade,
  unique (ministerio, data, usuario)
);
alter table public.escalas enable row level security;

create or replace function public.esta_no_ministerio(pessoa uuid, m text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis p where p.id = pessoa and not p.bloqueado and m = any (p.ministerios))
$$;
-- quem a liderança pode escalar: o líder, os ministérios dele; pastor e administrador, todos
create or replace function public.equipe_ministerios()
returns table (ministerio text, id uuid, nome text)
language sql stable security definer set search_path = '' as $$
  select m.nome, p.id, p.nome
  from unnest(case when public.meu_papel() >= 'pastor' then array['imersao', 'arca', 'lumi', 'mulheres', 'louvor', 'acao-social']
                   when public.meu_papel() = 'lider' then public.meus_ministerios() else '{}'::text[] end) as m(nome)
  join public.perfis p on m.nome = any (p.ministerios) and not p.bloqueado
  order by m.nome, lower(p.nome)
$$;

drop policy if exists "ver escala" on public.escalas;
create policy "ver escala" on public.escalas for select to authenticated using (
  usuario = auth.uid() or public.meu_papel() >= 'pastor'
  or (public.meu_papel() = 'lider' and ministerio = any (public.meus_ministerios())));
drop policy if exists "lideranca escala" on public.escalas;
create policy "lideranca escala" on public.escalas for insert to authenticated with check (
  public.esta_no_ministerio(usuario, ministerio) and (public.meu_papel() >= 'pastor'
  or (public.meu_papel() = 'lider' and ministerio = any (public.meus_ministerios()))));
drop policy if exists "lideranca tira da escala" on public.escalas;
create policy "lideranca tira da escala" on public.escalas for delete to authenticated using (
  public.meu_papel() >= 'pastor' or (public.meu_papel() = 'lider' and ministerio = any (public.meus_ministerios())));

revoke all on public.escalas from anon, authenticated;
grant select, insert, delete on public.escalas to authenticated;
revoke execute on function public.esta_no_ministerio(uuid, text), public.equipe_ministerios() from public, anon;
grant execute on function public.esta_no_ministerio(uuid, text), public.equipe_ministerios() to authenticated;
