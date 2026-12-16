/** Glisser-déposer des éléments du panneau gauche vers le canvas.
 * Les écouteurs sont attachés immédiatement au pointeur (pas d’effet React retardé). */

import { useStudio } from './store.ts';
import { SNIPPETS } from './templates.ts';
import type { ElementKind } from './types.ts';
import { currentPage } from './model.ts';

export interface PanelAsset {
  kind: ElementKind | 'snippet';
  ref: string;
  label: string;
  x: number;
  y: number;
}

function applyAsset(asset: PanelAsset, worldX: number, worldY: number): void {
  const st = useStudio.getState();
  if (!st.doc) return;
  const page = currentPage(st.doc, st.pageId);
  if (asset.kind === 'snippet') {
    const snippet = SNIPPETS.find((s) => s.id === asset.ref);
    if (!snippet) return;
    const els = snippet.build(worldX, worldY);
    st.update((d) => {
      const p = d.pages.find((x) => x.id === page.id) || d.pages[0];
      for (const el of els) p.elements.push(el);
    });
    st.setSelection(els.map((e) => e.id));
    st.notify(`${snippet.label} ajouté.`);
  } else {
    st.addElement(asset.kind, { x: worldX, y: worldY });
  }
}

/** Dépôt d’un asset du panneau : dans le canvas → position du point ;
 * clic simple (peu de déplacement) → centre de la vue ; ailleurs → annulation. */
export function handleAssetDrop(asset: PanelAsset, clientX: number, clientY: number): void {
  const st = useStudio.getState();
  useStudio.setState({ dragAsset: null });
  if (!st.doc) return;
  const canvas = document.querySelector('.sx-canvas') as HTMLElement | null;
  const rect = canvas?.getBoundingClientRect();
  const inside =
    !!rect &&
    clientX >= rect.left &&
    clientX <= rect.right &&
    clientY >= rect.top &&
    clientY <= rect.bottom;
  if (inside && rect) {
    const wx = (clientX - rect.left - st.pan.x) / st.zoom;
    const wy = (clientY - rect.top - st.pan.y) / st.zoom;
    applyAsset(asset, wx, wy);
    return;
  }
  const dist = Math.hypot(clientX - asset.x, clientY - asset.y);
  if (dist >= 6) return;
  const cx = (st.viewport.w / 2 - st.pan.x) / st.zoom;
  const cy = (st.viewport.h / 2 - st.pan.y) / st.zoom;
  applyAsset(asset, cx, cy);
}

/** Démarre un glisser depuis le panneau (pointerdown). */
export function beginPanelDrag(e: React.PointerEvent, asset: PanelAsset): void {
  e.preventDefault();
  const pos = { x: e.clientX, y: e.clientY };
  const live: PanelAsset = { ...asset, ...pos };
  useStudio.setState({ dragAsset: live });
  const onMove = (ev: PointerEvent) => {
    pos.x = ev.clientX;
    pos.y = ev.clientY;
    useStudio.setState({ dragAsset: { ...live, x: ev.clientX, y: ev.clientY } });
  };
  const onUp = (ev: PointerEvent) => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    handleAssetDrop({ ...live, x: pos.x, y: pos.y }, ev.clientX, ev.clientY);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
}
