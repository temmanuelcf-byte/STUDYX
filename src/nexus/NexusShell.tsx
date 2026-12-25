import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bell,
  ChevronRight,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Search,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import BrandMark, { BrandWordmark } from "../branding/BrandMark";
import InstallApp from "../pwa/InstallApp";
import { store } from "../legacy/core/store.js";

import { byRoute, registered, resolveModule } from "./registry";
import { safeRoute, tabVisit } from "./model";
import { nexusPrefs, updateNexus } from "./preferences";

import { ArrowLeft, History, Maximize2, Minimize2 } from "lucide-react";
import { sections, displayName, sectionOf, back, names } from "./sections";
function Recents({
  close,
  remove,
}: {
  close: () => void;
  remove: (r: string) => void;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    const trigger = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
  const recent = [...nexusPrefs().tabs].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.at - a.at,
  );
  return (
    <dialog
      ref={ref}
      className="nexus-launcher"
      aria-label="Récents"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="nexus-launcher-inner">
        <header>
          <h2>Récents</h2>
          <button className="nx-icon" aria-label="Fermer" onClick={close}>
            <X size={20} />
          </button>
        </header>
        {!recent.length && (
          <p>Les dernières pages consultées apparaîtront ici.</p>
        )}
        {(confirmClear || recent.some(({ pinned }) => !pinned)) && (
          confirmClear ? <div role="group" aria-label="Confirmer l’effacement des récents">
            <p>Les pages épinglées seront conservées.</p>
            <button type="button" className="nx-button" onClick={() => {
              updateNexus((prefs) => {
                const tabs = prefs.tabs.filter(({ pinned }) => pinned);
                return { ...prefs, tabs, active: tabs.some(({ route }) => route === prefs.active) ? prefs.active : "/" };
              });
              setConfirmClear(false);
            }}>Effacer les pages non épinglées</button>
            <button type="button" className="nx-button" onClick={() => setConfirmClear(false)}>Annuler</button>
          </div> : <button type="button" className="nx-button" onClick={() => setConfirmClear(true)}>Effacer les récents</button>
        )}
        <ul className="nx-apps nx-list">
          {recent.map(({ route, pinned }) => {
            const Icon = resolveModule(route)?.icon ?? History;
            return (
            <li key={route}>
              <Link to={route} onClick={close}>
                <Icon size={18} aria-hidden="true" />
                {displayName(route)}
              </Link>
              <button
                className="nx-icon"
                aria-label={"Épingler " + displayName(route)}
                aria-pressed={pinned}
                onClick={() =>
                  updateNexus((p) => ({
                    ...p,
                    tabs: p.tabs.map((t) =>
                      t.route === route ? { ...t, pinned: !pinned } : t,
                    ),
                  }))
                }
              >
                <Pin size={16} fill={pinned ? "currentColor" : "none"} />
              </button>
              <button
                className="nx-icon"
                aria-label={"Retirer " + displayName(route)}
                onClick={() => remove(route)}
              >
                <X size={16} />
              </button>
            </li>
            );
          })}
        </ul>
      </div>
    </dialog>
  );
}

export function NexusShell({
  children,
  onSearch,
  updateBanner,
  connected,
}: {
  children: ReactNode;
  onSearch: () => void;
  updateBanner?: ReactNode;
  connected: boolean;
}) {
  const loc = useLocation();
  const nav = useNavigate();
  const state = store.state;
  const pref = nexusPrefs();
  const [launcher, setLauncher] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [phone, setPhone] = useState(
    () => matchMedia("(max-width:760px)").matches,
  );
  const [clean, focus] = useState(false);
  const isLearn = loc.pathname === "/learn";
  const query = new URLSearchParams(loc.search);
  // Never store shared card payloads, room codes or one-shot actions in history.
  const allowed = isLearn
    ? ["tab", "pack", "subject"]
    : loc.pathname === "/professor"
      ? ["lesson"]
      : ["concept", "tab"];
  const params = new URLSearchParams();
  if (isLearn && (query.has("room") || query.has("set")))
    params.set("tab", "7");
  else if (isLearn && query.has("capture")) params.set("tab", "1");
  if (loc.pathname === "/professor" && (state as any).professorV1?.last)
    params.set("lesson", (state as any).professorV1.last);
  for (const key of allowed)
    if (query.get(key)) params.set(key, query.get(key)!);
  const route = loc.pathname + (params.size ? "?" + params : "");
  const activeSpace = sectionOf(loc.pathname);
  const name =
    pref.workspaces.find(
      (item) => loc.pathname === "/nexus/workspaces/" + item.id,
    )?.name ?? displayName(route);
  const focusRoute = clean || loc.pathname === "/focus";
  const homeDock = !focusRoute && !phone && loc.pathname === "/";
  const compact = pref.sidebar === "compact";
  const actualLook =
    pref.look === "immersive" &&
    (loc.pathname.startsWith("/lecon/") ||
      loc.pathname.startsWith("/bibliotheque/"))
      ? "focus"
      : pref.look;

  useEffect(() => {
    if (
      !sections.some((s) => s.path === loc.pathname) &&
      safeRoute(route, registered)
    )
      updateNexus((value) => tabVisit(value, route, Date.now()));
    setMobile(false);
    setLauncher(false);
    document.querySelector(".workspace-main")?.scrollTo(0, 0);
    document.title = name + " · STUDYX";
  }, [route, name, loc.pathname]);
  useEffect(() => {
    focus(false);
    setMobile(false);
  }, [loc.pathname]);
  useEffect(() => {
    const query = matchMedia("(max-width:760px)");
    const onSize = () => {
      setPhone(query.matches);
      setMobile(false);
    };
    const onNet = () => setOnline(navigator.onLine);
    const key = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "b") {
        event.preventDefault();
        updateNexus((value) => ({
          ...value,
          sidebar: value.sidebar === "expanded" ? "compact" : "expanded",
        }));
      }
      if (event.key === "Escape") {
        setMobile(false);
        if (!document.querySelector("[role=dialog],dialog[open]")) focus(false);
      }
    };
    query.addEventListener("change", onSize);
    window.addEventListener("online", onNet);
    window.addEventListener("offline", onNet);
    window.addEventListener("keydown", key);
    return () => {
      query.removeEventListener("change", onSize);
      window.removeEventListener("online", onNet);
      window.removeEventListener("offline", onNet);
      window.removeEventListener("keydown", key);
    };
  }, []);

  function toggleSide() {
    if (phone) {
      setMobile((value) => !value);
      return;
    }
    updateNexus((value) => ({
      ...value,
      sidebar: value.sidebar === "expanded" ? "compact" : "expanded",
    }));
  }
  const visibleSide =
    !focusRoute && (phone ? mobile : pref.sidebar !== "hidden");
  const destinations = sections.map(({ label, path, icon: Icon }) => (
    <Link
      key={path}
      to={path}
      title={label}
      aria-label={label}
      aria-current={path === activeSpace.path ? "page" : undefined}
    >
      <Icon size={20} />
      <span>{label}</span>
    </Link>
  ));
  const due = state.events.filter(
    (event) => event.type === "devoir" && !event.done,
  ).length;

  return (
    <div
      className={`studyx-shell nexus-shell${loc.pathname === "/emploi-du-temps" ? " calendar-page" : ""}`}
      data-nx-look={actualLook}
      data-nx-side={
        visibleSide ? (compact && !phone ? "compact" : "expanded") : "hidden"
      }
      data-nx-home={loc.pathname === "/"}
    >
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Aller au contenu
      </a>
      {visibleSide && (
        <aside
          onClick={(e) => {
            if ((e.target as Element).closest("a")) setMobile(false);
          }}
          className="nx-sidebar"
          id="workspace-navigation"
        >
          <Link to="/" className="nx-brand" aria-label="STUDYX Nexus · Accueil">
            <BrandMark />
            <span>
              <BrandWordmark />
              <small>Nexus</small>
            </span>
          </Link>
          <nav aria-label="Navigation principale" className="nx-spaces">
            {destinations}
          </nav>
          {loc.pathname !== "/" && (
            <div className="nx-side-group">
              <p>Raccourcis</p>
              {pref.dock
                .filter((p) => p !== "/")
                .map((path) => {
                  const item = byRoute.get(path);
                  if (!item) return null;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={path}
                      to={path}
                      aria-label={names[path] || item.label}
                      title={names[path] || item.label}
                    >
                      <Icon size={17} />
                      <span>{names[path] || item.label}</span>
                    </Link>
                  );
                })}
            </div>
          )}
          <div className="nx-side-bottom">
            <Link
              to="/nexus/workspaces"
              aria-label="Écran partagé"
              title="Écran partagé"
            >
              <LayoutGrid size={18} />
              <span>Écran partagé</span>
            </Link>
            <Link
              to="/nexus/settings"
              aria-label="Réglages Nexus"
              title="Réglages Nexus"
            >
              <Settings size={19} />
              <span>Réglages Nexus</span>
            </Link>
            <Link className="nx-side-profile" to="/compte" title="Mon compte">
              <span className="nx-avatar" aria-hidden="true">
                {Array.from(String(state.profile.name))[0] ?? "S"}
              </span>
              <span>
                {state.profile.name}
                <small>{connected ? "Mon compte" : "Espace local"}</small>
              </span>
            </Link>
          </div>
        </aside>
      )}
      {phone && mobile && (
        <button
          className="nx-shadow"
          type="button"
          aria-label="Fermer le menu"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="workspace nx-workspace">
        <header className="nx-topbar">
          {loc.pathname !== "/" && (
            <button
              type="button"
              className="nx-icon"
              aria-label="Retour"
              onClick={() => back(nav)}
            >
              <ArrowLeft size={20} />
            </button>
          )}
          {!focusRoute && (
            <button
              className="nx-icon"
              type="button"
              aria-label={
                phone
                  ? "Ouvrir le menu"
                  : visibleSide && !compact
                    ? "Réduire le menu"
                    : "Agrandir le menu"
              }
              aria-expanded={visibleSide}
              onClick={toggleSide}
            >
              {visibleSide && !compact ? (
                <PanelLeftClose size={20} />
              ) : (
                <PanelLeftOpen size={20} />
              )}
            </button>
          )}
          <nav className="nx-breadcrumbs" aria-label="Fil d’Ariane">
            <Link to={activeSpace.path}>{activeSpace.label}</Link>
            {name !== activeSpace.label && (
              <>
                <ChevronRight size={13} />
                <span>{name}</span>
              </>
            )}
          </nav>
          {!focusRoute && (
            <button
              className="nx-command"
              type="button"
              aria-label="Rechercher dans STUDYX"
              onClick={onSearch}
              aria-keyshortcuts="Control+k Meta+k"
            >
              <Search size={18} />
              <span>Rechercher dans STUDYX…</span>
              <kbd>⌘ K</kbd>
            </button>
          )}
          <div className="nx-top-actions">
            {loc.pathname !== "/focus" && (
              <button
                className="nx-icon nx-focus"
                title="Mode concentration"
                aria-label={
                  clean ? "Quitter le mode concentration" : "Mode concentration"
                }
                aria-pressed={clean}
                onClick={() => focus(!clean)}
              >
                {clean ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
              </button>
            )}
            {!focusRoute && (
              <>
                <button
                  type="button"
                  className="nx-icon"
                  title="Récents"
                  aria-label="Récents"
                  onClick={() => setLauncher(true)}
                >
                  <History size={20} />
                </button>
                <span
                  className="nx-storage"
                  title={
                    online
                      ? "Données conservées sur cet appareil"
                      : "Réseau indisponible"
                  }
                >
                  <i />
                  {online ? "Local" : "Hors connexion"}
                </span>
                <Link
                  className="nx-icon nx-notice"
                  to="/devoirs"
                  aria-label={
                    due
                      ? `Voir les devoirs à venir, ${due} à terminer`
                      : "Voir les devoirs à venir"
                  }
                >
                  <Bell size={19} />
                  {due > 0 && <b aria-hidden="true">{due}</b>}
                </Link>
                <InstallApp />
                <Link
                  className="nx-avatar"
                  to="/compte"
                  aria-label="Mon compte"
                >
                  {Array.from(String(state.profile.name))[0] ?? "S"}
                </Link>
              </>
            )}
          </div>
        </header>
        {updateBanner}
        <main
          id="main-content"
          tabIndex={-1}
          className="workspace-main nx-main"
        >
          {children}
          <footer className="nx-footer">
            <span>STUDYX</span>
            <Link to="/sauvegardes">
              <ShieldCheck size={14} /> Sauvegarder mes données
            </Link>
          </footer>
        </main>
        {homeDock && <div className="nx-dock-bar">
          <nav className="nx-dock" aria-label="Dock Nexus">
            {pref.dock.map(path => {
              const entry = byRoute.get(path);
              if (!entry) return null;
              const Icon = entry.icon;
              const label = names[path] || entry.label;
              return <Link key={path} to={path} aria-label={label} title={label}>
                <Icon size={20} aria-hidden="true"/><span>{label}</span>
              </Link>;
            })}
            <Link to="/nexus/apps" aria-label="Toutes les applications" title="Toutes les applications">
              <LayoutGrid size={20} aria-hidden="true"/><span>Apps</span>
            </Link>
          </nav>
        </div>}
        {!focusRoute && !homeDock && (phone || !visibleSide) && (
          <nav className="nx-bottom" aria-label="Destinations">
            {destinations}
          </nav>
        )}
      </div>
      {launcher && (
        <Recents
          close={() => setLauncher(false)}
          remove={(route) =>
            updateNexus((p) => ({
              ...p,
              tabs: p.tabs.filter((t) => t.route !== route),
            }))
          }
        />
      )}
    </div>
  );
}
