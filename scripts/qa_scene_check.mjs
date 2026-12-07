// QA recheck tool: capture any scene HTML at multiple timestamps to judge flagged frames
// Usage: node scripts/qa_scene_check.mjs <scene.html> [t1,t2,...]
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROMIUM_PATH || process.env.HOME + '/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';
const file = path.resolve(process.argv[2] || path.join(ROOT, 'projects/instabox_reel/scenes/instabox_reel/017_b17.html'));
const times = (process.argv[3] || '0.3,0.8,1.25,1.7,2.2').split(',').map(Number);
const outDir = process.argv[4] || '/tmp/ff_qa_scene';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--enable-unsafe-swiftshader',
    '--force-color-profile=srgb', '--hide-scrollbars', '--mute-audio', '--force-device-scale-factor=1'],
});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
page.on('pageerror', e => errors.push('PAGEERROR: ' + String(e).slice(0, 300)));

await page.goto('file://' + file, { waitUntil: 'load' });
await page.waitForFunction('window.sceneReady === true', null, { timeout: 15000 });
await page.evaluate(() => document.fonts.ready);
const dur = await page.evaluate(() => window.sceneDur || 3);
console.log('scene:', path.basename(file), 'sceneDur:', dur, 'errors:', errors.length ? errors : 'none');
const base = path.basename(file, '.html');
for (const t of times) {
  await page.evaluate(tt => window.seekScene(tt), t);
  await page.waitForTimeout(60);
  await page.screenshot({ type: 'jpeg', quality: 85, path: `${outDir}/${base}_t${String(t).replace('.', '_')}.jpg` });
  console.log('captured t=' + t);
}
await browser.close();
console.log('done ->', outDir);
