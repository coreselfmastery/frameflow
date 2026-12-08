#!/usr/bin/env python3
"""gen_vo.py — generate all VO lines via LOCAL Kokoro TTS (FrameFlow v3.1 mandate).
Usage: python3 gen_vo.py   (reads vo_lines.json, writes audio/<id>.wav)

The z-ai cloud CLI path is gone: local Kokoro-82M is the one and only narrator.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "audio")
os.makedirs(OUT, exist_ok=True)

cfg = json.load(open(os.path.join(HERE, "vo_lines.json")))
voice, speed = cfg.get("voice", "bm_george"), cfg.get("speed", 1.0)

from kokoro import KPipeline
import numpy as np
import soundfile as sf

lang = "b" if voice.startswith("b") else "a"
pipeline = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")
print(f"[vo] local Kokoro loaded (voice={voice}, speed={speed})")

fail = 0
for sid, line in cfg["lines"].items():
    wav = os.path.join(OUT, f"{sid}.wav")
    if os.path.exists(wav) and os.path.getsize(wav) > 4000:
        print(f"skip {sid} (exists)")
        continue
    parts = [c.audio for c in pipeline(line, voice=voice, speed=speed) if c.audio is not None]
    if not parts:
        print(f"FAIL {sid}: empty audio")
        fail += 1
        continue
    audio = parts[0] if len(parts) == 1 else np.concatenate(parts)
    sf.write(wav, audio, 24000)   # 24kHz mono; mix.py resamples
    print(f"OK {sid}: {len(audio)/24000:.2f}s")

sys.exit(1 if fail else 0)
