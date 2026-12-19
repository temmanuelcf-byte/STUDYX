import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Search, Star, X } from "lucide-react";
import { catalog, sections, headings } from "./sections";
import { nexusPrefs, updateNexus } from "./preferences";
import { fold } from "../search/model.mjs";
import { byRoute } from "./registry";
export function Directory({ index }: { index: number }) {
  const [query, filter] = useState(""),
    [selected, pick] = useState(0);
  const dock = nexusPrefs().dock;
  const apps = index === 4,
    section = sections[index];
  const visible = catalog.filter(
    (m) =>
      (apps ? !selected || m.slot.n === selected : m.slot.n === index) &&
      fold(query)
        .trim()
        .split(/\s+/)
        .every((word) =>
          fold(
            [
              m.label,
              byRoute.get(m.route)?.label,
              m.route,
              m.slot.title,
              sections[m.slot.n].label,
            ].join(" "),
          ).includes(word),
        ),
  );
  return (
    <div className="nx-page nx-directory">
      <h1>{section.label}</h1>
      <div className="nx-find">
        <Search size={18} />
        <input
          aria-label="Filtrer les outils"
          type="search"
          placeholder={
            apps
              ? "Chercher dans toutes les applications…"
              : "Chercher dans cette rubrique…"
          }
          value={query}
          onChange={(e) => filter(e.target.value)}
        />
        {query && (
          <button
            className="nx-icon"
            aria-label="Effacer le filtre"
            onClick={() => filter("")}
          >
            <X size={16} />
          </button>
        )}
      </div>
      {apps && (
        <div className="nx-filters">
          {["Tout", "Cours", "Réviser", "Planning", "Autres"].map((name, i) => (
            <button
              key={i}
              className="nx-button"
              aria-pressed={selected === i}
              onClick={() => pick(i)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {headings.map((title) => {
        const list = visible
          .filter((m) => m.slot.title === title)
          .sort((a, b) => a.slot.i - b.slot.i);
        return list.length ? (
          <section key={title}>
            <h2>{title}</h2>
            <ul className="nx-apps">
              {list.map(({ route, label, icon: Icon }) => {
                const pinned = dock.includes(route);
                return (
                  <li key={route}>
                    <Link to={route}>
                      <Icon size={20} />
                      {label}
                    </Link>
                    <button
                      className="nx-icon"
                      title={
                        pinned
                          ? "Retirer des raccourcis"
                          : "Ajouter aux raccourcis"
                      }
                      aria-label={"Raccourci · " + label}
                      aria-pressed={pinned}
                      disabled={!pinned && dock.length >= 10}
                      onClick={() =>
                        updateNexus((p) => ({
                          ...p,
                          dock: pinned
                            ? p.dock.filter((r) => r !== route)
                            : [...p.dock, route],
                        }))
                      }
                    >
                      <Star size={16} fill={pinned ? "currentColor" : "none"} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null;
      })}
      {!visible.length && (
        <p>
          Aucun résultat.{" "}
          <button
            className="nx-button"
            onClick={() => {
              filter("");
              pick(0);
            }}
          >
            Réinitialiser la recherche
          </button>
        </p>
      )}
      {dock.length >= 10 && (
        <p>
          Tu as 10 raccourcis.{" "}
          <Link to="/nexus/settings">Gérer mes raccourcis</Link>
        </p>
      )}
    </div>
  );
}
