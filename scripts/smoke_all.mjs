// Full-engine smoke test: iterate ALL scene HTMLs, verify sceneReady + zero JS errors,
// capture 2 probe frames per scene. Exit code 1 if any scene fails.
// Usage: node scripts/smoke_all.mjs [projectDir]
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projArg = process.argv[2] || 'instabox_reel';
const projectDir = path.resolve(ROOT, 'projects', projArg);
const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'scenes', 'scenes_manifest.json'), 'utf8'));
const videoKey = process.argv[4] || Object.keys(manifest.scenes)[0];
const scenesDir = path.join(projectDir, 'scenes', videoKey);
const outDir = process.argv[3] || '/tmp/ff_smoke_all';
fs.mkdirSync(outDir, { recursive: true });

if (!fs.existsSync(scenesDir)) { console.error('No scenes dir:', scenesDir); process.exit(1); }
const files = fs.readdirSync(scenesDir).filter(f => f.endsWith('.html')).sort();
console.log(`smoke: ${files.length} scenes in ${projArg}/${videoKey}`);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || process.env.HOME + '/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--enable-unsafe-swiftshader',
    '--force-color-profile=srgb', '--hide-scrollbars', '--mute-audio', '--force-device-scale-factor=1'],
});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
page.on('pageerror', e => errors.push('PAGEERROR: ' + String(e).slice(0, 300)));

let fail = 0, warns = 0;
for (const f of files) {
  const errsBefore = errors.length;
  await page.goto('file://' + path.join(scenesDir, f), { waitUntil: 'load' });
  let ready = true;
  try { await page.waitForFunction('window.sceneReady === true', null, { timeout: 15000 }); }
  catch { ready = false; }
  if (!ready) { console.log(`FAIL sceneReady: ${f}`); fail++; continue; }
  await page.evaluate(() => document.fonts.ready);
  const dur = await page.evaluate(() => window.sceneDur || 3);
  for (const t of [Math.min(0.5, dur * 0.3), Math.max(0.3, dur * 0.8)]) {
    await page.evaluate(tt => window.seekScene(tt), t);
    await page.waitForTimeout(40);
    await page.screenshot({ type: 'jpeg', quality: 80, path: `${outDir}/${f.replace('.html', '')}_t${String(t).replace('.', '_')}.jpg` });
  }
  const newErrs = errors.slice(errsBefore);
  // Resource-level misses (e.g. stock photo not yet fetched) are engine-handled via
  // graceful gradient fallback — warn, don't fail. Real JS errors fail.
  const hardErrs = newErrs.filter(e => !/^Failed to load resource/.test(e));
  const softErrs = newErrs.length - hardErrs.length;
  warns += softErrs;
  if (hardErrs.length) { console.log(`ERRORS ${f} :: ${hardErrs.join(' | ')}`); fail++; }
  else console.log(`OK    ${f} (dur ${dur}s)${softErrs ? ` [${softErrs} handled resource miss]` : ''}`);
}
await browser.close();
console.log(`--- ${files.length - fail}/${files.length} scenes clean (${warns} warnings); screenshots in ${outDir}`);
process.exit(fail ? 1 : 0);
