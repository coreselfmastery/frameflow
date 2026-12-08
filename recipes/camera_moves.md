# Camera move recipe cards

Use declarative (`params.camera`) when a rig covers the shot; write custom math in
`params.code` when you need a specific path.

## 1. Declarative rigs (use these first)
```json
"camera": { "move": "flythrough", "from": 8.0, "to": -1.2 }          // tunnel travel
"camera": { "move": "orbit", "radius": 5.2, "speed": 0.6, "height": 0.7 }
"camera": { "move": "vertigo", "fov": [44, 80] }                     // dolly-zoom dread
"camera": { "move": "crane_up", "from": -1.2, "to": 2.6 }            // rise to scale
"camera": { "move": "overshoot", "distance": 6.8 }                   // impact slam
"camera": { "move": "arc_sweep", "from": -0.9, "to": 0.9 }           // lateral flow
```

## 2. Custom fly-through with easing you control (in params.code)
```js
const st = FF.stage3d({ components: [{ name: 'depth_tunnel', params: { rings: 12, speed: 4 } }] });
// drive the camera yourself after grabbing the stage:
const cam = st.camera, look = new THREE.Vector3(0, 0, 0);
const dur = FF.spec.dur;
// your own rig: spiral dive-in, eases in cubic — then hand seeking back via updaters:
const origSeek = st.seek; // not needed — instead just position per-frame through an updater:
```
Prefer the built-in path: pass `camera: {...}` into `FF.stage3d({...})`; the stage applies
the rig every seek. For truly custom paths, write the rig as a tiny component:

```js
// a custom camera-rig component (drop into params.code):
function spiralRig(cam, t, p, look) {
  const k = p < 0.5 ? 2*p*p : 1 - Math.pow(-2*p + 2, 2) / 2;   // easeInOutQuad
  const a = 0.9 + t * 1.2;
  const r = 6.2 - k * 2.4;
  cam.position.set(Math.cos(a) * r, 0.5 + k * 0.9, Math.sin(a) * r);
  cam.lookAt(look);
}
// hook it by wrapping the stage's seek:
const st = FF.stage3d({ components: [/* ... */] });
const baseSeek = st.seek.bind(st);
st.seek = t => {
  const p = Math.max(0, Math.min(1, t / FF.spec.dur));
  spiralRig(st.camera, t, p, new THREE.Vector3(0, 0.2, 0));
  baseSeek(t); // components + render happen here AFTER your camera set
};
```
(`FF.finish()` wires your wrapped `st` into seeking — FF.stage3d's handle is what gets driven.)

## 3. Handheld tension (deterministic — sin stack, no noise())
```js
// small drift + breathing, all from t:
cam.position.x = baseX + Math.sin(t * 5.3) * 0.05 + Math.sin(t * 2.1) * 0.06;
cam.position.y = 0.45 + Math.sin(t * 4.1) * 0.04 + Math.sin(t * 1.3) * 0.03;
```

## 4. Dolly-zoom (vertigo) by hand — for custom DOM-only scenes
```js
const cam = st.camera;
// pair with subject scale counter-move for the classic Hitchcock effect:
const k = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, t / dur));
cam.fov = 44 + k * 36; cam.updateProjectionMatrix();
cam.position.z = 4.6 + k * 3.2;
```

When to use what: opener impact → `overshoot`/`vertigo`; showing an object → `orbit`;
scale/time → `crane_up` or `flythrough`; tension → `handheld`; transition between ideas →
`arc_sweep`.
