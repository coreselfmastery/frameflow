# FrameFlow — InstaBox-First Linux AI Motion Video Studio

**FrameFlow** is a Linux-native, fast-paced motion-design video editor and AI director. Provide any channel prompt and topic, add your Gemini API key, and FrameFlow generates a sentence-by-sentence visual storyboard with **kinetic motion-design captions**, **Three.js 3D scenes**, **scroll-stop hooks**, **live-typing terminals**, **6 animated procedural backgrounds**, **spoken-matched stock photography**, **22 cinematic transitions**, and **65 synthesized sound effects + 10 procedural BGM loops with a beat-synced smart mixer** — then renders crisp `1080p` / `9:16` MP4 videos locally using Playwright + FFmpeg.

## InstaBox-first (the mandate)

FrameFlow is built **InstaBox-first**: its primary deployment target is an [InstaBox](https://instabox.sh) sandbox VM — a fresh Linux box with an AI agent (Claude Code / Codex / OpenCode) at the keyboard and nobody at the screen. The whole repo is written to be **the agent's operating manual**, not just a tool:

- **[AGENTS.md](AGENTS.md)** — the end-to-end agent pipeline recipe (storyboard schema, VO post-processing, render caching, QA loop, full builder/3D/SFX reference).
- **[SKILLS.md](SKILLS.md)** — the shot recipe book & creative direction contract: think as a Director first, then write bespoke motion code, never template picks.

The two demos below were produced exactly that way — **one prompt in, finished MP4 out**, inside an InstaBox. If you are an agent that just cloned this repo into a box: read `AGENTS.md`, then `SKILLS.md`, reproduce `demo/2min_vertical/` and `projects/creative_demo/` first, and only then direct new videos.

## Features

- **Three.js 3D Motion Layer**: 15 seek-deterministic WebGL presets (`tunnel`, `cubes`, `ring`, `swarm`, `gpu_grid`, `datastream`, `core`, `city`, `helix`, `wormhole`, `globe`, `particles_text`, `terrain`, `circuit`, `orbitals`) rendered under the DOM stage in software WebGL — no GPU required. See `engine/rt3d.js`.
- **Scroll-Stop Hooks & Terminal Scenes**: `feed_scroll` (fake social feed slams to a halt) and `terminal_type` (live-typing terminal with status chips) builders built for retention-first reels.
- **Any Channel & Niche**: Describe any channel style (Tech, True Crime, History, Business, Science, Finance, Productivity) with custom visual palettes (`Noir Gold`, `Cyber Cyan`, `Crimson Dossier`, `Emerald Growth`, `Electric Violet`, `Editorial Slate`).
- **Fast Sentence-to-Scene Pacing**: Automatically splits narration into rapid 2–3s visual beats so every spoken sentence triggers a fresh motion-design graphic or transition.
- **Kinetic Motion-Design Captions**: Word-by-word GSAP-animated captions (`Pop Highlight`, `Kinetic Stack`, `Slide Sweep`, `Word Chip`, `Neon Glow`, `Karaoke Fill`, `Bounce Type`, `Box Punch`, `Split Flap`) rendered inside safe zones — no static subtitle bars.
- **41 Motion Builders & Multi-Stage Chapter Cards**: Animated gauges (`meter`), redacted reveals (`redacted`), split-screen stock + callouts (`split_screen`), timelines, kinetic quotes, bar/donut/curve charts, cold-open hooks (`hook_glitch`, `hook_question`), physics drops (`physics_drop`), confetti CTAs, and multi-stage chapter cards.
- **22 Cinematic Transitions**: 11 core (`whipLeft` … `spinWipe`) plus 11 extension transitions (`pixelDissolve`, `liquidSwipe`, `warpSpeed`, `prismSplit`, `dotMatrix`, `clockWipe`, `shutterFan`, `magnify`, `tileFlip`, `smokeOut`, `dataCorrupt`).
- **Canvas FX Layer**: Deterministic confetti bursts, sparks, shockwaves, and particle-text rendered above the stage (`engine/rtx.js`).
- **Spoken-Matched Stock Photography**: Automatically queries Openverse & Wikimedia Commons (plus optional Pexels API key) to match real imagery to each spoken sentence.
- **65 SFX + 10 BGM Procedural Audio Engine**: Pure NumPy/SciPy synthesis, beat-phase-aligned BGM with BPM sidecars, sidechain pump, section energy automation, and automatic voiceover ducking.
- **Linux Studio GUI + CLI + Agent Pipeline**: Lightweight local web GUI (`frameflow gui`), CLI (`frameflow render`, `frameflow config`, `frameflow smoke`), and a resumable multi-agent pipeline (`frameflow agent`) that any AI agent can drive end-to-end.

## Demos — made by the engine, inside an InstaBox

Two real, unedited production videos ship with every release (attached to the [v3.0.0 release](https://github.com/coreselfmastery/frameflow/releases/tag/v3.0.0)):

| Demo | What it proves | Where the code lives |
|---|---|---|
| **`faceless_engine_2min_vertical.mp4`** (2:04, 1080×1920) | The full agent pipeline: 27 beats auto-split at silences, word-level timing, re-hooks every 15s, the bundled `video-studio-pro` kit + bespoke renderers, QA loop that caught 2 real bugs mid-build | `demo/2min_vertical/` (see its `README_DEMO.md`) |
| **`frameflow_v2_creative_demo_main.mp4`** (0:33, 1080×1920) | Creative range beyond templates: a **space-science** reel with 5 bespoke `custom` code beats + 6 declarative component/camera beats | `projects/creative_demo/` (`make_demo.py` → `run_demo.mjs`) |

### The 2-minute vertical demo

<p><img src="demo/stills/vertical_hook.jpg" width="180"> <img src="demo/stills/vertical_jsoncards.jpg" width="180"> <img src="demo/stills/vertical_barrace.jpg" width="180"></p>

Hook punch-headline · stage-1 JSON cards · stack bar-race — every frame driven by the word-level VO clock.

### The creative demo (any topic, not just tech)

<p><img src="demo/stills/creative_hook.jpg" width="180"> <img src="demo/stills/creative_mid.jpg" width="180"> <img src="demo/stills/creative_end.jpg" width="180"></p>

Bespoke 3D fly-through hook · declarative component stage · payoff endcard — agent-authored scene code, zero templates.

## Linux Installation

Requires **Linux** (Ubuntu / Debian / Pop!_OS / Mint / Arch / Fedora) with Node.js 20+, Python 3, FFmpeg, and Chromium.

```bash
git clone https://github.com/coreselfmastery/frameflow.git
cd frameflow
./install.sh
```

Ensure `~/.local/bin` is on your `PATH` (e.g. `export PATH="$HOME/.local/bin:$PATH"`).

## Quick Start

1. **Launch the Linux Studio GUI**:
   ```bash
   frameflow gui
   ```
   *(Or run `npm start` inside the repository folder and open `http://127.0.0.1:3847`.)*

2. **Add your Gemini API Key**:
   - Open **API Keys & Setup** in the GUI sidebar and save your `GEMINI_API_KEY` (stored locally in `~/.frameflow/config.json` with `0600` permissions), or set via CLI:
   ```bash
   frameflow config --gemini-key YOUR_GEMINI_API_KEY
   ```

3. **Create & Render Any Channel Video**:
   - Enter a **Channel Prompt** and **Episode Topic**, select format (`Fast Vertical Reel ~30s`, `60s Short`, or `16:9 Documentary`), click **Generate AI Beat Plan**, tweak any beat if desired, and click **Render Video**.

4. **CLI Render (Headless)**:
   ```bash
   frameflow render demo_fast --local-tts
   ```

5. **Reproduce the demos (the InstaBox way)**:
   ```bash
   # 2-min vertical demo (stage-by-stage, headless)
   cd demo/2min_vertical && cat README_DEMO.md

   # creative demo (full agent pipeline: storyboard → VO → scenes → render → mix → QA)
   python3 projects/creative_demo/make_demo.py
   node projects/creative_demo/run_demo.mjs
   ```

## What's new in v3.1.0

**The full-capability fix release** (Kokoro local TTS + no more flat videos):

- **LOCAL Kokoro TTS, always** — `engine/tts_kokoro.py` (Kokoro-82M on torch CPU) is
  now the one and only narrator. No Gemini, no z-ai, no espeak. Voice via
  `channel.voice` (bm_george / bf_emma / af_heart / af_bella...). Batch synth,
  silence-compression + loudnorm post-chain built in.
- **Runtime dispatch fix** — v3.0 scenes loaded only the React runtime, which
  silently collapsed ~34 of the 41 builders into one generic hero view. Scenes now
  load BOTH runtimes: classic (rt.js/rtx.js/rtxt.js — full builder catalog, FF3D,
  22 transitions) + React (custom code / declarative components), dispatched per
  beat. React scenes get real transitions again.
- **WebGL hard gates** — browser-level probe + per-scene `__gl3dStatus`: a dead 3D
  layer now aborts the render loudly instead of shipping a 3D-less video.
- **Capability audit** — `frameflow audit <project>` + pipeline step 0 gate: 3D
  coverage ≥40% (hard), bespoke ≥40%, builder/transition variety, captions, BGM,
  HOOK/CTA structure, Kokoro voice. Flat storyboards cannot render.
- **MacroMechanics flagship** — `projects/macro_mechanics`: finance niche,
  22 beats / 76s, audit 100/100 (100% 3D, 10 bespoke, 16 builders, 20
  transitions), Kokoro bm_george narration, full brand kit in `brand/`, plus
  EP02 storyboard and a 50-episode production slate.
- **Batch production** — `engine/batch_produce.mjs` renders a project queue
  sequentially with resume + per-project status.

## What's new in v3.0.0

- **React + Three.js scene components** (`engine/rt_react_3d.mjs`, `engine/scene_components.mjs`): 12 composable 3D stages + 11 camera rigs as declarative JSON (`components` + `camera` per beat), bundled to a single self-contained runtime via esbuild (`engine/vendor/rt3d_bundle.js`).
- **Agent-authored custom scenes**: beats may carry `code` (bespoke scene JS), `components`, or `camera` — flowing straight into `SCENE(spec)`.
- **Creative-recipe book** (`recipes/` + `SKILLS.md`): camera fly-throughs, GSAP springs, shader glow, kinetic type, custom-scene examples.
- **QC tooling** (`engine/qc.mjs`, `engine/qc_stats.py`): keyframe extraction + report to close the self-critique loop.
- **Bundled `video-studio-pro` kit**: recipes, transitions, openpencil SVG stage, QA audit gates — used end-to-end by the 2-min demo.
- **Two demo projects** committed with full build scripts (`demo/2min_vertical/`, `projects/creative_demo/`).
- Engine fixes: missing `SCENE3D_STYLES`/`BGM_STYLES` theme exports, scene HTML asset paths back to self-contained `file://` (renderer + smoke load scenes without an HTTP server).

## License

MIT
