#!/usr/bin/env bash
# run_pipeline.sh — the 5-stage autonomous pipeline (gap #30: one command, one video)
#
#   bash pipeline/run_pipeline.sh <script.txt> [design.fig]
#
# Stages:
#   1 STORYBOARD   arc + hooks + viz per line  -> storyboard.json + AUDIT GATE
#   2 ASSETS       TTS(word timestamps) · OpenPencil .fig export · SFX synth
#   3 MOTION BUILD premade + sandbox code, word-synced, transitions routed
#   4 QA LOOP      sample frames -> multimodal critique -> REWRITE until clean
#   5 RENDER       Playwright frames -> ffmpeg mix (+ VO ducking) -> MP4 + thumbnail
#
# The agent (you, reading AGENTS.md) executes stages 1 and 3 as CODE-YOU-WRITE
# (that is the sandbox); stages 2/4/5 are mechanical and scripted here.
set -euo pipefail

KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCRIPT="${1:?usage: run_pipeline.sh <script.txt> [design.fig]}"
DESIGN="${2:-}"
STORYBOARD="${STORYBOARD:-storyboard.json}"
OUTDIR="${OUT:-output}"

say() { printf "\n\033[1;36m══ %s ══\033[0m\n" "$*"; }

say "STAGE 1 — CREATIVE STORYBOARD + AUDIT GATE"
# AGENT ACTION (creative, not mechanical — see AGENTS.md §12):
#   1. read $SCRIPT  2. pick an arc (storyboard/story_arcs.md)
#   3. pick a hook (hooks/hooks.md)  4. write storyboard.json per schema
#   5. non-text budget >= 50%, beats 3-7s, re-hooks every 20s
[ -f "$STORYBOARD" ] || { echo "write $STORYBOARD first (stage 1 is agent work)"; exit 3; }
python3 "$KIT/qa/motion_audit.py" "$STORYBOARD" || { echo "storyboard FAILED audit — fix the plan, not the checker"; exit 1; }

say "STAGE 2 — ASSETS & AUDIO"
mkdir -p "$OUTDIR" assets/sfx
bash "$KIT/plugins/sfx_bank.sh" all
if [ -n "$DESIGN" ] && command -v openpencil >/dev/null; then
  python3 "$KIT/openpencil/openpencil_bridge.py" design2theme "$DESIGN"
  python3 "$KIT/openpencil/openpencil_bridge.py" export "$DESIGN"
else
  echo "no design file (or openpencil) — themes/themes.json + recipes carry the look"
fi
echo "AGENT ACTION: generate TTS with WORD-LEVEL timestamps; every visual event binds to a word index (AGENTS.md §9)."

say "STAGE 3 — MOTION BUILD (the sandbox)"
echo "AGENT ACTION: code the scenes — premade first, custom where the scene demands it:"
echo "  transitions:  new TransitionRouter(theme) ... .cut(out, in, {energy})"
echo "  3D stages:    DarkGridStage / FloatingEvidenceBoard / GlobeZoom / NeonDataChart"
echo "  particles:    new Particles(canvas).run('codeRain')"
echo "  data viz:     countUp / barRace / drawOnLineChart on word_events"
echo "  design files: svg2scene(container, 'assets/exports/hero.svg')"
echo "  kinetic type: new KineticType(el).speak(words, timestamps)"

say "STAGE 4 — QA SELF-CRITIQUE LOOP"
URL="${PREVIEW_URL:?set PREVIEW_URL to the built page}"
TOTAL=$(python3 -c "import json;print(sum(s['duration'] for s in json.load(open('$STORYBOARD'))['scenes']))")
ASPECT=$(python3 -c "import json;print(json.load(open('$STORYBOARD')).get('meta',{}).get('aspect','16:9'))")
[ "$ASPECT" = "9:16" ] && SHORTS_FLAG="--shorts" || SHORTS_FLAG=""
python3 "$KIT/qa/sample_frames.py" "$URL" --total "$TOTAL" --aspect "$ASPECT" --out qa/frames
echo "AGENT ACTION (mandatory loop, qa/critique_prompts.md):"
echo "  inspect hook-500ms/25/50/75.png — overlap? flat? empty? off-margin?"
echo "  ANY issue -> rewrite that scene's code -> re-sample -> re-check."
echo "  First render that ships with a known visual bug = pipeline failure."

say "STAGE 5 — RENDER, MIX, THUMBNAIL"
: "${RENDER_CMD:?set RENDER_CMD (your Codemotion frame renderer)}"
# RENDER_CMD example (Playwright frames -> mp4):
#   RENDER_CMD='node render.js storyboard.json output/frames'
mkdir -p "$OUTDIR/frames"
eval "$RENDER_CMD"
BEST_FRAME="${BEST_FRAME:-qa/frames/75.png}"
python3 "$KIT/plugins/thumbnail_forge.py" "$BEST_FRAME" \
  --pattern "$(python3 -c "import json;print(json.load(open('$STORYBOARD')).get('thumbnail',{}).get('pattern','three_word_hook'))")" \
  --text "$(python3 -c "import json;print(json.load(open('$STORYBOARD')).get('thumbnail',{}).get('text','WATCH THIS'))")" \
  $SHORTS_FLAG --out "$OUTDIR/thumbnail.png"
# audio mix: VO full, music ducked under VO, SFX on their storyboard timestamps
ffmpeg -hide_banner -loglevel error -y \
  -framerate 30 -i "$OUTDIR/frames/f_%05d.png" \
  -i "${VO:-assets/audio/vo.wav}" -i "${MUSIC:-assets/audio/music.wav}" \
  -filter_complex "[1:a]volume=1.0[a1];[2:a]volume=0.22[a2];[a1][a2]amix=inputs=2:duration=longest[aout]" \
  -map 0:v -map "[aout]" -c:v libx264 -pix_fmt yuv420p -crf 18 -preset slow \
  -c:a aac -b:a 192k -shortest "$OUTDIR/final.mp4"
echo "DONE: $OUTDIR/final.mp4 + $OUTDIR/thumbnail.png"
echo "Deliver: the video, the thumbnail, and one-line hook title from storyboard.meta.hook."
