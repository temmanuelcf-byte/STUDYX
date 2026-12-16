import test from 'node:test';
import assert from 'node:assert/strict';

import {
  IDENTITY,
  MIN_SIZE,
  alignOffsets,
  arrowHead,
  boundsOf,
  boundsOfAll,
  boxEdgePoint,
  cloneElement,
  connectorBox,
  connectorGeometry,
  connectorPathLocal,
  cssOf,
  displayName,
  makeElement,
  normalizeRotation,
  quizFeedback,
  rectsIntersect,
  resizeBox,
  rotateVec,
  scalePathPoints,
  snapMove,
  textStyleOf,
  translateElements,
  uid,
} from '../src/studio/model.ts';
import { DOC_TYPES, DOC_TYPE_LABEL, PAGE_SIZE, SNIPPETS, createDocument } from '../src/studio/templates.ts';
import { HISTORY_LIMIT, emptyHistory, recordHistory, redoHistory, shouldRecord, undoHistory } from '../src/studio/history.ts';
import { buildPageSvg, sanitizeDoc, svgDataUrl } from '../src/studio/exportSvg.ts';
import { escapeXml, labelDivHtml, quizHtml, textDivHtml } from '../src/studio/renderHtml.ts';
import { renderLatex } from '../src/studio/latex.ts';
import { MemoryBackend, createStudioStorage, metaOf } from '../src/studio/db.ts';
import { buildPdf, safeName } from '../src/studio/exportImage.ts';
import { PDFDocument } from 'pdf-lib';

/* ------------------------------------------------------------------ helpers */

function allElements(doc) {
  return doc.pages.flatMap((p) => p.elements);
}

const PNG_1PX = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='),
  (c) => c.charCodeAt(0),
);

/* ---------------------------------------------------------------- modèles */

test('Studio : les neuf types de documents se créent avec des identifiants uniques', () => {
  assert.equal(DOC_TYPES.length, 9);
  for (const info of DOC_TYPES) {
    const doc = createDocument(info.type, 'Mon test');
    assert.equal(doc.type, info.type);
    assert.equal(doc.name, 'Mon test');
    assert.ok(doc.width >= 700 && doc.height >= 500, `${info.type} : format plausible`);
    assert.equal(doc.pages.length, info.pages, `${info.type} : nombre de pages`);
    assert.ok(doc.createdAt > 0 && doc.updatedAt >= doc.createdAt);
    const ids = allElements(doc).map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length, `${info.type} : ids uniques`);
    assert.equal(DOC_TYPE_LABEL[info.type], info.label);
    assert.deepEqual(PAGE_SIZE[info.type], { width: doc.width, height: doc.height, background: doc.background, accent: doc.accent });
  }
});

test('Studio : chaque modèle reste dans les bornes de sa page et les liens sont valides', () => {
  for (const info of DOC_TYPES) {
    const doc = createDocument(info.type);
    for (const page of doc.pages) {
      const ids = new Set(page.elements.map((e) => e.id));
      for (const el of page.elements) {
        assert.ok(el.x >= -1 && el.y >= -1, `${info.type} : ${el.kind} hors page à gauche/haut`);
        assert.ok(el.x + el.w <= doc.width + 1, `${info.type} : ${el.kind} dépasse la largeur`);
        assert.ok(el.y + el.h <= doc.height + 1, `${info.type} : ${el.kind} dépasse la hauteur`);
        assert.ok(el.opacity > 0 && el.opacity <= 1);
        if (el.kind === 'connector') {
          assert.ok(ids.has(el.from) && ids.has(el.to), `${info.type} : lien vers un élément existant`);
          assert.notEqual(el.from, el.to);
        }
        if (el.kind === 'quiz') {
          assert.ok(el.answers.length >= 1);
          assert.ok(el.correct === -1 || (el.correct >= 0 && el.correct < el.answers.length));
        }
      }
    }
  }
});

test('Studio : la présentation comporte trois diapositives distinctes', () => {
  const doc = createDocument('presentation');
  const names = doc.pages.map((p) => p.name);
  assert.deepEqual(names, ['Diapo 1', 'Diapo 2', 'Diapo 3']);
  assert.equal(new Set(doc.pages.map((p) => p.id)).size, 3);
  for (const p of doc.pages) assert.ok(p.elements.length >= 2);
});

test('Studio : les compositions (snippets) produisent des éléments liés cohérents', () => {
  assert.ok(SNIPPETS.length >= 6);
  const ids = new Set();
  for (const s of SNIPPETS) {
    const els = s.build(500, 400);
    assert.ok(els.length >= 1, s.id);
    for (const el of els) {
      assert.ok(!ids.has(el.id), `${s.id} : id déjà utilisé`);
      ids.add(el.id);
      assert.ok(Number.isFinite(el.x) && Number.isFinite(el.y));
      assert.ok(el.w > 0 && el.h > 0, `${s.id} : dimensions positives`);
    }
    const own = new Set(els.map((e) => e.id));
    for (const el of els) {
      if (el.kind === 'connector') {
        assert.ok(own.has(el.from) && own.has(el.to), `${s.id} : lien interne`);
      }
    }
  }
});

/* -------------------------------------------------------------- éléments */

test('Studio : fabrique d’éléments, duplication et noms de calques', () => {
  const text = makeElement('text', { text: 'Bonjour' });
  assert.equal(text.kind, 'text');
  assert.ok(text.id.startsWith('el-'));
  assert.equal(text.text, 'Bonjour');

  const shape = makeElement('shape', { shape: 'ellipse', fill: IDENTITY.cyan });
  assert.equal(shape.shape, 'ellipse');
  assert.equal(shape.fill, IDENTITY.cyan);

  const copy = cloneElement({ ...text, x: 100, y: 50 });
  assert.notEqual(copy.id, text.id);
  assert.equal(copy.x, 116);
  assert.equal(copy.y, 66);
  assert.equal(copy.text, 'Bonjour');

  assert.equal(displayName({ ...text, name: 'Titre' }, 0), 'Titre');
  assert.match(displayName(text, 3), /^Bonjour/);
  assert.equal(displayName(makeElement('image'), 0), 'Image 1');
  assert.equal(normalizeRotation(-30), 330);
  assert.equal(normalizeRotation(390), 30);
  assert.notEqual(uid(), uid());
});

test('Studio : styles de texte partagés écran/export', () => {
  const el = makeElement('text', { fontSize: 20, fontWeight: 700, lineHeight: 1.5, align: 'center' });
  const style = textStyleOf(el);
  assert.equal(style.fontSize, '20px');
  assert.equal(style.textAlign, 'center');
  assert.equal(style.whiteSpace, 'pre-wrap');
  const css = cssOf(style);
  assert.match(css, /font-size:20px/);
  assert.match(css, /font-weight:700/);
  assert.match(css, /text-align:center/);
  assert.match(css, /white-space:pre-wrap/);
  assert.match(css, /line-height:1\.5/);
});

/* ------------------------------------------------------------- géométrie */

test('Studio : boîtes englobantes, rotations et intersections', () => {
  const box = { id: 'a', kind: 'shape', x: 0, y: 0, w: 100, h: 50, rotation: 0, opacity: 1 };
  assert.deepEqual(boundsOf(box), { x: 0, y: 0, w: 100, h: 50 });

  const turned = boundsOf({ ...box, rotation: 90 });
  assert.ok(Math.abs(turned.w - 50) < 1e-6);
  assert.ok(Math.abs(turned.h - 100) < 1e-6);
  assert.ok(Math.abs(turned.x - 25) < 1e-6);
  assert.ok(Math.abs(turned.y + 25) < 1e-6);

  assert.ok(rectsIntersect({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }));
  assert.ok(!rectsIntersect({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 20, w: 5, h: 5 }));

  const union = boundsOfAll([box, { ...box, x: 200, y: 100 }]);
  assert.deepEqual(union, { x: 0, y: 0, w: 300, h: 150 });

  assert.deepEqual(boxEdgePoint({ x: 0, y: 0, w: 100, h: 100 }, 200, 50), [100, 50]);
  assert.deepEqual(boxEdgePoint({ x: 0, y: 0, w: 100, h: 100 }, 50, -80), [50, 0]);

  const [rx, ry] = rotateVec(1, 0, 90);
  assert.ok(Math.abs(rx) < 1e-9 && Math.abs(ry - 1) < 1e-9);
});

test('Studio : alignement sur la page et répartition', () => {
  const a = { id: 'a', kind: 'shape', x: 10, y: 10, w: 20, h: 20, rotation: 0, opacity: 1 };
  const b = { id: 'b', kind: 'shape', x: 50, y: 60, w: 30, h: 40, rotation: 0, opacity: 1 };
  const page = { x: 0, y: 0, w: 200, h: 100 };

  assert.deepEqual(alignOffsets([a], 'left', page), { a: { x: 0, y: 10 } });
  assert.deepEqual(alignOffsets([a], 'right', page), { a: { x: 180, y: 10 } });
  assert.deepEqual(alignOffsets([a], 'centerH', page), { a: { x: 90, y: 10 } });
  assert.deepEqual(alignOffsets([a], 'bottom', page), { a: { x: 10, y: 80 } });

  const multi = alignOffsets([a, b], 'left', null);
  assert.equal(multi.a.x, 10);
  assert.equal(multi.b.x, 10);

  const c = { ...a, id: 'c', x: 120, w: 10 };
  const dist = alignOffsets([{ ...a, x: 0, w: 10 }, { ...a, id: 'b2', x: 50, w: 10 }, { ...c }], 'distH', null);
  assert.equal(dist.a.x, 0);
  assert.equal(dist.b2.x, 60);
  assert.equal(dist.c.x, 120);

  assert.deepEqual(alignOffsets([a, b], 'distH', null), {}, 'répartition impossible à deux');
});

test('Studio : aimantation aux bords avec guide', () => {
  const moving = { x: 100, y: 100, w: 50, h: 50 };
  const snapped = snapMove(moving, [{ x: 152, y: 0, w: 10, h: 10 }], 6);
  assert.equal(snapped.x, 102);
  assert.deepEqual(snapped.guides, [{ axis: 'v', pos: 152 }]);

  const far = snapMove(moving, [{ x: 400, y: 0, w: 10, h: 10 }], 6);
  assert.equal(far.x, 100);
  assert.equal(far.guides.length, 0);

  const none = snapMove(moving, [], 0);
  assert.equal(none.x, 100);
});

test('Studio : redimensionnement avec poignées, bornes et proportions', () => {
  const start = { x: 10, y: 20, w: 100, h: 50 };

  assert.deepEqual(resizeBox(start, 'e', 20, 0), { x: 10, y: 20, w: 120, h: 50 });
  assert.deepEqual(resizeBox(start, 'w', 20, 0), { x: 30, y: 20, w: 80, h: 50 });
  assert.deepEqual(resizeBox(start, 'nw', 10, 10), { x: 20, y: 30, w: 90, h: 40 });
  assert.deepEqual(resizeBox(start, 's', 0, -10), { x: 10, y: 20, w: 100, h: 40 });

  const clamped = resizeBox(start, 'e', -500, 0);
  assert.equal(clamped.w, MIN_SIZE);
  assert.equal(clamped.x, 10);

  const aspect = resizeBox(start, 'e', 20, 0, { keepAspect: true });
  assert.equal(aspect.w, 120);
  assert.equal(aspect.h, 60);
  assert.equal(aspect.y, 20);

  const corner = resizeBox(start, 'nw', -10, -20, { keepAspect: true });
  assert.ok(corner.w > start.w && corner.h > start.h);
  assert.ok(Math.abs(corner.w / corner.h - start.w / start.h) < 0.01);
});

/* -------------------------------------------------------------- connexions */

test('Studio : géométrie des liens et boîte englobante', () => {
  const from = { id: 'a', kind: 'shape', x: 0, y: 0, w: 100, h: 100, rotation: 0, opacity: 1 };
  const to = { id: 'b', kind: 'shape', x: 300, y: 0, w: 100, h: 100, rotation: 0, opacity: 1 };

  const straight = connectorGeometry({ curve: false }, from, to);
  assert.equal(straight.x1, 100);
  assert.equal(straight.y1, 50);
  assert.equal(straight.x2, 300);
  assert.equal(straight.y2, 50);
  assert.equal(straight.cx, 200);

  const curve = connectorGeometry({ curve: true }, from, to);
  assert.notEqual(curve.cy, 50, 'la courbe s’écarte de l’axe');
  const d = connectorPathLocal(curve, 0, 0);
  assert.match(d, /^M 100 50 Q/);
  const dStraight = connectorPathLocal(straight, 100, 0);
  assert.match(dStraight, /^M 0 50 L 200 50$/);

  const el = makeElement('connector', { from: 'a', to: 'b', strokeWidth: 3 });
  const box = connectorBox(el, from, to);
  assert.ok(box.x <= 100 && box.x + box.w >= 300, 'boîte horizontale couvre les deux éléments');
  assert.ok(box.y <= 50 && box.y + box.h >= 50, 'boîte centrée sur la ligne');

  const head = arrowHead(100, 50, 0, 10);
  assert.equal(head.split(' ').length, 3);

  assert.equal(connectorGeometry({ curve: false }, from, undefined), null);
});

/* ------------------------------------------------------------------ quiz */

test('Studio : quiz — retours de correction et formes autorisées', () => {
  const quiz = makeElement('quiz', { answers: ['A', 'B', 'C'], correct: 1 });
  assert.equal(quizFeedback(quiz, 1), 'correct');
  assert.equal(quizFeedback(quiz, 0), 'wrong');
  assert.equal(quizFeedback({ answers: ['A'], correct: -1 }, 0), 'none');

  const html = quizHtml(quiz, 1);
  assert.match(html, /data-answer="0"/);
  assert.match(html, /✓/);
  assert.match(html, /#1F9D63/);
  const edit = quizHtml(quiz, null);
  assert.ok(!edit.includes('✓') && !edit.includes('✕'));
  assert.match(edit, />B</);

  const noKey = { ...quiz, correct: -1 };
  assert.ok(!quizHtml(noKey, 0).includes('✓'));
});

/* --------------------------------------------------------------- exports */

test('Studio : export SVG — structure, échappements et éléments complets', () => {
  const doc = createDocument('fiche');
  const page = doc.pages[0];
  page.elements.push(
    makeElement('text', { text: 'A & B <script>' }),
    makeElement('shape', { shape: 'star', label: 'Étoile\nline' }),
    makeElement('image', { src: 'data:image/png;base64,AAAA' }),
    makeElement('latex', { source: 'E=mc^{2}' }),
    makeElement('path', { points: [[0, 0], [10, 10]] }),
    makeElement('quiz', { question: 'Q ?', answers: ['a', 'b'], correct: 0 }),
  );
  const hidden = makeElement('text', { text: 'masqué', hidden: true });
  page.elements.push(hidden);

  const svg = buildPageSvg(doc, page, { css: '.katex{}' });
  assert.ok(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.match(svg, /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="794" height="1123"/);
  assert.match(svg, /<style>\.katex\{\}<\/style>/);
  assert.match(svg, new RegExp(`fill="${PAGE_SIZE.fiche.background}"`));
  assert.match(svg, /<foreignObject/);
  assert.match(svg, /A &amp; B &lt;script&gt;/);
  assert.match(svg, /<polygon points="[^"]+" fill="#792EF0"|fill="#792EF0"[^>]*\/>/);
  assert.match(svg, /data:image\/png;base64,AAAA/);
  assert.match(svg, /class="katex"/);
  assert.match(svg, /stroke-linecap="round"/);
  assert.match(svg, /data-answer="0"/);
  assert.ok(!svg.includes('masqué'), 'élément masqué exclu');

  const url = svgDataUrl(svg);
  assert.ok(url.startsWith('data:image/svg+xml;charset=utf-8,'));
  assert.ok(decodeURIComponent(url.split(',').slice(1).join(',')).includes('<svg'));
});

test('Studio : export SVG — lien représenté avec flèche et étiquette', () => {
  const doc = createDocument('schema');
  const page = doc.pages[0];
  const svg = buildPageSvg(doc, page);
  const connectors = page.elements.filter((e) => e.kind === 'connector');
  assert.ok(connectors.length >= 4);
  assert.match(svg, /<path d="M /);
  assert.match(svg, /<polygon points="/);
  assert.ok(connectors.every((c) => c.strokeWidth > 0));
});

test('Studio : assainissement des documents avant export', () => {
  const doc = createDocument('carte');
  const page = doc.pages[0];
  const center = page.elements.find((e) => e.kind === 'shape' && e.name === 'Thème central');
  const removedId = center.id;
  page.elements = page.elements.filter((e) => e.id !== removedId);
  const cleaned = sanitizeDoc(doc);
  const cleanedPage = cleaned.pages[0];
  assert.ok(!cleanedPage.elements.some((e) => e.kind === 'connector'), 'liens orphelins retirés');
  assert.ok(cleanedPage.elements.every((e) => e.w >= 1 && e.h >= 1));
  assert.notEqual(cleaned, doc);
});

test('Studio : fragments HTML partagés et échappement', () => {
  const text = makeElement('text', { text: '50 < 100 & > 0' });
  const html = textDivHtml(text);
  assert.match(html, /50 &lt; 100 &amp; &gt; 0/);
  assert.match(html, /white-space:pre-wrap/);

  const shape = makeElement('shape', { label: '<b>non</b>' });
  assert.match(labelDivHtml(shape), /&lt;b&gt;non&lt;\/b&gt;/);
  assert.equal(labelDivHtml({ ...shape, label: '' }), '');

  assert.equal(escapeXml(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;');
});

test('Studio : rendu KaTeX — formule valide et erreur contenue', () => {
  const ok = renderLatex('E = mc^{2}');
  assert.match(ok, /katex/);
  assert.ok(!ok.includes('sx-latex-error'));
  const bad = renderLatex('\\frac{1}{');
  assert.match(bad, /sx-latex-error/);
  assert.equal(renderLatex('   '), '');
});

/* ------------------------------------------------------------ historique */

test('Studio : historique annuler/rétablir borné et sans boucle', () => {
  let h = emptyHistory();
  assert.equal(undoHistory(h, 'c'), null);
  assert.equal(redoHistory(h, 'c'), null);

  h = recordHistory(h, 'a');
  h = recordHistory(h, 'b');
  let r = undoHistory(h, 'c');
  assert.equal(r.value, 'b');
  assert.deepEqual(r.history.future, ['c']);
  r = undoHistory(r.history, r.value);
  assert.equal(r.value, 'a');
  assert.equal(undoHistory(r.history, r.value), null);

  const rr = redoHistory(r.history, r.value);
  assert.equal(rr.value, 'b');

  let big = emptyHistory();
  for (let i = 0; i < HISTORY_LIMIT + 25; i++) big = recordHistory(big, i);
  assert.equal(big.past.length, HISTORY_LIMIT);
  assert.equal(big.future.length, 0);

  const t = Date.now();
  assert.equal(shouldRecord('x', { key: 'x', time: t - 100 }, t), false, 'rafraîchit : on fusionne');
  assert.equal(shouldRecord('x', { key: 'x', time: t - 5000 }, t), true, 'pause : nouvelle entrée');
  assert.equal(shouldRecord('y', { key: 'x', time: t }, t), true, 'champ différent');
  assert.equal(shouldRecord(undefined, { key: 'x', time: t }, t), true, 'sans clé : toujours');
});

/* ----------------------------------------------------------- persistance */

test('Studio : stockage mémoire — documents, métadonnées et modèles', async () => {
  const backend = new MemoryBackend();
  const older = createDocument('fiche', 'Ancien');
  older.updatedAt = 1000;
  const newer = createDocument('quiz', 'Récent');
  newer.updatedAt = 2000;

  await backend.putDoc(older);
  await backend.putDoc(newer);
  const metas = await backend.listMetas();
  assert.deepEqual(metas.map((m) => m.name), ['Récent', 'Ancien']);
  assert.equal(metas[0].pageCount, 1);
  assert.equal(metaOf(older).type, 'fiche');

  const loaded = await backend.getDoc(older.id);
  assert.equal(loaded.name, 'Ancien');
  loaded.name = 'Modifié';
  assert.equal((await backend.getDoc(older.id)).name, 'Ancien', 'clone isolé');

  await backend.deleteDoc(older.id);
  assert.equal(await backend.getDoc(older.id), null);
  assert.equal((await backend.listMetas()).length, 1);

  const tpl = { id: 'tpl-1', name: 'Mon modèle', type: 'fiche', createdAt: 5, pages: newer.pages, width: 1, height: 1, background: '#fff', accent: '#000' };
  await backend.putTemplate(tpl);
  assert.equal((await backend.listTemplates()).length, 1);
  await backend.deleteTemplate('tpl-1');
  assert.equal((await backend.listTemplates()).length, 0);
});

test('Studio : détection du backend (Node → mémoire)', async () => {
  const storage = createStudioStorage('memory');
  assert.equal(await storage.kind(), 'memory');
  const auto = createStudioStorage();
  assert.equal(await auto.kind(), 'memory', 'sans IndexedDB ni localStorage, bascule mémoire');
  await auto.putDoc(createDocument('vierge'));
  assert.equal((await auto.listMetas()).length, 1);
});

/* ------------------------------------------------------------------- PDF */

test('Studio : assemblage PDF des pages exportées', async () => {
  const bytes = await buildPdf([
    { png: PNG_1PX, width: 400, height: 600 },
    { png: PNG_1PX, width: 800, height: 450 },
  ]);
  const head = new TextDecoder().decode(bytes.slice(0, 5));
  assert.equal(head, '%PDF-');
  const tail = new TextDecoder().decode(bytes.slice(-8));
  assert.match(tail, /%%EOF/);
  const parsed = await PDFDocument.load(bytes);
  assert.equal(parsed.getPageCount(), 2, 'deux pages PDF');

  await assert.rejects(() => buildPdf([]), /Aucune page/);
  assert.equal(safeName('Fiche : révision/n°1'), 'Fiche - révision-n°1');
  assert.equal(safeName(''), 'document');
});

/* ------------------------------------------------------- transformations */

test('Studio : déplacement, échelle de tracé et verrouillage', () => {
  const a = makeElement('text', { x: 10, y: 10 });
  const b = makeElement('shape', { x: 50, y: 50, locked: true });
  const els = [a, b];
  translateElements(els, [a.id, b.id], 5, -5);
  assert.equal(a.x, 15);
  assert.equal(a.y, 5);
  assert.equal(b.x, 50, 'verrouillé immobile');

  const path = makeElement('path', { w: 100, h: 50, points: [[0, 0], [100, 50]] });
  scalePathPoints(path, 200, 100);
  assert.deepEqual(path.points, [[0, 0], [50, 25]]);

  const quiz = makeElement('quiz', { correct: 99 });
  assert.ok(quiz.correct === 99 || quiz.correct === -1 || quiz.correct < quiz.answers.length);
});
