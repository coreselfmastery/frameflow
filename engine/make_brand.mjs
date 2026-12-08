// engine/make_brand.mjs — Generate dynamic themed episode thumbnail
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { resolveTheme } from './themes.mjs';

const ENGINE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function findChrome() {
  return [process.env.CHROMIUM_PATH, '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
    .filter(Boolean).find(p => fs.existsSync(p));
}

export async function makeThumbnail(projectDir) {
  const CHROME = findChrome();
  if (!CHROME) return null;
  const scripts = JSON.parse(fs.readFileSync(path.join(projectDir, 'scripts.json'), 'utf8'));
  const theme = resolveTheme(scripts.channel || {});
  const outDir = path.join(projectDir, 'output');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'thumbnail.png');

  const title = String(scripts.episodeTitle || 'NEW EPISODE').toUpperCase();
  const words = title.split(/\s+/).filter(Boolean);
  const mid = Math.ceil(words.length * 0.45);
  const l1 = words.slice(0, mid).join(' ');
  const l2 = words.slice(mid).join(' ') || theme.name.toUpperCase();

  const tpl = path.join(ENGINE_ROOT, 'engine', 'brand_templates', 'thumbnail.html');
  // Resolve font URL relative to template
  const fontsDir = path.join(ENGINE_ROOT, 'assets', 'fonts');
  const html = fs.readFileSync(tpl, 'utf8').replaceAll('../../assets/fonts', 'file://' + fontsDir);
  const tmpHtml = path.join(projectDir, 'build', '_thumb.html');
  fs.mkdirSync(path.dirname(tmpHtml), { recursive: true });
  fs.writeFileSync(tmpHtml, html);

  const q = `?brand=${encodeURIComponent((scripts.channel?.name || 'FRAMEFLOW').toUpperCase())}&l1=${encodeURIComponent(l1)}&l2=${encodeURIComponent(l2)}&sub=${encodeURIComponent((scripts.hookSubtitle || scripts.channel?.tagline || '').toUpperCase())}&accent=${encodeURIComponent(theme.accent)}&bg0=${encodeURIComponent(theme.bg0)}`;

  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto('file://' + tmpHtml + q, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  await page.screenshot({ path: outPath });
  await browser.close();
  return outPath;
}
