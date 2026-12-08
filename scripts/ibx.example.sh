#!/bin/bash
# scripts/ibx.example.sh — FrameFlow's InstaBox exec wrapper (v3.2).
#
# THE SANDBOX RULE: FrameFlow production runs INSIDE the InstaBox sandbox VM —
# never in the agent's own box. Any AI agent drives the VM through this one
# wrapper. engine/vm_guard.mjs enforces it: `frameflow render` / batch /
# agent pipelines HARD-FAIL outside the InstaBox VM.
#
# Setup (one time):
#   export IBX_API_KEY=<your instabox api key>
#   export IBX_MACHINE=<your machine id>       # e.g. m_xxxxxxxx
#   chmod +x scripts/ibx.example.sh
#
# Usage:
#   ./scripts/ibx.example.sh 'command' [timeout_seconds]
# Long jobs (exec calls cap at 600s) run detached + poll:
#   ./scripts/ibx.example.sh 'cd /data/frameflow && nohup node engine/batch_produce.mjs --all --prune-build > /data/batch.log 2>&1 & echo started'
#   ./scripts/ibx.example.sh 'tail -20 /data/batch.log'
set -euo pipefail

IBK="${IBX_API_KEY:?Set IBX_API_KEY (InstaBox API key) first}"
M="${IBX_MACHINE:?Set IBX_MACHINE (InstaBox machine id) first}"
CMD="${1:?Usage: ibx.example.sh '<command>' [timeout_seconds]}"
TMO="${2:-120}"

PAYLOAD=$(python3 - "$CMD" "$TMO" <<'PY'
import json, sys
cmd, tmo = sys.argv[1], int(sys.argv[2])
print(json.dumps({"cmd": cmd, "timeoutSeconds": tmo, "cwd": "/data/home"}))
PY
)

RESP=$(curl -s --max-time $((TMO+30)) -X POST "https://api.instabox.sh/v1/machines/$M/exec" \
  -H "X-API-Key: $IBK" -H "Content-Type: application/json" -d "$PAYLOAD")

echo "$RESP" | python3 -c '
import json, sys
try:
    d = json.load(sys.stdin)
except Exception as e:
    print("RAW-RESPONSE-PARSE-ERROR", e); sys.exit(0)
if "error" in d:
    print("API-ERROR:", json.dumps(d["error"]))
else:
    print("---- exit code:", d.get("exitCode"), "timedOut:", d.get("timedOut"))
    if d.get("stdout"): print("---- stdout ----"); print(d["stdout"][:100000])
    if d.get("stderr"): print("---- stderr ----"); print(d["stderr"][:20000])
'
