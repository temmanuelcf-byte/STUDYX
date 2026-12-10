/* STUDYX Intelligence — STUDIO (générateurs), Notebooks, Centre de générations, Import. */
import { h, ico, esc, toast, modal, confirmDialog, promptDialog, download, timeAgo } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { LESSONS, LESSON_MAP, SUBJECTS, subName, subShort, mapsOfLesson } from '../data/index.js';
import { pageHeader, emptyState, subBadge } from './common.js';
import { aiNav, renderBlock } from './ai.js';
import { renderMarkdown, qualityBadge } from '../ai/text.js';
import {
  genMindMap, genQuizFromLesson, genQuizFromDocs, genFiche, genFlashcards, FC_DIRS, genPodcast, genGlossary,
  genSummary, genTimeline, genComparison, validateMap, saveGeneration, deleteGeneration, setGenerationStatus,
  publishMapToLibrary, publishFlashcardsToSRS, FICHE_TYPES, PODCAST_FORMATS, FC_FORMATS, QUALITY, checkQuestion,
  mapEdit, mapAddNotion, mapRemoveNotion, mapAddBranch, mapRemoveBranch, mapRegenerateBranch,
  genQuizFromMap, genFlashcardsFromMap,
} from '../ai/generators.js';
import { buildSVG, LAYOUT_LIST } from '../core/mindmap.js';
import { buildPrompt, OUTPUT_FORMATS, parseImported, validateImported } from '../ai/notebooklm.js';
import { addImportedQuestions } from '../gen/quiz.js';
import { invalidateIndex } from '../ai/knowledge.js';
import { speak, stopSpeaking } from '../ai/voice.js';

const lessonPicker = (onChange, value = '') => h('select', {
  class: 'input', onchange: (e) => onChange(e.target.value),
}, h('option', { value: '', text: '— choisir une leçon —' }),
...SUBJECTS.flatMap((s) => LESSONS.filter((l) => l.sub === s.id).map((l) => h('option', { value: l.id, text: `${s.short} · ${l.title}`, selected: l.id === value }))));

const docPicker = (onChange, selected = []) => {
  const docs = store.state.ai.documents || [];
  if (!docs.length) return h('p', { class: 'tiny muted', text: 'Aucun document importé (onglet Documents).' });
  return h('div', { class: 'chips' }, ...docs.map((d) => h('label', { class: 'ai-check' },
    h('input', {
      type: 'checkbox', checked: selected.includes(d.id),
      onchange: (e) => onChange(d.id, e.target.checked),
    }), h('span', { text: d.name.slice(0, 40) }))));
};

const qualityChip = (q) => {
  const b = qualityBadge(q);
  return h('span', { class: `pill ${b.tone}`, text: b.label });
};

/* ================================================================== */
/*  STUDIO                                                             */
/* ================================================================== */
export function aiStudioView() {
  const root = h('div', { class: 'view' });
  root.dataset.title = 'STUDIO IA';
  const out = h('div', { class: 'ai-out' });
  let batchToken = 0;
  const KIND_LABEL = { map: 'Carte mentale', qcm: 'QCM', fiche: 'Fiche', cards: 'Flashcards', pod: 'Podcast', gloss: 'Glossaire', timeline: 'Frise', table: 'Comparatif', summary: 'Résumé' };
  const state = { kind: 'map', lessonId: '', docIds: [], count: 20, branches: 6, detail: 'standard', layout: 'radial', minutes: 5, format: 'Deux voix', ficheType: 'complete', fcDir: 'fwd', title: '' };

  function controls() {
    const box = h('div', { class: 'ai-form' });
    box.append(
      h('div', { class: 'seg' }, ...[
        ['map', 'Carte mentale', 'mindmap'], ['qcm', 'QCM', 'check-circle'], ['fiche', 'Fiche', 'file-text'],
        ['cards', 'Flashcards', 'cards'], ['pod', 'Podcast', 'headphones'], ['gloss', 'Glossaire', 'dictionary'],
        ['timeline', 'Frise', 'history'], ['table', 'Comparatif', 'columns'], ['summary', 'Résumé', 'file-text'],
      ].map(([id, label, ic]) => h('button', { class: `seg-item${state.kind === id ? ' on' : ''}`, html: `${icon(ic)}<span>${label}</span>`, onclick: () => { state.kind = id; render(); } }))),
      h('div', { class: 'ai-form-grid' },
        h('div', { class: 'field' }, h('label', { text: 'Leçon source' }), lessonPicker((v) => { state.lessonId = v; }, state.lessonId)),
        state.kind === 'map' ? h('div', { class: 'field' }, h('label', { text: 'Titre (optionnel)' }), h('input', { class: 'input', placeholder: 'Titre de la carte', oninput: (e) => { state.title = e.target.value; } })) : null,
        ['map', 'qcm', 'fiche', 'cards', 'pod', 'gloss', 'timeline', 'summary'].includes(state.kind)
          ? h('div', { class: 'field' }, h('label', { text: 'Documents (optionnels)' }), docPicker((id, on) => { state.docIds = on ? [...state.docIds, id] : state.docIds.filter((x) => x !== id); }, state.docIds)) : null,
        state.kind === 'qcm' ? h('div', { class: 'field' }, h('label', { text: 'Nombre de questions' }),
          h('select', { class: 'input', onchange: (e) => { state.count = +e.target.value; } }, ...[5, 10, 20, 50, 100, 250, 500].map((n) => h('option', { value: String(n), text: `${n} questions`, selected: n === state.count })))) : null,
        state.kind === 'map' ? h('div', { class: 'field' }, h('label', { text: 'Branches' }),
          h('select', { class: 'input', onchange: (e) => { state.branches = +e.target.value; } }, ...[4, 5, 6, 7, 8].map((n) => h('option', { value: String(n), text: `${n} branches`, selected: n === state.branches })))) : null,
        state.kind === 'map' ? h('div', { class: 'field' }, h('label', { text: 'Niveau de détail' }),
          h('select', { class: 'input', onchange: (e) => { state.detail = e.target.value; } }, ...[['essentiel', 'Essentiel'], ['standard', 'Standard'], ['detaille', 'Détaillé']].map(([v, t]) => h('option', { value: v, text: t, selected: v === state.detail })))) : null,
        state.kind === 'map' ? h('div', { class: 'field' }, h('label', { text: 'Disposition' }),
          h('select', { class: 'input', onchange: (e) => { state.layout = e.target.value; } }, ...Object.entries(LAYOUT_LIST).map(([k, v]) => h('option', { value: k, text: v.name, selected: k === state.layout })))) : null,
        state.kind === 'cards' ? h('div', { class: 'field' }, h('label', { text: 'Sens des cartes' }),
          h('select', { class: 'input', onchange: (e) => { state.fcDir = e.target.value; } }, ...FC_DIRS.map(([v, t]) => h('option', { value: v, text: t, selected: v === state.fcDir })))) : null,
        state.kind === 'fiche' ? h('div', { class: 'field' }, h('label', { text: 'Modèle' }),
          h('select', { class: 'input', onchange: (e) => { state.ficheType = e.target.value; } }, ...FICHE_TYPES.map((t) => h('option', { value: t.id, text: t.name, selected: t.id === state.ficheType })))) : null,
        state.kind === 'pod' ? h('div', { class: 'field' }, h('label', { text: 'Format' }),
          h('select', { class: 'input', onchange: (e) => { state.format = e.target.value; } }, ...PODCAST_FORMATS.map((f) => h('option', { value: f, text: f, selected: f === state.format })))) : null,
        state.kind === 'pod' ? h('div', { class: 'field' }, h('label', { text: 'Durée' }),
          h('select', { class: 'input', onchange: (e) => { state.minutes = +e.target.value; } }, ...[2, 5, 10, 15, 20].map((n) => h('option', { value: String(n), text: `${n} minutes`, selected: n === state.minutes })))) : null,
      ),
      h('div', { class: 'chips' },
        h('button', { class: 'btn pri', html: `${ico('sparkles')}<span>Générer</span>`, onclick: run }),
        h('a', { class: 'chip', href: '#/ia/import', html: `${ico('upload')}<span>Importer depuis NotebookLM</span>` })),
      h('p', { class: 'tiny muted', text: 'Génération déterministe : le contenu est assemblé à partir des définitions, formules, méthodes et documents réels. Aucun texte n’est inventé par un modèle dans cette étape.' }));
    return box;
  }

  async function run() {
    out.replaceChildren(h('div', { class: 'ai-progress' }, h('div', { class: 'ai-progress-h' }, h('b', { text: 'Génération en cours…' })), h('div', { class: 'bar' }, h('i', { style: { width: '35%' } }))));
    await new Promise((r) => setTimeout(r, 60));
    try {
      let result;
      const src = { lessonId: state.lessonId || null, docIds: state.docIds };
      if (!src.lessonId && !src.docIds.length && state.kind !== 'table') throw new Error('Choisis une leçon ou au moins un document.');
      switch (state.kind) {
        case 'map': result = genMindMap({ lessonId: state.lessonId || null, docIds: state.docIds, branchCount: state.branches, detail: state.detail, layout: state.layout, title: state.title || null }); break;
        case 'qcm': result = state.docIds.length && !state.lessonId ? genQuizFromDocs(state.docIds, { count: state.count }) : genQuizFromLesson(state.lessonId, { count: state.count }); break;
        case 'fiche': result = genFiche({ lessonId: state.lessonId || null, type: state.ficheType, docIds: state.docIds }); break;
        case 'cards': result = genFlashcards({ lessonId: state.lessonId || null, docIds: state.docIds, limit: 60, dir: state.fcDir }); break;
        case 'pod': result = genPodcast({ lessonId: state.lessonId || null, minutes: state.minutes, format: state.format, docIds: state.docIds }); break;
        case 'gloss': result = genGlossary({ lessonId: state.lessonId || null, docIds: state.docIds }); break;
        case 'timeline': result = genTimeline({ lessonId: state.lessonId || null, docIds: state.docIds }); break;
        case 'summary': result = genSummary({ lessonId: state.lessonId || null, docIds: state.docIds }); break;
        case 'table': {
          const a = await promptDialog({ title: 'Comparatif', label: 'Identifiant leçon A (ex. math-06)' });
          const b = await promptDialog({ title: 'Comparatif', label: 'Identifiant leçon B (ex. math-07)' });
          if (!a || !b) return;
          result = genComparison(a, b);
          break;
        }
        default: throw new Error('Type inconnu');
      }
      if (result && !result.title) {
        const lessonTitle = result.lessonId ? LESSON_MAP[result.lessonId]?.title : null;
        const docName = !lessonTitle && state.docIds.length === 1 ? (store.state.ai.documents || []).find((d) => d.id === state.docIds[0])?.name : null;
        result.title = [KIND_LABEL[state.kind] || 'Génération', lessonTitle || docName].filter(Boolean).join(' — ');
      }
      preview(result);
    } catch (e) {
      out.replaceChildren(resBlock());
      out.firstChild.appendChild(h('div', { class: 'ai-callout warn' }, h('span', { html: icon('alert') }), h('p', { text: e.message })));
      function resBlock() { return h('div', {}); }
    }
  }

  function preview(gen) {
    batchToken += 1;
    const box = h('div', { class: 'card ai-gen' });
    const head = h('div', { class: 'ai-gen-h' },
      h('div', { class: 'grow' }, h('b', { text: gen.title || `${gen.kind} généré` }), h('span', { class: 'tiny muted', text: `${new Date().toLocaleTimeString('fr-FR')} · ${gen.quality ? QUALITY[gen.quality] : 'généré'}${gen.lessonId ? ` · ${LESSON_MAP[gen.lessonId]?.title || ''}` : ''}` })),
      gen.quality ? qualityChip(gen.quality) : null);
    box.appendChild(head);

    const body = h('div', { class: 'ai-gen-body' });
    if (gen.kind === 'map' || gen.branches) {
      const host = h('div', { class: 'ai-map-prev' });
      try {
        const { svg } = buildSVG({ ...gen, center: gen.center || gen.title }, { layout: gen.layout || 'radial', interactive: false, mini: true });
        svg.setAttribute('style', 'position:static;display:block;width:100%;height:340px;max-height:340px');
        host.appendChild(svg);
      } catch (e) { host.appendChild(h('p', { class: 'tiny muted', text: `Aperçu indisponible : ${e.message}` })); }
      body.appendChild(host);
      body.appendChild(h('div', { class: 'chips' }, ...gen.branches.map((b) => h('span', { class: 'chip', text: `${b.name} (${b.children.length})` }))));
      if (gen.validation) body.appendChild(h('div', { class: `ai-callout ${gen.validation.ok ? 'ok' : 'warn'}` }, h('span', { html: icon(gen.validation.ok ? 'check-circle' : 'alert') }), h('p', { text: gen.validation.ok ? `Structure valide : ${gen.validation.nodes} nœuds, identifiants uniques, liens cohérents.` : `Problèmes détectés : ${gen.validation.errors.join(' ')}` })));
    } else if (gen.questions) {
      body.appendChild(h('div', { class: 'chips' },
        h('span', { class: 'chip on', text: `${gen.questions.length} questions` }),
        h('span', { class: 'chip', text: `${gen.stats?.autoVerified || 0} auto-vérifiées` }),
        h('span', { class: 'chip', text: `${gen.stats?.manual || 0} rédigées` }),
        gen.available ? h('span', { class: 'chip', text: `${gen.available} disponibles au total` }) : null));
      gen.questions.slice(0, 8).forEach((q, i) => {
        const opts = (q.options || []).map((o) => o.t ?? o);
        const right = (q.answer || []).map((k) => opts[k]).join(' / ');
        body.appendChild(h('div', { class: 'ai-q' },
          h('div', { class: 'ai-q-h' }, h('b', { text: `${i + 1}. ${q.prompt}` }), qualityChip(q.quality || 'a-revoir')),
          h('div', { class: 'chips' }, ...opts.map((o, k) => h('span', { class: `chip${(q.answer || []).includes(k) ? ' ok' : ''}`, text: o }))),
          h('div', { class: 'tiny muted', text: `Réponse : ${right} · ${q.explain || ''}` })));
      });
      if (gen.questions.length > 8) body.appendChild(h('p', { class: 'tiny muted', text: `… et ${gen.questions.length - 8} autres questions enregistrées.` }));
    } else if (gen.lines) {
      body.appendChild(h('div', { class: 'ai-pod' }, ...gen.lines.map((l) => h('div', { class: `ai-pod-line ${l.speaker === 'Élève' ? 'me' : ''}` },
        h('b', { text: l.speaker }), h('p', { text: l.text })))));
      body.appendChild(h('div', { class: 'chips' },
        h('button', { class: 'btn sm', html: `${ico('play')}<span>Lire le script</span>`, onclick: () => speak(gen.lines.map((l) => `${l.speaker} : ${l.text}`).join('. ')) }),
        h('button', { class: 'btn sm ghost', text: 'Arrêter', onclick: () => stopSpeaking() }),
        h('span', { class: 'chip', text: `≈ ${gen.estimatedMinutes} min · ${gen.words} mots` })));
      body.appendChild(h('p', { class: 'tiny muted', text: gen.note }));
      body.appendChild(h('div', { class: 'ai-callout warn' }, h('span', { html: icon('alert') }), h('p', { text: 'La lecture utilise les voix du navigateur : le rendu dépend des voix installées, et l’export MP3 n’est pas possible depuis Safari. L’audio reste dans l’app.' })));
    } else if (gen.sections) {
      gen.sections.forEach((s) => {
        body.appendChild(h('h4', { class: 'ai-bh', text: s.title || '' }));
        if (s.kind === 'definitions' || s.kind === 'errors') s.items.forEach((it) => body.appendChild(h('div', { class: 'ai-p', html: renderMarkdown(`**${it.t}** — ${it.d}`) })));
        else if (s.kind === 'steps') s.items.forEach((it, i) => body.appendChild(h('div', { class: 'ai-p', text: `${i + 1}. ${it}` })));
        else if (s.kind === 'formulas') s.items.forEach((it) => body.appendChild(renderBlock({ type: 'formula', tex: it })));
        else if (s.kind === 'cornell') {
          body.appendChild(h('div', { class: 'ai-cornell' },
            h('div', {}, h('b', { text: 'Indices' }), ...s.cues.map((c) => h('div', { class: 'tiny', text: c }))),
            h('div', {}, h('b', { text: 'Notes' }), ...s.notes.map((c) => h('div', { class: 'tiny', text: c })))));
          body.appendChild(h('div', { class: 'ai-p', html: renderMarkdown(s.summary) }));
        } else if (s.text) body.appendChild(h('div', { class: 'ai-p', html: renderMarkdown(s.text) }));
        else if (s.items) body.appendChild(h('div', { class: 'chips' }, ...s.items.map((i) => h('span', { class: 'chip', text: typeof i === 'string' ? i : i.t || '' }))));
      });
    } else if (gen.cards) {
      body.appendChild(h('div', { class: 'chips' }, h('span', { class: 'chip on', text: `${gen.cards.length} cartes` }), gen.duplicates ? h('span', { class: 'chip', text: `${gen.duplicates} doublon(s) écarté(s)` }) : null));
      if (gen.duplicates) {
        body.appendChild(h('div', { class: 'ai-callout' }, h('span', { html: icon('info') }), h('p', {
          text: `${gen.duplicates} carte(s) existent déjà dans le paquet : les notions des cours y sont importées d’office. Choisis le sens « Définition → terme » ou « Les deux sens » pour créer des cartes réellement nouvelles.`,
        })));
      }
      gen.cards.slice(0, 10).forEach((c) => body.appendChild(h('div', { class: 'ai-flash' }, h('b', { text: c.front }), h('p', { text: c.back }))));
    } else if (gen.entries) {
      body.appendChild(h('div', { class: 'ai-table-wrap' }, h('table', { class: 'ai-table' },
        h('thead', {}, h('tr', {}, h('th', { text: 'Terme' }), h('th', { text: 'Définition' }))),
        h('tbody', {}, ...gen.entries.map((e) => h('tr', {}, h('td', { text: e.term }), h('td', { text: e.def })))))));
    } else if (gen.events) {
      body.appendChild(h('div', { class: 'ai-timeline' }, ...gen.events.map((e) => h('div', { class: 'ai-tl' }, h('b', { text: String(e.year) }), h('span', { text: e.label })))));
    } else if (gen.rows) {
      body.appendChild(h('div', { class: 'ai-table-wrap' }, h('table', { class: 'ai-table' },
        h('thead', {}, h('tr', {}, h('th', { text: 'Critère' }), h('th', { text: gen.head[0] }), h('th', { text: gen.head[1] }))),
        h('tbody', {}, ...gen.rows.map((r) => h('tr', {}, h('td', { text: r[0] }), h('td', { text: r[1] }), h('td', { text: r[2] })))))));
    } else if (gen.text) {
      body.appendChild(h('div', { class: 'ai-p', html: renderMarkdown(gen.text) }));
    }
    box.appendChild(body);

    /* actions après génération */
    const actions = h('div', { class: 'chips ai-gen-actions' });
    actions.append(
      h('button', { class: 'btn sm pri', text: 'Enregistrer dans le Centre de générations', onclick: () => { saveGeneration(gen); toast('Génération enregistrée'); } }));
    if (gen.branches) {
      actions.append(
        h('button', { class: 'btn sm pri', text: 'Enregistrer dans la bibliothèque', onclick: () => { publishMapToLibrary(gen); toast('Carte ajoutée à la bibliothèque'); } }),
        h('button', { class: 'btn sm ghost', text: 'Ouvrir la carte', onclick: () => {
          publishMapToLibrary(gen);
          toast('Carte ajoutée à la bibliothèque');
          location.hash = '#/carte/' + gen.id;
        } }),
        h('button', { class: 'btn sm ghost', text: 'Exporter JSON', onclick: () => download(`${gen.title.replace(/[^\w-]+/g, '_')}.json`, JSON.stringify(gen, null, 2)) }),
        h('button', { class: 'btn sm ghost', text: 'SVG', onclick: () => exportMapSvg(gen) }),
        h('button', { class: 'btn sm ghost', text: 'PNG', onclick: () => exportMapPng(gen) }),
        h('button', { class: 'btn sm ghost', text: 'PDF / imprimer', onclick: () => printMap(gen) }),
        h('button', { class: 'btn sm ghost', text: 'En flashcards', onclick: () => { try { const pack = genFlashcardsFromMap(gen); preview(pack); toast(`${pack.cards.length} cartes prêtes`); } catch (e) { toast(e.message, 'err'); } } }),
        h('button', { class: 'btn sm ghost', text: 'En QCM', onclick: () => {
          try {
            const q = genQuizFromMap(gen, { count: 20 });
            q.title = `QCM — ${gen.title}`;
            q.map = gen;
            preview(q);
            toast(`${q.count} questions générées`);
          } catch (e) { toast(e.message, 'err'); }
        } }));
      box.insertBefore(mapEditor(gen), box.querySelector('.ai-gen-actions'));
    }
    if (gen.cards) {
      actions.append(h('button', { class: 'btn sm', text: 'Réviser ces cartes (SRS)', onclick: () => { const n = publishFlashcardsToSRS(gen, gen.lessonId); toast(`${n} cartes ajoutées au paquet`); } }));
    }
    if (gen.questions) {
      actions.append(
        h('button', { class: 'btn sm', text: 'Valider la qualité', onclick: () => { gen.quality = 'verifie-manuel'; saveGeneration(gen); toast('Marqué comme vérifié manuellement'); } }),
        h('button', { class: 'btn sm ghost', text: 'Imprimer / corrigé', onclick: () => printQcm(gen) }),
        h('button', { class: 'btn sm ghost', text: 'Exporter CSV', onclick: () => { download((gen.title || 'qcm').replace(/[^\w-]+/g, '_') + '.csv', qcmCsv(gen), 'text/csv'); toast('CSV exporté'); } }),
        h('button', { class: 'btn sm ghost', text: 'Exporter JSON', onclick: () => download((gen.title || 'qcm').replace(/[^\w-]+/g, '_') + '.json', JSON.stringify(gen, null, 2)) }));
    }
    if (gen.kind === 'fiche') {
      actions.append(h('button', { class: 'btn sm', text: 'Imprimer / PDF', onclick: () => printFiche(gen) }));
    }
    if (gen.entries || gen.events || gen.rows || gen.lines || gen.text || (gen.sections && gen.kind !== 'fiche')) {
      actions.append(h('button', { class: 'btn sm ghost', text: 'Imprimer / PDF', onclick: () => printGeneric(gen) }));
    }
    actions.append(h('button', { class: 'btn sm ghost', text: 'Regénérer', onclick: run }));
    box.appendChild(actions);
    if (gen.kind === 'qcm' && gen.questions) box.insertBefore(batchPanel(gen), body);
    out.replaceChildren(box);
  }

  /* ---------- QCM : exports, impression, génération par lots ---------- */
  function qcmCsv(gen) {
    const rows = [['n', 'question', 'option_1', 'option_2', 'option_3', 'option_4', 'reponses', 'explication', 'qualite']];
    gen.questions.forEach((q, i) => {
      const opts = (q.options || []).map((o) => o.t ?? o);
      const right = (q.answer || []).map((k) => String.fromCharCode(65 + k)).join(';');
      rows.push([String(i + 1), q.prompt, opts[0] || '', opts[1] || '', opts[2] || '', opts[3] || '', right, q.explain || '', q.quality || '']);
    });
    return rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  }

  function printQcm(gen) {
    const w = window.open('', '_blank');
    if (!w) { toast('Autorise les fenêtres surgissantes pour imprimer.', 'warn'); return; }
    const body = gen.questions.map((q, i) => {
      const opts = (q.options || []).map((o) => o.t ?? o);
      const right = (q.answer || []).map((k) => String.fromCharCode(65 + k)).join(', ');
      return '<li><p>' + esc(q.prompt) + '</p><ol type="A">' + opts.map((o) => '<li>' + esc(o) + '</li>').join('') + '</ol><p class="k">Réponse : ' + esc(right) + (q.explain ? ' — ' + esc(q.explain) : '') + '</p></li>';
    }).join('');
    w.document.write('<!doctype html><html lang="fr"><meta charset="utf-8"><title>' + esc(gen.title || 'QCM') + '</title>'
      + '<style>body{font-family:-apple-system,Segoe UI,sans-serif;max-width:760px;margin:32px auto;color:#1d1d1f;line-height:1.55}h1{font-size:22px;letter-spacing:-.02em}ol{padding-left:22px}li{margin:12px 0;break-inside:avoid}.k{color:#0a7d3f;font-size:12px}p{margin:2px 0}footer{color:#86868b;font-size:11px;margin-top:24px}</style>'
      + '<h1>' + esc(gen.title || 'QCM') + '</h1><ol>' + body + '</ol>'
      + '<footer>STUDYX — ' + gen.questions.length + ' questions · ' + new Date().toLocaleDateString('fr-FR') + ' · généré localement depuis les cours' + (gen.lessonId ? ' (' + esc(LESSON_MAP[gen.lessonId]?.title || gen.lessonId) + ')' : '') + '</footer>');
    w.document.close();
    setTimeout(() => w.print(), 320);
  }

  /** Génération par lots avec pause / reprise. Chaque lot retire de nouvelles questions dans la banque réelle. */
  function batchPanel(gen) {
    const myToken = ++batchToken;
    const fromMap = Boolean(gen.map && gen.map.branches);
    const can = gen.kind === 'qcm' && Boolean(gen.lessonId || fromMap);
    const log = h('div', { class: 'ai-batch-log' });
    const stat = (label) => { const d = h('div', {}, h('i', { text: label }), h('b', { text: '0' })); return d; };
    const sDone = stat('produites'), sTarget = stat('objectif'), sDup = stat('doublons'), sTime = stat('temps');
    const bar = h('div', { class: 'bar' }, h('i', { style: { width: '0%' } }));
    const key = (q) => (q.prompt || '').toLowerCase().replace(/\s+/g, ' ').slice(0, 120);
    const seen = new Set((gen.questions || []).map(key));
    const startCount = seen.size;
    const state = { paused: false, stopped: false, running: false, dup: 0, t0: Date.now() };
    let target = 100;
    const setStat = (el, v) => { el.querySelector('b').textContent = String(v); };
    const setDone = () => {
      setStat(sDone, seen.size - startCount);
      setStat(sTarget, target);
      setStat(sDup, state.dup);
      setStat(sTime, Math.round((Date.now() - state.t0) / 100) / 10 + ' s');
      const pct = Math.min(100, Math.round(((seen.size - startCount) / target) * 100));
      bar.querySelector('i').style.width = pct + '%';
    };
    const entry = (txt, ok) => {
      log.insertBefore(h('div', {}, h('b', { text: ok ? '✓' : '•' }), h('span', { text: txt })), log.firstChild);
      while (log.children.length > 40) log.lastChild.remove();
    };

    const btnRun = h('button', { class: 'btn sm pri', text: 'Démarrer par lots de 10' });
    const btnPause = h('button', { class: 'btn sm ghost', text: 'Pause', disabled: true });
    const btnStop = h('button', { class: 'btn sm ghost', text: 'Arrêter', disabled: true });

    const tick = () => {
      if (myToken !== batchToken) return;
      if (state.stopped || state.paused) return;
      if (seen.size - startCount >= target) { finish('Objectif atteint'); return; }
      let batch;
      try {
        batch = fromMap
          ? genQuizFromMap(gen.map, { count: 10, seed: Date.now() + Math.random() * 1e6 })
          : genQuizFromLesson(gen.lessonId, { count: 10, seed: Date.now() + Math.random() * 1e6 });
      } catch (e) { finish(e.message); return; }
      if (!state.tuned && batch.available) {
        state.tuned = true;
        target = Math.max(10, Math.min(100, batch.available));
        setDone();
      }
      let added = 0;
      (batch.questions || []).forEach((q) => {
        const k = key(q);
        if (seen.has(k)) { state.dup += 1; return; }
        seen.add(k); gen.questions.push(q); added += 1;
      });
      gen.count = gen.questions.length;
      entry('lot de ' + added + ' question(s) ajouté(s)' + (added < 10 ? ' — banque presque épuisée' : ''), added > 0);
      saveGeneration(gen);
      setDone();
      if (!added) {
        finish(fromMap
          ? 'toutes les notions de cette carte sont déjà utilisées'
          : 'plus aucune question inédite dans la banque de la leçon');
        return;
      }
      setTimeout(tick, 220);
    };

    const finish = (why) => {
      if (myToken !== batchToken) return;
      state.running = false; state.stopped = true;
      btnRun.disabled = true; btnPause.disabled = true; btnStop.disabled = true;
      btnPause.textContent = 'Pause';
      const added = seen.size - startCount;
      entry('terminé — ' + why + ' (' + added + ' question(s) ajoutée(s))', true);
      toast(why);
      if (added > 0 && !showBtn.isConnected) {
        showBtn.onclick = () => preview(gen);
        box.appendChild(showBtn);
      }
      setDone();
    };

    if (!can) btnRun.disabled = true;
    btnRun.onclick = () => {
      if (myToken !== batchToken) return;
      state.running = true; state.paused = false; state.stopped = false; state.t0 = Date.now();
      btnRun.disabled = true; btnPause.disabled = false; btnStop.disabled = false;
      entry('démarrage', true); setDone(); tick();
    };
    btnPause.onclick = () => {
      state.paused = !state.paused;
      btnPause.textContent = state.paused ? 'Reprendre' : 'Pause';
      entry(state.paused ? 'pause demandée (le lot en cours se termine)' : 'reprise', true);
      if (!state.paused) tick();
    };
    btnStop.onclick = () => { state.paused = false; finish('arrêt demandé'); };

    const showBtn = h('button', { class: 'btn sm', text: 'Voir la liste mise à jour' });
    const box = h('div', { class: 'ai-batch' },
      h('div', { class: 'ai-batch-h' },
        h('div', {}, h('b', { text: 'Génération par lots' }), h('span', { class: 'tiny muted', text: ' — s’arrête quand la banque est épuisée, aucune question inventée' })),
        h('div', { class: 'chips' }, btnRun, btnPause, btnStop)),
      bar,
      h('div', { class: 'ai-batch-stats' }, sDone, sTarget, sDup, sTime),
      log,
      can ? null : h('p', { class: 'tiny muted', text: 'Disponible pour les QCM issus d’une leçon ou d’une carte.' }));
    setDone();
    return box;
  }

  /* ---------- édition de carte ---------- */
  function mapEditor(gen) {
    const wrap = h('div', { class: 'ai-branch-list' });
    const redraw = () => {
      if ((store.state.customMaps || []).some((m) => m.id === gen.id)) publishMapToLibrary(gen);
      preview(gen);
    };

    const layoutRow = h('div', { class: 'ai-set-row', style: { borderBottom: '0' } },
      h('div', {}, h('b', { text: 'Disposition' }), h('span', { class: 'tiny muted', text: 'Sept présentations disponibles, aperçu immédiat' })),
      h('select', { class: 'input sm', onchange: (e) => { gen.layout = e.target.value; redraw(); } },
        ...Object.entries(LAYOUT_LIST).map(([k, v]) => h('option', { value: k, text: v.name, selected: k === (gen.layout || 'radial') }))));
    wrap.appendChild(layoutRow);

    gen.branches.forEach((b) => {
      const row = h('div', { class: 'ai-branch' });
      row.appendChild(h('div', { class: 'grow' },
        h('b', { text: b.name }),
        h('span', { text: ' · ' + b.children.length + ' notion(s)' })));

      row.appendChild(h('button', {
        class: 'icon-btn sm', title: 'Renommer / redéfinir', html: ico('pencil'),
        onclick: async () => {
          const name = await promptDialog({ title: 'Branche', label: 'Intitulé', value: b.name });
          if (name == null) return;
          const def = await promptDialog({ title: 'Branche', label: 'Définition', value: b.def || '', multiline: true });
          mapEdit(gen, b.id, { name, def: def || '' });
          redraw();
          toast('Branche mise à jour');
        },
      }));

      row.appendChild(h('button', {
        class: 'icon-btn sm', title: 'Régénérer cette branche', html: ico('rotate-cw'),
        onclick: () => {
          try { mapRegenerateBranch(gen, b.id); redraw(); toast('Branche régénérée depuis le cours'); }
          catch (e) { toast(e.message, 'err'); }
        },
      }));

      row.appendChild(h('button', {
        class: 'icon-btn sm', title: 'Ajouter une notion', html: ico('plus'),
        onclick: async () => {
          const t = await promptDialog({ title: 'Nouvelle notion', label: 'Notion', placeholder: 'ex. Théorème de Pythagore' });
          if (!t) return;
          const d = await promptDialog({ title: 'Nouvelle notion', label: 'Définition / contenu', multiline: true });
          if (!d) return;
          try { mapAddNotion(gen, b.id, { t, d }); redraw(); }
          catch (e) { toast(e.message, 'err'); }
        },
      }));

      row.appendChild(h('button', {
        class: 'icon-btn sm', title: 'Supprimer la branche', html: ico('trash'),
        onclick: async () => {
          const ok = await confirmDialog({ title: 'Supprimer', message: 'Supprimer la branche « ' + b.name + ' » ?', ok: 'Supprimer', danger: true });
          if (!ok) return;
          mapRemoveBranch(gen, b.id);
          redraw();
        },
      }));

      wrap.appendChild(row);
    });

    const addBranch = h('div', { class: 'chips', style: { marginTop: '4px' } },
      h('button', {
        class: 'btn sm ghost', html: ico('plus') + '<span>Ajouter une branche</span>',
        onclick: async () => {
          const n = await promptDialog({ title: 'Nouvelle branche', label: 'Intitulé' });
          if (!n) return;
          mapAddBranch(gen, n);
          redraw();
        },
      }));
    wrap.appendChild(addBranch);

    gen.branches.forEach((b) => {
      const det = h('details', { class: 'ai-branch-details' }, h('summary', { text: 'Notions de « ' + b.name + ' »' }));
      b.children.forEach((c) => {
        const line = h('div', { class: 'ai-branch' });
        line.appendChild(h('div', { class: 'grow' },
          h('b', { text: c.t || '—' }),
          h('span', { text: ' ' + (c.d || '').slice(0, 90) + ((c.d || '').length > 90 ? '…' : '') })));
        line.appendChild(h('button', {
          class: 'icon-btn sm', html: ico('trash'), title: 'Retirer',
          onclick: () => { mapRemoveNotion(gen, b.id, c.id); redraw(); },
        }));
        det.appendChild(line);
      });
      wrap.appendChild(det);
    });

    return wrap;
  }

  function mapSvg(gen) {
    const { svg } = buildSVG({ ...gen, center: gen.center || gen.title }, { layout: gen.layout || 'radial', interactive: false, mini: false });
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const box = svg.getBBox?.();
    if (box && box.width) {
      svg.setAttribute('width', String(Math.ceil(box.width)));
      svg.setAttribute('height', String(Math.ceil(box.height)));
    }
    return svg;
  }

  function exportMapSvg(gen) {
    const svg = mapSvg(gen);
    const data = new XMLSerializer().serializeToString(svg);
    download(`${gen.title.replace(/[^\w-]+/g, '_')}.svg`, data, 'image/svg+xml');
    toast('SVG exporté');
  }

  async function exportMapPng(gen) {
    try {
      const svg = mapSvg(gen);
      const data = new XMLSerializer().serializeToString(svg);
      const img = new Image();
      const url = URL.createObjectURL(new Blob([data], { type: 'image/svg+xml;charset=utf-8' }));
      await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('rendu SVG impossible')); img.src = url; });
      const w = img.width || 1200, hgt = img.height || 800;
      const canvas = document.createElement('canvas');
      canvas.width = w * 2; canvas.height = hgt * 2;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--card') || '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${gen.title.replace(/[^\w-]+/g, '_')}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        toast('PNG exporté (×2)');
      }, 'image/png');
    } catch (e) { toast(`Export PNG impossible : ${e.message}`, 'err'); }
  }

  function printMap(gen) {
    const svg = new XMLSerializer().serializeToString(mapSvg(gen));
    const w = window.open('', '_blank');
    if (!w) { toast('Autorise les fenêtres surgissantes pour imprimer.', 'warn'); return; }
    w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>${esc(gen.title)}</title>
      <style>body{font-family:-apple-system,Segoe UI,sans-serif;margin:24px;color:#1d1d1f}h1{font-size:20px;letter-spacing:-.02em}svg{max-width:100%;height:auto}</style>
      <h1>${esc(gen.title)}</h1>${svg}<p style="color:#86868b;font-size:11px">STUDYX — ${new Date().toLocaleDateString('fr-FR')}</p>`);
    w.document.close();
    setTimeout(() => w.print(), 350);
  }

  function printFiche(gen) {
    const w = window.open('', '_blank');
    if (!w) { toast('Autorise les fenêtres surgissantes pour imprimer.', 'warn'); return; }
    w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>${esc(gen.title)}</title>
    <style>body{font-family:-apple-system,Segoe UI,sans-serif;max-width:760px;margin:32px auto;color:#1d1d1f;line-height:1.6}h1{font-size:22px}h2{font-size:16px;margin:20px 0 6px}li{margin:4px 0}.m{font-family:ui-monospace,monospace;background:#f5f5f7;padding:8px 10px;border-radius:8px}</style>
    <h1>${esc(gen.title)}</h1><div>${(gen.sections || []).map((s) => `<h2>${esc(s.title || '')}</h2>${s.text ? `<p>${esc(s.text)}</p>` : ''}${(s.items || []).map((i) => `<li>${esc(typeof i === 'string' ? i : `${i.t} — ${i.d}`)}</li>`).join('')}`).join('')}</div>
    <p style="color:#86868b;font-size:11px;margin-top:24px">Généré par STUDYX — ${new Date().toLocaleString('fr-FR')}</p>`);
    w.document.close();
    setTimeout(() => w.print(), 300);
  }

  /** Impression générique pour glossaire, frise, comparatif, résumé et podcasts (script). */
  function printGeneric(gen) {
    const w = window.open('', '_blank');
    if (!w) { toast('Autorise les fenêtres surgissantes pour imprimer.', 'warn'); return; }
    const head = '<h1>' + esc(gen.title || gen.kind) + '</h1>';
    let body = '';
    if (gen.entries) body = '<table><tr><th>Terme</th><th>Définition</th></tr>' + gen.entries.map((e) => '<tr><td>' + esc(e.term) + '</td><td>' + esc(e.def) + '</td></tr>').join('') + '</table>';
    else if (gen.events) body = '<ul class="tl">' + gen.events.map((e) => '<li><b>' + esc(String(e.year)) + '</b> ' + esc(e.label) + '</li>').join('') + '</ul>';
    else if (gen.rows) body = '<table><tr><th>Critère</th><th>' + esc(gen.head[0]) + '</th><th>' + esc(gen.head[1]) + '</th></tr>' + gen.rows.map((r) => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>').join('') + '</table>';
    else if (gen.lines) body = gen.lines.map((l) => '<p><b>' + esc(l.speaker) + '</b> — ' + esc(l.text) + '</p>').join('');
    else if (gen.sections) body = gen.sections.map((s) => '<h2>' + esc(s.title || '') + '</h2>' + (s.text ? '<p>' + esc(s.text) + '</p>' : '') + '<ul>' + (s.items || []).map((i) => '<li>' + esc(typeof i === 'string' ? i : (i.t || '') + ' — ' + (i.d || '')) + '</li>').join('') + '</ul>').join('');
    else body = '<p>' + esc(gen.text || '') + '</p>';
    w.document.write('<!doctype html><html lang="fr"><meta charset="utf-8"><title>' + esc(gen.title || gen.kind) + '</title>'
      + '<style>body{font-family:-apple-system,Segoe UI,sans-serif;max-width:780px;margin:32px auto;color:#1d1d1f;line-height:1.6}'
      + 'h1{font-size:22px;letter-spacing:-.02em}h2{font-size:15px;margin:18px 0 6px;color:#6e6e73}'
      + 'table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:6px 8px;border-bottom:.5px solid #e5e5ea}'
      + 'ul.tl{list-style:none;padding:0}ul.tl li{padding:5px 0;border-bottom:.5px solid #e5e5ea}'
      + 'footer{color:#86868b;font-size:11px;margin-top:24px}</style>'
      + head + body + '<footer>STUDYX — généré localement le ' + new Date().toLocaleString('fr-FR') + '</footer>');
    w.document.close();
    setTimeout(() => w.print(), 320);
  }

  function render() {
    root.replaceChildren(
      pageHeader({ title: 'STUDIO', iconName: 'shapes', subtitle: 'Génère cartes, QCM, fiches, flashcards, podcasts et synthèses à partir de tes cours et documents.' }),
      aiNav('studio'),
      h('div', { class: 'ai-studio' }, h('div', { class: 'card ai-card' }, controls()), out));
  }
  render();
  return root;
}

/* ================================================================== */
/*  CENTRE DE GÉNÉRATIONS                                              */
/* ================================================================== */
export function aiGenerationsView() {
  const kinds = ['tous', 'carte', 'qcm', 'fiche', 'flashcards', 'podcast', 'glossaire', 'frise', 'tableau', 'resume'];
  let filter = 'tous';
  let q = '';
  const root = h('div', { class: 'view' });
  root.dataset.title = 'Générations';
  const grid = h('div', { class: 'ai-gens' });

  function draw() {
    let list = store.state.ai.generations || [];
    if (filter !== 'tous') list = list.filter((g) => g.kind === filter);
    if (q) list = list.filter((g) => (g.title || '').toLowerCase().includes(q));
    if (!list.length) { grid.replaceChildren(emptyState({ icon: 'layers', title: 'Aucune génération', text: 'Crée une carte, un QCM ou une fiche dans STUDIO : tout sera conservé ici.' })); return; }
    grid.replaceChildren(...list.map((g) => h('div', { class: 'card ai-gen-card' },
      h('div', { class: 'ai-gen-h' },
        h('div', { class: 'grow' }, h('b', { text: g.title || g.kind }), h('span', { class: 'tiny muted', text: `${g.kind} · ${timeAgo(g.savedAt || g.createdAt)}${g.lessonId ? ` · ${subShort(LESSON_MAP[g.lessonId]?.sub || '')}` : ''}` })),
        qualityChip(g.status || g.quality)),
      h('div', { class: 'chips' },
        h('button', { class: 'btn sm', text: 'Ouvrir', onclick: () => showGen(g) }),
        h('button', { class: 'btn sm ghost', text: 'Favori', onclick: () => { g.favorite = !g.favorite; store.save(); draw(); } }),
        h('select', { class: 'input sm', style: { width: 'auto' }, onchange: (e) => { setGenerationStatus(g.id, e.target.value); draw(); } },
          ...Object.entries(QUALITY).map(([k, v]) => h('option', { value: k, text: v, selected: (g.status || g.quality) === k }))),
        h('button', { class: 'btn sm ghost danger', text: 'Supprimer', onclick: async () => { if (await confirmDialog({ title: 'Supprimer', message: 'Supprimer cette génération ?', ok: 'Supprimer', danger: true })) { deleteGeneration(g.id); draw(); } } })))));
  }

  function showGen(g) {
    modal({ title: g.title || g.kind, wide: true, body: h('div', {},
      h('pre', { class: 'ai-json', text: JSON.stringify(g, null, 2).slice(0, 12000) })) });
  }

  root.append(
    pageHeader({ title: 'Centre de générations', iconName: 'layers', subtitle: 'Tout ce que STUDYX a produit, avec son statut de validation réel.' }),
    aiNav('generations'),
    h('div', { class: 'card ai-card' },
      h('div', { class: 'chips' },
        h('input', { class: 'input sm', placeholder: 'Rechercher…', oninput: (e) => { q = e.target.value.toLowerCase(); draw(); } }),
        ...kinds.map((k) => h('button', { class: `chip${filter === k ? ' on' : ''}`, text: k, onclick: (e) => { filter = k; [...e.currentTarget.parentNode.querySelectorAll('.chip')].forEach((c) => c.classList.remove('on')); e.currentTarget.classList.add('on'); draw(); } })))),
    grid);
  draw();
  return root;
}

/* ================================================================== */
/*  NOTEBOOKS (3 colonnes)                                             */
/* ================================================================== */
export function aiNotebooksView() {
  const root = h('div', { class: 'view' });
  root.dataset.title = 'Notebooks';
  const list = store.state.ai.notebooks || [];
  const shell = h('div', { class: 'nb-shell' });

  function createNotebook() {
    const nb = { id: `nb${Date.now()}`, title: 'Nouveau notebook', subject: null, sources: [], notes: [], conversation: [], createdAt: Date.now() };
    store.state.ai.notebooks.unshift(nb);
    store.save();
    open(nb.id);
  }

  function open(id) {
    const nb = (store.state.ai.notebooks || []).find((n) => n.id === id);
    if (!nb) { shell.replaceChildren(emptyState({ icon: 'notebook', title: 'Notebook introuvable' })); return; }
    const sourcesEl = h('div', { class: 'nb-col nb-src' });
    const chatEl = h('div', { class: 'nb-col nb-chat' });
    const studioEl = h('div', { class: 'nb-col nb-studio' });

    const docs = store.state.ai.documents || [];
    sourcesEl.append(
      h('div', { class: 'nb-head' }, h('b', { text: 'Sources' }), h('button', { class: 'icon-btn sm', html: ico('plus'), title: 'Ajouter', onclick: () => { modal({ title: 'Ajouter des sources', body: h('div', { class: 'list' }, ...(docs.length ? docs.map((d) => h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: nb.sources.includes(d.id), onchange: (e) => { nb.sources = e.target.checked ? [...new Set([...nb.sources, d.id])] : nb.sources.filter((x) => x !== d.id); store.save(); open(id); } }), h('div', { class: 'grow' }, h('div', { class: 't', text: d.name }), h('div', { class: 's', text: `${d.chunks.length} passages` })))) : [h('p', { class: 'tiny muted', text: 'Aucun document importé.' })])), footer: h('a', { class: 'btn sm', href: '#/ia/documents', text: 'Importer un document' }) }); } })),
      h('div', { class: 'nb-list' }, ...(nb.sources.length ? nb.sources.map((sid) => {
        const d = docs.find((x) => x.id === sid);
        return h('label', { class: 'nb-src-item' }, h('input', { type: 'checkbox', checked: true, onchange: () => { nb.sources = nb.sources.filter((x) => x !== sid); store.save(); open(id); } }), h('div', { class: 'grow' }, h('b', { text: d?.name || sid }), h('span', { class: 'tiny muted', text: `${d?.chunks.length || 0} passages` })));
      }) : [h('p', { class: 'tiny muted', text: 'Sélectionne des documents pour les interroger.' })])));

    {
      const input = h('textarea', { class: 'input', rows: 2, placeholder: 'Poser une question sur ces sources…' });
      const log = h('div', { class: 'nb-log' });
      chatEl.append(
        h('div', { class: 'nb-head' }, h('b', { text: 'Conversation' }), h('span', { class: 'tiny muted', text: `Citation obligatoire` })),
        log,
        h('div', { class: 'nb-input' }, input, h('button', {
          class: 'ai-send', html: ico('arrow-up-right'), onclick: async () => {
            const q = input.value.trim(); if (!q) return; input.value = '';
            log.appendChild(h('div', { class: 'ai-msg me' }, h('div', { class: 'ai-bubble', text: q })));
            const out = h('div', { class: 'ai-msg bot' }, h('div', { class: 'ai-body', text: 'Recherche dans les sources…' }));
            log.appendChild(out);
            const { ask } = await import('../ai/index.js');
            try {
              const res = await ask({ text: q, mode: 'documents', docIds: nb.sources, sub: nb.subject });
              out.replaceChildren(h('div', { class: 'ai-body' }));
              if (res.text) out.firstChild.innerHTML = renderMarkdown(res.text);
              (res.blocks || []).forEach((b) => { const el = renderBlock(b); if (el) out.firstChild.appendChild(el); });
              if (res.citations?.length) out.appendChild(h('div', { class: 'chips' }, ...res.citations.map((c) => h('span', { class: 'chip', text: `[${c.n}] ${c.title.slice(0, 30)}${c.page ? ` p.${c.page}` : ''}` }))));
              if (!res.citations?.length) out.appendChild(h('div', { class: 'ai-callout warn' }, h('span', { html: ico('alert') }), h('p', { text: 'Aucune source ne couvre cette question : STUDYX ne répond pas à sa place.' })));
              nb.conversation.push({ q, a: res.text || '', citations: res.citations || [] });
              store.save();
            } catch (e) { out.textContent = `Erreur : ${e.message}`; }
          },
        })));
    }

    const genBtn = (label, ic, fn) => h('button', { class: 'nb-studio-btn', html: `${icon(ic)}<span>${label}</span>`, onclick: async () => {
      try {
        const gen = await fn();
        nb.notes.unshift({ id: `n${Date.now()}`, title: label, text: JSON.stringify(gen, null, 2).slice(0, 8000), createdAt: Date.now(), kind: gen.kind });
        store.save(); open(id);
        toast(`${label} généré`);
      } catch (e) { toast(e.message, 'err'); }
    } });

    studioEl.append(
      h('div', { class: 'nb-head' }, h('b', { text: 'Studio' })),
      h('div', { class: 'nb-studio-grid' },
        genBtn('Résumé', 'file-text', async () => genSummary({ docIds: nb.sources, lessonId: nb.lessonId })),
        genBtn('Guide de révision', 'bookmark', async () => genFiche({ docIds: nb.sources, lessonId: nb.lessonId, type: 'complete' })),
        genBtn('Carte mentale', 'mindmap', async () => genMindMap({ docIds: nb.sources, lessonId: nb.lessonId })),
        genBtn('QCM', 'check-circle', async () => genQuizFromDocs(nb.sources, { count: 20 })),
        genBtn('Flashcards', 'cards', async () => genFlashcards({ docIds: nb.sources, lessonId: nb.lessonId })),
        genBtn('Glossaire', 'dictionary', async () => genGlossary({ docIds: nb.sources, lessonId: nb.lessonId })),
        genBtn('Frise', 'history', async () => genTimeline({ docIds: nb.sources, lessonId: nb.lessonId })),
        genBtn('Podcast', 'headphones', async () => genPodcast({ docIds: nb.sources, lessonId: nb.lessonId, minutes: 5 }))),
      h('div', { class: 'nb-head', style: { marginTop: '14px' } }, h('b', { text: 'Notes générées' })),
      h('div', { class: 'nb-notes' }, ...(nb.notes.length ? nb.notes.map((n) => h('div', { class: 'nb-note' },
        h('b', { text: n.title }), h('span', { class: 'tiny muted', text: timeAgo(n.createdAt) }),
        h('button', { class: 'btn sm ghost', text: 'Voir', onclick: () => modal({ title: n.title, wide: true, body: h('pre', { class: 'ai-json', text: n.text }) }) }),
        h('button', { class: 'icon-btn sm', html: ico('trash'), onclick: () => { nb.notes = nb.notes.filter((x) => x.id !== n.id); store.save(); open(id); } }))) : [h('p', { class: 'tiny muted', text: 'Rien pour l’instant.' })])));

    shell.replaceChildren(
      h('div', { class: 'nb-bar' },
        h('button', { class: 'icon-btn', html: ico('chevron-left'), title: 'Retour', onclick: () => { shell.replaceChildren(); renderList(); } }),
        h('b', { text: nb.title }),
        h('span', { class: 'pill', text: `${nb.sources.length} source(s)` }),
        h('div', { class: 'grow' }),
        h('button', { class: 'icon-btn', html: ico('panel-left'), title: 'Sources', onclick: () => shell.classList.toggle('show-src') }),
        h('button', { class: 'icon-btn', html: ico('sliders'), title: 'Studio', onclick: () => shell.classList.toggle('show-studio') })),
      h('div', { class: 'nb-cols' }, sourcesEl, chatEl, studioEl));
  }

  function renderList() {
    shell.className = 'nb-list-page';
    shell.replaceChildren(
      h('div', { class: 'sec-h' }, h('h2', { text: 'Mes notebooks' }), h('button', { class: 'btn pri sm', html: `${ico('plus')}<span>Nouveau notebook</span>`, onclick: createNotebook })),
      list.length ? h('div', { class: 'grid-auto' }, ...list.map((n) => h('div', { class: 'card hover', style: { cursor: 'pointer' }, onclick: () => open(n.id) },
        h('b', { text: n.title }), h('div', { class: 'tiny muted', text: `${n.sources.length} source(s) · ${n.notes.length} génération(s)` }),
        h('div', { class: 'ai-p', text: (n.notes[0]?.title || 'Ouvrir pour interroger les sources') })))) : emptyState({ icon: 'notebook', title: 'Aucun notebook', text: 'Un notebook regroupe des sources (PDF, cours) et tout ce que tu en tires : résumé, carte, QCM, podcast.' }));
    shell.appendChild(h('div', {}));
  }

  root.append(
    pageHeader({ title: 'Notebooks', iconName: 'notebook', subtitle: 'Sources à gauche, conversation avec citations au centre, studio à droite. En portrait, les panneaux se replient.' }),
    aiNav('notebooks'),
    shell);
  renderList();
  return root;
}

/* ================================================================== */
/*  IMPORT STUDIO (NotebookLM)                                         */
/* ================================================================== */
export function aiImportView() {
  const root = h('div', { class: 'view' });
  root.dataset.title = 'Import STUDIO';
  const form = { subject: 'math', lessonId: '', type: 'qcm', quantity: 10, level: 'Seconde générale', format: 'qcm', language: 'français' };
  const promptBox = h('pre', { class: 'ai-json', style: { whiteSpace: 'pre-wrap' } });
  const paste = h('textarea', { class: 'input', rows: 8, placeholder: 'Colle ici le résultat produit par NotebookLM (JSON, CSV ou Markdown)…' });
  const preview = h('div', { class: 'ai-import-preview' });
  let parsed = null;
  let repaired = '';

  const refreshPrompt = () => {
    promptBox.textContent = buildPrompt({
      subject: form.subject, lessonId: form.lessonId || null,
      docs: (store.state.ai.documents || []).slice(0, 6),
      type: form.type, quantity: form.quantity, level: form.level, format: form.format, language: form.language,
    });
  };

  const analyze = () => {
    try {
      parsed = parseImported(paste.value, form.format === 'audio' ? 'auto' : form.format);
      const items = parsed.kind === 'qcm' ? validateImported(parsed.items, { lessonId: form.lessonId }) : parsed.items;
      preview.replaceChildren(h('div', { class: 'card ai-card' },
        h('div', { class: 'card-h' }, h('span', { class: 't', text: `Détection : ${parsed.kind} — ${items.length} élément(s)` })),
        parsed.kind === 'qcm' ? h('div', { class: 'ai-table-wrap' }, h('table', { class: 'ai-table' },
          h('thead', {}, h('tr', {}, h('th', { text: '#' }), h('th', { text: 'Énoncé' }), h('th', { text: 'Réponse' }), h('th', { text: 'Statut' }))),
          h('tbody', {}, ...items.slice(0, 30).map((q, i) => h('tr', { class: q.ok ? '' : 'bad' },
            h('td', { text: String(i + 1) }),
            h('td', { text: q.prompt.slice(0, 110) }),
            h('td', { text: (q.answer || []).join(', ') }),
            h('td', { text: q.issues?.length ? q.issues.join(' · ') : 'valide' }))))))
          : h('div', { class: 'ai-quote', text: JSON.stringify(items[0] || {}, null, 2).slice(0, 1200) }),
        h('div', { class: 'chips' },
          parsed.kind === 'qcm' ? h('button', {
            class: 'btn pri sm', text: `Importer ${items.filter((q) => q.ok).length} question(s) valides`,
            onclick: () => {
              if (!form.lessonId) { toast('Choisis la leçon de destination.', 'err'); return; }
              const toAdd = items.filter((q) => q.ok).map((q) => ({
                prompt: q.prompt, options: q.options.map((t) => ({ t })), answer: q.options.map((o, i) => (q.answer.includes(o) ? i : -1)).filter((i) => i >= 0),
                explain: q.explain, diff: q.diff, imported: true,
              }));
              const n = addImportedQuestions(form.lessonId, toAdd);
              store.state.ai.importedBank ||= {};
              store.state.ai.importedBank[form.lessonId] = [...(store.state.ai.importedBank[form.lessonId] || []), ...toAdd];
              store.save();
              toast(`${n} question(s) ajoutée(s) à la banque de la leçon`);
            },
          }) : null,
          h('button', { class: 'btn sm ghost', text: 'Copier le rapport', onclick: async () => { await navigator.clipboard?.writeText(preview.textContent); toast('Copié'); } })),
        items.some((q) => q.issues?.length) ? h('div', { class: 'ai-callout warn' }, h('span', { html: ico('alert') }), h('p', { text: 'Les lignes signalées ne seront pas importées : corrige-les dans ton JSON puis relance l’analyse. STUDYX ne devine pas une réponse manquante.' })) : null));
    } catch (e) {
      preview.replaceChildren(h('div', { class: 'card ai-card' },
        h('div', { class: 'ai-callout warn' }, h('span', { html: ico('alert') }), h('p', { text: e.message })),
        h('div', { class: 'field' }, h('label', { text: 'Réparation manuelle du JSON' }),
          h('textarea', { class: 'input', rows: 8, value: paste.value, oninput: (ev) => { repaired = ev.target.value; } }),
          h('button', { class: 'btn sm', text: 'Réessayer', onclick: () => { paste.value = repaired || paste.value; analyze(); } }))));
    }
  };

  root.append(
    pageHeader({ title: 'Import STUDIO', iconName: 'upload', subtitle: 'STUDYX n’appelle aucune API NotebookLM : il prépare la demande, tu récupères le résultat, tu l’importes et STUDYX le valide.' }),
    aiNav('studio'),
    h('div', { class: 'ai-page-grid' },
      h('div', { class: 'card ai-card' },
        h('div', { class: 'card-h' }, h('span', { class: 't', text: '1. Demande à copier' })),
        h('div', { class: 'ai-form-grid' },
          h('div', { class: 'field' }, h('label', { text: 'Matière' }), h('select', { class: 'input', onchange: (e) => { form.subject = e.target.value; refreshPrompt(); } }, ...SUBJECTS.map((s) => h('option', { value: s.id, text: s.name, selected: s.id === form.subject })))),
          h('div', { class: 'field' }, h('label', { text: 'Leçon' }), lessonPicker((v) => { form.lessonId = v; refreshPrompt(); }, form.lessonId)),
          h('div', { class: 'field' }, h('label', { text: 'Type de contenu' }), h('select', { class: 'input', onchange: (e) => { form.type = e.target.value; refreshPrompt(); } }, ...OUTPUT_FORMATS.map((o) => h('option', { value: o.id, text: o.name })))),
          h('div', { class: 'field' }, h('label', { text: 'Quantité' }), h('select', { class: 'input', onchange: (e) => { form.quantity = +e.target.value; refreshPrompt(); } }, ...[5, 10, 20, 50].map((n) => h('option', { value: String(n), text: String(n) })))),
          h('div', { class: 'field' }, h('label', { text: 'Format de sortie' }), h('select', { class: 'input', onchange: (e) => { form.format = e.target.value; refreshPrompt(); } }, ...OUTPUT_FORMATS.map((o) => h('option', { value: o.id, text: `${o.name} — ${o.hint}` }))))),
        promptBox,
        h('div', { class: 'chips' },
          h('button', { class: 'btn sm pri', text: 'Copier le prompt', onclick: async () => { await navigator.clipboard?.writeText(promptBox.textContent); toast('Prompt copié'); } }),
          h('a', { class: 'btn sm ghost', href: 'https://notebooklm.google.com/', target: '_blank', rel: 'noopener', text: 'Ouvrir NotebookLM' }),
          h('a', { class: 'btn sm ghost', href: '#/ia/import', text: 'Importer un audio' }))),
      h('div', { class: 'card ai-card' },
        h('div', { class: 'card-h' }, h('span', { class: 't', text: '2. Résultat à importer' })),
        paste,
        h('div', { class: 'chips' },
          h('button', { class: 'btn pri sm', text: 'Analyser', onclick: analyze }),
          h('button', { class: 'btn sm ghost', text: 'Importer un fichier', onclick: () => document.getElementById('ai-import-file')?.click() }),
          h('button', { class: 'btn sm ghost', text: 'Importer un audio NotebookLM', onclick: () => document.getElementById('ai-import-audio')?.click() })),
        h('input', {
          id: 'ai-import-file', type: 'file', accept: '.json,.csv,.md,.txt', style: { display: 'none' },
          onchange: async (e) => { const f = e.target.files[0]; if (!f) return; paste.value = await f.text(); analyze(); },
        }),
        h('input', {
          id: 'ai-import-audio', type: 'file', accept: 'audio/*', style: { display: 'none' },
          onchange: async (e) => {
            const f = e.target.files[0]; if (!f) return;
            const { storeAudioImport } = await import('../ai/notebooklm.js');
            try { const r = await storeAudioImport(f, { lessonId: form.lessonId || null }); toast(`Audio importé : ${r.title}`); }
            catch (err) { toast(err.message, 'err'); }
          },
        }),
        h('p', { class: 'tiny muted', text: 'Formats acceptés : JSON (QCM), CSV (recto,verso), Markdown (fiche/carte), audio. Le doublon est détecté par rapport à la banque existante.' })),
      preview));
  refreshPrompt();
  return root;
}
