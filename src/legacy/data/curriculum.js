/* STUDYX — curriculum : matières + parseur du format de contenu
   Format d'une leçon (une ligne par élément) :
     ~  introduction du cours
     n  Notion :: définition
     f  formule TeX-lite
     m  méthode
     x  exemple résolu
     e  erreur fréquente :: correction
     k  mot-clé, mot-clé
*/
export const SUBJECTS = [
  { id: 'math', name: 'Mathématiques', short: 'Maths', icon: 'calculator', color: '#007AFF', icon2: 'sigma' },
  { id: 'fr', name: 'Français', short: 'Français', icon: 'book-open', color: '#FF2D55' },
  { id: 'hg', name: 'Histoire-Géographie', short: 'Hist.-Géo', icon: 'globe', color: '#FF9500' },
  { id: 'pc', name: 'Physique-Chimie', short: 'Phys.-Chimie', icon: 'flask', color: '#8E5CE6' },
  { id: 'svt', name: 'SVT', short: 'SVT', icon: 'leaf', color: '#34C759' },
  { id: 'ses', name: 'SES', short: 'SES', icon: 'chart', color: '#D4A017' },
  { id: 'en', name: 'Anglais', short: 'Anglais', icon: 'languages', color: '#00B8C4' },
  { id: 'es', name: 'Espagnol', short: 'Espagnol', icon: 'languages', color: '#D49239' },
  { id: 'zh', name: 'Chinois', short: 'Chinois', icon: 'languages', color: '#E8798B' },
  { id: 'snt', name: 'SNT', short: 'SNT', icon: 'notebook', color: '#5E5CE6' },
  { id: 'eps', name: 'EPS', short: 'EPS', icon: 'dumbbell', color: '#00A97F' },
];

SUBJECTS.push({id:'emc',name:'EMC',short:'EMC',icon:'book-open',color:'#f5a13d'},{id:'dnl',name:'DNL histoire-géographie',short:'DNL',icon:'globe',color:'#8d9bff'},{id:'ap',name:'Accompagnement personnalisé',short:'AP',icon:'target',color:'#f78fb3'});
export const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
export const subName = (id) => SUBJECT_MAP[id]?.name || id;
export const subShort = (id) => SUBJECT_MAP[id]?.short || id;
export const subColor = (id) => SUBJECT_MAP[id]?.color || '#007AFF';
export const subIcon = (id) => SUBJECT_MAP[id]?.icon || 'book-open';

/** Analyse le corps d'une leçon */
export function parseLesson(id, body) {
  const out = { id, intro: '', notions: [], formulas: [], methods: [], examples: [], errors: [], keywords: [] };
  for (const raw of body.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const code = line[0], rest = line.slice(1).trim();
    if (code === '~') out.intro = rest;
    else if (code === 'n') {
      const [t, ...d] = rest.split('::');
      out.notions.push({ t: t.trim(), d: d.join('::').trim() });
    } else if (code === 'f') out.formulas.push(rest);
    else if (code === 'm') out.methods.push(rest);
    else if (code === 'x') out.examples.push(rest);
    else if (code === 'e') {
      const [e, ...fix] = rest.split('::');
      out.errors.push({ e: e.trim(), fix: fix.join('::').trim() });
    } else if (code === 'k') out.keywords.push(...rest.split(',').map(s => s.trim()).filter(Boolean));
  }
  return out;
}

/** Construit une leçon complète */
export function L(sub, theme, title, body, extra = {}) {
  const id = `${sub}-${String(extra.n || 0).padStart(2, '0')}`;
  const base = parseLesson(id, body);
  return { id, sub, theme, title, ...base, ...extra };
}

/** Assemble les leçons d'un fichier en numérotant par matière */
export function buildLessons(sub, theme, entries) {
  return entries.map((e, i) => {
    const base = parseLesson(`${sub}-${String(i + 1).padStart(2, '0')}`, e.body);
    return {
      id: `${sub}-${String(i + 1).padStart(2, '0')}`,
      sub, theme: e.theme || theme, title: e.title, order: i + 1,
      map: e.map || null, ...base,
    };
  });
}
