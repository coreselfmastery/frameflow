/* svg2scene.js — exported design SVG → animated scene layers (gap #21)
 * Takes any SVG exported by OpenPencil (`openpencil export --format svg`)
 * or any SVG the agent writes, and turns each named <g> group into a live
 * animatable layer: float / parallax / draw-on / spotlight sweep.
 *
 * THE RULE (AGENTS.md §6): never hand-rebuild what the design file contains.
 * Export it, inflate it, choreograph it.
 *
 * Usage:
 *   import { svg2scene } from './svg2scene.js';
 *   const scene = await svg2scene(container, 'assets/exports/hero.svg');
 *   scene.float(['bg-glow', 'cards'], { amp: 6 });
 *   scene.parallax(['far', 'mid', 'near'], { strength: 24 });
 *   await scene.drawOn(['icon-path', 'arrow']);        // stroke-dash reveal
 *   scene.spotlightSweep();                            // hidden/secret beats
 */

async function svg2scene(container, src) {
  const svgText = await (await fetch(src)).text();
  container.innerHTML = svgText;
  const svg = container.querySelector('svg');
  svg.style.cssText = 'width:100%;height:100%';

  // index all named groups + stroke paths
  const groups = {}; const paths = [];
  svg.querySelectorAll('g, [id]').forEach(el => { if (el.id) groups[el.id] = el; });
  svg.querySelectorAll('path, line, polyline, circle, rect, ellipse').forEach(p => {
    const len = p.getTotalLength ? p.getTotalLength() : 0;
    if (len > 1) paths.push({ el: p, len, id: p.id });
  });

  const scene = {
    svg, groups, paths,

    /** float(ids) — groups bob with independent phase (never static, rule §1) */
    float(ids, { amp = 6, period = 3.4 } = {}) {
      ids.forEach((id, i) => {
        const g = groups[id]; if (!g) return;
        (function loop(t) {
          const y = Math.sin(t / (period * 1000) + i * 1.7) * amp;
          const r = Math.sin(t / (period * 1000) * 0.7 + i) * 0.6;
          g.style.transform = `translate(0, ${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg)`;
          requestAnimationFrame(loop);
        })(0);
      });
      return scene;
    },

    /** parallax(ids) — depth layers drift at increasing rates; pair with
     *  transitions.parallaxDolly and background camera drift. */
    parallax(ids, { strength = 24 } = {}) {
      ids.forEach((id, depth) => {
        const g = groups[id]; if (!g) return;
        g.dataset.depth = depth + 1;
        (function loop(t) {
          const x = Math.sin(t / 6000 + depth) * strength * (depth + 1) / 3;
          g.style.transform = `translateX(${x.toFixed(1)}px)`;
          requestAnimationFrame(loop);
        })(0);
      });
      return scene;
    },

    /** drawOn(ids) — strokes draw themselves on (icon reveals, diagrams) */
    async drawOn(ids = [], { dur = 0.9, stagger = 140 } = {}) {
      const targets = ids.length ? paths.filter(p => ids.includes(p.id)) : paths;
      let i = 0;
      for (const p of targets) {
        p.el.style.strokeDasharray = p.len;
        p.el.animate([{ strokeDashoffset: p.len }, { strokeDashoffset: 0 }],
          { duration: dur * 1000, delay: (i++) * stagger, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
      }
      await new Promise(r => setTimeout(r, targets.length * stagger + dur * 1000));
      return scene;
    },

    /** spotlightSweep — dark overlay parts to reveal layers (hidden beats) */
    async spotlightSweep({ sweep = 1.6 } = {}) {
      const mask = document.createElement('div');
      Object.assign(mask.style, { position: 'absolute', inset: 0, zIndex: 5,
        background: 'radial-gradient(circle 22% at 20% 60%, transparent 0%, rgba(0,0,0,.92) 60%)' });
      container.style.position = 'relative';
      container.appendChild(mask);
      await mask.animate([
        { backgroundPosition: '0% 0', opacity: 1 },
        { backgroundPosition: '100% 0', opacity: 0.55 },
      ], { duration: sweep * 1000, easing: 'cubic-bezier(.22,1,.36,1)' }).finished;
      mask.remove();
      return scene;
    },

    /** staggerIn — groups cascade in with spring physics (scene entrance) */
    async staggerIn({ stagger = 110, from = 60 } = {}) {
      const anims = Object.entries(groups).map(([id, g], i) =>
        g.animate([
          { opacity: 0, transform: `translateY(${from}px) scale(.96)`, filter: 'blur(6px)' },
          { opacity: 1, transform: 'none', filter: 'blur(0)' },
        ], { duration: 560, delay: i * stagger, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' }));
      await Promise.all(anims.map(a => a.finished));
      return scene;
    },
  };
  return scene;
}

export { svg2scene };
