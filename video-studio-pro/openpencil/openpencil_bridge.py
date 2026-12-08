#!/usr/bin/env python3
"""openpencil_bridge.py — LOCAL design pipeline via OpenPencil CLI (gaps 19-22).

No Figma cloud API. No internet. No cost. OpenPencil reads .fig files directly
and its CLI works with no app running. This wrapper:

  tree <file.fig>              list the layer tree (id, type, name, depth)
  frames <file.fig>            list top-level frames (the scene-candidates)
  export <file.fig> [frame...]  export frames/layers as SVG (default) or PNG
                                into assets/exports/
  design2theme <file.fig>     extract design tokens -> themes/from_design.json
                                (auto-wired into the video theme)
  lint <file.fig>             run OpenPencil's design lint (naming/a11y/layout)
  query <file.fig> <xpath>    XPath search for layers by name/type
  eval <file.fig> <js-file>   run Figma-Plugin-API JS against the document
                                (batch edits: recolor, resize, restyle)
  check                       verify the openpencil CLI is installed

Requires: npm i -g @open-pencil/cli   (free, offline)
"""
import json
import os
import re
import shutil
import subprocess
import sys

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPORT_DIR = os.path.join(KIT, "assets", "exports")
THEME_OUT = os.path.join(KIT, "themes", "from_design.json")


def die(msg, code=2):
    print(f"[openpencil_bridge] {msg}", file=sys.stderr)
    sys.exit(code)


def cli(*args, binary=None):
    """Run the openpencil CLI, return stdout."""
    binary = binary or shutil.which("openpencil")
    if not binary:
        die("openpencil CLI not found. Install it (free, offline):\n"
            "  npm install -g @open-pencil/cli\n"
            "  (or: bun add -g @open-pencil/cli)", 127)
    try:
        p = subprocess.run([binary, *args], capture_output=True, text=True, timeout=120)
    except subprocess.TimeoutExpired:
        die("openpencil CLI timed out (120s). The .fig may be huge — export fewer nodes.", 124)
    if p.returncode != 0:
        die(f"openpencil {' '.join(args)} failed:\n{p.stderr.strip() or p.stdout.strip()}", p.returncode)
    return p.stdout


def parse_json_sloppy(text):
    """CLI may print logs around JSON; find the biggest JSON object/array."""
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        for m in re.finditer(r"[\[{]", text):
            for end in (text.rfind("}"), text.rfind("]")):
                frag = text[m.start():end + 1]
                try:
                    return json.loads(frag)
                except json.JSONDecodeError:
                    continue
    return None


def cmd_tree(path):
    out = cli("tree", path)
    print(out)
    return out


def cmd_frames(path):
    """Top-level frames — the natural scene candidates."""
    data = parse_json_sloppy(cli("node", path)) or {}
    frames = []

    def walk(node, depth=0):
        if not isinstance(node, dict):
            return
        t = node.get("type", "")
        if depth == 1 and t in ("FRAME", "CANVAS", "COMPONENT", "GROUP", "INSTANCE"):
            frames.append({"id": node.get("id"), "name": node.get("name"), "type": t})
        for ch in node.get("children", []) or []:
            walk(ch, depth + 1)

    walk(data.get("document", data))
    if not frames:  # fallback: parse the tree text output
        for line in cli("tree", path).splitlines():
            m = re.match(r"\s*[└├─\s]*\s*(\d+:\d+)?\s*([A-Z]+)\s+['\"]?([^'\"]+)['\"]?", line)
            if m and m.group(2) in ("FRAME", "CANVAS", "COMPONENT"):
                frames.append({"id": m.group(1), "name": m.group(3), "type": m.group(2)})
    print(json.dumps(frames, indent=2))
    return frames


def cmd_export(path, nodes=(), fmt="svg", scale=2):
    """Export frames/layers as SVG (vectors, animate via svg2scene.js) or PNG."""
    os.makedirs(EXPORT_DIR, exist_ok=True)
    args = ["export", path, "--format", fmt, "--out", EXPORT_DIR]
    if fmt == "png":
        args += ["--scale", str(scale)]
    if nodes:
        args += ["--nodes", ",".join(nodes)]
    out = cli(*args)
    print(out)
    print(f"\n[bridge] exports written to {EXPORT_DIR}")
    print("[bridge] next: animate them with openpencil/svg2scene.js")
    return out


HEX = re.compile(r"#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b")


def cmd_design2theme(path):
    """Design tokens from the .fig -> a video theme the whole pipeline adopts.
    Uses `openpencil tokens`/`variables` + `analyze`; robust to output shape."""
    raw = {}
    for cmdname in ("tokens", "variables", "analyze"):
        try:
            raw[cmdname] = parse_json_sloppy(cli(cmdname, path)) or {}
        except SystemExit:
            pass  # command missing in this CLI version: skip it

    colors = {}

    def harvest(node):
        if isinstance(node, dict):
            for k, v in node.items():
                if isinstance(v, str) and HEX.fullmatch(v.strip()):
                    colors[k] = v.strip()
                else:
                    harvest(v)
        elif isinstance(node, list):
            for v in node:
                harvest(v)

    harvest(raw)
    if not colors:
        die("No color tokens found in the design file. Ensure the .fig has variables/styles defined (OpenPencil: 'Variables are design tokens').")

    def pick(prefix, default):
        cands = [v for k, v in colors.items() if prefix.lower() in k.lower()]
        return cands[0] if cands else default

    accent = pick("primary", "#4f8cff")
    accent2 = pick("secondary", "#ff4f8c")
    bg = pick("bg background", "#05070d")
    primary = pick("text foreground fg", "#e8eefc")

    theme = {
        "from_design": {
            "source": os.path.basename(path),
            "bg": bg, "bgAlt": bg, "primary": primary, "accent": accent, "accent2": accent2,
            "font": {"display": "from design tokens", "body": "from design tokens"},
            "particle": "embers", "stage": "DarkGridStage",
            "motion": {"spring": "cubic-bezier(.34,1.56,.64,1)", "speed_scale": 1.0, "stagger_ms": 55},
            "transitions": ["whipPan", "cinematicFade", "zoomBlurPush", "maskWipe"],
            "grade": {"vignette": 0.35, "grain": 0.06, "temp": "from design"},
            "all_colors": colors,
        }
    }
    os.makedirs(os.path.dirname(THEME_OUT), exist_ok=True)
    with open(THEME_OUT, "w") as f:
        json.dump(theme, f, indent=2)
    print(json.dumps(theme["from_design"], indent=2))
    print(f"\n[bridge] theme written: {THEME_OUT}")
    print("[bridge] storyboard meta.theme = 'from_design' now auto-adopts the design's colors")
    return theme


def cmd_eval(path, jsfile):
    """Run Figma-Plugin-API JS against the document — batch transformations."""
    if not os.path.isfile(jsfile):
        die(f"eval script not found: {jsfile}")
    out = cli("eval", path, "--script", jsfile)
    print(out)
    return out


def main():
    args = sys.argv[1:]
    if not args or args[0] in ("-h", "--help", "help"):
        print(__doc__)
        return
    cmd, path = args[0], args[1] if len(args) > 1 else None
    if cmd == "check":
        binary = shutil.which("openpencil")
        print(f"[bridge] openpencil: {binary or 'NOT INSTALLED'}")
        print(binary and "ready — fully local, zero internet" or "install: npm i -g @open-pencil/cli")
        return
    if not path or not os.path.isfile(path):
        die(f"need an existing file path (.fig/.pen/.sketch): {path}")
    rest = args[2:]
    if cmd == "tree":        cmd_tree(path)
    elif cmd == "frames":    cmd_frames(path)
    elif cmd == "export":    cmd_export(path, rest, fmt="svg")
    elif cmd == "export-png": cmd_export(path, rest, fmt="png")
    elif cmd == "design2theme": cmd_design2theme(path)
    elif cmd == "lint":      print(cli("lint", path))
    elif cmd == "query":     print(cli("query", path, *rest))
    elif cmd == "eval":      cmd_eval(path, rest[0] if rest else "")
    else: die(f"unknown command '{cmd}' — see --help")


if __name__ == "__main__":
    main()
