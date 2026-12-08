#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync, spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { startServer } from '../server/server.mjs';
import { runProjectPipeline } from '../engine/new_episode.mjs';
import { qcProject } from '../engine/qc.mjs';
import { auditProject, formatAuditReport } from '../engine/capability_audit.mjs';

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
} else if (cmd === 'audit') {
  const proj = args[1];
  if (!proj) { console.error('Usage: frameflow audit <project> — full-capability gate before rendering'); process.exit(1); }
  const pDir = path.resolve(proj) === proj ? path.resolve(proj) : path.join(ROOT, 'projects', proj);
  try {
    const report = auditProject(pDir);
    console.log(formatAuditReport(report));
    process.exitCode = report.pass ? 0 : 2;
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
} else if (cmd === 'render') {
  const proj = args[1] || 'demo_fast';
  const pDir = path.join(ROOT, 'projects', proj);
  if (!fs.existsSync(path.join(pDir, 'scripts.json'))) {
    console.error('Project not found:', pDir);
    process.exit(1);
  }
  const cfg = readCfg();
  await runProjectPipeline(pDir, {
    pexelsKey: cfg.pexelsApiKey || process.env.PEXELS_API_KEY,
    forceRender: args.includes('--force'),
    skipQc: args.includes('--skip-qc'),
    localOk: args.includes('--local-ok'),
    auditFail: args.includes('--audit-fail warn') ? 'warn' : 'fail',
  });
} else if (cmd === 'qc') {
  const proj = args[1];
  if (!proj) { console.error('Usage: frameflow qc <project> [--target main] [--samples 0.15,0.5,0.85]'); process.exit(1); }
  const pDir = path.resolve(proj) === proj ? path.resolve(proj) : path.join(ROOT, 'projects', proj);
  if (!fs.existsSync(path.join(pDir, 'scenes', 'scenes_manifest.json'))) {
    console.error('No scenes_manifest.json — run a build first (scripts.json + scenes). Project:', pDir);
    process.exit(1);
  }
  const tIdx = args.indexOf('--target');
  const sIdx = args.indexOf('--samples');
  const samples = sIdx >= 0 && args[sIdx + 1] ? args[sIdx + 1].split(',').map(Number) : [0.15, 0.5, 0.85];
  const report = await qcProject(pDir, { samples, target: tIdx >= 0 && args[tIdx + 1] ? args[tIdx + 1] : 'all' });
  console.log('QC frames: ' + path.join(pDir, 'build', 'qc'));
  console.log('Summary:', JSON.stringify(report.summary));
  for (const g of report.agentGuidance) console.log(' - ' + g);
} else if (cmd === 'smoke') {
  for (const bin of ['ffmpeg', 'ffprobe', 'python3', 'node']) {
    execFileSync(bin, [bin.startsWith('ff') ? '-version' : '--version'], { stdio: 'ignore' });
  }
  execFileSync('python3', ['-c', 'import numpy, scipy, PIL; print("python audio/image deps OK")'], { stdio: 'inherit' });
  execFileSync('python3', ['-c', 'import kokoro, torch, soundfile; print(f"LOCAL Kokoro TTS OK (torch {torch.__version__})")'], { stdio: 'inherit' });
  execFileSync('python3', [path.join(ROOT, 'engine/tts_kokoro.py'), '--help'], { stdio: 'inherit' });
  console.log('SFX clips:', fs.readdirSync(path.join(ROOT, 'assets/audio/sfx')).length);
  console.log('BGM loops:', fs.readdirSync(path.join(ROOT, 'assets/audio/bgm')).length);
  console.log('FrameFlow Linux check PASSED');
} else {
  console.log(`FrameFlow — Linux Motion Video Studio (v3.1 — Kokoro-local + Full-Capability Edition)
Usage:
  frameflow gui [--no-open]             Launch local web studio GUI (port 3847)
  frameflow audit <project>             Capability audit gate (3D coverage, variety, sound)
  frameflow render <project> [--force]  Render a project via CLI (--skip-qc skips QA pass)
                                         RENDERS ONLY INSIDE THE INSTABOX VM — blocked
                                         in an agent's own sandbox (--local-ok to dev-override)
  frameflow qc <project>                Visual QA pass: keyframe captures + report
  frameflow config --pexels-key <KEY>   Save Pexels key locally (~/.frameflow/config.json)
  frameflow smoke                       Verify Linux dependencies & audio pack

Voice: LOCAL Kokoro TTS is the one and only narrator (engine/tts_kokoro.py) —
       no cloud TTS, no espeak. Voice via channel.voice (bm_george default).
Agent-directed scenes (see SKILLS.md):
  builder:"custom"        bespoke scene code in params.code (full FF scope)
  components:[{name,...}] declarative 3D stage from the Scene Component Library
  camera:{move:"orbit"}  camera choreography per beat
Rendering hard-gates: WebGL probe + per-scene __gl3dStatus — a video with dead
3D layers refuses to render instead of shipping flat.`);
}
