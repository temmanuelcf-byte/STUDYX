/** Panneau de propriétés contextuel : transforme, style, contenu selon le type. */

import React from 'react';
import { useStudio } from './store.ts';
import { currentPage, elementAt, fontStacks, KIND_LABEL, SHAPE_LABEL, quizFeedback } from './model.ts';
import type { AlignAction, StudioElement, StudioTool } from './types.ts';
import { renderLatex } from './latex.ts';
import { Link2, Copy, Trash2, Lock, Unlock } from 'lucide-react';

const SHAPE_KINDS = ['rect', 'round', 'ellipse', 'triangle', 'diamond', 'star', 'arrow'] as const;
const FONT_WEIGHTS = [
  { v: 400, l: 'Normal' },
  { v: 500, l: 'Moyen' },
  { v: 600, l: 'Semi-gras' },
  { v: 700, l: 'Gras' },
  { v: 800, l: 'Très gras' },
];
const LATEX_SAMPLES: [string, string][] = [
  ['Carré', 'a^{2} + b^{2} = c^{2}'],
  ['Relativité', 'E = mc^{2}'],
  ['Quadratique', 'x = \\frac{-b \\pm \\sqrt{b^{2} - 4ac}}{2a}'],
  ['Intégrale', '\\int_{0}^{1} x^{2}\\,dx'],
  ['Eau', 'H_{2}O'],
  ['Somme', '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}'],
];

const ALIGN_BUTTONS: { a: AlignAction; label: string; title: string }[] = [
  { a: 'left', label: '⇤', title: 'Aligner à gauche' },
  { a: 'centerH', label: '⇔', title: 'Centrer horizontalement' },
  { a: 'right', label: '⇥', title: 'Aligner à droite' },
  { a: 'top', label: '⤒', title: 'Aligner en haut' },
  { a: 'middleV', label: '⇕', title: 'Centrer verticalement' },
  { a: 'bottom', label: '⤓', title: 'Aligner en bas' },
  { a: 'distH', label: '⇹', title: 'Répartir horizontalement' },
  { a: 'distV', label: '⇳', title: 'Répartir verticalement' },
];

function shapeGlyph(kind: string): React.ReactNode {
  const common = { fill: 'currentColor' };
  switch (kind) {
    case 'rect':
      return <rect x="2" y="4" width="20" height="16" {...common} />;
    case 'round':
      return <rect x="2" y="4" width="20" height="16" rx="5" {...common} />;
    case 'ellipse':
      return <ellipse cx="12" cy="12" rx="10" ry="8" {...common} />;
    case 'triangle':
      return <polygon points="12,3 22,21 2,21" {...common} />;
    case 'diamond':
      return <polygon points="12,2 22,12 12,22 2,12" {...common} />;
    case 'star':
      return <polygon points="12,2 14.5,9 22,9.5 16.5,14.5 18.5,22 12,18 5.5,22 7.5,14.5 2,9.5 9.5,9" {...common} />;
    case 'arrow':
      return <polygon points="2,8 14,8 14,3 23,12 14,21 14,16 2,16" {...common} />;
    default:
      return null;
  }
}

export default function PropertiesPanel() {
  const doc = useStudio((s) => s.doc);
  const pageId = useStudio((s) => s.pageId);
  const selection = useStudio((s) => s.selection);
  const preview = useStudio((s) => s.preview);
  const connectorFrom = useStudio((s) => s.connectorFrom);
  const editingId = useStudio((s) => s.editingId);
  const store = useStudio.getState;
  if (!doc) return null;
  const page = currentPage(doc, pageId);
  const els = selection.map((id) => elementAt(page, id)).filter((e): e is StudioElement => !!e);
  const el = els[0];
  const disabled = preview;

  const patch = (values: Partial<StudioElement>, coalesceKey?: string) => {
    if (!el) return;
    store().update(
      (d) => {
        const p = d.pages.find((x) => x.id === page.id) || d.pages[0];
        for (const id of selection) {
          const target = elementAt(p, id);
          if (target && !target.locked) Object.assign(target, values);
        }
      },
      coalesceKey ? { coalesce: coalesceKey } : undefined,
    );
  };

  if (!el) {
    return (
      <div className="sx-props">
        <div className="sx-panel-title">Propriétés</div>
        <p className="sx-empty">
          Sélectionne un élément sur la page pour modifier son contenu, ses couleurs et sa position.
          <br />
          <br />
          Double-clique un texte ou une forme pour l’éditer directement.
        </p>
      </div>
    );
  }

  const multi = els.length > 1;

  const numField = (
    label: string,
    apply: (v: number) => void,
    value: number,
    opts: { step?: number; min?: number; max?: number; key?: string } = {},
  ) => (
    <label className="sx-mini">
      {label}
      <input
        className="sx-input"
        type="number"
        step={opts.step ?? 1}
        min={opts.min}
        max={opts.max}
        value={Number.isFinite(value) ? Math.round(value * 100) / 100 : 0}
        disabled={disabled}
        onChange={(e) => apply(Number(e.target.value))}
      />
    </label>
  );

  return (
    <div className="sx-props">
      <div className="sx-panel-title">
        Propriétés <span>{multi ? `${els.length} éléments` : KIND_LABEL[el.kind]}</span>
      </div>

      {connectorFrom && (
        <div className="sx-banner">
          <Link2 size={13} /> Liaison depuis « {elementAt(page, connectorFrom)?.name || KIND_LABEL[elementAt(page, connectorFrom)?.kind || 'shape']} » — clique la cible sur la page.
          <button className="sx-chip" onClick={() => store().setConnectorFrom(null)}>
            Annuler
          </button>
        </div>
      )}

      {/* ---------------------------------------------------------- nom */}
      {!multi && (
        <label className="sx-field">
          Nom dans les calques
          <input
            className="sx-input"
            value={el.name || ''}
            placeholder={KIND_LABEL[el.kind]}
            disabled={disabled}
            onChange={(e) => patch({ name: e.target.value || undefined }, 'el-name')}
          />
        </label>
      )}

      {/* ----------------------------------------------------- transforme */}
      <div className="sx-section">Transforme</div>
      <div className="sx-grid2">
        {numField('X', (v) => patch({ x: v }, 'el-x'), el.x, { key: 'x' })}
        {numField('Y', (v) => patch({ y: v }, 'el-y'), el.y, { key: 'y' })}
        {numField('Larg.', (v) => patch({ w: Math.max(8, v) }, 'el-w'), el.w)}
        {numField('Haut.', (v) => patch({ h: Math.max(8, v) }, 'el-h'), el.h)}
        {numField('Rotation °', (v) => patch({ rotation: ((v % 360) + 360) % 360 }, 'el-rot'), el.rotation)}
        <label className="sx-mini">
          Opacité %
          <input
            className="sx-input"
            type="number"
            min={0}
            max={100}
            value={Math.round(el.opacity * 100)}
            disabled={disabled}
            onChange={(e) => patch({ opacity: Math.max(0, Math.min(100, Number(e.target.value))) / 100 }, 'el-op')}
          />
        </label>
      </div>

      {/* ------------------------------------------------------ alignement */}
      <div className="sx-section">Alignement {multi ? '(sélection)' : '(page)'}</div>
      <div className="sx-align-row">
        {ALIGN_BUTTONS.map((b) => (
          <button
            key={b.a}
            title={b.title}
            aria-label={b.title}
            className="sx-icon-btn"
            disabled={disabled || (b.a.startsWith('dist') && els.length < 3)}
            onClick={() => store().alignSelection(b.a)}
          >
            {b.label}
          </button>
        ))}
      </div>

      {/* ---------------------------------------------------------- ordre */}
      {!multi && (
        <>
          <div className="sx-section">Ordre & verrouillage</div>
          <div className="sx-align-row">
            <button className="sx-icon-btn" title="Premier plan" aria-label="Premier plan" disabled={disabled} onClick={() => store().reorderSelection('front')}>
              ⤒
            </button>
            <button className="sx-icon-btn" title="Monter" aria-label="Monter" disabled={disabled} onClick={() => store().reorderSelection('up')}>
              ↑
            </button>
            <button className="sx-icon-btn" title="Descendre" aria-label="Descendre" disabled={disabled} onClick={() => store().reorderSelection('down')}>
              ↓
            </button>
            <button className="sx-icon-btn" title="Arrière plan" aria-label="Arrière plan" disabled={disabled} onClick={() => store().reorderSelection('back')}>
              ⤓
            </button>
            <button
              className="sx-icon-btn"
              title={el.locked ? 'Déverrouiller' : 'Verrouiller'}
              aria-label={el.locked ? 'Déverrouiller' : 'Verrouiller'}
              data-on={el.locked || undefined}
              disabled={disabled}
              onClick={() => patch({ locked: !el.locked })}
            >
              {el.locked ? <Lock size={14} /> : <Unlock size={14} />}
            </button>
          </div>
        </>
      )}

      {/* --------------------------------------------------- selon le type */}
      {el.kind === 'text' && !multi && (
        <>
          <div className="sx-section">Texte</div>
          <textarea
            className="sx-input sx-textarea"
            rows={4}
            value={el.text}
            disabled={disabled}
            onChange={(e) => patch({ text: e.target.value }, `text:${el.id}`)}
          />
          <div className="sx-grid2">
            <label className="sx-mini">
              Taille
              <input
                className="sx-input"
                type="number"
                min={6}
                max={320}
                value={el.fontSize}
                disabled={disabled}
                onChange={(e) => patch({ fontSize: Math.max(6, Number(e.target.value) || 6) }, 'fs')}
              />
            </label>
            <label className="sx-mini">
              Graisse
              <select className="sx-input" value={el.fontWeight} disabled={disabled} onChange={(e) => patch({ fontWeight: Number(e.target.value) })}>
                {FONT_WEIGHTS.map((w) => (
                  <option key={w.v} value={w.v}>
                    {w.l}
                  </option>
                ))}
              </select>
            </label>
            <label className="sx-mini sx-span2">
              Police
              <select className="sx-input" value={el.fontFamily} disabled={disabled} onChange={(e) => patch({ fontFamily: e.target.value })}>
                {fontStacks().map((f) => (
                  <option key={f} value={f}>
                    {f.split(',')[0].replace(/"/g, '')}
                  </option>
                ))}
              </select>
            </label>
            <label className="sx-mini">
              Interligne
              <input
                className="sx-input"
                type="number"
                step={0.05}
                min={0.8}
                max={3}
                value={el.lineHeight}
                disabled={disabled}
                onChange={(e) => patch({ lineHeight: Math.max(0.8, Number(e.target.value) || 1.35) }, 'lh')}
              />
            </label>
            <label className="sx-mini">
              Couleur
              <input type="color" aria-label="Couleur du texte" value={el.color} disabled={disabled} onChange={(e) => patch({ color: e.target.value })} />
            </label>
          </div>
          <div className="sx-align-row">
            {(['left', 'center', 'right'] as const).map((a) => (
              <button key={a} className="sx-chip" data-on={el.align === a || undefined} disabled={disabled} onClick={() => patch({ align: a })}>
                {a === 'left' ? 'Gauche' : a === 'center' ? 'Centré' : 'Droite'}
              </button>
            ))}
            <button className="sx-chip" data-on={el.italic || undefined} disabled={disabled} onClick={() => patch({ italic: !el.italic })}>
              <i>I</i>
            </button>
            <button className="sx-chip" data-on={el.underline || undefined} disabled={disabled} onClick={() => patch({ underline: !el.underline })}>
              <u>Souligné</u>
            </button>
          </div>
        </>
      )}

      {el.kind === 'shape' && !multi && (
        <>
          <div className="sx-section">Forme</div>
          <div className="sx-shape-grid">
            {SHAPE_KINDS.map((k) => (
              <button
                key={k}
                title={SHAPE_LABEL[k]}
                aria-label={SHAPE_LABEL[k]}
                className="sx-shape-btn"
                data-on={el.shape === k || undefined}
                disabled={disabled}
                onClick={() => patch({ shape: k })}
              >
                <svg width="24" height="24" viewBox="0 0 24 24">
                  {shapeGlyph(k)}
                </svg>
              </button>
            ))}
          </div>
          <div className="sx-grid2">
            <label className="sx-mini">
              Remplissage
              <input type="color" aria-label="Couleur de remplissage" value={el.fill} disabled={disabled} onChange={(e) => patch({ fill: e.target.value })} />
            </label>
            <label className="sx-mini">
              Contour
              <input type="color" aria-label="Couleur du contour" value={el.stroke} disabled={disabled} onChange={(e) => patch({ stroke: e.target.value })} />
            </label>
            {numField('Épaisseur', (v) => patch({ strokeWidth: Math.max(0, v) }, 'sw'), el.strokeWidth, { min: 0, max: 40 })}
            {el.shape === 'round' &&
              numField('Rayon', (v) => patch({ radius: Math.max(0, v) }, 'rad'), el.radius, { min: 0, max: 200 })}
          </div>
          <div className="sx-section">Libellé</div>
          <textarea
            className="sx-input sx-textarea"
            rows={3}
            placeholder="Texte à l’intérieur de la forme (Entrée = saut de ligne)"
            value={el.label}
            disabled={disabled}
            onChange={(e) => patch({ label: e.target.value }, `label:${el.id}`)}
          />
          <div className="sx-grid2">
            {numField('Taille', (v) => patch({ labelSize: Math.max(6, v) }, 'lfs'), el.labelSize, { min: 6, max: 200 })}
            <label className="sx-mini">
              Couleur
              <input type="color" aria-label="Couleur du libellé" value={el.labelColor} disabled={disabled} onChange={(e) => patch({ labelColor: e.target.value })} />
            </label>
          </div>
        </>
      )}

      {el.kind === 'image' && !multi && (
        <>
          <div className="sx-section">Image</div>
          <div className="sx-inline">
            <label className="sx-btn" data-busy={undefined}>
              Remplacer…
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                disabled={disabled}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  if (f.size > 4e6) return store().notify('Image de 4 Mo maximum.');
                  const r = new FileReader();
                  r.onload = () => patch({ src: String(r.result) });
                  r.readAsDataURL(f);
                }}
              />
            </label>
            <button className="sx-chip" disabled={disabled || !el.src} onClick={() => patch({ src: '' })}>
              Retirer
            </button>
          </div>
          <div className="sx-grid2">
            <label className="sx-mini">
              Remplissage
              <select className="sx-input" value={el.fit} disabled={disabled} onChange={(e) => patch({ fit: e.target.value as 'cover' | 'contain' })}>
                <option value="cover">Recadrer (cover)</option>
                <option value="contain">Contenir (contain)</option>
              </select>
            </label>
            {numField('Coins arrondis', (v) => patch({ radius: Math.max(0, v) }, 'irad'), el.radius, { min: 0, max: 200 })}
          </div>
        </>
      )}

      {el.kind === 'latex' && !multi && (
        <>
          <div className="sx-section">Formule LaTeX</div>
          <textarea
            className="sx-input sx-textarea"
            rows={3}
            spellCheck={false}
            placeholder="Ex. : x = \\frac{-b \\pm \\sqrt{b^{2}-4ac}}{2a}"
            value={el.source}
            autoFocus={editingId === el.id}
            disabled={disabled}
            onChange={(e) => patch({ source: e.target.value }, `latex:${el.id}`)}
          />
          <div className="sx-latex-preview" aria-label="Aperçu de la formule" dangerouslySetInnerHTML={{ __html: renderLatex(el.source, true) }} />
          <span className="sx-chips">
            {LATEX_SAMPLES.map(([label, src]) => (
              <button key={label} className="sx-chip" disabled={disabled} onClick={() => patch({ source: src })}>
                {label}
              </button>
            ))}
          </span>
          <div className="sx-grid2">
            {numField('Taille', (v) => patch({ fontSize: Math.max(8, v) }, 'ltx-fs'), el.fontSize, { min: 8, max: 240 })}
            <label className="sx-mini">
              Couleur
              <input type="color" aria-label="Couleur de la formule" value={el.color} disabled={disabled} onChange={(e) => patch({ color: e.target.value })} />
            </label>
          </div>
        </>
      )}

      {el.kind === 'path' && !multi && (
        <>
          <div className="sx-section">Tracé manuscrit</div>
          <div className="sx-grid2">
            <label className="sx-mini">
              Couleur
              <input type="color" aria-label="Couleur du tracé" value={el.stroke} disabled={disabled} onChange={(e) => patch({ stroke: e.target.value })} />
            </label>
            {numField('Épaisseur', (v) => patch({ strokeWidth: Math.max(1, v) }, 'pw'), el.strokeWidth, { min: 1, max: 40 })}
          </div>
          <p className="sx-hint">Dessine de nouveaux tracés avec l’outil Stylo (P). Le tracé se met à l’échelle avec la boîte.</p>
        </>
      )}

      {el.kind === 'connector' && !multi && (
        <>
          <div className="sx-section">Lien</div>
          <label className="sx-field">
            Depuis
            <select className="sx-input" value={el.from} disabled={disabled} onChange={(e) => patch({ from: e.target.value })}>
              <option value="">— choisir —</option>
              {page.elements
                .filter((x) => x.id !== el.id && x.kind !== 'connector')
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name || KIND_LABEL[x.kind]}
                  </option>
                ))}
            </select>
          </label>
          <label className="sx-field">
            Vers
            <select className="sx-input" value={el.to} disabled={disabled} onChange={(e) => patch({ to: e.target.value })}>
              <option value="">— choisir —</option>
              {page.elements
                .filter((x) => x.id !== el.id && x.kind !== 'connector')
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name || KIND_LABEL[x.kind]}
                  </option>
                ))}
            </select>
          </label>
          <div className="sx-align-row">
            <button className="sx-chip" data-on={el.curve || undefined} disabled={disabled} onClick={() => patch({ curve: !el.curve })}>
              Courbe
            </button>
            <button className="sx-chip" data-on={el.arrowEnd || undefined} disabled={disabled} onClick={() => patch({ arrowEnd: !el.arrowEnd })}>
              Flèche finale
            </button>
            <button className="sx-chip" data-on={el.arrowStart || undefined} disabled={disabled} onClick={() => patch({ arrowStart: !el.arrowStart })}>
              Flèche initiale
            </button>
          </div>
          <div className="sx-grid2">
            <label className="sx-mini">
              Couleur
              <input type="color" aria-label="Couleur du lien" value={el.stroke} disabled={disabled} onChange={(e) => patch({ stroke: e.target.value })} />
            </label>
            {numField('Épaisseur', (v) => patch({ strokeWidth: Math.max(1, v) }, 'cw'), el.strokeWidth, { min: 1, max: 30 })}
          </div>
          <label className="sx-field">
            Étiquette
            <input
              className="sx-input"
              value={el.label}
              placeholder="ex. « provoque »"
              disabled={disabled}
              onChange={(e) => patch({ label: e.target.value }, 'clabel')}
            />
          </label>
        </>
      )}

      {el.kind === 'quiz' && !multi && (
        <>
          <div className="sx-section">Question de quiz</div>
          <textarea
            className="sx-input sx-textarea"
            rows={2}
            value={el.question}
            disabled={disabled}
            onChange={(e) => patch({ question: e.target.value }, `q:${el.id}`)}
          />
          <div className="sx-section">Réponses</div>
          <ul className="sx-answers">
            {el.answers.map((a, i) => (
              <li key={i}>
                <input
                  type="radio"
                  name={`sx-correct-${el.id}`}
                  aria-label={`Réponse ${i + 1} correcte`}
                  checked={el.correct === i}
                  disabled={disabled}
                  onChange={() => patch({ correct: i })}
                />
                <input
                  className="sx-input"
                  value={a}
                  disabled={disabled}
                  onChange={(e) => {
                    const answers = [...el.answers];
                    answers[i] = e.target.value;
                    patch({ answers }, `qa:${el.id}`);
                  }}
                />
                <button
                  aria-label={`Retirer la réponse ${i + 1}`}
                  className="sx-icon-btn"
                  disabled={disabled || el.answers.length <= 1}
                  onClick={() => {
                    const answers = el.answers.filter((_, j) => j !== i);
                    patch({ answers, correct: el.correct === i ? -1 : el.correct > i ? el.correct - 1 : el.correct });
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </li>
            ))}
          </ul>
          <div className="sx-align-row">
            <button className="sx-chip" disabled={disabled || el.answers.length >= 8} onClick={() => patch({ answers: [...el.answers, `Réponse ${el.answers.length + 1}`] })}>
              + Ajouter une réponse
            </button>
            <button className="sx-chip" data-on={el.correct === -1 || undefined} disabled={disabled} onClick={() => patch({ correct: el.correct === -1 ? 0 : -1 })}>
              {el.correct === -1 ? 'Sans correction' : 'Avec correction'}
            </button>
          </div>
          <div className="sx-grid2">
            <label className="sx-mini">
              Couleur d’accent
              <input type="color" aria-label="Couleur d’accent" value={el.accent} disabled={disabled} onChange={(e) => patch({ accent: e.target.value })} />
            </label>
            <label className="sx-mini">
              Taille
              <input
                className="sx-input"
                type="number"
                min={240}
                max={2000}
                value={el.w}
                disabled={disabled}
                onChange={(e) => patch({ w: Math.max(240, Number(e.target.value) || el.w) }, 'qw')}
              />
            </label>
          </div>
          <p className="sx-hint">
            {el.correct >= 0
              ? `Correction : réponse ${el.correct + 1} · ${quizFeedback(el, el.correct) === 'correct' ? 'valide' : ''} — teste en Aperçu.`
              : 'Mode entraînement : aucune correction affichée.'}
          </p>
        </>
      )}

      {/* -------------------------------------------------------- actions */}
      <div className="sx-section">Actions</div>
      <div className="sx-align-row">
        <button className="sx-chip" disabled={disabled} onClick={() => store().duplicateSelection()}>
          <Copy size={13} /> Dupliquer
        </button>
        <button className="sx-chip" disabled={disabled} onClick={() => store().deleteSelection()}>
          <Trash2 size={13} /> Supprimer
        </button>
        {el.kind !== 'connector' && (
          <button
            className="sx-chip"
            disabled={disabled}
            onClick={() => {
              store().setConnectorFrom(el.id);
              store().setTool('connector' as StudioTool);
            }}
          >
            <Link2 size={13} /> Relier…
          </button>
        )}
      </div>
    </div>
  );
}
