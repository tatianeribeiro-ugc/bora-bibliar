-- Mural da Comunidade: troca a view public.mural (alerta "Security Definer View") por uma função.
-- Mesmo resultado de antes: texto de todos, nome só quando NÃO é anônimo, nunca o user_id.
-- Rode uma vez no SQL Editor do Supabase.

create or replace function public.mural_posts()
returns table (id text, kind text, text text, anonymous boolean, answered boolean, created_at timestamptz,
               author text, mine boolean, reactions int, reacted boolean)
language sql stable security definer set search_path = public as $$
  select w.id, w.kind, w.text, w.anonymous, w.answered, w.created_at,
         case when w.anonymous then null else p.name end,
         (w.user_id = auth.uid()),
         (select count(*) from public.wall_reactions r where r.post_id = w.id)::int,
         exists (select 1 from public.wall_reactions r where r.post_id = w.id and r.user_id = auth.uid())
  from public.wall_posts w
  join public.profiles p on p.id = w.user_id
  where auth.uid() is not null;
$$;

revoke all on function public.mural_posts() from public, anon;
grant execute on function public.mural_posts() to authenticated;

drop view if exists public.mural;

-- Lista de engajamento dos 12 dias (só no painel): passa a rodar com as permissões de quem consulta.
-- No painel do Supabase você entra como dono do banco, então continua vendo tudo; pelo app, nada.
alter view if exists public.doze_dias_engajamento set (security_invoker = true);
