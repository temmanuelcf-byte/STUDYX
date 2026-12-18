import React, { useState, useRef } from "react";
import { V, A, Q, F, wrap, diff, pair, plus } from "./lesson.mjs";
import font from "./kalam.woff2?url";
const ink = "#201734",
  purple = "#8041eb",
  mint = "#08885f",
  orange = "#d45808";
export const tools = [
  "Stylo",
  "Surligneur",
  "Gomme",
  "Sélection",
  "Règle",
  "Déplacer",
];
export const colors = ["#8041eb", "#08885f", "#d45808", "#c13860", "#211732"];
const X = (x) => 170 + 55 * x,
  Y = (y) => 402 - 46 * y;
const path = (pts) =>
  pts.map(([x, y], i) => (i ? "L" : "M") + x + " " + y).join(" ");
function Text({
  str,
  y,
  size = 26,
  x = 410,
  width = 47,
  fill = ink,
  lines = 6,
}) {
  const rows = wrap(str, width);
  return (
    <text x={x} y={y} fontSize={size} fill={fill} textAnchor="middle">
      {rows.slice(0, lines).map((s, i) => (
        <tspan key={i} x={x} dy={i ? size * 1.35 : 0}>
          {s}
          {i === lines - 1 && rows.length > lines ? "…" : ""}
        </tspan>
      ))}
    </text>
  );
}
function Vector({ pts, step, onPoint, checked }) {
  const [x, y, u, v] = pts,
    [a, b] = diff(pts),
    show = step === 2 || checked;
  return (
    <>
      <g stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round">
        <path d="M142 402H691l-10 -6m10 6l-10 6 M170 409V103l-6 10m6 -10l6 10" />
      </g>
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} fontSize="16" fill="#665879" textAnchor="middle">
          <text x={X(i)} y="425">
            {i}
          </text>
          {i > 0 && i < 7 && (
            <text x="151" y={Y(i) + 5}>
              {i}
            </text>
          )}
        </g>
      ))}
      {step >= 1 && (
        <path
          className="pfTrace"
          key={step}
          d={"M" + X(x) + " " + Y(y) + " L" + X(u) + " " + Y(v)}
          stroke={purple}
          strokeWidth="5"
          markerEnd="url(#pfArrow)"
          pathLength="1"
          fill="none"
        />
      )}
      {show && (
        <g fontSize="30" textAnchor="middle">
          <path
            d={"M" + X(x) + " " + Y(y) + " H" + X(u)}
            stroke={mint}
            strokeWidth="3"
            strokeDasharray="9 7"
          />
          <path
            d={"M" + X(u) + " " + Y(y) + " V" + Y(v)}
            stroke={orange}
            strokeWidth="3"
            strokeDasharray="9 7"
          />
          <text
            x={(X(x) + X(u)) / 2}
            y={Y(y) + (y === 0 ? -14 : 32)}
            fill={mint}
          >
            {plus(a)}
          </text>
          <text
            x={X(u) + (a < 0 ? -32 : 32)}
            y={(Y(y) + Y(v)) / 2 + 9}
            fill={orange}
          >
            {plus(b)}
          </text>
        </g>
      )}
      {[
        [x, y],
        [u, v],
      ].map(([i, j], k) => (
        <g key={k} transform={"translate(" + X(i) + " " + Y(j) + ")"}>
          <text
            fontSize="24"
            x={k ? 18 : -12}
            y={-13}
            textAnchor={k ? "start" : "end"}
          >
            {k ? "B" : "A"} {pair([i, j])}
          </text>
          <circle r="9" stroke={ink} strokeWidth="2.5" fill="#60e1bc" />
          <circle
            r="22"
            fill="transparent"
            style={{ cursor: step < 3 ? "grab" : "auto" }}
            onPointerDown={(e) => onPoint(e, k)}
          />
        </g>
      ))}
      {show ? (
        <g>
          <g fontSize="36" textAnchor="middle">
            <text x="170" y="506">
              AB
            </text>
            <text x="360" y="506" textLength="280" lengthAdjust="spacingAndGlyphs">
              = ({u} − {x} ; {v} − {y}) =
            </text>
            <text x="610" y="506">
              <tspan fill={mint}>({a} ; </tspan>
              <tspan fill={orange}>{b})</tspan>
            </text>
          </g>
          <path
            d="M150 465h40l-8 -5m8 5l-8 5"
            stroke={ink}
            strokeWidth="2.7"
            fill="none"
          />
          <path
            transform="translate(27 0)" d="M518 457Q579 451 642 456Q658 456 655 504Q654 519 638 519L530 520Q507 520 509 486Q508 458 518 457"
            stroke="#38bc90"
            fill="none"
            strokeWidth="3.5"
          />
          <Text str="Arrivée − départ" y={565} size={26} fill="#78608c" />
        </g>
      ) : (
        <Text
          str={
            step === 0
              ? "Place A et B sur le repère."
              : step === 1
                ? "La flèche indique le sens du trajet."
                : "À toi de calculer les coordonnées de AB."
          }
          y={510}
          size={29}
        />
      )}
    </>
  );
}
function Science({ id, step, lesson }) {
  if (id === A)
    return (
      <g transform="translate(410 294)">
        {[82, 144].map((r) => (
          <circle key={r} r={r} stroke="#b09ce1" strokeWidth="2" fill="none" />
        ))}
        {Array.from({ length: 12 }, (_, i) => {
          const a = i * 2.4,
            r = Math.sqrt(i) * 13;
          return (
            <circle
              key={i}
              cx={Math.cos(a) * r}
              cy={Math.sin(a) * r}
              r="14"
              fill={i % 2 ? "#8a67eb" : "#f39055"}
              stroke="white"
            />
          );
        })}
        {step >= 1 &&
          [0, Math.PI, 0.55, 2.1, 3.7, 5.25].map((a, i) => (
            <circle
              key={i}
              cx={Math.cos(a) * (i < 2 ? 82 : 144)}
              cy={Math.sin(a) * (i < 2 ? 82 : 144)}
              r="9"
              fill={mint}
            />
          ))}
        <Text str="6 protons · 6 neutrons · 6 électrons" x={0} y={205} />
        {step === 2 && (
          <Text str={lesson.formula} x={0} y={254} fill={purple} />
        )}
      </g>
    );
  if (id === F)
    return (
      <g>
        <path
          d="M130 415H690M230 458V110"
          fill="none"
          stroke={ink}
          strokeWidth="2"
        />
        <path
          d="M160 430L594 120"
          stroke={purple}
          strokeWidth="5"
          pathLength="1"
          className="pfTrace"
        />
        <circle cx="230" cy="380" r="7" fill={mint} />
        <text x="112" y="375" fontSize="25">
          (0 ; 1)
        </text>
        {step > 0 && (
          <>
            <path
              d="M230 380H426V240"
              strokeDasharray="8 5"
              stroke={mint}
              strokeWidth="3"
              fill="none"
            />
            <circle cx="426" cy="240" r="8" fill={orange} />
            <text x="443" y="272" fontSize="25">
              (2 ; 5)
            </text>
          </>
        )}
        <Text
          str={step === 2 ? lesson.formula : "f(x) = 2x + 1"}
          y={533}
          size={42}
        />
      </g>
    );
  if (id === Q)
    return (
      <>
        {["3x + 4 = 19", "3x = 19 − 4 = 15", "x = 15 ÷ 3 = 5"]
          .slice(0, step + 1)
          .map((s, i) => (
            <Text
              key={i}
              str={s}
              size={42}
              y={178 + 118 * i}
              fill={i === step ? purple : ink}
            />
          ))}
        {step === 2 && <Text str={lesson.formula} y={538} fill={mint} />}
      </>
    );
  return (
    <>
      <Text str={lesson.names[step]} y={173} fill={purple} size={27} />
      <Text str={lesson.body[step]} y={235} width={49} size={26} lines={10} />
    </>
  );
}
export function Board({
  svg,
  lesson,
  id,
  step,
  pts,
  setPts,
  strokes,
  commit,
  tool,
  color,
  q,
  checked,
  view,
  setView,
  rate,
}) {
  const pointer = useRef<any>(null),
    [preview, P] = useState<any>(null);
  const coord = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current.getScreenCTM().inverse(),
    );
    return [Math.round(p.x), Math.round(p.y)];
  };
  function begin(e, k = -1) {
    if (pointer.current || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    svg.current.setPointerCapture(e.pointerId);
    const p = coord(e);
    const nearby = strokes
      .map((s) =>
        s.points.some((a) => Math.hypot(p[0] - a[0], p[1] - a[1]) < 17),
      )
      .lastIndexOf(true);
    pointer.current = {
      k: k >= 0 && step < 3 ? k : -1,
      id: e.pointerId,
      p,
      points: [p],
      nearby,
      hidden: new Set(),
      view,
      origin: [e.clientX, e.clientY],
    };
    if (tool === 2 && k < 0) move(e);
  }
  function move(e) {
    const d = pointer.current;
    if (!d || d.id !== e.pointerId) return;
    const p = coord(e),
      dx = p[0] - d.p[0],
      dy = p[1] - d.p[1];
    if (d.k >= 0) {
      const a = [...pts];
      a[2 * d.k] = Math.max(0, Math.min(8, Math.round((p[0] - 170) / 55)));
      a[2 * d.k + 1] = Math.max(0, Math.min(6, Math.round((402 - p[1]) / 46)));
      if (a[0] !== a[2] || a[1] !== a[3]) setPts(a);
      return;
    }
    if (tool === 5) {
      const r = svg.current.getScreenCTM().a;
      setView({
        ...view,
        x: d.view.x - (e.clientX - d.origin[0]) / r,
        y: d.view.y - (e.clientY - d.origin[1]) / r,
      });
      return;
    }
    if (tool === 2) {
      strokes.forEach((s, i) => {
        if (s.points.some((a) => Math.hypot(a[0] - p[0], a[1] - p[1]) < 17))
          d.hidden.add(i);
      });
      d.result = strokes.filter((_, i) => !d.hidden.has(i));
    } else if (tool === 3)
      d.result = strokes.map((s, i) =>
        i === d.nearby
          ? { ...s, points: s.points.map(([x, y]) => [x + dx, y + dy]) }
          : s,
      );
    else {
      if (tool === 4)
        d.points = Array.from({ length: 101 }, (_, i) => [
          Math.round(d.p[0] + (dx * i) / 100),
          Math.round(d.p[1] + (dy * i) / 100),
        ]);
      else d.points.push(p);
      d.result = [
        ...strokes,
        {
          points: d.points,
          color,
          width: tool === 1 ? 20 : 3.4,
          opacity: tool === 1 ? 0.32 : 1,
        },
      ];
    }
    P(d.result);
  }
  function end(e) {
    const d = pointer.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.result && d.k < 0 && tool !== 5) move(e);
    if (d.result) commit(d.result);
    pointer.current = null;
    P(null);
  }
  const w = 820 / view.z,
    h = 610 / view.z;
  return (
    <svg
      ref={svg}
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Tableau interactif"
      viewBox={[view.x - w / 2, view.y - h / 2, w, h].join(" ")}
      style={{
        touchAction: "none",
        cursor: tool === 5 ? "grab" : "crosshair",
        fontFamily: "Kalam, sans-serif",
        animationDuration: 1 / rate + "s",
      }}
      onPointerDown={(e) => begin(e)}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      fill={ink}
    >
      <defs>
        <pattern
          id="pfGrid"
          width="27.5"
          height="23"
          x="170"
          y="402"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 23V0H27.5"
            stroke="#e9e3f6"
            strokeWidth="1.1"
            fill="none"
          />
          <circle cx="0" cy="0" r="1.6" fill="#c6b7e5" />
        </pattern>
        <marker
          id="pfArrow"
          viewBox="0 0 12 12"
          refX="10"
          refY="6"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path
            d="M2 1L10 6 2 11"
            stroke={purple}
            strokeWidth="1.9"
            fill="none"
          />
        </marker>
      </defs>
      <rect
        x="-50000"
        y="-50000"
        width="100000"
        height="100000"
        fill="#fffefe"
      />
      <rect
        x="-50000"
        y="-50000"
        width="100000"
        height="100000"
        fill="url(#pfGrid)"
      />
      <Text
        str={step === 3 ? "À toi de jouer" : lesson.title}
        size={lesson.title.length > 33 ? 26 : 42}
        width={48}
        y={57}
        lines={2}
      />
      <path
        d="M166 90Q405 77 655 86"
        stroke={purple}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {id === V ? (
        <Vector
          pts={step === 3 ? q.p : pts}
          step={step}
          checked={checked}
          onPoint={begin}
        />
      ) : step === 3 ? (
        <>
          <Text str={q.prompt} y={162} width={46} lines={8} />
          {checked && (
            <Text str={q.answer} y={491} fill={mint} size={32} lines={3} />
          )}
        </>
      ) : (
        <Science id={id} step={step} lesson={lesson} />
      )}
      <g pointerEvents="none">
        {(preview || strokes).map((s, i) => (
          <path
            key={i}
            d={path(s.points)}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            stroke={s.color}
            strokeWidth={s.width}
            opacity={s.opacity}
          />
        ))}
      </g>
    </svg>
  );
}
export async function exportBoard(el, title, pdf) {
  const copy = el.cloneNode(true);
  copy.setAttribute("width", "1640");
  copy.setAttribute("height", "1220");
  const buffer = await (await fetch(font)).arrayBuffer();
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent =
    "@font-face{font-family:Kalam;src:url(data:font/woff2;base64," +
    btoa(String.fromCharCode(...new Uint8Array(buffer))) +
    ') format("woff2")}';
  copy.prepend(style);
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(copy)], {
      type: "image/svg+xml;charset=utf-8",
    }),
  );
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1640;
    canvas.height = 1220;
    canvas.getContext("2d").drawImage(img, 0, 0);
    const png = canvas.toDataURL("image/png"),
      a = document.createElement("a");
    if (pdf) {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.create();
      const page = doc.addPage([820, 610]);
      page.drawImage(await doc.embedPng(png), {
        x: 0,
        y: 0,
        width: 820,
        height: 610,
      });
      a.href = URL.createObjectURL(
        new Blob([new Uint8Array(await doc.save())], {
          type: "application/pdf",
        }),
      );
    } else a.href = png;
    a.download = title + (pdf ? ".pdf" : ".png");
    a.click();
    if (pdf) setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } finally {
    URL.revokeObjectURL(url);
  }
}
