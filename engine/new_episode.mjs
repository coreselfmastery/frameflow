// engine/new_episode.mjs — End-to-end FrameFlow render pipeline for a project directory
import fs from 'fs';
import path from 'path';
import { fetchStockForProject } from './fetch_stock.mjs';
import { generateVoiceovers } from './gen_vo.mjs';
import { buildProjectScenes } from './build_scenes.mjs';
import { renderProject } from './render_scenes.mjs';
import { assembleProject } from './assemble.mjs';
import { makeThumbnail } from './make_brand.mjs';

export async function runProjectPipeline(projectDir, opts = {}) {
  const log = opts.log || console.log;
  const scripts = JSON.parse(fs.readFileSync(path.join(projectDir, 'scripts.json'), 'utf8'));

  log('==> 1/5 Matching stock photography to spoken narration...');
  if (!opts.skipStock) {
    await fetchStockForProject(projectDir, scripts, { pexelsKey: opts.pexelsKey, log });
  }

  log('==> 2/5 Generating voiceovers...');
  if (!opts.skipVo) {
    await generateVoiceovers(projectDir, scripts, { apiKey: opts.apiKey, localTts: opts.localTts, force: opts.forceVo, log });
  }

  log('==> 3/5 Compiling fast-paced motion-design scenes & kinetic captions...');
  buildProjectScenes(projectDir);

  log('==> 4/5 Rendering frames via Chromium...');
  await renderProject(projectDir, { target: opts.target || 'all', force: opts.forceRender, log });

  log('==> 5/5 Mixing 34-SFX cinema soundtrack & assembling MP4...');
  const report = await assembleProject(projectDir, { target: opts.target || 'all', force: opts.forceRender, log });
  const thumb = await makeThumbnail(projectDir);

  const summary = { finishedAt: new Date().toISOString(), videos: report, thumbnail: thumb };
  fs.writeFileSync(path.join(projectDir, 'output', 'run_report.json'), JSON.stringify(summary, null, 2));
  log('DONE! Outputs ready in ' + path.join(projectDir, 'output'));
  return summary;
}
