#!/usr/bin/env python3
"""qc_stats.py — luminance/contrast stats + flags for FrameFlow QC keyframes.
Usage: python3 qc_stats.py <projectDir>
Reads build/qc/<video>/*.jpg, prints JSON: {"<video>/<file>": {mean, std, flags}}.
Flags: blank (std<6), tooDark (mean<26), lowContrast (std<10), tooBright (mean>235), ok.
"""
import json, os, sys

try:
    from PIL import Image
except ImportError:
    print("{}")
    sys.exit(0)

PROJECT = sys.argv[1] if len(sys.argv) > 1 else "."
QC_ROOT = os.path.join(PROJECT, "build", "qc")

out = {}
if not os.path.isdir(QC_ROOT):
    print(json.dumps(out))
    sys.exit(0)

for video in sorted(os.listdir(QC_ROOT)):
    vdir = os.path.join(QC_ROOT, video)
    if not os.path.isdir(vdir):
        continue
    for f in sorted(os.listdir(vdir)):
        if not f.lower().endswith((".jpg", ".jpeg", ".png")):
            continue
        try:
            im = Image.open(os.path.join(vdir, f)).convert("L").resize((192, 192))
            px = list(im.getdata())
            n = len(px)
            mean = sum(px) / n
            var = sum((p - mean) ** 2 for p in px) / n
            std = var ** 0.5
            flags = []
            if std < 6:
                flags.append("blank")
            if mean < 26:
                flags.append("tooDark")
            if 6 <= std < 10:
                flags.append("lowContrast")
            if mean > 235:
                flags.append("tooBright")
            if not flags:
                flags.append("ok")
            out[f"{video}/{f}"] = {
                "mean": round(mean, 1),
                "std": round(std, 1),
                "flags": flags,
            }
        except Exception:
            continue

print(json.dumps(out))
