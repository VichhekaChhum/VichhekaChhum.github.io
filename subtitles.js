// Subtitles from the text and the finished audio. The model gives no word times, so each part of the
// speech is lined up by how long its phrases should take, preferring real pauses in the sound.
const MAX = 42; // letters in one subtitle, not counting Khmer vowel signs and subscripts

const letters = (s) => s.replace(/\u17d2.|[\p{M}\u200b]/gu, "").length;

/** Rough speaking time of a text, in units of one Latin letter. */
function weight(s) {
  let w = 0;
  for (const c of s.replace(/\u17d2(.)/gu, "\u17d2")) {
    if (/\p{N}/u.test(c)) w += 5; // a digit is read as a word
    else if (/[\u1780-\u17b3]/.test(c)) w += 1.7;
    else if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(c)) w += 3.5;
    else if (/\p{L}/u.test(c)) w += 1;
    else if (c === "\u17d2") w += 0.5;
    else if (c === "ៗ") w += 3;
  }
  return Math.max(w, 1);
}

/** Cut a text into subtitle-sized phrases: at sentence ends, then commas, spaces, and words. */
export function phrases(text) {
  const out = [];
  const divide = (s) => {
    s = s.trim();
    if (!s) return;
    if (letters(s) <= MAX) return void out.push(s);
    const cuts = [];
    for (const m of s.matchAll(/[,;:៖、，]\s*|\s+/g)) cuts.push([m.index + m[0].length, m[0].trim() ? 0 : 6]);
    const pick = () => {
      const total = letters(s), aim = total / Math.ceil(total / MAX);
      let best = null;
      for (const [at, cost] of cuts) {
        const a = letters(s.slice(0, at)), off = Math.abs(a - aim) + cost;
        if (Math.min(a, total - a) >= 8 && (!best || off < best.off)) best = { at, off };
      }
      return best?.at;
    };
    let at = pick();
    if (!at) { // Khmer, Thai, Chinese and others write words without spaces
      for (const w of new Intl.Segmenter(/[\u1780-\u17ff]/.test(s) ? "km" : undefined, { granularity: "word" }).segment(s))
        if (w.index && w.isWordLike) cuts.push([w.index, 0]);
      at = pick();
    }
    if (!at) return void out.push(s);
    divide(s.slice(0, at)); divide(s.slice(at));
  };
  for (const s of text.match(/[^។៕.!?。！？…]+(?:[។៕.!?。！？…]+["'”’»)]*(?:\s+|$|(?<=[^\x00-\x7f]))|[.!?]+|$)/g) || [text]) {
    // "3.14" matches in two pieces: join them again.
    if (out.length && /\d\.$/.test(out.at(-1)) && /^\d/.test(s)) { const p = out.pop(); divide(p + s); } else divide(s);
  }
  return out;
}

/** Silent stretches of at least 70 ms, in seconds, plus where speech starts and ends. */
function pauses(x, rate) {
  const hop = Math.round(rate / 100), n = Math.floor(x.length / hop), level = new Float32Array(n);
  for (let i = 0; i < n; i++) { let e = 0; for (let j = i * hop; j < (i + 1) * hop; j++) e += x[j] * x[j]; level[i] = Math.sqrt(e / hop); }
  const loud = Float32Array.from(level).sort()[Math.floor(n * 0.9)] || 0, quiet = loud * 0.08;
  let a = 0, b = n;
  while (a < n && level[a] <= quiet) a++;
  while (b > a && level[b - 1] <= quiet) b--;
  if (a >= b) return { a: 0, b: x.length / rate, gaps: [] };
  const gaps = [];
  for (let i = a, from = -1; i <= b; i++) {
    if (i < b && level[i] <= quiet) { if (from < 0) from = i; }
    else { if (from >= 0 && i - from >= 7) gaps.push([from / 100, i / 100]); from = -1; }
  }
  return { a: a / 100, b: b / 100, gaps };
}

/** Times for the phrases of one part. `pace` (seconds per unit) is given only when the part was cut short. */
export function align(list, x, rate, pace) {
  const { a, b, gaps } = pauses(x, rate);
  const w = list.map((s) => weight(s) + 3), end = /[។៕.!?。！？…,;:៖、，]["'”’»)]*$/;
  if (pace) { // keep only what was spoken
    let t = 0, k = 0;
    while (k < list.length && t < b - a) t += w[k++] * pace;
    list = list.slice(0, k); w.length = k;
  }
  const N = list.length;
  if (!N) return [];
  // Candidate cuts: every pause, and a 0.1 s grid for phrases that run together.
  const cand = [...gaps.map(([s, e]) => ({ s, e, len: e - s }))];
  for (let t = a + 0.1; t < b; t += 0.1) if (!gaps.some(([s, e]) => t >= s && t <= e)) cand.push({ s: t, e: t, len: 0 });
  cand.sort((p, q) => p.s - q.s);
  const first = { s: a, e: a }, last = { s: b, e: b };
  const silent = gaps.reduce((s, [p, q]) => s + q - p, 0), speed = pace || (b - a - silent) / w.reduce((s, v) => s + v, 0);
  // silence[i]: total pause time before candidate i, so inner pauses do not count as speaking.
  const before = (t) => gaps.reduce((s, [p, q]) => s + Math.max(0, Math.min(q, t) - p), 0);
  const all = [first, ...cand, last].map((c) => ({ ...c, spoken: c.s - before(c.s), next: c.e - before(c.e) }));
  const cut = (i, c) => (end.test(list[i]) ? (c.len ? -3 * Math.min(c.len, 0.5) : 4) : c.len ? 0.3 - Math.min(c.len, 0.2) : 0.4);
  const fit = (i, from, to) => { const want = w[i] * speed, d = to.spoken - from.next - want; return (d * d) / (0.12 * want + 0.1); };
  const M = all.length;
  let cost = new Float64Array(M).fill(Infinity); cost[0] = 0;
  const back = [];
  for (let i = 0; i < N; i++) {
    const next = new Float64Array(M).fill(Infinity), from = new Int32Array(M).fill(-1), final = i === N - 1;
    for (let j = final ? M - 1 : 1; j < (final ? M : M - 1); j++)
      for (let k = 0; k < j; k++) {
        if (cost[k] === Infinity) continue;
        const c = cost[k] + fit(i, all[k], all[j]) + (final ? 0 : cut(i, all[j]));
        if (c < next[j]) { next[j] = c; from[j] = k; }
      }
    cost = next; back.push(from);
  }
  const cues = [];
  for (let i = N - 1, j = M - 1; i >= 0; i--) {
    const k = back[i][j];
    if (k < 0) return [{ text: list.join(" "), start: a, end: b }]; // more phrases than places to cut
    cues.unshift({ text: list[i], start: all[k].e, end: all[j].s });
    j = k;
  }
  return cues;
}

/** parts: [{ text, start, end, cut }] with sample positions; samples: the whole recording. */
export function makeCues(parts, samples, rate) {
  const cues = [];
  let spoken = 0, units = 0;
  for (const p of parts) {
    const list = phrases(p.text), pace = p.cut ? (units ? spoken / units : 1 / 15) : 0;
    const got = align(list, samples.subarray(p.start, p.end), rate, pace);
    for (const c of got) cues.push({ text: c.text, start: c.start + p.start / rate, end: c.end + p.start / rate });
    if (!p.cut && got.length) { spoken += got.at(-1).end - got[0].start; units += weight(p.text); }
  }
  // Leave each subtitle up a little longer, but never over the next one.
  cues.forEach((c, i) => {
    c.start = Math.max(0, i ? Math.max(cues[i - 1].end, c.start - 0.05) : c.start - 0.05);
    c.end = Math.min(c.end + 0.25, cues[i + 1]?.start ?? samples.length / rate);
  });
  return cues.filter((c) => c.end > c.start);
}

const stamp = (t) => {
  const ms = Math.round(t * 1000), p = (n, l = 2) => String(n).padStart(l, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
export const toSrt = (cues) => cues.map((c, i) => `${i + 1}\r\n${stamp(c.start)} --> ${stamp(c.end)}\r\n${c.text}\r\n`).join("\r\n");
