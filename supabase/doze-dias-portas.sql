-- Bora Bibliar · 12 dias de oração: as 12 portas (página /12-dias/portas/)
-- Rodar DEPOIS do doze-dias.sql: SQL Editor → New query → colar tudo → Run.
-- O conteúdo das portas fica em outro arquivo, privado (não vai pro GitHub).
--
-- Regras:
--  * Só quem se inscreveu abre as portas (e-mail + WhatsApp da inscrição).
--  * Cada porta só sai do servidor a partir da meia-noite (horário de Brasília) do seu dia:
--    1/1/2027 abre o dia 1, 2/1 abre o dia 2... Antes disso, o texto não chega ao navegador.
--  * Os e-mails em doze_dias_config.previa veem todas as portas antes (para revisar).
--  * "Cumpri o desafio" e as visitas do dia ficam guardados para a lista de engajamento.

create table if not exists public.doze_dias_portas (
  dia int primary key check (dia between 1 and 12),
  mes text not null,
  tema text not null,
  leitura text not null,          -- ex.: 'Mateus 6:25-34'
  devocional text not null,       -- parágrafos separados por linha em branco
  desafio text not null,
  motivo_oracao text not null,
  oracao text not null,
  pergunta text not null
);
alter table public.doze_dias_portas enable row level security;
revoke all on public.doze_dias_portas from anon, authenticated;

create table if not exists public.doze_dias_desafios (
  inscricao_id bigint not null references public.doze_dias_inscricoes on delete cascade,
  dia int not null check (dia between 1 and 12),
  em timestamptz not null default now(),
  primary key (inscricao_id, dia)
);
alter table public.doze_dias_desafios enable row level security;
revoke all on public.doze_dias_desafios from anon, authenticated;

-- Abriu a página no dia da porta (conta só no próprio dia).
create table if not exists public.doze_dias_visitas (
  inscricao_id bigint not null references public.doze_dias_inscricoes on delete cascade,
  dia int not null check (dia between 1 and 12),
  em timestamptz not null default now(),
  primary key (inscricao_id, dia)
);
alter table public.doze_dias_visitas enable row level security;
revoke all on public.doze_dias_visitas from anon, authenticated;

alter table public.doze_dias_config add column if not exists previa text[] not null default '{}';

-- Quem é a pessoa (e-mail + últimos 8 números do WhatsApp). null se não achar.
create or replace function public._doze_dias_pessoa(p_email text, p_telefone text) returns bigint
language sql stable security definer set search_path = public as $$
  select id from public.doze_dias_inscricoes
  where email = lower(trim(coalesce(p_email, '')))
    and char_length(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g')) >= 8
    and right(telefone, 8) = right(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g'), 8)
  order by id limit 1;
$$;
revoke all on function public._doze_dias_pessoa(text, text) from public, anon, authenticated;

-- Dia que já está liberado hoje (0 = ainda não começou, 12 = todas abertas).
create or replace function public._doze_dias_liberado() returns int
language sql stable as $$
  select greatest(0, least(12, ((now() at time zone 'America/Sao_Paulo')::date - date '2027-01-01') + 1));
$$;
revoke all on function public._doze_dias_liberado() from public, anon, authenticated;

create or replace function public.abrir_portas_12_dias(p_email text, p_telefone text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint := public._doze_dias_pessoa(p_email, p_telefone);
  v_hoje int := public._doze_dias_liberado();
  v_previa boolean;
  v_liberado int;
begin
  if v_id is null then raise exception 'NAO_ENCONTRADO'; end if;
  select lower(trim(p_email)) = any (previa) into v_previa from public.doze_dias_config where id = 1;
  v_liberado := case when coalesce(v_previa, false) then 12 else v_hoje end;

  if v_hoje between 1 and 12 and not coalesce(v_previa, false) then
    insert into public.doze_dias_visitas (inscricao_id, dia) values (v_id, v_hoje) on conflict do nothing;
  end if;

  return jsonb_build_object(
    'nome', (select split_part(nome, ' ', 1) from public.doze_dias_inscricoes where id = v_id),
    'hoje', v_hoje,
    'liberado', v_liberado,
    'previa', coalesce(v_previa, false),
    'grupo', (select link_grupo from public.doze_dias_config where id = 1),
    'cumpridos', coalesce((select jsonb_agg(dia order by dia) from public.doze_dias_desafios where inscricao_id = v_id), '[]'::jsonb),
    'portas', coalesce((select jsonb_agg(to_jsonb(p) order by p.dia) from public.doze_dias_portas p where p.dia <= v_liberado), '[]'::jsonb)
  );
end $$;
revoke all on function public.abrir_portas_12_dias(text, text) from public;
grant execute on function public.abrir_portas_12_dias(text, text) to anon, authenticated;

-- Marca (p_feito = true) ou desmarca o desafio de um dia já aberto. Devolve a lista de dias cumpridos.
create or replace function public.cumprir_desafio_12_dias(p_email text, p_telefone text, p_dia int, p_feito boolean default true) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint := public._doze_dias_pessoa(p_email, p_telefone);
  v_liberado int := public._doze_dias_liberado();
begin
  if v_id is null then raise exception 'NAO_ENCONTRADO'; end if;
  if exists (select 1 from public.doze_dias_config where id = 1 and lower(trim(p_email)) = any (previa)) then v_liberado := 12; end if;
  if p_dia is null or p_dia < 1 or p_dia > v_liberado then raise exception 'PORTA_FECHADA'; end if;
  if p_feito then
    insert into public.doze_dias_desafios (inscricao_id, dia) values (v_id, p_dia) on conflict do nothing;
  else
    delete from public.doze_dias_desafios where inscricao_id = v_id and dia = p_dia;
  end if;
  return coalesce((select jsonb_agg(dia order by dia) from public.doze_dias_desafios where inscricao_id = v_id), '[]'::jsonb);
end $$;
revoke all on function public.cumprir_desafio_12_dias(text, text, int, boolean) from public;
grant execute on function public.cumprir_desafio_12_dias(text, text, int, boolean) to anon, authenticated;

-- Lista de engajamento (Table Editor → doze_dias_engajamento). Só no painel do Supabase.
create or replace view public.doze_dias_engajamento as
select i.nome, i.email, i.telefone,
       (select count(*) from public.doze_dias_desafios d where d.inscricao_id = i.id)::int as desafios_cumpridos,
       (select count(*) from public.doze_dias_visitas v where v.inscricao_id = i.id)::int as dias_que_abriu_no_dia,
       (select string_agg(d.dia::text, ', ' order by d.dia) from public.doze_dias_desafios d where d.inscricao_id = i.id) as quais_desafios,
       i.aceite_em as inscrito_em
from public.doze_dias_inscricoes i
order by desafios_cumpridos desc, dias_que_abriu_no_dia desc, i.nome;
revoke all on public.doze_dias_engajamento from anon, authenticated;
alter view public.doze_dias_engajamento set (security_invoker = true);
