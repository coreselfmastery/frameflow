# GSAP spring & impact recipe cards

The renderer seeks time, so springs must be pure functions of tween time — GSAP handles that.
These are the curves that make text/UI feel expensive.

## 1. The impact slam (word/number arrives like a hammer)
```js
tl.fromTo('#word', { scale: 1.55, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.38, ease: 'power4.out' }, 0.12);
FF.camImpact(tl, 0.12, 1.25);           // camera shake + settle
FF.mark(0.12, 'impact');
```

## 2. Spring pop with settle (cards, chips, steps)
```js
tl.fromTo('.step', { y: 46, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2.4)' }, 0.22);
tl.to('.step', { scale: 0.985, duration: 0.08, ease: 'power1.inOut' }, 0.72); // micro-settle
```

## 3. Chained stagger (steps arrive in rhythm, each with an SFX tick)
```js
const items = FF.els('.anim-step'); // or your own class
items.forEach((el, i) => {
  const at = 0.18 + i * 0.28;
  tl.fromTo(el, { x: -46, opacity: 0 }, { x: 0, opacity: 1, duration: 0.34, ease: 'back.out(1.7)' }, at);
  FF.mark(at, i === items.length - 1 ? 'impact' : 'tick');
});
```

## 4. Overshoot + recoil (big stat that "hits too hard and bounces back")
```js
tl.fromTo('#statnum', { scale: 0.6 }, { scale: 1.18, duration: 0.22, ease: 'power3.in' }, 0.1);
tl.to('#statnum', { scale: 0.96, duration: 0.16, ease: 'power2.out' }, 0.32);
tl.to('#statnum', { scale: 1.0, duration: 0.22, ease: 'back.out(3)' }, 0.48);
```

## 5. Odometer counter (numbers you can trust)
```js
const obj = { v: 0 };
const el = FF.el('#num');
tl.to(obj, { v: 90, duration: 0.9, ease: 'power3.out',
  onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString('en-US'); } }, 0.16);
```

## 6. Sheen sweep (brushed-metal pass over a card — luxury feel)
```html
<div class="card"><div class="sheen-sweep"></div>…content…</div>
```
```js
tl.fromTo('.sheen-sweep', { left: '-45%' }, { left: '125%', duration: 0.75, ease: 'power2.inOut' }, 0.45);
```

## 7. Draw-on line (timeline ribbon, underline strokes)
```js
tl.fromTo('#ribbon', { strokeDashoffset: 620 }, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0.2);
// SVG path needs stroke-dasharray: 620; set in CSS or attrs.
```

## 8. Exit wind-up (next beat's transition: content leaves WITH energy)
```js
tl.to('#card', { y: -28, opacity: 0, scale: 0.94, duration: 0.3, ease: 'power2.in' }, FF.spec.dur - 0.32);
FF.mark(FF.spec.dur - 0.3, 'whoosh_soft');
```
