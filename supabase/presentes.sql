-- Prateleira de presentes da Biblioteca: livros exclusivos do Hub completo.
-- Rodar UMA vez no SQL Editor do Supabase, depois do planos.sql. Pode rodar de novo sem problema.
--
-- No plano gratuito o banco NÃO entrega esses livros (nem o nome): o app só fica sabendo
-- quantos presentes existem e mostra lombadas-surpresa. Quem tem o Hub completo vê tudo.

alter table public.books add column if not exists gift boolean not null default false;

drop policy if exists "logados leem" on public.books;
create policy "logados leem" on public.books for select to authenticated
  using (not gift or public.tem_completo());

create or replace function public.qtd_presentes() returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.books where gift and auth.uid() is not null;
$$;
revoke all on function public.qtd_presentes() from public, anon;
grant execute on function public.qtd_presentes() to authenticated;

-- Os 3 presentes (clássicos em domínio público; o PDF entra quando a tradução estiver pronta).
insert into public.books (id, title, author, color, position, gift) values
  ('presente-spurgeon', 'Tudo pela Graça', 'Charles Spurgeon', 'gold', 1000, true),
  ('presente-murray', 'Com Cristo na Escola da Oração', 'Andrew Murray', 'wine', 1001, true),
  ('presente-blackstone', 'Jesus Está Voltando', 'W. E. Blackstone', 'teal', 1002, true)
on conflict (id) do nothing;
