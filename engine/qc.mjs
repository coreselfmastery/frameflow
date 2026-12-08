// engine/qc.mjs — FrameFlow v2 Visual QA Loop (self-critique before the expensive render)
// For every scene in scenes_manifest.json: open the compiled HTML in headless Chromium,
// seek to keyframe positions (default 15% / 50% / 85%), capture JPEG frames into
// build/qc/<video>/, compute luminance stats + flags, and write build/qc/qc_report.json.
// The agent (multimodal webchat) then LOOKS at the frames and fixes problems before the
// full render: overlapping text, flat lighting, empty screens, wrong hierarchy.
//
// CLI: node engine/qc.mjs <projectDir> [--samples 0.15,0.5,0.85] [--target main] [--open-dir]
import fs from 'fs';
import path from 'path';
import os from 'os';
import http from 'http';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';

const ENGINE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JPEG_QUALITY = 82;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function findChrome() {
  const cands = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
  // v3.1: scan the Playwright cache too — agents must not need env vars set by hand
  try {
    const cache = path.join(process.env.HOME || '/home', '.cache/ms-playwright');
    if (fs.existsSync(cache)) {
      for (const d of fs.readdirSync(cache).filter(d => d.startsWith('chromium'))) {
        for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
          cands.push(path.join(cache, d, sub));
        }
      }
    }
  } catch {}
  for (const c of cands) if (c && fs.existsSync(c)) return c;
  try { return execFileSync('which', ['chromium'], { encoding: 'utf8' }).trim(); } catch {}
  return '';
}

function startLocalServer(projectDir) {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      if (urlPath === '/favicon.ico') { res.writeHead(204); return res.end(); }
      let filePath = null;
      if (urlPath.startsWith('/engine/') || urlPath.startsWith('/assets/')) filePath = path.join(ENGINE_ROOT, urlPath);
      else if (urlPath.startsWith('/scenes/')) filePath = path.join(projectDir, urlPath);
      if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404); return res.end('Not found');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'public, max-age=3600' });
      fs.createReadStream(filePath).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

function fmtT(t) { return String(Math.round(t * 100)).padStart(4, '0'); }

export async function qcProject(projectDir, opts = {}) {
  const log = opts.log || console.log;
  const manifestPath = path.join(projectDir, 'scenes', 'scenes_manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const targets = opts.target && opts.target !== 'all' ? [opts.target] : Object.keys(manifest.scenes);
  const samples = opts.samples || [0.15, 0.5, 0.85];
  const CHROME = findChrome();
  if (!CHROME) throw new Error('Chromium executable not found.');

  const { srv, port } = await startLocalServer(projectDir);
  const baseUrl = `http://127.0.0.1:${port}`;
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--no-sandbox', '--disable-dev-shm-usage',
      '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-webgl',
      '--force-color-profile=srgb', '--hide-scrollbars', '--mute-audio',
      '--force-device-scale-factor=1', '--disable-lcd-text',
    ],
  });

  const report = { generatedAt: new Date().toISOString(), samples, scenes: {}, summary: {} };
  try {
    for (const video of targets) {
      const scenes = manifest.scenes[video] || [];
      const qcDir = path.join(projectDir, 'build', 'qc', video);
      fs.mkdirSync(qcDir, { recursive: true });
      const isReel = manifest.orientation === 'reel' || video.startsWith('reel');
      const W = isReel ? 1080 : 1920;
      const H = isReel ? 1920 : 1080;
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.on('pageerror', e => log(`  [qc] pageerror: ${e.message}`));
      const cdp = await ctx.newCDPSession(page);
      const sceneReports = [];
      for (let i = 0; i < scenes.length; i++) {
        const s = scenes[i];
        const frames = [];
        try {
          await page.goto('file://' + s.file, { waitUntil: 'domcontentloaded' }); // v3.1: http origin blocks file:// subresources -> scenes never booted
          await page.waitForFunction('window.sceneReady === true', null, { timeout: 30000 });
          for (const frac of samples) {
            const t = Math.max(0.05, Math.min(s.dur - 0.05, s.dur * frac));
            await page.evaluate(tt => window.seekScene(tt), t);
            await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
            const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: JPEG_QUALITY, optimizeForSpeed: true });
            const file = `${s.name}_t${fmtT(t)}.jpg`;
            fs.writeFileSync(path.join(qcDir, file), Buffer.from(data, 'base64'));
            frames.push({ file, t: +t.toFixed(2) });
          }
          sceneReports.push({ name: s.name, dur: s.dur, builder: '', frames, error: null });
        } catch (e) {
          sceneReports.push({ name: s.name, dur: s.dur, frames, error: String(e.message || e) });
        }
        log(`  [qc ${video}] [${i + 1}/${scenes.length}] ${s.name} — ${frames.length} keyframes`);
      }
      await ctx.close();
      report.scenes[video] = sceneReports;
    }
  } finally {
    await browser.close();
    srv.close();
  }

  // Auto visual checks (luminance stats + flags) via Python/PIL
  try {
    const stats = JSON.parse(execFileSync('python3', [
      path.join(ENGINE_ROOT, 'engine', 'qc_stats.py'), projectDir,
    ], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }));
    for (const video of Object.keys(report.scenes)) {
      for (const sc of report.scenes[video]) {
        sc.frames = sc.frames.map(fr => {
          const st = stats[`${video}/${fr.file}`] || {};
          return { ...fr, ...st };
        });
        sc.verdict = sc.error ? 'fail' : (
          sc.frames.some(fr => (fr.flags || []).includes('blank')) ? 'fail'
          : sc.frames.some(fr => (fr.flags || []).some(f => f !== 'ok')) ? 'warn' : 'ok'
        );
      }
    }
  } catch (e) {
    log('  [qc] stats pass skipped: ' + e.message);
  }

  const allScenes = Object.values(report.scenes).flat();
  report.summary = {
    totalScenes: allScenes.length,
    ok: allScenes.filter(s => s.verdict === 'ok').length,
    warn: allScenes.filter(s => s.verdict === 'warn').length,
    fail: allScenes.filter(s => s.verdict === 'fail').length,
  };
  const guidance = [];
  for (const video of Object.keys(report.scenes)) {
    for (const sc of report.scenes[video]) {
      if (sc.verdict === 'fail') guidance.push(`${video}/${sc.name}: RENDER FAILED or blank frames (${sc.error || sc.frames.map(f => f.flags).join(', ')}) — rewrite this scene before the full render.`);
      else if (sc.verdict === 'warn') {
        const fl = [...new Set(sc.frames.flatMap(f => f.flags || []))];
        guidance.push(`${video}/${sc.name}: ${fl.join(', ')} — check this scene's frames and fix (see build/qc/${video}/).`);
      }
    }
  }
  guidance.push(`Multimodal self-critique: open build/qc/*/ ...jpg frames, look for overlapping text, flat lighting, empty screens, broken hierarchy — fix scene code in scripts.json, then re-run build+qc.`);
  report.agentGuidance = guidance;

  const outPath = path.join(projectDir, 'build', 'qc', 'qc_report.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  log(`  [qc] report: ${outPath} — ok=${report.summary.ok} warn=${report.summary.warn} fail=${report.summary.fail}`);
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const projectDir = process.argv[2];
  const args = process.argv.slice(3);
  let samples = [0.15, 0.5, 0.85];
  let target = 'all';
  const sIdx = args.indexOf('--samples');
  if (sIdx >= 0 && args[sIdx + 1]) samples = args[sIdx + 1].split(',').map(Number).filter(x => x > 0 && x < 1);
  const tIdx = args.indexOf('--target');
  if (tIdx >= 0 && args[tIdx + 1]) target = args[tIdx + 1];
  if (!projectDir) {
    console.log('Usage: node engine/qc.mjs <projectDir> [--samples 0.15,0.5,0.85] [--target main]');
    process.exit(1);
  }
  qcProject(path.resolve(projectDir), { samples, target }).then(r => {
    console.log(JSON.stringify(r.summary));
    process.exit(0);
  }).catch(e => { console.error(e); process.exit(1); });
}
