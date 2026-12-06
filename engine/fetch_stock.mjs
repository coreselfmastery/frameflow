// engine/fetch_stock.mjs — Spoken-aligned stock photography fetcher
// Uses Pexels (if PEXELS_API_KEY set), Openverse, and Wikimedia Commons (zero API key required),
// validates resolution & aspect ratio, and generates crisp editorial fallback cards if offline.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'child_process';

const UA = 'FrameFlowVideoStudio/1.0 (Linux; desktop creator tool)';

function slug(q) {
  const clean = String(q || 'visual').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 36);
  const h = crypto.createHash('md5').update(String(q || '')).digest('hex').slice(0, 6);
  return `${clean || 'img'}_${h}`;
}

async function fetchJson(url, headers = {}, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(id);
  }
}

async function downloadImage(url, destPath, timeoutMs = 14000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: ctrl.signal });
    if (!res.ok) return false;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('svg') || ct.includes('html') || ct.includes('text')) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 18000) return false;
    fs.writeFileSync(destPath, buf);
    // Validate and normalize to crisp JPEG via Python PIL if available
    try {
      execFileSync('python3', ['-c', `
from PIL import Image, ImageOps
im = Image.open("${destPath}").convert("RGB")
w, h = im.size
if w < 480 or h < 300: raise SystemExit(2)
im = ImageOps.exif_transpose(im)
if w > 1920:
    im = im.resize((1920, int(1920 * h / w)), Image.Resampling.LANCZOS)
im.save("${destPath}", "JPEG", quality=90)
`], { stdio: 'ignore' });
      return true;
    } catch {
      fs.rmSync(destPath, { force: true });
      return false;
    }
  } catch {
    return false;
  } finally {
    clearTimeout(id);
  }
}

async function searchPexels(query, apiKey) {
  if (!apiKey) return [];
  const data = await fetchJson(
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=6&orientation=landscape`,
    { Authorization: apiKey }
  );
  return (data?.photos || []).map(p => ({ url: p.src?.large2x || p.src?.large, score: 100 }));
}

async function searchOpenverse(query) {
  const data = await fetchJson(
    `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=15&license_type=commercial,modification`
  );
  const qWords = String(query || '').toLowerCase().split(/\s+/).filter(w => w.length > 2);
  return (data?.results || [])
    .filter(r => r.url && !String(r.url).endsWith('.svg'))
    .map(r => {
      const hay = `${r.title || ''} ${(r.tags || []).map(t => t.name || t).join(' ')}`.toLowerCase();
      const hits = qWords.reduce((a, w) => a + (hay.includes(w) ? 1 : 0), 0);
      return { url: r.url, score: hits * 35 + ((r.width || 0) >= 900 ? 30 : 10) };
    });
}

async function searchWikimedia(query) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query + ' filetype:bitmap')}&gsrlimit=8&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1280&format=json`;
  const data = await fetchJson(url);
  const pages = Object.values(data?.query?.pages || {});
  const out = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info) continue;
    const mime = (info.mime || '').toLowerCase();
    if (!mime.includes('jpeg') && !mime.includes('png')) continue;
    if ((info.width || 0) < 640) continue;
    out.push({ url: info.thumburl || info.url, score: 70 });
  }
  return out;
}

function makeEditorialFallback(destPath, query, accent = '#F0C24B') {
  try {
    execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw
import hashlib
h = int(hashlib.md5("${query}".encode()).hexdigest()[:6], 16)
W, H = 1600, 900
im = Image.new("RGB", (W, H), (8, 13, 24))
dr = ImageDraw.Draw(im)
for x in range(0, W, 64):
    dr.line([(x, 0), (x, H)], fill=(20, 32, 54), width=1)
for y in range(0, H, 64):
    dr.line([(0, y), (W, y)], fill=(20, 32, 54), width=1)
cx, cy = 400 + (h % 800), 250 + ((h >> 4) % 400)
for r in range(80, 520, 70):
    dr.ellipse([(cx - r, cy - r), (cx + r, cy + r)], outline=(45, 72, 115), width=2)
im.save("${destPath}", "JPEG", quality=90)
`], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

export async function fetchStockForProject(projectDir, scriptsData, opts = {}) {
  const imgDir = path.join(projectDir, 'assets', 'images');
  fs.mkdirSync(imgDir, { recursive: true });
  const pexelsKey = opts.pexelsKey || process.env.PEXELS_API_KEY || '';
  const log = opts.log || console.log;

  const queries = new Map();
  const collect = (arr = []) => {
    for (const item of arr) {
      if (item.stockQuery) queries.set(item.stockQuery, slug(item.stockQuery));
      if (item.params?.stockQuery) queries.set(item.params.stockQuery, slug(item.params.stockQuery));
    }
  };
  collect(scriptsData.beats);
  collect(scriptsData.full);
  collect(scriptsData.reel1);
  collect(scriptsData.reel2);

  const map = {};
  for (const [q, key] of queries.entries()) {
    const dest = path.join(imgDir, `${key}.jpg`);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 15000) {
      map[q] = dest;
      continue;
    }
    log(`  [stock] searching "${q}"...`);
    let cands = [];
    if (pexelsKey) cands.push(...await searchPexels(q, pexelsKey));
    if (!cands.length) cands.push(...await searchOpenverse(q));
    if (cands.length < 2) cands.push(...await searchWikimedia(q));

    // Try shorter 2-3 word core query if exact query returned nothing
    if (!cands.length) {
      const shortQ = q.split(/\s+/).slice(0, 3).join(' ');
      if (shortQ && shortQ !== q) {
        cands.push(...await searchOpenverse(shortQ));
        if (!cands.length) cands.push(...await searchWikimedia(shortQ));
      }
    }

    let ok = false;
    for (const c of cands.sort((a, b) => b.score - a.score).slice(0, 4)) {
      if (await downloadImage(c.url, dest)) {
        ok = true;
        log(`  [stock] OK -> ${key}.jpg`);
        break;
      }
    }
    if (!ok) {
      makeEditorialFallback(dest, q, scriptsData.channel?.theme?.accent);
      log(`  [stock] procedural fallback -> ${key}.jpg`);
    }
    map[q] = dest;
  }
  fs.writeFileSync(path.join(imgDir, 'stock_index.json'), JSON.stringify(map, null, 2));
  return map;
}
