/** Store zustand du Studio : document courant, sélection, outils, historique,
 * sauvegarde automatique IndexedDB. Singleton (un éditeur à la fois). */

import { create } from 'zustand';
import type {
  AlignAction,
  ConnectorElement,
  ElementKind,
  SaveStatus,
  StudioDoc,
  StudioDocType,
  StudioElement,
  StudioPage,
  StudioTemplate,
  StudioTool,
} from './types.ts';
import {
  alignOffsets,
  boundsOfAll,
  cloneDoc,
  connectorBox,
  currentPage,
  elementAt,
  makeElement,
  round2,
  translateElements,
  uid,
} from './model.ts';
import { emptyHistory, recordHistory, redoHistory, shouldRecord, undoHistory, type History } from './history.ts';
import { studioStorage } from './workspaceStorage.ts';
import { createDocument } from './templates.ts';

export interface DragAsset {
  kind: ElementKind | 'snippet';
  ref: string;
  label: string;
  x: number;
  y: number;
}

interface UpdateOptions {
  /** Clé de coalescence : les saisies rapprochées du même champ n’empilent qu’une entrée. */
  coalesce?: string;
  /** false = mutation transitoire (glisser) ; un snapshot explicite peut être fourni. */
  history?: StudioDoc | false;
}

interface StudioState {
  doc: StudioDoc | null;
  pageId: string | null;
  selection: string[];
  editingId: string | null;
  tool: StudioTool;
  zoom: number;
  pan: { x: number; y: number };
  viewport: { w: number; h: number };
  history: History<StudioDoc>;
  saveStatus: SaveStatus;
  savedAt: number | null;
  preview: boolean;
  grid: boolean;
  snap: boolean;
  theme: 'light' | 'dark';
  leftOpen: boolean;
  rightOpen: boolean;
  rightTab: 'props' | 'layers' | 'page';
  connectorFrom: string | null;
  dragAsset: DragAsset | null;
  toast: string | null;
  loading: boolean;

  openDoc(doc: StudioDoc): void;
  closeDoc(): void;
  newDocument(type: StudioDocType, name?: string): Promise<StudioDoc>;
  update(mutator: (doc: StudioDoc) => void, opts?: UpdateOptions): void;
  pushSnapshot(snapshot: StudioDoc): void;
  undo(): void;
  redo(): void;
  setSelection(ids: string[]): void;
  toggleSelect(id: string): void;
  clearSelection(): void;
  setEditing(id: string | null): void;
  setConnectorFrom(id: string | null): void;
  setTool(tool: StudioTool): void;
  setZoom(zoom: number, anchor?: { x: number; y: number }): void;
  zoomBy(factor: number): void;
  fitView(): void;
  setViewport(w: number, h: number): void;
  addElement(kind: ElementKind, at?: { x: number; y: number }, patch?: Record<string, unknown>): string | null;
  addElementRaw(el: StudioElement): void;
  deleteSelection(): void;
  duplicateSelection(): void;
  alignSelection(action: AlignAction): void;
  reorderSelection(direction: 'up' | 'down' | 'front' | 'back'): void;
  nudge(dx: number, dy: number): void;
  connect(fromId: string, toId: string): void;
  setPage(id: string): void;
  addPage(duplicate?: boolean): void;
  deletePage(id: string): void;
  rename(name: string): void;
  setFlag(flag: 'preview' | 'grid' | 'snap' | 'leftOpen' | 'rightOpen', value: boolean): void;
  setTheme(theme: 'light' | 'dark'): void;
  setRightTab(tab: 'props' | 'layers' | 'page'): void;
  setDragAsset(asset: DragAsset | null): void;
  notify(message: string | null): void;
  saveNow(): Promise<void>;
  flush(): Promise<void>;
  deleteDocument(id: string): Promise<void>;
  saveAsTemplate(name: string): Promise<void>;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let toastTimer: ReturnType<typeof setTimeout> | null = null;
let coalesce: { key: string; time: number } | null = null;
let dirtySeq = 0;

function scheduleSave(get: () => StudioState, set: (p: Partial<StudioState>) => void): void {
  if (saveTimer) clearTimeout(saveTimer);
  set({ saveStatus: 'dirty' });
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void get().saveNow();
  }, 600);
}

function refreshConnectorBoxes(page: StudioPage): void {
  for (const el of page.elements) {
    if (el.kind !== 'connector') continue;
    const from = elementAt(page, el.from);
    const to = elementAt(page, el.to);
    if (!from || !to) continue;
    const box = connectorBox(el, from, to);
    el.x = box.x;
    el.y = box.y;
    el.w = box.w;
    el.h = box.h;
  }
}

export const useStudio = create<StudioState>((set, get) => ({
  doc: null,
  pageId: null,
  selection: [],
  editingId: null,
  tool: 'select',
  zoom: 1,
  pan: { x: 0, y: 0 },
  viewport: { w: 1000, h: 700 },
  history: emptyHistory<StudioDoc>(),
  saveStatus: 'idle',
  savedAt: null,
  preview: false,
  grid: false,
  snap: true,
  theme: 'light',
  leftOpen: true,
  rightOpen: true,
  rightTab: 'props',
  connectorFrom: null,
  dragAsset: null,
  toast: null,
  loading: false,

  openDoc(doc) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    coalesce = null;
    set({
      doc: cloneDoc(doc),
      pageId: doc.pages[0]?.id ?? null,
      selection: [],
      editingId: null,
      tool: 'select',
      history: emptyHistory(),
      saveStatus: 'saved',
      savedAt: Date.now(),
      preview: false,
      connectorFrom: null,
      zoom: 1,
      pan: { x: 0, y: 0 },
    });
    requestAnimationFrame(() => get().fitView());
  },

  closeDoc() {
    void get().flush();
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    set({
      doc: null,
      pageId: null,
      selection: [],
      editingId: null,
      history: emptyHistory(),
      saveStatus: 'idle',
      preview: false,
      connectorFrom: null,
      toast: null,
    });
  },

  async newDocument(type, name) {
    const doc = createDocument(type, name);
    await studioStorage.putDoc(doc);
    get().openDoc(doc);
    return doc;
  },

  update(mutator, opts = {}) {
    const state = get();
    if (!state.doc || state.preview) return;
    const before = state.doc;
    const next = cloneDoc(before);
    mutator(next);
    const page = currentPage(next, get().pageId);
    refreshConnectorBoxes(page);
    next.updatedAt = Date.now();

    let history = state.history;
    const now = Date.now();
    if (opts.history !== false) {
      const snapshot = opts.history && typeof opts.history === 'object' ? opts.history : before;
      if (shouldRecord(opts.coalesce, coalesce, now)) {
        history = recordHistory(history, snapshot);
        coalesce = opts.coalesce ? { key: opts.coalesce, time: now } : null;
      } else if (opts.coalesce) {
        coalesce = { key: opts.coalesce, time: now };
      } else {
        coalesce = null;
      }
    }
    const pageId = next.pages.some((p) => p.id === get().pageId) ? get().pageId : (next.pages[0]?.id ?? null);
    set({ doc: next, history, pageId });
    scheduleSave(get, set as (p: Partial<StudioState>) => void);
  },

  pushSnapshot(snapshot) {
    const state = get();
    if (!state.doc) return;
    set({ history: recordHistory(state.history, snapshot), saveStatus: 'dirty' });
    coalesce = null;
    scheduleSave(get, set as (p: Partial<StudioState>) => void);
  },

  undo() {
    const { doc, history } = get();
    if (!doc) return;
    const r = undoHistory(history, doc);
    if (!r) return;
    coalesce = null;
    set({ doc: r.value, history: r.history, selection: [], editingId: null });
    scheduleSave(get, set as (p: Partial<StudioState>) => void);
  },

  redo() {
    const { doc, history } = get();
    if (!doc) return;
    const r = redoHistory(history, doc);
    if (!r) return;
    coalesce = null;
    set({ doc: r.value, history: r.history, selection: [], editingId: null });
    scheduleSave(get, set as (p: Partial<StudioState>) => void);
  },

  setSelection(ids) {
    set({ selection: [...new Set(ids)], editingId: null });
  },
  toggleSelect(id) {
    const sel = get().selection;
    set({
      selection: sel.includes(id) ? sel.filter((s) => s !== id) : [...sel, id],
      editingId: null,
    });
  },
  clearSelection() {
    set({ selection: [], editingId: null, connectorFrom: null });
  },
  setEditing(id) {
    set({ editingId: id, ...(id ? { preview: false } : {}) });
  },
  setConnectorFrom(id) {
    set({ connectorFrom: id, ...(id ? { tool: 'connector' as StudioTool, editingId: null } : {}) });
  },
  setTool(tool) {
    set({ tool, connectorFrom: null, editingId: null });
  },

  setZoom(zoom, anchor) {
    const z = Math.min(4, Math.max(0.08, zoom));
    const { pan, viewport } = get();
    if (anchor) {
      const wx = (anchor.x - pan.x) / get().zoom;
      const wy = (anchor.y - pan.y) / get().zoom;
      set({ zoom: z, pan: { x: anchor.x - wx * z, y: anchor.y - wy * z } });
    } else {
      const cx = viewport.w / 2;
      const cy = viewport.h / 2;
      const wx = (cx - pan.x) / get().zoom;
      const wy = (cy - pan.y) / get().zoom;
      set({ zoom: z, pan: { x: cx - wx * z, y: cy - wy * z } });
    }
  },
  zoomBy(factor) {
    get().setZoom(get().zoom * factor);
  },
  fitView() {
    const { doc, viewport } = get();
    if (!doc) return;
    const pad = 56;
    const z = Math.min((viewport.w - pad) / doc.width, (viewport.h - pad) / doc.height, 1.6);
    const zoom = Math.max(0.05, z);
    set({
      zoom,
      pan: {
        x: Math.round((viewport.w - doc.width * zoom) / 2),
        y: Math.round((viewport.h - doc.height * zoom) / 2),
      },
    });
  },
  setViewport(w, h) {
    set({ viewport: { w, h } });
  },

  addElement(kind, at, patch) {
    const state = get();
    if (!state.doc) return null;
    const el = makeElement(kind, (patch || {}) as never);
    if (at) {
      el.x = round2(at.x - el.w / 2);
      el.y = round2(at.y - el.h / 2);
    } else {
      const cx = (state.viewport.w / 2 - state.pan.x) / state.zoom;
      const cy = (state.viewport.h / 2 - state.pan.y) / state.zoom;
      el.x = round2(cx - el.w / 2);
      el.y = round2(cy - el.h / 2);
    }
    state.addElementRaw(el);
    return el.id;
  },

  addElementRaw(el) {
    get().update((doc) => {
      const page = currentPage(doc, get().pageId);
      page.elements.push(el);
    });
    set({ selection: [el.id] });
  },

  deleteSelection() {
    const { selection } = get();
    if (!selection.length) return;
    const removing = new Set(selection);
    get().update((doc) => {
      for (const page of doc.pages) {
        page.elements = page.elements.filter(
          (el) =>
            !removing.has(el.id) &&
            !(el.kind === 'connector' && (removing.has(el.from) || removing.has(el.to))),
        );
      }
    });
    set({ selection: [], editingId: null });
  },

  duplicateSelection() {
    const { selection, doc } = get();
    if (!doc || !selection.length) return;
    const page = currentPage(doc, get().pageId);
    const ids: string[] = [];
    get().update((d) => {
      const p = currentPage(d, get().pageId);
      for (const id of selection) {
        const src = elementAt(page, id);
        if (!src || src.locked) continue;
        const copy = structuredClone(src);
        copy.id = uid();
        copy.x = round2(copy.x + 16);
        copy.y = round2(copy.y + 16);
        delete copy.name;
        p.elements.push(copy);
        ids.push(copy.id);
      }
    });
    if (ids.length) set({ selection: ids });
  },

  alignSelection(action) {
    const { selection, doc } = get();
    if (!doc || !selection.length) return;
    const page = currentPage(doc, get().pageId);
    const els = selection.map((id) => elementAt(page, id)).filter((e): e is StudioElement => !!e && !e.locked);
    if (!els.length) return;
    const frame = els.length === 1 ? { x: 0, y: 0, w: doc.width, h: doc.height } : boundsOfAll(els);
    const offsets = alignOffsets(els, action, frame);
    if (!Object.keys(offsets).length) return;
    get().update((d) => {
      const p = currentPage(d, get().pageId);
      for (const el of p.elements) {
        const o = offsets[el.id];
        if (o && !el.locked) {
          el.x = o.x;
          el.y = o.y;
        }
      }
    });
  },

  reorderSelection(direction) {
    const { selection, doc } = get();
    if (!doc || selection.length !== 1) return;
    const id = selection[0];
    get().update((d) => {
      const p = currentPage(d, get().pageId);
      const i = p.elements.findIndex((e) => e.id === id);
      if (i < 0) return;
      const [el] = p.elements.splice(i, 1);
      const target =
        direction === 'up'
          ? Math.min(p.elements.length, i + 1)
          : direction === 'down'
            ? Math.max(0, i - 1)
            : direction === 'front'
              ? p.elements.length
              : 0;
      p.elements.splice(target, 0, el);
    });
  },

  nudge(dx, dy) {
    get().update(
      (doc) => {
        const page = currentPage(doc, get().pageId);
        translateElements(page.elements, get().selection, dx, dy);
      },
      { coalesce: 'nudge' },
    );
  },

  connect(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    const el = makeElement('connector', { from: fromId, to: toId } as never) as ConnectorElement;
    get().update((doc) => {
      const page = currentPage(doc, get().pageId);
      const from = elementAt(page, fromId);
      const to = elementAt(page, toId);
      if (!from || !to) return;
      const box = connectorBox(el, from, to);
      el.x = box.x;
      el.y = box.y;
      el.w = box.w;
      el.h = box.h;
      page.elements.push(el);
    });
    set({ selection: [el.id], connectorFrom: null, tool: 'select' });
  },

  setPage(id) {
    set({ pageId: id, selection: [], editingId: null });
    get().fitView();
  },

  addPage(duplicate) {
    const { doc, pageId } = get();
    if (!doc) return;
    const source = currentPage(doc, pageId);
    get().update((d) => {
      const copy: StudioPage = duplicate
        ? { ...structuredClone(source), id: uid('page'), name: `${source.name} (copie)` }
        : { id: uid('page'), name: `Page ${d.pages.length + 1}`, elements: [] };
      d.pages.push(copy);
      set({ pageId: copy.id, selection: [] });
    });
    get().fitView();
  },

  deletePage(id) {
    const { doc } = get();
    if (!doc || doc.pages.length <= 1) return;
    get().update((d) => {
      d.pages = d.pages.filter((p) => p.id !== id);
    });
    const next = get().doc;
    if (next && !next.pages.some((p) => p.id === get().pageId)) {
      set({ pageId: next.pages[0].id, selection: [] });
    }
  },

  rename(name) {
    get().update(
      (doc) => {
        doc.name = name;
      },
      { coalesce: 'doc-name' },
    );
  },

  setFlag(flag, value) {
    set({ [flag]: value } as Partial<StudioState>);
    if (flag === 'preview' && value) set({ selection: [], editingId: null, connectorFrom: null });
  },
  setTheme(theme) {
    set({ theme });
  },
  setRightTab(tab) {
    set({ rightTab: tab, rightOpen: true });
  },
  setDragAsset(asset) {
    set({ dragAsset: asset });
  },

  notify(message) {
    set({ toast: message });
    if (toastTimer) clearTimeout(toastTimer);
    if (message) {
      toastTimer = setTimeout(() => set({ toast: null }), 3200);
    }
  },

  async saveNow() {
    const doc = get().doc;
    if (!doc) return;
    const seq = ++dirtySeq;
    set({ saveStatus: 'saving' });
    try {
      await studioStorage.putDoc(doc);
      if (seq === dirtySeq) set({ saveStatus: 'saved', savedAt: Date.now() });
    } catch {
      if (seq === dirtySeq) set({ saveStatus: 'error' });
    }
  },

  async flush() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
      await get().saveNow();
    }
  },

  async deleteDocument(id) {
    await studioStorage.deleteDoc(id);
    if (get().doc?.id === id) get().closeDoc();
  },

  async saveAsTemplate(name) {
    const doc = get().doc;
    if (!doc) return;
    const template: StudioTemplate = {
      id: uid('tpl'),
      name: name.trim() || doc.name,
      type: doc.type,
      createdAt: Date.now(),
      pages: structuredClone(doc.pages),
      width: doc.width,
      height: doc.height,
      background: doc.background,
      accent: doc.accent,
    };
    await studioStorage.putTemplate(template);
    get().notify(`Modèle « ${template.name} » enregistré sur cet appareil.`);
  },
}));

/* --------------------------------------------------------------- sélecteurs */

export function useCurrentPage(): StudioPage | null {
  const doc = useStudio((s) => s.doc);
  const pageId = useStudio((s) => s.pageId);
  if (!doc) return null;
  return currentPage(doc, pageId);
}

export function selectedElements(doc: StudioPage | null, selection: string[]): StudioElement[] {
  if (!doc) return [];
  return selection.map((id) => elementAt(doc, id)).filter((e): e is StudioElement => !!e);
}

