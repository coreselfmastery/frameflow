/* FrameFlow rtx.js — v5 MOTION ENGINE EXTENSION PACK (deterministic, seek-safe)
   Adds: FFX canvas compositor (confetti/sparks/shockwaves/rays/bokeh/streaks/
   lightLeak/textShatter particle-text) + 14 new motion-design builders:
   hook_glitch, hook_question, countdown, title_drop, kinetic_words, shatter_text,
   physics_drop (matter.js, pre-baked sim), feature_grid, quote_slam, chip_rain
   (anime.js), stat_barrage, confetti_cta, outro_card, logo_reveal.
   Loads AFTER rt.js. Everything is a pure function of scene time t. */

window.FFX = (function () {
  function hashStr(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function cssv(name, fb) {
    try { const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fb; } catch (e) { return fb; }
  }
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const easeIn = x => x * x * x;
  const clamp01 = x => Math.max(0, Math.min(1, x));

  /* ---------- individual effects: each returns { dur, draw(ctx, tau, W, H) } ---------- */
  const EFFECTS = {

    confetti(cfg, rng, W, H) {
      const count = cfg.count || 160;
      const dur = cfg.dur || 2.8;
      const palette = ['#F8FAFC', cssv('--accent', '#22D3EE'), cssv('--accent-l', '#A5F3FC'), cssv('--accent2', '#A855F7'), '#FDE68A', '#10B981'];
      const G = 1900, mode = cfg.mode || 'burst';
      const parts = [];
      for (let i = 0; i < count; i++) {
        let x0, y0, vx, vy;
        if (mode === 'burst') {
          x0 = W * (cfg.origin ? cfg.origin[0] : 0.5); y0 = H * (cfg.origin ? cfg.origin[1] : 0.6);
          const a = rng() * Math.PI * 2, sp = (0.35 + rng() * 0.65) * (cfg.power || 1) * (H * 0.9);
          vx = Math.cos(a) * sp * 0.62; vy = Math.sin(a) * sp - H * 0.18;
        } else if (mode === 'cannons') {
          const left = i % 2 === 0;
          x0 = left ? W * 0.06 : W * 0.94; y0 = H * 0.98;
          const a = (left ? -1 : 1) * (0.9 + rng() * 0.5), sp = (0.6 + rng() * 0.55) * (cfg.power || 1) * H * 0.72;
          vx = Math.sin(a) * sp * (left ? 1 : -1) * 1.15; vy = -Math.cos(a) * sp;
        } else { /* rain */
          x0 = rng() * W; y0 = -30 - rng() * H * 0.4;
          vx = (rng() - 0.5) * 120; vy = 120 + rng() * 260;
        }
        parts.push({
          x0, y0, vx, vy,
          w: 9 + rng() * 13, h: 6 + rng() * 9,
          rot: rng() * Math.PI * 2, rv: (rng() - 0.5) * 14,
          col: palette[(rng() * palette.length) | 0],
          shape: rng() < 0.55 ? 'rect' : (rng() < 0.5 ? 'circle' : 'ribbon'),
          drag: 0.88 + rng() * 0.1, flut: 2 + rng() * 5, flutA: rng() * Math.PI * 2,
          delay: (mode === 'rain') ? rng() * (dur * 0.5) : rng() * 0.12,
        });
      }
      return {
        dur,
        draw(ctx, tau, W, H) {
          ctx.save();
          for (const p of parts) {
            const t = tau - p.delay;
            if (t < 0) continue;
            const dr = Math.pow(p.drag, t * 60);
            const x = p.x0 + p.vx * dr * (1 / (1 - p.drag)) * 0.016 + Math.sin(t * p.flut + p.flutA) * 26;
            let y = p.y0 + p.vy * t + 0.5 * G * t * t;
            if (mode === 'rain' && y > H + 40) continue;
            const alpha = clamp01(1 - Math.max(0, tau - (dur - 0.7)) / 0.7) * (mode === 'rain' ? 0.9 : 1);
            if (alpha <= 0.01) continue;
            const r = p.rot + p.rv * t;
            ctx.save();
            ctx.translate(x, y); ctx.rotate(r);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.col;
            if (p.shape === 'rect') {
              const sq = Math.abs(Math.cos(t * 6 + p.flutA));
              ctx.fillRect(-p.w / 2, -p.h / 2 * sq, p.w, p.h * sq + 1);
            } else if (p.shape === 'circle') {
              ctx.beginPath(); ctx.arc(0, 0, p.w * 0.32, 0, Math.PI * 2); ctx.fill();
            } else {
              ctx.beginPath();
              ctx.moveTo(-p.w / 2, 0);
              ctx.quadraticCurveTo(0, -p.h * (1.4 + 0.6 * Math.sin(t * 9)), p.w / 2, 0);
              ctx.quadraticCurveTo(0, p.h * 0.4, -p.w / 2, 0); ctx.fill();
            }
            ctx.restore();
          }
          ctx.restore();
        }
      };
    },

    sparks(cfg, rng, W, H) {
      const count = cfg.count || 46, dur = cfg.dur || 0.9;
      const ox = W * (cfg.origin ? cfg.origin[0] : 0.5), oy = H * (cfg.origin ? cfg.origin[1] : 0.5);
      const col = cfg.color || cssv('--accent-l', '#A5F3FC');
      const parts = [];
      for (let i = 0; i < count; i++) {
        const a = rng() * Math.PI * 2, sp = (0.3 + rng() * 0.7) * H * (cfg.power || 1) * 0.55;
        parts.push({ a, sp, len: 26 + rng() * 60, w: 2 + rng() * 3, delay: rng() * 0.06, decay: 3.2 + rng() * 3.5 });
      }
      return {
        dur,
        draw(ctx, tau, W, H) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (const p of parts) {
            const t = tau - p.delay; if (t < 0) continue;
            const f = easeOut(clamp01(t * 2.1));
            const d = p.sp * f, alpha = Math.max(0, 1 - t * p.decay);
            if (alpha <= 0.02) continue;
            const x = ox + Math.cos(p.a) * d, y = oy + Math.sin(p.a) * d + t * t * 300;
            const x2 = ox + Math.cos(p.a) * (d - p.len * (1 - f * 0.5)), y2 = oy + Math.sin(p.a) * (d - p.len * (1 - f * 0.5)) + t * t * 300;
            ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = p.w; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke();
          }
          ctx.restore();
        }
      };
    },

    shockwave(cfg, rng, W, H) {
      const dur = cfg.dur || 0.85;
      const ox = W * (cfg.origin ? cfg.origin[0] : 0.5), oy = H * (cfg.origin ? cfg.origin[1] : 0.5);
      const col = cssv('--accent', '#22D3EE'), col2 = cfg.ring2 || cssv('--accent2', '#A855F7');
      const maxR = Math.hypot(W, H) * 0.75 * (cfg.power || 1);
      return {
        dur,
        draw(ctx, tau, W, H) {
          const f = easeOut(clamp01(tau / dur));
          const alpha = Math.max(0, 1 - tau / dur);
          ctx.save();
          ctx.globalAlpha = alpha * 0.9; ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, 14 * (1 - f));
          ctx.beginPath(); ctx.arc(ox, oy, maxR * f, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = alpha * 0.5; ctx.strokeStyle = col2; ctx.lineWidth = Math.max(1, 7 * (1 - f));
          const f2 = easeOut(clamp01((tau - 0.07) / dur));
          if (f2 > 0) { ctx.beginPath(); ctx.arc(ox, oy, maxR * 0.82 * f2, 0, Math.PI * 2); ctx.stroke(); }
          ctx.restore();
        }
      };
    },

    rays(cfg, rng, W, H) {
      const dur = cfg.dur || 8;
      const n = cfg.count || 9;
      const col = cssv('--accent', '#22D3EE');
      const beams = [];
      for (let i = 0; i < n; i++) beams.push({ a: (i / n) * Math.PI * 2, w: 0.05 + rng() * 0.1, al: 0.05 + rng() * 0.07, sp: (rng() - 0.5) * 0.24 });
      const cx = W * 0.5, cy = H * 0.42, R = Math.hypot(W, H);
      return {
        dur,
        draw(ctx, tau, W, H) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (const b of beams) {
            const a = b.a + tau * b.sp;
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
            const g = ctx.createLinearGradient(0, 0, R, 0);
            g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.4, col); g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.globalAlpha = b.al * (0.75 + 0.25 * Math.sin(tau * 1.7 + b.a * 5));
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, -R * b.w * 0.5); ctx.lineTo(R, R * b.w * 0.5); ctx.closePath(); ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }
      };
    },

    bokeh(cfg, rng, W, H) {
      const dur = cfg.dur || 10, n = cfg.count || 22;
      const c1 = cssv('--accent', '#22D3EE'), c2 = cssv('--accent2', '#A855F7');
      const orbs = [];
      for (let i = 0; i < n; i++) orbs.push({
        x: rng() * W, y: H + rng() * H * 0.5, r: 26 + rng() * 110,
        sp: 24 + rng() * 60, drift: (rng() - 0.5) * 40, al: 0.05 + rng() * 0.10, c: rng() > 0.4 ? c1 : c2, ph: rng() * 6.28,
      });
      return {
        dur,
        draw(ctx, tau, W, H) {
          ctx.save();
          for (const o of orbs) {
            const y = o.y - o.sp * tau; const x = o.x + Math.sin(tau * 0.5 + o.ph) * o.drift;
            if (y < -o.r * 2) continue;
            const g = ctx.createRadialGradient(x, y, 0, x, y, o.r);
            g.addColorStop(0, o.c); g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = o.al; ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(x, y, o.r, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      };
    },

    streaks(cfg, rng, W, H) {
      const dur = 0.42, n = cfg.count || 16;
      const col = cssv('--accent-l', '#A5F3FC');
      const lines = [];
      for (let i = 0; i < n; i++) lines.push({
        y: rng() * H, len: 0.18 + rng() * 0.42, w: 1.5 + rng() * 3.4,
        delay: rng() * 0.09, al: 0.16 + rng() * 0.5, dir: rng() > 0.5 ? 1 : -1,
      });
      return {
        dur,
        draw(ctx, tau, W, H) {
          ctx.save();
          for (const l of lines) {
            const t = tau - l.delay; if (t < 0) continue;
            const f = clamp01(t / 0.3); if (f >= 1) continue;
            const x = (l.dir > 0 ? -1 : 1) * W * (0.2 + l.len) * f + (l.dir > 0 ? 0 : W);
            ctx.globalAlpha = l.al * (1 - f);
            const g = ctx.createLinearGradient(x, 0, x + l.dir * W * l.len, 0);
            g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g; ctx.fillRect(Math.min(x, x + l.dir * W * l.len), l.y, Math.abs(W * l.len), l.w);
          }
          ctx.restore();
        }
      };
    },

    lightLeak(cfg, rng, W, H) {
      const dur = cfg.dur || 2.6;
      const col = cfg.color || cssv('--accent-l', '#A5F3FC');
      const dir = cfg.dir || 1;
      return {
        dur,
        draw(ctx, tau, W, H) {
          const f = tau / dur;
          const cx = dir > 0 ? -W * 0.3 + f * W * 1.6 : W * 1.3 - f * W * 1.6;
          const g = ctx.createRadialGradient(cx, H * 0.36, 0, cx, H * 0.36, W * 0.75);
          g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save(); ctx.globalAlpha = 0.13 * Math.sin(Math.PI * clamp01(f)); ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H); ctx.restore();
        }
      };
    },

    /* Particle text: converge from chaos into TEXT, hold, optionally burst.
       Powers shatter_text + logo_reveal builders. */
    textShatter(cfg, rng, W, H) {
      const text = String(cfg.text || 'INSTABOX').toUpperCase();
      const convDur = cfg.convDur || 0.9;
      const holdDur = cfg.holdDur || 1.0;
      const burstAt = cfg.burstAt != null ? cfg.burstAt : (convDur + holdDur);
      const burstDur = cfg.burstDur || 1.15;
      const dur = cfg.noBurst ? convDur + holdDur + 0.4 : burstAt + burstDur;
      const reel = H > W;
      const fs = Math.min(reel ? 240 : 260, Math.max(90, (W * 1.28) / Math.max(4, text.length)));
      const font = `${fs}px 'Archivo Black', 'Anton', sans-serif`;

      const off = document.createElement('canvas');
      off.width = W; off.height = H;
      const octx = off.getContext('2d');
      octx.font = font; octx.textAlign = 'center'; octx.textBaseline = 'middle';
      octx.fillStyle = '#fff';
      const lines = String(cfg.linesWrap ? text.split('|') : [text]);
      if (cfg.linesWrap) {
        const lh = fs * 1.04;
        lines.forEach((ln, i) => octx.fillText(ln, W / 2, H / 2 + (i - (lines.length - 1) / 2) * lh));
      } else {
        octx.fillText(text, W / 2, H / 2);
      }
      const img = octx.getImageData(0, 0, W, H).data;
      const step = 7;
      const targets = [];
      for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
          if (img[(y * W + x) * 4 + 3] > 128) targets.push({ x, y });
        }
      }
      const c1 = cssv('--text', '#F8FAFC'), c2 = cssv('--accent', '#22D3EE'), c3 = cssv('--accent-l', '#A5F3FC');
      const parts = targets.map((tg, i) => {
        const a = rng() * Math.PI * 2, r = Math.hypot(W, H) * (0.42 + rng() * 0.55);
        return {
          tx: tg.x, ty: tg.y,
          sx: W / 2 + Math.cos(a) * r, sy: H / 2 + Math.sin(a) * r * 0.9,
          sz: 2.4 + rng() * 3.4, col: rng() > 0.82 ? c2 : (rng() > 0.5 ? c3 : c1),
          wob: rng() * 6.28, wobA: 0.6 + rng() * 1.8, delay: rng() * 0.22,
          ba: rng() * Math.PI * 2, bsp: H * (0.35 + rng() * 0.85), bspin: (rng() - 0.5) * 9,
        };
      });
      return {
        dur,
        draw(ctx, tau, W, H) {
          ctx.save();
          const convF = easeOut(clamp01((tau - 0.05) / convDur));
          for (const p of parts) {
            let x, y, alpha = 1, size = p.sz;
            const cf = clamp01((convF - p.delay * 0.3) / (1 - p.delay * 0.3));
            const px = p.sx + (p.tx - p.sx) * cf;
            const py = p.sy + (p.ty - p.sy) * cf;
            const wob = (1 - cf) * Math.sin(tau * 7 + p.wob) * 26 * p.wobA;
            x = px + wob; y = py + (1 - cf) * Math.cos(tau * 5 + p.wob) * 18;
            if (tau > burstAt) {
              const bt = tau - burstAt;
              x = p.tx + Math.cos(p.ba) * p.bsp * easeOut(clamp01(bt / burstDur));
              y = p.ty + Math.sin(p.ba) * p.bsp * easeOut(clamp01(bt / burstDur)) * 0.85 + 900 * bt * bt;
              alpha = Math.max(0, 1 - bt / burstDur);
              size = p.sz * (1 + bt * 0.8);
            }
            if (alpha <= 0.02) continue;
            ctx.globalAlpha = alpha; ctx.fillStyle = p.col;
            ctx.fillRect(x - size / 2, y - size / 2, size, size);
          }
          ctx.restore();
        }
      };
    },
  };

  /* ---------- mount: canvas layer driven by window.seekScene ---------- */
  function mount(spec) {
    const W = spec.orientation === 'reel' ? 1080 : 1920;
    const H = spec.orientation === 'reel' ? 1920 : 1080;
    const cv = document.createElement('canvas');
    cv.id = 'ffx-canvas';
    cv.width = W; cv.height = H;
    cv.style.cssText = 'position:fixed;inset:0;z-index:600;pointer-events:none;';
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d');

    const list = (Array.isArray(spec.fxo) ? spec.fxo : []).map((cfg, i) => {
      const rng = mulberry32(hashStr((spec.voId || 'fx') + '_' + (spec.beatIdx || 0) + '_fx' + i + '_' + (cfg.type || '')));
      const mk = EFFECTS[cfg.type];
      if (!mk) return null;
      try {
        const eff = mk(cfg, rng, W, H);
        return { at: cfg.at || 0, eff };
      } catch (e) { return null; }
    }).filter(Boolean);

    return {
      seek(t) {
        ctx.clearRect(0, 0, W, H);
        for (const e of list) {
          const tau = t - e.at;
          if (tau >= 0 && tau <= e.eff.dur) e.eff.draw(ctx, tau, W, H);
        }
      },
    };
  }

  return { mount, EFFECTS };
})();

/* ============================================================
   v5 MOTION BUILDERS (registered into rt.js BUILDERS fallback)
   ============================================================ */
window.FFBUILDERS = {

  /* 1. Cold-open glitch hook — giant word SLAM + RGB split + letterbox snap */
  hook_glitch(s) {
    const reel = s.orientation === 'reel';
    const word = String(s.word || (s.captionText || 'WAIT').split(/\s+/).slice(0, 4).join(' ')).toUpperCase();
    const fs = reel ? Math.min(178, Math.round(1160 / Math.max(4, word.length)) + 66) : 190;
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:var(--bg0);overflow:hidden">
        <div id="hgGrid" style="position:absolute;inset:-60px;background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:64px 64px;opacity:0"></div>
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:34px">
          <div id="hgK" class="mono" style="font-size:${reel ? 25 : 19}px;letter-spacing:.58em;color:var(--danger);opacity:0">${s.kicker || '// ATTENTION REQUIRED'}</div>
          <div id="hgW" style="position:relative">
            <div id="hgMain" class="anton" style="position:relative;z-index:2;font-size:${fs}px;line-height:.94;color:var(--text);opacity:0">${word}</div>
            <div id="hgR" class="anton" style="position:absolute;inset:0;z-index:1;font-size:${fs}px;line-height:.94;color:var(--danger);opacity:0;mix-blend-mode:screen">${word}</div>
            <div id="hgC" class="anton" style="position:absolute;inset:0;z-index:1;font-size:${fs}px;line-height:.94;color:var(--accent);opacity:0;mix-blend-mode:screen">${word}</div>
          </div>
          <div id="hgSub" class="mono" style="font-size:${reel ? 24 : 18}px;letter-spacing:.34em;color:var(--muted);opacity:0">${s.sub || 'STAY WITH THIS ONE'}</div>
        </div>
        <div id="hgBarT" style="position:absolute;top:0;left:0;right:0;height:${reel ? 128 : 92}px;background:#010204;transform:translateY(-100%)"></div>
        <div id="hgBarB" style="position:absolute;bottom:0;left:0;right:0;height:${reel ? 128 : 92}px;background:#010204;transform:translateY(100%)"></div>
        <div id="hgFlash" style="position:absolute;inset:0;background:#fff;opacity:0"></div>
      </div>`;
    s.fxo = s.fxo || [
      { type: 'shockwave', at: 0.30, origin: [0.5, 0.5], power: 1.15 },
      { type: 'sparks', at: 0.30, origin: [0.5, 0.5], count: 54, power: 1.2 },
    ];
    const tl = gsap.timeline();
    tl.to('#hgBarT', { y: 0, duration: 0.24, ease: 'power4.out' }, 0);
    tl.to('#hgBarB', { y: 0, duration: 0.24, ease: 'power4.out' }, 0);
    tl.to('#hgGrid', { opacity: 1, duration: 0.5 }, 0.05);
    tl.fromTo('#hgK', { opacity: 0, letterSpacing: '1.2em' }, { opacity: 1, letterSpacing: '.58em', duration: 0.3, ease: 'power3.out' }, 0.06);
    mark(0.1, 'glitch');
    tl.fromTo('#hgMain', { opacity: 0, scale: 2.9, rotationZ: -3 }, { opacity: 1, scale: 1, rotationZ: 0, duration: 0.30, ease: 'power4.out' }, 0.24);
    tl.fromTo('#hgFlash', { opacity: 0 }, { opacity: 0.9, duration: 0.05 }, 0.24);
    tl.to('#hgFlash', { opacity: 0, duration: 0.30, ease: 'power2.out' }, 0.30);
    mark(0.26, 'deep_boom');
    camImpact(tl, 0.26, 1.35);
    /* RGB split glitch flicker */
    const flick = (sel, dx) => {
      tl.fromTo(sel, { opacity: 0.85, x: dx }, { x: dx * 0.4, duration: 0.05, ease: 'none' }, 0.26);
      tl.to(sel, { x: -dx, duration: 0.05 }, 0.31); tl.to(sel, { x: dx * 0.6, duration: 0.04 }, 0.36);
      tl.to(sel, { opacity: 0.35, x: dx * 0.2, duration: 0.06 }, 0.42);
      tl.to(sel, { opacity: 0, duration: 0.16 }, 0.62);
    };
    flick('#hgR', 22); flick('#hgC', -22);
    for (let i = 0; i < 5; i++) {
      tl.set('#hgMain', { skewX: i % 2 ? 7 : -7, x: i % 2 ? 14 : -14 }, 0.28 + i * 0.045);
    }
    tl.set('#hgMain', { skewX: 0, x: 0 }, 0.52);
    tl.fromTo('#hgSub', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.34, ease: 'power3.out' }, 0.66);
    mark(0.68, 'whoosh_snap');
    tl.to('#hgW', { scale: 1.035, duration: Math.max(0.4, s.dur - 1.1), ease: 'none' }, 0.9);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 2. Question hook — orbiting ? glyphs + sweeping countdown ring */
  hook_question(s) {
    const reel = s.orientation === 'reel';
    const q = s.question || (s.captionText || 'IS THIS YOU?').replace(/\?+$/, '?');
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:radial-gradient(120% 100% at 50% 0%,var(--bg1),var(--bg0) 70%);overflow:hidden">
        <div id="hqOrbit" style="position:absolute;left:50%;top:50%;width:${reel ? 980 : 1150}px;height:${reel ? 980 : 1150}px;margin:-${reel ? 490 : 575}px 0 0 -${reel ? 490 : 575}px;border:1px dashed var(--grid);border-radius:50%"></div>
        ${Array.from({ length: 6 }, (_, i) => `<div class="hqQ anton" style="position:absolute;left:50%;top:50%;font-size:${46 + (i % 3) * 26}px;color:${i % 2 ? 'var(--accent2)' : 'var(--accent)'};opacity:${0.16 + (i % 3) * 0.09}">?</div>`).join('')}
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:30px;padding:0 ${reel ? 70 : 160}px;text-align:center">
          <div id="hqK" class="kicker" style="opacity:0">${s.kicker || 'QUICK QUESTION'}</div>
          <div id="hqQ" class="anton" style="font-size:${reel ? (q.length > 30 ? 96 : 124) : 120}px;line-height:1.02;color:var(--text);opacity:0">${q}</div>
          <svg id="hqRing" width="118" height="118" viewBox="0 0 118 118" style="opacity:0">
            <circle cx="59" cy="59" r="52" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="6"/>
            <circle id="hqArc" cx="59" cy="59" r="52" fill="none" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 59 59)"/>
          </svg>
          <div id="hqChip" class="pill" style="opacity:0">${s.chip || 'ANSWER IN 3 SECONDS'}</div>
        </div>
      </div>`;
    s.fxo = s.fxo || [{ type: 'bokeh', at: 0, count: 18, dur: s.dur + 1 }];
    const tl = gsap.timeline();
    tl.fromTo('#hqK', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3 }, 0.08);
    tl.fromTo('#hqQ', { opacity: 0, scale: 0.9, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: 0.42, ease: 'back.out(1.5)' }, 0.18);
    mark(0.2, 'chime_reveal');
    const qs = document.querySelectorAll('.hqQ');
    qs.forEach((el, i) => {
      const R = (reel ? 490 : 575);
      const sp = 0.5 + (i % 3) * 0.22, a0 = (i / qs.length) * Math.PI * 2;
      const o = { a: a0 };
      tl.to(o, {
        a: a0 + Math.PI * 2 * 2.2, duration: s.dur + 1, ease: 'none',
        onUpdate: () => { el.style.transform = `translate(${Math.cos(o.a) * R * 0.92 - 14}px, ${Math.sin(o.a) * R * 0.92 - 30}px)`; },
      }, 0);
    });
    tl.to('#hqOrbit', { rotation: 360, duration: 24, ease: 'none', transformOrigin: '50% 50%' }, 0);
    tl.fromTo('#hqRing', { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' }, 0.5);
    tl.to('#hqArc', { strokeDashoffset: 0, duration: Math.min(2.2, s.dur - 0.9), ease: 'none' }, 0.62);
    mark(0.62, 'tick');
    tl.fromTo('#hqChip', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3 }, 0.86);
    mark(0.88, 'pop_ui');
    tl.to('#hqQ', { scale: 1.03, duration: s.dur - 1, ease: 'none' }, 1);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 3. Countdown 3-2-1-GO with ring sweeps */
  countdown(s) {
    const reel = s.orientation === 'reel';
    const from = Math.max(1, Number(s.from || 3));
    const per = Math.min(0.72, Math.max(0.4, (s.dur - 0.6) / (from + 0.9)));
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:var(--bg0);display:flex;align-items:center;justify-content:center;overflow:hidden">
        <div id="cdGrid" style="position:absolute;inset:-60px;background-image:radial-gradient(var(--grid) 1.5px,transparent 1.5px);background-size:46px 46px"></div>
        <div id="cdNumWrap" style="position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center">
          <svg width="${reel ? 560 : 480}" height="${reel ? 560 : 480}" viewBox="0 0 200 200" style="position:absolute">
            <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(255,255,255,.10)" stroke-width="5"/>
            <circle id="cdArc" cx="100" cy="100" r="88" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0" transform="rotate(-90 100 100)"/>
          </svg>
          <div id="cdNum" class="anton" style="font-size:${reel ? 300 : 250}px;color:var(--text)">${from}</div>
        </div>
        <div id="cdGo" class="anton" style="position:absolute;font-size:${reel ? 190 : 160}px;color:var(--accent);opacity:0;letter-spacing:.04em">${s.final || 'GO'}</div>
        <div id="cdKick" class="mono" style="position:absolute;top:${reel ? 220 : 120}px;left:0;right:0;text-align:center;font-size:${reel ? 24 : 18}px;letter-spacing:.5em;color:var(--muted);opacity:0">${s.kicker || 'STARTING'}</div>
        <div id="cdFlash" style="position:absolute;inset:0;background:var(--accent);opacity:0"></div>
      </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#cdKick', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3 }, 0.05);
    for (let i = 0; i < from; i++) {
      const at = 0.12 + i * per;
      tl.set('#cdNum', { textContent: String(from - i) }, at - 0.001);
      tl.fromTo('#cdNum', { scale: 1.7, opacity: 0.4, color: 'var(--accent-l)' }, { scale: 1, opacity: 1, color: 'var(--text)', duration: per * 0.5, ease: 'power4.out' }, at);
      tl.fromTo('#cdArc', { strokeDashoffset: 0 }, { strokeDashoffset: 100, duration: per * 0.96, ease: 'none' }, at);
      mark(at + 0.02, 'countdown_beep');
      camImpact(tl, at, 0.5);
    }
    const goAt = 0.12 + from * per;
    tl.to('#cdNumWrap', { opacity: 0, scale: 0.7, duration: 0.2, ease: 'power3.in' }, goAt - 0.06);
    tl.fromTo('#cdGo', { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2.4)' }, goAt);
    tl.fromTo('#cdFlash', { opacity: 0 }, { opacity: 0.5, duration: 0.06 }, goAt);
    tl.to('#cdFlash', { opacity: 0, duration: 0.3 }, goAt + 0.06);
    mark(goAt, 'deep_boom'); mark(goAt + 0.02, 'power_chord');
    camImpact(tl, goAt, 1.5);
    tl.to('#cdGo', { scale: 1.06, duration: Math.max(0.3, s.dur - goAt - 0.4), ease: 'none' }, goAt + 0.35);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 4. Cinematic title drop with squash, floor reflection, light leak */
  title_drop(s) {
    const reel = s.orientation === 'reel';
    const lines = s.lines || [(s.title || (s.captionText || 'TITLE').toUpperCase()).split(/\s+/).slice(0, 3).join(' ')];
    const fs = reel ? (lines.length > 1 ? 128 : 156) : 150;
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,#01030A 0%,var(--bg0) 46%,var(--bg1) 100%);overflow:hidden">
        <div id="tdBarT" style="position:absolute;top:0;left:0;right:0;height:0;background:#000"></div>
        <div id="tdBarB" style="position:absolute;bottom:0;left:0;right:0;height:0;background:#000"></div>
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column">
          <div id="tdWrap" style="text-align:center;transform:translateY(-${reel ? 140 : 90}px)">
            <div id="tdK" class="kicker" style="opacity:0;margin-bottom:22px">${s.kicker || 'PRESENTED BY ' + (s.brandName || '')}</div>
            <div id="tdT1" class="anton" style="font-size:${fs}px;line-height:.98;color:var(--text);opacity:0;filter:blur(6px)">${lines[0]}</div>
            ${lines[1] ? `<div id="tdT2" class="anton" style="font-size:${fs}px;line-height:.98;color:var(--accent);opacity:0;filter:blur(6px)">${lines[1]}</div>` : ''}
            ${lines.length === 1 ? `<div id="tdRef" class="anton" style="font-size:${fs}px;line-height:.98;color:var(--text);opacity:0;transform:scaleY(-0.5);-webkit-mask-image:linear-gradient(180deg,rgba(0,0,0,.5),transparent 72%)">${lines[0]}</div>` : ''}
            <div id="tdDiv" class="divline" style="width:0;margin:${reel ? 34 : 26}px auto 0"></div>
            <div id="tdSub" class="mono" style="font-size:${reel ? 24 : 19}px;letter-spacing:.4em;color:var(--muted);opacity:0;margin-top:${reel ? 26 : 20}px">${s.sub || ''}</div>
          </div>
        </div>
        <div id="tdFloor" style="position:absolute;left:0;right:0;bottom:0;height:${reel ? 240 : 190}px;background:linear-gradient(0deg,rgba(0,0,0,.6),transparent)"></div>
      </div>`;
    s.fxo = s.fxo || [{ type: 'lightLeak', at: 0.35, dur: 2.4 }];
    const tl = gsap.timeline();
    tl.to('#tdBarT', { height: reel ? 150 : 104, duration: 0.5, ease: 'power3.inOut' }, 0);
    tl.to('#tdBarB', { height: reel ? 150 : 104, duration: 0.5, ease: 'power3.inOut' }, 0);
    tl.fromTo('#tdT1', { opacity: 0, y: -560, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.44, ease: 'power4.in' }, 0.42);
    if (lines[1]) tl.fromTo('#tdT2', { opacity: 0, y: -700, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.44, ease: 'power4.in' }, 0.47);
    tl.fromTo('#tdT1', { scaleY: 1 }, { scaleY: 0.86, duration: 0.09, ease: 'power2.out', transformOrigin: '50% 100%' }, 0.86);
    tl.to('#tdT1', { scaleY: 1, duration: 0.34, ease: 'elastic.out(1, 0.42)' }, 0.95);
    if (lines[1]) { tl.fromTo('#tdT2', { scaleY: 1 }, { scaleY: 0.86, duration: 0.09, transformOrigin: '50% 100%' }, 0.9); tl.to('#tdT2', { scaleY: 1, duration: 0.34, ease: 'elastic.out(1, 0.42)' }, 0.99); }
    mark(0.88, 'deep_boom');
    camImpact(tl, 0.88, 1.6);
    if (lines.length === 1) tl.fromTo('#tdRef', { opacity: 0.22 }, { opacity: 0.07, duration: 1.1, ease: 'power2.out' }, 0.95);
    tl.fromTo('#tdK', { opacity: 0, letterSpacing: '0.9em' }, { opacity: 1, letterSpacing: '.32em', duration: 0.5, ease: 'power3.out' }, 1.0);
    tl.to('#tdDiv', { width: Math.min(560, (reel ? 700 : 900)), duration: 0.5, ease: 'power2.inOut' }, 1.12);
    tl.fromTo('#tdSub', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4 }, 1.3);
    mark(1.32, 'chime_reveal');
    tl.to('#tdWrap', { scale: 1.02, duration: Math.max(0.4, s.dur - 1.8), ease: 'none' }, 1.5);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 5. Kinetic words — full-screen rapid word slams */
  kinetic_words(s) {
    const reel = s.orientation === 'reel';
    const words = (s.words && s.words.length ? s.words : (s.captionText || '').split(/\s+/)).map(w => String(w).toUpperCase()).filter(Boolean).slice(0, 8);
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:var(--bg0);overflow:hidden">
        <div id="kwBg" style="position:absolute;inset:0;background:radial-gradient(80% 60% at 50% 50%,var(--panel),var(--bg0) 75%)"></div>
        <div id="kwSlot" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 ${reel ? 64 : 140}px"></div>
        <div id="kwFlash" style="position:absolute;inset:0;background:var(--accent);opacity:0;mix-blend-mode:overlay"></div>
        <div id="kwK" class="mono" style="position:absolute;top:${reel ? 220 : 130}px;left:0;right:0;text-align:center;font-size:${reel ? 23 : 18}px;letter-spacing:.5em;color:var(--muted);opacity:0">${s.kicker || ''}</div>
      </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#kwK', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.05);
    const slot = () => document.getElementById('kwSlot');
    const holdEach = Math.max(0.34, (s.dur - 0.5) / words.length - 0.2);
    words.forEach((w, i) => {
      const at = 0.12 + i * (holdEach + 0.2);
      const fs = Math.min(reel ? 172 : 180, Math.round((reel ? 1000 : 1500) / Math.max(3, w.length)) + 40);
      const emph = /\d/.test(w) || /^[A-Z0-9]+$/.test(w);
      tl.call(() => {
        slot().innerHTML = `<div class="kwW anton" style="font-size:${fs}px;line-height:.98;color:${emph ? 'var(--accent)' : 'var(--text)'};opacity:0">${w}</div>`;
      }, null, at);
      tl.fromTo('.kwW', { opacity: 0, scale: 2.5, rotationZ: i % 2 ? 2.5 : -2.5 }, { opacity: 1, scale: 1, rotationZ: 0, duration: 0.13, ease: 'power4.out' }, at + 0.001);
      tl.fromTo('#kwFlash', { opacity: 0.5 }, { opacity: 0, duration: 0.16, ease: 'power2.out' }, at + 0.001);
      mark(at + 0.02, i === words.length - 1 ? 'power_chord' : 'hi_tick');
      camImpact(tl, at + 0.02, i === words.length - 1 ? 1.2 : 0.55);
      if (i < words.length - 1) {
        tl.to('.kwW', { opacity: 0, scale: 0.6, y: -40, duration: 0.12, ease: 'power2.in' }, at + holdEach + 0.1);
      } else {
        tl.fromTo('.kwW', { textShadow: '0 0 0px rgba(0,0,0,0)' }, { textShadow: '0 0 44px var(--accent)', duration: 0.4, repeat: 2, yoyo: true }, at + holdEach);
      }
    });
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 6. Shatter text — particles converge into a word, hold, then EXPLODE */
  shatter_text(s) {
    const reel = s.orientation === 'reel';
    const word = String(s.word || (s.captionText || 'PROBLEM').split(/\s+/).slice(0, 4).join(' ')).toUpperCase();
    const burstAt = s.burstAt != null ? s.burstAt : Math.max(1.4, s.dur - 1.05);
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:var(--bg0);overflow:hidden">
        <div id="stGrid" style="position:absolute;inset:-60px;background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:72px 72px"></div>
        <div id="stK" class="kicker" style="position:absolute;top:${reel ? 230 : 130}px;left:0;right:0;text-align:center;opacity:0">${s.kicker || 'WATCH THIS'}</div>
        <div id="stSub" class="mono" style="position:absolute;bottom:${reel ? 300 : 170}px;left:0;right:0;text-align:center;font-size:${reel ? 24 : 19}px;letter-spacing:.34em;color:var(--muted);opacity:0">${s.sub || ''}</div>
        <div id="stFlash" style="position:absolute;inset:0;background:var(--accent);opacity:0;mix-blend-mode:screen"></div>
      </div>`;
    s.fxo = s.fxo || [{ type: 'textShatter', text: word, at: 0.12, convDur: 0.85, holdDur: 1.0, burstAt, burstDur: 1.05 }];
    const tl = gsap.timeline();
    tl.fromTo('#stK', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.3 }, 0.08);
    tl.fromTo('#stSub', { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.9);
    mark(0.98, 'crystal_ping');
    const bAt = burstAt;
    tl.fromTo('#stFlash', { opacity: 0 }, { opacity: 0.55, duration: 0.06 }, bAt);
    tl.to('#stFlash', { opacity: 0, duration: 0.34 }, bAt + 0.06);
    mark(bAt, 'zap_glitch'); mark(bAt + 0.02, 'impact');
    camImpact(tl, bAt, 1.5);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 7. Physics drop — matter.js pre-baked simulation (deterministic) */
  physics_drop(s) {
    const reel = s.orientation === 'reel';
    const W = reel ? 1080 : 1920, H = reel ? 1920 : 1080;
    const chips = (s.chips && s.chips.length ? s.chips : ['INSTANT', 'ROOT', 'DOCKER', 'GPU', 'ANY OS', '1-CLICK']).slice(0, 9);
    const rng = (typeof mkRng === 'function') ? mkRng((s.voId || 'ph') + '_' + (s.beatIdx || 0) + '_phys') : Math.random;
    const CW = Math.min(360, W * 0.36), CH = 88;
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:var(--bg0);overflow:hidden">
        <div style="position:absolute;inset:-60px;background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:72px 72px"></div>
        <div id="phK" class="kicker" style="position:absolute;top:${reel ? 210 : 120}px;left:0;right:0;text-align:center;opacity:0;font-size:26px">${s.kicker || 'JUST DROP IT IN'}</div>
        <div id="phSlot" style="position:absolute;inset:0"></div>
        <div id="phFloor" style="position:absolute;left:0;right:0;bottom:${reel ? 250 : 150}px;height:4px;background:linear-gradient(90deg,transparent,var(--accent),transparent);box-shadow:0 0 22px var(--accent);opacity:0"></div>
        <div id="phGlow" style="position:absolute;left:0;right:0;bottom:0;height:${reel ? 260 : 160}px;background:linear-gradient(0deg,rgba(0,0,0,.55),transparent);opacity:0"></div>
      </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#phK', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3 }, 0.06);
    tl.to(['#phFloor', '#phGlow'], { opacity: 1, duration: 0.4 }, 0.1);

    const slot = document.getElementById('phSlot');
    const els = chips.map((c) => {
      const el = document.createElement('div');
      el.className = 'phChip mono';
      el.textContent = c;
      el.style.cssText = `position:absolute;left:0;top:0;padding:22px 30px;font-size:30px;letter-spacing:.12em;color:var(--text);background:linear-gradient(165deg,rgba(16,29,52,.94),rgba(9,16,30,.92));border:1px solid var(--accent);border-left:5px solid var(--accent);border-radius:12px;box-shadow:0 18px 44px rgba(0,0,0,.5);white-space:nowrap;will-change:transform`;
      slot.appendChild(el);
      return el;
    });

    if (window.Matter) {
      const M = window.Matter;
      const engine = M.Engine.create({ gravity: { x: 0, y: 1.35 } });
      const floorY = H - (reel ? 252 : 152);
      const bodies = chips.map((c, i) => M.Bodies.rectangle(
        W * (0.24 + rng() * 0.52), -130 - i * (95 + rng() * 75), CW, CH,
        { restitution: 0.56, friction: 0.05, frictionAir: 0.008, angle: (rng() - 0.5) * 0.5 }
      ));
      M.Composite.add(engine.world, bodies);
      M.Composite.add(engine.world, [
        M.Bodies.rectangle(W / 2, floorY + 60, W * 2, 120, { isStatic: true }),
        M.Bodies.rectangle(-80, H / 2, 120, H * 3, { isStatic: true }),
        M.Bodies.rectangle(W + 80, H / 2, 120, H * 3, { isStatic: true }),
      ]);
      const STEPS = Math.round(Math.min(s.dur * 0.92, 2.6) * 60);
      const frames = [];
      for (let k = 0; k < STEPS; k++) {
        M.Engine.update(engine, 1000 / 60);
        frames.push(bodies.map(b => [b.position.x, b.position.y, b.angle]));
      }
      const prox = { p: 0 };
      tl.to(prox, {
        p: 1, duration: (STEPS / 60), ease: 'none',
        onUpdate: () => {
          const fp = prox.p * (STEPS - 1);
          const i0 = Math.min(STEPS - 1, Math.floor(fp)), fr = fp - i0;
          const i1 = Math.min(STEPS - 1, i0 + 1);
          els.forEach((el, j) => {
            const a = frames[i0][j], b = frames[i1][j];
            const x = a[0] + (b[0] - a[0]) * fr - CW / 2;
            const y = a[1] + (b[1] - a[1]) * fr - CH / 2;
            const ang = a[2] + (b[2] - a[2]) * fr;
            el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${ang.toFixed(3)}rad)`;
          });
        },
      }, 0.1);
      const settleT = 0.1 + STEPS / 60;
      mark(0.35, 'servo_move'); mark(0.9, 'pop_ui');
      const accCol = (typeof cssVarCol === 'function') ? cssVarCol('--accent', '#22D3EE') : '#22D3EE';
      tl.to(els[els.length - 1], { boxShadow: `0 0 54px ${accCol}`, duration: 0.3 }, settleT);
    } else {
      /* deterministic fallback: staggered elastic drop */
      els.forEach((el, i) => {
        const x = W * (0.14 + (i % 2) * 0.5) + rng() * 60;
        tl.fromTo(el, { x, y: -180, rotation: (rng() - 0.5) * 0.4, opacity: 0 },
          { y: H - (reel ? 460 : 300) - i * 34, opacity: 1, duration: 0.7, ease: 'bounce.out' }, 0.12 + i * 0.14);
      });
    }
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 8. Bento feature grid — cells pop with icons + sheen */
  feature_grid(s) {
    const reel = s.orientation === 'reel';
    const cells = (s.cells && s.cells.length ? s.cells : [
      { icon: 'cpu', t: 'RAW POWER', d: '8-128 vCPU' },
      { icon: 'zap', t: '10s BOOT', d: 'instant spawn' },
      { icon: 'globe', t: 'ANY OS', d: 'linux / mac / win' },
      { icon: 'terminal', t: 'ROOT SHELL', d: 'full control' },
      { icon: 'cloud', t: 'API + CLI', d: 'agent native' },
      { icon: 'shield', t: 'SOC 2', d: 'enterprise ready' },
    ]).slice(0, 6);
    const ICONS = {
      cpu: '<rect x="7" y="7" width="34" height="34" rx="4"/><rect x="16" y="16" width="16" height="16"/><path d="M14 2v5M22 2v5M30 2v5M38 2v5M14 41v5M22 41v5M30 41v5M38 41v5M2 14h5M2 22h5M2 30h5M2 38h5M41 14h5M41 22h5M41 30h5M41 38h5"/>',
      zap: '<path d="M26 3 8 27h13l-3 18 20-26H24l2-16z"/>',
      globe: '<circle cx="24" cy="24" r="21"/><path d="M3 24h42M24 3c7 7 7 35 0 42-7-7-7-35 0-42z"/>',
      terminal: '<rect x="3" y="6" width="42" height="36" rx="4"/><path d="m11 17 7 7-7 7M22 31h13"/>',
      cloud: '<path d="M17 39c-7 0-13-5-13-11.5S10 16 17 16c2-6 8-10 14-8 6 2 9 7 9 11 6 0 10 4 10 9s-5 11-11 11H17z"/>',
      shield: '<path d="M24 3 42 10v12c0 12-8 19-18 23C14 41 6 34 6 22V10l18-7z"/><path d="m15 24 6 6 12-13"/>',
    };
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:var(--bg0);overflow:hidden;display:flex;align-items:center;justify-content:center;padding:${reel ? '190px 54px 330px' : '120px 150px'}">
        <div id="fgK" class="kicker" style="position:absolute;top:${reel ? 150 : 84}px;left:0;right:0;text-align:center;opacity:0;font-size:24px">${s.kicker || 'THE STACK'}</div>
        <div id="fgGrid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:${reel ? 20 : 24}px;width:100%;max-width:${reel ? 980 : 1300}px;margin:0 auto;align-content:center">
          ${cells.map((c, i) => `
            <div class="fgCell card" style="padding:${reel ? 30 : 34}px 28px;opacity:0;${i === 0 ? 'grid-column:span 2;' : ''}">
              <svg width="52" height="52" viewBox="0 0 48 48" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:${i === 0 ? 10 : 16}px">${ICONS[c.icon] || ICONS.cpu}</svg>
              <div class="anton" style="font-size:${i === 0 ? (reel ? 62 : 54) : reel ? 40 : 36}px;line-height:1;color:var(--text)">${c.t}</div>
              <div class="mono" style="font-size:${reel ? 22 : 18}px;color:var(--muted);margin-top:10px;letter-spacing:.1em">${c.d}</div>
            </div>`).join('')}
        </div>
      </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#fgK', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3 }, 0.06);
    const cellsEls = document.querySelectorAll('.fgCell');
    cellsEls.forEach((el, i) => {
      tl.fromTo(el, { opacity: 0, y: 44, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(1.8)' }, 0.16 + i * 0.1);
      if (i < 3) mark(0.18 + i * 0.1, 'pop_ui');
      addSheen(el, tl, 0.2 + i * 0.1, 0.6);
    });
    camImpact(tl, 0.2, 0.6);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 9. Quote slam — line mask reveal + stamped author */
  quote_slam(s) {
    const reel = s.orientation === 'reel';
    const q = s.quote || (s.captionText || 'This changes everything.');
    const who = s.who || s.brandName || 'THE INTERNET';
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:radial-gradient(120% 100% at 20% 0%,var(--bg1),var(--bg0) 70%);overflow:hidden;padding:${reel ? '260px 70px 380px' : '160px 190px'}">
        <div class="anton" style="position:absolute;top:${reel ? 120 : 70}px;left:${reel ? 44 : 110}px;font-size:${reel ? 300 : 240}px;color:var(--grid);line-height:1">"</div>
        <div id="qsBody" style="position:relative;font-family:'Archivo Black','Anton',sans-serif;font-size:${reel ? 74 : 68}px;line-height:1.16;color:var(--text)">${q}</div>
        <div style="display:flex;align-items:center;gap:24px;margin-top:${reel ? 46 : 36}px">
          <div id="qsBar" style="width:0;height:4px;background:var(--accent)"></div>
          <div id="qsWho" class="mono" style="font-size:${reel ? 26 : 21}px;letter-spacing:.24em;color:var(--accent);opacity:0;transform:rotate(-2deg)">${who.toUpperCase()}</div>
        </div>
      </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#qsBody', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: Math.min(1.0, s.dur * 0.4), ease: 'power3.inOut' }, 0.14);
    mark(0.16, 'paper_slide');
    tl.to('#qsBar', { width: reel ? 150 : 120, duration: 0.3, ease: 'power2.out' }, 0.5);
    tl.fromTo('#qsWho', { opacity: 0, scale: 1.8 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.3, ease: 'power4.out' }, 0.66);
    mark(0.68, 'stamp');
    camImpact(tl, 0.68, 0.8);
    tl.fromTo('#qsBody', {}, { scale: 1.015, duration: Math.max(0.4, s.dur - 1.2), ease: 'none' }, 1.05);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 10. Chip rain — anime.js staggered cascade with elastic settle */
  chip_rain(s) {
    const reel = s.orientation === 'reel';
    const chips = (s.chips && s.chips.length ? s.chips : (s.captionText || 'ONE TWO THREE').toUpperCase().split(/\s+/)).slice(0, 10);
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:var(--bg0);overflow:hidden">
        <div style="position:absolute;inset:-60px;background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:72px 72px"></div>
        <div id="crK" class="kicker" style="position:absolute;top:${reel ? 200 : 115}px;left:0;right:0;text-align:center;opacity:0;font-size:26px">${s.kicker || 'EVERYTHING INCLUDED'}</div>
        <div id="crSlot" style="position:absolute;inset:${reel ? '280px 70px 350px' : '190px 220px 210px'};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${reel ? 26 : 22}px;flex-wrap:wrap"></div>
      </div>`;
    const slot = document.getElementById('crSlot');
    const els = chips.map((c, i) => {
      const el = document.createElement('div');
      el.className = 'crChip';
      el.textContent = c;
      el.style.cssText = `font-family:'JetBrains Mono',monospace;font-size:${reel ? 33 : 27}px;letter-spacing:.14em;padding:${reel ? 20 : 16}px 34px;color:var(--text);background:rgba(12,27,51,.9);border:1px solid rgba(255,255,255,.16);border-radius:14px;box-shadow:0 14px 34px rgba(0,0,0,.5);opacity:0`;
      slot.appendChild(el);
      return el;
    });
    const tl = gsap.timeline();
    tl.fromTo('#crK', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3 }, 0.06);
    if (window.anime) {
      const anim = anime.timeline({ autoplay: false, easing: 'easeOutElastic(1, .62)' });
      els.forEach((el, i) => {
        anim.add({ targets: el, opacity: [0, 1], translateY: [-420, 0], rotate: [(i % 2 ? 14 : -14), 0], duration: 900 }, i * 90);
      });
      const prox = { p: 0 };
      tl.to(prox, { p: 1, duration: Math.max(1.4, Math.min(s.dur - 0.3, (chips.length * 0.09 + 0.9))), ease: 'none',
        onUpdate: () => anim.seek(prox.p * (chips.length * 90 + 900)) }, 0.1);
    } else {
      els.forEach((el, i) => {
        tl.fromTo(el, { opacity: 0, y: -420, rotation: i % 2 ? 14 : -14 }, { opacity: 1, y: 0, rotation: 0, duration: 0.85, ease: 'elastic.out(1, 0.62)' }, 0.1 + i * 0.09);
      });
    }
    els.forEach((el, i) => { if (i < 4) mark(0.14 + i * 0.09, 'pop_ui'); });
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 11. Stat barrage — machine-gun stat cards with counters */
  stat_barrage(s) {
    const reel = s.orientation === 'reel';
    const stats = (s.stats && s.stats.length ? s.stats : [
      { v: 10, suf: 's', lab: 'BOOT TIME' },
      { v: 117000, suf: '+', lab: 'USERS' },
      { v: 4100000, suf: '', lab: 'MACHINES' },
    ]).slice(0, 5);
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:var(--bg0);overflow:hidden;padding:${reel ? '210px 64px 340px' : '140px 170px'}">
        <div id="sbK" class="kicker" style="position:absolute;top:${reel ? 160 : 90}px;left:0;right:0;text-align:center;opacity:0">${s.kicker || 'THE NUMBERS'}</div>
        <div id="sbList" style="display:flex;flex-direction:column;gap:${reel ? 26 : 24}px;justify-content:center;height:100%"></div>
      </div>`;
    const list = document.getElementById('sbList');
    const rows = stats.map((st, i) => {
      const row = document.createElement('div');
      row.className = 'sbRow';
      row.style.cssText = `display:flex;align-items:center;gap:${reel ? 30 : 26}px;padding:${reel ? 30 : 26}px 34px;background:linear-gradient(165deg,rgba(16,29,52,.92),rgba(9,16,30,.9));border:1px solid rgba(255,255,255,.13);border-left:5px solid var(--accent);border-radius:16px;opacity:0;box-shadow:0 16px 40px rgba(0,0,0,.45)`;
      row.innerHTML = `
        <div class="sbVal anton" style="font-size:${reel ? 92 : 78}px;line-height:.95;color:var(--accent);min-width:${reel ? 330 : 300}px">0</div>
        <div class="mono" style="font-size:${reel ? 25 : 20}px;letter-spacing:.2em;color:var(--muted)">${st.lab}</div>`;
      list.appendChild(row);
      return row;
    });
    const tl = gsap.timeline();
    tl.fromTo('#sbK', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.28 }, 0.06);
    const per = Math.min(0.42, Math.max(0.24, (s.dur - 0.8) / stats.length));
    stats.forEach((st, i) => {
      const at = 0.16 + i * per;
      const row = rows[i];
      tl.fromTo(row, { opacity: 0, x: reel ? 160 : 220 }, { opacity: 1, x: 0, duration: 0.26, ease: 'power3.out' }, at);
      const valEl = row.querySelector('.sbVal');
      const fmtV = v => (st.fmt === 'compact' ? (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(0) + 'K' : v) : v.toLocaleString('en-US')) + (st.suf || '');
      counter(tl, valEl, st.v * 0.5, st.v, Math.min(0.6, per * 1.3), at + 0.08, fmtV);
      mark(at + 0.04, i === 0 ? 'swipe' : 'hi_tick');
      camImpact(tl, at + 0.04, 0.45);
    });
    const lastAt = 0.16 + (stats.length - 1) * per;
    const accCol2 = (typeof cssVarCol === 'function') ? cssVarCol('--accent', '#22D3EE') : '#22D3EE';
    tl.to(rows[stats.length - 1], { boxShadow: `0 0 60px ${accCol2}66`, duration: 0.35 }, lastAt + 0.7);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 12. Celebration CTA — confetti cannons + pulsing action chip */
  confetti_cta(s) {
    const reel = s.orientation === 'reel';
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:radial-gradient(130% 100% at 50% 0%,var(--bg1),var(--bg0) 72%);overflow:hidden">
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:${reel ? 34 : 28}px;padding:0 ${reel ? 70 : 180}px;text-align:center">
          <div id="ccK" class="kicker" style="opacity:0">${s.kicker || 'YOUR MOVE'}</div>
          <div id="ccT" class="anton" style="font-size:${reel ? (String(s.title || 'GO').length > 14 ? 100 : 132) : 120}px;line-height:1;color:var(--text);opacity:0">${s.title || 'GET STARTED'}</div>
          <div id="ccUrl" class="mono" style="position:relative;font-size:${reel ? 40 : 32}px;letter-spacing:.12em;color:var(--bg0);background:var(--accent);padding:${reel ? 22 : 18}px 44px;border-radius:14px;opacity:0;box-shadow:0 18px 50px rgba(0,0,0,.5);overflow:hidden">${s.url || 'instabox.sh'}</div>
          <div id="ccChip" class="pill" style="opacity:0">${s.chip || 'TAP THE LINK IN BIO'}</div>
        </div>
        <div id="ccArrows" style="position:absolute;bottom:${reel ? 170 : 110}px;left:0;right:0;display:flex;justify-content:center;gap:10px;opacity:0">
          ${Array.from({ length: 3 }, () => `<div class="ccArr" style="width:0;height:0;border-left:16px solid transparent;border-right:16px solid transparent;border-bottom:24px solid var(--accent)"></div>`).join('')}
        </div>
      </div>`;
    s.fxo = s.fxo || [
      { type: 'confetti', at: 0.34, mode: 'cannons', count: 170, dur: 2.8, power: 1.15 },
      { type: 'confetti', at: Math.min(1.3, s.dur - 1.2), mode: 'rain', count: 90, dur: 2.0 },
      { type: 'sparks', at: 0.34, origin: [0.5, 0.62], count: 40 },
    ];
    const tl = gsap.timeline();
    tl.fromTo('#ccK', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.3 }, 0.08);
    tl.fromTo('#ccT', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.9)' }, 0.2);
    mark(0.22, 'power_chord');
    camImpact(tl, 0.22, 1.1);
    tl.fromTo('#ccUrl', { opacity: 0, y: 30, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.36, ease: 'back.out(2.2)' }, 0.5);
    mark(0.52, 'coin');
    addSheen(document.getElementById('ccUrl'), tl, 0.85, 0.9);
    tl.fromTo('#ccChip', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3 }, 0.78);
    mark(0.8, 'sparkle_accent');
    tl.fromTo('#ccArrows', { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.9);
    document.querySelectorAll('.ccArr').forEach((a, i) => {
      tl.fromTo(a, { y: 0, opacity: 0.9 }, { y: 14, opacity: 0.2, duration: 0.42, ease: 'power1.in', repeat: Math.max(1, Math.floor((s.dur - 1.2) / 0.42)) }, 0.9 + i * 0.14);
    });
    tl.to('#ccUrl', { scale: 1.045, duration: 0.4, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 1.15);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 13. Outro card — premium end slate: logo assembly, letter stagger, marquee */
  outro_card(s) {
    const reel = s.orientation === 'reel';
    const brand = String(s.name || s.brandName || 'FRAMEFLOW').toUpperCase();
    const tag = s.tag || (s.theme && s.theme.tagline) || 'MOTION VIDEOS ON AUTOPILOT';
    const handle = s.handle || '@instabox';
    const words = (s.marquee && s.marquee.length ? s.marquee : ['CLOUD', 'MACHINES', 'AGENTS', 'INSTANT', 'SCALE']);
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:radial-gradient(125% 95% at 50% 20%,var(--bg1),var(--bg0) 74%);overflow:hidden">
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:${reel ? 36 : 30}px">
          <div id="ocLogo" style="position:relative;width:${reel ? 190 : 170}px;height:${reel ? 190 : 170}px">
            ${['tl', 'tr', 'bl', 'br'].map(q => `<div class="ocQ anton" data-q="${q}" style="position:absolute;width:46%;height:46%;background:${q === 'tl' || q === 'br' ? 'var(--accent)' : 'var(--panel2)'};border-radius:14px;opacity:0;${q === 'tl' ? 'left:0;top:0' : q === 'tr' ? 'right:0;top:0' : q === 'bl' ? 'left:0;bottom:0' : 'right:0;bottom:0'}"></div>`).join('')}
            <div id="ocF" class="anton" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(0);font-size:${reel ? 74 : 64}px;color:var(--bg0);z-index:2">FF</div>
          </div>
          <div id="ocName" style="display:flex;gap:2px">${brand.split('').map(ch => `<span class="ocL anton" style="font-size:${reel ? 84 : 76}px;color:var(--text);opacity:0;display:inline-block">${ch}</span>`).join('')}</div>
          <div id="ocDiv" class="divline" style="width:0"></div>
          <div id="ocTag" class="mono" style="font-size:${reel ? 25 : 20}px;letter-spacing:.38em;color:var(--accent);opacity:0">${tag}</div>
          <div id="ocHandle" class="pill" style="opacity:0">${handle}</div>
        </div>
        <div id="ocMqWrap" style="position:absolute;bottom:${reel ? 210 : 118}px;left:0;right:0;overflow:hidden;opacity:0;border-top:1px solid rgba(255,255,255,.09);border-bottom:1px solid rgba(255,255,255,.09);padding:${reel ? 22 : 16}px 0">
          <div id="ocMq" class="anton" style="display:flex;gap:44px;white-space:nowrap;font-size:${reel ? 40 : 30}px;color:var(--muted);letter-spacing:.08em">${[...words, ...words, ...words].map(w => `<span>${w} <span style="color:var(--accent)">//</span></span>`).join('')}</div>
        </div>
      </div>`;
    s.fxo = s.fxo || [
      { type: 'bokeh', at: 0, count: 16, dur: s.dur + 1 },
      { type: 'lightLeak', at: 0.5, dur: 2.8 },
    ];
    const tl = gsap.timeline();
    tl.fromTo('.ocQ[data-q="tl"]', { opacity: 0, x: -220, y: -220 }, { opacity: 1, x: 0, y: 0, duration: 0.4, ease: 'power3.out' }, 0.1);
    tl.fromTo('.ocQ[data-q="br"]', { opacity: 0, x: 220, y: 220 }, { opacity: 1, x: 0, y: 0, duration: 0.4, ease: 'power3.out' }, 0.1);
    tl.fromTo('.ocQ[data-q="tr"]', { opacity: 0, x: 220, y: -220 }, { opacity: 1, x: 0, y: 0, duration: 0.4, ease: 'power3.out' }, 0.2);
    tl.fromTo('.ocQ[data-q="bl"]', { opacity: 0, x: -220, y: 220 }, { opacity: 1, x: 0, y: 0, duration: 0.4, ease: 'power3.out' }, 0.2);
    mark(0.12, 'machine_boot');
    tl.fromTo('#ocF', { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.42, ease: 'back.out(2.4)' }, 0.44);
    mark(0.46, 'chime_reveal');
    camImpact(tl, 0.46, 0.9);
    tl.to('#ocLogo', { rotation: 2.5, duration: 3, ease: 'sine.inOut' }, 0.8);
    document.querySelectorAll('.ocL').forEach((el, i) => {
      tl.fromTo(el, { opacity: 0, y: 44, rotation: 6 }, { opacity: 1, y: 0, rotation: 0, duration: 0.3, ease: 'back.out(2)' }, 0.62 + i * 0.05);
    });
    tl.to('#ocDiv', { width: reel ? 480 : 560, duration: 0.5, ease: 'power2.inOut' }, 1.1);
    tl.fromTo('#ocTag', { opacity: 0, letterSpacing: '0.8em' }, { opacity: 1, letterSpacing: '.38em', duration: 0.5, ease: 'power3.out' }, 1.25);
    tl.fromTo('#ocHandle', { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.32, ease: 'back.out(2.2)' }, 1.45);
    mark(1.47, 'sparkle_accent');
    tl.fromTo('#ocMqWrap', { opacity: 0 }, { opacity: 1, duration: 0.35 }, 1.55);
    const mq = document.getElementById('ocMq');
    const mqW = mq.scrollWidth / 3;
    const o = { x: 0 };
    tl.to(o, { x: -mqW, duration: Math.max(2, (s.dur - 1.7)), ease: 'none', onUpdate: () => mq.style.transform = `translateX(${o.x.toFixed(1)}px)` }, 1.6);
    tl.to('#ocHandle', { scale: 1.05, duration: 0.35, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 1.8);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* 14. Logo reveal — particles converge into brand text + ring draw */
  logo_reveal(s) {
    const reel = s.orientation === 'reel';
    const word = String(s.word || (s.brandName || 'INSTABOX')).toUpperCase();
    stage().innerHTML = `
      <div style="position:absolute;inset:0;background:var(--bg0);overflow:hidden">
        <div id="lrGrid" style="position:absolute;inset:-60px;background-image:radial-gradient(var(--grid) 1.5px,transparent 1.5px);background-size:52px 52px"></div>
        <svg width="${reel ? 760 : 700}" height="${reel ? 760 : 700}" viewBox="0 0 200 200" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)">
          <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="1.4"/>
          <circle id="lrArc" cx="100" cy="100" r="92" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 100 100)"/>
        </svg>
        <div id="lrSub" class="mono" style="position:absolute;bottom:${reel ? 330 : 190}px;left:0;right:0;text-align:center;font-size:${reel ? 25 : 20}px;letter-spacing:.42em;color:var(--muted);opacity:0">${s.sub || 'CLOUD COMPUTERS FOR AI AGENTS'}</div>
        <div id="lrFlash" style="position:absolute;inset:0;background:var(--accent);opacity:0;mix-blend-mode:screen"></div>
      </div>`;
    s.fxo = s.fxo || [{ type: 'textShatter', text: word, at: 0.1, convDur: 1.05, holdDur: Math.max(1.2, s.dur - 1.6), noBurst: true }];
    const tl = gsap.timeline();
    tl.fromTo('#lrGrid', { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0);
    tl.to('#lrArc', { strokeDashoffset: 0, duration: Math.min(2.2, s.dur - 0.8), ease: 'power2.inOut' }, 0.2);
    tl.fromTo('#lrSub', { opacity: 0, letterSpacing: '0.9em' }, { opacity: 1, letterSpacing: '.42em', duration: 0.6, ease: 'power3.out' }, 1.15);
    mark(1.15, 'crystal_ping'); mark(0.35, 'neon_hum');
    tl.fromTo('#lrFlash', { opacity: 0 }, { opacity: 0.3, duration: 0.08 }, 1.1);
    tl.to('#lrFlash', { opacity: 0, duration: 0.5 }, 1.18);
    camImpact(tl, 1.1, 0.7);
    tl.to({}, { duration: s.dur });
    return tl;
  },
};
