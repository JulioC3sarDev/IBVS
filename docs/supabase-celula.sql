-- IBVS: o encontro da célula. O líder escreve o tema; quem é da célula diz se vai.
-- Colar no Supabase em "SQL Editor" e clicar em "Run". Pode rodar de novo sem problema.
-- Antes disto: supabase-escalas.sql.

create table if not exists public.celula_temas (
  celula bigint not null references public.celulas (id) on delete cascade,
  data   date not null,
  tema   text not null check (char_length(tema) between 1 and 200),
  primary key (celula, data)
);
create table if not exists public.celula_presencas (
  celula  bigint not null references public.celulas (id) on delete cascade,
  data    date not null,
  usuario uuid not null references public.perfis (id) on delete cascade,
  vai     boolean not null,
  primary key (celula, data, usuario)
);
-- sem regra de acesso direto: só pelas funções abaixo, que conferem quem está pedindo
alter table public.celula_temas enable row level security;
alter table public.celula_presencas enable row level security;
revoke all on public.celula_temas, public.celula_presencas from anon, authenticated;

-- o que aparece na aba: tema, minha resposta, quantos vão e (para quem lidera) a lista
create or replace function public.encontro_celula(p_celula bigint, p_data date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare lidera boolean;
begin
  if not coalesce(p_celula = any (public.celulas_onde_estou()) or public.meu_papel() >= 'pastor', false) then
    raise exception 'Essa célula não é sua.';
  end if;
  lidera := coalesce(p_celula = any (public.celulas_que_lidero()) or public.meu_papel() >= 'pastor', false);
  return jsonb_build_object(
    'tema', (select t.tema from public.celula_temas t where t.celula = p_celula and t.data = p_data),
    'minha', (select p.vai from public.celula_presencas p where p.celula = p_celula and p.data = p_data and p.usuario = auth.uid()),
    'confirmados', (select count(*) from public.celula_presencas p where p.celula = p_celula and p.data = p_data and p.vai),
    'lista', case when lidera then (
      select coalesce(jsonb_agg(jsonb_build_object('nome', pf.nome, 'vai', p.vai) order by pf.nome), '[]')
      from public.celula_membros m join public.perfis pf on pf.id = m.usuario
      left join public.celula_presencas p on p.celula = m.celula and p.usuario = m.usuario and p.data = p_data
      where m.celula = p_celula) end);
end $$;

create or replace function public.responder_presenca(p_celula bigint, p_data date, p_vai boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(p_celula = any (public.celulas_onde_estou()), false) then raise exception 'Essa célula não é sua.'; end if;
  if p_data < (now() at time zone 'America/Recife')::date or p_data > current_date + 14 then raise exception 'Data fora do próximo encontro.'; end if;
  insert into public.celula_presencas (celula, data, usuario, vai) values (p_celula, p_data, auth.uid(), p_vai)
  on conflict (celula, data, usuario) do update set vai = excluded.vai;
end $$;

-- tema vazio apaga
create or replace function public.definir_tema(p_celula bigint, p_data date, p_tema text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(p_celula = any (public.celulas_que_lidero()) or public.meu_papel() >= 'pastor', false) then
    raise exception 'Só quem lidera a célula.';
  end if;
  if coalesce(btrim(p_tema), '') = '' then
    delete from public.celula_temas where celula = p_celula and data = p_data;
  else
    insert into public.celula_temas (celula, data, tema) values (p_celula, p_data, left(btrim(p_tema), 200))
    on conflict (celula, data) do update set tema = excluded.tema;
  end if;
end $$;

revoke execute on function public.encontro_celula(bigint, date), public.responder_presenca(bigint, date, boolean),
  public.definir_tema(bigint, date, text) from public, anon;
grant execute on function public.encontro_celula(bigint, date), public.responder_presenca(bigint, date, boolean),
  public.definir_tema(bigint, date, text) to authenticated;
