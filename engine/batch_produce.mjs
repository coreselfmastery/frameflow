// engine/batch_produce.mjs — FrameFlow batch video production (v3.1)
// Sequentially renders a queue of projects with the full pipeline (sandbox
// guard → audit gate → Kokoro VO → scenes → QC → render → mix → assemble),
// resumable and loud on failure. Runs INSIDE the InstaBox VM only.
// Usage:
//   node engine/batch_produce.mjs projects/ep02 projects/ep03 ...   # explicit queue
//   node engine/batch_produce.mjs --all                              # every projects/* with scripts.json
//   --prune-build   drop frames/segments after each episode (keeps /data lean)
//   --local-ok      engine-dev override of the InstaBox sandbox guard
// Progress log: <project>/output/batch_status.json (updated after each project)
import fs from 'fs';
import path from 'path';
import { runProjectPipeline } from './new_episode.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const all = args.includes('--all');
const prune = args.includes('--prune-build');
const localOk = args.includes('--local-ok');
let projects = args.filter(a => !a.startsWith('--'));
if (all || !projects.length) {
  projects = fs.readdirSync(path.join(ROOT, 'projects'))
    .filter(d => fs.existsSync(path.join(ROOT, 'projects', d, 'scripts.json')))
    .map(d => path.join(ROOT, 'projects', d))
    .filter(p => {
      // skip engine demo projects in --all mode
      const b = path.basename(p);
      return b !== 'instabox_reel' && b !== 'demo_fast' && b !== 'creative_demo';
    });
}

console.log(`BATCH: ${projects.length} project(s): ${projects.map(p => path.basename(p)).join(', ')}`);
const statuses = {};
let n = 0;
for (const p of projects) {
  n++;
  const name = path.basename(p);
  console.log(`\n========== [${n}/${projects.length}] ${name} ==========`);
  try {
    const t0 = Date.now();
    const summary = await runProjectPipeline(p, { log: console.log, localOk });
    statuses[name] = {
      ok: true, minutes: +(((Date.now() - t0) / 60000).toFixed(1)),
      videos: Object.keys(summary.videos || {}),
    };
    if (prune) {
      // keep the mp4 + run_report; drop the heavy frame/segment caches (~600MB/ep)
      for (const vk of Object.keys(summary.videos || {})) {
        for (const sub of ['frames', 'segments']) {
          try { fs.rmSync(path.join(p, 'build', vk, sub), { recursive: true, force: true }); } catch {}
        }
      }
      console.log(`[batch] ${name} pruned build caches (frames/segments) — /data stays lean`);
    }
    console.log(`[batch] ${name} DONE in ${statuses[name].minutes} min`);
  } catch (e) {
    statuses[name] = { ok: false, error: String(e.message || e).split('\n')[0] };
    console.error(`[batch] ${name} FAILED: ${statuses[name].error}`);
    // continue the batch — one bad storyboard must not stop the queue
  }
  try {
    fs.mkdirSync(path.join(p, 'output'), { recursive: true });
    fs.writeFileSync(path.join(p, 'output', 'batch_status.json'), JSON.stringify(statuses[name], null, 2));
  } catch {}
}
const failed = Object.entries(statuses).filter(([, s]) => !s.ok);
console.log(`\nBATCH COMPLETE: ${Object.keys(statuses).length - failed.length} ok, ${failed.length} failed`);
for (const [n2, s] of failed) console.log(`  FAIL ${n2}: ${s.error}`);
process.exitCode = failed.length ? 2 : 0;
