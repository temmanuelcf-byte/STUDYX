/**
 * Configuration de Hanzi Writer avec données locales (aucun CDN).
 * Les tracés proviennent du paquet hanzi-writer-data (licence Arphic PL).
 *
 * Hanzi Writer colorise ses tracés dans un canevas SVG : il lui faut des couleurs
 * concrètes, pas des variables CSS (`fill="var(--ink)"` est invalide en SVG).
 * On lit donc les variables du thème au moment de la création.
 */
import HanziWriter from 'hanzi-writer';
import type { HanziWriterOptions, CharacterJson } from 'hanzi-writer';
import { themeColors } from '../../shared/utils/theme';

const loader = async (char: string): Promise<CharacterJson> => {
  const response = await fetch(`/hanzi/data/${encodeURIComponent(char)}.json`);
  if (!response.ok) throw new Error(`Données de tracé indisponibles hors ligne pour « ${char} ».`);
  return (await response.json()) as CharacterJson;
};

export function createWriter(element: HTMLElement, char: string, options: Partial<HanziWriterOptions> = {}) {
  const c = themeColors();
  return HanziWriter.create(element, char, {
    width: 180,
    height: 180,
    padding: 8,
    showOutline: true,
    showCharacter: false,
    strokeColor: c.ink,
    outlineColor: c.lineStrong,
    highlightColor: c.primary,
    drawingColor: c.primary,
    radicalColor: c.primary,
    highlightOnComplete: true,
    charDataLoader: loader,
    ...options,
  });
}

export { HanziWriter };
export const HANZI_LOCAL_CHARS = ['你', '好', '谢', '学', '生', '们', '老', '师', '校', '朋', '友', '今', '汉', '语'];
