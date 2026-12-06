#!/usr/bin/env python3
"""FrameFlow mix_audio.py — Beat-aware numpy soundtrack mixer (memory-safe, 34 SFX + 5 BGM loops)."""
import json, sys, os
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly

ENGINE_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECT_DIR = sys.argv[1]
VIDEO = sys.argv[2] if len(sys.argv) > 2 else "main"
SR = 48000

SFX_GAIN = {
    "impact": 0.48, "impact_heavy": 0.56, "impact_soft": 0.36, "sub_drop": 0.52,
    "boom_cinematic": 0.50, "bass_swell": 0.40, "whoosh": 0.36, "whoosh_fast": 0.34,
    "whoosh_soft": 0.24, "whoosh_metal": 0.36, "swipe": 0.34, "paper_slide": 0.34,
    "tick": 0.30, "tick_soft": 0.24, "pop_ui": 0.30, "pop_caption": 0.14,
    "shutter": 0.32, "camera_flash": 0.35, "keyboard_type": 0.30,
    "cash_register": 0.36, "coin": 0.36, "alarm_pulse": 0.34, "tension_sting": 0.38,
    "laser_scan": 0.32, "glitch": 0.32, "rewind_glitch": 0.34, "heartbeat": 0.30,
    "stamp": 0.42, "dread": 0.34, "chime_reveal": 0.40, "sparkle_accent": 0.32,
    "riser": 0.32, "riser_short": 0.30, "countdown_beep": 0.28,
}

def load_wav(path):
    sr, d = wavfile.read(path)
    if d.dtype == np.int16: d = d.astype(np.float32) / 32768.0
    elif d.dtype == np.int32: d = d.astype(np.float32) / 2147483648.0
    elif d.dtype != np.float32: d = d.astype(np.float32)
    if d.ndim == 2: d = d.mean(axis=1)
    if sr != SR: d = resample_poly(d, SR, sr)
    return d

def place(buf, snd, at, gain=1.0):
    i0 = int(at * SR)
    if i0 >= len(buf) or i0 < 0: return
    seg = snd[:max(0, len(buf) - i0)]
    buf[i0:i0 + len(seg)] += seg * gain

def ramp_env(n, sr, up=0.25, down=0.25):
    e = np.ones(n, dtype=np.float32)
    a, r = min(int(up * sr), n // 2), min(int(down * sr), n // 2)
    if a > 0: e[:a] = np.linspace(0, 1, a, endpoint=False)
    if r > 0: e[-r:] = np.linspace(1, 0, r, endpoint=False)
    return e

tl = json.load(open(f"{PROJECT_DIR}/build/{VIDEO}/timeline.json"))
segs = tl["segments"]
bgm_name = tl.get("bgmStyle", "bgm_cinematic_dark")
marks = {}
mp = f"{PROJECT_DIR}/build/{VIDEO}/marks.json"
if os.path.exists(mp):
    marks = json.load(open(mp))
vo_m = json.load(open(f"{PROJECT_DIR}/assets/audio/vo_manifest.json"))

total = sum(s["dur"] for s in segs)
N = int(total * SR) + SR // 2
vo_track = np.zeros(N, np.float32)
bgm_track = np.zeros(N, np.float32)
sfx_track = np.zeros(N, np.float32)
duck_env = np.zeros(N, np.float32)

sfx_cache = {}
def get_sfx(name):
    if name not in sfx_cache:
        f = f"{ENGINE_ROOT}/assets/audio/sfx/{name}.wav"
        sfx_cache[name] = load_wav(f) if os.path.exists(f) else None
    return sfx_cache[name]

t = 0.0
for idx, s in enumerate(segs):
    d = s["dur"]
    vo_id = s.get("vo")
    if vo_id and vo_id.get("playVo", True) and vo_id.get("id") in vo_m:
        f = f"{PROJECT_DIR}/assets/audio/vo/{vo_m[vo_id['id']]['file']}"
        if os.path.exists(f):
            snd = load_wav(f)
            at = t + 0.08
            place(vo_track, snd, at, 1.0)
            vdur = len(snd) / SR
            i0 = max(0, int((at - 0.14) * SR))
            i1 = min(N, int((at + vdur + 0.22) * SR))
            duck_env[i0:i1] = 1.0

    for mk in marks.get(s["name"], {}).get("marks", []):
        snd = get_sfx(mk["name"])
        if snd is not None:
            place(sfx_track, snd, t + mk["t"], SFX_GAIN.get(mk["name"], 0.30))

    if idx > 0:
        w = get_sfx("whoosh_fast" if d < 3.4 else "whoosh_soft")
        if w is not None:
            place(sfx_track, w, max(0, t - 0.04), 0.22)
    t += d

bgm_path = f"{ENGINE_ROOT}/assets/audio/bgm/{bgm_name}.wav"
if not os.path.exists(bgm_path):
    bgm_path = f"{ENGINE_ROOT}/assets/audio/bgm/bgm_cinematic_dark.wav"
if os.path.exists(bgm_path):
    loop = load_wav(bgm_path)
    pos = 0
    while pos < N:
        take = min(len(loop), N - pos)
        chunk = loop[:take]
        fade = ramp_env(take, SR, up=1.0 if pos == 0 else 0.15, down=1.5 if pos + take >= N else 0.15)
        bgm_track[pos:pos + take] += chunk * fade
        pos += take

k = int(0.14 * SR)
if k > 2:
    kernel = np.hanning(k); kernel /= kernel.sum()
    duck_env = np.maximum(duck_env, np.convolve(duck_env, kernel, mode="same") * 0.98)

is_reel = tl.get("orientation") == "reel" or VIDEO.startswith("reel")
bgm_gain = 0.22 if is_reel else 0.16
duck_to = 0.28
bgm_track *= bgm_gain * (1.0 - duck_env * (1.0 - duck_to))

mix = vo_track + bgm_track + sfx_track
peak = np.abs(mix).max()
if peak > 0.90:
    mix *= 0.90 / peak
elif peak < 0.25 and peak > 1e-5:
    mix *= 0.60 / peak

out16 = (np.clip(np.stack([mix, mix], axis=1), -1, 1) * 32767).astype(np.int16)
wavfile.write(f"{PROJECT_DIR}/build/{VIDEO}/mix.wav", SR, out16)
print(f"mix_audio[{VIDEO}]: {total:.1f}s mix.wav peak={np.abs(mix).max():.3f}")
