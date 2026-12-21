-- Bora Bibliar · 12 dias de oração (página pública /12-dias/)
-- Rodar no Supabase: menu SQL Editor → New query → colar tudo → Run.
--
-- Regras:
--  * Qualquer pessoa pode se inscrever, sem ter conta no Hub.
--  * Ninguém lê a lista pelo site: só a administração (ou você, no painel do Supabase).
--  * O link do grupo fica só no banco e é entregue depois que a inscrição é salva.

create table if not exists public.doze_dias_inscricoes (
  id bigint generated always as identity primary key,
  nome text not null,
  email text not null,
  telefone text not null, -- só números, com código do país (Brasil = 55)
  aceita_novidades boolean not null default false,
  aceite_em timestamptz not null default now(),
  unique (email, telefone)
);
alter table public.doze_dias_inscricoes enable row level security;
drop policy if exists "admin vê inscrições" on public.doze_dias_inscricoes;
create policy "admin vê inscrições" on public.doze_dias_inscricoes for select to authenticated using (public.is_admin());
revoke all on public.doze_dias_inscricoes from anon, authenticated;
grant select on public.doze_dias_inscricoes to authenticated;

-- Uma linha só, com o link do grupo. Sem regra de acesso: o site não lê direto.
create table if not exists public.doze_dias_config (
  id int primary key default 1 check (id = 1),
  link_grupo text not null default '' check (link_grupo = '' or link_grupo like 'https://chat.whatsapp.com/%')
);
alter table public.doze_dias_config enable row level security;
revoke all on public.doze_dias_config from anon, authenticated;
insert into public.doze_dias_config (id) values (1) on conflict (id) do nothing;

-- Salva a inscrição e devolve o link do grupo ('' se o link ainda não foi colado).
create or replace function public.inscrever_12_dias(
  p_nome text, p_email text, p_telefone text, p_aceite boolean, p_novidades boolean default false
) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_nome text := regexp_replace(trim(coalesce(p_nome, '')), '\s+', ' ', 'g');
  v_email text := lower(trim(coalesce(p_email, '')));
  v_tel text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
begin
  if p_aceite is not true then raise exception 'ACEITE_OBRIGATORIO'; end if;
  if char_length(v_nome) not between 2 and 100 then raise exception 'NOME_INVALIDO'; end if;
  if char_length(v_email) > 200 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then raise exception 'EMAIL_INVALIDO'; end if;

  -- sem "+" na frente, é número do Brasil: põe o 55 se faltar
  if trim(coalesce(p_telefone, '')) not like '+%' then
    v_tel := ltrim(v_tel, '0');
    if char_length(v_tel) in (10, 11) then v_tel := '55' || v_tel; end if;
    if v_tel !~ '^55\d{10,11}$' then raise exception 'TELEFONE_INVALIDO'; end if;
  elsif char_length(v_tel) not between 8 and 15 then
    raise exception 'TELEFONE_INVALIDO';
  end if;

  insert into public.doze_dias_inscricoes (nome, email, telefone, aceita_novidades)
  values (v_nome, v_email, v_tel, coalesce(p_novidades, false))
  on conflict (email, telefone) do nothing;

  return coalesce((select link_grupo from public.doze_dias_config where id = 1), '');
end $$;
revoke all on function public.inscrever_12_dias(text, text, text, boolean, boolean) from public;
grant execute on function public.inscrever_12_dias(text, text, text, boolean, boolean) to anon, authenticated;
