// engine/build_scenes.mjs — Fast-paced FrameFlow scene compiler
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { resolveTheme, BG_STYLES } from './themes.mjs';

const ENGINE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function splitIntoClauses(text, maxWords = 11) {
  const clean = String(text || '').trim();
  const sents = clean.split(/(?<=[.!?—])\s+/).filter(Boolean);
  const out = [];
  for (const s of sents) {
    const words = s.split(/\s+/);
    if (words.length <= maxWords) {
      out.push(s);
    } else {
      const mid = Math.ceil(words.length / 2);
      out.push(words.slice(0, mid).join(' '));
      out.push(words.slice(mid).join(' '));
    }
  }
  return out.length ? out : [clean];
}

export function buildProjectScenes(projectDir) {
  const scriptsPath = path.join(projectDir, 'scripts.json');
  const scripts = JSON.parse(fs.readFileSync(scriptsPath, 'utf8'));
  const voPath = path.join(projectDir, 'assets', 'audio', 'vo_manifest.json');
  const VO = fs.existsSync(voPath) ? JSON.parse(fs.readFileSync(voPath, 'utf8')) : {};
  const stockIndexPath = path.join(projectDir, 'assets', 'images', 'stock_index.json');
  const stockIndex = fs.existsSync(stockIndexPath) ? JSON.parse(fs.readFileSync(stockIndexPath, 'utf8')) : {};

  const theme = resolveTheme(scripts.channel || {});
  const brandName = scripts.channel?.name || 'FRAMEFLOW';
  const scenesDir = path.join(projectDir, 'scenes');
  fs.rmSync(scenesDir, { recursive: true, force: true });
  fs.mkdirSync(scenesDir, { recursive: true });

  const rtAbs = path.join(ENGINE_ROOT, 'engine', 'rt.js');
  const cssAbs = path.join(ENGINE_ROOT, 'engine', 'scene.css');
  const gsapAbs = path.join(ENGINE_ROOT, 'engine', 'vendor', 'gsap.min.js');
  const threeAbs = path.join(ENGINE_ROOT, 'engine', 'vendor', 'three.min.js');
  const rt3dAbs = path.join(ENGINE_ROOT, 'engine', 'rt3d.js');
  const rtxAbs = path.join(ENGINE_ROOT, 'engine', 'rtx.js');
  const rtxtAbs = path.join(ENGINE_ROOT, 'engine', 'rtxt.js');
  const animeAbs = path.join(ENGINE_ROOT, 'engine', 'vendor', 'anime.min.js');
  const matterAbs = path.join(ENGINE_ROOT, 'engine', 'vendor', 'matter.min.js');

  const outManifest = {
    bgmStyle: theme.bgmStyle,
    orientation: scripts.orientation || (scripts.format?.startsWith('reel') ? 'reel' : 'wide'),
    kineticCaptions: scripts.kineticCaptions !== false,
    scenes: {},
  };

  const videos = {};
  if (Array.isArray(scripts.beats) && scripts.beats.length) {
    videos[scripts.videoKey || 'main'] = {
      orientation: outManifest.orientation,
      items: scripts.beats,
    };
  } else {
    if (scripts.full) videos.full = { orientation: 'wide', items: scripts.full };
    if (scripts.reel1) videos.reel1 = { orientation: 'reel', items: scripts.reel1 };
    if (scripts.reel2) videos.reel2 = { orientation: 'reel', items: scripts.reel2 };
  }

  for (const [videoKey, vcfg] of Object.entries(videos)) {
    const vDir = path.join(scenesDir, videoKey);
    fs.mkdirSync(vDir, { recursive: true });
    const isReel = vcfg.orientation === 'reel';
    const W = isReel ? 1080 : 1920;
    const H = isReel ? 1920 : 1080;

    // Expand any overly long narration item into fast visual sub-beats automatically
    const expanded = [];
    for (let i = 0; i < vcfg.items.length; i++) {
      const item = vcfg.items[i];
      const hasText = item.text && item.text.trim().length > 0;
      const voDur = !hasText ? 0 : (VO[item.id]?.dur || Math.max(2.0, (item.text || '').split(/\s+/).length / 2.4));
      const padSec = item.pad != null ? item.pad : 0.16;
      const totalDur = +(voDur + padSec).toFixed(2);
      const clauses = splitIntoClauses(item.text, isReel ? 11 : 16);

      if (clauses.length > 1 && totalDur > 4.2) {
        const totChars = clauses.reduce((a, c) => a + c.length, 0) || 1;
        clauses.forEach((cl, ci) => {
          const sliceDur = +Math.max(1.6, totalDur * (cl.length / totChars)).toFixed(2);
          expanded.push({
            ...item,
            subIdx: ci,
            playVo: ci === 0,
            dur: sliceDur,
            captionText: cl,
            bgStyle: BG_STYLES[(i + ci) % BG_STYLES.length],
            builder: ci === 0 ? item.builder : (isReel ? 'reel_beat' : 'bigtext'),
          });
        });
      } else {
        expanded.push({
          ...item,
          subIdx: 0,
          playVo: true,
          dur: totalDur,
          captionText: item.text,
        });
      }
    }

    const totalDurAll = expanded.reduce((a, b) => a + b.dur, 0) || 1;
    let cumT = 0;
    const sceneList = [];

    expanded.forEach((b, idx) => {
      const name = `${String(idx + 1).padStart(3, '0')}_${b.id}${b.subIdx ? '_c' + b.subIdx : ''}`;
      const p0 = cumT / totalDurAll;
      cumT += b.dur;
      const p1 = cumT / totalDurAll;

      let imgSrc = '';
      const q = b.stockQuery || b.params?.stockQuery;
      if (q && stockIndex[q]) imgSrc = 'file://' + stockIndex[q];

      const rawBuilder = b.builder || b.type || (isReel ? 'reel_beat' : 'bigtext');
      const p = { ...(b.params || {}) };

      // Normalize parameters gracefully so any AI-produced params look sharp
      if ((rawBuilder === 'bigtext' || rawBuilder === 'reeltext') && (!p.lines || !p.lines.length)) {
        const words = b.captionText.toUpperCase().split(/\s+/);
        const mid = Math.ceil(words.length / 2);
        p.lines = [
          { text: words.slice(0, mid).join(' '), size: isReel ? 96 : 92, color: theme.text },
          ...(words.length > 3 ? [{ text: words.slice(mid).join(' '), size: isReel ? 110 : 104, color: theme.accent }] : []),
        ];
      }
      if (rawBuilder === 'reel_beat' && !p.title) {
        p.title = b.captionText.toUpperCase().split(/\s+/).slice(0, 6).join(' ');
      }
      if (rawBuilder === 'three_scene' && !p.title) {
        p.title = b.captionText.toUpperCase().split(/\s+/).slice(0, 5).join(' ');
      }
      if (rawBuilder === 'terminal_type' && (!p.lines || !p.lines.length)) {
        p.lines = [{ t: '$ ' + b.captionText, c: 'cmd' }];
      }
      if ((rawBuilder === 'stock' || rawBuilder === 'split_screen') && !p.badge && !p.title && !p.tag) {
        p.badge = b.captionText.toUpperCase().split(/\s+/).slice(0, 5).join(' ');
        p.title = p.badge;
      }

      const spec = {
        type: rawBuilder,
        dur: b.dur,
        voId: b.id,
        beatIdx: idx,
        orientation: vcfg.orientation,
        trans: idx === 0 ? undefined : (b.trans || 'auto'),
        bgStyle: b.bgStyle || BG_STYLES[idx % BG_STYLES.length],
        captionStyle: theme.captionStyle,
        captionText: b.captionText,
        kineticCaptions: b.kineticCaptions !== undefined ? b.kineticCaptions !== false : outManifest.kineticCaptions,
        brandName,
        theme,
        hudTag: b.chapter ? `${b.chapter.toUpperCase()} // ${String(idx + 1).padStart(2, '0')}` : undefined,
        imgSrc: imgSrc || undefined,
        globalProgressStart: +p0.toFixed(4),
        globalProgressEnd: +p1.toFixed(4),
        ...p,
      };

      const needsThree = !!(p.three) || rawBuilder === 'three_scene';
      const needsAnime = rawBuilder === 'chip_rain';
      const needsMatter = rawBuilder === 'physics_drop';
      const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="file://${cssAbs}">
<script src="file://${gsapAbs}"></script>
${needsThree ? `<script src="file://${threeAbs}"></script>\n<script src="file://${rt3dAbs}"></script>` : ''}
${needsAnime ? `<script src="file://${animeAbs}"></script>` : ''}
${needsMatter ? `<script src="file://${matterAbs}"></script>` : ''}
<style>body{width:${W}px;height:${H}px}</style>
</head><body>
<script src="file://${rtAbs}"></script>
<script src="file://${rtxAbs}"></script>
<script src="file://${rtxtAbs}"></script>
<script>SCENE(${JSON.stringify(spec)});</script>
</body></html>`;

      const file = path.join(vDir, `${name}.html`);
      fs.writeFileSync(file, html);
      sceneList.push({
        name,
        file,
        dur: b.dur,
        vo: b.id,
        playVo: b.playVo,
        captionText: b.captionText,
      });
    });

    outManifest.scenes[videoKey] = sceneList;
  }

  fs.writeFileSync(path.join(scenesDir, 'scenes_manifest.json'), JSON.stringify(outManifest, null, 2));
  return outManifest;
}
