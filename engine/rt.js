/* FrameFlow Motion Design Runtime v3.0
   Deterministic GSAP timeline + Multi-Theme Engine + 6 Procedural Animated BGs +
   Motion-Design Kinetic Captions + 8-Style Transition Engine + 25 Motion Builders. */

const MARKS = [];
function mark(t, name) { MARKS.push({ t: +Math.max(0, t).toFixed(2), name }); }

const BG_MODES = ['blueprint', 'spotlight', 'waveform', 'radar', 'ledger', 'prism'];

function hexToRgba(hex, a) {
  const m = String(hex || '#F0C24B').replace('#', '').match(/^([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return `rgba(240,194,75,${a})`;
  let h = m[1];
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const LOGO_SVG = `<svg viewBox="0 0 48 48" fill="none">
  <rect x="6" y="6" width="36" height="36" rx="9" fill="#05080F" opacity="0.35"/>
  <path d="M15 14h18M15 24h13M15 14v20" stroke="#05080F" stroke-width="5.5" stroke-linecap="round"/>
  <circle cx="33" cy="30" r="4.8" fill="#05080F"/>
</svg>`;

const CASH_SVG = `<svg width="68" height="68" viewBox="0 0 72 72" fill="none">
  <rect x="8" y="20" width="56" height="34" rx="6" stroke="var(--accent)" stroke-width="3" fill="rgba(255,255,255,0.06)"/>
  <circle cx="36" cy="37" r="8" stroke="var(--accent)" stroke-width="2.5"/>
</svg>`;

const CARD_SVG = `<svg width="68" height="68" viewBox="0 0 72 72" fill="none">
  <rect x="8" y="18" width="56" height="36" rx="6" stroke="var(--danger)" stroke-width="3" fill="rgba(255,75,85,0.12)"/>
  <rect x="8" y="26" width="56" height="7" fill="rgba(255,75,85,0.45)"/>
  <rect x="15" y="39" width="12" height="9" rx="2" stroke="var(--accent-l)" stroke-width="1.8"/>
</svg>`;

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function cssVarCol(name, fallback) {
  try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; } catch (e) { return fallback; }
}
/* Graceful degradation: if a stock photo is missing/unfetched, paint a themed
   gradient instead of rendering a broken-image glyph. */
function attachImgFallback(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const fail = () => {
    if (el.dataset.ffFallback) return;
    el.dataset.ffFallback = '1';
    el.style.display = 'none';
    const fb = document.createElement('div');
    fb.style.cssText = 'position:absolute;inset:0;'
      + 'background:radial-gradient(120% 90% at 30% 18%, rgba(34,211,238,0.26), transparent 55%),'
      + 'radial-gradient(110% 110% at 78% 82%, rgba(139,92,246,0.24), transparent 60%),'
      + 'linear-gradient(160deg,#0B1220,#141D31);';
    el.parentElement.insertBefore(fb, el);
  };
  if (el.complete && el.naturalWidth === 0) fail();
  el.addEventListener('error', fail, { once: true });
}
function mkRng(seedStr) {
  let a = hashStr(String(seedStr || 'ff')) || 1337;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function applyThemeVars(spec) {
  const th = spec.theme || {};
  const r = document.documentElement.style;
  if (th.bg0) r.setProperty('--bg0', th.bg0);
  if (th.bg1) r.setProperty('--bg1', th.bg1);
  if (th.panel) r.setProperty('--panel', th.panel);
  if (th.accent) {
    r.setProperty('--accent', th.accent);
    r.setProperty('--grid', hexToRgba(th.accent, 0.08));
  }
  if (th.accentLight) r.setProperty('--accent-l', th.accentLight);
  if (th.accentDark) r.setProperty('--accent-d', th.accentDark);
  if (th.accent2) r.setProperty('--accent2', th.accent2);
  if (th.danger) r.setProperty('--danger', th.danger);
  if (th.success) r.setProperty('--success', th.success);
  if (th.text) r.setProperty('--text', th.text);
  if (th.muted) r.setProperty('--muted', th.muted);
}

function buildBackgroundHtml(mode, rng) {
  if (mode === 'spotlight') {
    return `<div class="bg-layer" id="bgLayer">
      <div class="bg-beam-a" id="beamA"></div>
      <div class="bg-beam-b" id="beamB"></div>
    </div>`;
  }
  if (mode === 'waveform') {
    const bars = Array.from({ length: 22 }, (_, i) =>
      `<div class="bg-wave-bar" id="wb${i}" style="height:${(25 + rng() * 110).toFixed(0)}px"></div>`
    ).join('');
    return `<div class="bg-layer" id="bgLayer"><div class="bg-waveform">${bars}</div></div>`;
  }
  if (mode === 'radar') {
    return `<div class="bg-layer" id="bgLayer">
      <div class="bg-radar-wrap">
        <div class="bg-radar-ring" style="width:360px;height:360px"></div>
        <div class="bg-radar-ring" style="width:620px;height:620px"></div>
        <div class="bg-radar-ring" style="width:880px;height:880px"></div>
        <div class="bg-radar-sweep" id="radarSweep"></div>
      </div>
    </div>`;
  }
  if (mode === 'ledger') {
    return `<div class="bg-layer" id="bgLayer">
      <div class="bg-ledger-lines" id="ledgerLines"></div>
      <div class="bg-scanline" id="scanA" style="top:20%"></div>
      <div class="bg-scanline" id="scanB" style="top:72%"></div>
    </div>`;
  }
  if (mode === 'prism') {
    return `<div class="bg-layer" id="bgLayer">
      <div class="bg-prism-shard" id="shA" style="width:52vw;height:52vw;left:-14vw;top:-16vw;transform:rotate(24deg)"></div>
      <div class="bg-prism-shard" id="shB" style="width:44vw;height:44vw;right:-12vw;bottom:-14vw;transform:rotate(-18deg)"></div>
      <div class="bg-prism-shard" id="shC" style="width:28vw;height:28vw;left:58%;top:12%;transform:rotate(42deg)"></div>
    </div>`;
  }
  // default: blueprint
  return `<div class="bg-layer" id="bgLayer"><div class="scene-grid" id="sgrid"></div></div>`;
}

function formatBrandTitle(name) {
  const words = String(name || 'FRAMEFLOW').trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length === 1) return `${words[0]} <span>STUDIO</span>`;
  if (words.length === 2) return `${words[0]} <span>${words[1]}</span>`;
  return `${words[0]} <span>${words[1]}</span> ${words.slice(2).join(' ')}`;
}

function buildChrome(spec) {
  applyThemeVars(spec);
  const reel = spec.orientation === 'reel';
  document.body.classList.add(reel ? 'reel' : 'wide');
  const rng = mkRng((spec.voId || '') + '_' + (spec.beatIdx || 0) + '_' + spec.type);

  let bgMode = spec.bgStyle || (spec.theme && spec.theme.bgStyle) || 'auto';
  if (!BG_MODES.includes(bgMode)) {
    bgMode = BG_MODES[(hashStr((spec.voId || '') + '_' + (spec.beatIdx || 0) + '_' + spec.type)) % BG_MODES.length];
  }

  const pCount = reel ? 10 : 14;
  const particlesHtml = Array.from({ length: pCount }, (_, i) => {
    const x = (rng() * 96 + 2).toFixed(1);
    const y = (rng() * 94 + 3).toFixed(1);
    const sz = (2 + rng() * 4.2).toFixed(1);
    const op = (0.12 + rng() * 0.34).toFixed(2);
    return `<div class="ptcl" id="pt${i}" style="left:${x}%;top:${y}%;width:${sz}px;height:${sz}px;opacity:${op}"></div>`;
  }).join('');

  const showHud = !['logo', 'endcard', 'reelcta', 'stock', 'split_screen', 'three_scene', 'feed_scroll'].includes(spec.type);
  const hudLabel = spec.hudTag || (spec.chip ? spec.chip : (reel ? 'SHORT // BEAT' : 'FRAMEFLOW // ENGINE'));
  const brandHtml = formatBrandTitle(spec.brandName || (spec.theme && spec.theme.brandName) || 'FRAMEFLOW');

  document.body.insertAdjacentHTML('beforeend', `
    <div class="scene-bg"></div>
    ${buildBackgroundHtml(bgMode, rng)}
    <div class="gold-glow" id="gglow"></div>
    <div class="ambient-orb" id="orb1"></div>
    <div class="ambient-orb-2" id="orb2"></div>
    <div class="particles" id="ptcl">${particlesHtml}</div>
    <div class="cam-wrap" id="camwrap">
      <div id="cam"><div id="cam-imp"><div class="stage" id="stage"></div></div></div>
    </div>
    <div class="wm"><div class="mark">${LOGO_SVG}</div><div class="txt">${brandHtml}</div></div>
    ${showHud ? `<div class="hud-tr" id="hudtr"><div class="rec" id="hudrec"></div><div class="lbl">${hudLabel}</div><div class="meter"><div class="meter-fill" id="hudmeter"></div></div></div>` : ''}
    <div class="kcap-wrap" id="kcapWrap"></div>
    <div class="scene-vignette"></div>
    <div class="fx-flare" id="fxflare"></div>`);

  if (spec.chip) {
    document.body.insertAdjacentHTML('beforeend',
      `<div class="chapchip" id="chapchip"><div class="dot"></div><div class="lbl">${spec.chip}</div></div>`);
  }
  if (reel && spec.progress !== false) {
    const pStart = spec.globalProgressStart != null ? spec.globalProgressStart : 0;
    document.body.insertAdjacentHTML('beforeend', `<div class="progress"><div class="bar" id="pbar" style="width:${(pStart * 100).toFixed(1)}%"></div></div>`);
  }
}

const stage = () => document.getElementById('stage');
const fmt = n => Math.round(n).toLocaleString('en-US');

function counter(tl, node, from, to, dur, at, format) {
  const o = { v: from };
  format = format || (v => '$' + fmt(v));
  node.textContent = format(from);
  tl.to(o, { v: to, duration: dur, ease: 'power3.out', onUpdate: () => node.textContent = format(o.v) }, at);
}

/* ---- Motion-Design Kinetic Captions ---- */
function attachKineticCaptions(tl, spec) {
  if (spec.kineticCaptions === false) return;
  const raw = (spec.captionText || '').trim();
  if (!raw) return;
  const wrap = document.getElementById('kcapWrap');
  if (!wrap) return;

  const style = spec.captionStyle || (spec.theme && spec.theme.captionStyle) || 'popHighlight';
  if (style === 'kineticStack') wrap.classList.add('kcap-stack');
  if (style === 'wordChip') wrap.classList.add('kcap-chip');

  const clean = raw.replace(/[*_`#]/g, '').replace(/\s+/g, ' ').trim();
  const words = clean.split(' ').filter(Boolean);
  if (!words.length) return;

  /* v5: extension caption styles (neonGlow, karaokeFill, bounceType, boxPunch, splitFlap...) */
  if (window.FFCAP_STYLES && window.FFCAP_STYLES[style]) {
    try { window.FFCAP_STYLES[style](tl, spec, wrap, words); return; } catch (e) { /* fall through to default */ }
  }

  const dur = Math.max(0.8, spec.dur || 2.5);
  const startT = Math.min(0.10, dur * 0.05);
  const endT = Math.max(startT + 0.5, dur - 0.08);
  const span = endT - startT;

  const maxWordsPerPhrase = spec.orientation === 'reel' ? 4 : 6;
  const phrases = [];
  for (let i = 0; i < words.length; i += maxWordsPerPhrase) {
    phrases.push(words.slice(i, i + maxWordsPerPhrase));
  }

  const phraseWeights = phrases.map(pw => pw.reduce((a, w) => a + Math.max(2, w.length), 0));
  const totalW = phraseWeights.reduce((a, b) => a + b, 0) || 1;

  let curT = startT;
  phrases.forEach((pw, pIdx) => {
    const pDur = span * (phraseWeights[pIdx] / totalW);
    const pEl = document.createElement('div');
    pEl.className = 'kcap-box';
    pEl.style.position = 'absolute';
    pEl.style.opacity = '0';

    const wEls = pw.map((w, wi) => {
      const sp = document.createElement('span');
      sp.className = 'kcap-word';
      sp.textContent = w;
      pEl.appendChild(sp);
      return sp;
    });

    const bar = document.createElement('div');
    bar.className = 'kcap-bar';
    const fill = document.createElement('div');
    fill.className = 'kcap-bar-fill';
    bar.appendChild(fill);
    if (style !== 'kineticStack') pEl.appendChild(bar);

    wrap.appendChild(pEl);

    // Phrase enter + progress bar sweep
    tl.fromTo(pEl,
      { opacity: 0, y: 18, scale: 0.93 },
      { opacity: 1, y: 0, scale: 1, duration: Math.min(0.18, pDur * 0.25), ease: 'back.out(1.7)' },
      curT
    );
    if (style !== 'kineticStack') {
      tl.fromTo(fill, { width: '0%' }, { width: '100%', duration: Math.max(0.2, pDur - 0.06), ease: 'none' }, curT + 0.03);
    }

    if (pIdx > 0) mark(curT, 'pop_caption');

    // Word-by-word kinetic pop synced to weight
    const wWeights = pw.map(w => Math.max(2, w.length));
    const wTotal = wWeights.reduce((a, b) => a + b, 0) || 1;
    let wt = curT + 0.02;
    const wSpan = Math.max(0.25, pDur - 0.08);
    const chip = style === 'wordChip';
    const accentCol = cssVarCol('--accent', '#22D3EE');
    const textCol = cssVarCol('--text', '#F4F7FB');
    wEls.forEach((el, wi) => {
      const wd = wSpan * (wWeights[wi] / wTotal);
      tl.fromTo(el,
        {
          scale: 0.92, y: 4,
          color: chip ? textCol : 'rgba(244,247,251,0.58)',
          backgroundColor: chip ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0)',
        },
        {
          scale: chip ? 1.12 : 1.08, y: chip ? -7 : -4,
          color: chip ? '#05080F' : accentCol,
          backgroundColor: chip ? accentCol : 'rgba(255,255,255,0)',
          duration: Math.min(0.14, wd * 0.65), ease: 'back.out(2.6)',
        },
        wt
      );
      tl.to(el,
        {
          scale: 1.0, y: 0,
          color: chip ? textCol : '#F4F7FB',
          backgroundColor: chip ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0)',
          duration: Math.min(0.16, wd * 0.5), ease: 'power2.out',
        },
        wt + Math.max(0.08, wd * 0.72)
      );
      wt += wd;
    });

    // Phrase exit (except last if end of scene)
    const exitAt = curT + Math.max(0.2, pDur - 0.11);
    if (pIdx < phrases.length - 1) {
      tl.to(pEl, { opacity: 0, y: -10, scale: 0.96, duration: 0.10, ease: 'power2.in' }, exitAt);
    } else {
      tl.to(pEl, { opacity: 0.92, duration: 0.08 }, exitAt);
    }

    curT += pDur;
  });
}

/* ---- Continuous Ambient Atmosphere & Multi-Layer Camera ---- */
function attachAtmosphere(tl, spec) {
  const dur = Math.max(1.2, spec.dur || 3);
  const rng = mkRng((spec.voId || '') + '_' + (spec.beatIdx || 0) + '_atm');
  const dir = rng() > 0.5 ? 1 : -1;

  if (document.getElementById('sgrid')) {
    tl.fromTo('#sgrid',
      { x: -34 * dir, y: -18, scale: 1.0, rotation: -0.45 * dir },
      { x: 34 * dir, y: 18, scale: 1.06, rotation: 0.45 * dir, duration: dur, ease: 'none' }, 0);
  }
  if (document.getElementById('beamA')) {
    tl.fromTo('#beamA', { rotation: -12, opacity: 0.5 }, { rotation: 8, opacity: 0.95, duration: dur, ease: 'sine.inOut' }, 0);
  }
  if (document.getElementById('beamB')) {
    tl.fromTo('#beamB', { rotation: 14, opacity: 0.45 }, { rotation: -6, opacity: 0.9, duration: dur, ease: 'sine.inOut' }, 0);
  }
  if (document.getElementById('radarSweep')) {
    tl.fromTo('#radarSweep', { rotation: 0 }, { rotation: 360, duration: Math.max(3.5, dur * 1.4), ease: 'none' }, 0);
  }
  if (document.getElementById('ledgerLines')) {
    tl.fromTo('#ledgerLines', { x: -40 * dir, y: -20 }, { x: 40 * dir, y: 20, duration: dur, ease: 'none' }, 0);
    tl.fromTo('#scanA', { y: -40 }, { y: 420, duration: dur, ease: 'none' }, 0);
    tl.fromTo('#scanB', { y: 40 }, { y: -340, duration: dur, ease: 'none' }, 0);
  }
  if (document.getElementById('shA')) {
    tl.fromTo('#shA', { x: -30, y: -20, rotation: 20 }, { x: 40, y: 25, rotation: 30, duration: dur, ease: 'none' }, 0);
    tl.fromTo('#shB', { x: 30, y: 20, rotation: -15 }, { x: -40, y: -25, rotation: -26, duration: dur, ease: 'none' }, 0);
    tl.fromTo('#shC', { y: -25, rotation: 38 }, { y: 35, rotation: 50, duration: dur, ease: 'none' }, 0);
  }
  document.querySelectorAll('.bg-wave-bar').forEach((bar, bi) => {
    const targetH = 30 + ((bi * 37 + hashStr(spec.voId || 'x')) % 130);
    tl.to(bar, { height: targetH, duration: Math.max(0.6, dur * 0.45), yoyo: true, repeat: 2, ease: 'sine.inOut' }, (bi % 4) * 0.12);
  });

  if (document.getElementById('gglow')) {
    tl.fromTo('#gglow', { xPercent: -6 * dir, opacity: 0.85, scale: 0.96 }, { xPercent: 6 * dir, opacity: 1.15, scale: 1.06, duration: dur, ease: 'sine.inOut' }, 0);
  }
  if (document.getElementById('orb1')) {
    tl.fromTo('#orb1', { x: 0, y: 0, scale: 0.95 }, { x: -70 * dir, y: -55, scale: 1.12, duration: dur, ease: 'sine.inOut' }, 0);
  }
  if (document.getElementById('orb2')) {
    tl.fromTo('#orb2', { x: 0, y: 0, scale: 1.05 }, { x: 80 * dir, y: 40, scale: 0.92, duration: dur, ease: 'sine.inOut' }, 0);
  }

  document.querySelectorAll('#ptcl .ptcl').forEach((p) => {
    const dx = (rng() - 0.5) * 95;
    const dy = -(25 + rng() * 85);
    const s1 = 0.7 + rng() * 0.7;
    tl.to(p, { x: dx, y: dy, scale: s1, duration: dur, ease: 'none' }, 0);
  });

  if (document.getElementById('hudrec')) {
    tl.to('#hudrec', { opacity: 0.25, duration: 0.6, yoyo: true, repeat: Math.max(1, Math.ceil(dur / 0.6)), ease: 'sine.inOut' }, 0);
  }
  if (document.getElementById('hudmeter')) {
    tl.fromTo('#hudmeter', { width: '18%' }, { width: '94%', duration: dur, ease: 'sine.inOut' }, 0);
  }
}

function attachCamera(tl, spec) {
  const dur = Math.max(1.2, spec.dur || 3);
  const reel = spec.orientation === 'reel';
  const modes = reel
    ? ['reelPunch', 'pushIn', 'driftLeft', 'driftRight']
    : ['pushIn', 'driftLeft', 'pullBack', 'driftRight', 'crashIn'];
  let mode = spec.cam;
  if (!mode || mode === 'auto') {
    if (spec.type === 'bigtext' || spec.type === 'reeltext' || spec.type === 'reelsplit' || spec.type === 'reel_beat') mode = 'crashIn';
    else if (spec.type === 'section' || spec.type === 'endcard') mode = 'pushIn';
    else mode = modes[hashStr((spec.voId || '') + '_' + (spec.beatIdx || 0) + spec.type) % modes.length];
  }
  const cam = document.getElementById('cam');
  if (!cam) return;
  if (mode === 'pushIn') {
    tl.fromTo(cam, { scale: 0.968, y: 10, rotationZ: -0.35 }, { scale: 1.036, y: -10, rotationZ: 0.25, duration: dur, ease: 'sine.inOut' }, 0);
  } else if (mode === 'pullBack') {
    tl.fromTo(cam, { scale: 1.055, y: -8, rotationZ: 0.35 }, { scale: 0.978, y: 8, rotationZ: -0.25, duration: dur, ease: 'sine.inOut' }, 0);
  } else if (mode === 'driftLeft') {
    tl.fromTo(cam, { x: 24, scale: 1.01, rotationZ: 0.3 }, { x: -24, scale: 1.042, rotationZ: -0.25, duration: dur, ease: 'sine.inOut' }, 0);
  } else if (mode === 'driftRight') {
    tl.fromTo(cam, { x: -24, scale: 1.01, rotationZ: -0.3 }, { x: 24, scale: 1.042, rotationZ: 0.25, duration: dur, ease: 'sine.inOut' }, 0);
  } else if (mode === 'crashIn' || mode === 'reelPunch') {
    const tIn = Math.min(0.45, dur * 0.25);
    tl.fromTo(cam, { scale: 1.12, rotationZ: -0.9 }, { scale: 0.99, rotationZ: 0, duration: tIn, ease: 'power4.out' }, 0);
    tl.to(cam, { scale: 1.048, rotationZ: 0.4, duration: Math.max(0.3, dur - tIn), ease: 'none' }, tIn);
  }
}

function camImpact(tl, at, power = 1.0) {
  const imp = document.getElementById('cam-imp');
  if (!imp) return;
  const s = 1 + 0.024 * power;
  const y = 5 * power;
  const rot = (power >= 1 ? -0.35 : 0.2);
  tl.fromTo(imp, { scale: s, y, rotationZ: rot }, { scale: 1, y: 0, rotationZ: 0, duration: 0.32, ease: 'power3.out' }, at);
  const fl = document.getElementById('fxflare');
  if (fl && power >= 0.9) {
    tl.fromTo(fl, { opacity: 0 }, { opacity: 0.16 * Math.min(1.5, power), duration: 0.07, ease: 'power2.out' }, at);
    tl.to(fl, { opacity: 0, duration: 0.28, ease: 'power2.out' }, at + 0.07);
  }
}

function idleFloat(tl, selector, startAt, dur, ampY = 7, ampRot = 0.22) {
  const span = dur - startAt;
  if (span < 1.1) return;
  const half = Math.min(2.2, Math.max(1.1, span / 2));
  const reps = Math.max(1, Math.floor(span / half));
  tl.to(selector, {
    y: `-=${ampY}`, rotationZ: ampRot,
    duration: half, yoyo: true, repeat: reps, ease: 'sine.inOut'
  }, startAt);
}

function addSheen(container, tl, at, dur = 0.75) {
  if (!container) return;
  const bar = document.createElement('div');
  bar.className = 'sheen-sweep';
  container.appendChild(bar);
  tl.fromTo(bar, { left: '-45%', opacity: 0 }, { left: '125%', opacity: 1, duration: dur, ease: 'power2.inOut' }, at);
}

/* ============ 8-STYLE CINEMATIC TRANSITION ENGINE ============ */
window.applyTransition = function (prevSrc, transOverride) {
  return new Promise((resolve) => {
    const tl = window.__tl;
    const spec = window.__spec || {};
    if (!tl || !prevSrc) { resolve(); return; }

    let style = transOverride || spec.trans;
    if (!style || style === 'auto') {
      const styles = ['whipLeft', 'zoomThrough', 'diagSlice', 'curtainSplit', 'whipRight', 'irisDiamond', 'slideUp', 'glitchCut', 'flashCut', 'blindsZip', 'spinWipe']
        .concat(window.FFTRANS_STYLES || []);
      style = styles[hashStr((spec.voId || '') + '_' + (spec.beatIdx || 0) + '_' + spec.type) % styles.length];
    }

    const wrap = document.createElement('div');
    wrap.id = 'tx-layer';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;';

    /* v5: extension transitions (pixelDissolve, liquidSwipe, warpSpeed, prismSplit, ...) */
    if (window.FFTRANS && window.FFTRANS[style]) {
      const cam = document.getElementById('camwrap');
      const d = Math.min(0.38, Math.max(0.24, (spec.dur || 2.5) * 0.2));
      try { window.FFTRANS[style](wrap, tl, prevSrc, d, cam); } catch (e) {
        wrap.innerHTML = `<img src="${prevSrc}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block">`;
        document.body.appendChild(wrap);
        tl.to(wrap, { opacity: 0, duration: 0.3 }, 0);
        tl.set(wrap, { display: 'none' }, 0.34);
      }
      resolve();
      return;
    }

    const img = new Image();
    img.onload = () => {
      const prevStyle = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;';
      const cam = document.getElementById('camwrap');
      const d = Math.min(0.38, Math.max(0.24, (spec.dur || 2.5) * 0.2));

      if (style === 'whipLeft' || style === 'whipRight') {
        const dir = style === 'whipLeft' ? -1 : 1;
        wrap.innerHTML = `<img src="${prevSrc}" id="tx-prev" style="${prevStyle}"><div id="tx-accent" style="position:absolute;top:0;bottom:0;width:12px;${dir < 0 ? 'right:-12px' : 'left:-12px'};background:linear-gradient(180deg,var(--accent-l),var(--accent),var(--accent-d))"></div>`;
        document.body.appendChild(wrap);
        tl.to('#tx-prev', { xPercent: 105 * dir, scale: 0.94, duration: d, ease: 'power4.inOut' }, 0);
        tl.to('#tx-accent', { xPercent: 112 * dir, duration: d, ease: 'power4.inOut' }, 0);
        if (cam) tl.fromTo(cam, { xPercent: -14 * dir, scale: 1.05 }, { xPercent: 0, scale: 1, duration: d * 1.05, ease: 'power3.out' }, 0);
        tl.set(wrap, { display: 'none' }, d + 0.04);
      } else if (style === 'slideUp') {
        wrap.innerHTML = `<img src="${prevSrc}" id="tx-prev" style="${prevStyle}"><div id="tx-bar" style="position:absolute;left:0;right:0;bottom:-8px;height:8px;background:var(--accent)"></div>`;
        document.body.appendChild(wrap);
        tl.to('#tx-prev', { yPercent: -102, scale: 0.96, duration: d, ease: 'power4.inOut' }, 0);
        tl.to('#tx-bar', { yPercent: -1400, duration: d, ease: 'power4.inOut' }, 0);
        if (cam) tl.fromTo(cam, { yPercent: 12, scale: 1.04 }, { yPercent: 0, scale: 1, duration: d * 1.05, ease: 'power3.out' }, 0);
        tl.set(wrap, { display: 'none' }, d + 0.04);
      } else if (style === 'zoomThrough') {
        wrap.innerHTML = `<img src="${prevSrc}" id="tx-prev" style="${prevStyle}transform-origin:50% 50%">`;
        document.body.appendChild(wrap);
        tl.to('#tx-prev', { scale: 1.32, opacity: 0, duration: d, ease: 'power3.in' }, 0);
        if (cam) tl.fromTo(cam, { scale: 0.85, opacity: 0.45 }, { scale: 1, opacity: 1, duration: d * 1.1, ease: 'power3.out' }, 0.04);
        tl.set(wrap, { display: 'none' }, d + 0.06);
      } else if (style === 'diagSlice') {
        const skewPct = ((window.innerHeight * Math.tan(12 * Math.PI / 180)) / Math.max(1, window.innerWidth)) * 100;
        const leftEnd = 100 + skewPct + 4;
        wrap.innerHTML = `<div id="tx-mask" style="position:absolute;inset:0;clip-path:polygon(0 0, 100% 0, 100% 100%, 0 100%)"><img src="${prevSrc}" style="${prevStyle}"></div>
          <div id="tx-blade" style="position:absolute;top:-15%;bottom:-15%;width:10px;left:-2%;background:var(--accent);transform:rotate(12deg)"></div>`;
        document.body.appendChild(wrap);
        const o = { p: 0 };
        tl.to(o, {
          p: 100, duration: d, ease: 'power3.inOut',
          onUpdate: () => {
            const xTop = o.p * (leftEnd / 100);
            const xBot = Math.max(0, xTop - skewPct);
            const m = document.getElementById('tx-mask');
            if (m) m.style.clipPath = `polygon(${xTop}% 0, 100% 0, 100% 100%, ${xBot}% 100%)`;
            const b = document.getElementById('tx-blade');
            if (b) b.style.left = `${(xTop + xBot) / 2 - 0.5}%`;
          }
        }, 0);
        tl.to('#tx-blade', { opacity: 0, duration: 0.14 }, d - 0.1);
        if (cam) tl.fromTo(cam, { scale: 1.06, x: -24 }, { scale: 1, x: 0, duration: d * 1.08, ease: 'power3.out' }, 0.03);
        tl.set(wrap, { display: 'none' }, d + 0.04);
      } else if (style === 'curtainSplit') {
        wrap.innerHTML = `
          <div id="tx-l" style="position:absolute;inset:0;clip-path:inset(0 50% 0 0)"><img src="${prevSrc}" style="${prevStyle}"></div>
          <div id="tx-r" style="position:absolute;inset:0;clip-path:inset(0 0 0 50%)"><img src="${prevSrc}" style="${prevStyle}"></div>
          <div id="tx-line" style="position:absolute;top:0;bottom:0;left:50%;width:4px;transform:translateX(-50%);background:var(--accent)"></div>`;
        document.body.appendChild(wrap);
        tl.to('#tx-l', { xPercent: -54, duration: d, ease: 'power4.inOut' }, 0);
        tl.to('#tx-r', { xPercent: 54, duration: d, ease: 'power4.inOut' }, 0);
        tl.fromTo('#tx-line', { scaleY: 0, opacity: 1 }, { scaleY: 1, opacity: 0, duration: d * 0.9, ease: 'power2.out' }, 0);
        if (cam) tl.fromTo(cam, { scale: 0.88 }, { scale: 1, duration: d * 1.08, ease: 'power3.out' }, 0.03);
        tl.set(wrap, { display: 'none' }, d + 0.04);
      } else if (style === 'irisDiamond') {
        wrap.innerHTML = `<img src="${prevSrc}" id="tx-prev" style="${prevStyle}">`;
        document.body.appendChild(wrap);
        const o = { p: 0 };
        tl.to(o, {
          p: 100, duration: d, ease: 'power3.inOut',
          onUpdate: () => {
            const p = document.getElementById('tx-prev');
            if (!p) return;
            const r = o.p * 0.65;
            p.style.clipPath = `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 0, 50% ${50 - r}%, ${50 - r}% 50%, 50% ${50 + r}%, ${50 + r}% 50%, 50% ${50 - r}%)`;
          }
        }, 0);
        tl.to('#tx-prev', { opacity: 0, duration: 0.14 }, d - 0.1);
        if (cam) tl.fromTo(cam, { scale: 1.07 }, { scale: 1, duration: d * 1.05, ease: 'power3.out' }, 0);
        tl.set(wrap, { display: 'none' }, d + 0.04);
      } else if (style === 'glitchCut') {
        wrap.innerHTML = `
          <div id="tx-g1" style="position:absolute;inset:0;clip-path:inset(0 0 66% 0)"><img src="${prevSrc}" style="${prevStyle}"></div>
          <div id="tx-g2" style="position:absolute;inset:0;clip-path:inset(34% 0 33% 0)"><img src="${prevSrc}" style="${prevStyle}"></div>
          <div id="tx-g3" style="position:absolute;inset:0;clip-path:inset(67% 0 0 0)"><img src="${prevSrc}" style="${prevStyle}"></div>
          <div id="tx-flash" style="position:absolute;inset:0;background:var(--accent);opacity:0"></div>`;
        document.body.appendChild(wrap);
        tl.to('#tx-g1', { x: -80, opacity: 0, duration: 0.24, ease: 'power3.in' }, 0.04);
        tl.to('#tx-g2', { x: 95, opacity: 0, duration: 0.22, ease: 'power3.in' }, 0.06);
        tl.to('#tx-g3', { x: -65, opacity: 0, duration: 0.24, ease: 'power3.in' }, 0.08);
        tl.fromTo('#tx-flash', { opacity: 0 }, { opacity: 0.18, duration: 0.05 }, 0.04);
        tl.to('#tx-flash', { opacity: 0, duration: 0.16 }, 0.09);
        if (cam) tl.fromTo(cam, { scale: 1.08, x: -16 }, { scale: 1, x: 0, duration: 0.34, ease: 'power3.out' }, 0.06);
        tl.set(wrap, { display: 'none' }, 0.34);
      } else if (style === 'flashCut') {
        wrap.innerHTML = `<img src="${prevSrc}" id="tx-prev" style="${prevStyle}transform-origin:50% 50%">
          <div id="tx-flash" style="position:absolute;inset:0;background:#FFFFFF;opacity:0"></div>`;
        document.body.appendChild(wrap);
        tl.fromTo('#tx-flash', { opacity: 0 }, { opacity: 0.85, duration: 0.05, ease: 'power2.out' }, 0.02);
        tl.to('#tx-flash', { opacity: 0, duration: 0.22, ease: 'power2.out' }, 0.07);
        tl.fromTo('#tx-prev', { scale: 1.16, opacity: 1 }, { scale: 1.0, opacity: 0, duration: 0.3, ease: 'power3.in' }, 0.02);
        if (cam) tl.fromTo(cam, { scale: 1.1, rotationZ: -0.5 }, { scale: 1, rotationZ: 0, duration: 0.32, ease: 'power4.out' }, 0.02);
        tl.set(wrap, { display: 'none' }, 0.36);
      } else if (style === 'blindsZip') {
        const strips = 5;
        wrap.innerHTML = Array.from({ length: strips }, (_, i) =>
          `<div style="position:absolute;top:0;bottom:0;left:${i * 20}%;width:20%;overflow:hidden">
            <img src="${prevSrc}" style="position:absolute;top:0;left:${-i * 100}%;width:500%;height:100%;object-fit:cover">
          </div>`).join('') +
          `<div id="tx-zip" style="position:absolute;top:-6%;bottom:-6%;width:14px;left:-3%;background:linear-gradient(180deg,var(--accent-l),var(--accent),var(--accent-d));border-radius:8px;box-shadow:0 0 34px var(--accent)"></div>`;
        document.body.appendChild(wrap);
        for (let i = 0; i < strips; i++) {
          tl.fromTo(wrap.children[i], { yPercent: 0 }, { yPercent: -104, duration: d * 0.9, ease: 'power3.in' }, 0.02 + i * 0.035);
        }
        tl.fromTo('#tx-zip', { left: '-3%' }, { left: '103%', duration: d, ease: 'power2.inOut' }, 0);
        tl.to('#tx-zip', { opacity: 0, duration: 0.1 }, d - 0.08);
        if (cam) tl.fromTo(cam, { y: 26, scale: 1.05 }, { y: 0, scale: 1, duration: d, ease: 'power3.out' }, 0.02);
        tl.set(wrap, { display: 'none' }, d + 0.06);
      } else if (style === 'spinWipe') {
        wrap.innerHTML = `<img src="${prevSrc}" id="tx-prev" style="${prevStyle}">
          <div id="tx-blade" style="position:absolute;left:50%;top:50%;width:170vh;height:10px;background:linear-gradient(90deg,transparent,var(--accent),transparent);transform:translate(-50%,-50%) rotate(15deg);box-shadow:0 0 30px var(--accent)"></div>`;
        document.body.appendChild(wrap);
        const o = { p: 0 };
        tl.to(o, {
          p: 1, duration: d, ease: 'power3.inOut',
          onUpdate: () => {
            const el = document.getElementById('tx-prev');
            if (el) el.style.clipPath = `circle(${((1 - o.p) * 78).toFixed(2)}% at 50% 50%)`;
            const b = document.getElementById('tx-blade');
            if (b) b.style.transform = `translate(-50%,-50%) rotate(${(o.p * 180 + 15).toFixed(2)}deg)`;
          }
        }, 0);
        tl.to('#tx-blade', { opacity: 0, duration: 0.12 }, d - 0.1);
        if (cam) tl.fromTo(cam, { scale: 1.09, rotationZ: 1.2 }, { scale: 1, rotationZ: 0, duration: d * 1.05, ease: 'power3.out' }, 0.02);
        tl.set(wrap, { display: 'none' }, d + 0.04);
      } else {
        wrap.innerHTML = `<img src="${prevSrc}" id="tx-prev" style="${prevStyle}">`;
        document.body.appendChild(wrap);
        tl.to('#tx-prev', { opacity: 0, scale: 1.05, duration: d, ease: 'power2.inOut' }, 0);
        tl.set(wrap, { display: 'none' }, d + 0.04);
      }
      resolve();
    };
    img.onerror = () => resolve();
    img.src = prevSrc;
  });
};

/* ============ 25 MOTION DESIGN BUILDERS ============ */
const BUILDERS = {
  logo(s) {
    const titleWords = formatBrandTitle(s.brandName || (s.theme && s.theme.brandName) || 'FRAMEFLOW');
    stage().innerHTML = `
      <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:26px">
        <div id="ring0" style="position:absolute;width:460px;height:460px;border-radius:50%;border:1px solid var(--grid);opacity:0"></div>
        <div id="mark" style="width:184px;height:184px;border-radius:38px;background:linear-gradient(135deg,var(--accent-l),var(--accent-d));display:flex;align-items:center;justify-content:center;box-shadow:0 24px 80px rgba(0,0,0,0.55);opacity:0;transform:scale(0.5)">
          <div style="width:118px;height:118px">${LOGO_SVG}</div>
        </div>
        <div id="ttl" class="anton" style="font-size:88px;letter-spacing:0.16em;opacity:0;color:var(--text)">${titleWords}</div>
        <div id="div" class="divline" style="width:0px"></div>
        <div id="sub" class="mono" style="font-size:21px;letter-spacing:0.36em;color:var(--muted);opacity:0">${s.sub || 'FAST-PACED VISUAL STUDIO'}</div>
      </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#ring0', { scale: 0.6, opacity: 0 }, { scale: 1.15, opacity: 0.7, duration: 1.2, ease: 'power3.out' }, 0.1);
    tl.to('#mark', { opacity: 1, scale: 1, duration: 0.65, ease: 'back.out(1.7)' }, 0.18);
    addSheen(document.getElementById('mark'), tl, 0.7, 0.7);
    mark(0.25, 'boom_cinematic');
    camImpact(tl, 0.25, 1.0);
    tl.fromTo('#ttl', { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65, ease: 'power3.out' }, 0.55);
    tl.to('#div', { width: 520, duration: 0.55, ease: 'power2.inOut' }, 0.9);
    tl.fromTo('#sub', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5 }, 1.15);
    mark(0.95, 'chime_reveal');
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- Upgraded Creative Multi-Stage Chapter Card ---- */
  section(s) {
    const chNum = Number(s.num || 1);
    const totalCh = Number(s.totalChapters || 4);
    const reel = s.orientation === 'reel';
    const railHtml = Array.from({ length: totalCh }, (_, idx) => {
      const n = idx + 1;
      const active = n === chNum;
      return `<div style="display:flex;align-items:center;gap:10px">
        <div class="mono" style="padding:6px 14px;border-radius:6px;font-size:15px;letter-spacing:0.22em;${active ? 'background:var(--accent);color:#05080F;font-weight:700;' : 'border:1px solid rgba(255,255,255,0.16);color:var(--muted);'}">${String(n).padStart(2, '0')}</div>
        ${idx < totalCh - 1 ? `<div style="width:28px;height:2px;background:${n < chNum ? 'var(--accent)' : 'rgba(255,255,255,0.14)'}"></div>` : ''}
      </div>`;
    }).join('');

    stage().innerHTML = `
      <div style="position:absolute;inset:${reel ? '140px 48px 460px 48px' : '0 120px'};display:flex;align-items:center;justify-content:center;flex-direction:column;gap:22px;text-align:${reel ? 'center' : 'left'}">
        <div id="secOrbit" style="position:absolute;width:${reel ? 540 : 620}px;height:${reel ? 540 : 620}px;border-radius:50%;border:1px dashed var(--grid);opacity:0"></div>
        <div id="secRail" style="display:flex;align-items:center;gap:10px;opacity:0;margin-bottom:8px">${railHtml}</div>
        <div style="display:flex;flex-direction:${reel ? 'column' : 'row'};align-items:center;gap:${reel ? 20 : 42}px;position:relative">
          <div id="secNumWrap" style="overflow:hidden;padding-right:${reel ? 0 : 10}px">
            <div id="secN" class="anton" style="font-size:${reel ? 180 : 210}px;line-height:0.88;color:var(--accent)">${String(chNum).padStart(2, '0')}</div>
          </div>
          ${reel ? '' : '<div id="secVBar" style="width:4px;height:0px;background:var(--accent);border-radius:2px"></div>'}
          <div style="display:flex;flex-direction:column;gap:14px;max-width:960px">
            <div id="secK" class="kicker" style="opacity:0">${s.kicker || 'CHAPTER // ' + String(chNum).padStart(2, '0')}</div>
            <div id="secT" class="anton" style="font-size:${reel ? 88 : 94}px;line-height:0.98;color:var(--text);opacity:0">${s.title}</div>
            <div id="secS" class="mono" style="font-size:21px;letter-spacing:0.24em;color:var(--muted);opacity:0">${s.sub || ''}</div>
          </div>
        </div>
      </div>`;
    const tl = gsap.timeline();
    const tScale = Math.min(1, (s.dur || 3) / 3.0);
    tl.fromTo('#secOrbit', { scale: 0.7, opacity: 0, rotation: -30 }, { scale: 1.05, opacity: 0.65, rotation: 25, duration: s.dur, ease: 'none' }, 0);
    tl.fromTo('#secRail', { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35 * tScale, ease: 'power3.out' }, 0.08);
    tl.fromTo('#secN', { yPercent: 110 }, { yPercent: 0, duration: 0.45 * tScale, ease: 'power4.out' }, 0.14);
    tl.to('#secVBar', { height: 180, duration: 0.38 * tScale, ease: 'power3.out' }, 0.24);
    mark(0.18, 'sub_drop');
    camImpact(tl, 0.20, 1.15);
    tl.fromTo('#secK', { x: -20, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3 * tScale }, 0.26);
    tl.fromTo('#secT', { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.44 * tScale, ease: 'power3.out' }, 0.32);
    mark(0.36, 'chime_reveal');
    tl.fromTo('#secS', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35 * tScale }, 0.50);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  bigtext(s) {
    const isR = s.orientation === 'reel'; const padX = isR ? '48px' : '130px'; const padBot = s.captionText ? (isR ? '460px' : '140px') : (isR ? '180px' : '0'); const padTop = isR ? '140px' : '0';
    stage().innerHTML = `<div style="position:absolute;inset:0;padding:${padTop} ${padX} ${padBot} ${padX};display:flex;align-items:center;justify-content:center;flex-direction:column;gap:22px;text-align:center">
      ${s.kicker ? `<div class="kicker" id="btk" style="opacity:0">${s.kicker}</div>` : ''}
      <div id="btwrap" style="display:flex;flex-direction:column;gap:14px;align-items:center">
        ${(s.lines || []).map((l, i) => `
          <div class="bt anton" id="bt${i}" style="font-size:${l.size || 98}px;line-height:0.96;letter-spacing:0.015em;color:${l.color || 'var(--text)'};opacity:0">${l.text}</div>`).join('')}
      </div>
      ${s.sub ? `<div id="btsub" class="mono" style="font-size:21px;letter-spacing:0.24em;color:var(--muted);opacity:0;margin-top:8px">${s.sub}</div>` : ''}
    </div>`;
    const tl = gsap.timeline();
    const fast = Math.min(1, (s.dur || 2.5) / 2.6);
    if (s.kicker) tl.fromTo('#btk', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.28 * fast }, 0.06);
    (s.lines || []).forEach((l, i) => {
      const at = 0.14 + i * (0.36 * fast);
      tl.fromTo(`#bt${i}`, { scale: 1.24, y: 28, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.42 * fast, ease: 'power4.out' }, at);
      mark(at + 0.02, i === 0 ? 'impact' : 'impact_soft');
      camImpact(tl, at + 0.02, i === 0 ? 1.1 : 0.75);
    });
    if (s.sub) {
      const sat = 0.18 + (s.lines || []).length * (0.36 * fast);
      tl.fromTo('#btsub', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.32 * fast }, sat);
    }
    idleFloat(tl, '#btwrap', 0.8, s.dur, 6, 0.15);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  statcount(s) {
    const isR = s.orientation === 'reel'; const padX = isR ? '48px' : '130px'; const padBot = s.captionText ? (isR ? '460px' : '140px') : (isR ? '180px' : '0'); const padTop = isR ? '140px' : '0';
    stage().innerHTML = `<div style="position:absolute;inset:0;padding:${padTop} ${padX} ${padBot} ${padX};display:flex;align-items:center;justify-content:center;flex-direction:column;gap:16px">
      <div class="kicker" id="k1" style="opacity:0">${s.kicker || ''}</div>
      <div id="hero" class="bignum" style="font-size:${s.size || 240}px;color:${s.color || 'var(--accent)'};opacity:0">0</div>
      <div id="lab" class="anton" style="font-size:48px;letter-spacing:0.06em;opacity:0;text-align:center">${s.label || ''}</div>
      ${s.sub ? `<div id="sub" class="mono" style="font-size:20px;color:var(--muted);letter-spacing:0.22em;opacity:0;margin-top:4px">${s.sub}</div>` : ''}
      ${s.rightCard ? `<div id="rcard" class="card" style="opacity:0;padding:18px 34px;margin-top:8px;border-left:4px solid ${s.rightCard.color || 'var(--danger)'}">
        <div class="anton" style="font-size:34px;color:${s.rightCard.color || 'var(--danger)'}">${s.rightCard.text || ''}</div>
      </div>` : ''}
    </div>`;
    const tl = gsap.timeline();
    const fast = Math.min(1, (s.dur || 2.8) / 3.0);
    tl.fromTo('#k1', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.28 * fast }, 0.06);
    tl.fromTo('#hero', { scale: 0.72, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.42 * fast, ease: 'back.out(1.6)' }, 0.14);
    const formatFn = typeof s.format === 'function' ? s.format : (v => (s.prefix || '') + Math.round(v).toLocaleString('en-US') + (s.suffix || ''));
    counter(tl, document.getElementById('hero'), s.from || 0, s.to || 100, 0.85 * fast, 0.18, formatFn);
    mark(0.20, 'riser_short');
    mark(0.95 * fast, 'impact');
    camImpact(tl, 0.95 * fast, 1.15);
    tl.fromTo('#lab', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.36 * fast }, 0.52 * fast);
    if (s.sub) tl.fromTo('#sub', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.32 * fast }, 0.72 * fast);
    if (s.rightCard) {
      tl.fromTo('#rcard', { x: 48, opacity: 0 }, { x: 0, opacity: 1, duration: 0.38 * fast, ease: 'back.out(1.5)' }, 0.95 * fast);
      mark(0.98 * fast, 'pop_ui');
    }
    idleFloat(tl, '#hero', 1.1, s.dur, 6, 0.15);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- NEW: Fast sequential bullets with crisp vector icons ---- */
  bullets_pop(s) {
    const items = (s.items || s.rows || []).slice(0, 4);
    const isR = s.orientation === 'reel'; const padX = isR ? '48px' : '130px'; const padBot = s.captionText ? (isR ? '460px' : '140px') : (isR ? '180px' : '0'); const padTop = isR ? '140px' : '0';
    stage().innerHTML = `<div style="position:absolute;inset:0;padding:${padTop} ${padX} ${padBot} ${padX};display:flex;flex-direction:column;justify-content:center;gap:24px">
      ${s.kicker ? `<div class="kicker" id="bk" style="opacity:0">${s.kicker}</div>` : ''}
      ${s.title ? `<div class="anton" id="bt" style="font-size:58px;line-height:1;opacity:0;margin-bottom:6px">${s.title}</div>` : ''}
      <div style="display:flex;flex-direction:column;gap:18px">
        ${items.map((it, i) => {
          const text = typeof it === 'string' ? it : (it.text || it.label || '');
          const col = (typeof it === 'object' && it.color) ? it.color : 'var(--accent)';
          return `<div id="bp${i}" class="card" style="opacity:0;padding:22px 32px;display:flex;align-items:center;gap:22px;border-left:5px solid ${col}">
            <div style="width:36px;height:36px;border-radius:8px;background:${col};color:#05080F;display:flex;align-items:center;justify-content:center;font-family:Anton;font-size:22px;flex-shrink:0">${i + 1}</div>
            <div class="anton" style="font-size:34px;line-height:1.15;color:var(--text);letter-spacing:0.02em">${text}</div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
    const tl = gsap.timeline();
    const fast = Math.min(1, (s.dur || 2.8) / 3.0);
    if (s.kicker) tl.fromTo('#bk', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.25 * fast }, 0.05);
    if (s.title) tl.fromTo('#bt', { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.32 * fast }, 0.12);
    const stepT = Math.max(0.28, ((s.dur || 2.8) - 0.8) / Math.max(1, items.length));
    items.forEach((_, i) => {
      const at = 0.22 + i * stepT;
      tl.fromTo(`#bp${i}`, { x: -60, opacity: 0, scale: 0.96 }, { x: 0, opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(1.5)' }, at);
      addSheen(document.getElementById(`bp${i}`), tl, at + 0.15, 0.55);
      mark(at + 0.03, 'pop_ui');
    });
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- NEW: Timeline nodes ---- */
  timeline(s) {
    const nodes = (s.nodes || s.items || []).slice(0, 4);
    const isR = s.orientation === 'reel'; const padX = isR ? '48px' : '130px'; const padBot = s.captionText ? (isR ? '460px' : '140px') : (isR ? '180px' : '0'); const padTop = isR ? '140px' : '0';
    stage().innerHTML = `<div style="position:absolute;inset:0;padding:${padTop} ${padX} ${padBot} ${padX};display:flex;flex-direction:column;justify-content:center;gap:42px">
      ${s.kicker ? `<div class="kicker" id="tlk" style="opacity:0">${s.kicker}</div>` : ''}
      <div style="position:relative;display:flex;justify-content:space-between;align-items:flex-start;gap:24px;padding-top:34px">
        <div id="tlLine" style="position:absolute;top:52px;left:40px;width:0%;height:4px;background:linear-gradient(90deg,var(--accent),var(--accent2))"></div>
        ${nodes.map((nd, i) => `
          <div id="tln${i}" style="flex:1;display:flex;flex-direction:column;gap:14px;opacity:0;position:relative;z-index:2">
            <div style="width:36px;height:36px;border-radius:50%;background:var(--bg0);border:4px solid ${nd.color || 'var(--accent)'};box-shadow:0 0 18px ${nd.color || 'var(--accent)'}"></div>
            <div class="card" style="padding:24px 24px">
              <div class="mono" style="font-size:17px;color:${nd.color || 'var(--accent)'};letter-spacing:0.2em">${nd.date || nd.step || 'PHASE 0' + (i + 1)}</div>
              <div class="anton" style="font-size:34px;color:var(--text);margin-top:6px;line-height:1.1">${nd.title || nd.label || ''}</div>
              ${nd.sub ? `<div class="mono" style="font-size:16px;color:var(--muted);margin-top:8px;line-height:1.45">${nd.sub}</div>` : ''}
            </div>
          </div>`).join('')}
      </div>
    </div>`;
    const tl = gsap.timeline();
    if (s.kicker) tl.fromTo('#tlk', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.25 }, 0.06);
    tl.to('#tlLine', { width: '92%', duration: Math.min(1.5, (s.dur || 3) * 0.6), ease: 'power2.inOut' }, 0.16);
    const step = Math.max(0.24, ((s.dur || 3) - 0.8) / Math.max(1, nodes.length));
    nodes.forEach((_, i) => {
      const at = 0.2 + i * step;
      tl.fromTo(`#tln${i}`, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'back.out(1.6)' }, at);
      mark(at, 'tick');
    });
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- NEW: Classified Redacted Reveal ---- */
  redacted(s) {
    const isR = s.orientation === 'reel'; const padX = isR ? '48px' : '130px'; const padBot = s.captionText ? (isR ? '460px' : '140px') : (isR ? '180px' : '0'); const padTop = isR ? '140px' : '0';
    stage().innerHTML = `<div style="position:absolute;inset:0;padding:${padTop} ${padX} ${padBot} ${padX};display:flex;align-items:center;justify-content:center;flex-direction:column;gap:28px">
      <div class="kicker" id="rk" style="opacity:0">${s.kicker || 'DECLASSIFIED RECORD'}</div>
      <div id="rcard" class="card" style="padding:52px 64px;width:100%;max-width:1200px;border-top:5px solid var(--accent)">
        <div class="anton" style="font-size:66px;line-height:1.12;color:var(--text)">
          ${(s.lines || []).map((l, i) => `
            <div style="position:relative;display:inline-block;margin:8px 0">
              <span style="color:${l.highlight ? 'var(--accent)' : 'var(--text)'}">${l.text}</span>
              ${l.redact !== false ? `<div id="rd${i}" style="position:absolute;inset:-2px -8px;background:var(--accent);transform-origin:right center"></div>` : ''}
            </div><br>`).join('')}
        </div>
        ${s.sub ? `<div id="rsub" class="mono" style="opacity:0;font-size:20px;letter-spacing:0.2em;color:var(--muted);margin-top:20px">${s.sub}</div>` : ''}
      </div>
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#rk', { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.06);
    tl.fromTo('#rcard', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power3.out' }, 0.12);
    const step = Math.max(0.28, ((s.dur || 2.8) - 0.8) / Math.max(1, (s.lines || []).length));
    (s.lines || []).forEach((l, i) => {
      if (l.redact === false) return;
      const at = 0.35 + i * step;
      tl.to(`#rd${i}`, { scaleX: 0, duration: 0.32, ease: 'power4.inOut' }, at);
      mark(at + 0.05, i === 0 ? 'paper_slide' : 'stamp');
      camImpact(tl, at + 0.05, 0.85);
    });
    if (s.sub) tl.fromTo('#rsub', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.9);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- NEW: Precision Gauge Meter ---- */
  meter(s) {
    const val = Math.max(0, Math.min(100, Number(s.value ?? 78)));
    const deg = -90 + (val / 100) * 180;
    const col = s.color || (val > 70 ? 'var(--danger)' : 'var(--accent)');
    const isR = s.orientation === 'reel'; const padX = isR ? '48px' : '130px'; const padBot = s.captionText ? (isR ? '460px' : '140px') : (isR ? '180px' : '0'); const padTop = isR ? '140px' : '0';
    stage().innerHTML = `<div style="position:absolute;inset:0;padding:${padTop} ${padX} ${padBot} ${padX};display:flex;align-items:center;justify-content:center;flex-direction:column;gap:20px">
      <div class="kicker" id="mk" style="opacity:0">${s.kicker || 'INDEX METER'}</div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:12px">
        <svg viewBox="0 0 400 225" width="520" height="292">
          <path d="M 40 200 A 160 160 0 0 1 360 200" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="28" stroke-linecap="round"/>
          <path id="marc" d="M 40 200 A 160 160 0 0 1 360 200" fill="none" stroke="${col}" stroke-width="28" stroke-linecap="round" stroke-dasharray="503" stroke-dashoffset="503"/>
          <g id="needle" style="transform-origin:200px 200px;transform:rotate(-90deg)">
            <polygon points="195,200 205,200 200,54" fill="var(--text)"/>
            <circle cx="200" cy="200" r="15" fill="var(--accent)"/>
          </g>
        </svg>
        <div id="mval" class="anton" style="font-size:108px;line-height:0.95;color:${col}">${s.prefix || ''}0${s.suffix || '%'}</div>
      </div>
      <div id="mlab" class="anton" style="font-size:44px;color:var(--text);opacity:0;text-align:center">${s.label || ''}</div>
    </div>`;
    const tl = gsap.timeline();
    const fast = Math.min(1, (s.dur || 2.8) / 2.8);
    tl.fromTo('#mk', { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.05);
    tl.to('#marc', { strokeDashoffset: 503 * (1 - val / 100), duration: 1.0 * fast, ease: 'power3.out' }, 0.2);
    tl.to('#needle', { rotation: deg, duration: 1.0 * fast, ease: 'back.out(1.2)' }, 0.2);
    counter(tl, document.getElementById('mval'), 0, val, 1.0 * fast, 0.2, v => Math.round(v) + (s.suffix || '%'));
    mark(0.22, 'laser_scan');
    mark(1.15 * fast, 'impact');
    camImpact(tl, 1.15 * fast, 1.0);
    tl.fromTo('#mlab', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35 }, 0.65 * fast);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- NEW: Kinetic Quote ---- */
  kinetic_quote(s) {
    const isR = s.orientation === 'reel'; const padX = isR ? '48px' : '130px'; const padBot = s.captionText ? (isR ? '460px' : '140px') : (isR ? '180px' : '0'); const padTop = isR ? '140px' : '0';
    stage().innerHTML = `<div style="position:absolute;inset:0;padding:${padTop} ${padX} ${padBot} ${padX};display:flex;align-items:center;justify-content:center;flex-direction:column">
      <div id="qcard" class="card" style="opacity:0;padding:56px 68px;width:100%;max-width:1280px;border-left:8px solid var(--accent)">
        <div class="anton" style="font-size:120px;line-height:0.6;color:var(--accent);opacity:0.4;margin-bottom:10px">“</div>
        <div id="qt" class="anton" style="font-size:${s.size || 58}px;line-height:1.15;color:var(--text)">${s.quote || s.text || ''}</div>
        <div id="qdiv" class="divline" style="width:0;margin:28px 0 20px"></div>
        <div id="qa" class="mono" style="opacity:0;font-size:21px;letter-spacing:0.24em;color:var(--accent)">— ${s.author || 'PRIMARY SOURCE'}</div>
      </div>
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#qcard', { y: 36, scale: 0.95, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.42, ease: 'power3.out' }, 0.1);
    mark(0.14, 'whoosh_soft');
    addSheen(document.getElementById('qcard'), tl, 0.55, 0.75);
    tl.to('#qdiv', { width: 320, duration: 0.4 }, 0.45);
    tl.fromTo('#qa', { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: 0.32 }, 0.58);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- NEW: Split Screen (Stock Photo + Graphic Callout) ---- */
  split_screen(s) {
    const imgSrc = s.imgSrc || `../../assets/images/${s.img || 'cards_0'}.jpg`;
    const reel = s.orientation === 'reel';
    const dir = reel ? 'column' : 'row';
    const padBot = s.captionText ? (reel ? '470px' : '170px') : '90px';
    stage().innerHTML = `<div style="position:absolute;inset:100px 64px ${padBot} 64px;display:flex;flex-direction:${dir};gap:32px;align-items:stretch">
      <div id="spImgWrap" class="card" style="flex:1.05;overflow:hidden;position:relative;opacity:0">
        <img id="spImg" src="${imgSrc}" style="width:100%;height:100%;object-fit:cover;transform-origin:center center">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 50%,rgba(5,8,15,0.75) 100%)"></div>
        ${s.badge ? `<div class="mono" style="position:absolute;left:22px;bottom:18px;padding:7px 14px;background:var(--accent);color:#05080F;font-weight:700;font-size:15px;letter-spacing:0.18em;border-radius:6px">${s.badge}</div>` : ''}
      </div>
      <div id="spInfo" class="card" style="flex:1;padding:40px 44px;display:flex;flex-direction:column;justify-content:center;gap:18px;opacity:0;border-top:4px solid ${s.color || 'var(--accent)'}">
        ${s.kicker ? `<div class="kicker">${s.kicker}</div>` : ''}
        <div class="anton" style="font-size:${reel ? 58 : 66}px;line-height:1.02;color:${s.color || 'var(--text)'}">${s.title || ''}</div>
        ${s.sub ? `<div class="mono" style="font-size:20px;line-height:1.5;color:var(--muted)">${s.sub}</div>` : ''}
      </div>
    </div>`;
    attachImgFallback('spImg');
    const tl = gsap.timeline();
    tl.fromTo('#spImgWrap', { x: -45, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.08);
    tl.fromTo('#spImg', { scale: 1.0 }, { scale: 1.12, duration: s.dur, ease: 'none' }, 0);
    tl.fromTo('#spInfo', { x: 45, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.18);
    mark(0.14, 'shutter');
    addSheen(document.getElementById('spInfo'), tl, 0.55, 0.7);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- NEW: Dedicated Fast-Paced Reel Visual Beat (Safe Upper 58% Focus) ---- */
  reel_beat(s) {
    const hasImg = !!s.imgSrc || !!s.img;
    const imgSrc = s.imgSrc || (s.img ? `../../assets/images/${s.img}.jpg` : '');
    stage().innerHTML = `<div style="position:absolute;top:150px;left:48px;right:48px;bottom:470px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;text-align:center">
      ${s.kicker ? `<div id="rbk" class="kicker" style="opacity:0">${s.kicker}</div>` : ''}
      ${hasImg ? `<div id="rbpic" class="card" style="width:100%;height:420px;overflow:hidden;opacity:0;border:2px solid rgba(255,255,255,0.16)">
        <img id="rbimg" src="${imgSrc}" style="width:100%;height:100%;object-fit:cover">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,rgba(5,8,15,0.8) 100%)"></div>
      </div>` : ''}
      ${s.stat ? `<div id="rbstat" class="anton" style="font-size:170px;line-height:0.92;color:${s.color || 'var(--accent)'};opacity:0">${s.stat}</div>` : ''}
      <div id="rbtitle" class="anton" style="font-size:${s.size || 78}px;line-height:1.02;color:${s.stat ? 'var(--text)' : (s.color || 'var(--text)')};opacity:0">${s.title || ''}</div>
      ${s.sub ? `<div id="rbsub" class="mono" style="font-size:24px;letter-spacing:0.18em;color:var(--muted);opacity:0">${s.sub}</div>` : ''}
    </div>`;
    const tl = gsap.timeline();
    if (s.kicker) tl.fromTo('#rbk', { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.25 }, 0.05);
    if (hasImg) {
      attachImgFallback('rbimg');
      tl.fromTo('#rbpic', { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(1.4)' }, 0.1);
      tl.fromTo('#rbimg', { scale: 1.0 }, { scale: 1.14, duration: s.dur, ease: 'none' }, 0);
      mark(0.12, 'shutter');
    }
    if (s.stat) {
      tl.fromTo('#rbstat', { scale: 1.35, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.36, ease: 'power4.out' }, 0.12);
      mark(0.14, 'impact');
      camImpact(tl, 0.14, 1.1);
    }
    tl.fromTo('#rbtitle', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.36, ease: 'power3.out' }, s.stat ? 0.32 : 0.15);
    if (s.sub) tl.fromTo('#rbsub', { opacity: 0 }, { opacity: 1, duration: 0.28 }, 0.45);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- Upgraded Stock Photography Scene ---- */
  stock(s) {
    const imgSrc = s.imgSrc || `../../assets/images/${s.img || 'cards_0'}.jpg`;
    const isReel = s.orientation === 'reel';
    const padBot = s.captionText ? (isReel ? '570px' : '200px') : '90px';
    stage().innerHTML = `
      <div style="position:absolute;inset:0;overflow:hidden">
        <img id="stimg" src="${imgSrc}" style="width:100%;height:100%;object-fit:cover;transform-origin:50% 50%;filter:contrast(1.08) saturate(0.84) brightness(0.72)">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(4,7,13,0.45) 0%, rgba(4,7,13,0.18) 45%, rgba(4,7,13,0.88) 100%)"></div>
      </div>
      <div id="vf" style="position:absolute;inset:${isReel ? '120px 34px 360px 34px' : '90px 56px 150px 56px'};pointer-events:none;opacity:0">
        <div style="position:absolute;top:0;left:0;width:36px;height:36px;border-top:3px solid var(--accent);border-left:3px solid var(--accent)"></div>
        <div style="position:absolute;top:0;right:0;width:36px;height:36px;border-top:3px solid var(--accent);border-right:3px solid var(--accent)"></div>
        <div style="position:absolute;bottom:0;left:0;width:36px;height:36px;border-bottom:3px solid var(--accent);border-left:3px solid var(--accent)"></div>
        <div style="position:absolute;bottom:0;right:0;width:36px;height:36px;border-bottom:3px solid var(--accent);border-right:3px solid var(--accent)"></div>
      </div>
      <div style="position:absolute;left:${isReel ? 48 : 72}px;right:${isReel ? 48 : 72}px;bottom:${padBot};display:flex;flex-direction:column;gap:12px">
        ${s.tag ? `<div id="sttag" class="mono" style="opacity:0;display:inline-block;align-self:flex-start;padding:6px 14px;background:var(--accent);color:#05080F;font-weight:700;font-size:15px;letter-spacing:0.22em;border-radius:4px">${s.tag}</div>` : ''}
        ${s.badge ? `<div id="stbadge" class="anton" style="opacity:0;font-size:${isReel ? 64 : 74}px;line-height:0.98;color:var(--text);text-shadow:0 6px 24px rgba(0,0,0,0.9)">${s.badge}</div>` : ''}
      </div>`;
    const tl = gsap.timeline();
    attachImgFallback('stimg');
    const zoomDir = (s.style || 1) >= 0;
    tl.fromTo('#stimg',
      { scale: zoomDir ? 1.0 : 1.14, x: zoomDir ? -16 : 16 },
      { scale: zoomDir ? 1.14 : 1.0, x: zoomDir ? 16 : -16, duration: s.dur, ease: 'none' }, 0);
    tl.fromTo('#vf', { opacity: 0, scale: 1.04 }, { opacity: 0.78, scale: 1, duration: 0.45, ease: 'power2.out' }, 0.1);
    if (s.tag) tl.fromTo('#sttag', { x: -24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35 }, 0.16);
    if (s.badge) tl.fromTo('#stbadge', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: 'power3.out' }, 0.24);
    mark(0.10, 'shutter');
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- Legacy/Documentary Builders (Fixed & Kept Fast) ---- */
  cascade(s) {
    stage().innerHTML = `<div style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:30px;padding:0 150px">
      <div class="kicker" id="kick" style="opacity:0">${s.kicker}</div>
      <div style="position:relative;display:flex;flex-direction:column;gap:26px;padding-left:48px">
        <div id="spine" style="position:absolute;left:12px;top:24px;width:3px;height:0;background:linear-gradient(180deg,var(--accent),var(--danger))"></div>
        ${(s.rows || []).map((r, i) => `
        <div style="position:relative;display:flex;align-items:center">
          <div id="nd${i}" style="position:absolute;left:-44px;width:18px;height:18px;border-radius:50%;background:${r.color || 'var(--accent)'};box-shadow:0 0 14px ${r.color || 'var(--accent)'};opacity:0;z-index:3"></div>
          <div class="row card" id="row${i}" style="flex:1;display:flex;align-items:center;gap:38px;padding:22px 38px;opacity:0;border-left:4px solid ${r.color || 'var(--accent)'}">
            <div class="bignum cn" id="cn${i}" style="font-size:${r.size || 104}px;color:${r.color || 'var(--text)'};min-width:380px">$0</div>
            <div>
              <div class="anton" style="font-size:36px;color:var(--text);letter-spacing:0.05em">${r.label}</div>
              <div class="mono" style="font-size:17px;color:var(--muted);letter-spacing:0.18em;margin-top:6px">${r.sub || ''}</div>
            </div>
          </div>
        </div>`).join('')}
      </div>
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#kick', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.35 }, 0.08);
    const stag = s.stagger || 0.7;
    tl.to('#spine', { height: '86%', duration: 0.4 + Math.max(0, (s.rows || []).length - 1) * stag, ease: 'power1.inOut' }, 0.3);
    (s.rows || []).forEach((r, i) => {
      const at = 0.35 + i * stag;
      tl.fromTo(`#row${i}`, { x: -65, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, at);
      tl.fromTo(`#nd${i}`, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, at + 0.06);
      mark(at, 'whoosh_soft');
      counter(tl, document.getElementById(`cn${i}`), 0, r.to, 0.75, at + 0.15, r.format);
      mark(at + 0.85, 'tick');
      addSheen(document.getElementById(`row${i}`), tl, at + 0.5, 0.6);
    });
    tl.to({}, { duration: s.dur });
    return tl;
  },

  formula(s) {
    const rows = (s.tokens || []).map((t, i) => `
      <div class="ftok card" id="tk${i}" style="opacity:0;display:flex;align-items:center;gap:26px;padding:22px 40px">
        <div class="mono" style="font-size:18px;color:var(--accent);letter-spacing:0.25em">${String(i + 1).padStart(2, '0')}</div>
        <div class="anton" style="font-size:${t.size || 58}px;color:${t.color || 'var(--text)'}">${t.text}</div>
        ${t.note ? `<div class="mono" style="font-size:18px;color:var(--muted);margin-left:auto">${t.note}</div>` : ''}
      </div>`).join('');
    stage().innerHTML = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:24px;padding:0 130px">
      <div class="kicker" id="kick" style="opacity:0">${s.kicker || ''}</div>
      <div style="display:flex;flex-direction:${s.col ? 'column' : 'row'};gap:22px;width:100%;max-width:1040px">${rows}</div>
      ${s.result ? `<div id="res" class="card" style="opacity:0;padding:28px 60px;display:flex;align-items:baseline;gap:28px;border:2px solid var(--accent)">
        <div class="mono" style="font-size:20px;color:var(--muted);letter-spacing:0.24em">= RESULT</div>
        <div class="anton" id="resn" style="font-size:102px;color:var(--accent)">$0</div>
      </div>` : ''}
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#kick', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.06);
    (s.tokens || []).forEach((_, i) => {
      const at = 0.25 + i * 0.55;
      tl.fromTo(`#tk${i}`, { y: 32, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: 'back.out(1.5)' }, at);
      mark(at + 0.04, 'swipe');
    });
    if (s.result) {
      const at = 0.25 + (s.tokens || []).length * 0.55 + 0.15;
      tl.fromTo('#res', { scale: 0.78, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.8)' }, at);
      counter(tl, document.getElementById('resn'), 0, s.result, 0.75, at + 0.08);
      mark(at + 0.12, 'impact');
      camImpact(tl, at + 0.12, 1.0);
    }
    tl.to({}, { duration: s.dur });
    return tl;
  },

  donut(s) {
    const R = 150, C = 2 * Math.PI * R;
    const pctTarget = Number(s.pct || 90);
    stage().innerHTML = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:90px;padding:0 100px">
      <div style="position:relative;width:420px;height:420px;display:flex;align-items:center;justify-content:center">
        <svg viewBox="0 0 400 400" width="400" height="400" style="transform:rotate(-90deg)">
          <circle cx="200" cy="200" r="${R}" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="46"/>
          <circle id="arc" cx="200" cy="200" r="${R}" fill="none" stroke="var(--danger)" stroke-width="46" stroke-dasharray="${C}" stroke-dashoffset="${C}"/>
        </svg>
        <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
          <div id="pct" class="anton" style="font-size:112px;color:var(--danger)">0%</div>
          <div class="mono" style="font-size:16px;color:var(--muted);letter-spacing:0.24em">${s.centerSub || 'SHARE'}</div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:26px;min-width:520px">
        <div class="kicker" id="kick" style="opacity:0">${s.kicker || ''}</div>
        ${(s.legend || []).map((l, i) => `
          <div id="lg${i}" class="card" style="opacity:0;display:flex;align-items:center;gap:22px;padding:24px 32px;border-left:5px solid ${l.color}">
            <div style="width:20px;height:20px;border-radius:5px;background:${l.color}"></div>
            <div>
              <div class="anton" style="font-size:40px;color:var(--text)">${l.v}</div>
              <div class="mono" style="font-size:16px;color:var(--muted);margin-top:4px">${l.t || ''}</div>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#kick', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.08);
    tl.to('#arc', { strokeDashoffset: C * (1 - pctTarget / 100), duration: 1.1, ease: 'power3.inOut' }, 0.25);
    counter(tl, document.getElementById('pct'), 0, pctTarget, 1.0, 0.25, v => Math.round(v) + '%');
    mark(0.28, 'riser_short');
    mark(1.3, 'impact');
    (s.legend || []).forEach((_, i) => tl.fromTo(`#lg${i}`, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4 }, 0.55 + i * 0.35));
    tl.to({}, { duration: s.dur });
    return tl;
  },

  curvechart(s) {
    const pts = s.points || [[80, 120], [260, 145], [480, 180], [720, 225], [960, 285], [1160, 390]];
    const dStr = pts.map((p, i) => (i === 0 ? 'M' : 'L') + p[0] + ' ' + p[1]).join(' ');
    stage().innerHTML = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:24px;padding:0 120px">
      <div class="kicker" id="kick" style="opacity:0">${s.kicker || 'TREND TRAJECTORY'}</div>
      <div class="card" style="padding:34px 44px;width:1280px">
        <svg viewBox="0 0 1220 440" width="1190" height="420">
          <line x1="60" y1="395" x2="1180" y2="395" stroke="rgba(255,255,255,0.16)" stroke-width="2"/>
          <path id="cpath" d="${dStr}" fill="none" stroke="${s.color || 'var(--accent)'}" stroke-width="6" stroke-linecap="round" stroke-dasharray="1600" stroke-dashoffset="1600"/>
        </svg>
      </div>
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#kick', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.06);
    tl.to('#cpath', { strokeDashoffset: 0, duration: Math.max(0.9, (s.dur || 3) * 0.6), ease: 'power2.inOut' }, 0.2);
    mark(0.25, 'riser_short');
    tl.to({}, { duration: s.dur });
    return tl;
  },

  barchart(s) {
    const bars = s.bars || [];
    const isR = s.orientation === 'reel'; const padX = isR ? '48px' : '130px'; const padBot = s.captionText ? (isR ? '460px' : '140px') : (isR ? '180px' : '0'); const padTop = isR ? '140px' : '0';
    stage().innerHTML = `<div style="position:absolute;inset:0;padding:${padTop} ${padX} ${padBot} ${padX};display:flex;align-items:center;justify-content:center;flex-direction:column;gap:42px">
      <div class="kicker" id="kick" style="opacity:0">${s.kicker || ''}</div>
      <div style="display:flex;align-items:flex-end;justify-content:center;gap:${isR ? 28 : 58}px;width:100%">
        ${bars.map((b, i) => `
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;width:${isR ? 220 : 250}px">
            <div id="bv${i}" class="anton" style="font-size:52px;line-height:1;color:${b.color || 'var(--accent)'};opacity:0">${b.value}</div>
            <div style="width:${isR ? 132 : 150}px;height:${isR ? 250 : 290}px;display:flex;align-items:flex-end;justify-content:center">
              <div id="bar${i}" style="width:100%;height:0px;border-radius:12px 12px 4px 4px;background:${b.color || 'var(--accent)'}"></div>
            </div>
            <div class="anton" style="font-size:28px;color:var(--text);text-align:center">${b.label}</div>
            ${b.sub ? `<div class="mono" style="font-size:16px;color:var(--muted);text-align:center">${b.sub}</div>` : ''}
          </div>`).join('')}
      </div>
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#kick', { opacity: 0 }, { opacity: 1, duration: 0.28 }, 0.06);
    const step = Math.max(0.2, ((s.dur || 3) - 1.0) / Math.max(1, bars.length));
    bars.forEach((b, i) => {
      const at = 0.22 + i * step;
      tl.to(`#bar${i}`, { height: Math.max(24, Math.round((b.h || 0.5) * (isR ? 240 : 280))), duration: 0.55, ease: 'power3.out' }, at);
      tl.fromTo(`#bv${i}`, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35 }, at + 0.25);
      mark(at + 0.1, 'pop_ui');
    });
    tl.to({}, { duration: s.dur });
    return tl;
  },

  compare(s) {
    const cols = s.cols || [];
    const isR = s.orientation === 'reel'; const padX = isR ? '48px' : '130px'; const padBot = s.captionText ? (isR ? '460px' : '140px') : (isR ? '180px' : '0'); const padTop = isR ? '140px' : '0';
    stage().innerHTML = `<div style="position:absolute;inset:0;padding:${padTop} ${padX} ${padBot} ${padX};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px">
      <div class="kicker" id="kick" style="opacity:0">${s.kicker || 'COMPARISON'}</div>
      <div style="display:flex;gap:42px;width:100%;max-width:1280px">
        ${cols.map((c, i) => `
          <div id="cc${i}" class="card" style="flex:1;padding:42px 44px;opacity:0;border-top:5px solid ${c.color || 'var(--accent)'}">
            <div style="display:flex;align-items:center;gap:18px;margin-bottom:20px">
              ${c.icon ? `<div style="font-size:44px">${c.icon}</div>` : ''}
              <div class="anton" style="font-size:56px;color:${c.color || 'var(--text)'}">${c.title}</div>
            </div>
            <div class="mono" style="font-size:21px;line-height:1.6;color:var(--text)">${c.body}</div>
          </div>`).join('')}
      </div>
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#kick', { opacity: 0 }, { opacity: 1, duration: 0.28 }, 0.06);
    cols.forEach((_, i) => {
      const at = 0.22 + i * 0.32;
      tl.fromTo(`#cc${i}`, { x: i === 0 ? -55 : 55, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, at);
      addSheen(document.getElementById(`cc${i}`), tl, at + 0.3, 0.65);
      mark(at + 0.05, 'impact_soft');
    });
    tl.to({}, { duration: s.dur });
    return tl;
  },

  flow(s) {
    const isR = s.orientation === 'reel'; const padX = isR ? '48px' : '130px'; const padBot = s.captionText ? (isR ? '460px' : '140px') : (isR ? '180px' : '0'); const padTop = isR ? '140px' : '0';
    stage().innerHTML = `<div style="position:absolute;inset:0;padding:${padTop} ${padX} ${padBot} ${padX};display:flex;flex-direction:column;justify-content:center;gap:24px">
      <div class="kicker" id="kick" style="opacity:0">${s.kicker || ''}</div>
      ${(s.rows || []).map((r, i) => `
        <div id="fl${i}" class="card" style="opacity:0;display:flex;align-items:center;justify-content:space-between;padding:24px 40px;border-left:5px solid ${r.color || 'var(--accent)'}">
          <div class="anton" style="font-size:40px;color:var(--text)">${r.left}</div>
          <div class="anton" style="font-size:38px;color:var(--accent)">→</div>
          <div class="anton" style="font-size:40px;color:${r.color || 'var(--accent)'}">${r.right}</div>
        </div>`).join('')}
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#kick', { opacity: 0 }, { opacity: 1, duration: 0.26 }, 0.06);
    const step = Math.max(0.22, ((s.dur || 3) - 0.7) / Math.max(1, (s.rows || []).length));
    (s.rows || []).forEach((_, i) => {
      const at = 0.22 + i * step;
      tl.fromTo(`#fl${i}`, { x: -50, opacity: 0 }, { x: 0, opacity: 1, duration: 0.38, ease: 'power3.out' }, at);
      mark(at + 0.04, 'swipe');
    });
    tl.to({}, { duration: s.dur });
    return tl;
  },

  step(s) {
    const isR = s.orientation === 'reel'; const padX = isR ? '48px' : '130px'; const padBot = s.captionText ? (isR ? '460px' : '140px') : (isR ? '180px' : '0'); const padTop = isR ? '140px' : '0';
    stage().innerHTML = `<div style="position:absolute;inset:0;padding:${padTop} ${padX} ${padBot} ${padX};display:flex;flex-direction:column;justify-content:center;gap:24px">
      <div style="display:flex;align-items:center;gap:30px">
        <div id="stn" class="anton" style="font-size:150px;line-height:0.9;color:var(--accent);opacity:0">0${s.num || 1}</div>
        <div>
          <div id="stt" class="anton" style="font-size:74px;line-height:1;color:var(--text);opacity:0">${s.title || ''}</div>
          <div id="sts" class="mono" style="font-size:20px;letter-spacing:0.22em;color:var(--muted);margin-top:8px;opacity:0">${s.sub || ''}</div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:16px">
        ${(s.rows || []).map((r, i) => `
          <div id="str${i}" class="card" style="opacity:0;padding:20px 32px;font-size:28px;color:var(--text);border-left:4px solid var(--accent)">${r}</div>`).join('')}
      </div>
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#stn', { scale: 1.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.38, ease: 'power4.out' }, 0.08);
    tl.fromTo('#stt', { x: 30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.38 }, 0.16);
    tl.fromTo('#sts', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.28);
    mark(0.12, 'impact_soft');
    (s.rows || []).forEach((_, i) => {
      const at = 0.38 + i * 0.36;
      tl.fromTo(`#str${i}`, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.34 }, at);
      mark(at, 'pop_ui');
    });
    tl.to({}, { duration: s.dur });
    return tl;
  },

  endcard(s) {
    const chName = formatBrandTitle(s.brandName || (s.theme && s.theme.brandName) || 'FRAMEFLOW');
    stage().innerHTML = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:28px;text-align:center;padding:0 120px">
      <div id="ec0" class="kicker" style="opacity:0">${s.kicker || 'NEXT EPISODE'}</div>
      <div id="ec1" class="anton" style="font-size:96px;line-height:0.98;color:var(--text);opacity:0">${s.headline || 'SUBSCRIBE FOR MORE'}</div>
      <div id="ec2" class="divline" style="width:0px"></div>
      <div id="ec3" class="anton" style="font-size:44px;letter-spacing:0.18em;color:var(--accent);opacity:0">${chName}</div>
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#ec0', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.1);
    tl.fromTo('#ec1', { scale: 0.88, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.5)' }, 0.22);
    tl.to('#ec2', { width: 460, duration: 0.45 }, 0.55);
    tl.fromTo('#ec3', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.35 }, 0.72);
    mark(0.25, 'chime_reveal');
    tl.to({}, { duration: s.dur });
    return tl;
  },

  reeltext(s) {
    stage().innerHTML = `<div style="position:absolute;top:150px;left:48px;right:48px;bottom:480px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:20px;text-align:center">
      ${(s.lines || []).map((l, i) => `
        <div id="rt${i}" class="anton" style="font-size:${l.size || 118}px;line-height:0.95;color:${l.color || 'var(--text)'};opacity:0">${l.text}</div>`).join('')}
      ${s.sub ? `<div id="rtsub" class="mono" style="font-size:24px;letter-spacing:0.18em;color:var(--muted);opacity:0;margin-top:10px">${s.sub}</div>` : ''}
    </div>`;
    const tl = gsap.timeline();
    const fast = Math.min(1, (s.dur || 2.4) / 2.2);
    (s.lines || []).forEach((_, i) => {
      const at = 0.08 + i * (0.3 * fast);
      tl.fromTo(`#rt${i}`, { scale: 1.28, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.36 * fast, ease: 'power4.out' }, at);
      mark(at, i === 0 ? 'impact' : 'impact_soft');
      camImpact(tl, at, 1.05);
    });
    if (s.sub) tl.fromTo('#rtsub', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3 }, 0.45 * fast);
    tl.to({}, { duration: s.dur });
    return tl;
  },

  reelsplit(s) {
    stage().innerHTML = `<div style="position:absolute;top:150px;left:48px;right:48px;bottom:480px;display:flex;flex-direction:column;justify-content:center;gap:24px">
      <div style="display:flex;gap:20px">
        <div id="rsA" class="card" style="flex:1;padding:34px 20px;text-align:center;opacity:0;border-top:4px solid ${s.a?.color || 'var(--accent)'}">
          <div class="anton" style="font-size:94px;color:${s.a?.color || 'var(--accent)'}">${s.a?.v || ''}</div>
          <div class="mono" style="font-size:19px;color:var(--muted);margin-top:8px">${s.a?.l || ''}</div>
        </div>
        <div id="rsB" class="card" style="flex:1;padding:34px 20px;text-align:center;opacity:0;border-top:4px solid ${s.b?.color || 'var(--danger)'}">
          <div class="anton" style="font-size:94px;color:${s.b?.color || 'var(--danger)'}">${s.b?.v || ''}</div>
          <div class="mono" style="font-size:19px;color:var(--muted);margin-top:8px">${s.b?.l || ''}</div>
        </div>
      </div>
      ${s.punch ? `<div id="rsp" class="anton" style="opacity:0;font-size:52px;text-align:center;color:var(--accent)">${s.punch}</div>` : ''}
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#rsA', { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.36, ease: 'back.out(1.5)' }, 0.1);
    tl.fromTo('#rsB', { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.36, ease: 'back.out(1.5)' }, 0.32);
    mark(0.14, 'whoosh_fast');
    mark(0.36, 'impact');
    if (s.punch) {
      const pAt = Math.min(s.dur - 0.6, s.punchAt || 0.75);
      tl.fromTo('#rsp', { scale: 0.76, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.38, ease: 'back.out(1.8)' }, pAt);
      mark(pAt, 'boom_cinematic');
      camImpact(tl, pAt, 1.15);
    }
    tl.to({}, { duration: s.dur });
    return tl;
  },

  reelcta(s) {
    stage().innerHTML = `<div style="position:absolute;top:150px;left:48px;right:48px;bottom:440px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:28px">
      <div id="c0" class="pill" style="opacity:0">${s.pill || 'FULL BREAKDOWN'}</div>
      <div id="ccard" class="card" style="opacity:0;padding:44px 44px;text-align:center;width:100%;border-top:4px solid var(--accent)">
        <div id="c1" class="anton" style="opacity:0;font-size:74px;line-height:1.05;color:var(--text)">${s.title || ''}</div>
        <div id="cdiv" class="divline" style="width:0;margin:24px auto"></div>
        <div id="c2" class="mono" style="opacity:0;font-size:22px;letter-spacing:0.2em;color:var(--accent);line-height:1.9">${(s.rows || []).join('<br>')}</div>
      </div>
      <div id="c3" class="anton" style="opacity:0;font-size:44px;color:var(--accent)">▶ ${s.cta || 'FOLLOW FOR PART 2'}</div>
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#c0', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.28 }, 0.08);
    tl.fromTo('#ccard', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.36, ease: 'power3.out' }, 0.18);
    tl.fromTo('#c1', { opacity: 0 }, { opacity: 1, duration: 0.32 }, 0.26);
    tl.to('#cdiv', { width: 340, duration: 0.32 }, 0.42);
    tl.fromTo('#c2', { opacity: 0 }, { opacity: 1, duration: 0.32 }, 0.52);
    tl.fromTo('#c3', { scale: 0.72, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.38, ease: 'back.out(1.9)' }, 0.72);
    mark(0.76, 'chime_reveal');
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- NEW v4: Scroll-Stop Feed Hook (fake social feed slams to a halt) ---- */
  feed_scroll(s) {
    const card = (i) => `
      <div style="background:rgba(10,16,28,0.94);border:1px solid rgba(255,255,255,0.08);border-radius:18px;overflow:hidden;margin-bottom:26px;box-shadow:0 18px 44px rgba(0,0,0,0.5)">
        <div style="display:flex;align-items:center;gap:16px;padding:20px 24px">
          <div style="width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,hsl(${(i * 67) % 360} 60% 45%),hsl(${(i * 67 + 80) % 360} 60% 35%));flex-shrink:0"></div>
          <div style="flex:1">
            <div style="height:14px;width:38%;background:rgba(255,255,255,0.22);border-radius:7px"></div>
            <div style="height:10px;width:24%;background:rgba(255,255,255,0.1);border-radius:5px;margin-top:8px"></div>
          </div>
          <div style="width:34px;height:8px;background:rgba(255,255,255,0.16);border-radius:4px"></div>
        </div>
        <div style="height:${300 + (i % 3) * 70}px;background:linear-gradient(${120 + i * 40}deg, hsl(${(i * 97) % 360} 55% 24%), hsl(${(i * 97 + 120) % 360} 60% 14%))"></div>
        <div style="display:flex;gap:18px;padding:18px 24px;align-items:center">
          <div style="width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,0.08)"></div>
          <div style="width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,0.06)"></div>
          <div style="flex:1;height:10px;background:rgba(255,255,255,0.09);border-radius:5px"></div>
        </div>
      </div>`;
    const chip = (id, txt, extra) => `<div id="${id}" class="mono" style="padding:12px 26px;border-radius:12px;background:rgba(255,255,255,0.12);color:var(--text);font-size:30px;letter-spacing:0.1em;${extra || ''}">${txt}</div>`;
    stage().innerHTML = `
      <div style="position:absolute;inset:0;overflow:hidden">
        <div id="fsFeed" style="position:absolute;left:44px;right:44px;top:-40px">${[0, 1, 2, 3, 4, 5].map(card).join('')}</div>
        <div id="fsDim" style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(3,6,12,0.8),rgba(3,6,12,0.48) 45%,rgba(3,6,12,0.84));opacity:0"></div>
        <div id="fsPulse" style="position:absolute;left:50%;top:44%;width:900px;height:900px;margin:-450px 0 0 -450px;border-radius:50%;background:radial-gradient(circle, rgba(244,63,94,0.28) 0%, rgba(244,63,94,0.07) 45%, transparent 70%);opacity:0"></div>
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px">
          <div id="fsStop" class="anton" style="font-size:225px;line-height:0.9;color:var(--danger);opacity:0;letter-spacing:0.02em;text-shadow:0 18px 70px rgba(244,63,94,0.45)">${s.stopWord || 'STOP.'}</div>
          <div id="fsSub" class="mono" style="font-size:30px;letter-spacing:0.26em;color:var(--text);opacity:0;padding:14px 30px;border:2px solid var(--accent);border-radius:14px;background:rgba(4,8,18,0.6)">${s.subline || ''}</div>
        </div>
        <div style="position:absolute;bottom:430px;right:64px;display:flex;flex-direction:column;gap:14px;align-items:flex-end">
          ${chip('fsSp0', '1×')}
          ${chip('fsSp1', '3×', 'opacity:0;')}
          ${chip('fsSp2', '9×', 'opacity:0;background:var(--danger);color:#FFF;font-weight:700;')}
        </div>
      </div>`;
    const tl = gsap.timeline();
    const scrollT = 0.95;
    tl.fromTo('#fsFeed', { y: 60 }, { y: -2350, duration: scrollT, ease: 'power2.in' }, 0.02);
    tl.fromTo('#fsFeed', { rotation: 0.7 }, { rotation: -0.5, duration: scrollT, ease: 'none' }, 0.02);
    tl.to('#fsSp0', { opacity: 0, duration: 0.06 }, 0.28);
    tl.fromTo('#fsSp1', { opacity: 0, scale: 1.35 }, { opacity: 1, scale: 1, duration: 0.1, ease: 'back.out(2)' }, 0.28);
    tl.to('#fsSp1', { opacity: 0, duration: 0.06 }, 0.6);
    tl.fromTo('#fsSp2', { opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1, duration: 0.09, ease: 'back.out(2)' }, 0.6);
    mark(0.30, 'swipe');
    mark(0.62, 'swipe');
    tl.to('#fsFeed', { y: -2510, duration: 0.62, ease: 'elastic.out(1, 0.42)' }, scrollT);
    tl.fromTo('#fsDim', { opacity: 0 }, { opacity: 1, duration: 0.18 }, scrollT - 0.02);
    tl.fromTo('#fsPulse', { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.15, duration: 0.5, ease: 'power2.out' }, scrollT);
    tl.to('#fsPulse', { opacity: 0.35, duration: 0.6, ease: 'sine.inOut' }, scrollT + 0.55);
    mark(scrollT - 0.02, 'scroll_stop');
    mark(scrollT, 'impact_heavy');
    camImpact(tl, scrollT, 1.7);
    tl.fromTo('#fsStop', { scale: 2.6, opacity: 0, rotation: -6 }, { scale: 1, opacity: 1, rotation: 0, duration: 0.4, ease: 'power4.out' }, scrollT + 0.04);
    tl.fromTo('#fsSub', { opacity: 0, y: 18, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.36, ease: 'back.out(1.8)' }, scrollT + 0.32);
    mark(scrollT + 0.34, 'pop_ui');
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- NEW v4: Live-Typing Terminal ---- */
  terminal_type(s) {
    const lines = (s.lines || []).slice(0, 7);
    const cls = { cmd: 'var(--text)', ok: 'var(--success)', dim: 'var(--muted)', err: 'var(--danger)' };
    stage().innerHTML = `<div style="position:absolute;top:150px;left:48px;right:48px;bottom:470px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px">
      <div id="tmCard" style="width:100%;max-width:980px;background:rgba(4,10,20,0.96);border:1px solid rgba(34,211,238,0.3);border-radius:18px;overflow:hidden;opacity:0;box-shadow:0 26px 80px rgba(0,0,0,0.6), 0 0 44px rgba(34,211,238,0.12)">
        <div style="display:flex;align-items:center;gap:12px;padding:18px 24px;background:rgba(34,211,238,0.07);border-bottom:1px solid rgba(34,211,238,0.18)">
          <div style="width:16px;height:16px;border-radius:50%;background:#FF5F57"></div>
          <div style="width:16px;height:16px;border-radius:50%;background:#FEBC2E"></div>
          <div style="width:16px;height:16px;border-radius:50%;background:#28C840"></div>
          <div class="mono" style="font-size:17px;color:var(--muted);letter-spacing:0.2em;margin-left:10px">${s.title || 'TERMINAL'}</div>
        </div>
        <div class="mono" style="padding:30px 34px;font-size:30px;line-height:1.8;min-height:${Math.max(300, lines.length * 58 + 44)}px;position:relative">
          ${lines.map((l, i) => `<div id="tln${i}" style="color:${cls[l.c] || 'var(--text)'};white-space:nowrap;overflow:hidden"><span id="tls${i}"></span><span id="tlc${i}" style="color:var(--accent);opacity:0">▌</span></div>`).join('')}
          <div style="position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(180deg,rgba(255,255,255,0.028) 0px,rgba(255,255,255,0.028) 1px,transparent 1px,transparent 4px)"></div>
        </div>
      </div>
      ${(s.chips && s.chips.length) ? `<div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center">
        ${s.chips.map((c, i) => `<div id="tmc${i}" class="mono" style="opacity:0;padding:14px 26px;border-radius:12px;font-size:24px;letter-spacing:0.14em;border:2px solid ${c.ok ? 'var(--success)' : 'var(--danger)'};color:${c.ok ? 'var(--success)' : 'var(--danger)'};background:rgba(4,8,18,0.7)">${c.ok ? '✓' : '✗'} ${c.t}</div>`).join('')}
      </div>` : ''}
    </div>`;
    const tl = gsap.timeline();
    tl.fromTo('#tmCard', { y: 40, scale: 0.95, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.4, ease: 'power3.out' }, 0.06);
    mark(0.12, 'pop_ui');
    const t0 = 0.4;
    const per = Math.max(0.26, ((s.dur || 2.6) - t0 - 0.35) / Math.max(1, lines.length));
    lines.forEach((l, i) => {
      const at = t0 + i * per;
      const full = l.t || '';
      const o = { v: 0 };
      tl.fromTo(o, { v: 0 }, {
        v: 1, duration: per * 0.8, ease: 'none',
        onUpdate: () => { const el = document.getElementById('tls' + i); if (el) el.textContent = full.slice(0, Math.round(o.v * full.length)); }
      }, at);
      tl.fromTo('#tlc' + i, { opacity: 0 }, { opacity: 1, duration: 0.04 }, at);
      if (i < lines.length - 1) tl.to('#tlc' + i, { opacity: 0, duration: 0.04 }, at + per);
      if (l.c === 'cmd') mark(at, 'hi_tick');
      if (l.c === 'ok' && /OK|root@|YES/.test(full)) mark(at + per * 0.72, 'machine_boot');
    });
    const lastAt = t0 + (lines.length - 1) * per + per * 0.82;
    tl.to('#tlc' + (lines.length - 1), { opacity: 0.15, duration: 0.4, yoyo: true, repeat: 3, ease: 'sine.inOut' }, lastAt);
    (s.chips || []).forEach((c, i) => {
      const at = lastAt + 0.08 + i * 0.16;
      tl.fromTo('#tmc' + i, { opacity: 0, y: 22, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.32, ease: 'back.out(2)' }, at);
      mark(at + 0.02, c.ok ? 'pop_ui' : 'zap_glitch');
    });
    camImpact(tl, lastAt, 0.7);
    mark(lastAt, 'pop_ui');
    tl.to({}, { duration: s.dur });
    return tl;
  },

  /* ---- NEW v4: Three.js 3D scene + DOM overlay (three.min.js + rt3d.js) ---- */
  three_scene(s) {
    stage().innerHTML = `<div style="position:absolute;top:150px;left:48px;right:48px;bottom:470px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;text-align:center">
      ${s.kicker ? `<div id="tsk" class="kicker" style="opacity:0">${s.kicker}</div>` : ''}
      ${s.stat ? `<div id="tss" class="anton" style="font-size:170px;line-height:0.92;color:${s.color || 'var(--accent)'};opacity:0">${s.stat}</div>` : ''}
      <div id="tst" class="anton" style="font-size:${s.size || 96}px;line-height:1.0;color:${s.stat ? 'var(--text)' : (s.color || 'var(--text)')};opacity:0;text-shadow:0 10px 44px rgba(0,0,0,0.65)">${s.title || ''}</div>
      ${s.sub ? `<div id="tssub" class="mono" style="font-size:26px;letter-spacing:0.2em;color:var(--accent-l);opacity:0;margin-top:6px">${s.sub}</div>` : ''}
    </div>`;
    const tl = gsap.timeline();
    if (s.kicker) tl.fromTo('#tsk', { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.26 }, 0.05);
    const tAt = s.stat ? 0.3 : 0.14;
    if (s.stat) {
      tl.fromTo('#tss', { scale: 1.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.36, ease: 'power4.out' }, 0.12);
      mark(0.14, 'impact');
      camImpact(tl, 0.14, 1.1);
    }
    tl.fromTo('#tst', { scale: 1.34, y: 30, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.44, ease: 'power4.out' }, tAt);
    mark(tAt + 0.02, 'impact_soft');
    camImpact(tl, tAt + 0.02, 0.8);
    if (s.sub) tl.fromTo('#tssub', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.34 }, tAt + 0.4);
    idleFloat(tl, '#tst', tAt + 0.7, s.dur, 7, 0.18);
    tl.to({}, { duration: s.dur });
    return tl;
  }
};

/* ============ BOOT ============ */
window.SCENE = function (spec) {
  window.__spec = spec;
  window.addEventListener('load', () => {
    buildChrome(spec);
    const b = BUILDERS[spec.type] || (window.FFBUILDERS && window.FFBUILDERS[spec.type]) || BUILDERS.bigtext;
    const tl = b(spec);
    attachAtmosphere(tl, spec);
    attachCamera(tl, spec);
    attachKineticCaptions(tl, spec);

    window.__threeExpected = !!(spec.three || spec.scene3d || spec.components || spec.camera);
    if (spec.three && window.FF3D) {
      try { window.__ffThree = FF3D.mount(spec); } catch (e) {
        window.__gl3dStatus = { ok: false, error: 'FF3D threw: ' + ((e && e.message) || e) };
        window.__ffThree = null;
      }
    }

    /* v5: canvas FX layer (confetti / sparks / shockwaves / particle text — deterministic) */
    if (window.FFX && !window.__ffx) {
      try { window.__ffx = FFX.mount(spec); } catch (e) { window.__ffx = null; }
    }

    if (document.getElementById('pbar')) {
      const p0 = spec.globalProgressStart != null ? spec.globalProgressStart * 100 : 0;
      const p1 = spec.globalProgressEnd != null ? spec.globalProgressEnd * 100 : 100;
      tl.fromTo('#pbar', { width: `${p0.toFixed(2)}%` }, { width: `${p1.toFixed(2)}%`, duration: spec.dur, ease: 'none' }, 0);
    }

    tl.pause(0);
    window.__tl = tl;
    window.sceneDur = spec.dur;
    window.seekScene = t => {
      const tt = Math.max(0, t);
      tl.time(tt);
      if (window.__ffThree) window.__ffThree.seek(tt);
      if (window.__ffx) window.__ffx.seek(tt);
    };
    window.__marks = MARKS;
    window.sceneReady = true;
    window.startScene = () => {
      const t0 = performance.now();
      tl.eventCallback('onComplete', () => {
        window.__elapsed = (performance.now() - t0) / 1000;
        window.sceneDone = true;
      });
      tl.play();
    };
  });
};
