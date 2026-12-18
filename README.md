<div align="center">

# 🌹 Eternal Rose — Love in 117 Languages

**22,186 ways to say *"I love you"* — woven into a living 3D starlight rose with live color themes, floating embers, and a Romantic Glass Studio UI.**

[![Open Live Rose](https://img.shields.io/badge/🌹_Open_Live_Rose-Here_Is_Your_Flower-ff3b7f?style=for-the-badge)](https://varunthej-8630.github.io/here-is-your-flower/)
[![Reel View](https://img.shields.io/badge/📱_Mobile_%2F_9:16_Reel-View_Now-10b981?style=for-the-badge)](https://varunthej-8630.github.io/here-is-your-flower/?reel)
[![Built with Three.js](https://img.shields.io/badge/Three.js-0.170-black?style=for-the-badge&logo=three.js)](https://threejs.org/)
[![Custom GLSL](https://img.shields.io/badge/Shaders-Custom_GLSL-e63956?style=for-the-badge)](src/rose/graphics/roseShaders.ts)
[![Themes](https://img.shields.io/badge/Live_Themes-4_Palettes-f5c878?style=for-the-badge)](src/rose/graphics/themes.ts)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

> *"Love has no language, yet every language knows how to express it."*

<br />

<img src="docs/phase-love.png" alt="Eternal Rose — Crimson and Gold Hero Portrait" width="420" />

</div>

---

## 💌 No Need to Clone — Just Share This Link With Your Loved Ones!

Want to send this rose to someone special? **No coding, no cloning, and no setup needed.** Just copy and send this link:

- **Full-Screen Interactive Rose (Desktop & Laptop):**
  👉 **https://varunthej-8630.github.io/here-is-your-flower/**
- **9:16 Mobile / Reel Studio Layout:**
  👉 **https://varunthej-8630.github.io/here-is-your-flower/?reel**
- **Direct Theme & Personalization URL Parameters:**
  - Themes: `?theme=crimson`, `?theme=blush`, `?theme=sapphire`, or `?theme=champagne`
  - Dedication & Note: `?to=Priya&from=Varun&msg=Forever+Yours`
  - Featured Language: `?lang=Tamil` (or any of the 117 languages)
  - Or click **`💌 personalize`** right inside the app to generate and copy your custom link in one click!

*(Note for repo owner: enable **Settings → Pages → Source: GitHub Actions** once on GitHub and `.github/workflows/deploy.yml` will build & publish the link automatically on every push.)*

They can watch the 35-second bloom, switch color themes live, click anywhere on the rose to trigger a golden sparkle burst, orbit around it, and search for their own native language to fly straight onto those words on the petals.

---

## ✨ What Makes This Redesign Original

Built as a complete **Romantic Glass Studio** redesign on top of the mathematical 22,186-word instanced rose core:

1. **4 Live GPU Color Themes ([`themes.ts`](src/rose/graphics/themes.ts)):** Switch palettes instantaneously in the shader without rebuilding geometry:
   - **Crimson & Gold** *(default)* — deep velvet crimson heart with warm champagne-gold petal rims
   - **Blush & Ruby** — luminous ruby core fading into soft pastel rose tips
   - **Sapphire Galaxy** — bioluminescent indigo-sapphire petals with violet starlight edges
   - **Champagne Pearl** — warm rose-bronze core with ivory-gold pearl tips
2. **3D Starfield, Floating Embers, Falling Petals & Sparkle Bursts ([`atmosphere.ts`](src/rose/graphics/atmosphere.ts)):**
   - **1,400** twinkling 3D stars slowly rotating in the background sky
   - **260** warm bokeh embers drifting upward around the rose
   - **48** glowing rose-petal flakes drifting gently downward
   - **220** interactive burst particles + a **GLSL petal shockwave ripple** whenever you click the rose or press **`✦ sparkle`**
3. **Rose ↔ 3D Heart Morph ([`roseGeometry.ts`](src/rose/graphics/roseGeometry.ts), [`roseShaders.ts`](src/rose/graphics/roseShaders.ts)):**
   - Click **`♥ heart`** in Explore Mode to smoothly morph all `22,186` phrases from the sculpted rose into a **gently beating 3D heart** of 117 languages—and back again!
4. **Personalize Modal, Keepsake Postcard & Soundscape ([`soundscape.ts`](src/rose/audio/soundscape.ts), [`pronunciations.ts`](src/rose/data/pronunciations.ts)):**
   - **`💌 personalize`** builds a shareable URL with custom **To**, **From**, **Proposal/Love Note**, **Theme**, and **Featured Language**
   - **`🔇 / 🔊 sound`** toggles a built-in Web Audio API romantic ambient pad + pentatonic chimes (zero external audio files)
   - **`📸 save`** captures a high-resolution PNG keepsake postcard with your dedication overlay
   - **`🎲 surprise`** + **Pronunciation Guide** lets you hop to random languages and see romanized pronunciations (e.g. *Saranghae*, *Ani ohev otakh*, *Naan unnai kaadhalikkiren*)
   - **Live Bloom Scrubber** manually opens and closes all 52 petals from `0%` to `100%` in real time
5. **Romantic Glass Studio UI ([`index.html`](index.html), [`style.css`](src/style.css), [`ui.js`](src/ui.js)):**
   - Floating glassmorphic HUD with brand badge, dedication pill, live theme swatches, auto-orbit toggle, and multilingual search
   - In `?reel` / `?render` mode, a sleek **Eternal Rose Studio** language ribbon streams phrases in native scripts (replacing the old developer terminal)

---

## 🌟 Interactive Studio Highlights

| Explore Studio & Bloom Slider | Rose ↔ 3D Heart Morph | Mobile Responsive (`390×844`) | Personalize Modal |
| :---: | :---: | :---: | :---: |
| <img src="docs/feature-explore.png" alt="Explore mode with bloom scrubber, falling petals, and dedication pill" width="220" /> | <img src="docs/feature-heart.png" alt="22,186 phrases morphed into a glowing 3D heart" width="220" /> | <img src="docs/feature-mobile.png" alt="Responsive mobile portrait view with full rose framing" width="160" /> | <img src="docs/feature-personalize.png" alt="Personalize modal to create custom shareable links" width="220" /> |
| Full-screen starlight studio with dedication pill & bloom scrubber. | All 22,186 phrases arranged across a volumetric beating 3D heart. | Portrait-aware FOV & responsive flex HUD with zero overlap. | Create custom `?to=`, `?from=`, `?msg=`, `?theme=`, & `?lang=` links. |

---

## 📸 Visual Journey: All 6 Acts of the Intro Video (41s)

Every frame below is rendered live in WebGL from **22,186 instanced text quads** (`52` petals, `5` sepals, `1` stem, and `2` serrated leaves)—and exported identically via `npm run render` / `npm run stills`:

| I. `awakening` (0s – 3s) | II. `roots` (3s – 5.5s) | III. `bloom` & Live Palette (5.5s – 20s) |
| :---: | :---: | :---: |
| <img src="docs/phase-bud.png" alt="Awakening phase — 22,186 phrases gathering from space" width="250" /> | <img src="docs/phase-stem.png" alt="Roots phase — emerald stem and veined leaves growing" width="250" /> | <img src="docs/phase-sapphire.png" alt="Bloom phase — Sapphire iridescence macro glide" width="250" /> |
| Thousands of phrases swirl through floating embers and pack into a glowing rosebud. | The emerald stem, calyx, 5 sepals, and 2 serrated leaves grow word by word. | 52 Fibonacci petals unfurl outer-to-inner while the palette glides through Blush & Sapphire iridescence. |

| IV. `read` (20s – 29.5s) | V. `heart` (29.5s – 35.8s) | VI. `eternal` (35.8s – 41s) |
| :---: | :---: | :---: |
| <img src="docs/phase-read.png" alt="Read phase — Tamil close-up on petals" width="250" /> | <img src="docs/phase-heart.png" alt="Heart phase — 22,186 phrases morphed into a beating 3D heart" width="250" /> | <img src="docs/phase-love.png" alt="Eternal phase — full Crimson and Gold rose with quote" width="250" /> |
| Camera dives onto real petal phrases (**Tamil, Hindi, Korean, Arabic, French**) with pronunciation. | The rose morphs into a beating **3D Heart of 117 Languages** with a golden sparkle burst. | Morphs back to the Crimson & Gold hero rose as the quote fades in, then unlocks **Explore Mode**. |

---

## 🧰 Complete Tech Stack

| Layer | Technology / Library | Role in This Project |
| :--- | :--- | :--- |
| **3D Rendering Engine** | **Three.js** (`^0.170.0`) | `WebGLRenderer`, `InstancedBufferGeometry`, `OrbitControls` (with auto-orbit), `CatmullRomCurve3`, `Raycaster` |
| **Custom GPU Shaders** | **GLSL (Vertex + Fragment)** | Morphing (`scatter → bud → bloom`), quaternion SLERP, live theme blending, click shockwave ripple, un-mirrored backfaces, Fresnel rim glow |
| **Atmospheric Particles** | **Custom `THREE.Points` Shaders** | `1,400` twinkling stars, `260` drifting bokeh embers, `48` falling glowing petals, `220` click-to-burst sparkle particles |
| **Web Audio Soundscape** | **Native Web Audio API** | Synthesized Fmaj9 ambient chord pad + pentatonic chimes with zero external audio assets |
| **Post-Processing** | **Three.js EffectComposer** | `RenderPass` → `UnrealBloomPass` → `OutputPass` with `ACESFilmicToneMapping` |
| **2D Glyph Atlas** | **HTML5 Canvas 2D API** | Measures and shelf-packs all 117 phrases (including RTL scripts) into a mipmapped **4096×4096** texture atlas |
| **Typography** | **Google Noto Fonts + `@fontsource/space-grotesk`** | 20+ Noto script families + `Cormorant Garamond` + `JetBrains Mono` + `Space Grotesk` |
| **Build & Tooling** | **Vite (`^6.0.0`) + TypeScript + CSS** | Instant HMR dev server and portable static production builds (`base: "./"`) |
| **Video & Stills Exporter** | **Puppeteer Core (`^23.0.0`) + FFmpeg** | Deterministic frame-by-frame capture (`render.mjs`) into `1080×1920 @ 30fps` MP4 or PNG stills |

---

## 🧠 How It Works Under the Hood

```mermaid
flowchart LR
    A["languages.ts\n117 'I love you' phrases"] --> B["textAtlas.ts\nLoad 20+ Noto Fonts\nPack 4096x4096 Atlas"]
    B --> C["roseGeometry.ts\n22,186 Instanced Quads\n(52 Petals, 5 Sepals, Stem, 2 Leaves)"]
    C --> D["roseShaders.ts\nGLSL Morph + SLERP\nLive Themes + Burst Wave"]
    E["themes.ts + atmosphere.ts\n4 Palettes, 1,400 Stars,\n260 Embers, 220 Burst Sparks"] --> D
    F["timeline.ts\n35s Camera & Morph Splines"] --> D
    D --> G["main.js + ui.js\nEffectComposer, Bloom,\nGlass HUD & 117-Language Search"]
```

### Instance Breakdown (`src/rose/graphics/roseGeometry.ts`)
- **52 Rose Petals (`19,200` instances):** Arranged with the Fibonacci golden angle (`137.50776°`), featuring spoon-cupping, rolled lip curls, rim ruffles, and a helical inner spiral.
- **2 Arched Leaves (`1,100` instances):** `550` instances per leaf with serrated margins and highlighted midrib/veins.
- **5 Calyx Sepals (`650` instances):** Radial sepals curling outward beneath the petals as the bud opens.
- **Curved Stem (`1,236` instances):** Wrapped along a 5-point `CatmullRomCurve3`.
- **Total:** **`22,186` instanced text quads** drawn in 2 main GPU draw calls (`baseMesh` and `petalMesh`).

---

## 🎮 Interactive Controls

| Input / Control | Action |
| :--- | :--- |
| **Theme Swatches** (top-right) | Switch live between **Crimson & Gold**, **Blush & Ruby**, **Sapphire Galaxy**, and **Champagne Pearl** |
| **`💌 personalize`** | Open the link builder to set **To**, **From**, **Custom Quote**, **Theme**, and **Featured Language** |
| **`♥ heart`** | Smoothly morph all 22,186 phrases between the **3D Rose** and a **beating 3D Heart** |
| **Click Rose / `✦ sparkle`** | Trigger a 3D sparkle particle burst and shader ripple across the petals |
| **`🔊 / 🔇 sound`** | Toggle built-in Web Audio API ambient pad and interactive chimes |
| **`📸 save`** | Download a high-resolution PNG keepsake postcard with your dedication |
| **`🎲 surprise`** | Fly to a random language on the petals with romanized pronunciation |
| **Bloom Slider** (bottom-center) | Scrub petal openness live between `0%` (tight bud) and `100%` (full bloom) |
| **Drag / Scroll** | Orbit around the 3D rose and zoom smoothly (`0.35` – `16`) |
| **Search Bar** (or type anywhere) | Search any of the 117 languages by name, pronunciation, or native phrase (`tamil`, `saranghae`, `사랑해`) to fly straight to it |
| **`⟳ orbit`** | Toggle gentle auto-rotation in Explore Mode |
| **`Esc` / `overview`** | Fly smoothly back to the full rose portrait |
| **`Space` / `replay`** | Replay the 35-second bloom animation |
| **`F` / `⤢`** | Toggle fullscreen |

---

## 💻 Run, Build & Deploy Locally

### Prerequisites
- **[Node.js](https://nodejs.org/) 18+**
- Internet access on first load (to load Google Noto fonts)
- *(Optional, for MP4 video export)* **Google Chrome** or **Microsoft Edge** + **[FFmpeg](https://ffmpeg.org/)**

### Commands
```bash
# 1. Clone & install dependencies
git clone https://github.com/varunthej-8630/here-is-your-flower.git
cd here-is-your-flower
npm install

# 2. Run local dev server -> http://localhost:5173/ (or ?reel)
npm run dev

# 3. Build static production site -> dist/
npm run build

# 4. Export deterministic 1080x1920 MP4 reel or PNG stills
npm run render
npm run stills
```

### Deploy Live Link (GitHub Pages)
1. Go to **Settings → Pages → Build and deployment → Source** in [`varunthej-8630/here-is-your-flower`](https://github.com/varunthej-8630/here-is-your-flower) and select **GitHub Actions**.
2. Every push to `main` automatically runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) and publishes the site to `https://varunthej-8630.github.io/here-is-your-flower/`.

---

## 🛠 Project Structure

```text
rose-of-117-languages/
├── index.html                        # Romantic Glass Studio layout & Google Noto font imports
├── vite.config.js                    # Vite config (base: "./")
├── render.mjs                        # Puppeteer + FFmpeg deterministic frame-by-frame exporter
├── docs/                             # Phase screenshots embedded in this README
├── .github/workflows/deploy.yml      # GitHub Pages auto-deploy workflow
└── src/
    ├── main.js                       # Three.js scene, themes, click-to-burst, Explore Mode & search
    ├── ui.js                         # Live counters, phase chips, act label & language ribbon
    ├── style.css                     # Glassmorphic theme-aware styling
    └── rose/
        ├── audio/soundscape.ts       # Web Audio API ambient pad & pentatonic chimes
        ├── data/
        │   ├── languages.ts          # 117 languages, phrases, font mappings, and RTL flags
        │   └── pronunciations.ts     # Romanized pronunciation guide for non-Latin scripts
        └── graphics/
            ├── themes.ts             # 4 live color palettes (Crimson, Blush, Sapphire, Champagne)
            ├── atmosphere.ts         # 1,400 stars, 260 embers, 48 falling petals & 220 burst sparks
            ├── textAtlas.ts          # 4096x4096 Canvas 2D multi-script glyph atlas
            ├── roseGeometry.ts       # Procedural 22,186-quad rose & 3D heart target buffers
            ├── roseShaders.ts        # Custom GLSL morph, heart-beat, theme, ripple & anti-mirror shaders
            └── timeline.ts           # 35s camera spline & morph timing curves
```

---

## 🙏 Credits, Contributions & License

This project builds upon and credits the original open-source creators:

- **Original Project & Concept — [Rohit · CodeSmash](https://github.com/RohitN22595):** Created [`RohitN22595/rose-of-117-languages`](https://github.com/RohitN22595/rose-of-117-languages) — the interactive 3D word-rose showcase, spotlight phrase zooms, explore search, and deterministic Puppeteer/FFmpeg exporter ([`LICENSE`](LICENSE)).
- **Core Procedural Rose & Language Data — Rishi Sharma:** Created the MIT-licensed `src/rose/` procedural Fibonacci petal geometry, 117-language dataset, and base shaders ([`src/rose/LICENSE`](src/rose/LICENSE)).
- **Romantic Glass Studio Redesign — [Varun Thej (`varunthej-8630`)](https://github.com/varunthej-8630/here-is-your-flower):** Redesigned the full UI/UX into a Romantic Glass Studio (removing the coder terminal), added 4 live GPU color themes (`Crimson & Gold`, `Blush & Ruby`, `Sapphire Galaxy`, `Champagne Pearl`), a `1,400`-star 3D starfield, `260` drifting bokeh embers, `48` falling glowing petals, `220` click-to-burst sparkle particles with a GLSL shockwave ripple, Rose ↔ 3D Heart morph, Web Audio ambient soundscape, Personalize & Share link builder, Keepsake PNG postcard export, romanized pronunciation guide, live bloom scrubber, and updated documentation.

Licensed under the [MIT License](LICENSE) (original copyright notices preserved in [`LICENSE`](LICENSE) and [`src/rose/LICENSE`](src/rose/LICENSE)).
