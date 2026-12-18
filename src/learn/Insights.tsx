import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  dayCourses,
  tahitiMinute,
  clockMinute,
  clockText,
} from "../school/day.mjs";
import { tahitiDate } from "../pronote/model.mjs";
import { store } from "../legacy/core/store.js";
import { SUBJECTS, subName } from "../legacy/data/index.js";
import { plan, day, recall } from "./engine.mjs";
export function Analytics({ db, pool, srs }) {
  const [days, N] = useState(30);
  const ids = new Set(pool.map((c) => c.id)),
    all = db.log.filter((x) => ids.has(x.id)),
    now = Date.now(),
    rows = all.filter((x) => now - x.t <= days * day),
    before = all.filter(
      (x) => now - x.t > days * day && now - x.t <= 2 * days * day,
    );
  const score = (a) =>
    a.length
      ? Math.round((a.filter((x) => x.g > 1).length * 100) / a.length) + " %"
      : "—";
  const cells = Array.from({ length: days }, (_, i) =>
    tahitiDate(new Date(now - (days - 1 - i) * day)),
  );
  const groups = [...SUBJECTS, { id: "autre", name: "Autre" }]
    .map((s) => ({
      ...s,
      results: rows.filter((r) => r.sub === s.id),
    }))
    .filter((s) => s.results.length);
  const tracked = pool.filter((c) => srs[c.id]?.fsrs);
  const curve = [0, 1, 3, 7, 14, 30].map((n) =>
    Math.round(
      tracked.reduce((sum, c) => sum + recall(srs[c.id], now + n * day), 0) /
        (tracked.length || 1),
    ),
  );
  return (
    <>
      <div className="lrBox">
        <h2>Mon activité</h2>
        <div className="lrRow">
          {[7, 30, 90].map((n) => (
            <button key={n} aria-pressed={days === n} onClick={() => N(n)}>
              {n} jours
            </button>
          ))}
        </div>
        <h3>
          {score(rows)} de réussite · {rows.length} réponses
        </h3>
        <p>
          Période précédente · {score(before)}. Les séances Learn incluent les
          autoévaluations.
        </p>
        <div className="lrHeat">
          {cells.map((d) => {
            const n = rows.filter((x) => x.date === d).length;
            return (
              <span
                key={d}
                title={d + " · " + n}
                style={{ opacity: n ? Math.min(1, 0.32 + n / 18) : 0.1 }}
              >
                {n || ""}
              </span>
            );
          })}
        </div>
        <p>
          {cells[0]} → {cells.at(-1)} · réponses par jour à Tahiti
        </p>
        {groups.map((s) => (
          <div key={s.id}>
            <b>
              {s.name} · {score(s.results)}
            </b>
            <progress value={parseInt(score(s.results))} max="100" />
          </div>
        ))}
        {groups.length >= 3 && (
          <svg
            viewBox="0 0 320 240"
            className="lrRadar"
            aria-label="Radar de réussite par matière"
          >
            {[1, 0.66, 0.33].map((r) => (
              <circle
                key={r}
                cx="160"
                cy="120"
                r={86 * r}
                stroke="currentColor"
                opacity=".2"
                fill="none"
              />
            ))}
            {groups.map((s, i) => {
              const a = (i * 2 * Math.PI) / groups.length;
              return (
                <text
                  key={i}
                  x={160 + 108 * Math.sin(a)}
                  y={123 - 105 * Math.cos(a)}
                  fontSize="10"
                  textAnchor="middle"
                  fill="currentColor"
                >
                  {s.name.slice(0, 10)}
                </text>
              );
            })}
            <polygon
              fill="#9e7cff55"
              stroke="#a98cff"
              points={groups
                .map((s, i) => {
                  const a = (i * 2 * Math.PI) / groups.length,
                    r = 0.86 * parseInt(score(s.results));
                  return [160 + r * Math.sin(a), 120 - r * Math.cos(a)].join(
                    ",",
                  );
                })
                .join(" ")}
            />
          </svg>
        )}
      </div>
      <div className="lrBox">
        <h2>Rappel estimé · FSRS</h2>
        {tracked.length ? (
          <>
            <p>
              Estimation sans nouvelle révision sur {tracked.length} cartes
              étudiées.
            </p>
            <div className="lrCurve">
              {curve.map((v, i) => (
                <div key={i}>
                  <small>{v}%</small>
                  <i style={{ height: v + "px" }} />
                  J+{[0, 1, 3, 7, 14, 30][i]}
                </div>
              ))}
            </div>
          </>
        ) : (
          <p>Révise une première carte pour afficher ta courbe.</p>
        )}
        <h3>Notions à consolider</h3>
        {pool
          .filter((c) => srs[c.id]?.lapses)
          .sort((a, b) => srs[b.id].lapses - srs[a.id].lapses)
          .slice(0, 6)
          .map((c) => (
            <details key={c.id}>
              <summary>
                {c.front} · {srs[c.id].lapses} erreur(s)
              </summary>
              {c.back}
            </details>
          ))}
        <div className="lrRow">
          <Link to="/brain/universe">Graphe 3D</Link>
          <Link to="/mistakes">Mistakes</Link>
          <Link to="/mastery">Maîtrise</Link>
        </div>
      </div>
      <div className="lrBox">
        <h2>Historique Learn</h2>
        {db.history.slice(0, 18).map((x, i) => (
          <p key={i}>
            {x.date} · {x.mode} · {x.good}/{x.n} · {Math.ceil(x.sec / 60)} min{" "}
            {x.exam ? "· " + x.score + "/20" : ""}
          </p>
        ))}
      </div>
    </>
  );
}
export function Auto({ db, pool, srs, go, save }) {
  const st = store.state,
    date = tahitiDate(),
    dow = new Date(date + "T12:00Z").getUTCDay(),
    [mode, M] = useState("Normal"),
    [judo, J] = useState(db.judo ?? true),
    [holiday, H] = useState(db.holiday === date),
    [at, T] = useState("15:30"),
    [end, E] = useState("20:30"),
    [msg, B] = useState("");
  const { courses, source } = dayCourses(st, date);
  const busy = holiday ? [] : courses.map((c) => [c.startMinute, c.endMinute]);
  if (!holiday && judo && dow > 0 && dow < 6)
    busy.push([17 * 60, 19 * 60 + 30]);
  const tasks = st.events
    .filter((e) => !e.done && e.date >= date && !e.learnAuto)
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const e of tasks.filter((e) => e.date === date && e.time)) {
    const t = clockMinute(e.time);
    if (Number.isFinite(t)) busy.push([t, t + (Number(e.duration) || 30)]);
  }
  const subjects = [...SUBJECTS, { id: "autre", name: "Autre" }]
    .map((s) => {
      const cards = pool.filter((c) => c.sub === s.id),
        urgent = tasks.find(
          (e) => e.subject === s.id || e.sub === s.id || e.subject === s.name,
        ),
        weak = cards.filter(
          (c) => srs[c.id]?.due <= Date.now() || srs[c.id]?.lapses,
        ).length;
      return {
        sub: s.id,
        title: s.name,
        reason: urgent
          ? urgent.title + " · " + urgent.date
          : weak
            ? weak +
              (weak === 1 ? " notion à reprendre" : " notions à reprendre")
            : "Découverte",
        due: urgent?.date || "9999",
        weak,
        cards,
      };
    })
    .filter((s) => s.cards.length)
    .sort((a, b) => a.due.localeCompare(b.due) || b.weak - a.weak);
  const minutes = { Léger: 10, Normal: 30, Intensif: 60, Urgence: 15 }[mode];
  const list =
    at && end
      ? plan(
          Math.max(tahitiMinute() + 1, clockMinute(at)),
          clockMinute(end),
          busy,
          minutes,
          subjects,
        )
      : [];
  return (
    <div className="lrBox">
      <h2>Programme du jour</h2>
      <p>
        {date} · heure de Tahiti · {source}. Les créneaux passés sont écartés.
        Les échéances et erreurs passent en premier.
      </p>
      <div className="lrRow">
        {["Léger", "Normal", "Intensif", "Urgence"].map((m) => (
          <button key={m} aria-pressed={mode === m} onClick={() => M(m)}>
            {m}
          </button>
        ))}
      </div>
      <div className="lrRow">
        <label>
          De{" "}
          <input type="time" value={at} onChange={(e) => T(e.target.value)} />
        </label>
        <label>
          jusqu’à{" "}
          <input type="time" value={end} onChange={(e) => E(e.target.value)} />
        </label>
      </div>
      <label>
        <input
          type="checkbox"
          checked={judo}
          onChange={(e) => {
            J(e.target.checked);
            db.judo = e.target.checked;
            save();
          }}
        />{" "}
        Judo en semaine · réserver 17 h – 19 h 30, trajet inclus
      </label>
      <label>
        <input
          type="checkbox"
          checked={holiday}
          onChange={(e) => {
            H(e.target.checked);
            db.holiday = e.target.checked ? date : "";
            save();
          }}
        />{" "}
        Vacances aujourd’hui · sans cours ni judo
      </label>
      {list.map((x) => (
        <div className="lrSlot" key={x.sub}>
          <b>
            {clockText(x.t)} – {clockText(x.t + x.length)}
          </b>
          <div>
            {x.title}
            <p>{x.reason}</p>
          </div>
          <button onClick={() => go(x.cards, x.length)}>Réviser</button>
        </div>
      ))}
      {!list.length ? (
        <p>Aucun créneau disponible dans cette plage.</p>
      ) : (
        <button
          className="lrPri"
          onClick={() => {
            st.events = st.events.filter(
              (e) => !(e.learnAuto && e.date === date && !e.done),
            );
            for (const x of list)
              st.events.push({
                id: crypto.randomUUID(),
                date,
                time: clockText(x.t),
                type: "revision",
                title: "Learn · " + x.title,
                subject: x.sub,
                duration: x.length,
                notes: x.reason,
                done: false,
                learnAuto: true,
              });
            save();
            stEmit();
            B("Programme mis à jour dans l’agenda.");
          }}
        >
          Actualiser mes séances Learn du jour
        </button>
      )}
      <p role="status">{msg}</p>
      <Link to="/agenda">Ouvrir mon agenda</Link>
    </div>
  );
}
function stEmit() {
  store.emit("change");
}
