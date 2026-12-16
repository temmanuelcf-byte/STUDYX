/** Canvas d’édition STUDYX Studio : sélection, déplacement avec aimantation,
 * poignées, rotation, tracé au stylet (Apple Pencil), zoom pincement,
 * marquee, glisser-déposer de fichiers et liaison d’éléments. */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStudio } from './store.ts';
import { ElementView } from './ElementView.tsx';
import type { Rect, ResizeHandle, StudioDoc, StudioElement, StudioPage } from './types.ts';
import {
  boundsOf,
  boundsOfAll,
  cloneDoc,
  elementAt,
  makeElement,
  normalizeRotation,
  resizeBox,
  rotateVec,
  round2,
  snapMove,
} from './model.ts';
import type { SnapGuide } from './model.ts';

interface LiveState {
  ids: string[];
  dx: number;
  dy: number;
  boxes?: Record<string, Rect>;
  rotations?: Record<string, number>;
  marquee?: Rect;
  draft?: number[][];
  guides: SnapGuide[];
}

type Gesture =
  | { mode: 'idle' }
  | { mode: 'pan'; pointerId: number; startClient: { x: number; y: number }; pan0: { x: number; y: number }; moved: boolean }
  | {
      mode: 'move';
      pointerId: number;
      startClient: { x: number; y: number };
      ids: string[];
      startBoxes: Record<string, Rect>;
      bbox0: Rect;
      preDoc: StudioDoc;
      moved: boolean;
    }
  | {
      mode: 'resize';
      pointerId: number;
      startClient: { x: number; y: number };
      handle: ResizeHandle;
      elId: string;
      box0: Rect;
      rot0: number;
      preDoc: StudioDoc;
      moved: boolean;
    }
  | {
      mode: 'rotate';
      pointerId: number;
      startClient: { x: number; y: number };
      elId: string;
      center: { x: number; y: number };
      preDoc: StudioDoc;
      moved: boolean;
    }
  | { mode: 'marquee'; pointerId: number; startWorld: { x: number; y: number }; moved: boolean }
  | { mode: 'draw'; pointerId: number; points: number[][]; pressure: number[]; preDoc: StudioDoc }
  | { mode: 'tap'; pointerId: number; hitId: string | null; hitTarget: Element | null; startClient: { x: number; y: number }; moved: boolean; shift: boolean }
  | { mode: 'pinch'; pointers: Map<number, { x: number; y: number }>; dist0: number; zoom0: number; mid0: { x: number; y: number }; worldMid: { x: number; y: number } };

const HANDLES: ResizeHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const HANDLE_CURSOR: Record<ResizeHandle, string> = {
  nw: 'nwse-resize',
  n: 'ns-resize',
  ne: 'nesw-resize',
  e: 'ew-resize',
  se: 'nwse-resize',
  s: 'ns-resize',
  sw: 'nesw-resize',
  w: 'ew-resize',
};

export default function Canvas() {
  const doc = useStudio((s) => s.doc);
  const pageId = useStudio((s) => s.pageId);
  const selection = useStudio((s) => s.selection);
  const editingId = useStudio((s) => s.editingId);
  const tool = useStudio((s) => s.tool);
  const zoom = useStudio((s) => s.zoom);
  const pan = useStudio((s) => s.pan);
  const grid = useStudio((s) => s.grid);
  const snapOn = useStudio((s) => s.snap);
  const preview = useStudio((s) => s.preview);
  const connectorFrom = useStudio((s) => s.connectorFrom);
  const store = useStudio.getState;

  const page: StudioPage | null = useMemo(() => {
    if (!doc) return null;
    return doc.pages.find((p) => p.id === pageId) || doc.pages[0] || null;
  }, [doc, pageId]);

  const viewportRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<Gesture>({ mode: 'idle' });
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const lastTapRef = useRef<{ id: string | null; time: number }>({ id: null, time: 0 });
  const spaceRef = useRef(false);
  const [live, setLive] = useState<LiveState | null>(null);
  const [choices, setChoices] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!preview) setChoices({});
  }, [preview]);

  const toWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = viewportRef.current!.getBoundingClientRect();
      const st = store();
      return {
        x: (clientX - rect.left - st.pan.x) / st.zoom,
        y: (clientY - rect.top - st.pan.y) / st.zoom,
      };
    },
    [store],
  );

  /* ---------------------------------------------------------- pincement / molette */

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const st = store();
      if (!st.doc) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        const factor = e.deltaY < 0 ? 1.09 : 1 / 1.09;
        st.setZoom(st.zoom * factor, { x: e.clientX - rect.left, y: e.clientY - rect.top });
      } else {
        useStudio.setState({ pan: { x: st.pan.x - e.deltaX, y: st.pan.y - e.deltaY } });
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [store]);

  /* ------------------------------------------------------------- pointeurs */

  const startDraw = (e: React.PointerEvent, preDoc: StudioDoc) => {
    const world = toWorld(e.clientX, e.clientY);
    gestureRef.current = {
      mode: 'draw',
      pointerId: e.pointerId,
      points: [[round2(world.x), round2(world.y)]],
      pressure: [e.pressure || 0.5],
      preDoc,
    };
    setLive({ ids: [], dx: 0, dy: 0, draft: [[round2(world.x), round2(world.y)]], guides: [] });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const st = store();
    if (!st.doc || !page) return;
    if ((e.target as Element).closest('.sx-edit-input')) return;
    if (e.button === 2) return;
    viewportRef.current?.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Deux doigts : pincement (quelles que soient les outils)
    if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const rect = viewportRef.current!.getBoundingClientRect();
      const s0 = store();
      const worldMid = { x: (mid.x - rect.left - s0.pan.x) / s0.zoom, y: (mid.y - rect.top - s0.pan.y) / s0.zoom };
      if (gestureRef.current.mode === 'draw') setLive(null);
      gestureRef.current = { mode: 'pinch', pointers: pointersRef.current, dist0: dist, zoom0: s0.zoom, mid0: mid, worldMid };
      setLive(null);
      return;
    }
    if (pointersRef.current.size > 2) return;
    if (gestureRef.current.mode !== 'idle') return;

    // Poignées de redimensionnement / rotation (overlay de sélection)
    const handleEl = (e.target as Element).closest('[data-handle]') as HTMLElement | null;
    if (handleEl && !st.preview && st.selection.length === 1) {
      const handle = handleEl.dataset.handle as ResizeHandle | 'rotate';
      const selEl = elementAt(page, st.selection[0]);
      if (selEl && !selEl.locked) {
        const preDocH = cloneDoc(st.doc);
        if (handle === 'rotate') {
          gestureRef.current = {
            mode: 'rotate',
            pointerId: e.pointerId,
            startClient: { x: e.clientX, y: e.clientY },
            elId: selEl.id,
            center: { x: selEl.x + selEl.w / 2, y: selEl.y + selEl.h / 2 },
            preDoc: preDocH,
            moved: false,
          };
        } else {
          gestureRef.current = {
            mode: 'resize',
            pointerId: e.pointerId,
            startClient: { x: e.clientX, y: e.clientY },
            handle,
            elId: selEl.id,
            box0: { x: selEl.x, y: selEl.y, w: selEl.w, h: selEl.h },
            rot0: selEl.rotation,
            preDoc: preDocH,
            moved: false,
          };
        }
      }
      return;
    }

    const hitEl = (e.target as Element).closest('[data-el]') as HTMLElement | null;
    const hitId = hitEl?.dataset.el || null;
    const world = toWorld(e.clientX, e.clientY);
    const preDoc = cloneDoc(st.doc);

    // Aperçu : tap → pan ou réponse quiz
    if (st.preview) {
      gestureRef.current = {
        mode: 'tap',
        pointerId: e.pointerId,
        hitId,
        hitTarget: e.target as Element,
        startClient: { x: e.clientX, y: e.clientY },
        moved: false,
        shift: false,
      };
      return;
    }

    if (e.button === 1 || st.tool === 'hand' || spaceRef.current) {
      gestureRef.current = {
        mode: 'pan',
        pointerId: e.pointerId,
        startClient: { x: e.clientX, y: e.clientY },
        pan0: { ...st.pan },
        moved: false,
      };
      return;
    }

    if (st.tool === 'pen') {
      startDraw(e, preDoc);
      return;
    }

    if (st.tool === 'eraser') {
      if (hitId) {
        st.setSelection([hitId]);
        st.deleteSelection();
        st.notify('Élément effacé.');
      }
      return;
    }

    if (st.tool === 'text') {
      const id = st.addElement('text', world);
      st.setTool('select');
      if (id) st.setEditing(id);
      return;
    }

    if (st.tool === 'connector') {
      if (!hitId) {
        st.setConnectorFrom(null);
        return;
      }
      if (!st.connectorFrom) {
        st.setConnectorFrom(hitId);
        st.notify('Clique un second élément pour créer le lien.');
      } else if (st.connectorFrom !== hitId) {
        st.connect(st.connectorFrom, hitId);
        st.notify('Lien créé.');
      } else {
        st.setConnectorFrom(null);
      }
      return;
    }

    // Outil sélection
    if (hitId) {
      const el = elementAt(page, hitId)!;
      if (st.editingId && st.editingId !== hitId) st.setEditing(null);
      let sel = st.selection;
      if (e.shiftKey || e.metaKey || e.ctrlKey) {
        sel = sel.includes(hitId) ? sel.filter((s) => s !== hitId) : [...sel, hitId];
        st.setSelection(sel);
      } else if (!sel.includes(hitId)) {
        sel = [hitId];
        st.setSelection(sel);
      }
      if (el.locked || el.kind === 'connector') {
        gestureRef.current = {
          mode: 'tap',
          pointerId: e.pointerId,
          hitId,
          hitTarget: e.target as Element,
          startClient: { x: e.clientX, y: e.clientY },
          moved: false,
          shift: e.shiftKey,
        };
        return;
      }
      const movable = sel.filter((id) => {
        const s = elementAt(page, id);
        return s && !s.locked && s.kind !== 'connector';
      });
      if (!movable.length) {
        gestureRef.current = {
          mode: 'tap',
          pointerId: e.pointerId,
          hitId,
          hitTarget: e.target as Element,
          startClient: { x: e.clientX, y: e.clientY },
          moved: false,
          shift: e.shiftKey,
        };
        return;
      }
      const startBoxes: Record<string, Rect> = {};
      for (const id of movable) {
        const s = elementAt(page, id)!;
        startBoxes[id] = { x: s.x, y: s.y, w: s.w, h: s.h };
      }
      gestureRef.current = {
        mode: 'move',
        pointerId: e.pointerId,
        startClient: { x: e.clientX, y: e.clientY },
        ids: movable,
        startBoxes,
        bbox0: boundsOfAll(movable.map((id) => elementAt(page, id)!)) || { x: 0, y: 0, w: 0, h: 0 },
        preDoc,
        moved: false,
      };
      return;
    }

    // Zone vide : marquee (ou effacement de la sélection)
    if (!e.shiftKey) st.clearSelection();
    gestureRef.current = {
      mode: 'marquee',
      pointerId: e.pointerId,
      startWorld: world,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const g = gestureRef.current;
    const st = store();
    if (g.mode === 'pinch') {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const pts = [...g.pointers.values()];
      if (pts.length < 2) return;
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const zoom = Math.min(4, Math.max(0.08, g.zoom0 * (dist / g.dist0)));
      const rect = viewportRef.current!.getBoundingClientRect();
      useStudio.setState({
        zoom,
        pan: {
          x: mid.x - rect.left - g.worldMid.x * zoom,
          y: mid.y - rect.top - g.worldMid.y * zoom,
        },
      });
      return;
    }
    if (g.mode === 'idle' || e.pointerId !== g.pointerId) {
      if (pointersRef.current.has(e.pointerId)) pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      return;
    }
    if (pointersRef.current.has(e.pointerId)) pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const startClient = 'startClient' in g ? g.startClient : { x: e.clientX, y: e.clientY };
    const dxC = e.clientX - startClient.x;
    const dyC = e.clientY - startClient.y;
    if (Math.hypot(dxC, dyC) > 4 && 'moved' in g) g.moved = true;

    switch (g.mode) {
      case 'pan':
        useStudio.setState({ pan: { x: g.pan0.x + dxC, y: g.pan0.y + dyC } });
        break;
      case 'tap': {
        if (g.moved && !st.preview) {
          // devient un déplacement de la sélection
          const pageNow = st.doc ? (st.doc.pages.find((p) => p.id === st.pageId) || st.doc.pages[0]) : null;
          if (pageNow && g.hitId) {
            const movable = st.selection.filter((id) => {
              const el = elementAt(pageNow, id);
              return el && !el.locked && el.kind !== 'connector';
            });
            if (movable.length) {
              const startBoxes: Record<string, Rect> = {};
              for (const id of movable) {
                const el = elementAt(pageNow, id)!;
                startBoxes[id] = { x: el.x, y: el.y, w: el.w, h: el.h };
              }
              gestureRef.current = {
                mode: 'move',
                pointerId: g.pointerId,
                startClient: g.startClient,
                ids: movable,
                startBoxes,
                bbox0: boundsOfAll(movable.map((id) => elementAt(pageNow, id)!)) || { x: 0, y: 0, w: 0, h: 0 },
                preDoc: cloneDoc(st.doc!),
                moved: true,
              };
              applyMove(dxC, dyC);
            }
          }
        } else if (g.moved && st.preview) {
          gestureRef.current = {
            mode: 'pan',
            pointerId: g.pointerId,
            startClient: g.startClient,
            pan0: { ...st.pan },
            moved: true,
          };
        }
        break;
      }
      case 'move':
        applyMove(dxC, dyC);
        break;
      case 'resize': {
        const deltaWorld = { x: dxC / st.zoom, y: dyC / st.zoom };
        const [ldx, ldy] = rotateVec(deltaWorld.x, deltaWorld.y, -g.rot0);
        const box = resizeBox(g.box0, g.handle, ldx, ldy, { keepAspect: e.shiftKey });
        g.moved = true;
        setLive((prev) => ({
          ids: [g.elId],
          dx: 0,
          dy: 0,
          boxes: { [g.elId]: box },
          guides: prev?.guides || [],
        }));
        break;
      }
      case 'rotate': {
        const world = toWorld(e.clientX, e.clientY);
        const ang = (Math.atan2(world.y - g.center.y, world.x - g.center.x) * 180) / Math.PI;
        let rot = normalizeRotation(ang + 90);
        if (e.shiftKey) rot = Math.round(rot / 15) * 15;
        g.moved = true;
        setLive((prev) => ({
          ids: [g.elId],
          dx: 0,
          dy: 0,
          rotations: { [g.elId]: normalizeRotation(rot) },
          guides: prev?.guides || [],
        }));
        break;
      }
      case 'marquee': {
        const world = toWorld(e.clientX, e.clientY);
        const rect: Rect = {
          x: Math.min(g.startWorld.x, world.x),
          y: Math.min(g.startWorld.y, world.y),
          w: Math.abs(world.x - g.startWorld.x),
          h: Math.abs(world.y - g.startWorld.y),
        };
        setLive((prev) => ({ ids: [], dx: 0, dy: 0, marquee: rect, guides: prev?.guides || [] }));
        break;
      }
      case 'draw': {
        const world = toWorld(e.clientX, e.clientY);
        const pts = g.points;
        const last = pts[pts.length - 1];
        if (Math.hypot(world.x - last[0], world.y - last[1]) > 1.2 / st.zoom && pts.length < 3000) {
          pts.push([round2(world.x), round2(world.y)]);
          g.pressure.push(e.pressure || 0.5);
          setLive((prev) => ({ ids: [], dx: 0, dy: 0, draft: pts.map((p) => [...p]), guides: prev?.guides || [] }));
        }
        break;
      }
    }
  };

  const applyMove = (dxC: number, dyC: number) => {
    const g = gestureRef.current;
    const st = store();
    if (g.mode !== 'move' || !st.doc) return;
    let dx = dxC / st.zoom;
    let dy = dyC / st.zoom;
    const guides: SnapGuide[] = [];
    if (st.snap) {
      const pageNow = st.doc.pages.find((p) => p.id === st.pageId) || st.doc.pages[0];
      const moved: Rect = { x: g.bbox0.x + dx, y: g.bbox0.y + dy, w: g.bbox0.w, h: g.bbox0.h };
      const statics: Rect[] = [{ x: 0, y: 0, w: st.doc.width, h: st.doc.height }];
      for (const el of pageNow.elements) {
        if (g.ids.includes(el.id) || el.hidden) continue;
        statics.push(boundsOf(el));
      }
      const snapped = snapMove(moved, statics, 6 / st.zoom);
      dx += snapped.x - moved.x;
      dy += snapped.y - moved.y;
      guides.push(...snapped.guides);
    }
    setLive({
      ids: g.ids,
      dx: round2(dx),
      dy: round2(dy),
      guides,
    });
  };

  const finishGesture = (e: React.PointerEvent, cancelled = false) => {
    const g = gestureRef.current;
    const st = store();
    pointersRef.current.delete(e.pointerId);
    try {
      viewportRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* déjà libéré */
    }

    if (g.mode === 'pinch') {
      if (pointersRef.current.size < 2) gestureRef.current = { mode: 'idle' };
      return;
    }
    if (g.mode === 'idle' || e.pointerId !== g.pointerId) return;

    switch (g.mode) {
      case 'pan':
        gestureRef.current = { mode: 'idle' };
        setLive(null);
        break;
      case 'tap': {
        gestureRef.current = { mode: 'idle' };
        if (!g.moved && !cancelled) handleTap(g.hitId, g.hitTarget, st);
        break;
      }
      case 'move': {
        gestureRef.current = { mode: 'idle' };
        if (g.moved && !cancelled && live) {
          const apply = (doc2: StudioDoc) => {
            const p = doc2.pages.find((x) => x.id === st.pageId) || doc2.pages[0];
            for (const id of g.ids) {
              const el = elementAt(p, id);
              const start = g.startBoxes[id];
              if (!el || !start) continue;
              el.x = round2(start.x + live.dx);
              el.y = round2(start.y + live.dy);
            }
          };
          if (live.dx || live.dy) st.update(apply, { history: g.preDoc });
        } else if (!g.moved) {
          handleTap(g.ids[0] || null, null, st, true);
        }
        setLive(null);
        break;
      }
      case 'resize': {
        gestureRef.current = { mode: 'idle' };
        if (g.moved && live?.boxes?.[g.elId] && !cancelled) {
          const box = live.boxes[g.elId];
          st.update(
            (d) => {
              const p = d.pages.find((x) => x.id === st.pageId) || d.pages[0];
              const el = elementAt(p, g.elId);
              if (!el) return;
              el.x = box.x;
              el.y = box.y;
              el.w = box.w;
              el.h = box.h;
            },
            { history: g.preDoc },
          );
        } else if (!g.moved) {
          handleTap(g.elId, null, st, true);
        }
        setLive(null);
        break;
      }
      case 'rotate': {
        gestureRef.current = { mode: 'idle' };
        const rot = live?.rotations?.[g.elId];
        if (g.moved && rot !== undefined && !cancelled) {
          st.update(
            (d) => {
              const p = d.pages.find((x) => x.id === st.pageId) || d.pages[0];
              const el = elementAt(p, g.elId);
              if (el) el.rotation = rot;
            },
            { history: g.preDoc },
          );
        }
        setLive(null);
        break;
      }
      case 'marquee': {
        gestureRef.current = { mode: 'idle' };
        const rect = live?.marquee;
        if (rect && rect.w + rect.h > 6 && st.doc) {
          const p = st.doc.pages.find((x) => x.id === st.pageId) || st.doc.pages[0];
          const hits = p.elements
            .filter((el) => !el.hidden && !el.locked && intersectsAABB(el, rect))
            .map((el) => el.id);
          st.setSelection(e.shiftKey ? [...new Set([...st.selection, ...hits])] : hits);
        }
        setLive(null);
        break;
      }
      case 'draw': {
        gestureRef.current = { mode: 'idle' };
        const pts = g.points;
        if (!cancelled && pts.length && st.doc) {
          const xs = pts.map((p) => p[0]);
          const ys = pts.map((p) => p[1]);
          const pad = 4;
          const x = Math.min(...xs) - pad;
          const y = Math.min(...ys) - pad;
          const w = Math.max(...xs) - Math.min(...xs) + pad * 2;
          const h = Math.max(...ys) - Math.min(...ys) + pad * 2;
          if (w > 4 && h > 4) {
            const avgPressure = g.pressure.reduce((a, b) => a + b, 0) / g.pressure.length;
            const el = makeElement('path', {
              x: round2(x),
              y: round2(y),
              w: round2(w),
              h: round2(h),
              points: pts.map((p) => [round2(p[0] - x), round2(p[1] - y)]),
              strokeWidth: Math.max(1.5, Math.round(3 * (0.5 + Math.min(1, avgPressure) * 1.2))),
            } as never);
            st.addElementRaw(el);
          }
        }
        setLive(null);
        break;
      }
    }
  };

  const handleTap = (hitId: string | null, hitTarget: Element | null, st: ReturnType<typeof store>, allowDeselect = false) => {
    const now = Date.now();
    const last = lastTapRef.current;
    const isDouble = hitId !== null && last.id === hitId && now - last.time < 330;
    lastTapRef.current = { id: hitId, time: now };

    // Aperçu : réponse au quiz
    if (st.preview && hitId && hitTarget) {
      const row = hitTarget.closest?.('[data-answer]') as HTMLElement | null;
      if (row && page) {
        const el = elementAt(page, hitId);
        if (el && el.kind === 'quiz') {
          const idx = Number(row.dataset.answer);
          setChoices((c) => ({ ...c, [hitId]: idx }));
          return;
        }
      }
    }
    if (isDouble && page) {
      const el = elementAt(page, hitId!);
      if (!el) return;
      if (el.kind === 'text' || el.kind === 'shape') st.setEditing(hitId);
      else st.setRightTab('props');
      return;
    }
    if (allowDeselect && !hitId && !st.preview) st.clearSelection();
  };

  /* ------------------------------------------------------------ raccourcis clavier */

  useEffect(() => {
    const isField = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
    };
    const down = (e: KeyboardEvent) => {
      const st = store();
      if (e.code === 'Space' && !isField(e.target)) {
        const t = e.target as Element | null;
        const inCanvas = !!t && (t === document.body || !!t.closest?.('.sx-canvas'));
        if (inCanvas && t?.tagName !== 'BUTTON') {
          spaceRef.current = true;
          e.preventDefault();
        }
      }
      if (isField(e.target) || !st.doc) return;
      if (st.preview) {
        if (e.key === 'Escape') st.setFlag('preview', false);
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) st.redo();
        else st.undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        st.redo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        st.duplicateSelection();
        return;
      }
      if (mod && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        const p = st.doc.pages.find((x) => x.id === st.pageId) || st.doc.pages[0];
        st.setSelection(p.elements.filter((el) => !el.hidden).map((el) => el.id));
        return;
      }
      if (mod && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        st.zoomBy(1.15);
        return;
      }
      if (mod && e.key === '-') {
        e.preventDefault();
        st.zoomBy(1 / 1.15);
        return;
      }
      if (mod && e.key === '0') {
        e.preventDefault();
        st.fitView();
        return;
      }
      if (e.key === 'Escape') {
        if (st.editingId) st.setEditing(null);
        else st.clearSelection();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (st.selection.length) {
          e.preventDefault();
          st.deleteSelection();
        }
        return;
      }
      if (e.key.startsWith('Arrow') && st.selection.length) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        if (e.key === 'ArrowLeft') st.nudge(-step, 0);
        if (e.key === 'ArrowRight') st.nudge(step, 0);
        if (e.key === 'ArrowUp') st.nudge(0, -step);
        if (e.key === 'ArrowDown') st.nudge(0, step);
        return;
      }
      if (!mod) {
        const tools: Record<string, 'select' | 'pen' | 'eraser' | 'text' | 'connector' | 'hand'> = {
          v: 'select',
          p: 'pen',
          e: 'eraser',
          t: 'text',
          c: 'connector',
          h: 'hand',
        };
        const t = tools[e.key.toLowerCase()];
        if (t) st.setTool(t);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') spaceRef.current = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [store]);

  /* ------------------------------------------------------- dépôt de fichier image */

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return notifyFile();
    if (file.size > 4e6) return useStudio.getState().notify('Image de 4 Mo maximum.');
    const world = toWorld(e.clientX, e.clientY);
    const reader = new FileReader();
    reader.onload = () => {
      useStudio.getState().addElement('image', world, { src: String(reader.result) });
    };
    reader.readAsDataURL(file);
  };
  const notifyFile = () => useStudio.getState().notify('Dépose une image (PNG, JPEG ou WebP).');

  /* -------------------------------------------------------------- rendu */

  if (!doc || !page) return <div className="sx-canvas sx-canvas-empty" />;

  const artboardBg = page.background || doc.background;
  const marquee = live?.marquee;
  const selectionRects = selection
    .map((id) => {
      const el = elementAt(page, id);
      if (!el || el.hidden) return null;
      const box = live?.boxes?.[id];
      const dx = live && live.ids.includes(id) ? live.dx : 0;
      const dy = live && live.ids.includes(id) ? live.dy : 0;
      const base: Rect = box || { x: el.x, y: el.y, w: el.w, h: el.h };
      const moved = { ...base, x: base.x + dx, y: base.y + dy };
      return { el, rect: moved, rot: live?.rotations?.[id] ?? el.rotation };
    })
    .filter((v): v is { el: StudioElement; rect: Rect; rot: number } => !!v);

  const single = selectionRects.length === 1 ? selectionRects[0] : null;
  const multiBox =
    selectionRects.length > 1 ? unionRects(selectionRects.map((s) => rotatedRect(s.rect, s.rot))) : null;

  const resolveLive = (el: StudioElement): StudioElement => {
    if (!live) return el;
    const box = live.boxes?.[el.id];
    const dx = live.ids.includes(el.id) ? live.dx : 0;
    const dy = live.ids.includes(el.id) ? live.dy : 0;
    if (!box && !dx && !dy) return el;
    return { ...el, x: (box?.x ?? el.x) + dx, y: (box?.y ?? el.y) + dy, w: box?.w ?? el.w, h: box?.h ?? el.h };
  };

  return (
    <div
      ref={viewportRef}
      className="sx-canvas"
      data-tool={tool}
      data-preview={preview || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => finishGesture(e)}
      onPointerCancel={(e) => finishGesture(e, true)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      role="application"
      aria-label="Zone d’édition du document"
    >
      <div
        className="sx-stage"
        style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
      >
        <div
          className={`sx-artboard${grid ? ' with-grid' : ''}`}
          style={{
            width: doc.width,
            height: doc.height,
            background: artboardBg,
            backgroundSize: `${20}px ${20}px`,
          }}
        >
          {page.elements.map((el) => {
            if (el.hidden) return null;
            const box = live?.boxes?.[el.id];
            const dx = live && live.ids.includes(el.id) ? live.dx : 0;
            const dy = live && live.ids.includes(el.id) ? live.dy : 0;
            const rot = live?.rotations?.[el.id] ?? el.rotation;
            const base = box || { x: el.x, y: el.y, w: el.w, h: el.h };
            const selected = selection.includes(el.id);
            return (
              <div
                key={el.id}
                data-el={el.id}
                className={`sx-el${selected ? ' is-selected' : ''}${connectorFrom === el.id ? ' is-linking' : ''}`}
                style={{
                  left: base.x + dx,
                  top: base.y + dy,
                  width: base.w,
                  height: base.h,
                  transform: rot ? `rotate(${rot}deg)` : undefined,
                  opacity: el.opacity,
                  pointerEvents: preview && el.kind !== 'quiz' ? 'none' : undefined,
                  cursor: preview ? undefined : el.locked ? 'default' : tool === 'eraser' ? 'crosshair' : 'move',
                }}
              >
                {editingId === el.id && (el.kind === 'text' || el.kind === 'shape') ? (
                  <textarea
                    className="sx-edit-input"
                    aria-label="Modifier le texte"
                    autoFocus
                    value={el.kind === 'text' ? el.text : el.label || ''}
                    style={
                      (el.kind === 'text'
                        ? { ...textAreaBase(el), textAlign: el.align, fontFamily: el.fontFamily, fontSize: el.fontSize, fontWeight: el.fontWeight, fontStyle: el.italic ? 'italic' : 'normal', color: el.color, lineHeight: el.lineHeight }
                        : { ...textAreaBase(el), textAlign: 'center', fontFamily: 'system-ui, sans-serif', fontSize: el.labelSize, fontWeight: el.labelWeight, color: el.labelColor }) as React.CSSProperties
                    }
                    onChange={(ev) => {
                      const v = ev.target.value;
                      st_setEditText(el.id, v);
                    }}
                    onBlur={() => useStudio.getState().setEditing(null)}
                    onKeyDown={(ev) => {
                      ev.stopPropagation();
                      if (ev.key === 'Escape' || (ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey))) {
                        ev.currentTarget.blur();
                      }
                    }}
                  />
                ) : (
                  <ElementView el={el} page={page} choice={choices[el.id] ?? null} resolve={resolveLive} />
                )}
              </div>
            );
          })}

          {/* tracé en cours */}
          {live?.draft && live.draft.length > 1 && (
            <svg className="sx-draft" width={doc.width} height={doc.height} aria-hidden="true">
              <path
                d={live.draft.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ')}
                fill="none"
                stroke={IDENTITY_STROKE}
                strokeWidth={3}
                strokeLinecap="round"
              />
            </svg>
          )}

          {/* guides d’aimantation */}
          {live?.guides.map((g, i) => (
            <div
              key={i}
              className={`sx-guide sx-guide-${g.axis}`}
              style={
                g.axis === 'v'
                  ? { left: g.pos, width: Math.max(1, 1 / zoom) }
                  : { top: g.pos, height: Math.max(1, 1 / zoom) }
              }
            />
          ))}

          {/* marquee */}
          {marquee && (
            <div
              className="sx-marquee"
              style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h, borderWidth: Math.max(1, 1 / zoom) }}
            />
          )}

          {/* surbrillance de sélection */}
          {!preview && single && (
            <div
              className="sx-selection"
              style={{
                left: single.rect.x,
                top: single.rect.y,
                width: single.rect.w,
                height: single.rect.h,
                transform: single.rot ? `rotate(${single.rot}deg)` : undefined,
                borderWidth: Math.max(1, 1.5 / zoom),
              }}
            >
              {!single.el.locked && single.el.kind !== 'connector' && (
                <>
                  {HANDLES.map((h) => (
                    <i
                      key={h}
                      data-handle={h}
                      className="sx-handle"
                      style={{
                        width: 9 / zoom,
                        height: 9 / zoom,
                        cursor: HANDLE_CURSOR[h],
                        borderWidth: Math.max(1, 1.2 / zoom),
                      }}
                    />
                  ))}
                  <i
                    data-handle="rotate"
                    className="sx-handle sx-rotate"
                    style={{
                      width: 11 / zoom,
                      height: 11 / zoom,
                      top: -26 / zoom,
                      borderWidth: Math.max(1, 1.4 / zoom),
                    }}
                  />
                </>
              )}
            </div>
          )}
          {!preview && multiBox && (
            <div
              className="sx-selection is-multi"
              style={{
                left: multiBox.x,
                top: multiBox.y,
                width: multiBox.w,
                height: multiBox.h,
                borderWidth: Math.max(1, 1.5 / zoom),
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

const IDENTITY_STROKE = '#43129A';

function textAreaBase(el: StudioElement): React.CSSProperties {
  return {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    margin: 0,
    padding: el.kind === 'text' ? 0 : '8px 12px',
    border: 'none',
    outline: 'none',
    resize: 'none',
    background: 'rgba(255,255,255,0.0)',
    overflow: 'hidden',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  };
}

function st_setEditText(id: string, value: string) {
  useStudio.getState().update(
    (doc) => {
      for (const page of doc.pages) {
        const el = page.elements.find((e) => e.id === id);
        if (!el) continue;
        if (el.kind === 'text') el.text = value;
        else if (el.kind === 'shape') el.label = value;
      }
    },
    { coalesce: `text:${id}` },
  );
}

function rotatedRect(r: Rect, rot: number): Rect {
  if (!rot) return r;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const corners = [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x + r.w, r.y + r.h],
    [r.x, r.y + r.h],
  ].map(([px, py]) => {
    const [dx, dy] = rotateVec(px - cx, py - cy, rot);
    return [cx + dx, cy + dy];
  });
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

function unionRects(rects: Rect[]): Rect | null {
  if (!rects.length) return null;
  let x = Infinity;
  let y = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const r of rects) {
    x = Math.min(x, r.x);
    y = Math.min(y, r.y);
    right = Math.max(right, r.x + r.w);
    bottom = Math.max(bottom, r.y + r.h);
  }
  return { x, y, w: right - x, h: bottom - y };
}

function intersectsAABB(el: StudioElement, rect: Rect): boolean {
  const b = boundsOf(el);
  return b.x < rect.x + rect.w && b.x + b.w > rect.x && b.y < rect.y + rect.h && b.y + b.h > rect.y;
}
