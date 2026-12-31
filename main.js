import { MODEL_BASE } from "./config.js";
import { encodeWav } from "./core.js";
import { makeCues, toSrt } from "./subtitles.js";

const $ = (id) => document.getElementById(id);
const RATE = 48000;
const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
let ready = false, running = null, ref = null, ctx = null, playAt = 0, recorder = null;

const PRESETS = [
  ["ស្ត្រីវ័យក្មេង ទន់ភ្លន់", "A young woman, gentle and sweet voice"],
  ["បុរស សំឡេងធ្ងន់", "A middle-aged man, deep and calm voice"],
  ["អ្នកអានព័ត៌មាន", "A professional news anchor, clear and steady"],
  ["រំភើប លឿន", "Excited and fast-paced"],
  ["និទានរឿង", "A warm storyteller, slow and expressive"],
];
for (const [label, value] of PRESETS) {
  const b = Object.assign(document.createElement("button"), { type: "button", textContent: label });
  b.onclick = () => { $("style").value = value; };
  $("chips").append(b);
}

const mode = () => document.querySelector("[name=mode]:checked").value;
const fmt = (s) => `${s.toFixed(1)} វិ`;
const gb = (n) => `${(n / 1e9).toFixed(2)} GB`;
const showError = (m) => { $("error").textContent = m || ""; $("error").hidden = !m; };
const count = () => { $("count").textContent = `${$("text").value.length} តួអក្សរ`; };
$("text").oninput = count; count();
for (const id of ["steps", "cfg"]) $(id).oninput = () => { $(id + "-v").value = id === "cfg" ? (+$(id).value).toFixed(1) : $(id).value; };
const syncMode = () => {
  $("clone").hidden = mode() !== "clone";
  // With a transcript the model continues the clip itself, so a style description has no effect.
  $("style").disabled = mode() === "clone" && !!$("ref-text").value.trim();
};
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = syncMode));
$("ref-text").oninput = syncMode;

fetch(MODEL_BASE + "manifest.json", { cache: "no-cache" }).then((r) => { if (!r.ok) throw 0; return r.json(); }).then(({ files }) => {
  for (const v of ["q4", "q8"]) {
    const n = Object.entries(files).filter(([f]) => !f.startsWith("vae_enc") && !f.includes(v === "q4" ? "-q8" : "-q4")).reduce((s, [, x]) => s + x, 0);
    $("size-" + v).textContent = `${gb(n)}`;
  }
}).catch(() => showError("រកមិនឃើញឯកសារម៉ូដែលក្នុង folder models ទេ។ សូមរត់ tools/build_model.py ជាមុនសិន។"));

// ---------------------------------------------------------------- reference voice
async function setRef(blob, voice = null) {
  try {
    showError();
    const raw = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await blob.arrayBuffer());
    const seconds = Math.min(raw.duration, 20);
    const off = new OfflineAudioContext(1, Math.ceil(seconds * 16000), 16000);
    const src = new AudioBufferSourceNode(off, { buffer: raw });
    src.connect(off.destination); src.start();
    const samples = (await off.startRendering()).getChannelData(0);
    if (samples.length < 16000) throw new Error("សំឡេងគំរូខ្លីពេក (តិចជាង 1 វិនាទី)។");
    ref = samples;
    if (voice) { $("ref-text").value = voice.text || ""; syncMode(); }
    markVoice(voice);
    if ($("ref-audio").src) URL.revokeObjectURL($("ref-audio").src);
    $("ref-audio").src = URL.createObjectURL(encodeWav([samples], 16000));
    $("ref-audio").hidden = $("clear-ref").hidden = false;
    $("ref-info").textContent = `សំឡេងគំរូ ${fmt(seconds)}` + (raw.duration > 20 ? " (យកតែ 20 វិនាទីដំបូង)" : "");
  } catch (e) {
    showError(e.name === "EncodingError" ? "Browser អានឯកសារសំឡេងនេះមិនបានទេ។ សូមសាក WAV ឬ MP3។" : e.message);
  }
}
// Saved voices: files in site/voices listed in index.json as { name, file, text? }.
const markVoice = (voice) => document.querySelectorAll("#voices button").forEach((b) => b.setAttribute("aria-pressed", String(b.voice === voice)));
fetch("voices/index.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : [])).then((list) => {
  for (const voice of list) {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: voice.name, voice });
    b.setAttribute("aria-pressed", "false");
    b.onclick = async () => {
      const r = await fetch("voices/" + encodeURIComponent(voice.file));
      if (r.ok) setRef(await r.blob(), voice); else showError(`រកមិនឃើញសំឡេង ${voice.name}។`);
    };
    $("voices").append(b);
  }
}).catch(() => {});
$("file").onchange = (e) => { if (e.target.files[0]) setRef(e.target.files[0]); e.target.value = ""; };
$("clear-ref").onclick = () => {
  markVoice(null);
  ref = null; $("ref-audio").removeAttribute("src"); $("ref-audio").hidden = $("clear-ref").hidden = true;
  $("ref-info").textContent = "ប្រើសំឡេងច្បាស់ 5–20 វិនាទី។";
};
$("rec").onclick = async () => {
  if (recorder) return recorder.stop();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const parts = [], r = (recorder = new MediaRecorder(stream));
    const timer = setTimeout(() => r.state === "recording" && r.stop(), 20000);
    r.ondataavailable = (e) => parts.push(e.data);
    r.onstop = () => {
      clearTimeout(timer); stream.getTracks().forEach((t) => t.stop());
      recorder = null; $("rec").textContent = "ថតសំឡេង"; setRef(new Blob(parts, { type: r.mimeType }));
    };
    r.start(); $("rec").textContent = "ឈប់ថត";
  } catch { showError("ប្រើ microphone មិនបានទេ។ សូមអនុញ្ញាតវាក្នុង browser។"); }
};

// ---------------------------------------------------------------- model + generation
const startLoad = (folder) => {
  showError(); ready = false; $("load").disabled = $("pick").disabled = $("go").disabled = true;
  $("load-progress").hidden = false; $("status").textContent = "កំពុងបើកម៉ូដែល";
  worker.postMessage({ type: "load", folder, variant: document.querySelector("[name=variant]:checked").value });
};
$("load").onclick = () => startLoad(null);
$("pick").onclick = () => $("folder").click();
$("folder").onchange = (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  if (!files.some((f) => f.name === "manifest.json")) return showError("Folder នេះមិនមែនជា folder models ទេ (រកមិនឃើញ manifest.json)។");
  startLoad(files);
};
$("form").onsubmit = (e) => {
  e.preventDefault();
  if (!ready || running) return;
  showError();
  const clone = mode() === "clone";
  if (!$("text").value.trim()) return showError("សូមបញ្ចូលអត្ថបទ។");
  if (clone && !ref) return showError("សូមជ្រើស ឬថតសំឡេងគំរូជាមុនសិន។");
  const seed = $("seed").value === "" ? crypto.getRandomValues(new Uint32Array(1))[0] : +$("seed").value >>> 0;
  running = { chunks: [], text: $("text").value.trim(), seed, live: $("live").checked };
  if (running.live) { ctx ||= new AudioContext({ sampleRate: RATE }); ctx.resume(); playAt = 0; }
  $("go").disabled = $("load").disabled = $("pick").disabled = true; $("stop").hidden = false; $("status").textContent = "កំពុងចាប់ផ្ដើម";
  worker.postMessage({
    type: "generate", text: running.text, style: $("style").disabled ? "" : $("style").value.trim(),
    refAudio: clone ? ref : null, refText: clone ? $("ref-text").value.trim() : "",
    steps: +$("steps").value, cfg: +$("cfg").value, seed,
  });
};
$("stop").onclick = () => { worker.postMessage({ type: "stop" }); $("status").textContent = "កំពុងបញ្ឈប់"; };

function playLive(samples) {
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: RATE });
  buffer.copyToChannel(samples, 0);
  const src = new AudioBufferSourceNode(ctx, { buffer });
  src.connect(ctx.destination);
  if (playAt < ctx.currentTime) playAt = ctx.currentTime + 0.25;
  src.start(playAt); playAt += buffer.duration;
}

function joined(chunks) {
  const all = new Float32Array(chunks.reduce((s, c) => s + c.length, 0));
  let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
  return all;
}

function drawWave(canvas, chunks) {
  const dpr = devicePixelRatio || 1, W = (canvas.width = canvas.clientWidth * dpr), Hh = (canvas.height = 56 * dpr);
  const all = joined(chunks), n = all.length;
  const g = canvas.getContext("2d"), bar = 3 * dpr, bars = Math.floor(W / (bar * 1.6)), step = n / bars;
  const peaks = Array.from({ length: bars }, (_, i) => { let p = 0; for (let j = Math.floor(i * step); j < (i + 1) * step; j += 8) p = Math.max(p, Math.abs(all[j] || 0)); return p; });
  const max = Math.max(...peaks, 0.01);
  g.fillStyle = getComputedStyle(document.body).getPropertyValue("--brand");
  peaks.forEach((p, i) => { const h = Math.max(bar / 2, (p / max) * Hh); g.fillRect(i * bar * 1.6, (Hh - h) / 2, bar, h); });
}

function addResult(run, info) {
  const url = URL.createObjectURL(encodeWav(run.chunks, RATE));
  const li = document.createElement("li"), p = document.createElement("p"), canvas = document.createElement("canvas");
  const audio = Object.assign(document.createElement("audio"), { controls: true, src: url });
  const row = Object.assign(document.createElement("div"), { className: "row" });
  const dl = Object.assign(document.createElement("a"), { className: "button", href: url, download: `vichstudio-${run.seed}.wav`, textContent: "ទាញយក WAV" });
  const srt = Object.assign(document.createElement("a"), { className: "button", download: `vichstudio-${run.seed}.srt`, textContent: "ទាញយក SRT" });
  try { srt.href = URL.createObjectURL(new Blob([toSrt(makeCues(info.parts, joined(run.chunks), RATE))], { type: "application/x-subrip" })); }
  catch (e) { console.error(e); srt.hidden = true; } // never lose the audio over its subtitles
  const meta = document.createElement("small");
  meta.textContent = `${fmt(info.seconds)} · បង្កើតក្នុង ${fmt(info.elapsed)} · seed ${run.seed}`;
  p.textContent = run.text; canvas.setAttribute("aria-hidden", "true");
  row.append(dl, srt, meta); li.append(p, canvas, audio, row);
  $("results").hidden = false; $("list").prepend(li);
  drawWave(canvas, run.chunks);
  if (!run.live) audio.play().catch(() => {});
}

// Only one result plays at a time.
document.addEventListener("play", (e) => document.querySelectorAll("audio").forEach((a) => a !== e.target && a.pause()), true);

const finish = () => { running = null; $("stop").hidden = true; $("go").disabled = !ready; $("load").disabled = $("pick").disabled = false; };
worker.onmessage = ({ data: d }) => {
  if (d.type === "gpu") $("gpu").textContent = `GPU: ${d.gpu || "WebGPU"}`;
  else if (d.type === "load") {
    const f = d.got / d.total;
    $("load-progress").firstElementChild.value = f;
    $("load-progress").lastElementChild.textContent = f < 1 ? `${gb(d.got)} / ${gb(d.total)}` : "កំពុងរៀបចំលើ GPU";
  } else if (d.type === "ready") {
    ready = true; $("load-progress").hidden = true; $("load").textContent = "ប្ដូរកំណែម៉ូដែល"; $("status").textContent = "ម៉ូដែលរួចរាល់"; finish();
  } else if (d.type === "audio") { running?.chunks.push(d.samples); if (running?.live) playLive(d.samples); }
  else if (d.type === "progress") $("status").textContent = `${d.chunks > 1 ? `ផ្នែក ${d.chunk}/${d.chunks} · ` : ""}សំឡេង ${fmt(d.seconds)} · ចំណាយ ${fmt(d.elapsed)}`;
  else if (d.type === "done") {
    if (running?.chunks.length) addResult(running, d);
    $("status").textContent = d.stopped ? "បានបញ្ឈប់" : "រួចរាល់";
    if (d.truncated) showError("សំឡេងវែងខុសធម្មតា ហើយត្រូវបានកាត់។ សូមសាក seed ផ្សេង។");
    window.lastRun = d; finish();
  } else if (d.type === "error") {
    showError(d.message); $("status").textContent = ready ? "ម៉ូដែលរួចរាល់" : "សូមបើកម៉ូដែលជាមុនសិន";
    if (d.during === "load") { ready = false; $("load-progress").hidden = true; }
    finish();
  }
};
worker.onerror = (e) => { showError(`Engine មានបញ្ហា៖ ${e.message || "មិនអាចចាប់ផ្ដើម"}`); finish(); };
