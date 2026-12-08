#!/usr/bin/env python3
"""record.py — stage 5a: headless Playwright recording of the motion page.
Real-time capture at 1080x1920; measures the lead (context creation → timeline
start) so the audio mix can align to the exact visual clock."""
import json
import os
import time

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "build", "timeline.json")))
TOTAL = TL["total"]

VIDDIR = os.path.join(HERE, "build", "video")
os.makedirs(VIDDIR, exist_ok=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--force-device-scale-factor=1", "--disable-dev-shm-usage"])
    ctx = browser.new_context(
        viewport={"width": 1080, "height": 1920},
        record_video_dir=VIDDIR,
        record_video_size={"width": 1080, "height": 1920},
    )
    t_create = time.time()
    page = ctx.new_page()
    page.goto("http://127.0.0.1:8111/demo/2min_vertical/page/index.html", wait_until="load")
    page.wait_for_timeout(900)
    t_start = time.time()
    page.evaluate("window.__start()")
    lead = round(t_start - t_create + 0.06, 3)
    page.wait_for_timeout((TOTAL + 3) * 1000)
    ctx.close()
    browser.close()
    # find the recorded webm
    vid = max((os.path.join(VIDDIR, f) for f in os.listdir(VIDDIR)), key=os.path.getmtime)
    dst = os.path.join(HERE, "build", "raw.webm")
    os.replace(vid, dst)

json.dump({"lead": lead, "total": TOTAL}, open(os.path.join(HERE, "build", "lead.json"), "w"))
print(f"recorded: build/raw.webm  lead={lead}s  total={TOTAL}s")
