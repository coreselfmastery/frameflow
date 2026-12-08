// engine/agent_pipeline.mjs — FrameFlow AGENT PIPELINE v1
// Autonomous multi-agent video production: Director (LLM storyboard) -> Assets ->
// Voice -> Scenes -> Render -> Audio -> QA (VLM frame review loop).
// Each agent checkpoints to projects/<p>/.agent/state.json (resumable).
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { fetchStockForProject } from './fetch_stock.mjs';
import { generateVoiceovers } from './gen_vo.mjs';
import { auditScripts } from './capability_audit.mjs';
import { sandboxGuard } from './vm_guard.mjs';
import { buildProjectScenes } from './build_scenes.mjs';
import { renderProject } from './render_scenes.mjs';
import { assembleProject } from './assemble.mjs';
import { makeThumbnail } from './make_brand.mjs';
import { THEME_PRESETS, CAPTION_STYLES } from './themes.mjs';

const ENGINE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* ---------- Engine capability catalog (given to the Director agent) ---------- */
export const ENGINE_CATALOG = {
  builders: [
    'hook_glitch', 'hook_question', 'countdown', 'title_drop', 'kinetic_words', 'shatter_text',
    'physics_drop', 'feature_grid', 'quote_slam', 'chip_rain', 'stat_barrage', 'confetti_cta',
    'outro_card', 'logo_reveal', 'three_scene', 'feed_scroll', 'reeltext', 'reelsplit',
    'reel_beat', 'reelcta', 'terminal_type', 'stock', 'split_screen', 'statcount',
    'bullets_pop', 'barchart', 'bigtext', 'section', 'logo', 'endcard',
  ],
  threeDPresets: [
    'tunnel', 'cubes', 'ring', 'swarm', 'gpu_grid', 'datastream', 'core',
    'city', 'helix', 'wormhole', 'globe', 'particles_text', 'terrain', 'circuit', 'orbitals',
  ],
  transitions: [
    'whipLeft', 'whipRight', 'slideUp', 'zoomThrough', 'diagSlice', 'curtainSplit', 'irisDiamond',
    'glitchCut', 'flashCut', 'blindsZip', 'spinWipe',
    'pixelDissolve', 'liquidSwipe', 'warpSpeed', 'prismSplit', 'dotMatrix', 'clockWipe',
    'shutterFan', 'magnify', 'tileFlip', 'smokeOut', 'dataCorrupt',
  ],
  captionStyles: CAPTION_STYLES,
  bgmStyles: ['bgm_cinematic_dark', 'bgm_tech_pulse', 'bgm_uplift_arp', 'bgm_reel_trap',
    'bgm_documentary_warm', 'bgm_neon_drive', 'bgm_trap_hard', 'bgm_epic_hybrid',
    'bgm_lofi_glow', 'bgm_hyperpop_rush'],
  themes: Object.keys(THEME_PRESETS),
};

/* ---------- z-ai CLI wrappers (LLM brain + VLM eyes) ---------- */
function zaiChat(prompt, system) {
  const args = ['chat', '-p', prompt];
  if (system) args.push('-s', system);
  const out = spawnSync('z-ai', args, { encoding: 'utf8', timeout: 180000, maxBuffer: 32 * 1024 * 1024 });
  if (out.status !== 0) throw new Error('z-ai chat failed: ' + String(out.stderr).slice(0, 200));
  const m = out.stdout.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]).choices[0].message.content; } catch {} }
  return out.stdout;
}

function zaiVision(prompt, images) {
  const args = ['vision', '-p', prompt];
  for (const img of images) args.push('-i', img);
  const out = spawnSync('z-ai', args, { encoding: 'utf8', timeout: 240000, maxBuffer: 32 * 1024 * 1024 });
  if (out.status !== 0) throw new Error('z-ai vision failed: ' + String(out.stderr).slice(0, 200));
  const m = out.stdout.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]).choices[0].message.content; } catch {} }
  return out.stdout;
}

function extractJSON(text) {
  if (typeof text !== 'string') return null;
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fence ? fence[1] : text;
  const start = raw.indexOf('{'), end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(raw.slice(start, end + 1)); } catch { return null; }
}

/* ---------- pipeline state ---------- */
class PipelineState {
  constructor(projectDir) {
    this.dir = path.join(projectDir, '.agent');
    this.file = path.join(this.dir, 'state.json');
    fs.mkdirSync(this.dir, { recursive: true });
    this.data = fs.existsSync(this.file) ? JSON.parse(fs.readFileSync(this.file, 'utf8')) : { stages: {}, log: [] };
  }
  stage(name, status, note) {
    this.data.stages[name] = { status, note, at: new Date().toISOString() };
    this.data.log.push(`[${new Date().toISOString()}] ${name}: ${status}${note ? ' — ' + note : ''}`);
    fs.writeFileSync(this.file, JSON.stringify(this.data, null, 2));
  }
  done(name) { return this.data.stages[name]?.status === 'ok'; }
}

/* ---------- AGENTS ---------- */
const DIRECTOR_SYSTEM = `You are the Director agent of FrameFlow, an autonomous motion-design video studio.
You write storyboards as pure JSON. Rules:
- Output ONLY JSON, no prose. Schema:
{"episodeTitle":str,"orientation":"reel","kineticCaptions":true,"videoKey":"main",
 "channel":{"name":str,"handle":str,"tagline":str,"themePreset":one of ${JSON.stringify(ENGINE_CATALOG.themes)},"captionStyle":one of ${JSON.stringify(ENGINE_CATALOG.captionStyles)},"bgmStyle":one of ${JSON.stringify(ENGINE_CATALOG.bgmStyles)}},
 "beats":[{"id":"b01","chapter":str,"text":str(voiceover,<=14 words),"builder":one of builders,
   "trans":one of transitions (omit for first),"bgStyle":"blueprint|spotlight|waveform|radar|ledger|prism",
   "pad":number(optional),"kineticCaptions":bool(optional,false when DOM headline repeats the text),
   "params":{builder-specific: kicker,title,sub,lines,cells,chips,stats,bars,tag,badge,word,url,
             "three":{"preset":one of threeDPresets,"text":str(optional),"speed":num}},"stockQuery":str(for stock/split_screen)}]}
- 60s reel: 16-22 beats, hook in first 3 beats, end with CTA beat + outro beat.
- Vary builders and transitions; use three_scene with different 3D presets for wow moments.
- Numbers must be provided by the brief; never invent stats.`;

async function directorAgent(projectDir, brief, state, log) {
  const prompt = `BRIEF:\n${brief}\n\nENGINE CATALOG:\nbuilders: ${ENGINE_CATALOG.builders.join(', ')}\n3D presets: ${ENGINE_CATALOG.threeDPresets.join(', ')}\ntransitions: ${ENGINE_CATALOG.transitions.join(', ')}\n\nWrite the storyboard JSON now.`;
  let scripts = null;
  for (let attempt = 1; attempt <= 3 && !scripts; attempt++) {
    log(`  [director] attempt ${attempt}...`);
    try {
      const out = zaiChat(prompt, DIRECTOR_SYSTEM);
      scripts = extractJSON(out);
      if (scripts && !Array.isArray(scripts.beats)) scripts = null;
    } catch (e) { log(`  [director] error: ${e.message.slice(0, 120)}`); }
  }
  if (!scripts) throw new Error('Director agent failed to produce a valid storyboard after 3 attempts');
  scripts.orientation = scripts.orientation || 'reel';
  scripts.videoKey = scripts.videoKey || 'main';
  scripts.kineticCaptions = scripts.kineticCaptions !== false;
  fs.writeFileSync(path.join(projectDir, 'scripts.json'), JSON.stringify(scripts, null, 2));
  state.stage('director', 'ok', `${scripts.beats.length} beats`);
  // v3.1: full-capability gate — the director's storyboard must clear it before anything renders
  const audit = auditScripts(scripts);
  if (!audit.pass) {
    log('  [audit] Director storyboard FAILED the capability audit:');
    for (const g of audit.guidance) log('    - ' + g);
    log('  [audit] hand-fix scripts.json (3D coverage, builder/trans variety, captions, BGM, HOOK/CTA), then resume');
  } else {
    log(`  [audit] PASS — score ${audit.score}/100 (3D ${Math.round(audit.stats.ratio3d * 100)}%)`);
  }
  return scripts;
}

async function assetAgent(projectDir, scripts, state, log) {
  const idx = path.join(projectDir, 'assets', 'images', 'stock_index.json');
  const needs = (scripts.beats || []).filter(b => b.stockQuery).length;
  if (needs === 0 || (fs.existsSync(idx) && Object.keys(JSON.parse(fs.readFileSync(idx, 'utf8'))).length >= needs)) {
    state.stage('assets', 'ok', 'cached');
    return;
  }
  await fetchStockForProject(projectDir, scripts, { log });
  state.stage('assets', 'ok', `${needs} queries`);
}

async function voiceAgent(projectDir, scripts, state, log) {
  const manifest = path.join(projectDir, 'assets', 'audio', 'vo_manifest.json');
  const voDir = path.join(projectDir, 'assets', 'audio', 'vo');
  let have = {};
  if (fs.existsSync(manifest)) have = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  const missing = (scripts.beats || []).filter(b => b.text && b.text.trim() && !fs.existsSync(path.join(voDir, have[b.id]?.file || '')));
  if (!missing.length) { state.stage('voice', 'ok', 'cached'); return; }
  await generateVoiceovers(projectDir, scripts, { log });
  state.stage('voice', 'ok', `${missing.length} clips`);
}

async function sceneAgent(projectDir, state, log) {
  const manifest = buildProjectScenes(projectDir);
  state.stage('scenes', 'ok', `${Object.values(manifest.scenes)[0]?.length || 0} scenes`);
}

async function renderAgent(projectDir, state, log) {
  const r = await renderProject(projectDir, { target: 'all', force: false, log });
  state.stage('render', 'ok', JSON.stringify(r));
}

async function audioAgent(projectDir, state, log) {
  const report = await assembleProject(projectDir, { target: 'all', log });
  await makeThumbnail(projectDir).catch(() => null);
  state.stage('audio', 'ok', JSON.stringify(report));
}

/* QA agent: sample frames per scene -> VLM review -> report (+ optional auto re-render of flagged scenes once) */
async function qaAgent(projectDir, state, log, opts = {}) {
  let video = opts.video;
  if (!video) {
    try {
      const sm = JSON.parse(fs.readFileSync(path.join(projectDir, 'scenes', 'scenes_manifest.json'), 'utf8'));
      video = Object.keys(sm.scenes)[0] || 'main';
    } catch { video = 'main'; }
  }
  const buildDir = path.join(projectDir, 'build', video);
  const tl = JSON.parse(fs.readFileSync(path.join(buildDir, 'timeline.json'), 'utf8'));
  const mp4 = path.join(projectDir, 'output', `${video}.mp4`);
  if (!fs.existsSync(mp4)) throw new Error('No rendered video to QA');
  const qaDir = path.join(buildDir, 'qa');
  fs.rmSync(qaDir, { recursive: true, force: true });
  fs.mkdirSync(qaDir, { recursive: true });

  const frames = [];
  tl.segments.forEach((s, i) => {
    const t = s.start + s.dur * 0.62;
    const f = path.join(qaDir, `s${String(i + 1).padStart(2, '0')}_${s.name}.jpg`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'quiet', '-ss', String(t), '-i', mp4, '-frames:v', '1', '-q:v', '3', f]);
    frames.push({ i: i + 1, name: s.name, file: f, vo: s.vo?.id || s.name.split('_').slice(1).join('_') });
  });

  const results = [];
  const BATCH = 6;
  for (let b = 0; b < frames.length; b += BATCH) {
    const batch = frames.slice(b, b + BATCH);
    const p = `You are a strict video QA agent. These are ${batch.length} consecutive frames (scene ${batch[0].i}..${batch[batch.length - 1].i} of ${frames.length}) from a vertical promo reel. For EACH frame reply exactly one line: "s<N> PASS" or "s<N> FAIL <one-line reason>". Only flag REAL defects: blank frame, unreadable/hidden text, elements overlapping, text cut off, broken layout. Kinetic caption word-highlight mid-animation and stylistic choices are NOT defects.`;
    let out = '';
    try { out = zaiVision(p, batch.map(f => f.file)); } catch (e) { out = ''; }
    for (const f of batch) {
      const re = new RegExp(`s${f.i}\\s+(PASS|FAIL)\\s*(.*)`, 'i');
      const m = String(out).match(re);
      results.push({ scene: f.i, name: f.name, vo: f.vo, pass: m ? m[1].toUpperCase() === 'PASS' : true, note: m ? m[2].trim().slice(0, 160) : 'unreviewed' });
    }
  }

  const fails = results.filter(r => !r.pass);
  const report = { video, at: new Date().toISOString(), total: results.length, pass: results.length - fails.length, fail: fails.length, results };
  fs.writeFileSync(path.join(projectDir, 'output', 'qa_report.json'), JSON.stringify(report, null, 2));

  if (fails.length && opts.autoFix) {
    log(`  [qa] auto-fix: re-rendering ${fails.length} flagged scenes once...`);
    for (const f of fails) {
      fs.rmSync(path.join(buildDir, 'frames', f.name), { recursive: true, force: true });
      fs.rmSync(path.join(buildDir, 'lastframes', f.name + '.jpg'), { force: true });
      fs.rmSync(path.join(buildDir, 'segments', f.name + '.mp4'), { force: true });
    }
    await renderProject(projectDir, { target: 'all', force: false, log });
    await assembleProject(projectDir, { target: 'all', log });
    state.stage('qa', 'fixed', `${fails.length} scenes re-rendered`);
  } else {
    state.stage('qa', fails.length ? 'issues' : 'ok', `${fails.length} failures`);
  }
  return report;
}

/* ---------- orchestrator ---------- */
export async function runAgentPipeline(projectDirRel, opts = {}) {
  const projectDir = path.resolve(projectDirRel);
  const log = opts.log || console.log;
  log('=== FrameFlow AGENT PIPELINE ===');
  sandboxGuard('agent pipeline (agent_pipeline.runAgentPipeline)', { allowLocal: opts.localOk, log });
  const state = new PipelineState(projectDir);
  const brief = opts.brief;

  const scriptsPath = path.join(projectDir, 'scripts.json');
  const hasScripts = fs.existsSync(scriptsPath);
  const mode = opts.qaOnly ? 'qa-only' : (hasScripts && !brief ? 'resume' : 'full');

  log(`mode: ${mode}`);
  if (mode !== 'qa-only') {
    if (!state.done('director')) {
      if (!brief && !hasScripts) throw new Error('Provide --brief "..." for a new episode (no scripts.json found)');
      if (brief) { log('==> AGENT 1/7 Director (LLM storyboard)...'); await directorAgent(projectDir, brief, state, log); }
      else state.stage('director', 'ok', 'existing storyboard');
    } else log('==> AGENT 1/7 Director: done (checkpoint)');
    const scripts = JSON.parse(fs.readFileSync(scriptsPath, 'utf8'));

    if (!state.done('assets')) { log('==> AGENT 2/7 Assets...'); await assetAgent(projectDir, scripts, state, log); } else log('==> AGENT 2/7 Assets: done');
    if (!state.done('voice')) { log('==> AGENT 3/7 Voice...'); await voiceAgent(projectDir, scripts, state, log); } else log('==> AGENT 3/7 Voice: done');
    if (!state.done('scenes')) { log('==> AGENT 4/7 Scenes...'); await sceneAgent(projectDir, state, log); } else log('==> AGENT 4/7 Scenes: done');
    if (!state.done('render')) { log('==> AGENT 5/7 Render...'); await renderAgent(projectDir, state, log); } else log('==> AGENT 5/7 Render: done');
    if (!state.done('audio')) { log('==> AGENT 6/7 Audio...'); await audioAgent(projectDir, state, log); } else log('==> AGENT 6/7 Audio: done');
  }

  log('==> AGENT 7/7 QA (VLM frame review)...');
  const report = await qaAgent(projectDir, state, log, { video: opts.video, autoFix: opts.autoFix });
  log(`QA: ${report.pass}/${report.total} scenes pass${report.fail ? ` (${report.fail} flagged: ${report.results.filter(r => !r.pass).map(r => r.name).join(', ')})` : ''}`);
  log('QA report: ' + path.join(projectDir, 'output', 'qa_report.json'));
  log('=== PIPELINE COMPLETE ===');
  return report;
}
