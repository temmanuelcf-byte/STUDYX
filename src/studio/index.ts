/** API publique du module STUDYX Studio.
 * Permet d’intégrer l’éditeur ailleurs (ou de l’utiliser en test) sans
 * passer par le routeur de l’application. */

export { default as StudioApp } from './StudioApp.tsx';
export { default as StudioGallery } from './Gallery.tsx';
export { default as StudioEditor } from './Editor.tsx';
export { useStudio } from './store.ts';
export { createStudioStorage, MemoryBackend, metaOf } from './db.ts';
export { studioStorage } from './workspaceStorage.ts';
export { createDocument, DOC_TYPES, DOC_TYPE_LABEL, SNIPPETS, PAGE_SIZE } from './templates.ts';
export { buildPageSvg, svgDataUrl, sanitizeDoc } from './exportSvg.ts';
export { exportPagePng, exportPageSvg, exportDocPdf, buildPdf, rasterizeSvg, downloadText, safeName } from './exportImage.ts';
export { renderLatex } from './latex.ts';
export * from './model.ts';
export * from './types.ts';
