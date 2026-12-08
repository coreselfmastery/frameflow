#!/usr/bin/env python3
"""sample_frames.py — visual QA sampler (gaps 27-28: "no one looks at the render")

Opens the built video page headless, seeks to 25/50/75% of the timeline,
and screenshots 3 keyframes for multimodal critique. Also grabs the first
0.5s frame — the hook motion check (H1).

Requires: pip install playwright && playwright install chromium

Usage:
  python3 qa/sample_frames.py http://localhost:5173/index.html --total 60 --out qa/frames
  python3 qa/sample_frames.py URL --total 60 --aspect 9:16   # vertical (1080x1920)
  -> qa/frames/hook-500ms.png  25.png  50.png  75.png
Then inspect each against qa/critique_prompts.md BEFORE final render.
"""
import argparse
import os
import sys

SIZES = {"16:9": (1920, 1080), "9:16": (1080, 1920), "1:1": (1080, 1080)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url", help="the built video page (Codemotion preview URL or file://)")
    ap.add_argument("--total", type=float, default=60, help="total duration in seconds")
    ap.add_argument("--out", default="qa/frames", help="output dir")
    ap.add_argument("--aspect", default="16:9", choices=list(SIZES),
                    help="video aspect from storyboard meta.aspect (9:16 for vertical)")
    ap.add_argument("--size", default=None, help="explicit WxH, overrides --aspect")
    ap.add_argument("--seek-param", default="t", dest="seek_param",
                    help="URL param your page uses to seek (default ?t=12.3)")
    args = ap.parse_args()

    from playwright.sync_api import sync_playwright

    os.makedirs(args.out, exist_ok=True)
    if args.size:
        w, h = map(int, args.size.lower().split("x"))
    else:
        w, h = SIZES[args.aspect]
    marks = {"hook-500ms": 0.5, "25": args.total * 0.25, "50": args.total * 0.50, "75": args.total * 0.75}

    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--force-device-scale-factor=1"])
        page = browser.new_page(viewport={"width": w, "height": h})
        base = args.url.split("?")[0]
        for name, t in marks.items():
            url = f"{base}?{args.seek_param}={t:.2f}"
            page.goto(url, wait_until="networkidle" if url.startswith("http") else "load")
            page.wait_for_timeout(1200)  # let animations settle at this t
            out = os.path.join(args.out, f"{name}.png")
            page.screenshot(path=out)
            print(f"[sample_frames] {out}  (t={t:.1f}s)")
        browser.close()

    print(f"""
Next (AGENTS.md §10):
1. Inspect each PNG against qa/critique_prompts.md
2. Any overlap / flat / empty / off-margin issue -> REWRITE the scene, re-sample.
3. Only when all 4 frames are clean does pipeline stage 5 (final render) run.
""")


if __name__ == "__main__":
    main()
