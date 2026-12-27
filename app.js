(() => {
  const $ = (id) => document.getElementById(id);
  let state = {
    presetKey: "india_d2c_beauty",
    currency: "₹",
    mode: "d2c"
  };

  function fmtMoney(val) {
    if (!isFinite(val)) return "—";
    const locale = state.currency === "₹" ? "en-IN" : "en-US";
    const abs = Math.abs(val);
    const formatted = abs >= 100 ? Math.round(abs).toLocaleString(locale) : abs.toFixed(2);
    return (val < 0 ? "-" : "") + state.currency + formatted;
  }

  function fmtInt(val) {
    if (!isFinite(val)) return "—";
    const locale = state.currency === "₹" ? "en-IN" : "en-US";
    return Math.round(val).toLocaleString(locale);
  }

  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function loadPreset(key) {
    const p = window.ADPULSE_PRESETS[key];
    if (!p) return;
    state.presetKey = key;
    state.currency = p.currency;
    state.mode = p.mode;

    document.querySelectorAll(".curr").forEach((el) => (el.textContent = p.currency));
    $("modeBadge").textContent = p.mode === "d2c" ? "Mode: D2C E-commerce" : "Mode: Lead Generation";

    // Toggle D2C vs LeadGen fields
    const d2cIds = ["fieldShipping", "fieldCodShare", "fieldCodRto", "fieldPrepaidRto", "fieldRtoPenalty"];
    d2cIds.forEach((id) => ($(id).style.display = p.mode === "d2c" ? "flex" : "none"));
    $("fieldLeadToSale").style.display = p.mode === "leadgen" ? "flex" : "none";
    $("rtoLeverCard").style.display = p.mode === "d2c" ? "block" : "none";

    // Unit Economics inputs
    $("ueAov").value = p.aov;
    $("ueCogsPct").value = p.cogsPct;
    $("ueShipping").value = p.shipping;
    $("uePgPct").value = p.pgPct;
    $("ueCodShare").value = p.codShare;
    $("ueCodRto").value = p.codRto;
    $("uePrepaidRto").value = p.prepaidRto;
    $("ueRtoPenalty").value = p.rtoPenalty;
    $("ueLeadToSale").value = p.leadToSale;
    $("ueTargetMargin").value = p.targetMargin;
    $("ueGstToggle").checked = p.gstEnabled;

    // Media Plan inputs
    $("mpBudget").value = p.budget;
    $("chMetaTofCpm").value = p.channels.metaTof.cpm;
    $("chMetaTofCtr").value = p.channels.metaTof.ctr;
    $("chMetaTofCvr").value = p.channels.metaTof.cvr;
    $("chMetaBofCpm").value = p.channels.metaBof.cpm;
    $("chMetaBofCtr").value = p.channels.metaBof.ctr;
    $("chMetaBofCvr").value = p.channels.metaBof.cvr;
    $("chGSearchCpc").value = p.channels.gSearch.cpc;
    $("chGSearchCtr").value = p.channels.gSearch.ctr;
    $("chGSearchCvr").value = p.channels.gSearch.cvr;
    $("chGPmaxCpc").value = p.channels.gPmax.cpc;
    $("chGPmaxCtr").value = p.channels.gPmax.ctr;
    $("chGPmaxCvr").value = p.channels.gPmax.cvr;

    recalculateAll();
  }

  function calcUnitEconomics(overrides = {}) {
    const aov = +$("ueAov").value || 1;
    const cogsPct = (+$("ueCogsPct").value || 0) / 100;
    const shipping = state.mode === "d2c" ? (+$("ueShipping").value || 0) : 0;
    const pgPct = (+$("uePgPct").value || 0) / 100;
    const codShare = overrides.codShare !== undefined ? overrides.codShare : (+$("ueCodShare").value || 0) / 100;
    const codRto = overrides.codRto !== undefined ? overrides.codRto : (+$("ueCodRto").value || 0) / 100;
    const prepaidRto = (+$("uePrepaidRto").value || 0) / 100;
    const rtoPenalty = state.mode === "d2c" ? (+$("ueRtoPenalty").value || 0) : 0;
    const leadToSale = state.mode === "leadgen" ? ((+$("ueLeadToSale").value || 1) / 100) : 1;
    const targetMargin = (+$("ueTargetMargin").value || 0) / 100;
    const gstMult = $("ueGstToggle").checked ? 1.18 : 1.0;

    const cogs = aov * cogsPct;
    const grossMargin = aov - cogs;
    const blendedRto = state.mode === "d2c" ? (codShare * codRto + (1 - codShare) * prepaidRto) : 0;
    const deliveryRate = Math.max(0.05, 1 - blendedRto);

    // Per *placed* order expected contribution before ad spend
    const pgCostPerDelivered = aov * (1 - codShare) * pgPct;
    const cmPerDelivered = grossMargin - shipping - pgCostPerDelivered;
    const rtoLossPerRtoOrder = shipping + rtoPenalty;
    const expectedCmPerPlacedOrder = deliveryRate * cmPerDelivered - blendedRto * rtoLossPerRtoOrder;

    // Platform Break-even ROAS = AOV / (expectedCmPerPlacedOrder / gstMult)
    // Because 1 unit of platform ad spend costs gstMult in actual cash
    const effectiveCmForAdCash = expectedCmPerPlacedOrder / gstMult;
    const platformBeRoas = effectiveCmForAdCash > 0 ? aov / effectiveCmForAdCash : Infinity;
    const deliveredBeRoas = platformBeRoas / deliveryRate;

    const profitDesiredPerDelivered = aov * targetMargin;
    const effectiveCmAfterProfit = (expectedCmPerPlacedOrder - deliveryRate * profitDesiredPerDelivered) / gstMult;
    const targetRoas = effectiveCmAfterProfit > 0 ? (aov / effectiveCmAfterProfit) / deliveryRate : Infinity;

    const maxCpa = state.mode === "d2c"
      ? Math.max(0, effectiveCmForAdCash)
      : Math.max(0, (grossMargin * leadToSale) / gstMult);

    return {
      aov,
      grossMargin,
      cogsPct,
      blendedRto,
      deliveryRate,
      cmPerDelivered,
      expectedCmPerPlacedOrder,
      platformBeRoas,
      deliveredBeRoas,
      targetRoas,
      targetMargin,
      maxCpa,
      gstMult,
      leadToSale,
      codShare,
      codRto
    };
  }

  function simulateFunnel(ue, opts = {}) {
    const budget = +$("mpBudget").value || 0;
    const cvrMult = opts.cvrMult || 1;
    const costMult = opts.costMult || 1;
    const ctrMult = opts.ctrMult || 1;
    const rtoDelta = opts.rtoDelta || 0;

    const s1 = +$("splitMetaTof").value;
    const s2 = +$("splitMetaBof").value;
    const s3 = +$("splitGoogleSearch").value;
    const s4 = +$("splitGooglePmax").value;
    const sum = s1 + s2 + s3 + s4 || 1;

    $("lblSplitMetaTof").textContent = s1 + "%";
    $("lblSplitMetaBof").textContent = s2 + "%";
    $("lblSplitGoogleSearch").textContent = s3 + "%";
    $("lblSplitGooglePmax").textContent = s4 + "%";

    const warn = $("splitWarning");
    if (s1 + s2 + s3 + s4 !== 100) {
      warn.style.display = "block";
      $("rawSplitSum").textContent = (s1 + s2 + s3 + s4) + "%";
    } else {
      warn.style.display = "none";
    }

    const bMetaTof = budget * (s1 / sum);
    const bMetaBof = budget * (s2 / sum);
    const bGSearch = budget * (s3 / sum);
    const bGPmax = budget * (s4 / sum);

    // Channel 1 & 2 (CPM-based)
    const calcCpmCh = (b, cpmId, ctrId, cvrId) => {
      const cpm = (+$(cpmId).value || 1) * costMult;
      const ctr = ((+$(ctrId).value || 0) / 100) * ctrMult;
      const cvr = ((+$(cvrId).value || 0) / 100) * cvrMult;
      const impr = (b / cpm) * 1000;
      const clicks = impr * ctr;
      const lpv = clicks * 0.82; // 82% Click-to-LPV industry norm
      const conv = lpv * cvr;
      return { impr, clicks, lpv, conv };
    };

    // Channel 3 & 4 (CPC-based)
    const calcCpcCh = (b, cpcId, ctrId, cvrId) => {
      const cpc = (+$(cpcId).value || 1) * costMult;
      const ctr = ((+$(ctrId).value || 0) / 100) * ctrMult;
      const cvr = ((+$(cvrId).value || 0) / 100) * cvrMult;
      const clicks = b / cpc;
      const impr = ctr > 0 ? clicks / ctr : 0;
      const lpv = clicks * 0.90; // Search has higher LPV match
      const conv = lpv * cvr;
      return { impr, clicks, lpv, conv };
    };

    const r1 = calcCpmCh(bMetaTof, "chMetaTofCpm", "chMetaTofCtr", "chMetaTofCvr");
    const r2 = calcCpmCh(bMetaBof, "chMetaBofCpm", "chMetaBofCtr", "chMetaBofCvr");
    const r3 = calcCpcCh(bGSearch, "chGSearchCpc", "chGSearchCtr", "chGSearchCvr");
    const r4 = calcCpcCh(bGPmax, "chGPmaxCpc", "chGPmaxCtr", "chGPmaxCvr");

    const impr = r1.impr + r2.impr + r3.impr + r4.impr;
    const clicks = r1.clicks + r2.clicks + r3.clicks + r4.clicks;
    const lpv = r1.lpv + r2.lpv + r3.lpv + r4.lpv;
    const rawConv = r1.conv + r2.conv + r3.conv + r4.conv; // Orders (D2C) or Leads (LeadGen)

    const adjDeliveryRate = state.mode === "d2c"
      ? Math.min(0.98, Math.max(0.1, ue.deliveryRate + rtoDelta))
      : ue.leadToSale;

    const finalDeals = rawConv * adjDeliveryRate;
    const grossRevenue = rawConv * ue.aov;
    const deliveredRevenue = finalDeals * ue.aov;
    const totalAdCash = budget * ue.gstMult;
    const totalCmBeforeAds = state.mode === "d2c"
      ? rawConv * ue.expectedCmPerPlacedOrder
      : finalDeals * ue.grossMargin;
    const netProfit = totalCmBeforeAds - totalAdCash;
    const deliveredRoas = totalAdCash > 0 ? deliveredRevenue / totalAdCash : 0;
    const blendedCpa = rawConv > 0 ? budget / rawConv : 0;

    return {
      budget,
      totalAdCash,
      impr,
      clicks,
      lpv,
      rawConv,
      finalDeals,
      grossRevenue,
      deliveredRevenue,
      netProfit,
      deliveredRoas,
      blendedCpa
    };
  }

  function renderUnitEconomics(ue) {
    $("outGrossMargin").textContent = fmtMoney(ue.grossMargin);
    $("outGrossMarginPct").textContent = ((1 - ue.cogsPct) * 100).toFixed(0) + "% of AOV";
    $("outCmPerOrder").textContent = fmtMoney(ue.expectedCmPerPlacedOrder);
    $("outCmPct").textContent = state.mode === "d2c"
      ? `Net after ${(ue.blendedRto * 100).toFixed(1)}% blended RTO`
      : `Per qualified lead (${(ue.leadToSale * 100).toFixed(0)}% close rate)`;

    $("outPlatformBeRoas").textContent = isFinite(ue.platformBeRoas) ? ue.platformBeRoas.toFixed(2) + "x" : "Unprofitable";
    $("outDeliveredBeRoas").textContent = isFinite(ue.deliveredBeRoas) ? ue.deliveredBeRoas.toFixed(2) + "x" : "Unprofitable";
    $("outTargetRoas").textContent = isFinite(ue.targetRoas) ? ue.targetRoas.toFixed(2) + "x" : "N/A";
    $("outTargetMarginSub").textContent = `For ${(ue.targetMargin * 100).toFixed(0)}% net profit`;
    $("outMaxCpa").textContent = fmtMoney(ue.maxCpa);
    $("outTargetCpaSub").textContent = state.mode === "d2c" ? "Max CAC (incl. GST)" : "Max CPL (incl. GST)";

    // Lever simulation for D2C
    if (state.mode === "d2c") {
      const baseSim = simulateFunnel(ue);
      const newCodShare = Math.max(0, ue.codShare - 0.10);
      const newCodRto = Math.max(0.05, ue.codRto - 0.08);
      const ueLever = calcUnitEconomics({ codShare: newCodShare, codRto: newCodRto });
      const leverSim = simulateFunnel(ueLever);
      const gain = leverSim.netProfit - baseSim.netProfit;

      $("leverNewRto").textContent = (ueLever.blendedRto * 100).toFixed(1) + "%";
      $("leverNewRoas").textContent = isFinite(ueLever.deliveredBeRoas) ? ueLever.deliveredBeRoas.toFixed(2) + "x" : "—";
      $("leverProfitGain").textContent = (gain >= 0 ? "+" : "") + fmtMoney(gain);
    }
  }

  function renderMediaPlan(ue) {
    const base = simulateFunnel(ue);
    const cons = simulateFunnel(ue, { cvrMult: 0.8, costMult: 1.15 });
    const opt = simulateFunnel(ue, { ctrMult: 1.15, rtoDelta: 0.08 });

    $("mpGstHint").textContent = ue.gstMult > 1
      ? `Total cash outlay incl. 18% GST: ${fmtMoney(base.totalAdCash)}`
      : `Total cash outlay (No GST): ${fmtMoney(base.totalAdCash)}`;

    const convLabel = state.mode === "d2c" ? "Placed Orders" : "Gross Leads";
    const finalLabel = state.mode === "d2c" ? "Delivered Orders" : "Closed Deals";

    const rows = [
      { label: "Impressions", val: fmtInt(base.impr), pct: 100, cls: "" },
      { label: "Outbound Clicks", val: fmtInt(base.clicks), pct: 68, cls: "" },
      { label: "Landing Page Views", val: fmtInt(base.lpv), pct: 54, cls: "" },
      { label: convLabel, val: fmtInt(base.rawConv), pct: 36, cls: "amber" },
      { label: finalLabel, val: fmtInt(base.finalDeals), pct: 28, cls: "green" },
      { label: "Delivered Revenue", val: fmtMoney(base.deliveredRevenue), pct: 82, cls: "green" }
    ];

    $("funnelWaterfall").innerHTML = rows.map((r) => `
      <div class="wf-row">
        <span>${r.label}</span>
        <div class="wf-bar-wrap"><div class="wf-bar ${r.cls}" style="width:${r.pct}%"></div></div>
        <span class="wf-val">${r.val}</span>
      </div>
    `).join("");

    const cpaLabel = state.mode === "d2c" ? "Blended CPA" : "Blended CPL";
    $("scenarioTableBody").innerHTML = `
      <tr>
        <td>${convLabel}</td>
        <td>${fmtInt(cons.rawConv)}</td>
        <td class="col-base">${fmtInt(base.rawConv)}</td>
        <td>${fmtInt(opt.rawConv)}</td>
      </tr>
      <tr>
        <td>${finalLabel}</td>
        <td>${fmtInt(cons.finalDeals)}</td>
        <td class="col-base">${fmtInt(base.finalDeals)}</td>
        <td>${fmtInt(opt.finalDeals)}</td>
      </tr>
      <tr>
        <td>${cpaLabel}</td>
        <td>${fmtMoney(cons.blendedCpa)}</td>
        <td class="col-base">${fmtMoney(base.blendedCpa)}</td>
        <td>${fmtMoney(opt.blendedCpa)}</td>
      </tr>
      <tr>
        <td>Delivered ROAS</td>
        <td>${cons.deliveredRoas.toFixed(2)}x</td>
        <td class="col-base"><strong>${base.deliveredRoas.toFixed(2)}x</strong></td>
        <td>${opt.deliveredRoas.toFixed(2)}x</td>
      </tr>
      <tr>
        <td>Net Contribution</td>
        <td class="${cons.netProfit >= 0 ? "text-green" : "text-rose"}">${fmtMoney(cons.netProfit)}</td>
        <td class="col-base ${base.netProfit >= 0 ? "text-green" : "text-rose"}"><strong>${fmtMoney(base.netProfit)}</strong></td>
        <td class="${opt.netProfit >= 0 ? "text-green" : "text-rose"}">${fmtMoney(opt.netProfit)}</td>
      </tr>
    `;

    // Update top KPI strip
    $("stripBeRoas").textContent = isFinite(ue.deliveredBeRoas) ? ue.deliveredBeRoas.toFixed(2) + "x" : "N/A";
    $("stripMaxCpa").textContent = fmtMoney(ue.maxCpa);
    $("stripProjRoas").textContent = base.deliveredRoas.toFixed(2) + "x";
    $("stripProjRoas").className = "kpi-val " + (base.deliveredRoas >= ue.deliveredBeRoas ? "text-green" : "text-rose");
    $("stripNetProfit").textContent = fmtMoney(base.netProfit);
    $("stripNetProfit").className = "kpi-val " + (base.netProfit >= 0 ? "text-green" : "text-rose");
    $("stripRto").textContent = state.mode === "d2c"
      ? (ue.blendedRto * 100).toFixed(1) + "% RTO"
      : (ue.leadToSale * 100).toFixed(0) + "% Close";
  }

  function renderCreativeLab() {
    const spend = +$("crSpend").value || 0;
    const impr = +$("crImpr").value || 1;
    const s3 = +$("cr3s").value || 0;
    const thru = +$("crThru").value || 0;
    const clicks = +$("crClicks").value || 0;
    const lpv = +$("crLpv").value || 0;
    const conv = +$("crConv").value || 0;
    const freq = +$("crFreq").value || 0;
    const baseCtr = +$("crBaseCtr").value || 1;

    const hookRate = (s3 / impr) * 100;
    const holdRate = s3 > 0 ? (thru / s3) * 100 : 0;
    const ctr = (clicks / impr) * 100;
    const lpvRate = clicks > 0 ? (lpv / clicks) * 100 : 0;
    const cvr = lpv > 0 ? (conv / lpv) * 100 : 0;
    const cpa = conv > 0 ? spend / conv : 0;
    const ctrDecay = ((baseCtr - ctr) / baseCtr) * 100;

    const badgeCls = (val, good, warn, invert = false) => {
      if (!invert) return val >= good ? "highlight-green" : val >= warn ? "highlight-amber" : "highlight-rose";
      return val <= good ? "highlight-green" : val <= warn ? "highlight-amber" : "highlight-rose";
    };

    $("creativeScorecard").innerHTML = `
      <div class="metric-box ${badgeCls(hookRate, 25, 20)}">
        <span class="m-label">Hook Rate (3s / Impr)</span>
        <span class="m-val">${hookRate.toFixed(1)}%</span>
        <span class="m-sub">2026 Target: 25%+ (Median 22%)</span>
      </div>
      <div class="metric-box ${badgeCls(holdRate, 22, 15)}">
        <span class="m-label">Hold Rate (ThruPlay / 3s)</span>
        <span class="m-val">${holdRate.toFixed(1)}%</span>
        <span class="m-sub">2026 Target: 22%+</span>
      </div>
      <div class="metric-box ${badgeCls(ctr, 2.0, 1.2)}">
        <span class="m-label">Outbound Link CTR</span>
        <span class="m-val">${ctr.toFixed(2)}%</span>
        <span class="m-sub">${ctrDecay > 0 ? `-${ctrDecay.toFixed(0)}% vs launch` : "At/above launch"}</span>
      </div>
      <div class="metric-box ${badgeCls(lpvRate, 75, 65)}">
        <span class="m-label">Click-to-LPV Rate</span>
        <span class="m-val">${lpvRate.toFixed(1)}%</span>
        <span class="m-sub">Healthy: 75%+</span>
      </div>
      <div class="metric-box">
        <span class="m-label">Landing Page CVR</span>
        <span class="m-val">${cvr.toFixed(2)}%</span>
        <span class="m-sub">CPA: ${fmtMoney(cpa)}</span>
      </div>
      <div class="metric-box ${badgeCls(freq, 2.5, 3.5, true)}">
        <span class="m-label">7-Day Frequency</span>
        <span class="m-val">${freq.toFixed(1)}x</span>
        <span class="m-sub">Refresh zone: &gt;3.5x + CTR drop</span>
      </div>
    `;

    const issues = [];
    if (hookRate < 20) {
      issues.push({
        sev: "sev-critical",
        title: "Weak Thumbstop / Hook Rate (< 20%)",
        body: "Viewers are scrolling past in the first 3 seconds. Keep the body/offer, and test 3 new visual/text-overlay openers (pattern interrupt, UGC problem callout, bold claim)."
      });
    }
    if (holdRate < 15) {
      issues.push({
        sev: "sev-warn",
        title: "Mid-Video Retention Drop (Hold Rate < 15%)",
        body: "The opener grabs attention, but the body loses interest. Tighten pacing (cut every 1.5–2s), add B-roll proof, or move the core benefit earlier."
      });
    }
    if (lpvRate < 70) {
      issues.push({
        sev: "sev-critical",
        title: "Severe Click-to-LPV Leak (< 70%)",
        body: "Users click the ad but bounce before the page loads. Audit mobile LCP speed (< 2.5s), check Meta Pixel firing, and remove heavy hero carousels/popups."
      });
    }
    if (freq >= 3.5 && ctrDecay >= 20) {
      issues.push({
        sev: "sev-critical",
        title: "Confirmed Creative Fatigue (Freq >= 3.5x & CTR -20%+)",
        body: "Audience saturation is driving CPM up and CTR down. Do NOT kill the whole ad set — duplicate the winning concept with a fresh 3-second hook or new creator angle."
      });
    }
    if (issues.length === 0) {
      issues.push({
        sev: "sev-ok",
        title: "Creative Health: Stable / Ready to Scale",
        body: "Hook, Hold, LPV match, and Frequency are within healthy 2026 tolerances. Scale budget by 15–20% every 48–72 hours while keeping 2–3 fresh hook variants in testing."
      });
    }

    $("creativeDiagnosis").innerHTML = issues.map((i) => `
      <div class="diag-item ${i.sev}">
        <div class="diag-title">${i.title}</div>
        <div class="diag-body">${i.body}</div>
      </div>
    `).join("");
  }

  function updateUtmPreview() {
    const base = ($("utmUrl").value || "https://example.in/").trim();
    const sep = base.includes("?") ? "&" : "?";
    const params = [
      ["utm_source", $("utmSource").value],
      ["utm_medium", $("utmMedium").value],
      ["utm_campaign", $("utmCampaign").value],
      ["utm_content", $("utmContent").value],
      ["utm_term", $("utmTerm").value]
    ]
      .filter(([, v]) => v && v.trim() !== "")
      .map(([k, v]) => `${k}=${v.trim()}`)
      .join("&");

    $("utmPreview").textContent = params ? `${base}${sep}${params}` : base;
  }

  function recalculateAll() {
    const ue = calcUnitEconomics();
    renderUnitEconomics(ue);
    renderMediaPlan(ue);
    renderCreativeLab();
    updateUtmPreview();
  }

  // Event wiring
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-tab").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      $("tab-" + btn.dataset.tab).classList.add("active");
    });
  });

  $("verticalPreset").addEventListener("change", (e) => loadPreset(e.target.value));

  document.querySelectorAll("input").forEach((inp) => {
    inp.addEventListener("input", recalculateAll);
  });

  $("utmPlatform").addEventListener("change", (e) => {
    const v = e.target.value;
    if (v === "meta") {
      $("utmSource").value = "{{site_source_name}}";
      $("utmMedium").value = "paid_social";
      $("utmCampaign").value = "{{campaign.name}}";
      $("utmContent").value = "{{ad.name}}";
      $("utmTerm").value = "{{adset.name}}";
    } else if (v === "google") {
      $("utmSource").value = "google";
      $("utmMedium").value = "cpc";
      $("utmCampaign").value = "{campaignid}";
      $("utmContent").value = "{creative}";
      $("utmTerm").value = "{keyword}";
    } else {
      $("utmSource").value = "newsletter";
      $("utmMedium").value = "email";
      $("utmCampaign").value = "q1_launch";
      $("utmContent").value = "cta_button";
      $("utmTerm").value = "";
    }
    updateUtmPreview();
  });

  document.querySelectorAll("[data-sample]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const s = window.CREATIVE_SAMPLES[btn.dataset.sample];
      if (!s) return;
      $("crSpend").value = s.spend;
      $("crImpr").value = s.impr;
      $("cr3s").value = s.s3;
      $("crThru").value = s.thru;
      $("crClicks").value = s.clicks;
      $("crLpv").value = s.lpv;
      $("crConv").value = s.conv;
      $("crFreq").value = s.freq;
      $("crBaseCtr").value = s.baseCtr;
      renderCreativeLab();
      showToast("Loaded sample diagnostic scenario");
    });
  });

  $("btnCopyUtm").addEventListener("click", () => {
    navigator.clipboard.writeText($("utmPreview").textContent);
    showToast("Tracking URL copied to clipboard");
  });

  $("btnCopyBrief").addEventListener("click", () => {
    const ue = calcUnitEconomics();
    const sim = simulateFunnel(ue);
    const presetLabel = window.ADPULSE_PRESETS[state.presetKey].label;
    const md = [
      `# AdPulse Media Plan Brief — ${presetLabel}`,
      `- **Monthly Media Budget:** ${fmtMoney(sim.budget)} (Cash outlay incl. GST: ${fmtMoney(sim.totalAdCash)})`,
      `- **AOV / Deal Value:** ${fmtMoney(ue.aov)} | **Max Allowable CPA:** ${fmtMoney(ue.maxCpa)}`,
      `- **True Delivered Break-Even ROAS:** ${isFinite(ue.deliveredBeRoas) ? ue.deliveredBeRoas.toFixed(2) + "x" : "N/A"} | **Target ROAS:** ${isFinite(ue.targetRoas) ? ue.targetRoas.toFixed(2) + "x" : "N/A"}`,
      `- **Projected Funnel:** ${fmtInt(sim.impr)} Impr → ${fmtInt(sim.clicks)} Clicks → ${fmtInt(sim.rawConv)} Orders/Leads → ${fmtInt(sim.finalDeals)} Delivered/Closed`,
      `- **Projected Delivered ROAS:** ${sim.deliveredRoas.toFixed(2)}x | **Est. Net Contribution:** ${fmtMoney(sim.netProfit)}`
    ].join("\n");
    navigator.clipboard.writeText(md);
    showToast("Media Plan Brief copied as Markdown");
  });

  $("btnPrintBrief").addEventListener("click", () => window.print());

  // Initialize
  loadPreset("india_d2c_beauty");
})();
