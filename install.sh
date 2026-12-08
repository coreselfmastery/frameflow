#!/usr/bin/env bash
# FrameFlow — Linux-only one-command installer
set -euo pipefail

if [ "$(uname -s)" != "Linux" ]; then
  echo "FrameFlow is built for Linux systems only."
  exit 1
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

echo "==> Installing system dependencies (requires sudo for apt/dnf/pacman if missing)..."
if command -v apt-get >/dev/null 2>&1; then
  SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"
  $SUDO apt-get update -qq
  $SUDO apt-get install -y -qq ffmpeg fontconfig python3 python3-pip espeak-ng chromium curl || \
  $SUDO apt-get install -y -qq ffmpeg fontconfig python3 python3-pip espeak-ng chromium-browser curl || true
fi

echo "==> Installing Python audio/imaging libraries (numpy, scipy, pillow)..."
python3 -c "import numpy, scipy, PIL" 2>/dev/null || \
  pip3 install --user --break-system-packages numpy scipy pillow || \
  pip3 install --user numpy scipy pillow

echo "==> Installing LOCAL Kokoro TTS (Kokoro-82M on torch CPU — the one and only narrator)..."
if ! python3 -c "import torch" 2>/dev/null; then
  pip3 install --user --break-system-packages torch==2.7.1 torchaudio==2.7.1 --index-url https://download.pytorch.org/whl/cpu || \
    pip3 install --user torch==2.7.1 torchaudio==2.7.1 --index-url https://download.pytorch.org/whl/cpu
fi
python3 -c "import kokoro, soundfile" 2>/dev/null || \
  pip3 install --user --break-system-packages kokoro soundfile || \
  pip3 install --user kokoro soundfile
# py3.13 boxes (e.g. InstaBox Ubuntu 24+): pin the pure-python spacy chain BEFORE
# kokoro, or pip resolves spacy 4.0.0.dev3 sdist (unbuildable) via
# spacy-curated-transformers 2.x. Order matters:
if ! python3 -c "import spacy" 2>/dev/null; then
  python3 -c "import sys; exit(0 if sys.version_info >= (3,13) else 1)" && \
    { pip3 install --user --break-system-packages "spacy==3.8.7" "spacy-curated-transformers==0.3.1" "curated-transformers==0.1.1" click || \
      pip3 install --user "spacy==3.8.7" "spacy-curated-transformers==0.3.1" "curated-transformers==0.1.1" click; }
fi
python3 -c "import spacy; spacy.load('en_core_web_sm')" 2>/dev/null || \
  pip3 install --user --break-system-packages "en-core-web-sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl" || \
  python3 -m spacy download en_core_web_sm || true
python3 -c "import kokoro, soundfile" 2>/dev/null || \
  { pip3 install --user --break-system-packages kokoro soundfile || pip3 install --user kokoro soundfile; }
echo "    (Kokoro-82M weights ~330MB download from HuggingFace on first synthesis — cached after)"

echo "==> Installing Node dependencies (@google/genai, express, playwright-core, gsap)..."
npm install --no-audit --no-fund

echo "==> Installing local fonts..."
mkdir -p ~/.local/share/fonts
cp -f "$ROOT"/assets/fonts/*.ttf ~/.local/share/fonts/
fc-cache -f ~/.local/share/fonts >/dev/null 2>&1 || true

echo "==> Synthesizing 65 SFX clips & 10 BGM loops (with BPM sidecars)..."
python3 "$ROOT/engine/audio_synth.py"
python3 "$ROOT/engine/audio_v5_pack.py"

echo "==> Linking 'frameflow' CLI command & desktop launcher..."
chmod +x "$ROOT/bin/frameflow.mjs"
mkdir -p ~/.local/bin ~/.local/share/applications
ln -sf "$ROOT/bin/frameflow.mjs" ~/.local/bin/frameflow

cat > ~/.local/share/applications/frameflow.desktop <<EOF
[Desktop Entry]
Name=FrameFlow Video Studio
Comment=Fast-paced AI Motion Video Editor for Linux
Exec=$HOME/.local/bin/frameflow gui
Terminal=false
Type=Application
Categories=AudioVideo;Video;
EOF

echo ""
echo "FrameFlow installed successfully!"
echo "Make sure ~/.local/bin is in your PATH, then launch with:"
echo "  frameflow gui"
