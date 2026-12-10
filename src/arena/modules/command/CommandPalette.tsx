/**
 * STUDYX Command — palette universelle (Cmd/Ctrl + K).
 * Recherche locale approximative sur les commandes ET l'index de documents.
 * Les actions destructives demandent une confirmation.
 */
import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import { ArrowRight, CornerDownLeft, Search, Star, History } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { fuzzyScore } from '../../intelligence';
import { search } from '../../core/search';
import { usePrefs, useUI, notify } from '../../core/store';
import type { SearchDoc } from '../../core/types';
import { Button, useConfirm } from '../../shared/components/ui';
import { useAppActions } from '../../shared/hooks/useAppActions';
import { allCommands, findCommand, type CommandDefinition } from './commands';

interface FlatItem {
  key: string;
  kind: 'command' | 'doc';
  title: string;
  subtitle: string;
  group: string;
  icon?: CommandDefinition['icon'];
  score: number;
  run: () => void;
  commandId?: string;
  destructive?: boolean;
}

const MAX_PER_SECTION = 5;

export function CommandPalette() {
  const { commandOpen, setCommandOpen } = useUI();
  const { prefs, update } = usePrefs();
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const actions = useAppActions();
  const [query, setQuery] = useState('');
  const [docs, setDocs] = useState<SearchDoc[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!commandOpen) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [commandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 50);
    return () => window.clearTimeout(timer);
  }, [commandOpen]);

  useEffect(() => {
    let cancelled = false;
    if (!commandOpen) return;
    setSearching(true);
    search(query, { limit: 12 })
      .then((hits) => {
        if (!cancelled) setDocs(hits.map((h) => h.doc));
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, commandOpen]);

  const items = useMemo<FlatItem[]>(() => {
    const q = query.trim();
    const commandItems = allCommands
      .map((cmd) => {
        const haystack = `${cmd.title} ${cmd.subtitle} ${cmd.keywords.join(' ')}`;
        const score = q ? fuzzyScore(q, haystack) : cmd.group === 'Navigation' ? 40 : 30;
        return { cmd, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, q ? 12 : 9)
      .map<FlatItem>(({ cmd, score }) => ({
        key: `cmd:${cmd.id}`,
        kind: 'command',
        title: cmd.title,
        subtitle: cmd.subtitle,
        group: cmd.group,
        icon: cmd.icon,
        score: score + 200,
        commandId: cmd.id,
        destructive: cmd.destructive,
        run: () => runCommand(cmd),
      }));

    const docItems = docs.slice(0, q ? 10 : MAX_PER_SECTION).map<FlatItem>((doc) => ({
      key: `doc:${doc.id}`,
      kind: 'doc',
      title: doc.title,
      subtitle: `${doc.type} · ${doc.subtitle ?? ''}`,
      group: 'Recherche locale',
      score: 100,
      run: () => {
        close();
        navigate(doc.route);
      },
    }));

    return [...commandItems, ...docItems];
  }, [query, docs, navigate]);

  const grouped = useMemo(() => {
    const map = new Map<string, FlatItem[]>();
    for (const item of items) {
      map.set(item.group, [...(map.get(item.group) ?? []), item]);
    }
    return Array.from(map.entries());
  }, [items]);

  const flat = grouped.flatMap(([, list]) => list);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  function close() {
    setCommandOpen(false);
  }

  async function runCommand(cmd: CommandDefinition) {
    if (cmd.destructive) {
      const ok = await confirm({
        title: cmd.title,
        description: 'Cette commande peut modifier vos données locales. Confirmez-vous l’exécution ?',
        confirmLabel: 'Continuer',
        danger: true,
      });
      if (!ok) return;
    }
    close();
    const history = [cmd.id, ...prefs.commandHistory.filter((id) => id !== cmd.id)].slice(0, 12);
    void update({ commandHistory: history });
    cmd.run(actions);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, flat.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      flat[activeIndex]?.run();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      setActiveIndex((i) => (e.shiftKey ? Math.max(i - 1, 0) : Math.min(i + 1, flat.length - 1)));
    }
  }

  const favorites = prefs.commandFavorites
    .map((id) => findCommand(id))
    .filter((c): c is CommandDefinition => !!c);
  const recent = prefs.commandHistory
    .map((id) => findCommand(id))
    .filter((c): c is CommandDefinition => !!c)
    .slice(0, 4);

  function renderItem(item: FlatItem, index: number) {
    const active = index === activeIndex;
    const Icon = item.icon ?? Search;
    return (
      <button
        key={item.key}
        data-index={index}
        onMouseEnter={() => setActiveIndex(index)}
        onClick={item.run}
        className={clsx(
          'flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left transition-colors',
          active ? 'bg-primary-soft' : 'hover:bg-surface-2',
        )}
      >
        <span
          className={clsx(
            'grid h-7 w-7 shrink-0 place-items-center rounded-[8px] border',
            active ? 'border-primary/30 bg-surface text-primary-ink' : 'border-line bg-surface-2 text-ink-3',
          )}
        >
          <Icon size={14} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium text-ink">{item.title}</span>
          <span className="block truncate text-[11.5px] text-ink-3">{item.subtitle}</span>
        </span>
        {item.kind === 'doc' && <ArrowRight size={13} className="shrink-0 text-ink-3" />}
        {item.commandId && prefs.commandFavorites.includes(item.commandId) && (
          <Star size={12} className="shrink-0 text-warn" />
        )}
        {active && <CornerDownLeft size={13} className="shrink-0 text-ink-3" />}
      </button>
    );
  }

  function toggleFavorite(cmdId: string) {
    const list = prefs.commandFavorites.includes(cmdId)
      ? prefs.commandFavorites.filter((id) => id !== cmdId)
      : [...prefs.commandFavorites, cmdId];
    void update({ commandFavorites: list });
    notify('Favoris mis à jour', { tone: 'success' });
  }

  let runningIndex = -1;

  return createPortal(
    <AnimatePresence>
      {commandOpen && (
        <motion.div
          className="fixed inset-0 z-[95] flex items-start justify-center bg-black/25 px-3 pt-[8vh] backdrop-blur-[3px] sm:pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
          role="presentation"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Palette de commandes"
            className="flex max-h-[70vh] w-full max-w-[620px] flex-col overflow-hidden rounded-[16px] border border-line bg-surface shadow-float"
            initial={{ opacity: 0, y: -10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-2 border-b border-line px-3.5 py-3">
              <Search size={15} className="shrink-0 text-ink-3" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher une commande, un devoir, une notion…"
                className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-3"
                aria-label="Recherche de commandes"
                autoComplete="off"
              />
              {query && (
                <button onClick={() => setQuery('')} className="text-[11px] text-ink-3 hover:text-ink">
                  Effacer
                </button>
              )}
              <kbd>Échap</kbd>
            </div>

            <div ref={listRef} className="scroll-area flex-1 overflow-y-auto px-2 py-2">
              {!query && favorites.length > 0 && (
                <div className="mb-1">
                  <p className="section-title flex items-center gap-1 px-2.5 py-1">
                    <Star size={10} /> Favoris
                  </p>
                  {favorites.map((cmd) => (
                    <div key={`fav-${cmd.id}`} className="group flex items-center">
                      <button
                        onClick={() => runCommand(cmd)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left hover:bg-surface-2"
                      >
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] border border-line bg-surface-2 text-ink-3">
                          <cmd.icon size={14} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium">{cmd.title}</span>
                          <span className="block truncate text-[11.5px] text-ink-3">{cmd.subtitle}</span>
                        </span>
                      </button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Retirer des favoris"
                        icon={<Star size={12} className="text-warn" />}
                        onClick={() => toggleFavorite(cmd.id)}
                      />
                    </div>
                  ))}
                </div>
              )}

              {!query && recent.length > 0 && (
                <div className="mb-1">
                  <p className="section-title flex items-center gap-1 px-2.5 py-1">
                    <History size={10} /> Historique récent
                  </p>
                  {recent.map((cmd) => (
                    <button
                      key={`recent-${cmd.id}`}
                      onClick={() => runCommand(cmd)}
                      className="flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-1.5 text-left text-[12.5px] text-ink-2 hover:bg-surface-2"
                    >
                      <cmd.icon size={13} className="text-ink-3" />
                      <span className="truncate">{cmd.title}</span>
                    </button>
                  ))}
                </div>
              )}

              {grouped.map(([group, list]) => (
                <div key={group} className="mb-1">
                  <p className="section-title px-2.5 py-1">{group}</p>
                  {list.map((item) => {
                    runningIndex += 1;
                    return renderItem(item, runningIndex);
                  })}
                </div>
              ))}

              {!items.length && (
                <div className="px-4 py-8 text-center">
                  <p className="text-[13px] font-medium">Aucun résultat local</p>
                  <p className="mx-auto mt-1 max-w-xs text-[12px] leading-relaxed text-ink-3">
                    La recherche porte uniquement sur vos données présentes sur cet appareil.
                    {searching ? ' Indexation en cours…' : ''}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-line bg-surface-2 px-3.5 py-2 text-[11px] text-ink-3">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1"><kbd>↑</kbd><kbd>↓</kbd> naviguer</span>
                <span className="flex items-center gap-1"><kbd>↵</kbd> exécuter</span>
              </div>
              <button
                onClick={() => {
                  const item = flat[activeIndex];
                  if (item?.commandId) toggleFavorite(item.commandId);
                }}
                className="flex items-center gap-1 hover:text-ink"
              >
                <Star size={11} /> favori
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.getElementById('arena-portals') || document.body,
  );
}
