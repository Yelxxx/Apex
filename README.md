<div align="center">

<img src="./public/icons/favicon.svg" alt="APEX Saranggola Kite" width="84" height="84" />

# ▲ A P E X

### *Think rare. Fly higher. Break the atmosphere.*

**A retro pixel-art, Filipino-flavored rarity trivia game where your *saranggola* (kite) climbs from a *Bahay Kubo* backyard all the way past the event horizon.**

[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=07111d)](https://react.dev/)
[![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline_Ready-4ade80?style=flat-square&logo=pwa&logoColor=07111d)](#install-as-an-app-pwa)
[![1v1 Versus](https://img.shields.io/badge/Multiplayer-1v1_WebRTC-ff3b5c?style=flat-square&logo=webrtc&logoColor=white)](#custom-1v1-versus-duels)
[![Deploy on Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](#deploy-on-vercel)

</div>

---

## What is APEX?

Everyone knows **Adobo**, **LeBron James**, and **Apple** — and that's exactly why they'll barely lift your kite off the roof.

In **APEX**, you have **25 seconds** per prompt to type the **rarest valid answer** you can think of. The more obscure your pick, the harder your *saranggola* pops, dashes upward, and tears through a seamless `680vh` vertical pixel sky — from grounded Filipino landmarks into deep space and beyond.

> **Inspired by *Krillion***, flipped skyward with Pinoy soul, 8-bit synth SFX, hidden joke answers, and live 2-kite friend duels.

---

## By the Numbers

| **239** Prompts | **10,837** Answers | **485** Hidden Secrets | **11,322** Total Picks |
| :---: | :---: | :---: | :---: |
| `80 PH` · `159 General` · `Mixed` | `25–86` valid answers per prompt | `2+` out-of-the-box Easter Eggs each | Zero repeats with Shuffle Bag |

---

## Rarity & Launch Power

Every valid answer triggers a rarity-scaled **kite pop, shockwave, pixel spark burst, and upward dash**:

| Rarity | Kite Glow | Typical Boost | Vibe |
| :--- | :---: | :---: | :--- |
| **COMMON** | Gray `#9ca3af` | `+50 m – 85 m` | Safe pick — barely clears the mango tree |
| **UNCOMMON** | Green `#4ade80` | `+160 m – 270 m` | Solid climb past Rizal Monument |
| **RARE** | Cyan `#38bdf8` | `+620 m – 1.0 km` | Clears Makati & BGC skyline towers |
| **EPIC** | Purple `#c084fc` | `+3.7 km – 5.4 km` | Turbo surge past Mt. Apo & hot air balloons |
| **MYTHIC** | Gold `#facc15` | `+16.8 km – 24.5 km` | Supernova 360° spin straight into Cosmos |
| **SECRET** | Pink `#ff66c4` | **`+29.5 km – 33.3 km`** | Hidden out-of-the-box Easter Eggs & custom quips! |

---

## The Climb — 7 Seamless Sky-to-Galaxy Zones

Your *saranggola* climbs continuously along one unbroken vertical canvas (with a synced right-edge altitude ruler on desktop and a live progress bar on mobile):

| Altitude | Zone | Pixel Scenery |
| :--- | :--- | :--- |
| `0 m – 100 m` | 🏠 **GROUND** | *Bahay Kubo*, Philippine flag, mango tree & neighborhood rooftops |
| `100 m – 450 m` | 🗿 **MONUMENTS** | Rizal Monument & Quezon Memorial Shrine rooted on the horizon |
| `450 m – 1.5 km` | 🏙️ **SKYLINE** | Makati & BGC towers piercing the dusk clouds |
| `1.5 km – 8 km` | ☁️ **ATMOSPHERE** | Mt. Apo peaks, soaring Philippine Eagle & hot air balloon |
| `8 km – 30 km` | 🪐 **COSMOS** | Retro rocket, cratered Moon & ringed pixel planet |
| `30 km – 80 km` | ☄️ **DEEP SPACE** | Glowing nebula, shooting comet, Mars & hovering UFO |
| `80 km – ∞` | 🌌 **GALAXY** | Spiral galaxy & glowing black hole event horizon *(never hard-caps!)* |

---

## Features

- **Unlimited Play + Category Packs** — Play **5** or **10 rounds** endlessly in **PH**, **GENERAL**, or **MIXED** mode with a 25s timer, unlimited retries until time runs out, and an automatic 5s rest countdown between rounds.
- **No-Repeat Shuffle Bag** — Uses `crypto.getRandomValues` + per-category `localStorage` shuffle bags so you cycle through the entire deck before repeats appear, while keeping Color/Shape/Country themes spaced out within a match.
- **485 Secret Easter Eggs** — Every single prompt hides at least **2 cheeky, out-of-the-box secret answers** (think *"My Ex"* for famously cold, *"Tilapia"* for ice cream flavors, or *"Flying Ipis"* for things that fly) with custom witty quips and a secret 8-bit fanfare.
- **Anti-Cheat `TAB` / `TAP` Autocomplete** — Suggestions only unlock once your **first 3+ letters match an exact starting prefix** — zero fuzzy fishing, zero mid-word leaks, and Secret Easter Eggs are never spoiled.
- **Custom 1v1 Versus Duels** — Private *Invite-a-Friend* matches powered by zero-backend WebRTC (`PeerJS`). Share a **6-letter room code** or **1-tap invite link**, race **two climbing kites live** side-by-side on synchronized prompts, and settle bragging rights by highest total altitude.
- **Night & Sunny Day Themes** — Toggle between CRT-scanlined starry **Night Mode** and bright blue-sky **Sunny Day Mode** (with a radiant pixel sun and dynamic mobile status bar colors).
- **Krillion-Inspired Post-Match Charts** — Review your run on a watermarked **Bell Curve** percentile chart, an interactive flipped **Ascent Log**, your **Bearing** rank, and a 1-click **Share Card**.
- **Code-Split & Mobile-First** — Lazy-loaded prompt banks, secrets, and `PeerJS` keep initial mobile load light (~89 KB gzipped JS) with `100dvh`, notch safe areas, and no iOS input auto-zoom.

---

## Install as an App (PWA)

APEX is a full **Progressive Web App** with custom pixel-art icons and a build-stamped offline Service Worker:

- **Android / Desktop Chrome & Edge:** Click **`⬇ INSTALL APEX APP`** right on the start screen (or use the browser address bar install icon).
- **iPhone / iPad (Safari):** Tap **Share → Add to Home Screen**.
- **Offline Solo Ready:** Once visited, all 239 prompts, 11,322 answers, pixel fonts, and synth SFX work **100% offline** in Solo Mode! *(1v1 Versus requires an internet connection.)*

---

## Quick Start

```bash
# 1. Clone the repo
git clone https://github.com/Yelxxx/Apex.git
cd Apex

# 2. Install dependencies
npm install

# 3. Start local dev server
npm run dev

# 4. Build & preview production PWA bundle
npm run build
npm run preview
```

### Deploy on Vercel

1. Push your branch to GitHub.
2. Import the repository in [Vercel](https://vercel.com/) — Vite build settings (`npm run build` → `dist`) are detected automatically.
3. [`vercel.json`](./vercel.json) is already configured with proper `Cache-Control` headers for `/sw.js`, `/manifest.webmanifest`, and immutable `/assets/*`.

---

## Project Structure

```text
Apex/
├── public/
│   ├── icons/                # Pixel-art Saranggola PNG (192, 512, maskable, Apple) & SVG icons
│   ├── manifest.webmanifest  # Standalone PWA manifest
│   └── sw.js                 # Offline-first Service Worker template (auto-stamped on build)
├── src/
│   ├── components/
│   │   ├── AscentScene.jsx   # 680vh continuous sky-to-galaxy world, dual kites & rarity FX
│   │   ├── AscentCharts.jsx  # Bell Curve, interactive Ascent Log & Bearing rank
│   │   └── VersusSummary.jsx # Lazy-loaded 1v1 Duel podium & round-by-round breakdown
│   ├── data/
│   │   ├── config.js         # Lightweight altitude tiers, rarity colors & pack metadata
│   │   ├── promptLoader.js   # Cached lazy loader + idle background prefetcher
│   │   ├── prompts.js        # Merges all 239 prompts & expanded answer banks
│   │   └── easterEggs.js     # Merges all 485 hidden secret answers & quips
│   ├── utils/
│   │   ├── scoring.js        # Normalization, fuzzy matching, 3-letter prefix hints & shuffle bag
│   │   ├── pvp.js            # Lazy-loaded PeerJS WebRTC custom 1v1 rooms & auto-reconnect
│   │   └── sound.js          # Zero-asset 8-bit Web Audio synthesizer SFX
│   ├── styles/pixel.css      # Retro CRT Dark & Sunny Light themes + responsive mobile UI
│   ├── App.jsx               # Solo & 1v1 Versus state machine, HUD & PWA install prompt
│   └── main.jsx              # React 19 entry + production Service Worker registration
├── vite.config.js            # Vendor/data chunking + automatic PWA precache stamper
└── vercel.json               # Production PWA & static asset caching headers
```

---

<div align="center">

**Fly your *saranggola* past the event horizon. 🪁✨**

</div>
