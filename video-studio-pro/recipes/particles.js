/* particles.js — 5 dependency-free canvas particle systems (atmosphere layer)
 * "Empty flat backgrounds" gap #8. Every scene that lacks a 3D stage should
 * carry one of these behind its content. Canvas 2D only — runs everywhere.
 * Deterministic RNG so re-renders are frame-identical (critical for QA loops).
 *
 * Usage:
 *   import { Particles } from './particles.js';
 *   const p = new Particles(document.querySelector('#bg'), { seed: 42 });
 *   p.run('embers', { density: 0.6, speed: 1.2 });
 *   // in render loop: p.step(tSeconds);  p.stop() to halt.
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Particles {
  constructor(canvas, { seed = 42 } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rng = mulberry32(seed);
    this.running = false;
    this.t = 0;
    this.parts = [];
    this.opts = {};
    this.resize();
  }
  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.w = this.canvas.width = r.width || 1920;
    this.h = this.canvas.height = r.height || 1080;
  }
  run(id, opts = {}) {
    this.systemId = id;
    this.opts = { density: 0.6, speed: 1, hue: null, ...opts };
    this.rng = mulberry32(this.opts.seed ?? 42);   // re-seed per run: deterministic
    this.parts = this._init(id);
    this.running = true;
    return this;
  }
  stop() { this.running = false; this.ctx.clearRect(0, 0, this.w, this.h); }

  _init(id) {
    const n = Math.floor((this.w * this.h) / 9000 * this.opts.density);
    const R = this.rng;
    const mk = (extra) => Array.from({ length: n }, () => ({
      x: R() * this.w, y: R() * this.h, r: 0.5 + R() * 2, a: 0.15 + R() * 0.85,
      vx: (R() - 0.5), vy: (R() - 0.5), ...extra(R),
    }));
    switch (id) {
      case 'embers':    return mk(R => ({ vy: -(0.2 + R() * 0.8), hue: 25 + R() * 20, flicker: R() * 6.28 }));
      case 'codeRain': return mk(R => ({ vy: 3 + R() * 9, char: '01ﬁ⟨⟩λ$#'[Math.floor(R() * 10)], col: Math.floor(R() * this.w / 14) }));
      case 'fog':      return mk(R => ({ r: 60 + R() * 140, vx: (R() - 0.5) * 0.3, a: 0.02 + R() * 0.05 }));
      case 'starfield':return mk(R => ({ z: R() * this.w, r: 0.3 + R() * 1.4 }));
      case 'contours': return mk(R => ({ phase: R() * 6.28, amp: 20 + R() * 60, freq: 0.002 + R() * 0.004 }));
      default: throw new Error(`unknown particle system "${id}"`);
    }
  }

  step(dt = 1 / 60) {
    if (!this.running) return;
    this.t += dt;
    const { ctx, w, h, opts } = this;
    ctx.clearRect(0, 0, w, h);
    const S = opts.speed;
    const hue = (v, f = 1) => `hsla(${opts.hue ?? v}, 90%, ${f * 60}%,`;

    switch (this.systemId) {
      case 'embers':
        for (const p of this.parts) {
          p.x += Math.sin(this.t * 2 + p.flicker) * 0.4 * S; p.y += p.vy * S;
          if (p.y < -10) { p.y = h + 10; p.x = this.rng() * w; }
          const flick = 0.5 + 0.5 * Math.sin(this.t * 8 + p.flicker);
          ctx.fillStyle = `${hue(p.hue, 1)}${p.a * flick})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill();
        }
        break;
      case 'codeRain':
        ctx.font = '13px monospace';
        for (const p of this.parts) {
          p.y += p.vy * S * 3;
          if (p.y > h) { p.y = -20; p.col = Math.floor(this.rng() * w / 14); }
          const x = p.col * 14;
          const age = 1 - p.y / h;
          ctx.fillStyle = `hsla(150, 90%, ${40 + age * 40}%, ${p.a * 0.6})`;
          ctx.fillText(p.char, x, p.y);
          ctx.fillStyle = `hsla(150, 90%, 75%, ${p.a})`;
          ctx.fillText(p.char, x, p.y - 14);
        }
        break;
      case 'fog':
        for (const p of this.parts) {
          p.x += p.vx * S;
          if (p.x < -p.r) p.x = w + p.r; if (p.x > w + p.r) p.x = -p.r;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, `hsla(220, 30%, 70%, ${p.a})`);
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill();
        }
        break;
      case 'starfield': {  // slow parallax drift toward viewer
        const cx = w / 2, cy = h / 2;
        for (const p of this.parts) {
          p.z -= 0.4 * S;
          if (p.z < 1) { p.z = this.w; p.x = this.rng() * w; p.y = this.rng() * h; }
          const k = 128 / p.z, sx = cx + (p.x - cx) * k, sy = cy + (p.y - cy) * k;
          ctx.fillStyle = `hsla(210, 30%, 90%, ${p.a * Math.min(1, k / 4)})`;
          ctx.beginPath(); ctx.arc(sx, sy, p.r * (k / 40), 0, 6.28); ctx.fill();
        }
        break;
      }
      case 'contours': {   // topographic contour waves drifting
        ctx.lineWidth = 1;
        for (let L = 0; L < this.parts.length; L++) {
          const p = this.parts[L];
          ctx.beginPath();
          for (let x = 0; x <= w; x += 8) {
            const y = h / 2 + Math.sin(x * p.freq + this.t * 0.4 * S + p.phase) * p.amp + (L - this.parts.length / 2) * 24;
            x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `hsla(${opts.hue ?? 190}, 60%, 55%, ${0.1 + p.a * 0.12})`;
          ctx.stroke();
        }
        break;
      }
    }
  }
}

export { Particles };
