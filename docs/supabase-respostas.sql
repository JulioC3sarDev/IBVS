-- IBVS: a liderança responde os pedidos pelo site e aceita quem quer servir ou entrar numa célula.
-- Colar no Supabase em "SQL Editor" e clicar em "Run". Pode rodar de novo sem problema.
-- Antes disto: supabase-lideres.sql.

alter table public.mensagens add column if not exists resposta text not null default '' check (char_length(resposta) <= 1000);
alter table public.mensagens add column if not exists respondido_por text not null default '';
alter table public.mensagens add column if not exists respondido_em timestamptz;
alter table public.mensagens add column if not exists aceito boolean not null default false;

-- quem manda o pedido não escolhe a resposta nem se foi aceito
create or replace function public.limpar_resposta() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.resposta := ''; new.respondido_por := ''; new.respondido_em := null; new.aceito := false;
  return new;
end $$;
drop trigger if exists ao_limpar_resposta on public.mensagens;
create trigger ao_limpar_resposta before insert on public.mensagens
  for each row execute function public.limpar_resposta();

-- o pedido, só para quem cuida dele (as mesmas regras de quem pode marcar como lido)
create or replace function public.pedido_que_cuido(pedido bigint) returns public.mensagens
language plpgsql stable security definer set search_path = '' as $$
declare m public.mensagens;
begin
  select * into m from public.mensagens where id = pedido;
  if m.id is null or not coalesce(
       public.meu_papel() >= 'pastor'
       or (public.meu_papel() = 'lider' and (m.tipo = 'oracao' or (m.tipo = 'servir' and m.ministerio = any (public.meus_ministerios()))))
       or (public.lidero_celula() and (m.tipo = 'oracao' or (m.tipo = 'celula' and m.celula = any (public.celulas_que_lidero())))), false) then
    raise exception 'Esse pedido não é seu.';
  end if;
  if m.usuario is null then raise exception 'Essa pessoa não tem conta: responda pelo contato.'; end if;
  return m;
end $$;

create or replace function public.responder_pedido(pedido bigint, texto text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.mensagens := public.pedido_que_cuido(pedido);
begin
  if coalesce(btrim(texto), '') = '' then raise exception 'Escreva a resposta.'; end if;
  update public.mensagens set resposta = left(btrim(texto), 1000), respondido_em = now(), lida = true,
    respondido_por = coalesce((select p.nome from public.perfis p where p.id = auth.uid()), '')
  where id = m.id;
end $$;

create or replace function public.aceitar_pedido(pedido bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.mensagens := public.pedido_que_cuido(pedido);
begin
  if m.tipo = 'servir' and m.ministerio <> '' then
    -- líder de ministério lidera o que está marcado nele: isso só o administrador decide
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

revoke execute on function public.pedido_que_cuido(bigint), public.responder_pedido(bigint, text),
  public.aceitar_pedido(bigint), public.limpar_resposta() from public, anon;
revoke execute on function public.pedido_que_cuido(bigint), public.limpar_resposta() from authenticated;
grant execute on function public.responder_pedido(bigint, text), public.aceitar_pedido(bigint) to authenticated;
