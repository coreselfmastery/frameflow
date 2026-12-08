#!/usr/bin/env python3
"""thumbnail_forge.py — high-CTR thumbnail generator (gap #29)

Three proven CTR patterns, rendered locally from the video's own final frame
(never from scratch — real frames beat fake ones):
  three_word_hook  — huge 3-word hook + the best frame as background
  story_object     — the single story object, oversized, with glow
  contrast_arrow   — before/after split with an animated-feel arrow

Output: 1280x720 PNG (YouTube) — 1080x1920 for shorts (pass --shorts).

Usage:
  python3 plugins/thumbnail_forge.py qa/frames/75.png --pattern three_word_hook \
      --text "IT LIED" --accent '#4f8cff' --out assets/thumbnail.png
"""
import argparse
import os


def build():
    ap = argparse.ArgumentParser()
    ap.add_argument("source", help="a real rendered frame (qa/frames/75.png)")
    ap.add_argument("--pattern", default="three_word_hook",
                    choices=["three_word_hook", "story_object", "contrast_arrow"])
    ap.add_argument("--text", required=True, help="≤3 words, big and loud")
    ap.add_argument("--second", help="before-frame for contrast_arrow")
    ap.add_argument("--accent", default="#4f8cff")
    ap.add_argument("--out", default="assets/thumbnail.png")
    ap.add_argument("--shorts", action="store_true", help="1080x1920 output")
    args = ap.parse_args()

    try:
        from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
    except ImportError:
        print("pip install pillow  (local, free)")
        raise SystemExit(2)

    W, H = (1080, 1920) if args.shorts else (1280, 720)
    src = Image.open(args.source).convert("RGB").resize((W, H))
    img = ImageEnhance.Contrast(src).enhance(1.6)
    img = ImageEnhance.Color(img).enhance(1.3)
    d = ImageDraw.Draw(img)

    font = None
    for p in ("/usr/share/fonts/truetype/chinese/NotoSansSC-Bold.ttf",
              "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
              "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
        if os.path.exists(p):
            font = ImageFont.truetype(p, H // (4 if len(args.text) <= 8 else 5))
            break
    if font is None:
        raise SystemExit("no bold font found — install noto-fonts or dejavu")

    words = args.text.upper().split()
    accent = tuple(int(args.accent.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4))

    if args.pattern == "three_word_hook":
        y = H * 0.62
        for w in words[:3]:
            tw = d.textbbox((0, 0), w, font=font)[2]
            d.rectangle([W / 2 - tw / 2 - 18, y - 14, W / 2 + tw / 2 + 18, y + H // 6], fill=(8, 10, 16))
            d.text((W / 2 - tw / 2, y - 6), w, fill=accent, font=font)
            y += H // 5.4
    elif args.pattern == "story_object":
        # punch a radial spotlight on the object (assumed center-right)
        spot = Image.new("L", (W, H), 0)
        ImageDraw.Draw(spot).ellipse([W * 0.45, H * 0.2, W * 0.95, H * 0.9], fill=255)
        dark = ImageEnhance.Brightness(img).enhance(0.35)
        img = Image.composite(img, dark, spot.filter(ImageFilter.GaussianBlur(80)))
        d = ImageDraw.Draw(img)
        d.rectangle([W * 0.05, H * 0.70, W * 0.98, H * 0.93], fill=(8, 10, 16))
        d.text((W * 0.08, H * 0.72), args.text.upper(), fill=accent, font=font)
    else:  # contrast_arrow
        if not args.second:
            print("contrast_arrow needs --second (the 'before' frame)")
            raise SystemExit(2)
        before = Image.open(args.second).convert("RGB").resize((W // 2, H))
        before = ImageEnhance.Brightness(before).enhance(0.75)
        img.paste(before, (0, 0))
        d = ImageDraw.Draw(img)
        d.line([(W * 0.47, H * 0.5), (W * 0.53, H * 0.5)], fill=accent, width=14)
        d.polygon([(W * 0.53, H * 0.5 - 26), (W * 0.53, H * 0.5 + 26), (W * 0.60, H * 0.5)], fill=accent)
        d.rectangle([W * 0.55, H * 0.40, W * 0.99, H * 0.60], fill=(8, 10, 16))
        d.text((W * 0.57, H * 0.44), args.text.upper(), fill=accent, font=font)

    # channel-grade final pass: vignette + grain — thumbnails compete hard
    vg = Image.new("L", (W, H), 0)
    ImageDraw.Draw(vg).ellipse([-W * 0.2, -H * 0.2, W * 1.2, H * 1.2], fill=255)
    vg = vg.filter(ImageFilter.GaussianBlur(120))
    img = Image.composite(img, ImageEnhance.Brightness(img).enhance(0.55), vg)

    os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
    img.save(args.out, "PNG")
    print(f"[thumbnail_forge] {args.out} ({W}x{H}, pattern={args.pattern})")
    print("[thumbnail_forge] CTR check: readable at 168px wide? one idea? face/oddity present?")


if __name__ == "__main__":
    build()
