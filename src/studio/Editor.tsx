/** Enveloppe de l’éditeur STUDYX Studio : plein écran, barre d’outils,
 * panneaux, exports, aperçu et sauvegarde automatique. */

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useStudio } from './store.ts';
import Canvas from './Canvas.tsx';
import LeftPanel from './LeftPanel.tsx';
import PropertiesPanel from './PropertiesPanel.tsx';
import LayersPanel from './LayersPanel.tsx';
import PagePanel from './PagePanel.tsx';
import { studioStorage } from './workspaceStorage.ts';
import { inlineKatexCss } from './katexCss.ts';
import { downloadText, exportDocPdf, exportPagePng, exportPageSvg, safeName } from './exportImage.ts';
import { currentPage } from './model.ts';
import { DOC_TYPE_LABEL } from './templates.ts';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  Eye,
  Hand,
  LayoutGrid,
  Link2,
  Magnet,
  MousePointer2,
  Moon,
  PanelLeft,
  PanelRight,
  PenLine,
  Save,
  Sun,
  Type,
  Undo2,
  Redo2,
  X,
} from 'lucide-react';

const TOOLS: { id: 'select' | 'pen' | 'eraser' | 'text' | 'connector' | 'hand'; label: string; key: string; Icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'select', label: 'Sélection', key: 'V', Icon: MousePointer2 },
  { id: 'pen', label: 'Stylo', key: 'P', Icon: PenLine },
  { id: 'eraser', label: 'Gomme', key: 'E', Icon: Eraser },
  { id: 'text', label: 'Texte', key: 'T', Icon: Type },
  { id: 'connector', label: 'Lien', key: 'C', Icon: Link2 },
  { id: 'hand', label: 'Déplacer la vue', key: 'H', Icon: Hand },
];

const HINTS: Record<string, string> = {
  select: 'Glisse pour déplacer · double-clique pour éditer · touches fléchées pour ajuster',
  pen: 'Dessine au stylet, au doigt ou à la souris (pression gérée)',
  eraser: 'Touche un élément pour l’effacer',
  text: 'Touche la page pour insérer un texte',
  connector: 'Touche un élément, puis sa cible, pour relier',
  hand: 'Glisse pour parcourir la page',
};

export default function StudioEditor({ docId }: { docId: string }) {
  const nav = useNavigate();
  const [phase, setPhase] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const doc = useStudio((s) => s.doc);
  const pageId = useStudio((s) => s.pageId);
  const zoom = useStudio((s) => s.zoom);
  const tool = useStudio((s) => s.tool);
  const preview = useStudio((s) => s.preview);
  const theme = useStudio((s) => s.theme);
  const leftOpen = useStudio((s) => s.leftOpen);
  const rightOpen = useStudio((s) => s.rightOpen);
  const rightTab = useStudio((s) => s.rightTab);
  const saveStatus = useStudio((s) => s.saveStatus);
  const savedAt = useStudio((s) => s.savedAt);
  const toast = useStudio((s) => s.toast);
  const dragAsset = useStudio((s) => s.dragAsset);
  const history = useStudio((s) => s.history);
  const grid = useStudio((s) => s.grid);
  const snap = useStudio((s) => s.snap);
  const store = useStudio.getState;

  /* ---------------------------------------------------------- chargement */
  useEffect(() => {
    useStudio.setState({
      leftOpen: window.innerWidth >= 1180,
      rightOpen: window.innerWidth >= 1300,
      rightTab: 'props',
    });
    let alive = true;
    studioStorage
      .getDoc(docId)
      .then((d) => {
        if (!alive) return;
        if (d) {
          store().openDoc(d);
          setPhase('ready');
        } else setPhase('missing');
      })
      .catch(() => alive && setPhase('missing'));
    return () => {
      alive = false;
      void store().flush();
      store().closeDoc();
    };
  }, [docId]);

  /* ------------------------------------------ corps non défilant + collage */
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onPaste = (e: ClipboardEvent) => {
      const st = store();
      if (!st.doc || st.preview) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file || file.size > 4e6) {
            st.notify('Image de 4 Mo maximum.');
            return;
          }
          const r = new FileReader();
          r.onload = () => st.addElement('image', undefined, { src: String(r.result) });
          r.readAsDataURL(file);
          e.preventDefault();
          return;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('paste', onPaste);
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      const wrap = document.querySelector('.sx-menu-wrap');
      if (wrap && !wrap.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [menu]);

  const back = () => {
    void store().flush();
    nav('/studio-visuel');
  };

  const runExport = async (kind: 'png' | 'svg' | 'pdf' | 'json') => {
    const st = store();
    if (!st.doc) return;
    setMenu(false);
    setBusy(kind);
    try {
      if (kind === 'json') {
        downloadText(`${safeName(st.doc.name)}.json`, JSON.stringify(st.doc, null, 2), 'application/json');
      } else {
        const css = await inlineKatexCss();
        const page = currentPage(st.doc, st.pageId);
        if (kind === 'png') await exportPagePng(st.doc, page, { css, scale: 2 });
        else if (kind === 'svg') exportPageSvg(st.doc, page, { css });
        else await exportDocPdf(st.doc, { css, scale: 2 });
      }
      st.notify('Export téléchargé sur ton appareil.');
    } catch (e) {
      st.notify(`Export impossible : ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(null);
    }
  };

  const saveAsTemplate = async () => {
    const st = store();
    if (!st.doc) return;
    const name = window.prompt('Nom du modèle à enregistrer', st.doc.name);
    if (name === null) return;
    try {
      await st.saveAsTemplate(name);
    } catch {
      st.notify('Enregistrement du modèle impossible (stockage plein ?).');
    }
  };

  const saveText =
    saveStatus === 'saving'
      ? 'Enregistrement…'
      : saveStatus === 'dirty'
        ? 'Modifications non enregistrées'
        : saveStatus === 'error'
          ? 'Sauvegarde échouée'
          : savedAt
            ? `Enregistré · ${new Date(savedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
            : 'Prêt';

  const page = doc ? currentPage(doc, pageId) : null;
  const pageIdx = doc && page ? doc.pages.findIndex((p) => p.id === page.id) : -1;

  const root = (
    <div className="sx-studio" data-sx-theme={theme} data-preview={preview || undefined}>
      <header className="sx-top">
        <button className="sx-top-btn" onClick={back} aria-label="Retour à la galerie">
          <ArrowLeft size={16} />
          <span className="sx-top-label">Galerie</span>
        </button>
        <input
          className="sx-name"
          aria-label="Nom du document"
          value={doc?.name || ''}
          disabled={!doc || preview}
          onChange={(e) => store().rename(e.target.value)}
        />
        {doc && <span className="sx-type-badge">{DOC_TYPE_LABEL[doc.type]}</span>}
        <div className="sx-top-spacer" />
        <button
          className="sx-top-btn"
          aria-label="Annuler"
          title="Annuler (⌘Z)"
          disabled={!history.past.length || preview}
          onClick={() => store().undo()}
        >
          <Undo2 size={16} />
        </button>
        <button
          className="sx-top-btn"
          aria-label="Rétablir"
          title="Rétablir (⇧⌘Z)"
          disabled={!history.future.length || preview}
          onClick={() => store().redo()}
        >
          <Redo2 size={16} />
        </button>
        <span className={`sx-save is-${saveStatus}`}>{saveText}</span>
        <button
          className="sx-top-btn only-narrow"
          aria-label="Panneau d’outils"
          aria-pressed={leftOpen}
          disabled={preview}
          onClick={() => store().setFlag('leftOpen', !leftOpen)}
        >
          <PanelLeft size={16} />
        </button>
        <button
          className="sx-top-btn only-narrow"
          aria-label="Panneau latéral"
          aria-pressed={rightOpen}
          disabled={preview}
          onClick={() => store().setFlag('rightOpen', !rightOpen)}
        >
          <PanelRight size={16} />
        </button>
        <button
          className={`sx-top-btn${preview ? ' is-on' : ''}`}
          aria-pressed={preview}
          onClick={() => store().setFlag('preview', !preview)}
        >
          <Eye size={16} />
          <span className="sx-top-label">{preview ? 'Quitter' : 'Aperçu'}</span>
        </button>
        {!preview && (
          <>
            <button className="sx-top-btn" aria-label="Enregistrer comme modèle" title="Enregistrer comme modèle" onClick={saveAsTemplate}>
              <Save size={16} />
            </button>
            <div className="sx-menu-wrap">
              <button className="sx-top-btn is-primary" aria-expanded={menu} onClick={() => setMenu((m) => !m)} disabled={!doc || !!busy}>
                <Download size={16} />
                <span className="sx-top-label">{busy ? 'Export…' : 'Exporter'}</span>
                <ChevronDown size={13} />
              </button>
              {menu && (
                <div className="sx-menu" role="menu">
                  <button role="menuitem" disabled={!!busy} onClick={() => void runExport('png')}>
                    PNG · page courante
                  </button>
                  <button role="menuitem" disabled={!!busy} onClick={() => void runExport('svg')}>
                    SVG · page courante
                  </button>
                  <button role="menuitem" disabled={!!busy} onClick={() => void runExport('pdf')}>
                    PDF · toutes les pages
                  </button>
                  <button role="menuitem" disabled={!!busy} onClick={() => void runExport('json')}>
                    JSON · document complet
                  </button>
                </div>
              )}
            </div>
          </>
        )}
        <button
          className="sx-top-btn"
          aria-label={theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
          onClick={() => store().setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <button className="sx-top-btn" aria-label="Fermer l’éditeur" onClick={back}>
          <X size={16} />
        </button>
      </header>

      <div className="sx-body">
        {!preview && (
          <nav className="sx-rail" aria-label="Outils du Studio">
            {TOOLS.map(({ id, label, key, Icon }) => (
              <button
                key={id}
                className="sx-tool"
                data-on={tool === id || undefined}
                aria-pressed={tool === id}
                title={`${label} (${key})`}
                aria-label={label}
                onClick={() => store().setTool(id)}
              >
                <Icon size={19} />
                <kbd>{key}</kbd>
              </button>
            ))}
            <span className="sx-rail-gap" />
            <button
              className="sx-tool"
              data-on={grid || undefined}
              aria-pressed={grid}
              title="Grille"
              aria-label="Afficher la grille"
              onClick={() => store().setFlag('grid', !grid)}
            >
              <LayoutGrid size={18} />
            </button>
            <button
              className="sx-tool"
              aria-pressed={snap}
              data-on={snap || undefined}
              title="Aimantation"
              aria-label="Aimantation"
              onClick={() => store().setFlag('snap', !snap)}
            >
              <Magnet size={18} />
            </button>
          </nav>
        )}
        {!preview && leftOpen && (
          <aside className="sx-left" aria-label="Éléments et modèles">
            <LeftPanel />
          </aside>
        )}

        <main className="sx-center">
          <Canvas />
          {preview && <div className="sx-preview-hint">Mode aperçu — réponds aux quiz et navigue librement.</div>}
        </main>

        {!preview && rightOpen && (
          <aside className="sx-right" aria-label="Panneau latéral">
            <div className="sx-tabs" role="tablist">
              {(
                [
                  ['props', 'Propriétés'],
                  ['layers', 'Calques'],
                  ['page', 'Page'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={rightTab === id}
                  data-on={rightTab === id || undefined}
                  onClick={() => store().setRightTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="sx-right-scroll">
              {rightTab === 'props' && <PropertiesPanel />}
              {rightTab === 'layers' && <LayersPanel />}
              {rightTab === 'page' && <PagePanel />}
            </div>
          </aside>
        )}
      </div>

      <footer className="sx-status">
        <div className="sx-zoom">
          <button aria-label="Zoom arrière" onClick={() => store().zoomBy(1 / 1.2)}>
            −
          </button>
          <span aria-live="off">{Math.round(zoom * 100)} %</span>
          <button aria-label="Zoom avant" onClick={() => store().zoomBy(1.2)}>
            +
          </button>
          <button className="sx-fit" onClick={() => store().fitView()}>
            Ajuster
          </button>
        </div>
        {doc && page && doc.pages.length > 0 && (
          <div className="sx-page-nav">
            <button
              aria-label="Page précédente"
              disabled={pageIdx <= 0}
              onClick={() => store().setPage(doc.pages[pageIdx - 1].id)}
            >
              <ChevronLeft size={14} />
            </button>
            <span>
              {page.name} · {pageIdx + 1}/{doc.pages.length}
            </span>
            <button
              aria-label="Page suivante"
              disabled={pageIdx >= doc.pages.length - 1}
              onClick={() => store().setPage(doc.pages[pageIdx + 1].id)}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}
        <p className="sx-hint-bar">{preview ? 'Aperçu interactif' : HINTS[tool]}</p>
        <span className={`sx-save is-${saveStatus} only-narrow`}>{saveText}</span>
      </footer>

      {toast && (
        <div className="sx-toast" role="status">
          {toast}
        </div>
      )}
      {dragAsset && (
        <div className="sx-ghost" style={{ left: dragAsset.x, top: dragAsset.y }} aria-hidden="true">
          {dragAsset.label}
        </div>
      )}
      {phase !== 'ready' && (
        <div className="sx-phase" role="status">
          {phase === 'loading' ? (
            <p>Chargement du document…</p>
          ) : (
            <>
              <p>Ce document est introuvable sur cet appareil.</p>
              <button className="sx-btn is-primary" onClick={back}>
                Revenir à la galerie
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );

  return createPortal(root, document.body);
}
