-- IBVS: conta nova precisa de aprovação, pedido de oração só para pastores e administrador,
-- e escala/participantes de célula salvos de uma vez só. Pode rodar de novo sem problema.
-- Antes disto: supabase-chat.sql. Se rodar de novo o completo, o lideres ou o respostas, rode este depois.

/* ---- 1) Aprovação de contas ---- */
do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'perfis' and column_name = 'aprovado') then
    alter table public.perfis add column aprovado boolean not null default false;
    update public.perfis set aprovado = true;   -- quem já tinha conta continua dentro
  end if;
end $$;

-- conta bloqueada ou ainda não aprovada não tem papel: as regras que pedem papel recusam
create or replace function public.meu_papel() returns public.papel
language sql stable security definer set search_path = '' as $$
  select case when bloqueado or not (aprovado or papel = 'admin') then null else papel end
  from public.perfis where id = auth.uid()
$$;
create or replace function public.meus_ministerios() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce((select ministerios from public.perfis
                   where id = auth.uid() and not bloqueado and (aprovado or papel = 'admin')), '{}')
$$;

-- sem aprovação, a pessoa vê só o que um visitante veria
drop policy if exists "membro le avisos" on public.avisos;
create policy "membro le avisos" on public.avisos for select to authenticated using (
  autor = auth.uid() or (ate >= (now() at time zone 'America/Recife')::date and case
    when publico = 'todos' and grupo = '' and celula is null then true
    when public.meu_papel() is null then false
    when celula is null then grupo = '' or grupo = any (public.meus_ministerios())
    else celula = any (public.celulas_onde_estou()) end));

drop function if exists public.pessoas();
create function public.pessoas()
returns table (id uuid, nome text, email text, tempo text, nascimento date, papel public.papel, ministerios text[], bloqueado boolean, aprovado boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.meu_papel() is distinct from 'admin'::public.papel then raise exception 'Só o administrador.'; end if;
  return query
    select p.id, p.nome, u.email::text, p.tempo, p.nascimento, p.papel, p.ministerios, p.bloqueado, p.aprovado
    from public.perfis p join auth.users u on u.id = p.id
    order by p.aprovado, lower(p.nome);
end $$;

create or replace function public.aprovar_pessoa(alvo uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.conferir_alvo(alvo);
  update public.perfis set aprovado = true where id = alvo;
end $$;

/* ---- 2) Pedido de oração: só pastor e administrador ---- */
drop policy if exists "ver mensagens" on public.mensagens;
create policy "ver mensagens" on public.mensagens for select to authenticated using (
  usuario = auth.uid() or public.meu_papel() >= 'pastor'
  or (public.meu_papel() = 'lider' and tipo = 'servir' and ministerio = any (public.meus_ministerios()))
  or (public.lidero_celula() and tipo = 'celula' and celula = any (public.celulas_que_lidero())));
drop policy if exists "marcar lida" on public.mensagens;
create policy "marcar lida" on public.mensagens for update to authenticated using (
  public.meu_papel() >= 'pastor'
  or (public.meu_papel() = 'lider' and tipo = 'servir' and ministerio = any (public.meus_ministerios()))
  or (public.lidero_celula() and tipo = 'celula' and celula = any (public.celulas_que_lidero())));

create or replace function public.pedido_que_cuido(pedido bigint) returns public.mensagens
language plpgsql stable security definer set search_path = '' as $$
declare m public.mensagens;
begin
  select * into m from public.mensagens where id = pedido;
  if m.id is null or not coalesce(
       public.meu_papel() >= 'pastor'
       or (public.meu_papel() = 'lider' and m.tipo = 'servir' and m.ministerio = any (public.meus_ministerios()))
       or (public.lidero_celula() and m.tipo = 'celula' and m.celula = any (public.celulas_que_lidero())), false) then
    raise exception 'Esse pedido não é seu.';
  end if;
  if m.usuario is null then raise exception 'Essa pessoa não tem conta: responda pelo contato.'; end if;
  return m;
end $$;

create or replace function public.aceitar_pedido(pedido bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.mensagens := public.pedido_que_cuido(pedido);
begin
  if not exists (select 1 from public.perfis p where p.id = m.usuario and (p.aprovado or p.papel = 'admin')) then
    raise exception 'A conta dessa pessoa ainda não foi aprovada. Peça ao administrador para aprovar antes.';
  end if;
  if m.tipo = 'servir' and m.ministerio <> '' then
    if (select p.papel from public.perfis p where p.id = m.usuario) = 'lider' then
      raise exception 'Essa pessoa é líder de ministério: peça ao administrador para marcar.';
    end if;
    update public.perfis set ministerios = array_append(ministerios, m.ministerio)
    where id = m.usuario and not m.ministerio = any (ministerios);
  elsif m.tipo = 'celula' and m.celula is not null then
    insert into public.celula_membros (usuario, celula) values (m.usuario, m.celula)
    on conflict (usuario) do update set celula = excluded.celula;
  else
    raise exception 'Esse pedido não tem o que aceitar.';
  end if;
  update public.mensagens set aceito = true, lida = true where id = m.id;
end $$;

/* ---- 3) Apagar e gravar na mesma transação (se algo falha, nada muda) ----
   security invoker: valem as regras de acesso das próprias tabelas. */
create or replace function public.salvar_escala(p_ministerio text, p_data date, p_hora time, p_usuarios uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not coalesce(public.meu_papel() >= 'pastor'
     or (public.meu_papel() = 'lider' and p_ministerio = any (public.meus_ministerios())), false) then
    raise exception 'Sem permissão para essa escala.';
  end if;
  delete from public.escalas where ministerio = p_ministerio and data = p_data;
  insert into public.escalas (ministerio, data, hora, usuario)
    select p_ministerio, p_data, p_hora, u from unnest(p_usuarios) as u;
end $$;

create or replace function public.salvar_membros_celula(p_celula bigint, p_usuarios uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if public.meu_papel() is distinct from 'admin'::public.papel then raise exception 'Só o administrador.'; end if;
  delete from public.celula_membros where celula = p_celula or usuario = any (p_usuarios);
  insert into public.celula_membros (usuario, celula) select u, p_celula from unnest(p_usuarios) as u;
end $$;

revoke all on function public.pessoas(), public.aprovar_pessoa(uuid), public.salvar_escala(text, date, time, uuid[]),
  public.salvar_membros_celula(bigint, uuid[]) from public, anon;
grant execute on function public.pessoas(), public.aprovar_pessoa(uuid), public.salvar_escala(text, date, time, uuid[]),
  public.salvar_membros_celula(bigint, uuid[]) to authenticated;
