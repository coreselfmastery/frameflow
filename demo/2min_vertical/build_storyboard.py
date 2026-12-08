#!/usr/bin/env python3
"""build_storyboard.py — stage 1+2 of the pipeline for the 2-min vertical demo.

- drops 3 redundant lines (design/sound/oldnew content merges into neighbors)
- atempo 1.15 (shorts pacing) on every VO
- splits any VO >6.3s at its deepest silence → beats stay under the 7s cap
- assigns viz_type/renderer per scene, transitions + SFX, auto pattern_interrupt
- computes word-level timing (length-weighted) — the master clock for visuals
- writes build/storyboard.json (schema-conformant) + build/timeline.json (page driver)
"""
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.normpath(os.path.join(HERE, "..", "..", "video-studio-pro"))
AUDIO = os.path.join(HERE, "audio")
BUILD = os.path.join(HERE, "build")
os.makedirs(BUILD, exist_ok=True)

TEMPO = 1.15
PAD = 0.25          # scene padding after VO
INTERRUPT_EVERY = 15  # mark a re-hook when this many seconds passed

DROP = ["sound", "design", "oldnew"]  # content merged into stage2 / cut for time

# (viz_type, renderer-kind, renderer-args) per line; splits inherit with a b-variant
SPEC = {
  "hook":     [("particles", "punchHeadline", {"words": ["NO TEMPLATES.", "NO EDITORS."], "p": "embers"}),
               ("particles", "punchHeadline", {"words": ["NO CLICKS.", "MADE BY CODE."], "p": "codeRain", "chip": "0 templates · 0 editors · 0 clicks"})],
  "myth":     [("kinetic_type", "kinetic", {"punch": ["template", "blanks"], "p": "contours"})],
  "crack":    [("data_viz", "lineBreak", {"label": "VIEWER RETENTION — TEMPLATE CHANNELS"})],
  "flow":     [("diagram", "flow5", {})],
  "stage1":   [("data_viz", "jsonCards", {"cards": ["hook", "arc", "beats", "viz"]}),
               ("data_viz", "jsonCards", {"cards": ["word_events", "camera", "sfx", "thumbnail"]})],
  "stage2":   [("design_asset", "designSvg", {"mode": "float"}),
               ("design_asset", "designSvg", {"mode": "spotlight"})],
  "stage3":   [("particles", "punchHeadline", {"words": ["3D · PARTICLES · CHARTS"], "p": "codeRain"}),
               ("particles", "punchHeadline", {"words": ["SYNCED TO EVERY WORD"], "p": "codeRain"})],
  "stage4":   [("diagram", "qaLoop", {"mode": "a"}),
               ("diagram", "qaLoop", {"mode": "b"})],
  "stage5":   [("data_viz", "countUp", {"to": 5, "label": "STAGES, HANDS-FREE"}),
               ("data_viz", "renderBars", {})],
  "audit":    [("data_viz", "countUp", {"to": 30, "label": "GAPS CLOSED", "sub": "every one enforced by code"})],
  "energy":   [("kinetic_type", "kinetic", {"punch": ["50%", "rule"], "p": "embers"})],
  "transitions": [("mixed", "tiles", {})],
  "sync":     [("kinetic_type", "kinetic", {"punch": ["master", "clock"], "p": "contours"})],
  "qa":       [("diagram", "qaLoop", {"mode": "a"}),
               ("diagram", "qaLoop", {"mode": "b"})],
  "stack":    [("data_viz", "barRace", {"rows": [["3D stages", 4], ["particle systems", 5], ["synth sounds", 7], ["transitions", 12], ["hard rules", 30]]}),
               ("data_viz", "barRace", {"rows": [["spring easings", 5], ["word sync", 100], ["QA gates", 10], ["GAPS CLOSED", 30]], "final": True})],
  "payoff":   [("data_viz", "timerRing", {"label": "SECONDS", "to": 120, "chip": "0 human clicks"})],
  "proof":    [("particles", "kinetic", {"punch": ["proof"], "p": "starfield"})],
  "notpl":    [("kinetic_type", "kinetic", {"punch": ["No", "templates"], "p": "embers"})],
  "cta":      [("particles", "punchHeadline", {"words": ["ONE PROMPT.", "THE REST."], "p": "embers"})],
  "endcard":  [("kinetic_type", "endcard", {"p": "starfield"})],
}

ORDER = ["hook", "myth", "crack", "flow", "stage1", "stage2", "stage3", "stage4",
         "stage5", "audit", "energy", "transitions", "sync", "qa", "stack",
         "payoff", "proof", "notpl", "cta", "endcard"]

# transition cycle: sounding ones carry SFX (S1); silent ones allowed sfx-less
TCYCLE = [("whipPan", "whoosh"), ("zoomBlurPush", "whoosh"), ("maskWipe", "whoosh"),
          ("cubeRotate", "pop"), ("irisExpand", "riser"), ("glitchSlice", "glitch"),
          ("typeSwap", "pop"), ("filmBurn", "riser"), ("liquidSlide", "pop"),
          ("parallaxDolly", None), ("cinematicFade", None), ("depthDolly", None)]


def sh(*args):
    return subprocess.run(args, capture_output=True, text=True, timeout=120)


def dur_of(path):
    r = sh("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path)
    return float(r.stdout.strip())


def silences_of(path):
    r = sh("ffmpeg", "-hide_banner", "-i", path, "-af", "silencedetect=noise=-35dB:d=0.18", "-f", "null", "-")
    out = []
    for m in re.finditer(r"silence_start: ([\d.]+)", r.stderr):
        start = float(m.group(1))
        m2 = re.search(r"silence_end: ([\d.]+)", r.stderr[r.stderr.find(m.group(0)):])
        out.append((start, float(m2.group(1)) if m2 else start + 0.2))
    return out


def atempo(src, dst):
    sh("ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", src, "-filter:a", f"atempo={TEMPO}", dst)
    return dst


def trim(src, dst, ss, to):
    sh("ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-ss", f"{ss:.3f}", "-to", f"{to:.3f}", "-i", src, "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", dst)
    return dst


def word_times(text, dur, vo_start, lead=0.05):
    words = text.split()
    w = [0.35 * len(x) + 1 for x in words]
    tot = sum(w)
    t, out = vo_start + lead, []
    for wi in w:
        out.append(round(t, 3))
        t += dur * wi / tot
    return [dict(word=w_, start=round(s, 3), end=round(min(s + dur * (wi / tot), vo_start + lead + dur), 3))
            for w_, s, wi in zip(words, out, w)]


def main():
    cfg = json.load(open(os.path.join(HERE, "vo_lines.json")))
    lines = cfg["lines"]

    parts = []  # (line_id, part_idx, wav, dur, text)
    for lid in ORDER:
        src = os.path.join(AUDIO, f"{lid}.wav")
        fast = os.path.join(BUILD, f"vo_{lid}.wav")
        if not os.path.exists(fast):
            atempo(src, fast)
        d = dur_of(fast)
        specs = SPEC[lid]
        if d > 6.3 and len(specs) == 2:
            # hard-split at the silence nearest the middle
            ss = silences_of(fast)
            mid = d / 2
            best = min(ss, key=lambda s: abs((s[0] + s[1]) / 2 - mid)) if ss else None
            if best and 2.0 < best[0] < d - 2.0:
                cut = (best[0] + best[1]) / 2
                a, b = os.path.join(BUILD, f"vo_{lid}_a.wav"), os.path.join(BUILD, f"vo_{lid}_b.wav")
                trim(fast, a, 0, cut); trim(fast, b, cut, d)
                parts.append((lid, "a", a, dur_of(a)))
                parts.append((lid, "b", b, dur_of(b)))
                continue
        parts.append((lid, "", fast, d))

    scenes, timeline_scenes = [], []
    t, interrupt_gap, si = 0.0, 0.0, 0
    for lid, pidx, wav, d in parts:
        spec = SPEC[lid]
        spec = spec[1] if (pidx == "b" and len(spec) == 2) else spec[0]
        if pidx == "b" and len(SPEC[lid]) == 2:
            spec = SPEC[lid][1]
        else:
            spec = SPEC[lid][0]
        viz, kind, kargs = spec
        dur = round(d + PAD, 2)
        name = lid if not pidx else f"{lid}-{pidx}"

        interrupt = interrupt_gap >= INTERRUPT_EVERY
        if interrupt:
            interrupt_gap = 0.0
        interrupt_gap += dur

        tr_name, sfx_name = TCYCLE[si % len(TCYCLE)] if si > 0 else ("zoomBlurPush", "whoosh")
        si += 1
        sfx = [{"at": 0.12, "name": sfx_name}] if sfx_name else []

        vo_start = t + 0.2
        wts = word_times(lines[lid], d, vo_start)

        scenes.append({
            "id": name, "start": round(t, 2), "duration": dur, "viz_type": viz,
            "energy": 4 if kind in ("punchHeadline", "tiles", "barRace", "lineBreak") else 3,
            "hook": (lid == "hook" and pidx in ("", "a")),
            "pattern_interrupt": interrupt,
            "transition": tr_name, "sfx": sfx,
            "camera": "push_in" if si < 4 else "static",
            "vo": lines[lid],
            "word_events": [{"word": 2, "action": kind, "target": name}],
            "particle": kargs.get("p"),
            "notes": f"{kind} {kargs}",
        })
        timeline_scenes.append({
            "id": name, "start": round(t, 2), "duration": dur, "kind": kind,
            "args": kargs, "viz": viz, "vo": lines[lid], "wav": wav,
            "vo_start": round(vo_start, 2), "words": wts,
            "transition": tr_name, "sfx": sfx, "interrupt": interrupt,
        })
        t += dur

    total = round(t, 1)
    storyboard = {
        "meta": {
            "title": "How AI makes faceless videos without templates",
            "niche": "tech", "arc": "myth_truth", "theme": "tech", "voice": "jam",
            "hook": "Bold Claim", "total_duration": total, "aspect": "9:16",
            "music": {"track": "synth-pad", "energy_curve": [4, 3, 4, 4, 4, 5, 3]},
        },
        "scenes": scenes,
        "thumbnail": {"pattern": "three_word_hook", "text": "AI BUILT THIS", "source_frame": 75},
    }
    json.dump(storyboard, open(os.path.join(BUILD, "storyboard.json"), "w"), indent=1)
    json.dump({"total": total, "scenes": timeline_scenes},
              open(os.path.join(BUILD, "timeline.json"), "w"), indent=1)
    print(f"scenes: {len(scenes)}  total: {total}s")
    print("non-text:", sum(s['duration'] for s in scenes if s['viz_type'] not in ('kinetic_type', 'text_card')), "/", total)


if __name__ == "__main__":
    main()
