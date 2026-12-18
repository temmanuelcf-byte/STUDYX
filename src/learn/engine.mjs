import { fsrs, createEmptyCard } from "ts-fsrs";
const scheduler = fsrs({ enable_fuzz: false });
export const day = 86400000;
export function schedule(previous, grade, now = Date.now()) {
  const { card } = scheduler.next(
    previous?.fsrs || createEmptyCard(new Date(now)),
    new Date(now),
    grade,
  );
  return {
    fsrs: card,
    due: +card.due,
    last: now,
    reps: card.reps,
    lapses: card.lapses,
    interval: card.scheduled_days,
    ease: 2.5,
  };
}
export function recall(record, time = Date.now()) {
  if (!record?.fsrs) return null;
  return Math.round(
    100 * scheduler.retrievability(record.fsrs, new Date(time)),
  );
}
export function shuffle(items, seed = Math.random() * 2147483646) {
  const a = items.slice();
  let n = (Math.floor(seed) % 2147483646) + 1;
  for (let i = a.length - 1; i > 0; i--) {
    n = (n * 16807) % 2147483647;
    const j = Math.floor((n / 2147483647) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function extract(text) {
  const seen = new Set(),
    rows = [];
  for (const raw of text.split(/\n+|(?<=[.!?])\s+(?=[A-ZÀ-Ü])/)) {
    const s = raw.trim().replace(/^[-•#* ]+/, "");
    if (s.length < 5 || s.length > 650 || seen.has(s)) continue;
    seen.add(s);
    const pair = s.match(
      /^(.{1,100}?)(?:\s*[:\t]\s*|\s+(?:est|sont|désigne|signifie|=|→|—)\s+)(.{1,})$/i,
    );
    const word = s
      .match(/[\p{L}]{5,}|\d+(?:[.,]\d+)?/gu)
      ?.sort((a, b) => b.length - a.length)[0];
    if (pair) rows.push({ front: pair[1], back: pair[2], source: s });
    else if (word && s !== word)
      rows.push({ front: s.replace(word, "_____"), back: word, source: s });
    if (rows.length >= 50) break;
  }
  return rows;
}
export function questions(pool, n, history, mode, seed) {
  const priority = (c) =>
    !history[c.id] ? 1 : history[c.id].due <= Date.now() ? 0 : 2;
  const order = shuffle(pool, seed);
  if (!seed) order.sort((a, b) => priority(a) - priority(b));
  return order.slice(0, n).map((c, i) => {
    const candidates = pool.filter(
      (x) =>
        x.id !== c.id &&
        x.sub === c.sub &&
        x.front !== c.front &&
        x.back !== c.back,
    );
    const others = shuffle(candidates, seed ? seed + i : undefined).sort(
      (a, b) =>
        Number(b.lessonId === c.lessonId) - Number(a.lessonId === c.lessonId),
    );
    const reverse =
        mode === "Inversé" ||
        (mode === "Texte à trous" && !c.front.includes("_____")),
      answer = reverse ? c.front : c.back;
    const prompt = reverse ? c.back : c.front;
    const choices = shuffle(
      [
        answer,
        ...Array.from(
          new Set(others.map((x) => (reverse ? x.front : x.back))),
        ).slice(0, 3),
      ],
      seed ? seed + i : undefined,
    );
    return { c, prompt, answer, choices };
  });
}
export function plan(start, end, busy, budget, items) {
  const sessions = [];
  let t = start;
  for (const item of items) {
    const length = Math.min(15, budget);
    if (length < 5) break;
    while (t + length <= end) {
      const conflict = busy.find(([a, b]) => t < b && t + length > a);
      if (!conflict) break;
      t = conflict[1];
    }
    if (t + length > end) break;
    sessions.push({ ...item, t, length });
    budget -= length;
    t += length + 5;
  }
  return sessions;
}
