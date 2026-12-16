/** Exports binaires du Studio : rasterisation SVG → PNG (navigateur) puis
 * assemblage PDF via pdf-lib (fonctionne aussi sous Node pour les tests). */

import { PDFDocument } from 'pdf-lib';
import type { StudioDoc, StudioPage } from './types.ts';
import { buildPageSvg } from './exportSvg.ts';

export interface RasterOptions {
  /** Échelle de rendu (2 = double densité, net sur écran Retina). */
  scale?: number;
  /** CSS KaTeX à inclure dans le SVG. */
  css?: string;
}

export interface PageRaster {
  png: Uint8Array;
  width: number;
  height: number;
}

/** Rasterise une chaîne SVG dans un canvas (data URLs uniquement → pas de tache). */
export function rasterizeSvg(svg: string, width: number, height: number, scale = 2): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    const done = (err?: Error) => {
      URL.revokeObjectURL(url);
      if (err) reject(err);
    };
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return done(new Error('Canvas indisponible'));
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((out) => {
          if (out) resolve(out);
          else done(new Error('PNG impossible à générer'));
        }, 'image/png');
      } catch (e) {
        done(e instanceof Error ? e : new Error(String(e)));
      }
    };
    img.onerror = () => done(new Error('SVG non décodable (formule ou image invalide ?)'));
    img.src = url;
  });
}

/** PNG d’une page (octets + dimensions en pixels). */
export async function pageToPng(doc: StudioDoc, page: StudioPage, opts: RasterOptions = {}): Promise<PageRaster> {
  const scale = opts.scale ?? 2;
  const svg = buildPageSvg(doc, page, opts.css ? { css: opts.css } : {});
  const blob = await rasterizeSvg(svg, doc.width, doc.height, scale);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return { png: bytes, width: Math.round(doc.width * scale), height: Math.round(doc.height * scale) };
}

/** Assemble le PDF (1 pt = 1 px × 0.75 → formats d’impression justes). */
export async function buildPdf(pages: PageRaster[]): Promise<Uint8Array> {
  if (!pages.length) throw new Error('Aucune page à exporter');
  const pdf = await PDFDocument.create();
  pdf.setTitle('STUDYX Studio');
  pdf.setProducer('STUDYX Studio');
  for (const p of pages) {
    const image = await pdf.embedPng(p.png);
    const page = pdf.addPage([p.width * 0.75, p.height * 0.75]);
    page.drawImage(image, { x: 0, y: 0, width: p.width * 0.75, height: p.height * 0.75 });
  }
  return pdf.save();
}

/** Téléchargement d’octets dans le navigateur. */
export function downloadBytes(filename: string, bytes: Uint8Array, mime: string): void {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mime });
  downloadBlob(filename, blob);
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadText(filename: string, text: string, mime: string): void {
  downloadBlob(filename, new Blob([text], { type: mime }));
}

/** Export PNG de la page courante. */
export async function exportPagePng(doc: StudioDoc, page: StudioPage, opts: RasterOptions = {}): Promise<void> {
  const raster = await pageToPng(doc, page, opts);
  downloadBytes(`${safeName(doc.name)}.png`, raster.png, 'image/png');
}

/** Export SVG de la page courante. */
export function exportPageSvg(doc: StudioDoc, page: StudioPage, opts: RasterOptions = {}): void {
  const svg = buildPageSvg(doc, page, opts.css ? { css: opts.css } : {});
  downloadText(`${safeName(doc.name)}.svg`, svg, 'image/svg+xml');
}

/** Export PDF de toutes les pages du document. */
export async function exportDocPdf(doc: StudioDoc, opts: RasterOptions = {}): Promise<void> {
  const rasters: PageRaster[] = [];
  for (const page of doc.pages) rasters.push(await pageToPng(doc, page, opts));
  const bytes = await buildPdf(rasters);
  downloadBytes(`${safeName(doc.name)}.pdf`, bytes, 'application/pdf');
}

export function safeName(name: string): string {
  const clean = (name || 'document').replace(/[\\/:*?"<>|]+/g, '-').trim();
  return clean.slice(0, 80) || 'document';
}
