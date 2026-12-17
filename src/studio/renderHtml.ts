/** Fragment HTML partagés entre l’affichage React et l’export SVG :
 * le même générateur produit le DOM écran et le marqueur exporté. */

import type { QuizElement, ShapeElement, TextElement } from './types.ts';
import { cssOf, textStyleOf } from './model.ts';
import { escapeXml, renderLatex } from './latex.ts';

export { escapeXml };

const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Style du libellé centré d’une forme. */
export function labelStyleOf(el: ShapeElement): Record<string, string | number> {
  return {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    whiteSpace: 'pre-line',
    wordBreak: 'break-word',
    overflow: 'hidden',
    padding: '8px 12px',
    boxSizing: 'border-box',
    fontSize: `${el.labelSize}px`,
    fontWeight: el.labelWeight,
    color: el.labelColor,
    fontFamily: UI_FONT,
    lineHeight: 1.25,
    pointerEvents: 'none',
  };
}

/** Élément texte complet pour un `foreignObject` d’export. */
export function textDivHtml(el: TextElement): string {
  return `<div xmlns="http://www.w3.org/1999/xhtml" style="${escapeXml(
    cssOf(textStyleOf(el)),
  )}">${escapeXml(el.text)}</div>`;
}

export function labelDivHtml(el: ShapeElement): string {
  if (!el.label) return '';
  return `<div xmlns="http://www.w3.org/1999/xhtml" style="${escapeXml(
    cssOf(labelStyleOf(el)),
  )}">${escapeXml(el.label)}</div>`;
}

export function latexDivHtml(el: { source: string; color: string; fontSize: number }): string {
  const style = escapeXml(
    cssOf({
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      color: el.color,
      fontSize: `${el.fontSize}px`,
      fontFamily: UI_FONT,
    }),
  );
  return `<div xmlns="http://www.w3.org/1999/xhtml" style="${style}">${renderLatex(el.source, true)}</div>`;
}

const QUIZ_FONT = UI_FONT;

/** Carte de quiz autonome (styles en ligne) : écran et export partagent ce HTML.
 * `choice` = index choisi en aperçu, null en mode édition. */
export function quizHtml(el: QuizElement, choice: number | null): string {
  const accent = /^#[0-9a-f]{6}$/i.test(el.accent ?? '') ? el.accent : '#43129A';
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const scored = choice !== null && el.correct >= 0 && el.correct < el.answers.length;
  const rows = el.answers
    .map((answer, i) => {
      const isCorrect = scored && i === el.correct;
      const isWrongPick = scored && choice === i && i !== el.correct;
      const border = isCorrect
        ? '#1F9D63'
        : isWrongPick
          ? '#D64550'
          : '#DCE4E1';
      const bg = isCorrect ? '#E5F6EE' : isWrongPick ? '#FDECEF' : '#F5F8F6';
      const mark = isCorrect
        ? '✓'
        : isWrongPick
          ? '✕'
          : '';
      const markColor = isCorrect ? '#1F9D63' : '#D64550';
      return `<div data-answer="${i}" style="display:flex;align-items:center;gap:10px;border:1.5px solid ${border};border-radius:10px;padding:9px 12px;background:${bg};min-height:40px;box-sizing:border-box;cursor:pointer"><span style="flex:0 0 auto;width:24px;height:24px;border-radius:50%;background:${accent};color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700">${letters[i] ?? i + 1}</span><span style="flex:1;min-width:0;font-size:15px;line-height:1.35;color:#15121D;white-space:pre-wrap;word-break:break-word">${escapeXml(
        answer,
      )}</span>${
        mark
          ? `<span style="flex:0 0 auto;font-size:15px;font-weight:700;color:${markColor}">${mark}</span>`
          : ''
      }</div>`;
    })
    .join('');
  const answerArea = el.answers.length
    ? rows
    : `<div style="font-size:14px;color:#6B7A80">Ajoute des réponses dans les propriétés.</div>`;
  return `<div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;box-sizing:border-box;background:#FFFFFF;border:2px solid ${accent};border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:12px;overflow:hidden;font-family:${escapeXml(
    QUIZ_FONT,
  )}"><div style="font-size:18px;font-weight:700;line-height:1.3;color:#15121D;white-space:pre-wrap;word-break:break-word">${escapeXml(
    el.question,
  )}</div><div style="flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;justify-content:flex-start;overflow:hidden">${answerArea}</div></div>`;
}
