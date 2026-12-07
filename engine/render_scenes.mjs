// engine/render_scenes.mjs — FrameFlow Parallel Chromium Frame Renderer
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execSync } from 'child_process';

const FPS = 30;
const JPEG_QUALITY = 92;

function findChrome() {
  const cands = [
    process.env.CHROMIUM_PATH,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
  ].filter(Boolean);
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
  return cands.find(p => fs.existsSync(p));
}

export async function renderProject(projectDir, opts = {}) {
  const CHROME = findChrome();
  if (!CHROME) throw new Error('Chromium executable not found. Run install.sh or set CHROMIUM_PATH.');

  const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'scenes', 'scenes_manifest.json'), 'utf8'));
  const targets = opts.target && opts.target !== 'all' ? [opts.target] : Object.keys(manifest.scenes);
  const workers = opts.workers || Math.min(4, Math.max(1, os.cpus().length || 4));
  const force = !!opts.force;
  const log = opts.log || console.log;

  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--force-color-profile=srgb',
      '--hide-scrollbars', '--mute-audio', '--force-device-scale-factor=1', '--font-render-hinting=none',
      '--disable-lcd-text', '--disable-features=CalculateNativeWinOcclusion',
      '--enable-unsafe-swiftshader',
    ],
  });

  const results = {};
  for (const video of targets) {
    const scenes = manifest.scenes[video] || [];
    const buildDir = path.join(projectDir, 'build', video);
    const lastDir = path.join(buildDir, 'lastframes');
    fs.mkdirSync(lastDir, { recursive: true });
    const isReel = manifest.orientation === 'reel' || video.startsWith('reel');
    const marksPath = path.join(buildDir, 'marks.json');
    const marksAll = fs.existsSync(marksPath) ? JSON.parse(fs.readFileSync(marksPath, 'utf8')) : {};

    const queue = scenes.map((s, i) => ({ ...s, i }));
    const pages = [];
    for (let w = 0; w < Math.min(workers, queue.length); w++) {
      const p = await browser.newPage();
      await p.setViewportSize({ width: isReel ? 1080 : 1920, height: isReel ? 1920 : 1080 });
      pages.push(p);
    }

    // Pass 0: Pre-capture lastframe of predecessors
    const needPrev = new Set();
    for (let i = 1; i < queue.length; i++) {
      const s = queue[i];
      const dir = path.join(buildDir, 'frames', s.name);
      const done = path.join(dir, '.done');
      const nF = Math.max(2, Math.round(s.dur * FPS));
      const cached = !force && fs.existsSync(done) && fs.readFileSync(done, 'utf8').trim() === String(nF);
      if (!cached) needPrev.add(i - 1);
    }
    const prevIdx = [...needPrev].filter(pi => force || !fs.existsSync(path.join(lastDir, queue[pi].name + '.jpg')));
    if (prevIdx.length) {
      let pCursor = 0;
      await Promise.all(pages.map(async p => {
        while (pCursor < prevIdx.length) {
          const s = queue[prevIdx[pCursor++]];
          await p.goto('file://' + s.file, { waitUntil: 'load' });
          await p.waitForFunction('window.sceneReady === true', null, { timeout: 15000 });
          await p.evaluate(() => document.fonts.ready);
          const nF = Math.max(2, Math.round(s.dur * FPS));
          await p.evaluate(t => window.seekScene(t), (nF - 1) / FPS);
          await p.screenshot({ type: 'jpeg', quality: JPEG_QUALITY, path: path.join(lastDir, s.name + '.jpg') });
        }
      }));
    }

    // Pass 1: Parallel capture with predecessor transition
    let cursor = 0;
    let totalFrames = 0;
    const t0 = Date.now();
    await Promise.all(pages.map(async p => {
      while (cursor < queue.length) {
        const s = queue[cursor++];
        const dir = path.join(buildDir, 'frames', s.name);
        const done = path.join(dir, '.done');
        const nF = Math.max(2, Math.round(s.dur * FPS));
        if (!force && fs.existsSync(done) && fs.readFileSync(done, 'utf8').trim() === String(nF)) {
          continue;
        }
        fs.rmSync(dir, { recursive: true, force: true });
        fs.mkdirSync(dir, { recursive: true });
        /* v5: invalidate stale assembled segment for this scene */
        try { fs.rmSync(path.join(buildDir, 'segments', s.name + '.mp4'), { force: true }); } catch {}
        const ts = Date.now();
        await p.goto('file://' + s.file, { waitUntil: 'load' });
        await p.waitForFunction('window.sceneReady === true', null, { timeout: 15000 });
        await p.evaluate(() => document.fonts.ready);
        if (s.i > 0) {
          const prevImg = path.join(lastDir, scenes[s.i - 1].name + '.jpg');
          if (fs.existsSync(prevImg)) {
            await p.evaluate(imgPath => window.applyTransition('file://' + imgPath), prevImg);
          }
        }
        for (let f = 0; f < nF; f++) {
          await p.evaluate(t => window.seekScene(t), f / FPS);
          await p.screenshot({ type: 'jpeg', quality: JPEG_QUALITY, path: path.join(dir, String(f).padStart(5, '0') + '.jpg') });
        }
        fs.copyFileSync(path.join(dir, String(nF - 1).padStart(5, '0') + '.jpg'), path.join(lastDir, s.name + '.jpg'));
        fs.writeFileSync(done, String(nF));
        marksAll[s.name] = { dur: s.dur, marks: await p.evaluate(() => window.__marks || []) };
        totalFrames += nF;
        const dt = (Date.now() - ts) / 1000;
        log(`  [render ${video}] [${s.i + 1}/${queue.length}] ${s.name} ${nF}f in ${dt.toFixed(1)}s (${(nF / dt).toFixed(1)} fps)`);
      }
    }));

    for (const p of pages) await p.close();
    fs.writeFileSync(marksPath, JSON.stringify(marksAll, null, 1));
    results[video] = { scenes: queue.length, frames: totalFrames, wallSeconds: +((Date.now() - t0) / 1000).toFixed(1) };
  }

  await browser.close();
  return results;
}
