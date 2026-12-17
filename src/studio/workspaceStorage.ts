import { store } from '../legacy/core/store.js';
import { metaOf, type StudioStorage } from './db.ts';
import type { StudioDoc, StudioTemplate } from './types.ts';

interface VisualStudioState {
  documents: StudioDoc[];
  templates: StudioTemplate[];
}

type Workspace = typeof store.state & { studioVisual?: VisualStudioState };
const read = (owner: Workspace = store.state): VisualStudioState => owner.studioVisual ?? { documents: [], templates: [] };
let queue = Promise.resolve();

function write(update: (state: VisualStudioState) => void): Promise<void> {
  const owner: Workspace = store.state;
  const job = queue.catch(() => {}).then(async () => {
    if (owner !== store.state) throw new Error('L’espace STUDYX a changé.');
    const previous = owner.studioVisual;
    const state = read(owner);
    const next = { documents: [...state.documents], templates: [...state.templates] };
    update(next);
    owner.studioVisual = next;
    if (await store.flush() === false) {
      owner.studioVisual = previous;
      throw new Error('Impossible d’enregistrer le document.');
    }
  });
  queue = job;
  return job;
}

export const studioStorage: StudioStorage = {
  async kind() { return 'idb'; },
  async listMetas() { return read().documents.map(metaOf).sort((a, b) => b.updatedAt - a.updatedAt); },
  async getDoc(id) { return structuredClone(read().documents.find(doc => doc.id === id) ?? null); },
  putDoc(doc) {
    const saved = structuredClone(doc);
    return write(state => { state.documents = [saved, ...state.documents.filter(item => item.id !== saved.id)]; });
  },
  deleteDoc(id) { return write(state => { state.documents = state.documents.filter(doc => doc.id !== id); }); },
  async listTemplates() { return structuredClone(read().templates).sort((a, b) => b.createdAt - a.createdAt); },
  putTemplate(template) {
    const saved = structuredClone(template);
    return write(state => { state.templates = [saved, ...state.templates.filter(item => item.id !== saved.id)]; });
  },
  deleteTemplate(id) { return write(state => { state.templates = state.templates.filter(item => item.id !== id); }); },
};
