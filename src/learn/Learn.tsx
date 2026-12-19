import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ScanLine,
  Layers,
  Gamepad2,
  ClipboardCheck,
  ChartNoAxesCombined,
  CalendarClock,
  Users,
  ArrowRight,
  Brain,
  House,
} from "lucide-react";
import {
  SUBJECTS,
  LESSONS,
  getFlashcards,
  subName,
} from "../legacy/data/index.js";
import { store } from "../legacy/core/store.js";
import { tahitiDate } from "../pronote/model.mjs";
import { schedule, questions, recall } from "./engine.mjs";
import Capture from "./Capture";
import Session, { Pairs } from "./Session";
import { Analytics, Auto } from "./Insights";
import Community from "./Community";
import "./learn.css";

const tabs = [
  ["Accueil", "Ma séance", House, "#b39aff"],
  ["Capture", "Transformer un cours", ScanLine, "#53d6ea"],
  ["Recall", "Ancrer les notions", Layers, "#76adff"],
  ["Arcade", "Apprendre en jouant", Gamepad2, "#ffb566"],
  ["Exam", "Simuler un contrôle", ClipboardCheck, "#ff838a"],
  ["Intelligence", "Suivre mes acquis", ChartNoAxesCombined, "#57dcb4"],
  ["Autopilot", "Organiser ma journée", CalendarClock, "#ffd776"],
  ["Community", "Réviser ensemble", Users, "#ff98da"],
] as const;
const games = {
  Blitz: "60 secondes pour marquer",
  Survival: "Trois erreurs permises",
  Match: "Relie les paires",
  Memory: "Retrouve les cartes cachées",
  Tower: "100 étages sans faute",
  "Boss Fight": "Deux vies pour le chapitre",
  Conquest: "Une case par bonne réponse",
  Escape: "Trouve les mots avec indices",
  Infinity: "Enchaîne les séries",
  Daily: "Défi du jour à Tahiti",
  Duel: "Face-à-face en ligne",
  Royale: "Élimination en groupe",
};
function Mask({ save }) {
  const [image, I] = useState(""),
    [pt, P] = useState([50, 50]),
    [label, L] = useState("");
  return (
    <details>
      <summary>Créer une carte avec une zone masquée</summary>
      <p>
        Choisis un schéma puis touche le mot à masquer. L’image reste sur cet
        appareil.
      </p>
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const b = await createImageBitmap(f),
              c = document.createElement("canvas"),
              s = Math.min(1, 1100 / b.width, 1100 / b.height);
            c.width = b.width * s;
            c.height = b.height * s;
            c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
            b.close();
            I(c.toDataURL("image/jpeg", 0.78));
          } catch {
            alert("Image illisible");
          }
        }}
      />
      {image && (
        <>
          <div
            className="lrPicture"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              P([
                ((e.clientX - r.left) * 100) / r.width,
                ((e.clientY - r.top) * 100) / r.height,
              ]);
            }}
          >
            <img src={image} alt="Sélectionner un emplacement" />
            <span style={{ left: pt[0] + "%", top: pt[1] + "%" }}>?</span>
          </div>
          <input
            placeholder="Réponse masquée"
            value={label}
            onChange={(e) => L(e.target.value)}
          />
          <button
            disabled={!label.trim()}
            onClick={() =>
              save("Schémas", [
                {
                  front: "Quel élément est masqué ?",
                  back: label,
                  picture: image,
                  x: pt[0],
                  y: pt[1],
                },
              ])
            }
          >
            Enregistrer
          </button>
        </>
      )}
    </details>
  );
}
export default function Learn() {
  const [params,setParams]=useSearchParams(),
    tab=/^[0-7]$/.test(params.get("tab")||"")?Number(params.get("tab")):params.has("room")||params.has("set")?7:params.has("pack")?2:params.has("capture")?1:0,
    subject=params.get("subject")||"",
    lesson=params.get("pack")||"",
    [mins, M] = useState(10),
    [count, N] = useState(10),
    [cfg, C] = useState<any>(null),
    [result, R] = useState<any>(null),
    [msg, B] = useState(""),
    [, tick] = useState(0);
  const [examTime, E] = useState(20),
    [written, W] = useState(false),
    [aid, A] = useState(false),
    [calc, K] = useState(false),
    [weight, V] = useState("Uniforme"),
    [level, D] = useState("Mixte"),
    [missOnly, O] = useState(false);
  const st: any = store.state,
    db = (st.learnV1 ??= { history: [], log: [] }),
    srs = st.srs;
  const cards = [...getFlashcards(), ...st.customCards].filter(
      (c) => c.front && c.back,
    ),
    base = cards.filter((c) => !subject || c.sub === subject);
  const pool = base.filter(
    (c) => !lesson || c.lessonId === lesson || c.learnSet === lesson,
  );
  const today = tahitiDate(),
    daily = db.log.filter((x) => x.date === today).length,
    goal = db.goal || 20;
  const due = pool.filter((c) => srs[c.id]?.due <= Date.now()),
    seen = pool.filter((c) => srs[c.id]),
    weak = pool.filter(
      (c) =>
        srs[c.id]?.lapses || st.errors.some((e) => e.qid === "learn-" + c.id),
    );
  const mastered = seen.filter((c) => srs[c.id].interval >= 21).length;
  const packs = [
    ...new Map<string, string>(
      base.filter((c) => c.learnSet).map((c) => [c.learnSet, c.learnTitle]),
    ).entries(),
  ];
  const save = () => {
    store.save();
    tick((v) => v + 1);
  };
  function setView(i,pack=lesson,sub=subject,replace=false){
    const next=new URLSearchParams()
    if(i||pack)next.set("tab",String(i))
    if(pack)next.set("pack",pack)
    if(sub)next.set("subject",sub)
    setParams(next,{replace})
  }
  function nav(i) {
    if(i!==tab)setView(i);
    B("");
    C(null);
    R(null);
    document.querySelector(".workspace-main")?.scrollTo(0, 0);
  }
  function add(title, rows, stay = false, sourceSubject = "") {
    const key = crypto.randomUUID();
    const add = rows.map((c) => ({
      ...c,
      front: c.front.trim(),
      back: c.back.trim(),
      learnTitle: title.slice(0, 120),
      learnSet: key,
      id: crypto.randomUUID(),
      sub: subject || sourceSubject || "autre",
      type: "Learn",
      lessonId: null,
    }));
    st.customCards.push(...add);
    save();
    if (!stay) {
      setView(2,key,"");
    }
    B(add.length + " carte(s) enregistrée(s) · " + title);
  }
  function play(mode, items = pool, n = count, seconds = 0) {
    const exam = mode === "Exam",
      seed = mode === "Daily" ? Number(today.replaceAll("-", "")) : 0;
    if (exam && level !== "Mixte")
      items = items.filter((c) =>
        level === "Fragile" ? weak.includes(c) : !srs[c.id],
      );
    if (items.length && items.every((c) => c.picture) && mode === "Cartes")
      mode = "Schéma";
    if (mode === "Schéma") items = items.filter((c) => c.picture);
    else items = items.filter((c) => !c.picture);
    if (mode === "Match" || mode === "Memory") {
      items = items.filter(
        (c, i, a) =>
          a.findIndex((x) => x.front === c.front || x.back === c.back) === i,
      );
      n = 6;
    }
    if (mode === "Blitz") {
      seconds = 60;
      n = 100;
    }
    if (mode === "Tower") n = 100;
    if (mode === "Boss Fight")
      n = lesson ? items.length : Math.min(items.length, 20);
    if (mode === "Daily") n = 10;
    if (mode === "Conquest") n = 12;
    const round = questions(items, n, srs, mode, seed);
    if (!round.length)
      return B(
        "Aucune carte compatible. Modifie la sélection ou crée une carte dans Capture.",
      );
    if (exam && !written && round.some((q) => q.choices.length < 2))
      return B(
        "Il faut plusieurs réponses différentes par matière. Essaie le mode écrit.",
      );
    R(null);
    B("");
    const newRound={
      mode,
      round,
      seconds,
      exam,
      written,
      weight,
      aid,
      calc,
      start: Date.now(),
      view:params.toString()
    };
    C(newRound);
    if(!seconds && !exam && !["Memory","Match"].includes(mode)){
      db.resume={...newRound,round:round.map(({c,...q})=>({...q,id:c.id})),rows:[]}
      save()
    }
    document.querySelector(".workspace-main")?.scrollTo(0, 0);
  }
  function discard(){
    if(cfg && cfg.start===db.resume?.start){delete db.resume;save()}
    C(null)
  }
  function finish(rows) {
    if(cfg.start===db.resume?.start)delete db.resume;
    const now = Date.now(),
      date = tahitiDate(),
      { mode, exam, start, round } = cfg;
    const errors = rows.filter((x) => x.grade === 1),
      good = rows.length - errors.length;
    let total = 0,
      earned = 0;
    rows.forEach(({ c, grade, given, prompt, answer }, i) => {
      const pts = exam && weight === "Progressif" ? i + 1 : 1;
      total += pts;
      if (grade > 1) earned += pts;
      srs[c.id] = schedule(srs[c.id], grade, now);
      db.log.push({ id: c.id, t: now, date, g: grade, sub: c.sub });
      const qid = "learn-" + c.id;
      if (grade === 1)
        store.logError({
          qid,
          subject: c.sub,
          lessonId: c.lessonId || null,
          notion: c.front,
          text: prompt,
          given,
          right: answer,
        });
      else {
        const err = st.errors.find((e) => e.qid === qid);
        if (err) store.resolveError(err.id);
      }
    });
    const summary = {
      mode,
      exam,
      date,
      sec: Math.round((now - start) / 1000),
      good,
      n: rows.length,
      score: Math.round((200 * earned) / (total || 1)) / 10,
    };
    if (rows.length) {
      db.history.unshift(summary);
      db.history = db.history.slice(0, 500);
      db.log = db.log.slice(-15000);
      store.addXP(good * 5, "flashcard");
      save();
      store.emit("srs");
    }
    R({ ...summary, rows, errors, max: round.length });
    C(null);
  }
  const args = { config: cfg, finish, exit:discard, progress(rows){
    if(cfg.start!==db.resume?.start)return
    db.resume.rows=rows.map(({grade,given,points})=>({grade,given,points}))
    save()
  } };
  const draft=db.resume
  const byId=new Map(cards.map(c=>[c.id,c]))
  const restored=draft?.round?.map(({id,...q})=>({...q,c:byId.get(id)}))
  const resumable=restored?.length>draft?.rows?.length && restored.every(q=>q.c)
  const professorLesson=lesson.startsWith("prof-")?lesson.slice(5):lesson
  const pending=React.useRef(false)
  React.useEffect(()=>{
    if(pending.current && resumable && draft.view===params.toString()){
      C({...draft,round:restored,rows:draft.rows.map((r,i)=>({...restored[i],...r}))})
    }else C(null)
    pending.current=false;R(null)
  },[params.toString()])

  const pct = Math.min(100, Math.round((daily / goal) * 100));
  return (
    <div
      className="lr"
      style={{ "--tone": tabs[tab][3] } as React.CSSProperties}
    >
      <header>
        <div>
          <small>STUDYX &nbsp; / &nbsp; APPRENTISSAGE</small>
          <h1>
            Learn<span>.</span>
          </h1>
        </div>
        <Link to={professorLesson && LESSONS.some(l=>l.id===professorLesson)?"/professor?lesson="+professorLesson:"/professor"}>Professor</Link><Link to="/brain/universe">
          <Brain size={18} /> Brain 3D
        </Link>
      </header>
      {cfg ? (
        ["Memory", "Match"].includes(cfg.mode) ? (
          <Pairs {...args} mode={cfg.mode} round={cfg.round} />
        ) : (
          <Session {...args} />
        )
      ) : (
        <>
          {resumable&&<div className="nx-resume"><button onClick={()=>{
            const view=new URLSearchParams(draft.view)
            if(params.toString()!==view.toString()){pending.current=true;setParams(view);return}
            C({...draft,round:restored,rows:draft.rows.map((r,i)=>({...restored[i],...r}))});R(null);B("")
          }}>{params.toString()===draft.view?"Reprendre":"Retrouver ma séance"} · {draft.mode} · {draft.rows.length+1}/{restored.length}</button>
          <button onClick={()=>{delete db.resume;save()}}>Oublier la séance</button></div>}
          <nav aria-label="Modules Learn">
            {tabs.map(([label, _, Icon], i) => (
              <button key={i} aria-pressed={i === tab} onClick={() => nav(i)}>
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
          {result ? (
            <div className="lrBox">
              <small>
                {result.mode} · {result.sec} s
              </small>
              <h2>
                {result.exam
                  ? result.score + " / 20"
                  : result.good + " / " + result.n + " réussies"}
              </h2>
              <p>
                {result.good * 5} XP · {result.errors.length} erreur(s) ·{" "}
                {result.max - result.n} non jouée(s)
              </p>
              <div className="lrRow">
                <button className="lrPri" onClick={() => R(null)}>
                  Terminer
                </button>
                {!!result.errors.length && (
                  <button
                    onClick={() =>
                      play(
                        "Cartes",
                        result.errors.map((x) => x.c),
                        result.errors.length,
                      )
                    }
                  >
                    Revoir mes erreurs
                  </button>
                )}
                {result.exam && (
                  <button
                    onClick={() => play("Exam", pool, count, examTime * 60)}
                  >
                    Contrôle similaire
                  </button>
                )}
                {result.mode === "Infinity" && (
                  <button onClick={() => play("Infinity")}>
                    Série suivante
                  </button>
                )}
              </div>
              {result.rows.map(({ c, prompt, answer, grade, given }, i) => (
                <details key={i} open={grade === 1}>
                  <summary>
                    {grade > 1 ? "✓" : "×"} {prompt}
                  </summary>
                  Ta réponse · {given}
                  <p>Correction · {answer}</p>
                  {c.source && <p>{c.source}</p>}
                  {c.lessonId && (
                    <Link to={"/lecon/" + c.lessonId}>Revoir le cours</Link>
                  )}
                </details>
              ))}
            </div>
          ) : (
            <>
              <div className="lrFilters">
                <select
                  aria-label="Matière"
                  value={subject}
                  onChange={(e) => {
                    setView(tab,"",e.target.value,true);
                    B("");
                  }}
                >
                  <option value="">Toutes les matières</option>
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                  <option value="autre">Autre</option>
                </select>
                <select
                  aria-label="Chapitre ou paquet"
                  value={lesson}
                  onChange={(e) => {
                    setView(tab,e.target.value,subject,true);
                    B("");
                  }}
                >
                  <option value="">Tous les chapitres</option>
                  {packs.map(([k, t]) => (
                    <option key={k} value={k}>
                      Mes fiches · {t}
                    </option>
                  ))}
                  {LESSONS.filter((l) =>
                    base.some((c) => c.lessonId === l.id),
                  ).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
                <b>{pool.length} cartes</b>
              </div>
              {msg && <p role="status">{msg}</p>}
              {tab === 0 && (
                <>
                  <section className="lrHero">
                    <div>
                      <small>MON OBJECTIF DU JOUR</small>
                      <h2>
                        {due.length
                          ? due.length + " cartes à revoir"
                          : "Prêt pour une séance ?"}
                      </h2>
                      <p>
                        {seen.length} cartes étudiées · {mastered} espacées de
                        21 jours ou plus
                      </p>
                      <div className="lrRow">
                        {[5, 10, 15, 30, 60, 0].map((n) => (
                          <button
                            key={n}
                            aria-pressed={n === mins}
                            onClick={() => M(n)}
                          >
                            {n ? n + " min" : "Libre"}
                          </button>
                        ))}
                      </div>
                      <button
                        className="lrPri"
                        onClick={() =>
                          play(
                            "Cartes",
                            pool,
                            mins ? mins * 2 : pool.length,
                            mins * 60,
                          )
                        }
                      >
                        Commencer ma session <ArrowRight size={17} />
                      </button>
                    </div>
                    <div className="lrRing" style={{ "--p": pct + "%" } as any}>
                      <div>
                        <strong>{pct}%</strong>
                        {daily} / {goal}
                      </div>
                    </div>
                  </section>
                  <div className="lrGrid">
                    {tabs.slice(1).map(([name, desc, Icon, color], i) => (
                      <button
                        style={{ "--tone": color } as any}
                        key={i}
                        onClick={() => nav(i + 1)}
                      >
                        <Icon size={24} />
                        <b>{name}</b>
                        <span>{desc}</span>
                      </button>
                    ))}
                  </div>
                  <div className="lrBox">
                    <h2>Mes priorités</h2>
                    {[...due, ...weak.filter((c) => !due.includes(c))]
                      .slice(0, 4)
                      .map((c) => (
                        <button key={c.id} onClick={() => play("Cartes", [c])}>
                          {c.front} · {subName(c.sub)}
                        </button>
                      ))}
                    {!due.length && !weak.length && (
                      <p>
                        Commence une séance pour personnaliser tes prochaines
                        révisions.
                      </p>
                    )}
                    <label>
                      Objectif quotidien{" "}
                      <select
                        value={goal}
                        onChange={(e) => {
                          db.goal = +e.target.value;
                          save();
                        }}
                      >
                        {[5, 10, 20, 30, 50].map((n) => (
                          <option key={n} value={n}>
                            {n} réponses
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </>
              )}
              {tab === 1 && (
                <>
                  <Capture save={add} subject={subject} />
                  <div className="lrBox">
                    <Mask save={add} />
                  </div>
                </>
              )}
              {tab === 2 && (
                <>
                  <div className="lrBox">
                    <h2>Recall</h2>
                    <p>
                      FSRS programme chaque prochaine révision selon tes
                      réponses. Le rappel est une estimation de mémoire.
                    </p>
                    <div className="lrRow">
                      <select
                        aria-label="Taille de séance"
                        value={count}
                        onChange={(e) => N(+e.target.value)}
                      >
                        {[5, 10, 20, 30, 50].map((n) => (
                          <option value={n} key={n}>
                            {n} cartes max.
                          </option>
                        ))}
                      </select>
                      <label>
                        <input
                          type="checkbox"
                          checked={missOnly}
                          onChange={(e) => O(e.target.checked)}
                        />{" "}
                        Fragiles uniquement ({weak.length})
                      </label>
                    </div>
                    <div className="lrChoices">
                      {[
                        "Cartes",
                        "QCM",
                        "Écrit",
                        "Inversé",
                        "Texte à trous",
                        "Manuscrit",
                        "Schéma",
                        "Match",
                      ].map((m) => (
                        <button
                          key={m}
                          onClick={() => play(m, missOnly ? weak : pool)}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                    <Link to="/flashcards">
                      Créer ou importer des cartes CSV
                    </Link>
                  </div>
                  <div className="lrBox">
                    <h2>Mon paquet</h2>
                    {pool.slice(0, 50).map((c) => (
                      <details key={c.id}>
                        <summary>{c.front}</summary>
                        {c.back}
                        <p>{c.source}</p>
                        {srs[c.id] && (
                          <p>
                            Prochaine révision ·{" "}
                            {new Date(srs[c.id].due).toLocaleString("fr-FR", {
                              timeZone: "Pacific/Tahiti",
                            })}{" "}
                            à Tahiti{" "}
                            {srs[c.id].fsrs
                              ? " · rappel estimé " + recall(srs[c.id]) + " %"
                              : ""}
                          </p>
                        )}
                        <button
                          onClick={() =>
                            play(c.picture ? "Schéma" : "Cartes", [c])
                          }
                        >
                          Réviser
                        </button>
                      </details>
                    ))}
                    {pool.length > 50 && (
                      <p>
                        Aperçu des 50 premières cartes. Choisis un chapitre pour
                        affiner.
                      </p>
                    )}
                  </div>
                </>
              )}
              {tab === 3 && (
                <>
                  <div className="lrGrid">
                    {Object.entries(games).map(([m, desc], i) => (
                      <button
                        key={m}
                        onClick={() => (i >= 10 ? nav(7) : play(m))}
                      >
                        <small>{String(i + 1).padStart(2, "0")}</small>
                        <b>{m}</b>
                        <span>{desc}</span>
                        {db.history.some((h) => h.mode === m) && (
                          <small>
                            Record ·{" "}
                            {Math.max(
                              ...db.history
                                .filter((h) => h.mode === m)
                                .map((h) => h.good),
                            )}
                          </small>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="lrRow">
                    <Link to="/duo">Duel sur cet appareil</Link>
                    <Link to="/recompenses">Badges et niveaux</Link>
                    <Link to="/arcade">Autres jeux</Link>
                  </div>
                </>
              )}
              {tab === 4 && (
                <div className="lrBox">
                  <h2>Contrôle blanc</h2>
                  <p>
                    Évaluation sur 20. La correction apparaît à la fin. Les
                    consignes sur les outils sont déclaratives.
                  </p>
                  <div className="lrChoices">
                    <label>
                      Questions maximum
                      <select
                        value={count}
                        onChange={(e) => N(+e.target.value)}
                      >
                        {[5, 10, 20, 30, 50].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Temps
                      <select
                        value={examTime}
                        onChange={(e) => E(+e.target.value)}
                      >
                        {[5, 10, 20, 30, 60, 90].map((n) => (
                          <option value={n} key={n}>
                            {n} minutes
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Sélection
                      <select value={level} onChange={(e) => D(e.target.value)}>
                        {["Mixte", "Fragile", "Inédit"].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Barème
                      <select
                        value={weight}
                        onChange={(e) => V(e.target.value)}
                      >
                        <option>Uniforme</option>
                        <option>Progressif</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    <input
                      type="checkbox"
                      checked={written}
                      onChange={(e) => W(e.target.checked)}
                    />{" "}
                    Écrit · réponse exacte au lieu du QCM
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={aid}
                      onChange={(e) => A(e.target.checked)}
                    />{" "}
                    Documents autorisés
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={calc}
                      onChange={(e) => K(e.target.checked)}
                    />{" "}
                    Calculatrice autorisée
                  </label>
                  <button
                    className="lrPri"
                    onClick={() => play("Exam", pool, count, examTime * 60)}
                  >
                    Démarrer le contrôle
                  </button>
                  <Link to="/exam">Autres exercices de contrôle</Link>
                </div>
              )}
              {tab === 5 && <Analytics {...{ pool, srs, db }} />}
              {tab === 6 && (
                <Auto
                  {...{ pool, srs, db, save }}
                  go={(cards, m) => play("Cartes", cards, 2 * m, m * 60)}
                />
              )}
              {tab === 7 && (
                <Community params={params} pool={pool} save={add} />
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
