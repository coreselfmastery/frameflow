#!/usr/bin/env python3
"""mix.py — stage 5b: audio mix + final MP4.
VO at storyboard times · SFX at storyboard times · synth music with
sidechain ducking under VO · h264 1080x1920 30fps output."""
import json
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.normpath(os.path.join(HERE, "..", "..", "video-studio-pro"))
B = os.path.join(HERE, "build")
DL = os.path.join(HERE, "output")
os.makedirs(DL, exist_ok=True)

TL = json.load(open(os.path.join(B, "timeline.json")))
lead = json.load(open(os.path.join(B, "lead.json")))["lead"]
total = TL["total"]

# 1. synth SFX bank (local, free)
subprocess.run(["bash", os.path.join(KIT, "plugins", "sfx_bank.sh"), "all"],
               env={**os.environ, "SFX_DIR": os.path.join(B, "sfx")}, check=True, capture_output=True)

# 2. synth music bed (drone pad, fades)
music = os.path.join(B, "music.wav")
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i",
                "aevalsrc='0.15*sin(2*PI*55*t)+0.09*sin(2*PI*82.4*t)+0.07*sin(2*PI*110.5*t)+0.04*sin(2*PI*164.8*t)':d=" f"{total + 1.5:.2f}",
                "-af", "tremolo=f=0.13:d=0.3,lowpass=f=420,afade=t=in:st=0:d=2,afade=t=out:st=" f"{total - 1.2:.2f}" ":d=1.2,volume=1.2",
                "-ar", "48000", "-ac", "2", music], check=True)

# 3. build filter graph
vo_inputs, sfx_inputs = [], []
for s in TL["scenes"]:
    vo_inputs.append((s["wav"], s["vo_start"]))
    for fx in s.get("sfx", []):
        sfx_inputs.append((os.path.join(B, "sfx", f"{fx['name']}.wav"), s["start"] + fx["at"], fx.get("gain", 1.0)))

cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
       "-ss", f"{lead:.3f}", "-i", os.path.join(B, "raw.webm")]

fc = []
n = 1  # input index counter
vo_labels = []
for wav, t in vo_inputs:
    cmd += ["-i", wav]
    fc.append(f"[{n}:a]adelay={int(t * 1000)}|{int(t * 1000)}[v{n}]")
    vo_labels.append(f"[v{n}]")
    n += 1
fc.append("".join(vo_labels) + f"amix=inputs={len(vo_labels)}:duration=longest:normalize=0[vomix]")
sfx_labels = []
for wav, t, gain in sfx_inputs:
    cmd += ["-i", wav]
    fc.append(f"[{n}:a]volume={gain},adelay={int(t * 1000)}|{int(t * 1000)}[s{n}]")
    sfx_labels.append(f"[s{n}]")
    n += 1
if sfx_labels:
    fc.append("".join(sfx_labels) + f"amix=inputs={len(sfx_labels)}:duration=longest:normalize=0[sfxmix]")
cmd += ["-i", music]
fc.append(f"[{n}:a]volume=0.30[mus]")
fc.append("[vomix]asplit=2[voA][voB]")  # a label feeds ONE filter only → split it
fc.append("[mus][voB]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=450[duck]")
if sfx_labels:
    fc.append("[voA][sfxmix][duck]amix=inputs=3:duration=longest:normalize=0[aout]")
else:
    fc.append("[voA][duck]amix=inputs=2:duration=longest:normalize=0[aout]")

cmd += ["-filter_complex", ";".join(fc), "-map", "0:v", "-map", "[aout]",
        "-t", f"{total + 0.6:.2f}", "-r", "30",
        "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
        os.path.join(DL, "faceless_engine_2min_vertical.mp4")]

r = subprocess.run(cmd, capture_output=True, text=True)
print(r.stderr[-1200:] if r.returncode else f"FINAL: {os.path.join(DL, 'faceless_engine_2min_vertical.mp4')}")
sys = None
if r.returncode:
    raise SystemExit(1)

# 4. thumbnail from the real 75% frame
src = os.path.join(B, "thumb_src.png")
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-ss", f"{total * 0.75:.2f}",
                "-i", os.path.join(DL, "faceless_engine_2min_vertical.mp4"), "-frames:v", "1", src], check=True)
r2 = subprocess.run(["python3", os.path.join(KIT, "plugins", "thumbnail_forge.py"), src,
                    "--pattern", "three_word_hook", "--text", "AI BUILT THIS",
                    "--accent", "#4f8cff", "--shorts", "--out", os.path.join(DL, "thumbnail_9x16.png")],
                   capture_output=True, text=True)
print(r2.stdout.strip() or r2.stderr.strip())
