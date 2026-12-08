#!/usr/bin/env python3
"""engine/tts_kokoro.py — LOCAL Kokoro-82M voiceover generator (FrameFlow v3.1+).

THE voice pipeline: local Kokoro TTS, always. No cloud TTS, no espeak fallback.
Any agent on any box (local or InstaBox) gets the same studio-grade narration:

  python3 engine/tts_kokoro.py projects/<name>            # whole project
  python3 engine/tts_kokoro.py projA projB --force       # multi-project (model loads once)
  python3 engine/tts_kokoro.py --test "line" --voice bm_george --out /tmp/x.wav

Per beat: synth 24kHz mono -> ffmpeg broadcast chain (silence compression +
loudnorm -16 LUFS) -> 48kHz mono wav -> vo_manifest.json (id, file, dur).

Voices (finance-grade picks starred):
  bm_george*   deep British male     — Bloomberg-documentary authority
  bf_emma*     crisp British female  — analyst-briefing clarity
  af_heart*    warm American female  — premium-brand narration
  af_bella     bright American female
  af_nicole    soft American female
  am_adam      standard American male
  am_michael   punchy American male
  af_sky / af_kore / am_puck / bf_alice / bf_lily ... (Kokoro-82M voicebank)
"""
import argparse
import json
import os
import re
import subprocess
import sys
import time

VOICES = [
    'bm_george', 'bf_emma', 'af_heart', 'af_bella', 'af_nicole', 'af_sky',
    'af_kore', 'af_aoede', 'af_alloy', 'af_jessica', 'af_nova', 'af_sarah',
    'am_adam', 'am_michael', 'am_puck', 'am_onyx', 'bf_alice', 'bf_lily',
    'bm_fable',
]

FFMPEG_POST = (
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,"
    "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.10,areverse,"
    "silenceremove=stop_periods=-1:stop_duration=0.30:stop_threshold=-42dB:stop_silence=0.16,"
    "loudnorm=I=-16:TP=-1.5:LRA=11"
)


def clean_text(t: str) -> str:
    """Strip markdown / emoji / symbols that break G2P."""
    t = re.sub(r'[*_`#>]+', '', str(t))
    t = re.sub(r'[\U0001F300-\U0001FAFF\u2600-\u27BF]', '', t)
    t = t.replace('—', ', ').replace('–', ', ').replace('  ', ' ')
    return t.strip()


def probe_dur(file: str) -> float:
    try:
        out = subprocess.run(
            ['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
             '-of', 'default=nw=1:nk=1', file],
            capture_output=True, text=True, timeout=30)
        return float(out.stdout.strip()) or 2.5
    except Exception:
        return 2.5


def synth(pipeline, text: str, voice: str, speed: float):
    """Synthesize one line; concatenates chunk audio, returns float32 @24kHz."""
    import numpy as np
    parts = []
    for chunk in pipeline(text, voice=voice, speed=speed):
        if chunk.audio is not None:
            a = chunk.audio
            try:
                a = a.detach().cpu().numpy()
            except AttributeError:
                pass
            parts.append(a)
    if not parts:
        return None
    audio = parts[0] if len(parts) == 1 else np.concatenate(parts)
    return audio


def post_process(raw_wav: str, out_wav: str, tempo: float = 1.0):
    """Broadcast chain: silence compression + optional tempo + loudnorm."""
    dur = probe_dur(raw_wav)
    chain = FFMPEG_POST
    if dur < 2.5:  # loudnorm unstable on very short clips -> plain normalize
        chain = chain.replace('loudnorm=I=-16:TP=-1.5:LRA=11', 'dynaudnorm=p=0.9')
    filters = chain if abs(tempo - 1.0) < 1e-3 else f"atempo={tempo:.3f},{chain}"
    subprocess.run(
        ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', raw_wav,
         '-af', filters, '-ar', '48000', '-ac', '1', out_wav],
        check=True, timeout=120)


def run_project(project_dir: str, pipeline, voice: str, speed: float,
                force: bool, tempo: float, log=print):
    scripts_path = os.path.join(project_dir, 'scripts.json')
    if not os.path.exists(scripts_path):
        raise SystemExit(f'no scripts.json in {project_dir}')
    scripts = json.load(open(scripts_path))
    vo_dir = os.path.join(project_dir, 'assets', 'audio', 'vo')
    os.makedirs(vo_dir, exist_ok=True)
    manifest_path = os.path.join(project_dir, 'assets', 'audio', 'vo_manifest.json')
    manifest = json.load(open(manifest_path)) if os.path.exists(manifest_path) else {}

    beats = []
    if isinstance(scripts.get('beats'), list) and scripts['beats']:
        beats = scripts['beats']
    else:
        for k in ('full', 'reel1', 'reel2'):
            beats += scripts.get(k) or []
    voice = scripts.get('channel', {}).get('voice') or voice
    speed = scripts.get('channel', {}).get('ttsSpeed') or speed

    n_done = 0
    t_start = time.time()
    for i, b in enumerate(beats):
        bid, text = b.get('id'), clean_text(b.get('text') or '')
        if not text:  # visual-only beat
            continue
        wav_path = os.path.join(vo_dir, f'{bid}.wav')
        if (not force and bid in manifest
                and os.path.exists(os.path.join(vo_dir, manifest[bid].get('file', '')))
                and os.path.getsize(os.path.join(vo_dir, manifest[bid].get('file', ''))) > 6000):
            continue
        raw = wav_path + '.raw.wav'
        audio = synth(pipeline, text, voice, speed)
        if audio is None:
            log(f'  [vo] {i+1}/{len(beats)} {bid} KOKORO FAIL (empty audio)')
            continue
        import soundfile as sf
        sf.write(raw, audio, 24000)
        post_process(raw, wav_path, tempo)
        os.remove(raw)
        manifest[bid] = {'file': f'{bid}.wav', 'dur': round(probe_dur(wav_path), 2),
                         'voice': voice, 'engine': 'kokoro'}
        n_done += 1
        log(f'  [vo] {i+1}/{len(beats)} {bid} kokoro:{voice} '
            f'{manifest[bid]["dur"]:.2f}s')

    json.dump(manifest, open(manifest_path, 'w'), indent=2)
    log(f'[vo] {n_done} clip(s) synth in {time.time()-t_start:.1f}s -> {vo_dir}')
    return manifest


def main():
    ap = argparse.ArgumentParser(description='FrameFlow local Kokoro TTS')
    ap.add_argument('projects', nargs='*', help='project dir(s) containing scripts.json')
    ap.add_argument('--voice', default='bm_george', help=f'default voice; one of {VOICES[:4]}...')
    ap.add_argument('--speed', type=float, default=1.0, help='speech speed 0.7-1.4 (default 1.0)')
    ap.add_argument('--tempo', type=float, default=1.0, help='atempo applied in post (default 1.0)')
    ap.add_argument('--force', action='store_true', help='re-synthesize existing clips too')
    ap.add_argument('--test', help='one-shot: synth this text and exit')
    ap.add_argument('--out', default='/tmp/kokoro_test.wav', help='out wav for --test')
    args = ap.parse_args()

    if args.voice not in VOICES:
        print(f'WARN unknown voice {args.voice}; known: {", ".join(VOICES)}', file=sys.stderr)

    t0 = time.time()
    from kokoro import KPipeline
    lang = 'b' if args.voice.startswith('b') else 'a'
    try:
        pipeline = KPipeline(lang_code=lang, repo_id='hexgrad/Kokoro-82M')
    except TypeError:  # kokoro < 0.8 — no repo_id kwarg, defaults to the same repo
        pipeline = KPipeline(lang_code=lang)
    print(f'[vo] Kokoro model loaded in {time.time()-t0:.1f}s '
          f'(voice={args.voice}, speed={args.speed}, LOCAL inference)', file=sys.stderr)

    if args.test:
        audio = synth(pipeline, clean_text(args.test), args.voice, args.speed)
        import soundfile as sf
        sf.write(args.out, audio, 24000)
        print(f'[vo] wrote {args.out} ({len(audio)/24000:.2f}s @24kHz)')
        return 0

    if not args.projects:
        ap.print_help()
        return 1
    for pd in args.projects:
        print(f'[vo] project: {pd}')
        run_project(pd, pipeline, args.voice, args.speed, args.force, args.tempo)
    return 0


if __name__ == '__main__':
    sys.exit(main())
