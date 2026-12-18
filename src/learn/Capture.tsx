import React, { useState } from "react";
import { extract } from "./engine.mjs";
import { store } from "../legacy/core/store.js";
import { LESSONS } from "../legacy/data/index.js";
async function slides(file) {
  const { unzipSync, strFromU8 } = await import("fflate");
  let bytes = 0;
  const zip = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (f) => {
      if (!/^ppt\/slides\/slide\d+\.xml$/.test(f.name)) return false;
      bytes += f.originalSize;
      if (bytes > 12000000) throw Error("Diaporama trop volumineux");
      return true;
    },
  });
  return Object.keys(zip)
    .sort((a, b) => a.localeCompare(b, "fr", { numeric: true }))
    .map((k) => {
      const xml = new DOMParser().parseFromString(
        strFromU8(zip[k]),
        "application/xml",
      );
      return [...xml.getElementsByTagNameNS("*", "p")]
        .map((e) => e.textContent)
        .join("\n");
    })
    .join("\n");
}
export default function Capture({ save, subject }) {
  const [title, T] = useState(""),
    [source, S] = useState(""),
    [rows, R] = useState<any[]>([]),
    [busy, B] = useState(false),
    [msg, M] = useState(""),
    [view, V] = useState("Fiche");
  const [sourceSubject, sourceFor] = useState("");
  const docs = store.state.ai?.documents || [];
  async function read(file) {
    if (!file) return;
    B(true);
    M("Lecture en cours…");
    try {
      if (file.size > 15 * 1024 * 1024)
        throw Error("Maximum 15 Mo par fichier.");
      let s = "";
      if (/\.pptx$/i.test(file.name)) s = await slides(file);
      else if (/\.(png|jpe?g|webp)$/i.test(file.name)) {
        const { prepareScan, recognizeScan } =
          await import("../modules/scan-service");
        const img = await prepareScan(file, 0, true);
        s = (
          await recognizeScan(
            img,
            "fra",
            M,
            () => true,
            () => {},
          )
        ).text;
      } else {
        const { importFile, documentText } =
          await import("../legacy/ai/documents.js");
        try {
          const res: any = await importFile(file, {
            ocr: true,
            subject: subject || null,
            onProgress: (_, t?) => M(String(t || "Lecture…")),
          });
          s = documentText(res.doc, 60000);
        } catch (error) {
          if (!file.name.toLowerCase().endsWith(".pdf")) throw error;
          const { openPdf } = await import("../library/pdf");
          const { recognizeScan } = await import("../modules/scan-service");
          const doc = await openPdf(file);
          try {
            if (doc.numPages > 12)
              throw Error(
                "Pour un PDF scanné, importe au maximum 12 pages par envoi.",
              );
            for (let i = 1; i <= doc.numPages; i++) {
              const page = await doc.getPage(i),
                size = page.getViewport({ scale: 1 }),
                viewport = page.getViewport({
                  scale: 1800 / Math.max(size.width, size.height),
                });
              const canvas = document.createElement("canvas");
              canvas.width = viewport.width;
              canvas.height = viewport.height;
              await page.render({ canvas, viewport }).promise;
              const img = await new Promise<Blob>((ok, no) =>
                canvas.toBlob((b) => (b ? ok(b) : no(Error("Page illisible")))),
              );
              s +=
                (
                  await recognizeScan(
                    img,
                    "fra",
                    (t) => M("Page " + i + " / " + doc.numPages + " · " + t),
                    () => true,
                    () => {},
                  )
                ).text + "\n";
            }
          } finally {
            await doc.destroy();
          }
        }
      }
      if (!s.trim())
        throw Error(
          "Aucun texte détecté. Essaie une photo nette ou colle le texte.",
        );
      sourceFor("");
      T(file.name.replace(/\.[^.]+$/, ""));
      S(s.slice(0, 60000));
      R([]);
      M("Vérifie le texte avant de créer les cartes.");
    } catch (e) {
      M(e.message || "Lecture impossible.");
    } finally {
      B(false);
    }
  }
  const valid = rows.filter((r) => r.front.trim() && r.back.trim());
  const dates = valid
    .filter((r) => /\b\d{3,4}\b/.test(r.source))
    .sort(
      (a, b) =>
        Number(a.source.match(/\b\d{3,4}\b/)[0]) -
        Number(b.source.match(/\b\d{3,4}\b/)[0]),
    );
  return (
    <div className="lrBox">
      <h2>Du cours aux cartes</h2>
      <p>
        Photo, PDF Goodnotes, Word, PowerPoint ou texte. Les PDF et documents
        importés restent aussi dans Documents. Le moteur OCR peut nécessiter un
        premier téléchargement.
      </p>
      <div className="lrRow">
        <label className="lrBtn">
          Importer un fichier
          <input
            hidden
            disabled={busy}
            type="file"
            accept=".pptx,.docx,.pdf,.txt,.md,.png,.jpg,.jpeg,.webp"
            onChange={(e) => {
              read(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <select
          value=""
          aria-label="Source existante"
          onChange={(e) => {
            const d = docs.find((d) => d.id === e.target.value),
              l = LESSONS.find((l) => l.id === e.target.value);
            if (!d && !l) return;
            sourceFor(l?.sub || d?.subject || "");
            T(d?.title || l?.title || "Mon cours");
            S(
              d
                ? d.chunks
                    .map((c) => c.text)
                    .join("\n")
                    .slice(0, 60000)
                : [
                    l.intro,
                    ...l.notions.map((n) =>
                      [
                        n.t || n.name || n.title || n.term,
                        n.d || n.def || n.definition || n.text,
                      ]
                        .filter(Boolean)
                        .join(" : "),
                    ),
                  ].join("\n"),
            );
            R([]);
          }}
        >
          <option value="">Choisir un cours ou un document</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
          {LESSONS.filter((l) => !subject || subject === l.sub).map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
      </div>
      <input
        aria-label="Titre"
        placeholder="Titre de la fiche"
        value={title}
        onChange={(e) => T(e.target.value)}
      />
      <textarea
        rows={6}
        maxLength={60000}
        aria-label="Cours"
        placeholder={
          "Colle ton cours ici. Exemple\nAtome : ensemble formé par un noyau et des électrons."
        }
        value={source}
        onChange={(e) => {
          S(e.target.value);
          R([]);
        }}
      />
      <div className="lrRow">
        <button
          className="lrPri"
          disabled={busy || !source.trim()}
          onClick={() => {
            const a = extract(source);
            R(a);
            M(
              a.length
                ? "Propositions extraites du texte, à vérifier."
                : "Ajoute une définition sous la forme « terme : définition ».",
            );
          }}
        >
          Extraire les notions
        </button>
        <button
          onClick={() => R([...rows, { front: "", back: "", source: "" }])}
        >
          + Carte
        </button>
      </div>
      <p role="status">{msg}</p>
      {!!rows.length && (
        <>
          <div className="lrRow">
            {["Fiche", "Carte mentale", "Frise", "Formules", "Glossaire"].map(
              (x) => (
                <button aria-pressed={x === view} key={x} onClick={() => V(x)}>
                  {x}
                </button>
              ),
            )}
          </div>
          {view === "Fiche" ? (
            rows.map((r, i) => (
              <div className="lrEdit" key={i}>
                {["front", "back"].map((k, j) => (
                  <textarea
                    key={k}
                    rows={2}
                    placeholder={j ? "Réponse" : "Question"}
                    aria-label={(j ? "Réponse " : "Question ") + (i + 1)}
                    value={r[k]}
                    onChange={(e) =>
                      R(
                        rows.map((x, n) =>
                          n === i ? { ...x, [k]: e.target.value } : x,
                        ),
                      )
                    }
                  />
                ))}
                <button
                  aria-label="Retirer cette carte"
                  onClick={() => R(rows.filter((_, n) => n !== i))}
                >
                  ×
                </button>
                <details>
                  <summary>Extrait original</summary>
                  {r.source || "Ajout manuel"}
                </details>
              </div>
            ))
          ) : (
            <div className={view === "Carte mentale" ? "lrMap" : ""}>
              <h3>{title || "Mon cours"}</h3>
              {(view === "Frise"
                ? dates
                : view === "Formules"
                  ? valid.filter((r) => /[=±√²×÷]/.test(r.source))
                  : view === "Glossaire"
                    ? [...valid].sort((a, b) =>
                        a.front.localeCompare(b.front, "fr"),
                      )
                    : valid
              ).map((r, i) => (
                <details key={i}>
                  <summary>{r.front}</summary>
                  {r.back}
                </details>
              ))}
              <p className="lrEmpty">Aucune notion correspondante.</p>
            </div>
          )}
          <button
            className="lrPri"
            disabled={!valid.length}
            onClick={() =>
              save(title || "Ma fiche", valid, false, sourceSubject)
            }
          >
            Enregistrer et réviser · {valid.length}
          </button>
        </>
      )}
    </div>
  );
}
