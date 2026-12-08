'use strict';
/* ===== 1. CONFIGURAÇÃO DA IA (etapa futura) =====
   NUNCA coloque chave de API aqui. Na próxima etapa, crie um servidor
   (backend) que guarda a chave e preencha o endpoint abaixo. */
const AI_CONFIG = { endpoint: '/api/ai' };
async function askAI(payload) {
  if (!AI_CONFIG.endpoint) throw new Error('NOT_CONNECTED');
  const r = await fetch(AI_CONFIG.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  if (!r.ok) throw new Error('HTTP_' + r.status);
  return (await r.json()).text;
}

/* ===== 2. TEXTOS (PT / EN) ===== */
const T = {
pt: {
 slogan:'Inteligência para criar, organizar e crescer.', newChat:'Nova conversa', history:'Histórico', noHistory:'Nenhuma conversa ainda.', language:'Idioma', untitled:'Nova conversa',
 welcomeTitle:'Como posso ajudar seu negócio hoje?', welcomeText:'Converse com a assistente ou escolha uma ferramenta para começar.',
 placeholder:'Escreva sua pergunta…', send:'Enviar', del:'Apagar conversa',
 'n.assistant':'Assistente inteligente', 'd.assistant':'Tire dúvidas e peça ideias em uma conversa.',
 'n.social':'Conteúdo para redes sociais', 'd.social':'Posts, legendas e roteiros curtos.',
 'n.ads':'Anúncios e textos comerciais', 'd.ads':'Textos que apresentam e vendem seu produto.',
 'n.email':'E-mails profissionais', 'd.email':'Mensagens claras para clientes e parceiros.',
 'n.plan':'Planejador de negócios e tarefas', 'd.plan':'Transforme um objetivo em um plano de ação.',
 'f.topic':'Tema do post','f.network':'Rede social','f.tone':'Tom de voz','f.product':'Produto ou serviço','f.audience':'Público-alvo','f.adgoal':'Objetivo do anúncio',
 'f.purpose':'Assunto do e-mail','f.recipient':'Para quem?','f.objective':'Objetivo do negócio','f.deadline':'Prazo','f.resources':'Recursos disponíveis',
 'o.instagram':'Instagram','o.tiktok':'TikTok','o.linkedin':'LinkedIn','o.friendly':'Amigável','o.professional':'Profissional','o.fun':'Divertido','o.formal':'Formal','o.direct':'Direto',
 'o.sell':'Vender','o.leads':'Captar contatos','o.awareness':'Divulgar a marca',
 build:'Montar solicitação', clear:'Limpar', copy:'Copiar', copied:'Copiado!', resultTitle:'Solicitação pronta',
 notice:'A IA ainda não está conectada. Esta versão prepara a solicitação; a resposta aparecerá aqui quando a integração for ativada.',
 'p.social':'Crie um post para redes sociais com estas informações:','p.ads':'Escreva um anúncio com estas informações:','p.email':'Escreva um e-mail profissional com estas informações:','p.plan':'Monte um plano de ação com estas informações:'
},
en: {
 slogan:'Intelligence to create, organize and grow.', newChat:'New chat', history:'History', noHistory:'No chats yet.', language:'Language', untitled:'New chat',
 welcomeTitle:'How can I help your business today?', welcomeText:'Chat with the assistant or pick a tool to get started.',
 placeholder:'Type your question…', send:'Send', del:'Delete chat',
 'n.assistant':'Smart assistant', 'd.assistant':'Ask questions and get ideas in a chat.',
 'n.social':'Social media content', 'd.social':'Posts, captions and short scripts.',
 'n.ads':'Ads and sales copy', 'd.ads':'Copy that presents and sells your product.',
 'n.email':'Professional emails', 'd.email':'Clear messages for clients and partners.',
 'n.plan':'Business and task planner', 'd.plan':'Turn a goal into an action plan.',
 'f.topic':'Post topic','f.network':'Social network','f.tone':'Tone of voice','f.product':'Product or service','f.audience':'Target audience','f.adgoal':'Ad goal',
 'f.purpose':'Email subject','f.recipient':'Who is it for?','f.objective':'Business goal','f.deadline':'Deadline','f.resources':'Available resources',
 'o.instagram':'Instagram','o.tiktok':'TikTok','o.linkedin':'LinkedIn','o.friendly':'Friendly','o.professional':'Professional','o.fun':'Fun','o.formal':'Formal','o.direct':'Direct',
 'o.sell':'Sell','o.leads':'Collect leads','o.awareness':'Build awareness',
 build:'Build request', clear:'Clear', copy:'Copy', copied:'Copied!', resultTitle:'Request ready',
 notice:'AI is not connected yet. This version prepares the request; the answer will appear here once the integration is enabled.',
 'p.social':'Create a social media post with this information:','p.ads':'Write an ad with this information:','p.email':'Write a professional email with this information:','p.plan':'Build an action plan with this information:'
}};

/* ===== 3. FERRAMENTAS: [campo, tipo, opções] ===== */
const TOOLS = {
 social:{icon:'#',fields:[['topic','text'],['network','select',['instagram','tiktok','linkedin']],['tone','select',['friendly','professional','fun']]]},
 ads:{icon:'◎',fields:[['product','text'],['audience','text'],['adgoal','select',['sell','leads','awareness']]]},
 email:{icon:'✉',fields:[['purpose','text'],['recipient','text'],['tone','select',['formal','friendly','direct']]]},
 plan:{icon:'▤',fields:[['objective','area'],['deadline','text'],['resources','area']]}
};
const VIEWS = ['assistant', ...Object.keys(TOOLS)];

/* ===== 4. ESTADO (salvo no navegador) ===== */
const $ = s => document.querySelector(s);
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
let lang = load('nexa.lang', 'pt'), chats = load('nexa.chats', []), activeId = load('nexa.active', null), view = 'assistant';
const save = () => { try { localStorage.setItem('nexa.lang', JSON.stringify(lang)); localStorage.setItem('nexa.chats', JSON.stringify(chats)); localStorage.setItem('nexa.active', JSON.stringify(activeId)); } catch (e) {} };
const t = k => T[lang][k] ?? k;
const active = () => chats.find(c => c.id === activeId);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

/* ===== 5. DESENHO DA TELA ===== */
function renderStatic() {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  document.querySelectorAll('[data-i18n]').forEach(n => n.textContent = t(n.dataset.i18n));
  document.querySelectorAll('[data-i18n-ph]').forEach(n => n.placeholder = t(n.dataset.i18nPh));
  $('#lang').value = lang;
}
function renderNav() {
  const nav = $('#nav'); nav.innerHTML = '';
  VIEWS.forEach(v => {
    const b = el('button', 'nav-item' + (v === view ? ' on' : ''));
    b.append(el('i', '', v === 'assistant' ? '✦' : TOOLS[v].icon), el('span', '', t('n.' + v)));
    b.onclick = () => go(v); nav.append(b);
  });
  const g = $('#toolsGrid'); g.innerHTML = '';
  VIEWS.slice(1).forEach(v => {
    const b = el('button', 'tool-card'); b.append(el('b', '', t('n.' + v)), el('span', '', t('d.' + v)));
    b.onclick = () => go(v); g.append(b);
  });
}
function renderHistory() {
  const h = $('#history'); h.innerHTML = '';
  if (!chats.length) return h.append(el('p', 'empty', t('noHistory')));
  chats.forEach(c => {
    const row = el('div', 'h-row' + (c.id === activeId ? ' on' : ''));
    const open = el('button', '', c.title || t('untitled')); open.onclick = () => { activeId = c.id; go('assistant'); };
    const del = el('button', 'del', '✕'); del.setAttribute('aria-label', t('del'));
    del.onclick = () => { chats = chats.filter(x => x.id !== c.id); if (activeId === c.id) activeId = null; save(); renderAll(); };
    row.append(open, del); h.append(row);
  });
}
function renderChat() {
  const c = active(), m = $('#msgs'); m.innerHTML = '';
  $('#welcome').style.display = c && c.msgs.length ? 'none' : '';
  (c ? c.msgs : []).forEach(x => m.append(el('div', 'msg ' + x.role, x.role === 'notice' ? t('notice') : x.text)));
  const s = $('#scroll'); s.scrollTop = s.scrollHeight;
}
function renderTool(id) {
  const box = $('#toolBox'); box.innerHTML = '';
  const wrap = el('form', 'tool'); wrap.append(el('p', '', t('d.' + id)));
  const inputs = {};
  TOOLS[id].fields.forEach(([k, type, opts]) => {
    const f = el('div', 'field'), lab = el('label', '', t('f.' + k)); lab.htmlFor = 'f-' + k;
    let i;
    if (type === 'select') { i = el('select'); opts.forEach(o => { const op = el('option', '', t('o.' + o)); op.value = o; i.append(op); }); }
    else if (type === 'area') i = el('textarea'); else i = el('input'); 
    i.id = 'f-' + k; inputs[k] = i; f.append(lab, i); wrap.append(f);
  });
  const act = el('div', 'actions'), go1 = el('button', 'primary', t('build')), clr = el('button', 'ghost', t('clear'));
  go1.type = 'submit'; clr.type = 'button'; act.append(go1, clr); wrap.append(act);
  const out = el('div', 'result'); out.hidden = true; wrap.append(out);
  clr.onclick = () => { wrap.reset(); out.hidden = true; };
  wrap.onsubmit = async e => {
    e.preventDefault();
    const lines = TOOLS[id].fields.map(([k, type]) => {
      const v = inputs[k].value.trim(); return v ? t('f.' + k) + ': ' + (type === 'select' ? t('o.' + v) : v) : '';
    }).filter(Boolean);
    const prompt = [t('p.' + id), ...lines].join('\n');
    out.innerHTML = ''; out.hidden = false;
    const pre = el('pre', '', prompt), cp = el('button', 'ghost', t('copy')); cp.type = 'button';
    cp.onclick = () => copyText(prompt, cp);
    out.append(el('strong', '', t('resultTitle')), pre, cp);
    try { pre.textContent = await askAI({ type: 'tool', tool: id, lang, prompt }); }
    catch (err) { out.append(el('p', 'note', t('notice'))); }
  };
  box.append(wrap);
}
function copyText(txt, btn) {
  const done = () => { btn.textContent = t('copied'); setTimeout(() => btn.textContent = t('copy'), 1500); };
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(txt).then(done, () => {});
  const ta = el('textarea'); ta.value = txt; document.body.append(ta); ta.select();
  try { document.execCommand('copy'); done(); } catch (e) {} ta.remove();
}
function go(v) {
  view = v; closeMenu();
  $('#view-chat').classList.toggle('on', v === 'assistant');
  $('#view-tool').classList.toggle('on', v !== 'assistant');
  $('#viewTitle').textContent = t('n.' + v);
  if (v !== 'assistant') renderTool(v);
  renderNav(); renderHistory(); renderChat();
}
function renderAll() { renderStatic(); go(view); }

/* ===== 6. CONVERSA ===== */
async function send() {
  const input = $('#input'), text = input.value.trim(); if (!text) return;
  let c = active();
  if (!c) { c = { id: Date.now().toString(36), title: text.slice(0, 40), msgs: [] }; chats.unshift(c); activeId = c.id; }
  c.msgs.push({ role: 'user', text }); input.value = ''; resize(); toggleSend();
  try { c.msgs.push({ role: 'assistant', text: await askAI({ type: 'chat', lang, messages: c.msgs.filter(m => m.role !== 'notice') }) }); }
  catch (err) { c.msgs.push({ role: 'notice' }); }
  save(); renderHistory(); renderChat();
}
const resize = () => { const i = $('#input'); i.style.height = 'auto'; i.style.height = Math.min(i.scrollHeight, 160) + 'px'; };
const toggleSend = () => $('#send').disabled = !$('#input').value.trim();
const closeMenu = () => { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('open'); };

/* ===== 7. EVENTOS ===== */
$('#composer').onsubmit = e => { e.preventDefault(); send(); };
$('#input').addEventListener('input', () => { resize(); toggleSend(); });
$('#input').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
$('#newChat').onclick = () => { activeId = null; save(); go('assistant'); $('#input').focus(); };
$('#lang').onchange = e => { lang = e.target.value; save(); renderAll(); };
$('#menuBtn').onclick = () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('open'); };
$('#scrim').onclick = closeMenu;
if (!active()) activeId = null;
renderAll(); toggleSend();
