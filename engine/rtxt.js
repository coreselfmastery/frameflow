/* FrameFlow rtxt.js — v5 TRANSITION EXPANSION + CAPTION EXPANSION
   Registers 11 new transition styles into window.FFTRANS (auto pool via
   FFTRANS_STYLES) and 5 new kinetic caption styles into window.FFCAP_STYLES.
   Deterministic: everything driven by the shared GSAP timeline. */

(function () {
  const prevImgStyle = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;';
  const FIN = (wrap, tl, at) => tl.set(wrap, { display: 'none' }, at);

  window.FFTRANS_STYLES = ['pixelDissolve', 'liquidSwipe', 'warpSpeed', 'prismSplit', 'dotMatrix', 'clockWipe', 'shutterFan', 'magnify', 'tileFlip', 'smokeOut', 'dataCorrupt'];

  window.FFTRANS = {

    /* 1. Block dissolve — cells of previous frame burn away from center */
    pixelDissolve(wrap, tl, prevSrc, d) {
      const COLS = 9, ROWS = 15;
      let cells = '';
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const dist = Math.hypot(c - (COLS - 1) / 2, r - (ROWS - 1) / 2);
        cells += `<div class="txpx" style="position:absolute;left:${(c / COLS) * 100}%;top:${(r / ROWS) * 100}%;width:${100 / COLS + 0.12}%;height:${100 / ROWS + 0.12}%;background:url('${prevSrc}') ${(c / (COLS - 1)) * 100}% ${(r / (ROWS - 1)) * 100}%/300% 300%;opacity:1" data-dist="${dist.toFixed(2)}"></div>`;
      }
      wrap.innerHTML = cells + `<div class="txflash" style="position:absolute;inset:0;background:var(--accent);opacity:0;mix-blend-mode:overlay"></div>`;
      document.body.appendChild(wrap);
      tl.to('.txflash', { opacity: 0.5, duration: 0.05 }, 0.02);
      tl.to('.txflash', { opacity: 0, duration: 0.2 }, 0.09);
      document.querySelectorAll('#tx-layer .txpx').forEach(el => {
        const dist = parseFloat(el.dataset.dist);
        tl.to(el, { opacity: 0, scale: 0.4, duration: d * 0.55, ease: 'power2.in' },
          dist * 0.026 + Math.random() * 0.03);
      });
      const cam = document.getElementById('camwrap');
      if (cam) tl.fromTo(cam, { scale: 1.045 }, { scale: 1, duration: d * 1.05, ease: 'power3.out' }, 0.02);
      FIN(wrap, tl, d + 0.05);
    },

    /* 2. Liquid swipe — metaball-ish blob cascade floods the screen */
    liquidSwipe(wrap, tl, prevSrc, d) {
      wrap.innerHTML = `
        <img src="${prevSrc}" style="${prevImgStyle}opacity:0.55">
        <div class="txblob" style="position:absolute;left:-30%;top:-45%;width:110%;height:110%;border-radius:50%;background:radial-gradient(circle at 40% 40%,var(--accent),var(--accent-d));transform:scale(0)"></div>
        <div class="txblob" style="position:absolute;right:-40%;top:8%;width:105%;height:105%;border-radius:50%;background:radial-gradient(circle at 60% 40%,var(--accent2),var(--accent));transform:scale(0)"></div>
        <div class="txblob" style="position:absolute;left:-20%;bottom:-50%;width:120%;height:115%;border-radius:50%;background:linear-gradient(120deg,var(--accent),var(--accent-l));transform:scale(0)"></div>`;
      document.body.appendChild(wrap);
      tl.to('.txblob', { scale: 1, duration: d * 0.9, ease: 'power3.inOut', stagger: 0.06 }, 0);
      tl.to(wrap, { opacity: 0, duration: d * 0.3, ease: 'power2.out' }, d * 0.95);
      const cam = document.getElementById('camwrap');
      if (cam) tl.fromTo(cam, { scale: 0.93 }, { scale: 1, duration: d * 1.1, ease: 'power3.out' }, 0.02);
      FIN(wrap, tl, d + 0.1);
    },

    /* 3. Warp speed — zoom through with radial streaks */
    warpSpeed(wrap, tl, prevSrc, d) {
      const streaks = Array.from({ length: 15 }, (_, i) =>
        `<div class="txwk" style="position:absolute;left:50%;top:50%;width:2px;height:${16 + (i % 5) * 9}vh;background:linear-gradient(180deg,transparent,var(--accent-l),transparent);transform-origin:50% 0;transform:rotate(${(i / 15) * 360}deg) translateY(-8vh) scaleX(0);opacity:0"></div>`).join('');
      wrap.innerHTML = `<img class="txwp" src="${prevSrc}" style="${prevImgStyle}">${streaks}`;
      document.body.appendChild(wrap);
      tl.to('.txwp', { scale: 1.5, opacity: 0, filter: 'blur(7px)', duration: d * 0.95, ease: 'power3.in' }, 0);
      tl.to('.txwk', { scaleX: 9, opacity: 1, duration: d * 0.6, ease: 'power2.out', stagger: 0.012 }, 0.04);
      tl.to('.txwk', { opacity: 0, duration: d * 0.3 }, d * 0.55);
      const cam = document.getElementById('camwrap');
      if (cam) tl.fromTo(cam, { scale: 0.82, opacity: 0.4 }, { scale: 1, opacity: 1, duration: d * 1.15, ease: 'power3.out' }, 0.03);
      FIN(wrap, tl, d + 0.08);
    },

    /* 4. Prism split — RGB channel copies shear apart */
    prismSplit(wrap, tl, prevSrc, d) {
      wrap.innerHTML = `
        <div class="txpr" style="position:absolute;inset:0;filter:hue-rotate(120deg) saturate(2.6) brightness(1.1)"><img src="${prevSrc}" style="${prevImgStyle}"></div>
        <div class="txpr" style="position:absolute;inset:0;filter:hue-rotate(-120deg) saturate(2.6) brightness(1.1)"><img src="${prevSrc}" style="${prevImgStyle}"></div>
        <div class="txpr" style="position:absolute;inset:0"><img src="${prevSrc}" style="${prevImgStyle}"></div>`;
      document.body.appendChild(wrap);
      const prs = document.querySelectorAll('#tx-layer .txpr');
      tl.to(prs[0], { xPercent: -14, opacity: 0, duration: d, ease: 'power4.inOut' }, 0);
      tl.to(prs[1], { xPercent: 14, opacity: 0, duration: d, ease: 'power4.inOut' }, 0);
      tl.to(prs[2], { scale: 1.06, opacity: 0, duration: d * 0.9, ease: 'power2.in' }, 0.05);
      const cam = document.getElementById('camwrap');
      if (cam) tl.fromTo(cam, { xPercent: -2, scale: 1.03 }, { xPercent: 0, scale: 1, duration: d * 1.1, ease: 'power3.out' }, 0.02);
      FIN(wrap, tl, d + 0.05);
    },

    /* 5. Dot matrix — dot grid scales up to cover, then clears */
    dotMatrix(wrap, tl, prevSrc, d) {
      const COLS = 12, ROWS = 20;
      let dots = '';
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        dots += `<div class="txdot" style="position:absolute;left:${((c + 0.5) / COLS) * 100}%;top:${((r + 0.5) / ROWS) * 100}%;width:${110 / COLS}%;height:${110 / ROWS}%;border-radius:50%;background:${(r + c) % 3 ? 'var(--panel2)' : 'var(--accent)'};transform:scale(0) translate(-46%,-46%)"></div>`;
      }
      wrap.innerHTML = `<img src="${prevSrc}" style="${prevImgStyle}">${dots}`;
      document.body.appendChild(wrap);
      document.querySelectorAll('#tx-layer .txdot').forEach((el, i) => {
        tl.to(el, { scale: 1, duration: d * 0.5, ease: 'back.out(2.2)' }, (i % 7) * 0.014 + Math.floor(i / 7) * 0.012);
      });
      tl.to(wrap, { opacity: 0, duration: d * 0.32, ease: 'power1.in' }, d * 0.78);
      const cam = document.getElementById('camwrap');
      if (cam) tl.fromTo(cam, { scale: 1.05 }, { scale: 1, duration: d * 1.1, ease: 'power3.out' }, 0);
      FIN(wrap, tl, d + 0.08);
    },

    /* 6. Clock wipe — conic hand sweeps the previous frame away */
    clockWipe(wrap, tl, prevSrc, d) {
      wrap.innerHTML = `
        <img src="${prevSrc}" style="${prevImgStyle}">
        <div id="txclock" style="position:absolute;inset:0;background:var(--bg0)"></div>
        <div id="txhand" style="position:absolute;left:50%;top:50%;width:3px;height:46%;background:linear-gradient(180deg,var(--accent),transparent);transform-origin:50% 100%;transform:translate(-50%,-100%) rotate(0deg)"></div>
        <div id="txpin" style="position:absolute;left:50%;top:50%;width:22px;height:22px;border-radius:50%;background:var(--accent);transform:translate(-50%,-50%);box-shadow:0 0 26px var(--accent)"></div>`;
      document.body.appendChild(wrap);
      const o = { a: 0 };
      tl.to(o, {
        a: 360, duration: d, ease: 'power2.inOut',
        onUpdate: () => {
          const ck = document.getElementById('txclock');
          const hd = document.getElementById('txhand');
          if (ck) ck.style.clipPath = `polygon(50% 50%, 50% 0, ${50 + 50 * Math.max(-1, Math.min(1, Math.tan(o.a * Math.PI / 180))) * (o.a < 180 ? 1 : 1)}% ${o.a <= 180 ? '0' : '100%'}, 50% 100%, ${50 - 50 * Math.max(-1, Math.min(1, Math.tan(o.a * Math.PI / 180)))}% ${o.a < 180 ? '0' : '100%'})`;
          ck.style.background = 'conic-gradient(from 0deg, var(--bg0) 0deg ' + o.a + 'deg, transparent ' + o.a + 'deg 360deg)';
          if (hd) hd.style.transform = `translate(-50%,-100%) rotate(${o.a}deg)`;
        }
      }, 0);
      tl.to('#txpin', { opacity: 0, duration: 0.1 }, d - 0.1);
      const cam = document.getElementById('camwrap');
      if (cam) tl.fromTo(cam, { rotationZ: 0.8, scale: 1.03 }, { rotationZ: 0, scale: 1, duration: d * 1.1, ease: 'power3.out' }, 0.02);
      FIN(wrap, tl, d + 0.05);
    },

    /* 7. Shutter fan — blades fan open like a camera shutter */
    shutterFan(wrap, tl, prevSrc, d) {
      const N = 6;
      wrap.innerHTML = `<img src="${prevSrc}" style="${prevImgStyle}">` +
        Array.from({ length: N }, (_, i) =>
          `<div class="txfan" style="position:absolute;top:-12%;bottom:-12%;left:${(i / N) * 100 - 4}%;width:${100 / N + 4}%;background:linear-gradient(120deg,var(--panel),var(--bg0));border-right:2px solid var(--accent);transform-origin:top center;transform:rotate(0deg)"></div>`).join('');
      document.body.appendChild(wrap);
      document.querySelectorAll('#tx-layer .txfan').forEach((el, i) => {
        tl.to(el, { rotation: 86, opacity: 0, duration: d * 0.85, ease: 'power3.in' }, i * 0.03);
      });
      const cam = document.getElementById('camwrap');
      if (cam) tl.fromTo(cam, { y: 20, scale: 1.04 }, { y: 0, scale: 1, duration: d * 1.05, ease: 'power3.out' }, 0.03);
      FIN(wrap, tl, d + 0.08);
    },

    /* 8. Magnify — lens circle zooms through the previous frame */
    magnify(wrap, tl, prevSrc, d) {
      wrap.innerHTML = `
        <img src="${prevSrc}" style="${prevImgStyle}opacity:0.25">
        <div id="txlens" style="position:absolute;inset:0;clip-path:circle(24% at 50% 50%);overflow:hidden">
          <img id="txlensimg" src="${prevSrc}" style="${prevImgStyle}">
        </div>
        <div id="txlensring" style="position:absolute;left:50%;top:50%;width:52vh;height:52vh;border-radius:50%;border:4px solid var(--accent);transform:translate(-50%,-50%);box-shadow:0 0 60px rgba(0,0,0,.6),inset 0 0 40px rgba(34,211,238,.25)"></div>`;
      document.body.appendChild(wrap);
      tl.to('#txlensimg', { scale: 1.75, duration: d, ease: 'power3.in' }, 0);
      tl.to('#txlens', { clipPath: 'circle(130% at 50% 50%)', duration: d * 0.7, ease: 'power2.inOut' }, d * 0.25);
      tl.to('#txlensring', { opacity: 0, scale: 2.4, duration: d * 0.6, ease: 'power2.out' }, d * 0.3);
      tl.to(wrap, { opacity: 0, duration: d * 0.25 }, d * 0.82);
      const cam = document.getElementById('camwrap');
      if (cam) tl.fromTo(cam, { scale: 0.88 }, { scale: 1, duration: d * 1.15, ease: 'power3.out' }, 0.02);
      FIN(wrap, tl, d + 0.08);
    },

    /* 9. Tile flip — cards rotateY away in a cascade */
    tileFlip(wrap, tl, prevSrc, d) {
      const COLS = 4, ROWS = 6;
      let tiles = '';
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        tiles += `<div class="txtile" style="position:absolute;left:${(c / COLS) * 100}%;top:${(r / ROWS) * 100}%;width:${100 / COLS + 0.15}%;height:${100 / ROWS + 0.15}%;perspective:600px">
          <div class="txtilein" style="position:absolute;inset:0;background:url('${prevSrc}') ${(c / (COLS - 1)) * 100}% ${(r / (ROWS - 1)) * 100}%/400% 400%;backface-visibility:hidden;transform:rotateY(0deg);box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)"></div>
        </div>`;
      }
      wrap.innerHTML = tiles;
      document.body.appendChild(wrap);
      document.querySelectorAll('#tx-layer .txtilein').forEach((el, i) => {
        tl.to(el, { rotationY: 92, duration: d * 0.55, ease: 'power2.in' }, (i % COLS) * 0.026 + Math.floor(i / COLS) * 0.02);
      });
      const cam = document.getElementById('camwrap');
      if (cam) tl.fromTo(cam, { scale: 1.06, x: 18 }, { scale: 1, x: 0, duration: d * 1.1, ease: 'power3.out' }, 0.02);
      FIN(wrap, tl, d + 0.08);
    },

    /* 10. Smoke out — soft slow-mo blur dissolve */
    smokeOut(wrap, tl, prevSrc, d) {
      wrap.innerHTML = `
        <img id="txsmoke" src="${prevSrc}" style="${prevImgStyle}">
        <div class="txdust" style="position:absolute;left:20%;bottom:10%;width:60%;height:60%;background:radial-gradient(ellipse at 50% 80%,rgba(255,255,255,.14),transparent 65%);opacity:0"></div>
        <div class="txdust" style="position:absolute;left:-10%;top:20%;width:70%;height:70%;background:radial-gradient(ellipse at 30% 50%,rgba(255,255,255,.1),transparent 65%);opacity:0"></div>`;
      document.body.appendChild(wrap);
      tl.to('#txsmoke', { filter: 'blur(22px)', scale: 1.14, opacity: 0, duration: d * 1.25, ease: 'sine.in' }, 0);
      tl.to('.txdust', { opacity: 0.8, y: -90, duration: d * 1.2, ease: 'sine.out', stagger: 0.08 }, 0.05);
      tl.to('.txdust', { opacity: 0, duration: d * 0.5 }, d * 0.6);
      const cam = document.getElementById('camwrap');
      if (cam) tl.fromTo(cam, { scale: 0.97 }, { scale: 1, duration: d * 1.4, ease: 'sine.out' }, 0);
      FIN(wrap, tl, d + 0.12);
    },

    /* 11. Data corrupt — strips jitter with hue spikes then vanish */
    dataCorrupt(wrap, tl, prevSrc, d) {
      const N = 8;
      wrap.innerHTML = Array.from({ length: N }, (_, i) =>
        `<div class="txcor" style="position:absolute;left:0;right:0;top:${(i / N) * 100}%;height:${100 / N + 0.2}%;overflow:hidden">
          <img src="${prevSrc}" style="${prevImgStyle}top:${(-i / N) * 100}%;height:${N * 100}%">
        </div>`).join('') + `<div id="txcorf" style="position:absolute;inset:0;background:var(--accent);opacity:0;mix-blend-mode:overlay"></div>`;
      document.body.appendChild(wrap);
      document.querySelectorAll('#tx-layer .txcor').forEach((el, i) => {
        const at = i * (d * 0.55 / N);
        tl.to(el, { x: i % 2 ? 70 : -70, duration: 0.05, ease: 'none', repeat: 3, yoyo: true }, at);
        tl.to(el, { x: 0, filter: 'hue-rotate(90deg) brightness(1.5)', duration: 0.04 }, at + 0.16);
        tl.to(el, { opacity: 0, x: i % 2 ? 130 : -130, duration: d * 0.4, ease: 'power2.in' }, at + 0.2);
      });
      tl.to('#txcorf', { opacity: 0.65, duration: 0.04 }, 0.02);
      tl.to('#txcorf', { opacity: 0, duration: 0.22 }, 0.08);
      const cam = document.getElementById('camwrap');
      if (cam) tl.fromTo(cam, { x: -14, scale: 1.05 }, { x: 0, scale: 1, duration: d * 1.05, ease: 'power3.out' }, 0.05);
      FIN(wrap, tl, d + 0.06);
    },
  };

  /* ============ SMART KEYWORD EMPHASIS ============ */
  const EMPH_RE = /(agent|cloud|gpu|instant|fast|machine|computer|power|boot|deploy|scale|free|new|secret|why|how|stop|never|always|real)/i;
  window.FF_EMPH = function (w) {
    const clean = w.replace(/[^A-Za-z0-9$%.,'-]/g, '');
    if (/\d/.test(clean)) return 2;
    if (/^[A-Z0-9'$%.]{2,}$/.test(clean) && clean.length > 2) return 2;
    if (EMPH_RE.test(clean)) return 1;
    return 0;
  };

  /* shared phrase-splitting helper for caption styles */
  function capPhrases(spec, words) {
    const dur = Math.max(0.8, spec.dur || 2.5);
    const startT = Math.min(0.10, dur * 0.05);
    const endT = Math.max(startT + 0.5, dur - 0.08);
    const span = endT - startT;
    const maxW = spec.orientation === 'reel' ? 4 : 6;
    const phrases = [];
    for (let i = 0; i < words.length; i += maxW) phrases.push(words.slice(i, i + maxW));
    const weights = phrases.map(pw => pw.reduce((a, w) => a + Math.max(2, w.length), 0));
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    let t = startT;
    return phrases.map((pw, i) => {
      const pDur = span * (weights[i] / total);
      const rec = { words: pw, start: t, dur: pDur };
      t += pDur;
      return rec;
    });
  }

  /* ============ 5 NEW KINETIC CAPTION STYLES ============ */
  window.FFCAP_STYLES = {

    /* Neon glow — dark tube glow, active word pulses */
    neonGlow(tl, spec, wrap, words) {
      wrap.classList.add('kcap-neon');
      const phrases = capPhrases(spec, words);
      phrases.forEach((ph, pi) => {
        const box = document.createElement('div');
        box.className = 'kcap-box';
        box.style.position = 'absolute';
        box.style.opacity = '0';
        ph.words.forEach((w) => {
          const sp = document.createElement('span');
          sp.className = 'kcap-word';
          sp.textContent = w;
          box.appendChild(sp);
        });
        wrap.appendChild(box);
        tl.fromTo(box, { opacity: 0, y: 16, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.2, ease: 'back.out(1.6)' }, ph.start);
        if (pi < phrases.length - 1) tl.to(box, { opacity: 0, y: -8, duration: 0.09, ease: 'power2.in' }, ph.start + Math.max(0.18, ph.dur - 0.1));
        const wts = ph.words.map(w => Math.max(2, w.length));
        const tw = wts.reduce((a, b) => a + b, 0) || 1;
        let wt = ph.start + 0.02;
        ph.words.forEach((w, wi) => {
          const el = box.children[wi];
          const wd = Math.max(0.12, (ph.dur - 0.06) * (wts[wi] / tw));
          const emph = window.FF_EMPH(w);
          tl.fromTo(el,
            { textShadow: '0 0 0px rgba(34,211,238,0)', color: 'rgba(244,247,251,0.36)', scale: 1 },
            {
              scale: 1 + (emph === 2 ? 0.14 : emph === 1 ? 0.08 : 0.05),
              duration: Math.min(0.16, wd * 0.7), ease: 'back.out(2.4)',
              onUpdate: function () {
                const p = this.progress();
                el.style.textShadow = `0 0 ${(p * 34).toFixed(1)}px var(--accent), 0 0 ${(p * 10).toFixed(1)}px rgba(255,255,255,.8)`;
                el.style.color = `rgba(34,211,238,${(0.36 + p * 0.64).toFixed(2)})`;
              },
            }, wt);
          tl.to(el, { scale: 1, duration: 0.2, ease: 'power2.out',
            onUpdate: function () {
              const p = 1 - this.progress();
              el.style.textShadow = `0 0 ${(p * 34).toFixed(1)}px var(--accent)`;
              el.style.color = p > 0.4 ? 'var(--accent)' : 'var(--text)';
            } }, wt + Math.max(0.1, wd * 0.75));
          wt += wd;
        });
        if (pi > 0) mark(ph.start, 'pop_caption');
      });
    },

    /* Karaoke fill — words fill left-to-right with a sweep bar */
    karaokeFill(tl, spec, wrap, words) {
      wrap.classList.add('kcap-fill');
      const phrases = capPhrases(spec, words);
      phrases.forEach((ph, pi) => {
        const box = document.createElement('div');
        box.className = 'kcap-box';
        box.style.position = 'absolute';
        box.style.opacity = '0';
        const fills = [];
        ph.words.forEach((w) => {
          const outer = document.createElement('span');
          outer.className = 'kcap-word';
          outer.textContent = w;
          const fill = document.createElement('span');
          fill.className = 'kcap-fillin';
          fill.textContent = w;
          outer.appendChild(fill);
          box.appendChild(outer);
          fills.push(fill);
        });
        const bar = document.createElement('div');
        bar.className = 'kcap-bar';
        const barFill = document.createElement('div');
        barFill.className = 'kcap-bar-fill';
        bar.appendChild(barFill);
        box.appendChild(bar);
        wrap.appendChild(box);
        tl.fromTo(box, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.16, ease: 'power2.out' }, ph.start);
        tl.fromTo(barFill, { width: '0%' }, { width: '100%', duration: Math.max(0.2, ph.dur - 0.05), ease: 'none' }, ph.start + 0.02);
        const wts = ph.words.map(w => Math.max(2, w.length));
        const tw = wts.reduce((a, b) => a + b, 0) || 1;
        let wt = ph.start + 0.02;
        ph.words.forEach((w, wi) => {
          const wd = Math.max(0.12, (ph.dur - 0.05) * (wts[wi] / tw));
          const fill = fills[wi];
          const el = box.children[wi];
          tl.fromTo(fill, { width: '0%' }, { width: '100%', duration: wd, ease: 'none' }, wt);
          const emph = window.FF_EMPH(w) === 2;
          tl.fromTo(el, { scale: 1 }, { scale: emph ? 1.1 : 1.04, duration: Math.min(0.12, wd * 0.5), ease: 'back.out(2)' }, wt);
          tl.to(el, { scale: 1, duration: Math.min(0.18, wd * 0.5) }, wt + wd * 0.55);
          wt += wd;
        });
        if (pi < phrases.length - 1) tl.to(box, { opacity: 0, y: -8, duration: 0.09 }, ph.start + Math.max(0.18, ph.dur - 0.09));
        if (pi > 0) mark(ph.start, 'pop_caption');
      });
    },

    /* Bounce type — letters pop in one by one with overshoot */
    bounceType(tl, spec, wrap, words) {
      wrap.classList.add('kcap-bounce');
      const phrases = capPhrases(spec, words);
      phrases.forEach((ph, pi) => {
        const box = document.createElement('div');
        box.className = 'kcap-box';
        box.style.position = 'absolute';
        box.style.opacity = '0';
        const wordEls = [];
        ph.words.forEach((w, wi) => {
          const sp = document.createElement('span');
          sp.className = 'kcap-word';
          if (window.FF_EMPH(w) === 2) sp.classList.add('kcap-emph');
          w.split('').forEach((ch) => {
            const c = document.createElement('span');
            c.className = 'kcap-ch';
            c.textContent = ch;
            c.style.display = 'inline-block';
            sp.appendChild(c);
          });
          const gap = document.createElement('span');
          gap.innerHTML = '&nbsp;';
          gap.style.display = 'inline-block';
          sp.appendChild(gap);
          box.appendChild(sp);
          wordEls.push(sp);
        });
        wrap.appendChild(box);
        tl.fromTo(box, { opacity: 0 }, { opacity: 1, duration: 0.1 }, ph.start);
        const wts = ph.words.map(w => Math.max(2, w.length));
        const tw = wts.reduce((a, b) => a + b, 0) || 1;
        let wt = ph.start + 0.02;
        ph.words.forEach((w, wi) => {
          const wd = Math.max(0.16, (ph.dur - 0.05) * (wts[wi] / tw));
          const chars = wordEls[wi].querySelectorAll('.kcap-ch');
          chars.forEach((c, ci) => {
            tl.fromTo(c, { y: 38, opacity: 0, rotation: ci % 2 ? 8 : -8, scale: 0.7 },
              { y: 0, opacity: 1, rotation: 0, scale: 1, duration: 0.22, ease: 'back.out(2.6)' },
              wt + ci * Math.min(0.05, wd / (chars.length + 1)));
          });
          mark(wt, 'hi_tick');
          wt += wd;
        });
        if (pi < phrases.length - 1) tl.to(box, { opacity: 0, y: -12, scale: 0.96, duration: 0.1, ease: 'power2.in' }, ph.start + Math.max(0.18, ph.dur - 0.09));
      });
    },

    /* Box punch — active word gets a hard accent block (no tween on color: instant snap) */
    boxPunch(tl, spec, wrap, words) {
      wrap.classList.add('kcap-punch');
      const phrases = capPhrases(spec, words);
      phrases.forEach((ph, pi) => {
        const box = document.createElement('div');
        box.className = 'kcap-box';
        box.style.position = 'absolute';
        box.style.opacity = '0';
        const els = [];
        ph.words.forEach((w) => {
          const sp = document.createElement('span');
          sp.className = 'kcap-word';
          sp.textContent = w;
          if (window.FF_EMPH(w) === 2) sp.classList.add('kcap-emph');
          box.appendChild(sp);
          els.push(sp);
        });
        wrap.appendChild(box);
        tl.fromTo(box, { opacity: 0, y: 22, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.2, ease: 'back.out(1.8)' }, ph.start);
        const wts = ph.words.map(w => Math.max(2, w.length));
        const tw = wts.reduce((a, b) => a + b, 0) || 1;
        let wt = ph.start + 0.02;
        const accentCol = (typeof cssVarCol === 'function') ? cssVarCol('--accent', '#22D3EE') : '#22D3EE';
        const textCol = (typeof cssVarCol === 'function') ? cssVarCol('--text', '#F8FAFC') : '#F8FAFC';
        ph.words.forEach((w, wi) => {
          const wd = Math.max(0.14, (ph.dur - 0.06) * (wts[wi] / tw));
          const el = els[wi];
          tl.fromTo(el,
            { backgroundColor: 'rgba(255,255,255,0.10)', color: textCol, scale: 1, y: 0 },
            { backgroundColor: accentCol, color: '#04070E', scale: 1.1, y: -6, duration: 0.07, ease: 'power2.out' }, wt);
          tl.to(el, { scale: 1, y: 0, duration: 0.14, ease: 'power2.inOut' }, wt + Math.min(0.2, wd * 0.85));
          if (wi < els.length - 1) {
            /* snap text back to white instantly, fade bg separately — no dark-on-dark frames mid-swap */
            tl.set(el, { color: textCol }, wt + wd * 0.86);
            tl.to(el, { backgroundColor: 'rgba(255,255,255,0.10)', duration: 0.1 }, wt + wd * 0.86);
          }
          mark(wt, 'pop_caption');
          wt += wd;
        });
        if (pi < phrases.length - 1) tl.to(box, { opacity: 0, y: -10, duration: 0.09, ease: 'power2.in' }, ph.start + Math.max(0.18, ph.dur - 0.09));
      });
    },

    /* Split flap — airport-board letter cycling, mono font */
    splitFlap(tl, spec, wrap, words) {
      wrap.classList.add('kcap-flap');
      const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      const phrases = capPhrases(spec, words);
      phrases.forEach((ph, pi) => {
        const box = document.createElement('div');
        box.className = 'kcap-box';
        box.style.position = 'absolute';
        box.style.opacity = '0';
        const els = [];
        ph.words.forEach((w) => {
          const sp = document.createElement('span');
          sp.className = 'kcap-word';
          sp.dataset.final = w.toUpperCase();
          sp.textContent = ' ';
          box.appendChild(sp);
          els.push(sp);
        });
        wrap.appendChild(box);
        tl.fromTo(box, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.14, ease: 'power2.out' }, ph.start);
        const wts = ph.words.map(w => Math.max(2, w.length));
        const tw = wts.reduce((a, b) => a + b, 0) || 1;
        let wt = ph.start + 0.02;
        ph.words.forEach((w, wi) => {
          const wd = Math.max(0.2, (ph.dur - 0.05) * (wts[wi] / tw));
          const el = els[wi];
          const final = el.dataset.final;
          const spinDur = Math.min(0.42, wd * 0.7);
          const o = { p: 0 };
          tl.to(o, {
            p: 1, duration: spinDur, ease: 'none',
            onUpdate: () => {
              const steps = 7;
              const prog = o.p * steps;
              const settled = Math.floor(prog / steps * final.length);
              let out = '';
              for (let k = 0; k < final.length; k++) {
                if (k < settled || o.p >= 1) out += final[k];
                else out += CHARS[(Math.floor(prog * 3) + k * 7) % CHARS.length];
              }
              el.textContent = out;
            },
          }, wt);
          mark(wt, 'tick_soft');
          wt += wd;
        });
        if (pi < phrases.length - 1) tl.to(box, { opacity: 0, y: -8, duration: 0.09, ease: 'power2.in' }, ph.start + Math.max(0.18, ph.dur - 0.09));
      });
    },
  };
})();
