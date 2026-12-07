// Verify a stock project still compiles with the new engine (backward compat check)
import fs from 'fs';
import { buildProjectScenes } from '../engine/build_scenes.mjs';

const proj = process.argv[2] || 'demo_fast';
buildProjectScenes('projects/' + proj);
const man = JSON.parse(fs.readFileSync(`projects/${proj}/scenes/scenes_manifest.json`, 'utf8'));
for (const key of Object.keys(man.scenes)) {
  const n = fs.readdirSync(`projects/${proj}/scenes/${key}`).filter(f => f.endsWith('.html')).length;
  console.log(`${proj} [${key}] scenes built OK:`, n);
}
