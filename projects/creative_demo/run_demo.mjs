// projects/creative_demo/run_demo.mjs — driver for the creative_demo pipeline run
// Repo-relative: run from anywhere with `node projects/creative_demo/run_demo.mjs`.
// Seeds scripts.json from creative_demo_scripts.json (regenerate with make_demo.py).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { runProjectPipeline } from '../../engine/new_episode.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.join(HERE, 'scripts.json');
if (!fs.existsSync(scripts)) {
  fs.copyFileSync(path.join(HERE, 'creative_demo_scripts.json'), scripts);
  console.log('seeded scripts.json from creative_demo_scripts.json');
}
const log = s => console.log(s);
try {
  const s = await runProjectPipeline(HERE, {
    skipStock: true,   // current runtime renders its own 3D stages; stock fetch unused
    localTts: true,    // force local Kokoro (no Gemini key on this box)
    log,
  });
  console.log('PIPELINE_DONE ' + JSON.stringify(s));
  process.exit(0);
} catch (e) {
  console.error('PIPELINE_FAIL ' + (e && e.stack || e));
  process.exit(1);
}
