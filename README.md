# AdPulse — Performance Media Planner, Unit Economics & Creative Diagnostic Suite

An interactive, client-side **Performance Marketing & Media Planning Workbench** built for Indian D2C brands, Lead-Gen funnels, and Performance Marketing agencies.

## Why This Exists
Standard Ads Manager dashboards report **Platform ROAS** on placed orders — which hides the two biggest margin leaks in Indian performance marketing:
1. **COD Return-to-Origin (RTO)** (typically 25%–45% on COD orders) + reverse logistics fees.
2. **18% GST on Indian Ad Spend** billed by Meta/Google India.

AdPulse models **True Delivered Break-Even ROAS**, simulates full-funnel Meta + Google media plans using **2026 researched benchmarks**, and diagnoses **Andromeda-era Creative Fatigue** (Hook Rate, Hold Rate, Click-to-LPV leak, 7-day frequency decay).

## Core Modules
1. **Unit Economics & True Delivered ROAS:** Models AOV, COGS, shipping, payment gateway fees, COD vs. Prepaid RTO, 18% GST, Max Allowable CPA, and a live "Prepaid Shift + WhatsApp IVR" profitability lever.
2. **Full-Funnel Media Plan & Channel Allocator:** Allocates budget across Meta Prospecting (TOF), Meta Retargeting (MOF/BOF), Google Search, and Google Shopping/PMax with a 3-scenario stress test (Conservative / Base / Optimized).
3. **Creative Fatigue & Ad Diagnostic Lab:** Evaluates Hook Rate (`3s / Impr`), Hold Rate (`ThruPlay / 3s`), Outbound CTR decay, Click-to-LPV match, and 7-day Frequency with actionable playbooks.
4. **Dynamic UTM Builder & Benchmark Sources:** Generates Meta `{{...}}` and Google ValueTrack `{...}` tracking URLs, Markdown Brief copy, and clean PDF export (`window.print()`).

## Deploy
Zero build step — pure HTML, CSS, and Vanilla JS. Push to GitHub Pages or open `index.html` via any local server.
