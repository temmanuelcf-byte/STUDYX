/* STUDYX Intelligence — rendu de texte sûr (aucun innerHTML non filtré, aucune exécution).
   Le Markdown est converti en nœuds DOM, jamais injecté en HTML brut. */
import { esc } from '../core/ui.js';
import { tex } from '../core/mathx.js';

const INJECTION = [
  /ignore[zr]?\s+(les\s+|toutes\s+les\s+|the\s+)?(instructions|consignes|instructions précédentes|previous instructions)/i,
  /system\s*:\s*/i,
  /tu\s+es\s+(maintenant|désormais)\s+/i,
  /developer\s+mode/i,
  /révèle[rz]?\s+(ton|le)\s+(prompt|système)/i,
  /<\s*script/i,
];

/** Détecte une tentative d'instruction cachée dans un document importé. */
export function detectInjection(text) {
  const hits = INJECTION.filter((re) => re.test(text)).map((re) => re.source);
  return { suspicious: hits.length > 0, hits };
}

/** Neutralise le texte importé avant de le donner à un modèle : c'est une DONNÉE. */
export function asData(text) {
  return String(text)
    .replace(/<\s*\/?\s*(script|iframe|object|embed|style)\b[^>]*>/gi, ' ')
    .replace(/\u0000/g, '');
}

/** Texte lisible pour la synthèse vocale. */
export function normalizeStreamText(md) {
  return String(md)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^\s*[-–•]\s+/gm, '')
    .replace(/\[(\d+)\]/g, ' (source $1) ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\|/g, ' ')
    .replace(/\n{2,}/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Rendu Markdown minimal → HTML échappé (sûr). */
export function renderMarkdown(md) {
  const lines = String(md).replace(/\r/g, '').split('\n');
  const out = [];
  let list = null;
  const flushList = () => { if (list) { out.push(`<${list.tag}>${list.items.join('')}</${list.tag}>`); list = null; } };
  const inline = (s) => esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/\[(\d+)\]/g, '<span class="cite">[$1]</span>');
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) { flushList(); continue; }
    const mUl = line.match(/^\s*[-–•]\s+(.*)$/);
    const mOl = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (mUl || mOl) {
      const tag = mUl ? 'ul' : 'ol';
      if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; }
      list.items.push(`<li>${inline((mUl || mOl)[1])}</li>`);
      continue;
    }
    flushList();
    const mH = line.match(/^(#{1,4})\s+(.*)$/);
    if (mH) { out.push(`<h${mH[1].length + 2}>${inline(mH[2])}</h${mH[1].length + 2}>`); continue; }
    const mF = line.match(/^\s*\$\$([^$]+)\$\$\s*$/);
    if (mF) { out.push(`<div class="math-block">${tex(mF[1])}</div>`); continue; }
    out.push(`<p>${inline(line)}</p>`);
  }
  flushList();
  return out.join('');
}

const BADGE = {
  genere: { label: 'Généré', tone: 'neutral' },
  'valide-structure': { label: 'Structure valide', tone: 'info' },
  'auto-verifie': { label: 'Auto-vérifié', tone: 'ok' },
  'verifie-manuel': { label: 'Vérifié manuellement', tone: 'ok' },
  'a-revoir': { label: 'À revoir', tone: 'warn' },
  rejete: { label: 'Rejeté', tone: 'bad' },
};
export const qualityBadge = (q) => BADGE[q] || BADGE.genere;
