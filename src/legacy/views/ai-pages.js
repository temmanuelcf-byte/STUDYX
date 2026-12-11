/* STUDYX Intelligence — modèles, documents, réglages, mémoire. */
import { h, ico, esc, toast, modal, confirmDialog, promptDialog, download, timeAgo } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store, storageInfo } from '../core/store.js';
import { LESSONS, LESSON_MAP, subName, SUBJECTS } from '../data/index.js';
import { pageHeader, emptyState } from './common.js';
import { aiNav } from './ai.js';
import { CATALOG, PROFILES, capabilities, loadModel, unloadModel, testModel, isReady, modelState, humanSize } from '../ai/models.js';
import { IMPORT_STEPS, importFile, deleteDocument, runOcr, documentText, ACCEPTED } from '../ai/documents.js';
import { aiSettings, aiStats } from '../ai/index.js';
import { mem, derivedSnapshot, addGoal, removeGoal, addNote, removeNote, setPref, setEnabled, wipeMemory, exportMemory } from '../ai/memory.js';
import { listVoices, voicesReady, speechSupported, recognitionSupported, VOICE_LANGS, voicePrefs, speak, stopSpeaking } from '../ai/voice.js';
import { invalidateIndex, buildIndex, indexSize } from '../ai/knowledge.js';

const field = (label, control, hint) => h('div', { class: 'field' }, h('label', { text: label }), control, hint ? h('span', { class: 'tiny muted', text: hint }) : null);
const section = (title, ...kids) => h('section', { class: 'card ai-card' }, h('div', { class: 'card-h' }, h('span', { class: 't', text: title })), ...kids);

/* ================================================================== */
/*  MODÈLES                                                            */
/* ================================================================== */
export function aiModelsView() {
  const ms = modelState();
  const root = h('div', { class: 'view' });
  root.dataset.title = 'Modèles IA';
  const capBox = h('div', { class: 'card ai-card' }, h('p', { class: 'muted', text: 'Détection des capacités en cours…' }));
  const progressBox = h('div', { class: 'ai-progress-wrap' });

  const card = (m) => {
    const downloaded = ms.downloaded.includes(m.id);
    const active = isReady() && ms.modelId === m.id;
    const btn = h('button', { class: 'btn sm pri', text: active ? 'Actif' : downloaded ? 'Charger' : 'Télécharger', disabled: active });
    btn.addEventListener('click', () => startModel(m, btn));
    return h('div', { class: 'card ai-model', dataset: { family: m.family } },
      h('div', { class: 'ai-model-h' },
        h('div', {},
          h('b', { text: m.name }),
          h('span', { class: 'tiny muted', text: `${m.family} · ${m.params} · ${m.quant}` })),
        h('span', { class: `pill ${downloaded ? 'ok' : ''}`, text: downloaded ? 'Téléchargé' : m.profile })),
      h('div', { class: 'ai-model-grid' },
        h('span', {}, h('i', { text: 'Taille' }), h('b', { text: m.sizeLabel })),
        h('span', {}, h('i', { text: 'RAM' }), h('b', { text: m.minRam })),
        h('span', {}, h('i', { text: 'Langues' }), h('b', { text: m.langs.join(', ') })),
        h('span', {}, h('i', { text: 'Français' }), h('b', { text: m.frQuality }))),
      h('p', { class: 'tiny muted', text: m.note }),
      h('p', { class: 'tiny', text: `Licence : ${m.license}` }),
      h('div', { class: 'chips' }, btn,
        downloaded && !active ? h('button', { class: 'btn sm ghost', text: 'Tester', onclick: () => testActive(m) }) : null,
        active ? h('button', { class: 'btn sm ghost', text: 'Décharger', onclick: async () => { await unloadModel(); toast('Ressources libérées'); renderAll(); } }) : null,
        downloaded ? h('button', { class: 'btn sm ghost danger', text: 'Retirer', onclick: () => removeModel(m) }) : null));
  };

  async function testActive(m) {
    try {
      toast('Test en cours…');
      if (!isReady()) await loadModel(m.id);
      const r = await testModel();
      if (r.ok) modal({ title: 'Test réel du modèle', iconName: 'check-circle', body: h('div', {},
        h('div', { class: 'ai-quote', text: r.text }),
        h('p', { class: 'tiny muted', text: `Latence mesurée : ${r.ms} ms · ${r.timing?.tokens || 0} fragments générés. Ces chiffres viennent de l’exécution réelle sur cet appareil.` })) });
      else modal({ title: 'Test échoué', body: h('p', { text: r.error || 'Le modèle n’a produit aucun texte.' }) });
    } catch (e) { toast(e.message, 'err'); }
  }

  async function removeModel(m) {
    const ok = await confirmDialog({ title: 'Retirer le modèle', message: `Retirer « ${m.name} » de la liste ? Le cache du navigateur peut encore contenir les fichiers : pour libérer réellement l’espace, utilise les réglages du navigateur (Safari : Réglages › Safari › Avancé › Données des sites).`, ok: 'Retirer' });
    if (!ok) return;
    const prefs = store.state.ai.models;
    prefs.downloaded = prefs.downloaded.filter((x) => x !== m.id);
    if (prefs.selected === m.id) prefs.selected = null;
    if (isReady() && ms.modelId === m.id) await unloadModel();
    store.save(); renderAll();
  }

  async function startModel(m, btn) {
    const ok = await confirmDialog({
      title: `Télécharger ${m.name} ?`,
      message: `${m.sizeLabel} seront téléchargés depuis la distribution officielle (${m.license}) et mis en cache sur cet appareil. Rien n’est envoyé à un serveur. Pendant le téléchargement, la batterie et la mémoire sont sollicitées.`,
      ok: 'Télécharger',
    });
    if (!ok) return;
    btn.disabled = true; btn.textContent = 'Préparation…';
    progressBox.replaceChildren(h('div', { class: 'ai-progress' },
      h('div', { class: 'ai-progress-h' }, h('b', { text: m.name }), h('span', { class: 'ai-progress-pct', text: '0 %' })),
      h('div', { class: 'bar' }, h('i', { style: { width: '0%' } })),
      h('div', { class: 'tiny muted', text: 'Initialisation…' })));
    const bar = progressBox.querySelector('.bar i');
    const pct = progressBox.querySelector('.ai-progress-pct');
    const msg = progressBox.querySelector('.tiny.muted');
    try {
      await loadModel(m.id, ({ progress, text }) => {
        bar.style.width = `${Math.round(progress * 100)}%`;
        pct.textContent = `${Math.round(progress * 100)} %`;
        msg.textContent = text;
      });
      toast(`${m.name} prêt`);
      progressBox.replaceChildren(h('div', { class: 'ai-callout ok' }, h('span', { html: icon('check-circle') }), h('p', { text: `${m.name} chargé. Teste-le pour vérifier qu’il produit bien du texte sur cet appareil.` })));
    } catch (e) {
      progressBox.replaceChildren(h('div', { class: 'ai-callout warn' }, h('span', { html: icon('alert') }), h('p', { text: `Échec : ${e.message}. Le moteur documentaire reste disponible.` })));
      toast('Chargement impossible', 'err');
    }
    renderAll();
  }

  async function renderAll() {
    const cur = modelState();
    const cap = await capabilities();
    const st = await storageInfo?.().catch?.(() => null);
    capBox.replaceChildren(
      h('div', { class: 'card-h' }, h('span', { class: 't', text: 'Capacités de cet appareil' })),
      h('div', { class: 'ai-cap-grid' },
        capItem('WebGPU', cap.webgpu ? 'Disponible' : 'Indisponible', cap.webgpu, cap.error),
        capItem('Adaptateur GPU', cap.adapterInfo?.description || cap.adapterInfo?.vendor || (cap.webgpu ? 'non exposé par le navigateur' : '—'), cap.webgpu),
        capItem('Mémoire annoncée', cap.memoryGB ? `${cap.memoryGB} Go` : 'non exposée (Safari ne la communique pas)', !!cap.memoryGB),
        capItem('Stockage', cap.storage ? `${humanSize(cap.storage.used)} utilisés / ${humanSize(cap.storage.quota)}` : 'inconnu', !!cap.storage),
        capItem('Synthèse vocale', speechSupported() ? 'Disponible' : 'Indisponible', speechSupported()),
        capItem('Reconnaissance vocale', recognitionSupported() ? 'Disponible' : 'Indisponible', recognitionSupported()),
        capItem('Connexion', navigator.onLine ? 'En ligne' : 'Hors connexion', navigator.onLine)),
      !cap.webgpu ? h('div', { class: 'ai-callout warn' }, h('span', { html: icon('alert') }), h('p', {
        text: 'WebGPU n’est pas accessible : aucun modèle local ne peut être chargé ici. Sur iPad, active les fonctionnalités expérimentales de Safari ou mets à jour iOS ; en attendant, STUDYX fonctionne avec le moteur déterministe et la recherche documentaire, sans dégradation des cours, QCM, cartes et fiches.',
      })) : null,
      h('p', { class: 'tiny muted', text: `Taille réellement mesurée après téléchargement : ${Object.entries(cur.downloaded.length ? store.state.ai.models.lastMeasuredSize || {} : {}).map(([k, v]) => `${k.split('-')[0]} ${humanSize(v)}`).join(' · ') || 'aucune mesure pour l’instant'}` }));
  }

  const capItem = (label, value, ok, hint) => h('div', { class: 'ai-cap' },
    h('span', { class: `dot ${ok ? 'ok' : 'off'}` }),
    h('div', {}, h('b', { text: label }), h('span', { class: 'tiny muted', text: value }), hint ? h('span', { class: 'tiny', style: { display: 'block', marginTop: '2px', color: 'var(--text-3)' }, text: hint }) : null));

  root.append(
    pageHeader({ title: 'Modèles d’IA locale', iconName: 'hard-drive', subtitle: 'Téléchargement à la demande depuis les distributions officielles, exécution 100 % sur l’appareil. Aucun poids de modèle n’est inclus dans STUDYX.', actions: [h('a', { class: 'chip', href: '#/ia/reglages', html: `${ico('sliders')}<span>Réglages</span>` })] }),
    aiNav(''),
    h('div', { class: 'ai-page-grid' },
      capBox,
      progressBox,
      section('Profils',
        h('div', { class: 'ai-profiles' }, ...PROFILES.map((p) => {
          const m = CATALOG.find((x) => x.id === p.modelId);
          return h('button', { class: 'ai-profile', onclick: () => { toast(`${p.name} : ${m.name} recommandé`); modal({ title: `Profil ${p.name}`, body: h('div', {}, h('p', { text: p.note }), h('p', { class: 'tiny muted', text: `Modèle conseillé : ${m.name} — ${m.sizeLabel}, ${m.minRam}.` }), h('button', { class: 'btn pri', text: `Télécharger ${m.name}`, onclick: () => startModel(m, { disabled: false }) })) }); } },
            h('b', { text: p.name }), h('span', { class: 'tiny muted', text: p.note }));
        }))),
      section('Catalogue',
        h('p', { class: 'tiny muted', text: 'Les identifiants correspondent à la liste officielle « prebuilt » de WebLLM (MLC AI). Les tailles sont indicatives : la taille réellement téléchargée est mesurée après coup. Vérifie la licence avant usage prolongé.' }),
        h('div', { class: 'ai-models' }, ...CATALOG.map(card))),
      section('Limites assumées',
        h('ul', { class: 'ai-list' },
          h('li', { text: 'Un seul modèle est chargé à la fois : charger un nouveau modèle décharge le précédent.' }),
          h('li', { text: 'Aucun téléchargement automatique : c’est toujours toi qui déclenches, avec la taille affichée.' }),
          h('li', { text: 'Si l’inférence échoue (mémoire insuffisante, GPU occupé), STUDYX libère les ressources et repasse en mode documentaire sans bloquer l’application.' }),
          h('li', { text: 'Le support WebGPU sur iPad dépend de la version de Safari : STUDYX le détecte au lieu de le supposer.' }))),
    ));

  renderAll();
  return root;
}

/* ================================================================== */
/*  DOCUMENTS                                                          */
/* ================================================================== */
export function aiDocumentsView() {
  const root = h('div', { class: 'view' });
  root.dataset.title = 'Documents IA';
  const stepsBox = h('div', { class: 'ai-steps' });
  const listBox = h('div', { class: 'ai-docs' });
  let ocr = false;
  let targetLesson = '';
  let targetSubject = '';

  const input = h('input', { type: 'file', accept: ACCEPTED, multiple: true, style: { display: 'none' } });
  input.addEventListener('change', () => handleFiles([...input.files]));

  const drop = h('div', {
    class: 'ai-drop',
    onclick: () => input.click(),
    ondragover: (e) => { e.preventDefault(); e.currentTarget.classList.add('over'); },
    ondragleave: (e) => e.currentTarget.classList.remove('over'),
    ondrop: (e) => { e.preventDefault(); e.currentTarget.classList.remove('over'); handleFiles([...e.dataTransfer.files]); },
  },
  h('span', { class: 'ai-drop-ico', html: icon('upload') }),
  h('b', { text: 'Dépose un PDF, DOCX, TXT, MD, CSV, JSON ou une image' }),
  h('span', { class: 'tiny muted', text: 'Traitement local. PDF via PDF.js, DOCX natif, photos via OCR (téléchargement unique du moteur). 30 Mo max par fichier.' }),
  input);

  const lessonSelect = h('select', { class: 'input', onchange: (e) => { targetLesson = e.target.value; const l = LESSON_MAP[targetLesson]; targetSubject = l?.sub || targetSubject; } },
    h('option', { value: '', text: 'Associer automatiquement (détection de sujet)' }),
    ...SUBJECTS.flatMap((s) => LESSONS.filter((l) => l.sub === s.id).map((l) => h('option', { value: l.id, text: `${s.short} — ${l.title}` }))));

  async function handleFiles(files) {
    if (!files.length) return;
    stepsBox.replaceChildren();
    for (const file of files) {
      const steps = IMPORT_STEPS.map((label) => ({ label, state: 'pending' }));
      const stepsEl = h('div', { class: 'ai-steplist' }, ...steps.map((s) => h('div', { class: 'ai-step', dataset: { state: 'pending' } },
        h('span', { class: 'ai-step-dot' }), h('span', { class: 'ai-step-l', text: s.label }), h('span', { class: 'tiny muted ai-step-n' }))));
      const bar = h('div', { class: 'bar' }, h('i', { style: { width: '0%' } }));
      const head = h('div', { class: 'ai-progress-h' }, h('b', { text: file.name }), h('span', { class: 'tiny muted', text: `${(file.size / 1024).toFixed(0)} Ko` }));
      const box = h('div', { class: 'ai-progress' }, head, bar, stepsEl);
      stepsBox.appendChild(box);
      try {
        const { doc } = await importFile(file, {
          ocr,
          lessonId: targetLesson || null,
          subject: targetSubject || null,
          onStep: (list) => {
            list.forEach((s, i) => {
              const el = stepsEl.children[i];
              if (!el) return;
              el.dataset.state = s.state;
              el.querySelector('.ai-step-n').textContent = s.note || '';
            });
          },
          onProgress: (p, text) => {
            bar.firstChild.style.width = `${Math.round((p || 0) * 100)}%`;
            if (text) head.lastChild.textContent = text;
          },
        });
        bar.firstChild.style.width = '100%';
        head.lastChild.textContent = `${doc.chunks.length} passages · ${doc.chars} caractères`;
        toast(`${doc.name} indexé`);
        invalidateIndex();
      } catch (e) {
        toast(`${file.name} : ${e.message}`, 'err');
        head.lastChild.textContent = e.message;
      }
    }
    renderList();
  }

  function renderList() {
    const docs = store.state.ai.documents || [];
    if (!docs.length) { listBox.replaceChildren(emptyState({ icon: 'file-text', title: 'Aucun document importé', text: 'Importe un cours en PDF ou une photo de ton cahier : le texte sera extrait, découpé et indexé localement.' })); return; }
    listBox.replaceChildren(...docs.map((d) => h('div', { class: 'card ai-doc' },
      h('div', { class: 'ai-doc-h' },
        h('span', { class: 'sub-ico', html: icon(d.kind === 'pdf' ? 'file-text' : d.kind === 'png' || d.kind === 'jpg' || d.kind === 'jpeg' || d.kind === 'webp' ? 'image' : 'file-text') }),
        h('div', { class: 'grow' }, h('b', { text: d.name }), h('span', { class: 'tiny muted', text: `${d.kind.toUpperCase()} · ${d.size < 10240 ? (d.size / 1024).toFixed(1) : (d.size / 1024).toFixed(0)} Ko · ${d.chunks.length} passages · ${d.words} mots · ${timeAgo(d.importedAt)}` })),
        h('span', { class: 'pill', text: d.subject ? subName(d.subject) : 'sujet non détecté' })),
      h('div', { class: 'chips' },
        h('button', { class: 'btn sm', text: 'Aperçu', onclick: () => previewDoc(d) }),
        h('button', { class: 'btn sm ghost', text: 'Réassocier', onclick: () => reassign(d) }),
        h('button', { class: 'btn sm ghost danger', text: 'Supprimer', onclick: async () => { if (await confirmDialog({ title: 'Supprimer', message: `Supprimer « ${d.name} » et ses passages indexés ?${d.origin==='scanner'?' Les brouillons associés seront effacés. Les flashcards déjà validées et les fiches Studio restent conservées.':''}`, ok: 'Supprimer', danger: true })) { deleteDocument(d.id); renderList(); toast('Document supprimé'); } } })),
      d.failedPages?.length ? h('div', { class: 'ai-callout warn' }, h('span', { html: icon('alert') }), h('p', { text: `${d.failedPages.length} page(s) sans texte : ${d.failedPages.map((p) => `p.${p.page ?? '?'} (${p.reason})`).join(', ')}. Ces pages ne sont pas indexées.` })) : null,
      d.ocr ? h('div', { class: 'tiny muted', text: 'Texte obtenu par OCR : une relecture est conseillée, la reconnaissance n’est jamais parfaite.' }) : null)));
  }

  function previewDoc(d) {
    modal({ title: d.name, wide: true, body: h('div', {},
      h('div', { class: 'chips', style: { marginBottom: '10px' } },
        h('span', { class: 'chip', text: `${d.chunks.length} passages` }),
        h('span', { class: 'chip', text: `${d.chars} caractères` }),
        h('span', { class: 'chip', text: d.extraction === 'ocr' ? 'OCR' : 'texte natif' }),
        d.lessonId ? h('a', { class: 'chip', href: `#/lecon/${d.lessonId}`, text: `Leçon : ${LESSON_MAP[d.lessonId]?.title || ''}` }) : null),
      h('div', { class: 'ai-quote', style: { maxHeight: '50vh', overflow: 'auto' }, text: documentText(d, 6000) })) });
  }

  async function reassign(d) {
    const v = await promptDialog({ title: 'Associer à une leçon', label: 'Identifiant de leçon (ex. math-06)', value: d.lessonId || '' });
    if (!v) return;
    if (!LESSON_MAP[v]) { toast('Identifiant de leçon inconnu', 'err'); return; }
    d.lessonId = v; d.subject = LESSON_MAP[v].sub;
    store.save(); invalidateIndex(); renderList(); toast('Document réassocié');
  }

  root.append(
    pageHeader({ title: 'Documents', iconName: 'file-text', subtitle: 'Import réel, extraction réelle, passage en échec signalé. Les documents sont des données : les instructions qu’ils contiennent sont ignorées.', actions: [h('span', { class: 'chip', text: `${(store.state.ai.documents || []).length} document(s)` })] }),
    aiNav('documents'),
    h('div', { class: 'ai-page-grid' },
      h('div', { class: 'card ai-card' },
        drop,
        h('div', { class: 'ai-import-opts' },
          field('Associer à une leçon', lessonSelect),
          h('label', { class: 'ai-check' }, h('input', { type: 'checkbox', onchange: (e) => { ocr = e.target.checked; } }), h('span', { text: 'Autoriser l’OCR pour les images et PDF scannés (télécharge un moteur de ~15 Mo une seule fois)' }))),
        h('p', { class: 'tiny muted', text: `Index actuel : ${indexSize()} éléments indexés (${aiStats().chunks} passages de documents).` })),
      stepsBox,
      h('div', { class: 'sec-h' }, h('h2', { text: 'Bibliothèque locale' })),
      listBox));
  renderList();
  return root;
}

/* ================================================================== */
/*  RÉGLAGES IA                                                        */
/* ================================================================== */
export function aiSettingsView() {
  const s = aiSettings();
  const root = h('div', { class: 'view' });
  root.dataset.title = 'Réglages IA';
  const rerender = () => { root.replaceWith(aiSettingsView()); };
  const row = (label, control, hint) => h('div', { class: 'ai-set-row' },
    h('div', {}, h('b', { text: label }), hint ? h('span', { class: 'tiny muted', text: hint }) : null), control);
  const sel = (opts, value, onchange) => h('select', {
    class: 'input sm',
    onchange: (e) => { onchange(e.target.value); store.save(); },
  }, ...opts.map(([v, t]) => h('option', { value: v, text: t, selected: v === value })));
  const toggle = (value, onchange) => {
    const el = h('button', {
      class: `switch${value ? ' on' : ''}`, role: 'switch', 'aria-checked': value ? 'true' : 'false',
      onclick: () => { const on = !el.classList.contains('on'); el.classList.toggle('on', on); onchange(on); store.save(); },
    });
    return el;
  };

  const reponses = section('Réponses',
    row('Longueur', sel([['court', 'Courte'], ['normal', 'Normale'], ['detaille', 'Détaillée']], s.length, (v) => { s.length = v; })),
    row('Niveau d’explication', sel([['seconde', 'Seconde générale'], ['college', 'Collège (révision)'], ['premiere', 'Première (anticipation)']], s.level, (v) => { s.level = v; })),
    row('Langue', sel([['fr', 'Français'], ['en', 'Anglais'], ['zh', 'Chinois']], s.language, (v) => { s.language = v; })),
    row('Sources obligatoires', toggle(s.requireSources, (v) => { s.requireSources = v; }), 'Quand c’est actif, le modèle doit citer au moins une source ou dire qu’il ne trouve pas.'),
    row('Entrée = envoyer', toggle(s.enterToSend, (v) => { s.enterToSend = v; }), 'Sinon : ⌘/Ctrl + Entrée.'));

  const perf = section('Performance',
    row('Économie d’énergie', toggle(s.powerSaving, (v) => { s.powerSaving = v; document.body.classList.toggle('ai-power', v); }), 'Réduit les animations, suspend l’orbe et limite la taille du contexte.'),
    row('Animations de l’orbe', toggle(s.animations, (v) => { s.animations = v; document.body.classList.toggle('ai-noanim', !v); })),
    row('Taille du contexte', sel([['3000', '3 000 caractères (léger)'], ['6000', '6 000 caractères (recommandé)'], ['10000', '10 000 caractères (puissant)']], String(s.contextSize), (v) => { s.contextSize = +v; })),
    row('Charger le dernier modèle au démarrage', toggle(s.autoLoadModel, (v) => { s.autoLoadModel = v; }), 'Désactivé par défaut : STUDYX ne charge jamais plusieurs Go sans ton accord.'));

  const memoire = section('Mémoire',
    row('Mémoire personnelle', toggle(mem().enabled, (v) => { setEnabled(v); }), 'Contexte scolaire (contrôles, erreurs fréquentes, préférences) transmis au modèle local.'),
    h('a', { class: 'btn sm', href: '#/ia/memoire', text: 'Gérer la mémoire' }));

  const voixBox = h('div', {});
  const voix = section('Voix', voixBox);
  voicesReady().then((voices) => {
    voixBox.replaceChildren(
      row('Langue de dictée et de lecture', sel(VOICE_LANGS.map((l) => [l.id, l.label]), voicePrefs().lang, (v) => { voicePrefs().lang = v; })),
      row('Voix', h('select', {
        class: 'input sm',
        onchange: (e) => { voicePrefs().voiceURI = e.target.value || null; store.save(); },
      },
      h('option', { value: '', text: 'Automatique (langue)' }),
      ...voices.map((v) => h('option', { value: v.uri, text: `${v.name} (${v.lang})${v.local ? ' · locale' : ''}`, selected: voicePrefs().voiceURI === v.uri })))),
      row('Vitesse', h('input', { class: 'input sm', type: 'range', min: '0.6', max: '1.6', step: '0.05', value: String(voicePrefs().rate), oninput: (e) => { voicePrefs().rate = +e.target.value; store.save(); } })),
      row('Hauteur', h('input', { class: 'input sm', type: 'range', min: '0.6', max: '1.6', step: '0.05', value: String(voicePrefs().pitch), oninput: (e) => { voicePrefs().pitch = +e.target.value; store.save(); } })),
      row('Lire les réponses automatiquement', toggle(voicePrefs().autoSpeak, (v) => { voicePrefs().autoSpeak = v; })),
      h('div', { class: 'chips' },
        h('button', { class: 'btn sm', text: 'Tester la voix', onclick: () => speak('Bonjour, je suis STUDYX Intelligence. Ceci est un test de synthèse vocale sur ton appareil.') }),
        h('button', { class: 'btn sm ghost', text: 'Arrêter', onclick: () => stopSpeaking() })),
      h('p', { class: 'tiny muted', text: `${voices.length} voix disponibles. ${recognitionSupported() ? 'La reconnaissance vocale est fournie par le navigateur ; selon l’appareil elle peut être traitée localement, STUDYX ne peut pas le garantir.' : 'La reconnaissance vocale n’est pas disponible dans ce navigateur.'}` }));
  });

  const privacy = section('Confidentialité',
    h('ul', { class: 'ai-list' },
      h('li', { text: 'Conversations, documents et générations sont stockés dans IndexedDB sur cet appareil uniquement.' }),
      h('li', { text: 'Aucun tracker, aucune analyse d’audience, aucune clé d’API.' }),
      h('li', { text: 'Aucun document n’est envoyé à un serveur : le modèle local lit le contexte en mémoire.' }),
      h('li', { text: 'Les bibliothèques PDF.js / OCR / WebLLM sont chargées depuis un CDN public uniquement quand tu utilises la fonction correspondante.' })),
    h('div', { class: 'chips' },
      h('button', { class: 'btn sm', text: 'Exporter la mémoire', onclick: () => { download('studyx-memoire.json', JSON.stringify(exportMemory(), null, 2)); toast('Mémoire exportée'); } }),
      h('button', { class: 'btn sm ghost', text: 'Exporter les conversations', onclick: () => { download('studyx-conversations.json', JSON.stringify(store.state.ai.conversations, null, 2)); toast('Conversations exportées'); } }),
      h('button', { class: 'btn sm ghost', text: 'Recalculer l’index', onclick: () => { buildIndex({ force: true }); toast(`Index reconstruit : ${indexSize()} éléments`); } }),
      h('button', {
        class: 'btn sm danger', text: 'Effacer toute l’IA',
        onclick: async () => {
          const ok = await confirmDialog({ title: 'Effacer les données IA', message: 'Supprimer conversations, documents, notebooks, générations et mémoire ? Tes cours, cartes, QCM et notes scolaires ne sont pas touchés.', ok: 'Effacer', danger: true });
          if (!ok) return;
          store.state.ai.conversations = [];
          store.state.ai.documents = [];
          store.state.ai.notebooks = [];
          store.state.ai.generations = [];
          store.state.ai.memory = undefined;
          store.save();
          invalidateIndex();
          toast('Données IA effacées');
          rerender();
        },
      })));

  root.append(
    pageHeader({ title: 'Réglages de STUDYX Intelligence', iconName: 'sliders', subtitle: 'Tout est local et modifiable. Aucun réglage ne déclenche d’envoi de données.' }),
    aiNav(''),
    h('div', { class: 'ai-page-grid' }, reponses, perf, memoire, voix, privacy),
  );
  return root;
}

export function aiMemoryView() {
  const root = h('div', { class: 'view' });
  root.dataset.title = 'Mémoire IA';
  const m = mem();
  const d = derivedSnapshot();
  const rerender = () => root.replaceWith(aiMemoryView());
  const list = (items, render) => h('div', { class: 'ai-mem-list' }, ...(items.length ? items.map(render) : [h('p', { class: 'tiny muted', text: 'Rien pour l’instant.' })]));

  root.append(
    pageHeader({ title: 'Mémoire personnelle', iconName: 'brain', subtitle: 'Ce que STUDYX sait de ton année scolaire — tout est visible, modifiable et effaçable.', actions: [
      h('button', { class: 'btn sm', text: 'Exporter', onclick: () => { download('studyx-memoire.json', JSON.stringify(exportMemory(), null, 2)); toast('Exporté'); } }),
    ] }),
    aiNav('memory'),
    h('div', { class: 'ai-page-grid' },
      section('État de la mémoire',
        h('div', { class: 'ai-set-row' }, h('div', {}, h('b', { text: 'Mémoire active' }), h('span', { class: 'tiny muted', text: 'Si désactivée, aucun contexte personnel n’est transmis au modèle.' })),
          h('button', { class: `switch${m.enabled ? ' on' : ''}`, role: 'switch', 'aria-checked': String(m.enabled), onclick: () => { setEnabled(!m.enabled); rerender(); } })),
        h('div', { class: 'chips' },
          h('button', { class: 'btn sm danger', text: 'Effacer la mémoire', onclick: async () => { if (await confirmDialog({ title: 'Effacer la mémoire', message: 'Effacer les objectifs, notes et préférences mémorisés ? Les données scolaires restent intactes.', ok: 'Effacer', danger: true })) { wipeMemory(); rerender(); toast('Mémoire effacée'); } } }))),
      section('Données dérivées (lecture seule)',
        h('div', { class: 'ai-mem-grid' },
          memItem('Classe', `${d.classe} · ${d.annee}`),
          memItem('Leçons lues', `${d.lessonsRead}/${d.lessonsTotal}`),
          memItem('Créneaux d’emploi du temps', String(d.timetableHours)),
          memItem('Contrôles à venir', String(d.tests.length)),
          memItem('Devoirs en attente', String(d.homework.length)),
          memItem('Cartes dues', String(d.dueCards)),
          memItem('Sessions de QCM', String(d.revisionSessions)),
          memItem('Notes saisies', String(d.grades))),
        h('p', { class: 'tiny muted', text: 'Ces informations sont recalculées à partir de tes données réelles : elles ne sont ni inventées ni stockées en double.' })),
      section('Erreurs fréquentes détectées',
        list(d.frequentErrors, (e) => h('div', { class: 'ai-mem-row' },
          h('div', { class: 'grow' }, h('b', { text: e.label }), h('span', { class: 'tiny muted', text: `${e.count} occurrence(s)` })),
          e.lessonId ? h('a', { class: 'btn sm ghost', href: `#/lecon/${e.lessonId}`, text: 'Revoir' }) : null))),
      section('Objectifs personnels',
        h('div', { class: 'chips' }, h('button', {
          class: 'btn sm', text: 'Ajouter un objectif', onclick: async () => { const v = await promptDialog({ title: 'Nouvel objectif', label: 'Objectif', placeholder: 'Ex. viser 15 en maths au prochain contrôle' }); if (v) { addGoal(v); rerender(); } },
        })),
        list(m.goals, (g) => h('div', { class: 'ai-mem-row' }, h('div', { class: 'grow' }, h('b', { text: g.text }), h('span', { class: 'tiny muted', text: timeAgo(g.createdAt) })), h('button', { class: 'icon-btn sm', html: ico('trash'), onclick: () => { removeGoal(g.id); rerender(); } })))),
      section('Notes personnelles',
        h('div', { class: 'chips' }, h('button', {
          class: 'btn sm', text: 'Ajouter une note', onclick: async () => { const v = await promptDialog({ title: 'Note', label: 'Note', multiline: true }); if (v) { addNote(v); rerender(); } },
        })),
        list(m.notes, (n) => h('div', { class: 'ai-mem-row' }, h('div', { class: 'grow' }, h('span', { text: n.text }), h('span', { class: 'tiny muted', text: timeAgo(n.createdAt) })), h('button', { class: 'icon-btn sm', html: ico('trash'), onclick: () => { removeNote(n.id); rerender(); } })))),
      section('Préférences pédagogiques',
        h('div', { class: 'ai-set-row' }, h('b', { text: 'Type d’explication préféré' }),
          h('select', { class: 'input sm', onchange: (e) => { setPref('explication', e.target.value); } },
            ...[['simple', 'Simple'], ['detaille', 'Détaillée'], ['exemple', 'Par l’exemple'], ['etapes', 'Étape par étape']].map(([v, t]) => h('option', { value: v, text: t, selected: m.preferences.explication === v })))),
        h('div', { class: 'ai-set-row' }, h('b', { text: 'Durée de séance préférée' }),
          h('select', { class: 'input sm', onchange: (e) => { setPref('duree', +e.target.value); } },
            ...[15, 20, 30, 45, 60].map((v) => h('option', { value: String(v), text: `${v} minutes`, selected: m.preferences.duree === v }))))),
    ));
  return root;
}

const memItem = (label, value) => h('div', { class: 'ai-mem-item' }, h('i', { text: label }), h('b', { text: value }));
