#!/usr/bin/env bash
# sfx_bank.sh — LOCAL SFX synthesis via FFmpeg (gaps #24-25: transitions land silent)
# Zero downloads, zero licensing, unlimited: every whoosh/impact/rise is
# generated with ffmpeg audio filters. Pure aevalsrc math envelopes = robust.
#
# Usage:
#   bash plugins/sfx_bank.sh whoosh     -> assets/sfx/whoosh.wav
#   bash plugins/sfx_bank.sh all         -> the full bank
#   bash plugins/sfx_bank.sh list
# Bind them in the storyboard: scene.sfx = [{at: 0.4, name: "whoosh"}]
set -u
OUT="${SFX_DIR:-assets/sfx}"
mkdir -p "$OUT"

synth() { # name [ffmpeg-args...]
  local name="$1"; shift
  ffmpeg -hide_banner -loglevel error -y "$@" -ac 2 -ar 48000 "$OUT/$name.wav" \
    && echo "[sfx] $OUT/$name.wav"
}

whoosh()  { synth whoosh -f lavfi -i "anoisesrc=d=0.7:c=pink:a=0.8" \
  -af "highpass=f=200,lowpass=f=3200,afade=t=in:st=0:d=0.18,afade=t=out:st=0.35:d=0.35,volume=1.6" ; }

impact()  { synth impact -f lavfi \
  -i "aevalsrc='sin(2*PI*70*t)*exp(-9*t)+0.3*sin(2*PI*210*t)*exp(-9*t)':d=0.4" \
  -af "volume=2.4,alimiter=limit=0.95" ; }

riser()   { synth riser -f lavfi \
  -i "aevalsrc='sin(2*PI*(100+200*t)*t)*min(1,0.15+t*0.55)':d=1.6" \
  -af "afade=t=out:st=1.25:d=0.35" ; }

pop()     { synth pop -f lavfi -i "aevalsrc='sin(2*PI*880*t)*exp(-24*t)':d=0.18" \
  -af "volume=1.6" ; }

glitch()  { synth glitch -f lavfi -i "anoisesrc=d=0.2:c=white:a=0.8" \
  -af "highpass=f=1200,tremolo=f=38:d=0.9,volume=1.4" ; }

subhit()  { synth subhit -f lavfi -i "aevalsrc='sin(2*PI*45*t)*exp(-5*t)':d=0.8" \
  -af "volume=2.6,alimiter=limit=0.95" ; }

tick()    { synth tick -f lavfi -i "aevalsrc='sin(2*PI*1900*t)*exp(-90*t)':d=0.06" \
  -af "volume=1.2" ; }

case "${1:-list}" in
  whoosh) whoosh ;;
  impact) impact ;;
  riser)  riser ;;
  pop)    pop ;;
  glitch) glitch ;;
  subhit) subhit ;;
  tick)    tick ;;
  all)    whoosh; impact; riser; pop; glitch; subhit; tick ;;
  list|*) echo "sfx_bank: whoosh | impact | riser | pop | glitch | subhit | tick | all   (out: $OUT)" ;;
esac

# Mix into the final video (pipeline stage 5, with VO ducking):
#   ffmpeg -i video.mp4 -i vo.wav -i music.wav -i sfx/*.wav \
#     -filter_complex "[2:a]volume=0.22,sidechaincompress=[1:a][sc]...[m]" ...
