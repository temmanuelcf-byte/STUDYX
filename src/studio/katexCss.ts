/** CSS KaTeX autonome pour l’export : les polices embarquées en data URL
 * restent lisibles dans un SVG isolé (image, hors page). */

import katexCss from 'katex/dist/katex.min.css?inline';

let cached: Promise<string> | null = null;

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function mimeFor(url: string): string {
  if (url.endsWith('.woff2')) return 'font/woff2';
  if (url.endsWith('.woff')) return 'font/woff';
  if (url.endsWith('.ttf')) return 'font/ttf';
  return 'application/octet-stream';
}

async function inlineFonts(css: string): Promise<string> {
  const urls = new Set<string>();
  for (const m of css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
    const u = m[2].trim();
    if (!u.startsWith('data:')) urls.add(u);
  }
  if (!urls.size) return css;
  let out = css;
  for (const u of urls) {
    try {
      const resolved = new URL(u, location.href).href;
      const res = await fetch(resolved);
      if (!res.ok) continue;
      const data = `data:${mimeFor(u)};base64,${toBase64(await res.arrayBuffer())}`;
      out = out.split(u).join(data);
    } catch {
      /* conserve l’URL d’origine : le rendu reste correct hors export strict */
    }
  }
  return out;
}

/** CSS KaTeX complet avec polices embarquées (mémoïsé). */
export function inlineKatexCss(): Promise<string> {
  cached ??= inlineFonts(katexCss);
  return cached;
}
