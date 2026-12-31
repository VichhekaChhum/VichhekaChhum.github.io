// The scripts write Khmer and index.html is in English; this module shows both in the chosen language.
// {0}, {1}... match changing values. Text written by the user is never touched.
export const PHRASES = [
  ["ធ្វើម្ដងរាល់ពេលបើកទំព័រ", "Do this once per visit"],
  ["បើកម៉ូដែល", "Load model"],
  ["កំណែម៉ូដែល", "Model version"],
  ["គុណភាពខ្ពស់ (8-bit)", "High quality (8-bit)"],
  ["ស្រាល (4-bit)", "Light (4-bit)"],
  ["បើកពី folder models", "Load from models folder"],
  ["លើកដំបូងត្រូវផ្ទេរម៉ូដែលចូល browser ម្ដង បន្ទាប់មកវាត្រូវបានរក្សាទុក។ បើមាន folder models ក្នុងម៉ាស៊ីន ការបើកពី folder លឿនជាង។",
    "The model is transferred to the browser once, then kept. If you have the models folder on this computer, loading from it is faster."],
  ["ការបើកម៉ូដែល", "Model loading"],
  ["អត្ថបទ", "Text"],
  ["វាយអត្ថបទជាភាសាខ្មែរ អង់គ្លេស ចិន ថៃ វៀតណាម ឬភាសាផ្សេងទៀត", "Type in English, Khmer, Chinese, Thai, Vietnamese or another language"],
  ["{0} តួអក្សរ", "{0} characters"],
  ["គាំទ្រ 30 ភាសា ដោយមិនចាំបាច់ជ្រើសភាសា", "30 languages, detected automatically"],
  ["សំឡេង", "Voice"],
  ["រចនាសំឡេងថ្មី", "Design a new voice"],
  ["ចម្លងតាមសំឡេងគំរូ", "Clone a sample voice"],
  ["សំឡេងរក្សាទុក", "Saved voices"],
  ["ជ្រើសឯកសារសំឡេង", "Choose audio file"],
  ["ថតសំឡេង", "Record"],
  ["ឈប់ថត", "Stop recording"],
  ["ដកចេញ", "Remove"],
  ["ប្រើសំឡេងច្បាស់ 5–20 វិនាទី។ សូមប្រើតែសំឡេងដែលអ្នកមានការអនុញ្ញាត។", "Use 5–20 seconds of clear speech. Only use voices you have permission to use."],
  ["ប្រើសំឡេងច្បាស់ 5–20 វិនាទី។", "Use 5–20 seconds of clear speech."],
  ["សំឡេងគំរូ {0} វិ (យកតែ 20 វិនាទីដំបូង)", "Sample voice: {0} s (first 20 seconds only)"],
  ["សំឡេងគំរូ {0} វិ", "Sample voice: {0} s"],
  ["អត្ថបទដែលនិយាយក្នុងសំឡេងគំរូ (មិនចាំបាច់)", "What the sample says (optional)"],
  ["បើបំពេញឱ្យត្រូវ សំឡេងនឹងកាន់តែដូច", "An exact transcript makes the voice closer"],
  ["ការពិពណ៌នាសំឡេង ឬរបៀបនិយាយ (អង់គ្លេស ឬចិន)", "Voice description or speaking style (English or Chinese)"],
  ["ស្ត្រីវ័យក្មេង ទន់ភ្លន់", "Gentle young woman"],
  ["បុរស សំឡេងធ្ងន់", "Deep-voiced man"],
  ["អ្នកអានព័ត៌មាន", "News anchor"],
  ["រំភើប លឿន", "Excited, fast"],
  ["និទានរឿង", "Storyteller"],
  ["ការកំណត់លម្អិត", "Advanced settings"],
  ["ជំហាន diffusion", "Diffusion steps"],
  ["កម្រិតធ្វើតាមអត្ថបទ (CFG)", "Guidance strength (CFG)"],
  ["Seed (ទុកទទេ = ចៃដន្យ)", "Seed (empty = random)"],
  ["ចាក់សំឡេងភ្លាម ពេលកំពុងបង្កើត", "Play while generating"],
  ["បង្កើតសំឡេង", "Generate voice"],
  ["បញ្ឈប់", "Stop"],
  ["លទ្ធផល", "Results"],
  // page
  ["ស្ទូឌីយោ", "Studio"], ["មគ្គុទ្ទេសក៍", "Guide"], ["អំពី", "About"], ["ទំនាក់ទំនង", "Contact"], ["ឯកជនភាព", "Privacy"], ["លក្ខខណ្ឌ", "Terms"],
  ["ម៉ឺនុយមេ", "Main"], ["ម៉ឺនុយខាងក្រោម", "Footer"], ["ពាណិជ្ជកម្ម", "Advertisement"],
  ["អត្ថបទ និងសំឡេងរបស់អ្នកមិនចេញពីម៉ាស៊ីនទេ។", "Your text and audio never leave this computer."],
  ["បង្កើតសំឡេងពីអត្ថបទ លើ GPU របស់អ្នកផ្ទាល់", "Turn text into speech on your own GPU"],
  ["រចនាសំឡេងថ្មី ឬចម្លងតាមសំឡេងគំរូ ជាភាសាខ្មែរ អង់គ្លេស និង 28 ភាសាទៀត។ ឥតគិតថ្លៃ និងមិនចាំបាច់មានគណនី។", "Design a new voice or clone a sample, in Khmer, English and 28 other languages. Free, with no account."],
  ["ពេលអ្នកចុចបង្កើតសំឡេង តើមានអ្វីកើតឡើង?", "What happens when you press Generate"],
  ["ទំព័រនេះរត់ VoxCPM2 ដែលជាម៉ូដែលបើកទូលាយសម្រាប់បម្លែងអត្ថបទទៅជាសំឡេងរបស់ OpenBMB មានប៉ារ៉ាម៉ែត្រពីរពាន់លាន។ កាតក្រាហ្វិករបស់អ្នកធ្វើការងារទាំងអស់តាម WebGPU ដូច្នេះគ្មាន server ណាទទួលអត្ថបទ ឬសំឡេងថតរបស់អ្នកទេ។",
    "The page runs VoxCPM2, an open text-to-speech model from OpenBMB with two billion parameters. Your graphics card does the work through WebGPU, so there is no server that receives your text or your recordings."],
  ["ម៉ូដែលអានប្រយោគរបស់អ្នក រៀបចំរបៀបអាន រួចបង្កើតសំឡេងម្ដង 0.16 វិនាទី។ អត្ថបទវែងត្រូវបានកាត់ត្រង់ចុងប្រយោគ ហើយគ្រប់ផ្នែករក្សាសំឡេងដដែល។ លទ្ធផលជាឯកសារ WAV 48 kHz ដែលអ្នកអាចទាញយកបាន។",
    "The model reads your sentence, plans how it should sound, and paints the audio in steps of 0.16 seconds. Long text is split at sentence ends, and every part keeps the same voice. The result is a 48 kHz WAV file that you can download."],
  ["តម្រូវការកុំព្យូទ័រ", "What your computer needs"],
  ["កម្មវិធី browser", "Browser"], ["Chrome ឬ Edge ជំនាន់ថ្មី លើកុំព្យូទ័រ", "A recent Chrome or Edge on a computer"],
  ["អង្គចងចាំក្រាហ្វិក", "Graphics memory"], ["ប្រហែល 4 GB សម្រាប់កំណែស្រាល និង 6 GB សម្រាប់គុណភាពខ្ពស់", "About 4 GB for the light model, 6 GB for high quality"],
  ["ទាញយកលើកដំបូង", "First download"], ["1.8 GB ឬ 2.7 GB រួច browser រក្សាទុក", "1.8 GB or 2.7 GB, kept by the browser afterwards"],
  ["ល្បឿន", "Speed"], ["លើ laptop RTX 3060 សំឡេង 20 វិនាទី ចំណាយ 25 វិនាទី", "On an RTX 3060 laptop, 20 seconds of speech took 25 seconds"],
  ["សំណួរញឹកញាប់", "Common questions"],
  ["តើអត្ថបទ ឬសំឡេងរបស់ខ្ញុំត្រូវបាន upload ទេ?", "Is my text or voice uploaded?"],
  ["ទេ។ អត្ថបទ សំឡេងថត និងលទ្ធផលនៅតែក្នុង tab នេះ។ សូមទាញយកលទ្ធផលដែលចង់ទុក ព្រោះការបិទ ឬ reload ទំព័រនឹងលុបវា។", "No. Text, recordings and results stay in this browser tab. Download the results you want to keep, because closing or reloading the page clears them."],
  ["តើខ្ញុំអាចចម្លងសំឡេងអ្នកណាក៏បានឬ?", "Can I clone any voice?"],
  ["ចម្លងតែសំឡេងខ្លួនឯង ឬសំឡេងដែលម្ចាស់បានយល់ព្រម។ កុំប្រើសំឡេងចម្លងដើម្បីបោកប្រាស់ ឬក្លែងជាអ្នកដទៃ។", "Clone your own voice, or a voice whose owner has agreed. Do not use a cloned voice to deceive people or to pretend to be someone else."],
  ["ហេតុអ្វីអត្ថបទដដែលឮខុសគ្នារាល់លើក?", "Why does the same text sound different each time?"],
  ["រាល់លើកចាប់ផ្ដើមពី noise ចៃដន្យ ដែលកំណត់ដោយ seed។ ពេលចូលចិត្តលទ្ធផលណា ចម្លង seed របស់វាទៅដាក់ក្នុងការកំណត់ ដើម្បីបានការអានដដែល។", "Every run starts from random noise, chosen by the seed. When you like a result, copy its seed into the settings to get the same delivery again."],
  ["វាមិនដំណើរការ។ តើសាកអ្វីបាន?", "It does not start. What can I try?"],
  ["ប្រើកំណែស្រាល បិទកម្មវិធីផ្សេងដែលប្រើកាតក្រាហ្វិក ហើយពិនិត្យថា hardware acceleration បើកនៅក្នុងការកំណត់ browser។", "Use the light model, close other programs that use the graphics card, and check that hardware acceleration is on in the browser settings."],
  ["ទាញយក SRT", "Download SRT"], ["ទាញយក WAV", "Download WAV"],
  ["{0} វិ · បង្កើតក្នុង {1} វិ · seed {2}", "{0} s · generated in {1} s · seed {2}"],
  // status
  ["សូមបើកម៉ូដែលជាមុនសិន", "Load the model first"],
  ["កំពុងបើកម៉ូដែល", "Loading model"],
  ["កំពុងរៀបចំលើ GPU", "Preparing on the GPU"],
  ["ប្ដូរកំណែម៉ូដែល", "Switch model"],
  ["ម៉ូដែលរួចរាល់", "Model ready"],
  ["កំពុងចាប់ផ្ដើម", "Starting"],
  ["ផ្នែក {0} · សំឡេង {1} វិ · ចំណាយ {2} វិ", "Part {0} · {1} s of audio · {2} s elapsed"],
  ["សំឡេង {0} វិ · ចំណាយ {1} វិ", "{0} s of audio · {1} s elapsed"],
  ["កំពុងបញ្ឈប់", "Stopping"],
  ["បានបញ្ឈប់", "Stopped"],
  ["រួចរាល់", "Done"],
  // errors
  ["រកមិនឃើញឯកសារម៉ូដែលក្នុង folder models ទេ។ សូមរត់ tools/build_model.py ជាមុនសិន។", "No model files found in the models folder. Run tools/build_model.py first."],
  ["Folder នេះមិនមែនជា folder models ទេ (រកមិនឃើញ manifest.json)។", "This is not the models folder (manifest.json is missing)."],
  ["សំឡេងគំរូខ្លីពេក (តិចជាង 1 វិនាទី)។", "The sample is too short (under 1 second)."],
  ["Browser អានឯកសារសំឡេងនេះមិនបានទេ។ សូមសាក WAV ឬ MP3។", "The browser cannot read this audio file. Try WAV or MP3."],
  ["រកមិនឃើញសំឡេង {0}។", "Voice {0} was not found."],
  ["ប្រើ microphone មិនបានទេ។ សូមអនុញ្ញាតវាក្នុង browser។", "The microphone is unavailable. Allow it in the browser."],
  ["សូមបញ្ចូលអត្ថបទ។", "Enter some text."],
  ["សូមជ្រើស ឬថតសំឡេងគំរូជាមុនសិន។", "Choose or record a sample voice first."],
  ["សំឡេងវែងខុសធម្មតា ហើយត្រូវបានកាត់។ សូមសាក seed ផ្សេង។", "The audio ran unusually long and was cut off. Try another seed."],
  ["Engine មានបញ្ហា៖ មិនអាចចាប់ផ្ដើម", "Engine problem: could not start"],
  ["Engine មានបញ្ហា៖ {0}", "Engine problem: {0}"],
  ["រកមិនឃើញឯកសារម៉ូដែល {0} (HTTP {1})", "Model file {0} was not found (HTTP {1})"],
  ["ឯកសារ {0} មិនពេញលេញ។ សូមសាកម្ដងទៀត។", "File {0} is incomplete. Try again."],
  ["Browser នេះមិនគាំទ្រ WebGPU ទេ។ សូមប្រើ Chrome ឬ Edge ជំនាន់ថ្មី។", "This browser does not support WebGPU. Use a recent Chrome or Edge."],
  ["រកមិនឃើញ GPU សម្រាប់ WebGPU ទេ។ សូមបើក Hardware acceleration ក្នុង browser។", "No GPU is available for WebGPU. Turn on hardware acceleration in the browser."],
  ["អត្ថបទ ឬសំឡេងគំរូវែងពេក។", "The text or sample voice is too long."],
  ["ម៉ូដែលមិនទាន់ load ទេ។", "The model is not loaded yet."],
  ["កំពុងដំណើរការ សូមរង់ចាំ។", "Still working. Please wait."],
];

const exact = new Map(PHRASES.filter(([k]) => !k.includes("{0}")));
const patterns = PHRASES.filter(([k]) => k.includes("{0}")).map(([k, en]) =>
  [new RegExp("^" + k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\d\}/g, "(.+?)") + "$"), en]);
const reverse = new Map([...exact].map(([k, en]) => [en, k]));
const KHMER = /[\u1780-\u17ff]/;

/** English from index.html -> Khmer. */
export const toKhmer = (s) => reverse.get(s);

/** Khmer -> English; returns null when there is no translation. */
export function translate(s) {
  if (exact.has(s)) return exact.get(s);
  for (const [re, en] of patterns) {
    const m = s.match(re);
    if (m) return en.replace(/\{(\d)\}/g, (_, i) => m[+i + 1]);
  }
  return null;
}

const SAMPLES = {
  km: "សួស្តី! ខ្ញុំជាសំឡេងដែលបង្កើតដោយ VoxCPM2 នៅក្នុង browser របស់អ្នកផ្ទាល់។",
  en: "Hello! I am a voice made by VoxCPM2, running right inside your own browser.",
};

function start() {
  const USER = "#list p, #voices, textarea, script, style, .lang, .article, [translate=no]";
  const source = new WeakMap(); // node -> { attribute or "text": { km, shown } }
  let lang = navigator.languages?.some((l) => l.startsWith("km")) ? "km" : "en";
  try { lang = localStorage.getItem("lang") || lang; } catch { /* storage blocked */ }

  const show = (node, slot, now, write) => {
    let e = source.get(node);
    if (!e) source.set(node, (e = {}));
    if (e[slot]?.shown !== now) { // the page wrote something new
      const known = toKhmer(now.trim());
      if (known) e[slot] = { km: now.replace(now.trim(), () => known) };
      else if (KHMER.test(now)) e[slot] = { km: now };
      else return void delete e[slot];
    }
    const { km } = e[slot], [, a, core, b] = km.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const out = lang === "en" ? a + (translate(core) ?? core) + b : km;
    e[slot].shown = out;
    if (out !== now) write(out);
  };
  const visit = (root) => {
    const parent = root.nodeType === 1 ? root : root.parentElement;
    if (!parent) return;
    if (root.nodeType === 3) {
      if (!parent.closest(USER)) show(root, "text", root.data, (v) => (root.data = v));
      return;
    }
    if (root.nodeType !== 1 || root.matches(".article")) return;
    for (const at of ["placeholder", "aria-label"])
      if (root.hasAttribute(at)) show(root, at, root.getAttribute(at), (v) => root.setAttribute(at, v));
    root.childNodes.forEach(visit);
  };
  const seen = new MutationObserver((list) => {
    for (const m of list) m.type === "childList" ? m.addedNodes.forEach(visit) : visit(m.target);
    seen.takeRecords(); // ignore our own edits
  });

  const box = Object.assign(document.createElement("div"), { className: "lang" });
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "ភាសា / Language");
  const buttons = [["km", "ខ្មែរ"], ["en", "English"]].map(([id, label]) => {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: label, lang: id });
    b.onclick = () => set(id);
    box.append(b);
    return b;
  });
  (document.getElementById("lang") || document.querySelector("header")).append(box);

  // Long pages have a whole Khmer version in km/, fetched only when it is wanted.
  const article = document.querySelector("main.article"), title = document.title;
  let khmer;
  async function showArticle() {
    if (!article) return;
    if (lang === "km" && !khmer) {
      try {
        const r = await fetch(new URL(`./km/${article.dataset.page}.html`, import.meta.url));
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const html = await r.text();
        if (!khmer) {
          khmer = Object.assign(document.createElement("main"), { className: "article", lang: "km", innerHTML: html });
          article.after(khmer);
        }
      } catch (e) { console.warn("Khmer version did not load", e); }
    }
    const km = lang === "km" && !!khmer; // the language may have changed while loading
    article.hidden = km;
    if (khmer) khmer.hidden = !km;
    document.title = km ? khmer.querySelector("h1").textContent.replace(/ ?VichStudio$/, "") + " · VichStudio" : title;
  }

  function set(id, save = true) {
    lang = id;
    if (save) try { localStorage.setItem("lang", id); } catch { /* storage blocked */ }
    document.documentElement.lang = id;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.lang === id)));
    const text = document.getElementById("text");
    if (text && Object.values(SAMPLES).includes(text.value) && text.value !== SAMPLES[id]) {
      text.value = SAMPLES[id];
      text.dispatchEvent(new Event("input"));
    }
    visit(document.body);
    seen.takeRecords();
    showArticle();
  }
  seen.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "aria-label"] });
  set(lang, false);
}
if (typeof document !== "undefined") start();
