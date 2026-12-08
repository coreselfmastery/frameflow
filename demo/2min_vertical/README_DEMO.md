# DEMO — "The engine that made this video" (2:04 vertical)

The actual production build of the 2-minute vertical video, using the bundled
`video-studio-pro` kit end-to-end. Every file here ran for real:

```
audio/           23 TTS voiceover lines (z-ai tts, voice "jam")        [build output]
build/           storyboard.json + timeline.json + vo wavs              [build output]
page/            the motion build: imports the kit's modules
                 (Particles, KineticType, data-viz, TransitionRouter,
                 svg2scene) + bespoke renderers (the sandbox side)
output/          faceless_engine_2min_vertical.mp4 (1080x1920, 30fps)
                 + thumbnail_9x16.png (Shorts thumbnail from the real
                 75% frame)                                             [build output]
vo_lines.json    the 23-line script + TTS voice/speed config
gen_vo.py        stage 2: TTS per storyboard beat
build_storyboard.py  stage 1: script → storyboard.json + auto beat-splitting
                 at silences, re-hooks every 15s, transitions + SFX binding
record.py        stage 5a: headless Playwright real-time capture 1080x1920
mix.py           stage 5b: VO on word clock + SFX at storyboard times +
                 synth music with sidechain ducking → h264 MP4 + thumbnail
storyboard.json  reference copies of the real build outputs (wav paths
timeline.json    relative to this directory)
```

## The QA loop that ran (and caught real bugs)

Frames sampled at 0.5s / 25% / 50% / 75%, inspected by the multimodal
critique rubric. It found: (1) dead-black frames → fixed with depth layers +
brighter particles; (2) "SAMPLE FRAMES" pill overflow in the QA-loop
diagram → scene code rewritten, video re-recorded, re-mixed, re-checked:
PASS. That is exactly the loop described in the kit's `qa/critique_prompts.md`.

## Reproduce (headless, no GUI — the InstaBox way)

```bash
cd demo/2min_vertical

# 0. serve the repo root so ESM imports resolve over http
python3 -m http.server 8111 &        # from the REPO ROOT, not this dir

# 1. voiceover (needs z-ai TTS; audio/ ships pre-generated)
python3 gen_vo.py

# 2. storyboard + audit gate
python3 build_storyboard.py
python3 ../../video-studio-pro/qa/motion_audit.py build/storyboard.json

# 3. record (chromium headless; needs the http.server above)
python3 record.py                    # ~130s real-time

# 4. mix + final render + thumbnail
python3 mix.py                       # → output/faceless_engine_2min_vertical.mp4
```

The final video of this exact build is attached to the GitHub release
(`faceless_engine_2min_vertical.mp4`).
