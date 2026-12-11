/**
 * Actions globales réutilisables par Command, Briefing et les autres modules.
 * Ce hook évite les dépendances circulaires entre modules : il ne fait que
 * naviguer / émettre des intentions d'interface.
 */
import { useNavigate } from 'react-router-dom';
import { usePrefs, useUI, notify } from '../../core/store';
import { useCallback } from 'react';

export interface AppActions {
  navigate: (to: string) => void;
  openBriefingAddHomework: () => void;
  openProjectsCreate: () => void;
  openFlashcardCreate: () => void;
  startRevision: () => void;
  toggleTheme: () => void;
  openImport: () => void;
  openExport: () => void;
  openSettings: () => void;
}

export function useAppActions(): AppActions {
  const navigate = useNavigate();
  const { prefs, update } = usePrefs();

  const theme = useCallback(() => {
    const isDark = document.documentElement.dataset.theme==='apple-dark';
    void update({ theme: isDark ? 'light' : 'dark' });
  }, [update]);

  return {
    navigate,
    openBriefingAddHomework: () => navigate('/briefing?action=ajouter-devoir'),
    openProjectsCreate: () => navigate('/projects?action=nouveau'),
    openFlashcardCreate: () => navigate('/languages?tab=vocabulaire&action=nouvelle-carte'),
    startRevision: () => navigate('/mastery?action=reviser'),
    toggleTheme: theme,
    openImport: () => navigate('/sauvegardes'),
    openExport: () => navigate('/sauvegardes'),
    openSettings: () => navigate('/parametres'),
  };
}

/** Raccourci : lire le thème courant depuis le DOM (source de vérité unique). */
export function useIsDark(): boolean {
  const { prefs } = usePrefs();
  const read = () =>
    prefs.theme === 'dark' ||
    (prefs.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  return read();
}

export function openExternal(url: string): void {
  if (!url.startsWith('http')) {
    notify('Lien refusé', { description: 'Seuls les liens http(s) sont ouverts.', tone: 'error' });
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
