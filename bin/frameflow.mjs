#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync, spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { startServer } from '../server/server.mjs';
import { runProjectPipeline } from '../engine/new_episode.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const cmd = args[0] || 'gui';

const CONFIG_DIR = path.join(os.homedir(), '.frameflow');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

function readCfg() {
  try { return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch { return {}; }
}

if (cmd === 'gui') {
  const port = Number(process.env.PORT || 3847);
  await startServer(port);
  if (!args.includes('--no-open')) {
    try { spawn('xdg-open', [`http://127.0.0.1:${port}`], { detached: true, stdio: 'ignore' }).unref(); } catch {}
  }
} else if (cmd === 'config') {
  const gIdx = args.indexOf('--gemini-key');
  const pIdx = args.indexOf('--pexels-key');
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  const cfg = readCfg();
  if (gIdx >= 0 && args[gIdx + 1]) cfg.geminiApiKey = args[gIdx + 1];
  if (pIdx >= 0 && args[pIdx + 1]) cfg.pexelsApiKey = args[pIdx + 1];
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), { mode: 0o600 });
  console.log('Saved config to ' + CONFIG_FILE);
} else if (cmd === 'render') {
  const proj = args[1] || 'demo_fast';
  const pDir = path.join(ROOT, 'projects', proj);
  if (!fs.existsSync(path.join(pDir, 'scripts.json'))) {
    console.error('Project not found:', pDir);
    process.exit(1);
  }
  const cfg = readCfg();
  await runProjectPipeline(pDir, {
    apiKey: cfg.geminiApiKey || process.env.GEMINI_API_KEY,
    pexelsKey: cfg.pexelsApiKey || process.env.PEXELS_API_KEY,
    localTts: args.includes('--local-tts'),
    forceRender: args.includes('--force'),
  });
} else if (cmd === 'smoke') {
  for (const bin of ['ffmpeg', 'ffprobe', 'python3', 'node']) {
    execFileSync(bin, [bin.startsWith('ff') ? '-version' : '--version'], { stdio: 'ignore' });
  }
  execFileSync('python3', ['-c', 'import numpy, scipy, PIL; print("python audio/image deps OK")'], { stdio: 'inherit' });
  console.log('SFX clips:', fs.readdirSync(path.join(ROOT, 'assets/audio/sfx')).length);
  console.log('BGM loops:', fs.readdirSync(path.join(ROOT, 'assets/audio/bgm')).length);
  console.log('FrameFlow Linux check PASSED');
} else {
  console.log(`FrameFlow — Linux Motion Video Studio
Usage:
  frameflow gui [--no-open]             Launch local web studio GUI (port 3847)
  frameflow render <project> [--force]  Render a project via CLI
  frameflow config --gemini-key <KEY>   Save Gemini API key locally (~/.frameflow/config.json)
  frameflow smoke                       Verify Linux dependencies & audio pack`);
}
