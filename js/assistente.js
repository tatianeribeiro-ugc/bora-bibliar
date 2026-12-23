// Assistente com IA: Tatinha IA, a assistente virtual personalizada (com o jeito da Tati).
// A conversa fica só neste aparelho (localStorage). O servidor (função "assistente") recebe
// as últimas mensagens, fala com a IA e devolve a resposta; ele guarda só a contagem do mês.

const Assistant = (() => {
  const BOT = {
    name: 'Tatinha IA',
    hello: 'Oi! Eu sou a Tatinha IA, sua assistente virtual personalizada do Bora Bibliar. Pode me perguntar sobre a Bíblia, a vida cristã, ou pedir ajuda para organizar sua rotina com Deus. Por onde vamos começar? 💛',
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
    try { return { chat: [], usage: null, ...JSON.parse(localStorage.getItem(key()) || '{}') }; }
    catch (e) { return { chat: [], usage: null }; }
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

  // Carinhas da Tatinha (img/tatinha/*.webp): cada resposta escolhe uma pelo jeito da mensagem.
  const faceImg = (name, cls = 'ia-face') => `<img class="${cls}" src="./img/tatinha/${name}.webp" alt="" width="40" height="40" aria-hidden="true">`;
  function faceFor(m) {
    if (m.error) return 'assustada';
    const t = m.content;
    if (/kkk/i.test(t)) return 'piscadinha';
    if (/\b(orar|ore|oremos|vamos orar|oração|orações|amém)\b/i.test(t)) return 'ora';
    if (/amei|❤|💛|🥰|💕|♥/.test(t)) return 'coracao';
    if (/plano de leitura|devocional/i.test(t)) return 'biblia';
    return 'dica';
  }
  const helloFace = () => (new Date().getMonth() === 11 ? 'natal' : 'oi');

  const isAdmin = () => Store.get('profile').role === 'admin';

  function render() {
    if (!Store.isCloud()) return `<div class="card"><p class="muted">O assistente funciona só com a conta online.</p></div>`;
    if (!isAdmin()) return `<div class="card"><p class="muted">${ERRORS.fechado}</p></div>`;
    const s = load();
    const chat = s.chat;
    const usage = s.usage ? `<span class="ia-usage">${s.usage.usadas} de ${s.usage.limite} mensagens este mês</span>` : '';
    return `
      <div class="ia-top">
        <span class="pill">${icon('lock', 14)} modo teste · só a administração vê</span>
        ${usage}
      </div>

      <div class="card ia-chat">
        <div class="ia-head">
          ${faceImg('biblia', 'ia-face lg')}
          <div><strong>${BOT.name}</strong><small>sua assistente virtual personalizada</small></div>
        </div>
        <div class="ia-msgs" id="iaMsgs" aria-live="polite">
          <div class="ia-msg bot">${faceImg(helloFace())}<div class="ia-bubble">${format(BOT.hello)}</div></div>
          ${chat.map((m) => m.role === 'user'
            ? `<div class="ia-msg me"><div class="ia-bubble">${format(m.content)}</div></div>`
            : `<div class="ia-msg bot ${m.error ? 'err' : ''}">${faceImg(faceFor(m))}<div class="ia-bubble">${format(m.content)}</div></div>`).join('')}
          ${sending ? `<div class="ia-msg bot">${faceImg('pensando')}<div class="ia-bubble ia-typing"><span></span><span></span><span></span></div></div>` : ''}
        </div>
        <form class="ia-form" id="iaForm">
          <textarea name="q" rows="2" maxlength="4000" placeholder="Escreva para a ${BOT.name}…" ${sending ? 'disabled' : ''}></textarea>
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
    if (e.target.closest('[data-ia-clear]') && !sending && confirm('Apagar esta conversa deste aparelho e começar uma nova?')) {
      const s = load(); s.chat = []; save(s); refreshContent(); afterRender();
    }
  }

  async function onSubmit(e) {
    if (e.target.id !== 'iaForm') return;
    e.preventDefault();
    const text = new FormData(e.target).get('q').trim();
    if (!text || sending) return;

    const s = load();
    s.chat = [...s.chat, { role: 'user', content: text, at: new Date().toISOString() }];
    save(s);
    sending = true;
    refreshContent(); afterRender();

    // mensagens de erro não vão para a IA
    const history = s.chat.filter((m) => !m.error).map(({ role, content }) => ({ role, content }));
    let res;
    try { res = await Cloud.askAssistant({ mensagens: history }); }
    catch (err) { res = { erro: 'rede' }; }

    const s2 = load();
    if (res?.texto) {
      s2.chat.push({ role: 'assistant', content: res.texto, at: new Date().toISOString() });
      s2.usage = { usadas: res.usadas, limite: res.limite, month: Cloud.monthKey() };
    } else {
      const msg = ERRORS[res?.erro] || 'Algo deu errado. Tente de novo daqui a pouco.';
      s2.chat.push({ role: 'assistant', content: msg, error: true, at: new Date().toISOString() });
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
  label: 'Tatinha IA', icon: 'sparkle', sub: 'Sua assistente virtual personalizada: tire suas dúvidas sobre a Bíblia, a vida cristã e organize sua rotina com Deus',
  plano: 'completo', // no gratuito aparece com cadeado; a função "assistente" também confere no servidor
  teaser: { face: 'coracao', title: 'Conheça a Tatinha IA, sua assistente virtual personalizada',
    text: 'Uma amiga que pensa junto com você: tira dúvidas sobre a Bíblia, traz o contexto histórico, ajuda a montar seu plano de leitura e a organizar sua rotina com Deus. Tudo com o jeitinho do Bora Bibliar!',
    bullets: ['Dúvidas bíblicas e contexto histórico', 'Plano de leitura e rotina devocional do seu jeito', 'Ajuda pra preparar estudos, reflexões e orações'] },
  render: Assistant.render, afterRender: Assistant.afterRender, onClick: Assistant.onClick, onSubmit: Assistant.onSubmit,
};
