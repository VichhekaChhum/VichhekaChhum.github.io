import * as ort from "./vendor/ort.webgpu.min.mjs";
import { Tokenizer } from "./vendor/tokenizers.min.mjs";
import { MODEL_BASE, WASM_PACKED } from "./config.js";
import { splitText, cleanText, makeTokenizer, gaussian, timeSteps, timeEmbedding } from "./core.js";

ort.env.wasm.wasmPaths = new URL("./vendor/", import.meta.url).href;
ort.env.wasm.numThreads = 1;

/** The public build ships the 28 MB runtime gzipped, because some free hosts refuse files over 25 MiB. */
async function unpackRuntime() {
  if (!WASM_PACKED || ort.env.wasm.wasmBinary) return;
  const r = await fetch(new URL("./vendor/ort-wasm.bin", import.meta.url));
  if (!r.ok) throw new Error(`ort-wasm.bin: HTTP ${r.status}`);
  ort.env.wasm.wasmBinary = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
ort.env.webgpu.powerPreference = "high-performance";
ort.env.logLevel = "error";

const AUDIO_START = 101, REF_START = 103, REF_END = 104;
const H = 2048, MAX_POS = 4096, PATCH = 2560; // 2560 samples at 16 kHz = one 160 ms patch

let M = null;            // loaded model
let stopFlag = false;
let busy = false;

const post = (type, data = {}, transfer = []) => self.postMessage({ type, ...data }, transfer);
const f32 = (data, dims) => new ort.Tensor("float32", data, dims);
const i32 = (v) => new ort.Tensor("int32", Int32Array.of(v), [1]);

// ------------------------------------------------------------------ download
let localFiles = null;   // Map(name -> File) when the user picked the models folder
let cache = null;        // Cache Storage, so the model is transferred only once

async function openCache(version) {
  if (!self.caches) return null;
  const name = "voxcpm2-" + version;
  for (const k of await caches.keys()) if (k.startsWith("voxcpm2-") && k !== name) await caches.delete(k);
  return caches.open(name).catch(() => null);
}

async function fetchFile(name, size, onBytes) {
  const url = MODEL_BASE + name;
  let res = await cache?.match(url);
  const cached = !!res;
  const file = localFiles?.get(name);
  if (!res) res = file ? new Response(file) : await fetch(url);
  if (!res.ok) throw new Error(`រកមិនឃើញឯកសារម៉ូដែល ${name} (HTTP ${res.status})`);
  const buf = new Uint8Array(size);
  let n = 0;
  for (const reader = res.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (n + value.length <= size) buf.set(value, n);
    n += value.length;
    onBytes(value.length);
  }
  if (n !== size) {
    if (cached) await cache.delete(url);
    throw new Error(`ឯកសារ ${name} មិនពេញលេញ។ សូមសាកម្ដងទៀត។`);
  }
  if (cache && !cached) {
    try { await cache.put(url, new Response(buf)); }
    catch (e) { console.warn("model cache is full, continuing without it", e); }
  }
  return buf;
}

async function load(variant, folder) {
  localFiles = folder ? new Map(folder.map((f) => [f.name, f])) : null;
  if (!navigator.gpu) throw new Error("Browser នេះមិនគាំទ្រ WebGPU ទេ។ សូមប្រើ Chrome ឬ Edge ជំនាន់ថ្មី។");
  await unpackRuntime();
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
  if (!adapter) throw new Error("រកមិនឃើញ GPU សម្រាប់ WebGPU ទេ។ សូមបើក Hardware acceleration ក្នុង browser។");
  const gpu = [adapter.info?.vendor, adapter.info?.architecture, adapter.info?.description].filter(Boolean).join(" · ");
  post("gpu", { gpu });

  await unload();
  const manifest = localFiles?.has("manifest.json")
    ? JSON.parse(await localFiles.get("manifest.json").text())
    : await (await fetch(MODEL_BASE + "manifest.json", { cache: "no-cache" })).json();
  cache = await openCache(manifest.version);
  const lm = [0, 1, 2, 3].map((i) => `lm${i}-${variant}`);
  const graphs = [...lm, `res-${variant}`, "enc", "dit", "vae_dec"];
  const files = ["embed.bin", "tokenizer.json", ...graphs.flatMap((g) => [g + ".onnx", g + ".data"])];
  const total = files.reduce((s, f) => s + manifest.files[f], 0);
  let got = 0, last = 0;
  const onBytes = (n) => {
    got += n;
    if (got === total || performance.now() - last > 100) { last = performance.now(); post("load", { got, total }); }
  };

  const m = { variant, s: {}, sizes: manifest.files };
  const json = async (f) => JSON.parse(new TextDecoder().decode(await fetchFile(f, manifest.files[f], onBytes)));
  m.tokenize = makeTokenizer(new Tokenizer(await json("tokenizer.json"), {}));
  m.vaeShapes = manifest.vae_state;
  m.embed = await fetchFile("embed.bin", manifest.files["embed.bin"], onBytes);
  M = m; // so that unload() can clean up after a failed load
  for (const g of graphs) m.s[g] = await session(g, onBytes);
  m.lm = lm.map((g) => m.s[g]);
  m.res = m.s[`res-${variant}`];
  m.ready = true;
  post("ready", { variant, gpu });
}

async function session(name, onBytes = () => {}) {
  const model = await fetchFile(name + ".onnx", M.sizes[name + ".onnx"], onBytes);
  const data = await fetchFile(name + ".data", M.sizes[name + ".data"], onBytes);
  const cpuOut = new Set(["stop", "audio", "z"]);
  const opts = {
    executionProviders: ["webgpu"],
    externalData: [{ path: name + ".data", data }],
    graphOptimizationLevel: "all",
  };
  // Keep everything on the GPU except the few values JavaScript needs.
  const outs = {};
  if (name.startsWith("lm")) { outs.y = 1; for (let j = 0; j < 7; j++) outs[`present_k${j}`] = outs[`present_v${j}`] = 1; }
  else if (name.startsWith("res")) { outs.mu = outs.stop = 1; for (let j = 0; j < 8; j++) outs[`present_k${j}`] = outs[`present_v${j}`] = 1; }
  else if (name === "enc") outs.feat_embed = 1;
  else if (name === "dit") outs.x_next = 1;
  else if (name === "vae_dec") { outs.audio = 1; M.vaeShapes.forEach((_, i) => (outs[`n${i}`] = 1)); }
  else outs.z = 1;
  opts.preferredOutputLocation = Object.fromEntries(Object.keys(outs).map((k) => [k, cpuOut.has(k) ? "cpu" : "gpu-buffer"]));
  return ort.InferenceSession.create(model, opts);
}

async function unload() {
  if (!M) return;
  for (const s of Object.values(M.s)) await s.release();
  M = null;
}

// ------------------------------------------------------------------ model
class LM {
  constructor() {
    this.total = 0;
    this.cache = [7, 7, 7, 7, 8].map((n) =>
      Array.from({ length: n }, () => [f32(new Float32Array(0), [1, 2, 0, 128]), f32(new Float32Array(0), [1, 2, 0, 128])]));
  }
  async #run(k, sess, feeds) {
    const c = this.cache[k];
    feeds.seqlens_k = i32(this.total - 1);
    feeds.total_len = i32(this.total);
    c.forEach(([pk, pv], j) => { feeds[`past_k${j}`] = pk; feeds[`past_v${j}`] = pv; });
    const r = await sess.run(feeds);
    this.cache[k] = c.map((old, j) => { old.forEach((t) => t.dispose()); return [r[`present_k${j}`], r[`present_v${j}`]]; });
    return r;
  }
  /** Feed T positions; returns the DiT condition (GPU tensor) and the stop decision. */
  async step(x, featEmbed, mask, T) {
    this.total += T;
    let y = x;
    for (let k = 0; k < 4; k++) {
      const r = await this.#run(k, M.lm[k], { x: y });
      if (y !== x) y.dispose();
      y = r.y;
    }
    const r = await this.#run(4, M.res, { x: y, feat_embed: featEmbed, audio_mask: mask });
    y.dispose();
    return { mu: r.mu, stop: r.stop.data[1] > r.stop.data[0] };
  }
  dispose() { this.cache.flat(2).forEach((t) => t.dispose()); this.cache = []; }
}

function embedTokens(ids, out) {
  const ROW = 128 + H;
  ids.forEach((id, t) => {
    if (id < 0) return;
    const scale = new Float32Array(M.embed.slice(id * ROW, id * ROW + 128).buffer);
    const q = new Int8Array(M.embed.buffer, M.embed.byteOffset + id * ROW + 128, H);
    for (let i = 0; i < H; i++) out[t * H + i] = q[i] * scale[i >> 6];
  });
}

async function prefill(lm, seq) {
  // seq: [{ id }] for text tokens, [{ feat: Float32Array(256) }] for audio patches
  const T = seq.length, x = new Float32Array(T * H), fe = new Float32Array(T * H), mask = new Float32Array(T);
  embedTokens(seq.map((s) => s.id ?? -1), x);
  const audio = seq.flatMap((s, t) => (s.feat ? [t] : []));
  if (audio.length) {
    const feat = new Float32Array(audio.length * 256);
    audio.forEach((t, i) => feat.set(seq[t].feat, i * 256));
    const { feat_embed } = await M.s.enc.run({ feat: f32(feat, [audio.length, 4, 64]) });
    const e = await feat_embed.getData();
    feat_embed.dispose();
    audio.forEach((t, i) => {
      const row = e.subarray(i * H, (i + 1) * H);
      x.set(row, t * H); fe.set(row, t * H); mask[t] = 1;
    });
  }
  return lm.step(f32(x, [1, T, H]), f32(fe, [1, T, H]), f32(mask, [1, T, 1]), T);
}

class VaeDecoder {
  constructor() { this.state = M.vaeShapes.map(([c, p]) => f32(new Float32Array(c * p), [1, c, p])); }
  async decode(patches) {
    const T = patches.length * 4, z = new Float32Array(64 * T);
    patches.forEach((p, i) => { for (let t = 0; t < 4; t++) for (let d = 0; d < 64; d++) z[d * T + i * 4 + t] = p[t * 64 + d]; });
    const feeds = { z: f32(z, [1, 64, T]) };
    this.state.forEach((s, i) => (feeds[`s${i}`] = s));
    const r = await M.s.vae_dec.run(feeds);
    this.state = this.state.map((s, i) => { s.dispose(); return r[`n${i}`]; });
    return r.audio.data;
  }
  dispose() { this.state.forEach((t) => t.dispose()); }
}

/** 16 kHz mono samples -> latent patches of 4 x 64 values. */
async function encodeAudio(samples, padLeft) {
  const L = Math.ceil(samples.length / PATCH) * PATCH;
  const a = new Float32Array(L);
  a.set(samples, padLeft ? L - samples.length : 0);
  // Only needed for a moment, so do not keep it in GPU memory.
  const enc = await session("vae_enc");
  let z;
  try { ({ z } = await enc.run({ audio: f32(a, [1, 1, L]) })); } finally { await enc.release(); }
  const T = z.dims[2], d = z.data, out = [];
  for (let p = 0; p < T / 4; p++) {
    const v = new Float32Array(256);
    for (let t = 0; t < 4; t++) for (let i = 0; i < 64; i++) v[t * 64 + i] = d[i * T + p * 4 + t];
    out.push(v);
  }
  return out;
}

async function sampleDit(mu, cond, noise, steps, cfg) {
  const ts = timeSteps(steps);
  let x = f32(noise, [1, 4, 64]);
  const cfgT = f32(Float32Array.of(cfg), [1]);
  // The first Euler step has zero velocity (CFG-Zero*), so sampling starts at k = 1.
  for (let k = 1; k < steps; k++) {
    const r = await M.s.dit.run({
      x, mu, cond, cfg: cfgT,
      t_emb: f32(timeEmbedding(ts[k]), [1, 1, 1024]),
      dt: f32(Float32Array.of(ts[k] - ts[k + 1]), [1]),
    });
    x.dispose();
    x = r.x_next;
  }
  return x;
}

const refSeq = (patches) => [{ id: REF_START }, ...patches.map((feat) => ({ feat })), { id: REF_END }];

async function synthChunk({ text, targetTokens, ref, prompt, steps, cfg, rng, onAudio, onStep }) {
  const seq = [...(ref ? refSeq(ref) : []), ...M.tokenize(text).map((id) => ({ id })), { id: AUDIO_START },
    ...(prompt || []).map((feat) => ({ feat }))];
  const maxLen = Math.min(targetTokens * 6 + 10, MAX_POS - seq.length - 1);
  if (maxLen < 10) throw new Error("អត្ថបទ ឬសំឡេងគំរូវែងពេក។");
  const lm = new LM(), vae = new VaeDecoder(), patches = [];
  let pending = [], stopped = false, emitted = 0, cond = f32(prompt ? prompt.at(-1).slice() : new Float32Array(256), [1, 4, 64]);
  const flush = async (skip = 0) => {
    if (!pending.length) return;
    const a = await vae.decode(pending);
    pending = [];
    if (a.length > skip) { emitted += a.length - skip; onAudio(skip ? a.slice(skip) : a); }
  };
  let skip = 0;
  if (prompt) { pending = prompt.slice(-3); skip = pending.length * 7680; } // warm up the decoder on the prompt
  let st = await prefill(lm, seq);
  try {
    for (let i = 0; i < maxLen; i++) {
      const x = await sampleDit(st.mu, cond, gaussian(rng, 256), steps, cfg);
      st.mu.dispose(); cond.dispose(); cond = x;
      const lat = new Float32Array(await x.getData());
      patches.push(lat); pending.push(lat);
      onStep(patches.length);
      stopped = i > 2 && st.stop;
      if (stopped || stopFlag) { st = null; break; }
      if (patches.length === 2 || pending.length >= 6) { await flush(skip); skip = 0; }
      const { feat_embed } = await M.s.enc.run({ feat: x });
      st = await lm.step(feat_embed, feat_embed, f32(Float32Array.of(1), [1, 1, 1]), 1);
      feat_embed.dispose();
    }
    await flush(skip);
  } finally {
    st?.mu.dispose(); cond.dispose(); lm.dispose(); vae.dispose();
  }
  return { patches, stopped };
}

async function generate({ text, style, refAudio, refText, steps, cfg, seed }) {
  if (!M?.ready) throw new Error("ម៉ូដែលមិនទាន់ load ទេ។");
  const chunks = splitText(cleanText(text));
  if (!chunks.length) throw new Error("សូមបញ្ចូលអត្ថបទ។");
  const prefix = style && !refText ? `(${style.replace(/[()（）]/g, "").trim()})` : "";
  const rng = { s: seed >>> 0 };
  const t0 = performance.now();
  let ref = null, prompt = null, samples = 0, firstAt = 0, truncated = false;
  const parts = []; // which samples belong to which text, for subtitles
  if (refAudio) {
    ref = await encodeAudio(refAudio, false);
    if (refText) prompt = await encodeAudio(refAudio, true);
  }
  for (let c = 0; c < chunks.length && !stopFlag; c++) {
    const target = prefix + chunks[c], start = samples;
    const { patches, stopped } = await synthChunk({
      text: (prompt ? cleanText(refText) + " " : "") + target,
      targetTokens: M.tokenize(target).length,
      ref, prompt, steps, cfg, rng,
      onAudio: (a) => {
        firstAt ||= performance.now() - t0;
        samples += a.length;
        const copy = new Float32Array(a);
        post("audio", { samples: copy }, [copy.buffer]);
      },
      onStep: (n) => post("progress", { chunk: c + 1, chunks: chunks.length, seconds: n * 0.16, elapsed: (performance.now() - t0) / 1000 }),
    });
    if (!stopped && !stopFlag) truncated = true;
    parts.push({ text: chunks[c], start, end: samples, cut: !stopped });
    // Without a reference clip each chunk would get a new random voice: reuse the first one.
    if (!ref) ref = patches.slice(0, 60);
    if (c < chunks.length - 1 && !stopFlag) {
      const gap = new Float32Array(48000 * 0.15);
      samples += gap.length;
      post("audio", { samples: gap }, [gap.buffer]);
    }
  }
  post("done", { seconds: samples / 48000, elapsed: (performance.now() - t0) / 1000, firstAt: firstAt / 1000, stopped: stopFlag, truncated, parts });
}

self.onmessage = async ({ data }) => {
  if (data.type === "stop") { stopFlag = true; return; }
  if (busy) return post("error", { message: "កំពុងដំណើរការ សូមរង់ចាំ។" });
  busy = true; stopFlag = false;
  try {
    if (data.type === "load") await load(data.variant, data.folder);
    else if (data.type === "generate") await generate(data);
  } catch (e) {
    console.error(e);
    post("error", { message: e?.message || String(e), during: data.type });
  } finally { busy = false; }
};
