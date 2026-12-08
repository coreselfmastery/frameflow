# OpenPencil Workflow — local design, zero internet, zero cost

OpenPencil (github.com/open-pencil/open-pencil) is a local-first design editor
that reads and writes real `.fig` files. Its CLI runs with **no app open, no
internet, no API keys, no rate limits, no cost**. This is the design layer of
the studio: the missing layer between "hand-coded visuals" and "designed
visuals".

Install once:
```bash
npm install -g @open-pencil/cli     # or: bun add -g @open-pencil/cli
openpencil --help                   # 24 commands available offline
```

---

## The 4-step design flow (per video)

### Step 1 — Drop any `.fig` into the workspace
Any Figma-designed file works: your own designs, team handoffs, Community
files, or a `.pen`/`.sketch`. Suggested locations:
```
~/assets/designs/hero.fig        # one-off scene designs
~/assets/designs/brand.fig       # channel brand (tokens live here)
```

### Step 2 — Inspect it locally
```bash
python3 openpencil/openpencil_bridge.py tree  ~/assets/designs/hero.fig
python3 openpencil/openpencil_bridge.py frames ~/assets/designs/hero.fig
```
Frames = scene candidates. Name your frames semantically in the design
(`hook`, `chart-beat`, `payoff`) and the storyboard can reference them by
name via `design_frame`.

### Step 3 — Turn the design into the video's look (2 ways)

**A. Tokens → theme (colors/fonts auto-adopt):**
```bash
python3 openpencil/openpencil_bridge.py design2theme ~/assets/designs/brand.fig
```
Writes `themes/from_design.json`. Set storyboard `meta.theme = "from_design"`
and every scene inherits the design's colors. No color guessing ever again.

**B. Frames → animated scene assets:**
```bash
python3 openpencil/openpencil_bridge.py export ~/assets/designs/hero.fig
# SVGs land in assets/exports/
```
Then animate them (this is the magic):
```js
import { svg2scene } from 'openpencil/svg2scene.js';
const scene = await svg2scene(container, 'assets/exports/hero.svg');
scene.float(['glow', 'cards']);            // every named group = a live layer
scene.parallax(['far', 'mid', 'near']);
await scene.drawOn(['icon-outline']);      // strokes draw themselves
```
Each named group in the design becomes an independently animatable DOM
layer — the design stops being a flat picture and becomes a stage.

### Step 4 — Batch-transform when needed
```bash
python3 openpencil/openpencil_bridge.py eval design.fig recolor.js
```
`recolor.js` uses the standard Figma Plugin API (`figma.currentPage...`),
so any snippet you already know works:
```js
// recolor.js — swap accent color across the whole document
const OLD = '#4f8cff', NEW = '#ff4f8c';
for (const node of figma.currentPage.children) {
  node.findAll?.().forEach(n => {
    (n.fills || []).forEach(f => {
      if (f.type === 'SOLID' && f.color && hex(f) === OLD) f.color = hex2rgb(NEW);
    });
  });
}
```

---

## Extra local superpowers (all offline, all free)

| Command | Use in the pipeline |
|---|---|
| `openpencil lint` | design QA: naming, contrast, stray layers — run before export |
| `openpencil analyze` | colors/typography/spacing stats — feeds design2theme |
| `openpencil query` | XPath layer search — "find every chart layer" |
| `openpencil convert` | `.sketch`/`.pen` → `.fig` — normalize any source |
| `openpencil import` | import HTML/CSS pages as editable layers — steal layout structure from any site, legally, locally |
| `openpencil export --format jsx` | design → React/HTML+Tailwind — for channel sites |

## Agent rules (already enforced in AGENTS.md §6)

1. **Design-first**: if a `.fig` exists in the workspace, the agent uses it
   before hand-coding any visual. Hand-rebuilding what the design already
   contains is a failure state.
2. **No .fig? Then design tokens still win**: the agent creates a theme from
   `themes/themes.json` (or generates one) — never ad-hoc colors per scene.
3. **The agent can also CREATE designs**: OpenPencil's own AI agent runs
   locally on your keys or offline models, and `openpencil eval` can build
   layers programmatically — so "no design file" is never an excuse for flat
   visuals.
