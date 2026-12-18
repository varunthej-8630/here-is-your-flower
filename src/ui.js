import { LANGUAGES } from "./rose/data/languages";
import { getPronunciation } from "./rose/data/pronunciations";

const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------- Glass studio language ribbon script
let RIBBON = [];
export function buildLog(spots, spotStart, spotDur, finalAt, heartAt = 29.5) {
  const L = [
    [0.05, `<div class="ribbon-row accent"><span class="lang">✦ Noto Typography</span><span class="phrase">20+ global scripts ready</span></div>`],
    [0.3, `<div class="ribbon-row accent"><span class="lang">✦ 4096² Atlas</span><span class="phrase">117 phrases packed</span></div>`],
  ];

  const t0 = 0.55, t1 = 5.2;
  LANGUAGES.forEach((l, i) => {
    const t = t0 + ((t1 - t0) * i) / LANGUAGES.length;
    L.push([
      t,
      `<div class="ribbon-row"><span class="lang">${esc(l.name)}</span><span class="phrase" dir="${l.rtl ? "rtl" : "ltr"}">${esc(l.phrase)}</span></div>`,
    ]);
  });

  L.push([3.0, `<div class="ribbon-row done"><span class="lang">✦ Roots & Leaves</span><span class="phrase">1,236 stem · 1,100 leaf · 650 sepal phrases</span></div>`]);
  L.push([5.5, `<div class="ribbon-row accent"><span class="lang">✦ Unfurling</span><span class="phrase">19,200 Fibonacci spiral petal words</span></div>`]);
  L.push([11.0, `<div class="ribbon-row accent"><span class="lang">✦ Live Palette</span><span class="phrase">Blush & Sapphire iridescence</span></div>`]);

  spots.forEach((s, i) => {
    L.push([
      spotStart + i * spotDur,
      `<div class="ribbon-row accent"><span class="lang">Now Reading · ${esc(s.name)}</span><span class="phrase" dir="${s.rtl ? "rtl" : "ltr"}">${esc(s.phrase)}</span></div>`,
    ]);
  });

  L.push([heartAt, `<div class="ribbon-row accent"><span class="lang">♥ Heart Morph</span><span class="phrase">22,186 phrases forming a beating 3D heart</span></div>`]);
  L.push([finalAt, `<div class="ribbon-row done"><span class="lang">✓ Eternal Rose</span><span class="phrase">22,186 phrases · 117 languages · 1 rose</span></div>`]);
  RIBBON = L.sort((a, b) => a[0] - b[0]);
}

const ACT_LABELS = [
  [0, "Act I · Awakening"],
  [3.0, "Act II · Roots & Leaves"],
  [5.5, "Act III · The Unfurling"],
  [20.0, "Act IV · Spoken Across Worlds"],
  [29.5, "Act V · Heart of 117 Languages"],
  [35.8, "Act VI · Eternal Bloom"],
];

const VISIBLE_ROWS = 8;
let lastKey = "";

export function updateUI(t, snap, duration, extra) {
  $("sent").textContent = snap.sentenceCount.toLocaleString("en-US");
  $("langs").textContent = String(snap.languageCount);

  const chips = [...document.querySelectorAll("#chips span")];
  let cur = -1;
  chips.forEach((c, i) => {
    const on = t >= parseFloat(c.dataset.from);
    c.classList.toggle("on", on);
    if (on) cur = i;
  });
  chips.forEach((c, i) => c.classList.toggle("now", i === cur));

  const s = Math.floor(Math.min(t, duration));
  $("timer").textContent = `00:${String(s).padStart(2, "0")}`;
  $("progress").style.width = `${Math.min(100, (t / duration) * 100)}%`;

  const actEl = $("actLabel");
  if (actEl) {
    let act = ACT_LABELS[0][1];
    for (const [sec, label] of ACT_LABELS) {
      if (t >= sec) act = label;
    }
    if (actEl.textContent !== act) actEl.textContent = act;
  }

  const q = extra.quote;
  $("quote").style.opacity = q.toFixed(3);
  $("quote").style.transform = `translateY(${(1 - q) * 10}px)`;

  const spot = $("spot");
  if (extra.spot && extra.spot.alpha > 0.001) {
    if ($("spotLang").textContent !== extra.spot.name) {
      $("spotLang").textContent = extra.spot.name;
      $("spotNative").textContent = extra.spot.phrase;
      $("spotNative").style.fontFamily = extra.spot.fontFamily;
      $("spotNative").dir = extra.spot.rtl ? "rtl" : "ltr";
      $("spotPron").textContent = getPronunciation(extra.spot.name) || "";
    }
    spot.style.opacity = extra.spot.alpha.toFixed(3);
    spot.style.transform = `translateY(${(1 - extra.spot.alpha) * 12}px)`;
  } else {
    spot.style.opacity = "0";
  }

  let n = 0;
  while (n < RIBBON.length && RIBBON[n][0] <= t) n++;
  const key = String(n);
  if (key !== lastKey) {
    lastKey = key;
    const rows = RIBBON.slice(Math.max(0, n - VISIBLE_ROWS), n).map((r) => r[1]);
    $("log").innerHTML = rows.join("");
  }
}
