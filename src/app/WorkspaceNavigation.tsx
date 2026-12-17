import React from 'react';
import { ChevronDown, PanelLeftOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isNavigationMatch, mobileRoutes, navigationGroups, type NavigationGroupId } from './navigation';

type FoldedGroups = Partial<Record<NavigationGroupId, boolean>>;
const legacyGroup: Record<NavigationGroupId, string> = {
  workspace: 'MON ORGANISATION',
  intelligence: 'CRÉER & EXPLORER',
  learning: 'ESPACE D’APPRENTISSAGE',
  tools: 'CRÉER & EXPLORER',
  personal: 'MON ORGANISATION',
};

interface SidebarProps {
  pathname: string;
  compact: boolean;
  mobile: boolean;
  legacyFolded?: unknown;
  savedFolded?: FoldedGroups;
  onToggle: (group: NavigationGroupId, folded: boolean) => void;
}

export function SidebarNavigation({ pathname, compact, mobile, legacyFolded, savedFolded, onToggle }: SidebarProps) {
  const hasLegacyPreferences = Array.isArray(legacyFolded) && legacyFolded.length > 0;
  return (
    <nav id="workspace-navigation" aria-label="Navigation principale">
      {navigationGroups.map(({ id, label, links }) => {
        const active = links.some(([route]) => isNavigationMatch(pathname, route));
        const legacy = hasLegacyPreferences && legacyFolded.includes(legacyGroup[id]);
        const saved = savedFolded?.[id];
        const folded = !compact && (typeof saved === 'boolean' ? saved : (mobile && !hasLegacyPreferences ? !active && id !== 'workspace' : legacy));
        const sectionId = 'workspace-links-' + id;
        return (
          <section key={id}>
            <h3>
              <button type="button" className="sx-group" aria-controls={sectionId} aria-expanded={!folded} onClick={() => onToggle(id, !folded)}>
                {label}<ChevronDown size={15} aria-hidden="true" />
              </button>
            </h3>
            <div id={sectionId} hidden={folded}>
              {links.map(([route, name, Icon]) => {
                const current = isNavigationMatch(pathname, route);
                return (
                  <Link key={route} to={route} title={compact ? name : undefined} aria-label={compact ? name : undefined}
                    className={current ? 'active' : undefined} aria-current={current ? 'page' : undefined}>
                    <Icon size={19} aria-hidden="true" /><span>{name}</span>
                    {route === '/ia' && <i className="local-badge" aria-hidden="true">LOCAL</i>}
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </nav>
  );
}

export function MobileNavigation({ pathname, menuOpen, toggleMenu }: {
  pathname: string;
  menuOpen: boolean;
  toggleMenu: () => void;
}) {
  return (
    <nav className="mobile-bottom" aria-label="Navigation mobile">
      {mobileRoutes.map(([route, label, Icon]) => {
        const active = isNavigationMatch(pathname, route);
        return <Link key={route} to={route} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}>
          <Icon size={21} aria-hidden="true" /><span>{label}</span>
        </Link>;
      })}
      <button type="button" aria-expanded={menuOpen} aria-controls="workspace-navigation" onClick={toggleMenu}>
        <PanelLeftOpen size={21} aria-hidden="true" /><span>Tout</span>
      </button>
    </nav>
  );
}
