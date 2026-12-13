-- IBVS: mensagens, textos do site, vídeos, células, bloqueio de contas e registro de erros.
-- Colar no Supabase em "SQL Editor" e clicar em "Run". Pode rodar de novo sem problema.
-- Depois deste, rode supabase-lideres.sql (ele troca algumas regras daqui).
-- Antes disto: supabase.sql, supabase-admin.sql, supabase-agenda.sql e supabase-avisos.sql.

/* ---- 1) Contas bloqueadas ---- */
alter table public.perfis add column if not exists bloqueado boolean not null default false;

-- conta bloqueada não tem papel: todas as regras passam a recusar
create or replace function public.meu_papel() returns public.papel
language sql stable security definer set search_path = '' as $$
  select case when bloqueado then null else papel end from public.perfis where id = auth.uid()
$$;
create or replace function public.meus_ministerios() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce((select ministerios from public.perfis where id = auth.uid() and not bloqueado), '{}')
$$;

drop function if exists public.pessoas();
create function public.pessoas()
returns table (id uuid, nome text, email text, tempo text, nascimento date, papel public.papel, ministerios text[], bloqueado boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.meu_papel() is distinct from 'admin'::public.papel then raise exception 'Só o administrador.'; end if;
  return query
    select p.id, p.nome, u.email::text, p.tempo, p.nascimento, p.papel, p.ministerios, p.bloqueado
    from public.perfis p join auth.users u on u.id = p.id
    order by lower(p.nome);
end $$;

-- ninguém bloqueia nem apaga a si mesmo ou outro administrador
create or replace function public.conferir_alvo(alvo uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare atual public.papel;
begin
  if public.meu_papel() is distinct from 'admin'::public.papel then raise exception 'Só o administrador.'; end if;
  select p.papel into atual from public.perfis p where p.id = alvo;
  if atual is null then raise exception 'Pessoa não encontrada.'; end if;
  if alvo = auth.uid() or atual = 'admin' then raise exception 'Conta de administrador não pode ser bloqueada nem apagada por aqui.'; end if;
end $$;

create or replace function public.bloquear_pessoa(alvo uuid, bloquear boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.conferir_alvo(alvo);
  update public.perfis set bloqueado = bloquear where id = alvo;
  update auth.users set banned_until = case when bloquear then now() + interval '100 years' end where id = alvo;
  if bloquear then delete from auth.sessions where user_id = alvo; end if;
end $$;

create or replace function public.excluir_pessoa(alvo uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.conferir_alvo(alvo);
  delete from auth.users where id = alvo;   -- o perfil vai junto
end $$;

/* ---- 2) Mensagens: oração, contato, quero servir, falar com o pastor, célula ---- */
create table if not exists public.mensagens (
  id         bigint generated always as identity primary key,
  tipo       text not null check (tipo in ('oracao', 'contato', 'servir', 'pastor', 'celula')),
  nome       text not null default '' check (char_length(nome) <= 120),
  contato    text not null default '' check (char_length(contato) <= 160),
  assunto    text not null default '' check (char_length(assunto) <= 80),
  texto      text not null check (char_length(texto) between 1 and 2000),
  ministerio text not null default '' check (ministerio in ('', 'imersao', 'arca', 'lumi', 'mulheres', 'louvor', 'acao-social')),
  usuario    uuid references auth.users (id) on delete set null,
  lida       boolean not null default false,
  criado     timestamptz not null default now()
);
alter table public.mensagens enable row level security;

-- quem manda não escolhe autor, data nem "lida"; e há um limite contra enxurrada
create or replace function public.receber_mensagem() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.usuario := auth.uid(); new.lida := false; new.criado := now();
  if new.tipo in ('servir', 'pastor', 'celula') and new.usuario is null then
    raise exception 'Entre na sua conta para enviar.';
  end if;
  if (select count(*) from public.mensagens m where m.criado > now() - interval '10 minutes') >= 40
     or (new.usuario is not null and (select count(*) from public.mensagens m where m.usuario = new.usuario and m.criado > now() - interval '10 minutes') >= 6) then
    raise exception 'Muitas mensagens seguidas. Espere alguns minutos e tente de novo.';
  end if;
  if new.usuario is not null and new.nome = '' then
    select p.nome, case when new.contato = '' then u.email else new.contato end into new.nome, new.contato
      from public.perfis p join auth.users u on u.id = p.id
      where p.id = new.usuario;
    new.nome := coalesce(new.nome, ''); new.contato := coalesce(new.contato, '');
  end if;
  return new;
end $$;
drop trigger if exists ao_receber_mensagem on public.mensagens;
create trigger ao_receber_mensagem before insert on public.mensagens
  for each row execute function public.receber_mensagem();

drop policy if exists "qualquer um manda" on public.mensagens;
create policy "qualquer um manda" on public.mensagens for insert to anon, authenticated with check (true);
-- quem mandou vê o que mandou; pastor e administrador veem tudo; líder vê os pedidos de oração
-- e quem quer servir no seu ministério
drop policy if exists "ver mensagens" on public.mensagens;
create policy "ver mensagens" on public.mensagens for select to authenticated using (
  usuario = auth.uid() or public.meu_papel() >= 'pastor'
  or (public.meu_papel() = 'lider' and (tipo = 'oracao' or (tipo = 'servir' and ministerio = any (public.meus_ministerios())))));
drop policy if exists "marcar lida" on public.mensagens;
create policy "marcar lida" on public.mensagens for update to authenticated using (
  public.meu_papel() >= 'pastor'
  or (public.meu_papel() = 'lider' and (tipo = 'oracao' or (tipo = 'servir' and ministerio = any (public.meus_ministerios())))));
drop policy if exists "apagar mensagens" on public.mensagens;
create policy "apagar mensagens" on public.mensagens for delete to authenticated using (public.meu_papel() >= 'pastor');
revoke all on public.mensagens from anon, authenticated;
grant insert on public.mensagens to anon, authenticated;
grant select, delete on public.mensagens to authenticated;
grant update (lida) on public.mensagens to authenticated;

/* ---- 3) Textos, fotos e contatos do site ---- */
create table if not exists public.textos (
  chave      text primary key check (chave ~ '^[a-z0-9.-]{1,60}$'),
  valor      text not null check (char_length(valor) between 1 and 4000),
  atualizado timestamptz not null default now()
);
alter table public.textos enable row level security;
drop policy if exists "todos leem textos" on public.textos;
create policy "todos leem textos" on public.textos for select to anon, authenticated using (true);
drop policy if exists "admin muda textos" on public.textos;
create policy "admin muda textos" on public.textos for all to authenticated
  using (public.meu_papel() = 'admin') with check (public.meu_papel() = 'admin');
revoke all on public.textos from anon, authenticated;
grant select on public.textos to anon, authenticated;
grant insert, update, delete on public.textos to authenticated;

/* ---- 4) Vídeos do Assista ---- */
create table if not exists public.videos (
  id     text primary key check (id ~ '^[A-Za-z0-9_-]{11}$'),
  titulo text not null check (char_length(titulo) between 1 and 120),
  texto  text not null default '' check (char_length(texto) <= 240),
  tag    text not null default 'Cultos' check (tag in ('Cultos', 'Conferências', 'Homens', 'Mulheres', 'Jovens')),
  criado timestamptz not null default now()
);
alter table public.videos enable row level security;
drop policy if exists "todos veem videos" on public.videos;
create policy "todos veem videos" on public.videos for select to anon, authenticated using (true);
drop policy if exists "admin muda videos" on public.videos;
create policy "admin muda videos" on public.videos for all to authenticated
  using (public.meu_papel() = 'admin') with check (public.meu_papel() = 'admin');
revoke all on public.videos from anon, authenticated;
grant select on public.videos to anon, authenticated;
grant insert, update, delete on public.videos to authenticated;

/* ---- 5) Células ---- */
create table if not exists public.celulas (
  id     bigint generated always as identity primary key,
  nome   text not null check (char_length(nome) between 1 and 60),
  dia    smallint not null default 0 check (dia between 0 and 6),
  hora   time,
  bairro text not null default '' check (char_length(bairro) <= 60),
  local  text not null default '' check (char_length(local) <= 160),   -- endereço: só quem é da célula vê
  lider  uuid references public.perfis (id) on delete set null
);
create table if not exists public.celula_membros (
  usuario uuid primary key references public.perfis (id) on delete cascade,   -- uma célula por pessoa
  celula  bigint not null references public.celulas (id) on delete cascade
);
alter table public.celulas enable row level security;
alter table public.celula_membros enable row level security;
drop policy if exists "admin muda celulas" on public.celulas;
create policy "admin muda celulas" on public.celulas for all to authenticated
  using (public.meu_papel() = 'admin') with check (public.meu_papel() = 'admin');
drop policy if exists "admin muda membros de celula" on public.celula_membros;
create policy "admin muda membros de celula" on public.celula_membros for all to authenticated
  using (public.meu_papel() = 'admin') with check (public.meu_papel() = 'admin');
revoke all on public.celulas, public.celula_membros from anon, authenticated;
grant select, insert, update, delete on public.celulas, public.celula_membros to authenticated;

-- para quem quer entrar numa célula: sem o endereço
create or replace function public.celulas_abertas()
returns table (id bigint, nome text, dia smallint, hora time, bairro text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.nome, c.dia, c.hora, c.bairro from public.celulas c where public.meu_papel() is not null order by c.nome
$$;
-- as células de quem pergunta; o líder (e pastor/admin) recebe também os nomes dos participantes
create or replace function public.minhas_celulas() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'nome', c.nome, 'dia', c.dia, 'hora', c.hora, 'bairro', c.bairro, 'local', c.local,
    'lider', (select p.nome from public.perfis p where p.id = c.lider),
    'sou_lider', c.lider = auth.uid(),
    'membros', case when c.lider = auth.uid() or public.meu_papel() >= 'pastor' then
      (select coalesce(jsonb_agg(p.nome order by p.nome), '[]') from public.celula_membros m join public.perfis p on p.id = m.usuario where m.celula = c.id) end
  ) order by c.nome), '[]')
  from public.celulas c
  where public.meu_papel() is not null
    and (c.lider = auth.uid() or public.meu_papel() >= 'pastor'
         or exists (select 1 from public.celula_membros m where m.celula = c.id and m.usuario = auth.uid()))
$$;

/* ---- 6) Avisos de líder e pastor ---- */
alter table public.avisos add column if not exists grupo text not null default ''
  check (grupo in ('', 'imersao', 'arca', 'lumi', 'mulheres', 'louvor', 'acao-social'));
alter table public.avisos add column if not exists autor uuid default auth.uid() references auth.users (id) on delete set null;
drop policy if exists "membro le avisos" on public.avisos;
create policy "membro le avisos" on public.avisos for select to authenticated using (
  autor = auth.uid() or (ate >= (now() at time zone 'America/Recife')::date
    and (grupo = '' or grupo = any (public.meus_ministerios()))));
-- líder avisa o próprio ministério; pastor avisa os membros. Sem cartaz e só para quem tem conta.
drop policy if exists "lideranca publica avisos" on public.avisos;
create policy "lideranca publica avisos" on public.avisos for insert to authenticated with check (
  autor = auth.uid() and publico = 'membros' and imagem = '' and (
    public.meu_papel() >= 'pastor' or (public.meu_papel() = 'lider' and grupo = any (public.meus_ministerios()))));
drop policy if exists "lideranca apaga o proprio" on public.avisos;
create policy "lideranca apaga o proprio" on public.avisos for delete to authenticated
  using (autor = auth.uid() and public.meu_papel() >= 'lider');

/* ---- 7) Erros no aparelho dos visitantes ---- */
create table if not exists public.erros (
  id       bigint generated always as identity primary key,
  pagina   text not null check (char_length(pagina) <= 120),
  mensagem text not null check (char_length(mensagem) <= 300),
  aparelho text not null default '' check (char_length(aparelho) <= 200),
  criado   timestamptz not null default now()
);
alter table public.erros enable row level security;
create or replace function public.receber_erro() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.criado := now();
  if (select count(*) from public.erros e where e.criado > now() - interval '1 hour') >= 100 then return null; end if;
  return new;
end $$;
drop trigger if exists ao_receber_erro on public.erros;
create trigger ao_receber_erro before insert on public.erros for each row execute function public.receber_erro();
drop policy if exists "qualquer um registra" on public.erros;
create policy "qualquer um registra" on public.erros for insert to anon, authenticated with check (true);
drop policy if exists "admin ve erros" on public.erros;
create policy "admin ve erros" on public.erros for select to authenticated using (public.meu_papel() = 'admin');
revoke all on public.erros from anon, authenticated;
grant insert on public.erros to anon, authenticated;
grant select on public.erros to authenticated;
select cron.schedule('apagar-erros-antigos', '20 3 * * *', $$delete from public.erros where criado < now() - interval '30 days'$$);

/* ---- 8) Quem pode chamar o quê ---- */
revoke all on function public.meu_papel(), public.meus_ministerios(), public.pessoas(), public.bloquear_pessoa(uuid, boolean),
  public.excluir_pessoa(uuid), public.celulas_abertas(), public.minhas_celulas() from public, anon;
grant execute on function public.meu_papel(), public.meus_ministerios(), public.pessoas(), public.bloquear_pessoa(uuid, boolean),
  public.excluir_pessoa(uuid), public.celulas_abertas(), public.minhas_celulas() to authenticated;
revoke all on function public.conferir_alvo(uuid), public.receber_mensagem(), public.receber_erro() from public, anon, authenticated;

/* ---- 9) Vídeos que já estavam no site (só na primeira vez) ---- */
insert into public.videos (id, titulo, texto, tag, criado)
select * from (values
  ('sXcTBNleJFc', 'De ruínas à restauração', 'Noite de Edificação com a missionária Edméia Williams.', 'Cultos', now() - interval '0 seconds'),
  ('p0MnLr0j-Fw', 'Conferência Uma Coisa Nova 2024', 'Culto da tarde com o Bispo Paulo Ortêncio Filho.', 'Conferências', now() - interval '1 seconds'),
  ('nMLjfGqogL0', 'Conferência Sobre Toda Carne 2023', 'Mensagem de Gustavo Zanotta.', 'Conferências', now() - interval '2 seconds'),
  ('6AxgsadSyek', 'Meninos perdidos em corpos masculinos', 'Mensagem do Pr. Anderson Silva.', 'Homens', now() - interval '3 seconds'),
  ('dWbxgb2Q2eA', 'Conferência Uma Coisa Nova 2024', 'Culto da manhã com Douglas Bataglião.', 'Conferências', now() - interval '4 seconds'),
  ('ekPfpogA75g', 'Conferência Uma Coisa Nova 2024', 'Culto da noite com Marcone Ferreira.', 'Conferências', now() - interval '5 seconds'),
  ('Fwk4KccUd0Y', 'Conferência Sobre Toda Carne 2023', 'Mensagem de Bruno Carvalho.', 'Conferências', now() - interval '6 seconds'),
  ('vvZzB0avITM', 'Conferência Sobre Toda Carne 2023', 'Mensagem de Elivelton Silva.', 'Conferências', now() - interval '7 seconds'),
  ('HeKiyAbZsyw', 'Seminário de Homens: Hombridade à luz da Bíblia', 'Mensagem de Ivson Pinheiro.', 'Homens', now() - interval '8 seconds'),
  ('knmZgjMO-xE', 'Seminário de Homens: Hombridade à luz da Bíblia', 'Mensagem de Ivo Pinheiro.', 'Homens', now() - interval '9 seconds'),
  ('269Lu1vppuc', 'Seminário de Homens: Hombridade à luz da Bíblia', 'Mensagem de Fagner Freitas.', 'Homens', now() - interval '10 seconds'),
  ('yMoQVHxl2lw', 'Seminário de Homens: Hombridade à luz da Bíblia', 'Mensagem de Davi Farias.', 'Homens', now() - interval '11 seconds'),
  ('RnpPczUu9xA', 'Cura da alma', 'Conferência Enche-me de Ti, episódio 1.', 'Mulheres', now() - interval '12 seconds'),
  ('TuOsxZ2Zwe8', 'Mulher transformada', 'Conferência Enche-me de Ti, episódio 2.', 'Mulheres', now() - interval '13 seconds'),
  ('v6r6C7MMrv8', 'Mulher perdoada', 'Conferência Enche-me de Ti, episódio final.', 'Mulheres', now() - interval '14 seconds'),
  ('PNMZJUIYX3g', 'Congresso de Mulheres Recomeçar 2019', 'Compacto do congresso.', 'Mulheres', now() - interval '15 seconds'),
  ('JUZLA9wTyv8', 'Retiro Imersão 2022: sessão 1', 'Mensagem de Bráulio Leal.', 'Jovens', now() - interval '16 seconds'),
  ('SeqZv9G-zTA', 'Retiro Imersão 2022: sessão 2', 'Mensagem de Everton Menorah.', 'Jovens', now() - interval '17 seconds'),
  ('BZ5hgmId3mE', 'Retiro Imersão 2022: sessão 3', 'Mensagem de Seed e Neto Araújo.', 'Jovens', now() - interval '18 seconds'),
  ('z5phUms3emQ', 'Retiro Imersão 2022: sessão 4', 'Mensagem do Pr. Eliezer.', 'Jovens', now() - interval '19 seconds'),
  ('S_RCIyL6RiA', 'Olha para mim!', 'Mensagem da missionária Edméia Williams, em maio de 2023.', 'Cultos', now() - interval '20 seconds'),
  ('IKOM81cNayM', 'Culto de celebração', 'Culto de 21 de março de 2021.', 'Cultos', now() - interval '21 seconds'),
  ('s-9DjurSrDc', 'Recado de fim de ano dos nossos pastores', 'Palavra dos pastores ao fim do ano.', 'Cultos', now() - interval '22 seconds')
) as v (id, titulo, texto, tag, criado)
where not exists (select 1 from public.videos);
