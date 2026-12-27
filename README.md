# AdPulse v2.0 — Performance Media Planner & Delivered-ROAS Simulator

An interactive, client-side **Performance Media Planning & Unit Economics Suite** built for Indian D2C brands, Lead-Gen funnels, and performance marketing agencies.

- **Live Web App (GitHub Pages):** https://abhimanyu0012.github.io/adpulse-media-planner/
- **GitHub Repository:** https://github.com/Abhimanyu0012/adpulse-media-planner
- **Author Portfolio:** https://abhimanyu0012.github.io/abhimanyu-portfolio/

---

## Problem Being Solved

Ads Manager dashboards report **Platform ROAS** on placed orders—masking the two largest margin leaks in Indian performance marketing:
1. **COD Return-to-Origin (RTO)** (commonly 25%–45% on COD orders) plus forward and reverse logistics costs.
2. **18% GST on Indian Ad Spend** billed by Meta/Google India.

AdPulse models **True Delivered Break-Even ROAS** before ad spend is committed, projects full-funnel Meta + Google outcomes, and diagnoses creative fatigue.

## Main Features

1. **Overview Dashboard** — Live SVG **Platform ROAS vs. Actual Delivered ROAS** comparison chart and **Monthly Profitability Waterfall** (`Gross Rev → RTO Loss → Delivered Rev → COGS/Ship/PG → All-In Ad Cash → Net Contribution`).
2. **Unit Economics & RTO Modeling** — Models AOV, COGS %, forward shipping, delivered-weighted Prepaid payment gateway fees, COD vs. Prepaid RTO, reverse logistics penalty, 18% GST toggle, and a **10% Prepaid-Shift + IVR Confirmation Lever**.
3. **Media Plan, 3-Scenario Stress Test & Saved Plans** — Allocates monthly spend across Meta TOF, Meta BOF, Google Search, and Google PMax using 6 editable 2026 presets, compares Conservative / Base / Optimized scenarios, and saves plans locally (`localStorage`).
4. **Creative Fatigue Lab** — Evaluates Hook Rate (`3s Plays / Impr`), Hold Rate (`ThruPlays / 3s`), Click-to-LPV match, CTR decay vs. launch week, and 7-day Frequency (`>3.5x` + `-20%` CTR trigger).
5. **Dynamic UTM Validator & Exports** — Generates Meta `{{...}}` and Google ValueTrack `{...}` URLs with live syntax warnings, Markdown brief copy, and `@media print` PDF export.

## Screenshot

![AdPulse v2.0 Overview Dashboard](docs/screenshot.png)

## Technology Stack

- **Frontend:** Vanilla HTML5, CSS3 (Dark Navy + Emerald/Teal SaaS sidebar system with Light/Dark toggle, `Plus Jakarta Sans`, `Inter`, `JetBrains Mono`), Vanilla JS, inline SVG charts.
- **Core Engine:** Pure UMD calculation module (`metrics.js`).
- **Testing:** Built-in Node.js (`>=18`) test runner (`node --test`).

## Architecture

- `metrics.js` — Pure calculation, validation, creative diagnostic, and UTM validation engine.
- `benchmarks.js` — 6 industry benchmark presets (2026 India D2C Beauty, Fashion, Supplements, EdTech, Local Services, and Global USD D2C) + 3 creative samples.
- `app.js` — UI state binding, SVG chart rendering, and `localStorage` Saved Plans CRUD.
- `index.html` & `styles.css` — Responsive sidebar layout and print stylesheet.
- `test/metrics.test.js` — Automated unit test suite.

## Installation & Usage

```bash
git clone https://github.com/Abhimanyu0012/adpulse-media-planner.git
cd adpulse-media-planner

# Serve locally
python -m http.server 8765
```

Open `http://localhost:8765` in your browser, select a 2026 vertical preset from the sidebar, adjust AOV/COGS/RTO and monthly budget, or use **Save Plan** / **Copy Brief** / **Export PDF**.

## Testing

```bash
npm test
```

Runs `node --test test/metrics.test.js` (8/8 tests passing: normal D2C campaign, zero ad spend, zero delivered orders / 100% RTO, high RTO, 100% Prepaid vs. 100% COD, invalid/negative inputs, decimal precision, creative fatigue & UTM validation).

## Calculation Methodology

- **Blended RTO & Delivery Rate:** `blendedRto = codShare * codRto + (1 - codShare) * prepaidRto`; `deliveryRate = 1 - blendedRto`.
- **Delivered Prepaid PG Weighting:** `deliveredPrepaidShare = ((1 - codShare) * (1 - prepaidRto)) / deliveryRate`.
- **Expected CM per Placed Order:** `deliveryRate * (grossMargin - shipping - pgCostPerDelivered) - blendedRto * (shipping + rtoPenalty)`. *(Assumes COGS is recovered on returned RTO inventory.)*
- **Platform vs. Delivered Break-Even ROAS:** `platformBeRoas = aov / (expectedCmPerPlacedOrder / gstMult)`; `deliveredBeRoas = platformBeRoas * deliveryRate` (where `gstMult = 1.18` when 18% GST is enabled).

## Data Storage & Privacy

All inputs and Saved Media Plans (`adpulse_saved_plans_v1`) are stored locally in your browser's `localStorage`. No data is transmitted to external servers.

## Current Limitations

- Vertical presets (`benchmarks.js`) are **2026 published industry medians** (Triple Whale, WordStream/LocaliQ, ClickPost, Shiprocket, GoMarble) — always calibrate against your actual ad account history.
- Assumes returned RTO inventory is resalable (COGS recovered) and excludes fixed agency retainers or warehouse overhead.

## Future Roadmap

- Import live Meta/Google CSVs directly into the Creative Fatigue Lab.
- Optional cloud workspace sync.
