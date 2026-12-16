/** Panneau des calques : ordre, visibilité, verrouillage, renommage. */

import React, { useState } from 'react';
import { useStudio } from './store.ts';
import { currentPage, displayName, elementAt } from './model.ts';
import type { StudioElement } from './types.ts';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Link2,
  ListChecks,
  Lock,
  PenLine,
  Sigma,
  Square,
  Type,
} from 'lucide-react';

const ICONS: Record<string, React.ComponentType<{ size?: number }>> = {
  text: Type,
  shape: Square,
  image: ImageIcon,
  latex: Sigma,
  path: PenLine,
  connector: Link2,
  quiz: ListChecks,
};

export default function LayersPanel() {
  const doc = useStudio((s) => s.doc);
  const pageId = useStudio((s) => s.pageId);
  const selection = useStudio((s) => s.selection);
  const preview = useStudio((s) => s.preview);
  const store = useStudio.getState;
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  if (!doc) return null;
  const page = currentPage(doc, pageId);
  const rows = [...page.elements].reverse();
  const indexById = new Map(page.elements.map((el, i) => [el.id, i]));

  const commitRename = (id: string) => {
    const name = draftName.trim();
    store().update((d) => {
      const p = d.pages.find((x) => x.id === page.id) || d.pages[0];
      const el = elementAt(p, id);
      if (el) el.name = name || undefined;
    });
    setRenaming(null);
  };

  const move = (id: string, dir: 1 | -1) => {
    const i = indexById.get(id);
    if (i === undefined) return;
    store().update((d) => {
      const p = d.pages.find((x) => x.id === page.id) || d.pages[0];
      const j = i + dir;
      if (j < 0 || j >= p.elements.length) return;
      const [el] = p.elements.splice(i, 1);
      p.elements.splice(j, 0, el);
    });
  };

  const toggle = (el: StudioElement, key: 'hidden' | 'locked') => {
    store().update((d) => {
      const p = d.pages.find((x) => x.id === page.id) || d.pages[0];
      const target = elementAt(p, el.id);
      if (target) target[key] = !target[key];
    });
  };

  return (
    <div className="sx-layers">
      <div className="sx-panel-title">
        Calques <span>{page.elements.length}</span>
      </div>
      {rows.length === 0 && <p className="sx-empty">Aucun élément. Ajoute un texte, une forme ou un modèle depuis le panneau de gauche.</p>}
      <ul>
        {rows.map((el) => {
          const Icon = ICONS[el.kind] || Square;
          const selected = selection.includes(el.id);
          const idx = indexById.get(el.id) ?? 0;
          return (
            <li key={el.id} className={selected ? 'is-selected' : ''}>
              {renaming === el.id ? (
                <span className="sx-layer-main">
                  <Icon size={14} />
                  <input
                    className="sx-layer-rename"
                    autoFocus
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={() => commitRename(el.id)}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Enter') commitRename(el.id);
                      if (e.key === 'Escape') setRenaming(null);
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                  />
                </span>
              ) : (
                <button
                  className="sx-layer-main"
                  onClick={(e) => {
                    if (e.shiftKey || e.metaKey || e.ctrlKey) store().toggleSelect(el.id);
                    else store().setSelection([el.id]);
                  }}
                  title={displayName(el, idx)}
                >
                  <Icon size={14} />
                  <span className="sx-layer-name">{displayName(el, idx)}</span>
                </button>
              )}
              <span className="sx-layer-actions">
                <button
                  aria-label={el.locked ? 'Déverrouiller' : 'Verrouiller'}
                  className={el.locked ? 'is-on' : ''}
                  onClick={() => toggle(el, 'locked')}
                  disabled={preview}
                >
                  <Lock size={12} />
                </button>
                <button
                  aria-label={el.hidden ? 'Afficher' : 'Masquer'}
                  className={el.hidden ? 'is-on' : ''}
                  onClick={() => toggle(el, 'hidden')}
                  disabled={preview}
                >
                  {el.hidden ? <EyeOff size={12} /> : <Eye size={12} />}
                </button>
                <button aria-label="Monter d’un cran" onClick={() => move(el.id, 1)} disabled={preview || idx === page.elements.length - 1}>
                  <ChevronUp size={12} />
                </button>
                <button aria-label="Descendre d’un cran" onClick={() => move(el.id, -1)} disabled={preview || idx === 0}>
                  <ChevronDown size={12} />
                </button>
                <button
                  aria-label="Renommer"
                  onClick={() => {
                    setDraftName(el.name || displayName(el, idx));
                    setRenaming(el.id);
                  }}
                  disabled={preview}
                >
                  <span className="sx-rename-glyph">✎</span>
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
