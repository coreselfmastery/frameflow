// server/server.mjs — FrameFlow Local Linux Studio Server
import express from 'express';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { EventEmitter } from 'events';
import { THEME_PRESETS, BG_STYLES, CAPTION_STYLES, VOICES } from '../engine/themes.mjs';
import { generateEpisodePlan } from '../engine/ai_director.mjs';
import { runProjectPipeline } from '../engine/new_episode.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROJECTS_DIR = path.join(ROOT, 'projects');
const CONFIG_DIR = path.join(os.homedir(), '.frameflow');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

fs.mkdirSync(PROJECTS_DIR, { recursive: true });
fs.mkdirSync(CONFIG_DIR, { recursive: true });

function readConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  } catch {}
  return {};
}

function writeConfig(next) {
  const cur = readConfig();
  const merged = { ...cur, ...next };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(merged, null, 2), { mode: 0o600 });
  return merged;
}

function maskKey(k) {
  if (!k || k.length < 8) return k ? '****' : '';
  return k.slice(0, 5) + '••••••••' + k.slice(-4);
}

const app = express();
app.use(express.json({ limit: '4mb' }));
app.use(express.static(path.join(ROOT, 'gui')));

// Serve project outputs (mp4 / thumbnails) safely
app.use('/outputs', express.static(PROJECTS_DIR));

const jobs = new Map();

app.get('/api/meta', (req, res) => {
  res.json({
    themes: Object.values(THEME_PRESETS),
    bgStyles: BG_STYLES,
    captionStyles: CAPTION_STYLES,
    voices: VOICES,
    platform: process.platform,
    root: ROOT,
  });
});

app.get('/api/settings', (req, res) => {
  const cfg = readConfig();
  const gem = cfg.geminiApiKey || process.env.GEMINI_API_KEY || '';
  const pex = cfg.pexelsApiKey || process.env.PEXELS_API_KEY || '';
  res.json({
    hasGeminiKey: !!gem,
    geminiKeyMasked: maskKey(gem),
    hasPexelsKey: !!pex,
    pexelsKeyMasked: maskKey(pex),
    defaultTheme: cfg.defaultTheme || 'auto',
    defaultVoice: cfg.defaultVoice || 'Kore',
  });
});

app.post('/api/settings', (req, res) => {
  const body = req.body || {};
  const patch = {};
  if (typeof body.geminiApiKey === 'string' && body.geminiApiKey.trim()) patch.geminiApiKey = body.geminiApiKey.trim();
  if (body.clearGeminiKey) patch.geminiApiKey = '';
  if (typeof body.pexelsApiKey === 'string') patch.pexelsApiKey = body.pexelsApiKey.trim();
  if (body.defaultTheme) patch.defaultTheme = body.defaultTheme;
  if (body.defaultVoice) patch.defaultVoice = body.defaultVoice;
  const saved = writeConfig(patch);
  const gem = saved.geminiApiKey || process.env.GEMINI_API_KEY || '';
  res.json({ ok: true, hasGeminiKey: !!gem, geminiKeyMasked: maskKey(gem) });
});

app.get('/api/projects', (req, res) => {
  const dirs = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true }).filter(d => d.isDirectory());
  const list = dirs.map(d => {
    const pDir = path.join(PROJECTS_DIR, d.name);
    const scFile = path.join(pDir, 'scripts.json');
    let meta = { name: d.name, beats: 0, format: 'reel_30s', title: d.name };
    if (fs.existsSync(scFile)) {
      try {
        const sc = JSON.parse(fs.readFileSync(scFile, 'utf8'));
        meta = {
          id: d.name,
          title: sc.episodeTitle || sc.channel?.full_title || d.name,
          channelName: sc.channel?.name || 'FRAMEFLOW',
          format: sc.format || 'reel_30s',
          themePreset: sc.channel?.themePreset || 'noir_gold',
          beats: Array.isArray(sc.beats) ? sc.beats.length : (sc.full?.length || 0),
        };
      } catch {}
    }
    const outDir = path.join(pDir, 'output');
    const outputs = fs.existsSync(outDir)
      ? fs.readdirSync(outDir).filter(f => f.endsWith('.mp4') || f.endsWith('.png'))
      : [];
    return { ...meta, id: d.name, outputs };
  });
  res.json(list);
});

app.get('/api/projects/:id', (req, res) => {
  const id = req.params.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const pDir = path.join(PROJECTS_DIR, id);
  const scFile = path.join(pDir, 'scripts.json');
  if (!fs.existsSync(scFile)) return res.status(404).json({ error: 'Project not found' });
  const scripts = JSON.parse(fs.readFileSync(scFile, 'utf8'));
  const outDir = path.join(pDir, 'output');
  const outputs = fs.existsSync(outDir)
    ? fs.readdirSync(outDir).filter(f => f.endsWith('.mp4') || f.endsWith('.png')).map(f => ({
        name: f,
        url: `/outputs/${id}/output/${f}`,
        type: f.endsWith('.mp4') ? 'video' : 'image',
        sizeMB: +(fs.statSync(path.join(outDir, f)).size / 1e6).toFixed(2),
      }))
    : [];
  res.json({ id, scripts, outputs });
});

app.post('/api/projects/:id', (req, res) => {
  const id = req.params.id.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!id) return res.status(400).json({ error: 'Invalid project id' });
  const pDir = path.join(PROJECTS_DIR, id);
  fs.mkdirSync(pDir, { recursive: true });
  fs.writeFileSync(path.join(pDir, 'scripts.json'), JSON.stringify(req.body.scripts || req.body, null, 2));
  res.json({ ok: true, id });
});

app.post('/api/generate', async (req, res) => {
  try {
    const cfg = readConfig();
    const apiKey = cfg.geminiApiKey || process.env.GEMINI_API_KEY;
    const { projectId, channelPrompt, topic, format, themePreset, voiceName, captionStyle } = req.body || {};
    const plan = await generateEpisodePlan({
      apiKey,
      channelPrompt,
      topic,
      format: format || 'reel_30s',
      themePreset: themePreset || 'auto',
      voiceName: voiceName || 'auto',
      captionStyle: captionStyle || 'auto',
    });
    const safeId = (projectId || topic || 'project')
      .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 32) || ('proj_' + Date.now());
    const pDir = path.join(PROJECTS_DIR, safeId);
    fs.mkdirSync(pDir, { recursive: true });
    fs.writeFileSync(path.join(pDir, 'scripts.json'), JSON.stringify(plan, null, 2));
    res.json({ ok: true, id: safeId, scripts: plan });
  } catch (e) {
    res.status(400).json({ error: e.message || String(e) });
  }
});

app.post('/api/render/:id', (req, res) => {
  const id = req.params.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const pDir = path.join(PROJECTS_DIR, id);
  if (!fs.existsSync(path.join(pDir, 'scripts.json'))) return res.status(404).json({ error: 'Project not found' });

  const jobId = id + '_' + Date.now();
  const ee = new EventEmitter();
  const job = { id: jobId, projectId: id, status: 'running', logs: [], ee, result: null, error: null };
  jobs.set(jobId, job);

  const cfg = readConfig();
  const emitLog = (msg) => {
    const line = String(msg);
    job.logs.push(line);
    ee.emit('log', line);
  };

  (async () => {
    try {
      const result = await runProjectPipeline(pDir, {
        apiKey: cfg.geminiApiKey || process.env.GEMINI_API_KEY,
        pexelsKey: cfg.pexelsApiKey || process.env.PEXELS_API_KEY,
        localTts: !!req.body?.localTts,
        forceRender: !!req.body?.forceRender,
        log: emitLog,
      });
      job.status = 'done';
      job.result = result;
      ee.emit('done', result);
    } catch (e) {
      job.status = 'error';
      job.error = e.message || String(e);
      emitLog('ERROR: ' + job.error);
      ee.emit('fail', job.error);
    }
  })();

  res.json({ jobId });
});

app.get('/api/jobs/:jobId/stream', (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job) return res.status(404).end();

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  for (const l of job.logs) res.write(`event: log\ndata: ${JSON.stringify(l)}\n\n`);
  if (job.status === 'done') {
    res.write(`event: done\ndata: ${JSON.stringify(job.result)}\n\n`);
    return res.end();
  }
  if (job.status === 'error') {
    res.write(`event: fail\ndata: ${JSON.stringify(job.error)}\n\n`);
    return res.end();
  }

  const onLog = l => res.write(`event: log\ndata: ${JSON.stringify(l)}\n\n`);
  const onDone = r => { res.write(`event: done\ndata: ${JSON.stringify(r)}\n\n`); cleanup(); res.end(); };
  const onFail = e => { res.write(`event: fail\ndata: ${JSON.stringify(e)}\n\n`); cleanup(); res.end(); };
  const cleanup = () => {
    job.ee.off('log', onLog);
    job.ee.off('done', onDone);
    job.ee.off('fail', onFail);
  };
  job.ee.on('log', onLog);
  job.ee.on('done', onDone);
  job.ee.on('fail', onFail);
  req.on('close', cleanup);
});

export function startServer(port = process.env.PORT || 3847) {
  return new Promise(resolve => {
    const srv = app.listen(port, '127.0.0.1', () => {
      console.log(`FrameFlow Studio running at http://127.0.0.1:${port}`);
      resolve(srv);
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}
