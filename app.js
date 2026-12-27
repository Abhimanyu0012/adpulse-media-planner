(() => {
  const $ = (id) => document.getElementById(id);
  const M = window.AdPulseMetrics;
  const PLANS_KEY = "adpulse_saved_plans_v1";

  let state = { presetKey: "india_d2c_beauty", currency: "₹", mode: "d2c" };

  function fmtMoney(val) {
    if (!isFinite(val)) return "Unprofitable";
    const locale = state.currency === "₹" ? "en-IN" : "en-US";
    const abs = Math.abs(val);
    const formatted = abs >= 100 ? Math.round(abs).toLocaleString(locale) : abs.toFixed(2);
    return (val < 0 ? "-" : "") + state.currency + formatted;
  }

  function fmtInt(val) {
    if (!isFinite(val)) return "0";
    return Math.round(val).toLocaleString(state.currency === "₹" ? "en-IN" : "en-US");
  }

  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function readInputs() {
    return {
      mode: state.mode,
      aov: $("ueAov").value,
      cogsPct: $("ueCogsPct").value,
      shipping: $("ueShipping").value,
      pgPct: $("uePgPct").value,
      codShare: $("ueCodShare").value,
      codRto: $("ueCodRto").value,
      prepaidRto: $("uePrepaidRto").value,
      rtoPenalty: $("ueRtoPenalty").value,
      leadToSale: $("ueLeadToSale").value,
      targetMargin: $("ueTargetMargin").value,
      gstEnabled: $("ueGstToggle").checked
    };
  }

  function readPlan() {
    return {
      budget: $("mpBudget").value,
      splits: {
        metaTof: $("splitMetaTof").value,
        metaBof: $("splitMetaBof").value,
        gSearch: $("splitGoogleSearch").value,
        gPmax: $("splitGooglePmax").value
      },
      channels: {
        metaTof: { cpm: $("chMetaTofCpm").value, ctr: $("chMetaTofCtr").value, cvr: $("chMetaTofCvr").value },
        metaBof: { cpm: $("chMetaBofCpm").value, ctr: $("chMetaBofCtr").value, cvr: $("chMetaBofCvr").value },
        gSearch: { cpc: $("chGSearchCpc").value, ctr: $("chGSearchCtr").value, cvr: $("chGSearchCvr").value },
        gPmax: { cpc: $("chGPmaxCpc").value, ctr: $("chGPmaxCtr").value, cvr: $("chGPmaxCvr").value }
      }
    };
  }

  function loadPreset(key) {
    const p = window.ADPULSE_PRESETS[key];
    if (!p) return;
    state.presetKey = key;
    state.currency = p.currency;
    state.mode = p.mode;

    document.querySelectorAll(".curr").forEach((el) => (el.textContent = p.currency));
    $("modeBadge").textContent = p.mode === "d2c" ? "Mode: D2C E-commerce" : "Mode: Lead Generation";

    const d2cIds = ["fieldShipping", "fieldCodShare", "fieldCodRto", "fieldPrepaidRto", "fieldRtoPenalty"];
    d2cIds.forEach((id) => ($(id).style.display = p.mode === "d2c" ? "flex" : "none"));
    $("fieldLeadToSale").style.display = p.mode === "leadgen" ? "flex" : "none";
    $("rtoLeverCard").style.display = p.mode === "d2c" ? "block" : "none";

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

  function renderOverviewCharts(ue, base) {
    const maxRoas = Math.max(4, ue.platformBeRoas === Infinity ? 4 : ue.platformBeRoas, base.platformRoas, base.deliveredRoas);
    const w = (val) => isFinite(val) ? Math.min(100, (val / maxRoas) * 100).toFixed(1) : 0;

    $("roasCompareChart").innerHTML = `
      <svg viewBox="0 0 420 165" role="img" aria-label="Platform ROAS versus Delivered ROAS comparison">
        <text x="4" y="24" fill="currentColor" font-size="12" font-weight="600">Platform BE ROAS</text>
        <rect x="150" y="12" width="195" height="16" rx="4" fill="rgba(148,163,184,0.16)" />
        <rect x="150" y="12" width="${(195 * w(ue.platformBeRoas)) / 100}" height="16" rx="4" fill="#f59e0b" />
        <text x="352" y="24" fill="#f59e0b" font-size="12" font-family="JetBrains Mono, monospace">${isFinite(ue.platformBeRoas) ? ue.platformBeRoas.toFixed(2) + "x" : "N/A"}</text>

        <text x="4" y="62" fill="currentColor" font-size="12" font-weight="600">Delivered BE ROAS</text>
        <rect x="150" y="50" width="195" height="16" rx="4" fill="rgba(148,163,184,0.16)" />
        <rect x="150" y="50" width="${(195 * w(ue.deliveredBeRoas)) / 100}" height="16" rx="4" fill="#14b8a6" />
        <text x="352" y="62" fill="#14b8a6" font-size="12" font-family="JetBrains Mono, monospace">${isFinite(ue.deliveredBeRoas) ? ue.deliveredBeRoas.toFixed(2) + "x" : "N/A"}</text>

        <text x="4" y="100" fill="currentColor" font-size="12" font-weight="600">Projected Platform</text>
        <rect x="150" y="88" width="195" height="16" rx="4" fill="rgba(148,163,184,0.16)" />
        <rect x="150" y="88" width="${(195 * w(base.platformRoas)) / 100}" height="16" rx="4" fill="#64748b" />
        <text x="352" y="100" fill="#94a3b8" font-size="12" font-family="JetBrains Mono, monospace">${base.platformRoas.toFixed(2)}x</text>

        <text x="4" y="138" fill="currentColor" font-size="12" font-weight="600">Projected Delivered</text>
        <rect x="150" y="126" width="195" height="16" rx="4" fill="rgba(148,163,184,0.16)" />
        <rect x="150" y="126" width="${(195 * w(base.deliveredRoas)) / 100}" height="16" rx="4" fill="#10b981" />
        <text x="352" y="138" fill="#10b981" font-size="12" font-family="JetBrains Mono, monospace" font-weight="700">${base.deliveredRoas.toFixed(2)}x</text>
      </svg>
    `;

    const maxRev = Math.max(1, base.grossRevenue);
    const barW = (v) => Math.max(2, Math.min(100, (Math.abs(v) / maxRev) * 100)).toFixed(1);
    const wfItems = [
      { label: "Gross Placed Rev", val: base.grossRevenue, color: "#64748b" },
      { label: "RTO Rev Lost", val: -base.rtoRevenueLost, color: "#f43f5e" },
      { label: "Delivered Rev", val: base.deliveredRevenue, color: "#14b8a6" },
      { label: "COGS + Ship + PG", val: -(base.cogsTotal + base.shippingTotal + base.pgTotal), color: "#f59e0b" },
      { label: "Ad Cash (w/ GST)", val: -base.totalAdCash, color: "#f59e0b" },
      { label: "Net Contribution", val: base.netProfit, color: base.netProfit >= 0 ? "#10b981" : "#f43f5e" }
    ];

    $("profitWaterfallChart").innerHTML = `
      <svg viewBox="0 0 420 205" role="img" aria-label="Monthly Profitability Waterfall">
        ${wfItems.map((it, idx) => {
          const y = 20 + idx * 31;
          return `
            <text x="4" y="${y + 4}" fill="currentColor" font-size="11.5">${it.label}</text>
            <rect x="135" y="${y - 7}" width="185" height="14" rx="4" fill="rgba(148,163,184,0.14)" />
            <rect x="135" y="${y - 7}" width="${(185 * barW(it.val)) / 100}" height="14" rx="4" fill="${it.color}" />
            <text x="328" y="${y + 4}" fill="${it.color}" font-size="11.5" font-family="JetBrains Mono, monospace">${fmtMoney(it.val)}</text>
          `;
        }).join("")}
      </svg>
    `;

    const profitable = base.netProfit >= 0 && base.deliveredRoas >= ue.deliveredBeRoas;
    $("ovStatusBadge").textContent = profitable ? "Profitable Scale Plan" : "Below Break-Even";
    $("overviewSummaryGrid").innerHTML = `
      <div class="metric-box"><span class="m-label">Delivered Orders / Deals</span><span class="m-val">${fmtInt(base.finalDeals)}</span><span class="m-sub">of ${fmtInt(base.rawConv)} placed</span></div>
      <div class="metric-box"><span class="m-label">Delivered Revenue</span><span class="m-val">${fmtMoney(base.deliveredRevenue)}</span><span class="m-sub">Gross: ${fmtMoney(base.grossRevenue)}</span></div>
      <div class="metric-box"><span class="m-label">All-In Ad Cash</span><span class="m-val">${fmtMoney(base.totalAdCash)}</span><span class="m-sub">Pre-GST: ${fmtMoney(base.budget)}</span></div>
      <div class="metric-box ${base.netProfit >= 0 ? "highlight-emerald" : "highlight-rose"}"><span class="m-label">Net Contribution</span><span class="m-val">${fmtMoney(base.netProfit)}</span><span class="m-sub">Blended CPA: ${fmtMoney(base.blendedCpa)}</span></div>
    `;
  }

  function recalculateAll() {
    const raw = readInputs();
    const ue = M.calcUnitEconomics(raw);
    const plan = readPlan();

    const banner = $("validationBanner");
    if (ue.errors.length > 0) {
      banner.style.display = "block";
      banner.textContent = "Input Check: " + ue.errors.join(" ");
    } else {
      banner.style.display = "none";
    }

    // Unit Economics UI
    $("outGrossMargin").textContent = fmtMoney(ue.grossMargin);
    $("outGrossMarginPct").textContent = ((1 - ue.cogsPct) * 100).toFixed(0) + "% of AOV";
    $("outCmPerOrder").textContent = fmtMoney(ue.expectedCmPerPlacedOrder);
    $("outCmPct").textContent = ue.mode === "d2c"
      ? `Net after ${(ue.blendedRto * 100).toFixed(1)}% blended RTO`
      : `Per qualified lead (${(ue.leadToSale * 100).toFixed(0)}% close rate)`;

    $("outPlatformBeRoas").textContent = isFinite(ue.platformBeRoas) ? ue.platformBeRoas.toFixed(2) + "x" : "Unprofitable";
    $("outDeliveredBeRoas").textContent = isFinite(ue.deliveredBeRoas) ? ue.deliveredBeRoas.toFixed(2) + "x" : "Unprofitable";
    $("outTargetRoas").textContent = isFinite(ue.targetRoas) ? ue.targetRoas.toFixed(2) + "x" : "N/A";
    $("outTargetMarginSub").textContent = `For ${(ue.targetMargin * 100).toFixed(0)}% net profit`;
    $("outMaxCpa").textContent = fmtMoney(ue.maxCpa);
    $("outTargetCpaSub").textContent = ue.mode === "d2c" ? "Compare vs Ads Manager CPA" : "Max CPL (Pre-GST)";

    const base = M.simulateFunnel(ue, plan);
    const cons = M.simulateFunnel(ue, plan, { cvrMult: 0.8, costMult: 1.15 });
    const opt = M.simulateFunnel(ue, plan, { ctrMult: 1.15, rtoDelta: 0.08 });

    // Lever simulation
    if (ue.mode === "d2c") {
      const leverRaw = { ...raw, codShare: Math.max(0, Number(raw.codShare) - 10), codRto: Math.max(0, Number(raw.codRto) - 8) };
      const ueLever = M.calcUnitEconomics(leverRaw);
      const leverSim = M.simulateFunnel(ueLever, plan);
      const gain = leverSim.netProfit - base.netProfit;
      $("leverNewRto").textContent = (ueLever.blendedRto * 100).toFixed(1) + "%";
      $("leverNewRoas").textContent = isFinite(ueLever.deliveredBeRoas) ? ueLever.deliveredBeRoas.toFixed(2) + "x" : "Unprofitable";
      $("leverProfitGain").textContent = (gain >= 0 ? "+" : "") + fmtMoney(gain);
    }

    // Sliders & Waterfall
    $("lblSplitMetaTof").textContent = plan.splits.metaTof + "%";
    $("lblSplitMetaBof").textContent = plan.splits.metaBof + "%";
    $("lblSplitGoogleSearch").textContent = plan.splits.gSearch + "%";
    $("lblSplitGooglePmax").textContent = plan.splits.gPmax + "%";
    $("splitWarning").style.display = base.rawSplitSum !== 100 ? "block" : "none";
    $("rawSplitSum").textContent = base.rawSplitSum + "%";

    $("mpGstHint").textContent = ue.gstMult > 1
      ? `Total cash outlay incl. 18% GST: ${fmtMoney(base.totalAdCash)}`
      : `Total cash outlay (No GST): ${fmtMoney(base.totalAdCash)}`;

    const convLabel = ue.mode === "d2c" ? "Placed Orders" : "Gross Leads";
    const finalLabel = ue.mode === "d2c" ? "Delivered Orders" : "Closed Deals";

    const maxSteps = [
      { label: "Impressions", val: fmtInt(base.impr), pct: base.impr > 0 ? 100 : 0, cls: "" },
      { label: "Outbound Clicks", val: fmtInt(base.clicks), pct: base.impr > 0 ? Math.max(4, (base.clicks / base.impr) * 1000) : 0, cls: "" },
      { label: "Landing Page Views", val: fmtInt(base.lpv), pct: base.clicks > 0 ? Math.max(4, (base.lpv / base.clicks) * 75) : 0, cls: "" },
      { label: convLabel, val: fmtInt(base.rawConv), pct: base.lpv > 0 ? Math.max(4, (base.rawConv / base.lpv) * 600) : 0, cls: "amber" },
      { label: finalLabel, val: fmtInt(base.finalDeals), pct: base.rawConv > 0 ? Math.max(4, (base.finalDeals / base.rawConv) * 75) : 0, cls: "" },
      { label: "Delivered Revenue", val: fmtMoney(base.deliveredRevenue), pct: base.grossRevenue > 0 ? Math.max(6, (base.deliveredRevenue / base.grossRevenue) * 100) : 0, cls: "" }
    ];

    $("funnelWaterfall").innerHTML = maxSteps.map((r) => `
      <div class="wf-row">
        <span>${r.label}</span>
        <div class="wf-bar-wrap"><div class="wf-bar ${r.cls}" style="width:${Math.min(100, r.pct).toFixed(1)}%"></div></div>
        <span class="wf-val">${r.val}</span>
      </div>
    `).join("");

    const cpaLabel = ue.mode === "d2c" ? "Blended CPA" : "Blended CPL";
    $("scenarioTableBody").innerHTML = `
      <tr><td>${convLabel}</td><td>${fmtInt(cons.rawConv)}</td><td class="col-base">${fmtInt(base.rawConv)}</td><td>${fmtInt(opt.rawConv)}</td></tr>
      <tr><td>${finalLabel}</td><td>${fmtInt(cons.finalDeals)}</td><td class="col-base">${fmtInt(base.finalDeals)}</td><td>${fmtInt(opt.finalDeals)}</td></tr>
      <tr><td>${cpaLabel}</td><td>${fmtMoney(cons.blendedCpa)}</td><td class="col-base">${fmtMoney(base.blendedCpa)}</td><td>${fmtMoney(opt.blendedCpa)}</td></tr>
      <tr><td>Delivered ROAS</td><td>${cons.deliveredRoas.toFixed(2)}x</td><td class="col-base"><strong>${base.deliveredRoas.toFixed(2)}x</strong></td><td>${opt.deliveredRoas.toFixed(2)}x</td></tr>
      <tr><td>Net Contribution</td><td class="${cons.netProfit >= 0 ? "text-emerald" : "text-rose"}">${fmtMoney(cons.netProfit)}</td><td class="col-base ${base.netProfit >= 0 ? "text-emerald" : "text-rose"}"><strong>${fmtMoney(base.netProfit)}</strong></td><td class="${opt.netProfit >= 0 ? "text-emerald" : "text-rose"}">${fmtMoney(opt.netProfit)}</td></tr>
    `;

    // Strip
    $("stripPlatBeRoas").textContent = isFinite(ue.platformBeRoas) ? ue.platformBeRoas.toFixed(2) + "x" : "N/A";
    $("stripBeRoas").textContent = isFinite(ue.deliveredBeRoas) ? ue.deliveredBeRoas.toFixed(2) + "x" : "N/A";
    $("stripMaxCpa").textContent = fmtMoney(ue.maxCpa);
    $("stripProjRoas").textContent = base.deliveredRoas.toFixed(2) + "x";
    $("stripProjRoas").className = "kpi-val " + (base.deliveredRoas >= ue.deliveredBeRoas ? "text-emerald" : "text-rose");
    $("stripNetProfit").textContent = fmtMoney(base.netProfit);
    $("stripNetProfit").className = "kpi-val " + (base.netProfit >= 0 ? "text-emerald" : "text-rose");

    renderOverviewCharts(ue, base);
    renderCreativeLab();
    updateUtmPreview();
  }

  function renderCreativeLab() {
    const diag = M.diagnoseCreative({
      spend: $("crSpend").value,
      impr: $("crImpr").value,
      s3: $("cr3s").value,
      thru: $("crThru").value,
      clicks: $("crClicks").value,
      lpv: $("crLpv").value,
      conv: $("crConv").value,
      freq: $("crFreq").value,
      baseCtr: $("crBaseCtr").value
    });

    const badgeCls = (val, good, warn, invert = false) => {
      if (!invert) return val >= good ? "highlight-emerald" : val >= warn ? "highlight-amber" : "highlight-rose";
      return val <= good ? "highlight-emerald" : val <= warn ? "highlight-amber" : "highlight-rose";
    };

    $("creativeScorecard").innerHTML = `
      <div class="metric-box ${badgeCls(diag.hookRate, 25, 20)}"><span class="m-label">Hook Rate (3s / Impr)</span><span class="m-val">${diag.hookRate.toFixed(1)}%</span><span class="m-sub">Target: 25%+</span></div>
      <div class="metric-box ${badgeCls(diag.holdRate, 22, 15)}"><span class="m-label">Hold Rate (ThruPlay / 3s)</span><span class="m-val">${diag.holdRate.toFixed(1)}%</span><span class="m-sub">Target: 22%+</span></div>
      <div class="metric-box ${badgeCls(diag.ctr, 2.0, 1.2)}"><span class="m-label">Outbound Link CTR</span><span class="m-val">${diag.ctr.toFixed(2)}%</span><span class="m-sub">${diag.ctrDecay > 0 ? `-${diag.ctrDecay.toFixed(0)}% vs launch` : "At/above launch"}</span></div>
      <div class="metric-box ${badgeCls(diag.lpvRate, 75, 65)}"><span class="m-label">Click-to-LPV Rate</span><span class="m-val">${diag.lpvRate.toFixed(1)}%</span><span class="m-sub">Healthy: 75%+</span></div>
      <div class="metric-box"><span class="m-label">Landing Page CVR</span><span class="m-val">${diag.cvr.toFixed(2)}%</span><span class="m-sub">CPA: ${fmtMoney(diag.cpa)}</span></div>
      <div class="metric-box ${badgeCls(+$("crFreq").value || 0, 2.5, 3.5, true)}"><span class="m-label">7-Day Frequency</span><span class="m-val">${(+$("crFreq").value || 0).toFixed(1)}x</span><span class="m-sub">Refresh: &gt;3.5x + CTR drop</span></div>
    `;

    $("creativeDiagnosis").innerHTML = diag.issues.map((i) => `
      <div class="diag-item ${i.sev}"><div class="diag-title">${i.title}</div><div class="diag-body">${i.body}</div></div>
    `).join("");
  }

  function updateUtmPreview() {
    const res = M.validateUtm({
      url: $("utmUrl").value,
      source: $("utmSource").value,
      medium: $("utmMedium").value,
      campaign: $("utmCampaign").value,
      content: $("utmContent").value,
      term: $("utmTerm").value
    });
    $("utmPreview").textContent = res.fullUrl || "Enter a valid URL above.";
    const warnEl = $("utmWarnings");
    if (res.warnings.length > 0) {
      warnEl.style.display = "block";
      warnEl.innerHTML = res.warnings.map((w) => `• ${w}`).join("<br>");
    } else {
      warnEl.style.display = "none";
    }
  }

  // Saved Media Plans (localStorage)
  function getSavedPlans() {
    try { return JSON.parse(localStorage.getItem(PLANS_KEY) || "[]"); } catch { return []; }
  }
  function setSavedPlans(list) {
    try { localStorage.setItem(PLANS_KEY, JSON.stringify(list)); } catch { showToast("Storage quota full — export brief instead"); }
  }

  function renderSavedPlans() {
    const list = getSavedPlans();
    if (list.length === 0) {
      $("savedPlansList").innerHTML = `<p class="muted small">No saved plans yet. Click <strong>Save Plan</strong> to store snapshots locally.</p>`;
      return;
    }
    $("savedPlansList").innerHTML = list.map((p, i) => `
      <div class="saved-item">
        <div>
          <strong>${p.name}</strong>
          <div class="muted small">${p.summary}</div>
        </div>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn btn-secondary btn-xs" data-load-plan="${i}">Load</button>
          <button type="button" class="btn btn-secondary btn-xs" data-del-plan="${i}">Delete</button>
        </div>
      </div>
    `).join("");

    document.querySelectorAll("[data-load-plan]").forEach((b) => {
      b.addEventListener("click", () => {
        const p = getSavedPlans()[+b.dataset.loadPlan];
        if (!p) return;
        loadPreset(p.presetKey);
        $("ueAov").value = p.inputs.aov;
        $("ueCogsPct").value = p.inputs.cogsPct;
        $("ueCodShare").value = p.inputs.codShare;
        $("ueCodRto").value = p.inputs.codRto;
        $("mpBudget").value = p.plan.budget;
        $("splitMetaTof").value = p.plan.splits.metaTof;
        $("splitMetaBof").value = p.plan.splits.metaBof;
        $("splitGoogleSearch").value = p.plan.splits.gSearch;
        $("splitGooglePmax").value = p.plan.splits.gPmax;
        recalculateAll();
        showToast("Loaded plan: " + p.name);
      });
    });

    document.querySelectorAll("[data-del-plan]").forEach((b) => {
      b.addEventListener("click", () => {
        const arr = getSavedPlans();
        arr.splice(+b.dataset.delPlan, 1);
        setSavedPlans(arr);
        renderSavedPlans();
        showToast("Deleted saved plan");
      });
    });
  }

  function saveCurrentPlan() {
    const label = window.ADPULSE_PRESETS[state.presetKey].label.split("—")[0].trim();
    const name = prompt("Name this media plan:", `${label} (${fmtMoney(+$("mpBudget").value || 0)})`);
    if (!name || !name.trim()) return;
    const ue = M.calcUnitEconomics(readInputs());
    const sim = M.simulateFunnel(ue, readPlan());
    const arr = getSavedPlans();
    arr.unshift({
      name: name.trim(),
      presetKey: state.presetKey,
      inputs: readInputs(),
      plan: readPlan(),
      summary: `Delivered ROAS: ${sim.deliveredRoas.toFixed(2)}x · Net: ${fmtMoney(sim.netProfit)}`
    });
    setSavedPlans(arr.slice(0, 12));
    renderSavedPlans();
    showToast("Saved plan to browser storage");
  }

  // Navigation & Theme
  const titles = {
    overview: "Overview Dashboard",
    "unit-economics": "Unit Economics & RTO",
    "media-plan": "Media Plan & Saved Plans",
    "creative-lab": "Creative Fatigue Lab",
    "utm-brief": "UTM Validator & Briefs"
  };

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-item").forEach((b) => { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      $("tab-" + btn.dataset.tab).classList.add("active");
      $("viewTitle").textContent = titles[btn.dataset.tab] || "AdPulse";
      $("sidebar").classList.remove("open");
    });
  });

  $("btnOpenDrawer").addEventListener("click", () => $("sidebar").classList.add("open"));
  $("btnCloseDrawer").addEventListener("click", () => $("sidebar").classList.remove("open"));

  const syncThemeLabel = () => {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    $("btnThemeToggle").textContent = isLight ? "Theme: Light" : "Theme: Dark";
  };
  syncThemeLabel();
  $("btnThemeToggle").addEventListener("click", () => {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    if (isLight) {
      document.documentElement.removeAttribute("data-theme");
      try { localStorage.setItem("adpulse_theme", "dark"); } catch {}
    } else {
      document.documentElement.setAttribute("data-theme", "light");
      try { localStorage.setItem("adpulse_theme", "light"); } catch {}
    }
    syncThemeLabel();
  });

  $("verticalPreset").addEventListener("change", (e) => loadPreset(e.target.value));
  document.querySelectorAll("input").forEach((inp) => inp.addEventListener("input", recalculateAll));
  $("btnSavePlan").addEventListener("click", saveCurrentPlan);
  $("btnSavePlanInline").addEventListener("click", saveCurrentPlan);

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
      showToast("Loaded creative diagnostic sample");
    });
  });

  $("btnCopyUtm").addEventListener("click", () => {
    navigator.clipboard.writeText($("utmPreview").textContent);
    showToast("Tracking URL copied to clipboard");
  });

  $("btnCopyBrief").addEventListener("click", () => {
    const ue = M.calcUnitEconomics(readInputs());
    const sim = M.simulateFunnel(ue, readPlan());
    const presetLabel = window.ADPULSE_PRESETS[state.presetKey].label;
    const md = [
      `# AdPulse Media Plan Brief — ${presetLabel}`,
      `- **Monthly Media Budget:** ${fmtMoney(sim.budget)} (All-in Cash w/ GST: ${fmtMoney(sim.totalAdCash)})`,
      `- **AOV / Deal Value:** ${fmtMoney(ue.aov)} | **Max Platform CPA:** ${fmtMoney(ue.maxCpa)}`,
      `- **Platform Break-Even ROAS:** ${isFinite(ue.platformBeRoas) ? ue.platformBeRoas.toFixed(2) + "x" : "N/A"} | **Delivered Break-Even ROAS:** ${isFinite(ue.deliveredBeRoas) ? ue.deliveredBeRoas.toFixed(2) + "x" : "N/A"}`,
      `- **Projected Funnel:** ${fmtInt(sim.impr)} Impr → ${fmtInt(sim.clicks)} Clicks → ${fmtInt(sim.rawConv)} Orders/Leads → ${fmtInt(sim.finalDeals)} Delivered/Closed`,
      `- **Projected Delivered ROAS:** ${sim.deliveredRoas.toFixed(2)}x | **Est. Net Contribution:** ${fmtMoney(sim.netProfit)}`
    ].join("\n");
    navigator.clipboard.writeText(md);
    showToast("Media Plan Brief copied as Markdown");
  });

  $("btnPrintBrief").addEventListener("click", () => window.print());

  loadPreset("india_d2c_beauty");
  renderSavedPlans();
})();
