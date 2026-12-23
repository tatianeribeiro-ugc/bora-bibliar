-- Planos do Hub: gratuito x completo. Rodar UMA vez no SQL Editor do Supabase
-- (depois do schema.sql e do materiais.sql). Pode rodar de novo sem problema.
--
-- Regras:
--  * Toda conta nasce no plano "gratis". Só a administração muda o plano (Configurações → membros).
--  * A administração sempre vê tudo.
--  * O conteúdo do Hub completo fica trancado AQUI no banco, não só escondido no site:
--      - PDF dos livros da Biblioteca (o gratuito vê o livro e o link de compra);
--      - Materiais e PDFs (lista e arquivos);
--      - Tatinha IA (a função "assistente" confere no servidor).

-- ============ Plano de cada pessoa ============
alter table public.profiles add column if not exists plano text not null default 'gratis'
  check (plano in ('gratis', 'completo'));
-- A pessoa não consegue mudar o próprio plano: o schema.sql só libera update de nome, igreja, bio e placar.

create or replace function public.tem_completo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and (role = 'admin' or plano = 'completo'));
$$;

-- ============ Biblioteca: link de compra aberto, PDF só no completo ============
alter table public.books add column if not exists buy_link text not null default ''
  check (buy_link = '' or buy_link ~* '^https://');

create table if not exists public.book_pdfs (
  book_id text primary key references public.books on delete cascade,
  link text not null check (link ~* '^https://')
);
alter table public.book_pdfs enable row level security;
drop policy if exists "completo lê" on public.book_pdfs;
drop policy if exists "admin gerencia" on public.book_pdfs;
create policy "completo lê" on public.book_pdfs for select to authenticated using (public.tem_completo());
create policy "admin gerencia" on public.book_pdfs for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Leva os links de PDF que já existiam para a tabela trancada e tira a coluna aberta.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'books' and column_name = 'link') then
    insert into public.book_pdfs (book_id, link)
      select id, link from public.books where link <> ''
      on conflict (book_id) do update set link = excluded.link;
    alter table public.books drop column link;
  end if;
end $$;

-- ============ Materiais e PDFs: só no completo ============
drop policy if exists "logados leem" on public.materials;
drop policy if exists "completo lê" on public.materials;
create policy "completo lê" on public.materials for select to authenticated using (public.tem_completo());

drop policy if exists "logados baixam materiais" on storage.objects;
drop policy if exists "completo baixa materiais" on storage.objects;
create policy "completo baixa materiais" on storage.objects for select to authenticated
  using (bucket_id = 'materiais' and public.tem_completo());

-- ============ Membros: lista com o plano + trocar o plano ============
drop function if exists public.lista_membros();
create function public.lista_membros()
returns table (email text, admin boolean, added_at timestamptz, cadastrado boolean, nome text, plano text)
language sql stable security definer set search_path = public as $$
  select a.email, a.admin, a.added_at, (u.id is not null), coalesce(p.name, ''), coalesce(p.plano, 'gratis')
  from public.allowed_emails a
  left join auth.users u on lower(u.email) = a.email
  left join public.profiles p on p.id = u.id
  where public.is_admin()
  order by a.added_at desc;
$$;
revoke all on function public.lista_membros() from public, anon;
grant execute on function public.lista_membros() to authenticated;

create or replace function public.definir_plano(p_email text, p_plano text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'SO_ADMIN'; end if;
  if p_plano not in ('gratis', 'completo') then raise exception 'PLANO_INVALIDO'; end if;
  update public.profiles p set plano = p_plano
    from auth.users u where u.id = p.id and lower(u.email) = lower(p_email);
end $$;
revoke all on function public.definir_plano(text, text) from public, anon;
grant execute on function public.definir_plano(text, text) to authenticated;
