// Agenda → abas Leitura, Oração e Jejum, e as Metas de constância (que aparecem em Desafios).
// Dados (pessoais):
//   Store 'leitura' = { plan: { id, formato, livro, dias, inicio }, feitos: { indiceDoDia: 'AAAA-MM-DD' (quando marcou) }, concluidos: [...] }
//   Store 'oracao'  = { rotina: [{ id, time, place }], log: { 'AAAA-MM-DD': [idsDaRotina | 'extra'] }, pedidos: [{ id, text, data, respondido, resposta }] }
//   Store 'jejum'   = [{ id, data, horas, tipo, motivo }]
// XP: regras em desafios.js (XP_RULES e METAS).

// ---------- XP: ganhar e devolver pontos sem duplicar ----------
const Xp = {
  has: (action, ref) => (Store.get('xp') || []).some((x) => x.action === action && x.ref === ref),
  add(action, ref, points) {
    if (Xp.has(action, ref)) return false;
    Store.set('xp', [...(Store.get('xp') || []), { at: new Date().toISOString(), action, ref, points }]);
    return true;
  },
  remove(action, ref) {
    if (!Xp.has(action, ref)) return;
    Store.set('xp', (Store.get('xp') || []).filter((x) => !(x.action === action && x.ref === ref)));
  },
  // deixa exatamente estes refs (com prefixo) para a ação: tira os que sobraram e põe os que faltam
  sync(action, prefix, wanted, points) {
    const xp = Store.get('xp') || [];
    const mine = xp.filter((x) => x.action === action && String(x.ref).startsWith(prefix));
    const have = new Set(mine.map((x) => x.ref));
    const added = [...wanted].filter((r) => !have.has(r));
    const removed = mine.filter((x) => !wanted.has(x.ref));
    if (!added.length && !removed.length) return [];
    const now = new Date().toISOString();
    Store.set('xp', [...xp.filter((x) => !removed.includes(x)), ...added.map((ref) => ({ at: now, action, ref, points: typeof points === 'function' ? points(ref) : points }))]);
    return added;
  },
};

const Rotina = (() => {
  const today = () => Cal.todayKey();
  const shortDate = (k) => Cal.dateOf(k).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
  const fullDate = (k) => Cal.dateOf(k).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '');
  const weekKey = (k) => { const d = Cal.dateOf(k); return Cal.keyOf(Cal.addDays(d, -d.getDay())); };
  const monthKey = (k) => k.slice(0, 7);
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const daysBetween = (a, b) => Math.round((Cal.dateOf(b) - Cal.dateOf(a)) / 864e5);
  const lockTag = () => ` <span class="rt-lock">${icon('lock', 12)} Hub completo</span>`;

  // =====================================================================
  //  LEITURA
  // =====================================================================
  const PRAZOS = [[365, '1 ano'], [182, '6 meses', 'ler 2x no ano'], [120, '4 meses'], [90, '3 meses'], [730, '2 anos']];
  const L = () => Store.get('leitura') || { plan: null, feitos: {}, concluidos: [] };
  const saveL = (v) => Store.set('leitura', v);
  let draft = null; // escolhas do formulário antes de começar
  let monthView = null; // 'AAAA-MM' da lista de dias

  const dateOfDay = (plan, i) => Cal.keyOf(Cal.addDays(Cal.dateOf(plan.inicio), i));
  const dayOfDate = (plan, k) => daysBetween(plan.inicio, k);
  const readingOf = (plan, i) => PlanoLeitura.dia(plan, i).map(PlanoLeitura.texto).filter(Boolean);

  function leituraEscolha() {
    const full = hasFull();
    const d = draft ||= { formato: 'padrao', livro: 'Mateus', dias: 365, custom: '', inicio: today() };
    const F = PlanoLeitura.FORMATOS;
    return `
      <div class="card rt-card">
        <h3 class="rt-h">Escolha seu plano de leitura</h3>
        <p class="muted">A Bíblia tem ${PlanoLeitura.TOTAL.toLocaleString('pt-BR')} capítulos. O Hub divide tudo certinho pelos dias e você vai marcando o que leu. Cada dia lido vale <b>+${XP_RULES.leituraDia} XP</b>, e cada livro terminado, <b>+${XP_RULES.leituraLivro} XP</b>.</p>
        <p class="rt-label">1. Formato</p>
        <div class="rt-options">
          ${Object.entries(F).map(([k, f]) => {
            const locked = f.completo && !full;
            return `<button type="button" class="rt-opt ${d.formato === k ? 'on' : ''} ${locked ? 'locked' : ''}" data-rt="formato" data-v="${k}" aria-pressed="${d.formato === k}">
              <span class="rt-opt-emoji" aria-hidden="true">${f.emoji}</span>
              <strong>${f.nome}${locked ? lockTag() : ''}</strong><small>${f.desc}</small></button>`;
          }).join('')}
        </div>
        ${d.formato === 'livro' ? `<label class="fld rt-inline">Começar por
          <select data-rt-field="livro">${BIBLIA.map(([b]) => `<option ${b === d.livro ? 'selected' : ''}>${b}</option>`).join('')}</select></label>` : ''}

        <p class="rt-label">2. Em quanto tempo${full ? '' : lockTag()}</p>
        <div class="rt-chips">
          ${PRAZOS.map(([n, label, hint]) => {
            const locked = n !== 365 && !full;
            return `<button type="button" class="rt-chip ${d.dias === n && !d.custom ? 'on' : ''} ${locked ? 'locked' : ''}" data-rt="prazo" data-v="${n}">${label}${hint ? ` <small>· ${hint}</small>` : ''} <small>· ~${Math.ceil(PlanoLeitura.TOTAL / n)} cap/dia</small></button>`;
          }).join('')}
          <label class="rt-chip rt-custom ${d.custom ? 'on' : ''} ${full ? '' : 'locked'}">outro: <input type="number" min="30" max="1500" inputmode="numeric" data-rt-field="custom" value="${esc(d.custom)}" placeholder="dias" ${full ? '' : 'disabled'} /> dias</label>
        </div>

        <p class="rt-label">3. Quando começar</p>
        <label class="fld rt-inline"><span class="sr-only">Data de início</span><input type="date" data-rt-field="inicio" value="${d.inicio}" /></label>

        <div class="rt-actions"><button class="btn btn-navy" data-rt="comecar">começar meu plano 📖</button></div>
      </div>
      ${L().concluidos?.length ? `<p class="muted rt-done-note">✨ Planos concluídos: ${L().concluidos.map((c) => `${PlanoLeitura.FORMATOS[c.formato]?.nome || ''} em ${c.dias} dias (${c.fim.split('-').reverse().join('/')})`).join(' · ')}</p>` : ''}`;
  }

  function leituraPlano() {
    const st = L();
    const plan = st.plan;
    const f = PlanoLeitura.FORMATOS[plan.formato];
    const hoje = dayOfDate(plan, today());
    const feitos = st.feitos || {};
    const nDone = Object.keys(feitos).length;
    const pct = Math.round((nDone / plan.dias) * 100);
    const fim = dateOfDay(plan, plan.dias - 1);
    const atrasados = Array.from({ length: Math.max(0, Math.min(hoje, plan.dias)) }, (_, i) => i).filter((i) => !feitos[i]).length;
    const finished = nDone >= plan.dias;

    let todayCard;
    if (finished) {
      todayCard = `<div class="card rt-today done"><img class="rt-face" src="./img/tatinha/coracao.webp" alt="" width="72" height="72"><div>
        <strong class="rt-big">Você leu a Bíblia inteira! 🎉</strong><p>Que alegria! “A tua palavra é lâmpada para os meus pés.” (Sl 119:105)</p>
        <button class="btn btn-navy btn-sm" data-rt="novo">começar um novo plano</button></div></div>`;
    } else if (hoje < 0) {
      todayCard = `<div class="card rt-today"><div><span class="rt-tag">seu plano começa em ${shortDate(plan.inicio)}</span>
        <strong class="rt-big">Dia 1: ${readingOf(plan, 0).join(' | ')}</strong></div></div>`;
    } else {
      const i = Math.min(hoje, plan.dias - 1);
      const done = !!feitos[i];
      todayCard = `<div class="card rt-today ${done ? 'done' : ''}">
        <div class="rt-today-txt"><span class="rt-tag">leitura de hoje · dia ${i + 1} de ${plan.dias}</span>
          ${readingOf(plan, i).map((t) => `<strong class="rt-big">${esc(t)}</strong>`).join('')}</div>
        <button class="btn ${done ? 'btn-soft' : 'btn-gold'}" data-rt="dia" data-i="${i}" aria-pressed="${done}">${done ? '✓ lido!' : `li! +${XP_RULES.leituraDia} XP`}</button>
      </div>`;
    }

    // lista do mês
    const firstMonth = monthKey(plan.inicio), lastMonth = monthKey(fim);
    if (!monthView || monthView < firstMonth || monthView > lastMonth) {
      const cur = monthKey(today());
      monthView = cur < firstMonth ? firstMonth : cur > lastMonth ? lastMonth : cur;
    }
    const [my, mm] = monthView.split('-').map(Number);
    const rows = [];
    for (let k = Cal.keyOf(new Date(my, mm - 1, 1)); monthKey(k) === monthView; k = Cal.keyOf(Cal.addDays(Cal.dateOf(k), 1))) {
      const i = dayOfDate(plan, k);
      if (i < 0 || i >= plan.dias) continue;
      const done = !!feitos[i];
      const late = !done && i < hoje;
      rows.push(`<li class="rt-day ${done ? 'done' : ''} ${late ? 'late' : ''} ${i === hoje ? 'today' : ''}">
        <label><input type="checkbox" data-rt="dia" data-i="${i}" ${done ? 'checked' : ''} />
          <span class="rt-day-when"><b>dia ${i + 1}</b><small>${shortDate(k)}</small></span>
          <span class="rt-day-txt">${readingOf(plan, i).map(esc).join('<br>')}</span></label></li>`);
    }
    const prevM = monthView > firstMonth, nextM = monthView < lastMonth;

    return `
      ${todayCard}
      <div class="card rt-card">
        <div class="rt-plan-head">
          <div><span class="rt-tag">${f.emoji} ${f.nome}${plan.formato === 'livro' ? ` · começando por ${esc(plan.livro)}` : ''} · ${plan.dias} dias</span>
            <p class="muted">${fullDate(plan.inicio)} até ${fullDate(fim)} · ${nDone} de ${plan.dias} dias lidos</p></div>
          <strong class="rt-pct">${pct}%</strong>
        </div>
        <div class="bar" role="progressbar" aria-label="Progresso da leitura da Bíblia" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
        ${atrasados && !finished ? `<div class="rt-late"><span>Você tem <b>${atrasados}</b> ${atrasados > 1 ? 'leituras' : 'leitura'} pra colocar em dia. Sem culpa! 💛 Se preferir, as datas andam junto com você.</span>
          <button class="btn btn-soft btn-sm" data-rt="ajustar">ajustar datas a partir de hoje</button></div>` : ''}
      </div>

      <div class="card rt-card">
        <div class="rt-month">
          <button class="icon-btn sm" data-rt="mes" data-v="-1" aria-label="Mês anterior" ${prevM ? '' : 'disabled'}>${icon('chevronLeft', 18)}</button>
          <h3 class="rt-h">${MESES[mm - 1]} ${my}</h3>
          <button class="icon-btn sm" data-rt="mes" data-v="1" aria-label="Próximo mês" ${nextM ? '' : 'disabled'}>${icon('chevronRight', 18)}</button>
        </div>
        <ul class="rt-days">${rows.join('')}</ul>
      </div>
      <p class="rt-foot"><button class="btn-link sm" data-rt="novo">trocar de plano</button></p>`;
  }

  // XP dos livros terminados e da Bíblia inteira (+ marca o livro em "livros que já li")
  function syncLeituraXp() {
    const st = L();
    const plan = st.plan;
    if (!plan) return;
    const feitos = st.feitos || {};
    const porLivro = PlanoLeitura.diasDoLivro(plan);
    const livros = Object.entries(porLivro).filter(([, dias]) => [...dias].every((i) => feitos[i])).map(([b]) => b);
    const added = Xp.sync('leitura-livro', plan.id + ':', new Set(livros.map((b) => `${plan.id}:${b}`)), XP_RULES.leituraLivro);
    const all = Object.keys(feitos).length >= plan.dias;
    if (all) Xp.add('leitura-biblia', plan.id, XP_RULES.leituraBiblia); else Xp.remove('leitura-biblia', plan.id);
    if (added.length) {
      const read = { ...(Store.get('bibleBooks') || {}) };
      added.forEach((ref) => { const b = ref.slice(plan.id.length + 1); read[b] ||= new Date().toISOString(); });
      Store.set('bibleBooks', read);
      const b = added[added.length - 1].slice(plan.id.length + 1);
      setTimeout(() => toast(all ? `🎉 Bíblia inteira lida! +${XP_RULES.leituraBiblia} XP` : `📖 Você terminou ${b}! +${XP_RULES.leituraLivro} XP`), 50);
    }
  }

  function toggleDia(i) {
    const st = L();
    const feitos = { ...(st.feitos || {}) };
    const ref = `${st.plan.id}:${i}`;
    if (feitos[i]) { delete feitos[i]; Xp.remove('leitura-dia', ref); }
    else { feitos[i] = today(); Xp.add('leitura-dia', ref, XP_RULES.leituraDia); }
    saveL({ ...st, feitos });
    syncLeituraXp();
    Metas.sync();
    return !!feitos[i];
  }

  function leituraClick(b) {
    const a = b.dataset.rt;
    const full = hasFull();
    if (a === 'formato') {
      if (PlanoLeitura.FORMATOS[b.dataset.v].completo && !full) return toast('🔒 O plano “por livro” faz parte do Hub completo. Chega em breve! 👀');
      draft.formato = b.dataset.v;
    } else if (a === 'prazo') {
      if (+b.dataset.v !== 365 && !full) return toast('🔒 Escolher o prazo (como ler 2x no ano) faz parte do Hub completo. 👀');
      draft.dias = +b.dataset.v; draft.custom = '';
    } else if (a === 'comecar') {
      const dias = draft.custom && full ? Math.min(1500, Math.max(30, parseInt(draft.custom, 10) || 365)) : (full ? draft.dias : 365);
      const formato = !full && PlanoLeitura.FORMATOS[draft.formato].completo ? 'padrao' : draft.formato;
      const st = L();
      saveL({ ...st, plan: { id: Cal.uid(), formato, livro: draft.livro, dias, inicio: draft.inicio || today() }, feitos: {} });
      draft = null; monthView = null;
      toast('Plano criado! Bora bibliar 📖');
    } else if (a === 'novo') {
      const st = L();
      const finished = Object.keys(st.feitos || {}).length >= st.plan.dias;
      if (!finished && !confirm('Trocar de plano? O progresso deste plano (e os XP de leitura dele) será apagado. Os livros marcados em “livros que já li” continuam.')) return;
      const id = st.plan.id;
      const concluidos = finished ? [...(st.concluidos || []), { formato: st.plan.formato, dias: st.plan.dias, inicio: st.plan.inicio, fim: today() }] : (st.concluidos || []);
      if (!finished) {
        Store.set('xp', (Store.get('xp') || []).filter((x) => !(['leitura-dia', 'leitura-livro'].includes(x.action) && String(x.ref).startsWith(id + ':')) && !(x.action === 'leitura-biblia' && x.ref === id)));
      }
      saveL({ plan: null, feitos: {}, concluidos });
      Metas.sync();
    } else if (a === 'ajustar') {
      const st = L();
      const first = Array.from({ length: st.plan.dias }, (_, i) => i).find((i) => !st.feitos?.[i]);
      if (first === undefined) return;
      saveL({ ...st, plan: { ...st.plan, inicio: Cal.keyOf(Cal.addDays(Cal.dateOf(today()), -first)) } });
      toast('Datas ajustadas! Hoje é o dia ' + (first + 1) + ' do seu plano. 💛');
    } else if (a === 'mes') {
      const [y, m] = monthView.split('-').map(Number);
      monthView = Cal.keyOf(new Date(y, m - 1 + Number(b.dataset.v), 1)).slice(0, 7);
    } else if (a === 'dia') {
      const on = toggleDia(Number(b.dataset.i));
      if (on) toast(`📖 Leitura feita! +${XP_RULES.leituraDia} XP`);
    } else return false;
    return true;
  }

  // =====================================================================
  //  ORAÇÃO
  // =====================================================================
  const O = () => ({ rotina: [], log: {}, pedidos: [], ...(Store.get('oracao') || {}) });
  const saveO = (v) => Store.set('oracao', v);
  let answering = null; // id do pedido que está recebendo a resposta

  function oracaoHtml() {
    const o = O();
    const k = today();
    const todayLog = o.log[k] || [];
    const rotina = [...o.rotina].sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    const week = Array.from({ length: 7 }, (_, i) => Cal.keyOf(Cal.addDays(Cal.dateOf(weekKey(k)), i)));
    const weekDays = week.filter((d) => (o.log[d] || []).length).length;
    // dias seguidos de oração (se ainda não orou hoje, a sequência de ontem continua valendo)
    let streak = 0;
    for (let d = todayLog.length ? Cal.dateOf(k) : Cal.addDays(Cal.dateOf(k), -1); (o.log[Cal.keyOf(d)] || []).length; d = Cal.addDays(d, -1)) streak++;
    const abertos = o.pedidos.filter((p) => !p.respondido).sort((a, b) => b.data.localeCompare(a.data));
    const respondidos = o.pedidos.filter((p) => p.respondido).sort((a, b) => b.respondido.localeCompare(a.respondido));
    const fmt = (d) => d.split('-').reverse().join('/');

    return `
      <div class="card rt-card">
        <div class="rt-plan-head"><h3 class="rt-h">orei hoje</h3><span class="muted">🔥 ${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'}</span></div>
        <div class="rt-week" aria-label="Dias de oração nesta semana">${week.map((d) => `<span class="${(o.log[d] || []).length ? 'on' : ''} ${d === k ? 'today' : ''}" title="${shortDate(d)}">${'DSTQQSS'[Cal.dateOf(d).getDay()]}</span>`).join('')}<small>${weekDays} de 7 dias nesta semana</small></div>
        <div class="rt-checks">
          ${rotina.map((r) => `<label class="rt-check ${todayLog.includes(r.id) ? 'on' : ''}"><input type="checkbox" data-rt="orei" data-id="${r.id}" ${todayLog.includes(r.id) ? 'checked' : ''} /><span><b>${esc(r.time || '—')}</b> ${esc(r.place)}</span></label>`).join('')}
          <label class="rt-check ${todayLog.includes('extra') ? 'on' : ''}"><input type="checkbox" data-rt="orei" data-id="extra" ${todayLog.includes('extra') ? 'checked' : ''} /><span>${rotina.length ? 'orei em outro momento' : 'orei hoje 🙏'}</span></label>
        </div>
        <p class="muted rt-small">Cada dia de oração vale <b>+${XP_RULES.oracaoDia} XP</b>. As metas da semana e do mês ficam em Desafios.</p>
      </div>

      <div class="card rt-card">
        <h3 class="rt-h">minha rotina de oração</h3>
        <p class="muted rt-small">Seus horários e lugares de oração. Ex.: 6h · no quarto, antes de sair.</p>
        ${rotina.length ? `<ul class="ag-list">${rotina.map((r) => `<li><span class="rt-slot"><b>${esc(r.time || '—')}</b> ${esc(r.place)}</span>
          <button type="button" class="ag-del" data-rt="rot-del" data-id="${r.id}" aria-label="Apagar horário">${icon('x', 14)}</button></li>`).join('')}</ul>` : ''}
        <form class="ag-add" data-rt-form="rotina">
          <input name="time" type="time" aria-label="Horário" class="rt-time" />
          <input name="place" maxlength="80" placeholder="Onde? (ex.: no quarto, no carro…)" aria-label="Lugar" required />
          <button class="btn btn-navy btn-sm" type="submit" aria-label="Adicionar horário">${icon('plus', 16)}</button>
        </form>
      </div>

      <div class="card rt-card">
        <h3 class="rt-h">pedidos de oração</h3>
        <p class="muted rt-small">Só você vê. Quando Deus responder, marque e escreva como foi: é lindo reler depois. ✨</p>
        <form class="ag-add" data-rt-form="pedido">
          <input name="text" maxlength="200" placeholder="Pelo que você está orando?" aria-label="Novo pedido" required />
          <input name="data" type="date" value="${k}" aria-label="Data do pedido" class="rt-date" />
          <button class="btn btn-navy btn-sm" type="submit" aria-label="Adicionar pedido">${icon('plus', 16)}</button>
        </form>
        ${abertos.length ? `<ul class="rt-pedidos">${abertos.map((p) => `<li>
          <div class="rt-ped-top"><span><b>${esc(p.text)}</b><small>desde ${fmt(p.data)}</small></span>
            <span class="rt-ped-act"><button class="btn btn-soft btn-sm" data-rt="responder" data-id="${p.id}">Deus respondeu ✨</button>
            <button type="button" class="ag-del" data-rt="ped-del" data-id="${p.id}" aria-label="Apagar pedido">${icon('x', 14)}</button></span></div>
          ${answering === p.id ? `<form class="rt-answer" data-rt-form="resposta" data-id="${p.id}">
            <textarea name="resposta" rows="2" maxlength="600" placeholder="Como Deus respondeu?"></textarea>
            <div class="rt-answer-row"><input name="data" type="date" value="${k}" aria-label="Data da resposta" class="rt-date" />
              <button class="btn btn-navy btn-sm" type="submit">salvar resposta (+${XP_RULES.pedidoRespondido} XP)</button>
              <button class="btn-link sm" type="button" data-rt="responder" data-id="">cancelar</button></div>
          </form>` : ''}</li>`).join('')}</ul>` : '<p class="muted rt-small">Nenhum pedido em aberto.</p>'}
      </div>

      ${respondidos.length ? `<div class="card rt-card rt-answered">
        <h3 class="rt-h">Deus respondeu ✨</h3>
        <ul class="rt-pedidos">${respondidos.map((p) => `<li><div class="rt-ped-top"><span><b>${esc(p.text)}</b><small>pedido em ${fmt(p.data)} · respondido em ${fmt(p.respondido)}</small></span>
          <button type="button" class="ag-del" data-rt="ped-del" data-id="${p.id}" aria-label="Apagar">${icon('x', 14)}</button></div>
          ${p.resposta ? `<p class="rt-resp">${esc(p.resposta)}</p>` : ''}</li>`).join('')}</ul>
      </div>` : ''}`;
  }

  function oracaoClick(b) {
    const a = b.dataset.rt;
    const id = b.dataset.id;
    const o = O();
    if (a === 'orei') {
      const k = today();
      const log = { ...o.log };
      const list = new Set(log[k] || []);
      if (list.has(id)) list.delete(id); else list.add(id);
      if (list.size) log[k] = [...list]; else delete log[k];
      saveO({ ...o, log });
      if (list.size) { if (Xp.add('oracao-dia', k, XP_RULES.oracaoDia)) toast(`🙏 Dia de oração! +${XP_RULES.oracaoDia} XP`); } else Xp.remove('oracao-dia', k);
      Metas.sync();
    } else if (a === 'rot-del') {
      saveO({ ...o, rotina: o.rotina.filter((r) => r.id !== id) });
    } else if (a === 'responder') {
      answering = id || null;
      refreshContent();
      if (answering) document.querySelector('.rt-answer textarea')?.focus();
      return 'drawn';
    } else if (a === 'ped-del') {
      if (!confirm('Apagar este pedido?')) return true;
      saveO({ ...o, pedidos: o.pedidos.filter((p) => p.id !== id) });
      Xp.remove('pedido-respondido', id);
    } else return false;
    return true;
  }

  function oracaoSubmit(f) {
    const form = f.dataset.rtForm;
    const v = (n) => (f.elements[n]?.value || '').trim();
    const o = O();
    if (form === 'rotina') {
      if (!v('place')) return;
      saveO({ ...o, rotina: [...o.rotina, { id: Cal.uid(), time: v('time'), place: v('place') }] });
    } else if (form === 'pedido') {
      if (!v('text')) return;
      saveO({ ...o, pedidos: [...o.pedidos, { id: Cal.uid(), text: v('text'), data: v('data') || today(), respondido: null, resposta: '' }] });
    } else if (form === 'resposta') {
      const id = f.dataset.id;
      saveO({ ...o, pedidos: o.pedidos.map((p) => (p.id === id ? { ...p, respondido: v('data') || today(), resposta: v('resposta') } : p)) });
      answering = null;
      if (Xp.add('pedido-respondido', id, XP_RULES.pedidoRespondido)) toast(`✨ Glória a Deus! +${XP_RULES.pedidoRespondido} XP`);
    } else return false;
    return true;
  }

  // =====================================================================
  //  JEJUM
  // =====================================================================
  const TIPOS = ['Total (sem comer)', 'Só água', 'Parcial (até um horário)', 'De Daniel', 'De redes sociais / telas', 'Outro'];
  const J = () => Store.get('jejum') || [];
  const fmtHoras = (h) => (h >= 24 && h % 24 === 0 ? `${h / 24} ${h / 24 === 1 ? 'dia' : 'dias'}` : `${h}h`);

  function jejumHtml() {
    const list = [...J()].sort((a, b) => b.data.localeCompare(a.data));
    const k = today();
    const mesAtual = monthKey(k), ano = k.slice(0, 4);
    const doMes = list.filter((j) => monthKey(j.data) === mesAtual).length;
    const horasAno = list.filter((j) => j.data.startsWith(ano)).reduce((s, j) => s + (j.horas || 0), 0);
    const maior = list.reduce((m, j) => Math.max(m, j.horas || 0), 0);
    const meses = Array.from({ length: 6 }, (_, i) => { const d = Cal.dateOf(k); return Cal.keyOf(new Date(d.getFullYear(), d.getMonth() - 5 + i, 1)).slice(0, 7); });
    const porMes = meses.map((m) => list.filter((j) => monthKey(j.data) === m).length);
    const maxMes = Math.max(1, ...porMes);

    return `
      <div class="stats rt-stats">
        <div class="stat"><span class="stat-ico">🍞</span><strong>${doMes}</strong><small>jejuns este mês</small></div>
        <div class="stat"><span class="stat-ico">⏱️</span><strong>${fmtHoras(horasAno)}</strong><small>de jejum em ${ano}</small></div>
        <div class="stat"><span class="stat-ico">🏔️</span><strong>${maior ? fmtHoras(maior) : '—'}</strong><small>seu maior jejum</small></div>
      </div>

      <div class="card rt-card">
        <h3 class="rt-h">registrar jejum</h3>
        <form class="rt-jejum-form" data-rt-form="jejum">
          <label class="fld">Data<input name="data" type="date" value="${k}" required /></label>
          <div class="fld"><span>Duração</span><div class="rt-dur"><input name="qtd" type="number" min="1" max="999" value="12" inputmode="numeric" aria-label="Quanto tempo" required />
            <select name="unidade" aria-label="Unidade"><option value="h">horas</option><option value="d">dias</option></select></div></div>
          <label class="fld">Tipo<select name="tipo">${TIPOS.map((t) => `<option>${t}</option>`).join('')}</select></label>
          <label class="fld rt-wide">Principal motivo<input name="motivo" maxlength="160" placeholder="Ex.: direção sobre o trabalho, pela minha família…" /></label>
          <button class="btn btn-navy" type="submit">registrar (+${XP_RULES.jejum} XP)</button>
        </form>
      </div>

      <div class="card rt-card">
        <h3 class="rt-h">sua constância</h3>
        <div class="rt-bars" role="img" aria-label="Jejuns por mês nos últimos 6 meses">
          ${meses.map((m, i) => `<div class="rt-bar"><span class="rt-bar-n">${porMes[i] || ''}</span><i style="height:${Math.round((porMes[i] / maxMes) * 100)}%"></i><small>${MESES[Number(m.slice(5)) - 1].slice(0, 3)}</small></div>`).join('')}
        </div>
      </div>

      ${list.length ? `<div class="card rt-card"><h3 class="rt-h">histórico</h3><ul class="rt-pedidos">${list.map((j) => `<li><div class="rt-ped-top">
        <span><b>${fmtHoras(j.horas)} · ${esc(j.tipo)}</b><small>${j.data.split('-').reverse().join('/')}${j.motivo ? ' · ' + esc(j.motivo) : ''}</small></span>
        <button type="button" class="ag-del" data-rt="jej-del" data-id="${j.id}" aria-label="Apagar jejum">${icon('x', 14)}</button></div></li>`).join('')}</ul></div>` : ''}`;
  }

  function jejumClick(b) {
    if (b.dataset.rt !== 'jej-del') return false;
    if (!confirm('Apagar este jejum do histórico? Os XP dele saem do seu total.')) return true;
    Store.set('jejum', J().filter((j) => j.id !== b.dataset.id));
    Xp.remove('jejum', b.dataset.id);
    Metas.sync();
    return true;
  }
  function jejumSubmit(f) {
    if (f.dataset.rtForm !== 'jejum') return false;
    const n = Math.max(1, parseInt(f.elements.qtd.value, 10) || 1);
    const horas = f.elements.unidade.value === 'd' ? n * 24 : n;
    const item = { id: Cal.uid(), data: f.elements.data.value || today(), horas, tipo: f.elements.tipo.value, motivo: f.elements.motivo.value.trim() };
    Store.set('jejum', [...J(), item]);
    Xp.add('jejum', item.id, XP_RULES.jejum);
    Metas.sync();
    toast(`🍞 Jejum registrado! +${XP_RULES.jejum} XP`);
    return true;
  }

  // =====================================================================
  //  abas
  // =====================================================================
  const render = (tab) => (tab === 'leitura' ? (L().plan ? leituraPlano() : leituraEscolha()) : tab === 'oracao' ? oracaoHtml() : jejumHtml());

  function onClick(e, tab) {
    const b = e.target.closest('[data-rt]');
    if (!b || b.disabled) return;
    const r = tab === 'leitura' ? leituraClick(b) : tab === 'oracao' ? oracaoClick(b) : jejumClick(b);
    if (r === true) refreshContent();
  }
  function onSubmit(e, tab) {
    const f = e.target.closest('[data-rt-form]');
    if (!f) return;
    e.preventDefault();
    const ok = tab === 'oracao' ? oracaoSubmit(f) : jejumSubmit(f);
    if (ok) { refreshContent(); document.querySelector(`[data-rt-form="${f.dataset.rtForm}"] input:not([type=time]):not([type=date])`)?.focus(); }
  }
  function onInput(e) {
    const t = e.target.closest('[data-rt-field]');
    if (!t || !draft) return;
    const k = t.dataset.rtField;
    draft[k] = t.value;
    if (k === 'custom') { document.querySelectorAll('.rt-chip').forEach((c) => c.classList.toggle('on', c.classList.contains('rt-custom') ? !!t.value : !t.value && c.dataset.v == draft.dias)); }
    if (k === 'livro') refreshContent();
  }

  return { render, onClick, onSubmit, onInput, weekKey, monthKey };
})();

// =====================================================================
//  METAS DE CONSTÂNCIA (aparecem em Desafios; o XP entra sozinho quando a meta é batida)
// =====================================================================
const Metas = (() => {
  // datas em que cada área "aconteceu"
  const eventos = {
    oracao: () => Object.keys((Store.get('oracao') || {}).log || {}).filter((k) => (Store.get('oracao').log[k] || []).length),
    jejum: () => (Store.get('jejum') || []).map((j) => j.data),
    leitura: () => [...new Set(Object.values((Store.get('leitura') || {}).feitos || {}))],
  };
  const periodKey = (periodo, k) => (periodo === 'semana' ? Rotina.weekKey(k) : Rotina.monthKey(k));
  const contagem = (m) => {
    const c = {};
    eventos[m.area]().forEach((k) => { const p = periodKey(m.periodo, k); c[p] = (c[p] || 0) + 1; });
    return c;
  };

  function sync() {
    for (const m of METAS) {
      const c = contagem(m);
      const wanted = new Set(Object.entries(c).filter(([, n]) => n >= m.alvo).map(([p]) => `${m.id}:${p}`));
      const added = Xp.sync('meta', m.id + ':', wanted, m.xp);
      const now = `${m.id}:${periodKey(m.periodo, Cal.todayKey())}`;
      if (added.includes(now)) setTimeout(() => toast(`🎯 Meta batida: ${m.titulo}! +${m.xp} XP`), 400);
    }
  }

  // progresso da semana / mês atual
  const atual = () => METAS.map((m) => {
    const n = contagem(m)[periodKey(m.periodo, Cal.todayKey())] || 0;
    return { ...m, n: Math.min(n, m.alvo), ok: n >= m.alvo };
  });

  return { sync, atual };
})();
