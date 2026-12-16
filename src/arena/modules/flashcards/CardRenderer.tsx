/**
 * Rendu d’une carte STUDYX selon son type (texte, trou, maths, visuel,
 * vocabulaire, hanzi+pinyin). Composant pur : aucune dépendance de service,
 * uniquement des props + le primitive de rendu TeX partagé.
 */
import React, { useMemo } from 'react';
import { Tex } from '../../shared/components/Math';
import { svgIsSafe } from '../../core/srs/format.mjs';

export interface RenderableCard {
  type?: string;
  front: string;
  back: string;
  extra?: string;
  pinyin?: string;
  svg?: string;
  latex?: string;
}

export type CardSide = 'front' | 'back';

interface Props {
  card: RenderableCard;
  side: CardSide;
  /** Recto d’un texte à trous : masque les réponses. */
  hideCloze?: boolean;
  className?: string;
}

/** Découpe un texte en segments texte / formule `$…$`. */
function splitMath(text: string): Array<{ kind: 'text' | 'math'; value: string }> {
  const out: Array<{ kind: 'text' | 'math'; value: string }> = [];
  const re = /\$([^$]+)\$/g;
  let last = 0;
  let match = re.exec(text);
  while (match) {
    if (match.index > last) out.push({ kind: 'text', value: text.slice(last, match.index) });
    out.push({ kind: 'math', value: match[1] });
    last = match.index + match[0].length;
    match = re.exec(text);
  }
  if (last < text.length) out.push({ kind: 'text', value: text.slice(last) });
  return out;
}

/** Remplace `[[réponse]]` par un blanc (recto) ou le révèle (verso). */
function clozeText(text: string, hide: boolean): string {
  return text.replace(/\[\[([^\]]+)\]\]/g, (_all, answer: string) =>
    hide ? '▢'.repeat(Math.min(Math.max(answer.trim().length, 3), 10)) : answer,
  );
}

function RichText({ text, hideCloze = false }: { text: string; hideCloze?: boolean }) {
  const segments = useMemo(() => splitMath(clozeText(text, hideCloze)), [text, hideCloze]);
  return (
    <>
      {segments.map((segment, index) =>
        segment.kind === 'math' ? (
          <Tex key={index}>{segment.value}</Tex>
        ) : (
          <React.Fragment key={index}>{segment.value}</React.Fragment>
        ),
      )}
    </>
  );
}

export function CardRenderer({ card, side, hideCloze, className }: Props) {
  const text = side === 'front' ? card.front : card.back;
  const isCloze = card.type === 'cloze';
  const isHanzi = card.type === 'hanzi' && side === 'front';
  const showSvg = card.type === 'visual' && card.svg && svgIsSafe(card.svg);
  const showPinyin = card.type === 'hanzi' && side === 'back' && card.pinyin;

  return (
    <span className={`srs-card-face ${className ?? ''}`}>
      {showSvg && side === 'front' ? (
        <span className="srs-card-visual"><img src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(card.svg)} alt="" /></span>
      ) : null}
      {isHanzi ? (
        <span className="srs-card-hanzi" lang="zh">
          {text}
        </span>
      ) : (
        <span className="srs-card-text">
          <RichText text={text} hideCloze={isCloze && side === 'front' ? true : hideCloze} />
        </span>
      )}
      {showPinyin ? (
        <span className="srs-card-pinyin" lang="zh-Latn">
          {card.pinyin}
        </span>
      ) : null}
      {side === 'back' && card.extra ? (
        <span className="srs-card-extra">
          <RichText text={card.extra} />
        </span>
      ) : null}
      {side === 'back' && card.type === 'math' && card.latex && !text.includes('$') ? (
        <span className="srs-card-extra">
          <Tex>{card.latex}</Tex>
        </span>
      ) : null}
    </span>
  );
}

export default CardRenderer;
