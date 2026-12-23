// Bíblia: livros, capítulos e a montagem dos planos de leitura (Agenda → Leitura).
// 66 livros, 1.189 capítulos (numeração das Bíblias em português).

const BIBLIA = [
  ['Gênesis', 50], ['Êxodo', 40], ['Levítico', 27], ['Números', 36], ['Deuteronômio', 34], ['Josué', 24], ['Juízes', 21], ['Rute', 4],
  ['1 Samuel', 31], ['2 Samuel', 24], ['1 Reis', 22], ['2 Reis', 25], ['1 Crônicas', 29], ['2 Crônicas', 36], ['Esdras', 10], ['Neemias', 13],
  ['Ester', 10], ['Jó', 42], ['Salmos', 150], ['Provérbios', 31], ['Eclesiastes', 12], ['Cantares', 8], ['Isaías', 66], ['Jeremias', 52],
  ['Lamentações', 5], ['Ezequiel', 48], ['Daniel', 12], ['Oseias', 14], ['Joel', 3], ['Amós', 9], ['Obadias', 1], ['Jonas', 4],
  ['Miqueias', 7], ['Naum', 3], ['Habacuque', 3], ['Sofonias', 3], ['Ageu', 2], ['Zacarias', 14], ['Malaquias', 4],
  ['Mateus', 28], ['Marcos', 16], ['Lucas', 24], ['João', 21], ['Atos', 28], ['Romanos', 16], ['1 Coríntios', 16], ['2 Coríntios', 13],
  ['Gálatas', 6], ['Efésios', 6], ['Filipenses', 4], ['Colossenses', 4], ['1 Tessalonicenses', 5], ['2 Tessalonicenses', 3], ['1 Timóteo', 6],
  ['2 Timóteo', 4], ['Tito', 3], ['Filemom', 1], ['Hebreus', 13], ['Tiago', 5], ['1 Pedro', 5], ['2 Pedro', 3], ['1 João', 5], ['2 João', 1],
  ['3 João', 1], ['Judas', 1], ['Apocalipse', 22],
];

// Ordem cronológica aproximada (os estudiosos divergem em alguns pontos): [livro, capítulo inicial, final].
const BIBLIA_CRONO = [
  ['Gênesis', 1, 11], ['Jó', 1, 42], ['Gênesis', 12, 50], ['Êxodo', 1, 40], ['Levítico', 1, 27], ['Números', 1, 36], ['Deuteronômio', 1, 34],
  ['Salmos', 90, 90], ['Josué', 1, 24], ['Juízes', 1, 21], ['Rute', 1, 4], ['1 Samuel', 1, 31], ['2 Samuel', 1, 24], ['1 Crônicas', 1, 29],
  ['Salmos', 1, 89], ['Salmos', 91, 150], ['1 Reis', 1, 11], ['2 Crônicas', 1, 9], ['Provérbios', 1, 31], ['Eclesiastes', 1, 12], ['Cantares', 1, 8],
  ['1 Reis', 12, 22], ['2 Reis', 1, 17], ['2 Crônicas', 10, 28], ['Obadias', 1, 1], ['Joel', 1, 3], ['Jonas', 1, 4], ['Amós', 1, 9], ['Oseias', 1, 14],
  ['Isaías', 1, 66], ['Miqueias', 1, 7], ['2 Reis', 18, 25], ['2 Crônicas', 29, 36], ['Naum', 1, 3], ['Sofonias', 1, 3], ['Habacuque', 1, 3],
  ['Jeremias', 1, 52], ['Lamentações', 1, 5], ['Ezequiel', 1, 48], ['Daniel', 1, 12], ['Esdras', 1, 6], ['Ageu', 1, 2], ['Zacarias', 1, 14],
  ['Ester', 1, 10], ['Esdras', 7, 10], ['Neemias', 1, 13], ['Malaquias', 1, 4],
  ['Mateus', 1, 28], ['Marcos', 1, 16], ['Lucas', 1, 24], ['João', 1, 21], ['Atos', 1, 14], ['Tiago', 1, 5], ['Gálatas', 1, 6], ['Atos', 15, 18],
  ['1 Tessalonicenses', 1, 5], ['2 Tessalonicenses', 1, 3], ['Atos', 19, 20], ['1 Coríntios', 1, 16], ['2 Coríntios', 1, 13], ['Romanos', 1, 16],
  ['Atos', 21, 28], ['Efésios', 1, 6], ['Filipenses', 1, 4], ['Colossenses', 1, 4], ['Filemom', 1, 1], ['1 Timóteo', 1, 6], ['Tito', 1, 3],
  ['1 Pedro', 1, 5], ['2 Timóteo', 1, 4], ['2 Pedro', 1, 3], ['Hebreus', 1, 13], ['Judas', 1, 1], ['1 João', 1, 5], ['2 João', 1, 1], ['3 João', 1, 1],
  ['Apocalipse', 1, 22],
];

const PlanoLeitura = (() => {
  const CAPS = Object.fromEntries(BIBLIA);
  const ch = (book, from = 1, to = CAPS[book]) => Array.from({ length: to - from + 1 }, (_, i) => [book, from + i]);
  const all = (books) => books.flatMap(([b]) => ch(b));

  const FORMATOS = {
    padrao: { nome: 'Padrão', desc: 'De Gênesis a Apocalipse, na ordem da Bíblia.', emoji: '📖' },
    misto: { nome: 'Misturado', desc: 'Todo dia um pouco do Antigo Testamento, de Salmos/Provérbios e do Novo Testamento.', emoji: '🔀' },
    cronologico: { nome: 'Cronológico', desc: 'Na ordem em que os fatos aconteceram (ordem aproximada).', emoji: '⏳' },
    livro: { nome: 'Por livro', desc: 'Você escolhe por qual livro começar e segue até dar a volta na Bíblia.', emoji: '🎯', completo: true },
  };

  // Lista de "trilhas" (cada uma é uma fila de capítulos que se espalha por todos os dias).
  function trilhas(plan) {
    if (plan.formato === 'misto') {
      const poesia = ['Salmos', 'Provérbios'];
      const at = BIBLIA.slice(0, 39).filter(([b]) => !poesia.includes(b));
      return [all(at), [...ch('Salmos'), ...ch('Provérbios')], all(BIBLIA.slice(39))];
    }
    if (plan.formato === 'cronologico') return [BIBLIA_CRONO.flatMap(([b, f, t]) => ch(b, f, t))];
    if (plan.formato === 'livro') {
      const i = Math.max(0, BIBLIA.findIndex(([b]) => b === plan.livro));
      return [all([...BIBLIA.slice(i), ...BIBLIA.slice(0, i)])];
    }
    return [all(BIBLIA)];
  }

  // Leitura do dia i (0 = primeiro dia): uma lista de capítulos por trilha.
  function dia(plan, i) {
    return trilhas(plan).map((t) => t.slice(Math.round((i * t.length) / plan.dias), Math.round(((i + 1) * t.length) / plan.dias)));
  }

  // [["Gênesis",1],["Gênesis",2],["Êxodo",1]] → "Gênesis 1–2 · Êxodo 1"
  function texto(caps) {
    const parts = [];
    for (const [b, c] of caps) {
      const last = parts[parts.length - 1];
      if (last && last.b === b && last.to === c - 1) last.to = c;
      else parts.push({ b, from: c, to: c });
    }
    return parts.map((p) => `${p.b} ${p.from}${p.to > p.from ? '–' + p.to : ''}`).join(' · ');
  }

  // Em que dias cada livro aparece (para saber quando um livro foi lido inteiro).
  function diasDoLivro(plan) {
    const map = {};
    for (let i = 0; i < plan.dias; i++) {
      for (const caps of dia(plan, i)) for (const [b] of caps) (map[b] ||= new Set()).add(i);
    }
    return map;
  }

  return { FORMATOS, dia, texto, diasDoLivro, TOTAL: BIBLIA.reduce((s, [, n]) => s + n, 0) };
})();
