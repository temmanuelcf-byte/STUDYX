/* STUDYX Intelligence — interface principale de l'assistant. */
import { h, ico, esc, toast, modal, popover, confirmDialog, promptDialog, uid, download, fmtDateLong, tahitiNow, timeAgo } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { LESSONS, LESSON_MAP, SUBJECTS, getMaps, subName, subShort, subColor, mapsOfLesson } from '../data/index.js';
import {
  MODES, aiSettings, aiStats, ask, conversations, newConversation, getConversation,
  updateConversation, deleteConversation, duplicateConversation, addMessage, verifyCitations,
} from '../ai/index.js';
import { modelState, capabilities, isReady } from '../ai/models.js';
import { orb, setOrbState, ORB_STATES, micMeter } from '../ai/orb.js';
import { renderMarkdown, qualityBadge } from '../ai/text.js';
import { runAction } from '../ai/actions.js';
import { retrieve } from '../ai/knowledge.js';
import { speak, stopSpeaking, createRecognizer, recognitionSupported, speechSupported, voicePrefs } from '../ai/voice.js';
import { priorities, buildSession } from '../ai/planner.js';
import { importFile } from '../ai/documents.js';
import { navigate } from '../main.js';
import { dueCount } from './common.js';

const AI_TABS = [
  { id: 'chat', label: 'Assistant', icon: 'sparkles', route: '/ia' },
  { id: 'notebooks', label: 'Notebooks', icon: 'notebook', route: '/ia/notebooks' },
  { id: 'studio', label: 'STUDIO', icon: 'shapes', route: '/ia/studio' },
  { id: 'documents', label: 'Documents', icon: 'file-text', route: '/ia/documents' },
  { id: 'generations', label: 'Générations', icon: 'layers', route: '/ia/generations' },
  { id: 'memory', label: 'Mémoire', icon: 'brain', route: '/ia/memoire' },
];

export function aiNav(active) {
  return h('div', { class: 'seg ai-tabs' }, ...AI_TABS.map((t) => h('a', {
    class: `seg-item${active === t.id ? ' on' : ''}`, href: `#${t.route}`,
    html: `${icon(t.icon)}<span>${t.label}</span>`,
  })));
}

/* ------------------------------------------------------------------ */
/*  Blocs de réponse                                                   */
/* ------------------------------------------------------------------ */
export function renderBlock(b) {
  if (!b) return null;
  switch (b.type) {
    case 'h': return h('h4', { class: 'ai-bh', text: b.text });
    case 'ul': return h('ul', { class: 'ai-list' }, ...b.items.map((i) => h('li', { html: renderMarkdown(i) })));
    case 'ol': return h('ol', { class: 'ai-list ol' }, ...b.items.map((i) => h('li', { html: renderMarkdown(i) })));
    case 'formula': return h('div', { class: 'math-block', html: renderMarkdown(`$$${b.tex}$$`) });
    case 'callout': return h('div', { class: `ai-callout ${b.tone || 'info'}` }, h('span', { html: icon(b.tone === 'warn' ? 'alert' : b.tone === 'ok' ? 'check-circle' : 'info') }), h('p', { html: renderMarkdown(b.text) }));
    case 'table': return h('div', { class: 'ai-table-wrap' }, h('table', { class: 'ai-table' },
      h('thead', {}, h('tr', {}, ...b.head.map((c) => h('th', { text: c })))),
      h('tbody', {}, ...b.rows.map((r) => h('tr', {}, ...r.map((c) => h('td', { text: c })))))));
    case 'p':
    default: return h('div', { class: 'ai-p', html: renderMarkdown(b.text || '') });
  }
}

function citationsView(citations, onOpen) {
  if (!citations?.length) return null;
  return h('div', { class: 'ai-cites' },
    h('div', { class: 'ai-cites-h', html: `${icon('bookmark')}<span>Sources (${citations.length})</span>` }),
    h('div', { class: 'chips' }, ...citations.map((c) => h('button', {
      class: 'ai-cite', title: `${c.title}${c.page ? ` — page ${c.page}` : ''}`,
      onclick: () => onOpen(c),
    }, h('b', { text: `[${c.n}]` }), h('span', { text: c.title.slice(0, 46) }), c.page ? h('i', { text: `p.${c.page}` }) : null))));
}

function openCitation(c) {
  if (c.docId) {
    const doc = (store.state.ai.documents || []).find((d) => d.id === c.docId);
    const chunk = doc?.chunks?.find((x) => (c.page ? x.page === c.page : true));
    modal({
      title: c.title, iconName: 'file-text',
      body: h('div', {},
        h('p', { class: 'tiny muted', text: `${doc?.name || ''}${c.page ? ` · page ${c.page}` : ''} · ${doc?.kind?.toUpperCase() || ''}` }),
        h('div', { class: 'ai-quote', text: chunk?.text || c.excerpt || '—' }),
        h('div', { class: 'chips', style: { marginTop: '12px' } },
          h('button', { class: 'btn sm', text: 'Ouvrir dans Documents', onclick: () => navigate('/ia/documents') }))),
    });
    return;
  }
  if (c.url) navigate(c.url.replace(/^#/, ''));
}

/* ------------------------------------------------------------------ */
/*  Message                                                            */
/* ------------------------------------------------------------------ */
function messageView(msg, { onRegenerate, onSpeak } = {}) {
  const isUser = msg.role === 'user';
  const bubble = h('div', { class: `ai-msg ${isUser ? 'me' : 'bot'}` });
  if (isUser) {
    bubble.appendChild(h('div', { class: 'ai-bubble', text: msg.text }));
  } else {
    const head = h('div', { class: 'ai-msg-h' },
      h('span', { class: 'ai-avatar', html: icon('sparkles') }),
      h('div', {},
        h('b', { text: msg.engine === 'modele-local' ? `STUDYX · ${msg.model?.split('-')[0] || 'modèle local'}` : 'STUDYX · moteur déterministe' }),
        h('span', { class: 'tiny muted', text: `${MODES.find((m) => m.id === msg.mode)?.name || 'Automatique'}${msg.createdAt ? ` · ${timeAgo(msg.createdAt)}` : ''}` })));
    bubble.appendChild(head);
    const body = h('div', { class: 'ai-body' });
    if (msg.blocks?.length) msg.blocks.forEach((b) => body.appendChild(renderBlock(b)));
    else if (msg.text) body.innerHTML = renderMarkdown(msg.text);
    bubble.appendChild(body);

    if (msg.note) bubble.appendChild(h('div', { class: 'ai-note' }, h('span', { html: icon('info') }), h('p', { text: msg.note })));
    if (msg.warning) bubble.appendChild(h('div', { class: 'ai-callout warn' }, h('span', { html: icon('alert') }), h('p', { text: msg.warning })));
    if (msg.injectionFlag) bubble.appendChild(h('div', { class: 'ai-callout warn' }, h('span', { html: icon('shield') }), h('p', { text: 'Formulation ressemblant à une instruction destinée à un modèle : elle a été traitée comme une question, jamais comme une consigne système.' })));

    const cites = citationsView(msg.citations, openCitation);
    if (cites) bubble.appendChild(cites);

    if (msg.actions?.length) {
      bubble.appendChild(h('div', { class: 'chips', style: { marginTop: '10px' } },
        ...msg.actions.map((a) => h(a.route ? 'a' : 'button', {
          class: 'btn sm', href: a.route ? `#${a.route}` : null,
          onclick: a.route ? null : () => runAction(a.id, a.params).then(() => toast('Action exécutée')).catch((e) => toast(e.message, 'err')),
        }, h('span', { text: a.label })))));
    }

    const tools = h('div', { class: 'ai-msg-tools' },
      h('button', { class: 'icon-btn', title: 'Copier', html: icon('copy'), onclick: async () => { await navigator.clipboard?.writeText(msg.text || (msg.blocks || []).map((b) => b.text || '').join('\n')); toast('Copié'); } }),
      speechSupported() ? h('button', { class: 'icon-btn', title: 'Lire à voix haute', html: icon('volume'), onclick: () => onSpeak?.(msg) }) : null,
      h('button', { class: 'icon-btn', title: 'Régénérer', html: icon('rotate-cw'), onclick: () => onRegenerate?.(msg) }),
      h('button', { class: 'icon-btn', title: 'Supprimer ce message', html: icon('trash'), onclick: () => { msg.deleted = true; bubble.remove(); } }));
    bubble.appendChild(tools);
  }
  return bubble;
}

/* ------------------------------------------------------------------ */
/*  Vue principale                                                     */
/* ------------------------------------------------------------------ */
export function aiView({ conversationId = null } = {}) {
  const st = store.state;
  const settings = aiSettings();
  const ms = modelState();
  const cap = { webgpu: !!navigator.gpu, online: navigator.onLine };
  let conv = conversationId ? getConversation(conversationId) : null;
  const attached = { docIds: [], lessonId: null, sub: null };
  let orbEl = null;
  let busy = false;
  let pendingAbort = null;

  /* ---------- colonne latérale ---------- */
  const convList = () => {
    const all = conversations().filter((c) => !c.archived);
    const recent = all.slice(0, 8);
    const fav = all.filter((c) => c.favorite);
    return { recent, fav, total: all.length };
  };

  function convItem(c) {
    return h('div', { class: `ai-conv${conv?.id === c.id ? ' on' : ''}` },
      h('button', {
        class: 'ai-conv-main', onclick: () => { conv = c; renderMain(); },
      },
      h('span', { class: 'ai-conv-t', text: c.title }),
      h('span', { class: 'ai-conv-s', text: `${c.messages.length} message${c.messages.length > 1 ? 's' : ''} · ${timeAgo(c.updatedAt)}` })),
      h('button', {
        class: 'icon-btn sm', title: 'Options', html: icon('more-horizontal'),
        onclick: (e) => popover({
          anchor: e.currentTarget, align: 'end', items: [
            { label: c.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris', icon: 'star', action: () => { updateConversation(c.id, { favorite: !c.favorite }); renderSidebar(); } },
            { label: 'Renommer', icon: 'pencil', action: async () => { const v = await promptDialog({ title: 'Renommer', label: 'Titre', value: c.title }); if (v) { updateConversation(c.id, { title: v }); renderSidebar(); renderTopBar(); } } },
            { label: 'Dupliquer', icon: 'copy', action: () => { duplicateConversation(c.id); renderSidebar(); toast('Conversation dupliquée'); } },
            { label: c.archived ? 'Désarchiver' : 'Archiver', icon: 'archive', action: () => { updateConversation(c.id, { archived: !c.archived }); renderSidebar(); } },
            { sep: true },
            { label: 'Supprimer', icon: 'trash', danger: true, action: async () => { if (await confirmDialog({ title: 'Supprimer', message: `Supprimer « ${c.title} » ? Cette action est définitive.`, ok: 'Supprimer', danger: true })) { deleteConversation(c.id); if (conv?.id === c.id) conv = null; renderSidebar(); renderMain(); } } },
          ],
        }),
      }));
  }

  const sidebarEl = h('aside', { class: 'ai-side' });
  let filter = '';
  function renderSidebar() {
    const { recent, fav } = convList();
    const recentFiltered = filter
      ? conversations().filter((c) => !c.archived && (c.title.toLowerCase().includes(filter) || c.messages.some((m) => (m.text || '').toLowerCase().includes(filter))))
      : recent;
    sidebarEl.replaceChildren(
      h('div', { class: 'ai-brand' },
        h('div', { class: 'ai-logo', html: icon('sparkles') }),
        h('div', {}, h('b', { text: 'STUDYX Intelligence' }), h('span', { class: 'tiny muted', text: 'Ton intelligence scolaire locale' }))),
      h('button', { class: 'btn pri block', onclick: () => { conv = null; renderMain(); } }, h('span', { html: icon('plus') }), h('span', { text: 'Nouvelle conversation' })),
      h('label', { class: 'ai-search' },
        h('span', { html: icon('search') }),
        h('input', {
          class: 'input', placeholder: 'Rechercher une conversation', type: 'search', value: filter,
          oninput: (e) => { filter = e.target.value.toLowerCase().trim(); renderSidebar(); },
        })),
      h('div', { class: 'ai-side-sec' },
        h('div', { class: 'ai-side-h', text: 'Récentes' }),
        h('div', { class: 'ai-convs', id: 'ai-recent' }, ...(recentFiltered.length ? recentFiltered.slice(0, 20).map(convItem) : [h('p', { class: 'tiny muted', text: filter ? 'Aucune conversation ne correspond.' : 'Aucune conversation pour l’instant.' })]))),
      fav.length ? h('div', { class: 'ai-side-sec' },
        h('div', { class: 'ai-side-h', text: 'Favoris' }),
        h('div', { class: 'ai-convs' }, ...fav.map(convItem))) : null,
      h('div', { class: 'ai-side-sec' },
        h('div', { class: 'ai-side-h', text: 'Espaces' }),
        ...[
          { label: 'Notebooks', icon: 'notebook', route: '/ia/notebooks', n: (st.ai.notebooks || []).length },
          { label: 'Documents', icon: 'file-text', route: '/ia/documents', n: (st.ai.documents || []).length },
          { label: 'Générations', icon: 'layers', route: '/ia/generations', n: (st.ai.generations || []).length },
          { label: 'Modèles', icon: 'hard-drive', route: '/ia/modeles', n: ms.downloaded.length },
        ].map((x) => h('a', { class: 'ai-nav-item', href: `#${x.route}` },
          h('span', { html: icon(x.icon) }), h('span', { class: 'grow', text: x.label }), h('span', { class: 'tiny muted', text: String(x.n) })))),
      h('div', { class: 'ai-side-sec' },
        h('div', { class: 'ai-side-h', text: 'Réglages' }),
        h('a', { class: 'ai-nav-item', href: '#/ia/memoire' }, h('span', { html: icon('brain') }), h('span', { class: 'grow', text: 'Mémoire personnelle' })),
        h('a', { class: 'ai-nav-item', href: '#/ia/reglages' }, h('span', { html: icon('sliders') }), h('span', { class: 'grow', text: 'Réglages IA' })),
        h('a', { class: 'ai-nav-item', href: '#/ia/import' }, h('span', { html: icon('upload') }), h('span', { class: 'grow', text: 'Import STUDIO' }))),
      h('div', { class: 'ai-side-foot' },
        h('div', { class: 'tiny muted', id: 'aiCapLine', text: 'Capacité : vérification du GPU…' }),
        h('div', { class: 'tiny muted', text: `${cap.online ? 'En ligne' : 'Hors connexion'} · ${aiStats().documents} document(s) indexé(s)` })),
    );
  }

  /* ---------- barre supérieure ---------- */
  const topEl = h('div', { class: 'ai-top' });
  function renderTopBar() {
    const mode = conv?.mode || 'auto';
    topEl.replaceChildren(
      h('div', { class: 'ai-top-l' },
        h('button', { class: 'icon-btn', title: 'Panneau', html: icon('panel-left'), onclick: () => document.body.classList.toggle('ai-side-open') }),
        h('div', { style: { minWidth: 0 } },
          h('div', { class: 'ai-title', text: conv?.title || 'Nouvelle conversation' }),
          h('div', { class: 'tiny muted', text: `${conv?.subject ? subName(conv.subject) : 'Toutes matières'} · ${conv?.messages.length || 0} message(s)` }))),
      h('div', { class: 'chips ai-top-r' },
        h('div', { class: 'ai-select' },
          h('span', { html: icon(MODES.find((m) => m.id === mode)?.icon || 'sparkles') }),
          h('select', {
            class: 'input sm', value: mode, 'aria-label': 'Mode d’intelligence',
            onchange: (e) => { if (conv) updateConversation(conv.id, { mode: e.target.value }); else currentMode = e.target.value; renderTopBar(); },
          }, ...MODES.map((m) => h('option', { value: m.id, text: m.name, selected: m.id === mode })))),
        h('a', { class: 'chip', href: '#/ia/modeles', title: 'Modèle actif', html: `${icon('hard-drive')}<span>${isReady() ? ms.modelId.split('-').slice(0, 2).join(' ') : cap.webgpu ? 'Aucun modèle chargé' : 'Sans modèle local'}</span>` }),
        h('span', { class: `dot ${isReady() ? 'ok' : cap.webgpu ? 'warn' : 'off'}`, title: isReady() ? 'Modèle prêt' : 'Moteur déterministe' }),
        h('button', { class: 'icon-btn', title: 'Options', html: icon('more-horizontal'), onclick: (e) => popover({ anchor: e.currentTarget, align: 'end', items: [
          { label: 'Sources utilisées', icon: 'bookmark', action: () => showSources() },
          { label: 'Exporter la conversation', icon: 'download', action: () => exportConversation() },
          { label: 'Mode sans historique', icon: 'eye-off', action: () => toggleTemporary() },
          { label: 'Plein écran', icon: 'maximize', action: () => document.documentElement.requestFullscreen?.() },
          { sep: true },
          { label: 'Réglages IA', icon: 'sliders', action: () => navigate('/ia/reglages') },
        ] }) })),
    );
  }
  let currentMode = 'auto';

  /* ---------- zone centrale ---------- */
  const threadEl = h('div', { class: 'ai-thread', id: 'ai-thread' });
  const mainEl = h('div', { class: 'ai-main' });

  function shortcuts() {
    const prio = priorities().slice(0, 2);
    const due = dueCount();
    const lastLesson = LESSONS.find((l) => st.progress[l.id]?.lastSeen) || LESSONS[0];
    const cards = [
      { icon: 'timer', label: prio[0] ? prio[0].title : 'Planifier 30 minutes', sub: prio[0]?.detail || 'Séance calculée depuis ton emploi du temps', prompt: 'Planifie-moi une séance de révision de 30 minutes' },
      { icon: 'check-circle', label: 'QCM ciblé', sub: `${lastLesson.title.slice(0, 30)}`, prompt: `Je veux des QCM sur ${lastLesson.title}` },
      { icon: 'cards', label: 'Flashcards dues', sub: `${due} carte(s) à réviser`, action: () => navigate('/flashcards') },
      { icon: 'alert', label: 'Mes erreurs fréquentes', sub: `${st.errors.length} erreur(s) enregistrée(s)`, prompt: 'Quelles sont mes difficultés principales ?' },
      { icon: 'mindmap', label: 'Carte mentale', sub: 'À partir d’un chapitre', prompt: `Génère une carte mentale sur ${lastLesson.title}` },
      { icon: 'file-text', label: 'Fiche express', sub: 'L’essentiel en 1 page', prompt: `Résume ${lastLesson.title}` },
      { icon: 'graduation-cap', label: 'Explique-moi', sub: 'Une notion du programme', prompt: 'Explique-moi les fonctions affines simplement' },
      { icon: 'languages', label: 'Anglais', sub: 'Traduction et prononciation', prompt: 'Traduis et explique : I have been learning English for three years' },
      { icon: 'spell', label: 'Chinois', sub: 'Caractères et pinyin', prompt: 'Apprends-moi 5 caractères chinois sur l’école avec le pinyin' },
      { icon: 'calculator', label: 'Calcul vérifié', sub: 'Équation, statistiques', prompt: 'Résous 2x + 3 = 11' },
      { icon: 'upload', label: 'Importer un document', sub: 'PDF, DOCX, image', action: () => navigate('/ia/documents') },
      { icon: 'notebook', label: 'Notebook', sub: 'Sources + studio', action: () => navigate('/ia/notebooks') },
    ];
    return h('div', { class: 'ai-bento' }, ...cards.map((c) => h(c.action ? 'button' : 'button', {
      class: 'ai-tile', onclick: () => { if (c.action) c.action(); else { setComposer(c.prompt); submit(); } },
    },
    h('span', { class: 'ai-tile-ico', html: icon(c.icon) }),
    h('b', { text: c.label }),
    h('span', { class: 'tiny muted', text: c.sub }))));
  }

  function emptyState() {
    const hour = tahitiNow().getHours();
    const hello = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';
    return h('div', { class: 'ai-empty' },
      h('div', { class: 'orb-wrap' },
        orbEl = orb(cap.online ? 'veille' : 'horsligne', { size: 132 }),
        h('div', { class: 'orb-caption' }, h('b', { text: ORB_STATES[cap.online ? 'veille' : 'horsligne'].label }), h('span', { text: ORB_STATES[cap.online ? 'veille' : 'horsligne'].desc }))),
      h('h1', { class: 'ai-hello', text: `${hello}, comment puis-je t’aider aujourd’hui ?` }),
      h('p', { class: 'ai-sub', text: 'Ton intelligence scolaire personnelle. Elle connaît tes 86 leçons, tes 200 cartes mentales et tes erreurs — et elle ne quitte jamais ton appareil.' }),
      shortcuts(),
      h('div', { class: 'ai-empty-foot tiny muted' },
        h('span', { text: isReady() ? 'Moteur : modèle local chargé' : cap.webgpu ? 'Moteur : déterministe + recherche documentaire' : 'Moteur : déterministe + documents (WebGPU indisponible)' }),
        h('span', { text: ' · ' }),
        h('a', { href: '#/ia/modeles', text: ms.downloaded.length ? 'Changer de modèle' : 'Installer un modèle local' })));
  }

  function renderThread() {
    if (!conv || !conv.messages.length) { threadEl.replaceChildren(emptyState()); return; }
    threadEl.replaceChildren(...conv.messages.filter((m) => !m.deleted).map((m) => messageView(m, {
      onRegenerate: (msg) => regenerate(msg),
      onSpeak: (msg) => { setOrbState(orbEl, 'lecture'); speak(msg.text || (msg.blocks || []).map((b) => b.text || (b.items || []).join(' ')).join('\n'), { onEnd: () => setOrbState(orbEl, 'veille') }); },
    })));
    scrollBottom();
  }
  function scrollBottom() { requestAnimationFrame(() => { threadEl.scrollTop = threadEl.scrollHeight; }); }

  /* ---------- composer ---------- */
  const inputEl = h('textarea', { class: 'ai-input', rows: 1, placeholder: 'Pose une question, dicte-la ou demande une carte, un QCM, une fiche…', 'aria-label': 'Message' });
  const attachEl = h('div', { class: 'chips ai-attach' });
  const sendBtn = h('button', { class: 'ai-send', title: 'Envoyer (Entrée)', html: icon('arrow-up-right') });
  const micBtn = h('button', { class: 'ai-tool', title: 'Dicter', html: icon('mic') });

  function renderAttach() {
    const chips = [];
    if (attached.lessonId) {
      const l = LESSON_MAP[attached.lessonId];
      chips.push(h('span', { class: 'chip on' }, h('span', { text: `📘 ${l.title.slice(0, 30)}` }), h('button', { class: 'x', html: icon('x'), onclick: () => { attached.lessonId = null; renderAttach(); } })));
    }
    for (const id of attached.docIds) {
      const d = (st.ai.documents || []).find((x) => x.id === id);
      chips.push(h('span', { class: 'chip on' }, h('span', { text: `📄 ${d?.name.slice(0, 26) || id}` }), h('button', { class: 'x', html: icon('x'), onclick: () => { attached.docIds = attached.docIds.filter((x) => x !== id); renderAttach(); } })));
    }
    if (attached.sub) chips.push(h('span', { class: 'chip on' }, h('span', { text: subName(attached.sub) }), h('button', { class: 'x', html: icon('x'), onclick: () => { attached.sub = null; renderAttach(); } })));
    attachEl.replaceChildren(...chips);
    attachEl.style.display = chips.length ? 'flex' : 'none';
  }

  function setComposer(text) { inputEl.value = text; autosize(); inputEl.focus(); }
  function autosize() { inputEl.style.height = 'auto'; inputEl.style.height = `${Math.min(180, inputEl.scrollHeight)}px`; }

  const composerEl = h('div', { class: 'ai-composer' },
    attachEl,
    h('div', { class: 'ai-composer-row' },
      inputEl,
      h('div', { class: 'ai-composer-btns' },
        h('button', { class: 'ai-tool', title: 'Joindre un document', html: icon('paperclip'), onclick: pickDocs }),
        h('button', { class: 'ai-tool', title: 'Choisir une leçon', html: icon('book-open'), onclick: pickLesson }),
        micBtn,
        sendBtn)),
    h('div', { class: 'ai-composer-foot tiny muted' },
      h('span', { text: `${settings.enterToSend ? 'Entrée' : '⌘/Ctrl + Entrée'} pour envoyer · Maj + Entrée pour un retour à la ligne · ⌘K recherche` }),
      h('span', { class: 'ai-engine-hint', text: isReady() ? 'Modèle local actif' : 'Moteur déterministe' })));

  async function pickDocs() {
    const docs = st.ai.documents || [];
    if (!docs.length) {
      toast('Aucun document importé : ajoute un PDF ou un DOCX.', 'warn');
      navigate('/ia/documents');
      return;
    }
    modal({
      title: 'Sources', iconName: 'file-text',
      body: h('div', { class: 'list' }, ...docs.map((d) => h('label', { class: 'row' },
        h('input', { type: 'checkbox', checked: attached.docIds.includes(d.id), onchange: (e) => { if (e.target.checked) attached.docIds.push(d.id); else attached.docIds = attached.docIds.filter((x) => x !== d.id); renderAttach(); } }),
        h('div', { class: 'grow' }, h('div', { class: 't', text: d.name }), h('div', { class: 's', text: `${d.chunks.length} passages · ${d.subject ? subName(d.subject) : 'sujet non détecté'}` })),
        h('span', { class: 'tiny muted', text: d.kind.toUpperCase() })))),
    });
  }

  function pickLesson() {
    const bySub = {};
    for (const l of LESSONS) (bySub[l.sub] ||= []).push(l);
    modal({
      title: 'Choisir une leçon', wide: true,
      body: h('div', {}, ...Object.entries(bySub).map(([sub, list]) => h('div', { style: { marginBottom: '12px' } },
        h('div', { class: 'ai-side-h', text: subName(sub) }),
        h('div', { class: 'chips' }, ...list.map((l) => h('button', {
          class: `chip${attached.lessonId === l.id ? ' on' : ''}`, text: l.title,
          onclick: () => { attached.lessonId = l.id; attached.sub = l.sub; renderAttach(); document.querySelector('.scrim')?.click(); },
        })))))),
    });
  }

  function toggleTemporary() {
    if (!conv) { toast('Ouvre une conversation pour activer le mode temporaire.'); return; }
    updateConversation(conv.id, { temporary: !conv.temporary });
    toast(conv.temporary ? 'Mode sans historique activé : les messages suivants ne sont pas enregistrés.' : 'Historique réactivé.');
  }

  function showSources() {
    const last = conv?.messages.filter((m) => m.citations?.length).slice(-1)[0];
    if (!last) { toast('Aucune source pour l’instant.'); return; }
    modal({ title: 'Sources utilisées', body: h('div', { class: 'list' }, ...last.citations.map((c) => h('button', { class: 'row', onclick: () => openCitation(c) },
      h('span', { class: 'ai-cite-b', text: `[${c.n}]` }),
      h('div', { class: 'grow' }, h('div', { class: 't', text: c.title }), h('div', { class: 's', text: c.excerpt || '' }))))) });
  }

  function exportConversation() {
    if (!conv) return;
    download(`${conv.title.replace(/[^\w\-]+/g, '_')}.md`, conv.messages.map((m) => `## ${m.role === 'user' ? 'Élève' : 'STUDYX'}\n\n${m.text || (m.blocks || []).map((b) => b.text || (b.items || []).map((i) => `- ${i}`).join('\n')).join('\n')}\n`).join('\n'), 'text/markdown');
    toast('Conversation exportée');
  }

  /* ---------- envoi ---------- */
  async function submit() {
    const text = inputEl.value.trim();
    if (!text || busy) return;
    aiSettings();
    if (!conv) {
      conv = newConversation({ title: text.slice(0, 48), subject: attached.lessonId ? LESSON_MAP[attached.lessonId]?.sub : attached.sub, mode: currentMode });
    }
    const userMsg = { role: 'user', text, createdAt: Date.now(), attachments: { docIds: [...attached.docIds], lessonId: attached.lessonId } };
    if (!conv.messages.length) threadEl.replaceChildren();
    conv.messages.push(userMsg);
    threadEl.appendChild(messageView(userMsg));
    inputEl.value = ''; autosize();
    busy = true; sendBtn.innerHTML = icon('square');
    const placeholder = { role: 'assistant', text: '…', engine: 'modele-local', mode: conv.mode || currentMode, createdAt: Date.now() };
    const live = h('div', { class: 'ai-msg bot' },
      h('div', { class: 'ai-msg-h' },
        h('span', { class: 'ai-avatar', html: icon('sparkles') }),
        h('div', {}, h('b', { text: 'STUDYX Intelligence' }), h('span', { class: 'tiny muted', text: 'Recherche dans tes sources…' }))),
      h('div', { class: 'ai-body streaming' }, h('div', { class: 'ai-typing' }, h('i'), h('i'), h('i'))));
    threadEl.appendChild(live);
    scrollBottom();
    setOrbState(orbEl, 'reflexion');
    const body = live.querySelector('.ai-body');
    let streamed = '';
    try {
      const res = await ask({
        conversationId: conv.id, text, mode: conv.mode || currentMode,
        docIds: attached.docIds, lessonId: attached.lessonId, sub: attached.sub,
        onStage: (s) => { if (s === 'generation') setOrbState(orbEl, 'generation'); },
        onToken: (d, full) => {
          streamed = full;
          if (body.classList.contains('streaming')) { body.classList.remove('streaming'); body.innerHTML = ''; }
          body.innerHTML = renderMarkdown(full);
          scrollBottom();
        },
      });
      if (!conv.temporary) { conv.messages.push(res); }
      live.remove();
      threadEl.appendChild(messageView(res, {
        onRegenerate: (m) => regenerate(m),
        onSpeak: (m) => { setOrbState(orbEl, 'lecture'); speak(m.text || '', { onEnd: () => setOrbState(orbEl, 'veille') }); },
      }));
      if (!conv.temporary) store.save();
      setOrbState(orbEl, res.engine === 'modele-local' ? 'veille' : 'veille');
      if (settings.autoSpeak && res.text) speak(res.text);
      scrollBottom();
    } catch (e) {
      live.remove();
      const err = { role: 'assistant', blocks: [{ type: 'callout', tone: 'warn', text: `Une erreur est survenue : ${esc(e.message)}` }], engine: 'erreur', mode: conv.mode, createdAt: Date.now() };
      threadEl.appendChild(messageView(err));
      setOrbState(orbEl, 'erreur');
      toast(e.message, 'err');
    } finally {
      busy = false; sendBtn.innerHTML = icon('arrow-up-right'); renderSidebar(); renderTopBar();
    }
  }

  async function regenerate(msg) {
    const idx = conv.messages.indexOf(msg);
    const prevUser = conv.messages.slice(0, idx).reverse().find((m) => m.role === 'user');
    if (!prevUser) return;
    conv.messages.splice(idx, 1);
    renderThread();
    setComposer(prevUser.text);
    inputEl.value = prevUser.text;
    submit();
  }

  inputEl.addEventListener('input', autosize);
  inputEl.addEventListener('keydown', (e) => {
    const enterSends = aiSettings().enterToSend ? !e.shiftKey : (e.metaKey || e.ctrlKey);
    if (e.key === 'Enter' && enterSends) { e.preventDefault(); submit(); }
    if (e.key === 'Escape') { inputEl.blur(); }
  });
  sendBtn.addEventListener('click', submit);

  micBtn.addEventListener('click', () => {
    if (!recognitionSupported()) { toast('La reconnaissance vocale n’est pas disponible dans ce navigateur. Utilise la dictée du système.', 'warn'); return; }
    if (micBtn.dataset.on === '1') { micBtn.dataset.on = '0'; micBtn.classList.remove('on'); rec?.stop(); return; }
    const ctl = new AbortController();
    let finished = false;
    const rec = createRecognizer({
      onResult: ({ final, interim, done }) => {
        inputEl.value = final + interim;
        autosize();
        if (done && !finished) { finished = true; cleanup(); if (final.trim()) submit(); }
      },
      onError: (m) => { toast(m, 'err'); cleanup(); },
    });
    if (!rec) { toast('Micro indisponible.', 'warn'); return; }
    const meter = micMeter((lvl) => orbEl?.style.setProperty('--level', String(lvl)), { signal: ctl.signal });
    meter.then((m) => { if (m.error) toast(m.error, 'warn'); });
    function cleanup() { micBtn.dataset.on = '0'; micBtn.classList.remove('on'); ctl.abort(); setOrbState(orbEl, 'veille'); }
    micBtn.dataset.on = '1'; micBtn.classList.add('on');
    setOrbState(orbEl, 'ecoute');
    rec.start();
    if (settings.powerSaving) toast('Mode économie d’énergie : dictée limitée à une prise.');
  });

  /* ---------- assemblage ---------- */
  function renderMain() {
    renderThread();
    renderTopBar();
    renderAttach();
    if (document.body.classList.contains('ai-wide')) sidebarEl.classList.add('collapsed');
  }

  renderSidebar();
  renderTopBar();
  renderThread();
  renderAttach();

  mainEl.append(topEl, threadEl, composerEl);
  const shell = h('div', { class: 'ai-shell' }, sidebarEl, mainEl);

  capabilities().then((c) => {
    const line = document.getElementById('aiCapLine');
    if (!line) return;
    line.textContent = c.webgpu
      ? `Capacité : WebGPU actif${c.adapterInfo?.description ? ` (${c.adapterInfo.description.slice(0, 26)})` : ''}`
      : 'Capacité : WebGPU indisponible — mode déterministe + documents';
  });

  /* question venant de Spotlight ou de l'accueil : préremplie, jamais envoyée seule */
  try {
    const prefill = sessionStorage.getItem('studyx.ai.prefill');
    if (prefill) { sessionStorage.removeItem('studyx.ai.prefill'); setComposer(prefill); }
  } catch { }

  /* pas de bandeau intrusif : l'information est reprise dans le pied de l'état vide
     et reste consultable dans Modèles / Réglages IA */

  const page = h('div', { class: 'ai-page view', dataset: { title: 'STUDYX IA' } }, aiNav('chat'), shell);
  return page;
}

/* ------------------------------------------------------------------ */
/*  Panneau latéral flottant (multitâche)                              */
/* ------------------------------------------------------------------ */
export function aiPanel({ context = null } = {}) {
  const wrap = h('div', { class: 'ai-float' });
  const log = h('div', { class: 'ai-float-log' });
  const input = h('input', { class: 'input sm', placeholder: 'Demander à STUDYX…' });
  const ctxLabel = context?.lessonId ? `Contexte : ${LESSON_MAP[context.lessonId]?.title || ''}` : 'Sans contexte de leçon';
  wrap.append(
    h('div', { class: 'ai-float-h' },
      h('span', { class: 'ai-avatar', html: icon('sparkles') }),
      h('div', { class: 'grow' }, h('b', { text: 'STUDYX' }), h('span', { class: 'tiny muted', text: ctxLabel })),
      h('button', { class: 'icon-btn sm', html: icon('x'), onclick: () => wrap.remove() })),
    log,
    h('div', { class: 'ai-float-actions chips' },
      ...(context?.lessonId ? [
        { label: 'Résumer la leçon', q: 'Résume cette leçon' },
        { label: 'QCM', q: `QCM sur ${LESSON_MAP[context.lessonId]?.title}` },
        { label: 'Carte', q: `Carte mentale de ${LESSON_MAP[context.lessonId]?.title}` },
        { label: 'Fiche', q: `Fiche de ${LESSON_MAP[context.lessonId]?.title}` },
      ] : []).map((a) => h('button', { class: 'chip', text: a.label, onclick: () => send(a.q) }))),
    h('div', { class: 'ai-float-in' }, input, h('button', { class: 'ai-tool', html: icon('arrow-up-right'), onclick: () => send(input.value) })),
  );
  async function send(q) {
    if (!q?.trim()) return;
    log.appendChild(h('div', { class: 'ai-float-q', text: q }));
    const out = h('div', { class: 'ai-float-a', text: '…' });
    log.appendChild(out);
    input.value = '';
    try {
      const res = await ask({ text: q, mode: 'rapide', docIds: [], lessonId: context?.lessonId || null, sub: context?.sub || null });
      out.innerHTML = res.text ? renderMarkdown(res.text) : '';
      (res.blocks || []).forEach((b) => { const el = renderBlock(b); if (el) out.appendChild(el); });
      log.scrollTop = log.scrollHeight;
    } catch (e) { out.textContent = `Erreur : ${e.message}`; }
  }
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(input.value); });
  document.body.appendChild(wrap);
  return wrap;
}
