#!/usr/bin/env python3
"""Builds scripts.json for the FrameFlow v2 demo project 'creative_demo'.
Niche: SPACE SCIENCE (NOT finance) — proves the engine does any topic, beyond templates.
Mix: 5 bespoke 'custom' code beats + 6 declarative components/camera beats."""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
C = HERE  # this script lives in projects/creative_demo/

def b(id, chapter, text, builder, bg, params):
    return {"id": id, "chapter": chapter, "text": text, "builder": builder,
            "bgStyle": bg, "params": params}

beats = []

# 1 HOOK — bespoke custom code: fly-through tunnel + word slam
code1 = (
"FF.mountHTML('<div style=\"position:absolute;inset:0;display:flex;flex-direction:column;"
"align-items:center;justify-content:center;gap:8px;pointer-events:none\">'"
"+ '<div class=\"kicker\" id=\"kk\" style=\"opacity:0;margin-bottom:14px\">SAGITTARIUS A* · 4.3M SUNS</div>'"
"+ '<div class=\"anton\" id=\"w1\" style=\"font-size:158px;color:var(--text);opacity:0\">NOTHING</div>'"
"+ '<div class=\"anton\" id=\"w2\" style=\"font-size:158px;color:var(--danger);opacity:0\">ESCAPES</div></div>');"
"const st = FF.stage3d({ components: ["
"{ name: 'depth_tunnel', params: { rings: 11, speed: 3.6 } },"
"{ name: 'particle_storm', params: { count: 700, spread: 13 } }"
"], camera: { move: 'flythrough', from: 7.6, to: -1.3 } });"
"const tl = FF.timeline();"
"tl.fromTo('#kk', {opacity:0, y:14}, {opacity:1, y:0, duration:0.3, ease:'power2.out'}, 0.05);"
"tl.fromTo('#w1', {opacity:0, scale:1.65, y:18}, {opacity:1, scale:1, y:0, duration:0.4, ease:'power4.out'}, 0.16);"
"tl.fromTo('#w2', {opacity:0, scale:1.65, y:18}, {opacity:1, scale:1, y:0, duration:0.4, ease:'power4.out'}, 0.34);"
"FF.camImpact(tl, 0.16, 1.25);"
"FF.mark(0.16, 'impact'); FF.mark(0.55, 'whoosh_fast');"
"FF.finish();"
)
beats.append(b("b01", "HOOK",
    "At the edge of a black hole, nothing escapes. Not even light.",
    "custom", "waveform", {"code": code1}))

# 2 HOOK — declarative: orbit rings around the horizon
beats.append(b("b02", "HOOK",
    "The point of no return is called the event horizon.",
    "hero_3d", "blueprint", {
        "kicker": "THE POINT OF NO RETURN",
        "lines": [
            {"text": "EVENT", "size": 128, "color": "var(--text)"},
            {"text": "HORIZON", "size": 148, "color": "var(--accent)"}
        ],
        "components": [
            {"name": "orbit_rings", "params": {"rings": 3}},
            {"name": "particle_storm", "params": {"count": 500, "spin": 0.22}}
        ],
        "camera": {"move": "orbit", "radius": 5.2, "speed": 0.6, "height": 0.7}
    }))

# 3 MECHANISM — custom: shards pulled in, no way back
code3 = (
"FF.mountHTML('<div style=\"position:absolute;inset:0;display:flex;flex-direction:column;"
"align-items:center;justify-content:center;gap:10px;pointer-events:none\">'"
"+ '<div class=\"kicker\" id=\"kk\" style=\"opacity:0\">PAST THE HORIZON</div>'"
"+ '<div class=\"anton\" id=\"w1\" style=\"font-size:150px;color:var(--text);opacity:0\">NO WAY</div>'"
"+ '<div class=\"anton\" id=\"w2\" style=\"font-size:150px;color:var(--danger);opacity:0\">BACK</div></div>');"
"const st = FF.stage3d({ components: ["
"{ name: 'floating_shards', params: { count: 16, stretch: 1.6 } },"
"{ name: 'spotlight_cone', params: {} }"
"], camera: { move: 'dolly_in_dramatic', distance: [7.4, 4.1] } });"
"const tl = FF.timeline();"
"tl.fromTo('#kk', {opacity:0, y:14}, {opacity:1, y:0, duration:0.3, ease:'power2.out'}, 0.05);"
"tl.fromTo('#w1', {opacity:0, scale:1.6, y:18}, {opacity:1, scale:1, y:0, duration:0.38, ease:'power4.out'}, 0.18);"
"tl.fromTo('#w2', {opacity:0, scale:1.6, y:18}, {opacity:1, scale:1, y:0, duration:0.38, ease:'power4.out'}, 0.36);"
"FF.camImpact(tl, 0.18, 1.2);"
"FF.mark(0.18, 'impact'); FF.mark(0.9, 'dread');"
"FF.finish();"
)
beats.append(b("b03", "MECHANISM",
    "Anything that crosses it can never climb back out.",
    "custom", "spotlight", {"code": code3}))

# 4 MECHANISM — declarative: photon ring
beats.append(b("b04", "MECHANISM",
    "Light itself bends into orbit around the monster.",
    "hero_3d", "radar", {
        "kicker": "THE PHOTON SPHERE",
        "lines": [
            {"text": "LIGHT", "size": 128, "color": "var(--accent-l, var(--accent))"},
            {"text": "BENDS", "size": 150, "color": "var(--text)"}
        ],
        "callout": "PHOTON SPHERE · 1.5 RADII",
        "calloutValue": "⌀",
        "components": [
            {"name": "orbit_rings", "params": {"rings": 2}},
            {"name": "spotlight_cone", "params": {}}
        ],
        "camera": {"move": "arc_sweep", "from": -0.85, "to": 0.85}
    }))

# 5 SCALE — statcount + globe + vertigo
beats.append(b("b05", "SCALE",
    "The light we see tonight left its home twenty seven thousand years ago.",
    "statcount", "prism", {
        "kicker": "THE SCALE OF THE FIELD",
        "to": 27000,
        "size": 150,
        "color": "var(--accent-l, var(--accent))",
        "label": "LIGHT-YEARS AWAY",
        "sub": "AND STILL ARRIVING",
        "components": [
            {"name": "globe_zoom", "params": {"arcs": 4, "spin": 0.5}},
            {"name": "particle_storm", "params": {"count": 800, "spread": 14}},
            {"name": "spotlight_cone", "params": {}}
        ],
        "camera": {"move": "vertigo", "fov": [44, 76]}
    }))

# 6 SCALE — custom: 4 million suns odometer
code6 = (
"FF.mountHTML('<div style=\"position:absolute;inset:0;display:flex;flex-direction:column;"
"align-items:center;justify-content:center;gap:12px;pointer-events:none\">'"
"+ '<div class=\"kicker\" id=\"kk\" style=\"opacity:0\">THE MASS IT GRIPS</div>'"
"+ '<div class=\"anton\" id=\"num\" style=\"font-size:200px;color:var(--accent)\">0</div>'"
"+ '<div class=\"mono\" id=\"sub\" style=\"font-size:30px;color:var(--muted);opacity:0;letter-spacing:0.28em\">MILLION SUNS OF GRAVITY</div></div>');"
"const st = FF.stage3d({ components: ["
"{ name: 'orbit_rings', params: { rings: 4 } },"
"{ name: 'particle_storm', params: { count: 650, spin: 0.3 } }"
"], camera: { move: 'overshoot', distance: 6.6 } });"
"const tl = FF.timeline(); const o = { v: 0 };"
"tl.fromTo('#kk', {opacity:0, y:12}, {opacity:1, y:0, duration:0.28, ease:'power2.out'}, 0.05);"
"tl.to(o, { v: 4, duration: 0.8, ease: 'power3.out', onUpdate: () => { FF.el('#num').textContent = Math.round(o.v); } }, 0.12);"
"tl.fromTo('#sub', {opacity:0, y:16}, {opacity:1, y:0, duration:0.3, ease:'power2.out'}, 0.72);"
"FF.camImpact(tl, 0.12, 1.3);"
"FF.mark(0.12, 'impact'); FF.mark(0.75, 'sparkle_accent');"
"FF.finish();"
)
beats.append(b("b06", "SCALE",
    "Its gravity grips the mass of four million suns.",
    "custom", "ledger", {"code": code6}))

# 7 PROOF — dossier: first photograph
beats.append(b("b07", "PROOF",
    "In twenty nineteen, we photographed its shadow for the first time.",
    "dossier_reveal", "spotlight", {
        "kicker": "EARTH'S TELESCOPE NETWORK",
        "docId": "EHT · 2019",
        "title": "FIRST LIGHT OF A SHADOW",
        "rows": [
            {"label": "DATE", "value": "APRIL 2019", "color": "var(--text)"},
            {"label": "TARGET", "value": "SGR A*", "color": "var(--accent)"},
            {"label": "ARRAY", "value": "8 DISHES", "color": "var(--text)"}
        ],
        "stamp": "FIRST IMAGE",
        "components": [
            {"name": "holo_panels", "params": {"panels": 3, "titles": ["EHT", "DATA", "VLBI"]}},
            {"name": "particle_storm", "params": {"count": 420, "spin": 0.1}},
            {"name": "spotlight_cone", "params": {}}
        ],
        "camera": {"move": "crane_down", "from": 2.2, "to": -0.8}
    }))

# 8 PROOF — GPS: hero + radar sweep
beats.append(b("b08", "PROOF",
    "The same math that bends light keeps your GPS honest.",
    "hero_3d", "radar", {
        "kicker": "WHY THIS MATTERS TO YOU",
        "lines": [
            {"text": "YOUR GPS", "size": 118, "color": "var(--text)"},
            {"text": "RUNS ON IT", "size": 148, "color": "var(--accent)"}
        ],
        "callout": "WITHOUT RELATIVITY, DRIFT ≈ 10 KM/DAY",
        "calloutValue": "±",
        "components": [
            {"name": "radar_sweep", "params": {}},
            {"name": "holo_panels", "params": {"panels": 2, "titles": ["GPS", "SIGMA"]}}
        ],
        "camera": {"move": "crane_up", "from": -1.0, "to": 2.2}
    }))

# 9 PAYOFF — custom: spaghettification
code9 = (
"FF.mountHTML('<div style=\"position:absolute;inset:0;display:flex;flex-direction:column;"
"align-items:center;justify-content:center;gap:8px;pointer-events:none\">'"
"+ '<div class=\"kicker\" id=\"kk\" style=\"opacity:0\">TIDAL FORCES</div>'"
"+ '<div class=\"anton\" id=\"w1\" style=\"font-size:118px;color:var(--text);opacity:0\">STRETCHED</div>'"
"+ '<div class=\"anton\" id=\"w2\" style=\"font-size:118px;color:var(--danger);opacity:0\">INTO NOODLES</div></div>');"
"const st = FF.stage3d({ components: ["
"{ name: 'floating_shards', params: { count: 18, stretch: 2.2 } },"
"{ name: 'depth_tunnel', params: { rings: 9, speed: 2.6 } }"
"], camera: { move: 'vertigo', fov: [44, 72] } });"
"const tl = FF.timeline();"
"tl.fromTo('#kk', {opacity:0, y:12}, {opacity:1, y:0, duration:0.26, ease:'power2.out'}, 0.05);"
"tl.fromTo('#w1', {opacity:0, y:-24, scaleY:1.5}, {opacity:1, y:0, scaleY:1, duration:0.4, ease:'power4.out'}, 0.16);"
"tl.fromTo('#w2', {opacity:0, scaleY:0.1}, {opacity:1, scaleY:0.55, duration:0.5, ease:'back.out(1.8)'}, 0.34);"
"FF.mark(0.16, 'impact'); FF.mark(0.4, 'sub_drop');"
"FF.finish();"
)
beats.append(b("b09", "PAYOFF",
    "Fall past the horizon, and gravity stretches you into noodles.",
    "custom", "waveform", {"code": code9}))

# 10 PAYOFF — custom: frozen forever
code10 = (
"FF.mountHTML('<div style=\"position:absolute;inset:0;display:flex;flex-direction:column;"
"align-items:center;justify-content:center;gap:10px;pointer-events:none\">'"
"+ '<div class=\"kicker\" id=\"kk\" style=\"opacity:0\">TO THE OUTSIDE VIEWER</div>'"
"+ '<div class=\"anton\" id=\"w1\" style=\"font-size:132px;color:var(--text);opacity:0\">FROZEN</div>'"
"+ '<div class=\"anton\" id=\"w2\" style=\"font-size:132px;color:var(--accent);opacity:0\">FOREVER</div></div>');"
"const st = FF.stage3d({ components: ["
"{ name: 'spotlight_cone', params: {} },"
"{ name: 'particle_storm', params: { count: 300, spin: 0.06 } }"
"], camera: { move: 'handheld', distance: 5.2 } });"
"const tl = FF.timeline();"
"tl.fromTo('#kk', {opacity:0, y:12}, {opacity:1, y:0, duration:0.3, ease:'power2.out'}, 0.06);"
"tl.fromTo('#w1', {opacity:0, scale:1.4}, {opacity:1, scale:1, duration:0.5, ease:'power2.out'}, 0.2);"
"tl.fromTo('#w2', {opacity:0, scale:1.4}, {opacity:1, scale:1, duration:0.5, ease:'power2.out'}, 0.5);"
"tl.to('#w2', {opacity:0.65, duration:0.4, ease:'sine.inOut'}, 1.4);"
"FF.mark(0.2, 'heartbeat'); FF.mark(1.1, 'dread');"
"FF.finish();"
)
beats.append(b("b10", "PAYOFF",
    "To outside eyes, you freeze at the edge forever.",
    "custom", "spotlight", {"code": code10}))

# 11 CTA — reelcta + spotlight
beats.append(b("b11", "CTA",
    "Follow for one more trip past the horizon.",
    "reelcta", "prism", {
        "pill": "ONE MORE TRIP?",
        "title": "PAST THE HORIZON",
        "rows": [
            "THE MATH OF THE MONSTER",
            "WHAT TIME DOES NEAR THE EDGE",
            "THE PHOTO THAT CHANGED PHYSICS"
        ],
        "cta": "FOLLOW FOR PART 2",
        "components": [
            {"name": "spotlight_cone", "params": {}},
            {"name": "particle_storm", "params": {"count": 400, "spin": 0.15}}
        ],
        "camera": {"move": "dolly_in_dramatic", "distance": [7.2, 4.3]}
    }))

scripts = {
    "episodeTitle": "HOW BLACK HOLES EAT LIGHT",
    "hookSubtitle": "THE EDGE WHERE PHYSICS GIVES UP",
    "format": "reel_30s",
    "orientation": "reel",
    "kineticCaptions": True,
    "channel": {
        "name": "DEEP FIELD",
        "handle": "@deepfield",
        "tagline": "SPACE, EXPLAINED IN 30 SECONDS",
        "themePreset": "electric_violet",
        "bgmStyle": "bgm_cyber_synthwave",
        "captionStyle": "popHighlight",
        "voice": "Charon"
    },
    "beats": beats,
}

import os
out = os.path.join(HERE, "creative_demo_scripts.json")
with open(out, "w") as f:
    json.dump(scripts, f, indent=2)
print("wrote", out, "beats:", len(beats),
      "custom:", sum(1 for b in beats if b["builder"] == "custom"))
