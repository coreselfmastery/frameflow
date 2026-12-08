/* main.js — stage 3 motion build for the 2-min vertical demo.
 * The sandbox in action: kit premade modules (Particles, KineticType,
 * countUp/barRace/flowDiagram/timerRing, TransitionRouter, svg2scene)
 * + bespoke renderer code where scenes demand it (AGENTS.md §5). */

import { Particles } from '/video-studio-pro/recipes/particles.js';
import { KineticType } from '/video-studio-pro/recipes/kinetic_type.js';
import { countUp, drawOnLineChart, barRace, timerRing, flowDiagram } from '/video-studio-pro/recipes/data_viz.js';
import { TransitionRouter, EASE } from '/video-studio-pro/transitions/transitions.js';
import { svg2scene } from '/video-studio-pro/openpencil/svg2scene.js';

const stage = document.querySelector('#stage');
const AC = '#4f8cff', AC2 = '#2de0a5', TXT = '#e8eefc';
const springOut = EASE.springOut, settle = EASE.settle;

// timeline: prefer the fresh build output; fall back to the committed reference copy
let TL;
try { TL = await (await fetch('/demo/2min_vertical/build/timeline.json')).json(); }
catch { TL = await (await fetch('/demo/2min_vertical/timeline.json')).json(); }
const router = new TransitionRouter({ transitions: { tech: ['whipPan', 'zoomBlurPush', 'glitchSlice'] } });

const wait = (ms) => new Promise(r => setTimeout(r, ms));
const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };

/* ─── scene factory ─────────────────────────────────────────────── */
function makeScene(s) {
  const sc = el(`<section class="scene"></section>`);
  // depth layers: two drifting glow orbs (never dead-black, never static)
  sc.appendChild(el(`<div class="orb"></div>`));
  sc.appendChild(el(`<div class="orb b"></div>`));
  let pc = null;
  if (s.args.p) {
    const cv = el(`<canvas class="bg"></canvas>`);
    sc.appendChild(cv);
    pc = new Particles(cv, { seed: 42 + s.start });
    pc.run(s.args.p, { density: s.args.p === 'codeRain' ? 1.0 : 1.2, speed: 1.15 });
  }
  const content = el(`<div class="content"></div>`);
  sc.appendChild(content);
  stage.appendChild(sc);
  // camera breath: nothing static, ever (3-Second Rule)
  sc.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }], { duration: s.duration * 1000, easing: 'linear' });
  sc.firstElementChild.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(60px,-40px) scale(1.12)' }],
    { duration: s.duration * 1000, easing: 'linear' });
  sc.children[1].animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-70px,50px) scale(1.18)' }],
    { duration: s.duration * 1000, easing: 'linear' });
  if (s.interrupt) {
    sc.animate([{ filter: 'brightness(2)' }, { filter: 'brightness(1)' }], { duration: 300 });
  }
  return { sc, content, pc };
}

/* ─── renderers ─────────────────────────────────────────────────── */
const R = {};

R.punchHeadline = async (c, s, a) => {
  let i = 0;
  for (const w of a.words) {
    const big = el(`<div class="big" style="font-size:${w.length > 14 ? 66 : 104}px">${w}</div>`);
    big.style.opacity = '0';
    c.appendChild(big);
    big.animate([
      { opacity: 0, transform: `scale(2.2) rotate(${i % 2 ? 3 : -3}deg)`, filter: 'blur(18px)' },
      { opacity: 1, transform: 'scale(1) rotate(0)', filter: 'blur(0)' },
    ], { duration: 420, easing: springOut, fill: 'forwards' });
    await wait(a.words.length > 2 ? 700 : 800);
    i++;
  }
  if (a.chip) {
    const chip = el(`<div class="chip glow">${a.chip}</div>`);
    c.appendChild(chip);
    chip.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: springOut, fill: 'forwards' });
  }
};

R.kinetic = async (c, s, a) => {
  const holder = el(`<div class="med"></div>`);
  c.appendChild(holder);
  const k = new KineticType(holder, { accent: AC, text: TXT });
  k.split(s.vo);
  await k.cascade();
  // word-level karaoke on the master clock (word timestamps from the timeline)
  const rel = s.words.map(w => ({ ...w, start: w.start - s.vo_start, end: w.end - s.vo_start }));
  setTimeout(() => k.speak(rel), Math.max(0, (s.vo_start - s.start) * 1000));
  const pw = (a.punch || []).map(p => s.words.findIndex(w => w.word.toLowerCase().replace(/[^a-z0-9%]/g, '') === p.toLowerCase()));
  const firstPunch = Math.min(...pw.filter(i => i >= 0).map(i => s.words[i]?.start ?? 1e9));
  if (isFinite(firstPunch)) {
    setTimeout(() => k.punchWords(a.punch, { scale: 1.45 }), (firstPunch - s.start) * 1000);
  }
};

R.lineBreak = async (c, s) => {
  const wrap = el(`<div style="width:100%"></div>`);
  c.appendChild(wrap);
  const lbl = el(`<div class="big" style="font-size:44px;margin-bottom:30px;color:#7a86a0">VIEWER RETENTION — TEMPLATE CHANNELS</div>`);
  c.insertBefore(lbl, wrap);
  await drawOnLineChart(wrap, [82, 76, 61, 44, 29, 18], { accent: '#ff4f8c', dur: 1.8 });
  const ln = wrap.querySelector('.ln');
  ln.animate([{ filter: 'none' }, { filter: 'hue-rotate(140deg) brightness(2.4)' }], { duration: 200, delay: 1400, fill: 'forwards' });
  ln.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-13deg)' }, { transform: 'rotate(-13deg) translateY(180px)' }],
    { duration: 900, delay: 1700, easing: EASE.whip, fill: 'forwards', transformOrigin: '92% 60%' });
  const ghost = el(`<div class="big accent2" style="font-size:56px;opacity:0">THEY LEAVE IN SECONDS</div>`);
  c.appendChild(ghost);
  setTimeout(() => ghost.animate([{ opacity: 0, transform: 'scale(0.7)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 350, easing: springOut, fill: 'forwards' }), 2100);
};

R.flow5 = async (c, s) => {
  // vertical 9:16 build: five stacked stage cards on a rail + traveling pulse.
  // (QA round 2: the old horizontal flowDiagram viewBox stacked its circles over
  // the labels in portrait — rewritten bespoke, AGENTS.md §5.)
  const stages = ['SCRIPT', 'STORYBOARD', 'ASSETS + VOICE', 'MOTION CODE', 'RENDER + THUMB'];
  const wrap = el(`<div style="width:100%"></div>`);
  c.appendChild(wrap);
  const cardH = 18, gap = 6;
  const card = (i) => {
    const y = 2 + i * (cardH + gap);
    return `<g class="card" style="opacity:0;transform-box:fill-box;transform-origin:50% 50%">
      <rect x="6" y="${y}" width="88" height="${cardH}" rx="3" fill="#0b101c" stroke="#22304d" stroke-width="0.7"/>
      <circle cx="16.5" cy="${y + cardH / 2}" r="7" fill="#0d1424" stroke="${AC}" stroke-width="1.1"/>
      <text x="16.5" y="${y + cardH / 2 + 2.2}" text-anchor="middle" font-size="5.4" fill="${AC}" font-weight="800">0${i + 1}</text>
      <text x="28" y="${y + cardH / 2 + 2.4}" font-size="6.2" fill="${TXT}" font-weight="800" letter-spacing="0.4">${stages[i]}</text>
    </g>`;
  };
  const railEnd = 2 + 4 * (cardH + gap) + cardH / 2;
  const svg = el(`<svg viewBox="0 0 100 ${railEnd + 11}" style="width:100%">
    <line class="rail" x1="16.5" y1="11" x2="16.5" y2="${railEnd}" stroke="#22304d" stroke-width="1.3"/>
    ${stages.map((_, i) => card(i)).join('')}
    <g class="pulse" style="opacity:0;transform-box:fill-box"><circle cx="16.5" cy="11" r="2.3" fill="${AC2}"/></g>
  </svg>`);
  wrap.appendChild(svg);
  const cards = [...svg.querySelectorAll('g.card')];
  cards.forEach((g, i) => g.animate(
    [{ opacity: 0, transform: 'scale(.72)' }, { opacity: 1, transform: 'none' }],
    { duration: 380, delay: 150 + i * 260, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' }));
  const rail = svg.querySelector('.rail');
  const rl = railEnd - 11;
  rail.style.strokeDasharray = `${rl}`; rail.style.strokeDashoffset = `${rl}`;
  setTimeout(() => rail.animate([{ strokeDashoffset: rl }, { strokeDashoffset: 0 }],
    { duration: 1100, easing: 'ease-out', fill: 'forwards' }), 300);
  const pulse = svg.querySelector('g.pulse');
  const travel = () => pulse.animate(
    [{ opacity: 0, transform: 'translateY(0)' }, { opacity: 1, offset: .15 },
     { opacity: 1, offset: .9 }, { opacity: 0, transform: `translateY(${railEnd - 11}px)` }],
    { duration: 1500, easing: 'ease-in-out' }).finished.then(() => wait(420)).then(travel);
  setTimeout(travel, 1400);
  setTimeout(() => {
    const chip = el(`<div class="chip glow">RAW SCRIPT → FINAL RENDER</div>`);
    c.appendChild(chip);
    chip.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }],
      { duration: 380, easing: springOut, fill: 'forwards' });
  }, 2900);
};

R.jsonCards = async (c, s, a) => {
  const header = el(`<div style="margin-bottom:44px"><span class="dim" style="font-size:34px;letter-spacing:2px">STORYBOARD.JSON — SCENE ${s.id.toUpperCase()}</span></div>`);
  c.appendChild(header);
  header.animate([{ opacity: 0, y: -20 }, { opacity: 1, y: 0 }].map(o => ({ ...o, offset: 0, transform: o.y ? `translateY(${o.y}px)` : '' })),
    { duration: 380, easing: springOut, fill: 'forwards' });
  for (const key of a.cards) {
    const card = el(`<div style="display:inline-block;margin:14px;padding:26px 40px;border:2px solid #22304d;border-radius:18px;background:#0b101c;font-family:monospace;font-size:38px;font-weight:600">"<span class="accent">${key}</span>": <span class="accent2">✓</span></div>`);
    c.appendChild(card);
    card.animate([{ opacity: 0, transform: 'translateY(60px) scale(.85)' }, { opacity: 1, transform: 'none' }],
      { duration: 480, easing: springOut, fill: 'forwards' });
    await wait(420);
  }
};

R.designSvg = async (c, s, a) => {
  const wrap = el(`<div style="width:860px;height:860px;position:relative"></div>`);
  c.appendChild(wrap);
  const scene = await svg2scene(wrap, '/demo/2min_vertical/page/design_frame.svg');
  if (a.mode === 'float') {
    scene.float(['glow', 'typeblock'], { amp: 8 });
    scene.parallax(['swatches', 'token-labels'], { strength: 18 });
    await scene.staggerIn();
    await scene.drawOn(['arrow-path', 'arrow-head']);
  } else {
    await scene.staggerIn({ stagger: 70 });
    scene.float(['swatches'], { amp: 10 });
    await scene.spotlightSweep({ sweep: 1.8 });
    const tag = el(`<div class="chip">design tokens → video theme</div>`);
    c.appendChild(tag);
    tag.animate([{ opacity: 0, y: 30 }, { opacity: 1, y: 0 }].map(o => ({ ...o, offset: 0, transform: o.y !== undefined ? `translateY(${o.y}px)` : '' })),
      { duration: 400, easing: springOut, fill: 'forwards' });
  }
};

R.qaLoop = async (c, s, a) => {
  const nodes = [['BUILD', 20, 30], ['SAMPLE\nFRAMES', 80, 30], ['INSPECT', 80, 58], ['REWRITE', 20, 58]];
  const wrap = el(`<div style="width:100%;position:relative"></div>`);
  c.appendChild(wrap);
  const svg = el(`<svg viewBox="0 0 100 90" style="width:820px;height:740px">
     <circle cx="50" cy="44" r="30" fill="none" stroke="#22304d" stroke-width="1.6" stroke-dasharray="4 3"/>
     ${nodes.map(([l, x, y]) => `<g><rect x="${x - 17}" y="${y - 8}" width="34" height="16" rx="3" fill="#0b101c" stroke="${AC}" stroke-width="0.8"/>
       ${l.split("\n").map((line, li, arr) => `<text x="${x}" y="${y + (li - (arr.length - 1) / 2) * 5.4 + 1.6}" text-anchor="middle" font-size="4.2" fill="${TXT}" font-weight="700">${line}</text>`).join("")}</g>`).join("")}
   </svg>`);
  wrap.appendChild(svg);
  const ring = svg.querySelector('circle');
  ring.animate([{ strokeDashoffset: 188 }, { strokeDashoffset: 0 }], { duration: 2600, easing: 'linear', fill: 'forwards' });
  ring.setAttribute('stroke', AC2);
  [...svg.querySelectorAll('g')].forEach((g, i) => g.animate([{ opacity: 0 }, { opacity: 1 }],
    { duration: 300, delay: i * 260, fill: 'forwards' }));
  if (a.mode === 'b') {
    setTimeout(() => {
      const verdict = el(`<div class="big accent2" style="font-size:52px">REJECT → REWRITE ✓</div>`);
      c.appendChild(verdict);
      verdict.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: 380, easing: springOut, fill: 'forwards' });
    }, 2600);
  }
};

R.countUp = async (c, s, a) => {
  const num = el(`<div class="big accent" style="font-size:${a.to >= 30 ? 190 : 150}px">0</div>`);
  const lab = el(`<div class="big" style="font-size:64px;margin-top:8px">${a.label}</div>`);
  c.append(num, lab);
  if (a.sub) c.appendChild(el(`<div class="dim" style="font-size:36px;margin-top:26px">${a.sub}</div>`));
  num.animate([{ opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }], { duration: 300, easing: springOut, fill: 'forwards' });
  setTimeout(() => countUp(num, a.to, { dur: 1.3, glow: AC }), 400);
};

R.renderBars = async (c) => {
  const rows = [['VIDEO FRAMES', 3600, ''], ['SYNTH SOUNDS', 7, ''], ['AUDIO STEMS', 3, ''], ['HUMAN CLICKS', 0, '']];
  for (const [lab, v] of rows) {
    const row = el(`<div style="display:flex;align-items:center;gap:26px;margin:26px 0;width:100%">
      <span style="width:340px;text-align:right;font-size:34px;font-weight:700" class="dim">${lab}</span>
      <div style="flex:1;height:56px;background:#0b101c;border-radius:12px;overflow:hidden">
        <div class="bar" style="height:100%;width:0;border-radius:12px;background:linear-gradient(90deg,${AC},${AC2})"></div></div>
      <span class="val accent" style="width:200px;font-size:46px;font-weight:800">0</span></div>`);
    c.appendChild(row);
    row.animate([{ opacity: 0, x: -40 }, { opacity: 1, x: 0 }].map(o => ({ ...o, offset: 0, transform: o.x ? `translateX(${o.x}px)` : '' })),
      { duration: 380, easing: springOut, fill: 'forwards' });
    setTimeout(() => {
      row.querySelector('.bar').animate([{ width: '0%' }, { width: `${v === 0 ? 4 : Math.min(100, 14 + Math.log10(v + 1) * 34)}%` }],
        { duration: 900, easing: settle, fill: 'forwards' });
      if (v > 0) countUp(row.querySelector('.val'), v, { dur: 1.0, glow: AC });
    }, 250 + rows.indexOf(rows.find(r => r[0] === lab)) * 300);
    await wait(240);
  }
};

R.tiles = async (c) => {
  const grid = el(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;width:100%"></div>`);
  c.appendChild(grid);
  const tiles = [
    ['whipPan', 'left-right slide + blur', { x: [-60, 0] }],
    ['zoomBlurPush', 'camera punch-through', { scale: [1.25, 1] }],
    ['maskWipe', 'clip-path sweep', { clip: [0, 100] }],
    ['irisExpand', 'circle reveal', { circle: [10, 110] }],
  ];
  for (const [name, sub, kf] of tiles) {
    const t = el(`<div style="height:280px;border-radius:22px;background:linear-gradient(135deg,#0d1424,#131c30);border:2px solid #22304d;display:flex;flex-direction:column;align-items:center;justify-content:center">
      <div class="demo" style="width:70%;height:70%;border-radius:14px;background:linear-gradient(135deg,${AC}33,${AC2}33);border:2px solid ${AC}"></div>
      <div style="font-size:30px;font-weight:700;margin-top:10px">${name}</div>
      <div class="dim" style="font-size:22px">${sub}</div></div>`);
    grid.appendChild(t);
    t.animate([{ opacity: 0, y: 50 }, { opacity: 1, y: 0 }].map(o => ({ ...o, offset: 0, transform: o.y ? `translateY(${o.y}px)` : '' })),
      { duration: 420, easing: springOut, fill: 'forwards' });
    const d = t.querySelector('.demo');
    const anim = () => {
      if (kf.x) d.animate([{ transform: `translateX(${kf.x[0]}px)`, filter: 'blur(6px)' }, { transform: 'none', filter: 'blur(0)' }], { duration: 900, easing: EASE.whip }).finished.then(() => d.animate([{ transform: 'none' }, { transform: `translateX(${kf.x[0]}px)`, filter: 'blur(6px)' }], { duration: 900, easing: EASE.whip }).finished.then(anim));
      if (kf.scale) d.animate([{ transform: `scale(${kf.scale[0]})`, filter: 'blur(8px)' }, { transform: `scale(${kf.scale[1]})`, filter: 'blur(0)' }], { duration: 1100, easing: springOut }).finished.then(() => wait(400)).then(anim);
      if (kf.clip) d.animate([{ clipPath: `polygon(0 0,${kf.clip[0]}% 0,${kf.clip[0]}% 100%,0 100%)` }, { clipPath: `polygon(0 0,${kf.clip[1]}% 0,${kf.clip[1]}% 100%,0 100%)` }], { duration: 1000, easing: settle }).finished.then(anim);
      if (kf.circle) d.animate([{ clipPath: `circle(${kf.circle[0]}px at 50% 50%)` }, { clipPath: `circle(${kf.circle[1]}px at 50% 50%)` }], { duration: 1000, easing: springOut }).finished.then(() => wait(300)).then(anim);
    };
    anim();
    await wait(200);
  }
};

R.barRace = async (c, s, a) => {
  const wrap = el(`<div style="width:100%"></div>`);
  c.appendChild(wrap);
  await barRace(wrap, a.rows.map(([l, v]) => ({ label: l, value: v })), { dur: a.final ? 2.6 : 2.2, accent: AC, accent2: a.final ? AC2 : '#4f8cff', width: 780 });
  if (a.final) {
    const chip = el(`<div class="chip glow">ALL PREMADE · ALL SANDBOX</div>`);
    c.appendChild(chip);
    chip.animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: 380, easing: springOut, fill: 'forwards' });
  }
};

R.timerRing = async (c, s, a) => {
  const num = el(`<div class="big accent" style="font-size:170px">0</div>`);
  c.appendChild(num);
  const ring = el(`<div style="width:520px;margin:40px auto"></div>`);
  c.appendChild(ring);
  const chip = el(`<div class="chip glow">${a.chip}</div>`);
  c.appendChild(chip);
  chip.animate([{ opacity: 0, y: 40 }, { opacity: 1, y: 0 }].map(o => ({ ...o, offset: 0, transform: o.y ? `translateY(${o.y}px)` : '' })), { duration: 400, easing: springOut, fill: 'forwards' });
  setTimeout(() => {
    countUp(num, a.to, { dur: 1.5, glow: AC });
    timerRing(ring, { t: s.duration - 1.6, label: '' , accent: AC });
  }, 500);
};

R.endcard = async (c) => {
  const logo = el(`<div><div class="big" style="font-size:118px">FRAME<span class="accent">·</span>FLOW</div>
    <div class="dim" style="font-size:36px;margin-top:40px;letter-spacing:7px">AGENTIC VIDEO STUDIO · MADE INSIDE INSTABOX</div></div>`);
  c.appendChild(logo);
  logo.animate([{ opacity: 0, scale: 0.85, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0)' }],
    { duration: 700, easing: springOut, fill: 'forwards' });
};

/* ─── driver: absolute clock, scenes, transitions ───────────────── */
window.__start = async () => {
  const t0 = performance.now();
  const at = (sec) => Math.max(0, (sec * 1000) - (performance.now() - t0));
  let prev = null;
  for (const s of TL.scenes) {
    setTimeout(async () => {
      const { sc, content, pc } = makeScene(s);
      const raf = pc && setInterval(() => pc.step(1 / 30), 33);
      if (prev && s.transition) {
        router.cut(prev.el, sc, { name: s.transition, energy: s.energy ?? 3 }).catch(() => {});
      }
      try { await (R[s.kind] || R.kinetic)(content, s, s.args || {}); } catch (e) { console.warn(e); }
      const kill = setTimeout(() => {
        clearInterval(raf); pc && pc.stop();
        sc.remove();
      }, (s.duration + 2) * 1000);
      prev = { el: sc, kill };
    }, at(s.start));
  }
};
