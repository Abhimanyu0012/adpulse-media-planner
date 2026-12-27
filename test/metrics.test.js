const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../metrics.js");

test("Normal D2C campaign: Delivered BE ROAS equals Platform BE ROAS * deliveryRate", () => {
  // Hand-verified scenario:
  // AOV=1000, COGS=30% (300), Shipping=80, PG=2%, COD=50%, COD_RTO=30%, Prepaid_RTO=10%, RTO_Penalty=80, GST=18%
  // blendedRto = 0.5*0.3 + 0.5*0.1 = 0.20 => deliveryRate = 0.80
  // deliveredPrepaidShare = (0.5 * 0.9) / 0.8 = 0.5625
  // pgCostPerDelivered = 1000 * 0.5625 * 0.02 = 11.25
  // cmPerDelivered = 700 - 80 - 11.25 = 608.75
  // rtoLoss = 80 + 80 = 160
  // expectedCmPerPlacedOrder = 0.8 * 608.75 - 0.2 * 160 = 487 - 32 = 455
  // effectiveCmForAdCash = 455 / 1.18 = 385.59322...
  // platformBeRoas = 1000 / 385.59322 = 2.59340659...
  // deliveredBeRoas = 2.59340659 * 0.80 = 2.074725...
  const ue = M.calcUnitEconomics({
    mode: "d2c",
    aov: 1000,
    cogsPct: 30,
    shipping: 80,
    pgPct: 2,
    codShare: 50,
    codRto: 30,
    prepaidRto: 10,
    rtoPenalty: 80,
    targetMargin: 0,
    gstEnabled: true
  });

  assert.equal(ue.errors.length, 0);
  assert.ok(Math.abs(ue.blendedRto - 0.20) < 1e-6);
  assert.ok(Math.abs(ue.deliveryRate - 0.80) < 1e-6);
  assert.ok(Math.abs(ue.expectedCmPerPlacedOrder - 455) < 1e-6);
  assert.ok(Math.abs(ue.platformBeRoas - 2.59340659) < 1e-4);
  assert.ok(Math.abs(ue.deliveredBeRoas - 2.07472527) < 1e-4);
  assert.ok(ue.deliveredBeRoas < ue.platformBeRoas);
  assert.ok(Math.abs(ue.targetRoas - ue.deliveredBeRoas) < 1e-4);
});

test("Zero advertising spend returns zero funnel metrics without NaN", () => {
  const ue = M.calcUnitEconomics({ mode: "d2c", aov: 899, cogsPct: 28, shipping: 85, pgPct: 2, codShare: 48, codRto: 30, prepaidRto: 8, rtoPenalty: 95, gstEnabled: true });
  const sim = M.simulateFunnel(ue, {
    budget: 0,
    channels: { metaTof: { cpm: 145, ctr: 2.4, cvr: 2.1 }, metaBof: { cpm: 175, ctr: 3.1, cvr: 4.5 }, gSearch: { cpc: 16, ctr: 6.5, cvr: 3.8 }, gPmax: { cpc: 12, ctr: 1.9, cvr: 2.7 } }
  });

  assert.equal(sim.impr, 0);
  assert.equal(sim.clicks, 0);
  assert.equal(sim.rawConv, 0);
  assert.equal(sim.deliveredRevenue, 0);
  assert.equal(sim.deliveredRoas, 0);
  assert.equal(sim.netProfit, 0);
  assert.equal(sim.blendedCpa, 0);
});

test("Zero delivered orders (100% COD + 100% RTO) returns 0 revenue and Infinity break-even ROAS", () => {
  const ue = M.calcUnitEconomics({
    mode: "d2c",
    aov: 1000,
    cogsPct: 30,
    shipping: 80,
    pgPct: 2,
    codShare: 100,
    codRto: 100,
    prepaidRto: 0,
    rtoPenalty: 80,
    gstEnabled: true
  });

  assert.equal(ue.deliveryRate, 0);
  assert.equal(ue.deliveredBeRoas, Infinity);
  assert.equal(ue.maxCpa, 0);

  const sim = M.simulateFunnel(ue, {
    budget: 10000,
    splits: { metaTof: 100, metaBof: 0, gSearch: 0, gPmax: 0 },
    channels: { metaTof: { cpm: 100, ctr: 2, cvr: 2 } }
  });
  assert.equal(sim.finalDeals, 0);
  assert.equal(sim.deliveredRevenue, 0);
  assert.equal(sim.deliveredRoas, 0);
  assert.ok(sim.netProfit < 0);
});

test("High RTO rate (60% COD RTO) compresses contribution and lowers maxCpa", () => {
  const lowRto = M.calcUnitEconomics({ mode: "d2c", aov: 1000, cogsPct: 40, shipping: 100, pgPct: 2, codShare: 80, codRto: 15, prepaidRto: 5, rtoPenalty: 100, gstEnabled: true });
  const highRto = M.calcUnitEconomics({ mode: "d2c", aov: 1000, cogsPct: 40, shipping: 100, pgPct: 2, codShare: 80, codRto: 60, prepaidRto: 5, rtoPenalty: 100, gstEnabled: true });

  assert.ok(highRto.expectedCmPerPlacedOrder < lowRto.expectedCmPerPlacedOrder);
  assert.ok(highRto.maxCpa < lowRto.maxCpa);
});

test("Prepaid vs COD orders: 100% Prepaid applies full PG fee and ignores COD RTO", () => {
  const prepaid = M.calcUnitEconomics({ mode: "d2c", aov: 1000, cogsPct: 30, shipping: 50, pgPct: 2, codShare: 0, codRto: 40, prepaidRto: 0, rtoPenalty: 100, gstEnabled: false });
  const cod = M.calcUnitEconomics({ mode: "d2c", aov: 1000, cogsPct: 30, shipping: 50, pgPct: 2, codShare: 100, codRto: 0, prepaidRto: 0, rtoPenalty: 100, gstEnabled: false });

  // 100% prepaid pays ₹20 PG fee => CM = 630; 100% COD (0% RTO) pays ₹0 PG fee => CM = 650
  assert.ok(Math.abs(prepaid.expectedCmPerPlacedOrder - 630) < 1e-6);
  assert.ok(Math.abs(cod.expectedCmPerPlacedOrder - 650) < 1e-6);
});

test("Missing, negative, and invalid inputs produce clear validation errors", () => {
  const bad = M.calcUnitEconomics({ mode: "d2c", aov: 0, cogsPct: 120, shipping: -10, codShare: 110, targetMargin: 100 });
  assert.ok(bad.errors.length >= 4);

  const negAov = M.calcUnitEconomics({ mode: "d2c", aov: -500 });
  assert.ok(negAov.errors.some((e) => e.includes("AOV")));
});

test("Decimal precision & different contribution margins scale Target ROAS accurately", () => {
  const m10 = M.calcUnitEconomics({ mode: "d2c", aov: 75.5, cogsPct: 30.5, shipping: 7.25, pgPct: 2.9, codShare: 0, codRto: 0, prepaidRto: 4, rtoPenalty: 10, targetMargin: 10, gstEnabled: false });
  const m25 = M.calcUnitEconomics({ mode: "d2c", aov: 75.5, cogsPct: 30.5, shipping: 7.25, pgPct: 2.9, codShare: 0, codRto: 0, prepaidRto: 4, rtoPenalty: 10, targetMargin: 25, gstEnabled: false });

  assert.equal(m10.errors.length, 0);
  assert.ok(m10.targetRoas > m10.deliveredBeRoas);
  assert.ok(m25.targetRoas > m10.targetRoas);
});

test("Creative fatigue & UTM validation catch real issues", () => {
  const diag = M.diagnoseCreative({ spend: 28000, impr: 160000, s3: 24000, thru: 3000, clicks: 2000, lpv: 1200, conv: 20, freq: 4.1, baseCtr: 2.5 });
  assert.ok(diag.hookRate < 20);
  assert.ok(diag.lpvRate < 70);
  assert.ok(diag.issues.length >= 3);

  const utmBad = M.validateUtm({ url: "example.in/page", source: "Meta Ads", medium: "", campaign: "{{campaign.name}}" });
  assert.ok(utmBad.warnings.length >= 3);

  const utmGood = M.validateUtm({ url: "https://example.in/page", source: "{{site_source_name}}", medium: "paid_social", campaign: "{{campaign.name}}" });
  assert.equal(utmGood.warnings.length, 0);
});
