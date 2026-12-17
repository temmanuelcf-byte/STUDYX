/** Panneau d’insertion : éléments, compositions prêtes à glisser, modèles perso. */

import React, { useEffect, useState } from 'react';
import { useStudio } from './store.ts';
import { SNIPPETS } from './templates.ts';
import type { ElementKind, StudioTemplate } from './types.ts';
import { studioStorage } from './workspaceStorage.ts';
import { beginPanelDrag } from './dnd.ts';
import { Sigma, Image as ImageIcon, ListChecks, Type } from 'lucide-react';

const SHAPES: { kind: string; label: string; glyph: React.ReactNode }[] = [
  { kind: 'rect', label: 'Rectangle', glyph: <rect x="2" y="5" width="20" height="14" fill="currentColor" /> },
  { kind: 'round', label: 'Arrondi', glyph: <rect x="2" y="5" width="20" height="14" rx="5" fill="currentColor" /> },
  { kind: 'ellipse', label: 'Ellipse', glyph: <ellipse cx="12" cy="12" rx="10" ry="7.5" fill="currentColor" /> },
  { kind: 'triangle', label: 'Triangle', glyph: <polygon points="12,3 22,21 2,21" fill="currentColor" /> },
  { kind: 'diamond', label: 'Losange', glyph: <polygon points="12,2 22,12 12,22 2,12" fill="currentColor" /> },
  { kind: 'star', label: 'Étoile', glyph: <polygon points="12,2 14.5,9 22,9.5 16.5,14.5 18.5,22 12,18 5.5,22 7.5,14.5 2,9.5 9.5,9" fill="currentColor" /> },
  { kind: 'arrow', label: 'Flèche', glyph: <polygon points="2,8 14,8 14,3 23,12 14,21 14,16 2,16" fill="currentColor" /> },
];

function useTemplates(): StudioTemplate[] {
  const [list, setList] = useState<StudioTemplate[]>([]);
  useEffect(() => {
    let alive = true;
    studioStorage
      .listTemplates()
      .then((t) => alive && setList(t))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return list;
}

export default function LeftPanel() {
  const preview = useStudio((s) => s.preview);
  const store = useStudio.getState;
  const templates = useTemplates();

  const startDrag = (e: React.PointerEvent, kind: ElementKind | 'snippet', ref: string, label: string) => {
    if (preview) return;
    beginPanelDrag(e, { kind, ref, label, x: e.clientX, y: e.clientY });
  };

  const addImage = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return store().notify('Format d’image non pris en charge.');
    if (file.size > 4e6) return store().notify('Image de 4 Mo maximum.');
    const r = new FileReader();
    r.onload = () => store().addElement('image', undefined, { src: String(r.result) });
    r.readAsDataURL(file);
  };

  return (
    <div className="sx-left-scroll">
      <div className="sx-panel-title">Éléments</div>
      <div className="sx-asset-grid">
        <button className="sx-asset" disabled={preview} onPointerDown={(e) => startDrag(e, 'text', 'text', 'Texte')}>
          <Type size={17} />
          Texte
        </button>
        <button className="sx-asset" disabled={preview} onPointerDown={(e) => startDrag(e, 'latex', 'latex', 'Formule')}>
          <Sigma size={17} />
          Formule
        </button>
        <button className="sx-asset" disabled={preview} onPointerDown={(e) => startDrag(e, 'quiz', 'quiz', 'Quiz')}>
          <ListChecks size={17} />
          Quiz
        </button>
        <label className="sx-asset">
          <ImageIcon size={17} />
          Image
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            disabled={preview}
            onChange={(e) => {
              addImage(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      <div className="sx-panel-title">Formes</div>
      <div className="sx-shape-grid">
        {SHAPES.map((s) => (
          <button
            key={s.kind}
            title={s.label}
            aria-label={`Ajouter ${s.label}`}
            className="sx-shape-btn"
            disabled={preview}
            onPointerDown={(e) => startDrag(e, 'shape', s.kind, s.label)}
           
          >
            <svg width="24" height="24" viewBox="0 0 24 24">
              {s.glyph}
            </svg>
          </button>
        ))}
      </div>

      <div className="sx-panel-title">Compositions</div>
      <ul className="sx-snippets">
        {SNIPPETS.map((s) => (
          <li key={s.id}>
            <button
              className="sx-snippet"
              disabled={preview}
              onPointerDown={(e) => startDrag(e, 'snippet', s.id, s.label)}
             
            >
              <b>{s.label}</b>
              <small>{s.desc}</small>
            </button>
          </li>
        ))}
      </ul>

      <div className="sx-panel-title">Mes modèles</div>
      {templates.length === 0 ? (
        <p className="sx-empty">Enregistre un document comme modèle depuis la barre du haut pour le retrouver ici.</p>
      ) : (
        <ul className="sx-snippets">
          {templates.map((t) => (
            <li key={t.id}>
              <button
                className="sx-snippet"
                disabled={preview}
                onClick={() => {
                  store().update((d) => {
                    d.pages.push(...structuredClone(t.pages));
                  });
                  const pages = store().doc?.pages || [];
                  store().setPage(pages[pages.length - 1].id);
                  store().notify(`Modèle « ${t.name} » ajouté en fin de document.`);
                }}
              >
                <b>{t.name}</b>
                <small>{t.pages.length} page(s) · modèle perso</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
