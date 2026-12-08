#!/usr/bin/env bash
# install.sh — one-time setup inside InstaBox (or any Linux/macOS sandbox)
# Everything is free and local. InstaBox already ships: full desktop,
# Chromium, Node, Python. Verify + fill the gaps:
set -u
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOME_DIR="${HOME:?}"
ok() { printf "  \033[32m✔\033[0m %s\n" "$*"; }
miss() { printf "  \033[33m✖\033[0m %s\n" "$*"; }

echo "== video-studio-pro install =="

# 1. System deps
for cmd in node python3 ffmpeg; do
  command -v "$cmd" >/dev/null && ok "$cmd" || miss "$cmd missing — install before first run"
done
python3 -c "import PIL" 2>/dev/null && ok "pillow" || { pip install pillow >/dev/null 2>&1 && ok "pillow (installed)" || miss "pip install pillow"; }
python3 -c "import playwright" 2>/dev/null && ok "playwright" || { pip install playwright >/dev/null 2>&1 && ok "playwright (installed)" || miss "pip install playwright && playwright install chromium"; }

# 2. OpenPencil CLI (local design layer — free, offline)
if command -v openpencil >/dev/null; then
  ok "openpencil CLI"
else
  npm install -g @open-pencil/cli >/dev/null 2>&1 && ok "openpencil CLI (installed)" || miss "npm i -g @open-pencil/cli (needs network once)"
fi

# 3. Ship AGENTS.md to the home dir — InstaBox auto-reads it there
if [ "$KIT/AGENTS.md" != "$HOME_DIR/AGENTS.md" ]; then
  cp "$KIT/AGENTS.md" "$HOME_DIR/AGENTS.md"
  ok "AGENTS.md -> ~/AGENTS.md (InstaBox auto-reads)"
fi
chmod +x "$KIT/pipeline/run_pipeline.sh" "$KIT/plugins/sfx_bank.sh" 2>/dev/null || true

# 4. Sanity checks
node --check "$KIT/transitions/transitions.js" 2>/dev/null && ok "transitions.js syntax"
node --check "$KIT/recipes/particles.js" 2>/dev/null && ok "particles.js syntax"
node --check "$KIT/recipes/data_viz.js" 2>/dev/null && ok "data_viz.js syntax"
node --check "$KIT/recipes/kinetic_type.js" 2>/dev/null && ok "kinetic_type.js syntax"
node --check "$KIT/recipes/threejs_stages.js" 2>/dev/null && ok "threejs_stages.js syntax"
node --check "$KIT/openpencil/svg2scene.js" 2>/dev/null && ok "svg2scene.js syntax"
python3 -m py_compile "$KIT/qa/motion_audit.py" "$KIT/qa/sample_frames.py" "$KIT/openpencil/openpencil_bridge.py" "$KIT/plugins/thumbnail_forge.py" && ok "python tools compile"
python3 "$KIT/qa/motion_audit.py" "$KIT/storyboard/sample_storyboard.json" >/dev/null && ok "sample storyboard passes audit" || miss "sample storyboard should pass — check output"

# 5. Wiring check — every registered plugin entry must exist on disk
python3 - "$KIT/plugins/registry.json" "$KIT" <<'EOF' && ok "plugin registry wiring" || miss "registry entries missing"
import json, os, sys
reg = json.load(open(sys.argv[1]))
missing = [p["id"] for p in reg["plugins"] if not os.path.exists(os.path.join(sys.argv[2], p["entry"]))]
sys.exit(1 if missing else 0)
EOF

mkdir -p assets/designs assets/sfx assets/audio assets/exports output qa/frames 2>/dev/null || true

echo
echo "Kit ready: $KIT"
echo "Next: drop a .fig into assets/designs/ (optional), then read README.md"
