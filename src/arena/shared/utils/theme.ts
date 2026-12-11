/**
 * Lecture des couleurs du thème courant.
 * Nécessaire pour les bibliothèques de dessin (SVG de Hanzi Writer, JSXGraph) qui
 * n'acceptent pas de variables CSS : `fill="var(--ink)"` est une couleur invalide en SVG.
 */
export function themeColor(name: string, fallback = '#1a2230'): string {
  if (typeof window === 'undefined') return fallback;
  const value = getComputedStyle(document.querySelector('.arena-scope') || document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function themeColors() {
  return {
    ink: themeColor('--ink', '#1a2230'),
    ink2: themeColor('--ink-2', '#4a5568'),
    ink3: themeColor('--ink-3', '#78859a'),
    line: themeColor('--line', '#e2e8f0'),
    lineStrong: themeColor('--line-strong', '#d6dfea'),
    primary: themeColor('--primary', '#5b8dd6'),
    primarySoft: themeColor('--primary-soft', '#eaf1fb'),
    surface: themeColor('--surface', '#ffffff'),
    surface3: themeColor('--surface-3', '#f5f7fa'),
    ok: themeColor('--ok', '#2f9e6b'),
    warn: themeColor('--warn', '#c98a1b'),
    danger: themeColor('--danger', '#d05252'),
    violet: themeColor('--violet', '#8b7fd4'),
  };
}
