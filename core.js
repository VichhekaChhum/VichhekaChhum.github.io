// Pure helpers shared by the worker and the tests.
export const cleanText = (t) => t.replace(/\s+/g, " ").trim();

/** Split long text at sentence ends so each piece stays short enough for stable speech. */
export function splitText(text, max = 220) {
  const sentences = text.match(/[^។៕៖.!?。！？…]+[។៕៖.!?。！？…]*["'”’»)]*\s*|[។៕៖.!?。！？…]+\s*/g) || [];
  // Keep decimals and abbreviations such as "3.5" together: only break before whitespace or after non-ASCII marks.
  const units = [];
  for (const s of sentences) {
    const prev = units.at(-1);
    if (prev && !/\s$/.test(prev) && /[.!?]$/.test(prev)) units[units.length - 1] = prev + s;
    else units.push(s);
  }
  const out = [];
  const push = (s) => {
    if (out.length && out.at(-1).length + s.length <= max) out[out.length - 1] += s;
    else out.push(s);
  };
  for (let u of units) {
    while (u.length > max) {
      let cut = Math.max(...[" ", ",", "、", "，", ";", "\u200b"].map((c) => u.lastIndexOf(c, max - 1))) + 1;
      if (cut < max / 3) cut = max;
      push(u.slice(0, cut));
      u = u.slice(cut);
    }
    push(u);
  }
  return out.map((s) => s.trim()).filter((s) => /[\p{L}\p{N}]/u.test(s));
}

/** Same behaviour as the official wrapper: multi-character Chinese tokens become single characters. */
export function makeTokenizer(tok) {
  const unk = tok.token_to_id("<unk>");
  return (text) => {
    const { ids, tokens } = tok.encode(text, { add_special_tokens: false });
    return ids.flatMap((id, i) => {
      const t = tokens[i].replaceAll("▁", "");
      return /^[\u4e00-\u9fff]{2,}$/.test(t) ? [...t].map((c) => tok.token_to_id(c) ?? unk) : [id];
    });
  };
}

function uniform(rng) { // mulberry32
  let t = (rng.s = (rng.s + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function gaussian(rng, n) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.sqrt(-2 * Math.log(1 - uniform(rng))) * Math.cos(2 * Math.PI * uniform(rng));
  return out;
}

export function timeSteps(n) {
  return Array.from({ length: n + 1 }, (_, i) => { const t = 1 - i / n; return t + (Math.cos((Math.PI / 2) * t) - 1 + t); });
}
export function timeEmbedding(t) {
  const out = new Float32Array(1024);
  for (let i = 0; i < 512; i++) {
    const a = 1000 * t * Math.exp((-i * Math.log(10000)) / 511);
    out[i] = Math.sin(a); out[512 + i] = Math.cos(a);
  }
  return out;
}

export function encodeWav(chunks, rate) {
  const n = chunks.reduce((s, c) => s + c.length, 0);
  const v = new DataView(new ArrayBuffer(44 + n * 2));
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); str(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, n * 2, true);
  let o = 44;
  for (const c of chunks) for (const x of c) { v.setInt16(o, Math.max(-1, Math.min(1, x)) * 32767, true); o += 2; }
  return new Blob([v], { type: "audio/wav" });
}
