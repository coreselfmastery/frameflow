#!/usr/bin/env python3
"""FrameFlow audio_synth.py — Procedural 44.1kHz stereo BGM loops (5 moods) + 30+ crisp SFX.
Pure numpy + scipy synthesis, zero external sample dependencies."""
import os
import wave
import numpy as np
from scipy.signal import butter, lfilter, sosfilt

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "audio")
os.makedirs(f"{OUT}/bgm", exist_ok=True)
os.makedirs(f"{OUT}/sfx", exist_ok=True)

rng = np.random.default_rng(2026)

def n(name):
    names = {'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'Gb':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11}
    k, octv = name[:-1], int(name[-1])
    midi = 12 * (octv + 1) + names[k]
    return 440.0 * (2 ** ((midi - 69) / 12.0))

def env_adsr(dur, a=0.01, d=0.1, s=0.7, r=0.3, sr=SR):
    total_n = max(1, int(dur * sr))
    e = np.ones(total_n, dtype=np.float64)
    ai = min(total_n, int(a * sr))
    di = min(total_n, int((a + d) * sr))
    if ai > 0:
        e[:ai] = np.linspace(0, 1, ai)
    if di > ai:
        e[ai:di] = np.linspace(1, s, di - ai)
    ri = max(0, min(total_n, int((dur - r) * sr)))
    if total_n > ri:
        e[ri:] *= np.linspace(1, 0, total_n - ri)
    return e

def lp(x, fc, order=2):
    fc = min(max(20.0, fc), SR * 0.48)
    b, a = butter(order, fc / (SR / 2), 'low')
    return lfilter(b, a, x)

def hp(x, fc, order=2):
    fc = min(max(20.0, fc), SR * 0.48)
    b, a = butter(order, fc / (SR / 2), 'high')
    return lfilter(b, a, x)

def bp(x, lo, hi, order=2):
    lo = max(25.0, min(lo, SR * 0.46))
    hi = max(lo + 30.0, min(hi, SR * 0.48))
    sos = butter(order, [lo / (SR / 2), hi / (SR / 2)], 'band', output='sos')
    return sosfilt(sos, x)

def saw_stack(freq, dur, voices=5, detune=0.006, sr=SR):
    t = np.arange(int(dur * sr)) / sr
    out = np.zeros_like(t)
    for v in range(voices):
        f = freq * (1 + detune * (v - (voices - 1) / 2))
        ph = rng.uniform(0, 2 * np.pi)
        out += (2 * ((f * t + ph / (2 * np.pi)) % 1.0) - 1) / voices
    return out

def reverb(x, wet=0.3, decay=0.70, sr=SR):
    def comb(sig, delay_ms, dec):
        d = max(1, int(delay_ms / 1000 * sr))
        y = np.zeros(len(sig) + d * 6)
        y[:len(sig)] += sig
        for i in range(d, len(y)):
            y[i] += dec * y[i - d]
        return y[:len(sig)]
    wet_sig = np.zeros(len(x))
    for c in [29.7, 31.3, 33.1, 35.7]:
        wet_sig += comb(x, c, decay) * 0.25
    return x * (1 - wet) + wet_sig * wet

def stereo(x, width=0.32, sr=SR):
    d = int(0.011 * sr)
    l = x
    r = np.concatenate([np.zeros(d), x[:-d]]) if len(x) > d else x
    mid = (l + r) * 0.5
    return np.stack([mid + width * (l - mid), mid + width * (r - mid)], axis=1)

def save(path, data, gain=1.0):
    if data.ndim == 1:
        data = np.stack([data, data], axis=1)
    data = data * gain
    peak = np.abs(data).max()
    if peak > 0.96:
        data = data * (0.94 / peak)
    out = (np.clip(data, -1.0, 1.0) * 32767).astype(np.int16)
    with wave.open(path, 'wb') as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(out.tobytes())

def norm_rms(data, target_db=-18):
    rms = np.sqrt(np.mean(data ** 2)) + 1e-9
    return data * ((10 ** (target_db / 20)) / rms)

def sub_hit(dur, f=55, sr=SR):
    t = np.arange(int(dur * sr)) / sr
    pitch = f * (1 + 1.8 * np.exp(-t * 34))
    return np.sin(2 * np.pi * np.cumsum(pitch) / sr)

def kick(dur=0.28, sr=SR):
    t = np.arange(int(dur * sr)) / sr
    pitch = 48 + 135 * np.exp(-t * 42)
    body = np.sin(2 * np.pi * np.cumsum(pitch) / sr) * np.exp(-t * 14)
    clk = hp(rng.uniform(-1, 1, len(t)), 2200) * np.exp(-t * 110) * 0.25
    return np.tanh((body + clk) * 1.4)

def hat(dur=0.05, sr=SR):
    t = np.arange(int(dur * sr)) / sr
    return hp(rng.uniform(-1, 1, len(t)), 6800) * np.exp(-t * 80)

def snare(dur=0.18, sr=SR):
    t = np.arange(int(dur * sr)) / sr
    noise = bp(rng.uniform(-1, 1, len(t)), 900, 6500) * np.exp(-t * 22)
    tone = np.sin(2 * np.pi * 185 * t) * np.exp(-t * 32) * 0.55
    return np.tanh((noise + tone) * 1.2)

def pluck(freq, dur=0.7, sr=SR):
    t = np.arange(int(dur * sr)) / sr
    h1 = np.sin(2 * np.pi * freq * t)
    h2 = 0.5 * np.sin(2 * np.pi * freq * 2 * t)
    h3 = 0.22 * np.sin(2 * np.pi * freq * 3 * t)
    return (h1 + h2 + h3) * np.exp(-t * 6.5) * env_adsr(dur, 0.004, 0.05, 0.4, 0.2)

def bell(freq, dur=2.2, sr=SR):
    t = np.arange(int(dur * sr)) / sr
    out = np.zeros_like(t)
    for mult, amp in [(1.0, 1.0), (2.0, 0.45), (3.01, 0.2), (4.1, 0.1)]:
        out += amp * np.sin(2 * np.pi * freq * mult * t) * np.exp(-t * (2.2 * mult))
    return out

def make_loop(bpm, progression, pluck_arp=None, pluck_pattern=None, drums=True, pad_vel=1.0, snare_on_24=False):
    spb = 60.0 / bpm
    bar = spb * 4
    dur_bars = len(progression)
    total = dur_bars * bar
    N = int(total * SR)
    mixL = np.zeros(N)
    mixR = np.zeros(N)

    def add(sig, t0, gl=1.0, gr=1.0):
        idx = int(t0 * SR)
        if idx >= N:
            return
        seg = sig[:N - idx]
        mixL[idx:idx + len(seg)] += seg * gl
        mixR[idx:idx + len(seg)] += seg * gr

    for bi, (chord, root) in enumerate(progression):
        t0 = bi * bar
        for f in [n(x) for x in chord]:
            v = saw_stack(f, bar + 0.25, voices=4, detune=0.004) * 0.14 * pad_vel
            v = lp(v, 950 + 220 * np.sin(bi + 0.5))
            v *= env_adsr(bar + 0.25, a=0.6, d=0.4, s=0.75, r=0.6)
            pan = 0.65 + 0.35 * np.sin(f)
            add(v, t0, pan * 0.7, (1.35 - pan) * 0.7)

    for bi, (_, root) in enumerate(progression):
        t0 = bi * bar
        b = sub_hit(bar * 0.94, f=n(root)) * env_adsr(bar * 0.94, a=0.02, d=0.2, s=0.6, r=0.3)
        add(b * 0.65, t0, 0.55, 0.55)

    if pluck_pattern:
        for (beat, note, vel) in pluck_pattern:
            p = hp(pluck(n(note), min(1.5, spb * 2.0)) * vel * 0.48, 220)
            pw = reverb(p, wet=0.42, decay=0.7)
            add(pw, beat * spb, 0.85, 0.85)

    if pluck_arp:
        for bi in range(dur_bars):
            seq = pluck_arp[bi % len(pluck_arp)]
            for si, note in enumerate(seq):
                if note is None:
                    continue
                p = hp(pluck(n(note), spb * 0.85) * 0.34, 280)
                pw = reverb(p, wet=0.32, decay=0.65)
                pan = 0.55 + 0.45 * ((si % 4) / 3)
                add(pw, bi * bar + si * (spb / 2), pan * 0.65, (1.4 - pan) * 0.65)

    if drums:
        for bi in range(dur_bars):
            for beat in range(4):
                add(kick(0.28) * 0.62, bi * bar + beat * spb, 0.55, 0.55)
                add(hat(0.05) * (0.34 if beat % 2 else 0.20), bi * bar + beat * spb + spb / 2, 0.45, 0.52)
                if snare_on_24 and beat in (1, 3):
                    add(snare(0.16) * 0.42, bi * bar + beat * spb, 0.5, 0.5)

    mix = np.tanh(np.stack([mixL, mixR], axis=1) * 1.1) * 0.92
    return norm_rms(mix, -18)

print("--- FrameFlow BGM Loops ---")
prog_dark = [(["D3","F3","A3"], "D2"), (["Bb2","D3","F3"], "Bb1"), (["G2","Bb2","D3"], "G1"), (["A2","C#3","E3"], "A1")]
motif_dark = [(0.5,"D4",0.65),(2.5,"A4",0.6),(4.5,"F4",0.6),(8.5,"G4",0.65),(12.5,"C#4",0.6),(14.5,"E4",0.5)]
save(f"{OUT}/bgm/bgm_cinematic_dark.wav", make_loop(88, prog_dark, pluck_pattern=motif_dark, drums=True, pad_vel=0.9))

prog_tech = [(["A2","E3","B3"], "A1"), (["F2","C3","G3"], "F1"), (["G2","D3","A3"], "G1"), (["E2","B2","F#3"], "E1")]
arp_tech = [["A3","E4","B4","E4","A4","E4","B4","E4"], ["F3","C4","G4","C4","F4","C4","G4","C4"],
            ["G3","D4","A4","D4","G4","D4","A4","D4"], ["E3","B3","F#4","B3","E4","B3","F#4","B3"]]
save(f"{OUT}/bgm/bgm_tech_pulse.wav", make_loop(112, prog_tech, pluck_arp=arp_tech, drums=True, snare_on_24=True, pad_vel=0.75))

prog_up = [(["Bb2","D3","F3"], "Bb1"), (["F2","A2","C3"], "F1"), (["C3","E3","G3"], "C2"), (["D3","F#3","A3"], "D2")]
arp_up = [["Bb3","D4","F4","D4","Bb4",None,"F4",None], ["F3","A3","C4","A3","F4",None,"C4",None],
          ["C4","E4","G4","E4","C5",None,"G4",None], ["D4","F#4","A4","F#4","D5",None,"A4",None]]
save(f"{OUT}/bgm/bgm_uplift_arp.wav", make_loop(98, prog_up, pluck_arp=arp_up, drums=True, pad_vel=0.85))

prog_reel = [(["D3","F3","A3"], "D2"), (["Bb2","D3","F3"], "Bb1"), (["G2","Bb2","D3"], "G1"), (["A2","C#3","E3"], "A1")]
arp_reel = [["D4","A4","F4","A4","D5","A4","F4","A4"], ["Bb3","F4","D4","F4","Bb4","F4","D4","F4"],
            ["G4","D4","Bb3","D4","G4","D4","Bb3","D4"], ["A3","E4","C#4","E4","A4","E4","C#4","E4"]]
save(f"{OUT}/bgm/bgm_reel_trap.wav", make_loop(108, prog_reel, pluck_arp=arp_reel, drums=True, snare_on_24=True))

prog_doc = [(["C3","G3","D4"], "C2"), (["A2","E3","B3"], "A1"), (["F2","C3","G3"], "F1"), (["G2","D3","A3"], "G1")]
motif_doc = [(0.0,"G4",0.6),(1.5,"D4",0.5),(4.0,"E4",0.65),(6.0,"B4",0.55),(8.0,"C4",0.6),(12.0,"D4",0.65),(14.0,"A4",0.6)]
save(f"{OUT}/bgm/bgm_documentary_warm.wav", make_loop(82, prog_doc, pluck_pattern=motif_doc, drums=False, pad_vel=1.0))

# =====================================================================
# 32 SFX CINEMA PACK
# =====================================================================
def sfx_whoosh(dur=0.42, f_lo=260, f_hi=4200):
    x = rng.uniform(-1, 1, int(dur * SR))
    out = np.zeros_like(x)
    seg = max(64, int(0.015 * SR))
    for i in range(0, len(x), seg):
        frac = i / len(x)
        lo = f_lo * (1 + frac * 7)
        hi = min(SR * 0.46, lo * 2.4)
        if lo < hi:
            out[i:i+seg] = bp(x[i:i+seg], lo, hi)
    return out * (np.sin(np.pi * np.linspace(0, 1, len(out))) ** 1.4)

def sfx_whoosh_metal(dur=0.38):
    w = sfx_whoosh(dur, 500, 6500)
    t = np.arange(len(w)) / SR
    ring = (np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1340 * t)) * np.exp(-t * 9) * 0.25
    return w * 0.85 + ring

def sfx_impact(dur=0.85, heaviness=1.0):
    t = np.arange(int(dur * SR)) / SR
    sub = np.sin(2 * np.pi * (120 * heaviness * np.exp(-t * 17) + 34) * t) * np.exp(-t * (6.2 / heaviness))
    body = lp(rng.uniform(-1, 1, len(t)), 750 * heaviness) * np.exp(-t * 15)
    return np.tanh((sub * 1.15 + body * 0.55) * 1.2) * 0.9

def sfx_sub_drop(dur=1.25):
    t = np.arange(int(dur * SR)) / SR
    f = 95 * np.exp(-t * 3.4) + 28
    phase = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(phase) * env_adsr(dur, 0.01, 0.2, 0.65, 0.5) * 0.95

def sfx_boom_cinematic(dur=1.9):
    hit = sfx_impact(dur, 1.25)
    tail = reverb(hit, wet=0.55, decay=0.82)
    return np.tanh(tail * 1.2) * 0.92

def sfx_riser(dur=1.5):
    t = np.arange(int(dur * SR)) / SR
    x = rng.uniform(-1, 1, len(t))
    out = np.zeros_like(x)
    seg = int(0.02 * SR)
    for i in range(0, len(x), seg):
        frac = i / len(x)
        c = 180 * (frac ** 2.2) * 10 + 140
        out[i:i+seg] = bp(x[i:i+seg], c, min(c * 2.2, 18000))
    tone = np.sin(2 * np.pi * (90 + (2200 - 90) * ((t / dur) ** 2.5)) * t) * 0.25
    return (out * 0.8 + tone * 0.5) * ((t / dur) ** 1.6)

def sfx_tick(freq=1900, dur=0.05, decay=130):
    t = np.arange(int(dur * SR)) / SR
    return np.sin(2 * np.pi * freq * t) * np.exp(-t * decay) * 0.82

def sfx_pop_ui(f0=480, f1=920, dur=0.09):
    t = np.arange(int(dur * SR)) / SR
    f = f0 + (f1 - f0) * np.sin(np.pi * 0.5 * (t / dur))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 36) * 0.78

def sfx_shutter(dur=0.14):
    t = np.arange(int(dur * SR)) / SR
    c1 = bp(rng.uniform(-1, 1, len(t)), 1400, 6200) * np.exp(-t * 75)
    c2 = bp(rng.uniform(-1, 1, len(t)), 1800, 7400) * np.exp(-np.maximum(0, t - 0.045) * 90)
    c2[t < 0.045] = 0
    return (c1 + c2 * 0.85) * 0.9

def sfx_camera_flash(dur=0.45):
    sh = sfx_shutter(0.14)
    t = np.arange(int(dur * SR)) / SR
    ring = np.sin(2 * np.pi * 3600 * t) * np.exp(-t * 14) * 0.35
    out = np.zeros(int(dur * SR))
    out[:len(sh)] += sh
    out += ring
    return out * 0.85

def sfx_keyboard_type(dur=0.42):
    out = np.zeros(int(dur * SR))
    for off in [0.0, 0.075, 0.14, 0.23, 0.31]:
        i0 = int(off * SR)
        tk = bp(rng.uniform(-1, 1, int(0.045 * SR)), 1600, 5200) * np.exp(-np.arange(int(0.045 * SR)) / SR * 120)
        seg = tk[:max(0, len(out) - i0)]
        out[i0:i0+len(seg)] += seg * rng.uniform(0.6, 1.0)
    return out * 0.85

def sfx_cash_register(dur=0.72):
    t = np.arange(int(dur * SR)) / SR
    drawer = bp(rng.uniform(-1, 1, len(t)), 900, 3800) * np.exp(-t * 24) * 0.45
    t_b = np.maximum(0, t - 0.08)
    b1 = bell(2637, dur) * (t >= 0.08) * np.exp(-t_b * 7) * 0.45
    b2 = bell(3520, dur) * (t >= 0.13) * np.exp(-np.maximum(0, t - 0.13) * 8) * 0.35
    return drawer + b1 + b2

def sfx_coin(dur=0.65):
    t = np.arange(int(dur * SR)) / SR
    x = np.zeros_like(t)
    for h, g in [(1, 1), (2.02, 0.5), (3.01, 0.28), (4.16, 0.14)]:
        x += g * np.sin(2 * np.pi * 2400 * h * t) * np.exp(-t * (22 * h))
    return x * 0.52

def sfx_alarm_pulse(dur=0.95):
    t = np.arange(int(dur * SR)) / SR
    env = 0.5 + 0.5 * np.sin(2 * np.pi * 4.5 * t - np.pi / 2)
    sig = (np.sin(2 * np.pi * 780 * t) + 0.4 * np.sin(2 * np.pi * 1170 * t)) * env * env_adsr(dur, 0.02, 0.1, 0.8, 0.15)
    return bp(sig, 400, 3500) * 0.55

def sfx_tension_sting(dur=1.4):
    t = np.arange(int(dur * SR)) / SR
    s1 = saw_stack(n("D4"), dur, 3, 0.008) * 0.35
    s2 = saw_stack(n("Eb4"), dur, 3, 0.008) * 0.35
    sig = lp(s1 + s2, 1450) * env_adsr(dur, 0.01, 0.2, 0.6, 0.5)
    return reverb(sig, wet=0.45, decay=0.72) * 0.78

def sfx_laser_scan(dur=0.45):
    t = np.arange(int(dur * SR)) / SR
    f = 400 + 2800 * (t / dur)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_adsr(dur, 0.02, 0.08, 0.8, 0.12) * 0.55

def sfx_paper_slide(dur=0.28):
    t = np.arange(int(dur * SR)) / SR
    x = bp(rng.uniform(-1, 1, len(t)), 1200, 5800)
    return x * np.sin(np.pi * (t / dur)) ** 1.3 * 0.72

def sfx_glitch(dur=0.25):
    out = np.zeros(int(dur * SR))
    pos = 0
    while pos < len(out):
        seglen = max(64, int(SR * rng.uniform(0.006, 0.028)))
        f = rng.uniform(350, 3400)
        s = np.sign(np.sin(2 * np.pi * f * np.arange(seglen) / SR)) * rng.uniform(0.3, 1.0)
        out[pos:pos + seglen] += s[:max(0, len(out) - pos)]
        pos += seglen
    return hp(out, 220) * 0.68

def sfx_rewind_glitch(dur=0.48):
    t = np.arange(int(dur * SR)) / SR
    f = 2600 * np.exp(-t * 4.5) + 180
    sweep = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5
    gl = sfx_glitch(dur) * 0.75
    return (sweep + gl) * env_adsr(dur, 0.01, 0.1, 0.7, 0.12) * 0.78

def sfx_swipe(dur=0.22):
    t = np.arange(int(dur * SR)) / SR
    x = rng.uniform(-1, 1, len(t))
    out = np.zeros_like(x)
    seg = int(0.01 * SR)
    for i in range(0, len(x), seg):
        frac = i / len(x)
        c = 650 + (6200 - 650) * (frac ** 2)
        out[i:i+seg] = bp(x[i:i+seg], c, min(c * 2, 18000))
    return out * (np.sin(np.pi * np.linspace(0, 1, len(out))) ** 1.2) * 0.78

def sfx_chime_reveal(dur=1.35):
    b1 = bell(n("D5"), dur) * 0.45
    b2 = np.roll(bell(n("A5"), dur) * 0.38, int(0.07 * SR))
    b2[:int(0.07 * SR)] = 0
    b3 = np.roll(bell(n("F#5"), dur) * 0.35, int(0.14 * SR))
    b3[:int(0.14 * SR)] = 0
    return reverb(b1 + b2 + b3, wet=0.45, decay=0.72) * 0.75

def sfx_sparkle_accent(dur=0.75):
    out = np.zeros(int(dur * SR))
    for i, note in enumerate(["D6", "F#6", "A6", "D7"]):
        i0 = int(i * 0.045 * SR)
        t = np.arange(max(1, len(out) - i0)) / SR
        out[i0:] += np.sin(2 * np.pi * n(note) * t) * np.exp(-t * 11) * 0.28
    return reverb(out, wet=0.35, decay=0.6)

def sfx_bass_swell(dur=1.1):
    t = np.arange(int(dur * SR)) / SR
    s = saw_stack(55, dur, 4, 0.008)
    return lp(s, 520) * env_adsr(dur, 0.55, 0.2, 0.7, 0.32) * 0.85

def sfx_heartbeat(dur=1.4):
    t = np.arange(int(dur * SR)) / SR
    def thump(t0):
        tt = np.maximum(t - t0, 0)
        return np.sin(2 * np.pi * 52 * tt) * np.exp(-tt * 22) * 0.9 * (t >= t0)
    return np.tanh((thump(0) + 0.65 * thump(0.24)) * 1.5) * 0.85

def sfx_stamp(dur=1.8):
    x = sfx_impact(0.85, 1.1)
    b = bell(n("D4"), dur) * 0.45
    m = np.zeros(int(dur * SR))
    m[:len(x)] += x
    m[:len(b)] += b
    return reverb(m, wet=0.35, decay=0.75) * 0.88

def sfx_dread(dur=1.8):
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for k in range(4):
        t0 = k * 0.45
        if t0 >= dur:
            break
        seg = np.sin(2 * np.pi * 1250 * (t - t0)) * np.exp(-(t - t0) * 90) * 0.45 * (t >= t0)
        out += seg
    dr = lp(rng.uniform(-1, 1, len(t)), 170) * 0.12
    return out + dr

def sfx_countdown_beep(dur=0.22):
    t = np.arange(int(dur * SR)) / SR
    return np.sin(2 * np.pi * 1046.5 * t) * env_adsr(dur, 0.005, 0.04, 0.7, 0.06) * 0.55

print("--- FrameFlow SFX Pack (32 sounds) ---")
SFX_MAP = {
    "whoosh": sfx_whoosh(0.42),
    "whoosh_fast": sfx_whoosh(0.22, 420, 6200),
    "whoosh_soft": sfx_whoosh(0.28, 220, 1900),
    "whoosh_metal": sfx_whoosh_metal(0.38),
    "swipe": sfx_swipe(0.22),
    "paper_slide": sfx_paper_slide(0.28),
    "impact": sfx_impact(0.85, 1.0),
    "impact_heavy": sfx_impact(1.15, 1.35),
    "impact_soft": sfx_impact(0.50, 0.75),
    "sub_drop": sfx_sub_drop(1.25),
    "boom_cinematic": sfx_boom_cinematic(1.8),
    "bass_swell": sfx_bass_swell(1.1),
    "riser": sfx_riser(1.5),
    "riser_short": sfx_riser(0.75),
    "tick": sfx_tick(1900, 0.05, 130),
    "tick_soft": sfx_tick(1400, 0.04, 150),
    "pop_ui": sfx_pop_ui(480, 920, 0.09),
    "pop_caption": sfx_pop_ui(320, 620, 0.055),
    "shutter": sfx_shutter(0.14),
    "camera_flash": sfx_camera_flash(0.45),
    "keyboard_type": sfx_keyboard_type(0.42),
    "cash_register": sfx_cash_register(0.72),
    "coin": sfx_coin(0.65),
    "alarm_pulse": sfx_alarm_pulse(0.95),
    "tension_sting": sfx_tension_sting(1.4),
    "laser_scan": sfx_laser_scan(0.45),
    "glitch": sfx_glitch(0.25),
    "rewind_glitch": sfx_rewind_glitch(0.48),
    "heartbeat": sfx_heartbeat(1.4),
    "stamp": sfx_stamp(1.8),
    "dread": sfx_dread(1.8),
    "chime_reveal": sfx_chime_reveal(1.35),
    "sparkle_accent": sfx_sparkle_accent(0.75),
    "countdown_beep": sfx_countdown_beep(0.22),
}
for name, arr in SFX_MAP.items():
    save(f"{OUT}/sfx/{name}.wav", stereo(arr))
print(f"SYNTH DONE: 5 BGM loops + {len(SFX_MAP)} SFX clips")

# =====================================================================
# v4 EXTENSION PACK — 15 new SFX + 2 new BGM + BPM sidecars (always runs;
# appended after the classic pack so the shared rng stream stays deterministic)
# =====================================================================

def sfx_hi_tick(dur=0.05):
    return sfx_tick(2600, dur, 165)

def sfx_deep_boom(dur=2.3):
    t = np.arange(int(dur * SR)) / SR
    f = 68 * np.exp(-t * 2.2) + 30
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_adsr(dur, 0.012, 0.3, 0.5, 0.9) * 0.95

def sfx_crystal_ping(dur=1.7):
    b = bell(n("E6"), dur) * 0.5 + bell(n("B6"), dur) * 0.22
    return reverb(hp(b, 900), wet=0.4, decay=0.68) * 0.8

def sfx_neon_hum(dur=1.3):
    t = np.arange(int(dur * SR)) / SR
    sig = saw_stack(55, dur, 4, 0.006) * 0.5 + saw_stack(110.5, dur, 3, 0.01) * 0.3
    am = 0.82 + 0.18 * np.sin(2 * np.pi * 7.5 * t)
    return lp(sig * am, 900) * env_adsr(dur, 0.5, 0.2, 0.7, 0.35) * 0.7

def sfx_machine_boot(dur=1.15):
    out = np.zeros(int(dur * SR))
    for i, f in enumerate([660, 880, 1320]):
        i0 = int(i * 0.16 * SR)
        t = np.arange(max(1, len(out) - i0)) / SR
        out[i0:] += np.sin(2 * np.pi * f * t) * np.exp(-t * 16) * 0.4
    whir = lp(rng.uniform(-1, 1, len(out)), 800) * env_adsr(dur, 0.3, 0.2, 0.55, 0.3) * 0.22
    clunk = np.zeros(len(out)); c = sfx_impact(0.4, 0.8)
    clunk[:len(c)] += c * 0.8
    i0 = int(0.62 * SR)
    shifted = np.zeros(len(out)); shifted[i0:] += clunk[:len(out) - i0]
    return np.tanh((out + whir + shifted) * 1.1) * 0.9

def sfx_data_stream(dur=0.62):
    out = np.zeros(int(dur * SR))
    tt = 0.0
    while tt < dur - 0.05:
        i0 = int(tt * SR)
        f = rng.uniform(1100, 4300)
        seglen = int(rng.uniform(0.02, 0.05) * SR)
        t = np.arange(seglen) / SR
        seg = np.sin(2 * np.pi * f * t) * np.exp(-t * 90) * rng.uniform(0.25, 0.6)
        out[i0:i0 + min(seglen, len(out) - i0)] += seg[:max(0, len(out) - i0)]
        tt += rng.uniform(0.024, 0.06)
    return hp(out, 700) * 0.8

def sfx_charge_up(dur=0.95):
    t = np.arange(int(dur * SR)) / SR
    f = 170 + (2500 - 170) * (t / dur) ** 2.1
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR)
    nz = bp(rng.uniform(-1, 1, len(t)), 1400, 5200) * 0.3
    return (tone * 0.6 + nz * ((t / dur) ** 1.5)) * env_adsr(dur, 0.06, 0.2, 0.75, 0.12) * 0.72

def sfx_spin_up(dur=0.75):
    t = np.arange(int(dur * SR)) / SR
    f = 55 + (390 - 55) * (t / dur) ** 1.6
    pitch = np.sin(2 * np.pi * np.cumsum(f) / SR)
    am = 0.6 + 0.4 * np.sin(2 * np.pi * (24 + 70 * (t / dur)) * t)
    return lp(pitch * am, 2600) * env_adsr(dur, 0.05, 0.15, 0.8, 0.1) * 0.8

def sfx_power_chord(dur=0.95):
    total = np.zeros(int(dur * SR))
    for note in ["A2", "E3", "A3"]:
        total += saw_stack(n(note), dur, 4, 0.007) * 0.3
    total = lp(total, 2400) * env_adsr(dur, 0.008, 0.24, 0.42, 0.3)
    return np.tanh(total * 1.6) * 0.85

def sfx_riser_impact(dur=1.9):
    r = sfx_riser(dur * 0.58)
    im = sfx_impact(dur * 0.42, 1.2)
    out = np.zeros(int(dur * SR))
    out[:len(r)] += r * 0.9
    out[len(r):len(r) + len(im)] += im[:max(0, len(out) - len(r))]
    return out * 0.92

def sfx_whoosh_snap(dur=0.24):
    w = sfx_whoosh(0.15, 900, 8200)
    out = np.zeros(int(dur * SR))
    out[:len(w)] += w * 0.8
    clk = hp(rng.uniform(-1, 1, int(0.03 * SR)), 3000) * np.exp(-np.arange(int(0.03 * SR)) / SR * 300) * 0.9
    i0 = int(0.05 * SR)
    out[i0:i0 + len(clk)] += clk[:max(0, len(out) - i0)]
    return out * 0.9

def sfx_bass_wobble(dur=1.05):
    t = np.arange(int(dur * SR)) / SR
    f = 46 + 7 * np.sin(2 * np.pi * 9 * t)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * 2.2) * env_adsr(dur, 0.01, 0.2, 0.7, 0.3) * 0.9

def sfx_zap_glitch(dur=0.22):
    t = np.arange(int(dur * SR)) / SR
    f = 3200 * np.exp(-t * 16) + 260
    sweep = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4
    gl = sfx_glitch(dur) * 0.7
    return hp(sweep + gl, 300) * 0.85

def sfx_servo_move(dur=0.36):
    t = np.arange(int(dur * SR)) / SR
    am = 0.55 + 0.45 * np.sin(2 * np.pi * 15 * t)
    nz = bp(rng.uniform(-1, 1, len(t)), 900, 2600) * am
    return nz * env_adsr(dur, 0.03, 0.08, 0.7, 0.12) * 0.75

def sfx_scroll_stop(dur=1.5):
    """Designed hook SFX: accelerating scroll ticks then a hard slam."""
    out = np.zeros(int(dur * SR))
    offs = [0.0, 0.13, 0.24, 0.33, 0.40, 0.455, 0.50]
    for i, off in enumerate(offs):
        i0 = int(off * SR)
        f = 1500 + i * 260
        t = np.arange(max(1, len(out) - i0)) / SR
        out[i0:] += np.sin(2 * np.pi * f * t) * np.exp(-t * 150) * (0.35 + i * 0.09)
    i0 = int(0.56 * SR)
    im = sfx_impact(0.85, 1.35)
    out[i0:i0 + len(im)] += im[:max(0, len(out) - i0)] * 1.0
    sb = sfx_sub_drop(0.8)
    out[i0:i0 + len(sb)] += sb[:max(0, len(out) - i0)] * 0.55
    return np.tanh(out * 1.05) * 0.95

print("--- FrameFlow v4 SFX Extension Pack (15 sounds) ---")
SFX_MAP_V4 = {
    "hi_tick": sfx_hi_tick(0.05),
    "deep_boom": sfx_deep_boom(2.3),
    "crystal_ping": sfx_crystal_ping(1.7),
    "neon_hum": sfx_neon_hum(1.3),
    "machine_boot": sfx_machine_boot(1.15),
    "data_stream": sfx_data_stream(0.62),
    "charge_up": sfx_charge_up(0.95),
    "spin_up": sfx_spin_up(0.75),
    "power_chord": sfx_power_chord(0.95),
    "riser_impact": sfx_riser_impact(1.9),
    "whoosh_snap": sfx_whoosh_snap(0.24),
    "bass_wobble": sfx_bass_wobble(1.05),
    "zap_glitch": sfx_zap_glitch(0.22),
    "servo_move": sfx_servo_move(0.36),
    "scroll_stop": sfx_scroll_stop(1.5),
}
for _name, _arr in SFX_MAP_V4.items():
    save(f"{OUT}/sfx/{_name}.wav", stereo(_arr))

# ---- v4 BGM: neon drive (124 BPM synthwave) + hard trap (140 BPM) ----
print("--- FrameFlow v4 BGM Loops ---")
prog_neon = [(["A2", "E3", "C4"], "A1"), (["F2", "C3", "A3"], "F1"), (["C3", "G3", "E4"], "C2"), (["G2", "D3", "B3"], "G1")]
arp_neon = [["A3", "E4", "A4", "C5", "E5", "C5", "A4", "E4"], ["F3", "C4", "F4", "A4", "C5", "A4", "F4", "C4"],
            ["C4", "G4", "C5", "E5", "G5", "E5", "C5", "G4"], ["G3", "D4", "G4", "B4", "D5", "B4", "G4", "D4"]]
save(f"{OUT}/bgm/bgm_neon_drive.wav", make_loop(124, prog_neon, pluck_arp=arp_neon, drums=True, snare_on_24=True, pad_vel=0.8))

prog_hard = [(["D3", "F3", "A3"], "D1"), (["Bb2", "D3", "F3"], "Bb1"), (["G2", "Bb2", "D3"], "G1"), (["A2", "C#3", "E3"], "A1")]
arp_hard = [["D4", None, "A4", None, "F4", None, "A4", None], ["Bb3", None, "F4", None, "D4", None, "F4", None],
            ["G3", None, "D4", None, "Bb3", None, "D4", None], ["A3", None, "E4", None, "C#4", None, "E4", None]]
save(f"{OUT}/bgm/bgm_trap_hard.wav", make_loop(140, prog_hard, pluck_arp=arp_hard, drums=True, snare_on_24=True, pad_vel=0.7))

# ---- BPM sidecars so mix_audio.py can beat-sync ----
BPM_MAP = {
    "bgm_cinematic_dark": 88, "bgm_tech_pulse": 112, "bgm_uplift_arp": 98,
    "bgm_reel_trap": 108, "bgm_documentary_warm": 82, "bgm_neon_drive": 124, "bgm_trap_hard": 140,
}
import json as _json
for _name, _bpm in BPM_MAP.items():
    _p = f"{OUT}/bgm/{_name}.wav"
    if os.path.exists(_p):
        _sr, _d = None, None
        import wave as _w
        with _w.open(_p, 'rb') as _wf:
            _sr = _wf.getframerate(); _n = _wf.getnframes()
        with open(f"{OUT}/bgm/{_name}.bpm.json", 'w') as _f:
            _json.dump({"bpm": _bpm, "beatDur": round(60.0 / _bpm, 5), "loopSec": round(_n / _sr, 3), "sr": _sr}, _f)
print(f"V4 SYNTH DONE: +{len(SFX_MAP_V4)} SFX (total {len(SFX_MAP) + len(SFX_MAP_V4)}), 7 BGM loops with BPM sidecars")
