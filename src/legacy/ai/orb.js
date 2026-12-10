/* STUDYX Intelligence — orbe d'état. Rendu SVG + CSS, sans canvas ni animation lourde.
   Toutes les animations se coupent via la préférence « animations » ou prefers-reduced-motion. */
import { h } from '../core/ui.js';

export const ORB_STATES = {
  veille: { label: 'En veille', desc: 'STUDYX écoute quand tu écris.' },
  ecoute: { label: 'Écoute', desc: 'Micro actif : ta voix est transcrite.' },
  reflexion: { label: 'Réflexion', desc: 'Recherche dans tes sources…' },
  generation: { label: 'Génération', desc: 'Le modèle local rédige.' },
  lecture: { label: 'Lecture vocale', desc: 'Synthèse vocale en cours.' },
  erreur: { label: 'Erreur', desc: 'Une opération a échoué.' },
  horsligne: { label: 'Hors connexion', desc: 'Les outils locaux restent disponibles.' },
};

export function orb(state = 'veille', { size = 160, level = 0 } = {}) {
  const svg = `
  <svg viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="Orbe STUDYX">
    <defs>
      <radialGradient id="orbG" cx="42%" cy="36%" r="70%">
        <stop offset="0%" stop-color="#A5B4FC"/>
        <stop offset="45%" stop-color="#6366F1"/>
        <stop offset="100%" stop-color="#8B5CF6"/>
      </radialGradient>
      <radialGradient id="orbHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#22D3EE" stop-opacity=".55"/>
        <stop offset="70%" stop-color="#8B5CF6" stop-opacity=".18"/>
        <stop offset="100%" stop-color="#8B5CF6" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle class="orb-halo" cx="100" cy="100" r="92" fill="url(#orbHalo)"/>
    <circle class="orb-ring r1" cx="100" cy="100" r="74" fill="none" stroke="#6366F1" stroke-opacity=".35" stroke-width="1.2"/>
    <circle class="orb-ring r2" cx="100" cy="100" r="60" fill="none" stroke="#8B5CF6" stroke-opacity=".28" stroke-width="1"/>
    <circle class="orb-core" cx="100" cy="100" r="46" fill="url(#orbG)"/>
    <circle class="orb-shine" cx="84" cy="82" r="14" fill="#FFFFFF" opacity=".35"/>
    <g class="orb-particles">
      <circle cx="146" cy="66" r="2.4" fill="#22D3EE"/>
      <circle cx="58" cy="140" r="2" fill="#EC4899"/>
      <circle cx="132" cy="146" r="1.7" fill="#A5B4FC"/>
      <circle cx="64" cy="62" r="1.5" fill="#34C759"/>
    </g>
    <g class="orb-waves">
      <circle cx="100" cy="100" r="50" fill="none" stroke="#22D3EE" stroke-width="1.4" stroke-opacity=".5"/>
      <circle cx="100" cy="100" r="62" fill="none" stroke="#22D3EE" stroke-width="1.1" stroke-opacity=".3"/>
    </g>
  </svg>`;
  const el = h('div', { class: `orb is-${state}`, dataset: { state }, style: { width: `${size}px`, height: `${size}px` }, html: svg });
  if (level) el.style.setProperty('--level', String(level));
  return el;
}

export function setOrbState(el, state) {
  if (!el) return;
  el.dataset.state = state;
  el.className = `orb is-${state}`;
  const meta = el.parentElement?.querySelector('.orb-caption');
  if (meta) {
    meta.querySelector('b').textContent = ORB_STATES[state]?.label || state;
    meta.querySelector('span').textContent = ORB_STATES[state]?.desc || '';
  }
}

/** Visualiseur audio léger (micro) : met à jour --level de l'orbe. */
export async function micMeter(onLevel, { signal } = {}) {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    src.connect(analyser);
    const buf = new Uint8Array(analyser.frequencyBinCount);
    let raf = 0;
    const tick = () => {
      analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += ((v - 128) / 128) ** 2;
      onLevel(Math.min(1, Math.sqrt(sum / buf.length) * 6));
      raf = requestAnimationFrame(tick);
    };
    tick();
    const stop = () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); ctx.close(); };
    signal?.addEventListener('abort', stop);
    return { stop };
  } catch (e) {
    return { stop: () => { }, error: e.message };
  }
}
