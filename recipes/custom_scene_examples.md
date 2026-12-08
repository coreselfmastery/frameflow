# Complete custom-scene beats (steal these whole, change the nouns)

Three full `builder:"custom"` beats exactly as they go into `scripts.json`. Each shows a
different technique: pure bespoke 3D+DOM, declarative composition, and a hybrid.

## Beat A — bespoke hook: "Nothing escapes" (science/space)

```json
{
  "id": "b01", "chapter": "HOOK",
  "text": "At the edge of a black hole, nothing escapes. Not even light.",
  "builder": "custom", "bgStyle": "waveform",
  "params": { "code": "FF.mountHTML('<div style=\"position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;pointer-events:none\">' + '<div class=\"kicker\" id=\"kk\" style=\"opacity:0;margin-bottom:14px\">EVENT HORIZON · 2.4 Msec</div>' + '<div class=\"anton\" id=\"w1\" style=\"font-size:158px;color:var(--text);opacity:0\">NOTHING</div>' + '<div class=\"anton\" id=\"w2\" style=\"font-size:158px;color:var(--danger);opacity:0\">ESCAPES</div></div>'); const st = FF.stage3d({ components: [ { name: 'depth_tunnel', params: { rings: 11, speed: 3.6 } }, { name: 'particle_storm', params: { count: 700, spread: 13 } } ], camera: { move: 'flythrough', from: 7.6, to: -1.3 } }); const tl = FF.timeline(); tl.fromTo('#kk', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.05); tl.fromTo('#w1', { opacity: 0, scale: 1.65 }, { opacity: 1, scale: 1, duration: 0.4, ease: 'power4.out' }, 0.16); tl.fromTo('#w2', { opacity: 0, scale: 1.65 }, { opacity: 1, scale: 1, duration: 0.4, ease: 'power4.out' }, 0.34); FF.camImpact(tl, 0.16, 1.25); FF.mark(0.16, 'impact'); FF.mark(0.55, 'whoosh_fast'); FF.finish();" }
}
```

## Beat B — declarative mechanism: "the debt spiral" (finance)

No code at all — the Scene Component Library + camera does the direction:

```json
{
  "id": "b04", "chapter": "MECHANISM",
  "text": "Your minimum payment barely touches the principal — the balance compounds in the dark.",
  "builder": "formula_breakdown", "bgStyle": "blueprint",
  "params": {
    "kicker": "THE COMPOUND SPIRAL",
    "title": "WHAT $40/MO ACTUALLY DOES",
    "formula": "BALANCE × (1 + APR/12)^N",
    "steps": [
      { "label": "Interest each month", "value": "+$41.65", "color": "var(--danger)" },
      { "label": "Principal paid", "value": "-$1.65", "color": "var(--success)" },
      { "label": "Years to zero", "value": "12.1", "color": "var(--accent)" }
    ],
    "components": [
      { "name": "coin_cascade", "params": { "count": 18 } },
      { "name": "particle_storm", "params": { "count": 500 } }
    ],
    "camera": { "move": "overshoot", "distance": 6.4 }
  }
}
```

## Beat C — hybrid stat: "27,000 light-years" (science)

Fixed `statcount` builder for the number, library stage + dolly-zoom behind it:

```json
{
  "id": "b06", "chapter": "SCALE",
  "text": "The light we see tonight left its home twenty-seven thousand years ago.",
  "builder": "statcount", "bgStyle": "prism",
  "params": {
    "kicker": "THE SCALE OF THE FIELD",
    "prefix": "", "to": 27000, "suffix": "",
    "label": "LIGHT-YEARS AWAY",
    "sub": "AND STILL ARRIVING",
    "components": [
      { "name": "globe_zoom", "params": { "arcs": 4, "spin": 0.5 } },
      { "name": "particle_storm", "params": { "count": 800, "spread": 14 } }
    ],
    "camera": { "move": "vertigo", "fov": [44, 76] }
  }
}
```

## Beat D — pure custom chart with own Three.js code (tech)

```json
{
  "id": "b05", "chapter": "PROOF",
  "text": "Every point of load time costs seven percent of conversions.",
  "builder": "custom", "bgStyle": "radar",
  "params": { "code": "FF.mountHTML('<div style=\"position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:150px 60px 420px;pointer-events:none\">' + '<div class=\"card\" id=\"pn\" style=\"padding:26px 30px;opacity:0;border-top:4px solid var(--danger)\">' + '<div class=\"kicker\" style=\"font-size:16px\">CONVERSION DECAY</div>' + '<div class=\"anton\" style=\"font-size:52px;color:var(--text);margin-top:8px\">-7% PER 100ms OF LOAD</div></div></div>'); const st = FF.stage3d({ components: [ { name: 'neon_data_chart', params: { values: [100, 86, 74, 63, 52], labels: ['0ms','100','200','300','400'] } }, { name: 'radar_sweep', params: {} } ], camera: { move: 'arc_sweep', from: -0.8, to: 0.8 } }); const tl = FF.timeline(); tl.fromTo('#pn', { y: 46, opacity: 0 }, { y: 0, opacity: 1, duration: 0.44, ease: 'back.out(1.7)' }, 0.55); FF.mark(0.55, 'laser_scan'); FF.mark(1.1, 'impact'); FF.finish();" }
}
```

Pattern to notice: DOM text in the safe zones, 3D through `FF.stage3d`, motion through
`FF.timeline()`, sound through `FF.mark()` — then `FF.finish()`.
