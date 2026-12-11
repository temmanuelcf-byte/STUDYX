import {assertBackup} from '../../security/validation.mjs';
/* STUDYX — persistance local-first (IndexedDB + secours localStorage) et état réactif */
import { uid, todayKey, dayKey } from './ui.js';
import {packBlob,unpackBlob,isStoredBlob} from './binary.mjs';

let DB_NAME = 'studyx';
const DB_VER = 1;
const STORE = 'kv';
const KEY = 'state';
const LS_KEY = 'studyx.state.v1';
function todayKeyOffset(n){const d=new Date(Date.now()+n*864e5);return new Intl.DateTimeFormat('sv-SE',{timeZone:'Pacific/Tahiti'}).format(d);}

let dbp = null;
function openDB() {
  if (dbp) return dbp;
  dbp = new Promise((res) => {
    if (!('indexedDB' in window)) return res(null);
    let req;
    try { req = indexedDB.open(DB_NAME, DB_VER); } catch { return res(null); }
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
    req.onsuccess = () => res(req.result);
    req.onerror = () => {console.warn('STUDYX IndexedDB open:',req.error?.name||'unknown');res(null);};
    req.onblocked = () => res(null);
  });
  return dbp;
}
async function idbGet(k) {
  const db = await openDB();
  if (!db) return null;
  return new Promise((res) => {
    try {
      const tx = db.transaction(STORE, 'readonly').objectStore(STORE).get(k);
      tx.onsuccess = () => res(tx.result ?? null);
      tx.onerror = () => res(null);
    } catch { res(null); }
  });
}
async function idbSet(k, v) {
  const db = await openDB();
  if (!db) return false;
  return new Promise((res) => {
    try {
      const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(v,k);
      tx.oncomplete=()=>res(true); tx.onerror=()=>{console.warn('STUDYX IndexedDB write:',tx.error?.name||'unknown');res(false)}; tx.onabort=()=>{console.warn('STUDYX IndexedDB abort:',tx.error?.name||'unknown');res(false)};
    } catch(e) {console.warn('STUDYX IndexedDB write:',e?.name||'unknown');res(false); }
  });
}

/* ---------- état par défaut ---------- */
export const DOCK_DEFAULT = ['dashboard', 'ai', 'library', 'mindmaps', 'quiz', 'flashcards', 'timetable', 'calc', 'focus'];

export function defaultState() {
  return {
    version: 3,
    createdAt: Date.now(),
    profile: { name: 'Élève', classe: 'Seconde générale', annee: '2026 – 2027', lycee: '' },
    prefs: {
      theme: 'apple-dark', accent: '#7357FF', scale: 1, anim: 1, density: 'confort',
      sidebar: 'expanded', sidebarHiddenCats: [], sidebarPinned: [],
      dock: [...DOCK_DEFAULT], dockAutoHide: false, dockMagnify: true,
      hideDefsFiche: false, sound: true, reduceTransparency: false,
      spotHistory: [], quickLook: true,
      timetableFirstHour: 7, timetableLastHour: 17,
      widgets: [
        { id: 'today', size: 12, hidden: false },
        { id: 'current', size: 4, hidden: false },
        { id: 'next', size: 4, hidden: false },
        { id: 'progress', size: 4, hidden: false },
        { id: 'timetable', size: 8, hidden: false },
        { id: 'homework', size: 4, hidden: false },
        { id: 'review', size: 4, hidden: false },
        { id: 'notes', size: 4, hidden: false },
        { id: 'focus', size: 4, hidden: false },
        { id: 'voyage', size: 4, hidden: false },
      ],
    },
    timetable: [],
    events: [],
    progress: {},
    quizSessions: [],
    errors: [],
    srs: {},
    notes: [],
    objectives: [],
    mindmapEdits: {},
    mapMeta: {},
    mapPrefs: {},
    ficheModels: {},
    customMaps: [],
    favorites: [],
    history: [],
    notebooks: [],
    
    xp: { points: 0, streak: 0, lastDay: null, days: {} },
    focus: { sessions: [], totalMin: 0 },
    files: [],
    downloads: {},
    customCards: [],
    settings: { firstRun: true, lastBackup: null, icsImported: false },
    /* STUDYX Intelligence — état local de l'IA (aucune donnée ne quitte l'appareil) */
    ai: defaultAiState(),
  };
}

export function defaultAiState() {
  return {
    settings: {
      length: 'normal', level: 'seconde', language: 'fr', requireSources: true, format: 'markdown',
      powerSaving: false, animations: true, contextSize: 6000, autoLoadModel: false, quality: 'balanced',
      enterToSend: true,
    },
    voice: { lang: 'fr-FR', voiceURI: null, rate: 1, pitch: 1, volume: 1, autoSpeak: false, recognition: true },
    memory: {
      enabled: true, goals: [], notes: [], updatedAt: null,
      preferences: { explication: 'simple', duree: 30, format: 'detaille', langue: 'fr', ton: 'encourageant' },
    },
    models: { downloaded: [], selected: null, lastMeasuredSize: {} },
    conversations: [],
    documents: [],
    notebooks: [],
    generations: [],
    audios: [],
    createdAt: null,
  };
}

export const store = {
  state: defaultState(),
  listeners: new Set(),
  hidden: [],       // documents ids (classement masqué)
  _saveTimer: null,
  _busy: false,

  async load() {
    let data = await idbGet(KEY);
    let lsData = null;
    try { const raw = DB_NAME === 'studyx' ? localStorage.getItem(LS_KEY) : null; if (raw) lsData = JSON.parse(raw); } catch { }
    /* Migration d’un ancien miroir invité ; save() n’écrit plus ce miroir. */
    if (lsData && (!data || (lsData.savedAt || 0) > (data.savedAt || 0))) data = lsData;
    if (data && typeof data === 'object') {
      this.state = migrate(data);
    }
    /* garantit l'intégrité structurelle */
    const base = defaultState();
    this.state.prefs = { ...base.prefs, ...(this.state.prefs || {}) };
    delete this.state.sport;
    this.state.xp = { ...base.xp, ...(this.state.xp || {}) };
    this.state.focus = { ...base.focus, ...(this.state.focus || {}) };
    this.state.settings = { ...base.settings, ...(this.state.settings || {}) };
    const aiBase = defaultAiState();
    const cur = this.state.ai || {};
    this.state.ai = {
      ...aiBase, ...cur,
      settings: { ...aiBase.settings, ...(cur.settings || {}) },
      voice: { ...aiBase.voice, ...(cur.voice || {}) },
      memory: { ...aiBase.memory, ...(cur.memory || {}), preferences: { ...aiBase.memory.preferences, ...(cur.memory?.preferences || {}) } },
      models: { ...aiBase.models, ...(cur.models || {}) },
      conversations: cur.conversations || [], documents: cur.documents || [], notebooks: cur.notebooks || [],
      generations: cur.generations || [], audios: cur.audios || [],
    };
    if (!Array.isArray(this.state.customCards)) this.state.customCards = [];
    if (!Array.isArray(this.state.customMaps)) this.state.customMaps = [];
    return this.state;
  },

  save() {
    this.state.savedAt = Date.now();
    /* Enregistrement différé ; une actualisation immédiate peut précéder sa fin. */
    // Les données importantes restent dans IndexedDB ; seul le thème est une préférence locale.
    try { localStorage.setItem('studyx.theme', this.state.prefs.theme); } catch {}
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this.flush(), 350);
    this.emit('saving', true);
  },

  async flush() {
    this._busy = true;
    const data = JSON.parse(JSON.stringify(this.state));
    const ok = await idbSet(KEY, data);
    if (!ok) { this.emit('storage-error', 'Impossible de sauvegarder dans IndexedDB. Exporte tes données avant de quitter.'); this._busy=false; return false; }
    try { if (DB_NAME === 'studyx') localStorage.removeItem(LS_KEY); } catch {}
    this.settings_lastSave = Date.now();
    this.emit('saved', Date.now());
    this._busy = false;
  },

  get(path, fallback) {
    return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), this.state) ?? fallback;
  },
  set(path, value, { silent = false } = {}) {
    const parts = path.split('.');
    let o = this.state;
    for (let i = 0; i < parts.length - 1; i++) { o[parts[i]] ??= {}; o = o[parts[i]]; }
    o[parts[parts.length - 1]] = value;
    this.save();
    if (!silent) this.emit('change', path);
  },
  update(fn, meta) { fn(this.state); this.save(); if (!meta?.silent) this.emit('change'); },

  /* --- events --- */
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); },
  emit(type, payload) { for (const fn of this.listeners) { try { fn(type, payload); } catch (e) { console.warn(e); } } },

  /* --- domaines --- */
  /* progression d'une leçon */
  lessonProg(id) {
    this.state.progress[id] ??= { read: 0, seenAt: 0, quizBest: 0, quizCount: 0, cardsSeen: 0, pct: 0, minutes: 0 };
    return this.state.progress[id];
  },
  touchLesson(id, patch = {}) {
    const p = this.lessonProg(id);
    Object.assign(p, patch, { seenAt: Date.now() });
    this.save(); this.emit('progress', id);
    return p;
  },
  markRead(id) {
    const p = this.lessonProg(id);
    p.read = 1; p.pct = Math.max(p.pct, 1); p.seenAt = Date.now();
    this.save(); this.emit('progress', id);
  },
  lessonPercent(id) {
    const p = this.state.progress[id];
    if (!p) return 0;
    let s = 0;
    if (p.read) s += 40;
    s += Math.min(35, (p.quizBest || 0) * 0.35);
    s += Math.min(25, (p.cardsSeen || 0) * 2.5);
    return Math.min(100, Math.round(s));
  },

  /* XP & série */
  addXP(n, reason) {
    const xp = this.state.xp;
    xp.points += n;
    const k = todayKey();
    xp.days[k] = (xp.days[k] || 0) + n;
    if (xp.lastDay !== k) {
      const y = todayKeyOffset(-1);
      xp.streak = xp.lastDay === y ? (xp.streak || 0) + 1 : 1;
      xp.lastDay = k;
    }
    this.save(); this.emit('xp', { n, reason });
  },

  /* erreurs */
  logError({ qid, lessonId, subject, notion, given, right, branchId = null, mapId = null, text }) {
    const st = this.state;
    const found = st.errors.find(e => e.qid === qid);
    if (found) {
      found.count++; found.at = Date.now(); found.lastGiven = given; found.given=given;found.right=right;found.reviewedAt=null; found.mastery = Math.max(0, found.mastery - 1);
    } else {
      st.errors.unshift({ id: uid('err'), qid, lessonId, subject, notion, given, right, branchId, mapId, text, at: Date.now(), count: 1, mastery: 0 });
    }
    if (st.errors.length > 800) st.errors.length = 800;
    this.save(); this.emit('errors');
  },
  resolveError(id) {
    const e = this.state.errors.find(x => x.id === id);
    if (e) { e.mastery = Math.min(3, (e.mastery || 0) + 1); if (e.mastery >= 3) this.state.errors = this.state.errors.filter(x => x.id !== id); this.save(); this.emit('errors'); }
  },

  /* favoris */
  isFav(key) { return this.state.favorites.includes(key); },
  toggleFav(key) {
    const f = this.state.favorites;
    const i = f.indexOf(key);
    if (i >= 0) f.splice(i, 1); else f.unshift(key);
    this.save(); this.emit('favs', key);
    return i < 0;
  },

  /* historique */
  pushHistory(entry) {
    const hs = this.state.history;
    hs.unshift({ at: Date.now(), ...entry });
    if (hs.length > 120) hs.length = 120;
    this.save();
  },

  /* export / import */
  exportAll() {
    return { app: 'STUDYX', schema: 4, exportedAt: new Date().toISOString(), state: this.state };
  },
  importAll(obj, { merge = false } = {}) {
    assertBackup(obj);
    if (!obj || obj.app !== 'STUDYX' || !obj.state || !Array.isArray(obj.state.events) || !Array.isArray(obj.state.notes)) throw new Error('Fichier STUDYX non reconnu');
    if (obj.schema > 4) throw new Error('Version de sauvegarde plus récente que cette application.');
    const raw=JSON.stringify(obj.state); if (/"(?:__proto__|constructor|prototype)"\s*:/.test(raw)) throw new Error('Clé non autorisée dans la sauvegarde.');
    const incoming = migrate(obj.state);
    if (!merge) {
      this.state = incoming;
    } else {
      const cur = this.state;
      this.state = {
        ...incoming,
        profile: { ...incoming.profile, ...cur.profile },
        prefs: { ...incoming.prefs, ...cur.prefs },
        progress: { ...incoming.progress, ...cur.progress },
        errors: dedupe([...(incoming.errors || []), ...(cur.errors || [])], e => e.qid),
        notes: dedupe([...(incoming.notes || []), ...(cur.notes || [])], n => n.id),
        events: dedupe([...(incoming.events || []), ...(cur.events || [])], e => e.id),
        timetable: cur.timetable.length ? cur.timetable : incoming.timetable,
        favorites: [...new Set([...(incoming.favorites || []), ...(cur.favorites || [])])],
      };
    }
    this.save(); this.emit('change'); window.dispatchEvent(new Event('studyx:refresh'));
  },
  resetAll() {
    this.state = defaultState();
    this.save();
  },
};

function dedupe(arr, keyFn) {
  const seen = new Set(); const out = [];
  for (const x of arr) { const k = keyFn(x); if (seen.has(k)) continue; seen.add(k); out.push(x); }
  return out;
}

function migrate(s) {
  const base = defaultState();
  const out = { ...base, ...s };
  out.prefs = { ...base.prefs, ...(s.prefs || {}) };
  /* v1 → v2 : ajout du suivi de séance */
  if (!out.xp || typeof out.xp !== 'object') out.xp = base.xp;
  if (!Array.isArray(out.timetable)) out.timetable = [];
  if (!Array.isArray(out.events)) out.events = [];
  if (!Array.isArray(out.errors)) out.errors = [];
  if (!Array.isArray(out.notes)) out.notes = [];
  if (!out.srs || typeof out.srs !== 'object' || Array.isArray(out.srs)) out.srs = {};
  out.srs ||= {};
  delete out.sport;
  out.xp={...base.xp,...out.xp}; out.focus={...base.focus,...out.focus}; out.settings={...base.settings,...out.settings}; out.ai={...base.ai,...out.ai};
  for(const k of ['settings','voice','memory','models'])out.ai[k]={...base.ai[k],...(out.ai[k]||{})};
  out.version = 4;
  return out;
}

/* --- stockage des pièces jointes volumineuses (cahiers, images) --- */
export const blobStore = {
  async put(key, blob) { const workspace=DB_NAME; const value=blob instanceof Blob ? await packBlob(blob) : blob; if(workspace!==DB_NAME)return false; return idbSet(`blob:${key}`,value); },
  async get(key) { return unpackBlob(await idbGet(`blob:${key}`)); },
  async del(key) { return idbSet(`blob:${key}`, null); },
};

/* estimation d'espace utilisé */
export async function storageInfo() {
  try {
    const est = await navigator.storage?.estimate?.();
    if (est) return { used: est.usage || 0, quota: est.quota || 0 };
  } catch { }
  return { used: new Blob([JSON.stringify(store.state)]).size, quota: 0 };
}
export function fmtBytes(b) {
  if (b < 1024) return `${b} o`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} Ko`;
  if (b < 1073741824) return `${(b / 1048576).toFixed(1)} Mo`;
  return `${(b / 1073741824).toFixed(2)} Go`;
}

export async function exportComplete() {
 await store.flush();
 const db=await openDB(); const blobs=[];
 if(db) await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readonly');const req=tx.objectStore(STORE).openCursor();req.onsuccess=()=>{const c=req.result;if(!c)return; if(String(c.key).startsWith('blob:') && isStoredBlob(c.value))blobs.push({key:String(c.key),blob:unpackBlob(c.value)});c.continue();};tx.oncomplete=resolve;tx.onerror=reject;});
 const attachments=await Promise.all(blobs.map(async ({key,blob})=>({key,type:blob.type,data:await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(blob);})})));
 return {...store.exportAll(),schema:4,attachments};
}
export async function restoreComplete(obj) {
 assertBackup(obj);
 if(!obj||obj.app!=='STUDYX'||!obj.state||!Array.isArray(obj.state.events)||!Array.isArray(obj.state.notes)||obj.schema>4)throw new Error('Sauvegarde STUDYX non reconnue.');
 if (/"(?:__proto__|constructor|prototype)"\s*:/.test(JSON.stringify(obj.state)))throw new Error('Clé non autorisée dans la sauvegarde.');
 if(obj.attachments&&(!Array.isArray(obj.attachments)||obj.attachments.some(a=>typeof a.key!=='string'||!a.key.startsWith('blob:')||!String(a.data).startsWith('data:'))))throw new Error('Pièces jointes invalides.');
 const incoming=migrate(obj.state);incoming.savedAt=Date.now();
 const attachments=await Promise.all((obj.attachments||[]).map(async a=>({key:a.key,blob:await packBlob(await(await fetch(a.data)).blob())})));
 clearTimeout(store._saveTimer);await store.flush();const db=await openDB();if(!db)throw new Error('IndexedDB indisponible.');
 await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),kv=tx.objectStore(STORE);kv.clear();kv.put(incoming,KEY);for(const a of attachments)kv.put(a.blob,a.key);tx.oncomplete=resolve;tx.onerror=()=>reject(new Error('Restauration annulée : stockage insuffisant.'));tx.onabort=()=>reject(new Error('Restauration annulée. Les données précédentes sont conservées.'));});
 store.state=incoming;store.emit('change');window.dispatchEvent(new Event('studyx:refresh'));
}
export async function resetComplete(){
 clearTimeout(store._saveTimer);const db=await openDB();if(!db)throw new Error('IndexedDB indisponible.');
 await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).clear();tx.oncomplete=resolve;tx.onerror=reject;});
 store.state=defaultState();await store.flush();store.emit('change');
}

/* Un espace IndexedDB par identité ; l'espace invité historique reste intact. */
let activeWorkspace = '';
export async function switchWorkspace(userId = '') {
 if(userId === activeWorkspace) return;
 if(userId && !/^[a-zA-Z0-9-]{1,80}$/.test(userId)) throw new Error('Identité non valide.');
 clearTimeout(store._saveTimer);
 if(await store.flush() === false) throw new Error('Sauvegarde locale impossible avant changement de compte.');
 const oldDB = await openDB(); oldDB?.close(); dbp = null;
 DB_NAME = userId ? `studyx-account-${userId}` : 'studyx';
 for(const key of Object.keys(sessionStorage))if(key.startsWith('studyx.'))sessionStorage.removeItem(key);
 activeWorkspace = userId; store.state = defaultState();
 await store.load(); store.emit('change');
}
