// engine/gen_vo.mjs — LOCAL Kokoro TTS (always). FrameFlow v3.1+.
// The one and only voiceover engine: engine/tts_kokoro.py (Kokoro-82M, CPU).
// No cloud TTS, no Gemini, no espeak fallback — any agent on any box gets
// the same studio-grade narration, fully offline.
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

const ENGINE_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

export async function generateVoiceovers(projectDir, scriptsData, opts = {}) {
  const log = opts.log || console.log;
  const manifestPath = path.join(projectDir, 'assets', 'audio', 'vo_manifest.json');
  const manifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};

  const hasAll = (() => {
    const beats = Array.isArray(scriptsData.beats) && scriptsData.beats.length
      ? scriptsData.beats
      : [...(scriptsData.full || []), ...(scriptsData.reel1 || []), ...(scriptsData.reel2 || [])];
    return beats.filter(b => (b.text || '').trim()).every(b =>
      manifest[b.id] && fs.existsSync(path.join(projectDir, 'assets', 'audio', 'vo', manifest[b.id].file)));
  })();
  if (hasAll && !opts.force) {
    log('  [vo] all clips present in vo_manifest.json (kokoro cache) — skipping');
    return manifest;
  }

  const voice = scriptsData.channel?.voice || opts.voice || 'bm_george';
  const speed = scriptsData.channel?.ttsSpeed || opts.speed || 1.0;
  const args = [
    'engine/tts_kokoro.py', projectDir,
    '--voice', voice, '--speed', String(speed),
  ];
  if (opts.force) args.push('--force');
  if (opts.tempo) args.push('--tempo', String(opts.tempo));

  log(`  [vo] LOCAL Kokoro TTS — voice=${voice} speed=${speed} (torch CPU, offline)`);
  const t0 = Date.now();
  await new Promise((resolve, reject) => {
    const p = spawn('python3', args, { cwd: ENGINE_ROOT });
    p.stdout.on('data', d => log(String(d).trimEnd()));
    p.stderr.on('data', d => { const s = String(d).trimEnd(); if (s) log('  [vo:err] ' + s); });
    p.on('exit', code => code === 0 ? resolve() : reject(new Error(`tts_kokoro.py exited ${code}`)));
    p.on('error', reject);
  });
  log(`  [vo] kokoro pass finished in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  return fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : manifest;
}
