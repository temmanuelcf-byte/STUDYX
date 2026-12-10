/** États partagés (Zustand) : préférences persistées, UI, toasts, palette. */
import { create } from 'zustand';
import {store} from '../../legacy/core/store.js';
import { getDB } from './database/db';
import type { Preferences } from './types';

export const DEFAULT_PREFS: Preferences = {
  id: 'app',
  theme: 'system',
  reduceMotion: false,
  sidebarCollapsed: false,
  profileName: 'Élève',
  academicYear: '2026–2027',
  enabledModules: {},
  briefing: {
    showTimetable: true,
    showHomework: true,
    showAssessments: true,
    showRevisions: true,
    showProjects: true,
    showGoals: true,
    showDocuments: true,
  },
  commandHistory: [],
  commandFavorites: ['open-briefing', 'toggle-theme'],
  lastBackupAt: null,
  aiConsent: false,
  installedAt: 0,
};

interface PrefsState {
  prefs: Preferences;
  loaded: boolean;
  load: () => Promise<void>;
  update: (patch: Partial<Preferences>) => Promise<void>;
  setBriefing: (patch: Partial<Preferences['briefing']>) => Promise<void>;
  setModuleEnabled: (id: string, enabled: boolean) => Promise<void>;
}

export const usePrefs = create<PrefsState>((set, get) => ({
  prefs: DEFAULT_PREFS,
  loaded: false,
  load: async () => {
    const db = getDB();
    const stored = await db.prefs.get('app');
    if (stored) {
      set({
        prefs: {
          ...DEFAULT_PREFS,
          ...stored,
          briefing: { ...DEFAULT_PREFS.briefing, ...stored.briefing },
          enabledModules: { ...DEFAULT_PREFS.enabledModules, ...stored.enabledModules },
        },
        loaded: true,
      });
    } else {
      const fresh = { ...DEFAULT_PREFS, installedAt: Date.now() };
      await db.prefs.put(fresh);
      set({ prefs: fresh, loaded: true });
    }
    set({prefs:{...get().prefs,profileName:store.state.profile.name,theme:store.state.prefs.theme==='apple-dark'?'dark':store.state.prefs.theme==='apple-light'?'light':'system'}});
  },
  update: async (patch) => {
    const next = { ...get().prefs, ...patch };
    set({ prefs: next });
    await getDB().prefs.put(next);
    if (patch.theme !== undefined || patch.reduceMotion !== undefined) applyTheme(next);
  },
  setBriefing: async (patch) => {
    const next = { ...get().prefs.briefing, ...patch };
    await get().update({ briefing: next });
  },
  setModuleEnabled: async (id, enabled) => {
    const enabledModules = { ...get().prefs.enabledModules, [id]: enabled };
    await get().update({ enabledModules });
  },
}));

export function applyTheme(prefs: Preferences): void {
  store.set('prefs.theme',prefs.theme==='system'?'auto':prefs.theme==='dark'?'apple-dark':'apple-light');

}

export function watchSystemTheme(): () => void {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = () => {
    if (usePrefs.getState().prefs.theme === 'system') applyTheme(usePrefs.getState().prefs);
  };
  mq.addEventListener('change', handler);
  return () => mq.removeEventListener('change', handler);
}

/* ---------------------------------- UI ---------------------------------- */

export interface Toast {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'error';
}

interface UIState {
  toasts: Toast[];
  commandOpen: boolean;
  sidebarOpen: boolean;
  toast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;
  setCommandOpen: (open: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useUI = create<UIState>((set, get) => ({
  toasts: [],
  commandOpen: false,
  sidebarOpen: false,
  toast: (t) => {
    const id = `toast_${Math.random().toString(36).slice(2, 9)}`;
    set({ toasts: [...get().toasts, { ...t, id }] });
    window.setTimeout(() => get().dismissToast(id), 4200);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  setCommandOpen: (open) => set({ commandOpen: open, sidebarOpen: false }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}));

export function notify(
  title: string,
  opts: { description?: string; tone?: Toast['tone'] } = {},
): void {
  useUI.getState().toast({ title, description: opts.description, tone: opts.tone ?? 'info' });
}
