// Each template is a sequence of strokes on a 10 by 10 grid.
const shapes = [
  ["3080919629200330", "50709198792906123050", "507091985919011050"],
  ["059099", "039099", "058089"],
  ["02206092860999", "02207093860999", "0220609275096899"],
  ["00904484976919", "0080925485975919"],
  ["200699 8089", "900699 9099", "300694 8089", "300696 7079"],
  ["9020054585977919", "90000464967919"],
  ["8006096996541406", "802005297996641506", "901005196995641406"],
  ["009029", "009039 1575", "019139"],
  ["509364169969049350", "509263069958049250", "501204699855129050"],
  ["95060330709389", "9455040130928929", "940504108099", "9003459489"],
];
function sample(strokes) {
  const points = strokes.flat(),
    xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const x = Math.min(...xs),
    y = Math.min(...ys),
    w = Math.max(...xs) - x,
    h = Math.max(...ys) - y;
  const out = [];
  for (const s of strokes)
    for (let i = 1; i < s.length; i++) {
      const [a, b] = s[i - 1],
        dx = s[i][0] - a,
        dy = s[i][1] - b;
      const n = Math.ceil(Math.hypot(dx / (w || 1), dy / (h || 1)) * 16);
      for (let j = 0; j < n; j++)
        out.push([
          (a + (j * dx) / n - x) / (w || 1),
          (b + (j * dy) / n - y) / (h || 1),
        ]);
    }
  return { out, w, h };
}
const models = shapes.flatMap((list, d) =>
  list.map((t) => [
    String(d),
    sample(t.split(" ").map((s) => s.match(/../g).map((p) => [+p[0], +p[1]])))
      .out,
  ]),
);
const distance = (a, b) =>
  a.reduce(
    (r, [x, y]) =>
      r + b.reduce((m, [u, v]) => Math.min(m, (x - u) ** 2 + (y - v) ** 2), 2),
    0,
  ) / a.length;
export function digit(strokes) {
  const { out, w, h } = sample(strokes);
  if (!out.length || Math.max(w, h) < 7) return "";
  if (h < w * 0.21) return "-";
  if (w < h * 0.24) return "1";
  let score = 0.07,
    result = "?";
  for (const [d, m] of models) {
    const v = distance(out, m) + distance(m, out);
    if (v < score) {
      score = v;
      result = d;
    }
  }
  return result;
}
