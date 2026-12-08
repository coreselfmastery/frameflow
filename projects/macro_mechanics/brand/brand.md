# MacroMechanics — Brand Identity v1.0

**Positioning:** The mechanics behind the money. Institutional-grade macro-finance
explainers for people who trade: Fed plumbing, liquidity mechanics, balance-sheet
arithmetic — no hot takes, no noise.

**Voice / narration:** bm_george (local Kokoro TTS) — deep, measured, Bloomberg-documentary
authority. Copy style: short declarative lines, numbers spoken in full, one idea per beat.

## Logo — the MM market pulse

The mark is a double "M" drawn as a single market-pulse polyline (two M's sharing
one stroke — money and mechanics are one shape), inside a hexagonal engine frame:

- Gold pulse line = price / liquidity (the market)
- Ghosted blue echo = the mechanical layer beneath (the plumbing)
- Hexagon = the machine housing — the system the Fed actually operates
- Data nodes on the peaks = the three numbers worth tracking

Files (in `brand/`):
- `logo.svg` / `logo.png` (960px) — primary square mark
- `avatar.png` (512px) — profile avatar (mark only, tight crop)
- `wordmark.svg` / `wordmark.png` (1280×360) — horizontal lockup
- `banner.svg` / `banner.png` (1920×480) — channel header

## Palette (Noir Gold — matches video theme `noir_gold`)

| Token | Hex | Use |
|---|---|---|
| Obsidian | `#05080F` | Backgrounds |
| Panel | `#0D1728` | Cards, panels |
| Gold | `#F0C24B` | Primary accent — data, key numbers |
| Gold light | `#F8DF8E` | Highlights, nodes, hover states |
| Gold dark | `#B8892D` | Gradients, borders |
| Signal blue | `#38BDF8` | Secondary — mechanical layer, taglines |
| Danger red | `#FF4B55` | Risk warnings, QT era, drawdowns |
| Muted | `#8C93A8` | Captions meta, footnotes |

## Typography

- **Display / numerals:** Anton (impact headlines, big stats)
- **UI / meta / taglines:** JetBrains Mono (tickers, kickers, labels)
- **Body:** Inter (descriptions, subs)

Rules: headlines ALL CAPS, letter-spacing generous (0.02–0.06em); kickers in mono
blue or gold; numbers always Anton gold; never more than one idea per screen.

## Video brand system (engine bindings)

```json
"channel": {
  "name": "@MacroMechanics",
  "themePreset": "noir_gold",
  "captionStyle": "karaokeFill",
  "bgmStyle": "bgm_cinematic_dark",
  "voice": "bm_george"
}
```

Watermark: MACROMECHANICS (engine bottom bar, auto). Endcards: `outro_card` /
custom endcard with "NEW BRIEF EVERY TUESDAY". Every episode ends with the
three-number recap (`stat_barrage`) and the follow CTA (`reelcta`).

## Episode cadence

New brief every Tuesday. Three series formats:
1. **Mechanics of ___** (core explainer, ~70s, this format)
2. **Balance Sheet Watch** (weekly data pulse, ~45s)
3. **The $N Machine** (single-number deep dive, ~60s)
