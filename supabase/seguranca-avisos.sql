-- Ajustes dos avisos de segurança (Advisors) do Supabase. Não muda nada no uso do Hub.
-- Rode uma vez no SQL Editor.

-- 1) "Function Search Path Mutable": fixa onde as funções procuram as tabelas.
alter function public.reset_keyword_time() set search_path = public;
alter function public._doze_dias_liberado() set search_path = public;

-- 2) "Extension in Public": tira o unaccent (usado pra comparar a palavra-chave do encontro
--    sem acento) do schema public e avisa a função de presença onde ele foi parar.
create schema if not exists extensions;
alter extension unaccent set schema extensions;
alter function public.marcar_presenca(text, text) set search_path = public, extensions;

-- 3) Funções de gatilho (rodam sozinhas quando alguém cria conta): ninguém precisa chamá-las direto.
revoke execute on function public.check_allowed_email() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 4) Verificações de admin/plano: só quem está logado precisa delas (as regras de acesso usam).
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.tem_completo() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.tem_completo() to authenticated;
