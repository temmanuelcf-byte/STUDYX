import React, { useEffect, useRef, useState } from "react";
import { strToU8, strFromU8, zlibSync, unzlibSync } from "fflate";
import { shuffle } from "./engine.mjs";
const clean = (a) =>
  Array.isArray(a)
    ? a
        .slice(0, 30)
        .filter(
          (x) =>
            typeof x?.front === "string" &&
            typeof x.back === "string" &&
            x.front.trim() &&
            x.back.trim(),
        )
        .map((x) => ({
          front: x.front.slice(0, 300),
          back: x.back.slice(0, 700),
        }))
    : [];
export function unpack(s) {
  try {
    if (!s || s.length > 6500) return [];
    const bytes = Uint8Array.from(
      atob(s.replaceAll("-", "+").replaceAll("_", "/")),
      (c) => c.charCodeAt(0),
    );
    return clean(
      JSON.parse(strFromU8(unzlibSync(bytes, { out: new Uint8Array(150000) }))),
    );
  } catch {
    return [];
  }
}
function invite(k, v) {
  return location.origin + location.pathname + "#/learn?" + k + "=" + v;
}
function Code({ url }) {
  const [img, I] = useState(""),
    [msg, M] = useState("");
  useEffect(() => {
    I("");
    M("");
    if (url.length < 2100)
      import("qrcode")
        .then((m) => m.default.toDataURL(url, { width: 320 }))
        .then(I)
        .catch(() => I(""));
  }, [url]);
  return (
    <div>
      <input readOnly value={url} onFocus={(e) => e.target.select()} />
      <button
        onClick={() =>
          navigator.clipboard
            .writeText(url)
            .then(() => M("Lien copié"))
            .catch(() => M("Sélectionne le lien pour le copier."))
        }
      >
        Copier le lien
      </button>
      {msg}
      {img && <img className="lrCode" src={img} alt="QR code du lien" />}
    </div>
  );
}
export default function Community({ pool, save, params }) {
  const [num, setNum] = useState(2);
  const [url, U] = useState(""),
    [incoming, G] = useState(() => unpack(params.get("set"))),
    [code, C] = useState(params.get("room") || ""),
    [live, L] = useState(""),
    [message, M] = useState(""),
    [name, N] = useState(""),
    [members, B] = useState<any[]>([]),
    [list, D] = useState<any[]>([]),
    [game, J] = useState<any>(null),
    [draft, F] = useState(""),
    [ans, A] = useState(""),
    [agree, Y] = useState(false);
  function offline() {
    if (hub.current) return;
    host.current = true;
    data.current = {
      players: Array.from({ length: num }, (_, i) => ({
        id: i ? "local-" + i : "host",
        name: "Joueur " + (i + 1),
      })),
      cards: clean(pool.slice(0, 10)),
      game: null,
    };
    M("Passez l’appareil au joueur indiqué.");
    L("offline");
    publish();
  }
  const hub = useRef<any>(null),
    connections = useRef(new Map()),
    data = useRef<any>({ players: [], cards: [], game: null }),
    host = useRef(false);
  function publish() {
    const x = data.current;
    B([...x.players]);
    D([...x.cards]);
    J(x.game ? { ...x.game } : null);
    connections.current.forEach((c) => {
      if (c.open) c.send({ state: x });
    });
  }
  function leave() {
    hub.current?.destroy();
    hub.current = null;
    connections.current.clear();
    L("");
    B([]);
    D([]);
    J(null);
    data.current = { players: [], cards: [], game: null };
  }
  useEffect(
    () => () => {
      hub.current?.destroy();
    },
    [],
  );
  function receive(id, m) {
    const x = data.current,
      g = x.game,
      p = x.players.find((p) => p.id === id);
    if (!p || !m) return;
    if (m.add && !g) x.cards = clean([...x.cards, ...clean(m.add)]);
    if (
      m.vote != null &&
      g &&
      !g.done &&
      m.index === g.i &&
      p.in &&
      p.pick == null &&
      Number.isInteger(m.vote) &&
      g.options[m.vote] != null
    )
      p.pick = m.vote;
    publish();
  }
  const send = (m) =>
    host.current
      ? receive("host", m)
      : connections.current.get("host")?.send(m);
  async function join(make) {
    if (!agree || hub.current) return;
    try {
      M("Connexion…");
      const { Peer } = await import("peerjs");
      const room = make
        ? crypto.randomUUID()
        : code.trim().split("room=").pop();
      if (!/^[a-f0-9-]{36}$/.test(room)) return M("Code invalide.");
      if (hub.current) return;
      const peer = make ? new Peer("sx-" + room) : new Peer();
      hub.current = peer;
      const timeout = setTimeout(() => {
        if (hub.current === peer) {
          leave();
          M("Connexion trop longue. Réessaie ou joue sur cet appareil.");
        }
      }, 18000);
      peer.on("close", () => clearTimeout(timeout));
      host.current = make;
      peer.on("error", () => {
        if (peer === hub.current) {
          leave();
          M("Connexion indisponible. Vérifie le code et le réseau.");
        }
      });
      peer.on("open", () => {
        if (make) {
          clearTimeout(timeout);
          data.current.players = [{ id: "host", name: name || "Hôte" }];
          publish();
          L(room);
          M("");
        } else {
          const c = peer.connect("sx-" + room, {
            reliable: true,
            metadata: { name: name || "Invité" },
          });
          connections.current.set("host", c);
          c.on("open", () => {
            clearTimeout(timeout);
            M("");
            L(room);
          });
          c.on("data", (m: any) => {
            if (!m?.state || !Array.isArray(m.state.players)) return;
            const x = m.state;
            B(
              x.players
                .slice(0, 12)
                .map((p) => ({ ...p, name: String(p.name) })),
            );
            D(clean(x.cards));
            J(
              x.game
                ? {
                    ...x.game,
                    options: (Array.isArray(x.game.options)
                      ? x.game.options
                      : []
                    )
                      .slice(0, 4)
                      .map(String),
                    prompt: String(x.game.prompt),
                  }
                : null,
            );
          });
          c.on("close", () => {
            if (hub.current === peer) {
              leave();
              M("Salon fermé.");
            }
          });
        }
      });
      peer.on("connection", (c) => {
        if (!make) {
          c.close();
          return;
        }
        c.on("open", () => {
          const x = data.current;
          if (x.players.length >= 12 || x.game) {
            c.close();
            return;
          }
          connections.current.set(c.peer, c);
          x.players.push({
            id: c.peer,
            name: String(c.metadata?.name || "Invité").slice(0, 16),
          });
          publish();
        });
        c.on("data", (m) => receive(c.peer, m));
        c.on("close", () => {
          connections.current.delete(c.peer);
          data.current.players = data.current.players.filter(
            (p) => p.id !== c.peer,
          );
          publish();
        });
      });
    } catch {
      leave();
      M("Salon indisponible.");
    }
  }
  function next(type) {
    const x = data.current,
      g = x.game,
      i = g ? g.i + 1 : 0;
    for (const p of x.players) {
      if (!g) {
        p.score = 0;
        p.in = true;
      } else if (p.in) {
        if (g.options[p.pick] === x.cards[g.i].back) p.score++;
        else if (type === "Royale") p.in = false;
      }
      p.pick = null;
    }
    if (
      i >= x.cards.length ||
      (type === "Royale" && x.players.filter((p) => p.in).length <= 1 && i > 0)
    )
      x.game = { ...g, done: true };
    else {
      const c = x.cards[i];
      x.game = {
        type,
        i,
        prompt: c.front,
        options: shuffle([
          c.back,
          ...shuffle(
            [...new Set<string>(x.cards.map((r) => r.back))].filter(
              (v) => v !== c.back,
            ),
          ).slice(0, 3),
        ]),
      };
    }
    publish();
  }
  const local = live === "offline";
  const me = local
    ? members.find((p) => p.in && p.pick == null)
    : members.find((p) => p.id === (host.current ? "host" : hub.current?.id));
  return (
    <>
      <div className="lrBox">
        <h2>Partager une fiche</h2>
        <p>
          Le lien contient le texte des cartes. Toute personne qui le reçoit
          peut les lire. Évite les données personnelles.
        </p>
        <button
          onClick={() => {
            const packed = btoa(
              String.fromCharCode(
                ...zlibSync(strToU8(JSON.stringify(clean(pool.slice(0, 10))))),
              ),
            )
              .replaceAll("+", "-")
              .replaceAll("/", "_");
            U(packed.length <= 6500 ? invite("set", packed) : "long");
          }}
        >
          Créer un lien · {Math.min(pool.length, 10)} premières cartes
        </button>
        {url === "long" ? (
          <p>Fiche trop longue. Choisis un paquet plus court.</p>
        ) : (
          url && <Code url={url} />
        )}
        {!!incoming.length && (
          <>
            <h3>Fiche reçue</h3>
            {incoming.map((r, i) => (
              <details key={i}>
                <summary>{r.front}</summary>
                {r.back}
              </details>
            ))}
            <button onClick={() => save("Fiche partagée", incoming)}>
              Ajouter à mes cartes
            </button>
            <button onClick={() => G([])}>Écarter cette fiche</button>
          </>
        )}
      </div>
      <div className="lrBox">
        {!live && (
          <>
            <h2>Sur le même appareil</h2>
            <div className="lrRow">
              <select
                aria-label="Nombre de joueurs"
                value={num}
                onChange={(e) => setNum(+e.target.value)}
              >
                {[2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} joueurs
                  </option>
                ))}
              </select>
              <button className="lrPri" onClick={offline}>
                Jouer ici
              </button>
            </div>
          </>
        )}
        <h2>{local ? "Partie locale" : "Salon privé · 2 à 12 élèves"}</h2>
        <p>
          Salon temporaire sur invitation. L’hôte doit garder la page ouverte.
          PeerJS met les appareils en relation. Les participants peuvent voir
          ton adresse IP, ton pseudo et les cartes envoyées. Utilise uniquement
          ce mode avec des personnes de confiance.
        </p>
        {!live ? (
          <>
            <input
              placeholder="Pseudo"
              maxLength={16}
              value={name}
              onChange={(e) => N(e.target.value)}
            />
            <input
              placeholder="Code ou lien du salon"
              value={code}
              onChange={(e) => C(e.target.value)}
            />
            <label>
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => Y(e.target.checked)}
              />{" "}
              Activer la connexion directe pour cette séance
            </label>
            <div className="lrRow">
              <button disabled={!agree} onClick={() => join(true)}>
                Créer un salon
              </button>
              <button disabled={!agree || !code} onClick={() => join(false)}>
                Rejoindre
              </button>
            </div>
          </>
        ) : (
          <>
            {host.current && !local && !game && (
              <Code url={invite("room", live)} />
            )}
            <p>
              {members
                .map(
                  (p) =>
                    String(p.name) +
                    " · " +
                    (Number(p.score) || 0) +
                    (p.in === false ? " éliminé" : p.pick != null ? " ✓" : ""),
                )
                .join("   /   ")}
            </p>
            {!game ? (
              <>
                <button onClick={() => send({ add: clean(pool.slice(0, 10)) })}>
                  Envoyer jusqu’à 10 cartes sélectionnées
                </button>
                <input
                  placeholder="Question"
                  value={draft}
                  onChange={(e) => F(e.target.value)}
                />
                <input
                  placeholder="Réponse"
                  value={ans}
                  onChange={(e) => A(e.target.value)}
                />
                <button
                  disabled={!draft || !ans}
                  onClick={() => {
                    send({ add: [{ front: draft, back: ans }] });
                    F("");
                    A("");
                  }}
                >
                  Ajouter au paquet commun
                </button>
                <h3>Bibliothèque du salon · {list.length}/30</h3>
                {list.map((r, i) => (
                  <details key={i}>
                    <summary>{r.front}</summary>
                    {r.back}
                  </details>
                ))}
                {!!list.length && (
                  <button onClick={() => save("Groupe", list, true)}>
                    Enregistrer en local
                  </button>
                )}
                {host.current && (
                  <div className="lrRow">
                    {["Duel", "Royale", "Quiz collectif"].map((t) => (
                      <button
                        key={t}
                        disabled={
                          new Set(list.map((r) => r.back)).size < 2 ||
                          members.length < 2 ||
                          (t === "Duel" && members.length !== 2)
                        }
                        onClick={() => next(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : game.done ? (
              <>
                <h3>Classement</h3>
                {[...members]
                  .sort((a, b) => b.score - a.score)
                  .map((p) => (
                    <p key={p.id}>
                      {p.name} · {Number(p.score)} points
                    </p>
                  ))}
                {host.current && (
                  <button
                    onClick={() => {
                      data.current.game = null;
                      publish();
                    }}
                  >
                    Retour au salon
                  </button>
                )}
              </>
            ) : (
              <>
                {local && (
                  <b>
                    {me
                      ? "Au tour de " + me.name
                      : "Tous les votes sont enregistrés."}
                  </b>
                )}
                <h3>{game.prompt}</h3>
                {game.options.map((o, i) => (
                  <button
                    key={i}
                    disabled={!me?.in || me.pick != null}
                    onClick={() =>
                      local
                        ? receive(me.id, { vote: i, index: game.i })
                        : send({ vote: i, index: game.i })
                    }
                  >
                    {o}
                  </button>
                ))}
                {host.current && (
                  <button
                    disabled={local && !!me}
                    onClick={() => next(game.type)}
                  >
                    Clore le tour
                  </button>
                )}
              </>
            )}
          </>
        )}
        <p role="status">{message}</p>
        {(live || hub.current) && (
          <button
            onClick={() => {
              leave();
              M("");
            }}
          >
            Quitter le salon
          </button>
        )}
      </div>
    </>
  );
}
