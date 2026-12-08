# FrameFlow v2 — Creative Recipe Cards

Copy-pasteable motion-design patterns for agent-directed scenes. Remix, don't invent from
zero. The runnable building blocks live in `engine/scene_components.mjs` (component library
+ camera rigs); these cards show how to bend them for specific shots.

Quick index:
| card | what you get |
| --- | --- |
| `camera_moves.md` | 3D camera fly-throughs, orbit math, dolly-zoom dread |
| `shader_glow.md` | glowing gradient/shader backdrops (no WebGL shader needed) |
| `gsap_springs.md` | spring physics curves, chained pops, impact settles |
| `kinetic_type.md` | word-level kinetic typography patterns |
| `custom_scene_examples.md` | 3 complete custom beats (hook / mechanism / stat) |

Rules of the kitchen:
- All motion through GSAP's paused timeline or seek-based updaters — never wall-clock.
- Stack 2-3 components per scene; vary camera moves between beats.
- Put key reveals at 0.1-0.5s inside a ~2.5s beat; end frames must still show motion.
