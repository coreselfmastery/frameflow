// engine/scene_components.mjs — FrameFlow v2 Scene Component Library
// High-level, theme-aware, composable Three.js building blocks for AGENT-DIRECTED scenes.
// Contract: every component is a factory (theme, spec, params) => { group, update(t, p) }.
//   t = seconds since scene start (deterministic — seek-based, no wall clock)
//   p = normalized progress 0..1 of the scene duration
// Compose freely: one scene can stack 2-3 components + a camera rig.
// Used by: declarative beats (scripts.json "components": [...]) and custom code
// (FF.components / FF.stage3d) — see SKILLS.md.

import * as THREE from 'three';

// ---------- helpers ----------

function hexInt(hex, fallback = 0xf0c24b) {
  if (!hex) return fallback;
  const clean = String(hex).replace('#', '').trim();
  const v = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  return Number.isFinite(v) ? v : fallback;
}

const clamp01 = x => Math.max(0, Math.min(1, x));
const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
const easeInCubic = x => x * x * x;
const easeInOutCubic = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

function dotTexture() {
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.72)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glowTexture(colorRgb = '240,194,75') {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, `rgba(${colorRgb},0.9)`);
  g.addColorStop(0.4, `rgba(${colorRgb},0.28)`);
  g.addColorStop(1, `rgba(${colorRgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Floating 3D text label (canvas sprite) — crisp at reel/wide sizes.
export function makeTextSprite(text, { size = 96, color = '#FFFFFF', font = '900 96px "Archivo Black", sans-serif', scale = 1 } = {}) {
  const cv = document.createElement('canvas');
  const pad = 40;
  const ctx0 = cv.getContext('2d');
  ctx0.font = font.replace(/\d+px/, size + 'px');
  const w = Math.ceil(ctx0.measureText(text).width) + pad * 2;
  const h = size + pad * 2;
  cv.width = Math.max(8, w); cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.font = font.replace(/\d+px/, size + 'px');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.fillText(text, cv.width / 2, cv.height / 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set((cv.width / 90) * scale, (cv.height / 90) * scale, 1);
  return sp;
}

function particleField(n, colorHex, size = 0.06, spread = 12, opacity = 0.85) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996;
    const r = Math.sqrt((i + 0.5) / n) * spread * 0.65;
    pos[i * 3] = Math.cos(a) * r + (Math.sin(i * 17.1) * 0.7);
    pos[i * 3 + 1] = ((i * 0.6180339) % 1 - 0.5) * spread * 0.8;
    pos[i * 3 + 2] = Math.sin(a) * r - 2.0;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: colorHex, size, map: dotTexture(), transparent: true, opacity,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geo, mat);
}

// ---------- COMPONENTS ----------
// Each: (theme, spec, params) => ({ group, update(t, p) })

const COMPONENTS = {};

// DarkGridStage — cinematic dark stage: reflective floor, glow ring, corner light pillars.
COMPONENTS.dark_grid_stage = (theme, spec, params = {}) => {
  const grp = new THREE.Group();
  const accent = hexInt(theme.accent, 0xf0c24b);
  const grid = new THREE.GridHelper(params.gridSize || 26, params.gridDiv || 26, accent, hexInt(theme.accentDark || theme.accent));
  grid.position.y = -2.4;
  grid.material.transparent = true;
  grid.material.opacity = theme.light ? 0.16 : 0.24;
  grp.add(grid);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(13, 48),
    new THREE.MeshStandardMaterial({ color: hexInt(theme.bg0), metalness: 0.75, roughness: 0.28, transparent: true, opacity: theme.light ? 0.4 : 0.7 })
  );
  floor.rotation.x = -Math.PI / 2; floor.position.y = -2.42;
  grp.add(floor);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.65, 1.74, 72),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2; ring.position.y = -2.38;
  grp.add(ring);

  // corner light pillars
  const pillars = [];
  const pillarMat = new THREE.MeshStandardMaterial({
    color: accent, emissive: accent, emissiveIntensity: 0.65, metalness: 0.8, roughness: 0.2,
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 10), pillarMat);
    p.position.set(Math.cos(a) * 5.2, -0.7, Math.sin(a) * 5.2);
    pillars.push(p); grp.add(p);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), pillarMat);
    cap.position.set(Math.cos(a) * 5.2, 1.05, Math.sin(a) * 5.2);
    grp.add(cap);
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('240,194,75'), color: accent, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(7, 7, 1); glow.position.set(0, -2.1, 0);
  grp.add(glow);
  return {
    group: grp,
    update(t, p) {
      ring.rotation.z = t * 0.4;
      glow.material.opacity = 0.35 + Math.sin(t * 1.6) * 0.12;
      pillars.forEach((pl, i) => { pl.material.emissiveIntensity = 0.45 + Math.sin(t * 2.1 + i * 1.7) * 0.3; });
    },
  };
};

// FloatingEvidenceBoard — true-crime / investigation corkboard in 3D: pinned cards, red threads.
COMPONENTS.evidence_board = (theme, spec, params = {}) => {
  const grp = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({ color: hexInt(theme.panel || '#101823'), roughness: 0.85, metalness: 0.1 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.2, 0.09), boardMat);
  board.position.set(0, 0.35, -0.4);
  grp.add(board);

  const cardGeo = new THREE.PlaneGeometry(1.0, 0.72);
  const cards = [];
  const n = params.cards || 5;
  const spots = [[-1.55, 0.95, 0.1], [0.0, 1.15, -0.05], [1.55, 0.9, 0.12], [-1.0, -0.15, 0.18], [1.0, -0.25, 0.06]];
  for (let i = 0; i < n; i++) {
    const sp = spots[i % spots.length];
    const mat = new THREE.MeshStandardMaterial({
      color: hexInt(theme.accentLight || '#F8DF8E'), roughness: 0.6, metalness: 0.05,
      emissive: hexInt(theme.accent, 0xf0c24b), emissiveIntensity: 0.06,
      transparent: true, opacity: 0.96, side: THREE.DoubleSide,
    });
    const card = new THREE.Mesh(cardGeo, mat);
    card.position.set(sp[0], sp[1] + 0.35, sp[2]);
    card.rotation.z = (i % 2 ? 1 : -1) * 0.09;
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 10),
      new THREE.MeshStandardMaterial({ color: hexInt(theme.danger || '#FF4B55'), emissive: hexInt(theme.danger || '#FF4B55'), emissiveIntensity: 0.8 })
    );
    pin.position.set(sp[0], sp[1] + 0.35 + 0.38, sp[2] + 0.02);
    grp.add(card, pin);
    cards.push({ card, pin, base: sp });
  }
  // red threads connecting cards
  const threadMat = new THREE.LineBasicMaterial({ color: hexInt(theme.danger || '#FF4B55'), transparent: true, opacity: 0.75 });
  const threads = [];
  for (let i = 0; i < cards.length - 1; i++) {
    const a = new THREE.Vector3(cards[i].base[0], cards[i].base[1] + 0.35, cards[i].base[2] + 0.05);
    const b = new THREE.Vector3(cards[i + 1].base[0], cards[i + 1].base[1] + 0.35, cards[i + 1].base[2] + 0.05);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.z += 0.22; mid.y += 0.12;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)), threadMat);
    grp.add(line);
    threads.push(line);
  }
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(3.1, 0.02, 8, 64),
    new THREE.MeshStandardMaterial({ color: hexInt(theme.accent), emissive: hexInt(theme.accent), emissiveIntensity: 0.5, transparent: true, opacity: 0.5 })
  );
  halo.position.set(0, 0.35, -0.5); halo.rotation.x = 0.12;
  grp.add(halo);
  return {
    group: grp,
    update(t, p) {
      grp.rotation.y = -0.16 + Math.sin(t * 0.32) * 0.1;
      cards.forEach((c, i) => {
        const k = easeOutCubic(clamp01((p * 1.5 - i * 0.12) * 1.4));
        c.card.scale.setScalar(Math.max(0.001, k));
        c.card.position.y = c.base[1] + 0.35 + (1 - k) * 0.5 + Math.sin(t * 1.2 + i) * 0.02;
        c.card.rotation.y = Math.sin(t * 0.5 + i) * 0.05;
      });
      halo.rotation.z = t * 0.5;
      threads.forEach((ln, i) => { ln.material.opacity = 0.35 + 0.4 * clamp01(Math.sin(t * 2.2 + i)); });
    },
  };
};

// GlobeZoom — wireframe planet with glowing arcs and pulsing destination pins.
COMPONENTS.globe_zoom = (theme, spec, params = {}) => {
  const grp = new THREE.Group();
  const accent = hexInt(theme.accent, 0x22d3ee);
  const globeMat = new THREE.MeshStandardMaterial({
    color: hexInt(theme.bg1 || '#081326'), metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.94,
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1.5, 28, 20), globeMat);
  grp.add(globe);
  const wire = new THREE.Mesh(
    new THREE.SphereGeometry(1.52, 18, 12),
    new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.28 })
  );
  grp.add(wire);
  // glowing travel arcs
  const arcMat = new THREE.MeshBasicMaterial({ color: hexInt(theme.accent2 || '#A855F7'), transparent: true, opacity: 0.9 });
  const arcs = [];
  const arcCount = params.arcs || 3;
  for (let i = 0; i < arcCount; i++) {
    const a1 = new THREE.Vector3().setFromSphericalCoords(1.55, Math.PI * (0.25 + i * 0.18), Math.PI * 2 * i / arcCount);
    const a2 = new THREE.Vector3().setFromSphericalCoords(1.55, Math.PI * (0.5 + i * 0.14), Math.PI * 2 * (i + 1.4) / arcCount);
    const mid = a1.clone().add(a2).normalize().multiplyScalar(1.55 + a1.distanceTo(a2) * 0.4);
    const curve = new THREE.QuadraticBezierCurve3(a1, mid, a2);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.02, 6, false), arcMat);
    grp.add(tube); arcs.push(tube);
  }
  // pins
  const pinMat = new THREE.MeshStandardMaterial({ color: hexInt(theme.danger || '#FF4B55'), emissive: hexInt(theme.danger || '#FF4B55'), emissiveIntensity: 1.0 });
  const pins = [];
  for (let i = 0; i < 4; i++) {
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), pinMat);
    pin.position.setFromSphericalCoords(1.53, Math.PI * (0.3 + i * 0.22), Math.PI * 2 * i / 4 + 0.7);
    grp.add(pin); pins.push(pin);
  }
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, 0.012, 8, 72),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.5 })
  );
  halo.rotation.x = Math.PI / 2 + 0.18;
  grp.add(halo);
  return {
    group: grp,
    update(t, p) {
      grp.rotation.y = t * (params.spin || 0.45);
      wire.rotation.y = t * (params.spin || 0.45) * 1.0;
      grp.scale.setScalar(0.9 + p * 0.25 + Math.sin(t * 1.7) * 0.01);
      halo.rotation.z = t * 0.3;
      pins.forEach((pin, i) => { pin.scale.setScalar(0.9 + Math.max(0, Math.sin(t * 3.1 + i * 1.4)) * 0.5); });
      arcs.forEach((arc, i) => { arc.material.opacity = 0.35 + 0.55 * Math.max(0, Math.sin(t * 2.0 + i * 1.1)); });
    },
  };
};

// NeonDataChart — glowing 3D bar chart, bars rise on the beat, neon sprites label values.
COMPONENTS.neon_data_chart = (theme, spec, params = {}) => {
  const grp = new THREE.Group();
  const values = params.values || [30, 55, 42, 78, 64, 92];
  const labels = params.labels || values.map(String);
  const n = values.length;
  const maxV = Math.max(...values);
  const barMat = new THREE.MeshPhysicalMaterial({
    color: hexInt(theme.accent), emissive: hexInt(theme.accent), emissiveIntensity: 0.55,
    metalness: 0.7, roughness: 0.2, transparent: true, opacity: 0.92, clearcoat: 0.6,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: hexInt(theme.accentLight || theme.accent), emissive: hexInt(theme.accentLight || theme.accent), emissiveIntensity: 1.1,
  });
  const bars = [];
  const spacing = 0.55;
  const x0 = -((n - 1) * spacing) / 2;
  for (let i = 0; i < n; i++) {
    const h = 0.25 + (values[i] / maxV) * 2.3;
    const bar = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, h, 0.34), barMat);
    box.position.y = h / 2;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.4), capMat);
    cap.position.y = h;
    bar.add(box, cap);
    bar.position.set(x0 + i * spacing, -1.15, 0);
    bar.userData = { h, i };
    grp.add(bar); bars.push(bar);
  }
  // neon baseline
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(n * spacing + 0.6, 0.05, 0.8),
    new THREE.MeshStandardMaterial({ color: hexInt(theme.panel || '#0D1728'), metalness: 0.8, roughness: 0.3 })
  );
  base.position.y = -1.2;
  grp.add(base);
  // value labels
  const labelSprites = [];
  for (let i = 0; i < n; i++) {
    const sp = makeTextSprite(String(labels[i]), { color: theme.accentLight || '#F8DF8E', size: 54, scale: 0.62 });
    sp.position.set(x0 + i * spacing, 1.6, 0.1);
    grp.add(sp); labelSprites.push(sp);
  }
  return {
    group: grp,
    update(t, p) {
      bars.forEach((bar, i) => {
        const k = easeOutCubic(clamp01((p * 1.6 - i * 0.08) * 1.5));
        bar.scale.y = Math.max(0.001, k);
        bar.rotation.y = Math.sin(t * 0.8 + i) * 0.04;
      });
      grp.rotation.y = -0.28 + p * 0.5;
      labelSprites.forEach((sp, i) => {
        const k = clamp01((p * 1.7 - 0.1 - i * 0.08) * 1.6);
        sp.material.opacity = k;
        sp.position.y = 1.6 + (1 - k) * 0.3;
      });
    },
  };
};

// RadarSweep — circular radar grid with rotating sweep beam and pinging blips.
COMPONENTS.radar_sweep = (theme, spec, params = {}) => {
  const grp = new THREE.Group();
  const accent = hexInt(theme.accent2 || '#38BDF8');
  const rings = [];
  for (let i = 1; i <= 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55 * i, 0.012, 8, 64),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.4 })
    );
    ring.rotation.x = -Math.PI / 2;
    grp.add(ring); rings.push(ring);
  }
  const grid = new THREE.GridHelper(3.4, 12, accent, accent);
  grid.position.y = 0; grid.material.transparent = true; grid.material.opacity = 0.22;
  grp.add(grid);
  const sweep = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 24, 0, Math.PI / 5),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.3, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sweep.rotation.x = -Math.PI / 2; sweep.position.y = 0.02;
  grp.add(sweep);
  const blipMat = new THREE.MeshStandardMaterial({ color: hexInt(theme.danger || '#FF4B55'), emissive: hexInt(theme.danger || '#FF4B55'), emissiveIntensity: 1.2 });
  const blips = [];
  for (let i = 0; i < 4; i++) {
    const blip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), blipMat);
    const a = i * 1.9 + 0.7, r = 0.5 + i * 0.28;
    blip.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r);
    grp.add(blip); blips.push(blip);
  }
  grp.rotation.x = 0.62;
  return {
    group: grp,
    update(t, p) {
      sweep.rotation.z = -t * 1.6;
      rings.forEach((r, i) => { r.scale.setScalar(1 + Math.sin(t * 1.4 + i) * 0.015); });
      blips.forEach((b, i) => { b.scale.setScalar(0.8 + Math.max(0, Math.sin(t * 3.4 + i * 1.9)) * 0.9); });
      grp.rotation.y = t * 0.12;
    },
  };
};

// ParticleStorm — swirling starfield / data-motes, the default "alive" backdrop.
COMPONENTS.particle_storm = (theme, spec, params = {}) => {
  const n = params.count || 620;
  const pts = particleField(n, hexInt(theme.accentLight || theme.accent), params.size || 0.06, params.spread || 11, 0.85);
  const grp = new THREE.Group();
  grp.add(pts);
  return {
    group: grp,
    update(t, p) {
      pts.rotation.y = t * (params.spin || 0.16);
      pts.rotation.x = Math.sin(t * 0.2) * 0.08;
      pts.position.y = Math.sin(t * 0.7) * 0.22;
    },
  };
};

// OrbitRings — concentric glowing rings with traveling dots (electron/Orbit metaphor).
COMPONENTS.orbit_rings = (theme, spec, params = {}) => {
  const grp = new THREE.Group();
  const rings = [];
  const dots = [];
  const n = params.rings || 3;
  for (let i = 0; i < n; i++) {
    const r = 1.0 + i * 0.55;
    const mat = new THREE.MeshStandardMaterial({
      color: hexInt(theme.accent), emissive: hexInt(theme.accent), emissiveIntensity: 0.55,
      metalness: 0.85, roughness: 0.16, transparent: true, opacity: 0.75,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 10, 72), mat);
    ring.rotation.x = Math.PI / 2 - i * 0.34;
    ring.rotation.y = i * 0.4;
    grp.add(ring); rings.push(ring);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 12),
      new THREE.MeshStandardMaterial({ color: hexInt(theme.accentLight || theme.accent), emissive: hexInt(theme.accentLight || theme.accent), emissiveIntensity: 1.3 })
    );
    grp.add(dot); dots.push({ dot, r, i });
  }
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.34, 1),
    new THREE.MeshStandardMaterial({ color: hexInt(theme.accent2 || theme.accent), emissive: hexInt(theme.accent2 || theme.accent), emissiveIntensity: 0.8, metalness: 0.9, roughness: 0.12 })
  );
  grp.add(core);
  return {
    group: grp,
    update(t, p) {
      rings.forEach((r, i) => { r.rotation.z = t * (0.5 - i * 0.12); });
      dots.forEach(({ dot, r, i }) => {
        const a = t * (1.1 + i * 0.42) + i * 2.1;
        const plane = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
        plane.applyEuler(new THREE.Euler(Math.PI / 2 - i * 0.34, i * 0.4, 0, 'XYZ'));
        dot.position.copy(plane);
      });
      core.rotation.y = t * 1.4; core.rotation.x = t * 0.6;
      core.scale.setScalar(1 + Math.sin(t * 3.1) * 0.06);
    },
  };
};

// DepthTunnel — infinite receding glowing rings; fly-through at speed.
COMPONENTS.depth_tunnel = (theme, spec, params = {}) => {
  const grp = new THREE.Group();
  const rings = [];
  const n = params.rings || 9;
  const mat = new THREE.MeshBasicMaterial({ color: hexInt(theme.accent), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < n; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.025, 8, 56), mat.clone());
    ring.position.z = -i * 1.5;
    ring.material.opacity = 0.75 - i * (0.5 / n);
    grp.add(ring); rings.push(ring);
  }
  const streak = particleField(160, hexInt(theme.accentLight || theme.accent), 0.05, 6, 0.7);
  grp.add(streak);
  return {
    group: grp,
    update(t, p) {
      rings.forEach((r, i) => {
        r.position.z = ((-i * 1.5 + t * (params.speed || 3.2)) % (n * 1.5)) - 2;
        r.rotation.z = t * (i % 2 ? 0.5 : -0.4) + i * 0.2;
        r.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.03);
      });
      streak.rotation.z = t * 0.3;
    },
  };
};

// CoinCascade — coins rain down and stack (money/trap metaphor).
COMPONENTS.coin_cascade = (theme, spec, params = {}) => {
  const grp = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: hexInt(theme.accent), metalness: 0.92, roughness: 0.18, clearcoat: 0.5,
    emissive: hexInt(theme.accentDark || theme.accent), emissiveIntensity: 0.24,
  });
  const coinGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.06, 24);
  const coins = [];
  const n = params.count || 16;
  for (let i = 0; i < n; i++) {
    const c = new THREE.Mesh(coinGeo, goldMat);
    c.rotation.x = Math.PI / 2;
    c.position.set(Math.sin(i * 2.7) * 1.9, 3.4 + i * 0.42, Math.cos(i * 1.3) * 0.8);
    grp.add(c); coins.push(c);
  }
  const pile = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Mesh(coinGeo, goldMat);
    c.rotation.x = Math.PI / 2;
    c.position.set((i % 2 ? 1 : -1) * (0.2 + i * 0.09), -1.85 + i * 0.065, 0);
    pile.add(c);
  }
  pile.position.x = 0;
  grp.add(pile);
  return {
    group: grp,
    update(t, p) {
      coins.forEach((c, i) => {
        const phase = (t * 0.9 + i * 0.13) % 1.6;
        const fall = clamp01(1 - phase / 1.6);
        c.position.y = -1.9 + fall * 5.4;
        c.rotation.z = t * 2.2 + i;
        const k = clamp01((p * 1.6 - i * 0.05) * 1.2);
        c.scale.setScalar(Math.max(0.001, easeOutCubic(k)));
      });
      pile.rotation.y = t * 0.4;
      grp.rotation.y = Math.sin(t * 0.4) * 0.12;
    },
  };
};

// FloatingShards — shattered glass/prism fragments drifting (chaos, collapse, stretch).
COMPONENTS.floating_shards = (theme, spec, params = {}) => {
  const grp = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: hexInt(theme.accent2 || theme.accent), metalness: 0.85, roughness: 0.12,
    transparent: true, opacity: 0.82, clearcoat: 0.9, emissive: hexInt(theme.accent2 || theme.accent), emissiveIntensity: 0.28,
  });
  const shards = [];
  const n = params.count || 14;
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(new THREE.TetrahedronGeometry(0.16 + (i % 4) * 0.08), mat);
    const a = i * 2.39996, r = 1.0 + Math.sqrt((i + 0.5) / n) * 1.9;
    s.position.set(Math.cos(a) * r, Math.sin(i * 1.7) * 1.4, Math.sin(a) * r - 0.5);
    s.userData = { baseY: s.position.y, a, i };
    grp.add(s); shards.push(s);
  }
  return {
    group: grp,
    update(t, p) {
      grp.rotation.y = t * 0.3;
      shards.forEach(s => {
        const { baseY, i } = s.userData;
        s.position.y = baseY + Math.sin(t * 1.1 + i) * 0.18;
        s.rotation.x = t * 0.7 + i; s.rotation.y = t * 0.9 + i * 0.5;
        const stretch = 1 + Math.sin(t * 2.4 + i) * 0.35 * (params.stretch || 1);
        s.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
      });
    },
  };
};

// SpotlightCone — fake volumetric light beam from above (spotlight/stage metaphor).
COMPONENTS.spotlight_cone = (theme, spec, params = {}) => {
  const grp = new THREE.Group();
  const coneMat = new THREE.MeshBasicMaterial({
    color: hexInt(theme.accentLight || theme.accent), transparent: true, opacity: 0.14,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.4, 32, 1, true), coneMat);
  cone.position.y = 1.1;
  grp.add(cone);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture('240,194,75'), color: hexInt(theme.accentLight || theme.accent),
    transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  glow.scale.set(4.2, 4.2, 1); glow.position.y = -1.4;
  grp.add(glow);
  return {
    group: grp,
    update(t, p) {
      cone.material.opacity = 0.1 + Math.sin(t * 2.0) * 0.05 + p * 0.06;
      grp.rotation.z = Math.sin(t * 0.8) * 0.16;
      glow.material.opacity = 0.5 + Math.sin(t * 3.0) * 0.15;
    },
  };
};

// HoloPanels — floating translucent UI panels with scanline canvas textures.
COMPONENTS.holo_panels = (theme, spec, params = {}) => {
  const grp = new THREE.Group();
  const panels = [];
  const n = params.panels || 3;
  for (let i = 0; i < n; i++) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 160;
    const ctx = cv.getContext('2d');
    const accent = theme.accent || '#F0C24B';
    ctx.fillStyle = 'rgba(10,18,34,0.86)';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = accent; ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, 244, 148);
    ctx.fillStyle = accent;
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText((params.titles || ['SIGNAL', 'RISK', 'DELTA'])[i % 3], 18, 42);
    ctx.globalAlpha = 0.7;
    let bx = 0;
    for (let y = 60; y < 150; y += 9) {
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(18, y, 40 + ((i * 97 + y * 13) % 170), 4);
      bx++;
    }
    ctx.globalAlpha = 1;
    for (let s = 0; s < 160; s += 5) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(0, s, 256, 2);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.97),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
    );
    panel.position.set((i - (n - 1) / 2) * 2.0, 0.2, Math.sin(i * 1.2) * 0.4);
    grp.add(panel); panels.push(panel);
  }
  return {
    group: grp,
    update(t, p) {
      panels.forEach((panel, i) => {
        const k = easeOutCubic(clamp01((p * 1.8 - i * 0.16) * 1.3));
        panel.scale.setScalar(Math.max(0.001, k));
        panel.position.y = 0.2 + Math.sin(t * 1.3 + i * 1.9) * 0.1;
        panel.rotation.y = Math.sin(t * 0.55 + i) * 0.18;
        panel.rotation.z = Math.sin(t * 0.8 + i) * 0.03;
      });
      grp.rotation.y = Math.sin(t * 0.3) * 0.1;
    },
  };
};

export { COMPONENTS };

// ---------- CAMERA MOVES ----------
// Each: (camera, t, p, params, lookAtTarget) — sets camera.position + lookAt (+ fov for vertigo).
// p = scene progress. All deterministic.

const CAMERA_MOVES = {};

CAMERA_MOVES.dolly_in = (cam, t, p, prm = {}, look = new THREE.Vector3(0, 0, 0)) => {
  const d = prm.distance || [6.4, 4.6];
  const z = d[0] + (d[1] - d[0]) * easeInOutCubic(clamp01(p * 1.15));
  cam.position.set(Math.sin(t * 0.4) * 0.22, (prm.height != null ? prm.height : 0.4) + Math.sin(t * 0.5) * 0.08, z);
  cam.lookAt(look);
};

CAMERA_MOVES.dolly_in_dramatic = (cam, t, p, prm = {}, look = new THREE.Vector3(0, 0, 0)) => {
  const d = prm.distance || [7.5, 4.2];
  const z = d[0] + (d[1] - d[0]) * easeInCubic(clamp01(p * 1.05));
  cam.position.set(Math.sin(t * 0.9) * 0.1, (prm.height != null ? prm.height : 0.5) - p * 0.2, z);
  cam.lookAt(look);
};

CAMERA_MOVES.dolly_out = (cam, t, p, prm = {}, look = new THREE.Vector3(0, 0, 0)) => {
  const d = prm.distance || [4.6, 6.8];
  const z = d[0] + (d[1] - d[0]) * easeOutCubic(clamp01(p));
  cam.position.set(Math.sin(t * 0.35) * 0.18, prm.height != null ? prm.height : 0.4, z);
  cam.lookAt(look);
};

CAMERA_MOVES.orbit = (cam, t, p, prm = {}, look = new THREE.Vector3(0, 0, 0)) => {
  const r = prm.radius || 5.4;
  const speed = prm.speed || 0.55;
  const a = (prm.startAngle || 0.6) + t * speed;
  cam.position.set(Math.cos(a) * r, (prm.height != null ? prm.height : 0.55) + Math.sin(t * 0.7) * 0.16, Math.sin(a) * r);
  cam.lookAt(look);
};

CAMERA_MOVES.crane_up = (cam, t, p, prm = {}, look = new THREE.Vector3(0, 0, 0)) => {
  const y0 = prm.from != null ? prm.from : -1.2, y1 = prm.to != null ? prm.to : 2.6;
  const y = y0 + (y1 - y0) * easeOutCubic(clamp01(p * 1.1));
  cam.position.set(Math.sin(t * 0.4) * 0.3, y, (prm.distance || 5.6) - p * 0.5);
  cam.lookAt(look);
};

CAMERA_MOVES.crane_down = (cam, t, p, prm = {}, look = new THREE.Vector3(0, 0, 0)) => {
  const y0 = prm.from != null ? prm.from : 2.6, y1 = prm.to != null ? prm.to : -1.0;
  const y = y0 + (y1 - y0) * easeOutCubic(clamp01(p * 1.1));
  cam.position.set(Math.sin(t * 0.4) * 0.3, y, (prm.distance || 5.6) - p * 0.3);
  cam.lookAt(look);
};

CAMERA_MOVES.arc_sweep = (cam, t, p, prm = {}, look = new THREE.Vector3(0, 0, 0)) => {
  const a0 = prm.from != null ? prm.from : -0.9, a1 = prm.to != null ? prm.to : 0.9;
  const a = a0 + (a1 - a0) * easeInOutCubic(clamp01(p * 1.05));
  const r = prm.radius || 5.6;
  cam.position.set(Math.sin(a) * r, prm.height != null ? prm.height : 0.45, Math.cos(a) * r);
  cam.lookAt(look);
};

CAMERA_MOVES.flythrough = (cam, t, p, prm = {}, look = new THREE.Vector3(0, 0, 0)) => {
  const z0 = prm.from != null ? prm.from : 7.5, z1 = prm.to != null ? prm.to : -1.4;
  const z = z0 + (z1 - z0) * easeInCubic(clamp01(p * 1.02));
  cam.position.set(Math.sin(t * 1.1) * 0.3 * (1 - clamp01(p)), 0.3 + Math.sin(t * 0.9) * 0.12, z);
  cam.lookAt(look.clone().add(new THREE.Vector3(0, 0, -2)));
};

CAMERA_MOVES.handheld = (cam, t, p, prm = {}, look = new THREE.Vector3(0, 0, 0)) => {
  const z = (prm.distance || 5.2) - p * 0.4;
  cam.position.set(
    Math.sin(t * 5.3) * 0.05 + Math.sin(t * 2.1) * 0.06,
    0.45 + Math.sin(t * 4.1) * 0.04,
    z
  );
  cam.lookAt(look);
};

CAMERA_MOVES.overshoot = (cam, t, p, prm = {}, look = new THREE.Vector3(0, 0, 0)) => {
  // dolly past target then spring back — impact feel
  const z0 = prm.distance || 6.8;
  const k = clamp01(p * 1.4);
  const push = Math.sin(k * Math.PI) * 1.15; // overshoot curve
  const z = z0 - k * 1.9 - push * 0.9;
  cam.position.set(Math.sin(t * 0.6) * 0.15, 0.42, z);
  cam.lookAt(look);
};

CAMERA_MOVES.vertigo = (cam, t, p, prm = {}, look = new THREE.Vector3(0, 0, 0)) => {
  // dolly zoom: fov widens while camera retreats — unsettling scale shift
  const k = easeInOutCubic(clamp01(p * 1.05));
  const fov = prm.fov || [44, 74];
  cam.fov = fov[0] + (fov[1] - fov[0]) * k;
  cam.updateProjectionMatrix();
  const dd = prm.distance || [4.6, 7.6];
  const z = dd[0] + (dd[1] - dd[0]) * k;
  cam.position.set(0, 0.5, z);
  cam.lookAt(look);
};

export { CAMERA_MOVES };

// ---------- STAGE BUILDER ----------
// Full quality stage for declarative "components" beats and custom code (FF.stage3d()).
// spec.components: [{ name, params }]  spec.camera: { move, ...params }
// spec.env: { grid, particles } — defaults true.

export function buildComponentStage(container, spec) {
  if (!container) return null;
  const theme = spec.theme || {};
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  } catch (e) {
    window.__gl3dStatus = { ok: false, error: 'WebGLRenderer failed: ' + ((e && e.message) || e) };
    return null;
  }
  window.__gl3dStatus = { ok: true, engine: 'components' };
  const w = container.clientWidth || (spec.orientation === 'reel' ? 1080 : 1920);
  const h = container.clientHeight || (spec.orientation === 'reel' ? 1920 : 1080);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = theme.exposure || 1.32;
  renderer.setPixelRatio(1);
  renderer.setSize(w, h);
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(hexInt(theme.bg0), 0.034);
  const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);
  camera.position.set(0, 0.4, 6.0);

  const hemi = new THREE.HemisphereLight(hexInt(theme.accent2 || '#93C5FD'), hexInt(theme.bg0), 1.2);
  const key = new THREE.DirectionalLight(0xFFF6E6, 2.6);
  key.position.set(4, 6, 5);
  const rim = new THREE.DirectionalLight(hexInt(theme.accent), 2.2);
  rim.position.set(-4, 2, -4);
  const fill = new THREE.PointLight(hexInt(theme.accentLight || '#FFFFFF'), 1.5, 16);
  fill.position.set(0, 2.4, 4.6);
  scene.add(hemi, key, rim, fill);

  const env = spec.env || {};
  if (env.grid !== false) {
    const g = new THREE.GridHelper(26, 26, hexInt(theme.accent), hexInt(theme.accentDark || theme.accent));
    g.position.y = -2.4;
    g.material.transparent = true; g.material.opacity = theme.light ? 0.14 : 0.2;
    scene.add(g);
  }
  let particles = null;
  if (env.particles !== false) {
    particles = particleField(240, hexInt(theme.accent), 0.06, 11, 0.8);
    scene.add(particles);
  }

  const dur = Math.max(1.2, spec.dur || 2.4);
  const updaters = [];
  const disposers = [];
  (spec.components || []).forEach(c => {
    const factory = COMPONENTS[c.name];
    if (!factory) return;
    try {
      const inst = factory(theme, spec, c.params || {});
      scene.add(inst.group);
      if (typeof inst.update === 'function') updaters.push(inst.update);
      if (typeof inst.dispose === 'function') disposers.push(inst.dispose);
    } catch (e) { console.warn('component failed:', c.name, e); }
  });

  const camSpec = spec.camera || {};
  const rig = CAMERA_MOVES[camSpec.move || 'dolly_in'] || CAMERA_MOVES.dolly_in;
  const rigParams = { ...camSpec };
  delete rigParams.move;
  const look = new THREE.Vector3(camSpec.lookAt ? camSpec.lookAt[0] : 0, camSpec.lookAt ? camSpec.lookAt[1] : 0, camSpec.lookAt ? camSpec.lookAt[2] : 0);

  return {
    scene, camera, renderer,
    add(obj) { scene.add(obj); },
    seek(t) {
      const p = clamp01(t / dur);
      updaters.forEach(u => { try { u(t, p); } catch (e) {} });
      try { rig(camera, t, p, rigParams, look); } catch (e) {}
      if (particles) { particles.rotation.y = t * 0.13; particles.position.y = Math.sin(t * 0.8) * 0.15; }
      renderer.render(scene, camera);
    },
    dispose() {
      disposers.forEach(d => { try { d(); } catch (e) {} });
      renderer.dispose();
    },
  };
}
