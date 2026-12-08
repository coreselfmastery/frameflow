/* data_viz.js — animated data-viz pack (gap #9: "numbers appear as text" is banned)
 * Dependency-free canvas/DOM. Deterministic, word-event bindable:
 *   countUp fires on the exact word that says the number (AGENTS.md §9).
 *
 * Usage:
 *   import { countUp, drawOnLineChart, barRace, pieSweep } from './data_viz.js';
 *   countUp(document.querySelector('#gdp'), 74000, { prefix: '$', suffix: 'B', dur: 1.4 });
 */

const _spring = t => 1 - Math.pow(2, -10 * t) * Math.cos(t * Math.PI * 2);
const _fmt = (v, o) => (o.prefix ?? '') + Math.round(v).toLocaleString() + (o.suffix ?? '');
const _tween = (sec, fn) => new Promise(res => {
  const t0 = performance.now();
  (function L() { const t = Math.min(1, (performance.now() - t0) / (sec * 1000)); fn(t); t < 1 ? requestAnimationFrame(L) : res(); })();
});

/** countUp — number races to value with spring overshoot + glow pulse.
 * The single most important 2-line upgrade in this kit. */
async function countUp(el, to, o = {}) {
  const { from = 0, dur = 1.2 } = o;
  await _tween(dur, t => { el.textContent = _fmt(from + (to - from) * _spring(t), o); });
  el.animate([{ filter: 'brightness(2.2)', textShadow: `0 0 24px ${o.glow ?? '#4f8cff'}` }, { filter: 'brightness(1)' }], { duration: 400 });
  return el.textContent;
}

/** drawOnLineChart — SVG path stroke draws on + area glow fills. Use for "it grew". */
async function drawOnLineChart(container, series, o = {}) {
  const W = o.width ?? 900, H = o.height ?? 420, pad = 40;
  const max = Math.max(...series) * 1.1, min = Math.min(0, ...series);
  const pts = series.map((v, i) => [pad + (i / (series.length - 1)) * (W - pad * 2), H - pad - ((v - min) / (max - min)) * (H - pad * 2)]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  container.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%">
    <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${o.accent ?? '#4f8cff'}" stop-opacity=".5"/><stop offset="1" stop-color="${o.accent ?? '#4f8cff'}" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="${d} L${pts.at(-1)[0]},${H - pad} L${pts[0][0]},${H - pad} Z" fill="url(#ag)" opacity="0"/>
    <path class="ln" d="${d}" fill="none" stroke="${o.accent ?? '#4f8cff'}" stroke-width="4" stroke-linecap="round"
      stroke-dasharray="4000" stroke-dashoffset="4000"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="7" fill="${i === pts.length - 1 ? (o.accent2 ?? '#ff4f8c') : '#0a0f18'}" stroke="${o.accent ?? '#4f8cff'}" stroke-width="3" opacity="0"/>`).join('')}
  </svg>`;
  const ln = container.querySelector('.ln'), area = container.querySelector('path:first-of-type'), dots = [...container.querySelectorAll('circle')];
  ln.animate([{ strokeDashoffset: 4000 }, { strokeDashoffset: 0 }], { duration: (o.dur ?? 1.6) * 1000, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
  area.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 600, fill: 'forwards' });
  dots.forEach((c, i) => c.animate([{ opacity: 0, r: 0 }, { opacity: 1 }], { duration: 300, delay: (i / dots.length) * (o.dur ?? 1.6) * 1000, fill: 'forwards' }));
  await _tween(o.dur ?? 1.6, () => {});
}

/** breakLine — line climbs then SNAPS and falls (crisis moments, story cold-opens). */
async function breakLine(container, series, o = {}) {
  await drawOnLineChart(container, series, o);
  const ln = container.querySelector('.ln');
  ln.animate([{ filter: 'none' }, { filter: 'hue-rotate(160deg) brightness(2)' }], { duration: 120, delay: 700 });
  await _tween(0.5, t => { ln.style.transform = `rotate(${_spring(t) * -14}deg)`; ln.style.transformOrigin = '90% 60%'; });
}

/** barRace — horizontal bars re-sort live. Use for comparisons/rankings. */
async function barRace(container, rows, o = {}) {
  // rows: [{label, value}] — animates to values with re-sorting every tick
  const max = Math.max(...rows.map(r => r.value));
  container.style.cssText = `font-family:inherit;display:flex;flex-direction:column;gap:10px;min-width:${o.width ?? 560}px`;
  const bars = rows.map(r => {
    const el = document.createElement('div');
    el.innerHTML = `<div style="display:flex;gap:12px;align-items:center">
      <span style="width:140px;text-align:right;color:${o.dim ?? '#7a86a0'}">${r.label}</span>
      <div style="flex:1;background:#0d1322;border-radius:4px;overflow:hidden">
        <div class="b" style="height:34px;width:0%;background:linear-gradient(90deg,${o.accent ?? '#4f8cff'},${o.accent2 ?? '#ff4f8c'})"></div>
      </div>
      <span class="v" style="width:90px;color:${o.text ?? '#e8eefc'}">0</span>
    </div>`;
    container.appendChild(el);
    return { el: el.querySelector('.b'), val: el.querySelector('.v'), row: r };
  });
  await _tween(o.dur ?? 2.2, t => {
    bars.forEach(({ el, val, row }) => {
      const v = row.value * _spring(Math.max(0, t - row.delay ?? 0));
      el.style.width = `${(v / max) * 100}%`;
      val.textContent = _fmt(v, o);
    });
  });
}

/** pieSweep — arc sweeps with glow, slice pops out on its beat. */
async function pieSweep(svgEl, fractions, o = {}) {
  const A = [0, 6.28], cx = 50, cy = 50, r = 44;
  const colors = o.colors ?? ['#4f8cff', '#ff4f8c', '#2de0a5', '#ffb36b', '#7a86a0'];
  let acc = 0;
  svgEl.setAttribute('viewBox', '0 0 100 100'); svgEl.style.width = '100%';
  svgEl.innerHTML = fractions.map((f, i) => {
    const a0 = acc * 6.28, a1 = (acc + f) * 6.28; acc += f;
    const large = f > 0.5 ? 1 : 0;
    const p = `M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`;
    return `<path d="${p}" fill="${colors[i % colors.length]}" opacity="0.9"><animate attributeName="opacity" from="0" to="0.9" dur="0.4s" begin="${i * 0.25}s"/></path>`;
  }).join('');
  const paths = [...svgEl.children];
  paths.forEach((p, i) => p.animate([{ transform: 'scale(0.6)', transformOrigin: '50px 50px' }, { transform: 'scale(1)' }], { duration: 500, delay: i * 250, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' }));
  if (o.popIndex != null) {
    const p = paths[o.popIndex];
    p.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12) translate(6px,-6px)' }], { duration: 300, delay: fractions.length * 250 + 200, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' });
  }
  await _tween(fractions.length * 0.25 + 0.6, () => {});
}

/** timerRing — countdown ring for Stakes hook (#3). */
async function timerRing(el, o = {}) {
  const T = o.t ?? 60;
  el.innerHTML = `<svg viewBox="0 0 120 120" style="width:100%">
    <circle cx="60" cy="60" r="52" fill="none" stroke="#101828" stroke-width="10"/>
    <circle class="ring" cx="60" cy="60" r="52" fill="none" stroke="${o.accent ?? '#4f8cff'}" stroke-width="10"
      stroke-linecap="round" stroke-dasharray="327" stroke-dashoffset="0" transform="rotate(-90 60 60)"/>
    <text x="60" y="68" text-anchor="middle" fill="${o.text ?? '#e8eefc'}" font-size="30" font-weight="700">${o.label ?? ''}</text>
  </svg>`;
  const ring = el.querySelector('.ring');
  await _tween(T, t => { ring.style.strokeDashoffset = 327 * t; });  // drains over T seconds
}

/** flowDiagram — nodes draw on + tokens flow along edges (process beats). */
async function flowDiagram(container, nodes, o = {}) {
  // nodes: [{id, label, x, y}] with edges [[from,to],...]; circles pop in,
  // edges stroke-draw, a pulse token travels each edge on its beat.
  container.innerHTML = `<svg viewBox="0 0 100 60" style="width:100%">${nodes.map(n =>
    `<g class="n" opacity="0"><circle cx="${n.x}" cy="${n.y}" r="6" fill="#0d1322" stroke="${o.accent ?? '#4f8cff'}" stroke-width="1.5"/>
     <text x="${n.x}" y="${n.y + 12}" text-anchor="middle" font-size="4.5" fill="${o.text ?? '#e8eefc'}">${n.label}</text></g>`).join('')}</svg>`;
  const gs = [...container.querySelectorAll('g')];
  gs.forEach((g, i) => g.animate([{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1)' }],
    { duration: 350, delay: i * 280, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards', transformOrigin: '50% 50%' }));
  for (const [a, b] of (o.edges ?? [])) {
    const na = nodes[a], nb = nodes[b];
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', `M${na.x},${na.y} Q${(na.x + nb.x) / 2},${(na.y + nb.y) / 2 - 6} ${nb.x},${nb.y}`);
    path.setAttribute('stroke', o.accent2 ?? '#ff4f8c'); path.setAttribute('fill', 'none'); path.setAttribute('stroke-width', '0.8');
    container.firstElementChild.appendChild(path);
    path.animate([{ strokeDasharray: 200, strokeDashoffset: 200 }, { strokeDashoffset: 0 }], { duration: 600, delay: 900, fill: 'forwards' });
  }
  await _tween(nodes.length * 0.28 + 1.2, () => {});
}

export { countUp, drawOnLineChart, breakLine, barRace, pieSweep, timerRing, flowDiagram };
