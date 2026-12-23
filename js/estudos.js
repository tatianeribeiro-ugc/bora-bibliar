// Plano de estudos (Hub completo): abas Comece aqui · Fundamentos · Trilhas extras → módulos/trilhas → aulas.
// Conteúdo no Supabase (supabase/estudos.sql): só a administração cria e edita, pelo próprio Hub.
// Progresso (pessoal): Store 'estudos' = { idDaAula: 'AAAA-MM-DD' }. Cada aula concluída: +XP_SOON.aula XP.

const Estudos = (() => {
  const SECOES = [
    ['comece', '👋 Comece aqui', 'Boas-vindas! Assista primeiro: aqui você conhece a comunidade, o Hub e onde pedir ajuda.'],
    ['fundamentos', '🧱 Fundamentos', 'O curso da base da fé, em módulos. Siga na ordem: cada módulo prepara o próximo.'],
    ['extras', '🧭 Trilhas extras', 'Estudos por tema, livro e personagem. Faça na ordem que quiser.'],
  ];
  const XP_AULA = () => XP_SOON.aula;

  let data = null; // { modulos, aulas }
  let mats = []; // materiais (pra ligar à aula)
  let loading = false;
  let err = '';
  let tab = 'comece';
  let aulaId = null; // aula aberta
  let edit = null; // { kind: 'modulo'|'aula', id?, secao?, moduloId? }
  let saving = false;
  const openMods = new Set();

  const isAdmin = () => Store.get('profile')?.role === 'admin';
  const done = () => Store.get('estudos') || {};
  const today = () => Devo.todayKey();
  const newId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const byPos = (a, b) => a.posicao - b.posicao || String(a.id).localeCompare(String(b.id));

  const modsOf = (secao) => (data?.modulos || []).filter((m) => m.secao === secao).sort(byPos);
  const aulasOf = (modId) => (data?.aulas || []).filter((a) => a.modulo_id === modId).sort(byPos);
  const publicadas = (modId) => aulasOf(modId).filter((a) => a.publicada);
  const findAula = (id) => (data?.aulas || []).find((a) => a.id === id);
  const findMod = (id) => (data?.modulos || []).find((m) => m.id === id);
  // o que a pessoa vê: membros só recebem aulas publicadas; a administração vê também os rascunhos
  const visiveis = (modId) => (isAdmin() ? aulasOf(modId) : publicadas(modId));
  const doneIn = (list) => list.filter((a) => done()[a.id]).length;

  // ---------- vídeo: YouTube, Vimeo ou Google Drive viram player; outro link vira botão ----------
  function embedUrl(u) {
    try {
      const url = new URL(u);
      const h = url.hostname.replace(/^(www|m)\./, '');
      let id = null;
      if (h === 'youtu.be') id = url.pathname.slice(1);
      else if (h.endsWith('youtube.com') || h === 'youtube-nocookie.com') id = url.searchParams.get('v') || (url.pathname.match(/\/(embed|shorts|live)\/([\w-]+)/) || [])[2];
      if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
      if (h === 'vimeo.com') {
        const m = url.pathname.match(/^\/(\d+)(?:\/(\w+))?/);
        if (m) return `https://player.vimeo.com/video/${m[1]}${m[2] ? `?h=${m[2]}` : ''}`;
      }
      if (h === 'player.vimeo.com' && /^\/video\/\d+/.test(url.pathname)) return url.href;
      if (h === 'drive.google.com') {
        const m = url.pathname.match(/\/file\/d\/([\w-]+)/);
        if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
      }
    } catch (e) { /* link inválido */ }
    return null;
  }
  const safeHttps = (u) => (/^https:\/\//i.test(u || '') ? u : '');
  const paras = (t) => esc(t).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

  // ---------- carregar ----------
  async function load() {
    loading = true;
    try {
      const [d, m] = await Promise.all([Cloud.estudos(), Cloud.materials().catch(() => [])]);
      data = d; mats = m || []; err = '';
      if (!openMods.size) { const first = proximaAula('fundamentos'); if (first) openMods.add(first.modulo_id); }
    } catch (e) {
      data = data || { modulos: [], aulas: [] };
      err = /estudo_|relation|schema cache/i.test(e?.message || '') && isAdmin()
        ? 'As tabelas do Plano de estudos ainda não existem: rode o arquivo supabase/estudos.sql no SQL Editor do Supabase.'
        : 'Não consegui carregar os estudos. Confira a internet e tente de novo.';
    }
    loading = false;
    if (location.hash.startsWith('#/plano')) refreshContent();
  }

  // primeira aula publicada ainda não concluída, seguindo a ordem dos módulos
  function proximaAula(secao) {
    for (const m of modsOf(secao)) for (const a of publicadas(m.id)) if (!done()[a.id]) return a;
    return null;
  }

  // ---------- telas ----------
  function render() {
    if (!Store.isCloud()) {
      return `<div class="card soon2"><span class="soon2-emoji" aria-hidden="true">🎬</span>
        <h2 class="soon2-title">Entre com a sua conta</h2>
        <p class="soon2-text">As aulas ficam na nuvem do Bora Bibliar e aparecem aqui quando você entra com o seu e-mail e senha.</p></div>`;
    }
    if (data === null) return '<p class="muted">carregando estudos…</p>';
    if (aulaId && findAula(aulaId)) return (edit?.kind === 'aula' ? formAula() : '') + aulaView(findAula(aulaId));

    const [, , intro] = SECOES.find(([k]) => k === tab);
    const body = tab === 'fundamentos' ? secFundamentos() : tab === 'extras' ? secExtras() : secComece();
    return `
      ${err ? `<p class="form-err" role="alert">${esc(err)}</p>` : ''}
      <div class="tabs es-tabs" role="tablist">${SECOES.map(([k, label]) =>
        `<button class="tab ${tab === k ? 'on' : ''}" role="tab" aria-selected="${tab === k}" data-es-tab="${k}">${label}</button>`).join('')}</div>
      <p class="muted es-intro">${intro}</p>
      ${edit ? (edit.kind === 'modulo' ? formModulo() : formAula()) : ''}
      ${body}
      ${isAdmin() && !edit ? `<div class="es-admin-add"><button class="btn btn-soft btn-sm" data-es="novo-modulo">${icon('plus', 15)} ${tab === 'extras' ? 'nova trilha' : tab === 'comece' ? 'novo bloco' : 'novo módulo'}</button>
        <small class="muted">Só você vê os botões de edição e as aulas em rascunho.</small></div>` : ''}`;
  }

  function progressBar(n, total) {
    const pct = total ? Math.round((n / total) * 100) : 0;
    return `<span class="es-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${n} de ${total} aulas"><i style="width:${pct}%"></i></span>`;
  }

  function secComece() {
    const mods = modsOf('comece');
    const algum = mods.some((m) => visiveis(m.id).length);
    if (!algum && !isAdmin()) return emBreve('Os vídeos de boas-vindas chegam em breve!');
    // um bloco só: mostra as aulas direto, sem precisar abrir
    return mods.map((m) => moduloCard(m, { aberto: true, numero: null })).join('');
  }

  function secFundamentos() {
    const mods = modsOf('fundamentos');
    const todas = mods.flatMap((m) => publicadas(m.id));
    const n = doneIn(todas);
    const prox = proximaAula('fundamentos');
    const topo = todas.length ? `
      <div class="card es-top">
        <div class="es-top-txt">
          <small>seu progresso nos Fundamentos</small>
          <strong>${n} de ${todas.length} aulas</strong>
          ${progressBar(n, todas.length)}
        </div>
        ${prox ? `<button class="btn btn-navy btn-sm" data-es-aula="${esc(prox.id)}">${n ? 'continuar' : 'começar'}: ${esc(prox.titulo)} →</button>`
          : n ? '<span class="answered-badge">✓ tudo concluído!</span>' : ''}
      </div>` : '';
    return topo + `<div class="es-mods">${mods.map((m, i) => moduloCard(m, { numero: i + 1 })).join('')}</div>`;
  }

  function secExtras() {
    const mods = modsOf('extras').filter((m) => isAdmin() || publicadas(m.id).length);
    if (!mods.length) return emBreve('As trilhas extras estão sendo preparadas. Logo tem novidade por aqui!');
    const grupos = [];
    for (const m of mods) {
      const g = m.grupo || 'Outros temas';
      let G = grupos.find((x) => x.nome === g);
      if (!G) grupos.push(G = { nome: g, mods: [] });
      G.mods.push(m);
    }
    return grupos.map((g) => `
      <h3 class="es-grupo">${esc(g.nome)}</h3>
      <div class="es-mods">${g.mods.map((m) => moduloCard(m, { numero: null })).join('')}</div>`).join('');
  }

  const emBreve = (t) => `<div class="card es-soon"><span aria-hidden="true">🎬</span><p class="muted">${t}</p></div>`;

  function moduloCard(m, { aberto, numero }) {
    const lista = visiveis(m.id);
    const pubs = publicadas(m.id);
    const n = doneIn(pubs);
    const vazio = !pubs.length;
    const open = aberto || openMods.has(m.id);
    const fechadoParaMembro = vazio && !isAdmin();
    const sibs = modsOf(m.secao);
    const idx = sibs.findIndex((x) => x.id === m.id);
    return `
      <div class="card es-mod ${fechadoParaMembro ? 'soon' : ''} ${n && n === pubs.length ? 'done' : ''}">
        <div class="es-mod-head">
          ${aberto ? `<div class="es-mod-btn static">` : `<button class="es-mod-btn" data-es-mod="${esc(m.id)}" aria-expanded="${open}" ${fechadoParaMembro ? 'disabled' : ''}>`}
            <span class="es-emoji" aria-hidden="true">${esc(m.emoji || '📖')}</span>
            <span class="es-mod-txt">
              <small>${numero ? `módulo ${numero} · ` : ''}${fechadoParaMembro ? 'em breve' : `${pubs.length} aula${pubs.length === 1 ? '' : 's'}`}${isAdmin() && lista.length > pubs.length ? ` · ${lista.length - pubs.length} em rascunho` : ''}${!vazio && n ? ` · ${n} concluída${n === 1 ? '' : 's'}` : ''}</small>
              <strong>${esc(m.titulo)}</strong>
              ${m.descricao ? `<span class="es-desc">${esc(m.descricao)}</span>` : ''}
              ${!vazio ? progressBar(n, pubs.length) : ''}
            </span>
            ${aberto ? '' : `<span class="es-chev" aria-hidden="true">${icon("chevronRight", 18)}</span>`}
          ${aberto ? '</div>' : '</button>'}
          ${isAdmin() ? `<div class="es-tools">
            <button class="icon-btn sm" data-es="mod-up" data-id="${esc(m.id)}" ${idx === 0 ? 'disabled' : ''} aria-label="Subir ${esc(m.titulo)}">↑</button>
            <button class="icon-btn sm" data-es="mod-down" data-id="${esc(m.id)}" ${idx === sibs.length - 1 ? 'disabled' : ''} aria-label="Descer ${esc(m.titulo)}">↓</button>
            <button class="icon-btn sm" data-es="mod-edit" data-id="${esc(m.id)}" aria-label="Editar ${esc(m.titulo)}">${icon('pencil', 15)}</button>
          </div>` : ''}
        </div>
        ${open && (lista.length || isAdmin()) ? `
          <ol class="es-aulas">
            ${lista.map((a, i) => aulaRow(a, i, lista)).join('')}
          </ol>
          ${isAdmin() ? `<button class="btn btn-link es-add-aula" data-es="nova-aula" data-id="${esc(m.id)}">${icon('plus', 14)} adicionar aula</button>` : ''}` : ''}
      </div>`;
  }

  function aulaRow(a, i, lista) {
    const ok = !!done()[a.id];
    return `<li class="es-aula ${ok ? 'ok' : ''}">
      <button class="es-aula-btn" data-es-aula="${esc(a.id)}">
        <span class="es-check" aria-hidden="true">${ok ? icon('check', 13) : i + 1}</span>
        <span class="es-aula-t">${esc(a.titulo)}${!a.publicada ? ' <span class="es-draft">rascunho</span>' : ''}${!a.video && isAdmin() ? ' <span class="es-draft novideo">sem vídeo</span>' : ''}</span>
        ${a.duracao ? `<small>${esc(a.duracao)}</small>` : ''}
        <span class="sr-only">${ok ? '(concluída)' : ''}</span>
      </button>
      ${isAdmin() ? `<span class="es-tools">
        <button class="icon-btn sm" data-es="aula-up" data-id="${esc(a.id)}" ${i === 0 ? 'disabled' : ''} aria-label="Subir aula">↑</button>
        <button class="icon-btn sm" data-es="aula-down" data-id="${esc(a.id)}" ${i === lista.length - 1 ? 'disabled' : ''} aria-label="Descer aula">↓</button>
      </span>` : ''}
    </li>`;
  }

  function aulaView(a) {
    const m = findMod(a.modulo_id);
    const lista = visiveis(a.modulo_id);
    const i = lista.findIndex((x) => x.id === a.id);
    const next = lista[i + 1] || null;
    const ok = !!done()[a.id];
    const emb = a.video ? embedUrl(a.video) : null;
    const link = safeHttps(a.video);
    const mat = mats.find((x) => x.id === a.material_id);
    const perguntas = (a.perguntas || '').split('\n').map((s) => s.trim()).filter(Boolean);
    return `
      <button class="btn btn-link es-back" data-es="voltar">${icon('chevronLeft', 16)} ${esc(m?.titulo || 'voltar')}</button>
      <article class="card es-view">
        <p class="eyebrow">${esc(m?.emoji || '📖')} ${esc(m?.titulo || '')} · aula ${i + 1} de ${lista.length}${a.duracao ? ` · ${esc(a.duracao)}` : ''}</p>
        <h2 class="es-view-t">${esc(a.titulo)}${!a.publicada ? ' <span class="es-draft">rascunho</span>' : ''}</h2>
        ${emb ? `<div class="es-video"><iframe src="${esc(emb)}" title="${esc(a.titulo)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`
          : link ? `<a class="btn btn-navy" href="${esc(link)}" target="_blank" rel="noopener">▶ assistir à aula</a>`
            : `<div class="es-video es-novideo"><span aria-hidden="true">🎬</span><p>O vídeo desta aula chega em breve.</p></div>`}
        ${a.ref ? `<p class="es-ref">${icon('bookOpen', 16)} <strong>Texto base:</strong> ${esc(a.ref)}</p>` : ''}
        ${a.resumo ? `<div class="es-resumo">${paras(a.resumo)}</div>` : ''}
        ${perguntas.length ? `<div class="es-perg"><p class="rt-label">Pra pensar</p><ol>${perguntas.map((q) => `<li>${esc(q)}</li>`).join('')}</ol></div>` : ''}
        ${mat ? `<button class="btn btn-soft btn-sm" data-es="material" data-id="${esc(mat.id)}">${icon('fileText', 15)} material de apoio: ${esc(mat.title)}</button>` : ''}
        <div class="es-foot">
          ${ok ? `<span class="done-badge">${icon('check', 16)} aula concluída · +${XP_AULA()} XP</span>
                  <button class="btn btn-link" data-es="desmarcar">desmarcar</button>`
            : `<button class="btn btn-gold" data-es="concluir">${icon('check', 16)} concluí a aula · +${XP_AULA()} XP</button>`}
          ${next ? `<button class="btn btn-soft btn-sm es-next" data-es-aula="${esc(next.id)}">próxima: ${esc(next.titulo)} →</button>` : ''}
        </div>
        ${isAdmin() && !edit ? `<div class="es-admin-add"><button class="btn btn-soft btn-sm" data-es="aula-edit" data-id="${esc(a.id)}">${icon('pencil', 15)} editar aula</button></div>` : ''}
      </article>`;
  }

  // ---------- formulários (só administração) ----------
  function formModulo() {
    const m = edit.id ? findMod(edit.id) : { secao: edit.secao, emoji: edit.secao === 'extras' ? '🧭' : '📖', titulo: '', descricao: '', grupo: '' };
    const grupos = [...new Set(modsOf('extras').map((x) => x.grupo).filter(Boolean))];
    const nome = m.secao === 'extras' ? 'trilha' : m.secao === 'comece' ? 'bloco' : 'módulo';
    return `<form class="card form es-form" data-es-form="modulo">
      <h3 class="rt-h">${edit.id ? `Editar ${nome}` : `Novo ${nome === 'trilha' ? 'trilha' : nome}`}</h3>
      <div class="es-row">
        <label class="es-emoji-f">Emoji<input name="emoji" value="${esc(m.emoji)}" maxlength="8" /></label>
        <label class="es-grow">Título<input name="titulo" value="${esc(m.titulo)}" maxlength="120" required /></label>
      </div>
      <label>Descrição <small class="muted">(uma frase)</small><textarea name="descricao" rows="2" maxlength="500">${esc(m.descricao)}</textarea></label>
      ${m.secao === 'extras' ? `<label>Grupo <small class="muted">(ex.: Livros da Bíblia, Personagens, Curiosidades)</small>
        <input name="grupo" value="${esc(m.grupo)}" maxlength="60" list="esGrupos" required />
        <datalist id="esGrupos">${grupos.map((g) => `<option value="${esc(g)}">`).join('')}</datalist></label>` : ''}
      <p class="form-err" role="alert"></p>
      <div class="actions">
        <button class="btn btn-navy" type="submit" ${saving ? 'disabled' : ''}>salvar</button>
        <button class="btn btn-link" type="button" data-es="cancelar">cancelar</button>
        ${edit.id ? `<button class="btn btn-link danger" type="button" data-es="mod-del" data-id="${esc(m.id)}">apagar ${nome}</button>` : ''}
      </div>
    </form>`;
  }

  function formAula() {
    const a = edit.id ? findAula(edit.id) : { titulo: '', video: '', duracao: '', ref: '', resumo: '', perguntas: '', material_id: null, publicada: false };
    return `<form class="card form es-form" data-es-form="aula">
      <h3 class="rt-h">${edit.id ? 'Editar aula' : `Nova aula · ${esc(findMod(edit.moduloId)?.titulo || '')}`}</h3>
      <label>Título<input name="titulo" value="${esc(a.titulo)}" maxlength="160" required /></label>
      <div class="es-row">
        <label class="es-grow">Link do vídeo <small class="muted">(YouTube “não listado”, Vimeo ou Google Drive)</small>
          <input name="video" type="url" value="${esc(a.video)}" placeholder="https://youtu.be/..." /></label>
        <label class="es-dur">Duração<input name="duracao" value="${esc(a.duracao)}" maxlength="20" placeholder="12 min" /></label>
      </div>
      <label>Texto bíblico base<input name="ref" value="${esc(a.ref)}" maxlength="160" placeholder="Ex.: 2 Timóteo 3:14-17" /></label>
      <label>Resumo da aula <small class="muted">(aparece embaixo do vídeo; deixe uma linha em branco entre parágrafos)</small>
        <textarea name="resumo" rows="5" maxlength="4000">${esc(a.resumo)}</textarea></label>
      <label>Perguntas pra pensar <small class="muted">(uma por linha)</small>
        <textarea name="perguntas" rows="3" maxlength="2000">${esc(a.perguntas)}</textarea></label>
      <label>Material de apoio <small class="muted">(PDF já enviado em Materiais e PDFs)</small>
        <select name="material_id"><option value="">nenhum</option>${mats.map((m) => `<option value="${esc(m.id)}" ${m.id === a.material_id ? 'selected' : ''}>${esc(m.title)}</option>`).join('')}</select></label>
      <label class="fld-check"><input type="checkbox" name="publicada" ${a.publicada ? 'checked' : ''} />
        <span>Publicada<small>Desmarcada, a aula fica como rascunho: só você vê.</small></span></label>
      <p class="form-err" role="alert"></p>
      <div class="actions">
        <button class="btn btn-navy" type="submit" ${saving ? 'disabled' : ''}>salvar aula</button>
        <button class="btn btn-link" type="button" data-es="cancelar">cancelar</button>
        ${edit.id ? `<button class="btn btn-link danger" type="button" data-es="aula-del" data-id="${esc(a.id)}">apagar aula</button>` : ''}
      </div>
    </form>`;
  }

  // ---------- ações ----------
  function toggleDone(a) {
    const d = { ...done() };
    if (d[a.id]) { delete d[a.id]; Store.set('estudos', d); Xp.remove('aula', a.id); return; }
    d[a.id] = today();
    Store.set('estudos', d);
    Xp.add('aula', a.id, XP_AULA());
    const pubs = publicadas(a.modulo_id);
    if (pubs.length > 1 && pubs.every((x) => d[x.id])) toast(`🎉 Você concluiu “${findMod(a.modulo_id)?.titulo}”! +${XP_AULA()} XP`);
    else toast(`Aula concluída! +${XP_AULA()} XP`);
  }

  async function persist(fn, okMsg) {
    saving = true;
    try { await fn(); if (okMsg) toast(okMsg); } catch (e) { toast('⚠️ Não consegui salvar. Confira a internet e tente de novo.'); }
    saving = false;
    await load();
  }

  // troca a posição com o vizinho (renumera a lista pra não ter posições repetidas)
  function move(list, id, dir, save) {
    const i = list.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    const arr = list.map((x, k) => ({ ...x, posicao: k + 1 }));
    [arr[i].posicao, arr[j].posicao] = [arr[j].posicao, arr[i].posicao];
    const changed = arr.filter((x, k) => x.posicao !== list[k].posicao);
    changed.forEach((x) => { const o = (data.modulos.find((y) => y.id === x.id) || data.aulas.find((y) => y.id === x.id)); if (o) o.posicao = x.posicao; });
    refreshContent();
    persist(() => save(changed));
  }

  const clean = (row) => { const r = { ...row }; delete r.created_at; return r; };

  function onClick(e) {
    const t = e.target;
    const tb = t.closest('[data-es-tab]');
    if (tb) { tab = tb.dataset.esTab; edit = null; refreshContent(); document.querySelector(`[data-es-tab="${tab}"]`)?.focus(); return; }
    const md = t.closest('[data-es-mod]');
    if (md) { const id = md.dataset.esMod; openMods.has(id) ? openMods.delete(id) : openMods.add(id); refreshContent(); document.querySelector(`[data-es-mod="${id}"]`)?.focus(); return; }
    const au = t.closest('[data-es-aula]');
    if (au) {
      aulaId = au.dataset.esAula; edit = null;
      const a = findAula(aulaId); if (a) { openMods.add(a.modulo_id); tab = findMod(a.modulo_id)?.secao || tab; }
      refreshContent(); window.scrollTo({ top: 0 }); document.querySelector('.es-back')?.focus(); return;
    }
    const b = t.closest('[data-es]');
    if (!b) return;
    const act = b.dataset.es;
    const id = b.dataset.id;
    if (act === 'voltar') { const a = findAula(aulaId); aulaId = null; edit = null; refreshContent(); if (a) document.querySelector(`[data-es-aula="${a.id}"]`)?.focus(); return; }
    if (act === 'concluir' || act === 'desmarcar') { toggleDone(findAula(aulaId)); refreshContent(); return; }
    if (act === 'material') {
      const m = mats.find((x) => x.id === id); if (!m) return;
      const w = window.open('', '_blank');
      Cloud.materialUrl(m.path).then((u) => { if (w) w.location.href = u; else location.href = u; })
        .catch(() => { w?.close(); toast('⚠️ Não consegui abrir o material. Tente de novo.'); });
      return;
    }
    if (!isAdmin()) return;
    if (act === 'cancelar') { edit = null; refreshContent(); return; }
    if (act === 'novo-modulo') { edit = { kind: 'modulo', secao: tab }; refreshContent(); document.querySelector('[data-es-form] [name="titulo"]')?.focus(); return; }
    if (act === 'mod-edit') { edit = { kind: 'modulo', id }; refreshContent(); window.scrollTo({ top: 0 }); document.querySelector('[data-es-form] [name="titulo"]')?.focus(); return; }
    if (act === 'nova-aula') { edit = { kind: 'aula', moduloId: id }; refreshContent(); window.scrollTo({ top: 0 }); document.querySelector('[data-es-form] [name="titulo"]')?.focus(); return; }
    if (act === 'aula-edit') { edit = { kind: 'aula', id }; refreshContent(); window.scrollTo({ top: 0 }); document.querySelector('[data-es-form] [name="titulo"]')?.focus(); return; }
    if (act === 'mod-up' || act === 'mod-down') { const m = findMod(id); move(modsOf(m.secao), id, act === 'mod-up' ? -1 : 1, (rows) => Cloud.saveModulos(rows.map(clean))); return; }
    if (act === 'aula-up' || act === 'aula-down') { const a = findAula(id); move(aulasOf(a.modulo_id), id, act === 'aula-up' ? -1 : 1, (rows) => Cloud.saveAulas(rows.map(clean))); return; }
    if (act === 'mod-del') {
      const m = findMod(id); const n = aulasOf(id).length;
      if (!m || !confirm(`Apagar “${m.titulo}”${n ? ` e as ${n} aula(s) dentro dele` : ''}? Isso não pode ser desfeito.`)) return;
      edit = null; persist(() => Cloud.delModulo(id), 'Apagado.'); return;
    }
    if (act === 'aula-del') {
      const a = findAula(id);
      if (!a || !confirm(`Apagar a aula “${a.titulo}”? Isso não pode ser desfeito.`)) return;
      edit = null; aulaId = null; persist(() => Cloud.delAula(id), 'Aula apagada.'); return;
    }
  }

  function onSubmit(e) {
    const f = e.target.closest('[data-es-form]');
    if (!f) return;
    e.preventDefault();
    const v = (n) => (f.elements[n]?.value || '').trim();
    const fail = (msg) => { f.querySelector('.form-err').textContent = msg; };
    if (!v('titulo')) return fail('Dê um título.');
    if (f.dataset.esForm === 'modulo') {
      const old = edit.id ? findMod(edit.id) : null;
      const secao = old?.secao || edit.secao;
      if (secao === 'extras' && !v('grupo')) return fail('Escolha ou escreva um grupo.');
      const row = {
        id: old?.id || newId('m'), secao, titulo: v('titulo'), descricao: v('descricao'), emoji: v('emoji') || '📖',
        grupo: secao === 'extras' ? v('grupo') : '',
        posicao: old?.posicao ?? Math.max(0, ...modsOf(secao).map((x) => x.posicao)) + 1,
      };
      edit = null;
      if (!old) openMods.add(row.id);
      persist(() => Cloud.saveModulos([row]), old ? 'Salvo!' : 'Criado! Agora é só adicionar as aulas.');
      return;
    }
    const video = v('video');
    if (video && !/^https:\/\//i.test(video)) return fail('O link do vídeo precisa começar com https://');
    const old = edit.id ? findAula(edit.id) : null;
    const moduloId = old?.modulo_id || edit.moduloId;
    const row = {
      id: old?.id || newId('a'), modulo_id: moduloId, titulo: v('titulo'), video, duracao: v('duracao'), ref: v('ref'),
      resumo: (f.elements.resumo.value || '').trim(), perguntas: (f.elements.perguntas.value || '').trim(),
      material_id: v('material_id') || null, publicada: f.elements.publicada.checked,
      posicao: old?.posicao ?? Math.max(0, ...aulasOf(moduloId).map((x) => x.posicao)) + 1,
    };
    edit = null;
    openMods.add(moduloId);
    persist(() => Cloud.saveAulas([row]), row.publicada ? 'Aula salva e publicada! 🎬' : 'Aula salva como rascunho.');
  }

  function afterRender() { if (Store.isCloud() && data === null && !loading) load(); }
  function onEnter() { aulaId = null; edit = null; if (data !== null && !loading) load(); }
  const concluidas = () => Object.keys(done()).length;

  return { render, afterRender, onClick, onSubmit, onEnter, concluidas, embedUrl };
})();

PAGES.plano = {
  ...PAGES.plano,
  sub: 'aulas em módulos e trilhas, no seu ritmo',
  render: Estudos.render,
  afterRender: Estudos.afterRender,
  onClick: Estudos.onClick,
  onSubmit: Estudos.onSubmit,
  onEnter: Estudos.onEnter,
};
