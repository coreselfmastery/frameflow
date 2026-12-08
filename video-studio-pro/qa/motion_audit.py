#!/usr/bin/env python3
"""motion_audit.py — storyboard quality gates (gaps 26–28: plans rot mid-build)

Validates a storyboard JSON against the creative rules of AGENTS.md and exits
non-zero on ANY violation, so a lazy plan can never reach the renderer.

Rules:
  H1  hook scene has non-text viz_type and is short (0.5s motion is enforced
      at build time; scene must be built to allow it)
  H2  exactly one hook scene, and it is scene[0]
  R1  pattern_interrupt at least every 20s of runtime
  B1  no beat longer than 7s
  M1  non-text visual time >= 50% of total duration
  M2  no two consecutive text scenes (kinetic_type/text_card)
  M3  pure text_card scenes: <= 4s each, must declare animated bg (particle)
  T1  every scene declares a transition (named or deliberate hard_cut)
  S1  every transition carries at least one SFX event (cinematicFade/
      parallaxDolly/depthDolly/hard_cut exempt — silent-by-design)
  G1  theme referenced exists in themes/themes.json (or from_design.json)
  P1  thumbnail spec present

Usage: python3 qa/motion_audit.py storyboard.json [--strict]
Exit:  0 = pass · 1 = FAIL (report printed)
"""
import json
import os
import sys

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEXTY = {"kinetic_type", "text_card"}
SILENT_OK = {"cinematicFade", "parallaxDolly", "depthDolly", "hard_cut"}
ALL_VIZ = {"3d_stage", "particles", "data_viz", "diagram", "kinetic_type",
           "design_asset", "map", "footage", "mixed", "text_card"}


def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def audit(sb, strict=False):
    errs, warns = [], []
    meta, scenes = sb.get("meta", {}), sb.get("scenes", [])
    if not scenes:
        return ["storyboard has no scenes"], []

    def dur(s): return float(s.get("duration", 0))
    total = sum(map(dur, scenes))

    # H1/H2 — hook
    hooks = [i for i, s in enumerate(scenes) if s.get("hook")]
    if not hooks:
        errs.append("H2: no scene marked hook:true — scene[0] must be the hook (hooks/hooks.md)")
    if hooks and hooks[0] != 0:
        errs.append(f"H2: hook is scene {hooks[0]}, must be scene 0")
    if len(hooks) > 1:
        errs.append("H2: multiple scenes marked hook:true — only scene 0")
    if scenes and scenes[0].get("viz_type") in TEXTY:
        errs.append("H1: hook scene is text-only — open on a non-text visual (3d_stage/particles/data_viz)")
    if scenes and dur(scenes[0]) > 6:
        errs.append(f"H1: hook scene is {dur(scenes[0])}s — hooks must be 3-5s")

    # B1 — beat cap
    for i, s in enumerate(scenes):
        d = dur(s)
        if d > 7:
            errs.append(f"B1: scene {i} ('{s.get('id','?')}') is {d}s — split it (cap 7s, target 4-5s)")
        elif d < 0.5:
            errs.append(f"B1: scene {i} duration {d}s below 0.5s minimum")

    # R1 — re-hook cadence (video start counts as the first checkpoint)
    t = 0.0
    gaps = [0.0]
    for s in scenes:
        if s.get("pattern_interrupt"):
            gaps.append(t)
        t += dur(s)
    gaps.append(t)  # end of video as final checkpoint
    for a, b in zip(gaps, gaps[1:]):
        if b - a > 20.5:
            errs.append(f"R1: {b - a:.0f}s without a pattern_interrupt between t={a:.0f}s and t={b:.0f}s — add a re-hook (hooks/hooks.md §Mid-video)")

    # M1 — motion energy budget
    non_text = sum(dur(s) for s in scenes if s.get("viz_type") not in TEXTY)
    pct = 100 * non_text / total if total else 0
    if pct < 50:
        errs.append(f"M1: non-text visual time is {pct:.0f}% ({non_text:.0f}s of {total:.0f}s) — minimum is 50%: convert text scenes via AGENTS.md §2 ladder")
    else:
        print(f"[M1] non-text visual time: {pct:.0f}% (>=50% ok)")

    # M2 — consecutive text scenes
    for i in range(1, len(scenes)):
        if scenes[i].get("viz_type") in TEXTY and scenes[i - 1].get("viz_type") in TEXTY:
            errs.append(f"M2: scenes {i-1} and {i} are both text — two text scenes in a row is banned")

    # M3 — text_card caps
    for i, s in enumerate(scenes):
        if s.get("viz_type") == "text_card":
            if dur(s) > 4:
                errs.append(f"M3: scene {i} is a text_card of {dur(s)}s — cap is 4s (use kinetic_type)")
            if not s.get("particle") and not s.get("stage"):
                errs.append(f"M3: scene {i} text_card has no particle/stage — text must ride an animated background")

    # T1/S1 — transitions + sfx
    for i, s in enumerate(scenes):
        tr = s.get("transition")
        if i == 0:
            continue  # nothing to transition from
        if not tr:
            errs.append(f"T1: scene {i} ('{s.get('id','?')}') has no transition — pick one or 'hard_cut' deliberately")
        elif tr != "hard_cut" and tr not in KNOWN:
            warns.append(f"T1: scene {i} transition '{tr}' is not in the library — typos won't render")
        if tr and tr not in SILENT_OK and not s.get("sfx"):
            errs.append(f"S1: scene {i} transition '{tr}' has no SFX — every cut lands with sound (plugins/sfx_bank.sh)")

    # G1 — theme
    theme = meta.get("theme", "")
    themes = {}
    for p in ("themes/themes.json", "themes/from_design.json"):
        fp = os.path.join(KIT, p)
        if os.path.isfile(fp):
            themes.update(load(fp))
    if theme and theme not in themes:
        errs.append(f"G1: theme '{theme}' not found in themes/ — known: {', '.join(sorted(themes))[:80]}...")

    # P1 — thumbnail
    if not sb.get("thumbnail"):
        warns.append("P1: no thumbnail spec — thumbnail_forge.py needs pattern+text (gap #29)")
    if strict and warns:
        errs.extend(warns)
    return errs, warns


KNOWN = {"whipPan", "cinematicFade", "maskWipe", "glitchSlice", "zoomBlurPush",
         "cubeRotate", "filmBurn", "liquidSlide", "parallaxDolly", "irisExpand",
         "typeSwap", "depthDolly", "hard_cut"}

VIZ_OK = ALL_VIZ


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    sb = load(sys.argv[1])
    # schema sanity: unknown viz types
    for i, s in enumerate(sb.get("scenes", [])):
        if s.get("viz_type") not in VIZ_OK:
            print(f"[X] scene {i}: unknown viz_type '{s.get('viz_type')}'")
            sys.exit(1)
    errs, warns = audit(sb, strict="--strict" in sys.argv)
    for w in warns:
        print(f"[warn] {w}")
    if errs:
        print("\nFAIL — fix these before building (the renderer is gated on this):")
        for e in errs:
            print(f"  [X] {e}")
        sys.exit(1)
    print("\nPASS — storyboard cleared for motion build (stage 3).")
    sys.exit(0)


if __name__ == "__main__":
    main()
