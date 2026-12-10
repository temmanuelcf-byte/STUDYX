/**
 * Petit hook de requête réactive sur IndexedDB (Dexie).
 * Évite de dupliquer la logique d'abonnement dans chaque module.
 */
import { useEffect, useState } from 'react';
import { store } from '../../../legacy/core/store.js';

export function useLiveQuery<T>(query: () => Promise<T>, deps: unknown[] = [], initial: T = [] as unknown as T): {
  data: T;
  loading: boolean;
  error: Error | null;
  reload: () => void;
} {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    let generation=0;
    const run=async()=>{const token=++generation;try{const value=await query();if(!cancelled&&token===generation){setData(value);setLoading(false);setError(null);}}catch(err){if(!cancelled&&token===generation){setError(err instanceof Error?err:new Error(String(err)));setLoading(false);}}};
    void run();
    const off=store.on(type=>{if(['arena','change','errors','progress','srs'].includes(type))void run();});
    window.addEventListener('studyx:daychange',run);
    return ()=>{cancelled=true;off();window.removeEventListener('studyx:daychange',run);};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  return { data, loading, error, reload: () => setNonce((n) => n + 1) };
}
