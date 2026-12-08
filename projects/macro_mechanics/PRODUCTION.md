# MacroMechanics — 50-Reel Production Slate (v2)

Voice: `bm_george` · Theme: `noir_gold` · BGM: `bgm_cinematic_dark` · Captions: `karaokeFill`
Pattern per episode: HOOK (3) → MEET (4) → MECH (8) → IMPACT (4) → CTA (3) = 22 beats, ~70-90s.
Audit target: 100/100 — every beat 3D (three preset or React components), ≥40% bespoke,
≥8 builders, ≥6 transitions, terminal/curvechart/physics/step mixed in for variety.

**Sandbox rule (v3.2): all rendering runs INSIDE the InstaBox VM — never in an
agent's own sandbox. `engine/vm_guard.mjs` blocks local production.**

Run the queue (inside the InstaBox VM only):
`node engine/batch_produce.mjs projects/macro_mechanics projects/macro_ep02 … --prune-build`

## Batch 1 — the first 10 flagship episodes — ALL RENDERED (v3.2.0)

Rendered inside the InstaBox VM (batch 10 ok / 0 failed, every run_report
stamped `host: instabox`, QC 0 failures). Videos ship as release assets:
https://github.com/coreselfmastery/frameflow/releases/tag/v3.2.0

| EP | Project | Topic | Duration | Size |
|---|---|---|---|---|
| 01 | `macro_mechanics` | The $9T Machine — the Fed balance sheet | 76s | 71MB |
| 02 | `macro_ep02` | Reverse Repo — the $2.5T overnight parking garage | 75s | 64MB |
| 03 | `macro_ep03` | QT — the $95B drain | 82s | 69MB |
| 04 | `macro_ep04` | IORB — the interest rate that steers everything | 87s | 73MB |
| 05 | `macro_ep05` | September 2019 — the night repo broke | 87s | 71MB |
| 06 | `macro_ep06` | The yield curve — reading the fear | 87s | 73MB |
| 07 | `macro_ep07` | The basis trade — the leveraged monster | 88s | 71MB |
| 08 | `macro_ep08` | VaR shock — when volatility becomes the trade | 93s | 81MB |
| 09 | `macro_ep09` | LTCM — the margin spiral | 91s | 76MB |
| 10 | `macro_ep10` | COVID March 2020 — the dash for cash | 84s | 74MB |

Each: 100% 3D coverage · 16-17 distinct builders · 20 distinct transitions ·
4 bespoke custom-code scenes + 5-6 declarative component stages per episode ·
Kokoro `bm_george` VO · 65-SFX + BGM soundtrack · 1080x1920.

## Series A — Fed plumbing (the core franchise, rest of slate)
11. EP11 — How ON RRP Went From Zero to $2.55T (folded into EP02 narrative)
12. EP12 — The Fed's Corridor vs Floor System (folded into EP04 narrative)
13. EP13 — Discount Window: The Stigma Machine
14. EP14 — Standing Repo Facility: The New Safety Valve
15. EP15 — Reserves Scarcity: The 2019 Dry Run (folded into EP05 narrative)

## Series B — Market mechanics
16. Swap Spreads: The Quiet Stress Gauge
17. Money Market Funds: The $6T Cash Cannon
18. Treasury Auctions: How the Paper Actually Moves
19. Primary Dealers: The Mandatory Middlemen
20. Failures to Deliver: When Paper Goes Missing
21. The Collateral Chain: Rehypothecation 101

## Series C — Global dollar flows
22. Eurodollars: The Offshore Dollar Empire
23. FX Swap Lines: The Central Bank Backdoor
24. Japan's Carry Trade and the Yen Factor
25. Petrodollar: Myths vs Actual Flows
26. How China Recycles Its Surplus
27. SWIFT: The Plumbing of Payments
28. Stablecoins as Shadow Money Funds

## Series D — Risk & crisis mechanics (rest of slate)
29. Margin Spiral mechanics (LTCM was EP09)
30. Repo 105: The Balance Sheet Disguise
31. Shadow Banking: The System Banks Can't See
32. Liquidity Coverage Ratio: Post-2008 Armor
33. The SLR Exemption That Supercharged Treasuries
34. Bank Runs in the App Era (SVB timeline)
35. Deposit Flight: The Speed of Modern Runs

## Series E — Macro arithmetic
36. The Debt Ceiling Drama, Mechanically
37. How Deficits Really Get Financed
38. Taylor Rule: The Fed's Decision Arithmetic
39. How Rate Cuts Transmit (18-Month Lag)
40. Real Yields: The Price of Capital
41. Gold vs Real Rates: The Ancient Inverse
42. Housing Rates: The Transmission Endpoint
43. The One Dashboard: Reserves, RRP, Balance Sheet (recap)

Numbers double-checked per episode at scripting time from public central-bank
documentation; approximations marked "≈" or "roughly" in copy and captions.
