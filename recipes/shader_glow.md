# Glow & backdrop recipe cards

Backdrops beyond the 6 bgStyles: layered radial glows, scanlines, aurora gradients — pure
CSS/DOM so they cost nothing and never fight the 3D layer.

## 1. Aurora glow backdrop (drop into params.code)
```js
FF.mountHTML(`
<div style="position:absolute;inset:0;pointer-events:none;z-index:0;
  background:
    radial-gradient(58vw 44vw at 18% 12%, rgba(56,189,248,0.20), transparent 66%),
    radial-gradient(52vw 40vw at 84% 78%, rgba(168,85,247,0.22), transparent 64%),
    radial-gradient(60vw 46vw at 50% 118%, rgba(240,194,75,0.14), transparent 60%);
"></div>` + FF.el('#react-stage').innerHTML);
```
(Or prepend before content — see `custom_scene_examples.md` for the mount pattern.)

## 2. Animated glow that breathes (GSAP — timeline-driven)
```js
const tl = FF.timeline();
tl.fromTo('#aurora', { opacity: 0.55, scale: 1.06 }, { opacity: 0.95, scale: 1, duration: 2.2, ease: 'sine.inOut' }, 0);
```

## 3. Scanline / data-rain backdrop
```js
FF.mountHTML(`<canvas id="fx" width="1080" height="1920" style="position:absolute;inset:0;opacity:.16;pointer-events:none"></canvas>`);
const cv = FF.el('#fx'), ctx = cv.getContext('2d');
// draw deterministic stripes once (static texture — the camera move animates the scene):
for (let y = 0; y < 1920; y += 7) { ctx.fillStyle = 'rgba(148,163,184,0.16)'; ctx.fillRect(0, y, 1080, 2); }
for (let x = 0; x < 1080; x += 44) { ctx.fillStyle = 'rgba(34,211,238,0.10)'; ctx.fillRect(x, 0, 2, 1920); }
```

## 4. Fake volumetric glow sprite in 3D (works with any component stack)
```js
const st = FF.stage3d({ components: [{ name: 'dark_grid_stage', params: {} }] });
const spr = new THREE.Sprite(new THREE.SpriteMaterial({
  color: 0x38bdf8, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false,
}));
spr.scale.set(7, 7, 1); spr.position.set(0, -1.8, 0.5); st.add(spr);
const tl = FF.timeline();
tl.fromTo(spr.material, { opacity: 0.15 }, { opacity: 0.65, duration: 1.6, ease: 'sine.inOut' }, 0);
tl.to(spr.scale, { x: 9, y: 9, duration: 2.4, ease: 'power1.out' }, 0);
```

## 5. WebGL shader plane (true GLSL glow — for hero moments)
```js
const st = FF.stage3d({ components: [], camera: { move: 'dolly_in' } });
const mat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(0x22d3ee) } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vU; uniform float uT; uniform vec3 uC;
    void main(){
      float g = 0.5 + 0.5 * sin(vU.y * 9.0 - uT * 2.2);
      float r = distance(vU, vec2(0.5, 0.45));
      float a = smoothstep(0.55, 0.0, r) * (0.35 + 0.25 * g);
      gl_FragColor = vec4(uC, a);
    }`,
});
const plane = new THREE.Mesh(new THREE.PlaneGeometry(30, 18, 1, 1), mat);
plane.position.set(0, 0, -6); st.add(plane);
// drive uT from the timeline — the ONLY clock:
const tl = FF.timeline(); const drv = { t: 0 };
tl.to(drv, { t: FF.spec.dur, duration: FF.spec.dur, ease: 'none', onUpdate: () => { mat.uniforms.uT.value = drv.t; } }, 0);
```
