-- Bora Bibliar · Assistente com IA (Ester e Paulo)
-- Rodar UMA vez no Supabase: menu SQL Editor → New query → colar tudo → Run.
--
-- Regras:
--  * As conversas NÃO ficam no banco: ficam só no aparelho de cada pessoa.
--  * O banco guarda só quantas mensagens cada pessoa mandou no mês (para o limite mensal).
--  * A declaração de fé (instruções da IA) fica em ai_config, que ninguém lê pelo app:
--    só a função "assistente" (no servidor) acessa.

-- ============ Contagem de mensagens por mês ============
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  month text not null, -- 'AAAA-MM'
  count int not null default 0,
  primary key (user_id, month)
);
alter table public.ai_usage enable row level security;
-- cada pessoa vê só a própria contagem; quem grava é o servidor
create policy "vê o próprio uso" on public.ai_usage for select to authenticated using (user_id = auth.uid());

-- Soma 1 mensagem de forma segura (sem contar duas vezes quando chegam juntas).
create or replace function public.ai_usage_add(p_user uuid, p_month text) returns int
language sql security definer set search_path = public as $$
  insert into public.ai_usage (user_id, month, count) values (p_user, p_month, 1)
  on conflict (user_id, month) do update set count = public.ai_usage.count + 1
  returning count;
$$;
revoke execute on function public.ai_usage_add(uuid, text) from public, anon, authenticated;
grant execute on function public.ai_usage_add(uuid, text) to service_role;

-- ============ Instruções da IA ============
create table if not exists public.ai_config (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.ai_config enable row level security;
-- sem nenhuma regra de acesso: o app não lê nem grava; só o servidor.
