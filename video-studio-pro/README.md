# video-studio-pro — the all-rounder faceless video studio

Drop-in upgrade for your InstaBox (instabox.sh) + Codemotion video engine.
Fixes all 30 gaps from `AUDIT_30.md`:

- **Not just text** — 3D stages, particles, data-viz, kinetic type, diagrams
- **Pro transitions** — 12 named transitions + auto-router (the "u miss
  trantion haha" fix)
- **Hooks that hold** — 8 hook patterns + re-hook every 20s, audited
- **OpenPencil local design layer** — drop a `.fig` file, get animated scene
  assets + auto theme. **Zero internet, zero limits, zero API cost**
- **SFX & audio** — word-level VO sync, ffmpeg-synthesized SFX, ducked mix
- **QA loop** — the agent screenshots its own video at 25/50/75% and MUST
  rewrite anything broken before final render
- **Thumbnail** — 3 CTR patterns from the real final frames

Everything runs locally. No cloud APIs anywhere.

```
video-studio-pro/
├── AGENTS.md                  ← the "best file": creative guardrails InstaBox auto-reads
├── AUDIT_30.md                ← the 30-gap audit (what was broken, what fixes it)
├── hooks/hooks.md             ← 8 hook patterns + mid-video re-hooks
├── storyboard/
│   ├── storyboard.schema.json ← strict storyboard schema (the director JSON)
│   ├── story_arcs.md          ← 6 story arcs + metaphor table
│   └── sample_storyboard.json ← fully-worked reference video (passes audit)
├── transitions/transitions.js ← 12 named transitions + TransitionRouter
├── recipes/
│   ├── threejs_stages.js      ← DarkGridStage · FloatingEvidenceBoard · GlobeZoom · NeonDataChart
│   ├── particles.js           ← embers · codeRain · fog · starfield · contours
│   ├── data_viz.js            ← countUp · line/break · barRace · pie · timerRing · flowDiagram
│   └── kinetic_type.js         ← word-level VO sync + emphasis punches
├── openpencil/                ← THE local design layer (no Figma cloud, no cost)
│   ├── openpencil_bridge.py   ← .fig → tree/frames/SVG/tokens, offline
│   ├── svg2scene.js           ← exported SVG groups → animated DOM layers
│   └── openpencil_workflow.md ← the 4-step local design flow
├── themes/themes.json         ← 8 niche palettes + motion profiles + grades
├── qa/
│   ├── motion_audit.py         ← hard gates: hooks/pacing/energy/transitions/SFX
│   ├── sample_frames.py        ← Playwright 25/50/75% keyframe sampler
│   └── critique_prompts.md     ← the multimodal self-critique rubric
├── plugins/
│   ├── registry.json           ← plugin discovery (extensible)
│   ├── sfx_bank.sh             ← 7 SFX synthesized with ffmpeg (free, unlimited)
│   └── thumbnail_forge.py      ← 3 CTR thumbnail patterns
├── pipeline/run_pipeline.sh    ← the 5-stage end-to-end runner
└── install.sh                  ← one-time setup inside InstaBox
```

## Install (inside your InstaBox)

```bash
bash install.sh
```

What it does: verifies node/python/ffmpeg, installs pillow + playwright +
`@open-pencil/cli` (the only network touch, once), copies `AGENTS.md` to
`~/AGENTS.md` **which InstaBox auto-reads**, syntax-checks every module, and
runs the sample storyboard through the audit gate.

## The daily flow (one webchat prompt → finished video)

```bash
bash pipeline/run_pipeline.sh script.txt assets/designs/brand.fig
```

### Headless-only (no GUI) — the InstaBox way

The whole kit is CLI/headless; nothing ever needs a desktop. Environment knobs
for `run_pipeline.sh`:

| Env | Meaning |
|---|---|
| `STORYBOARD` | path to the plan JSON (default `storyboard.json`) |
| `PREVIEW_URL` | the built motion page URL for QA sampling |
| `RENDER_CMD` | your frame renderer (e.g. Codemotion headless → PNG frames) |
| `VO` / `MUSIC` | audio tracks for the mix (default `assets/audio/…`) |
| `OUT` | output dir (default `output/`) |

Vertical: set `meta.aspect: "9:16"` in the storyboard — QA sampling switches
to 1080x1920 and the thumbnail becomes a Shorts-style 1080x1920 PNG
automatically.

1. **Storyboard** — pick arc + hook, write `storyboard.json`, pass
   `python3 qa/motion_audit.py storyboard.json` (hard gate)
2. **Assets/audio** — TTS with word timestamps · `.fig` export via OpenPencil ·
   `sfx_bank.sh all`
3. **Motion build** — premade components first, sandbox code where the scene
   demands it (AGENTS.md §5 — that balance IS the "all-rounder")
4. **QA loop** — `sample_frames.py` → inspect vs `critique_prompts.md` →
   rewrite → re-sample until clean
5. **Render** — frames → ffmpeg + ducked audio mix → MP4 + thumbnail

## The OpenPencil layer (the missing layer you asked for)

Drop ANY `.fig` into `assets/designs/`. The agent never hand-rebuilds it:

```bash
python3 openpencil/openpencil_bridge.py design2theme assets/designs/brand.fig
python3 openpencil/openpencil_bridge.py export assets/designs/hero.fig
```

```js
const scene = await svg2scene(container, 'assets/exports/hero.svg');
scene.float(['glow', 'cards']);   // design groups become live animated layers
```

No Figma cloud. No API keys. No rate limits. No cost. Works offline.

## Guardrails in one breath

Nothing static >3s · ≥50% non-text runtime · every cut = named transition ·
every transition = SFX · hook in first 3s with motion in 0.5s · re-hook every
20s · beats 3–7s · no two text scenes in a row · QA loop before render, no
exceptions. All enforced by `qa/motion_audit.py` + the self-critique loop.
