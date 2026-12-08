// recolor.js — example for: python3 openpencil_bridge.py eval design.fig recolor.js
// Runs via OpenPencil eval with the standard Figma Plugin API — fully local.
// Rebuild the accent color of the whole document to match the video theme.
const OLD_ACCENT = { r: 79 / 255, g: 140 / 255, b: 255 / 255 };  // #4f8cff
const NEW_ACCENT = { r: 255 / 255, g: 79 / 255, b: 140 / 255 };  // #ff4f8c

function match(c) {
  return c && Math.abs(c.r - OLD_ACCENT.r) < 0.01 &&
         Math.abs(c.g - OLD_ACCENT.g) < 0.01 &&
         Math.abs(c.b - OLD_ACCENT.b) < 0.01;
}

let changed = 0;
for (const page of figma.root.children) {          // all pages
  for (const node of page.findAll()) {             // every layer
    if (!("fills" in node)) continue;
    const fills = node.fills;
    fills.forEach(f => {
      if (f.type === "SOLID" && match(f.color)) {
        f.color = NEW_ACCENT;
        changed++;
      }
    });
    node.fills = fills;                            // write back
  }
}
console.log(`recolor: ${changed} fills updated to the new accent`);
