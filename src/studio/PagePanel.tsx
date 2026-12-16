/** Panneau « Page » : fond, format, grille, pages du document. */

import React from 'react';
import { useStudio } from './store.ts';
import { currentPage } from './model.ts';
import { Plus, Copy, Trash2 } from 'lucide-react';

const SIZE_PRESETS: { label: string; w: number; h: number }[] = [
  { label: 'A4 portrait', w: 794, h: 1123 },
  { label: 'A4 paysage', w: 1123, h: 794 },
  { label: '16:9', w: 1280, h: 720 },
  { label: '4:3', w: 1024, h: 768 },
  { label: 'Carré', w: 1000, h: 1000 },
];

export default function PagePanel() {
  const doc = useStudio((s) => s.doc);
  const pageId = useStudio((s) => s.pageId);
  const grid = useStudio((s) => s.grid);
  const snap = useStudio((s) => s.snap);
  const preview = useStudio((s) => s.preview);
  const store = useStudio.getState;
  if (!doc) return null;
  const page = currentPage(doc, pageId);
  const bg = page.background || doc.background;

  return (
    <div className="sx-page-panel">
      <div className="sx-panel-title">Page & document</div>

      <label className="sx-field">
        Nom de la page
        <input
          className="sx-input"
          value={page.name}
          disabled={preview}
          onChange={(e) =>
            store().update(
              (d) => {
                const p = d.pages.find((x) => x.id === page.id);
                if (p) p.name = e.target.value;
              },
              { coalesce: 'page-name' },
            )
          }
        />
      </label>

      <div className="sx-field">
        Fond de la page
        <span className="sx-inline">
          <input
            type="color"
            aria-label="Couleur de fond"
            value={bg}
            disabled={preview}
            onChange={(e) =>
              store().update((d) => {
                const p = d.pages.find((x) => x.id === page.id);
                if (p) p.background = e.target.value;
              })
            }
          />
          <button
            className="sx-btn"
            disabled={preview}
            onClick={() =>
              store().update((d) => {
                for (const p of d.pages) p.background = bg;
              })
            }
          >
            Appliquer à toutes les pages
          </button>
        </span>
      </div>

      <div className="sx-field">
        Format
        <span className="sx-chips">
          {SIZE_PRESETS.map((s) => (
            <button
              key={s.label}
              className="sx-chip"
              disabled={preview}
              data-on={doc.width === s.w && doc.height === s.h || undefined}
              onClick={() =>
                store().update((d) => {
                  d.width = s.w;
                  d.height = s.h;
                })
              }
            >
              {s.label}
            </button>
          ))}
        </span>
        <span className="sx-inline">
          <label className="sx-mini">
            Larg.
            <input
              className="sx-input"
              type="number"
              min={200}
              max={6000}
              value={doc.width}
              disabled={preview}
              onChange={(e) =>
                store().update(
                  (d) => {
                    d.width = Math.max(200, Math.min(6000, Number(e.target.value) || d.width));
                  },
                  { coalesce: 'doc-w' },
                )
              }
            />
          </label>
          <label className="sx-mini">
            Haut.
            <input
              className="sx-input"
              type="number"
              min={200}
              max={6000}
              value={doc.height}
              disabled={preview}
              onChange={(e) =>
                store().update(
                  (d) => {
                    d.height = Math.max(200, Math.min(6000, Number(e.target.value) || d.height));
                  },
                  { coalesce: 'doc-h' },
                )
              }
            />
          </label>
        </span>
      </div>

      <div className="sx-field">
        Affichage
        <span className="sx-inline">
          <button className="sx-chip" aria-pressed={grid} data-on={grid || undefined} onClick={() => store().setFlag('grid', !grid)}>
            Grille 20 px
          </button>
          <button className="sx-chip" aria-pressed={snap} data-on={snap || undefined} onClick={() => store().setFlag('snap', !snap)}>
            Aimantation
          </button>
        </span>
      </div>

      <div className="sx-field">
        Pages ({doc.pages.length})
        <ul className="sx-page-list">
          {doc.pages.map((p, i) => (
            <li key={p.id} data-on={p.id === page.id || undefined}>
              <button className="sx-page-open" onClick={() => store().setPage(p.id)}>
                <b>{i + 1}</b> {p.name}
              </button>
              <button
                aria-label={`Dupliquer ${p.name}`}
                disabled={preview}
                onClick={() => {
                  store().setPage(p.id);
                  store().addPage(true);
                }}
              >
                <Copy size={13} />
              </button>
              <button
                aria-label={`Supprimer ${p.name}`}
                disabled={preview || doc.pages.length <= 1}
                onClick={() => {
                  if (confirm(`Supprimer la page « ${p.name} » ?`)) store().deletePage(p.id);
                }}
              >
                <Trash2 size={13} />
              </button>
            </li>
          ))}
        </ul>
        <button className="sx-btn" disabled={preview} onClick={() => store().addPage(false)}>
          <Plus size={13} /> Ajouter une page
        </button>
      </div>
    </div>
  );
}
