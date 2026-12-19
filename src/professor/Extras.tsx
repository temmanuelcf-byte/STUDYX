import { InkSurface } from "./InkSurface";
import React, { useEffect, useRef, useState } from "react";
import { digit } from "./digits.mjs";
import { norm } from "./lesson.mjs";
import { Mic, MicOff, Volume2, Square } from "lucide-react";

export function Pad({ vector, accept, pencil, toggle }: any) {
  const [cells, set] = useState<any[]>(() =>
    Array.from({ length: vector ? 4 : 3 }, () => []),
  );
  const active = useRef(null);
  const chars = cells.map(digit);
  const read = vector
    ? chars.slice(0, 2).join("") + " ; " + chars.slice(2).join("")
    : chars.join("");
  const valid = vector ? /^-?\d+ ; -?\d+$/.test(read) : /^-?\d+$/.test(read);
  function write(e, start) {
    const el = e.currentTarget;
    if (
      (pencil && e.pointerType !== "pen") ||
      (start
        ? active.current !== null || e.button !== 0
        : active.current?.id !== e.pointerId || active.current.el !== el)
    )
      return;
    e.preventDefault();
    if (start) {
      active.current = { id: e.pointerId, el };
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
    }
    const r = el.getBoundingClientRect(),
      pt = [
        ((e.clientX - r.left) * 72) / r.width,
        ((e.clientY - r.top) * 108) / r.height,
      ];
    const index = +el.dataset.i;
    set((old) =>
      old.map((a, i) =>
        i !== index
          ? a
          : start
            ? [...a, [pt]]
            : [...a.slice(0, -1), [...a.at(-1), pt]],
      ),
    );
  }
  return (
    <>
      <p>
        Un chiffre ou signe par case. Laisse les cases inutiles vides. Touche un
        résultat pour effacer sa case.
      </p>
      <button aria-pressed={pencil} onClick={toggle}>
        {pencil ? "Stylet uniquement · activé" : "Stylet et doigt"}
      </button>
      <div className="pfPads">
        {cells.map((strokes, i) => (
          <React.Fragment key={i}>
            {vector && i === 2 && <b>;</b>}
            <div>
              <div className="pfDigitCell">
                <svg viewBox="0 0 72 108">
                  {strokes.map((s, j) => (
                    <polyline
                      key={j}
                      points={s.join(" ")}
                      stroke="#281f37"
                      strokeWidth="3"
                      strokeLinecap="round"
                      fill="none"
                    />
                  ))}
                </svg>
                <InkSurface
                  data-i={i}
                  onPointerDown={(e) => write(e, true)}
                  onPointerMove={(e) => write(e, false)}
                  onPointerUp={(e) => {
                    if (active.current?.id === e.pointerId) {
                      write(e, false);
                      active.current = null;
                    }
                  }}
                  onPointerCancel={(e) => {
                    if (active.current?.id === e.pointerId)
                      active.current = null;
                  }}
                  onLostPointerCapture={(e) => {
                    if (active.current?.id === e.pointerId)
                      active.current = null;
                  }}
                />
              </div>
              <button
                aria-label={"Effacer la case " + (i + 1)}
                onClick={() => set(cells.map((a, k) => (i === k ? [] : a)))}
              >
                {chars[i] || "·"} ×
              </button>
            </div>
          </React.Fragment>
        ))}
      </div>
      <button
        disabled={!valid}
        className="pfPrimary"
        onClick={() => accept(read)}
      >
        Reporter {read}
      </button>
      <p>Tu peux modifier la transcription avant de la vérifier.</p>
    </>
  );
}

export function Drill({ doc, speak }: any) {
  const [i, move] = useState(0),
    [a, set] = useState(""),
    [result, show] = useState("");
  const phrases = React.useMemo(
    () =>
      doc.chunks
        .flatMap((c) => c.text.split(/(?<=[.!?])\s+|\n/))
        .filter((s) => s.length > 25 && s.match(/\p{L}{5,}/u)),
    [doc],
  );
  if (!doc.chunks.length)
    return (
      <p>Aucun passage exploitable. Réimporte un document avec du texte.</p>
    );
  if (!phrases.length)
    return <p>Pose une question sur ce document dans la discussion.</p>;
  const s = phrases[i % phrases.length],
    word = s.match(/\p{L}{5,}/gu).sort((a, b) => b.length - a.length)[0];
  const prompt = s.replaceAll(word, "_____");
  return (
    <div className="pfDrill">
      <b>
        Mot manquant · {i + 1}/{phrases.length}
      </b>
      <p>{prompt}</p>
      <input
        aria-label="Mot manquant"
        placeholder="Complète la phrase"
        value={a}
        onChange={(e) => {
          set(e.target.value);
          show("");
        }}
      />
      <button
        disabled={!a.trim()}
        onClick={() =>
          show(
            norm(a) === norm(word)
              ? "Exact !"
              : "Indice · " + word[0] + "… (" + word.length + " lettres)",
          )
        }
      >
        Vérifier le mot
      </button>
      <button
        onClick={() => {
          show(word);
          speak(s);
        }}
      >
        Solution
      </button>
      {phrases.length > 1 && (
        <button
          onClick={() => {
            move((i + 1) % phrases.length);
            set("");
            show("");
          }}
        >
          Autre phrase
        </button>
      )}
      <p role="status">{result}</p>
    </div>
  );
}

export function useVoice(rate, stopPlay, setDraft) {
  const [talk, T] = useState(false),
    [listen, L] = useState(false),
    [note, N] = useState(""),
    [auto, A] = useState(false);
  const session = useRef<any>(null),
    speech = useRef<any>(null);
  const api = window.speechSynthesis;
  const Rec =
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition;
  function stop() {
    if (speech.current) {
      speech.current = null;
      api?.cancel();
    }
    if (session.current) {
      const r = session.current;
      session.current = null;
      r.abort();
    }
    T(false);
    L(false);
  }
  useEffect(() => () => stop(), []);
  function say(text, done = () => {}) {
    stop();
    if (!api || !window.SpeechSynthesisUtterance) {
      N("Lecture vocale indisponible sur ce navigateur.");
      done();
      return;
    }
    N("");
    const u = new SpeechSynthesisUtterance(
      text
        .replace(/−/g, " moins ")
        .replace(/=/g, " égale ")
        .replace(/×/g, " fois ")
        .replace(/÷/g, " divisé par "),
    );
    speech.current = u;
    u.lang = "fr-FR";
    u.rate = rate;
    u.onstart = () => {
      if (speech.current === u) T(true);
    };
    u.onend = () => {
      if (speech.current === u) {
        speech.current = null;
        T(false);
        done();
      }
    };
    u.onerror = () => {
      if (speech.current === u) {
        N("Voix indisponible. Vérifie les réglages audio.");
        u.onend(null);
      }
    };
    api.speak(u);
  }
  function mic() {
    stopPlay();
    stop();
    if (listen) return;
    if (!Rec) {
      N("Utilise la dictée du clavier pour poser ta question.");
      return;
    }
    if (
      !window.confirm(
        "Le navigateur peut transmettre ta voix à son service de dictée. Activer le micro pour cette question ?",
      )
    )
      return;
    try {
      const r = new Rec();
      session.current = r;
      r.lang = "fr-FR";
      r.onresult = (e) => {
        if (session.current === r) {
          setDraft(e.results[0][0].transcript);
          A(true);
          N("Vérifie ta question, puis envoie-la.");
        }
      };
      r.onerror = () => {
        if (session.current === r)
          N("Dictée indisponible. Tu peux écrire ta question.");
      };
      r.onend = () => {
        if (session.current === r) {
          session.current = null;
          L(false);
        }
      };
      r.start();
      L(true);
      N("Je t’écoute…");
    } catch {
      stop();
      N("Micro indisponible.");
    }
  }
  return {
    stop,
    say,
    auto,
    talk,
    listen,
    note,
    microphone: (
      <button
        type="button"
        className="pfMic"
        aria-label={listen ? "Couper le micro" : "Dicter ma question"}
        onClick={mic}
      >
        {listen ? <MicOff /> : <Mic />}
      </button>
    ),
    control: (text) => (
      <button
        className="pfSpeak"
        onClick={() => {
          stopPlay();
          if (talk || speech.current) {
            stop();
            A(false);
          } else {
            A(true);
            say(text);
          }
        }}
      >
        {talk ? (
          <>
            <Square size={15} />
            <span className="pfWave">
              {Array.from({ length: 22 }, (_, i) => (
                <i key={i} style={{ animationDelay: -i * 0.17 + "s" }} />
              ))}
            </span>
            Stop
          </>
        ) : (
          <>
            <Volume2 size={17} />
            Écouter le professeur
          </>
        )}
      </button>
    ),
  };
}
