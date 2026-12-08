#!/usr/bin/env python3
"""gen_vo.py — generate all VO lines via z-ai TTS CLI (voice jam).
Usage: python3 gen_vo.py   (reads vo_lines.json, writes audio/<id>.wav)"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "audio")
os.makedirs(OUT, exist_ok=True)

cfg = json.load(open(os.path.join(HERE, "vo_lines.json")))
voice, speed = cfg["voice"], cfg["speed"]

fail = 0
for sid, line in cfg["lines"].items():
    wav = os.path.join(OUT, f"{sid}.wav")
    if os.path.exists(wav) and os.path.getsize(wav) > 4000:
        print(f"skip {sid} (exists)")
        continue
    r = subprocess.run(["z-ai", "tts", "-i", line, "-o", wav,
                        "--voice", voice, "--speed", str(speed)],
                       capture_output=True, text=True, timeout=120)
    ok = os.path.exists(wav) and os.path.getsize(wav) > 4000
    print(f"{'OK ' if ok else 'FAIL'} {sid}: {os.path.getsize(wav) if os.path.exists(wav) else 0} bytes")
    if not ok:
        fail += 1
        print(r.stdout[-300:], r.stderr[-300:])
    else:
        # 24kHz mono → 48kHz stereo for uniform mixing
        tmp = wav.replace(".wav", ".48k.wav")
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                        "-i", wav, "-ar", "48000", "-ac", "2", tmp], check=True)
        os.replace(tmp, wav)

sys.exit(1 if fail else 0)
