-- Avisos "Auth RLS Initialization Plan" (desempenho, não segurança).
-- Troca auth.uid() / auth.jwt() / auth.role() por (select auth.uid()) etc. em todas as regras (policies)
-- do schema public, pra o banco perguntar "quem está logado?" uma vez por consulta, e não uma vez por linha.
-- Não muda quem vê o quê. Pode rodar mais de uma vez sem problema (o que já foi ajustado é pulado).
-- Rode no SQL Editor do Supabase; a aba "Messages" lista cada regra ajustada.

do $$
declare
  p record;
  q text;
  c text;
  cmd text;
  n int := 0;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
  loop
    -- só mexe onde ainda há auth.xxx() "solto" (sem o SELECT na frente)
    q := regexp_replace(p.qual,       '(?<!SELECT )auth\.(uid|jwt|role)\(\)', '(select auth.\1())', 'g');
    c := regexp_replace(p.with_check, '(?<!SELECT )auth\.(uid|jwt|role)\(\)', '(select auth.\1())', 'g');
    if q is not distinct from p.qual and c is not distinct from p.with_check then
      continue;
    end if;

    cmd := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    if q is not null then cmd := cmd || ' using (' || q || ')'; end if;
    if c is not null then cmd := cmd || ' with check (' || c || ')'; end if;
    execute cmd;
    n := n + 1;
    raise notice 'ajustada: % → %', p.tablename, p.policyname;
  end loop;
  raise notice 'Pronto: % regra(s) ajustada(s).', n;
end $$;
