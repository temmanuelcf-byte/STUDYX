/* STUDYX Intelligence — modèles locaux (WebLLM / WebGPU).
   Aucun poids n'est inclus dans l'application : le modèle est téléchargé depuis sa
   distribution officielle MLC au moment où l'utilisateur le demande, puis mis en cache
   par le navigateur. Aucune requête d'inférence ne sort de l'appareil. */
import { store } from '../core/store.js';

/* Catalogue : identifiants issus de la liste « prebuilt » de WebLLM (mlc-ai/web-llm).
   Les tailles sont INDICATIVES : la taille réellement téléchargée est mesurée et
   affichée après le téléchargement (voir measureDownload). */
export const CATALOG = [
  {
    id: 'SmolLM2-360M-Instruct-q4f16_1-MLC', name: 'SmolLM2 360M', family: 'SmolLM', params: '0.36 Md',
    quant: 'q4f16_1', sizeLabel: '≈ 0,25 Go', license: 'Apache 2.0 (HuggingFaceTB)', langs: ['en', 'fr*'],
    profile: 'economique', minRam: '2 Go libres', frQuality: 'faible à moyenne',
    note: 'Le plus léger : réponses courtes, français approximatif. Utile pour reformuler ou classer.',
  },
  {
    id: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC', name: 'Qwen2.5 0.5B', family: 'Qwen', params: '0,5 Md',
    quant: 'q4f16_1', sizeLabel: '≈ 0,35 Go', license: 'Apache 2.0 (Alibaba)', langs: ['en', 'zh', 'fr*'],
    profile: 'economique', minRam: '3 Go libres', frQuality: 'moyenne',
    note: 'Multilingue, très rapide. Bon compromis sur iPad récent pour des réponses courtes.',
  },
  {
    id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', name: 'Qwen2.5 1.5B', family: 'Qwen', params: '1,5 Md',
    quant: 'q4f16_1', sizeLabel: '≈ 1,0 Go', license: 'Apache 2.0 (Alibaba)', langs: ['en', 'zh', 'fr*'],
    profile: 'equilibre', minRam: '5 Go libres', frQuality: 'bonne',
    note: 'Profil recommandé pour un iPad Air M3 : français correct, explications structurées.',
  },
  {
    id: 'Llama-3.2-1B-Instruct-q4f32_1-MLC', name: 'Llama 3.2 1B', family: 'Llama', params: '1 Md',
    quant: 'q4f32_1', sizeLabel: '≈ 1,1 Go', license: 'Llama 3.2 Community License (Meta)', langs: ['en', 'fr', 'de', 'es'],
    profile: 'equilibre', minRam: '5 Go libres', frQuality: 'bonne',
    note: 'Bon raisonnement court, licence communautaire Meta (conditions à accepter sur Hugging Face).',
  },
  {
    id: 'Qwen2.5-3B-Instruct-q4f16_1-MLC', name: 'Qwen2.5 3B', family: 'Qwen', params: '3 Md',
    quant: 'q4f16_1', sizeLabel: '≈ 1,9 Go', license: 'Apache 2.0 (Alibaba)', langs: ['en', 'zh', 'fr*'],
    profile: 'performance', minRam: '9 Go libres', frQuality: 'très bonne',
    note: 'Nettement meilleur en français ; à réserver aux Mac/PC récents ou iPad avec peu d’apps ouvertes.',
  },
  {
    id: 'gemma-2-2b-it-q4f16_1-MLC', name: 'Gemma 2 2B', family: 'Gemma', params: '2 Md',
    quant: 'q4f16_1', sizeLabel: '≈ 1,4 Go', license: 'Gemma Terms of Use (Google)', langs: ['en', 'fr*'],
    profile: 'performance', minRam: '7 Go libres', frQuality: 'bonne',
    note: 'Rédaction soignée, mais licence Gemma avec conditions d’utilisation spécifiques.',
  },
  {
    id: 'Phi-3.5-mini-instruct-q4f16_1-MLC', name: 'Phi-3.5 mini', family: 'Phi', params: '3,8 Md',
    quant: 'q4f16_1', sizeLabel: '≈ 2,3 Go', license: 'MIT (Microsoft)', langs: ['en', 'fr*'],
    profile: 'performance', minRam: '10 Go libres', frQuality: 'moyenne à bonne',
    note: 'Fort en raisonnement mathématique court ; français moins naturel que Qwen.',
  },
];
export const PROFILES = [
  { id: 'economique', name: 'Économique', note: 'Jusqu’à 0,5 Md de paramètres — iPad ancien, batterie faible.', modelId: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC' },
  { id: 'equilibre', name: 'Équilibré', note: '1 à 1,5 Md — recommandé sur iPad Air M3.', modelId: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC' },
  { id: 'performance', name: 'Performance', note: '2 à 4 Md — Mac Apple Silicon ou PC avec carte graphique.', modelId: 'Qwen2.5-3B-Instruct-q4f16_1-MLC' },
];

/* ------------------------------------------------------------------ */
/*  Capacités de l'appareil                                            */
/* ------------------------------------------------------------------ */
export async function capabilities() {
  const cap = {
    webgpu: !!navigator.gpu, adapter: null, adapterInfo: null, error: null,
    storage: null, wasm: typeof WebAssembly === 'object', cores: navigator.hardwareConcurrency || null,
    memoryGB: navigator.deviceMemory || null, webSpeech: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
    speech: !!window.speechSynthesis, online: navigator.onLine,
  };
  if (navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) { cap.error = 'Aucun adaptateur WebGPU disponible (GPU non exposé au navigateur).'; cap.webgpu = false; }
      else {
        cap.adapter = true;
        try {
          const info = adapter.info || (adapter.requestAdapterInfo ? await adapter.requestAdapterInfo() : null);
          cap.adapterInfo = info ? { vendor: info.vendor, architecture: info.architecture, description: info.description } : null;
        } catch { }
      }
    } catch (e) { cap.webgpu = false; cap.error = `WebGPU indisponible : ${e.message}`; }
  } else {
    cap.error = 'WebGPU n’est pas exposé par ce navigateur. La disponibilité dépend du navigateur et du matériel ; l’IA locale par modèle est indisponible et le moteur documentaire reste pleinement fonctionnel.';
  }
  try {
    const est = await navigator.storage?.estimate?.();
    if (est) cap.storage = { used: est.usage || 0, quota: est.quota || 0 };
  } catch { }
  return cap;
}

/* ------------------------------------------------------------------ */
/*  État et cycle de vie du moteur                                     */
/* ------------------------------------------------------------------ */
const state = {
  engine: null,
  modelId: null,
  status: 'idle',      // idle | loading | ready | error | unsupported
  progress: 0,
  message: '',
  error: null,
  loadedAt: null,
  lastTiming: null,    // { tokens, ms }
  abort: false,
  generating: false,
};

export function modelState() {
  return {
    generating:state.generating, status: state.status, modelId: state.modelId, progress: state.progress, message: state.message,
    error: state.error, loadedAt: state.loadedAt, timing: state.lastTiming,
    catalogue: CATALOG,
    downloaded: store.state.ai?.models?.downloaded || [],
    selected: store.state.ai?.models?.selected || null,
  };
}

export function isReady() { return state.status === 'ready' && !!state.engine; }

function aiPrefs() {
  store.state.ai ||= {};
  store.state.ai.models ||= { downloaded: [], selected: null, lastMeasuredSize: {} };
  return store.state.ai.models;
}

/** Charge un modèle précis. `onProgress` reçoit {progress (0-1), text}. */
export async function loadModel(modelId, onProgress = (value) => { }) {
  if (!CATALOG.find((m) => m.id === modelId)) throw new Error('Modèle inconnu dans le catalogue.');
  const cap = await capabilities();
  if (!cap.webgpu) {
    state.status = 'unsupported';
    state.error = cap.error;
    throw new Error(cap.error);
  }
  if (state.engine && state.modelId === modelId) return true;
  if (state.engine) await unloadModel();

  state.status = 'loading'; state.modelId = modelId; state.progress = 0; state.message = 'Préparation…'; state.error = null;
  const before = (await navigator.storage?.estimate?.())?.usage || 0;

  let webllm;
  try {
    /* import différé : la bibliothèque n'est chargée qu'à la demande */
    webllm = await import('@mlc-ai/web-llm');
  } catch (e) {
    state.status = 'error';
    state.error = 'La bibliothèque WebLLM n’a pas pu être chargée (connexion nécessaire au premier téléchargement). Le moteur documentaire et les outils déterministes restent disponibles.';
    throw new Error(state.error);
  }

  try {
    const worker = new Worker(new URL('../../workers/llm.worker.ts', import.meta.url), { type: 'module' });
    state.worker = worker;
    const engine = await webllm.CreateWebWorkerMLCEngine(worker, modelId, {
      initProgressCallback: (r) => {
        state.progress = typeof r.progress === 'number' ? r.progress : 0;
        state.message = r.text || 'Téléchargement…';
        onProgress({ progress: state.progress, text: state.message });
      },
    });
    state.engine = engine;
    state.status = 'ready';
    state.loadedAt = Date.now();
    state.progress = 1;
    state.message = 'Modèle prêt';
    const prefs = aiPrefs();
    if (!prefs.downloaded.includes(modelId)) prefs.downloaded.push(modelId);
    prefs.selected = modelId;
    try {
      const after = (await navigator.storage?.estimate?.())?.usage || 0;
      prefs.lastMeasuredSize[modelId] = Math.max(0, after - before);
    } catch { }
    store.save();
    return true;
  } catch (e) {
    state.status = 'error';
    state.error = String(e?.message || e);
    state.engine = null;
    state.modelId = null;
    throw e;
  }
}

export async function unloadModel() {
  try { await state.engine?.unload?.(); } catch { }
  state.worker?.terminate(); state.worker = null;
  state.engine = null; state.modelId = null; state.status = 'idle'; state.progress = 0; state.message = ''; state.error = null;
}

export function interrupt() {
  state.abort = true;
  try { state.engine?.interruptGenerate?.(); } catch { }
}

/** Génération en flux. Retourne le texte complet. */
export async function generate({ messages, temperature = 0.4, maxTokens = 900, onToken }) {
  if (!isReady()) throw new Error('Aucun modèle local chargé.');
  if(state.generating)throw new Error('Le modèle local est déjà utilisé. Patiente avant de relancer une génération.');
  state.generating=true;
  try {
  state.abort = false;
  const t0 = performance.now();
  let tokens = 0;
  const chunks = await state.engine.chat.completions.create({
    messages, temperature, max_tokens: maxTokens, stream: true,
  });
  let full = '';
  for await (const chunk of chunks) {
    if (state.abort) throw new Error('Génération interrompue. Le texte partiel n’a pas été enregistré comme réponse complète.');
    const delta = chunk.choices?.[0]?.delta?.content || '';
    if (delta) { full += delta; tokens++; onToken?.(delta, full); }
  }
  state.lastTiming = { tokens, ms: Math.round(performance.now() - t0) };
  return full;
  } finally {state.generating=false;}
}

/** Test réel de génération : utilisé par le gestionnaire de modèles. */
export async function testModel() {
  if (!isReady()) return { ok: false, error: 'Aucun modèle chargé.' };
  const t0 = performance.now();
  const out = await generate({
    messages: [
      { role: 'system', content: 'Tu réponds en français, en une phrase courte.' },
      { role: 'user', content: 'Réponds exactement : moteur local opérationnel.' },
    ],
    temperature: 0, maxTokens: 30,
  });
  return { ok: !!out.trim(), text: out.trim(), ms: Math.round(performance.now() - t0), timing: state.lastTiming };
}

export function humanSize(bytes) {
  if (!bytes) return '—';
  const u = ['o', 'Ko', 'Mo', 'Go'];
  let i = 0, b = bytes;
  while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
  return `${b.toFixed(b < 10 ? 1 : 0)} ${u[i]}`;
}

export async function removeModel(modelId) {
 if (state.modelId === modelId) await unloadModel();
 const { deleteModelAllInfoInCache } = await import('@mlc-ai/web-llm');
 await deleteModelAllInfoInCache(modelId);
 const p=aiPrefs(); p.downloaded=p.downloaded.filter(x=>x!==modelId); delete p.lastMeasuredSize[modelId]; if(p.selected===modelId)p.selected=null; store.save();
}
