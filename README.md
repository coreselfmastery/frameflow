# FrameFlow — Linux AI Motion Video Studio

**FrameFlow** is a Linux-native, fast-paced motion-design video editor and AI director. Provide any channel prompt and topic, add your Gemini API key, and FrameFlow generates a sentence-by-sentence visual storyboard with **kinetic motion-design captions**, **6 animated procedural backgrounds**, **spoken-matched stock photography**, **8 cinematic transitions**, and **34 synthesized sound effects + 5 procedural BGM loops** — then renders crisp `1080p` / `9:16` MP4 videos locally using Playwright + FFmpeg.

## Features

- **Any Channel & Niche**: Describe any channel style (Tech, True Crime, History, Business, Science, Finance, Productivity) with custom visual palettes (`Noir Gold`, `Cyber Cyan`, `Crimson Dossier`, `Emerald Growth`, `Electric Violet`, `Editorial Slate`).
- **Fast Sentence-to-Scene Pacing**: Automatically splits narration into rapid 2–3s visual beats so every spoken sentence triggers a fresh motion-design graphic or transition.
- **Kinetic Motion-Design Captions**: Word-by-word GSAP-animated captions (`Pop Highlight`, `Kinetic Stack`, `Slide Sweep`) rendered inside safe zones — no static subtitle bars.
- **25+ Motion Builders & Multi-Stage Chapter Cards**: Animated gauges (`meter`), redacted reveals (`redacted`), split-screen stock + callouts (`split_screen`), timelines, kinetic quotes, bar/donut/curve charts, and multi-stage chapter cards.
- **Spoken-Matched Stock Photography**: Automatically queries Openverse & Wikimedia Commons (plus optional Pexels API key) to match real imagery to each spoken sentence.
- **34 SFX + 5 BGM Procedural Audio Engine**: Pure NumPy/SciPy synthesis mixed with automatic voiceover ducking.
- **Linux Studio GUI + CLI**: Lightweight local web GUI (`frameflow gui`) and CLI (`frameflow render`, `frameflow config`).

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
