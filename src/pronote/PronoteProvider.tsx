import React, {createContext, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {store} from '../legacy/core/store.js';
import {toast} from '../legacy/core/ui.js';
import {createPronoteAPI, PronoteError} from './api.mjs';
import {mergeSnapshot, clearImported} from './model.mjs';
import {parseICS} from './ics.mjs';
import './pronote.css';
import {AUTO_SYNC_MS, autoSyncDue, nextAutoSyncAt} from './schedule.mjs';

const Context = createContext<any>(null);
const STATUS_RETRY_MS = 30000;
const expiredConnection = new Set(['SESSION_EXPIRED', 'NOT_CONNECTED', 'WORKSPACE_MISMATCH']);

export const usePronote = () => useContext(Context);

export function usePronoteData() {
  const [, update] = useState(0);
  useEffect(() => {
    const unsubscribe = store.on(() => update(n => n + 1));
    return () => { unsubscribe(); };
  }, []);
  return (store.state as any).pronote;
}

function pronoteConfig() {
  return {autoSync: true, ...((store.state.settings as any).pronote || {})};
}

export function PronoteProvider({workspace, accessToken, children}: {
  workspace: string;
  accessToken?: string;
  children: React.ReactNode;
}) {
  const token = useRef(accessToken);
  token.current = accessToken;
  const api = useMemo(() => createPronoteAPI(workspace, undefined, () => token.current), [workspace]);
  const [status, setStatus] = useState<any>(null);
  const [service, setService] = useState<'checking' | 'ready' | 'offline' | 'auth'>('checking');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const busyRef = useRef(false);
  const alive = useRef(true);
  const lastAutoAttempt = useRef(0);
  const lastStatusAttempt = useRef(0);
  const retryNotBefore = useRef(0);
  const resumeNotBefore = useRef(0);
  const data = usePronoteData();
  const config = pronoteConfig();

  function configure(patch: any) {
    store.set('settings.pronote', {...pronoteConfig(), ...patch});
    setRevision(n => n + 1);
  }

  function fail(e: any) {
    if (!alive.current) return;
    if (e?.retryAfterSeconds > 0) retryNotBefore.current = Date.now() + e.retryAfterSeconds * 1000;
    setError(e instanceof PronoteError ? e.message : 'L’opération a échoué. Tes données locales sont conservées.');
    if (expiredConnection.has(e?.code)) {
      setStatus(s => s && ({...s, connected: false, linkState: s.linked ? 'remembered' : s.linkState}));
    }
    if (e?.code === 'CONNECTOR_UNAVAILABLE' || e?.code === 'ORIGIN_DENIED' || service === 'checking') setService('offline');
    if (e?.code === 'STUDYX_AUTH_REQUIRED' || e?.code === 'AUTH_UNAVAILABLE') setService('auth');
  }

  async function run(label: string, fn: () => Promise<any>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(label);
    setError('');
    try {
      return await fn();
    } catch (e) {
      fail(e);
    } finally {
      busyRef.current = false;
      if (alive.current) setBusy('');
    }
  }

  async function refresh(allowResume = true) {
    lastStatusAttempt.current = Date.now();
    let current = await api.status();
    if (!alive.current) return current;
    setService('ready');
    setStatus(current);

    // An offline import purge still has to remove the link before any new import.
    if (pronoteConfig().unlinkPending) {
      await api.disconnect();
      if (!alive.current) return current;
      api.forget();
      configure({unlinkPending: false, autoSync: false});
      current = await api.status();
      if (alive.current) setStatus(current);
    }

    if (allowResume && workspace !== 'guest' && !current.connected && current.linkState === 'remembered' &&
        Date.now() >= resumeNotBefore.current && navigator.onLine && document.visibilityState === 'visible') {
      try {
        current = await api.resume();
        if (alive.current) setStatus(current);
      } catch (e) {
        const delay = (e as PronoteError).retryAfterSeconds * 1000 || AUTO_SYNC_MS;
        resumeNotBefore.current = Date.now() + delay;
        // Authentication failures may have discarded the expired link server-side.
        if (['SESSION_EXPIRED', 'LINK_RECONNECT_REQUIRED', 'SECOND_FACTOR_REQUIRED', 'AUTH_FAILED'].includes((e as PronoteError).code)) {
          const updated = await api.status().catch(() => null);
          if (alive.current) setStatus(updated || {...current, linked: false, linkState: 'reconnect'});
        }
        throw e;
      }
    }
    return current;
  }

  async function apply(snapshot: any) {
    if (!alive.current) return;
    const result = mergeSnapshot(store.state, snapshot);
    store.state = result.state as any;
    store.save();
    store.emit('change');
    window.dispatchEvent(new Event('studyx:refresh'));
    if (await store.flush() === false) throw Error('Storage');
    return result;
  }

  async function syncInside() {
    const snapshot = await api.sync();
    if (!alive.current) return;
    const result = await apply(snapshot);
    if (!result || !alive.current) return;
    setStatus(s => ({...s, connected: true, lastSync: snapshot.syncedAt, retryAfterSeconds: 300}));
    const {addedHomework, addedGrades, addedEvaluations, firstSync} = result;
    store.set('settings.pronoteLastChanges', {
      at: snapshot.syncedAt, homework: addedHomework, grades: addedGrades, evaluations: addedEvaluations, firstSync,
    });
    if (firstSync) toast('Première synchronisation terminée.');
    else if (addedHomework || addedGrades || addedEvaluations) {
      toast(`${addedHomework} nouveau(x) devoir(s), ${addedGrades} nouvelle(s) note(s), ${addedEvaluations} nouvelle(s) évaluation(s).`);
    }
    return result;
  }

  const sync = () => run('Synchronisation', async () => {
    const current = await refresh();
    if (!alive.current) return;
    if (!current.connected) throw new PronoteError('NOT_CONNECTED', 'Vérifie la liaison PRONOTE ou reconnecte ton espace élève.');
    return syncInside();
  });

  const connect = (mode: string, payload?: any) => run('Connexion', async () => {
    await refresh(false);
    if (!alive.current) return;
    const current = mode === 'demo' ? await api.connectDemo() :
      mode === 'password' ? await api.connectPassword(payload) : await api.connectQR(payload);
    if (!alive.current) return;
    setStatus(current);
    resumeNotBefore.current = 0;
    retryNotBefore.current = 0;
    configure({autoSync: true, unlinkPending: false});
    await syncInside();
  });

  async function unlink() {
    // Fetch a CSRF nonce without waking a remembered PRONOTE session.
    await api.status();
    if (!alive.current) return;
    await api.disconnect();
    if (!alive.current) return;
    api.forget();
    configure({autoSync: false, unlinkPending: false});
    setStatus({connected: false, linked: false});
  }

  const disconnect = () => run('Déconnexion', async () => {
    await unlink();
    if (alive.current) toast('PRONOTE déconnecté. Les imports restent consultables.');
  });

  const remove = () => run('Suppression', async () => {
    let disconnected = true;
    try {
      await unlink();
    } catch {
      disconnected = false;
    }
    if (!alive.current) return;
    configure({autoSync: false, unlinkPending: !disconnected});
    store.state = clearImported(store.state) as any;
    delete (store.state.settings as any).pronoteLastChanges;
    store.save();
    store.emit('change');
    window.dispatchEvent(new Event('studyx:refresh'));
    if (await store.flush() === false) throw Error('Storage');
    if (!disconnected) {
      setError('Les imports ont été effacés. La liaison PRONOTE sera retirée dès que le connecteur répondra de nouveau.');
      setStatus(s => s && ({...s, connected: false}));
    }
    toast('Données importées effacées. Tes saisies personnelles sont conservées.');
  });

  const importICS = (file: File) => run('Import ICS', async () => {
    if (file.size > 5 * 1024 * 1024) throw new PronoteError('FILE_LIMIT', 'Le fichier ICS doit faire moins de 5 Mo.');
    const content = await file.text();
    let snapshot;
    try {
      snapshot = parseICS(content);
    } catch (e: any) {
      throw new PronoteError('ICS_INVALID', e.message || 'Le calendrier ICS est invalide.');
    }
    await apply(snapshot);
    if (alive.current) toast('Calendrier ICS importé. Tu peux le retrouver dans l’emploi du temps.');
  });

  useEffect(() => {
    alive.current = true;
    if (location.protocol === 'file:') setService('offline');
    else void run('Vérification', refresh);
    return () => {
      alive.current = false;
      api.forget();
    };
  }, [api]);

  useEffect(() => {
    function check() {
      if (location.protocol === 'file:') return;
      const online = navigator.onLine;
      const visible = document.visibilityState === 'visible';
      if (!visible || !online || busyRef.current) return;
      const currentConfig = pronoteConfig();
      const now = Date.now();
      const needsStatus = currentConfig.unlinkPending || service === 'offline' || service === 'auth' ||
        (status?.linkState === 'remembered' && !status.connected && now >= resumeNotBefore.current);
      if (needsStatus && now - lastStatusAttempt.current >= STATUS_RETRY_MS) {
        void run('Vérification', refresh);
        return;
      }

      if (!autoSyncDue({
        enabled: currentConfig.autoSync !== false && !currentConfig.unlinkPending,
        connected: !!status?.connected,
        visible, online,
        lastSync: status?.lastSync,
        lastAttempt: lastAutoAttempt.current,
        retryNotBefore: retryNotBefore.current,
      })) return;
      lastAutoAttempt.current = now;
      void run('Synchronisation automatique', async () => {
        const current = await refresh();
        if (!alive.current) return;
        if (!current.connected) throw new PronoteError('NOT_CONNECTED', 'Vérifie la liaison PRONOTE ou reconnecte ton espace élève.');
        if (current.retryAfterSeconds > 0) {
          retryNotBefore.current = Date.now() + current.retryAfterSeconds * 1000;
          return;
        }
        await syncInside();
      });
    }

    check();
    const timer = window.setInterval(check, 15000);
    window.addEventListener('online', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [api, revision, status?.connected, status?.lastSync, status?.linkState, service, busy]);

  const nextSyncAt = nextAutoSyncAt({
    lastSync: status?.lastSync, lastAttempt: lastAutoAttempt.current, retryNotBefore: retryNotBefore.current,
  });
  return <Context.Provider value={{
    workspace, status, service, busy, error, data, config, nextSyncAt,
    refresh: () => run('Vérification', refresh),
    sync,
    connectDemo: () => connect('demo'),
    connectPassword: (payload: any) => connect('password', payload),
    connectQR: (payload: any) => connect('qr', payload),
    disconnect, remove, importICS, configure,
  }}>{children}</Context.Provider>;
}
