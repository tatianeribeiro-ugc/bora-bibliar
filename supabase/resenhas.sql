-- Resenhas da Biblioteca: troca a view reviews_public (alerta "Security Definer View") por uma função.
-- Mesmo resultado de antes, mas:
--   * só o Hub completo (ou admin) recebe as resenhas dos outros; no gratuito a aba já é trancada;
--   * resenhas de livros que a pessoa não pode ver (prateleira de presentes) não aparecem;
--   * cada pessoa sempre recebe as próprias resenhas.
-- Rode uma vez no SQL Editor do Supabase.

create or replace function public.resenhas()
returns table (id text, book_id text, text text, rating int, created_at timestamptz,
               author text, mine boolean, likes int, liked boolean)
language sql stable security definer set search_path = public as $$
  select r.id, r.book_id, r.text, r.rating, r.created_at, p.name,
         (r.user_id = auth.uid()),
         (select count(*) from public.review_likes l where l.review_id = r.id)::int,
         exists (select 1 from public.review_likes l where l.review_id = r.id and l.user_id = auth.uid())
  from public.reviews r
  join public.profiles p on p.id = r.user_id
  join public.books b on b.id = r.book_id
  where auth.uid() is not null
    and (r.user_id = auth.uid() or public.tem_completo())
    and (not b.gift or public.tem_completo());
$$;

revoke all on function public.resenhas() from public, anon;
grant execute on function public.resenhas() to authenticated;

drop view if exists public.reviews_public;
