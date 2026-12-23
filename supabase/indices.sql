-- Avisos "Unindexed foreign keys" (desempenho). Cria um índice pra cada ligação entre tabelas
-- (foreign key) do schema public que ainda não tem. Não muda dados nem permissões.
-- Pode rodar de novo quando surgirem tabelas novas: o que já tem índice é pulado.
-- A aba "Messages" lista cada índice criado.

do $$
declare
  fk record;
  nome text;
  n int := 0;
begin
  for fk in
    select t.relname as tabela,
           c.conkey,
           (select string_agg(quote_ident(a.attname), ', ' order by k.ord)
              from unnest(c.conkey) with ordinality k(attnum, ord)
              join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum) as colunas,
           (select string_agg(a.attname, '_' order by k.ord)
              from unnest(c.conkey) with ordinality k(attnum, ord)
              join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum) as colunas_nome
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    where c.contype = 'f'
      and c.connamespace = 'public'::regnamespace
      -- pula se algum índice já começa por essas colunas
      and not exists (
        select 1 from pg_index i
        where i.indrelid = c.conrelid
          and (string_to_array(i.indkey::text, ' ')::int2[])[1:cardinality(c.conkey)] @> c.conkey
          and (string_to_array(i.indkey::text, ' ')::int2[])[1:cardinality(c.conkey)] <@ c.conkey
      )
  loop
    nome := left(fk.tabela || '_' || fk.colunas_nome || '_idx', 63);
    execute format('create index if not exists %I on public.%I (%s)', nome, fk.tabela, fk.colunas);
    n := n + 1;
    raise notice 'índice criado: % (%)', fk.tabela, fk.colunas_nome;
  end loop;
  raise notice 'Pronto: % índice(s) criado(s).', n;
end $$;
