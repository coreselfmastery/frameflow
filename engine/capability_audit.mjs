// engine/capability_audit.mjs — FrameFlow v3.1 CAPABILITY AUDIT
// The "full capabilities" gate: any agent (local or InstaBox) must clear this
// before a single frame renders. The user mandate: EVERY video uses the whole
// engine — real 3D, varied builders/transitions, kinetic captions, beat-synced
// sound. Boring/flat storyboards get rejected with actionable guidance.
import fs from 'fs';
import path from 'path';

const KOKORO_VOICES = new Set([
  'bm_george', 'bf_emma', 'af_heart', 'af_bella', 'af_nicole', 'af_sky',
  'af_kore', 'af_aoede', 'af_alloy', 'af_jessica', 'af_nova', 'af_sarah',
  'am_adam', 'am_michael', 'am_puck', 'am_onyx', 'bf_alice', 'bf_lily', 'bm_fable',
]);
const BGM_BANK = new Set([
  'bgm_neon_drive', 'bgm_trap_hard', 'bgm_reel_trap', 'bgm_tech_pulse', 'bgm_uplift_arp',
  'bgm_cinematic_dark', 'bgm_documentary_warm', 'bgm_epic_hybrid', 'bgm_lofi_glow', 'bgm_hyperpop_rush',
]);
const THEME_PRESETS = new Set([
  'noir_gold', 'cyber_cyan', 'crimson_dossier', 'emerald_growth', 'electric_violet', 'editorial_slate',
]);
// Builders that are natively 3D (Three.js stage in every render).
const BUILTIN_3D_BUILDERS = new Set(['three_scene', 'logo_reveal']);

export function auditScripts(scripts, opts = {}) {
  const beats = Array.isArray(scripts.beats) ? scripts.beats : [];
  const n = beats.length || 1;
  const ch = scripts.channel || {};
  const checks = [];
  const guidance = [];
  let fails = 0, warns = 0;

  const check = (id, label, ok, detail, warnOnly = false) => {
    checks.push({ id, label, ok, detail, severity: warnOnly ? 'warn' : 'fail' });
    if (!ok) {
      if (warnOnly) warns++; else fails++;
      guidance.push(`${id}: ${detail}`);
    }
  };

  // ---- 1. 3D coverage (the #1 mandate: "no 3D" videos are rejected) ----
  const is3D = b => !!(b.params?.three || b.three || b.params?.components || b.components ||
    b.params?.camera || b.camera || b.params?.scene3d || b.scene3d ||
    BUILTIN_3D_BUILDERS.has(b.builder) || (b.builder === 'custom'));
  const n3d = beats.filter(is3D).length;
  const ratio3d = n3d / n;
  check('3d_hard', '3D coverage ≥ 40% (hard floor)', ratio3d >= 0.40,
    `${n3d}/${n} beats carry 3D (${Math.round(ratio3d * 100)}%) — needs ≥40%; add three/components/camera params or custom 3D code`);
  check('3d_target', '3D coverage ≥ 55% (target)', ratio3d >= 0.55,
    `${Math.round(ratio3d * 100)}% 3D — target is 55%+ for a flagship feel`, true);

  // ---- 2. Bespoke ratio (SKILLS.md contract ≥ 40%) ----
  const bespoke = b => !!(b.builder === 'custom' || b.params?.code || b.params?.components ||
    b.components || b.params?.camera || b.camera);
  const nBespoke = beats.filter(bespoke).length;
  check('bespoke', 'Bespoke beats ≥ 40% (custom code / components / camera rig)',
    nBespoke / n >= 0.40, `${nBespoke}/${n} bespoke — SKILLS.md requires ≥40%`, true);

  // ---- 3. Builder variety ----
  const builders = [...new Set(beats.map(b => b.builder || b.type || 'hero_3d'))];
  check('builder_variety', 'Builder variety ≥ 8 distinct builders', builders.length >= 8,
    `${builders.length} distinct: ${builders.join(', ')} — vary the visual language`);
  const builderMaxRun = (() => {
    let run = 1, worst = 1;
    for (let i = 1; i < beats.length; i++) {
      run = (beats[i].builder || '') === (beats[i - 1].builder || '') ? run + 1 : 1;
      worst = Math.max(worst, run);
    }
    return worst;
  })();
  check('no_builder_hammering', 'No builder repeated > 2× in a row', builderMaxRun <= 2,
    `longest same-builder run is ${builderMaxRun} — consecutive repeats look templated`, true);

  // ---- 4. Transition variety ----
  const trans = beats.map(b => b.trans || 'auto');
  const distinctTrans = new Set(trans).size;
  check('trans_variety', 'Transition variety ≥ 6 distinct (or auto)', distinctTrans >= 6,
    `${distinctTrans} distinct transitions across ${n} cuts — vary rhythm`);

  // ---- 5. Captions ----
  check('kinetic_captions', 'Kinetic word-synced captions enabled',
    scripts.kineticCaptions !== false, 'kineticCaptions must stay true — captions ARE the reel format');
  check('caption_style', 'captionStyle selected', !!ch.captionStyle,
    'channel.captionStyle missing (popHighlight|kineticStack|slideSweep|wordChip|neonGlow|karaokeFill|bounceType|boxPunch|splitFlap)');

  // ---- 6. Sound design ----
  check('bgm', 'BGM loop selected from the 10-track bank', BGM_BANK.has(ch.bgmStyle),
    `channel.bgmStyle "${ch.bgmStyle}" not in bank — pick e.g. bgm_neon_drive/bgm_cinematic_dark/bgm_tech_pulse`);
  check('sfx_bank', 'Procedural SFX bank generated (≥ 60 clips)', (() => {
    try {
      const ENGINE_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
      return fs.readdirSync(path.join(ENGINE_ROOT, 'assets/audio/sfx')).filter(f => f.endsWith('.wav')).length >= 60;
    } catch { return false; }
  })(), 'run engine/audio_synth.py + engine/audio_v5_pack.py (65 SFX)', true);

  // ---- 7. Narrative structure ----
  const chapters = beats.map(b => (b.chapter || '').toUpperCase());
  const hasHook = chapters.some(c => c.includes('HOOK'));
  const hasCta = chapters.some(c => c.includes('CTA') || c.includes('OUTRO')) ||
    ['reelcta', 'outro_card', 'endcard', 'confetti_cta'].some(x => beats.some(b => b.builder === x));
  check('hook', 'HOOK chapter present in first 3 beats',
    chapters.slice(0, 3).some(c => c.includes('HOOK')), 'cold-open hook beat missing — retention dies without it');
  check('cta', 'CTA/outro present (chapter or builder)',
    hasCta, 'no CTA/outro — every reel closes the loop (follow / next episode)');
  check('beat_count', '≥ 12 beats (pacing)', beats.length >= 12, `${beats.length} beats — flagship reels run 14-24`);
  const est = beats.reduce((a, b) => a + Math.max(1.2, ((b.text || '').split(/\s+/).length || 3) / 2.6) + 0.16, 0);
  check('duration', 'Estimated runtime 40-80s', est >= 40 && est <= 80,
    `~${est.toFixed(0)}s estimated — reel_60s sweet spot is 55-70s`, true);

  // ---- 8. Brand & voice ----
  check('channel_brand', 'Channel name + theme preset set',
    !!ch.name && THEME_PRESETS.has(ch.themePreset),
    `channel.name "${ch.name || '—'}" / themePreset "${ch.themePreset || '—'}" — brand every video`);
  check('kokoro_voice', 'Local Kokoro voice selected', KOKORO_VOICES.has(ch.voice || ''),
    `channel.voice "${ch.voice || '—'}" — set a Kokoro voice (bm_george / bf_emma / af_heart / af_bella...)`, true);

  const score = Math.round(100 * checks.filter(c => c.ok).length / checks.length);
  return { pass: fails === 0, fails, warns, score, checks, guidance,
    stats: { beats: beats.length, ratio3d: +ratio3d.toFixed(2), builders: builders.length,
             distinctTrans, nBespoke, estDur: +est.toFixed(0) } };
}

export function auditProject(projectDir, opts = {}) {
  const scriptsPath = path.join(projectDir, 'scripts.json');
  if (!fs.existsSync(scriptsPath)) throw new Error('scripts.json not found: ' + scriptsPath);
  const scripts = JSON.parse(fs.readFileSync(scriptsPath, 'utf8'));
  const report = auditScripts(scripts, opts);
  report.project = path.basename(projectDir);
  return report;
}

export function formatAuditReport(report) {
  const lines = [
    `CAPABILITY AUDIT — ${report.project} — score ${report.score}/100 — ` +
      (report.pass ? 'PASS' : `FAIL (${report.fails} blocking)`),
    `  3D coverage: ${report.stats.ratio3d * 100}%  ·  bespoke: ${report.stats.nBespoke}/${report.stats.beats}  ·  ` +
      `builders: ${report.stats.builders}  ·  transitions: ${report.stats.distinctTrans}  ·  ~${report.stats.estDur}s`,
  ];
  for (const c of report.checks) {
    lines.push(`  [${c.ok ? 'ok ' : c.severity === 'warn' ? 'WRN' : 'FAIL'}] ${c.label}${c.ok ? '' : ' — ' + c.detail}`);
  }
  if (report.guidance.length) lines.push('  FIX:', ...report.guidance.map(g => '    - ' + g));
  return lines.join('\n');
}
