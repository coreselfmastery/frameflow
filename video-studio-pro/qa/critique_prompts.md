# Critique Prompts — the multimodal self-critique rubric (gaps 27-28)

The agent inspects its own sampled keyframes (qa/sample_frames.py:
`hook-500ms.png`, `25.png`, `50.png`, `75.png`) BEFORE final render. This is
the loop that makes output quality climb with zero human review.

Run these as vision prompts (VLM) against each PNG. ANY "no" answer = rewrite
the scene code, re-sample, re-check. The loop is not optional (AGENTS.md §10).

---

## Frame-level checks (all 4 frames)

```
You are a harsh video QA director. Inspect this frame of a faceless video and
answer each question strictly YES or NO with one line of evidence:

1. TEXT OVERLAP: Is any text overlapping other text, an object, or a chart?
2. SAFE MARGINS: Is anything critical within the outer 5% of the frame?
3. READABILITY AT 480p: Would this text survive being watched on a phone?
   (thin weights, low contrast, small sizes fail)
4. EMPTY SCREEN: Is more than 40% of this frame dead/empty space?
5. FLAT LIGHTING: Does the scene read as 2D-flat when it should have depth?
6. HIERARCHY: Is there exactly ONE clear focal point? (two = none)
7. COLOR DISCIPLINE: Are colors on-palette, with the accent used only on the
   single most important element?
8. STATIC SMELL: Judging by this frame, could this scene be a frozen
   screenshot? (If yes, it fails the 3-Second Rule — more motion needed.)
```

## Position-specific checks

**hook-500ms.png** (t=0.5s):
```
9. HOOK MOTION: Does this frame already show motion energy (scale blur,
   streaks, particle trails, partial-reveal state)? A settled, calm frame at
   0.5s = failed hook (rule H1).
10. HOOK PARSING: Can a fast-scrolling viewer parse ONE idea from this
    frame? Three ideas = failed hook.
```

**50.png** (mid-video — where retention actually dies):
```
11. MID-VIDEO: Does this frame still feel like the same video's language
    (consistent motion physics + palette) while still being FRESH (not a
    repeat of the opening look)?
12. ENERGY: Does the visual energy here match the storyboard's arc energy
    for this moment? (flat mid = where viewers leave)
```

**75.png** (payoff zone):
```
13. PAYOFF PRESENCE: Is this the strongest-looking frame of the video so
    far? If the payoff beat doesn't outshine everything before it, the
    ending is weak — rebuild it bigger.
```

## After the loop passes

Only then: `pipeline/run_pipeline.sh` stage 5 — final render + audio mix +
thumbnail. The thumbnail uses the best frame as source (gap #29).

## Rewrite discipline (how to actually fix)

- Overlap -> not "nudge left 5px": re-layout that scene on the grid with
  explicit x/y slots from the storyboard schema.
- Flat lighting -> promote to a 3D stage or add a particle layer + vignette.
- Empty screen -> add depth: parallax layers, not bigger text.
- Static smell -> add micro-motion (float/parallax) + one word-level punch.
- Weak payoff -> escalate: NeonDataChart race-up, GlobeZoom crash, or
  svg2scene staggerIn of the whole final composition + biggest SFX.
