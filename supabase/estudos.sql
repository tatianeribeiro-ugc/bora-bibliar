-- Plano de estudos: seções (Comece aqui · Fundamentos · Trilhas extras) → módulos/trilhas → aulas.
-- Rode UMA vez no SQL Editor do Supabase (depois de planos.sql e materiais.sql).
-- Só o Hub completo vê; só a administração cria e edita. Aula em rascunho (publicada = false) só a administração vê.
-- O esqueleto abaixo entra como RASCUNHO: edite, coloque o vídeo e marque "publicada" pelo próprio Hub.

create table if not exists public.estudo_modulos (
  id text primary key,
  secao text not null check (secao in ('comece', 'fundamentos', 'extras')),
  grupo text not null default '',          -- só nas Trilhas extras: Livros da Bíblia, Personagens, Curiosidades...
  titulo text not null check (char_length(titulo) between 1 and 120),
  descricao text not null default '' check (char_length(descricao) <= 500),
  emoji text not null default '📖' check (char_length(emoji) <= 16),
  posicao int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.estudo_aulas (
  id text primary key,
  modulo_id text not null references public.estudo_modulos on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 160),
  video text not null default '' check (video = '' or video ~* '^https://'),
  ref text not null default '' check (char_length(ref) <= 160),        -- texto bíblico base
  resumo text not null default '' check (char_length(resumo) <= 4000),
  perguntas text not null default '' check (char_length(perguntas) <= 2000), -- uma pergunta por linha
  material_id text references public.materials on delete set null,
  duracao text not null default '' check (char_length(duracao) <= 20),
  posicao int not null default 0,
  publicada boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists estudo_aulas_modulo_id_idx on public.estudo_aulas (modulo_id);
create index if not exists estudo_aulas_material_id_idx on public.estudo_aulas (material_id);

alter table public.estudo_modulos enable row level security;
alter table public.estudo_aulas enable row level security;

drop policy if exists "completo lê módulos" on public.estudo_modulos;
drop policy if exists "admin cria módulos" on public.estudo_modulos;
drop policy if exists "admin edita módulos" on public.estudo_modulos;
drop policy if exists "admin apaga módulos" on public.estudo_modulos;
create policy "completo lê módulos" on public.estudo_modulos for select to authenticated using (public.tem_completo());
create policy "admin cria módulos" on public.estudo_modulos for insert to authenticated with check (public.is_admin());
create policy "admin edita módulos" on public.estudo_modulos for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin apaga módulos" on public.estudo_modulos for delete to authenticated using (public.is_admin());

drop policy if exists "completo lê aulas publicadas" on public.estudo_aulas;
drop policy if exists "admin cria aulas" on public.estudo_aulas;
drop policy if exists "admin edita aulas" on public.estudo_aulas;
drop policy if exists "admin apaga aulas" on public.estudo_aulas;
create policy "completo lê aulas publicadas" on public.estudo_aulas for select to authenticated
  using (public.is_admin() or (publicada and public.tem_completo()));
create policy "admin cria aulas" on public.estudo_aulas for insert to authenticated with check (public.is_admin());
create policy "admin edita aulas" on public.estudo_aulas for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin apaga aulas" on public.estudo_aulas for delete to authenticated using (public.is_admin());

-- ============ Esqueleto inicial (rascunho) ============
insert into public.estudo_modulos (id, secao, grupo, titulo, descricao, emoji, posicao) values
  ('comece', 'comece', '', 'Boas-vindas', 'Comece por aqui: conheça a comunidade, o Hub e onde pedir ajuda.', '👋', 1),

  ('f01', 'fundamentos', '', 'Como ler a Bíblia', 'O que é a Bíblia, como ela se organiza e como ler cada tipo de texto.', '📖', 1),
  ('f02', 'fundamentos', '', 'A grande história', 'O panorama da Bíblia do começo ao fim: Criação, Queda, aliança, Jesus e nova criação.', '🗺️', 2),
  ('f03', 'fundamentos', '', 'Quem é Deus', 'Trindade, atributos e nomes de Deus.', '✨', 3),
  ('f04', 'fundamentos', '', 'Jesus', 'Quem Ele disse ser, sua vida, a cruz e a ressurreição.', '✝️', 4),
  ('f05', 'fundamentos', '', 'Graça e salvação', 'Pecado, arrependimento, fé e a graça que nos alcança, salva e transforma.', '🕊️', 5),
  ('f06', 'fundamentos', '', 'Espírito Santo e santidade', 'Quem é o Espírito Santo, o fruto, os dons e o crescer na graça.', '🔥', 6),
  ('f07', 'fundamentos', '', 'Hábitos que aproximam de Deus', 'Oração, Palavra, jejum, louvor e descanso.', '🙏', 7),
  ('f08', 'fundamentos', '', 'Igreja e comunidade', 'Batismo, ceia, servir e caminhar junto.', '⛪', 8),
  ('f09', 'fundamentos', '', 'Fé no dia a dia', 'Trabalho, dinheiro, relacionamentos, emoções e decisões.', '🌿', 9),
  ('f10', 'fundamentos', '', 'Compartilhando a fé', 'Seu testemunho, evangelismo simples e discipulado.', '📣', 10),

  ('x-salmos', 'extras', 'Livros da Bíblia', 'Salmos', 'Orações e cânticos pra todas as estações da vida.', '🎵', 1),
  ('x-joao', 'extras', 'Livros da Bíblia', 'Evangelho de João', 'Os sinais e as palavras de Jesus, “para que vocês creiam”.', '💧', 2),
  ('x-filipenses', 'extras', 'Livros da Bíblia', 'Filipenses', 'A carta da alegria escrita de dentro da prisão.', '😊', 3),
  ('x-mulheres', 'extras', 'Personagens', 'Mulheres da Bíblia', 'Histórias de fé, coragem e recomeço.', '👑', 4),
  ('x-imperfeitos', 'extras', 'Personagens', 'Heróis imperfeitos', 'Davi, Pedro, Jonas, Elias: Deus usando gente como a gente.', '🦸', 5),
  ('x-curiosidades', 'extras', 'Curiosidades', 'Curiosidades da Bíblia', 'Como a Bíblia chegou até nós, lugares, costumes e detalhes que passam despercebidos.', '🔎', 6),
  ('x-pascoa', 'extras', 'Datas especiais', 'Semana Santa', 'Os últimos dias de Jesus, dia a dia, até a ressurreição.', '🌅', 7),
  ('x-natal', 'extras', 'Datas especiais', 'Natal', 'As profecias e a história do nascimento de Jesus.', '⭐', 8)
on conflict (id) do nothing;

insert into public.estudo_aulas (id, modulo_id, titulo, posicao) values
  ('comece-1', 'comece', 'Boas-vindas ao Bora Bibliar!', 1),
  ('comece-2', 'comece', 'O que é a nossa comunidade', 2),
  ('comece-3', 'comece', 'O que tem no Hub e como usar', 3),
  ('comece-4', 'comece', 'Suporte: como pedir ajuda', 4),

  ('f01-1', 'f01', 'O que é a Bíblia (e por que confiar nela)', 1),
  ('f01-2', 'f01', 'Como a Bíblia está organizada', 2),
  ('f01-3', 'f01', 'Os tipos de texto: história, poesia, profecia e cartas', 3),
  ('f01-4', 'f01', 'Contexto: ler sem tirar do lugar', 4),
  ('f01-5', 'f01', 'Traduções e ferramentas de estudo', 5),

  ('f02-1', 'f02', 'Criação: o mundo como Deus fez', 1),
  ('f02-2', 'f02', 'Queda: o que deu errado', 2),
  ('f02-3', 'f02', 'Abraão e a aliança', 3),
  ('f02-4', 'f02', 'Israel: êxodo, reis e profetas', 4),
  ('f02-5', 'f02', 'Jesus: o centro da história', 5),
  ('f02-6', 'f02', 'A Igreja e a nova criação', 6),

  ('f03-1', 'f03', 'Um só Deus em três pessoas', 1),
  ('f03-2', 'f03', 'Os atributos de Deus', 2),
  ('f03-3', 'f03', 'Os nomes de Deus', 3),
  ('f03-4', 'f03', 'Deus, o Pai que cuida', 4),

  ('f04-1', 'f04', 'Quem Jesus disse ser', 1),
  ('f04-2', 'f04', 'A vida e os ensinos de Jesus', 2),
  ('f04-3', 'f04', 'A cruz', 3),
  ('f04-4', 'f04', 'A ressurreição', 4),
  ('f04-5', 'f04', 'Jesus vai voltar', 5),

  ('f05-1', 'f05', 'O problema do pecado', 1),
  ('f05-2', 'f05', 'A graça que vem antes', 2),
  ('f05-3', 'f05', 'Arrependimento e fé', 3),
  ('f05-4', 'f05', 'Perdoados e aceitos: a justificação', 4),
  ('f05-5', 'f05', 'A certeza da salvação', 5),

  ('f06-1', 'f06', 'Quem é o Espírito Santo', 1),
  ('f06-2', 'f06', 'O fruto do Espírito', 2),
  ('f06-3', 'f06', 'Os dons do Espírito', 3),
  ('f06-4', 'f06', 'Santificação: crescer na graça', 4),

  ('f07-1', 'f07', 'Oração', 1),
  ('f07-2', 'f07', 'Leitura e meditação na Palavra', 2),
  ('f07-3', 'f07', 'Jejum', 3),
  ('f07-4', 'f07', 'Louvor e adoração', 4),
  ('f07-5', 'f07', 'Descanso', 5),

  ('f08-1', 'f08', 'O que é a igreja', 1),
  ('f08-2', 'f08', 'Batismo e Santa Ceia', 2),
  ('f08-3', 'f08', 'Servir com os seus dons', 3),
  ('f08-4', 'f08', 'Caminhar junto: comunhão e perdão', 4),

  ('f09-1', 'f09', 'Trabalho e propósito', 1),
  ('f09-2', 'f09', 'Dinheiro e generosidade', 2),
  ('f09-3', 'f09', 'Relacionamentos e família', 3),
  ('f09-4', 'f09', 'Emoções à luz da Palavra', 4),
  ('f09-5', 'f09', 'Decisões e a vontade de Deus', 5),

  ('f10-1', 'f10', 'O seu testemunho', 1),
  ('f10-2', 'f10', 'Evangelismo do jeito simples', 2),
  ('f10-3', 'f10', 'Discipular alguém', 3),
  ('f10-4', 'f10', 'Ide: a missão de todos', 4)
on conflict (id) do nothing;
