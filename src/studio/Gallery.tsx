/** Galerie STUDYX Studio : création depuis un modèle, documents récents,
 * modèles personnalisés, import JSON. Rendu dans la page de l’application. */

import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { studioStorage } from './workspaceStorage.ts';
import { DOC_TYPES, DOC_TYPE_LABEL, PAGE_SIZE, createDocument } from './templates.ts';
import { buildPageSvg, svgDataUrl } from './exportSvg.ts';
import { inlineKatexCss } from './katexCss.ts';
import { uid } from './model.ts';
import type { StudioDoc, StudioDocMeta, StudioDocType, StudioTemplate } from './types.ts';
import { ArrowUpRight, Copy, Download, FileJson, Pencil, Plus, Trash2, Upload } from 'lucide-react';

const TYPE_TINT: Record<StudioDocType, string> = {
  fiche: '#43129A',
  infographie: '#15121D',
  schema: '#08B0D1',
  carte: '#792EF0',
  presentation: '#43129A',
  frise: '#792EF0',
  expose: '#08B0D1',
  quiz: '#792EF0',
  vierge: '#6B7A80',
};

export default function Gallery() {
  const nav = useNavigate();
  const [metas, setMetas] = useState<StudioDocMeta[]>([]);
  const [templates, setTemplates] = useState<StudioTemplate[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [error, setError] = useState('');

  const refresh = useCallback(() => {
    studioStorage
      .listMetas()
      .then(setMetas)
      .catch(() => setError('Le stockage local est inaccessible.'));
    studioStorage
      .listTemplates()
      .then(setTemplates)
      .catch(() => {});
  }, []);

  useEffect(refresh, [refresh]);

  /* Vignettes réelles des modèles (SVG construit depuis le document). */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const css = await inlineKatexCss().catch(() => undefined);
        const map: Record<string, string> = {};
        for (const t of DOC_TYPES) {
          const doc = createDocument(t.type);
          const svg = buildPageSvg(doc, doc.pages[0], css ? { css } : {});
          map[t.type] = svgDataUrl(svg);
        }
        if (alive) setThumbs(map);
      } catch {
        /* vignettes absentes : la galerie reste utilisable */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const create = async (type: StudioDocType) => {
    try {
      const doc = createDocument(type);
      await studioStorage.putDoc(doc);
      nav(`/studio-visuel/${doc.id}`);
    } catch {
      setError('Création impossible : le stockage local est plein ou bloqué.');
    }
  };

  const openTemplate = async (tpl: StudioTemplate) => {
    const doc: StudioDoc = {
      id: uid('doc'),
      type: tpl.type,
      name: tpl.name,
      width: tpl.width,
      height: tpl.height,
      background: tpl.background,
      accent: tpl.accent,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      pages: structuredClone(tpl.pages),
    };
    try {
      await studioStorage.putDoc(doc);
      nav(`/studio-visuel/${doc.id}`);
    } catch {
      setError('Création impossible depuis le modèle.');
    }
  };

  const commitRename = async (id: string) => {
    const name = draftName.trim();
    setRenaming(null);
    if (!name) return;
    try {
      const doc = await studioStorage.getDoc(id);
      if (doc) {
        doc.name = name;
        doc.updatedAt = Date.now();
        await studioStorage.putDoc(doc);
      }
      refresh();
    } catch {
      setError('Renommage impossible.');
    }
  };

  const duplicate = async (meta: StudioDocMeta) => {
    try {
      const doc = await studioStorage.getDoc(meta.id);
      if (!doc) return;
      const copy: StudioDoc = {
        ...structuredClone(doc),
        id: uid('doc'),
        name: `${doc.name} — copie`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await studioStorage.putDoc(copy);
      refresh();
    } catch {
      setError('Duplication impossible.');
    }
  };

  const remove = async (meta: StudioDocMeta) => {
    if (!confirm(`Supprimer définitivement « ${meta.name} » ?`)) return;
    try {
      await studioStorage.deleteDoc(meta.id);
      refresh();
    } catch {
      setError('Suppression impossible.');
    }
  };

  const importJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      if (file.size > 12_000_000) throw new Error('taille');
      const parsed = JSON.parse(await file.text()) as StudioDoc;
      if (!parsed || !Array.isArray(parsed.pages) || !parsed.pages.length || parsed.pages.length > 200 ||
        parsed.pages.some(page => !page || !Array.isArray(page.elements) || page.elements.length > 500 ||
          page.elements.some(element => !element || typeof element.id !== 'string' ||
            (element.kind === 'image' && !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(element.src))))) throw new Error('structure');
      const existing = await studioStorage.listMetas();
      const doc: StudioDoc = {
        id: existing.some((m) => m.id === parsed.id) ? uid('doc') : parsed.id || uid('doc'),
        type: DOC_TYPES.some((t) => t.type === parsed.type) ? parsed.type : 'vierge',
        name: (parsed.name || 'Document importé').slice(0, 120),
        width: Number(parsed.width) || 1000,
        height: Number(parsed.height) || 700,
        background: parsed.background || '#FFFFFF',
        accent: parsed.accent || '#43129A',
        createdAt: parsed.createdAt || Date.now(),
        updatedAt: Date.now(),
        pages: parsed.pages,
      };
      await studioStorage.putDoc(doc);
      refresh();
      nav(`/studio-visuel/${doc.id}`);
    } catch {
      setError('Fichier JSON invalide ou illisible.');
    }
  };

  const fmtDate = (t: number) =>
    new Date(t).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: '2-digit' });

  return (
    <div className="feature-page sx-gallery">
      <div className="feature-header">
        <div>
          <div className="eyebrow">STUDYX STUDIO · IDENTITÉ 01B</div>
          <h1>Crée tes supports pédagogiques.</h1>
          <p>
            Fiches, infographies, schémas, cartes mentales, présentations, frises, exposés et quiz —
            tout est enregistré sur ton appareil, sans compte ni service payant.
          </p>
        </div>
        <span className="sx-gallery-actions">
          <label className="secondary">
            <Upload size={15} /> Importer un JSON
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                void importJson(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </span>
      </div>

      {error && (
        <p className="sx-gallery-error" role="alert">
          {error}
        </p>
      )}

      <section aria-labelledby="sx-new-title">
        <div className="section-head">
          <h2 id="sx-new-title">Nouveau document</h2>
          <span className="muted">9 modèles personnalisables</span>
        </div>
        <div className="sx-type-grid">
          {DOC_TYPES.map((t) => (
            <button key={t.type} className="sx-type-card" onClick={() => void create(t.type)}>
              <span className="sx-type-thumb" style={{ background: TYPE_TINT[t.type] }}>
                {thumbs[t.type] ? (
                  <img src={thumbs[t.type]} alt="" />
                ) : (
                  <span className="sx-type-fallback">{t.label.slice(0, 1)}</span>
                )}
              </span>
              <span className="sx-type-body">
                <b>{t.label}</b>
                <small>{t.desc}</small>
              </span>
              <Plus size={16} className="sx-type-plus" />
            </button>
          ))}
        </div>
      </section>

      {templates.length > 0 && (
        <section aria-labelledby="sx-tpl-title">
          <div className="section-head">
            <h2 id="sx-tpl-title">Mes modèles personnalisés</h2>
            <span className="muted">{templates.length} enregistré(s)</span>
          </div>
          <div className="sx-doc-grid">
            {templates.map((t) => (
              <article className="sx-doc-card" key={t.id}>
                <header style={{ background: PAGE_SIZE[t.type]?.accent || '#43129A' }}>
                  <span>Modèle · {DOC_TYPE_LABEL[t.type]}</span>
                </header>
                <div className="sx-doc-body">
                  <b>{t.name}</b>
                  <small>
                    {t.pages.length} page(s) · {fmtDate(t.createdAt)}
                  </small>
                  <div className="sx-doc-actions">
                    <button className="sx-chip" onClick={() => void openTemplate(t)}>
                      Utiliser
                    </button>
                    <button
                      className="sx-icon-btn"
                      aria-label={`Supprimer le modèle ${t.name}`}
                      onClick={async () => {
                        await studioStorage.deleteTemplate(t.id);
                        refresh();
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="sx-docs-title">
        <div className="section-head">
          <h2 id="sx-docs-title">Mes documents ({metas.length})</h2>
          <span className="muted">Sauvegarde locale automatique</span>
        </div>
        {metas.length === 0 ? (
          <p className="sx-empty">
            Aucun document pour l’instant. Choisis un modèle ci-dessus — tu pourras tout déplacer,
            recolorier et exporter en PNG, SVG ou PDF.
          </p>
        ) : (
          <div className="sx-doc-grid">
            {metas.map((m) => (
              <article className="sx-doc-card" key={m.id}>
                <button className="sx-doc-open" onClick={() => nav(`/studio-visuel/${m.id}`)}>
                  <header style={{ background: TYPE_TINT[m.type] || '#43129A' }}>
                    <span>{DOC_TYPE_LABEL[m.type] || m.type}</span>
                    <ArrowUpRight size={15} />
                  </header>
                  <div className="sx-doc-body">
                    <b>{renaming === m.id ? draftName : m.name}</b>
                    <small>
                      {m.pageCount} page(s) · {m.width}×{m.height} · {fmtDate(m.updatedAt)}
                    </small>
                  </div>
                </button>
                {renaming === m.id && (
                  <input
                    className="sx-input sx-rename-bar"
                    autoFocus
                    aria-label="Nouveau nom du document"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={() => void commitRename(m.id)}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Enter') void commitRename(m.id);
                      if (e.key === 'Escape') setRenaming(null);
                    }}
                  />
                )}
                <div className="sx-doc-tools">
                  <button
                    className="sx-icon-btn"
                    aria-label={`Renommer ${m.name}`}
                    onClick={() => {
                      setDraftName(m.name);
                      setRenaming(m.id);
                    }}
                  >
                    <Pencil size={13} />
                  </button>
                  <button className="sx-icon-btn" aria-label={`Dupliquer ${m.name}`} onClick={() => void duplicate(m)}>
                    <Copy size={13} />
                  </button>
                  <button
                    className="sx-icon-btn"
                    aria-label={`Exporter ${m.name} en JSON`}
                    onClick={async () => {
                      const doc = await studioStorage.getDoc(m.id);
                      if (!doc) return;
                      const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${m.name.replace(/[\\/:*?"<>|]+/g, '-')}.json`;
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(url), 3000);
                    }}
                  >
                    <Download size={13} />
                  </button>
                  <button className="sx-icon-btn is-danger" aria-label={`Supprimer ${m.name}`} onClick={() => void remove(m)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <p className="sx-gallery-foot">
        <FileJson size={14} /> Exporte un document en JSON pour le garder ou le transférer — l’import
        le recrée tel quel, sans dépendance réseau.
      </p>
    </div>
  );
}
