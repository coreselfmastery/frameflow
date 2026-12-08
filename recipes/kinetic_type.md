# Kinetic typography recipe cards

The engine auto-attaches word-timed captions (`kineticCaptions: true`). These cards are for
the DISPLAY type — titles, stat words, chapter cards — that lives above the caption zone.

Layout constants (reel): top padding ≥135px, bottom ≥420px clear; captions sit ~bottom 168px.
Fonts: `anton` (display), `arch` (Archivo Black), `mono` (JetBrains), Inter body.

## 1. Word-stack slam (two words, second one accent)
```js
FF.mountHTML(`<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;pointer-events:none">
  <div class="anton" id="w1" style="font-size:148px;color:var(--text);opacity:0">LIGHT</div>
  <div class="anton" id="w2" style="font-size:148px;color:var(--accent);opacity:0">CANNOT</div>
  <div class="anton" id="w3" style="font-size:148px;color:var(--danger);opacity:0">ESCAPE</div>
</div>`);
const tl = FF.timeline();
['#w1', '#w2', '#w3'].forEach((sel, i) => {
  const at = 0.1 + i * 0.22;
  tl.fromTo(sel, { scale: 1.5, opacity: 0, y: 22 }, { scale: 1, opacity: 1, y: 0, duration: 0.36, ease: 'power4.out' }, at);
  FF.mark(at, i ? 'impact_soft' : 'impact');
});
```

## 2. Char-cut glitch (true-crime / breaking reveal)
```js
FF.mountHTML(`<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none">
  <div class="arch" id="gt" style="font-size:132px;color:var(--text);letter-spacing:0.02em;opacity:0">CASE 4471</div></div>`);
const tl = FF.timeline();
tl.set('#gt', { opacity: 1 }, 0.08);
[0.08, 0.13, 0.19].forEach((at, i) => {
  tl.set('#gt', { x: (i % 2 ? 1 : -1) * 26, skewX: (i % 2 ? -12 : 12), duration: 0.02 }, at);
  tl.set('#gt', { x: 0, skewX: 0, duration: 0.02 }, at + 0.05);
  FF.mark(at, 'glitch');
});
tl.fromTo('#gt', { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0.08);
```

## 3. Rising lyric lines (documentary cadence)
```js
const lines = ['1957 — THE FIRST SPUTNIK BEEP', '1201 — MARINER FLIES PAST MARS', '2026 — WE MAP DEEP FIELDS'];
FF.mountHTML(`<div style="position:absolute;left:80px;right:80px;top:22%;pointer-events:none">
  ${lines.map((l, i) => `<div class="mono" id="ln${i}" style="font-size:44px;color:${i === 2 ? 'var(--accent)' : 'var(--muted)'};margin-bottom:34px;opacity:0;border-left:4px solid var(--accent);padding-left:24px">${l}</div>`).join('')}
</div>`);
const tl = FF.timeline();
lines.forEach((_, i) => {
  tl.fromTo(`#ln${i}`, { x: -34, opacity: 0 }, { x: 0, opacity: 1, duration: 0.42, ease: 'power3.out' }, 0.2 + i * 0.5);
  FF.mark(0.2 + i * 0.5, 'pop_ui');
});
```

## 4. Chapter chip flip (marker between acts)
```js
FF.mountHTML(`<div style="position:absolute;top:150px;left:0;right:0;display:flex;justify-content:center;pointer-events:none">
  <div class="card" id="chip" style="padding:14px 34px;opacity:0"><span class="mono" style="font-size:30px;color:var(--accent);letter-spacing:0.3em">PART 2 · THE MECHANISM</span></div></div>`);
const tl = FF.timeline();
tl.fromTo('#chip', { rotateX: 84, y: -44, opacity: 0 }, { rotateX: 0, y: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.6)' }, 0.1);
FF.mark(0.14, 'switch_click');
```

## 5. Number odometer + unit snap (stat beats)
```js
FF.mountHTML(`<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none">
  <div class="anton" id="num" style="font-size:230px;color:var(--accent)">0</div>
  <div class="mono" id="unit" style="font-size:34px;color:var(--muted);opacity:0;letter-spacing:0.3em">YEARS ALONE IN SPACE</div>
</div>`);
const tl = FF.timeline(); const o = { v: 0 };
tl.to(o, { v: 27, duration: 0.95, ease: 'power3.out', onUpdate: () => { FF.el('#num').textContent = Math.round(o.v); } }, 0.14);
tl.fromTo('#unit', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.8);
FF.camImpact(tl, 0.14, 1.2); FF.mark(0.14, 'impact');
```
