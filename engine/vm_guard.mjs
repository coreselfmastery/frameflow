// engine/vm_guard.mjs — FrameFlow v3.2 SANDBOX-ONLY EXECUTION GUARD
//
// THE #1 RULE OF FRAMEFLOW:
//   Production NEVER renders in an agent's own sandbox. Videos are made INSIDE
//   the InstaBox sandbox VM, or they are not made at all.
//
// Why this exists: agents kept "helpfully" running the render pipeline in their
// own local box — wrong Chromium, wrong fonts, stale engine checkout, missing
// Kokoro weights — and shipping flat, 3D-less, wrong-voiced videos as a result.
// The InstaBox VM is the source of truth: pinned Chromium + SwiftShader WebGL,
// the Kokoro-82M cache, the 65-SFX/10-BGM banks, /data persistence. Every
// agent driving FrameFlow through the InstaBox exec API gets THE SAME machine.
//
// Detection signatures (InstaBox VM):
//   /data/frameflow/engine/new_episode.mjs exists (the VM checkout), or
//   ~/MACHINE.md exists (the InstaBox per-machine brief).
//
// Override — engine development only, never for delivered videos:
//   --local-ok flag (CLI) or FRAMEFLOW_ALLOW_LOCAL=1 env.
import fs from 'fs';
import os from 'os';
import path from 'path';

export function detectHost() {
  if (fs.existsSync('/data/frameflow/engine/new_episode.mjs') ||
      fs.existsSync(path.join(os.homedir(), 'MACHINE.md'))) return 'instabox';
  if (process.env.CODESPACES === 'true' || process.env.GITHUB_ACTIONS === 'true') return 'ci';
  return 'agent-local';
}

export function sandboxGuard(context, opts = {}) {
  const log = opts.log || (() => {});
  const host = detectHost();
  if (host === 'instabox' || host === 'ci') {
    log(`[sandbox-guard] host=${host} — production environment verified`);
    return host;
  }
  if (opts.allowLocal || process.env.FRAMEFLOW_ALLOW_LOCAL === '1') {
    log(`[sandbox-guard] OVERRIDE: ${context} running OUTSIDE the InstaBox VM (host=${host}). Dev preview only — NOT a deliverable.`);
    return 'local-dev';
  }
  throw new Error([
    'FRAMEFLOW SANDBOX RULE — production must run INSIDE the InstaBox sandbox.',
    `Blocked: ${context} (host detected as "${host}").`,
    '',
    "An agent's own sandbox must NEVER render FrameFlow videos. Run it in the",
    'InstaBox VM through the exec API wrapper instead:',
    "  ./scripts/ibx.example.sh 'cd /data/frameflow && node bin/frameflow.mjs render <project>'",
    "  ./scripts/ibx.example.sh 'cd /data/frameflow && nohup node engine/batch_produce.mjs --all > /data/batch.log 2>&1 &'",
    '',
    '(Engine development only — override with --local-ok or FRAMEFLOW_ALLOW_LOCAL=1.)',
  ].join('\n'));
}

export function isInstaBox() { return detectHost() === 'instabox'; }
