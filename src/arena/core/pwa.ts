/** Enregistrement du service worker (PWA, hors ligne). */
export function registerServiceWorker(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) return; // en développement, Vite sert les modules à la volée

  // L'amorçage (seed + préférences) est asynchrone : l'événement « load » peut
  // déjà avoir eu lieu quand cette fonction est appelée. On n'attend donc que
  // si le document est encore en cours de chargement.
  const register = () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        // Une nouvelle version du service worker prend la main sans fermer l'onglet.
        reg.addEventListener?.('updatefound', () => {
          if (reg.waiting) reg.waiting.postMessage('studyx:skip-waiting');
        });
      })
      .catch((err) => console.warn('[studyx] service worker non enregistré', err));
  };

  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

/** Supprime tous les caches de l'application (fichiers statiques uniquement). */
export async function clearOfflineCache(): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  const keys = await caches.keys();
  await Promise.all(keys.map((key) => caches.delete(key)));
  return keys.length;
}
