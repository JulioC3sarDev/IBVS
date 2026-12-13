-- IBVS: dois tipos de líder. O de ministério tem o papel 'lider'; o de célula é quem está
-- marcado como líder numa célula (Administração > Células). Uma pessoa pode ser os dois.
-- Colar no Supabase em "SQL Editor" e clicar em "Run". Pode rodar de novo sem problema.
-- Depois deste vem o supabase-respostas.sql.
-- Antes disto: supabase-completo.sql (se rodar aquele de novo, rode este depois).

/* ---- 1) Quem lidera o quê ---- */
create or replace function public.celulas_que_lidero() returns bigint[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(c.id), '{}') from public.celulas c
  where c.lider = auth.uid() and public.meu_papel() is not null
$$;
create or replace function public.lidero_celula() returns boolean
language sql stable security definer set search_path = '' as $$
  select cardinality(public.celulas_que_lidero()) > 0
$$;
-- as células em que a pessoa está ou que lidera
create or replace function public.celulas_onde_estou() returns bigint[]
language sql stable security definer set search_path = '' as $$
  select public.celulas_que_lidero() || coalesce(array_agg(m.celula), '{}') from public.celula_membros m
  where m.usuario = auth.uid() and public.meu_papel() is not null
$$;
-- líder de ministério: os nomes de quem está nos ministérios dele
create or replace function public.participantes_ministerios() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(m.nome, (
    select coalesce(jsonb_agg(p.nome order by p.nome), '[]') from public.perfis p
    where not p.bloqueado and m.nome = any (p.ministerios))), '{}')
  from unnest(public.meus_ministerios()) as m(nome)
  where public.meu_papel() = 'lider'
$$;
revoke execute on function public.celulas_que_lidero(), public.lidero_celula(), public.celulas_onde_estou(),
  public.participantes_ministerios() from public, anon;
grant execute on function public.celulas_que_lidero(), public.lidero_celula(), public.celulas_onde_estou(),
  public.participantes_ministerios() to authenticated;

/* ---- 2) Pedidos: o líder de célula vê os de oração e quem quer entrar na célula dele ---- */
alter table public.mensagens add column if not exists celula bigint references public.celulas (id) on delete set null;

drop policy if exists "ver mensagens" on public.mensagens;
create policy "ver mensagens" on public.mensagens for select to authenticated using (
  usuario = auth.uid() or public.meu_papel() >= 'pastor'
  or (public.meu_papel() = 'lider' and (tipo = 'oracao' or (tipo = 'servir' and ministerio = any (public.meus_ministerios()))))
  or (public.lidero_celula() and (tipo = 'oracao' or (tipo = 'celula' and celula = any (public.celulas_que_lidero())))));
drop policy if exists "marcar lida" on public.mensagens;
create policy "marcar lida" on public.mensagens for update to authenticated using (
  public.meu_papel() >= 'pastor'
  or (public.meu_papel() = 'lider' and (tipo = 'oracao' or (tipo = 'servir' and ministerio = any (public.meus_ministerios()))))
  or (public.lidero_celula() and (tipo = 'oracao' or (tipo = 'celula' and celula = any (public.celulas_que_lidero())))));

/* ---- 3) Avisos para uma célula ---- */
alter table public.avisos add column if not exists celula bigint references public.celulas (id) on delete cascade;

drop policy if exists "membro le avisos" on public.avisos;
create policy "membro le avisos" on public.avisos for select to authenticated using (
  autor = auth.uid() or (ate >= (now() at time zone 'America/Recife')::date
    and case when celula is null then grupo = '' or grupo = any (public.meus_ministerios())
             else celula = any (public.celulas_onde_estou()) end));
drop policy if exists "lideranca publica avisos" on public.avisos;
create policy "lideranca publica avisos" on public.avisos for insert to authenticated with check (
  autor = auth.uid() and publico = 'membros' and imagem = '' and (
    (celula is null and (public.meu_papel() >= 'pastor'
      or (public.meu_papel() = 'lider' and grupo = any (public.meus_ministerios()))))
    or (celula is not null and grupo = '' and (public.meu_papel() >= 'pastor' or celula = any (public.celulas_que_lidero())))));
drop policy if exists "lideranca apaga o proprio" on public.avisos;
create policy "lideranca apaga o proprio" on public.avisos for delete to authenticated
  using (autor = auth.uid() and (public.meu_papel() >= 'lider' or public.lidero_celula()));
