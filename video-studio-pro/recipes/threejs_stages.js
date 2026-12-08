/* threejs_stages.js — 4 ready 3D stages + camera choreography (gap #7, #17)
 * Factory style: pass the THREE module (Codemotion's or a CDN import), get a
 * fully lit, animated stage object with .update(dt) and camera moves.
 *
 * Usage:
 *   import { DarkGridStage } from './threejs_stages.js';
 *   const stage = new DarkGridStage(THREE, { theme: {...}, seed: 7 });
 *   document.body.appendChild(stage.domElement);
 *   await stage.camera.pushIn(2.5);           // choreographed dolly
 *   stage.update(dt); // in the render loop
 */

const cam = (THREE, obj) => ({
  /** pushIn(sec) — dolly toward target with spring settle */
  async pushIn(sec = 2, z = 4) {
    const cam3 = obj.cam, from = cam3.position.z, to = from - z;
    await _tween(sec, t => { const e = _spring(t); cam3.position.z = from + (to - from) * e; });
  },
  async orbit(sec = 4, rad = 8) {
    await _tween(sec, t => { const a = t * Math.PI * 2; cam3.position.set(Math.sin(a) * rad, 3, Math.cos(a) * rad); cam3.lookAt(0, 0, 0); });
  },
  async crane(sec = 3, y = 2.4) {
    const c = obj.cam, fy = c.position.y, fz = c.position.z;
    await _tween(sec, t => { const e = _spring(t); c.position.y = fy + y * e; c.position.z = fz + 1.5 * e; c.lookAt(0, 0.5, 0); });
  },
  punch(strength = 0.08) {  // 120ms zoom punch — the R1 re-hook move
    const c = obj.cam, z0 = c.position.z;
    return _tween(0.24, t => { c.position.z = z0 - strength * 8 * Math.sin(Math.PI * t); });
  },
});
const _spring = t => 1 - Math.pow(2, -10 * t) * Math.cos(t * Math.PI * 2); // damped spring ≈ 1
function _tween(sec, fn) {
  return new Promise(res => {
    const t0 = performance.now();
    (function loop() {
      const t = Math.min(1, (performance.now() - t0) / (sec * 1000));
      fn(t);
      t < 1 ? requestAnimationFrame(loop) : res();
    })();
  });
}
const _lights = (THREE, scene, { accent = 0x4f8cff, accent2 = 0xff4f8c } = {}) => {
  scene.add(new THREE.AmbientLight(0x334, 0.9));
  const k = new THREE.SpotLight(accent, 60, 40, Math.PI / 5, 0.4); k.position.set(6, 9, 6); scene.add(k);
  const f = new THREE.PointLight(accent2, 30); f.position.set(-6, 3, -4); scene.add(f);
};

/* 1. DarkGridStage — infinite neon grid + fog + floating accent planes.
 * Default go-to stage for tech/AI/finance openers. */
function DarkGridStage(THREE, { theme = {}, seed = 7 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(innerWidth, innerHeight);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(theme.bgHex ?? 0x05070d, 0.045);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, 3.2, 10);
  const grid = new THREE.GridHelper(120, 90, theme.accent ?? 0x4f8cff, 0x0f1420);
  scene.add(grid);
  const bars = new THREE.Group();
  for (let i = 0; i < 22; i++) {
    const g = _rng(seed + i * 3.7);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6 + g * 4, 0.6),
      new THREE.MeshStandardMaterial({ color: i % 4 ? 0x111826 : (theme.accent ?? 0x4f8cff), emissive: theme.accent ?? 0x4f8cff, emissiveIntensity: i % 4 ? 0 : 0.7 }));
    m.position.set((g - 0.5) * 34, (0.6 + g * 4) / 2, -8 - g * 30); bars.add(m);
  }
  scene.add(bars);
  _lights(THREE, scene, theme);
  let t = 0;
  return {
    renderer, scene, camera, domElement: renderer.domElement, cam: null,
    update(dt) {
      t += dt; grid.position.z = (t * 1.4) % 2.2;           // grid flows toward camera
      bars.children.forEach((m, i) => { m.scale.y = 1 + 0.18 * Math.sin(t * 2 + i); m.position.y = m.geometry.parameters.height * m.scale.y / 2; });
      renderer.render(scene, camera);
    },
  };
}
const _rng = s => { let x = Math.sin(s) * 43758.5453; return x - Math.floor(x); };

/* 2. FloatingEvidenceBoard — screenshots/cards pinned in 3D space (proof beats).
 * Pass image URLs (or design-frame exports from OpenPencil!) as `cards`. */
function FloatingEvidenceBoard(THREE, { cards = [], theme = {}, seed = 11 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(innerWidth, innerHeight);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(theme.bgHex ?? 0x05070d, 12, 40);
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 100); camera.position.set(0, 0, 12);
  const board = new THREE.Group(); scene.add(board);
  const loader = new THREE.TextureLoader();
  cards.forEach((url, i) => {
    const g = _rng(seed + i * 7.3);
    const geo = new THREE.PlaneGeometry(4, 2.5);
    const mat = url
      ? new THREE.MeshBasicMaterial({ map: loader.load(url) })
      : new THREE.MeshStandardMaterial({ color: 0x0d1322, emissive: theme.accent ?? 0x4f8cff, emissiveIntensity: 0.08 });
    const m = new THREE.Mesh(geo, mat);
    m.position.set((g - 0.5) * 14, (Math.sin(i * 2.4) * 2.2), -2 - g * 10);
    m.rotation.set((g - 0.5) * 0.3, (g - 0.5) * 0.5, (g - 0.5) * 0.1);
    m.userData = { float: g * 6.28 };
    board.add(m);
  });
  _lights(THREE, scene, theme);
  let t = 0;
  return {
    renderer, scene, camera, domElement: renderer.domElement,
    update(dt) {
      t += dt;
      board.children.forEach((m, i) => { m.position.y += Math.sin(t + m.userData.float) * 0.003; m.rotation.y = Math.sin(t * 0.3 + i) * 0.06; });
      renderer.render(scene, camera);
    },
  };
}

/* 3. GlobeZoom — dotted globe + camera crash-in to a city pin (maps, scale metaphors). */
function GlobeZoom(THREE, { pin = [40.7, -74], theme = {}, seed = 3 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(innerWidth, innerHeight);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100); camera.position.set(0, 1, 8);
  const R = 2.2;
  const pts = [];
  for (let i = 0; i < 2200; i++) {
    const y = 1 - (i / 2200) * 2, r = Math.sqrt(1 - y * y), th = _rng(seed + i) * 6.28;
    pts.push(R * Math.cos(th) * r, R * y, R * Math.sin(th) * r);
  }
  const globe = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)),
    new THREE.PointsMaterial({ color: theme.accent ?? 0x4f8cff, size: 0.03 }));
  scene.add(globe);
  const pinM = new THREE.Mesh(new THREE.SphereGeometry(0.05), new THREE.MeshBasicMaterial({ color: theme.accent2 ?? 0xff4f8c }));
  const [lat, lon] = pin, la = THREE.MathUtils.degToRad(90 - lat), lo = THREE.MathUtils.degToRad(lon);
  pinM.position.set(R * Math.sin(la) * Math.cos(lo), R * Math.cos(la), R * Math.sin(la) * Math.sin(lo));
  scene.add(pinM);
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.08), new THREE.MeshBasicMaterial({ color: 0xff4f8c, side: THREE.DoubleSide }));
  halo.position.copy(pinM.position); halo.lookAt(0, 0, 0); scene.add(halo);
  scene.add(new THREE.AmbientLight(0xffffff, 1));
  let t = 0;
  return {
    renderer, scene, camera, domElement: renderer.domElement,
    async crashToPin() {  // hero move: orbit then slam to pin
      await cam(THREE, { cam: camera }).orbit(2, 8.5);
      const target = pinM.position.clone().multiplyScalar(3.2);
      await _tween(1.1, k => { const e = _spring(k); camera.position.lerp(target, e * 0.9); camera.lookAt(pinM.position); });
    },
    update(dt) {
      t += dt; globe.rotation.y += dt * 0.12; halo.scale.setScalar(1 + 0.3 * Math.sin(t * 4)); halo.position.copy(pinM.position);
      renderer.render(scene, camera);
    },
  };
}

/* 4. NeonDataChart — 3D animated bar chart (numbers get physical presence). */
function NeonDataChart(THREE, { data = [12, 24, 9, 38, 17], theme = {}, seed = 5 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(innerWidth, innerHeight);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(theme.bgHex ?? 0x05070d, 14, 34);
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 100); camera.position.set(0, 5, 12); camera.lookAt(0, 1, 0);
  const max = Math.max(...data), bars = new THREE.Group(); scene.add(bars);
  data.forEach((v, i) => {
    const h = (v / max) * 5;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, h, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x0e1524, emissive: i === data.length - 1 ? (theme.accent2 ?? 0xff4f8c) : (theme.accent ?? 0x4f8cff), emissiveIntensity: 0.9, transparent: true, opacity: 0.92 }));
    m.position.set((i - data.length / 2) * 1.4, h / 2, 0); m.scale.y = 0.001;
    m.userData = { h, delay: i * 0.12 }; bars.add(m);
  });
  const floor = new THREE.GridHelper(24, 24, theme.accent ?? 0x4f8cff, 0x0b101a); scene.add(floor);
  _lights(THREE, scene, theme);
  let t = 0;
  return {
    renderer, scene, camera, domElement: renderer.domElement,
    /** raceUp() — bars spring up one by one; call once when VO says the numbers */
    raceUp() { bars.children.forEach(b => { const d = b.userData.delay; _tween(0.7, k => { b.scale.y = Math.max(0.001, _spring(Math.max(0, k - d)) * b.userData.h / b.userData.h * (k > d ? _spring((k - d) / (1 - d)) : 0) * b.userData.h || 0.001); }); }); },
    update(dt) {
      t += dt;
      bars.children.forEach((b, i) => { if (b.scale.y > 0.01) b.position.y = (b.userData.h * b.scale.y / 1) / 2; b.rotation.y = Math.sin(t + i) * 0.02; });
      renderer.render(scene, camera);
    },
  };
}

export { DarkGridStage, FloatingEvidenceBoard, GlobeZoom, NeonDataChart, cam };
