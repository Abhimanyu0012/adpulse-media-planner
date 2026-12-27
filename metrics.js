(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.AdPulseMetrics = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function toNum(val, fallback = 0) {
    if (val === "" || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function validateUnitInputs(raw) {
    const errors = [];
    const aov = toNum(raw.aov, NaN);
    const cogsPct = toNum(raw.cogsPct, 0);
    const shipping = toNum(raw.shipping, 0);
    const pgPct = toNum(raw.pgPct, 0);
    const codShare = toNum(raw.codShare, 0);
    const codRto = toNum(raw.codRto, 0);
    const prepaidRto = toNum(raw.prepaidRto, 0);
    const rtoPenalty = toNum(raw.rtoPenalty, 0);
    const leadToSale = toNum(raw.leadToSale, 100);
    const targetMargin = toNum(raw.targetMargin, 0);

    if (!Number.isFinite(aov) || aov <= 0) errors.push("AOV / Deal Value must be greater than 0.");
    if (cogsPct < 0 || cogsPct > 100) errors.push("COGS % must be between 0 and 100.");
    if (shipping < 0) errors.push("Forward shipping cost cannot be negative.");
    if (pgPct < 0 || pgPct > 25) errors.push("Payment gateway fee % must be between 0 and 25.");
    if (codShare < 0 || codShare > 100) errors.push("COD share % must be between 0 and 100.");
    if (codRto < 0 || codRto > 100) errors.push("COD RTO % must be between 0 and 100.");
    if (prepaidRto < 0 || prepaidRto > 100) errors.push("Prepaid RTO % must be between 0 and 100.");
    if (rtoPenalty < 0) errors.push("Reverse logistics penalty cannot be negative.");
    if (leadToSale < 0 || leadToSale > 100) errors.push("Lead-to-sale % must be between 0 and 100.");
    if (targetMargin < 0 || targetMargin >= 100) errors.push("Target net profit margin % must be between 0 and 99.");

    return errors;
  }

  function calcUnitEconomics(raw = {}) {
    const mode = raw.mode === "leadgen" ? "leadgen" : "d2c";
    const errors = validateUnitInputs(raw);

    const aov = Math.max(0, toNum(raw.aov, 0));
    const cogsPct = Math.min(1, Math.max(0, toNum(raw.cogsPct, 0) / 100));
    const shipping = mode === "d2c" ? Math.max(0, toNum(raw.shipping, 0)) : 0;
    const pgPct = Math.max(0, toNum(raw.pgPct, 0) / 100);
    const codShare = mode === "d2c" ? Math.min(1, Math.max(0, toNum(raw.codShare, 0) / 100)) : 0;
    const codRto = mode === "d2c" ? Math.min(1, Math.max(0, toNum(raw.codRto, 0) / 100)) : 0;
    const prepaidRto = mode === "d2c" ? Math.min(1, Math.max(0, toNum(raw.prepaidRto, 0) / 100)) : 0;
    const rtoPenalty = mode === "d2c" ? Math.max(0, toNum(raw.rtoPenalty, 0)) : 0;
    const leadToSale = mode === "leadgen" ? Math.min(1, Math.max(0, toNum(raw.leadToSale, 0) / 100)) : 1;
    const targetMargin = Math.min(0.99, Math.max(0, toNum(raw.targetMargin, 0) / 100));
    const gstMult = raw.gstEnabled ? 1.18 : 1.0;

    const cogs = aov * cogsPct;
    const grossMargin = aov - cogs;

    const blendedRto = mode === "d2c" ? (codShare * codRto + (1 - codShare) * prepaidRto) : 0;
    const deliveryRate = mode === "d2c" ? Math.max(0, 1 - blendedRto) : 1;

    // Exact share of *delivered* orders that are Prepaid (since Prepaid RTO < COD RTO)
    const deliveredPrepaidShare = mode === "d2c"
      ? (deliveryRate > 0 ? ((1 - codShare) * (1 - prepaidRto)) / deliveryRate : 0)
      : 1;

    const pgCostPerDelivered = aov * deliveredPrepaidShare * pgPct;
    const cmPerDelivered = grossMargin - shipping - pgCostPerDelivered;
    const rtoLossPerRtoOrder = shipping + rtoPenalty;

    const expectedCmPerPlacedOrder = mode === "d2c"
      ? (deliveryRate * cmPerDelivered - blendedRto * rtoLossPerRtoOrder)
      : (leadToSale * (grossMargin - aov * pgPct));

    // Platform Ad Spend ceiling before 18% GST
    const effectiveCmForAdCash = expectedCmPerPlacedOrder / gstMult;

    // Platform Break-Even ROAS = Gross Placed Revenue / Break-Even Ad Cash
    const platformBeRoas = (aov > 0 && effectiveCmForAdCash > 0)
      ? aov / effectiveCmForAdCash
      : Infinity;

    // Delivered Break-Even ROAS = Delivered Revenue / Break-Even Ad Cash = platformBeRoas * deliveryRate
    const deliveredBeRoas = (mode === "d2c")
      ? (deliveryRate > 0 && isFinite(platformBeRoas) ? platformBeRoas * deliveryRate : Infinity)
      : (leadToSale > 0 && isFinite(platformBeRoas) ? platformBeRoas * leadToSale : Infinity);

    // Target Delivered ROAS for desired net profit margin (% of delivered/closed revenue)
    const profitDesiredPerDelivered = aov * targetMargin;
    const realizedRate = mode === "d2c" ? deliveryRate : leadToSale;
    const effectiveCmAfterProfit = (expectedCmPerPlacedOrder - realizedRate * profitDesiredPerDelivered) / gstMult;

    const targetRoas = (aov > 0 && realizedRate > 0 && effectiveCmAfterProfit > 0)
      ? (aov * realizedRate) / effectiveCmAfterProfit
      : Infinity;

    const maxCpa = Math.max(0, effectiveCmForAdCash);

    return {
      mode,
      errors,
      aov,
      cogs,
      cogsPct,
      grossMargin,
      shipping,
      pgPct,
      pgCostPerDelivered,
      codShare,
      codRto,
      prepaidRto,
      blendedRto,
      deliveryRate,
      rtoLossPerRtoOrder,
      cmPerDelivered,
      expectedCmPerPlacedOrder,
      effectiveCmForAdCash,
      platformBeRoas,
      deliveredBeRoas,
      targetRoas,
      targetMargin,
      maxCpa,
      gstMult,
      leadToSale
    };
  }

  function simulateFunnel(ue, plan = {}, opts = {}) {
    const budget = Math.max(0, toNum(plan.budget, 0));
    const cvrMult = opts.cvrMult || 1;
    const costMult = opts.costMult || 1;
    const ctrMult = opts.ctrMult || 1;
    const rtoDelta = opts.rtoDelta || 0;

    const splits = plan.splits || { metaTof: 50, metaBof: 20, gSearch: 15, gPmax: 15 };
    const s1 = Math.max(0, toNum(splits.metaTof, 0));
    const s2 = Math.max(0, toNum(splits.metaBof, 0));
    const s3 = Math.max(0, toNum(splits.gSearch, 0));
    const s4 = Math.max(0, toNum(splits.gPmax, 0));
    const rawSum = s1 + s2 + s3 + s4;
    const normSum = rawSum > 0 ? rawSum : 1;

    const ch = plan.channels || {};
    const calcCpm = (b, cfg = {}) => {
      const cpm = toNum(cfg.cpm, 0) * costMult;
      const ctr = (Math.max(0, toNum(cfg.ctr, 0)) / 100) * ctrMult;
      const cvr = (Math.max(0, toNum(cfg.cvr, 0)) / 100) * cvrMult;
      if (b <= 0 || cpm <= 0) return { impr: 0, clicks: 0, lpv: 0, conv: 0 };
      const impr = (b / cpm) * 1000;
      const clicks = impr * ctr;
      const lpv = clicks * 0.82;
      const conv = lpv * cvr;
      return { impr, clicks, lpv, conv };
    };

    const calcCpc = (b, cfg = {}) => {
      const cpc = toNum(cfg.cpc, 0) * costMult;
      const ctr = (Math.max(0, toNum(cfg.ctr, 0)) / 100) * ctrMult;
      const cvr = (Math.max(0, toNum(cfg.cvr, 0)) / 100) * cvrMult;
      if (b <= 0 || cpc <= 0) return { impr: 0, clicks: 0, lpv: 0, conv: 0 };
      const clicks = b / cpc;
      const impr = ctr > 0 ? clicks / ctr : 0;
      const lpv = clicks * 0.90;
      const conv = lpv * cvr;
      return { impr, clicks, lpv, conv };
    };

    const r1 = calcCpm(budget * (s1 / normSum), ch.metaTof);
    const r2 = calcCpm(budget * (s2 / normSum), ch.metaBof);
    const r3 = calcCpc(budget * (s3 / normSum), ch.gSearch);
    const r4 = calcCpc(budget * (s4 / normSum), ch.gPmax);

    const impr = r1.impr + r2.impr + r3.impr + r4.impr;
    const clicks = r1.clicks + r2.clicks + r3.clicks + r4.clicks;
    const lpv = r1.lpv + r2.lpv + r3.lpv + r4.lpv;
    const rawConv = r1.conv + r2.conv + r3.conv + r4.conv;

    const adjDeliveryRate = ue.mode === "d2c"
      ? (ue.deliveryRate === 0 ? 0 : Math.min(0.99, Math.max(0, ue.deliveryRate + rtoDelta)))
      : ue.leadToSale;

    const finalDeals = rawConv * adjDeliveryRate;
    const rtoOrders = ue.mode === "d2c" ? Math.max(0, rawConv - finalDeals) : 0;

    const grossRevenue = rawConv * ue.aov;
    const deliveredRevenue = finalDeals * ue.aov;
    const rtoRevenueLost = Math.max(0, grossRevenue - deliveredRevenue);

    const cogsTotal = finalDeals * ue.cogs;
    const shippingTotal = ue.mode === "d2c" ? (rawConv * ue.shipping + rtoOrders * toNum(ue.rtoLossPerRtoOrder - ue.shipping, 0)) : 0;
    const pgTotal = finalDeals * ue.pgCostPerDelivered;

    const totalAdCash = budget * ue.gstMult;
    const totalCmBeforeAds = deliveredRevenue - cogsTotal - shippingTotal - pgTotal;
    const netProfit = totalCmBeforeAds - totalAdCash;

    const platformRoas = totalAdCash > 0 ? grossRevenue / totalAdCash : 0;
    const deliveredRoas = totalAdCash > 0 ? deliveredRevenue / totalAdCash : 0;
    const blendedCpa = rawConv > 0 ? budget / rawConv : 0;

    return {
      budget,
      rawSplitSum: rawSum,
      totalAdCash,
      impr,
      clicks,
      lpv,
      rawConv,
      finalDeals,
      rtoOrders,
      grossRevenue,
      deliveredRevenue,
      rtoRevenueLost,
      cogsTotal,
      shippingTotal,
      pgTotal,
      totalCmBeforeAds,
      netProfit,
      platformRoas,
      deliveredRoas,
      blendedCpa
    };
  }

  function diagnoseCreative(raw = {}) {
    const spend = Math.max(0, toNum(raw.spend, 0));
    const impr = Math.max(0, toNum(raw.impr, 0));
    const s3 = Math.max(0, toNum(raw.s3, 0));
    const thru = Math.max(0, toNum(raw.thru, 0));
    const clicks = Math.max(0, toNum(raw.clicks, 0));
    const lpv = Math.max(0, toNum(raw.lpv, 0));
    const conv = Math.max(0, toNum(raw.conv, 0));
    const freq = Math.max(0, toNum(raw.freq, 0));
    const baseCtr = Math.max(0, toNum(raw.baseCtr, 0));

    const hookRate = impr > 0 ? (s3 / impr) * 100 : 0;
    const holdRate = s3 > 0 ? (thru / s3) * 100 : 0;
    const ctr = impr > 0 ? (clicks / impr) * 100 : 0;
    const lpvRate = clicks > 0 ? (lpv / clicks) * 100 : 0;
    const cvr = lpv > 0 ? (conv / lpv) * 100 : 0;
    const cpa = conv > 0 ? spend / conv : 0;
    const ctrDecay = baseCtr > 0 ? ((baseCtr - ctr) / baseCtr) * 100 : 0;

    const issues = [];
    if (impr === 0) {
      issues.push({ sev: "sev-warn", title: "No Impression Data", body: "Enter non-zero impressions to compute Hook Rate, CTR, and fatigue signals." });
    } else {
      if (hookRate < 20) {
        issues.push({
          sev: "sev-critical",
          title: "Weak Thumbstop / Hook Rate (< 20%)",
          body: "Viewers scroll past in the first 3 seconds. Keep the body/offer, and test 3 new visual or text-overlay openers."
        });
      }
      if (holdRate < 15) {
        issues.push({
          sev: "sev-warn",
          title: "Mid-Video Retention Drop (Hold Rate < 15%)",
          body: "The opener grabs attention, but the middle loses interest. Tighten pacing (1.5–2s cuts) and move proof earlier."
        });
      }
      if (clicks > 0 && lpvRate < 70) {
        issues.push({
          sev: "sev-critical",
          title: "Severe Click-to-LPV Leak (< 70%)",
          body: "Users click but bounce before page load. Audit mobile LCP (< 2.5s), Pixel firing, and heavy hero elements."
        });
      }
      if (freq >= 3.5 && ctrDecay >= 20) {
        issues.push({
          sev: "sev-critical",
          title: "Confirmed Creative Fatigue (Freq >= 3.5x & CTR -20%+)",
          body: "Audience saturation is eroding efficiency. Duplicate the winning concept with a fresh 3-second hook or creator angle."
        });
      }
      if (issues.length === 0) {
        issues.push({
          sev: "sev-ok",
          title: "Creative Health: Stable / Ready to Scale",
          body: "Hook, Hold, LPV match, and Frequency are within healthy 2026 tolerances. Scale 15–20% every 48–72h with fresh hook variants queued."
        });
      }
    }

    return { hookRate, holdRate, ctr, lpvRate, cvr, cpa, ctrDecay, issues };
  }

  function validateUtm(raw = {}) {
    const warnings = [];
    const base = (raw.url || "").trim();
    if (!base) {
      warnings.push("Landing Page URL is required.");
      return { fullUrl: "", warnings };
    }
    if (!/^https?:\/\//i.test(base)) {
      warnings.push("URL should start with https:// or http://.");
    }
    if (/\s/.test(base)) {
      warnings.push("Landing Page URL contains spaces.");
    }

    const fields = [
      ["utm_source", raw.source],
      ["utm_medium", raw.medium],
      ["utm_campaign", raw.campaign],
      ["utm_content", raw.content],
      ["utm_term", raw.term]
    ];

    if (!(raw.source || "").trim() || !(raw.medium || "").trim()) {
      warnings.push("utm_source and utm_medium are required for clean GA4 channel attribution.");
    }

    fields.forEach(([k, v]) => {
      const val = (v || "").trim();
      if (!val) return;
      const strippedDynamic = val.replace(/\{\{[^}]+\}\}|\{[^}]+\}/g, "");
      if (/\s/.test(strippedDynamic)) {
        warnings.push(`${k} contains spaces — use underscores (_) or hyphens (-).`);
      }
      if (/[A-Z]/.test(strippedDynamic)) {
        warnings.push(`${k} contains uppercase letters — lowercase keeps GA4 reports unified.`);
      }
    });

    const sep = base.includes("?") ? "&" : "?";
    const qs = fields
      .filter(([, v]) => v && v.trim() !== "")
      .map(([k, v]) => `${k}=${v.trim()}`)
      .join("&");

    return { fullUrl: qs ? `${base}${sep}${qs}` : base, warnings };
  }

  return {
    validateUnitInputs,
    calcUnitEconomics,
    simulateFunnel,
    diagnoseCreative,
    validateUtm
  };
});
