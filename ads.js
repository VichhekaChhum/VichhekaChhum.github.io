// Google does not allow ads on content that is mainly in an unsupported language, and Khmer
// is not on its list, so ads load only while the page is shown in English.
const account = document.querySelector('meta[name="google-adsense-account"]')?.content;
const slots = JSON.parse(document.querySelector('meta[name="ad-slots"]')?.content || "{}");
let loaded = false;

function update() {
  const english = document.documentElement.lang === "en";
  for (const el of document.querySelectorAll(".ad")) {
    const id = slots[el.dataset.slot];
    el.hidden = !(account && id && english);
    if (el.hidden || el.querySelector("ins")) continue;
    if (!loaded) {
      loaded = true;
      document.head.append(Object.assign(document.createElement("script"), {
        async: true, crossOrigin: "anonymous",
        src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${account}`,
      }));
    }
    const ins = Object.assign(document.createElement("ins"), { className: "adsbygoogle", style: "display:block" });
    Object.assign(ins.dataset, { adClient: account, adSlot: id, adFormat: "auto", fullWidthResponsive: "true" });
    el.append(ins);
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }
}
if (account) {
  update();
  new MutationObserver(update).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
}
