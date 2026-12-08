/* transitions.js — 12 named pro transitions + spring easings + TransitionRouter
 * Dependency-free: pure DOM + WAAPI (element.animate) + CSS. Runs in Chromium
 * (Playwright headless), in Codemotion, or any browser context.
 * Contract (AGENTS.md §1.3): every scene cut calls one of these. No raw cuts.
 *
 * Usage:
 *   import { TransitionRouter, EASE } from './transitions.js';
 *   const t = new TransitionRouter(themeJson);
 *   await t.cut(outEl, inEl, { name: 'whipPan', direction: 'left', sfx: 'whoosh' });
 */

const EASE = {
  // spring physics — no linear tweens allowed (AGENTS.md §7)
  springOut: 'cubic-bezier(0.34, 1.56, 0.64, 1)',      // overshoot ~6%
  springIn:  'cubic-bezier(0.55, -0.35, 0.25, 1.35)',  // anticipation
  settle:    'cubic-bezier(0.22, 1, 0.36, 1)',          // expo-ish settle
  whip:      'cubic-bezier(0.85, 0, 0.15, 1)',          // violent in-out
  glide:     'cubic-bezier(0.65, 0, 0.35, 1)',          // smooth cinematic
};

const DUR = { fast: 420, mid: 640, slow: 900 };

function anim(el, keyframes, opts) {
  const a = el.animate(keyframes, { fill: 'forwards', ...opts });
  return a.finished;
}
function blur(el, px, ms) {
  el.style.filter = `blur(${px}px)`;
  const off = setTimeout(() => (el.style.filter = ''), ms);
  return off;
}

/* ── The 12 transitions. Each: async (outEl, inEl, opts={}) ───────────── */

/** whipPan — violent lateral slide w/ motion blur. High energy (≥4). */
async function whipPan(outEl, inEl, o = {}) {
  const dir = o.direction === 'right' ? 1 : -1;
  inEl.style.transform = `translateX(${120 * -dir}%)`;
  blur(outEl, 8, 180); blur(inEl, 8, 180);
  await Promise.all([
    anim(outEl, [{ transform: 'translateX(0)' }, { transform: `translateX(${140 * dir}%)` }], { duration: DUR.fast, easing: EASE.whip }),
    anim(inEl, [{ transform: `translateX(${120 * -dir}%)` }, { transform: 'translateX(0)' }], { duration: DUR.fast, easing: EASE.whip }),
  ]);
  outEl.style.display = 'none';
}

/** cinematicFade — depth fade w/ slow zoom on incoming. Any energy. */
async function cinematicFade(outEl, inEl, o = {}) {
  inEl.style.opacity = '0';
  inEl.style.transform = 'scale(1.06)';
  await Promise.all([
    anim(outEl, [{ opacity: 1 }, { opacity: 0, transform: 'scale(1.03)' }], { duration: DUR.slow, easing: EASE.glide }),
    anim(inEl, [{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'scale(1)' }], { duration: DUR.slow, easing: EASE.glide }),
  ]);
  outEl.style.display = 'none';
}

/** maskWipe — shape mask sweeps across the frame. Mid energy. */
async function maskWipe(outEl, inEl, o = {}) {
  const clip = (p) => `polygon(0 0, ${p}% 0, ${p}% 100%, 0 100%)`;
  inEl.style.clipPath = clip(0);
  await Promise.all([
    anim(outEl, [{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' }, { clipPath: 'polygon(100% 0, 100% 0, 100% 100%, 100% 100%)' }], { duration: DUR.mid, easing: EASE.settle }),
    anim(inEl, [{ clipPath: clip(0) }, { clipPath: clip(100) }], { duration: DUR.mid, easing: EASE.settle }),
  ]);
  outEl.style.display = 'none';
  inEl.style.clipPath = '';
}

/** glitchSlice — RGB split slices, tech/mystery niches. High energy. */
async function glitchSlice(outEl, inEl, o = {}) {
  const kf = [0, 1, 2, 3, 4].map(i => ({
    transform: `translateX(${(Math.random() * 16 - 8).toFixed(1)}px) skewX(${(Math.random() * 8 - 4).toFixed(1)}deg)`,
    filter: i % 2 ? 'hue-rotate(90deg) saturate(3)' : 'contrast(2)',
  }));
  kf.unshift({ transform: 'none', filter: 'none' }); kf.push({ transform: 'none', filter: 'none' });
  await anim(outEl, kf, { duration: 360, easing: 'steps(5)' });
  await cinematicFade(outEl, inEl, o); // resolve into clean fade
}

/** zoomBlurPush — camera punches THROUGH the old scene into the new. High. */
async function zoomBlurPush(outEl, inEl, o = {}) {
  blur(outEl, 14, 260);
  await anim(outEl, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)', opacity: 0.4 }], { duration: DUR.fast, easing: EASE.whip });
  inEl.style.transform = 'scale(1.3)'; inEl.style.opacity = '0';
  blur(inEl, 10, 200);
  await anim(inEl, [{ transform: 'scale(1.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: DUR.mid, easing: EASE.springOut });
  outEl.style.display = 'none';
}

/** cubeRotate — 3D cube face rotation between scenes. Mid/high. */
async function cubeRotate(outEl, inEl, o = {}) {
  for (const el of [outEl, inEl]) {
    el.style.transformStyle = 'preserve-3d';
    el.style.backfaceVisibility = 'hidden';
  }
  inEl.style.transform = 'perspective(1200px) rotateY(90deg) translateX(35%)';
  await Promise.all([
    anim(outEl, [{ transform: 'perspective(1200px) rotateY(0) translateX(0)' }, { transform: 'perspective(1200px) rotateY(-90deg) translateX(-35%)', opacity: 0.6 }], { duration: DUR.mid, easing: EASE.settle }),
    anim(inEl, [{ transform: 'perspective(1200px) rotateY(90deg) translateX(35%)' }, { transform: 'perspective(1200px) rotateY(0) translateX(0)' }], { duration: DUR.mid, easing: EASE.settle }),
  ]);
  outEl.style.display = 'none';
}

/** filmBurn — white-hot burn frame (film advance feel). History niche. */
async function filmBurn(outEl, inEl, o = {}) {
  const burn = document.createElement('div');
  Object.assign(burn.style, { position: 'absolute', inset: 0, background: 'radial-gradient(circle, #fff 0%, #ffb36b 45%, transparent 75%)', opacity: 0, pointerEvents: 'none', zIndex: 9999 });
  inEl.parentElement.appendChild(burn);
  await Promise.all([
    anim(outEl, [{ opacity: 1, filter: 'sepia(0)' }, { opacity: 0, filter: 'sepia(1) brightness(1.4)' }], { duration: DUR.mid, easing: EASE.glide }),
    anim(burn, [{ opacity: 0, transform: 'scale(0.2)' }, { opacity: 1, transform: 'scale(2.2)' }, { opacity: 0, transform: 'scale(3)' }], { duration: DUR.mid, easing: EASE.whip }),
    anim(inEl, [{ opacity: 0 }, { opacity: 1 }], { duration: DUR.mid, delay: 200, easing: EASE.settle }),
  ]);
  burn.remove(); outEl.style.display = 'none';
}

/** liquidSlide — gooey SVG-filter slide. Playful niches / soft topics. */
async function liquidSlide(outEl, inEl, o = {}) {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
  svg.innerHTML = `<filter id="goo-${Date.now()}"><feGaussianBlur in="SourceGraphic" stdDeviation="14" result="b"/><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -12"/></filter>`;
  document.body.appendChild(svg);
  inEl.style.filter = `url(#${svg.firstElementChild.id})`;
  inEl.style.transform = 'translateY(100%)';
  await Promise.all([
    anim(outEl, [{ transform: 'translateY(0) scaleY(1)' }, { transform: 'translateY(-40%) scaleY(0.6)' }], { duration: DUR.mid, easing: EASE.springOut }),
    anim(inEl, [{ transform: 'translateY(100%) scaleY(0.4)' }, { transform: 'translateY(0) scaleY(1)' }], { duration: DUR.mid, easing: EASE.springOut }),
  ]);
  svg.remove(); inEl.style.filter = ''; outEl.style.display = 'none';
}

/** parallaxDolly — layers move at different rates = real depth. Any. */
async function parallaxDolly(outEl, inEl, o = {}) {
  const layers = outEl.querySelectorAll('[data-depth]');
  const moves = layers.length
    ? [...layers].map(l => anim(l, [{ transform: 'translateX(0) translateY(0)' }, { transform: `translateX(${-(40 * +l.dataset.depth)}px) translateY(${-(12 * +l.dataset.depth)}px)` }], { duration: DUR.slow, easing: EASE.glide }))
    : [];
  await Promise.all([
    anim(outEl, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: 1.12 }], { duration: DUR.slow, easing: EASE.glide }),
    ...moves,
    anim(inEl, [{ opacity: 0, transform: 'scale(0.94)' }, { opacity: 1, transform: 'scale(1)' }], { duration: DUR.slow, easing: EASE.settle }),
  ]);
  outEl.style.display = 'none';
}

/** irisExpand — circle iris out from a focal point. Tutorial payoffs. */
async function irisExpand(outEl, inEl, o = {}) {
  const { x = 50, y = 50 } = o.focal || {};
  inEl.style.clipPath = `circle(0px at ${x}% ${y}%)`;
  await Promise.all([
    anim(outEl, [{ clipPath: `circle(120% at ${x}% ${y}%)` }, { clipPath: `circle(0px at ${x}% ${y}%)` }], { duration: DUR.mid, easing: EASE.springOut }),
    anim(inEl, [{ clipPath: `circle(0px at ${x}% ${y}%)` }, { clipPath: `circle(120% at ${x}% ${y}%)` }], { duration: DUR.mid, easing: EASE.springOut }),
  ]);
  outEl.style.display = 'none'; inEl.style.clipPath = '';
}

/** typeSwap — outgoing text collapses letter by letter, new scene snaps in. */
async function typeSwap(outEl, inEl, o = {}) {
  const chars = [...outEl.querySelectorAll('span, h1, h2, h3, p')].flatMap(e => Array.from(e.childNodes).filter(n => n.nodeType === 3));
  if (chars.length) {
    await anim(outEl, [{ letterSpacing: '0em', filter: 'blur(0)' }, { letterSpacing: '0.8em', filter: 'blur(12px)', opacity: 0 }], { duration: DUR.fast, easing: EASE.whip });
  }
  inEl.style.transform = 'translateY(30px)'; inEl.style.opacity = '0';
  await anim(inEl, [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: DUR.fast, easing: EASE.springOut });
  outEl.style.display = 'none';
}

/** depthDolly — slow push through the frame: bg scales less than fg. */
async function depthDolly(outEl, inEl, o = {}) {
  const bg = outEl.querySelector('[data-layer="bg"]') || outEl;
  const fg = outEl.querySelector('[data-layer="fg"]') || outEl.firstElementChild || outEl;
  await Promise.all([
    anim(bg, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }], { duration: DUR.slow, easing: EASE.glide }),
    anim(fg, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.18)', opacity: 0 }], { duration: DUR.slow, easing: EASE.glide }),
    anim(inEl, [{ opacity: 0, filter: 'brightness(1.6)' }, { opacity: 1, filter: 'brightness(1)' }], { duration: DUR.slow, easing: EASE.settle }),
  ]);
  outEl.style.display = 'none';
}

/** hardCut — deliberate. Only valid if storyboard explicitly says so. */
async function hardCut(outEl, inEl) {
  outEl.style.display = 'none';
}

const TRANSITIONS = {
  whipPan, cinematicFade, maskWipe, glitchSlice, zoomBlurPush, cubeRotate,
  filmBurn, liquidSlide, parallaxDolly, irisExpand, typeSwap, depthDolly, hardCut,
};

/* ── TransitionRouter: auto-pick per scene energy + niche theme ────────── */
class TransitionRouter {
  /**
   * @param theme  themes/themes.json entry (has `niche`, `motion`, `transitions`)
   */
  constructor(theme = {}) {
    this.theme = theme;
    this.history = [];
  }

  /** energy 1–5 (storyboard scene.energy), ctx = {niche, sceneType} */
  pick(energy = 3, ctx = {}) {
    const nicheSet = (this.theme.transitions || {})[ctx.niche] || [];
    const pool = nicheSet.length ? nicheSet : [
      ['cinematicFade', 'depthDolly', 'maskWipe'],                       // energy 1–2
      ['maskWipe', 'parallaxDolly', 'irisExpand', 'liquidSlide'],        // energy 3
      ['whipPan', 'zoomBlurPush', 'cubeRotate', 'typeSwap'],              // energy 4–5
      ['glitchSlice', 'filmBurn'],                                       // specialty
    ][energy >= 5 ? 4 : energy >= 4 ? 3 : energy >= 3 ? 2 : energy >= 2 ? 1 : 0];
    // never repeat the last one; rotate for variety
    const fresh = pool.find(n => n !== this.history[this.history.length - 1]) || pool[0];
    this.history.push(fresh);
    return fresh;
  }

  /** Run a named transition. Fires sfx via callback so audio layer stays decoupled. */
  async cut(outEl, inEl, o = {}) {
    const name = o.name || this.pick(o.energy ?? 3, o);
    const fn = TRANSITIONS[name];
    if (!fn) throw new Error(`Unknown transition "${name}"`);
    if (typeof o.onSfx === 'function' && o.sfx !== null) {
      const sfx = o.sfx || { whipPan: 'whoosh', zoomBlurPush: 'whoosh', glitchSlice: 'glitch', filmBurn: 'riser', cubeRotate: 'pop', maskWipe: 'whoosh', liquidSlide: 'pop', irisExpand: 'rise', typeSwap: 'pop', cinematicFade: null, parallaxDolly: null, depthDolly: null, hardCut: null }[name];
      if (sfx) o.onSfx(sfx, name);
    }
    await fn(outEl, inEl, o);
    return name;
  }
}

export { TRANSITIONS, TransitionRouter, EASE, DUR };
