#!/usr/bin/env python3
"""FrameFlow v5 Audio Expansion Pack — 16 new SFX + 3 new BGM loops (self-contained).
Outputs into assets/audio/sfx and assets/audio/bgm with BPM sidecars."""
import os, wave, json
import numpy as np
from scipy.signal import butter, lfilter, sosfilt

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "audio")
os.makedirs(f"{OUT}/bgm", exist_ok=True)
os.makedirs(f"{OUT}/sfx", exist_ok=True)
rng = np.random.default_rng(7777)

def n(name):
    names = {'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'Gb':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11}
    k, octv = name[:-1], int(name[-1])
    midi = 12 * (octv + 1) + names[k]
    return 440.0 * (2 ** ((midi - 69) / 12.0))

def env_adsr(dur, a=0.01, d=0.1, s=0.7, r=0.3, sr=SR):
    total_n = max(1, int(dur * sr)); e = np.ones(total_n)
    ai = min(total_n, int(a * sr)); di = min(total_n, int((a + d) * sr))
    if ai > 0: e[:ai] = np.linspace(0, 1, ai)
    if di > ai: e[ai:di] = np.linspace(1, s, di - ai)
    ri = max(0, min(total_n, int((dur - r) * sr)))
    if total_n > ri: e[ri:] *= np.linspace(1, 0, total_n - ri)
    return e

def lp(x, fc, order=2):
    fc = min(max(20.0, fc), SR*0.48); b, a = butter(order, fc/(SR/2), 'low'); return lfilter(b, a, x)
def hp(x, fc, order=2):
    fc = min(max(20.0, fc), SR*0.48); b, a = butter(order, fc/(SR/2), 'high'); return lfilter(b, a, x)
def bp(x, lo, hi, order=2):
    lo = max(25.0, min(lo, SR*0.46)); hi = max(lo+30.0, min(hi, SR*0.48))
    sos = butter(order, [lo/(SR/2), hi/(SR/2)], 'band', output='sos'); return sosfilt(sos, x)

def stereo(x, width=0.32):
    d = int(0.011*SR)
    l = x; r = np.concatenate([np.zeros(d), x[:-d]]) if len(x) > d else x
    mid = (l+r)*0.5
    return np.stack([l + width*(l-mid), mid + width*(r-mid)], axis=1)

def save(path, data, gain=1.0):
    if data.ndim == 1: data = np.stack([data, data], axis=1)
    data = data*gain; peak = np.abs(data).max()
    if peak > 0.96: data = data*(0.94/peak)
    out = (np.clip(data, -1, 1)*32767).astype(np.int16)
    with wave.open(path, 'wb') as wf:
        wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes(out.tobytes())

def norm_rms(data, target_db=-18):
    rms = np.sqrt(np.mean(data**2)) + 1e-9
    return data * ((10**(target_db/20))/rms)

def reverb(x, wet=0.3, decay=0.5):
    if x.ndim == 2: return np.stack([reverb(x[:,0], wet, decay), reverb(x[:,1], wet, decay)], axis=1)
    y = np.copy(x)
    for i, d in enumerate([0.021, 0.037, 0.059, 0.089]):
        delay = int(d*SR)
        if len(x) > delay: y[delay:] += x[:-delay] * wet * (decay ** (i+1))
    return y

def saw_stack(freq, dur, voices=5, detune=0.006, sr=SR):
    t = np.arange(int(dur*sr))/sr
    out = np.zeros_like(t)
    for v in range(voices):
        f = freq * (1 + detune*(v-(voices-1)/2))
        ph = rng.uniform(0, 2*np.pi)
        out += (2*((f*t + ph/(2*np.pi)) % 1.0) - 1)/voices
    return out

def sub_hit(dur, f=55, sr=SR):
    t = np.arange(int(dur*sr))/sr
    pitch = f * (1 + 1.8*np.exp(-t*34))
    return np.sin(2*np.pi*np.cumsum(pitch)/sr)

def kick(dur=0.28, sr=SR):
    t = np.arange(int(dur*sr))/sr
    pitch = 48 + 135*np.exp(-t*42)
    body = np.sin(2*np.pi*np.cumsum(pitch)/sr)*np.exp(-t*14)
    clk = hp(rng.uniform(-1,1,len(t)), 2200)*np.exp(-t*110)*0.25
    return np.tanh((body+clk)*1.4)

def hat(dur=0.05, sr=SR):
    t = np.arange(int(dur*sr))/sr
    return hp(rng.uniform(-1,1,len(t)), 6800)*np.exp(-t*80)

def snare(dur=0.18, sr=SR):
    t = np.arange(int(dur*sr))/sr
    noise = bp(rng.uniform(-1,1,len(t)), 900, 6500)*np.exp(-t*22)
    tone = np.sin(2*np.pi*185*t)*np.exp(-t*32)*0.55
    return np.tanh((noise+tone)*1.2)

def pluck(freq, dur=0.7, sr=SR):
    t = np.arange(int(dur*sr))/sr
    return (np.sin(2*np.pi*freq*t) + 0.5*np.sin(4*np.pi*freq*t) + 0.22*np.sin(6*np.pi*freq*t)) * np.exp(-t*6.5) * env_adsr(dur, 0.004, 0.05, 0.4, 0.2)

# ================= V5 SFX (16) =================
def sfx_zoom_warp(dur=0.7):
    t = np.arange(int(dur*SR))/SR
    x = rng.uniform(-1, 1, len(t))
    out = np.zeros_like(t)
    for i in range(6):
        lo_f = 180 * (1.5 ** i)
        hi_f = lo_f * 2.4
        band = bp(x, lo_f, hi_f, order=1)
        # each higher band fades in later -> perceived upward warp
        gate = np.clip((t/dur)*6 - i + 1, 0, 1) ** 2
        out += band * gate
    return np.tanh(out * (t/dur)**0.5 * env_adsr(dur, 0.02, 0.1, 0.8, 0.25) * 2.2)

def sfx_pixel_pop(dur=0.16):
    t = np.arange(int(dur*SR))/SR
    f0 = 1400 + rng.uniform(-200, 500)
    f = f0 * (1 + 1.6*np.exp(-t*90))
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t*40) * 0.8

def sfx_water_drop(dur=0.5):
    t = np.arange(int(dur*SR))/SR
    f = 900*np.exp(-t*8) + 240
    body = np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t*10)
    plop = bp(rng.uniform(-1,1,len(t)), 500, 2400) * np.exp(-t*60) * 0.4
    return body + plop

def sfx_crowd_cheer(dur=2.4):
    t = np.arange(int(dur*SR))/SR
    noise = rng.uniform(-1, 1, len(t))
    cheer = bp(noise, 500, 3200, order=1) * env_adsr(dur, 0.35, 0.5, 0.65, 0.7) * 0.5
    for f, a in [(620, 0.1), (940, 0.07), (1350, 0.05)]:
        cheer += np.sin(2*np.pi*f*t + rng.uniform(0, 6)) * a * env_adsr(dur, 0.4, 0.4, 0.6, 0.6)
    claps = np.zeros_like(t)
    for _ in range(26):
        ct = rng.uniform(0.15, dur*0.8)
        ci = int(ct*SR)
        claps[ci:ci+int(0.02*SR)] += bp(rng.uniform(-1,1,int(0.02*SR)), 1100, 5200) * 0.6 * rng.uniform(0.5, 1)
    return np.tanh(cheer + claps*env_adsr(dur, 0.3, 0.3, 0.5, 0.6))

def sfx_alarm_siren(dur=1.6):
    t = np.arange(int(dur*SR))/SR
    f = 720 + 240*np.sin(2*np.pi*1.9*t)
    x = np.sin(2*np.pi*np.cumsum(f)/SR)
    x += 0.35*np.sin(2*np.pi*np.cumsum(f*2.02)/SR)
    return x * env_adsr(dur, 0.03, 0.1, 0.8, 0.3) * 0.75

def sfx_dial_up(dur=1.5):
    t = np.arange(int(dur*SR))/SR
    out = np.zeros_like(t)
    seq = [(0.0, 0.35, 980), (0.4, 0.35, 1180), (0.85, 0.62, 1850)]
    for st, sd, f in seq:
        i0 = int(st*SR); n_ = int(sd*SR)
        seg = np.sin(2*np.pi*f*np.arange(n_)/SR) * env_adsr(sd, 0.01, 0.05, 0.7, 0.08)
        out[i0:i0+n_] += seg
    i1 = int(1.35*SR); n1 = int(0.15*SR)
    out[i1:i1+n1] += bp(rng.uniform(-1,1,n1), 1800, 4200) * np.exp(-np.arange(n1)/SR*18) * 0.5
    return out * 0.65

def sfx_rise_shimmer(dur=1.6):
    t = np.arange(int(dur*SR))/SR
    out = np.zeros_like(t)
    for f0 in (520, 780, 1170, 1750, 2600):
        f = f0 * (0.6 + 0.8*(t/dur)**1.5)
        out += np.sin(2*np.pi*np.cumsum(f)/SR + rng.uniform(0, 6)) * 0.16
    noise = hp(rng.uniform(-1,1,len(t)), 3400) * (t/dur)**2 * 0.24
    return np.tanh((out+noise) * env_adsr(dur, 0.25, 0.2, 0.9, 0.12))

def sfx_sub_impact(dur=1.5):
    t = np.arange(int(dur*SR))/SR
    sub = sub_hit(dur, f=42) * np.exp(-t*3.2)
    clap = bp(rng.uniform(-1,1,len(t)), 300, 1900) * np.exp(-t*26) * 0.55
    tone = np.sin(2*np.pi*110*t)*np.exp(-t*9)*0.3
    return np.tanh((sub*1.4 + clap + tone))

def sfx_future_pad(dur=2.6):
    t = np.arange(int(dur*SR))/SR
    out = np.zeros_like(t)
    for f0, a in [(220, 0.3), (277.2, 0.24), (329.6, 0.22), (440, 0.14), (554.4, 0.1)]:
        out += saw_stack(f0, dur, voices=3, detune=0.008) * a
    # time-varying lowpass via block processing (cutoff breathes 900->2300->900 Hz)
    n_blocks = 12
    bl = len(out) // n_blocks
    y = np.zeros_like(out)
    for i in range(n_blocks):
        fc = 900 + 1400 * np.sin(np.pi * i / (n_blocks - 1))
        seg = out[i*bl:(i+1)*bl if i < n_blocks-1 else len(out)]
        y[i*bl:i*bl+len(seg)] = lp(seg, fc)
    return np.tanh(y * env_adsr(dur, 0.5, 0.5, 0.7, 0.9) * 1.3) * 0.7

def sfx_typewriter_ding(dur=1.1):
    t = np.arange(int(dur*SR))/SR
    bell = (np.sin(2*np.pi*1720*t) + 0.5*np.sin(2*np.pi*3440*t) + 0.25*np.sin(2*np.pi*5160*t)) * np.exp(-t*6)
    clack = bp(rng.uniform(-1,1,len(t)), 1500, 6000) * np.exp(-t*90) * 0.5
    return bell + clack

def sfx_glass_break(dur=0.9):
    t = np.arange(int(dur*SR))/SR
    out = np.zeros_like(t)
    for _ in range(16):
        ct = rng.uniform(0, 0.3); dur_s = rng.uniform(0.08, 0.3)
        i0 = int(ct*SR); n_ = int(dur_s*SR)
        if i0+n_ > len(out): n_ = len(out)-i0
        if n_ <= 0: continue
        f = rng.uniform(2200, 7800)
        out[i0:i0+n_] += np.sin(2*np.pi*f*np.arange(n_)/SR)*np.exp(-np.arange(n_)/SR*24)*rng.uniform(0.25, 0.7)
    crash = hp(rng.uniform(-1,1,len(t)), 3800)*np.exp(-t*10)*0.4
    return np.tanh(out + crash)

def sfx_switch_click(dur=0.14):
    t = np.arange(int(dur*SR))/SR
    click1 = bp(rng.uniform(-1,1,len(t)), 2000, 7000)*np.exp(-t*160)
    click2 = np.sin(2*np.pi*240*t)*np.exp(-t*90)*0.4
    return np.tanh((click1+click2)*2.2)*0.8

def sfx_energy_pulse(dur=1.1):
    t = np.arange(int(dur*SR))/SR
    f = 180 + 60*np.sin(2*np.pi*2.6*t)
    body = np.sin(2*np.pi*np.cumsum(f)/SR)
    shimmer = bp(rng.uniform(-1,1,len(t)), 2600, 7200)*(0.3+0.3*np.sin(2*np.pi*7*t))*0.3
    return np.tanh((body*0.8 + shimmer) * env_adsr(dur, 0.03, 0.2, 0.75, 0.4))

def sfx_choir_hit(dur=2.2):
    t = np.arange(int(dur*SR))/SR
    out = np.zeros_like(t)
    for f0, a in [(261.6, 0.3), (329.6, 0.26), (392.0, 0.26), (523.3, 0.2), (659.3, 0.12)]:
        out += saw_stack(f0, dur, voices=4, detune=0.012) * a
    out = lp(out, 2400)
    return np.tanh(out * env_adsr(dur, 0.28, 0.3, 0.6, 1.0) * 1.5) * 0.72

def sfx_snare_build(dur=1.7):
    t = np.arange(int(dur*SR))/SR
    out = np.zeros_like(t)
    n_hits = 9
    for i in range(n_hits):
        st = (i/n_hits)**1.7 * dur * 0.82
        vel = 0.25 + 0.75*(i/(n_hits-1))
        i0 = int(st*SR)
        s = snare(0.14) * vel
        out[i0:i0+len(s)] += s[:max(0, len(out)-i0)]
    out += hp(rng.uniform(-1,1,len(t)), 2800)*((t/dur)**3)*0.28
    return np.tanh(out*1.2)

def sfx_vinyl_scratch(dur=0.5):
    t = np.arange(int(dur*SR))/SR
    f = 300 + 2200*np.exp(-t*10) - 1600*np.exp(-((t-0.18)**2)/0.004)
    tone = np.sin(2*np.pi*np.cumsum(np.maximum(40, f))/SR)
    noise = bp(rng.uniform(-1,1,len(t)), 800, 5200)*0.5
    return np.tanh((tone*0.7 + noise) * env_adsr(dur, 0.01, 0.08, 0.7, 0.18) * 1.8)

print("--- FrameFlow v5 SFX Pack (16 new) ---")
SFX_V5 = {
    "zoom_warp": sfx_zoom_warp(0.7),
    "pixel_pop": sfx_pixel_pop(0.16),
    "water_drop": sfx_water_drop(0.5),
    "crowd_cheer": sfx_crowd_cheer(2.4),
    "alarm_siren": sfx_alarm_siren(1.6),
    "dial_up": sfx_dial_up(1.5),
    "rise_shimmer": sfx_rise_shimmer(1.6),
    "sub_impact": sfx_sub_impact(1.5),
    "future_pad": sfx_future_pad(2.6),
    "typewriter_ding": sfx_typewriter_ding(1.1),
    "glass_break": sfx_glass_break(0.9),
    "switch_click": sfx_switch_click(0.14),
    "energy_pulse": sfx_energy_pulse(1.1),
    "choir_hit": sfx_choir_hit(2.2),
    "snare_build": sfx_snare_build(1.7),
    "vinyl_scratch": sfx_vinyl_scratch(0.5),
}
for name, arr in SFX_V5.items():
    save(f"{OUT}/sfx/{name}.wav", stereo(arr))
print(f"saved {len(SFX_V5)} SFX")

# ================= V5 BGM (3 loops) =================
def make_loop_v5(bpm, progression, pluck_arp=None, pluck_pattern=None, drums=True, pad_vel=1.0, snare_on_24=False, hat_16=False, vinyl=0.0):
    spb = 60.0/bpm; bar = spb*4
    total = len(progression)*bar; N = int(total*SR)
    mixL = np.zeros(N); mixR = np.zeros(N)
    def add(sig, t0, gl=1.0, gr=1.0):
        idx = int(t0*SR)
        if idx >= N: return
        seg = sig[:N-idx]
        mixL[idx:idx+len(seg)] += seg*gl
        mixR[idx:idx+len(seg)] += seg*gr
    for bi, (chord, root) in enumerate(progression):
        t0 = bi*bar
        for f in [n(x) for x in chord]:
            v = saw_stack(f, bar+0.25, voices=4, detune=0.004)*0.14*pad_vel
            v = lp(v, 950 + 220*np.sin(bi+0.5))
            v *= env_adsr(bar+0.25, a=0.6, d=0.4, s=0.75, r=0.6)
            pan = 0.65 + 0.35*np.sin(f)
            add(v, t0, pan*0.7, (1.35-pan)*0.7)
    for bi, (_, root) in enumerate(progression):
        t0 = bi*bar
        b = sub_hit(bar*0.94, f=n(root))*env_adsr(bar*0.94, a=0.02, d=0.2, s=0.6, r=0.3)
        add(b*0.65, t0, 0.55, 0.55)
    if pluck_pattern:
        for (beat, note, vel) in pluck_pattern:
            p = hp(pluck(n(note), min(1.5, spb*2))*vel*0.48, 220)
            add(reverb(p, wet=0.42, decay=0.7), beat*spb, 0.85, 0.85)
    if pluck_arp:
        for bi in range(len(progression)):
            seq = pluck_arp[bi % len(pluck_arp)]
            for si, note in enumerate(seq):
                if note is None: continue
                p = hp(pluck(n(note), spb*0.85)*0.34, 280)
                pw = reverb(p, wet=0.32, decay=0.65)
                pan = 0.55 + 0.45*((si % 4)/3)
                add(pw, bi*bar + si*(spb/2), pan*0.65, (1.4-pan)*0.65)
    if drums:
        for bi in range(len(progression)):
            for beat in range(4):
                add(kick(0.28)*0.62, bi*bar + beat*spb, 0.55, 0.55)
                add(hat(0.05)*(0.34 if beat % 2 else 0.20), bi*bar + beat*spb + spb/2, 0.45, 0.52)
                if snare_on_24 and beat in (1, 3):
                    add(snare(0.16)*0.42, bi*bar + beat*spb, 0.5, 0.5)
                if hat_16:
                    for h16 in (0.25, 0.75):
                        add(hat(0.03)*0.12, bi*bar + beat*spb + h16*spb, 0.4, 0.48)
    if vinyl > 0:
        dust = lp(rng.uniform(-1, 1, N), 4200)
        crackle = (np.abs(dust) > 2.1).astype(np.float64) * dust
        mixL += crackle*vinyl; mixR += crackle*vinyl*0.9
    mix = np.tanh(np.stack([mixL, mixR], axis=1)*1.1)*0.92
    return norm_rms(mix, -18)

print("--- v5 BGM loops ---")
# 1. Epic hybrid: cinematic minor + modern 808 drive (100 BPM)
prog_epic = [(["D3","F3","A3","D4"], "D1"), (["Bb2","D3","F3","Bb3"], "Bb1"), (["F2","A2","C3","F3"], "F1"), (["C3","E3","G3","C4"], "C2")]
motif_epic = [(0.0,"D5",0.7),(1.5,"A4",0.6),(2.0,"F4",0.5),(4.0,"Bb4",0.65),(5.5,"F4",0.55),(8.0,"A4",0.7),(9.5,"E4",0.5),(12.0,"G4",0.65),(14.5,"D4",0.6)]
save(f"{OUT}/bgm/bgm_epic_hybrid.wav", make_loop_v5(100, prog_epic, pluck_pattern=motif_epic, drums=True, snare_on_24=True, pad_vel=1.05))

# 2. Lo-fi glow: warm jazzy, vinyl dust, soft drums (84 BPM)
prog_lofi = [(["F2","A2","C3","E3"], "F1"), (["D2","F2","A2","C3"], "D1"), (["Bb2","D3","F3","A3"], "Bb1"), (["G2","B2","D3","F#3"], "G1")]
arp_lofi = [["F4",None,"C4",None,"E4",None,"A3",None], ["D4",None,"A3",None,"C4",None,"F3",None],
            ["Bb3",None,"F3",None,"D4",None,"A3",None], ["G3",None,"D3",None,"B3",None,"F#4",None]]
save(f"{OUT}/bgm/bgm_lofi_glow.wav", make_loop_v5(84, prog_lofi, pluck_arp=arp_lofi, drums=True, pad_vel=0.8, vinyl=0.05))

# 3. Hyperpop rush: bright energetic 150 BPM
prog_hyper = [(["A2","C#3","E3","A3"], "A1"), (["F#2","A2","C#3","F#3"], "F#1"), (["D3","F#3","A3","D4"], "D2"), (["E3","G#3","B3","E4"], "E2")]
arp_hyper = [["A4","E5","C#5","E5","A5","E5","C#5","B4"], ["F#4","C#5","A4","C#5","F#5","C#5","A4","F#4"],
             ["D4","A4","F#4","A4","D5","A4","F#4","D4"], ["E4","B4","G#4","B4","E5","B4","G#4","E4"]]
save(f"{OUT}/bgm/bgm_hyperpop_rush.wav", make_loop_v5(150, prog_hyper, pluck_arp=arp_hyper, drums=True, snare_on_24=True, hat_16=True, pad_vel=0.72))

# BPM sidecars for all v5 loops
V5_BPM = {"bgm_epic_hybrid": 100, "bgm_lofi_glow": 84, "bgm_hyperpop_rush": 150}
for name, bpm in V5_BPM.items():
    p = f"{OUT}/bgm/{name}.wav"
    if os.path.exists(p):
        import wave as w
        with w.open(p, 'rb') as wf:
            sr, frames = wf.getframerate(), wf.getnframes()
        with open(f"{OUT}/bgm/{name}.bpm.json", 'w') as f:
            json.dump({"bpm": bpm, "beatDur": round(60.0/bpm, 5), "loopSec": round(frames/sr, 3), "sr": sr}, f)
print("V5 AUDIO DONE: +16 SFX, +3 BGM with BPM sidecars")
