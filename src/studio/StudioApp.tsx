/** Point d’entrée du module STUDYX Studio (autonome).
 * `/studio-visuel` → galerie ; `/studio-visuel/<id>` → éditeur plein écran. */

import 'katex/dist/katex.min.css';
import './studio.css';
import React from 'react';
import Gallery from './Gallery.tsx';
import StudioEditor from './Editor.tsx';

export default function StudioApp({ docId }: { docId?: string }) {
  if (docId) return <StudioEditor docId={docId} />;
  return <Gallery />;
}
