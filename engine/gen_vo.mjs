// engine/gen_vo.mjs — Gemini TTS (gemini-3.8-flash-lite-tts via v1beta) + Linux espeak fallback
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { GoogleGenAI } from '@google/genai';

function probeDur(file) {
  try {
    const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], { encoding: 'utf8' });
    return parseFloat(out.trim()) || 2.5;
  } catch {
    return 2.5;
  }
}

export async function generateVoiceovers(projectDir, scriptsData, opts = {}) {
  const voDir = path.join(projectDir, 'assets', 'audio', 'vo');
  fs.mkdirSync(voDir, { recursive: true });
  const manifestPath = path.join(projectDir, 'assets', 'audio', 'vo_manifest.json');
  const existing = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
  const log = opts.log || console.log;

  const beats = [];
  if (Array.isArray(scriptsData.beats) && scriptsData.beats.length) {
    for (const b of scriptsData.beats) beats.push({ id: b.id, text: b.text });
  } else {
    for (const k of ['full', 'reel1', 'reel2']) {
      for (const s of (scriptsData[k] || [])) beats.push({ id: s.id, text: s.text });
    }
  }

  const apiKey = opts.apiKey || process.env.GEMINI_API_KEY || '';
  const voice = scriptsData.channel?.voice || 'Kore';
  const ttsAi = apiKey
    ? new GoogleGenAI({ apiKey, apiVersion: 'v1beta', httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } })
    : null;

  const manifest = { ...existing };
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    const wavName = `${b.id}.wav`;
    const wavPath = path.join(voDir, wavName);

    if (!opts.force && manifest[b.id] && fs.existsSync(path.join(voDir, manifest[b.id].file)) && fs.statSync(path.join(voDir, manifest[b.id].file)).size > 6000) {
      continue;
    }

    let ok = false;
    if (ttsAi && !opts.localTts) {
      try {
        const response = await ttsAi.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [{
            role: 'user',
            parts: [{
              text: b.text,
              speechMetadata: { style: opts.voiceStyle || 'Sharp, energetic documentary narrator, brisk pacing' },
            }],
          }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
            },
          },
        });
        const b64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (b64) {
          fs.writeFileSync(wavPath, Buffer.from(b64, 'base64'));
          ok = true;
          log(`  [vo] ${i + 1}/${beats.length} ${b.id} (Gemini TTS: ${voice})`);
        }
      } catch (e) {
        log(`  [vo] Gemini TTS fallback for ${b.id}: ${e.message}`);
      }
    }

    if (!ok) {
      // Optional Linux offline fallback via espeak-ng / ffmpeg
      try {
        const raw = wavPath + '.raw.wav';
        execFileSync('espeak-ng', ['-v', 'en-us', '-s', '168', '-w', raw, b.text], { stdio: 'ignore' });
        execFileSync('ffmpeg', ['-y', '-i', raw, '-af', 'highpass=f=85,acompressor=threshold=-16dB:ratio=3', '-ar', '24000', '-ac', '1', wavPath], { stdio: 'ignore' });
        fs.rmSync(raw, { force: true });
        ok = true;
        log(`  [vo] ${i + 1}/${beats.length} ${b.id} (Linux espeak-ng fallback)`);
      } catch {
        // Generate clean silence matching word pace so timeline never breaks
        const est = Math.max(1.8, (b.text.split(/\s+/).length / 2.4));
        execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', `anullsrc=r=24000:cl=mono`, '-t', est.toFixed(2), wavPath], { stdio: 'ignore' });
        log(`  [vo] ${i + 1}/${beats.length} ${b.id} (silent timing ${est.toFixed(1)}s)`);
      }
    }

    const dur = +probeDur(wavPath).toFixed(2);
    manifest[b.id] = { file: wavName, dur };
  }

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  return manifest;
}
