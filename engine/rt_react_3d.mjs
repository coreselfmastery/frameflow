// engine/rt_react_3d.mjs — React 19 + GSAP + Three.js Hybrid Scene Runtime (Top-1% Spatial Layouts)
// v2: adds AGENT-DIRECTED scenes —
//   1. `builder: "custom"` beats with bespoke agent-written code (spec.code) run via FF scope.
//   2. Declarative scene composition: spec.components = [{name, params}] + spec.camera = {move, ...}
// Legacy fixed builders & scene3d styles keep working unchanged.
import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import * as THREE from 'three';
import { create3DStage } from './lib3d.mjs';
import { buildComponentStage, COMPONENTS as SCENE_COMPONENTS, CAMERA_MOVES } from './scene_components.mjs';

const h = React.createElement;
const MARKS = [];
function mark(t, name) { MARKS.push({ t: +Math.max(0, t).toFixed(2), name }); }

function hexToRgba(hex, a) {
  const c = String(hex || '#F0C24B').replace('#', '');
  const full = c.length === 3 ? c.split('').map(x => x + x).join('') : c;
  const n = parseInt(full, 16) || 0xF0C24B;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function applyThemeVars(spec) {
  const th = spec.theme || {};
  const r = document.documentElement.style;
  if (th.bg0) r.setProperty('--bg0', th.bg0);
  if (th.bg1) r.setProperty('--bg1', th.bg1);
  if (th.panel) r.setProperty('--panel', th.panel);
  if (th.accent) {
    r.setProperty('--accent', th.accent);
    r.setProperty('--grid', hexToRgba(th.accent, th.light ? 0.14 : 0.12));
  }
  if (th.accentLight) r.setProperty('--accent-l', th.accentLight);
  if (th.accentDark) r.setProperty('--accent-d', th.accentDark);
  if (th.accent2) r.setProperty('--accent2', th.accent2);
  if (th.danger) r.setProperty('--danger', th.danger);
  if (th.success) r.setProperty('--success', th.success);
  if (th.text) r.setProperty('--text', th.text);
  if (th.muted) r.setProperty('--muted', th.muted);
  if (th.light) document.body.classList.add('light-theme');
  if (spec.orientation === 'reel') document.body.classList.add('reel');
}

function defaultScene3D(type) {
  const map = {
    hero_3d: 'credit_card_3d',
    statcount: 'coin_tower',
    formula_breakdown: 'compound_curve_3d',
    dossier_reveal: 'credit_card_3d',
    redacted: 'credit_card_3d',
    split_verdict: 'bar_race_3d',
    reelsplit: 'bar_race_3d',
    trajectory_3d: 'compound_curve_3d',
    barchart: 'bar_race_3d',
    playbook_steps: 'vault_3d',
    bullets_pop: 'vault_3d',
    meter: 'phone_3d',
    donut: 'portfolio_globe',
    reel_beat: 'coin_tower',
    reelcta: 'phone_3d',
    kinetic_quote: 'portfolio_globe',
  };
  return map[type] || 'vortex_tunnel';
}

function camImpact(tl, at, power = 1.0) {
  const el = '#cam-imp';
  const px = Math.round(7 * power);
  const py = Math.round(5 * power);
  const sc = 1 + 0.015 * power;
  tl.set(el, { x: px, y: -py, scale: sc }, at);
  tl.to(el, { x: -px * 0.65, y: py * 0.6, scale: 1.004, duration: 0.06, ease: 'power2.out' }, at + 0.03);
  tl.to(el, { x: 0, y: 0, scale: 1, duration: 0.24, ease: 'power3.out' }, at + 0.09);
}

function Hero3DView({ spec }) {
  const lines = spec.lines || [{ text: spec.title || 'HIDDEN COST', size: 112 }];
  return h('div', {
    style: {
      position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
      justifyContent: 'space-between',
      padding: spec.orientation === 'reel' ? '135px 48px 435px' : '110px 96px 170px',
      pointerEvents: 'none',
    }
  },
    h('div', { style: { textAlign: 'center' } },
      spec.kicker && h('div', { className: 'kicker anim-kicker', style: { opacity: 0, marginBottom: '16px' } }, spec.kicker),
      h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' } },
        lines.map((l, i) => h('div', {
          key: i,
          className: `anton anim-line-${i}`,
          style: {
            fontSize: (l.size || (i === 0 ? 84 : 112)) + 'px',
            lineHeight: 0.96,
            color: l.color || (i === 1 ? 'var(--accent)' : 'var(--text)'),
            textShadow: '0 10px 36px rgba(0,0,0,0.6)',
            opacity: 0,
          }
        }, l.text))
      )
    ),
    spec.callout && h('div', {
      className: 'card anim-callout',
      style: {
        alignSelf: 'center', padding: '16px 32px', opacity: 0,
        display: 'flex', alignItems: 'center', gap: '18px',
        borderTop: '3px solid var(--accent)',
      }
    },
      h('span', { className: 'anton', style: { fontSize: '44px', color: 'var(--danger)' } }, spec.calloutValue || ''),
      h('span', { className: 'mono', style: { fontSize: '20px', color: 'var(--text)', letterSpacing: '0.1em' } }, spec.callout)
    )
  );
}

function FormulaBreakdownView({ spec }) {
  const steps = spec.steps || [];
  return h('div', {
    style: {
      position: 'absolute', left: '44px', right: '44px',
      top: spec.orientation === 'reel' ? '160px' : '120px',
      bottom: spec.orientation === 'reel' ? '420px' : '170px',
      display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '16px',
    }
  },
    h('div', { className: 'card anim-panel', style: { padding: '28px 32px', opacity: 0, borderTop: '4px solid var(--accent)' } },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } },
        h('span', { className: 'kicker', style: { fontSize: '16px' } }, spec.kicker || 'THE REAL MATH'),
        h('span', { className: 'mono', style: { fontSize: '15px', color: 'var(--danger)', fontWeight: 700 } }, 'SPIRAL +$1.65 / MO')
      ),
      h('div', { className: 'anton', style: { fontSize: '46px', lineHeight: 1.04, color: 'var(--text)', marginBottom: '18px' } }, spec.title || 'HOW IT COMPOUNDS'),
      spec.formula && h('div', {
        className: 'mono anim-formula',
        style: {
          padding: '16px 20px', borderRadius: '14px', marginBottom: '16px',
          background: 'rgba(0,0,0,0.42)', border: '1.5px solid var(--accent)',
          fontSize: '26px', fontWeight: 800, color: 'var(--accent)', textAlign: 'center', opacity: 0,
        }
      }, spec.formula),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '14px' } },
        steps.map((st, i) => h('div', {
          key: i,
          className: `anim-step-${i}`,
          style: {
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '12px 16px', borderRadius: '12px',
            background: 'rgba(255,255,255,0.06)', border: '1px solid var(--card-border)',
            opacity: 0,
          }
        },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } },
            h('span', { className: 'mono', style: { fontSize: '16px', color: 'var(--accent)', fontWeight: 800 } }, `0${i + 1}`),
            h('span', { style: { fontSize: '22px', fontWeight: 700, color: 'var(--text)' } }, st.label)
          ),
          h('span', { className: 'anton', style: { fontSize: '34px', color: st.color || 'var(--accent)' } }, st.value)
        ))
      ),
      h('div', { className: 'anim-meter', style: { padding: '10px 14px', borderRadius: '10px', background: 'rgba(0,0,0,0.28)', opacity: 0 } },
        h('div', { className: 'mono', style: { display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--muted)', marginBottom: '6px' } },
          h('span', null, 'INTEREST CHARGED ($41.65)'),
          h('span', { style: { color: 'var(--danger)' } }, '104% OF PAYMENT')
        ),
        h('div', { style: { height: '8px', borderRadius: '4px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' } },
          h('div', { style: { width: '100%', height: '100%', background: 'linear-gradient(90deg, var(--accent), var(--danger))' } })
        )
      ),
      h('div', { className: 'sheen-sweep' })
    )
  );
}

function dossierRows(spec) {
  // accept BOTH classic redacted format (lines:[{text,highlight,redact}]) and react rows
  if (Array.isArray(spec.rows) && spec.rows.length) return spec.rows;
  if (Array.isArray(spec.lines) && spec.lines.length) return spec.lines.map(l => ({ label: l.text }));
  return [];
}
function DossierRevealView({ spec }) {
  const rows = dossierRows(spec);
  const title = spec.title || spec.sub || 'REDACTED';
  return h('div', {
    style: {
      position: 'absolute', left: '44px', right: '44px',
      top: spec.orientation === 'reel' ? '160px' : '110px',
      bottom: spec.orientation === 'reel' ? '560px' : '160px',
      display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
    }
  },
    h('div', { className: 'card anim-panel', style: { padding: '28px 32px', opacity: 0, borderTop: '4px solid var(--danger)' } },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } },
        h('span', { className: 'kicker', style: { fontSize: '16px', color: 'var(--danger)' } }, spec.kicker || 'STATEMENT FINE PRINT'),
        h('span', { className: 'mono', style: { fontSize: '15px', color: 'var(--muted)' } }, spec.docId || 'SEC-127(b)')
      ),
      h('div', { className: 'anton', style: { fontSize: '46px', color: 'var(--text)', marginBottom: '14px' } }, spec.title || 'MINIMUM PAYMENT WARNING'),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' } },
        rows.map((r, i) => h('div', {
          key: i,
          className: `anim-row-${i}`,
          style: {
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '10px 0', borderBottom: '1px solid var(--card-border)', opacity: 0,
          }
        },
          h('span', { className: 'mono', style: { fontSize: '20px', color: 'var(--muted)' } }, r.label),
          h('span', { className: 'anton', style: { fontSize: '32px', color: r.color || 'var(--text)' } }, r.value)
        ))
      ),
      h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center', marginTop: '6px' } },
        h('span', { className: 'mono', style: { fontSize: '14px', color: 'var(--muted)', minWidth: '88px' } }, '145 MO'),
        h('div', { style: { flex: 1, height: '10px', borderRadius: '5px', background: 'rgba(255,75,85,0.22)', overflow: 'hidden' } },
          h('div', { style: { width: '100%', height: '100%', background: 'var(--danger)' } })
        )
      ),
      h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center', marginTop: '8px' } },
        h('span', { className: 'mono', style: { fontSize: '14px', color: 'var(--success)', minWidth: '88px' } }, '27 MO'),
        h('div', { style: { flex: 1, height: '10px', borderRadius: '5px', background: 'rgba(34,197,94,0.18)', overflow: 'hidden' } },
          h('div', { style: { width: '19%', height: '100%', background: 'var(--success)' } })
        )
      ),
      spec.stamp && h('div', {
        className: 'anton anim-stamp',
        style: {
          position: 'absolute', right: '28px', top: '86px',
          padding: '6px 20px', border: '4px solid var(--danger)', borderRadius: '10px',
          color: 'var(--danger)', fontSize: '36px', transform: 'rotate(-9deg) scale(1.6)', opacity: 0,
          background: 'rgba(0,0,0,0.68)',
        }
      }, spec.stamp),
      h('div', { className: 'sheen-sweep' })
    )
  );
}

function SplitVerdictView({ spec }) {
  // accept BOTH classic compare format (cols:[{title,body,color}]) and react a/b
  const cols = Array.isArray(spec.cols) ? spec.cols : null;
  const a = spec.a || (cols && cols[0] ? { v: cols[0].title, l: '', sub: cols[0].body, color: cols[0].color } : { v: '145 MO', l: 'MINIMUM PATH', sub: '$5,030 TOTAL', color: 'var(--danger)' });
  const b = spec.b || (cols && cols[1] ? { v: cols[1].title, l: '', sub: cols[1].body, color: cols[1].color } : { v: '27 MO', l: '$100 FLAT / MO', sub: '$2,614 TOTAL', color: 'var(--success)' });
  return h('div', {
    style: {
      position: 'absolute', left: '44px', right: '44px',
      top: spec.orientation === 'reel' ? '160px' : '120px',
      bottom: spec.orientation === 'reel' ? '560px' : '160px',
      display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '16px',
    }
  },
    spec.kicker && h('div', { className: 'kicker anim-kicker', style: { textAlign: 'center', opacity: 0 } }, spec.kicker),
    h('div', { style: { display: 'flex', gap: '16px' } },
      h('div', { className: 'card anim-left', style: { flex: 1, padding: '24px 18px', textAlign: 'center', opacity: 0, borderTop: `4px solid ${a.color || 'var(--danger)'}` } },
        h('div', { className: 'mono', style: { fontSize: '17px', color: 'var(--muted)', marginBottom: '8px' } }, a.l),
        h('div', { className: 'anton', style: { fontSize: '74px', color: a.color || 'var(--danger)', lineHeight: 1 } }, a.v),
        a.sub && h('div', { className: 'mono', style: { fontSize: '17px', color: 'var(--text)', marginTop: '8px' } }, a.sub)
      ),
      h('div', { className: 'card anim-right', style: { flex: 1, padding: '24px 18px', textAlign: 'center', opacity: 0, borderTop: `4px solid ${b.color || 'var(--success)'}` } },
        h('div', { className: 'mono', style: { fontSize: '17px', color: 'var(--muted)', marginBottom: '8px' } }, b.l),
        h('div', { className: 'anton', style: { fontSize: '74px', color: b.color || 'var(--success)', lineHeight: 1 } }, b.v),
        b.sub && h('div', { className: 'mono', style: { fontSize: '17px', color: 'var(--text)', marginTop: '8px' } }, b.sub)
      )
    ),
    spec.punch && h('div', {
      className: 'card anim-punch',
      style: { padding: '16px 24px', textAlign: 'center', opacity: 0, border: '2px solid var(--success)' }
    },
      h('span', { className: 'anton', style: { fontSize: '46px', color: 'var(--success)' } }, spec.punch)
    )
  );
}

function PlaybookStepsView({ spec }) {
  const items = spec.items || [];
  return h('div', {
    style: {
      position: 'absolute', left: '44px', right: '44px',
      top: spec.orientation === 'reel' ? '160px' : '110px',
      bottom: spec.orientation === 'reel' ? '420px' : '160px',
      display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '12px',
    }
  },
    h('div', { className: 'kicker anim-kicker', style: { opacity: 0 } }, spec.kicker || 'THE ESCAPE PLAYBOOK'),
    spec.title && h('div', { className: 'anton anim-title', style: { fontSize: '54px', color: 'var(--text)', opacity: 0, lineHeight: 1.0 } }, spec.title),
    items.map((it, i) => {
      const txt = typeof it === 'string' ? it : it.title;
      const sub = typeof it === 'string' ? '' : it.sub;
      return h('div', {
        key: i,
        className: `card anim-step-${i}`,
        style: { padding: '18px 22px', opacity: 0, display: 'flex', alignItems: 'center', gap: '16px', borderLeft: '4px solid var(--accent)' }
      },
        h('div', { className: 'anton', style: { fontSize: '40px', color: 'var(--accent)', minWidth: '48px' } }, `0${i + 1}`),
        h('div', null,
          h('div', { className: 'anton', style: { fontSize: '32px', color: 'var(--text)', lineHeight: 1.08 } }, txt),
          sub && h('div', { className: 'mono', style: { fontSize: '17px', color: 'var(--muted)', marginTop: '4px' } }, sub)
        )
      );
    })
  );
}

function StatCountView({ spec }) {
  return h('div', {
    style: {
      position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'space-between',
      padding: spec.orientation === 'reel' ? '145px 48px 560px' : '130px 96px 180px',
      textAlign: 'center',
    }
  },
    h('div', null,
      spec.kicker && h('div', { className: 'kicker anim-kicker', style: { opacity: 0, marginBottom: '14px' } }, spec.kicker),
      h('div', {
        id: 'stat-num',
        className: 'bignum anim-num',
        style: {
          fontSize: (spec.size || (spec.orientation === 'reel' ? 176 : 168)) + 'px',
          color: spec.color || 'var(--accent)',
          textShadow: '0 12px 44px rgba(0,0,0,0.6)',
          opacity: 0,
        }
      }, (spec.prefix || '') + '0' + (spec.suffix || ''))
    ),
    (spec.label || spec.sub) && h('div', { className: 'card anim-label', style: { padding: '16px 32px', opacity: 0, borderTop: '3px solid var(--accent)' } },
      spec.label && h('div', { className: 'anton', style: { fontSize: '40px', color: 'var(--text)' } }, spec.label),
      spec.sub && h('div', { className: 'mono', style: { fontSize: '18px', color: 'var(--muted)', marginTop: '4px' } }, spec.sub)
    )
  );
}

function ReelCtaView({ spec }) {
  return h('div', {
    style: {
      position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'flex-end',
      padding: spec.orientation === 'reel' ? '160px 44px 420px' : '120px 96px 170px',
      gap: '16px',
    }
  },
    h('div', { className: 'card anim-panel', style: { width: '100%', padding: '30px 32px', textAlign: 'center', opacity: 0, borderTop: '4px solid var(--accent)' } },
      h('div', { className: 'kicker', style: { fontSize: '16px', marginBottom: '8px' } }, spec.pill || 'TAKE ACTION'),
      h('div', { className: 'anton', style: { fontSize: '58px', lineHeight: 1.02, color: 'var(--text)', marginBottom: '14px' } }, spec.title || 'STOP PAYING THE TRAP'),
      h('div', { className: 'mono', style: { fontSize: '20px', color: 'var(--accent)', lineHeight: 1.75 } },
        (spec.rows || []).map((r, i) => h('div', { key: i }, r))
      ),
      h('div', { className: 'sheen-sweep' })
    ),
    h('div', {
      className: 'anton anim-cta',
      style: {
        padding: '15px 38px', borderRadius: '14px', background: 'var(--accent)',
        color: '#080B12', fontSize: '38px', opacity: 0,
      }
    }, spec.cta || 'FOLLOW FOR PART 2')
  );
}

function SceneComponent({ spec, onMounted }) {
  useEffect(() => { onMounted(); }, []);
  const t = spec.type;
  if (t === 'formula_breakdown') return h(FormulaBreakdownView, { spec });
  if (t === 'dossier_reveal' || t === 'redacted') return h(DossierRevealView, { spec });
  if (t === 'split_verdict' || t === 'reelsplit' || t === 'compare') return h(SplitVerdictView, { spec });
  if (t === 'playbook_steps' || t === 'bullets_pop') return h(PlaybookStepsView, { spec });
  if (t === 'statcount' || t === 'meter') return h(StatCountView, { spec });
  if (t === 'reelcta' || t === 'endcard') return h(ReelCtaView, { spec });
  return h(Hero3DView, { spec });
}

function buildAnimations(tl, spec) {
  const dur = Math.max(1.2, spec.dur || 2.4);
  const t = spec.type;
  const q = sel => document.querySelectorAll(sel);
  if (q('.anim-kicker').length) {
    tl.fromTo('.anim-kicker', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out' }, 0.05);
  }
  if (q('.anim-title').length) {
    tl.fromTo('.anim-title', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.34, ease: 'power3.out' }, 0.12);
  }

  if (t === 'statcount' || t === 'meter') {
    const numEl = document.getElementById('stat-num');
    const target = Number(spec.to != null ? spec.to : (spec.value != null ? spec.value : 100));
    const from = Number(spec.from || 0);
    const obj = { val: from };
    tl.fromTo('#stat-num', { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, duration: 0.32, ease: 'back.out(1.6)' }, 0.08);
    tl.to(obj, {
      val: target,
      duration: Math.min(1.25, dur * 0.52),
      ease: 'power3.out',
      onUpdate: () => {
        if (numEl) numEl.textContent = (spec.prefix || '') + Math.round(obj.val).toLocaleString('en-US') + (spec.suffix || '');
      }
    }, 0.12);
    mark(0.10, 'impact');
    mark(0.45, 'coin_cascade');
    camImpact(tl, 0.10, 1.15);
    if (q('.anim-label').length) {
      tl.fromTo('.anim-label', { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.34, ease: 'power3.out' }, 0.52);
      mark(0.52, 'pop_ui');
    }
  } else if (t === 'formula_breakdown') {
    tl.fromTo('.anim-panel', { opacity: 0, y: 38, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.36, ease: 'power3.out' }, 0.06);
    mark(0.08, 'whoosh_fast');
    if (q('.anim-formula').length) {
      tl.fromTo('.anim-formula', { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.32, ease: 'back.out(1.5)' }, 0.25);
      mark(0.28, 'laser_scan');
    }
    (spec.steps || []).forEach((_, i) => {
      const at = 0.48 + i * 0.34;
      tl.fromTo(`.anim-step-${i}`, { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.30, ease: 'power2.out' }, at);
      mark(at, i === (spec.steps.length - 1) ? 'impact' : 'tick');
    });
    if (q('.anim-meter').length) {
      tl.fromTo('.anim-meter', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 1.55);
    }
  } else if (t === 'dossier_reveal' || t === 'redacted') {
    const rows = dossierRows(spec);
    tl.fromTo('.anim-panel', { opacity: 0, y: 40, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.38, ease: 'expo.out' }, 0.06);
    mark(0.08, 'paper_slide');
    rows.forEach((_, i) => {
      const at = 0.34 + i * 0.26;
      tl.fromTo(`.anim-row-${i}`, { opacity: 0, x: -26 }, { opacity: 1, x: 0, duration: 0.26, ease: 'power2.out' }, at);
      mark(at, 'tick_soft');
    });
    if (q('.anim-stamp').length) {
      const sAt = Math.min(dur - 0.55, 1.15);
      tl.fromTo('.anim-stamp', { opacity: 0, scale: 2.2, rotation: -18 }, { opacity: 1, scale: 1, rotation: -9, duration: 0.24, ease: 'power4.out' }, sAt);
      mark(sAt, 'stamp');
      camImpact(tl, sAt, 1.3);
    }
  } else if (t === 'split_verdict' || t === 'reelsplit' || t === 'compare') {
    tl.fromTo('.anim-left', { opacity: 0, x: -55 }, { opacity: 1, x: 0, duration: 0.34, ease: 'back.out(1.5)' }, 0.10);
    tl.fromTo('.anim-right', { opacity: 0, x: 55 }, { opacity: 1, x: 0, duration: 0.34, ease: 'back.out(1.5)' }, 0.32);
    mark(0.12, 'whoosh_fast');
    mark(0.34, 'card_flip');
    if (q('.anim-punch').length) {
      const pAt = Math.min(dur - 0.5, 0.82);
      tl.fromTo('.anim-punch', { opacity: 0, scale: 0.78 }, { opacity: 1, scale: 1, duration: 0.32, ease: 'back.out(1.9)' }, pAt);
      mark(pAt, 'cash_register');
      camImpact(tl, pAt, 1.15);
    }
  } else if (t === 'playbook_steps' || t === 'bullets_pop') {
    (spec.items || []).forEach((_, i) => {
      const at = 0.22 + i * 0.36;
      tl.fromTo(`.anim-step-${i}`, { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.32, ease: 'back.out(1.4)' }, at);
      mark(at, i === 0 ? 'vault_lock' : 'pop_ui');
    });
  } else if (t === 'reelcta' || t === 'endcard') {
    tl.fromTo('.anim-panel', { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.34, ease: 'power3.out' }, 0.08);
    tl.fromTo('.anim-cta', { opacity: 0, scale: 0.76 }, { opacity: 1, scale: 1, duration: 0.38, ease: 'back.out(1.9)' }, 0.55);
    mark(0.55, 'chime_reveal');
    mark(0.62, 'sparkle_accent');
  } else {
    const lines = spec.lines || [{ text: spec.title || '' }];
    lines.forEach((_, i) => {
      const at = 0.08 + i * 0.24;
      tl.fromTo(`.anim-line-${i}`, { opacity: 0, scale: 1.28, y: 14 }, { opacity: 1, scale: 1, y: 0, duration: 0.34, ease: 'power4.out' }, at);
      mark(at, i === 0 ? 'impact' : 'impact_soft');
      camImpact(tl, at, 1.08);
    });
    if (q('.anim-callout').length) {
      tl.fromTo('.anim-callout', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.32, ease: 'power3.out' }, 0.62);
      mark(0.64, 'sparkle_accent');
    }
  }

  if (q('.sheen-sweep').length) {
    tl.fromTo('.sheen-sweep', { left: '-45%' }, { left: '125%', duration: 0.75, ease: 'power2.inOut' }, 0.45);
  }
  tl.to({}, { duration: dur });
}

function attachKineticCaptions(tl, spec) {
  if (spec.kineticCaptions === false || !spec.captionText) return;
  const words = String(spec.captionText).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return;
  const wrap = document.createElement('div');
  wrap.className = 'kcap-wrap';
  wrap.innerHTML = `<div class="kcap-box">${words.map((w, i) => `<span class="kcap-word" id="kw${i}">${w}</span>`).join('')}<div class="kcap-bar"><div class="kcap-bar-fill" id="kcap-fill"></div></div></div>`;
  document.body.appendChild(wrap);
  const startAt = 0.06;
  const span = Math.max(0.7, (spec.dur || 2.4) - 0.22);
  const step = span / words.length;
  tl.fromTo('.kcap-box', { opacity: 0, y: 20, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: 'power3.out' }, 0.02);
  words.forEach((_, i) => {
    const t0 = startAt + i * step;
    tl.to(`#kw${i}`, {
      scale: 1.14,
      duration: Math.min(0.14, step * 0.65),
      ease: 'back.out(2.2)',
      onStart: () => {
        const el = document.getElementById(`kw${i}`);
        if (el) el.classList.add('active');
        if (i > 0) {
          const prev = document.getElementById(`kw${i - 1}`);
          if (prev) { prev.classList.remove('active'); prev.classList.add('spoken'); }
        }
      },
      onReverseComplete: () => {
        const el = document.getElementById(`kw${i}`);
        if (el) el.classList.remove('active', 'spoken');
      },
    }, t0);
    tl.to(`#kw${i}`, { scale: 1.0, duration: Math.min(0.14, step * 0.65), ease: 'power2.out' }, t0 + step * 0.72);
  });
  tl.fromTo('#kcap-fill', { width: '0%' }, { width: '100%', duration: span, ease: 'none' }, startAt);
}

// ---------------- v2: AGENT-DIRECTED CUSTOM SCENE RUNNER ----------------
// A beat with builder:"custom" carries spec.code — bespoke JS that builds its own DOM/3D
// and animation timeline through the FF scope. The renderer still drives it through
// window.seekScene(t), so custom scenes remain deterministic and frame-exact.
function runCustomScene(spec, tl) {
  const stageEl = document.getElementById('react-stage');
  const t3dEl = document.getElementById('stage3d');
  const state = { stage3d: null, finished: false };

  function finalize() {
    if (state.finished) return;
    state.finished = true;
    try { attachKineticCaptions(tl, spec); } catch (e) {}
    const p0 = spec.globalProgressStart != null ? spec.globalProgressStart * 100 : 0;
    const p1 = spec.globalProgressEnd != null ? spec.globalProgressEnd * 100 : 100;
    tl.fromTo('#pbar', { width: p0.toFixed(2) + '%' }, { width: p1.toFixed(2) + '%', duration: spec.dur, ease: 'none' }, 0);
    tl.pause(0);
    if (state.stage3d) { try { state.stage3d.seek(0); } catch (e) {} }
    window.__tl = tl;
    window.sceneDur = spec.dur;
    window.seekScene = t => {
      const tt = Math.max(0, t);
      tl.time(tt);
      if (state.stage3d) { try { state.stage3d.seek(tt); } catch (e) {} }
    };
    window.__marks = MARKS;
    document.fonts.ready.then(() => { window.sceneReady = true; });
  }

  const FF = {
    spec, theme: spec.theme || {},
    React, h, gsap, THREE,
    components: SCENE_COMPONENTS,
    cameraRigs: CAMERA_MOVES,
    el: sel => document.querySelector(sel),
    els: sel => Array.from(document.querySelectorAll(sel)),
    mount(reactEl) { const root = createRoot(stageEl); root.render(reactEl); return root; },
    mountHTML(html) { stageEl.innerHTML = html; },
    stage3d(opts = {}) {
      window.__threeExpected = true; // custom scene explicitly requested a 3D stage
      state.stage3d = buildComponentStage(t3dEl, { ...spec, ...opts });
      return state.stage3d;
    },
    timeline() { return tl; },
    mark,
    camImpact: (at, power) => camImpact(tl, at, power),
    finish: finalize,
  };

  let ok = false;
  try {
    const fn = new Function('FF', '"use strict";\n' + spec.code);
    fn(FF);
    ok = true;
  } catch (e) {
    console.error('[frameflow] custom scene code failed:', e);
  }

  // Safety net 1: if the code never calls FF.finish(), finalize after a grace period
  setTimeout(() => { if (!state.finished) finalize(); }, 2500);

  // Safety net 2: if the code threw before building anything, fall back to the hero view
  if (!ok) {
    stageEl.innerHTML = '';
    const fbSpec = { ...spec, type: 'hero_3d' };
    const root = createRoot(stageEl);
    root.render(h(SceneComponent, {
      spec: fbSpec,
      onMounted: () => {
        buildAnimations(tl, fbSpec);
        finalize();
      }
    }));
  }
}

window.applyTransition = window.applyTransition || function () {};
window.SCENE_REACT = function (spec) {
  window.__spec = spec;
  applyThemeVars(spec);
  document.body.innerHTML = `
    <div class="bg-layer">
      <div class="gold-glow"></div>
      <div class="ambient-orb"></div>
      <div class="${spec.bgStyle === 'ledger' ? 'bg-ledger-lines' : 'scene-grid'}"></div>
      <div class="bg-scanline"></div>
    </div>
    <div id="stage3d"></div>
    <div class="scene-vignette"></div>
    <div class="progress"><div class="bar" id="pbar"></div></div>
    <div class="chapchip"><div class="dot"></div><div class="lbl">${spec.hudTag || ((spec.chapter || 'SCENE') + ' · ' + String((spec.beatIdx || 0) + 1).padStart(2, '0'))}</div></div>
    <div class="wm">
      <div class="mark"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><polygon points="5,3 20,12 5,21" fill="#05080F"/></svg></div>
      <div class="txt">${(spec.brandName || 'FRAMEFLOW').toUpperCase()}</div>
    </div>
    <div class="cam-wrap"><div id="cam"><div id="cam-imp"><div class="stage" id="react-stage"></div></div></div></div>
  `;

  const tl = gsap.timeline({ paused: true });

  // Path 1 — bespoke agent-written scene code
  if (spec.type === 'custom' && typeof spec.code === 'string') {
    runCustomScene(spec, tl);
    return;
  }

  // Path 2 & 3 — React overlay view, with either the new declarative component stage
  // (spec.components + spec.camera) or the classic scene3d stage.
  window.__threeExpected = true; // the React runtime ALWAYS mounts a 3D stage
  let stage3d = null;
  if (Array.isArray(spec.components) && spec.components.length) {
    stage3d = buildComponentStage(document.getElementById('stage3d'), spec);
  } else {
    const s3dSpec = { ...spec, scene3d: spec.scene3d || defaultScene3D(spec.type) };
    stage3d = create3DStage(document.getElementById('stage3d'), s3dSpec);
  }
  if (!stage3d && !window.__gl3dStatus) {
    window.__gl3dStatus = { ok: false, error: '3D stage construction returned null' };
  }
  const root = createRoot(document.getElementById('react-stage'));
  root.render(h(SceneComponent, {
    spec,
    onMounted: () => {
      buildAnimations(tl, spec);
      attachKineticCaptions(tl, spec);
      const p0 = spec.globalProgressStart != null ? spec.globalProgressStart * 100 : 0;
      const p1 = spec.globalProgressEnd != null ? spec.globalProgressEnd * 100 : 100;
      tl.fromTo('#pbar', { width: p0.toFixed(2) + '%' }, { width: p1.toFixed(2) + '%', duration: spec.dur, ease: 'none' }, 0);
      tl.pause(0);
      if (stage3d) stage3d.seek(0);
      window.__tl = tl;
      window.sceneDur = spec.dur;
      window.seekScene = t => {
        const tt = Math.max(0, t);
        tl.time(tt);
        if (stage3d) stage3d.seek(tt);
      };
      window.__marks = MARKS;
      document.fonts.ready.then(() => { window.sceneReady = true; });
    }
  }));
};
