/** Persistance locale des documents STUDYX Studio.
 * Priorité : IndexedDB → localStorage → mémoire (tests, environnement privé).
 * Aucune API réseau, aucun compte. */

import type { StudioDoc, StudioDocMeta, StudioTemplate } from './types.ts';

export type BackendKind = 'idb' | 'local' | 'memory';

export interface StudioBackend {
  readonly kind: BackendKind;
  listMetas(): Promise<StudioDocMeta[]>;
  getDoc(id: string): Promise<StudioDoc | null>;
  putDoc(doc: StudioDoc): Promise<void>;
  deleteDoc(id: string): Promise<void>;
  listTemplates(): Promise<StudioTemplate[]>;
  putTemplate(template: StudioTemplate): Promise<void>;
  deleteTemplate(id: string): Promise<void>;
}

export function metaOf(doc: StudioDoc): StudioDocMeta {
  return {
    id: doc.id,
    name: doc.name,
    type: doc.type,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    pageCount: doc.pages.length,
    width: doc.width,
    height: doc.height,
  };
}

/* --------------------------------------------------------------- mémoire */

export class MemoryBackend implements StudioBackend {
  readonly kind = 'memory' as const;
  private docs = new Map<string, StudioDoc>();
  private templates = new Map<string, StudioTemplate>();

  async listMetas(): Promise<StudioDocMeta[]> {
    return [...this.docs.values()].map(metaOf).sort((a, b) => b.updatedAt - a.updatedAt);
  }
  async getDoc(id: string): Promise<StudioDoc | null> {
    const doc = this.docs.get(id);
    return doc ? structuredClone(doc) : null;
  }
  async putDoc(doc: StudioDoc): Promise<void> {
    this.docs.set(doc.id, structuredClone(doc));
  }
  async deleteDoc(id: string): Promise<void> {
    this.docs.delete(id);
  }
  async listTemplates(): Promise<StudioTemplate[]> {
    return [...this.templates.values()].sort((a, b) => b.createdAt - a.createdAt);
  }
  async putTemplate(template: StudioTemplate): Promise<void> {
    this.templates.set(template.id, structuredClone(template));
  }
  async deleteTemplate(id: string): Promise<void> {
    this.templates.delete(id);
  }
}

/* ------------------------------------------------------------ localStorage */

const LS_DOC = 'studyx-studio:doc:';
const LS_META = 'studyx-studio:metas';
const LS_TPL = 'studyx-studio:templates';

function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export class LocalStorageBackend implements StudioBackend {
  readonly kind = 'local' as const;

  async listMetas(): Promise<StudioDocMeta[]> {
    return lsGet<StudioDocMeta[]>(LS_META, []).sort((a, b) => b.updatedAt - a.updatedAt);
  }
  async getDoc(id: string): Promise<StudioDoc | null> {
    return lsGet<StudioDoc | null>(LS_DOC + id, null);
  }
  async putDoc(doc: StudioDoc): Promise<void> {
    localStorage.setItem(LS_DOC + doc.id, JSON.stringify(doc));
    const metas = lsGet<StudioDocMeta[]>(LS_META, []).filter((m) => m.id !== doc.id);
    metas.unshift(metaOf(doc));
    lsSet(LS_META, metas);
  }
  async deleteDoc(id: string): Promise<void> {
    localStorage.removeItem(LS_DOC + id);
    lsSet(
      LS_META,
      lsGet<StudioDocMeta[]>(LS_META, []).filter((m) => m.id !== id),
    );
  }
  async listTemplates(): Promise<StudioTemplate[]> {
    return lsGet<StudioTemplate[]>(LS_TPL, []).sort((a, b) => b.createdAt - a.createdAt);
  }
  async putTemplate(template: StudioTemplate): Promise<void> {
    const all = lsGet<StudioTemplate[]>(LS_TPL, []).filter((t) => t.id !== template.id);
    all.unshift(template);
    lsSet(LS_TPL, all);
  }
  async deleteTemplate(id: string): Promise<void> {
    lsSet(
      LS_TPL,
      lsGet<StudioTemplate[]>(LS_TPL, []).filter((t) => t.id !== id),
    );
  }
}

/* --------------------------------------------------------------- IndexedDB */

const DB_NAME = 'studyx-studio';
const DB_VERSION = 1;

function requestAsPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB indisponible'));
  });
}

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('documents')) db.createObjectStore('documents', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('metas')) db.createObjectStore('metas', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('templates')) db.createObjectStore('templates', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB inaccessible'));
    req.onblocked = () => reject(new Error('IndexedDB bloqué par un autre onglet'));
  });
}

export class IdbBackend implements StudioBackend {
  readonly kind = 'idb' as const;
  private dbPromise: Promise<IDBDatabase>;

  constructor() {
    this.dbPromise = openIdb();
  }

  private async tx<T>(store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.dbPromise;
    return new Promise<T>((resolve, reject) => {
      const t = db.transaction(store, mode);
      const req = run(t.objectStore(store));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Écriture impossible'));
      t.onabort = () => reject(t.error || new Error('Transaction interrompue'));
    });
  }

  async listMetas(): Promise<StudioDocMeta[]> {
    const all = await this.tx<StudioDocMeta[]>('metas', 'readonly', (s) => s.getAll());
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  }
  async getDoc(id: string): Promise<StudioDoc | null> {
    const doc = await this.tx<StudioDoc | undefined>('documents', 'readonly', (s) => s.get(id));
    return doc || null;
  }
  async putDoc(doc: StudioDoc): Promise<void> {
    await this.tx('documents', 'readwrite', (s) => s.put(doc));
    await this.tx('metas', 'readwrite', (s) => s.put(metaOf(doc)));
  }
  async deleteDoc(id: string): Promise<void> {
    await this.tx('documents', 'readwrite', (s) => s.delete(id));
    await this.tx('metas', 'readwrite', (s) => s.delete(id));
  }
  async listTemplates(): Promise<StudioTemplate[]> {
    const all = await this.tx<StudioTemplate[]>('templates', 'readonly', (s) => s.getAll());
    return all.sort((a, b) => b.createdAt - a.createdAt);
  }
  async putTemplate(template: StudioTemplate): Promise<void> {
    await this.tx('templates', 'readwrite', (s) => s.put(template));
  }
  async deleteTemplate(id: string): Promise<void> {
    await this.tx('templates', 'readwrite', (s) => s.delete(id));
  }
}

/* --------------------------------------------------------------- façade */

export interface StudioStorage {
  /** Kind du backend réellement utilisé (résolu à la première opération). */
  kind(): Promise<BackendKind>;
  listMetas(): Promise<StudioDocMeta[]>;
  getDoc(id: string): Promise<StudioDoc | null>;
  putDoc(doc: StudioDoc): Promise<void>;
  deleteDoc(id: string): Promise<void>;
  listTemplates(): Promise<StudioTemplate[]>;
  putTemplate(template: StudioTemplate): Promise<void>;
  deleteTemplate(id: string): Promise<void>;
}

async function autoBackend(): Promise<StudioBackend> {
  if (typeof indexedDB !== 'undefined') {
    try {
      const idb = new IdbBackend();
      await idb.listMetas();
      return idb;
    } catch {
      /* bascule */
    }
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem('studyx-studio:probe', '1');
      localStorage.removeItem('studyx-studio:probe');
      return new LocalStorageBackend();
    } catch {
      /* mode privé : bascule */
    }
  }
  return new MemoryBackend();
}

/** Crée la persistance du Studio (détection automatique ou backend imposé). */
export function createStudioStorage(preference: 'auto' | BackendKind = 'auto'): StudioStorage {
  const backendPromise: Promise<StudioBackend> =
    preference === 'memory'
      ? Promise.resolve(new MemoryBackend())
      : preference === 'local'
        ? Promise.resolve(new LocalStorageBackend())
        : preference === 'idb'
          ? Promise.resolve(new IdbBackend())
          : autoBackend();

  let resolved: StudioBackend | null = null;
  const backend = async (): Promise<StudioBackend> => {
    if (!resolved) resolved = await backendPromise;
    return resolved;
  };

  return {
    async kind() {
      return (await backend()).kind;
    },
    async listMetas() {
      return (await backend()).listMetas();
    },
    async getDoc(id: string) {
      return (await backend()).getDoc(id);
    },
    async putDoc(doc: StudioDoc) {
      return (await backend()).putDoc(doc);
    },
    async deleteDoc(id: string) {
      return (await backend()).deleteDoc(id);
    },
    async listTemplates() {
      return (await backend()).listTemplates();
    },
    async putTemplate(template: StudioTemplate) {
      return (await backend()).putTemplate(template);
    },
    async deleteTemplate(id: string) {
      return (await backend()).deleteTemplate(id);
    },
  };
}

/** Instance partagée (un seul éditeur à la fois). */
export const studioStorage = createStudioStorage();
