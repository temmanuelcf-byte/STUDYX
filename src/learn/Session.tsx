import React, { useEffect, useRef, useState } from "react";
import { shuffle } from "./engine.mjs";
import { subName } from "../legacy/data/index.js";
function Pad() {
  const canvas = useRef<HTMLCanvasElement>(null);
  function draw(e, down = false) {
    const el = e.currentTarget,
      rect = el.getBoundingClientRect(),
      ctx = el.getContext("2d");
    const x = ((e.clientX - rect.left) * el.width) / rect.width,
      y = ((e.clientY - rect.top) * el.height) / rect.height;
    if (down) {
      el.setPointerCapture(e.pointerId);
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else if (el.hasPointerCapture(e.pointerId)) {
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
  return (
    <>
      <canvas
        width={1000}
        height={300}
        ref={canvas}
        aria-label="Brouillon manuscrit"
        onPointerDown={(e) => draw(e, true)}
        onPointerMove={(e) => draw(e)}
      />
      <button
        onClick={() =>
          canvas.current.getContext("2d").clearRect(0, 0, 1000, 300)
        }
      >
        Effacer le brouillon
      </button>
    </>
  );
}
export function Pairs({ round, finish, mode, exit }) {
  const [tiles] = useState(() =>
    shuffle(
      round.flatMap((q, i) =>
        [q.prompt, q.answer].map((s, k) => ({ s, k, i })),
      ),
    ),
  );
  const [open, O] = useState<number[]>([]),
    [done, D] = useState<number[]>([]),
    [miss, E] = useState<number[]>([]);
  const matched = open.length === 2 && tiles[open[0]].i === tiles[open[1]].i;
  useEffect(() => {
    if (open.length !== 2) return;
    const timer = setTimeout(() => {
      if (matched) {
        const next = [...done, tiles[open[0]].i];
        D(next);
        if (next.length === round.length)
          finish(
            round.map((q, i) => ({
              ...q,
              grade: miss.includes(i) ? 1 : 3,
              given: miss.includes(i) ? "Paire confondue" : q.answer,
            })),
          );
      } else E([...miss, ...open.map((j) => tiles[j].i)]);
      O([]);
    }, 550);
    return () => clearTimeout(timer);
  }, [open]);
  return (
    <div className="lrBox">
      <div className="lrRow">
        <h2>
          {mode} · {done.length}/{round.length}
        </h2>
        <button onClick={exit}>Quitter</button>
      </div>
      <p>Associe chaque terme à sa définition.</p>
      <div className="lrPairs">
        {tiles.map(({ s, i, k }, j) => (
          <button
            key={j}
            aria-pressed={open.includes(j)}
            disabled={done.includes(i) || open.includes(j) || open.length === 2}
            onClick={() => O([...open, j])}
          >
            {done.includes(i)
              ? "✓"
              : mode === "Memory" && !open.includes(j)
                ? "Carte " + (j + 1)
                : (k ? "B · " : "A · ") + s}
          </button>
        ))}
      </div>
    </div>
  );
}
export default function Session({ config, finish, exit, progress }) {
  const { round, mode, seconds, exam, aid, calc, weight } = config;
  const [rows, R] = useState<any[]>(config.rows||[]),
    [answer, A] = useState(""),
    [flip, F] = useState(false),
    [time, T] = useState(seconds),
    [start] = useState(Date.now),
    [pad, P] = useState(false);
  const [clue, H] = useState(false);
  const i = rows.length,
    q = round[i],
    bad = rows.filter((r) => r.grade === 1).length;
  const limit =
    mode === "Survival"
      ? 3
      : mode === "Boss Fight"
        ? 2
        : mode === "Tower"
          ? 1
          : Infinity;
  const normal = (x: string) =>
    x.trim().normalize("NFC").replace(/\s+/g, " ").toLocaleLowerCase("fr");
  const input =
    mode === "Écrit" ||
    mode === "Texte à trous" ||
    mode === "Escape" ||
    (exam && config.written);
  const self =
    ["Cartes", "Manuscrit", "Schéma"].includes(mode) ||
    (!exam && !input && q.choices.length < 2);
  const correct = normal(answer) === normal(q.answer);
  const stop = useRef(false);
  function end(next) {
    if (!stop.current) {
      stop.current = true;
      finish(next);
    }
  }
  useEffect(() => {
    if (!seconds) return;
    const tick = () => {
      const left = Math.max(
        0,
        seconds - Math.floor((Date.now() - start) / 1000),
      );
      T(left);
      if (!left)
        end(
          exam
            ? [
                ...rows,
                ...round
                  .slice(i)
                  .map((x) => ({ ...x, grade: 1, given: "Temps écoulé" })),
              ]
            : rows,
        );
    };
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [rows]);
  function submit(grade, given = answer) {
    const next = [
      ...rows,
      { ...q, grade, given, points: weight === "Progressif" ? i + 1 : 1 },
    ];
    if (next.length === round.length || bad + (grade === 1 ? 1 : 0) >= limit)
      return end(next);
    progress(next);
    R(next);
    F(false);
    A("");
    H(false);
  }
  function pick(s) {
    if (exam) submit(normal(s) === normal(q.answer) ? 3 : 1, s);
    else {
      A(s);
      F(true);
    }
  }
  const prompt =
    mode === "Texte à trous" && !q.prompt.includes("_____")
      ? "_____  —  " + q.c.back
      : q.prompt;
  return (
    <div className="lrBox lrPlay" key={i}>
      <div className="lrRow">
        <b>
          {mode} · {i + 1}/{round.length}
        </b>
        {seconds > 0 && (
          <b>
            {Math.floor(time / 60)} min {time % 60} s
          </b>
        )}
        {limit < Infinity && <b>{limit - bad} vie(s)</b>}
        <button onClick={() => (!exam && rows.length ? end(rows) : exit())}>
          {!exam && rows.length ? "Terminer" : "Quitter"}
        </button>
      </div>
      <progress max={round.length} value={i} />
      {mode === "Conquest" && (
        <div className="lrLand">
          {round.map((_, j) => (
            <span key={j} data-win={rows[j]?.grade > 1}>
              {j + 1}
            </span>
          ))}
        </div>
      )}
      {mode === "Boss Fight" && (
        <p>Résistance du boss · {round.length - (i - bad)} points</p>
      )}
      {exam && (
        <p>
          {weight} · Calculatrice {calc ? "autorisée" : "interdite"} · Documents{" "}
          {aid ? "autorisés" : "interdits"}
          {input ? " · Réponse exacte attendue" : ""}
        </p>
      )}
      <small>{subName(q.c.sub)}</small>
      <h2>{prompt}</h2>
      {mode === "Schéma" && q.c.picture && (
        <div className="lrPicture">
          <img alt="Schéma à compléter" src={q.c.picture} />
          {!flip && (
            <span style={{ left: q.c.x + "%", top: q.c.y + "%" }}>?</span>
          )}
        </div>
      )}
      {(pad || mode === "Manuscrit") && <Pad />}
      {mode !== "Manuscrit" && (
        <button onClick={() => P(!pad)}>
          {pad ? "Fermer" : "Ouvrir"} le brouillon
        </button>
      )}
      {mode === "Escape" && (
        <button onClick={() => H(true)}>
          {clue
            ? "Indice · " +
              q.answer.slice(0, Math.ceil(q.answer.length / 3)) +
              "…"
            : "Indice"}
        </button>
      )}
      {self ? (
        !flip && (
          <button className="lrPri" onClick={() => F(true)}>
            Révéler la réponse
          </button>
        )
      ) : input ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!flip && answer.trim()) pick(answer);
          }}
        >
          <input
            placeholder="Ta réponse"
            value={answer}
            disabled={flip}
            onChange={(e) => A(e.target.value)}
          />
          {!flip && (
            <button className="lrPri" disabled={!answer.trim()}>
              Valider
            </button>
          )}
        </form>
      ) : (
        <div className="lrChoices">
          {q.choices.map((s, j) => (
            <button
              key={j}
              disabled={flip}
              data-good={flip && s === q.answer}
              data-bad={flip && s === answer && !correct}
              onClick={() => pick(s)}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {flip && (
        <div aria-live="polite">
          <h3>{self ? "Réponse" : correct ? "Bonne réponse" : "À retenir"}</h3>
          <p>{q.answer}</p>
          {q.c.source && (
            <details>
              <summary>Voir la source</summary>
              {q.c.source}
            </details>
          )}
          <div className="lrRow">
            {self ? (
              ["À revoir", "Difficile", "Bien", "Facile"].map((s, i) => (
                <button
                  key={i}
                  onClick={() =>
                    submit(i + 1, i ? "Autoévaluation" : "À revoir")
                  }
                >
                  {s}
                </button>
              ))
            ) : (
              <>
                <button
                  className="lrPri"
                  onClick={() => submit(correct ? 3 : 1)}
                >
                  Continuer
                </button>
                {input && !correct && (
                  <button onClick={() => submit(2)}>Réponse équivalente</button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
