// Agenda: o caderno do dia. Mostra os compromissos do Calendário (sem cadastrar duas vezes)
// e dá espaço livre para escrever, post-its, lembretes e uma checklist pequena no rodapé.
// Dados: Store 'agenda' (pessoal) { 'AAAA-MM-DD': { notes, postits, reminders, checklist } }.

const Agenda = (() => {
  const POSTIT_COLORS = ['amarelo', 'rosa', 'verde', 'azul'];
  let day = null; // dia aberto ('AAAA-MM-DD')
  let typingTimer = null;

  const blankDay = () => ({ notes: '', postits: [], reminders: [], checklist: [] });
  const get = (k) => ({ ...blankDay(), ...(Store.get('agenda') || {})[k] });
  function put(k, data) {
    const all = { ...(Store.get('agenda') || {}) };
    const empty = !data.notes.trim() && !data.postits.length && !data.reminders.length && !data.checklist.length;
    if (empty) delete all[k]; else all[k] = data;
    Store.set('agenda', all);
  }
  const change = (fn) => { const d = get(day); fn(d); put(day, d); };

  // ---------- compromissos vindos do Calendário ----------
  function commitments(k) {
    const it = Cal.itemsOn(k);
    const rows = [];
    it.hol.forEach((h) => rows.push(`<li class="ag-c hol"><span class="ag-c-ico">✝️</span><span>${esc(h)}</span></li>`));
    it.anns.forEach((a) => rows.push(`<li class="ag-c ann"><span class="ag-c-ico">${icon(Cal.KINDS[a.kind]?.icon || 'megaphone', 14)}</span><span>${a.time ? `<b>${esc(a.time)}</b> ` : ''}${esc(a.title)}</span></li>`));
    if (it.devo) rows.push(`<li class="ag-c devo"><span class="ag-c-ico">📖</span><span>${it.devoSug ? 'Sugestão de devocional: ' : 'Devocional: '}<b>${esc(it.devo)}</b></span></li>`);
    it.evs.forEach((e) => rows.push(`<li class="ag-c ev" style="${Cal.tagStyle(e.tagId)}"><span class="ag-c-ico">●</span><span>${e.time ? `<b>${esc(e.time)}</b> ` : ''}${esc(e.title)}${Cal.tagOf(e.tagId) ? ` <small>· ${esc(Cal.tagOf(e.tagId).name)}</small>` : ''}</span></li>`));
    return rows;
  }

  function render() {
    day ||= Cal.todayKey();
    const d = get(day);
    const isToday = day === Cal.todayKey();
    const com = commitments(day);
    const done = d.checklist.filter((c) => c.done).length;
    const reminders = [...d.reminders].sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));

    return `
      <div class="ag-bar">
        <button class="icon-btn sm" data-ag="prev" aria-label="Dia anterior">${icon('chevronLeft', 18)}</button>
        <div class="ag-date"><strong>${esc(Cal.longDate(day))}</strong>${isToday ? '<span class="pill">hoje</span>' : ''}</div>
        <button class="icon-btn sm" data-ag="next" aria-label="Próximo dia">${icon('chevronRight', 18)}</button>
        ${isToday ? '' : '<button class="btn btn-soft btn-sm" data-ag="today">voltar para hoje</button>'}
      </div>

      <section class="card ag-com">
        <div class="ag-head"><h3>compromissos do dia</h3><a class="btn-link sm" href="#/calendario">${com.length ? 'abrir no calendário' : '+ adicionar no calendário'}</a></div>
        ${com.length ? `<ul class="ag-com-list">${com.join('')}</ul>` : '<p class="muted ag-empty">Nenhum compromisso no calendário para este dia.</p>'}
      </section>

      <div class="ag-grid">
        <section class="ag-paper">
          <h3>meu caderno</h3>
          <textarea id="agNotes" aria-label="Anotações do dia" placeholder="Escreva livremente: o que Deus falou com você, ideias, orações, o que precisar...">${esc(d.notes)}</textarea>
        </section>

        <div class="ag-side">
          <section class="card ag-box">
            <div class="ag-head"><h3>post-its</h3><button class="btn-link sm" data-ag="postit-add">+ novo post-it</button></div>
            ${d.postits.length ? `<div class="ag-postits">${d.postits.map((p) => `
              <div class="ag-postit ${p.color}">
                <textarea data-postit="${p.id}" aria-label="Post-it" maxlength="300" placeholder="escreva aqui...">${esc(p.text)}</textarea>
                <div class="ag-postit-tools">
                  <button type="button" data-ag="postit-color" data-id="${p.id}" aria-label="Trocar cor" title="trocar cor">🎨</button>
                  <button type="button" data-ag="postit-del" data-id="${p.id}" aria-label="Apagar post-it" title="apagar">${icon('x', 14)}</button>
                </div>
              </div>`).join('')}</div>` : '<p class="muted ag-empty">Um recadinho rápido? Crie um post-it.</p>'}
          </section>

          <section class="card ag-box">
            <div class="ag-head"><h3>lembretes</h3></div>
            ${reminders.length ? `<ul class="ag-list">${reminders.map((r) => `
              <li class="${r.done ? 'done' : ''}">
                <label><input type="checkbox" data-ag-check="reminders" data-id="${r.id}" ${r.done ? 'checked' : ''} /><span>${r.time ? `<b>${esc(r.time)}</b> ` : ''}${esc(r.text)}</span></label>
                <button type="button" class="ag-del" data-ag="del" data-list="reminders" data-id="${r.id}" aria-label="Apagar lembrete">${icon('x', 14)}</button>
              </li>`).join('')}</ul>` : ''}
            <form class="ag-add" data-ag-form="reminders">
              <input name="time" type="time" aria-label="Horário (opcional)" />
              <input name="text" maxlength="120" placeholder="Lembrar de..." aria-label="Novo lembrete" required />
              <button class="btn btn-navy btn-sm" type="submit" aria-label="Adicionar lembrete">${icon('plus', 16)}</button>
            </form>
          </section>
        </div>
      </div>

      <section class="card ag-check">
        <div class="ag-head"><h3>checklist do dia</h3>${d.checklist.length ? `<small class="muted">${done} de ${d.checklist.length} feitos</small>` : ''}</div>
        ${d.checklist.length ? `<ul class="ag-list ag-check-list">${d.checklist.map((c) => `
          <li class="${c.done ? 'done' : ''}">
            <label><input type="checkbox" data-ag-check="checklist" data-id="${c.id}" ${c.done ? 'checked' : ''} /><span>${esc(c.text)}</span></label>
            <button type="button" class="ag-del" data-ag="del" data-list="checklist" data-id="${c.id}" aria-label="Apagar item">${icon('x', 14)}</button>
          </li>`).join('')}</ul>` : ''}
        <form class="ag-add" data-ag-form="checklist">
          <input name="text" maxlength="100" placeholder="Nova tarefa do dia" aria-label="Nova tarefa" required />
          <button class="btn btn-navy btn-sm" type="submit" aria-label="Adicionar tarefa">${icon('plus', 16)}</button>
        </form>
      </section>`;
  }

  const redraw = () => { refreshContent(); };
  function go(k) { flush(); day = k; redraw(); }

  function onClick(e) {
    const chk = e.target.closest('[data-ag-check]');
    if (chk) {
      change((d) => { const it = d[chk.dataset.agCheck].find((x) => x.id === chk.dataset.id); if (it) it.done = chk.checked; });
      redraw();
      return;
    }
    const b = e.target.closest('[data-ag]');
    if (!b) return;
    const a = b.dataset.ag;
    const id = b.dataset.id;
    if (a === 'prev') go(Cal.keyOf(Cal.addDays(Cal.dateOf(day), -1)));
    if (a === 'next') go(Cal.keyOf(Cal.addDays(Cal.dateOf(day), 1)));
    if (a === 'today') go(Cal.todayKey());
    if (a === 'postit-add') {
      flush();
      const n = get(day).postits.length;
      const nid = Cal.uid();
      change((d) => d.postits.push({ id: nid, text: '', color: POSTIT_COLORS[n % POSTIT_COLORS.length] }));
      redraw();
      document.querySelector(`[data-postit="${nid}"]`)?.focus();
    }
    if (a === 'postit-color') {
      flush();
      change((d) => { const p = d.postits.find((x) => x.id === id); if (p) p.color = POSTIT_COLORS[(POSTIT_COLORS.indexOf(p.color) + 1) % POSTIT_COLORS.length]; });
      redraw();
    }
    if (a === 'postit-del') {
      const p = get(day).postits.find((x) => x.id === id);
      if (p?.text.trim() && !confirm('Apagar este post-it?')) return;
      flush();
      change((d) => { d.postits = d.postits.filter((x) => x.id !== id); });
      redraw();
    }
    if (a === 'del') {
      flush();
      change((d) => { d[b.dataset.list] = d[b.dataset.list].filter((x) => x.id !== id); });
      redraw();
    }
  }

  // texto livre e post-its: salva enquanto escreve (sem redesenhar a tela, pra não perder o cursor)
  let pending = null;
  function flush() {
    clearTimeout(typingTimer);
    if (!pending) return;
    const { k, notes, postits } = pending;
    pending = null;
    const d = get(k);
    if (notes !== undefined) d.notes = notes;
    Object.entries(postits || {}).forEach(([pid, text]) => { const p = d.postits.find((x) => x.id === pid); if (p) p.text = text; });
    put(k, d);
  }
  function onInput(e) {
    const t = e.target;
    if (t.id !== 'agNotes' && !t.dataset.postit) return;
    pending ||= { k: day, postits: {} };
    if (t.id === 'agNotes') pending.notes = t.value; else pending.postits[t.dataset.postit] = t.value;
    clearTimeout(typingTimer);
    typingTimer = setTimeout(flush, 600);
  }

  function onSubmit(e) {
    const list = e.target.dataset?.agForm;
    if (!list) return;
    e.preventDefault();
    const f = new FormData(e.target);
    const text = (f.get('text') || '').trim();
    if (!text) return;
    flush();
    change((d) => d[list].push(list === 'reminders'
      ? { id: Cal.uid(), time: f.get('time') || '', text, done: false }
      : { id: Cal.uid(), text, done: false }));
    redraw();
    document.querySelector(`[data-ag-form="${list}"] input[name="text"]`)?.focus();
  }

  function onEnter() { flush(); day = Cal.todayKey(); }

  // salva o que estiver pendente ao sair da tela ou fechar o app
  window.addEventListener('hashchange', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

  return { render, onClick, onInput, onSubmit, onEnter };
})();

PAGES.agenda = {
  label: 'Agenda', icon: 'pencil', sub: 'seu caderno do dia: anotações, post-its, lembretes e checklist',
  render: Agenda.render, onClick: Agenda.onClick, onInput: Agenda.onInput, onSubmit: Agenda.onSubmit, onEnter: Agenda.onEnter,
};
