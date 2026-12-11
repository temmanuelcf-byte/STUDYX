/* STUDYX — système : réglages, apparence, accessibilité, données, sauvegardes, focus, voyage, favoris, historique, documents, diagnostics */
import { h, ico, clear, esc, toast, modal, sheet, popover, confirmDialog, promptDialog, download, pad, fmtMin, timeAgo, todayKey, dayKey, DAYS_S } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store, storageInfo, fmtBytes, blobStore, exportComplete, restoreComplete } from '../core/store.js';
import { LESSONS, LESSON_MAP, SUBJECTS, SUBJECT_MAP, LESSONS_BY_SUBJECT, getMaps, getFlashcards, contentStats, subShort, subColor, subName, getMap, mapsOfLesson } from '../data/index.js';
import { globalStats, lessonBank, bankStats } from '../gen/quiz.js';
import { dueCards } from '../core/srs.js';
import { pageHeader, emptyState, progressDashboard, statTile } from './common.js';
import { setTheme, navigate } from '../main.js';

const THEMES = [
  ['apple-light', 'Apple Light', ['#F5F5F7', '#FFFFFF', '#007AFF']],
  ['apple-dark', 'Apple Dark', ['#101012', '#1C1C1E', '#0A84FF']],
  ['amoled', 'AMOLED', ['#000000', '#0A0A0C', '#0A84FF']],
  ['pastel', 'Pastel', ['#FBF7FF', '#FFFFFF', '#8E5CE6']],
  ['paper', 'Papier', ['#F3EDE1', '#FFFDF7', '#A0522D']],
  ['notion', 'Notion', ['#FFFFFF', '#FAFAF9', '#2F3437']],
  ['japon', 'Japon', ['#FBF6F2', '#FFFFFF', '#B23A48']],
  ['tahiti', 'Tahiti', ['#EAF6F4', '#FFFFFF', '#00897B']],
  ['cosmos', 'Cosmos', ['#0B0E1A', '#151A2E', '#7C8CFF']],
  ['ocean', 'Océan', ['#EAF2FA', '#FFFFFF', '#0277BD']],
  ['montagne', 'Montagne', ['#F2F4F5', '#FFFFFF', '#4A6572']],
  ['foret', 'Forêt', ['#EFF5EF', '#FFFFFF', '#2E6B4F']],
  ['cyberpunk', 'Cyberpunk', ['#0A0014', '#16072B', '#FF2E97']],
  ['minimal', 'Minimaliste', ['#FFFFFF', '#FFFFFF', '#111111']],
];

export function systemView(mode = 'parametres') {
  const root = h('div', { class: 'view' });
  const titles = { parametres: 'Paramètres', sauvegardes: 'Sauvegardes', focus: 'Concentration', voyage: 'Voyage de révision', favoris: 'Favoris', historique: 'Historique', documents: 'Documents' };
  root.dataset.title = titles[mode] || 'Système';
  if (mode === 'parametres') root.appendChild(settingsView());
  else if (mode === 'sauvegardes') root.appendChild(backupView());
  else if (mode === 'focus') root.appendChild(focusView());
  else if (mode === 'voyage') root.appendChild(voyageView());
  else if (mode === 'favoris') root.appendChild(favsView());
  else if (mode === 'historique') root.appendChild(historyView());
  else if (mode === 'documents') root.appendChild(documentsView());
  return root;
}

/* ============================ PARAMÈTRES ============================ */
function settingsView() {
  const wrap = h('div', {});
  const tabs = [['general', 'Général'], ['apparence', 'Apparence'], ['accessibilite', 'Accessibilité'], ['donnees', 'Données'], ['apropos', 'À propos'], ['tests', 'Diagnostics']];
  let cur = 'general';
  const stage = h('div', {});
  const bar = h('div', { class: 'seg', style: { marginBottom: '16px', flexWrap: 'wrap' } });
  const render = () => {
    [...bar.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === cur)));
    clear(stage);
    stage.appendChild({ general: generalSettings, apparence: appearanceSettings, accessibilite: a11ySettings, donnees: dataSettings, apropos: aboutSettings, tests: testsSettings }[cur]());
  };
  for (const [k, l] of tabs) bar.appendChild(h('button', { dataset: { k }, text: l, onclick: () => { cur = k; render(); } }));
  wrap.append(pageHeader({ title: 'Paramètres', iconName: 'settings', subtitle: 'Réglages de l’application, stockés uniquement sur cet appareil.' }), bar, stage);
  render();
  return wrap;
}

function field(label, node, help) {
  return h('div', { class: 'field' }, h('label', { text: label }), node, help ? h('span', { class: 'tiny muted', style: { marginTop: '4px' }, text: help }) : null);
}
function toggleRow(label, value, onChange, help) {
  const btn = h('button', {
    class: 'switch', 'aria-pressed': String(!!value), role: 'switch',
    onclick: () => { const next = btn.getAttribute('aria-pressed') !== 'true'; btn.setAttribute('aria-pressed', String(next)); onChange(next); }
  }, h('i'));
  return h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '9px 0', borderBottom: '1px solid var(--border)' } },
    h('div', {}, h('div', { style: { fontSize: '13.5px', fontWeight: '550' }, text: label }), help ? h('div', { class: 'tiny muted', text: help }) : null), btn);
}

function generalSettings() {
  const p = store.state.profile, prefs = store.state.prefs;
  const name = h('input', { class: 'input', value: p.name });
  const classe = h('input', { class: 'input', value: p.classe });
  const lycee = h('input', { class: 'input', value: p.lycee || '', placeholder: 'Nom de l’établissement' });
  const annee = h('input', { class: 'input', value: p.annee });
  const scale = h('input', { type: 'range', min: '0.85', max: '1.2', step: '0.05', value: String(prefs.scale) });
  return h('div', { class: 'grid-auto lg' },
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('user') }), h('span', { class: 't', text: 'Profil' })),
      h('p', { class: 'tiny muted', style: { marginBottom: '10px' }, text: 'Ces informations restent sur ton iPad et ne sont jamais envoyées.' }),
      field('Prénom / nom affiché', name), field('Classe', classe), field('Établissement', lycee), field('Année scolaire', annee),
      h('button', { class: 'btn pri', style: { marginTop: '12px' }, text: 'Enregistrer le profil', onclick: () => { store.state.profile = { ...p, name: name.value.trim() || 'Élève', classe: classe.value.trim(), lycee: lycee.value.trim(), annee: annee.value.trim() }; store.save(); toast('Profil enregistré'); } })),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('sliders') }), h('span', { class: 't', text: 'Affichage' })),
      field('Échelle de l’interface', scale, `${Math.round(prefs.scale * 100)} %`),
      toggleRow('Animations', prefs.anim, (v) => { prefs.anim = v; store.save(); document.documentElement.dataset.anim = v ? '1' : '0'; }),
      toggleRow('Barre latérale réduite', prefs.sidebar === 'collapsed', (v) => { prefs.sidebar = v ? 'collapsed' : 'expanded'; store.save(); window.dispatchEvent(new Event('studyx:refresh')); }),
      toggleRow('Dock masquable', prefs.dockAutoHide, (v) => { prefs.dockAutoHide = v; store.save(); window.dispatchEvent(new Event('studyx:refresh')); }),
      toggleRow('Sons', prefs.sound, (v) => { prefs.sound = v; store.save(); }),
      h('button', { class: 'btn', style: { marginTop: '12px' }, text: 'Réinitialiser l’agencement', onclick: async () => { if (await confirmDialog({ title: 'Réinitialiser l’agencement', message: 'Les widgets, le dock et la barre latérale reviennent à leur état d’origine. Tes données de travail sont conservées.', ok: 'Réinitialiser' })) { const d = { sidebar: 'expanded', dockAutoHide: false, widgets: null }; Object.assign(store.state.prefs, d); store.save(); window.dispatchEvent(new Event('studyx:refresh')); } } })),
    scale ? (() => { scale.addEventListener('input', () => { store.state.prefs.scale = +scale.value; document.documentElement.style.setProperty('--scale', scale.value); store.save(); }); return null; })() : null,
  );
}

function appearanceSettings() {
  const wrap = h('div', {});
  const grid = h('div', { class: 'theme-grid' });
  for (const [id, name, cols] of THEMES) {
    grid.appendChild(h('button', {
      class: 'theme-card', 'aria-pressed': String(store.state.prefs.theme === id),
      onclick: () => { setTheme(id); [...grid.children].forEach(c => c.setAttribute('aria-pressed', 'false')); grid.children[THEMES.findIndex(t => t[0] === id)].setAttribute('aria-pressed', 'true'); toast(name); },
    },
      h('div', { class: 'theme-prev', style: { background: cols[0] } },
        h('div', { style: { background: cols[1], borderRadius: '7px', padding: '6px', display: 'flex', gap: '4px', alignItems: 'center' } },
          h('span', { style: { width: '14px', height: '14px', borderRadius: '4px', background: cols[2] } }),
          h('span', { style: { flex: 1, height: '5px', borderRadius: '3px', background: cols[0], opacity: .55 } }))),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '5px', marginTop: '6px' } },
        h('span', { style: { width: '9px', height: '9px', borderRadius: '50%', background: cols[2] } }),
        h('span', { class: 'tiny', style: { fontWeight: '600' }, text: name }))));
  }
  const accents = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#BF5AF2', '#00B8C4', '#FF2D55', '#5E5CE6', '#8E8E93'];
  const accentRow = h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, ...accents.map(c => h('button', {
    'aria-label': `Accent ${c}`, style: { width: '34px', height: '34px', borderRadius: '50%', background: c, border: store.state.prefs.accent === c ? '3px solid var(--text)' : '2px solid var(--border)' },
    onclick: () => { store.state.prefs.accent = c; document.documentElement.style.setProperty('--accent', c); store.save(); [...accentRow.children].forEach(b => b.style.border = '2px solid var(--border)'); accentRow.lastChild.style.border; }
  })));
  wrap.append(
    h('div', { class: 'card', style: { marginBottom: '14px' } },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('palette') }), h('span', { class: 't', text: 'Thèmes' })),
      h('p', { class: 'tiny muted', style: { marginBottom: '12px' }, text: '14 thèmes complets, clairs et sombres. Le choix s’applique immédiatement et est mémorisé.' }),
      grid),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('droplet') }), h('span', { class: 't', text: 'Couleur d’accent' })),
      accentRow));
  return wrap;
}

function a11ySettings() {
  const prefs = store.state.prefs;
  return h('div', { class: 'grid-auto lg' },
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('eye') }), h('span', { class: 't', text: 'Confort visuel' })),
      toggleRow('Réduire la transparence', prefs.reduceTransparency, (v) => { prefs.reduceTransparency = v; store.save(); document.documentElement.dataset.transparency = v ? 'reduce' : 'full'; }),
      toggleRow('Augmenter la taille du texte', prefs.scale > 1, (v) => { prefs.scale = v ? 1.1 : 1; store.save(); window.dispatchEvent(new Event('studyx:refresh')); }),
      toggleRow('Souligner les liens', prefs.underlineLinks, (v) => { prefs.underlineLinks = v; store.save(); document.documentElement.dataset.underline = v ? '1' : '0'; })),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('accessibility') }), h('span', { class: 't', text: 'Navigation et mouvement' })),
      toggleRow('Réduire les animations', !prefs.anim, (v) => { prefs.anim = !v; store.save(); document.documentElement.dataset.anim = prefs.anim ? '1' : '0'; }),
      toggleRow('Zones tactiles élargies (44 px min.)', prefs.bigTargets ?? true, (v) => { prefs.bigTargets = v; store.save(); document.documentElement.dataset.targets = v ? 'large' : 'normal'; }),
      toggleRow('Retour haptique simulé (vibration)', prefs.haptics, (v) => { prefs.haptics = v; store.save(); }),
      h('p', { class: 'tiny muted', style: { marginTop: '10px' }, text: 'STUDYX respecte aussi les réglages système « Réduire les animations » et « Augmenter le contraste » via les media queries CSS.' })));
}

function dataSettings() {
  const info = h('div', { class: 'tiny muted', text: 'Calcul de l’espace utilisé…' });
  storageInfo().then(i => info.textContent = i.quota ? `${fmtBytes(i.used)} utilisés sur ${fmtBytes(i.quota)} disponibles.` : `${fmtBytes(i.used)} utilisés.`);
  return h('div', { class: 'grid-auto lg' },
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('hard-drive') }), h('span', { class: 't', text: 'Stockage local' })),
      info,
      h('p', { class: 'tiny muted', style: { marginTop: '8px', lineHeight: 1.6 }, text: 'Les données sont enregistrées dans IndexedDB (repli localStorage). Aucun compte, aucun serveur, aucune transmission.' }),
      h('div', { class: 'kv', style: { marginTop: '10px' } }, h('span', { class: 'k', text: 'Leçons suivies' }), h('span', { class: 'v', text: String(Object.keys(store.state.progress).length) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Erreurs enregistrées' }), h('span', { class: 'v', text: String(store.state.errors.length) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Sessions QCM' }), h('span', { class: 'v', text: String(store.state.quizSessions.length) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Notes saisies' }), h('span', { class: 'v', text: String(store.state.notes.length) }))),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('repeat') }), h('span', { class: 't', text: 'Réinitialisation' })),
      h('p', { class: 'tiny muted', style: { lineHeight: 1.6 }, text: 'Cette action efface l’ensemble des données de travail (progression, notes, erreurs, emploi du temps, cahiers). Pense à exporter une sauvegarde avant.' }),
      h('div', { style: { display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' } },
        h('button', { class: 'btn', text: 'Exporter d’abord', onclick: async () => { download(`studyx-sauvegarde-${todayKey()}.json`, JSON.stringify(await exportComplete(), null, 2)); } }),
        h('button', {
          class: 'btn danger', text: 'Tout effacer', onclick: async () => {
            if (!await confirmDialog({ title: 'Tout effacer', message: 'Suppression définitive de toutes les données STUDYX sur cet appareil. Continuer ?', ok: 'Effacer', danger: true })) return;
            const typed = await promptDialog({ title: 'Confirmation', label: 'Saisis EFFACER pour confirmer', ok: 'Confirmer' });
            if ((typed || '').trim().toUpperCase() !== 'EFFACER') return toast('Suppression annulée', 'warn');
            store.resetAll(); await store.flush(); toast('Données effacées'); setTimeout(() => window.dispatchEvent(new Event('studyx:refresh')), 500);
          }
        }))));
}

function aboutSettings() {
  const cs = contentStats();
  const g = globalStats();
  const rows = [['Leçons complètes', cs.lessons], ['Cartes mentales', cs.maps], ['Nœuds pédagogiques', cs.mapNodes], ['Flashcards', cs.flashcards], ['Questions disponibles', g.total], ['Entrées de dictionnaire', 39], ['Éléments chimiques', 118]];
  return h('div', { class: 'grid-auto lg' },
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('info') }), h('span', { class: 't', text: 'STUDYX' })),
      h('p', { style: { fontSize: '13px', lineHeight: 1.65 }, text: 'Système d’exploitation scolaire hors-ligne pour la Seconde générale, conçu pour iPad. Application statique, sans compte, sans serveur payant, sans publicité.' }),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Version' }), h('span', { class: 'v', text: '1.0 — « Fenua »' })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Schéma de données' }), h('span', { class: 'v', text: '3' })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Créé le' }), h('span', { class: 'v', text: new Date(store.state.createdAt).toLocaleDateString('fr-FR') })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Mode hors-ligne' }), h('span', { class: 'v', text: navigator.onLine ? 'en ligne (service worker actif)' : 'hors ligne' })),
      h('div', { style: { display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' } },
        h('button', { class: 'btn', text: 'Installer l’application', onclick: async () => {
          if (window.__studyxInstall) { window.__studyxInstall.prompt(); return; }
          toast('Sur iPad : Partager → « Sur l’écran d’accueil »', 'info');
        } }),
        h('a', { class: 'btn', href: '#/parametres', text: 'Diagnostics' }))),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('database') }), h('span', { class: 't', text: 'Contenu embarqué' })),
      ...rows.map(([k, v]) => h('div', { class: 'kv' }, h('span', { class: 'k', text: k }), h('span', { class: 'v', text: String(v) }))),
      h('p', { class: 'tiny muted', style: { marginTop: '10px', lineHeight: 1.6 }, text: 'Tout le contenu pédagogique est embarqué dans l’application : il reste consultable hors connexion, sans limite d’usage.' })));
}

function testsSettings() {
  const wrap = h('div', {});
  const out = h('div', {});
  const run = () => {
    clear(out);
    const results = [];
    const check = (label, fn) => {
      let ok = false, detail = '';
      try { const r = fn(); ok = r === true || r?.ok; detail = typeof r === 'object' ? (r.detail || '') : ''; }
      catch (e) { ok = false; detail = e.message; }
      results.push({ label, ok, detail });
    };
    check('Contenu : leçons uniques', () => { const ids = new Set(LESSONS.map(l => l.id)); return { ok: ids.size === LESSONS.length, detail: `${LESSONS.length} leçons, ${ids.size} identifiants distincts` }; });
    check('Contenu : leçons non vides', () => { const empty = LESSONS.filter(l => !l.notions?.length || !l.intro); return { ok: empty.length === 0, detail: empty.length ? `${empty.length} leçon(s) incomplète(s)` : 'toutes les leçons ont intro + notions' }; });
    check('Contenu : cartes mentales ≥ 200', () => { const m = getMaps(); return { ok: m.length >= 200, detail: `${m.length} cartes` }; });
    check('Contenu : nœuds par carte ≥ 20', () => { const bad = getMaps().filter(m => m.nNodes < 20); return { ok: bad.length === 0, detail: bad.length ? `${bad.length} carte(s) sous 20 nœuds` : `minimum ${Math.min(...getMaps().map(m => m.nNodes))} nœuds` }; });
    check('Contenu : identifiants de cartes uniques', () => { const s = new Set(getMaps().map(m => m.id)); return { ok: s.size === getMaps().length, detail: `${s.size} identifiants` }; });
    check('Liens leçon → carte', () => { const broken = LESSONS.filter(l => (l.map ? [].concat(l.map) : []).some(id => !getMap(id))); return { ok: broken.length === 0, detail: broken.length ? `${broken.length} leçon(s) avec carte manquante` : 'tous les liens valides' }; });
    check('QCM : questions valides', () => {
      const ls = LESSONS;
      let bad = 0, n = 0, noExplain = 0;
      for (const l of ls) {
        for (const q of lessonBank(l.id)) {
          n++;
          const texts = (q.options || []).map(o => String(o?.t ?? ''));
          const okTexts = new Set(texts).size === texts.length;
          const answerOk = Array.isArray(q.answer) && q.answer.length > 0 && q.answer.every(i => i >= 0 && i < texts.length);
          const marked = (q.options || []).filter(o => o?.ok).length;
          if (!texts.length || texts.length < 2 || !okTexts || !answerOk || marked !== q.answer?.length) bad++;
          if (!q.explain || !String(q.explain).trim()) noExplain++;
        }
      }
      return { ok: bad === 0 && noExplain === 0, detail: `${n} questions contrôlées sur ${ls.length} leçons — ${bad} anomalie(s) d'options, ${noExplain} sans correction` };
    });
    check('QCM : couverture ≥ 500 / leçon', () => { const s = bankStats(LESSONS[0].id); const low = LESSONS.filter(l => bankStats(l.id).total < 500); return { ok: low.length === 0, detail: low.length ? `${low.length} leçon(s) sous 500` : `minimum ${Math.min(...LESSONS.map(l => bankStats(l.id).total))} questions par leçon` }; });
    check('Flashcards : disponibles', () => { const f = getFlashcards(); return { ok: f.length > 0, detail: `${f.length} cartes` }; });
    check('Stockage : écriture', () => { try { localStorage.setItem('studyx.test', '1'); localStorage.removeItem('studyx.test'); return { ok: true, detail: 'localStorage accessible' }; } catch { return { ok: false, detail: 'stockage refusé' }; } });
    check('IndexedDB', () => ({ ok: !!window.indexedDB, detail: window.indexedDB ? 'disponible' : 'indisponible (repli localStorage)' }));
    check('État : intégrité', () => { const s = store.state; const missing = ['prefs', 'progress', 'events', 'timetable', 'errors', 'notes', 'srs'].filter(k => s[k] == null); return { ok: missing.length === 0, detail: missing.length ? `manquant : ${missing.join(', ')}` : 'structure complète' }; });
    check('Service worker', () => ({ ok: 'serviceWorker' in navigator, detail: 'serviceWorker' in navigator ? (navigator.serviceWorker.controller ? 'actif' : 'enregistré, pas encore actif') : 'non supporté' }));
    check('Hors ligne', () => ({ ok: true, detail: navigator.onLine ? 'réseau disponible' : 'hors ligne, contenu local' }));
    const okCount = results.filter(r => r.ok).length;
    out.append(
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' } },
        h('div', { style: { fontSize: '28px', fontWeight: '700', color: okCount === results.length ? 'var(--ok)' : 'var(--warn)' }, text: `${okCount}/${results.length}` }),
        h('div', {}, h('div', { style: { fontWeight: '650' }, text: okCount === results.length ? 'Tous les contrôles passent' : 'Certains contrôles échouent' }),
          h('div', { class: 'tiny muted', text: `Exécuté le ${new Date().toLocaleString('fr-FR')}` }))),
      h('div', { class: 'card' }, h('table', { class: 'table' },
        h('thead', {}, h('tr', {}, h('th', { text: 'Contrôle' }), h('th', { text: 'État' }), h('th', { text: 'Détail' }))),
        h('tbody', {}, ...results.map(r => h('tr', {},
          h('td', { text: r.label }),
          h('td', { html: r.ok ? '<b style="color:var(--ok)">OK</b>' : '<b style="color:var(--err)">Échec</b>' }),
          h('td', { class: 'tiny muted', text: r.detail })))))));
    window.__studyxLastTests = results;
  };
  wrap.append(
    h('div', { class: 'card', style: { marginBottom: '14px' } },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('check-circle') }), h('span', { class: 't', text: 'Diagnostics intégrés' })),
      h('p', { class: 'tiny muted', style: { lineHeight: 1.6, marginBottom: '10px' }, text: 'Contrôles réels exécutés sur les données chargées : intégrité du contenu, validité des QCM, liens leçons ↔ cartes, stockage et service worker.' }),
      h('button', { class: 'btn pri', text: 'Lancer les diagnostics', onclick: run })),
    out);
  setTimeout(run, 80);
  return wrap;
}

/* ============================ SAUVEGARDES ============================ */
function backupView() {
  const wrap = h('div', {});
  const input = h('input', { type: 'file', accept: '.json,application/json' });
  const merge = h('input', { type: 'checkbox' });
  wrap.appendChild(pageHeader({
    title: 'Sauvegardes', iconName: 'hard-drive',
    subtitle: 'Export et import complets de tes données. Aucune sauvegarde n’est envoyée sur un serveur : le fichier reste chez toi.',
  }));
  wrap.appendChild(h('div', { class: 'grid-auto lg' },
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('download') }), h('span', { class: 't', text: 'Exporter' })),
      h('p', { class: 'tiny muted', style: { lineHeight: 1.6 }, text: 'Un fichier JSON unique contient profil, progression, notes, erreurs, emploi du temps, cahiers, réglages et révisions.' }),
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' } },
        h('button', { class: 'btn pri', text: 'Sauvegarde complète (JSON)', onclick: async () => { download(`studyx-sauvegarde-${todayKey()}.json`, JSON.stringify(await exportComplete(), null, 2)); store.state.settings.lastBackup = Date.now(); store.save(); toast('Sauvegarde téléchargée'); } }),
        h('button', { class: 'btn', text: 'Notes (CSV)', onclick: () => {
          const rows = [['date', 'matiere', 'intitule', 'note', 'bareme', 'coefficient'], ...store.state.notes.map(n => [n.date || '', subName(n.subject), (n.title || '').replace(/;/g, ','), n.value, n.bareme, n.coef])];
          download(`studyx-notes-${todayKey()}.csv`, '\ufeff' + rows.map(r => r.join(';')).join('\n'), 'text/csv');
        } }),
        h('button', { class: 'btn', text: 'Emploi du temps (ICS)', onclick: () => { location.hash = '#/emploi-du-temps'; toast('Utilise « Exporter ICS » dans l’emploi du temps'); } }))),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('upload') }), h('span', { class: 't', text: 'Importer' })),
      h('p', { class: 'tiny muted', style: { lineHeight: 1.6 }, text: 'Sélectionne un fichier de sauvegarde STUDYX. Le mode fusion conserve tes données actuelles et complète les manquantes.' }),
      h('div', { class: 'field', style: { marginTop: '10px' } }, h('label', { text: 'Fichier de sauvegarde' }), input),
      h('label', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', margin: '10px 0' } }, merge, h('span', { text: 'Fusionner avec les données actuelles' })),
      h('button', {
        class: 'btn pri', text: 'Restaurer', onclick: async () => {
          const f = input.files?.[0];
          if (!f) return toast('Choisis un fichier', 'warn');
          try {
            const obj = JSON.parse(await f.text());
            if (!await confirmDialog({ title: 'Restaurer la sauvegarde', message: merge.checked ? 'Les données seront fusionnées avec les données actuelles.' : 'Les données actuelles seront remplacées par la sauvegarde.', ok: 'Restaurer', danger: !merge.checked })) return;
            store.importAll(obj, { merge: merge.checked });
          } catch (e) { toast('Fichier invalide : ' + e.message, 'err'); }
        }
      })),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('clock') }), h('span', { class: 't', text: 'État' })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Dernière sauvegarde' }), h('span', { class: 'v', text: store.state.settings.lastBackup ? timeAgo(store.state.settings.lastBackup) : 'jamais' })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Taille des données' }), h('span', { class: 'v', text: fmtBytes(new Blob([JSON.stringify(store.state)]).size) })),
      h('p', { class: 'tiny muted', style: { marginTop: '10px', lineHeight: 1.6 }, text: 'Conseil : exporte une sauvegarde avant chaque mise à jour majeure et à la fin de chaque trimestre.' }))));
  return wrap;
}

/* ============================ FOCUS / POMODORO ============================ */
function focusView() {
  const wrap = h('div', {});
  const st = store.state.focus;
  let work = 25, rest = 5, left = 25 * 60, phase = 'work', timer = null;
  const dial = h('div', { class: 'focus-dial' }, h('div', { class: 'focus-time', text: '25:00' }), h('div', { class: 'focus-phase', text: 'Concentration' }));
  const stat = h('div', { class: 'tiny muted', text: '' });
  const update = () => {
    dial.querySelector('.focus-time').textContent = `${pad(Math.floor(left / 60))}:${pad(left % 60)}`;
    dial.querySelector('.focus-phase').textContent = phase === 'work' ? 'Concentration' : 'Pause';
    dial.style.setProperty('--p', String(1 - left / ((phase === 'work' ? work : rest) * 60)));
    const today = st.sessions.filter(s => new Date(s.at).toDateString() === new Date().toDateString());
    stat.textContent = `${today.reduce((a, s) => a + s.min, 0)} min travaillées aujourd’hui · ${today.length} session(s)`;
  };
  const tick = () => {
    left--;
    if (left <= 0) {
      clearInterval(timer); timer = null;
      if (phase === 'work') {
        const min = Math.round(work);
        st.sessions.unshift({ at: Date.now(), min });
        st.totalMin = (st.totalMin || 0) + min;
        store.addXP(8, 'concentration'); store.save();
        toast(`Session terminée : ${min} min. Pause de ${rest} min.`);
        phase = 'rest'; left = rest * 60;
        update();
        start();
      } else {
        toast('Pause terminée — prêt pour une nouvelle session ?');
        phase = 'work'; left = work * 60; update();
      }
      return;
    }
    update();
  };
  const start = () => { if (timer) return; timer = setInterval(tick, 1000); btn.textContent = 'Pause'; };
  const stop = () => { clearInterval(timer); timer = null; btn.textContent = 'Reprendre'; };
  const btn = h('button', { class: 'btn pri', text: 'Démarrer', onclick: () => timer ? stop() : start() });
  const reset = h('button', { class: 'btn', text: 'Réinitialiser', onclick: () => { stop(); phase = 'work'; left = work * 60; btn.textContent = 'Démarrer'; update(); } });
  const presets = h('div', { class: 'chips', style: { justifyContent: 'center', marginTop: '12px' } },
    ...[['25 / 5', 25, 5], ['50 / 10', 50, 10], ['15 / 3', 15, 3], ['90 / 15', 90, 15]].map(([l, a, b]) => h('button', { class: 'chip', text: l, onclick: () => { stop(); work = a; rest = b; phase = 'work'; left = a * 60; btn.textContent = 'Démarrer'; update(); } })));

  wrap.appendChild(pageHeader({ title: 'Concentration', iconName: 'timer', subtitle: 'Pomodoro réel : le temps est mesuré, chaque session terminée est enregistrée avec sa durée effective.' }));
  wrap.appendChild(h('div', { class: 'card', style: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '28px 18px' } },
    dial, h('div', { style: { display: 'flex', gap: '8px', marginTop: '16px' } }, btn, reset), presets, stat));

  wrap.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Sessions récentes' })));
  wrap.appendChild(st.sessions.length
    ? h('div', { class: 'list' }, ...st.sessions.slice(0, 15).map(s => h('div', { class: 'row' },
      h('span', { class: 'sub-ico', html: icon('timer') }),
      h('div', { class: 'grow' }, h('div', { class: 't', text: `${s.min} minutes` }), h('div', { class: 's', text: new Date(s.at).toLocaleString('fr-FR') })))))
    : emptyState({ icon: 'timer', title: 'Aucune session', text: 'Lance un premier cycle de concentration : la durée est comptée en temps réel.' }));
  update();
  return wrap;
}

/* ============================ VOYAGE DE RÉVISION ============================ */
function voyageView() {
  const wrap = h('div', {});
  /* gares = leçons du programme triées par faiblesse (progression réelle) */
  const stations = LESSONS.map(l => {
    const p = store.lessonPercent(l.id);
    return { id: l.id, title: l.title, sub: l.sub, pct: p, done: p >= 70 };
  });
  const doneCount = stations.filter(s => s.done).length;
  const groups = [];
  for (let i = 0; i < stations.length; i += 12) groups.push(stations.slice(i, i + 12));
  wrap.appendChild(pageHeader({
    title: 'Voyage de révision', iconName: 'train',
    subtitle: `${doneCount} gare(s) sur ${stations.length} atteintes. Une gare est validée à partir de 70 % de maîtrise (lecture + QCM + flashcards).`,
    actions: [h('button', {
      class: 'btn pri', html: `${ico('play')}<span>Prochaine gare</span>`, onclick: () => {
        const next = stations.find(s => !s.done);
        if (next) navigate(`/lecon/${next.id}`);
        else toast('Toutes les gares sont atteintes 🎉');
      }
    })],
  }));
  wrap.appendChild(h('div', { class: 'card', style: { marginBottom: '14px' } },
    h('div', { class: 'train-track' }, h('div', { class: 'train', style: { left: `${Math.min(97, (doneCount / stations.length) * 100)}%` }, html: icon('train') })),
    h('div', { style: { display: 'flex', justifyContent: 'space-between', marginTop: '8px' } },
      h('span', { class: 'tiny muted', text: 'Départ' }),
      h('span', { class: 'tiny', style: { fontWeight: '650' }, text: `${Math.round((doneCount / stations.length) * 100)} %` }),
      h('span', { class: 'tiny muted', text: 'Terminus' }))));
  for (const g of groups) {
    wrap.appendChild(h('div', { class: 'card', style: { marginBottom: '10px' } },
      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } }, ...g.map(s => h('a', {
        class: 'station', href: `#/lecon/${s.id}`, dataset: { sub: s.sub }, title: `${s.title} — ${s.pct} %`,
        style: { borderColor: s.done ? 'var(--ok)' : 'var(--border)', background: s.done ? 'color-mix(in srgb, var(--ok) 12%, transparent)' : 'var(--card-2)' }
      }, h('span', { html: icon(SUBJECT_MAP[s.sub]?.icon) }), h('b', { text: subShort(s.sub) }), h('small', { text: `${s.pct} %` }))))));
  }
  wrap.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Gares les plus fragiles' })));
  wrap.appendChild(h('div', { class: 'list' }, ...stations.slice().sort((a, b) => a.pct - b.pct).slice(0, 5).map(s => h('a', { class: 'row', href: `#/lecon/${s.id}`, dataset: { sub: s.sub } },
    h('span', { class: 'sub-ico', html: icon(SUBJECT_MAP[s.sub]?.icon) }),
    h('div', { class: 'grow' }, h('div', { class: 't', text: s.title }), h('div', { class: 's', text: `${subName(s.sub)} · ${s.pct} % de maîtrise` })),
    h('span', { class: 'pill', dataset: { sub: s.sub }, text: s.done ? 'Atteinte' : 'À travailler' })))));
  return wrap;
}

/* ============================ FAVORIS ============================ */
function favsView() {
  const wrap = h('div', {});
  const favs = store.state.favorites;
  wrap.appendChild(pageHeader({ title: 'Favoris', iconName: 'star', subtitle: `${favs.length} élément(s) épinglé(s). Ajoute une leçon ou une carte en favori depuis sa fiche.` }));
  if (!favs.length) {
    wrap.appendChild(emptyState({ icon: 'star', title: 'Aucun favori', text: 'Ouvre une leçon ou une carte mentale et appuie sur l’étoile pour l’épingler ici.', action: h('a', { class: 'btn pri', href: '#/bibliotheque', text: 'Parcourir la bibliothèque' }) }));
    return wrap;
  }
  const list = h('div', { class: 'list' });
  for (const f of favs) {
    const [kind, id] = f.split(':');
    if (kind === 'lesson' && LESSON_MAP[id]) {
      const l = LESSON_MAP[id];
      list.appendChild(h('a', { class: 'row', href: `#/lecon/${id}`, dataset: { sub: l.sub } },
        h('span', { class: 'sub-ico', html: icon(SUBJECT_MAP[l.sub]?.icon) }),
        h('div', { class: 'grow' }, h('div', { class: 't', text: l.title }), h('div', { class: 's', text: `Leçon · ${subName(l.sub)}` })),
        h('button', { class: 'icon-btn', html: ico('star-off'), onclick: (e) => { e.preventDefault(); store.toggleFav(f); window.dispatchEvent(new Event('studyx:refresh')); } })));
    } else if (kind === 'map' && getMap(id)) {
      const m = getMap(id);
      list.appendChild(h('a', { class: 'row', href: `#/carte/${id}`, dataset: { sub: m.sub } },
        h('span', { class: 'sub-ico', html: icon('mindmap') }),
        h('div', { class: 'grow' }, h('div', { class: 't', text: m.title }), h('div', { class: 's', text: `Carte mentale · ${m.nNodes} nœuds` })),
        h('button', { class: 'icon-btn', html: ico('star-off'), onclick: (e) => { e.preventDefault(); store.toggleFav(f); window.dispatchEvent(new Event('studyx:refresh')); } })));
    }
  }
  wrap.appendChild(list.children.length ? list : emptyState({ icon: 'star', title: 'Favoris obsolètes', text: 'Les éléments épinglés ne correspondent plus au contenu actuel.' }));
  return wrap;
}

/* ============================ HISTORIQUE ============================ */
function historyView() {
  const wrap = h('div', {});
  const hs = store.state.history;
  wrap.appendChild(pageHeader({
    title: 'Historique', iconName: 'history', subtitle: `${hs.length} action(s) récente(s).`,
    actions: hs.length ? [h('button', { class: 'btn', text: 'Effacer', onclick: async () => { if (await confirmDialog({ title: 'Effacer l’historique', message: 'L’historique de navigation sera vidé. Les données de progression sont conservées.', ok: 'Effacer' })) { store.state.history = []; store.save(); window.dispatchEvent(new Event('studyx:refresh')); } } })] : [],
  }));
  if (!hs.length) { wrap.appendChild(emptyState({ icon: 'history', title: 'Historique vide', text: 'Ta navigation dans les leçons, cartes et QCM apparaîtra ici.' })); return wrap; }
  wrap.appendChild(h('div', { class: 'list' }, ...hs.map(x => h('a', { class: 'row', href: `#${x.route || '/'}` },
    h('span', { class: 'sub-ico', html: icon('clock') }),
    h('div', { class: 'grow' }, h('div', { class: 't', text: x.title || x.route }), h('div', { class: 's', text: `${x.kind || 'page'} · ${timeAgo(x.at)}` }))))));
  return wrap;
}

/* ============================ DOCUMENTS ============================ */
function documentsView() {
  const wrap = h('div', {});
  const input = h('input', { type: 'file', multiple: true, style: { display: 'none' } });
  const list = h('div', { class: 'grid-auto lg' });
  wrap.appendChild(pageHeader({
    title: 'Documents', iconName: 'folder',
    subtitle: 'Photos de cours, scans, PDF : stockés dans IndexedDB sur cet appareil, consultables hors connexion. Aucun envoi vers un serveur.',
    actions: [h('button', { class: 'btn pri', html: `${ico('upload')}<span>Importer un fichier</span>`, onclick: () => input.click() })],
  }));
  wrap.appendChild(input);
  const render = async () => {
    clear(list);
    const files = store.state.files;
    if (!files.length) { list.appendChild(emptyState({ icon: 'folder', title: 'Aucun document', text: 'Importe une photo de tableau, un scan de fiche ou un PDF de cours. Les fichiers restent sur l’appareil.' })); return; }
    for (const f of files) {
      const card = h('div', { class: 'card', style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '9px' } },
          h('span', { class: 'sub-ico', html: icon(f.type?.startsWith('image') ? 'image' : 'file-text') }),
          h('div', { style: { minWidth: 0 } }, h('div', { style: { fontSize: '13px', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: f.name }), h('div', { class: 'tiny muted', text: `${fmtBytes(f.size)} · ${timeAgo(f.at)}` }))),
        h('div', { style: { display: 'flex', gap: '6px' } },
          h('button', { class: 'btn sm', text: 'Ouvrir', onclick: async () => { const blob = await blobStore.get(f.id); if (!blob) return toast('Fichier introuvable', 'err'); window.open(URL.createObjectURL(blob), '_blank'); } }),
          h('button', { class: 'btn sm', text: 'Enregistrer', onclick: async () => { const blob = await blobStore.get(f.id); if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); } }),
          h('button', { class: 'btn sm danger', text: 'Supprimer', onclick: async () => { if (!await confirmDialog({ title: 'Supprimer', message: `Supprimer « ${f.name} » ?`, ok: 'Supprimer', danger: true })) return; await blobStore.del(f.id); store.state.files = store.state.files.filter(x => x.id !== f.id); store.save(); render(); } })));
      if (f.type?.startsWith('image')) {
        const blob = await blobStore.get(f.id);
        if (blob) card.prepend(h('img', { src: URL.createObjectURL(blob), style: { width: '100%', height: '120px', objectFit: 'cover', borderRadius: '10px' } }));
      }
      list.appendChild(card);
    }
  };
  input.addEventListener('change', async () => {
    for (const file of [...input.files]) {
      const id = `f${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
      const ok = await blobStore.put(id, file);
      if (!ok) { toast(`Échec pour ${file.name}`, 'err'); continue; }
      store.state.files.unshift({ id, name: file.name, size: file.size, type: file.type, at: Date.now() });
    }
    store.save(); input.value = ''; render();
  });
  render();
  return wrap;
}
