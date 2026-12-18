import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "./style.css";

import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

import { LANGUAGES } from "./rose/data/languages";
import { getPronunciation } from "./rose/data/pronunciations";
import { createLanguageTextAtlas } from "./rose/graphics/textAtlas";
import { buildRoseGeometryBuffers, PART_PETAL } from "./rose/graphics/roseGeometry";
import { createRoseMaterial, applyThemeToMaterial } from "./rose/graphics/roseShaders";
import { createAtmosphere } from "./rose/graphics/atmosphere";
import { THEMES, THEME_ORDER, sampleIntroTheme } from "./rose/graphics/themes";
import { createSoundscape } from "./rose/audio/soundscape";
import { evaluateTimeline, sampleCameraCurve } from "./rose/graphics/timeline";
import { updateUI, buildLog } from "./ui.js";

// ---------------------------------------------------------------- timeline
// 0 → 20s    awakening, roots, bloom, macro and orbit (with smooth live palette transitions)
// 20 → 29.5  "read": camera zooms onto real phrases on the petals
// 29.5 → 35.8 "heart": rose morphs into the beating 3D Heart of 117 Languages + burst
// 35.8 → 41.0 "eternal": morphs back to full rose portrait, quote reveal
// then (live page only) explore mode
const SPOT_LANGS = ["Tamil", "Hindi", "Korean", "Arabic", "French"];
const SPOT_START = 20.0;
const SPOT_DUR = 1.9;
const SPOT_END = SPOT_START + SPOT_LANGS.length * SPOT_DUR; // 29.5
const HEART_START = 29.5;
const HEART_END = 35.8;
const ROSE_END = 20.0;
const DURATION = 41.0;

const QS = new URLSearchParams(location.search);
const RENDER_MODE = QS.has("render");
const FULL = !RENDER_MODE && !QS.has("reel");
if (RENDER_MODE) document.body.classList.add("render");
if (FULL) document.body.classList.add("full");

const initialThemeParam = QS.get("theme");
let themeLocked = Boolean(initialThemeParam && THEMES[initialThemeParam]);
let currentThemeId = themeLocked ? initialThemeParam : "crimson";

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const escHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------------------------------------------------------------- personalization state
const customState = {
  to: (QS.get("to") || "").trim().slice(0, 40),
  from: (QS.get("from") || "").trim().slice(0, 40),
  msg: (QS.get("msg") || "").trim().slice(0, 160),
  lang: (QS.get("lang") || "").trim(),
};

function applyPersonalizationToDOM() {
  const dedEl = document.getElementById("dedication");
  const quoteEl = document.getElementById("quote");
  if (dedEl) {
    const parts = [];
    if (customState.to) parts.push(`For ${customState.to}`);
    if (customState.from) parts.push(`From ${customState.from}`);
    if (parts.length > 0) {
      dedEl.textContent = parts.join(" · ");
      dedEl.hidden = false;
    } else {
      dedEl.hidden = true;
    }
  }
  if (quoteEl) {
    if (customState.msg) {
      const fromLine = customState.from ? `<span class="quote-from">— ${escHtml(customState.from)}</span>` : "";
      quoteEl.innerHTML = `${escHtml(customState.msg)}${fromLine}`;
    } else {
      quoteEl.innerHTML = "Love has no language,<br />yet every language knows how to express it.";
    }
  }
}

// ---------------------------------------------------------------- spotlight phrases
function phraseTexture(lang, glowHex = "#ff4687") {
  const fs = 150;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  ctx.font = `500 ${fs}px ${lang.fontFamily}`;
  const textW = Math.ceil(ctx.measureText(lang.phrase).width);
  const padX = 260, H = Math.round(fs * 3.0);
  c.width = textW + padX * 2; c.height = H;
  ctx.filter = "blur(46px)";
  ctx.fillStyle = "rgba(6, 1, 4, 0.9)";
  ctx.fillRect(padX * 0.55, H * 0.2, c.width - padX * 1.1, H * 0.6);
  ctx.filter = "none";
  ctx.font = `500 ${fs}px ${lang.fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = lang.rtl ? "rtl" : "ltr";
  ctx.shadowColor = glowHex;
  ctx.shadowBlur = 34;
  ctx.fillStyle = "#fff";
  ctx.fillText(lang.phrase, c.width / 2, H * 0.53);
  ctx.shadowBlur = 0;
  ctx.fillText(lang.phrase, c.width / 2, H * 0.53);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, aspect: c.width / H, textFrac: textW / c.width, textH: (fs * 1.25) / H };
}

function makeSpot(metadata, roseGroup, langIndex, wantAz, glowHex) {
  const lang = LANGUAGES[langIndex];
  const pick = (strict) => {
    let best = null, bestScore = -Infinity;
    for (const m of metadata) {
      if (m.languageIndex !== langIndex) continue;
      if (strict && m.partType !== PART_PETAL) continue;
      const p = m.bloomPos;
      const rh = Math.hypot(p.x, p.z);
      if (strict && (p.y < -0.1 || rh < 0.6)) continue;
      let d = Math.abs(Math.atan2(p.z, p.x) - wantAz) % (Math.PI * 2);
      if (d > Math.PI) d = Math.PI * 2 - d;
      const score = rh * 0.8 + p.y * 0.3 - d * 0.7;
      if (score > bestScore) { bestScore = score; best = p; }
    }
    return best;
  };
  const best = pick(true) || pick(false) || new THREE.Vector3(1, 0.5, 0);
  const normal = new THREE.Vector3(best.x, 0, best.z);
  if (normal.lengthSq() < 1e-6) normal.set(1, 0, 0);
  normal.normalize();
  normal.y = 0.45;
  normal.normalize();
  const { tex, aspect, textFrac, textH } = phraseTexture(lang, glowHex);
  let tw = 0.5;
  const th = (tw / textFrac / aspect) * textH;
  if (th > 0.15) tw *= 0.15 / th;
  const w = tw / textFrac, h = w / aspect;
  const frame = tw / 0.43;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, color: new THREE.Color("#fff0eb"), opacity: 0 }),
  );
  mesh.position.copy(best).addScaledVector(normal, 0.05);
  mesh.lookAt(mesh.position.clone().add(normal));
  mesh.renderOrder = 10;
  mesh.visible = false;
  roseGroup.add(mesh);
  return { lang, langIndex, mesh, normal, frame };
}

// ---------------------------------------------------------------- scene
async function init() {
  applyPersonalizationToDOM();

  const vp = document.getElementById("viewport");
  const size = () => [vp.clientWidth, vp.clientHeight];
  let [W, H] = size();
  const canvas = document.getElementById("gl");

  const theme0 = THEMES[currentThemeId];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme0.bgHex);
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.02, 90);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: RENDER_MODE, powerPreference: "high-performance" });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(W, H, false);
  renderer.setClearColor(new THREE.Color(theme0.bgHex), 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), theme0.bloomStrength, 0.48, 0.60);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const atmosphere = createAtmosphere(theme0, pixelRatio);
  scene.add(atmosphere.group);

  const soundscape = createSoundscape();

  const roseGroup = new THREE.Group();
  scene.add(roseGroup);

  const atlas = await createLanguageTextAtlas(renderer);
  const data = buildRoseGeometryBuffers(atlas.entries);
  const plane = new THREE.PlaneGeometry(1, 1);
  const mkGeom = (buf) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = plane.index;
    g.setAttribute("position", plane.getAttribute("position"));
    g.setAttribute("uv", plane.getAttribute("uv"));
    g.instanceCount = buf.count;
    const set = (n, a, k) => g.setAttribute(n, new THREE.InstancedBufferAttribute(a, k));
    set("aUvRect", buf.uvRect, 4);
    set("aScatterPosScale", buf.scatterPosScale, 4);
    set("aBudPosAspect", buf.budPosAspect, 4);
    set("aBudRot", buf.budRot, 4);
    set("aBloomPosLayer", buf.bloomPosLayer, 4);
    set("aBloomRot", buf.bloomRot, 4);
    set("aColorPart", buf.colorPart, 4);
    set("aBudColorSeed", buf.budColorSeed, 4);
    set("aTiming", buf.timing, 2);
    set("aHeartPos", buf.heartPos, 3);
    set("aHeartRot", buf.heartRot, 4);
    return g;
  };
  const material = createRoseMaterial(atlas.texture, theme0);
  const baseMesh = new THREE.Mesh(mkGeom(data.base), material);
  const petalMesh = new THREE.Mesh(mkGeom(data.petals), material);
  baseMesh.frustumCulled = petalMesh.frustumCulled = false;
  baseMesh.renderOrder = 0;
  petalMesh.renderOrder = 1;
  roseGroup.add(baseMesh, petalMesh);

  // ---- live theme switcher & dynamic intro theme sampler
  const themeBar = document.getElementById("themeBar");
  const introThemeScratch = {
    ...THEMES.crimson,
    core: THEMES.crimson.core.clone(),
    mid: THEMES.crimson.mid.clone(),
    tip: THEMES.crimson.tip.clone(),
    bud: THEMES.crimson.bud.clone(),
    foliage: THEMES.crimson.foliage.clone(),
    glow: THEMES.crimson.glow.clone(),
    emberPrimary: THEMES.crimson.emberPrimary.clone(),
    emberSecondary: THEMES.crimson.emberSecondary.clone(),
    starTint: THEMES.crimson.starTint.clone(),
  };

  function applyThemeObject(t) {
    scene.background.set(t.bgHex);
    renderer.setClearColor(t.bgHex, 1);
    bloomPass.strength = t.bloomStrength;
    applyThemeToMaterial(material, t);
    atmosphere.setTheme(t);
  }

  function setTheme(id, lock = true) {
    const t = THEMES[id];
    if (!t) return;
    if (lock) themeLocked = true;
    currentThemeId = id;
    const root = document.documentElement.style;
    root.setProperty("--bg", t.bgHex);
    root.setProperty("--accent", t.accentHex);
    root.setProperty("--accent-soft", t.accentSoftHex);
    root.setProperty("--mint", t.mintHex);
    applyThemeObject(t);
    if (themeBar) {
      for (const btn of themeBar.querySelectorAll(".theme-dot")) {
        btn.classList.toggle("active", btn.dataset.theme === id);
      }
    }
  }

  if (themeBar) {
    themeBar.innerHTML = THEME_ORDER.map((id) => {
      const t = THEMES[id];
      return `<button class="theme-dot ${id === currentThemeId ? "active" : ""}" data-theme="${id}" title="${t.label}" aria-label="${t.label}" style="background:${t.swatch}"></button>`;
    }).join("");
    themeBar.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-theme]");
      if (btn) {
        setTheme(btn.dataset.theme, true);
        soundscape.playChime(THEME_ORDER.indexOf(btn.dataset.theme));
      }
    });
  }
  setTheme(currentThemeId, themeLocked);

  const spots = SPOT_LANGS.map((name, i) => {
    const s = makeSpot(data.metadata, roseGroup, LANGUAGES.findIndex((l) => l.name === name), 0.9 + i * 1.25, theme0.accentHex);
    s.start = SPOT_START + i * SPOT_DUR;
    return s;
  });
  buildLog(spots.map((s) => s.lang), SPOT_START, SPOT_DUR, HEART_END + 0.3, HEART_START);

  const desiredPos = new THREE.Vector3(), desiredTarget = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const wp = new THREE.Vector3(), wn = new THREE.Vector3();
  let lastT = null;
  let burstStrength = 0;
  let introHeartBurstDone = false;

  function triggerSparkleBurst(worldPoint, chimeStep) {
    const origin = worldPoint ? worldPoint.clone() : new THREE.Vector3(0, 0.35, 0);
    atmosphere.triggerBurst(origin);
    roseGroup.worldToLocal(origin);
    material.uniforms.uBurstOrigin.value.copy(origin);
    burstStrength = 1.0;
    material.uniforms.uBurst.value = 1.0;
    soundscape.playChime(chimeStep);
  }

  const setFov = (fov) => { if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } };
  const fovAt = (t) => {
    const baseFov = 30 + 12 * smooth(6.0, 9.0, t) - 8 * smooth(HEART_END, HEART_END + 2.2, t) + (FULL ? 4 : 0);
    if (!FULL || camera.aspect >= 0.95) return baseFov;
    // Keep horizontal FOV generous on narrow portrait phones so petals & 3D heart never clip
    const minHFov = THREE.MathUtils.degToRad(46);
    const neededVFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(minHFov / 2) / Math.max(0.42, camera.aspect)));
    return Math.min(64, Math.max(baseFov, neededVFov));
  };
  const roseRotAt = (t) => (t >= 16.5 ? (t - 16.5) * 0.068 : Math.sin(t * 0.25) * 0.03);

  function introHeartAt(t) {
    if (t < HEART_START || t > HEART_END) return 0;
    return smooth(HEART_START, HEART_START + 1.6, t) * (1 - smooth(HEART_END - 1.5, HEART_END, t));
  }

  function setUniforms(t, snap, bloomOverride = null, heartProgress = 0) {
    const u = material.uniforms;
    u.uTime.value = t;
    u.uGatherProgress.value = snap.gatherProgress;
    u.uStemProgress.value = snap.stemProgress;
    u.uBloomProgress.value = bloomOverride !== null ? bloomOverride : snap.bloomProgress;
    u.uMacroDim.value = snap.macroDim;
    u.uHeartProgress.value = heartProgress;
  }

  // ---- scripted reel (also used frame by frame for MP4/stills export)
  function renderAt(t) {
    const snap = evaluateTimeline(Math.min(t, ROSE_END));
    const introHeart = introHeartAt(t);

    if (!themeLocked && t < DURATION) {
      const blended = sampleIntroTheme(t, introThemeScratch);
      applyThemeObject(blended);
      if (themeBar) {
        for (const btn of themeBar.querySelectorAll(".theme-dot")) {
          btn.classList.toggle("active", btn.dataset.theme === blended.id);
        }
      }
    }

    setUniforms(t, snap, null, introHeart);

    // Deterministic burst ripple during Heart Morph peak (works identically in live intro and render.mjs)
    if (t >= HEART_START + 1.1 && t <= HEART_START + 2.4) {
      const age = (t - (HEART_START + 1.1)) / 1.3;
      material.uniforms.uBurstOrigin.value.set(0, 0.25, 0);
      material.uniforms.uBurst.value = Math.max(0, 1 - age);
      if (!introHeartBurstDone && !RENDER_MODE) {
        introHeartBurstDone = true;
        atmosphere.triggerBurst(new THREE.Vector3(0, 0.3, 0));
        soundscape.playChime(4);
      }
    } else if (burstStrength <= 0.001) {
      material.uniforms.uBurst.value = 0;
    }

    atmosphere.update(t, 1 / 30);
    roseGroup.rotation.y = roseRotAt(t);
    roseGroup.updateMatrixWorld(true);

    let follow = 5.8;
    let spotInfo = null;
    if (t < ROSE_END) {
      sampleCameraCurve(t, desiredPos, desiredTarget);
    } else if (t < SPOT_END) {
      const i = Math.min(spots.length - 1, Math.floor((t - SPOT_START) / SPOT_DUR));
      const s = spots[Math.max(0, i)];
      const local = clamp01((t - s.start) / SPOT_DUR);
      s.mesh.getWorldPosition(wp);
      wn.copy(s.normal).transformDirection(roseGroup.matrixWorld);
      const dist = s.frame * (1.12 - 0.2 * smooth(0, 1, local));
      desiredPos.copy(wp).addScaledVector(wn, dist).add(new THREE.Vector3(0, 0.04, 0));
      desiredTarget.copy(wp);
      follow = 3.6;
    } else if (t < HEART_END) {
      desiredPos.set(0, 0.45, 8.2).applyQuaternion(roseGroup.quaternion);
      desiredTarget.set(0, 0.2, 0);
      follow = 2.6;
    } else {
      sampleCameraCurve(25, desiredPos, desiredTarget);
      follow = 2.0;
    }

    for (const s of spots) {
      const a = smooth(s.start - 0.15, s.start + 0.45, t) * (1 - smooth(s.start + SPOT_DUR - 0.35, s.start + SPOT_DUR + 0.05, t));
      s.mesh.visible = a > 0.001;
      s.mesh.material.opacity = a;
      s.mesh.scale.setScalar(0.85 + 0.15 * a);
      if (a > 0.001 && (!spotInfo || a > spotInfo.alpha)) spotInfo = { ...s.lang, alpha: a };
    }

    const dt = lastT === null ? -1 : t - lastT;
    if (dt <= 0 || dt > 0.25) {
      camera.position.copy(desiredPos);
      lookAt.copy(desiredTarget);
    } else {
      const k = 1.0 - Math.exp(-dt * follow);
      camera.position.lerp(desiredPos, k);
      lookAt.lerp(desiredTarget, k);
    }
    lastT = t;
    setFov(fovAt(t));
    camera.lookAt(lookAt);

    composer.render();
    updateUI(t, snap, DURATION, { spot: spotInfo, quote: smooth(HEART_END + 0.4, HEART_END + 2.0, t) });
  }

  window.renderAt = renderAt;
  window.DURATION = DURATION;

  if (RENDER_MODE) {
    renderAt(0);
    window.__ready = true;
    return;
  }

  // ================================================================ live page
  const fit = () => {
    if (FULL) {
      [W, H] = size();
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      renderer.setSize(W, H, false);
      composer.setSize(W, H);
      bloomPass.setSize(W, H);
    } else {
      const s = Math.min(window.innerWidth / 720, window.innerHeight / 1280);
      document.getElementById("stage").style.transform = `scale(${s})`;
    }
  };
  fit();
  window.addEventListener("resize", fit);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 0.35;
  controls.maxDistance = 16;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.65;
  controls.enabled = false;

  let mode = "intro";
  let start = performance.now();
  let quoteFade = 1;
  const settledSnap = evaluateTimeline(ROSE_END);
  let focus = null;
  let flying = false;
  let heartTarget = 0;
  let heartProgress = 0;
  let manualBloom = null;
  let didInitialFeaturedFly = false;
  const flyPos = new THREE.Vector3(), flyTarget = new THREE.Vector3();
  const searchCache = new Map();

  const ui = {
    personalize: document.getElementById("personalize"),
    heart: document.getElementById("heart"),
    burst: document.getElementById("burst"),
    sound: document.getElementById("sound"),
    save: document.getElementById("save"),
    skip: document.getElementById("skip"),
    replay: document.getElementById("replay"),
    fs: document.getElementById("fs"),
    overview: document.getElementById("overview"),
    orbit: document.getElementById("orbit"),
    surprise: document.getElementById("surprise"),
    bloomRange: document.getElementById("bloomRange"),
    bloomVal: document.getElementById("bloomVal"),
    explore: document.getElementById("explore"),
    q: document.getElementById("q"),
    results: document.getElementById("results"),
  };

  function getHeartCameraPos() {
    return new THREE.Vector3(0, 0.45, 8.2).applyQuaternion(roseGroup.quaternion);
  }

  function setHeartMode(on) {
    heartTarget = on ? 1 : 0;
    ui.heart.classList.toggle("active", on);
    if (on && focus) {
      focus.mesh.visible = false;
      focus = null;
    }
    if (on) {
      // Frame the 3D heart squarely from its front face in world space
      flyTo(getHeartCameraPos(), new THREE.Vector3(0, 0.2, 0));
      triggerSparkleBurst(new THREE.Vector3(0, 0.3, 0), 4);
    } else {
      sampleCameraCurve(25, desiredPos, desiredTarget);
      flyTo(desiredPos, desiredTarget);
      triggerSparkleBurst(new THREE.Vector3(0, 0.3, 0), 1);
    }
  }

  function enterExplore() {
    if (mode === "explore") return;
    mode = "explore";
    setTheme(currentThemeId, false);
    const p0 = camera.position.clone(), l0 = lookAt.clone();
    renderAt(DURATION);
    for (const s of spots) s.mesh.visible = false;
    camera.position.copy(p0);
    controls.target.copy(l0);
    camera.lookAt(l0);
    document.body.classList.add("exploring");

    if (!didInitialFeaturedFly && customState.lang) {
      didInitialFeaturedFly = true;
      const idx = LANGUAGES.findIndex((l) => fold(l.name) === fold(customState.lang));
      if (idx >= 0) {
        focusLanguage(idx);
        return;
      }
    }
    sampleCameraCurve(25, desiredPos, desiredTarget);
    flyTo(desiredPos, desiredTarget);
  }

  function replay() {
    if (focus) { focus.mesh.visible = false; focus = null; }
    heartTarget = 0;
    heartProgress = 0;
    manualBloom = null;
    introHeartBurstDone = false;
    ui.heart.classList.remove("active");
    ui.bloomRange.value = "100";
    ui.bloomVal.textContent = "100%";
    mode = "intro";
    flying = false;
    controls.enabled = false;
    document.body.classList.remove("exploring");
    start = performance.now();
    lastT = null;
    quoteFade = 1;
  }

  function flyTo(pos, target) {
    flyPos.copy(pos);
    flyTarget.copy(target);
    flying = true;
    controls.enabled = false;
  }

  function overview() {
    if (focus) focus.mesh.visible = false;
    focus = null;
    if (heartTarget > 0.5) {
      flyTo(getHeartCameraPos(), new THREE.Vector3(0, 0.2, 0));
    } else {
      sampleCameraCurve(25, desiredPos, desiredTarget);
      flyTo(desiredPos, desiredTarget);
    }
  }

  function focusLanguage(langIndex) {
    if (mode !== "explore") enterExplore();
    if (heartTarget > 0.5) {
      heartTarget = 0;
      ui.heart.classList.remove("active");
    }
    if (focus) focus.mesh.visible = false;
    const local = roseGroup.worldToLocal(camera.position.clone());
    const wantAz = Math.atan2(local.z, local.x);
    const key = `${currentThemeId}:${langIndex}:${Math.round(wantAz * 2)}`;
    let s = searchCache.get(key);
    if (!s) { s = makeSpot(data.metadata, roseGroup, langIndex, wantAz, THEMES[currentThemeId].accentHex); searchCache.set(key, s); }
    focus = s;
    s.mesh.visible = true;
    s.mesh.material.opacity = 0;
    s.mesh.getWorldPosition(wp);
    wn.copy(s.normal).transformDirection(roseGroup.matrixWorld);
    flyTo(wp.clone().addScaledVector(wn, s.frame * 1.05).add(new THREE.Vector3(0, 0.04, 0)), wp.clone());
    triggerSparkleBurst(wp, langIndex);
    ui.results.innerHTML = "";
    ui.q.value = s.lang.name;
    ui.q.blur();
  }

  // ---- save PNG keepsake postcard
  function saveKeepsake() {
    composer.render();
    const out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(canvas, 0, 0);

    const t = THEMES[currentThemeId];
    const grad = ctx.createLinearGradient(0, out.height * 0.72, 0, out.height);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(5,2,5,0.86)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, out.height * 0.72, out.width, out.height * 0.28);

    const scale = out.height / 1080;
    ctx.textAlign = "center";
    const line1 = customState.msg || "Love has no language, yet every language knows how to express it.";
    ctx.font = `italic 500 ${Math.round(34 * scale)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillStyle = "#fdf5f7";
    ctx.shadowColor = t.accentHex;
    ctx.shadowBlur = 18;
    ctx.fillText(line1, out.width / 2, out.height - Math.round(78 * scale));
    ctx.shadowBlur = 0;

    const subParts = [];
    if (customState.to) subParts.push(`For ${customState.to}`);
    if (customState.from) subParts.push(`From ${customState.from}`);
    const line2 = subParts.length ? `${subParts.join(" · ")}  ·  Eternal Rose (117 Languages)` : "Eternal Rose · 22,186 phrases in 117 languages";
    ctx.font = `500 ${Math.round(15 * scale)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = t.accentSoftHex;
    ctx.fillText(line2, out.width / 2, out.height - Math.round(38 * scale));

    const a = document.createElement("a");
    a.download = "eternal-rose-keepsake.png";
    a.href = out.toDataURL("image/png");
    a.click();
    soundscape.playChime(5);
  }

  // ---- personalize modal
  const modal = {
    backdrop: document.getElementById("modalBackdrop"),
    close: document.getElementById("pClose"),
    to: document.getElementById("pTo"),
    from: document.getElementById("pFrom"),
    msg: document.getElementById("pMsg"),
    theme: document.getElementById("pTheme"),
    lang: document.getElementById("pLang"),
    url: document.getElementById("pUrl"),
    copy: document.getElementById("pCopy"),
    reset: document.getElementById("pReset"),
    apply: document.getElementById("pApply"),
  };

  if (modal.lang) {
    for (const l of LANGUAGES) {
      const opt = document.createElement("option");
      opt.value = l.name;
      opt.textContent = `${l.name} — ${l.phrase}`;
      modal.lang.appendChild(opt);
    }
  }

  function buildShareUrl() {
    const p = new URLSearchParams();
    if (modal.to.value.trim()) p.set("to", modal.to.value.trim());
    if (modal.from.value.trim()) p.set("from", modal.from.value.trim());
    if (modal.msg.value.trim()) p.set("msg", modal.msg.value.trim());
    if (modal.theme.value && modal.theme.value !== "crimson") p.set("theme", modal.theme.value);
    if (modal.lang.value) p.set("lang", modal.lang.value);
    const qs = p.toString();
    return `${location.origin}${location.pathname}${qs ? `?${qs}` : ""}`;
  }

  function syncModalUrl() {
    modal.url.value = buildShareUrl();
  }

  function openPersonalizeModal() {
    modal.to.value = customState.to;
    modal.from.value = customState.from;
    modal.msg.value = customState.msg;
    modal.theme.value = currentThemeId;
    modal.lang.value = customState.lang;
    syncModalUrl();
    modal.backdrop.classList.add("open");
    modal.backdrop.setAttribute("aria-hidden", "false");
  }

  function closePersonalizeModal() {
    modal.backdrop.classList.remove("open");
    modal.backdrop.setAttribute("aria-hidden", "true");
  }

  [modal.to, modal.from, modal.msg, modal.theme, modal.lang].forEach((el) => {
    el?.addEventListener("input", syncModalUrl);
    el?.addEventListener("change", syncModalUrl);
  });

  modal.copy?.addEventListener("click", async () => {
    syncModalUrl();
    try {
      await navigator.clipboard.writeText(modal.url.value);
      modal.copy.textContent = "✓ Copied!";
      setTimeout(() => { modal.copy.textContent = "Copy Link"; }, 1800);
    } catch {
      modal.url.select();
    }
  });

  modal.reset?.addEventListener("click", () => {
    modal.to.value = "";
    modal.from.value = "";
    modal.msg.value = "";
    modal.theme.value = "crimson";
    modal.lang.value = "";
    syncModalUrl();
  });

  modal.apply?.addEventListener("click", () => {
    customState.to = modal.to.value.trim();
    customState.from = modal.from.value.trim();
    customState.msg = modal.msg.value.trim();
    customState.lang = modal.lang.value;
    setTheme(modal.theme.value || "crimson");
    applyPersonalizationToDOM();
    history.replaceState(null, "", buildShareUrl());
    closePersonalizeModal();
    if (customState.lang) {
      const idx = LANGUAGES.findIndex((l) => l.name === customState.lang);
      if (idx >= 0) focusLanguage(idx);
    }
    triggerSparkleBurst(new THREE.Vector3(0, 0.35, 0), 3);
  });

  modal.close?.addEventListener("click", closePersonalizeModal);
  modal.backdrop?.addEventListener("click", (e) => {
    if (e.target === modal.backdrop) closePersonalizeModal();
  });

  // ---- click canvas to burst sparkles on rose
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hitPlane = new THREE.Plane();
  const hitPoint = new THREE.Vector3();
  let downX = 0, downY = 0;

  canvas.addEventListener("pointerdown", (e) => {
    downX = e.clientX;
    downY = e.clientY;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    hitPlane.setFromNormalAndCoplanarPoint(camDir.negate(), new THREE.Vector3(0, 0.3, 0));
    if (raycaster.ray.intersectPlane(hitPlane, hitPoint)) {
      if (hitPoint.length() > 3.2) hitPoint.set(0, 0.35, 0);
      triggerSparkleBurst(hitPoint);
    } else {
      triggerSparkleBurst(new THREE.Vector3(0, 0.35, 0));
    }
  });

  // ---- search with pronunciation preview
  let active = 0;
  function renderResults() {
    const q = fold(ui.q.value.trim());
    if (!q) { ui.results.innerHTML = ""; return; }
    const hits = LANGUAGES.map((l, i) => ({ l, i }))
      .filter(({ l }) => fold(l.name).includes(q) || fold(l.phrase).includes(q) || fold(getPronunciation(l.name) || "").includes(q))
      .sort((a, b) => fold(a.l.name).indexOf(q) - fold(b.l.name).indexOf(q))
      .slice(0, 7);
    active = Math.min(active, Math.max(0, hits.length - 1));
    ui.results.innerHTML = hits.length
      ? hits.map(({ l, i }, k) => {
          const pron = getPronunciation(l.name);
          const label = pron ? `${l.name} (${pron})` : l.name;
          return `<button data-i="${i}" class="${k === active ? "act" : ""}"><span>${escHtml(label)}</span><em style="font-family:${l.fontFamily.replace(/"/g, "'")}" dir="${l.rtl ? "rtl" : "ltr"}">${escHtml(l.phrase)}</em></button>`;
        }).join("")
      : `<div class="none">no language found</div>`;
  }
  ui.q.addEventListener("input", () => { active = 0; renderResults(); });
  ui.q.addEventListener("focus", renderResults);
  ui.q.addEventListener("keydown", (e) => {
    const btns = [...ui.results.querySelectorAll("button")];
    if (e.key === "ArrowDown") { active = Math.min(btns.length - 1, active + 1); renderResults(); e.preventDefault(); }
    else if (e.key === "ArrowUp") { active = Math.max(0, active - 1); renderResults(); e.preventDefault(); }
    else if (e.key === "Enter" && btns[active]) focusLanguage(+btns[active].dataset.i);
    else if (e.key === "Escape") { ui.q.value = ""; ui.results.innerHTML = ""; ui.q.blur(); overview(); }
    e.stopPropagation();
  });
  ui.results.addEventListener("mousedown", (e) => {
    const b = e.target.closest("button");
    if (b) { e.preventDefault(); focusLanguage(+b.dataset.i); }
  });

  // ---- button bindings
  ui.personalize?.addEventListener("click", openPersonalizeModal);
  ui.heart?.addEventListener("click", () => setHeartMode(heartTarget < 0.5));
  ui.burst?.addEventListener("click", () => triggerSparkleBurst(new THREE.Vector3(0, 0.35, 0)));
  ui.sound?.addEventListener("click", () => {
    const on = soundscape.toggle();
    ui.sound.textContent = on ? "🔊 sound" : "🔇 sound";
    ui.sound.classList.toggle("active", on);
  });
  ui.save?.addEventListener("click", saveKeepsake);
  ui.skip?.addEventListener("click", enterExplore);
  ui.replay?.addEventListener("click", replay);
  ui.overview?.addEventListener("click", overview);
  ui.orbit?.addEventListener("click", () => {
    controls.autoRotate = !controls.autoRotate;
    ui.orbit.classList.toggle("active", controls.autoRotate);
  });
  ui.surprise?.addEventListener("click", () => {
    let idx = Math.floor(Math.random() * LANGUAGES.length);
    if (focus && LANGUAGES.length > 1 && idx === focus.langIndex) {
      idx = (idx + 1) % LANGUAGES.length;
    }
    focusLanguage(idx);
  });
  ui.bloomRange?.addEventListener("input", () => {
    const val = Number(ui.bloomRange.value);
    manualBloom = val / 100;
    ui.bloomVal.textContent = `${val}%`;
    if (heartTarget > 0.5) {
      heartTarget = 0;
      ui.heart.classList.remove("active");
    }
  });
  ui.fs?.addEventListener("click", () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()));

  window.addEventListener("keydown", (e) => {
    if (modal.backdrop?.classList.contains("open")) {
      if (e.key === "Escape") closePersonalizeModal();
      return;
    }
    if (e.target === ui.q) return;
    if (e.code === "Space") { e.preventDefault(); replay(); }
    else if (e.key === "f" || e.key === "F") ui.fs.click();
    else if (e.key === "Escape") overview();
    else if (e.key === "/" || (mode === "explore" && e.key.length === 1 && /\p{L}/u.test(e.key))) {
      if (mode !== "explore") enterExplore();
      ui.q.focus();
      if (e.key === "/") e.preventDefault();
    }
  });

  // ---- frame loop
  let prev = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    if (burstStrength > 0) {
      burstStrength = Math.max(0, burstStrength - dt * 1.15);
      material.uniforms.uBurst.value = burstStrength;
    }

    if (mode === "intro") {
      const t = (now - start) / 1000;
      if (t >= DURATION) enterExplore();
      else renderAt(t);
    }
    if (mode === "explore") {
      const t = DURATION + (now - start) / 1000;
      const diff = heartTarget - heartProgress;
      if (Math.abs(diff) > 0.001) {
        heartProgress += diff * Math.min(1, dt * 2.6);
      } else {
        heartProgress = heartTarget;
      }

      setUniforms(t, settledSnap, manualBloom, heartProgress);
      atmosphere.update(t, dt);

      if (flying) {
        const k = 1 - Math.exp(-dt * 3.2);
        camera.position.lerp(flyPos, k);
        controls.target.lerp(flyTarget, k);
        camera.lookAt(controls.target);
        if (camera.position.distanceTo(flyPos) < 0.01 && controls.target.distanceTo(flyTarget) < 0.01) {
          flying = false;
          controls.enabled = true;
        }
      } else {
        const prevAuto = controls.autoRotate;
        if (focus) controls.autoRotate = false;
        controls.update();
        controls.autoRotate = prevAuto;
      }

      if (focus) focus.mesh.material.opacity = Math.min(1, focus.mesh.material.opacity + dt * 2.5);
      quoteFade = Math.max(0, quoteFade - dt * 0.8);
      setFov(fovAt(DURATION));
      composer.render();
      updateUI(DURATION, settledSnap, DURATION, {
        spot: focus ? { ...focus.lang, alpha: focus.mesh.material.opacity } : null,
        quote: focus || heartProgress > 0.15 ? 0 : quoteFade,
      });
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

init();
