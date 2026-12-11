/** Index de recherche local (alimenté à l'amorçage et tenu à jour par les modules). */
import { getDB } from '../database/db';
import { fuzzyScore } from '../../intelligence';
import type { SearchDoc, TimelineModule } from '../types';

export interface SearchHit {
  doc: SearchDoc;
  score: number;
}

export async function search(
  query: string,
  opts: { modules?: TimelineModule[]; limit?: number } = {},
): Promise<SearchHit[]> {
  const db = getDB();
  const docs = await db.searchIndex.toArray();
  const q = query.trim();
  if (!q) {
    return docs
      .filter((d) => !opts.modules || opts.modules.includes(d.module))
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, opts.limit ?? 10)
      .map((doc) => ({ doc, score: 0 }));
  }
  const hits: SearchHit[] = [];
  for (const doc of docs) {
    if (opts.modules && !opts.modules.includes(doc.module)) continue;
    const titleScore = fuzzyScore(q, doc.title) * 1.6;
    const subtitleScore = doc.subtitle ? fuzzyScore(q, doc.subtitle) : 0;
    const bodyScore = doc.body ? fuzzyScore(q, doc.body) * 0.5 : 0;
    const score = Math.max(titleScore, subtitleScore, bodyScore);
    if (score > 0) hits.push({ doc, score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, opts.limit ?? 20);
}

export async function indexDocument(doc: Omit<SearchDoc, 'updatedAt'> & { updatedAt?: number }): Promise<void> {
  await getDB().searchIndex.put({ ...doc, updatedAt: doc.updatedAt ?? Date.now() });
}

export async function removeDocument(id: string): Promise<void> {
  await getDB().searchIndex.delete(id);
}
