// Assistente com IA: Ester (acolhedora) e Paulo (direto).
// A conversa fica só neste aparelho (localStorage). O servidor (função "assistente") recebe
// as últimas mensagens, fala com a IA e devolve a resposta; ele guarda só a contagem do mês.

const Assistant = (() => {
  const STYLES = {
    ester: { name: 'Ester', emoji: '🌷', desc: 'acolhedora e sensível', hello: 'Oi! Eu sou a Ester, a assistente do Bora Bibliar. Posso te ajudar com contexto histórico, dúvidas da Bíblia, sua rotina devocional e suas metas com Deus. Sobre o que vamos conversar hoje?' },
    paulo: { name: 'Paulo', emoji: '📜', desc: 'simples e direto', hello: 'Olá! Sou o Paulo, assistente do Bora Bibliar. Pode mandar sua dúvida bíblica, pedir contexto histórico ou ajuda para organizar sua rotina e metas. Vamos lá?' },
  };
  const ERRORS = {
    limite: 'Você chegou ao limite de mensagens deste mês. No mês que vem o contador zera. 🙏',
    fechado: 'O assistente ainda está em fase de testes. Em breve ele abre para todos!',
    login: 'Sua sessão expirou. Saia e entre de novo na sua conta.',
    chave: 'O assistente ainda não está configurado (falta a chave da IA no servidor).',
    config: 'O assistente ainda não está configurado (falta a declaração de fé no banco).',
    ocupado: 'O assistente está muito ocupado agora. Tente de novo em um minutinho.',
    rede: 'Não consegui falar com o assistente. Confira sua internet e tente de novo.',
  };

  let sending = false;
  const key = () => `boraBibliar:ia:${Cloud.userId() || 'local'}`;

  function load() {
    try { return { style: 'ester', chats: { ester: [], paulo: [] }, usage: null, ...JSON.parse(localStorage.getItem(key()) || '{}') }; }
    catch (e) { return { style: 'ester', chats: { ester: [], paulo: [] }, usage: null }; }
  }
  function save(s) { try { localStorage.setItem(key(), JSON.stringify(s)); } catch (e) { /* sem espaço */ } }

  // texto da IA → HTML simples (negrito, itálico, listas e parágrafos), sempre escapado antes
  function format(text) {
    const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*(\S.*?)\*(?=[\s.,;:!?)]|$)/g, '$1<em>$2</em>');
    const out = [];
    let list = null;
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      const item = line.match(/^(?:[-•*]|\d+[.)])\s+(.*)$/);
      if (item) { (list ||= []).push(`<li>${inline(item[1])}</li>`); continue; }
      if (list) { out.push(`<ul>${list.join('')}</ul>`); list = null; }
      if (line) out.push(`<p>${inline(line.replace(/^#+\s*/, ''))}</p>`);
    }
    if (list) out.push(`<ul>${list.join('')}</ul>`);
    return out.join('');
  }

  const isAdmin = () => Store.get('profile').role === 'admin';

  function render() {
    if (!Store.isCloud()) return `<div class="card"><p class="muted">O assistente funciona só com a conta online.</p></div>`;
    if (!isAdmin()) return `<div class="card"><p class="muted">${ERRORS.fechado}</p></div>`;
    const s = load();
    const st = STYLES[s.style];
    const chat = s.chats[s.style] || [];
    const usage = s.usage ? `<span class="ia-usage">${s.usage.usadas} de ${s.usage.limite} mensagens este mês</span>` : '';
    return `
      <div class="ia-top">
        <span class="pill">${icon('lock', 14)} modo teste · só a administração vê</span>
        ${usage}
      </div>
      <div class="ia-styles" role="radiogroup" aria-label="Escolha o estilo do assistente">
        ${Object.entries(STYLES).map(([id, x]) => `
          <button class="ia-style ${s.style === id ? 'on' : ''}" role="radio" aria-checked="${s.style === id}" data-ia-style="${id}">
            <span class="ia-avatar">${x.emoji}</span>
            <span><strong>${x.name}</strong><small>${x.desc}</small></span>
          </button>`).join('')}
      </div>

      <div class="card ia-chat">
        <div class="ia-msgs" id="iaMsgs" aria-live="polite">
          <div class="ia-msg bot"><span class="ia-avatar sm">${st.emoji}</span><div class="ia-bubble">${format(st.hello)}</div></div>
          ${chat.map((m) => m.role === 'user'
            ? `<div class="ia-msg me"><div class="ia-bubble">${format(m.content)}</div></div>`
            : `<div class="ia-msg bot ${m.error ? 'err' : ''}"><span class="ia-avatar sm">${st.emoji}</span><div class="ia-bubble">${format(m.content)}</div></div>`).join('')}
          ${sending ? `<div class="ia-msg bot"><span class="ia-avatar sm">${st.emoji}</span><div class="ia-bubble ia-typing"><span></span><span></span><span></span></div></div>` : ''}
        </div>
        <form class="ia-form" id="iaForm">
          <textarea name="q" rows="2" maxlength="4000" placeholder="Escreva para ${st.name}…" ${sending ? 'disabled' : ''}></textarea>
          <button class="btn btn-navy" type="submit" ${sending ? 'disabled' : ''}>enviar ${icon('arrowRight', 16)}</button>
        </form>
        <div class="ia-foot">
          <small class="muted">As conversas ficam salvas só neste aparelho. A IA pode errar: confira sempre na Bíblia.</small>
          ${chat.length ? `<button class="btn-link sm" type="button" data-ia-clear>nova conversa</button>` : ''}
        </div>
      </div>`;
  }

  function afterRender() {
    const box = document.getElementById('iaMsgs');
    if (box) box.scrollTop = box.scrollHeight;
    const ta = document.querySelector('#iaForm textarea');
    if (ta && !sending) {
      ta.focus();
      ta.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ta.form.requestSubmit(); }
      });
    }
  }

  function onClick(e) {
    const style = e.target.closest('[data-ia-style]');
    if (style && !sending) {
      const s = load(); s.style = style.dataset.iaStyle; save(s); refreshContent(); afterRender();
    }
    if (e.target.closest('[data-ia-clear]') && !sending && confirm('Apagar esta conversa deste aparelho e começar uma nova?')) {
      const s = load(); s.chats[s.style] = []; save(s); refreshContent(); afterRender();
    }
  }

  async function onSubmit(e) {
    if (e.target.id !== 'iaForm') return;
    e.preventDefault();
    const text = new FormData(e.target).get('q').trim();
    if (!text || sending) return;

    const s = load();
    const style = s.style;
    s.chats[style] = [...(s.chats[style] || []), { role: 'user', content: text, at: new Date().toISOString() }];
    save(s);
    sending = true;
    refreshContent(); afterRender();

    // mensagens de erro não vão para a IA
    const history = s.chats[style].filter((m) => !m.error).map(({ role, content }) => ({ role, content }));
    let res;
    try { res = await Cloud.askAssistant({ estilo: style, mensagens: history }); }
    catch (err) { res = { erro: 'rede' }; }

    const s2 = load();
    if (res?.texto) {
      s2.chats[style].push({ role: 'assistant', content: res.texto, at: new Date().toISOString() });
      s2.usage = { usadas: res.usadas, limite: res.limite, month: Cloud.monthKey() };
    } else {
      const msg = ERRORS[res?.erro] || 'Algo deu errado. Tente de novo daqui a pouco.';
      s2.chats[style].push({ role: 'assistant', content: msg, error: true, at: new Date().toISOString() });
      if (res?.erro === 'limite') s2.usage = { usadas: res.usadas, limite: res.limite, month: Cloud.monthKey() };
    }
    // contador de outro mês não vale mais
    if (s2.usage && s2.usage.month !== Cloud.monthKey()) s2.usage = null;
    save(s2);
    sending = false;
    if (currentRoute() === 'assistente') { refreshContent(); afterRender(); }
  }

  return { render, afterRender, onClick, onSubmit };
})();

PAGES.assistente = {
  label: 'Assistente IA', icon: 'sparkle', sub: 'Ester e Paulo: tire dúvidas e organize sua rotina com Deus',
  adminOnly: true, // modo teste: some do menu para quem não é administração
  render: Assistant.render, afterRender: Assistant.afterRender, onClick: Assistant.onClick, onSubmit: Assistant.onSubmit,
};
