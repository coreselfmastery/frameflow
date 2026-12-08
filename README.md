# FrameFlow — InstaBox-Only Linux AI Motion Video Studio

**FrameFlow** is a Linux-native, fast-paced motion-design video engine and AI director.
Write a storyboard, and FrameFlow produces a finished `1080x1920` MP4 reel with
**real Three.js 3D scenes**, **React declarative component stages**, **41 motion
builders**, **22 cinematic transitions**, **9 kinetic caption styles**, **local
Kokoro-82M narration**, a **65-SFX + 10-BGM beat-synced soundtrack**, **word-synced
captions**, and a **hard capability gate** that refuses to ship a flat, lazy video —
then renders it deterministically with Playwright + SwiftShader WebGL + FFmpeg,
**fully offline**.

> **v3.2 headline:** production runs **only inside an InstaBox sandbox VM** — an
> agent's own sandbox is *blocked in code* (`engine/vm_guard.mjs`). Combined with
> v3.1's Kokoro-always TTS and the 100-point capability audit, this fixes the three
> failure modes that used to ruin agent-made videos: **no 3D, no local voice, and
> "my own sandbox" renders**.

---

## The 3 iron rules (v3.2)

| Rule | Enforcement |
|---|---|
| **1. InstaBox VM only.** No agent ever renders video in its own sandbox. | `engine/vm_guard.mjs` detects the InstaBox machine signatures (`/data/frameflow`, `~/MACHINE.md`) and **hard-fails** `render` / `batch_produce` / `agent` anywhere else, printing the exact exec-API command to use instead. Every `run_report.json` is stamped with the host it was made on. |
| **2. Kokoro, always.** The narrator is local `Kokoro-82M` on torch CPU — no cloud TTS, no espeak. | `engine/tts_kokoro.py` is the only VO path; `engine/gen_vo.mjs` calls it directly. Same studio voice on any box, fully offline. |
| **3. Full capability, always.** Every video uses the whole engine — 3D on (nearly) every beat, ≥8 builders, ≥6 transitions, captions ON, BGM + SFX, hook + CTA, 12+ beats. | `engine/capability_audit.mjs` scores the storyboard **0–100 before a single frame renders** and the pipeline **refuses to render failing storyboards**. |

---

## Full capability map — everything FrameFlow can do

### 1. Storyboard system — `projects/<name>/scripts.json`

The storyboard is the single source of truth. One JSON describes a whole video:

```jsonc
{
  "episodeTitle": "…",
  "format": "reel_60s",              // 1080x1920; "wide" → 1920x1080
  "kineticCaptions": true,            // word-synced captions derive from beat text
  "videoKey": "macro_ep01",           // output/build key
  "channel": {
    "name": "@MacroMechanics",        // watermark + endcard brand
    "themePreset": "noir_gold",       // 6 visual themes
    "captionStyle": "karaokeFill",    // 9 caption styles
    "bgmStyle": "bgm_cinematic_dark", // 10-track procedural BGM bank
    "voice": "bm_george",             // LOCAL Kokoro voice
    "ttsSpeed": 1.0                   // 0.7–1.4
  },
  "beats": [
    {
      "id": "b01",                    // unique; VO filename derives from it
      "chapter": "HOOK",              // HUD chip + audit structure check
      "text": "Voiceover line.",      // captions + Kokoro narration derive from it
      "builder": "hook_glitch",       // 41 builders (table below)
      "trans": "flashCut",            // transition INTO this beat
      "pad": 0.16,                    // scene dur = voDur + pad
      "params": {                     // builder-specific + ANY of:
        "three": { "preset": "tunnel", "speed": 3.4 },  // classic-runtime 3D layer
        "components": [ { "name": "holo_panels", "params": { "panels": 5 } } ], // React 3D stage
        "camera": { "move": "vertigo", "fov": [44, 76] }, // 3D camera rig
        "code": "FF.mountHTML(…); FF.stage3d(…); FF.finish();" // fully bespoke
      }
    }
  ]
}
```

Duration arithmetic is exact: `scene.dur = vo_wav_duration + pad`; beats with empty
text are visual-only (`dur = pad`); long beats auto-split into sub-beats. Beats map
1:1 to scene HTML files — **22 beats = 22 scenes = 22 cuts**.

### 2. The 41 motion builders

Every beat picks one builder from the catalog — the visual grammar of a reel:

| Group | Builders |
|---|---|
| **Hook mechanics** | `hook_glitch` (giant word slam + RGB split), `hook_question` (question → answer reveal), `feed_scroll` (fake social feed accelerates then SLAMS to a halt — the scroll-stop), `countdown`, `title_drop` (camera shake), `kinetic_words`, `shatter_text` (text explodes into shards), `physics_drop` (Matter.js real physics: items rain and collide) |
| **Data & charts** | `statcount` (odometer counter), `barchart`, `donut`, `curvechart`, `meter` (gauge needle sweep), `cascade` (big-number ledger), `formula` (equation builder), `timeline` (phase rail), `compare` (two-column), `flow` (left→right flow cards), `step` (numbered steps), `feature_grid`, `reelsplit` (two-stat split) |
| **Atmosphere & docs** | `redacted` (classified-file redaction reveal), `terminal_type` (live-typing terminal + status chips — cmd/ok/dim/err lines), `stock` (full-bleed photo + slow zoom), `split_screen` (photo card + info card), `kinetic_quote`, `quote_slam`, `chip_rain` (anime.js elastic cascade), `stat_barrage` (rapid-fire stat punches) |
| **Type-first** | `reeltext` (giant stacked kinetic words), `bigtext`, `reel_beat` (fast generic beat), `section` (multi-stage chapter card), `bullets_pop`, `logo`, `logo_reveal` |
| **Close the loop** | `reelcta` (CTA card), `confetti_cta` (FFX confetti burst), `outro_card`, `endcard` |

### 3. The Three.js 3D layer — 15 seek-deterministic presets

Add `"three": { "preset": "…" }` to **any** beat and a WebGL scene mounts under the
DOM stage. All presets are pure functions of scene time → **frame-exact
deterministic rendering** (seek to t=2.137s twice, get identical pixels — that's how
headless rendering works without realtime capture):

`tunnel` (neon frames + dual grids, FOV widens with speed) · `core` (canvas-texture
cube + orbit rings + particle burst) · `ring` · `swarm` (460 particles vortex-converge
into a machine cube) · `gpu_grid` (84 breathing GPU bars) · `cubes` · `datastream`
(3D data rain) · `city` (server-skyline flyover + stars) · `helix` · `wormhole` ·
`globe` (wireframe globe + arcs) · `particles_text` (particles converge into a word) ·
`terrain` · `circuit` · `orbitals`.

Extra keys: `accent`/`accent2` (hex overrides), `shakeAt: [{t, power}]` (3D camera
shake), per-preset params (`speed`, `burstAt`, `word`).

### 4. React declarative 3D stages — 12 components + 11 camera rigs

For bespoke shots, write **no 3D code at all** — declare it:

```json
"components": [ { "name": "depth_tunnel", "params": { "rings": 12, "speed": 3.2 } },
                { "name": "coin_cascade", "params": { "count": 34 } } ],
"camera":     { "move": "flythrough", "from": 8.2, "to": -1.4 }
```

Component library (`engine/scene_components.mjs`): `depth_tunnel`, `particle_storm`,
`coin_cascade`, `spotlight_cone`, `holo_panels`, `orbit_rings`, `dark_grid_stage`,
`globe_zoom`, `neon_data_chart`, `radar_sweep`, `evidence_board`, `floating_shards`.

Camera rigs: `dolly_in`, `dolly_in_dramatic`, `dolly_out`, `orbit`, `crane_up`,
`crane_down`, `arc_sweep`, `flythrough`, `handheld`, `overshoot`, `vertigo`.

### 5. Dual runtime dispatch (v3.1)

Beats with `params.code` or `params.components` compile through **esbuild → React +
Three.js bundle** (`engine/rt_react_3d.mjs` → `engine/vendor/rt3d_bundle.js`); every
other builder runs the **classic runtime** (`rt.js` + `rtx.js` + `rtxt.js` — the
full 41-builder catalog, FF3D 3D layer, FFX canvas compositor). Both runtimes get
real transitions via the classic `applyTransition` — so a mixed reel loses nothing.
The renderer loads both runtimes in every scene and dispatches per-beat.

### 6. Bespoke `custom` code scenes

`builder: "custom"` + `params.code` = your own scene inside the sandboxed FF scope:

```js
FF.mountHTML('<div class="anton" id="w1">PLUMBING,</div>');
FF.stage3d({ components: [{ name: 'depth_tunnel', params: { rings: 12 } }], camera: { move: 'flythrough' } });
const tl = FF.timeline();              // GSAP timeline
tl.fromTo('#w1', { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: 0.42, ease: 'power4.out' }, 0.18);
FF.camImpact(tl, 0.18, 1.2);          // 3D camera punch
FF.mark(0.18, 'impact');              // SFX cue — mixed automatically
FF.finish();
```

Full FF API: `mountHTML`, `stage3d`, `timeline`, `camImpact`, `mark(t, name)`,
`finish`. SFX cues fire from code — sound design is part of the storyboard.

### 7. 22 cinematic transitions

Core 11: `whipLeft` `whipRight` `slideUp` `zoomThrough` `diagSlice` `curtainSplit`
`irisDiamond` `glitchCut` `flashCut` `blindsZip` `spinWipe`.
Extension 11: `pixelDissolve` `liquidSwipe` `warpSpeed` `prismSplit` `dotMatrix`
`clockWipe` `shutterFan` `magnify` `tileFlip` `smokeOut` `dataCorrupt`.
Or `"trans": "auto"` — hash-picked from all 22 so every reel cuts differently.

### 8. 9 kinetic caption styles

Word-synced captions ARE the reel format. Every style animates word-by-word from
the Kokoro narration timing: `popHighlight` · `kineticStack` · `slideSweep` ·
`wordChip` · `neonGlow` · `karaokeFill` (gold fill sweeps each word) · `bounceType` ·
`boxPunch` · `splitFlap`. Smart keyword emphasis (`FF_EMPH`) auto-punches the money
words. Captions stay in the safe zone; custom scene DOM keeps clear of the bottom
caption band.

### 9. LOCAL Kokoro TTS — the one and only narrator

`engine/tts_kokoro.py` — Kokoro-82M on torch CPU, **no cloud calls ever**:

- Voices: `bm_george` (Bloomberg-documentary authority — the finance default),
  `bf_emma` (analyst briefing), `af_heart` (premium brand), `af_bella`, `am_michael`,
  and the rest of the 19-voice bank; per-project via `channel.voice`, speed via
  `channel.ttsSpeed`.
- Broadcast post-chain per clip: silence compression (>0.30s → 0.16s), head/tail
  trim, `loudnorm -16 LUFS`, 48kHz mono. Optional `--tempo` squeeze.
- `vo_manifest.json` (id, file, dur, voice, engine) is written for the assembler —
  and it's a Kokoro cache: re-renders don't re-synthesize.
- CLI: `python3 engine/tts_kokoro.py projects/<name> [--voice X --speed 1.05 --force]`

### 10. Procedural audio engine — 65 SFX + 10 BGM + smart mixer

- **65 SFX**, pure NumPy/SciPy synthesis (`engine/audio_synth.py` +
  `audio_v5_pack.py`): impacts, sub-drops, whooshes, UI pops, ticks, shutters,
  keyboard, cash registers, coins, alarms, glitches, risers, choirs, vinyl
  scratches… Builders emit `mark(t, name)` cues; whooshes auto-added on cuts.
- **10 BGM loops** with BPM sidecars: `bgm_neon_drive` 124 · `bgm_trap_hard` 140 ·
  `bgm_reel_trap` 108 · `bgm_tech_pulse` 112 · `bgm_uplift_arp` 98 ·
  `bgm_cinematic_dark` 88 · `bgm_documentary_warm` 82 · `bgm_epic_hybrid` 100 ·
  `bgm_lofi_glow` 84 · `bgm_hyperpop_rush` 150.
- **Smart mixer** (`engine/mix_audio.py`): beat-phase-aligns the loop so **scene
  cuts land on beats**, 124th-note sidechain pump (15% dip / 85ms recovery),
  section energy automation (hook +8%, body −15%, CTA +14%), BGM ducked to 26%
  under narration, accent sub-booms on first/final cuts, normalize to −0.1 dBFS.

### 11. Capability audit — the "full power" gate

`frameflow audit <project>` scores the storyboard **0–100** and the pipeline runs it
as step 0, **refusing to render** anything below the hard floors:

- 3D coverage **≥ 40% hard floor** (target 55%+) — flat reels cannot ship
- Bespoke ratio ≥ 40% (custom code / declarative components / camera rigs)
- ≥ 8 distinct builders, no builder repeated >2× in a row
- ≥ 6 distinct transitions · kinetic captions ON + captionStyle set
- BGM from the bank · 65-SFX pack built · Kokoro voice set
- HOOK in the first 3 beats · CTA/outro present · ≥ 12 beats · ~40–80s runtime

Exit code 2 = blocking failures with per-check guidance text. This is the guard
against the two classic agent failure modes: flat 2D-only reels and same-y
templated reels.

### 12. Rendering — deterministic, offline, headless

`engine/render_scenes.mjs` drives Playwright Chromium over CDP at
`file://`-loaded self-contained scene HTML: `seekScene(t)` per frame → PNG.
Software WebGL via `--enable-unsafe-swiftshader` (no GPU needed). A **WebGL probe +
per-scene `__gl3dStatus` hard gate** means a scene whose 3D layer died refuses to
render instead of silently shipping a flat video. Per-scene caches
(`frames/<scene>/.done`) make re-rendering surgical; segments invalidate when
scenes re-render. `engine/assemble.mjs` encodes per-segment x264, concats, and muxes
the 48kHz mix → `output/<videoKey>.mp4` + `thumbnail.png`.

### 13. QA loop (mandatory before delivery)

`engine/qc.mjs` extracts 2–3 keyframes per scene (40%/80% of each segment) and
produces a stats report + agent guidance (`projects/<p>/build/qc/`). The full agent
pipeline adds a **VLM frame review** per scene with optional `--auto-fix`
re-rendering of flagged scenes. Sanity: `ffprobe` duration/size, scene count ==
beat count (+auto-splits), audio peak ≤ 0.9, VO audible over BGM.

### 14. Batch + agent pipelines

- **Batch:** `node engine/batch_produce.mjs projects/ep01 projects/ep02 … --prune-build`
  (or `--all`) — sequential queue, per-project `output/batch_status.json`,
  keeps rendering after a failed project, `--prune-build` frees ~600MB of frame
  caches per episode on /data-constrained VMs.
- **Agent pipeline:** `frameflow agent <project>` — 7 checkpointed agents:
  Director (storyboard) → Assets → Voice → Scenes → Render → Audio → QA
  (VLM review). Resumable via `.agent/state.json`; QA report at
  `output/qa_report.json`.
- **GUI:** `frameflow gui` — local web studio (port 3847) for humans.

### 15. Brand kit + stock imagery

- `engine/make_brand.mjs` generates logo/wordmark/banner/avatar + thumbnail per
  project (`brand/` folder). 6 theme presets: `noir_gold`, `cyber_cyan`,
  `crimson_dossier`, `emerald_growth`, `electric_violet`, `editorial_slate`.
- Optional stock: drop photos in `assets/images/` + `stock_index.json` map, beats
  reference them via `stockQuery` (Pexels key optional). Works fully offline
  without it — all 10 MacroMechanics episodes ship zero stock, pure motion design.

---

## Quickstart

```bash
# 0) Get an InstaBox sandbox VM, then inside it:
git clone https://github.com/coreselfmastery/frameflow.git && cd frameflow
./install.sh                        # ffmpeg + Chromium + npm deps + audio banks + Kokoro
export CHROMIUM_PATH=~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome
node bin/frameflow.mjs smoke        # deps + Kokoro + 65 SFX + 10 BGM verified

# 1) Write projects/<name>/scripts.json (see §1 + AGENTS.md), then:
node bin/frameflow.mjs audit <name>     # capability gate — fix until it passes
node bin/frameflow.mjs render <name>    # VO → scenes → QC → render → mix → MP4

# 2) Batch (a whole channel):
node engine/batch_produce.mjs projects/<ep1> projects/<ep2> --prune-build
```

Outside an InstaBox, `render` refuses and prints the exec-API wrapper command
(`scripts/ibx.example.sh`) — use it to drive your VM. `--local-ok` exists for
engine development only.

---

## The flagship — MacroMechanics (finance niche, first 10 episodes)

`projects/macro_*` — an institutional macro-finance channel: **@MacroMechanics**,
noir_gold, Kokoro `bm_george`, karaokeFill captions, bgm_cinematic_dark.
Each episode: 22 beats, HOOK(3) → MEET(4) → MECH(8) → IMPACT(4) → CTA(3),
~70–85s, 100% 3D coverage, 16–17 distinct builders, 20 distinct transitions,
4 bespoke custom-code scenes + 5–6 declarative component stages:

| EP | Project | Topic |
|---|---|---|
| 01 | `macro_mechanics` | The $9T Machine — the Fed balance sheet |
| 02 | `macro_ep02` | Reverse Repo — the $2.5T overnight parking garage |
| 03 | `macro_ep03` | QT — the $95B drain |
| 04 | `macro_ep04` | IORB — the interest rate that steers everything |
| 05 | `macro_ep05` | September 2019 — the night repo broke |
| 06 | `macro_ep06` | The yield curve — reading the fear |
| 07 | `macro_ep07` | The basis trade — the leveraged monster |
| 08 | `macro_ep08` | VaR shock — when volatility becomes the trade |
| 09 | `macro_ep09` | LTCM — the margin spiral |
| 10 | `macro_ep10` | COVID March 2020 — the dash for cash |

Full 50-episode slate: `projects/macro_mechanics/PRODUCTION.md`.
Rendered videos ship as release assets (see Releases).

## Demos — made by the engine, inside an InstaBox

Two real, unedited production videos ship with every release (attached to the
[v3.0.0 release](https://github.com/coreselfmastery/frameflow/releases/tag/v3.0.0)):

| Demo | What it proves | Where the code lives |
|---|---|---|
| **`faceless_engine_2min_vertical.mp4`** (2:04, 1080×1920) | The full agent pipeline: 27 beats auto-split at silences, word-level timing, re-hooks every 15s, bundled `video-studio-pro` kit + bespoke renderers, QA loop that caught 2 real bugs mid-build | `demo/2min_vertical/` (see its `README_DEMO.md`) |
| **`frameflow_v2_creative_demo_main.mp4`** (0:33, 1080×1920) | Creative range beyond templates: a **space-science** reel with 5 bespoke `custom` code beats + 6 declarative component/camera beats | `projects/creative_demo/` (`make_demo.py` → `run_demo.mjs`) |

### The 2-minute vertical demo

<p><img src="demo/stills/vertical_hook.jpg" width="180"> <img src="demo/stills/vertical_jsoncards.jpg" width="180"> <img src="demo/stills/vertical_barrace.jpg" width="180"></p>

### The creative demo

<p><img src="demo/stills/creative_hook.jpg" width="180"> <img src="demo/stills/creative_mid.jpg" width="180"> <img src="demo/stills/creative_end.jpg" width="180"></p>

---

## Repo map

```
frameflow/
├── README.md            this file — full feature reference
├── AGENTS.md            the agent pipeline recipe (read this second)
├── SKILLS.md            shot recipe book & creative direction contract (third)
├── install.sh           one-command Linux installer
├── bin/frameflow.mjs    CLI: gui | config | audit | render | qc | smoke
├── engine/              the whole engine (see AGENTS.md §tree for per-file notes)
├── projects/            storyboard projects (source of truth per video)
├── demo/2min_vertical/  stage-by-stage 2-min demo + README_DEMO.md
├── video-studio-pro/    the bundled creative kit (recipes, transitions, openpencil,
│                       plugins, storyboard schema, QA audit gates)
├── recipes/             camera moves · GSAP springs · shader glow · kinetic type
├── gui/                 local web studio
└── assets/              fonts (Anton/Inter/JetBrains Mono/Archivo Black) + audio banks
```

## Version history

- **v3.2** — InstaBox-ONLY sandbox guard (`vm_guard.mjs`): no agent renders in its
  own sandbox, ever; `--prune-build` batch flag; `ibx.example.sh` wrapper template;
  MacroMechanics batch-1 (10 audit-passing episodes).
- **v3.1** — LOCAL Kokoro TTS as the only narrator; capability audit gate; dual
  runtime dispatch fix (classic + React); WebGL hard gate on dead 3D; batch producer.
- **v3.0** — React + Three.js scene components, esbuild bundle, two real demos.
- **v2.0** — agent CLI, hardened smoke, complete docs, QA tooling, v5 audio engine.
- **v1/v0** — motion engine, 41 builders, 22 transitions, 9 captions, FFX, audio v5.

## License

MIT — see [LICENSE](LICENSE).
