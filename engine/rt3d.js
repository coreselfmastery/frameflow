/* FrameFlow rt3d.js — Deterministic Three.js 3D compositor layer v1.0
   Mounts a WebGL canvas UNDER the DOM stage layer. Every preset is a pure
   function of scene time t, so the seek-based Chromium renderer stays frame
   deterministic: seekScene(t) -> gsap tl.time(t) + ffThree.seek(t) + render.
   Requires three.min.js (UMD r147) loaded before this file. */
window.FF3D = (function () {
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
  function cssVar(name, fallback) {
    try {
      const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback;
    } catch (e) { return fallback; }
  }
  function toInt(hex, fallback) {
    const m = String(hex || '').replace('#', '').match(/^([0-9a-f]{6})$/i);
    return m ? parseInt(m[1], 16) : fallback;
  }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function mod(n, m) { return ((n % m) + m) % m; }

  /* ============ PRESETS ============ */
  const PRESETS = {

    /* Neon tunnel flythrough — speed sensation */
    tunnel: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.052);
        const L = 26 * 3.2;
        ctx.rings = [];
        for (let i = 0; i < 26; i++) {
          const g = new THREE.Group();
          const col = i % 2 ? accent2 : accent;
          const outer = new THREE.Mesh(
            new THREE.TorusGeometry(3.6, 0.045, 3, 4),
            new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 })
          );
          const inner = new THREE.Mesh(
            new THREE.TorusGeometry(2.55, 0.022, 3, 4),
            new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4 })
          );
          inner.rotation.z = Math.PI / 4;
          g.add(outer, inner);
          g.rotation.z = rng() * Math.PI;
          scene.add(g);
          ctx.rings.push(g);
        }
        const grid = new THREE.GridHelper(90, 45, accent, accent);
        grid.material.transparent = true; grid.material.opacity = 0.16;
        grid.position.y = -4.4; scene.add(grid); ctx.grid = grid;
        const grid2 = new THREE.GridHelper(90, 45, accent2, accent2);
        grid2.material.transparent = true; grid2.material.opacity = 0.1;
        grid2.position.y = 4.4; scene.add(grid2); ctx.grid2 = grid2;
        ctx.lines = [];
        const lineGeo = new THREE.BoxGeometry(0.035, 0.035, 2.8);
        for (let i = 0; i < 64; i++) {
          const m = new THREE.Mesh(lineGeo, new THREE.MeshBasicMaterial({
            color: rng() > 0.5 ? accent : accent2, transparent: true, opacity: 0.55,
            blending: THREE.AdditiveBlending, depthWrite: false,
          }));
          const a = rng() * Math.PI * 2, r = 2.3 + rng() * 2.4;
          m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
          scene.add(m); ctx.lines.push({ m, z0: rng() * L });
        }
        ctx.L = L;
        ctx.cam.fov = 62 + Math.min(16, (ctx.cfg.speed || 1) * 3.2);
        ctx.cam.updateProjectionMatrix();
      },
      update(ctx, t) {
        const { speed = 1 } = ctx.cfg;
        const camZ = t * speed * 9 + 2;
        const cam = ctx.cam;
        cam.position.set(Math.sin(t * 0.7) * 0.4, Math.cos(t * 0.9) * 0.3, camZ);
        cam.lookAt(Math.sin(t * 0.7) * 0.9, Math.cos(t * 0.9) * 0.6, camZ + 12);
        for (let i = 0; i < ctx.rings.length; i++) {
          const g = ctx.rings[i];
          g.position.z = camZ + 4 + mod(i * 3.2 - camZ, ctx.L);
          g.rotation.z = t * 0.14 + i * 0.21;
        }
        ctx.grid.position.z = camZ - mod(camZ, 2);
        ctx.grid2.position.z = ctx.grid.position.z;
        for (const l of ctx.lines) {
          l.m.position.z = camZ + 2 + mod(l.z0 - camZ * 1.35, ctx.L);
        }
      },
    },

    /* Floating glass cubes — cloud machines */
    cubes: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.038);
        ctx.cubes = [];
        for (let i = 0; i < 30; i++) {
          const s = 0.35 + rng() * 1.05;
          const geo = new THREE.BoxGeometry(s, s, s);
          const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
            color: i % 3 ? accent : accent2, transparent: true, opacity: 0.07,
            blending: THREE.AdditiveBlending, depthWrite: false,
          }));
          const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo),
            new THREE.LineBasicMaterial({ color: i % 3 ? accent : accent2, transparent: true, opacity: 0.9 }));
          const g = new THREE.Group(); g.add(fill, edge);
          const a = rng() * Math.PI * 2, r = 2.6 + rng() * 6.5;
          g.userData = {
            bx: Math.cos(a) * r, by: (rng() - 0.5) * 7, bz: Math.sin(a) * r * 0.6 - 1.5,
            ph: rng() * Math.PI * 2, w: 0.4 + rng() * 0.8, rv: (rng() - 0.5) * 1.6,
            dir: new THREE.Vector3(Math.cos(a), (rng() - 0.5) * 1.4, Math.sin(a)).normalize(),
          };
          scene.add(g); ctx.cubes.push(g);
        }
        const grid = new THREE.GridHelper(60, 30, accent, accent);
        grid.material.transparent = true; grid.material.opacity = 0.12;
        grid.position.y = -5.2; scene.add(grid);
      },
      update(ctx, t) {
        const { burstAt = -1 } = ctx.cfg;
        const burst = burstAt >= 0 ? easeOutCubic(clamp01((t - burstAt) / 0.75)) : 0;
        for (const g of ctx.cubes) {
          const u = g.userData;
          g.position.set(
            u.bx + Math.sin(t * u.w + u.ph) * 0.5 + u.dir.x * burst * 7,
            u.by + Math.cos(t * u.w * 0.8 + u.ph) * 0.6 + u.dir.y * burst * 7,
            u.bz + Math.sin(t * u.w * 0.6 + u.ph * 2) * 0.4 + u.dir.z * burst * 7
          );
          g.rotation.x = t * u.rv; g.rotation.y = t * u.rv * 1.3 + u.ph;
        }
        const cam = ctx.cam;
        const a = t * 0.16;
        cam.position.set(Math.cos(a) * 10.5, 1.2 + Math.sin(t * 0.4) * 0.5, Math.sin(a) * 10.5);
        cam.lookAt(0, 0, 0);
      },
    },

    /* Core reactor rings — solved / tech emblem */
    ring: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.03);
        const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 1),
          new THREE.MeshBasicMaterial({ color: accent2, wireframe: true, transparent: true, opacity: 0.95 }));
        scene.add(core); ctx.core = core;
        const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0),
          new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
        scene.add(inner); ctx.inner = inner;
        ctx.rings = [3.0, 3.7, 4.4].map((r, i) => {
          const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.028, 3, 72),
            new THREE.MeshBasicMaterial({ color: i === 1 ? accent2 : accent, transparent: true, opacity: 0.8 }));
          m.rotation.x = Math.PI / 2.6 + i * 0.5; m.rotation.y = i * 0.7;
          scene.add(m); return m;
        });
        ctx.orbiters = [];
        for (let i = 0; i < 16; i++) {
          const s = 0.16 + rng() * 0.16;
          const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s),
            new THREE.MeshBasicMaterial({ color: i % 2 ? accent : accent2 }));
          scene.add(m); ctx.orbiters.push({ m, a0: (i / 16) * Math.PI * 2, r: 3.7, w: 0.5 + (i % 3) * 0.14, y: (rng() - 0.5) * 2.4 });
        }
        const grid = new THREE.GridHelper(50, 25, accent, accent);
        grid.material.transparent = true; grid.material.opacity = 0.1;
        grid.position.y = -5.5; scene.add(grid);
      },
      update(ctx, t) {
        const { burstAt = -1 } = ctx.cfg;
        const dt = burstAt >= 0 ? t - burstAt : 999;
        const punch = dt >= 0 ? 1 + 0.3 * Math.exp(-dt * 5) * Math.cos(dt * 16) : 1;
        ctx.core.rotation.x = t * 0.4; ctx.core.rotation.y = t * 0.55;
        ctx.core.scale.setScalar(punch);
        ctx.inner.scale.setScalar(1.18 + Math.sin(t * 3.2) * 0.07);
        ctx.rings.forEach((r, i) => {
          r.rotation.z = t * (0.25 + i * 0.14) * (i % 2 ? -1 : 1);
          r.rotation.y = i * 0.7 + t * 0.1 * (i % 2 ? 1 : -1);
          r.scale.setScalar(punch);
        });
        for (const o of ctx.orbiters) {
          const a = o.a0 + t * o.w;
          o.m.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 1.3 + o.a0) * 0.5, Math.sin(a) * o.r);
          o.m.rotation.set(t, t * 1.4, 0);
        }
        const cam = ctx.cam;
        cam.position.set(Math.sin(t * 0.22) * 2.2, 1.1 + Math.sin(t * 0.5) * 0.4, 9.4 - Math.min(2.2, t * 0.55));
        cam.lookAt(0, 0, 0);
      },
    },

    /* Agent swarm converging into one machine */
    swarm: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.034);
        const N = 460;
        const pos = new Float32Array(N * 3);
        ctx.p = [];
        for (let i = 0; i < N; i++) {
          const rec = { r: 1.8 + rng() * 5.6, a0: rng() * Math.PI * 2, h: (rng() - 0.5) * 7, w: 0.5 + 2.4 / (1 + rng() * 4) };
          ctx.p.push(rec);
        }
        ctx.posAttr = new THREE.BufferAttribute(pos, 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', ctx.posAttr);
        ctx.cloud = new THREE.Points(geo, new THREE.PointsMaterial({
          color: accent, size: 0.085, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        scene.add(ctx.cloud);
        const cubeGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5);
        ctx.machine = new THREE.Group();
        ctx.machine.add(
          new THREE.LineSegments(new THREE.EdgesGeometry(cubeGeo), new THREE.LineBasicMaterial({ color: accent2 })),
          new THREE.Mesh(cubeGeo, new THREE.MeshBasicMaterial({ color: accent2, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false }))
        );
        scene.add(ctx.machine);
        const grid = new THREE.GridHelper(60, 30, accent, accent);
        grid.material.transparent = true; grid.material.opacity = 0.1;
        grid.position.y = -5; scene.add(grid);
      },
      update(ctx, t) {
        const { burstAt = -1, speed = 1 } = ctx.cfg;
        const converge = clamp01(t / Math.max(1.2, (ctx.spec.dur || 3) * 0.62));
        const arr = ctx.posAttr.array;
        for (let i = 0; i < ctx.p.length; i++) {
          const u = ctx.p[i];
          const a = u.a0 + t * u.w * speed;
          const r = u.r * (1 - 0.55 * converge);
          arr[i * 3] = Math.cos(a) * r;
          arr[i * 3 + 1] = u.h * (1 - 0.62 * converge) + Math.sin(t * 1.1 + u.a0 * 3) * 0.28;
          arr[i * 3 + 2] = Math.sin(a) * r * 0.75;
        }
        ctx.posAttr.needsUpdate = true;
        ctx.cloud.rotation.y = t * 0.1;
        const dt = burstAt >= 0 ? t - burstAt : 999;
        const ms = burstAt >= 0 ? easeOutCubic(clamp01(dt / 0.5)) : 0;
        ctx.machine.scale.setScalar(Math.max(0.001, ms));
        ctx.machine.rotation.y = t * 0.5; ctx.machine.rotation.x = Math.sin(t * 0.4) * 0.3;
        const cam = ctx.cam;
        const a = t * 0.2;
        cam.position.set(Math.cos(a) * 10.5, 1.6, Math.sin(a) * 10.5);
        cam.lookAt(0, 0, 0);
      },
    },

    /* GPU farm — breathing bar grid, low dolly camera */
    gpu_grid: {
      build(ctx) {
        const { scene, accent, accent2, bg } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.042);
        ctx.bars = [];
        ctx.c1 = new THREE.Color(accent); ctx.c2 = new THREE.Color(accent2);
        const geo = new THREE.BoxGeometry(0.56, 1, 0.56);
        const capGeo = new THREE.BoxGeometry(0.62, 0.07, 0.62);
        const capMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
        for (let i = 0; i < 12; i++) {
          for (let j = 0; j < 7; j++) {
            const mat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.88 });
            const m = new THREE.Mesh(geo, mat);
            m.position.set((i - 5.5) * 0.86, 0, (j - 3) * 0.86);
            const cap = new THREE.Mesh(capGeo, capMat);
            scene.add(m, cap);
            ctx.bars.push({ m, cap, d: Math.hypot(i - 5.5, j - 3) });
          }
        }
        const grid = new THREE.GridHelper(40, 20, accent, accent);
        grid.material.transparent = true; grid.material.opacity = 0.14;
        grid.position.y = -0.4; scene.add(grid);
      },
      update(ctx, t) {
        for (const b of ctx.bars) {
          const h = 0.35 + 1.75 * (0.5 + 0.5 * Math.sin(t * 2.5 - b.d * 1.05));
          b.m.scale.y = h; b.m.position.y = h / 2;
          b.m.material.color.copy(ctx.c1).lerp(ctx.c2, clamp01((h - 0.35) / 1.75));
          b.m.material.opacity = 0.5 + 0.45 * clamp01((h - 0.35) / 1.75);
          b.cap.position.set(b.m.position.x, h + 0.04, b.m.position.z);
        }
        const cam = ctx.cam;
        cam.position.set(Math.sin(t * 0.3) * 1.6, 3.6, 7.4 - t * 0.36);
        cam.lookAt(Math.sin(t * 0.3 + 0.6) * 1.1, 3.1, cam.position.z - 8);
      },
    },

    /* Data rain — matrix streams in 3D */
    datastream: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.05);
        const COLS = 44, PER = 24;
        const pos = new Float32Array(COLS * PER * 3);
        const col = new Float32Array(COLS * PER * 3);
        ctx.cols = [];
        const c1 = new THREE.Color(accent), c2 = new THREE.Color(accent2);
        for (let c = 0; c < COLS; c++) {
          const x = (rng() - 0.5) * 16, z = (rng() - 0.5) * 10 - 1;
          const cc = rng() > 0.4 ? c1 : c2;
          const spd = 2.4 + rng() * 4.5, off = rng() * 14;
          ctx.cols.push({ x, z, spd, off });
          for (let j = 0; j < PER; j++) {
            const k = (c * PER + j);
            col[k * 3] = cc.r; col[k * 3 + 1] = cc.g; col[k * 3 + 2] = cc.b;
            pos[k * 3] = x; pos[k * 3 + 2] = z;
          }
        }
        const geo = new THREE.BufferGeometry();
        ctx.posAttr = new THREE.BufferAttribute(pos, 3);
        geo.setAttribute('position', ctx.posAttr);
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        scene.add(new THREE.Points(geo, new THREE.PointsMaterial({
          size: 0.11, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false,
        })));
        const grid = new THREE.GridHelper(60, 30, accent, accent);
        grid.material.transparent = true; grid.material.opacity = 0.1;
        grid.position.y = -5.4; scene.add(grid);
      },
      update(ctx, t) {
        const { speed = 1 } = ctx.cfg;
        const arr = ctx.posAttr.array;
        const PER = 24, H = 13;
        for (let c = 0; c < ctx.cols.length; c++) {
          const u = ctx.cols[c];
          for (let j = 0; j < PER; j++) {
            const k = (c * PER + j) * 3 + 1;
            arr[k] = 5.6 - mod(u.off + j * 0.62 + t * u.spd * speed, H);
          }
        }
        ctx.posAttr.needsUpdate = true;
        const cam = ctx.cam;
        cam.position.set(Math.sin(t * 0.24) * 3.2, 0.4, 10.6 - Math.min(2, t * 0.3));
        cam.lookAt(0, 0, 0);
      },
    },

    /* Logo core — INSTABOX cube with canvas texture + orbit rings + burst */
    core: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.03);
        const accentHex = cssVar('--accent', '#22D3EE');
        const txtHex = cssVar('--text', '#F8FAFC');
        const cv = document.createElement('canvas');
        cv.width = 640; cv.height = 640;
        const c2d = cv.getContext('2d');
        c2d.fillStyle = '#050B16'; c2d.fillRect(0, 0, 640, 640);
        c2d.strokeStyle = accentHex; c2d.lineWidth = 14;
        c2d.strokeRect(26, 26, 588, 588);
        c2d.globalAlpha = 0.14; c2d.lineWidth = 2;
        for (let g = 60; g < 640; g += 50) { c2d.beginPath(); c2d.moveTo(g, 26); c2d.lineTo(g, 614); c2d.stroke(); }
        c2d.globalAlpha = 1;
        const font = '160px Anton, "Archivo Black", sans-serif';
        c2d.textAlign = 'center'; c2d.textBaseline = 'middle';
        c2d.fillStyle = txtHex; c2d.font = font;
        c2d.fillText('INSTA', 320, 250);
        c2d.fillStyle = accentHex;
        c2d.fillText('BOX', 320, 420);
        c2d.font = '34px "JetBrains Mono", monospace';
        c2d.fillStyle = 'rgba(255,255,255,0.62)';
        c2d.fillText('CLOUD COMPUTERS', 320, 548);
        const logoTex = new THREE.CanvasTexture(cv);
        const side = new THREE.MeshBasicMaterial({ color: 0x0A1626 });
        const face = new THREE.MeshBasicMaterial({ map: logoTex });
        const cubeGeo = new THREE.BoxGeometry(2.5, 2.5, 2.5);
        ctx.cube = new THREE.Mesh(cubeGeo, [side, side, side, side, face, face]);
        scene.add(ctx.cube);
        scene.add(new THREE.LineSegments(new THREE.EdgesGeometry(cubeGeo),
          new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 1 })));
        ctx.rings = [3.7, 4.45].map((r, i) => {
          const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.026, 3, 72),
            new THREE.MeshBasicMaterial({ color: i ? accent2 : accent, transparent: true, opacity: 0.68 }));
          m.rotation.x = Math.PI / 2.4 + i * 0.55;
          scene.add(m); return m;
        });
        const N = 240, pos = new Float32Array(N * 3);
        ctx.dust = [];
        for (let i = 0; i < N; i++) {
          const a = rng() * Math.PI * 2, r = 4 + rng() * 5, h = (rng() - 0.5) * 8;
          ctx.dust.push({ a, r, h, w: 0.15 + rng() * 0.5, ph: rng() * 6.28 });
          pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = h; pos[i * 3 + 2] = Math.sin(a) * r;
        }
        ctx.dustAttr = new THREE.BufferAttribute(pos, 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', ctx.dustAttr);
        scene.add(new THREE.Points(geo, new THREE.PointsMaterial({
          color: accent, size: 0.07, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false,
        })));
        const fcv = document.createElement('canvas');
        fcv.width = 256; fcv.height = 256;
        const f2 = fcv.getContext('2d');
        const grad = f2.createRadialGradient(128, 128, 0, 128, 128, 128);
        grad.addColorStop(0, 'rgba(255,255,255,0.9)');
        grad.addColorStop(0.35, accentHex.replace(')', ',0.5)').replace('#', 'rgba(').length > 40 ? 'rgba(120,240,255,0.45)' : 'rgba(120,240,255,0.45)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        f2.fillStyle = grad; f2.fillRect(0, 0, 256, 256);
        ctx.flash = new THREE.Sprite(new THREE.SpriteMaterial({
          map: new THREE.CanvasTexture(fcv), transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        ctx.flash.scale.setScalar(4);
        scene.add(ctx.flash);
        const grid = new THREE.GridHelper(60, 30, accent, accent);
        grid.material.transparent = true; grid.material.opacity = 0.1;
        grid.position.y = -5.6; scene.add(grid);
      },
      update(ctx, t) {
        const { burstAt = 0.3, slow } = ctx.cfg;
        const k = slow ? 0.55 : 1;
        const dt = t - burstAt;
        const punch = dt >= 0 ? 1 + 0.16 * Math.exp(-dt * 4.5) * Math.cos(dt * 14) : 1;
        ctx.cube.rotation.y = t * 0.42 * k;
        ctx.cube.rotation.x = Math.sin(t * 0.3 * k) * 0.22;
        ctx.cube.scale.setScalar(punch);
        ctx.rings.forEach((r, i) => {
          r.rotation.z = t * (0.3 + i * 0.18) * (i ? -1 : 1) * k;
          r.scale.setScalar(punch);
        });
        const arr = ctx.dustAttr.array;
        for (let i = 0; i < ctx.dust.length; i++) {
          const u = ctx.dust[i];
          const a = u.a + t * u.w * 0.3;
          const drift = dt >= 0 ? easeOutCubic(clamp01(dt / 1.2)) * 1.6 : 0;
          arr[i * 3] = Math.cos(a) * (u.r + drift);
          arr[i * 3 + 1] = u.h + Math.sin(t * 0.7 + u.ph) * 0.35;
          arr[i * 3 + 2] = Math.sin(a) * (u.r + drift);
        }
        ctx.dustAttr.needsUpdate = true;
        ctx.flash.material.opacity = dt >= 0 ? Math.max(0, 0.85 * Math.exp(-dt * 5)) : 0;
        ctx.flash.scale.setScalar(3.5 + (dt >= 0 ? 11 * easeOutCubic(clamp01(dt / 0.6)) : 0));
        const cam = ctx.cam;
        cam.position.set(Math.sin(t * 0.19 * k) * 2.0, 0.9 + Math.sin(t * 0.42) * 0.3, 8.9 - Math.min(1.6, t * 0.5));
        cam.lookAt(0, 0, 0);
      },
    },

    /* ===== v5 PRESET PACK (8 new) ===== */

    /* Neon server-city flyover — datacenter skyline */
    city: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.026);
        const L = 90;
        ctx.blocks = [];
        const c1 = new THREE.Color(accent), c2 = new THREE.Color(accent2);
        for (let gx = -7; gx <= 7; gx++) {
          for (let gz = 0; gz < 16; gz++) {
            if (rng() < 0.22) continue;
            const w = 1.4 + rng() * 2.2, h = 1.2 + rng() * 7.5, d = 1.4 + rng() * 2.2;
            const geo = new THREE.BoxGeometry(w, h, d);
            const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
              color: 0x050D1A, transparent: true, opacity: 0.92,
            }));
            const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo),
              new THREE.LineBasicMaterial({ color: rng() > 0.25 ? accent : accent2, transparent: true, opacity: 0.95 }));
            const g = new THREE.Group(); g.add(fill, edge);
            const px = gx * 4.4 + (rng() - 0.5) * 1.6;
            const pz = -6 - gz * 4.6;
            g.position.set(px, h / 2 - 3.2, pz);
            g.userData = { h, ph: rng() * 6.28, w: 0.6 + rng() * 2.2, cap: null };
            if (rng() < 0.3) {
              const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.35, 0.14, d * 0.35),
                new THREE.MeshBasicMaterial({ color: accent2, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
              cap.position.set(px, h - 2.4, pz);
              scene.add(cap);
              g.userData.cap = cap;
            }
            scene.add(g);
            ctx.blocks.push(g);
          }
        }
        const grid = new THREE.GridHelper(160, 60, accent, accent);
        grid.material.transparent = true; grid.material.opacity = 0.2;
        grid.position.y = -3.2; scene.add(grid); ctx.grid = grid;
        const starsGeo = new THREE.BufferGeometry();
        const SN = 220, sp = new Float32Array(SN * 3);
        for (let i = 0; i < SN; i++) {
          sp[i * 3] = (rng() - 0.5) * 130; sp[i * 3 + 1] = 6 + rng() * 30; sp[i * 3 + 2] = -rng() * 120;
        }
        starsGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
        scene.add(new THREE.Points(starsGeo, new THREE.PointsMaterial({
          color: 0xBFE9FF, size: 0.16, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false,
        })));
        ctx.L = L;
      },
      update(ctx, t) {
        const cam = ctx.cam;
        const z = -t * 6.5;
        cam.position.set(Math.sin(t * 0.3) * 5.5, 3.4 + Math.sin(t * 0.5) * 0.8, z);
        cam.lookAt(Math.sin(t * 0.3 + 0.5) * 3, 1.2, z - 26);
        for (const g of ctx.blocks) {
          const u = g.userData;
          const blink = 0.55 + 0.45 * Math.sin(t * u.w + u.ph);
          g.children[1].material.opacity = 0.6 + 0.4 * blink;
          if (u.cap) u.cap.material.opacity = blink;
        }
        ctx.grid.position.z = z - ((-z) % 4.2);
      },
    },

    /* Double helix — DNA data strands */
    helix: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.03);
        const N = 46, TURNS = 3.2, H = 26;
        ctx.n1 = []; ctx.n2 = []; ctx.rungs = [];
        const s1 = new THREE.SphereGeometry(0.22, 8, 6);
        const s2 = new THREE.SphereGeometry(0.22, 8, 6);
        for (let i = 0; i < N; i++) {
          const y = (i / N - 0.5) * H;
          const a = (i / N) * Math.PI * 2 * TURNS;
          const r = 3.0;
          const m1 = new THREE.Mesh(s1, new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.95 }));
          m1.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
          const m2 = new THREE.Mesh(s2, new THREE.MeshBasicMaterial({ color: accent2, transparent: true, opacity: 0.95 }));
          m2.position.set(Math.cos(a + Math.PI) * r, y, Math.sin(a + Math.PI) * r);
          scene.add(m1, m2); ctx.n1.push(m1); ctx.n2.push(m2);
          if (i % 2 === 0) {
            const rung = new THREE.Mesh(
              new THREE.BoxGeometry(0.06, 0.06, r * 2),
              new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })
            );
            rung.position.set(0, y, 0);
            rung.rotation.y = -a;
            scene.add(rung); ctx.rungs.push({ m: rung, ph: rng() * 6.28 });
          }
        }
        const dustGeo = new THREE.BufferGeometry();
        const DN = 260, dpos = new Float32Array(DN * 3);
        ctx.dust = [];
        for (let i = 0; i < DN; i++) {
          const a = rng() * Math.PI * 2, r = 4.5 + rng() * 7;
          ctx.dust.push({ a, r, y: (rng() - 0.5) * H * 1.2, w: 0.1 + rng() * 0.5 });
          dpos[i * 3] = Math.cos(a) * r; dpos[i * 3 + 1] = ctx.dust[i].y; dpos[i * 3 + 2] = Math.sin(a) * r;
        }
        ctx.dustAttr = new THREE.BufferAttribute(dpos, 3);
        dustGeo.setAttribute('position', ctx.dustAttr);
        scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({
          color: accent, size: 0.07, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false,
        })));
      },
      update(ctx, t) {
        const grp = t * 0.5;
        ctx.n1.forEach((m, i) => { const a = (i / ctx.n1.length) * Math.PI * 2 * 3.2 + grp; m.position.x = Math.cos(a) * 3; m.position.z = Math.sin(a) * 3; });
        ctx.n2.forEach((m, i) => { const a = (i / ctx.n2.length) * Math.PI * 2 * 3.2 + grp + Math.PI; m.position.x = Math.cos(a) * 3; m.position.z = Math.sin(a) * 3; });
        ctx.rungs.forEach((r, i) => { r.m.rotation.y = -(i * 2 / ctx.n1.length) * Math.PI * 2 * 3.2 - grp; r.m.material.opacity = 0.14 + 0.2 * (0.5 + 0.5 * Math.sin(t * 2 + r.ph)); });
        const arr = ctx.dustAttr.array;
        for (let i = 0; i < ctx.dust.length; i++) {
          const u = ctx.dust[i];
          const a = u.a + t * u.w * 0.4;
          arr[i * 3] = Math.cos(a) * u.r; arr[i * 3 + 2] = Math.sin(a) * u.r;
          arr[i * 3 + 1] = u.y + Math.sin(t * 0.8 + u.a * 3) * 0.5;
        }
        ctx.dustAttr.needsUpdate = true;
        const cam = ctx.cam;
        cam.position.set(Math.sin(t * 0.24) * 11.5, 2.2 + Math.sin(t * 0.4) * 1.6, Math.cos(t * 0.24) * 11.5);
        cam.lookAt(0, 0, 0);
      },
    },

    /* Wormhole — curving tube warp with light streaks */
    wormhole: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.028);
        const SEG = 120, L = 52;
        ctx.rings = [];
        const curve = [];
        for (let i = 0; i <= SEG; i++) curve.push(i / SEG);
        ctx.curvePts = u => {
          const z = u * L;
          return new THREE.Vector3(
            Math.sin(u * Math.PI * 3.0) * 4.2,
            Math.cos(u * Math.PI * 2.2) * 3.4,
            z
          );
        };
        for (let i = 0; i < 54; i++) {
          const u0 = i / 54;
          const p = ctx.curvePts(u0);
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(3.1, 0.05, 3, 40),
            new THREE.MeshBasicMaterial({ color: i % 2 ? accent2 : accent, transparent: true, opacity: 0.8 })
          );
          ring.position.copy(p);
          ring.lookAt(ctx.curvePts(u0 + 0.02));
          scene.add(ring); ctx.rings.push({ m: ring, u: u0 });
        }
        ctx.streaks = [];
        const sGeo = new THREE.BoxGeometry(0.05, 0.05, 2.6);
        for (let i = 0; i < 48; i++) {
          const m = new THREE.Mesh(sGeo, new THREE.MeshBasicMaterial({
            color: rng() > 0.5 ? accent : 0xFFFFFF, transparent: true, opacity: 0.6,
            blending: THREE.AdditiveBlending, depthWrite: false,
          }));
          scene.add(m); ctx.streaks.push({ m, u: rng(), a: rng() * Math.PI * 2, r: 2.2 + rng() * 2.2, sp: 0.5 + rng() * 1.4 });
        }
        ctx.L = L;
      },
      update(ctx, t) {
        const L = ctx.L;
        const camU = (t * 0.11) % 1;
        const cp = ctx.curvePts(camU);
        const ahead = ctx.curvePts((camU + 0.04) % 1);
        ctx.cam.position.copy(cp);
        ctx.cam.lookAt(ahead);
        for (const r of ctx.rings) {
          let u = (r.u + t * 0.11) % 1;
          const p = ctx.curvePts(u);
          r.m.position.copy(p);
          r.m.lookAt(ctx.curvePts((u + 0.02) % 1));
          const d = ((u - camU) + 1) % 1;
          r.m.material.opacity = Math.max(0.08, 0.85 - d * 1.3);
        }
        for (const s of ctx.streaks) {
          let u = (s.u + t * 0.11 * s.sp) % 1;
          const base = ctx.curvePts(u);
          const tangent = ctx.curvePts((u + 0.01) % 1).sub(base.clone()).normalize();
          const p = base.clone().add(new THREE.Vector3(Math.cos(s.a) * s.r, Math.sin(s.a) * s.r, 0));
          s.m.position.copy(p);
          s.m.lookAt(p.clone().add(tangent));
        }
      },
    },

    /* Wireframe globe + connection arcs */
    globe: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.02);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(4.2, 26, 18),
          new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.2 }));
        scene.add(globe); ctx.globe = globe;
        const inner = new THREE.Mesh(new THREE.SphereGeometry(4.05, 22, 16),
          new THREE.MeshBasicMaterial({ color: 0x040812, transparent: true, opacity: 0.7 }));
        scene.add(inner); ctx.inner = inner;
        ctx.nodes = [];
        for (let i = 0; i < 22; i++) {
          const lat = (rng() - 0.5) * 2.4, lon = rng() * Math.PI * 2;
          const r = 4.25;
          const p = new THREE.Vector3(
            Math.cos(lat) * Math.cos(lon) * r, Math.sin(lat) * r, Math.cos(lat) * Math.sin(lon) * r
          );
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6),
            new THREE.MeshBasicMaterial({ color: accent2 }));
          dot.position.copy(p);
          scene.add(dot); ctx.nodes.push(dot);
        }
        ctx.arcs = [];
        for (let i = 0; i < 7; i++) {
          const a = ctx.nodes[(i * 3) % ctx.nodes.length].position;
          const b = ctx.nodes[(i * 3 + 1) % ctx.nodes.length].position;
          const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(6.6);
          const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
          const pts = curve.getPoints(36);
          const geo = new THREE.BufferGeometry().setFromPoints(pts);
          const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.55 }));
          scene.add(line);
          const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0xFFFFFF, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.95 }));
          scene.add(pulse);
          ctx.arcs.push({ curve, pulse, ph: i / 7 });
        }
        const dustGeo = new THREE.BufferGeometry();
        const DN = 160, dp = new Float32Array(DN * 3);
        for (let i = 0; i < DN; i++) {
          const a = rng() * Math.PI * 2, r = 6.5 + rng() * 5, y = (rng() - 0.5) * 11;
          dp[i * 3] = Math.cos(a) * r; dp[i * 3 + 1] = y; dp[i * 3 + 2] = Math.sin(a) * r;
        }
        dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
        scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({
          color: accent2, size: 0.06, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false,
        })));
      },
      update(ctx, t) {
        ctx.globe.rotation.y = t * 0.16;
        ctx.inner.rotation.y = t * 0.16;
        ctx.nodes.forEach((n, i) => { n.rotation.y = t * 0.16; });
        for (const a of ctx.arcs) {
          const u = (t * 0.22 + a.ph) % 1;
          a.pulse.position.copy(a.curve.getPoint(u));
          const fade = Math.sin(u * Math.PI);
          a.pulse.material.opacity = 0.2 + 0.8 * fade;
          a.pulse.scale.setScalar(0.7 + 0.7 * fade);
        }
        const cam = ctx.cam;
        cam.position.set(Math.sin(t * 0.2) * 12.5, 2.6 + Math.sin(t * 0.4) * 1.2, Math.cos(t * 0.2) * 12.5);
        cam.lookAt(0, 0, 0);
      },
    },

    /* Particle text — points converge from chaos into a word (3D) */
    particles_text: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.016);
        const text = String(ctx.cfg.text || ctx.spec.title || 'INSTABOX').toUpperCase();
        const cv = document.createElement('canvas');
        cv.width = 1024; cv.height = 512;
        const c2 = cv.getContext('2d');
        c2.fillStyle = '#fff';
        c2.font = `150px 'Archivo Black', 'Anton', sans-serif`;
        c2.textAlign = 'center'; c2.textBaseline = 'middle';
        const lines = text.includes('|') ? text.split('|') : [text];
        lines.forEach((ln, i) => c2.fillText(ln, 512, 256 + (i - (lines.length - 1) / 2) * 168));
        const img = c2.getImageData(0, 0, 1024, 512).data;
        const targets = [];
        for (let y = 0; y < 512; y += 5) {
          for (let x = 0; x < 1024; x += 5) {
            if (img[(y * 1024 + x) * 4 + 3] > 120) targets.push([(x / 1024 - 0.5) * 15, -(y / 512 - 0.5) * 7.5, 0]);
          }
        }
        const N = targets.length;
        const pos = new Float32Array(N * 3);
        const col = new Float32Array(N * 3);
        const c1 = new THREE.Color(accent), c2c = new THREE.Color(accent2), cw = new THREE.Color(0xF8FAFC);
        ctx.parts = [];
        for (let i = 0; i < N; i++) {
          const a = rng() * Math.PI * 2, r = 9 + rng() * 13;
          ctx.parts.push({
            tx: targets[i][0], ty: targets[i][1],
            sx: Math.cos(a) * r, sy: (rng() - 0.5) * 13, sz: Math.sin(a) * r * 0.6,
            delay: rng() * 0.3, jitter: rng() * 6.28,
          });
          const cc = rng() > 0.85 ? c1 : (rng() > 0.5 ? c2c : cw);
          col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
          pos[i * 3] = ctx.parts[i].sx; pos[i * 3 + 1] = ctx.parts[i].sy; pos[i * 3 + 2] = ctx.parts[i].sz;
        }
        ctx.posAttr = new THREE.BufferAttribute(pos, 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', ctx.posAttr);
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        scene.add(new THREE.Points(geo, new THREE.PointsMaterial({
          size: 0.075, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
        })));
        const grid = new THREE.GridHelper(60, 30, accent, accent);
        grid.material.transparent = true; grid.material.opacity = 0.1;
        grid.position.y = -6; scene.add(grid);
        ctx.convDur = ctx.cfg.convDur || 0.62;
      },
      update(ctx, t) {
        const k = Math.min(1, Math.max(0, (t - 0.08) / ctx.convDur));
        const e = 1 - Math.pow(1 - k, 3);
        const arr = ctx.posAttr.array;
        for (let i = 0; i < ctx.parts.length; i++) {
          const p = ctx.parts[i];
          const pk = Math.min(1, Math.max(0, (e - p.delay * 0.4) / (1 - p.delay * 0.4)));
          const wob = (1 - pk) * Math.sin(t * 8 + p.jitter) * 1.6;
          arr[i * 3] = p.sx + (p.tx - p.sx) * pk + wob;
          arr[i * 3 + 1] = p.sy + (p.ty - p.sy) * pk + (1 - pk) * Math.cos(t * 6 + p.jitter) * 1.2;
          arr[i * 3 + 2] = p.sz * (1 - pk);
        }
        ctx.posAttr.needsUpdate = true;
        const cam = ctx.cam;
        const zBase = 15.5 - Math.min(4.5, t * 1.1);
        cam.position.set(Math.sin(t * 0.26) * 2.4, 1.2 + Math.sin(t * 0.5) * 0.7, zBase);
        cam.lookAt(0, 0, 0);
      },
    },

    /* Wireframe terrain flythrough */
    terrain: {
      build(ctx) {
        const { scene, accent, accent2, bg } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.021);
        const W = 70, D = 130, SX = 56, SZ = 100;
        ctx.terr = [];
        for (let s = 0; s < 2; s++) {
          const geo = new THREE.PlaneGeometry(W, D, SX, SZ);
          const pos = geo.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), y = pos.getY(i);
            const h = Math.sin(x * 0.32) * Math.cos(y * 0.21) * 1.7 + Math.sin(x * 0.11 + y * 0.34) * 2.4 + Math.sin(y * 0.6) * 0.5;
            pos.setZ(i, h);
          }
          const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
            color: s ? accent2 : accent, wireframe: true, transparent: true, opacity: 0.34,
          }));
          mesh.rotation.x = -Math.PI / 2;
          mesh.position.set(0, -4, -s * D);
          scene.add(mesh); ctx.terr.push(mesh);
        }
        const sun = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 12),
          new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
        sun.position.set(0, 6, -70); scene.add(sun); ctx.sun = sun;
      },
      update(ctx, t) {
        const z = (t * 9) % 130;
        for (let s = 0; s < ctx.terr.length; s++) {
          let mz = ((s * 130) + z) % 260 - 130;
          ctx.terr[s].position.z = mz - 65;
        }
        const cam = ctx.cam;
        cam.position.set(Math.sin(t * 0.4) * 3.2, 2.6 + Math.sin(t * 0.7) * 0.7, 12);
        cam.lookAt(Math.sin(t * 0.4 + 0.6) * 2.5, 0.4, -20);
        ctx.sun.position.z = -70 - ((t * 9) % 130) * 0.2;
        ctx.sun.material.opacity = 0.6 + 0.25 * Math.sin(t * 2);
      },
    },

    /* Circuit board — traces with traveling pulses */
    circuit: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.02);
        ctx.traces = [];
        const board = new THREE.Mesh(new THREE.PlaneGeometry(46, 30),
          new THREE.MeshBasicMaterial({ color: 0x060E1C, transparent: true, opacity: 0.85 }));
        board.rotation.x = -Math.PI / 2.15;
        board.position.set(0, -2.2, -6); scene.add(board);
        for (let i = 0; i < 26; i++) {
          const pts = [];
          let x = -20 + rng() * 40, y = -13 + rng() * 26;
          pts.push(new THREE.Vector3(x, y, 0));
          const segs = 3 + (rng() * 3 | 0);
          for (let s = 0; s < segs; s++) {
            if (rng() > 0.5) x += (rng() > 0.5 ? 1 : -1) * (2 + rng() * 7);
            else y += (rng() > 0.5 ? 1 : -1) * (2 + rng() * 6);
            pts.push(new THREE.Vector3(x, y, 0));
          }
          const geo = new THREE.BufferGeometry().setFromPoints(pts);
          const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.38 }));
          line.rotation.x = -Math.PI / 2.15;
          line.position.set(0, -2.1, -6);
          scene.add(line);
          const curve = new THREE.CatmullRomCurve3(pts);
          const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6),
            new THREE.MeshBasicMaterial({ color: 0xFFFFFF, blending: THREE.AdditiveBlending, transparent: true }));
          pulse.rotation.x = -Math.PI / 2.15;
          pulse.position.set(0, -2.05, -6);
          scene.add(pulse);
          ctx.traces.push({ curve, pulse, line, ph: rng(), sp: 0.16 + rng() * 0.4 });
        }
        const chips = [];
        for (let i = 0; i < 8; i++) {
          const w = 1.2 + rng() * 2.4, h = 0.3, d = 1.2 + rng() * 2.4;
          const geo = new THREE.BoxGeometry(w, h, d);
          const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x0A1424 }));
          const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo),
            new THREE.LineBasicMaterial({ color: accent2, transparent: true, opacity: 0.9 }));
          const g = new THREE.Group(); g.add(m, edge);
          g.rotation.x = -Math.PI / 2.15;
          g.position.set(-16 + rng() * 32, -1.9, -16 + rng() * 20 - 6);
          scene.add(g); chips.push(g);
        }
        ctx.chips = chips;
      },
      update(ctx, t) {
        for (const tr of ctx.traces) {
          const u = (t * tr.sp + tr.ph) % 1;
          tr.pulse.position.copy(tr.curve.getPoint(u));
          tr.pulse.material.opacity = Math.sin(u * Math.PI);
          tr.line.material.opacity = 0.25 + 0.2 * Math.sin(t * 1.4 + tr.ph * 8);
        }
        const cam = ctx.cam;
        cam.position.set(Math.sin(t * 0.3) * 4, 8.5 + Math.sin(t * 0.6) * 0.9, 9 + Math.sin(t * 0.22) * 2);
        cam.lookAt(0, -2, -6);
      },
    },

    /* Orbitals — system diagram: core + tilted orbits + sync nodes */
    orbitals: {
      build(ctx) {
        const { scene, accent, accent2, bg, rng } = ctx;
        scene.fog = new THREE.FogExp2(bg, 0.02);
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1),
          new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.95 }));
        scene.add(core); ctx.core = core;
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 12),
          new THREE.MeshBasicMaterial({ color: accent2, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
        scene.add(glow); ctx.glow = glow;
        ctx.orbits = [];
        [3.1, 4.6, 6.1].forEach((r, i) => {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 3, 90),
            new THREE.MeshBasicMaterial({ color: i === 1 ? accent2 : accent, transparent: true, opacity: 0.5 }));
          ring.rotation.x = Math.PI / 2 + (i - 1) * 0.5;
          ring.rotation.y = i * 0.66;
          scene.add(ring);
          const nodes = [];
          const NN = 3 + i;
          for (let k = 0; k < NN; k++) {
            const n = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8),
              new THREE.MeshBasicMaterial({ color: k % 2 ? accent : accent2 }));
            scene.add(n); nodes.push(n);
          }
          ctx.orbits.push({ ring, r, nodes, tilt: (i - 1) * 0.5, yaw: i * 0.66, sp: 0.5 - i * 0.12, ph: rng() * 6.28 });
        });
        const grid = new THREE.GridHelper(60, 30, accent, accent);
        grid.material.transparent = true; grid.material.opacity = 0.09;
        grid.position.y = -5.4; scene.add(grid);
      },
      update(ctx, t) {
        const punch = 1 + 0.12 * Math.sin(t * 3.1);
        ctx.core.rotation.x = t * 0.5; ctx.core.rotation.y = t * 0.7;
        ctx.core.scale.setScalar(punch);
        ctx.glow.scale.setScalar(1.15 + 0.2 * Math.sin(t * 2.4));
        for (const o of ctx.orbits) {
          o.ring.rotation.z = t * 0.1 * (o.tilt > 0 ? 1 : -1);
          const base = o.ph + t * o.sp;
          o.nodes.forEach((n, k) => {
            const a = base + (k / o.nodes.length) * Math.PI * 2;
            const v = new THREE.Vector3(Math.cos(a) * o.r, 0, Math.sin(a) * o.r);
            v.applyAxisAngle(new THREE.Vector3(1, 0, 0), o.tilt);
            v.applyAxisAngle(new THREE.Vector3(0, 1, 0), o.yaw);
            n.position.copy(v);
          });
        }
        const cam = ctx.cam;
        cam.position.set(Math.sin(t * 0.22) * 10.8, 3.4 + Math.sin(t * 0.5) * 1.1, Math.cos(t * 0.22) * 10.8);
        cam.lookAt(0, 0, 0);
      },
    },
  };

  /* ============ MOUNT ============ */
  function mount(spec) {
    try {
      if (!window.THREE) return null;
      const cfg = spec.three || {};
      const preset = PRESETS[cfg.preset] || PRESETS.tunnel;
      const W = spec.orientation === 'reel' ? 1080 : 1920;
      const H = spec.orientation === 'reel' ? 1920 : 1080;

      const canvas = document.createElement('canvas');
      canvas.id = 'gl3d';
      const camwrap = document.getElementById('camwrap');
      if (camwrap) document.body.insertBefore(canvas, camwrap);
      else document.body.appendChild(canvas);

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
      window.__gl3dStatus = { ok: true, engine: 'ff3d' };
      renderer.setPixelRatio(1);
      renderer.setSize(W, H, false);
      const bg = toInt(cssVar('--bg0', '#040812'), 0x040812);
      renderer.setClearColor(bg, 1);

      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(58, W / H, 0.1, 220);
      const rng = mulberry32(hashStr((spec.voId || '') + '_' + (spec.beatIdx || 0) + '_3d_' + (cfg.preset || 'tunnel')));

      const ctx = {
        scene, cam, renderer, cfg, spec, rng,
        accent: toInt(cfg.accent || cssVar('--accent', '#22D3EE'), 0x22D3EE),
        accent2: toInt(cfg.accent2 || cssVar('--accent2', '#A855F7'), 0xA855F7),
        bg,
      };
      preset.build(ctx);

      const shakeAt = Array.isArray(cfg.shakeAt) ? cfg.shakeAt : (cfg.shakeAt ? [cfg.shakeAt] : []);
      function seek(t) {
        preset.update(ctx, t);
        let sx = 0, sy = 0;
        for (const s of shakeAt) {
          const dt = t - s.t;
          if (dt >= 0 && dt < 0.7) {
            const p = Math.exp(-dt * 9) * Math.sin(dt * 62) * (s.power || 1);
            sx += p * 0.1; sy += p * 0.08;
          }
        }
        cam.position.x += sx; cam.position.y += sy;
        renderer.render(scene, cam);
      }
      seek(0);
      return { seek };
    } catch (e) {
      try { const c = document.getElementById('gl3d'); if (c) c.remove(); } catch (_) {}
      window.__gl3dStatus = { ok: false, error: 'FF3D mount failed: ' + ((e && e.message) || e) };
      console.warn('FF3D mount failed:', e);
      return null;
    }
  }

  return { mount, PRESETS };
})();
