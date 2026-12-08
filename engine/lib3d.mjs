// engine/lib3d.mjs — 3D stage factory for the React runtime (rt_react_3d.mjs).
// Wires the legacy `scene3d` vocabulary (rt3d.js presets + old style names) onto the
// v2 Scene Component Library, so every historical storyboard keeps rendering while
// new beats use `components` + `camera` directly.
//
//   import { create3DStage } from './lib3d.mjs';
//   const stage = create3DStage(document.getElementById('stage3d'), spec);
//   stage.seek(t);  // pure function of t — frame-deterministic
//
// spec.scene3d may be:
//   - a legacy style string  ('vortex_tunnel', 'coin_tower', ...)
//   - a rt3d preset string  ('tunnel', 'globe', ...)
//   - an object { preset|style, accent, accent2, speed, ... }
import * as THREE from 'three';
import { buildComponentStage } from './scene_components.mjs';

const LEGACY_MAP = {
  // old scene3d style names (defaultScene3D + themes vocabulary)
  vortex_tunnel: { components: [{ name: 'depth_tunnel', params: { rings: 12, speed: 2.6 } }] },
  coin_tower: { components: [{ name: 'coin_cascade', params: { count: 90 } }, { name: 'dark_grid_stage', params: {} }] },
  compound_curve_3d: { components: [{ name: 'neon_data_chart', params: {} }, { name: 'particle_storm', params: { count: 260 } }] },
  bar_race_3d: { components: [{ name: 'neon_data_chart', params: {} }] },
  credit_card_3d: { components: [{ name: 'spotlight_cone', params: {} }, { name: 'floating_shards', params: { count: 9 } }] },
  vault_3d: { components: [{ name: 'dark_grid_stage', params: {} }, { name: 'spotlight_cone', params: {} }] },
  phone_3d: { components: [{ name: 'spotlight_cone', params: {} }, { name: 'holo_panels', params: { panels: 3 } }] },
  portfolio_globe: { components: [{ name: 'globe_zoom', params: { arcs: 3 } }] },

  // rt3d.js preset names -> closest component stacks
  tunnel: { components: [{ name: 'depth_tunnel', params: { rings: 14, speed: 2.2 } }] },
  wormhole: { components: [{ name: 'depth_tunnel', params: { rings: 16, speed: 3.0 } }] },
  cubes: { components: [{ name: 'dark_grid_stage', params: {} }, { name: 'floating_shards', params: { count: 14, stretch: 0.6 } }] },
  ring: { components: [{ name: 'orbit_rings', params: { rings: 3 } }] },
  orbitals: { components: [{ name: 'orbit_rings', params: { rings: 4 } }] },
  helix: { components: [{ name: 'orbit_rings', params: { rings: 5 } }, { name: 'particle_storm', params: { count: 180 } }] },
  swarm: { components: [{ name: 'particle_storm', params: { count: 460, spread: 9 } }] },
  gpu_grid: { components: [{ name: 'dark_grid_stage', params: {} }, { name: 'neon_data_chart', params: {} }] },
  datastream: { components: [{ name: 'holo_panels', params: { panels: 4 } }] },
  core: { components: [{ name: 'dark_grid_stage', params: {} }, { name: 'orbit_rings', params: { rings: 2 } }] },
  city: { components: [{ name: 'dark_grid_stage', params: {} }, { name: 'particle_storm', params: { count: 220, spin: 0.2 } }] },
  globe: { components: [{ name: 'globe_zoom', params: { arcs: 2 } }] },
  particles_text: { components: [{ name: 'holo_panels', params: { panels: 2 } }, { name: 'particle_storm', params: { count: 320 } }] },
  terrain: { components: [{ name: 'dark_grid_stage', params: { gridSize: 30 } }] },
  circuit: { components: [{ name: 'holo_panels', params: { panels: 5 } }] },
};

export function create3DStage(container, spec) {
  if (!container) return null;
  const s3d = spec.scene3d || {};
  const name = typeof s3d === 'string' ? s3d : (s3d.preset || s3d.style || '');
  const mapped = LEGACY_MAP[name] || { components: [{ name: 'depth_tunnel', params: {} }] };
  const merged = {
    ...spec,
    ...s3d,                                  // accent / accent2 / speed flow through as theme hints
    components: mapped.components,
    camera: spec.camera || { move: 'dolly_in', distance: [6.4, 4.6] },
    env: spec.env || { grid: true, particles: true },
  };
  try {
    return buildComponentStage(container, merged);
  } catch (e) {
    window.__gl3dStatus = { ok: false, error: 'create3DStage failed: ' + ((e && e.message) || e) };
    console.warn('create3DStage failed:', e);
    return null;
  }
}

export { THREE };
