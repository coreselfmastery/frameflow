// Diagnose failed resource loads for given scenes (finds the missing URL)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const proj = process.argv[2] || 'demo_fast';
const targets = process.argv.slice(3);
const scenesDir = path.join(ROOT, 'projects', proj, 'scenes', 'main');

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || process.env.HOME + '/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('requestfailed', r => console.log('  requestfailed:', r.url().slice(0, 160), '::', r.failure()?.errorText));
page.on('response', r => { if (r.status() >= 400) console.log('  http', r.status(), r.url().slice(0, 160)); });
for (const t of targets) {
  const file = targets.length === 1 && t.endsWith('.html') ? t : `${t}.html`;
  console.log('scene', file);
  await page.goto('file://' + path.join(scenesDir, file), { waitUntil: 'load' });
  await page.waitForTimeout(600);
}
await browser.close();
