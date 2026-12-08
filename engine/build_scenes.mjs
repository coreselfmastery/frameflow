// engine/build_scenes.mjs — Bundles React + Three.js + GSAP runtime & compiles scene HTMLs
// v2: supports agent-directed scenes — beats may carry `code` (bespoke scene JS),
// `components` ([{name, params}]) and `camera` ({move, ...}) which flow into SCENE(spec).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as esbuild from 'esbuild';
import { resolveTheme, BG_STYLES } from './themes.mjs';

const ENGINE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let bundleReady = false;
export async function ensureRuntimeBundle() {
  const outFile = path.join(ENGINE_ROOT, 'engine', 'vendor', 'rt3d_bundle.js');
  await esbuild.build({
    entryPoints: [path.join(ENGINE_ROOT, 'engine', 'rt_react_3d.mjs')],
    bundle: true,
    minify: true,
    format: 'iife',
    outfile: outFile,
    logLevel: 'silent',
  });
  bundleReady = true;
  return outFile;
}

function splitIntoClauses(text, maxWords = 12) {
  const clean = String(text || '').trim();
  const sents = clean.split(/(?<=[.!?—])\s+/).filter(Boolean);
  const out = [];
  for (const s of sents) {
    const words = s.split(/\s+/);
    if (words.length <= maxWords) out.push(s);
    else {
      const mid = Math.ceil(words.length / 2);
      out.push(words.slice(0, mid).join(' '));
      out.push(words.slice(mid).join(' '));
    }
  }
  return out.length ? out : [clean];
}

// JSON that is safe to inline in a <script> block (kills "</script>" breakouts).
function sceneJSON(spec) {
  return JSON.stringify(spec).replace(/<\/script/gi, '<\\/script');
}

export async function buildProjectScenes(projectDir) {
  if (!bundleReady) await ensureRuntimeBundle();
  projectDir = path.resolve(projectDir); // scene manifest must carry absolute file:// paths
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

  const outManifest = {
    bgmStyle: theme.bgmStyle,
    orientation: scripts.orientation || (scripts.format?.startsWith('reel') ? 'reel' : 'wide'),
    kineticCaptions: scripts.kineticCaptions !== false,
    scenes: {},
  };

  const videos = {};
  if (Array.isArray(scripts.beats) && scripts.beats.length) {
    videos[scripts.videoKey || 'main'] = { orientation: outManifest.orientation, items: scripts.beats };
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

    const expanded = [];
    for (let i = 0; i < vcfg.items.length; i++) {
      const item = vcfg.items[i];
      const isCustom = item.builder === 'custom' || item.type === 'custom' || (item.params && item.params.code);
      // Custom scenes own their whole beat — never split them into sub-clauses.
      const voDur = VO[item.id]?.dur || Math.max(1.9, (item.text || '').split(/\s+/).length / 2.5);
      const totalDur = +(voDur + 0.14).toFixed(2);
      if (isCustom) {
        expanded.push({ ...item, subIdx: 0, playVo: true, dur: totalDur, captionText: item.text });
        continue;
      }
      const clauses = splitIntoClauses(item.text, isReel ? 13 : 18);
      if (clauses.length > 1 && totalDur > 4.6) {
        const totChars = clauses.reduce((a, c) => a + c.length, 0) || 1;
        clauses.forEach((cl, ci) => {
          expanded.push({
            ...item,
            subIdx: ci,
            playVo: ci === 0,
            dur: +Math.max(1.6, totalDur * (cl.length / totChars)).toFixed(2),
            captionText: cl,
            // v2: continuation clauses KEEP the beat's builder & params (was: forced hero_3d)
            params: item.params || {},
          });
        });
      } else {
        expanded.push({ ...item, subIdx: 0, playVo: true, dur: totalDur, captionText: item.text });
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
      const p = { ...(b.params || {}) };
      const spec = {
        type: b.builder || b.type || 'hero_3d',
        scene3d: b.scene3d || p.scene3d || undefined,
        code: p.code || b.code || undefined,
        components: p.components || b.components || undefined,
        camera: p.camera || b.camera || undefined,
        dur: b.dur,
        voId: b.id,
        beatIdx: idx,
        chapter: b.chapter || 'MAIN',
        orientation: vcfg.orientation,
        trans: idx === 0 ? undefined : (b.trans || 'auto'),
        bgStyle: b.bgStyle || p.bgStyle || BG_STYLES[idx % BG_STYLES.length],
        captionStyle: theme.captionStyle,
        captionText: b.captionText,
        kineticCaptions: outManifest.kineticCaptions,
        brandName,
        theme,
        hudTag: b.chapter ? `${b.chapter.toUpperCase()} · ${String(idx + 1).padStart(2, '0')}` : undefined,
        globalProgressStart: +p0.toFixed(4),
        globalProgressEnd: +p1.toFixed(4),
      };
      for (const [k, v] of Object.entries(p)) {
        if (k === 'code' || k === 'components' || k === 'camera' || k === 'scene3d') continue;
        spec[k] = v;
      }
      // file:// absolute asset paths — scenes must be self-contained when loaded
      // by the Playwright renderer and smoke_all.mjs (file:// protocol, no http server)
      //
      // v3.1 RUNTIME DISPATCH: v3.0 shipped only the React bundle, which silently
      // collapsed ~34 of the 41 builders into a generic hero view (the "flat video"
      // regression). The scene now loads BOTH runtimes and dispatches:
      //   - classic rt.js + rtx.js + rtxt.js: the full 41-builder catalog, FF3D 3D
      //     layer, 22 transitions, 9 caption styles, FFX canvas compositor
      //   - React rt3d_bundle: bespoke `code` scenes + declarative `components` stages
      const V = p => 'file://' + path.join(ENGINE_ROOT, 'engine', p);
      const needsThree = vcfg.items.some(b => (b.params && (b.params.three || b.three)) || b.three);
      const needsAnime = vcfg.items.some(b => b.builder === 'chip_rain');
      const needsMatter = vcfg.items.some(b => b.builder === 'physics_drop');
      const CSS = V('scene.css');
      const BUNDLE = V('vendor/rt3d_bundle.js');
      const html = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${CSS}"><style>body{width:${W}px;height:${H}px}</style></head><body>
<script src="${V('vendor/gsap.min.js')}"><\/script>
${needsThree ? `<script src="${V('vendor/three.min.js')}"><\/script>\n<script src="${V('rt3d.js')}"><\/script>` : ''}
${needsAnime ? `<script src="${V('vendor/anime.min.js')}"><\/script>` : ''}
${needsMatter ? `<script src="${V('vendor/matter.min.js')}"><\/script>` : ''}
<script src="${V('rt.js')}"><\/script>
<script src="${V('rtx.js')}"><\/script>
<script src="${V('rtxt.js')}"><\/script>
<script src="${BUNDLE}"><\/script>
<script>(function (spec) {
  var wantsReact = typeof spec.code === 'string' || (Array.isArray(spec.components) && spec.components.length);
  if (wantsReact && window.SCENE_REACT) { SCENE_REACT(spec); }
  else if (window.SCENE) { SCENE(spec); }
  else if (window.SCENE_REACT) { SCENE_REACT(spec); }
})(${sceneJSON(spec)});<\/script></body></html>`;
      const file = path.join(vDir, `${name}.html`);
      fs.writeFileSync(file, html);
      sceneList.push({ name, file, urlPath: `/scenes/${videoKey}/${name}.html`, dur: b.dur, vo: b.id, playVo: b.playVo, captionText: b.captionText });
    });

    outManifest.scenes[videoKey] = sceneList;
  }

  fs.writeFileSync(path.join(scenesDir, 'scenes_manifest.json'), JSON.stringify(outManifest, null, 2));
  return outManifest;
}
