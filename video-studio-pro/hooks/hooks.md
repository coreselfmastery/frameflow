# The 8 Hook Patterns — scene 1 is 80% of retention

Every hook scene: motion inside the **first 0.5 s** (rule `H1`), one non-text
visual, 3–5 s long, ends with a snap INTO the story (fast transition, SFX
hit). Pick ONE; do not stack two patterns.

---

## 1. Question Cold-Open
- Copy: a question the viewer can't NOT answer mentally.
  "Why does every video look the same after 3 days?"
- Visual: the subject on a 3D stage, camera slowly pushing in while a
  highlight circle orbits the exact thing being questioned.
- Motion code: `stage.camera.pushIn(2.5)` + `particles.embers` low density.

## 2. Bold Claim
- Copy: a number or claim that sounds wrong. "A $0 design pipeline just
  beat a $12/month one."
- Visual: the claim as kinetic type — key words punch in 1.5× scale with
  `impact` SFX; behind it a countUp racing to the number.
- Motion: `kineticType.punchWords(["$0", "$12"], {scale: 1.5})`.

## 3. Stakes Countdown
- Copy: "In the next 60 seconds, one number decides whether this works."
- Visual: a huge timer ring drawing on + a data bar filling toward a
  threshold; ticking accelerates.
- Motion: `dataViz.timerRing(t=60)` + tick SFX each second.

## 4. Pattern Interrupt
- Copy: something visually odd in the niche's context. For a finance video:
  a glitching candle chart that tears apart and reassembles as a factory.
- Visual: deliberate style break — glitchSlice transition INSIDE scene 1,
  colors invert for 6 frames, then resolve.
- Motion: `transitions.glitchSlice(el, el)` self-transition + `glitch` SFX.

## 5. Visual Promise
- Copy: "This is what we're building today." — show the FINISHED artifact
  first, then the video explains how to get there.
- Visual: the payoff hero visual already on screen (the final 3D assembly,
  the final chart) at 30% opacity building to full.
- Motion: hero stage at low opacity, elements flying to their final
  positions; then `cinematicFade` into the story.

## 6. Story Cold-Open
- Copy: drop mid-crisis. "March 12, 2020. Every chart on earth pointed up.
  Then it didn't."
- Visual: date stamp typed on, a line chart drawing up then breaking —
  screen shake on the break.
- Motion: `dataViz.breakLine()` + `subhit` SFX + 4px camera shake.

## 7. Myth Breaker
- Copy: "Everything you've heard about X is wrong. Not a little wrong —
  backwards."
- Visual: the common claim on an evidence board; a red X slashes through
  it (stroke-dashoffset animation), board cards scatter with physics.
- Motion: `svg2scene` X-mark draw-on + `FloatingEvidenceBoard` scatter.

## 8. Curiosity Gap
- Copy: "The last 10 seconds of this video change the first 10. I'll show
  you why."
- Visual: two frames side by side — the video's own first/last frames
  ghosted and blurred, partially revealed by rising blinds.
- Motion: mask reveal (two `maskWipe` half-frames) + `riser` SFX.

---

## Hook quality gate (before building scene 1)

1. Can a viewer scrolling at speed parse the hook's ONE idea? (one idea, not
   three)
2. Is there motion in the first 0.5 s? (required — `H1`)
3. Does the hook promise something the payoff beat actually delivers?
   (hook-payoff mismatch = retention collapse at the end)
4. Is the copy ≤ 12 words? Long hooks are not hooks.

## Mid-video re-hooks (rule `R1`)

At least every 20 s, one of:
- Zoom punch (camera scale 1.0→1.08 in 120 ms, spring back) + impact SFX
- Style switch (data-viz scene → 3D stage scene, or particles change)
- Sound design spike (music drops out for 0.5 s, then slams back)
- Direct callout: a labeled SVG arrow pointing at the current key element

Mark them `pattern_interrupt: true` in the storyboard; the audit counts them.
