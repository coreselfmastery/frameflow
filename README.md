# FrameFlow — Linux AI Motion Video Studio

**FrameFlow** is a Linux-native, fast-paced motion-design video editor and AI director. Provide any channel prompt and topic, add your Gemini API key, and FrameFlow generates a sentence-by-sentence visual storyboard with **kinetic motion-design captions**, **Three.js 3D scenes**, **scroll-stop hooks**, **live-typing terminals**, **6 animated procedural backgrounds**, **spoken-matched stock photography**, **22 cinematic transitions**, and **65 synthesized sound effects + 10 procedural BGM loops with a beat-synced smart mixer** — then renders crisp `1080p` / `9:16` MP4 videos locally using Playwright + FFmpeg.

> Building videos as an AI agent? Read **[AGENTS.md](AGENTS.md)** — the complete, copy-paste pipeline recipe (storyboard schema, VO post-processing, render caching, QA loop, and the full builder/3D/SFX reference).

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

## License

MIT
