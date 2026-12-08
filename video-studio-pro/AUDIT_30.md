# The 30-Gap Audit — Faceless Video Engine

Audit of the current output ("text text text" videos) against what a pro
faceless channel actually ships. Every gap below is FIXED by a file in this kit.
Nothing here needs the internet, a cloud API, or a paid service.

Legend: **Symptom** → **Fix** → **Where** (file in this kit)

---

## A. Storytelling & Hooks (gaps 1–5)

**1. No engineered hook.** Videos open with a static title card instead of
grabbing attention in the first 3 seconds.
→ Fix: 8 battle-tested hook patterns, each with copy formula + opening visual
motion baked in.
→ Where: `hooks/hooks.md` · gate rules `H1/H2` in `qa/motion_audit.py`

**2. No re-hook cadence.** Retention dips every 20–30 s because nothing
interrupts the pattern.
→ Fix: mandatory pattern-interrupt (visual style switch, zoom punch, sound
hit) at least every 20 s.
→ Where: rule `R1` in `qa/motion_audit.py` · arc placement in `storyboard/story_arcs.md`

**3. No story arc.** Facts get listed, not narrated — no tension, no payoff.
→ Fix: 6 named story arcs per niche (Problem→Solution, Myth→Truth, Timeline,
Countdown, Story-vehicle, Deep-dive) with beat maps and re-hook positions.
→ Where: `storyboard/story_arcs.md` + `storyboard/storyboard.schema.json`

**4. Beats are too long.** Scenes run 10–15 s; pro pace is 3–7 s per visual beat.
→ Fix: hard cap 7 s per beat, target 4–5 s.
→ Where: rule `B1` in `qa/motion_audit.py`

**5. No payoff ("money shot").** The point never lands visually.
→ Fix: every arc ends on a hero visual (full-screen data reveal, 3D zoom,
before/after) with SFX hit.
→ Where: `story_arcs.md` §Payoff beats · `plugins/sfx_bank.sh`

## B. Visual density — killing "text text text" (gaps 6–12)

**6. Text-only scenes dominate the runtime.**
→ Fix: Motion Energy Budget — ≥50% of total screen time must carry NON-TEXT
visuals (3D, particles, charts, diagrams, maps, footage).
→ Where: rule `M1` in `qa/motion_audit.py` + `AGENTS.md` §2

**7. Zero 3D depth.** Everything is flat 2D cards.
→ Fix: 4 ready Three.js stages with choreographed camera moves:
`DarkGridStage`, `FloatingEvidenceBoard`, `3DGlobeZoom`, `NeonDataChart`.
→ Where: `recipes/threejs_stages.js`

**8. Empty flat backgrounds.** No atmosphere at all.
→ Fix: 5 particle systems (embers, code-rain, fog drift, starfield parallax,
topographic contours) — canvas-based, no dependencies.
→ Where: `recipes/particles.js`

**9. Numbers appear as text.**
→ Fix: animated data-viz pack — count-ups, draw-on line charts, bar races,
pie sweeps.
→ Where: `recipes/data_viz.js`

**10. Concepts never get structure.** No diagrams, flowcharts, schematics.
→ Fix: every abstract concept must map to a visual metaphor or diagram beat in
the storyboard (schema field `viz_type`).
→ Where: `storyboard.schema.json` + `AGENTS.md` §Anti-lazy ladder

**11. Text appears as dead blocks.** No word-level craft.
→ Fix: kinetic typography synced to word-level TTS timestamps, emphasis pops
on stressed words.
→ Where: `recipes/kinetic_type.js`

**12. No visual metaphors.** "Scale" never shown as anything.
→ Fix: metaphor table (scale → orbit zoom, growth → tree/bar race, hidden →
spotlight reveal…) enforced at storyboard time.
→ Where: `story_arcs.md` §Metaphor table

## C. Motion craft & polish (gaps 13–18)

**13. Hard cuts only — you felt this one ("u miss trantion haha").**
→ Fix: 12 named pro transitions + a TransitionRouter that auto-picks per scene
energy and niche theme. Every cut must use one.
→ Where: `transitions/transitions.js` · rule `T1` in `qa/motion_audit.py`

**14. Linear/default easing.** Movement feels mechanical.
→ Fix: spring-physics easing standard, no linear tweens anywhere.
→ Where: `transitions/transitions.js` §Easings + `AGENTS.md` §7

**15. No motion blur / velocity feel.**
→ Fix: directional blur during fast moves, persistent micro-parallax on
backgrounds.
→ Where: `transitions/transitions.js` (whip-pan, zoom-blur transitions)

**16. No color grade.** Raw colors, no vignette, no grain.
→ Fix: per-niche theme palettes + vignette + film grain overlay pass.
→ Where: `themes/themes.json` + `AGENTS.md` §11

**17. Nobody moves the camera.** Static virtual camera = flat feel.
→ Fix: camera choreography helpers (dolly, orbit, crane, push-in) on every 3D
stage; 2D scenes get parallax depth layers instead.
→ Where: `recipes/threejs_stages.js` §Camera

**18. No consistent motion language.** Each scene invents its own physics.
→ Fix: one global motion profile per video (spring set + speed scale) exported
from the theme.
→ Where: `themes/themes.json` §motion + `AGENTS.md` §7

## D. Design system & assets — OpenPencil, not Figma cloud (gaps 19–22)

**19. No design-first asset pipeline.** Visuals get hand-coded from scratch.
→ Fix: LOCAL `.fig` pipeline — drop any `.fig` file in the workspace, OpenPencil
CLI reads/exports its layers offline. Zero internet, zero limits, zero cost.
→ Where: `openpencil/openpencil_bridge.py` (wraps `openpencil tree/export/query`)

**20. No design tokens.** Colors/fonts picked ad hoc per scene.
→ Fix: extract tokens straight from the `.fig` file and auto-build the video
theme from them.
→ Where: `openpencil_bridge.py design2theme` → `themes/from_design.json`

**21. No proper vector assets.**
→ Fix: export any frame/layer of the `.fig` as SVG, then re-animate it as live
DOM layers (each named group becomes an animatable element).
→ Where: `openpencil/svg2scene.js`

**22. No layout system.** Margins eyeballed.
→ Fix: storyboard schema carries safe margins + grid columns; audit checks
them, and `openpencil lint` checks the source design.
→ Where: `storyboard.schema.json` + `openpencil_bridge.py lint`

## E. Audio (gaps 23–25)

**23. Animations drift from the voice.**
→ Fix: word-level TTS timestamps become the master clock; every visual event
binds to a word index, not to seconds guessed by hand.
→ Where: `AGENTS.md` §9 + `storyboard.schema.json` (word_time fields)

**24. Transitions land silent.**
→ Fix: SFX on EVERY transition + emphasis hits, synthesized locally with
FFmpeg (whoosh, impact, rise, pop, glitch) — free, unlimited.
→ Where: `plugins/sfx_bank.sh` + rule `S1` in `qa/motion_audit.py`

**25. Music is one flat loop, no ducking.**
→ Fix: music energy matched per arc phase + sidechain duck under VO at mix
time.
→ Where: `pipeline/run_pipeline.sh` stage 5 (ffmpeg sidechaincompress)

## F. QA, pipeline & delivery (gaps 26–30)

**26. No storyboard validation.** Freeform plans rot mid-build.
→ Fix: strict JSON storyboard schema; the pipeline refuses to render an
invalid plan.
→ Where: `storyboard/storyboard.schema.json` + `qa/motion_audit.py`

**27. No visual QA.** Render is never actually looked at.
→ Fix: Playwright screenshots at 25/50/75% of duration, inspected by the
multimodal agent against a written critique rubric.
→ Where: `qa/sample_frames.py` + `qa/critique_prompts.md`

**28. First render ships even when broken.**
→ Fix: hard gate — if the critique finds overlaps/flat lighting/empty
screens, the agent MUST rewrite its own code and re-render before delivery.
→ Where: `pipeline/run_pipeline.sh` stage 4 gate + `AGENTS.md` §10

**29. No thumbnail.** The single highest-CTR lever, missing.
→ Fix: thumbnail generator with 3 proven CTR patterns (3-word hook, face-of-
the-story object, contrast arrow) rendered from the actual final frames.
→ Where: `plugins/thumbnail_forge.py`

**30. No one-command pipeline.**
→ Fix: `pipeline/run_pipeline.sh` chains all 5 stages: storyboard audit →
assets/audio → motion build → QA self-critique loop → render + thumbnail.
→ Where: `pipeline/run_pipeline.sh` + `install.sh`

---

## Audit score summary

| Section | Gaps | Status in kit |
|---|---|---|
| A. Storytelling & hooks | 1–5 | FIXED (hooks.md, story_arcs.md, audit rules) |
| B. Visual density | 6–12 | FIXED (recipes/, audit rules M1–M3) |
| C. Motion craft | 13–18 | FIXED (transitions.js, themes) |
| D. Design system | 19–22 | FIXED (OpenPencil local .fig pipeline) |
| E. Audio | 23–25 | FIXED (sfx_bank, pipeline mix) |
| F. QA & delivery | 26–30 | FIXED (motion_audit, sample_frames, runner) |

All 30 closed. Gate rules enforced automatically: `python3 qa/motion_audit.py storyboard.json`
exits non-zero on any violation, so a lazy plan can never reach the renderer.
