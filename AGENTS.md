# FrameFlow — Agent Pipeline Guide

End-to-end recipe for AI agents to produce fast-paced motion-design videos with
FrameFlow. Follow this document literally and you can go from a blank project to a
finished 1080x1920 reel with 3D, kinetic captions, and a beat-synced soundtrack —
fully offline, no cloud services required beyond optional TTS/stock helpers.

## InstaBox-ONLY execution mandate (v3.2 — THE #1 RULE)

FrameFlow is built **InstaBox-first and InstaBox-ONLY**: the intended runtime is
an InstaBox sandbox VM (Firecracker Linux, persistent `/data`, outbound
internet, an agent at the keyboard, nobody at the screen).

**An agent's own sandbox must NEVER render videos.** Every production run —
`frameflow render`, `engine/batch_produce.mjs`, the agent pipeline — happens
INSIDE the InstaBox VM, driven through the exec API wrapper. This is enforced
in code by `engine/vm_guard.mjs`: outside the VM (detected via
`/data/frameflow` or `~/MACHINE.md` signatures) the pipeline **hard-fails**
with the exact wrapper command to use. Override exists for engine development
only (`--local-ok` / `FRAMEFLOW_ALLOW_LOCAL=1`) and stamps the run as dev.

```bash
# The one command any agent needs (repo-side wrapper template):
./scripts/ibx.example.sh 'cd /data/frameflow && node bin/frameflow.mjs render <project>'
# Long batches run detached, then poll (exec calls cap at 600s):
./scripts/ibx.example.sh 'cd /data/frameflow && nohup node engine/batch_produce.mjs --all --prune-build > /data/batch.log 2>&1 &'
./scripts/ibx.example.sh 'tail -30 /data/batch.log'
```

1. **Fresh box?** Clone this repo, run `./install.sh`, then reproduce the two demos
   FIRST — `demo/2min_vertical/README_DEMO.md` and `projects/creative_demo/`
   (`make_demo.py` → `run_demo.mjs`). They are the engine's self-test: if both
   reproduce, the box is healthy.
2. **Then read [SKILLS.md](SKILLS.md)** — the shot recipe book & creative direction
   contract. Directors think; templates don't. At least 40% of beats should be
   bespoke (`custom` code or declarative `components`/`camera`).
3. **The machine brief** (`~/MACHINE.md` inside an InstaBox) describes VM specifics
   (ID, size, tools, persistent disk). Persistent work belongs under `/data`;
   long steps run via `nohup … &` + log polling (exec calls cap at 600s).
4. **The QA loop (§10) is mandatory before delivery** — the demos shipped only after
   the critique pass caught and fixed real defects.

```
repo/
├── AGENTS.md              THIS file — the agent pipeline recipe
├── SKILLS.md              shot recipe book & creative direction contract
├── bin/frameflow.mjs      CLI (gui / render / smoke / qc / audit / agent)
├── demo/
│   ├── 2min_vertical/     2-min vertical demo — full stage-by-stage build
│   │                      (gen_vo → build_storyboard → record → mix) + README_DEMO.md
│   └── stills/            frames from the two demo videos (release trailers)
├── video-studio-pro/      the bundled creative kit: recipes/, transitions/,
│                          openpencil/ (svg2scene), qa/ audit gates, plugins/
├── recipes/               FrameFlow creative recipes: camera moves, GSAP springs,
│                          shader glow, kinetic type, custom-scene examples
├── engine/
│   ├── build_scenes.mjs     scripts.json -> per-scene HTML (esbuild React bundle)
│   │                        v3.1: dual-runtime dispatch — classic chain for the
│   │                        41-builder catalog + React for code/components scenes
│   ├── render_scenes.mjs    Playwright/Chromium frame seeker (deterministic)
│   │                        v3.1: WebGL probe + per-scene __gl3dStatus hard gate
│   ├── assemble.mjs         x264 per-segment encode + concat + audio mux
│   ├── mix_audio.py         numpy soundtrack mixer (SFX + smart BGM)
│   ├── audio_synth.py       procedural SFX (49) + BGM (7) generator
│   ├── audio_v5_pack.py     v5 expansion: +16 SFX + 3 BGM (65 SFX + 10 BGM total)
│   ├── tts_kokoro.py        v3.1: LOCAL Kokoro TTS batch generator (the narrator)
│   ├── capability_audit.mjs v3.1: full-capability gate (3D coverage, variety,
│   │                        captions, sound, structure) — blocks flat storyboards
│   ├── rt.js                in-scene motion runtime (27 builders, GSAP)
│   ├── rtx.js               extension builders (14) + canvas FX layer (FFX)
│   ├── rtxt.js              extension transitions (11) + caption styles (5)
│   ├── rt3d.js              Three.js 3D layer (15 presets, seek-deterministic)
│   ├── rt_react_3d.mjs     React+Three.js scene-component runtime (bundled by esbuild
│   │                        into engine/vendor/rt3d_bundle.js)
│   ├── scene_components.mjs 12 composable 3D stages + 11 camera rigs (declarative)
│   ├── lib3d.mjs            shared 3D stage helpers (mount, camera rigs, resize)
│   ├── agent_pipeline.mjs   resumable multi-agent pipeline (director→QA)
│   ├── vm_guard.mjs          v3.2 SANDBOX GUARD — blocks production outside
│   │                        the InstaBox VM (the agent-own-sandbox bug fix)
│   ├── qc.mjs / qc_stats.py keyframe extraction + QC report tooling
│   ├── themes.mjs           theme presets + style catalogs (bg/caption/3D/BGM)
│   ├── scene.css            motion design system CSS
│   └── vendor/              three.min.js · anime.min.js · matter.min.js · gsap.min.js
├── projects/<name>/
│   ├── scripts.json         THE storyboard (source of truth)
│   ├── brand/               channel brand kit (logo, wordmark, banner, spec)
│   ├── creative_demo/       space-science demo project (make_demo.py + run_demo.mjs)
│   ├── assets/audio/vo/     Kokoro voiceover wavs + vo_manifest.json
│   ├── assets/images/       stock photos + stock_index.json
│   ├── build/<videoKey>/    frames/, segments/, marks.json, mix.wav
│   ├── scenes/              compiled scene HTML (regenerated each build)
│   └── output/              final mp4 + thumbnail.png
└── assets/fonts/            Anton · Inter · JetBrains Mono · Archivo Black
```

## 0. One-time setup

```bash
cd frameflow
npm install
python3 engine/audio_synth.py          # 49 SFX + 7 BGM + BPM sidecars (~2 min)
python3 engine/audio_v5_pack.py        # +16 SFX + 3 BGM => 65 SFX + 10 BGM total
# LOCAL Kokoro TTS (mandatory — the one and only narrator):
pip install torch==2.7.1 torchaudio==2.7.1 --index-url https://download.pytorch.org/whl/cpu
pip install kokoro soundfile && python3 -m spacy download en_core_web_sm
# (weights ~330MB download from HuggingFace on first synthesis, cached after)
# Chromium: install via Playwright cache or system chromium; then:
export CHROMIUM_PATH=~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome
node bin/frameflow.mjs smoke           # verify deps (incl. Kokoro + 65 SFX + 10 BGM)
node scripts/smoke_all.mjs instabox_reel   # full-engine scene smoke (22/22 clean)
```

WebGL note: scenes with a `three` layer need software WebGL. The renderer already
passes `--enable-unsafe-swiftshader` (works headless with `--disable-gpu`). The
render now HARD-FAILS if WebGL is dead instead of silently shipping 3D-less videos.

## 1. Create the storyboard — `projects/<name>/scripts.json`

```jsonc
{
  "episodeTitle": "…",
  "format": "reel_60s",              // reel_* => 1080x1920
  "orientation": "reel",              // "reel" | "wide"
  "kineticCaptions": true,            // word-synced captions from beat text
  "videoKey": "my_reel",              // output/build key
  "channel": {
    "name": "@brand",                 // watermark + endcard brand
    "themePreset": "cyber_cyan",      // noir_gold|cyber_cyan|crimson_dossier|emerald_growth|electric_violet|editorial_slate
    "captionStyle": "wordChip",       // popHighlight|kineticStack|slideSweep|wordChip
    "bgmStyle": "bgm_neon_drive"      // see BGM table below
  },
  "beats": [
    {
      "id": "b01",                    // unique; also the VO filename
      "chapter": "HOOK",              // shows in HUD chip
      "text": "Voiceover line.",      // captions derive from this
      "builder": "three_scene",       // visual builder (table below)
      "trans": "flashCut",            // transition INTO this beat (first beat: none)
      "bgStyle": "blueprint",         // blueprint|spotlight|waveform|radar|ledger|prism
      "stockQuery": "server room glowing lights racks",  // optional; must exist in stock_index.json
      "pad": 0.16,                    // optional: scene dur = voDur + pad (default 0.16)
      "params": { /* builder-specific */ }
    }
  ]
}
```

Duration rule: `scene.dur = vo_dur + pad` (vo wav must exist, else word-count
estimate). Beats with **empty text** are visual-only: duration = `pad`.
Long beats (>4.2s AND multiple sentences) auto-split into sub-beats.

## 2. Voiceover pipeline — LOCAL Kokoro TTS (the one and only narrator)

1. Write all beat texts first (final copy), then ONE command does the whole VO stage:
   ```bash
   python3 engine/tts_kokoro.py projects/<name>            # whole project
   python3 engine/tts_kokoro.py projA projB --force         # multi-project, model loads once
   python3 engine/tts_kokoro.py --test "line" --voice bm_george
   ```
   Voice via `channel.voice` in scripts.json (default `bm_george`), speed via
   `channel.ttsSpeed`. The engine calls this automatically (`gen_vo.mjs`) — there is
   NO cloud TTS path anymore: no Gemini, no z-ai, no espeak. Any agent on any box
   gets identical studio narration, fully offline (Kokoro-82M on torch CPU).
   Finance-grade voices: `bm_george` (Bloomberg-documentary authority), `bf_emma`
   (analyst briefing), `af_heart` (premium brand), `af_bella` (bright explainer).
2. Each clip is post-processed automatically (silence compression > 0.30s → 0.16s,
   head/tail trim, loudnorm -16 LUFS) — the 60s reel actually fits 60s. Optional
   `--tempo <x>` for atempo squeeze. `vo_manifest.json` is written for you.

## 3. Stock imagery (optional)

Place photos in `assets/images/`, map queries in `assets/images/stock_index.json`:
`{"server room glowing lights racks": "/abs/path.jpg"}` — beats reference them via
`stockQuery`. Use the image-search skill to fetch on-brand photos; audit each with
VLM (reject office-lobby stock masquerading as datacenters etc.).

## 4. Render + assemble

```bash
# all-in-one driver (audit → Kokoro VO → scenes → QC → render → mix → assemble):
# RUN THIS INSIDE THE INSTABOX VM — vm_guard blocks agent-local production:
node bin/frameflow.mjs render <project> [--force]
# capability audit alone (exit code 2 = blocking failures) — safe anywhere:
node bin/frameflow.mjs audit <project>
# or the full agent pipeline (director → … → QA with VLM frame review):
node bin/frameflow.mjs agent <project>
```

Runtime dispatch (v3.1): beats with `params.code` or `params.components` run on the
React runtime (declarative 3D stages); every other builder runs the CLASSIC runtime
(rt.js + rtx.js + rtxt.js — the full 41-builder catalog, FF3D 3D layer, 22
transitions). The classic `applyTransition` also serves React scenes, so every cut
gets real transitions.

Caching: `build/<video>/frames/<scene>/.done` marks a scene complete. Delete a
scene's folder (and `lastframes/<scene>.jpg`) to re-render just that scene.
Delete the whole `frames/` dir after engine/CSS changes.

Output: `projects/<p>/output/<videoKey>.mp4` + `thumbnail.png`.

## 5. Builder reference (v5 — 41 builders)

| builder | params | notes |
|---|---|---|
| `feed_scroll` | `stopWord`, `subline` | **Scroll-stop hook.** Fake social feed accelerates, SLAMS halt, giant word + badge pop |
| `terminal_type` | `title`, `lines:[{t,c}]` (c: cmd/ok/dim/err), `chips:[{t,ok}]` | live-typing terminal + status chips |
| `three_scene` | `kicker`,`title`,`sub`,`stat`,`color`,`size` + `three:{…}` | DOM text over a Three.js preset (see §6) |
| `reeltext` | `lines:[{text,size,color}]` | giant stacked kinetic words, impact marks |
| `reel_beat` | `kicker`,`stat`,`title`,`sub`,`color`,`size`,`img` | fast generic beat, optional photo card |
| `statcount` | `kicker`,`from`,`to`,`prefix`,`suffix`,`label`,`sub`,`size`,`color` | odometer counter |
| `bullets_pop` | `kicker`,`title`,`items:[…]` (≤4) | numbered cards pop in sequence |
| `barchart` | `kicker`,`bars:[{label,value,color,h}]` | bars grow staggered; `h` is a 0-1 FRACTION of the bar box (0.5 = half; >1 explodes over the frame) |
| `stock` | `tag`,`badge` + `stockQuery` | full-bleed photo, slow zoom, tag+badge |
| `split_screen` | `kicker`,`title`,`sub`,`badge` + `stockQuery` | photo card + info card |
| `redacted` | `kicker`,`lines:[{text,highlight,redact}]`,`sub` | classified-redaction reveal |
| `meter` | `kicker`,`value`,`label`,`suffix` | gauge needle sweep |
| `kinetic_quote` | `quote`,`author`,`size` | quote card |
| `timeline` | `nodes:[{date,title,sub,color}]` | phase rail |
| `compare` | `cols:[{title,body,color,icon}]` | two-column compare |
| `flow` | `rows:[{left,right,color}]` | left→right flow cards |
| `step` | `num`,`title`,`sub`,`rows` | numbered step |
| `formula` | `tokens:[{text,note}]`,`result` | equation builder |
| `cascade` | `rows:[{label,sub,to,color}]` | big-number ledger |
| `donut` | `pct`,`legend`,`centerSub` | donut chart |
| `curvechart` | `points:[[x,y]…]` | SVG growth curve |
| `logo` | `sub` | brand open |
| `section` | `num`,`totalChapters`,`kicker`,`title`,`sub` | chapter card |
| `bigtext` | `kicker`,`lines`,`sub` | wide-format headline |
| `reelsplit` | `a:{v,l}`,`b:{v,l}`,`punch` | two-stat split |
| `reelcta` | `pill`,`title`,`rows`,`cta` | CTA card |
| `endcard` | `kicker`,`headline` | outro |
| `hook_glitch` | `word`,`kicker` | **Cold-open hook.** giant word SLAM + RGB split + letterbox snap (rtx) |
| `hook_question` | `q`,`kicker` | question hook, answer reveal (rtx) |
| `countdown` | `from`,`to` | 3-2-1 countdown slam (rtx) |
| `title_drop` | `title`,`sub` | heavy title drop w/ camera shake (rtx) |
| `kinetic_words` | `words:[…]` | word-by-word kinetic stack (rtx) |
| `shatter_text` | `word` | text shatters into shards (FFX) (rtx) |
| `physics_drop` | `items:[…]` | Matter.js real-physics drop (rtx) |
| `feature_grid` | `cells:[{icon,title,sub}]` | animated feature grid (rtx) |
| `quote_slam` | `quote`,`author` | quote slams in (rtx) |
| `chip_rain` | `chips:[…]` | anime.js elastic chip cascade (rtx) |
| `stat_barrage` | `stats:[…]` | rapid-fire stat punches (rtx) |
| `confetti_cta` | `title`,`cta` | CTA + FFX confetti burst (rtx) |
| `outro_card` | `title`,`sub`,`rows` | polished outro CTA card (rtx) |
| `logo_reveal` | — | animated logo reveal (rtx) |

## 6. Three.js 3D layer (`three` param)

Add to any beat's params: `"three": { "preset": "…", … }` (mounts for ANY builder,
but `three_scene` is the purpose-built overlay):

| preset | params | look |
|---|---|---|
| `tunnel` | `speed` (1=calm, 3.4=hyperspeed) | neon square frames + dual grids + speed streaks, FOV widens with speed |
| `core` | `burstAt`, `slow` | INSTABOX canvas-texture cube, orbit rings, particle burst + flash sprite |
| `ring` | `burstAt` | icosahedron core, 3 tilted rings, 16 orbiting cubes |
| `swarm` | `burstAt`, `speed` | 460 agent particles vortex-converge into a machine cube |
| `gpu_grid` | — | 84 breathing GPU bars with bright caps, low dolly camera |
| `cubes` | `burstAt` | 30 floating wireframe cubes (cloud machines) |
| `datastream` | `speed` | matrix-style 3D data rain |
| `city` | — | server skyline flyover + stars |
| `helix` | — | DNA-style double helix |
| `wormhole` | — | warped hyperspace tube |
| `globe` | — | wireframe globe + arcs |
| `particles_text` | `word` | particles converge into a word |
| `terrain` | — | wireframe terrain sweep |
| `circuit` | — | circuit-board traces |
| `orbitals` | — | orbiting satellites/bodies |

Extra keys: `accent`/`accent2` (hex overrides), `shakeAt: [{t, power}]` (3D camera
shake). All presets are pure functions of scene time -> perfectly frame-deterministic.

## 7. Transitions (into-beat)

Core 11: `whipLeft` `whipRight` `slideUp` `zoomThrough` `diagSlice` `curtainSplit`
`irisDiamond` `glitchCut` `flashCut` `blindsZip` `spinWipe`
Extension 11 (rtxt.js): `pixelDissolve` `liquidSwipe` `warpSpeed` `prismSplit`
`dotMatrix` `clockWipe` `shutterFan` `magnify` `tileFlip` `smokeOut` `dataCorrupt`
— or `"auto"` (hash-picked from all 22).

## 8. Sound design

- **SFX cues** are emitted by builders via `mark(t, name)` and mixed automatically.
  Available (49): impact, impact_heavy, impact_soft, sub_drop, boom_cinematic,
  bass_swell, whoosh, whoosh_fast, whoosh_soft, whoosh_metal, swipe, paper_slide,
  tick, tick_soft, pop_ui, pop_caption, shutter, camera_flash, keyboard_type,
  cash_register, coin, alarm_pulse, tension_sting, laser_scan, glitch,
  rewind_glitch, heartbeat, stamp, dread, chime_reveal, sparkle_accent, riser,
  riser_short, countdown_beep, **hi_tick, deep_boom, crystal_ping, neon_hum,
  machine_boot, data_stream, charge_up, spin_up, power_chord, riser_impact,
  whoosh_snap, bass_wobble, zap_glitch, servo_move, scroll_stop**.
  Gains tuned in `mix_audio.py` `SFX_GAIN`. Cut whooshes are auto-added.
- **BGM** (10, procedural, loop seamlessly, BPM sidecars auto-read):
  `bgm_neon_drive` 124bpm synthwave (default for tech reels) · `bgm_trap_hard` 140 ·
  `bgm_reel_trap` 108 · `bgm_tech_pulse` 112 · `bgm_uplift_arp` 98 ·
  `bgm_cinematic_dark` 88 · `bgm_documentary_warm` 82 · `bgm_epic_hybrid` 100 ·
  `bgm_lofi_glow` 84 · `bgm_hyperpop_rush` 150.
- **v5 SFX** (+16 from `audio_v5_pack.py`, 65 total): zoom_warp, pixel_pop,
  water_drop, crowd_cheer, alarm_siren, dial_up, rise_shimmer, sub_impact,
  future_pad, typewriter_ding, glass_break, switch_click, energy_pulse, choir_hit,
  snare_build, vinyl_scratch.
- **Smart mixer** (`mix_audio.py` v4): beat-phase-aligns the BGM loop so scene cuts
  land on beats; adds a 124th-note sidechain pump (15% dip, 85ms recovery); applies
  section energy automation (hook +8%, body -15%, CTA +14%); ducks BGM to 26% under
  VO; accent sub-booms on the first and final cuts; normalizes to -0.1dBFS.

## 9. Capability audit (the full-capability gate — mandatory)

Before any render, the storyboard must clear `engine/capability_audit.mjs`
(`frameflow audit <project>` — the pipeline runs it as step 0 and REFUSES to
render a failing storyboard):

- **3D coverage ≥ 40% of beats** (hard floor) — every beat should carry a `three`
  preset, `components` stage, or custom 3D code; target 55%+ for flagship feel
- **Bespoke ≥ 40%** — custom `code`, declarative `components` or `camera` rigs
- **Builder variety ≥ 8** distinct builders, never > 2 of the same in a row
- **Transition variety ≥ 6** distinct (or `auto`)
- Kinetic captions ON + captionStyle set · BGM from the 10-track bank · 65-SFX pack built
- HOOK in the first 3 beats · CTA/outro present · 12+ beats · ~40-80s runtime
- Channel brand + a local Kokoro voice in `channel.voice`

Score is printed per run; blocking failures must be fixed in scripts.json.
This is the guard against the two failure modes agents keep hitting: flat
2D-only reels and same-y templated reels.

## 10. QA loop (mandatory before delivery)

1. Extract 2 frames per scene (40% + 80% of each segment) with ffmpeg.
2. VLM-audit in batches of ~14 frames: "ONLY report defects: text cutoff/overlap,
   broken 3D, unreadable text, missing elements, layout collisions."
3. Fix engine/storyboard, delete affected scene caches, re-render, re-audit until
   clean. Verify audio: `peak ≤ 0.9`, no near-silent seconds, VO audible over BGM.
4. Sanity: `ffprobe` duration/size; scene count == beat count (+auto-splits).

## 11. Case study — the MacroMechanics flagship (v3.1, this repo)

`projects/macro_mechanics/` — the finance flagship, built after the v3.1 fixes:

- **Niche:** institutional macro-finance explainers (@MacroMechanics, noir_gold,
  Kokoro `bm_george`, bgm_cinematic_dark, karaokeFill captions)
- **Audit 100/100** — 100% of beats carry 3D (FF3D presets + component stages +
  custom code), 10/22 bespoke, 16 distinct builders, 20 distinct transitions
- 22 beats / ~76s: HOOK (glitch $9T → custom depth-tunnel flythrough → feed_scroll
  slams) → MEET (section → orbitals → reserve cascade ledger → holo panels →
  statcount w/ globe) → MECH (coin cascade → RRP meter → data chart → barchart →
  swarm → redacted dossier → QT statcount) → IMPACT (compare → timeline → shatter
  TIDE → radar dashboard) → CTA (stat barrage → reelcta → custom endcard)
- Dual runtime exercised: 10 React scenes (code/components) + 12 classic scenes —
  both get real transitions via the restored classic engine

## 12. Case study — the InstaBox reel (v2)

`projects/instabox_reel/scripts.json` — 22 beats / 57.5s / 22 cuts:
HOOK (feed_scroll stop-slam → 3D tunnel → text punch → terminal fail → 3D swarm) →
MEET (3D core logo reveal → server-room stock → OS bullets → terminal boot w/ green
chips) → SPEED (3D tunnel x3.4 → 45→9s counter → desktop split) → POWER (GPU bars →
3D gpu_grid → redacted clone) → AGENTS/PROOF (Claude Code stock → 117,648 counter →
4.1M stat → customer bullets) → CTA (3D ring SOLVED → NPX card → 3D core endcard).
VO: `jam` @1.12, silence-compressed, net ~1.0x tempo, 51.4s.
BGM: `bgm_neon_drive` 124bpm phase-aligned; captionStyle `wordChip`.

## 13. Gotchas

- Never edit `scenes/` — regenerated from scripts.json on every build.
- `pad` replaces (not adds) the default 0.16s only when text exists; for empty-text
  beats `dur = pad` exactly.
- `three` scenes render ~2.6-4 fps in SwiftShader — budget render time.
- Keep individual VO clips ≤ 4s post-processing or beats auto-split.
- The `stock`/`split_screen`/`three_scene`/`feed_scroll` builders hide the HUD chip
  by design (cleaner frames over photos/3D).
- Custom-scene DOM cards must stay ≥ 560px above the bottom — the reel caption
  zone owns bottom ~310-490px (z 45). Same for React view bottoms.

---

## FrameFlow v5 MOTION ENGINE (this upgrade)

### New frameworks (engine/vendor)
- **anime.js 3.2.1** — elastic stagger cascades (`chip_rain` builder, deterministic via `anim.seek`)
- **Matter.js 0.19** — real physics, pre-baked fixed-step simulation (`physics_drop` builder)
- **Three.js r147** — expanded 7 -> 15 deterministic 3D presets
- **FFX canvas compositor** (`engine/rtx.js`) — confetti/sparks/shockwaves/rays/bokeh/streaks/light-leaks/particle-text, all pure functions of scene time

### New runtime modules
- `engine/rtx.js` — FFX layer + 14 new builders: hook_glitch, hook_question, countdown, title_drop, kinetic_words, shatter_text, physics_drop, feature_grid, quote_slam, chip_rain, stat_barrage, confetti_cta, outro_card, logo_reveal
- `engine/rtxt.js` — 11 new transitions (pixelDissolve, liquidSwipe, warpSpeed, prismSplit, dotMatrix, clockWipe, shutterFan, magnify, tileFlip, smokeOut, dataCorrupt; auto pool via FFTRANS) + 5 new caption styles (neonGlow, karaokeFill, bounceType, boxPunch, splitFlap) + smart keyword emphasis (FF_EMPH)
- `engine/rt3d.js` — new 3D presets: city (server skyline flyover + stars), helix, wormhole, globe (arcs), particles_text (particle-to-word), terrain, circuit, orbitals

### Engine bug fixes
- **Z-ORDER BUG (critical):** `#gl3d` (z-index 5) painted OVER all DOM stage content in every 3D scene since rt3d was introduced — DOM headlines/kickers/stats were invisible over 3D. Fixed: `.cam-wrap` z-index 10.
- **Font loading:** scene.css font URLs pointed outside the repo (`../../assets/fonts`) — every render silently used fallback fonts. Fixed to `../assets/fonts`.
- **Stale segments:** assemble reused old segment MP4s after frames were re-rendered. render_scenes now invalidates the segment when a scene re-renders.
- **Auto-badge duplication:** stock/split_screen auto-generated a big badge from the caption even when a tag existed.
- **Per-beat captions:** `kineticCaptions:false` per beat was ignored (only the global flag worked).
- **Caption box layout:** extension caption styles used relative positioning — multi-phrase captions laid out side-by-side instead of crossfading in place.
- GSAP cannot interpolate `var(--x)` colors — boxPunch/shadow tweens now use computed hex values.
- TDZ crash in transition extension dispatch (wrap referenced before init).

### Audio v5
- +16 SFX (zoom_warp, pixel_pop, water_drop, crowd_cheer, alarm_siren, dial_up, rise_shimmer, sub_impact, future_pad, typewriter_ding, glass_break, switch_click, energy_pulse, choir_hit, snare_build, vinyl_scratch) — 65 total
- +3 BGM loops with BPM sidecars: bgm_epic_hybrid (100), bgm_lofi_glow (84), bgm_hyperpop_rush (150) — 10 total
- Smarter mixer: riser + snare-build into final CTA, choir hit on CTA, energy pulses every 12s, sharper CTA energy surge

### Agent pipeline
- `engine/agent_pipeline.mjs` + `frameflow agent <project>` — 7 checkpointed agents: Director (z-ai chat storyboard w/ full engine catalog), Assets, Voice, Scenes, Render, Audio, QA (z-ai vision per-scene frame review, optional `--auto-fix` re-render of flagged scenes). Resumable via `.agent/state.json`; QA report at `output/qa_report.json`.
