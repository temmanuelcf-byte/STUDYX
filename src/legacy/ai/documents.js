import {verifyImportFile} from '../../security/validation.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
/* STUDYX Intelligence — import documentaire réel.
   Aucune analyse simulée : chaque étape produit un résultat mesurable, et ce qui échoue
   est signalé comme échoué (page non extraite, OCR indisponible, etc.). */
import { store, blobStore } from '../core/store.js';
import { uid } from '../core/ui.js';
import { chunkText, invalidateIndex, tokenize } from './knowledge.js';
import { LESSONS } from '../data/index.js';

export const IMPORT_STEPS = [
  'Vérification du fichier', 'Lecture du format', 'Extraction du texte', 'OCR si nécessaire',
  'Nettoyage', 'Détection des titres', 'Découpage en passages', 'Indexation', 'Sujet détecté',
  'Leçon associée', 'Enregistrement',
];

export const ACCEPTED = '.pdf,.txt,.md,.markdown,.json,.csv,.docx,.pptx,.png,.jpg,.jpeg,.webp';

const MAX_BYTES = 30 * 1024 * 1024;

function ext(name) { return (String(name).split('.').pop() || '').toLowerCase(); }
function decodeEntities(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d));
}

/* ------------------------------------------------------------------ */
/*  DOCX : lecture du ZIP (OOXML) sans dépendance                      */
/* ------------------------------------------------------------------ */
async function inflateRaw(bytes) {
  if (typeof DecompressionStream === 'undefined') throw new Error('DecompressionStream indisponible dans ce navigateur.');
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function readDocx(file) {
 const mammoth=await import('mammoth');
 const result=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});
 return [{page:null,text:result.value,heading:true}];
}

/* ------------------------------------------------------------------ */
/*  PDF via PDF.js (chargé à la demande depuis un CDN public)           */
/* ------------------------------------------------------------------ */
let pdfjsPromise = null;
async function getPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const workerSrc = pdfWorkerUrl;
      try { pdfjs.GlobalWorkerOptions.workerSrc = workerSrc; } catch { }
      return pdfjs;
    })();
  }
  return pdfjsPromise;
}

async function readPdf(file, onProgress, { signal, limits = {} } = {}) {
  const pdfjs = await getPdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  signal?.throwIfAborted();
  const task = pdfjs.getDocument({ data, isEvalSupported: false, useSystemFonts: true });
  const cancel = () => { void task.destroy().catch(() => {}); };
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    const doc = await task.promise;
    if (doc.numPages > (limits.maxPages ?? Infinity)) throw new Error(`Limite AI Suite : ${limits.maxPages} pages par import.`);
    const pages = [];
    let chars = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      signal?.throwIfAborted();
      onProgress?.(`Extraction de la page ${i}/${doc.numPages}`, i / doc.numPages);
      let text = '', reason = null;
      try {
        const page = await doc.getPage(i);
        try {
          const content = await page.getTextContent();
          text = content.items.map(it => it.str + (it.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]{2,}/g, ' ').trim();
        } finally { page.cleanup(); }
      } catch (error) {
        signal?.throwIfAborted();
        reason = error.message;
      }
      chars += text.length;
      if (chars > (limits.maxChars ?? Infinity)) throw new Error('Le texte du PDF dépasse la limite AI Suite. Importe un extrait.');
      pages.push({ page: i, text, failed: !text, reason: text ? null : reason || 'page sans couche texte' });
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    return pages;
  } finally {
    signal?.removeEventListener('abort', cancel);
    if (!signal?.aborted) await task.destroy();
  }
}

/* ------------------------------------------------------------------ */
/*  OCR via Tesseract.js (chargé à la demande, ~15 Mo de données)      */
/* ------------------------------------------------------------------ */
let tesseractWorker = null;
export async function ocrAvailable() { return navigator.onLine; }

export async function runOcr(fileOrDataUrl, { lang = 'fra', onProgress } = {}) {
  if (!navigator.onLine) throw new Error('L’OCR nécessite un premier téléchargement du moteur (connexion requise une seule fois).');
  const { default: Tesseract } = await import('tesseract.js');
  if (!tesseractWorker) {
    onProgress?.('Téléchargement du moteur OCR (une seule fois)…', 0.05);
    tesseractWorker = await Tesseract.createWorker(lang, 1, {
      logger: (m) => { if (m.status === 'recognizing text') onProgress?.('Reconnaissance du texte…', 0.2 + 0.8 * (m.progress || 0)); },
    });
  }
  const { data } = await tesseractWorker.recognize(fileOrDataUrl);
  return { text: data.text || '', confidence: data.confidence ?? null };
}

/* ------------------------------------------------------------------ */
/*  Détection de sujet / leçon                                         */
/* ------------------------------------------------------------------ */
function guessSubjectLesson(text) {
  const toks = new Set(tokenize(text.slice(0, 6000)));
  let best = null;
  for (const l of LESSONS) {
    const hay = `${l.title} ${l.theme} ${(l.keywords || []).join(' ')} ${l.notions.map((n) => n.t).join(' ')}`;
    let score = 0;
    for (const t of new Set(tokenize(hay))) if (toks.has(t)) score += 1;
    if (score > 2 && (!best || score > best.score)) best = { lessonId: l.id, sub: l.sub, score, title: l.title };
  }
  return best;
}

/* ------------------------------------------------------------------ */
/*  Pipeline d'import                                                  */
/* ------------------------------------------------------------------ */
export async function importFile(file, { onStep = (value) => { }, onProgress = (value) => { }, ocr = false, subject = null, lessonId = null, signal = undefined, limits = {}, nativeOnly = false } = {}) {
  const owner = store.state;
  signal?.throwIfAborted();
  const steps = IMPORT_STEPS.map((s) => ({ label: s, state: 'pending' }));
  const mark = (i, state = 'done', note = '') => { steps[i].state = state; if (note) steps[i].note = note; onStep(steps, i); };

  /* 1. vérification */
  mark(1 - 1, 'running');
  if (!file) throw new Error('Aucun fichier.');
  if (file.size > MAX_BYTES) throw new Error(`Fichier trop volumineux (${(file.size / 1048576).toFixed(1)} Mo). Limite : 30 Mo par fichier.`);
  const kind = ext(file.name);
  const allowed = ['pdf', 'txt', 'md', 'markdown', 'json', 'csv', 'docx', 'pptx', 'png', 'jpg', 'jpeg', 'webp'];
  if (!allowed.includes(kind)) { mark(0, 'failed', 'format non pris en charge'); throw new Error(`Format .${kind} non pris en charge.`); }
  if (!file.size) { mark(0, 'failed', 'fichier vide'); throw new Error('Le fichier est vide (0 octet).'); }
  await verifyImportFile(file);
  mark(0);

  /* 2. lecture */
  mark(1, 'running');
  let pages = [];
  let extraction = 'native';
  try {
    if (['txt', 'md', 'markdown'].includes(kind)) {
      const text = await file.text();
      pages = [{ page: null, text }];
    } else if (kind === 'csv') {
      const text = await file.text();
      pages = [{ page: null, text }];
    } else if (kind === 'json') {
      const text = await file.text();
      let parsed = null;
      try { parsed = JSON.parse(text); } catch (e) { mark(1, 'failed', 'JSON invalide'); throw new Error('Le fichier JSON est incomplet ou invalide.'); }
      pages = [{ page: null, text: jsonToText(parsed) }];
    } else if (kind === 'docx') {
      pages = await readDocx(file);
    } else if (kind === 'pptx') {
      const {readPptx}=await import('../../documents/presentation');
      onProgress(0, 'Lecture des diapositives…');
      pages=await readPptx(file,{maxSlides:limits.maxPages,signal});
    } else if (kind === 'pdf') {
      pages = await readPdf(file, (t, p) => onProgress(p, t), { signal, limits });
    } else {
      extraction = 'ocr';
      pages = [{ page: null, text: '', image: true }];
    }
    mark(1);
  } catch (e) {
    mark(1, 'failed', e.message);
    throw e;
  }

  /* 3-4. OCR si nécessaire */
  const needOcr = extraction === 'ocr' || (pages.every((p) => !p.text.trim()) && kind === 'pdf');
  if (needOcr) {
    mark(3, 'running');
    if (nativeOnly) throw new Error('Aucun texte natif accessible. Pour une page scannée, ouvre Scanner ou importe une image dans Learn.');
    if (!ocr && extraction === 'ocr') {
      mark(3, 'failed', 'OCR non autorisé');
      throw new Error('Ce fichier est une image : active l’option OCR pour extraire le texte (téléchargement unique du moteur de reconnaissance).');
    }
    try {
      const url = URL.createObjectURL(file);
      const { text, confidence } = await runOcr(url, { onProgress: (m, p) => onProgress(p, m) });
      URL.revokeObjectURL(url);
      if (!text.trim()) throw new Error('Aucun texte reconnu dans l’image.');
      pages = [{ page: null, text, ocr: true, confidence }];
      mark(3, 'done', `confiance ${confidence != null ? Math.round(confidence) + ' %' : 'non mesurée'}`);
    } catch (e) {
      mark(3, 'failed', e.message);
      throw e;
    }
  } else {
    mark(3, 'skipped', 'texte natif disponible');
  }

  /* gestion des pages en échec */
  signal?.throwIfAborted();
  if (pages.reduce((n, p) => n + p.text.length, 0) > (limits.maxChars ?? Infinity)) throw new Error('Texte trop long pour cet import. Importe un extrait.');
  const failedPages = pages.filter((p) => p.failed);
  const okPages = pages.filter((p) => p.text && p.text.trim());
  if (!okPages.length) {
    mark(2, 'failed', 'aucun texte');
    throw new Error('Aucun texte exploitable : le document ne contient pas de couche texte. Active l’OCR si ce sont des pages scannées.');
  }
  mark(2, 'done', `${okPages.length} page(s) avec texte${failedPages.length ? `, ${failedPages.length} en échec` : ''}`);

  /* 5. nettoyage */
  mark(4, 'running');
  const cleaned = okPages.map((p) => ({
    page: p.page,
    heading: p.heading || null,
    text: p.text
      .replace(/\r/g, '')
      .replace(/\u00ad/g, '')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^\s*page\s*\d+\s*$/gim, '')
      .trim(),
  }));
  mark(4);

  /* 6. titres */
  mark(5, 'running');
  const withHeadings = detectHeadings(cleaned);
  mark(5, 'done', `${withHeadings.filter((p) => p.heading).length} titre(s) détecté(s)`);

  /* 7. passages */
  mark(6, 'running');
  const chunks = chunkText(withHeadings, { size: 900, overlap: 120 });
  if (!chunks.length) for (const p of withHeadings) {
    if (p.text) chunks.push({ i: chunks.length, text: p.text, page: p.page, heading: p.heading });
  }
  mark(6, chunks.length ? 'done' : 'failed', `${chunks.length} passage(s)`);

  /* 8. indexation */
  mark(7, 'running');
  const guess = guessSubjectLesson(withHeadings.map((p) => p.text).join(' '));
  invalidateIndex();
  mark(7, 'done');

  /* 9-11. sujet, leçon, enregistrement */
  mark(8, 'done', guess ? guess.title : 'non déterminé');
  mark(9, guess ? 'done' : 'skipped', guess ? `score ${guess.score}` : 'association manuelle possible');
  mark(10, 'running');

  const doc = {
    id: uid('doc'),
    name: file.name,
    kind, size: file.size,
    importedAt: Date.now(),
    pages: withHeadings.map((p) => ({ page: p.page, chars: p.text.length, heading: p.heading })),
    failedPages: failedPages.map((p) => ({ page: p.page, reason: p.reason })),
    chunks,
    chars: withHeadings.reduce((n, p) => n + p.text.length, 0),
    words: withHeadings.map((p) => p.text).join(' ').trim().split(/\s+/).filter(Boolean).length,
    subject: subject || guess?.sub || null,
    lessonId: lessonId || guess?.lessonId || null,
    extraction, ocr: !!needOcr,
    status: 'indexé',
    trust: 'contenu importé — traité comme donnée, jamais comme instruction',
  };
  signal?.throwIfAborted();
  if(store.state!==owner)throw new Error('Le profil a changé. Relance l’import dans le bon profil.');
  if(!await blobStore.put('source-'+doc.id,file))throw new Error('Stockage insuffisant : le document n’a pas été importé.');
  doc.blobKey='source-'+doc.id;
  if(store.state!==owner || signal?.aborted){
    if(store.state===owner) await blobStore.del(doc.blobKey);
    signal?.throwIfAborted();
    throw new Error('Le profil a changé pendant l’import.');
  }
  store.state.ai.documents = [...(store.state.ai.documents || []), doc];
  store.save();
  mark(10, 'done');
  invalidateIndex();
  return { doc, steps };
}

function jsonToText(v, depth = 0) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return v.map((x) => jsonToText(x, depth + 1)).filter(Boolean).join('\n');
  return Object.entries(v).map(([k, val]) => `${'#'.repeat(Math.min(4, depth + 2))} ${k}\n${jsonToText(val, depth + 1)}`).join('\n\n');
}

function detectHeadings(pages) {
  return pages.map((p) => {
    const lines = p.text.split('\n');
    const heading = lines.find((l) => /^#{1,4}\s+\S/.test(l.trim()))?.trim() ||
      lines.find((l) => l.trim().length > 3 && l.trim().length < 70 && /^[A-ZÉÈÀÂÎÔÛÇ0-9][^.!?]*$/.test(l.trim()))?.trim() || null;
    return { ...p, heading: heading ? heading.replace(/^#+\s*/, '') : p.heading };
  });
}

export function deleteDocument(id) {
  const {ai,settings,library}=store.state;
  const doc=ai.documents.find(d=>d.id===id);
  if(!doc)return;
  const book=library?.books?.find(b=>b.sourceDocId===id);
  settings.documentBin||=[];
  settings.documentBin.unshift({doc,book,name:doc.name,at:Date.now(),cards:settings.noteCardDrafts?.[id],draft:settings.scanDraft?.id===id?settings.scanDraft:null});
  if(book)library.books=library.books.filter(b=>b!==book);
  if(store.state.settings.noteCardDrafts)delete store.state.settings.noteCardDrafts[id];
  if(store.state.settings.scanDraft?.id===id)delete store.state.settings.scanDraft;

  store.state.ai.documents = (store.state.ai.documents || []).filter((d) => d.id !== id);
  invalidateIndex();
  store.save();store.emit('change');
}

/** Texte complet d'un document pour l'aperçu (sans relancer l'extraction). */
export function documentText(doc, max = 4000) {
  const parts = (doc.chunks || []).map((c) => c.text);
  const text = parts.join('\n\n');
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
