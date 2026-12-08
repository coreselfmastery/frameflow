// engine/new_episode.mjs — End-to-end FrameFlow 3D + React render pipeline
// v2: adds the Visual QA self-critique pass (qc.mjs) between scene compile and full render.
import fs from 'fs';
import path from 'path';
import { fetchStockForProject } from './fetch_stock.mjs';
import { generateVoiceovers } from './gen_vo.mjs';
import { buildProjectScenes } from './build_scenes.mjs';
import { renderProject } from './render_scenes.mjs';
import { assembleProject } from './assemble.mjs';
import { makeThumbnail } from './make_brand.mjs';
import { qcProject } from './qc.mjs';
import { auditScripts } from './capability_audit.mjs';
import { sandboxGuard } from './vm_guard.mjs';

export async function runProjectPipeline(projectDir, opts = {}) {
  const log = opts.log || console.log;

  log('==> SANDBOX GUARD — production must run inside the InstaBox VM...');
  const host = sandboxGuard('render pipeline (new_episode.runProjectPipeline)',
    { allowLocal: opts.localOk, log });

  const scripts = JSON.parse(fs.readFileSync(path.join(projectDir, 'scripts.json'), 'utf8'));

  log('==> 0/7 Capability audit — full-engine gate (3D coverage, variety, sound, structure)...');
  if (opts.skipAudit !== true) {
    const audit = auditScripts(scripts);
    log(`  [audit] score ${audit.score}/100 — 3D ${Math.round(audit.stats.ratio3d * 100)}% · bespoke ${audit.stats.nBespoke}/${audit.stats.beats} · builders ${audit.stats.builders} · trans ${audit.stats.distinctTrans} · ~${audit.stats.estDur}s`);
    if (!audit.pass) {
      const msg = ['CAPABILITY AUDIT FAILED (' + audit.fails + ' blocking):', ...audit.guidance].join('\n    ');
      if (opts.auditFail === 'warn') {
        log('  [audit] ' + msg);
      } else {
        throw new Error('\n' + msg + '\n  Fix scripts.json (or --audit-fail warn to override). No flat/3D-less videos ship.');
      }
    }
  }

  log('==> 1/6 Matching stock photography...');
  if (!opts.skipStock) {
    await fetchStockForProject(projectDir, scripts, { pexelsKey: opts.pexelsKey, log });
  }
  log('==> 2/7 Generating LOCAL Kokoro studio voiceovers...', );
  if (!opts.skipVo) {
    await generateVoiceovers(projectDir, scripts, { force: opts.forceVo, log });
  }
  log('==> 3/6 Compiling React + Three.js 3D motion-design scenes...');
  await buildProjectScenes(projectDir);
  let qcSummary = null;
  if (opts.qcOnly) {
    const report = await qcProject(projectDir, { target: opts.target || 'all', log });
    log('QC-ONLY run finished. Frames + report in ' + path.join(projectDir, 'build', 'qc'));
    return { finishedAt: new Date().toISOString(), qcOnly: true, qc: report.summary };
  }
  if (opts.skipQc !== true) {
    log('==> 4/6 Visual QA — capturing keyframes for self-critique (before the expensive render)...');
    const qcReport = await qcProject(projectDir, { target: opts.target || 'all', log });
    qcSummary = qcReport.summary;
    if (qcSummary.fail > 0) log(`  [qc] ${qcSummary.fail} FAILING scene(s):`);
    for (const g of (qcReport.agentGuidance || []).slice(0, 12)) log('  [qc] ' + g);
  }
  log('==> 5/6 Rendering 3D + React frames via SwiftShader Chromium CDP...');
  await renderProject(projectDir, { target: opts.target || 'all', force: opts.forceRender, log });
  log('==> 6/6 Mixing 48kHz BGM + 40-SFX soundtrack & assembling MP4...');
  const report = await assembleProject(projectDir, { target: opts.target || 'all', force: opts.forceRender, log });
  const thumb = await makeThumbnail(projectDir).catch(() => null);
  const summary = { finishedAt: new Date().toISOString(), host, videos: report, thumbnail: thumb, qc: qcSummary };
  fs.writeFileSync(path.join(projectDir, 'output', 'run_report.json'), JSON.stringify(summary, null, 2));
  log('DONE! Outputs ready in ' + path.join(projectDir, 'output'));
  return summary;
}
