# SKILLS.md — FrameFlow v2 Shot Recipe Book & Agentic Direction Contract

Read this top to bottom once; keep it open while directing. This is how the AI makes videos
that are NOT template picks: think as a Director first, write a JSON storyboard with camera
angles and visual metaphors per sentence, then write bespoke motion code.

---

## 1. The storyboard contract (`projects/<name>/scripts.json`)

```json
{
  "episodeTitle": "WHY 90% OF APPS FAIL IN 90 DAYS",
  "hookSubtitle": "THE SILENT RETENTION CLIFF",
  "format": "reel_30s",             // reel_30s | reel_60s | wide (16:9 documentary)
  "orientation": "reel",            // "reel" = 9:16 1080x1920, "wide" = 16:9 1920x1080
  "kineticCaptions": true,           // word-timed captions (keep true)
  "channel": {
    "name": "SIGNAL LABS", "handle": "@signallabs", "tagline": "TECH & PRODUCT REALITY",
    "themePreset": "cyber_cyan",    // see §9
    "bgmStyle": "bgm_tech_pulse",   // see §10
    "captionStyle": "popHighlight", // popHighlight | kineticStack | slideSweep
    "voice": "Kore"                  // see §10
  },
  "beats": [
    {
      "id": "b01",                  // unique, stable (VO files key off it)
      "chapter": "HOOK",            // HOOK / MECHANISM / PROOF / PAYOFF / CTA ...
      "text": "Ninety percent of apps die within ninety days.",   // spoken + captioned
      "builder": "statcount",       // fixed builder OR "custom"
      "bgStyle": "radar",           // blueprint | spotlight | waveform | radar | ledger | prism
      "params": {
        // fixed-builder params (§3) AND/OR the v2 creative fields:
        "components": [{ "name": "globe_zoom", "params": { "arcs": 3 } }],
        "camera":    { "move": "vertigo", "fov": [44, 78] },
        "code":      "… bespoke scene JS using the FF scope (§6) …"
      }
    }
  ]
}
```

Rules that the engine enforces for you:
- `builder: "custom"` + `params.code` = you write the scene (full creative control).
- Any fixed builder + `params.components` + `params.camera` = declarative composition of
  the Scene Component Library (no code needed, still way beyond a flat template).
- Custom beats are never split into sub-clauses; long fixed-builder beats auto-split but now
  KEEP their builder/params (continuation cards, not fallbacks).
- Beat count for reels: ~11-13 beats for 30s, 20-23 for 60s (2.1-2.9s per beat).

## 2. The director's process (do this every time, in order)

1. **Read the script/topic. Split into sentences.** Each sentence = one visual beat.
2. **Write the storyboard TABLE first** (in your reply or a scratch file), one row per beat:
   `# | text | cameraAngle | visualMetaphor | technique (builder/components/custom) | sfx`
   This is where creativity happens. Only after the table is good —
3. **Write `scripts.json`** implementing the table. Reuse §3-§7 vocabulary; never invent
   component/move names not listed there.
4. **Run the pipeline with the QA pass** and do §8 (look at your frames, fix, repeat).
5. Deliver: MP4 + thumbnail paths + the storyboard table (so the human sees your direction).

## 3. Shot recipe cards (by beat role)

### HOOK (beat 1 — must shout within 1.2s)
- **Vertigo opener** — camera `{move:"vertigo", fov:[44,80]}` + `statcount` big number
  (`size: 240`) + `depth_tunnel` behind. SFX: impact + riser.
- **Fly-through impact** — `custom` code: `depth_tunnel` components + `camera:{move:"flythrough"}`,
  giant Anton word scaling in with `back.out(2)`. SFX: whoosh_fast + impact.
- **Glitch freeze** — `hero_3d` with two-line kinetic type + `{move:"overshoot"}` + particle_storm.
  SFX: glitch + sub_drop.

### STAT (numbers with drama)
- `statcount` (to/suffix/label) + `neon_data_chart` behind when the stat has a comparison.
- `custom` code with an odometer counter driven by a GSAP `to(obj)` onUpdate — camera `crane_up`.
- Big number + `coin_cascade` (money) or `globe_zoom` (scale/geography).

### MECHANISM ("how it actually works")
- `formula_breakdown` (steps) + `camera:{move:"arc_sweep"}` + `holo_panels`.
- `custom`: an ad-hoc Three.js machine (gears/tunnel/flow) built in code via `FF.stage3d({components:[...]})`,
  then DOM callouts staggered with `power3.out`. SFX: laser_scan + tick per step.
- `evidence_board` for "what they don't show you" beats. SFX: paper_slide + stamp.

### COMPARE (this vs that)
- `split_verdict` (a/b/punch) + `bar_race_3d` or `neon_data_chart` with two value sets + `arc_sweep`.

### LIST / STEPS
- `playbook_steps` (items) + `orbit_rings` or `dark_grid_stage` + `handheld` camera.
- `custom`: numbered 3D cards orbiting in one-by-one (`crane_down`), each with `pop_ui` mark.

### STORY / CASE (true-crime, history)
- `dossier_reveal` (rows/stamp) + `evidence_board` + `spotlight_cone` + `camera:{move:"push/overshoot"}`.
- `custom`: a timeline ribbon drawn with a GSAP strokeDashoffset tween; markers pop per event.

### CTA (last beat)
- `reelcta` + `spotlight_cone` + `dolly_in_dramatic`. SFX: chime_reveal + sparkle_accent.

## 4. Scene Component Library (`components:[{name, params}]`)

| name | params | metaphor / use |
| --- | --- | --- |
| `dark_grid_stage` | gridSize, gridDiv | cinematic stage, "we're in the vault/studio" |
| `evidence_board` | cards (≤5) | investigation corkboard, pinned photos, red threads |
| `globe_zoom` | arcs (1-4), spin | planet, geography, "27,000 light-years away" |
| `neon_data_chart` | values[], labels[] | glowing bar chart — any stat with shape |
| `radar_sweep` | — | scanning, detection, "they're watching" |
| `particle_storm` | count, size, spread, spin | alive backdrop, stars, data motes |
| `orbit_rings` | rings (1-5) | orbits, electrons, systems, cycles |
| `depth_tunnel` | rings, speed | wormhole, time, debt spiral, zoom-out scale |
| `coin_cascade` | count | money raining/stacking |
| `floating_shards` | count, stretch | chaos, collapse, spaghettification |
| `spotlight_cone` | — | single-subject spotlight, reveal |
| `holo_panels` | panels, titles[] | floating UI, dashboards, data feeds |

Stack 2-3 per scene (e.g. `dark_grid_stage` + `neon_data_chart` + `particle_storm`).
All are theme-aware and seek-deterministic.

## 5. Camera vocabulary (`camera:{move, ...}`)

| move | params | feel |
| --- | --- | --- |
| `dolly_in` | distance [z0,z1], height | slow confident push |
| `dolly_in_dramatic` | distance | accelerating, end-of-argument |
| `dolly_out` | distance | reveal, "zoom out to the big picture" |
| `orbit` | radius, speed, height, startAngle | show the object, 360 confidence |
| `crane_up` | from, to, distance | rise, scale, dawn |
| `crane_down` | from, to | arrival, landing, settle |
| `arc_sweep` | from, to, radius | lateral flow between two ideas |
| `flythrough` | from, to | travel, through-the-tunnel energy |
| `handheld` | distance | tension, documentary |
| `overshoot` | distance | impact slam (pairs with camImpact) |
| `vertigo` | fov [a,b], distance | dolly-zoom dread, scale distortion |

Rules: never the same move twice in a row; wide/reel framing keeps the subject near center;
`lookAt: [x,y,z]` optional.

## 6. `builder:"custom"` — the FF scope contract

`params.code` is plain JS executed in the scene with one argument `FF`:

```js
// available on FF:
// spec, theme, React, h, gsap, THREE, components (library), cameraRigs,
// el(sel), els(sel), mount(reactElement), mountHTML(html),
// stage3d(opts) -> {scene, camera, renderer, add, seek, dispose}
// timeline() -> paused GSAP timeline (THE clock — animate only through it)
// mark(t, sfxName), camImpact(at, power), finish()
```

Worked example (a hook beat):

```js
"builder": "custom",
"params": { "code": `
  FF.mountHTML('<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;pointer-events:none">'
    + '<div class="kicker" style="opacity:0" id="kick">DEEP FIELD · 2.4 Msec</div>'
    + '<div class="anton" style="font-size:150px;color:var(--text);opacity:0" id="big">NOTHING</div>'
    + '<div class="anton" style="font-size:150px;color:var(--accent);opacity:0" id="big2">ESCAPES</div></div>');
  const st = FF.stage3d({ components: [
    { name: 'depth_tunnel', params: { rings: 10, speed: 3.4 } },
    { name: 'particle_storm', params: { count: 700, spread: 13 } },
  ], camera: { move: 'flythrough', from: 7.5, to: -1.2 } });
  const tl = FF.timeline();
  tl.fromTo('#kick', {opacity:0, y:14}, {opacity:1, y:0, duration:0.3, ease:'power2.out'}, 0.05);
  tl.fromTo('#big',  {opacity:0, scale:1.6}, {opacity:1, scale:1, duration:0.42, ease:'power4.out'}, 0.16);
  tl.fromTo('#big2', {opacity:0, scale:1.6}, {opacity:1, scale:1, duration:0.42, ease:'power4.out'}, 0.34);
  tl.fromTo('#cam-imp', {scale:1.03}, {scale:1, duration:0.4, ease:'power3.out'}, 0.18);
  FF.camImpact(tl, 0.16, 1.25);
  FF.mark(0.16, 'impact'); FF.mark(0.5, 'whoosh_fast');
  FF.finish();
` }
```

Non-negotiables:
- Animate **only** via the paused timeline (GSAP tweens/to/fromTo on it). The renderer seeks
  frames — rAF loops, `Date.now()`, `setTimeout` motion produce WRONG video.
- 3D goes through `FF.stage3d({...})` (it wires seeking + renders for you).
- Build DOM with `FF.mountHTML` / `FF.mount(ReactEl)`; use the scene.css classes
  (`card`, `kicker`, `anton`, `mono`, `sheen-sweep`) and CSS vars (`--accent`, `--danger`…).
- Call `FF.finish()` when done. If your code throws, the engine falls back to a safe hero
  view (never a dead render) — but fix it anyway: the QC pass will flag it.
- Timing: beats are ~2.1-2.9s; put key reveals at 0.1-0.5s, never at the very end.

## 7. Kinetic typography & GSAP curves cheat sheet

- Caption words are auto-timed (kineticCaptions) — your DOM layer sits ABOVE captions;
  keep the lower ~240px of a reel clear (captions live there).
- Reel safe zones: `padding 135-160px top, 420-435px bottom` (watermark + captions).
- Curves: `power4.out` (slam), `back.out(1.6)` (pop), `expo.out` (luxury reveal),
  `power2.inOut` (drift). Springs: chain `back.out(2.4)` with a 0.06 settle.
- Number counters: tween an object with `onUpdate` writing `textContent`.
- Sheen sweep on cards, `camImpact` on reveals, scale-punch on words (`scale:1.4 → 1`).

## 8. The QA loop (self-critique) — MANDATORY before full render

```bash
cd frameflow && node bin/frameflow.mjs qc <project>        # keyframes 15/50/85%
ls projects/<project>/build/qc/*/                                  # the frames
cat projects/<project>/build/qc/qc_report.json                    # flags + guidance
```

Then, as a multimodal agent, **actually view the frames** and answer, per scene:
1. Is any text overlapping, clipped, or crossing the captions/watermark?
2. Is the 3D lighting flat or the frame mostly empty (dead zones > ⅓)?
3. Is the visual hierarchy clear — what should the eye see FIRST?
4. Does the visual metaphor match the sentence at that timestamp?
5. Is there motion mid-frame (not a frozen screen)?

Fix pattern: edit the beat's `params` (move camera, restack components, tweak sizes) or
rewrite `params.code`; re-run `node bin/frameflow.mjs qc <project>`; repeat until clean.
The report also flags `blank`, `tooDark`, `lowContrast` frames automatically.

## 9. Niche adaptation matrix (any topic, not just finance)

| niche | themePreset | bgStyle | bgmStyle | voice | signature components/cameras |
| --- | --- | --- | --- | --- | --- |
| dark-psych finance | noir_gold | blueprint | bgm_finance_pulse | Charon | coin_cascade, depth_tunnel, overshoot |
| tech/AI/SaaS | cyber_cyan | radar | bgm_tech_pulse | Kore | holo_panels, radar_sweep, orbit |
| true crime | crimson_dossier | spotlight | bgm_cinematic_dark | Charon | evidence_board, spotlight_cone, handheld |
| science/space | electric_violet | waveform | bgm_cyber_synthwave | Charon | depth_tunnel, globe_zoom, vertigo |
| health/psych | emerald_growth | prism | bgm_documentary_warm | Zephyr | orbit_rings, particle_storm, crane_up |
| luxury/lifestyle | champagne_wealth | ledger | bgm_luxury_minimal | Zephyr | dark_grid_stage, spotlight_cone, dolly_in |
| history/storytelling | editorial_slate | ledger | bgm_documentary_warm | Fenrir | evidence_board, floating_shards, arc_sweep |
| news/breaking | crimson_dossier | spotlight | bgm_reel_trap | Puck | radar_sweep, holo_panels, overshoot |

Themes: `noir_gold, cyber_cyan, crimson_dossier, emerald_growth, electric_violet, editorial_slate, champagne_wealth`.

## 10. Voice & sound

- Kokoro neural TTS (local, free). Voices map: Kore→af_bella (energetic F), Zephyr→bf_emma
  (soft F), Charon→am_adam (deep M), Fenrir→am_michael (warm M), Puck→am_fenrir (bright M);
  raw Kokoro names also work (af_nova, am_adam…).
- SFX marks (place with `mark(t, name)` / `FF.mark`): impact, impact_heavy, impact_soft,
  sub_drop, boom_cinematic, bass_swell, whoosh, whoosh_fast, whoosh_soft, whoosh_metal,
  air_whip, swipe, paper_slide, tick, tick_soft, pop_ui, pop_caption, switch_click, shutter,
  camera_flash, keyboard_type, cash_register, coin, coin_cascade, alarm_pulse, tension_sting,
  laser_scan, glitch, rewind_glitch, heartbeat, stamp, dread, chime_reveal, sparkle_accent,
  riser, riser_short, riser_reverse_cymbal, countdown_beep, vault_lock, card_flip.
- BGM (auto-ducked under VO): bgm_finance_pulse, bgm_reel_trap, bgm_cinematic_dark,
  bgm_tech_pulse, bgm_uplift_arp, bgm_documentary_warm, bgm_cyber_synthwave, bgm_luxury_minimal.

## 11. Fonts

Anton (display), Archivo Black (alt display), Inter (body), JetBrains Mono (data/labels).
Loaded automatically by scene.css — reference by class (`anton`, `mono`) or family name.
