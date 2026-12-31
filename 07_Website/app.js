/* ==========================================================================
   From First Order to Loyal Customer — Interactive Report Controller
   Reads strictly from window.UK_RETAIL_DATA and window.UK_RETAIL_COPY
   ========================================================================== */

(function () {
  'use strict';

  const DATA = window.UK_RETAIL_DATA;
  const COPY = window.UK_RETAIL_COPY;
  if (!DATA || !COPY) return;

  const COLORS = {
    ink: '#1A1A1A',
    inkSecondary: '#3E3B37',
    inkMuted: '#6C665E',
    rule: '#E3DDD3',
    ruleMedium: '#C9C1B6',
    claret: '#8B1E3F',
    claretSoft: '#F6EAEE',
    pine: '#1B4D3E',
    pineSoft: '#E8F1EE',
    slate: '#2D4A63',
    ochre: '#9A6B2F',
    tinted: '#F3EFE8'
  };

  /* -------------------- Formatting & Math Helpers -------------------- */
  const fmtInt = (n) => Math.round(n).toLocaleString('en-GB');
  const fmtGbp = (n, decimals = 0) => {
    const abs = Math.abs(n);
    const s = abs.toLocaleString('en-GB', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
    return (n < 0 ? '-\u00A3' : '\u00A3') + s;
  };
  const fmtPct = (r, d = 1) => (r * 100).toFixed(d) + '%';
  const fmtPp = (r, d = 1) => (r * 100).toFixed(d) + ' pp';

  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const a = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * a);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
    return sign * y;
  }
  const normalCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
  const Z_ALPHA = 1.959963984540054;
  const Z_BETA = 0.8416212335729143;

  function calcPower(nPerArm, p0, lift) {
    const q = Math.min(0.999, p0 + lift);
    const m = (p0 + q) / 2;
    const se0 = Math.sqrt((2 * m * (1 - m)) / nPerArm);
    const se1 = Math.sqrt((p0 * (1 - p0) + q * (1 - q)) / nPerArm);
    if (se1 <= 0) return 0;
    return normalCdf((lift - Z_ALPHA * se0) / se1) + normalCdf((-lift - Z_ALPHA * se0) / se1);
  }

  function calcRequiredPerArm(p0, lift) {
    const q = Math.min(0.999, p0 + lift);
    const m = (p0 + q) / 2;
    const num = Z_ALPHA * Math.sqrt(2 * m * (1 - m)) + Z_BETA * Math.sqrt(p0 * (1 - p0) + q * (1 - q));
    return Math.ceil(Math.pow(num / lift, 2));
  }

  /* -------------------- Tooltip -------------------- */
  const tooltipEl = document.getElementById('chart-tooltip');
  function showTooltip(evt, html) {
    tooltipEl.innerHTML = html;
    tooltipEl.classList.add('visible');
    tooltipEl.setAttribute('aria-hidden', 'false');
    moveTooltip(evt);
  }
  function moveTooltip(evt) {
    const pad = 14;
    let x = evt.clientX + pad;
    let y = evt.clientY + pad;
    const rect = tooltipEl.getBoundingClientRect();
    if (x + rect.width > window.innerWidth - 10) x = evt.clientX - rect.width - pad;
    if (y + rect.height > window.innerHeight - 10) y = evt.clientY - rect.height - pad;
    tooltipEl.style.left = x + 'px';
    tooltipEl.style.top = y + 'px';
  }
  function hideTooltip() {
    tooltipEl.classList.remove('visible');
    tooltipEl.setAttribute('aria-hidden', 'true');
  }

  function bindTooltips(container) {
    container.querySelectorAll('[data-tip]').forEach((el) => {
      el.addEventListener('mouseenter', (e) => showTooltip(e, el.getAttribute('data-tip')));
      el.addEventListener('mousemove', moveTooltip);
      el.addEventListener('mouseleave', hideTooltip);
    });
  }

  /* -------------------- Masthead & Executive Strip -------------------- */
  function renderMasthead() {
    document.getElementById('report-title').textContent = COPY.title;
    document.getElementById('report-deck').textContent = COPY.subtitle;

    const r90 = DATA.repeat.find((d) => d.horizon === 90);
    const baseCap = DATA.sensitivity.find((d) => d.cap === 1000);
    const timing = DATA.timing[0];
    const pwr5 = DATA.power.find((d) => Math.abs(d.lift - 0.05) < 1e-6);

    const kpis = [
      {
        label: 'Recommended Pilot Reserve',
        value: '\u00A33,256',
        cls: 'pos',
        note: '\u00A36,744 held back \u00B7 296 offers + 296 holdout'
      },
      {
        label: '90-Day Repeat Rate',
        value: fmtPct(r90.rate, 1),
        cls: '',
        note: `${fmtInt(r90.repeats)} of ${fmtInt(r90.eligible)} \u00B7 95% CI ${fmtPct(r90.low95, 1)}\u2013${fmtPct(r90.high95, 1)}`
      },
      {
        label: 'Median Repeat Gap',
        value: `${timing.median_days.toFixed(1)} d`,
        cls: '',
        note: `${timing.median_within180.toFixed(0)} d median within 180-day window`
      },
      {
        label: 'Top 10% Sales Share',
        value: fmtPct(baseCap.top10, 1),
        cls: '',
        note: `After separating ${5334 - baseCap.buyers} wholesale proxy accounts`
      },
      {
        label: 'Pilot Power (5 pp Lift)',
        value: fmtPct(pwr5.available_power, 1),
        cls: 'neg',
        note: `Confirmatory test needs ${fmtInt(pwr5.required)} buyers`
      }
    ];

    document.getElementById('executive-strip').innerHTML = kpis
      .map(
        (k) => `
      <div class="kf-item">
        <span class="kf-label">${k.label}</span>
        <span class="kf-value ${k.cls}">${k.value}</span>
        <span class="kf-note">${k.note}</span>
      </div>`
      )
      .join('');
  }

  /* -------------------- Editorial Copy Helpers -------------------- */
  function renderSectionHeader(elId, moduleNum, sec, includeInsights) {
    const el = document.getElementById(elId);
    const insightsHtml = includeInsights
      ? `<div class="insight-stack">${sec.insights
          .map((i) => `<div class="insight-item"><h4>${i.heading}</h4><p>${i.text}</p></div>`)
          .join('')}</div>`
      : '';
    el.innerHTML = `
      <div class="module-kicker">Module ${moduleNum} &middot; ${sec.topic}</div>
      <h2 class="module-headline">${sec.title}</h2>
      <p class="module-standfirst">${sec.summary}</p>
      <div class="highlight-callout">
        <strong>${sec.highlight}</strong>
        <span>${sec.caption}</span>
      </div>
      ${insightsHtml}
    `;
  }

  function renderInsightsGrid(elId, sec) {
    document.getElementById(elId).innerHTML = sec.insights
      .map((i) => `<div class="insight-item"><h4>${i.heading}</h4><p>${i.text}</p></div>`)
      .join('');
  }

  /* -------------------- MODULE 01: Decision Brief & Data Audit -------------------- */
  function renderModule01() {
    const sec = COPY.sections[0];
    renderSectionHeader('copy-01', '01', sec, true);

    // Budget Decision SVG
    const decisionRows = [
      { label: 'Pilot now (Recommended)', committed: 3256, uncommitted: 6744, offers: '296 offers · 296 holdout', color: COLORS.pine },
      { label: 'Conditional rollout (If validated)', committed: 6523, uncommitted: 3477, offers: '593 offers · full audience', color: COLORS.slate }
    ];
    const W = 540, H = 165, padL = 10, padR = 14, barW = W - padL - padR;
    let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    decisionRows.forEach((r, idx) => {
      const y = 26 + idx * 72;
      const wCommit = (r.committed / 10000) * barW;
      const wUncom = (r.uncommitted / 10000) * barW;
      svg += `
        <text x="${padL}" y="${y - 8}" font-size="12" font-weight="600" fill="${COLORS.ink}">${r.label}</text>
        <text x="${W - padR}" y="${y - 8}" text-anchor="end" font-size="11" fill="${COLORS.inkMuted}">${r.offers}</text>
        <rect x="${padL}" y="${y}" width="${wCommit}" height="24" rx="2" fill="${r.color}"
              data-tip="<strong>${r.label}</strong><br/>Max reserve: ${fmtGbp(r.committed)} (${((r.committed/10000)*100).toFixed(1)}% of cap)"/>
        <rect x="${padL + wCommit}" y="${y}" width="${wUncom}" height="24" rx="2" fill="${COLORS.tinted}" stroke="${COLORS.ruleMedium}" stroke-width="0.75"
              data-tip="<strong>Uncommitted Cash</strong><br/>Retained: ${fmtGbp(r.uncommitted)} (${((r.uncommitted/10000)*100).toFixed(1)}% of cap)"/>
        <text x="${padL + 8}" y="${y + 16}" font-size="11" font-weight="700" fill="#FAF8F5">${fmtGbp(r.committed)} max</text>
        <text x="${padL + wCommit + wUncom - 8}" y="${y + 16}" text-anchor="end" font-size="11" font-weight="600" fill="${COLORS.inkMuted}">${fmtGbp(r.uncommitted)} held back</text>
      `;
    });
    svg += `</svg>`;
    const dStage = document.getElementById('chart-01-decision');
    dStage.innerHTML = svg;
    bindTooltips(dStage);

    // Decision table from Web_Copy.json
    const cols = Object.keys(sec.table[0]);
    document.getElementById('table-01-decision').innerHTML = `
      <table class="data-table">
        <thead><tr>${cols.map((c, i) => `<th class="${i > 0 ? 'num' : ''}">${c}</th>`).join('')}</tr></thead>
        <tbody>
          ${sec.table
            .map(
              (row, idx) => `<tr class="${idx === 0 ? 'row-highlight' : ''}">
                ${cols.map((c, i) => `<td class="${i > 0 ? 'num' : ''}">${row[c]}</td>`).join('')}
              </tr>`
            )
            .join('')}
        </tbody>
      </table>`;

    // Audit funnel SVG
    const totalRaw = DATA.audit.reduce((acc, a) => acc + a.lines, 0);
    const labelMap = {
      '01 repeated sheet coverage': 'Repeated sheet overlap',
      '02 partial final day': 'Partial final day (9 Dec 2011)',
      '03 overseas': 'Non-UK / overseas orders',
      '04 cancellation or nonpositive units': 'Cancellations & qty \u2264 0',
      '05 anonymous': 'Anonymous (missing ID)',
      '06 nonstandard SKU': 'Non-merchandise / fee SKUs',
      '07 nonpositive price': 'Unit price \u2264 \u00A30',
      '08 merchandise': 'Clean UK merchandise lines'
    };
    const AW = 540, AH = 258, aL = 178, aR = 78, aBarW = AW - aL - aR;
    let asvg = `<svg viewBox="0 0 ${AW} ${AH}" aria-hidden="true">`;
    DATA.audit.forEach((row, i) => {
      const y = 14 + i * 30;
      const isClean = row.reason.startsWith('08');
      const w = Math.max(2, (row.lines / totalRaw) * aBarW);
      const lbl = labelMap[row.reason] || row.reason;
      asvg += `
        <text x="${aL - 10}" y="${y + 14}" text-anchor="end" font-size="11" font-weight="${isClean ? '700' : '500'}" fill="${isClean ? COLORS.pine : COLORS.inkSecondary}">${lbl}</text>
        <rect x="${aL}" y="${y + 3}" width="${aBarW}" height="15" rx="2" fill="${COLORS.tinted}"/>
        <rect x="${aL}" y="${y + 3}" width="${w}" height="15" rx="2" fill="${isClean ? COLORS.pine : COLORS.claret}" opacity="${isClean ? 1 : 0.72}"
              data-tip="<strong>${lbl}</strong><br/>${fmtInt(row.lines)} lines (${fmtPct(row.share, 2)} of raw)"/>
        <text x="${aL + aBarW + 8}" y="${y + 14}" font-size="11" font-weight="${isClean ? '700' : '500'}" fill="${isClean ? COLORS.pine : COLORS.inkMuted}">${fmtInt(row.lines)}</text>
      `;
    });
    asvg += `</svg>`;
    const aStage = document.getElementById('chart-01-audit');
    aStage.innerHTML = asvg;
    bindTooltips(aStage);

    document.getElementById('metrics-01-audit').innerHTML = `
      <div class="mini-stat"><span class="mini-stat-label">Raw UCI Rows</span><span class="mini-stat-val">${fmtInt(totalRaw)}</span><span class="mini-stat-sub">Two workbook sheets</span></div>
      <div class="mini-stat"><span class="mini-stat-label">Clean UK Merchandise</span><span class="mini-stat-val pos">710,655</span><span class="mini-stat-sub">66.6% retained before wholesale split</span></div>
      <div class="mini-stat"><span class="mini-stat-label">Retail-proxy buyers</span><span class="mini-stat-val">5,228</span><span class="mini-stat-sub">106 wholesale proxy separated</span></div>
    `;

    document.getElementById('footer-01').innerHTML =
      `<span>Source: UCI Online Retail II (UK subset) &amp; audited scenario model (<code>analytics.json</code>). Pilot and rollout are mutually exclusive uses of the same reachable audience.</span>`;

    // Toggle buttons
    document.querySelectorAll('[data-m01-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-m01-view');
        document.querySelectorAll('[data-m01-view]').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('m01-panel-decision').classList.toggle('hidden', view !== 'decision');
        document.getElementById('m01-panel-audit').classList.toggle('hidden', view !== 'audit');
        document.getElementById('chart-title-01').textContent =
          view === 'decision' ? 'Quarterly \u00A310,000 Budget Decision' : 'Transaction Cleaning & Scope Audit';
        document.getElementById('chart-sub-01').textContent =
          view === 'decision'
            ? 'Alternative uses of the same 593 reachable large-basket customers under a \u00A310,000 liability cap'
            : 'Sequential exclusion from 1,067,371 raw UCI rows to 710,655 clean UK merchandise lines';
      });
    });
  }

  /* -------------------- MODULE 02: Retention & Cohorts -------------------- */
  function renderModule02() {
    const sec = COPY.sections[1];
    renderSectionHeader('copy-02', '02', sec, false);
    renderInsightsGrid('insights-02', sec);

    // Panel A: Cumulative repeat curve
    const W = 480, H = 250, pL = 44, pR = 24, pT = 20, pB = 38;
    const cW = W - pL - pR, cH = H - pT - pB;
    const xs = [30, 60, 90, 180];
    const xPos = (h) => pL + (xs.indexOf(h) / (xs.length - 1)) * cW;
    const yPos = (r) => pT + (1 - r / 0.72) * cH;

    let svgA = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    [0, 0.2, 0.4, 0.6].forEach((tick) => {
      const y = yPos(tick);
      svgA += `<line x1="${pL}" y1="${y}" x2="${W - pR}" y2="${y}" stroke="${COLORS.rule}" stroke-dasharray="${tick === 0 ? '' : '3,3'}"/>
               <text x="${pL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="${COLORS.inkMuted}">${Math.round(tick * 100)}%</text>`;
    });

    // CI ribbon
    const upperPts = DATA.repeat.map((d) => `${xPos(d.horizon)},${yPos(d.high95)}`).join(' ');
    const lowerPts = [...DATA.repeat].reverse().map((d) => `${xPos(d.horizon)},${yPos(d.low95)}`).join(' ');
    svgA += `<polygon points="${upperPts} ${lowerPts}" fill="${COLORS.pine}" opacity="0.14"/>`;

    const linePts = DATA.repeat.map((d) => `${xPos(d.horizon)},${yPos(d.rate)}`).join(' ');
    svgA += `<polyline points="${linePts}" fill="none" stroke="${COLORS.pine}" stroke-width="2.6"/>`;

    DATA.repeat.forEach((d) => {
      const cx = xPos(d.horizon), cy = yPos(d.rate);
      const isFocus = d.horizon === 90;
      svgA += `
        <circle cx="${cx}" cy="${cy}" r="${isFocus ? 6 : 4.5}" fill="${isFocus ? COLORS.claret : COLORS.pine}" stroke="#FFFFFF" stroke-width="1.8"
                data-tip="<strong>${d.horizon}-Day Repeat Rate</strong><br/>${fmtPct(d.rate, 2)} (${fmtInt(d.repeats)} / ${fmtInt(d.eligible)})<br/>95% CI: ${fmtPct(d.low95, 1)}\u2013${fmtPct(d.high95, 1)}"/>
        <text x="${cx}" y="${cy - 12}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${isFocus ? COLORS.claret : COLORS.ink}" paint-order="stroke" stroke="#FFFFFF" stroke-width="3.5">${fmtPct(d.rate, 1)}</text>
        <text x="${cx}" y="${H - 14}" text-anchor="middle" font-size="11" font-weight="${isFocus ? '700' : '500'}" fill="${isFocus ? COLORS.claret : COLORS.inkMuted}">${d.horizon}d</text>
      `;
    });
    svgA += `</svg>`;
    const curveEl = document.getElementById('chart-02-curve');
    curveEl.innerHTML = svgA;
    bindTooltips(curveEl);

    // Panel B: 90-day repeat by basket tier
    const tierOrder = ['Under 100', '100 to under 300', '300 or more'];
    const tierLabels = { 'Under 100': 'Under \u00A3100', '100 to under 300': '\u00A3100 to <\u00A3300', '300 or more': '\u00A3300 or more' };
    const b90 = tierOrder.map((t) => DATA.baskets.find((d) => d.category === t && d.horizon === 90));

    let svgB = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    [0, 0.2, 0.4, 0.6].forEach((tick) => {
      const y = yPos(tick);
      svgB += `<line x1="${pL}" y1="${y}" x2="${W - pR}" y2="${y}" stroke="${COLORS.rule}" stroke-dasharray="${tick === 0 ? '' : '3,3'}"/>
               <text x="${pL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="${COLORS.inkMuted}">${Math.round(tick * 100)}%</text>`;
    });
    const colW = cW / b90.length;
    b90.forEach((d, i) => {
      const bw = 64;
      const x = pL + i * colW + (colW - bw) / 2;
      const y = yPos(d.rate);
      const h = yPos(0) - y;
      const cx = x + bw / 2;
      const isTop = d.category === '300 or more';
      svgB += `
        <rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="2" fill="${isTop ? COLORS.claret : COLORS.slate}" opacity="${isTop ? 0.92 : 0.78}"
              data-tip="<strong>${tierLabels[d.category]}</strong><br/>90-day repeat: ${fmtPct(d.rate, 1)} (${fmtInt(d.repeats)} / ${fmtInt(d.eligible)})<br/>95% CI: ${fmtPct(d.low95, 1)}\u2013${fmtPct(d.high95, 1)}"/>
        <line x1="${cx}" y1="${yPos(d.high95)}" x2="${cx}" y2="${yPos(d.low95)}" stroke="${COLORS.ink}" stroke-width="1.5"/>
        <line x1="${cx - 5}" y1="${yPos(d.high95)}" x2="${cx + 5}" y2="${yPos(d.high95)}" stroke="${COLORS.ink}" stroke-width="1.5"/>
        <line x1="${cx - 5}" y1="${yPos(d.low95)}" x2="${cx + 5}" y2="${yPos(d.low95)}" stroke="${COLORS.ink}" stroke-width="1.5"/>
        <text x="${cx}" y="${yPos(d.high95) - 7}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${isTop ? COLORS.claret : COLORS.ink}">${fmtPct(d.rate, 1)}</text>
        <text x="${cx}" y="${H - 14}" text-anchor="middle" font-size="11" fill="${COLORS.inkSecondary}">${tierLabels[d.category]}</text>
      `;
    });
    svgB += `</svg>`;
    const basketEl = document.getElementById('chart-02-baskets');
    basketEl.innerHTML = svgB;
    bindTooltips(basketEl);

    // Timing & Association Strip
    const timing = DATA.timing[0];
    const assoc = DATA.association[0];
    document.getElementById('metrics-02-timing').innerHTML = `
      <div class="mini-stat"><span class="mini-stat-label">Median Repeat Gap</span><span class="mini-stat-val">${timing.median_days.toFixed(1)} days</span><span class="mini-stat-sub">75th pct: ${timing.p75_days.toFixed(0)} days (all returners)</span></div>
      <div class="mini-stat"><span class="mini-stat-label">Within 180-Day Window</span><span class="mini-stat-val">${timing.median_within180.toFixed(0)} days</span><span class="mini-stat-sub">75th pct: ${timing.p75_within180.toFixed(0)} days (fully observed)</span></div>
      <div class="mini-stat"><span class="mini-stat-label">Basket Separation</span><span class="mini-stat-val pos">+21.6 pp</span><span class="mini-stat-sub">\u00A3300+ (52.0%) vs. <\u00A3100 (30.5%)</span></div>
      <div class="mini-stat"><span class="mini-stat-label">Chi-Square Association</span><span class="mini-stat-val">V = ${assoc.cramers_v.toFixed(3)}</span><span class="mini-stat-sub">\u03C7\u00B2 = ${assoc.chi2.toFixed(1)}, df = ${assoc.df}, p < 0.001</span></div>
    `;

    // Heatmap View (age_month 1..12)
    const cohortKeys = [
      ...new Set(DATA.monthly.filter((m) => m.age_month >= 1 && m.age_month <= 12).map((m) => m.cohort))
    ].sort();
    const byCohortAge = {};
    const cohortSize = {};
    DATA.monthly.forEach((m) => {
      if (m.age_month === 0) cohortSize[m.cohort] = m.eligible;
      byCohortAge[`${m.cohort}|${m.age_month}`] = m;
    });
    const ages = Array.from({ length: 12 }, (_, i) => i + 1);
    const heatBg = (rate) => {
      if (rate >= 0.45) return { bg: '#1B4D3E', fg: '#FAF8F5' };
      if (rate >= 0.34) return { bg: '#3F7D6A', fg: '#FAF8F5' };
      if (rate >= 0.25) return { bg: '#7CB3A0', fg: '#1A1A1A' };
      if (rate >= 0.17) return { bg: '#BBD9CE', fg: '#1A1A1A' };
      if (rate >= 0.10) return { bg: '#E3EFEA', fg: '#1A1A1A' };
      return { bg: '#F3EFE8', fg: '#6C665E' };
    };
    let hHtml = `<table class="heatmap-table"><thead><tr><th class="cohort-col">Cohort</th><th>Buyers</th>${ages.map((a) => `<th>M+${a}</th>`).join('')}</tr></thead><tbody>`;
    cohortKeys.forEach((c) => {
      hHtml += `<tr><td class="cohort-label">${c}</td><td class="cohort-size">${fmtInt(cohortSize[c] || 0)}</td>`;
      ages.forEach((a) => {
        const cell = byCohortAge[`${c}|${a}`];
        if (!cell) {
          hHtml += `<td class="heatmap-cell empty">\u2014</td>`;
        } else {
          const st = heatBg(cell.rate);
          hHtml += `<td class="heatmap-cell" style="background:${st.bg};color:${st.fg}"
            data-tip="<strong>Cohort ${c} \u00B7 M+${a}</strong><br/>Active: ${fmtInt(cell.active)} / ${fmtInt(cell.eligible)} (${fmtPct(cell.rate, 1)})">${(cell.rate * 100).toFixed(0)}%</td>`;
        }
      });
      hHtml += `</tr>`;
    });
    hHtml += `</tbody></table>`;
    const heatEl = document.getElementById('chart-02-heatmap');
    heatEl.innerHTML = hHtml;
    bindTooltips(heatEl);

    // 90-day Stability Chart
    const c90 = DATA.cohorts.filter((c) => c.horizon === 90 && c.eligible > 0);
    const SW = 980, SH = 260, spL = 48, spR = 148, spT = 22, spB = 46;
    const scW = SW - spL - spR, scH = SH - spT - spB;
    const sx = (i) => spL + (i / (c90.length - 1)) * scW;
    const sy = (r) => spT + (1 - r / 0.72) * scH;
    const overall90 = DATA.repeat.find((d) => d.horizon === 90).rate;
    const omit90 = DATA.robustness.find((r) => r.variant.includes('90')).rate;

    let ssvg = `<svg viewBox="0 0 ${SW} ${SH}" aria-hidden="true">`;
    [0, 0.2, 0.4, 0.6].forEach((tick) => {
      const y = sy(tick);
      ssvg += `<line x1="${spL}" y1="${y}" x2="${SW - spR}" y2="${y}" stroke="${COLORS.rule}" stroke-dasharray="${tick === 0 ? '' : '3,3'}"/>
               <text x="${spL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="${COLORS.inkMuted}">${Math.round(tick * 100)}%</text>`;
    });
    // Reference lines with FT-style right-margin direct labels
    ssvg += `
      <line x1="${spL}" y1="${sy(overall90)}" x2="${SW - spR}" y2="${sy(overall90)}" stroke="${COLORS.pine}" stroke-width="1.3" stroke-dasharray="5,4"/>
      <text x="${SW - spR + 8}" y="${sy(overall90) + 4}" text-anchor="start" font-size="10.5" font-weight="600" fill="${COLORS.pine}">Overall 90d: ${fmtPct(overall90, 1)}</text>
      <line x1="${spL}" y1="${sy(omit90)}" x2="${SW - spR}" y2="${sy(omit90)}" stroke="${COLORS.claret}" stroke-width="1.3" stroke-dasharray="5,4"/>
      <text x="${SW - spR + 8}" y="${sy(omit90) + 4}" text-anchor="start" font-size="10.5" font-weight="600" fill="${COLORS.claret}">Excl. first 90d: ${fmtPct(omit90, 1)}</text>
    `;
    const stabPts = c90.map((d, i) => `${sx(i)},${sy(d.rate)}`).join(' ');
    ssvg += `<polyline points="${stabPts}" fill="none" stroke="${COLORS.slate}" stroke-width="1.8" opacity="0.75"/>`;
    c90.forEach((d, i) => {
      const x = sx(i), y = sy(d.rate);
      const isOpening = i < 3;
      ssvg += `
        <line x1="${x}" y1="${sy(d.high95)}" x2="${x}" y2="${sy(d.low95)}" stroke="${isOpening ? COLORS.claret : COLORS.slate}" stroke-width="1.4" opacity="0.65"/>
        <circle cx="${x}" cy="${y}" r="4.5" fill="${isOpening ? COLORS.claret : COLORS.slate}" stroke="#FFFFFF" stroke-width="1.4"
                data-tip="<strong>Cohort ${d.category}</strong><br/>90-day repeat: ${fmtPct(d.rate, 1)} (${fmtInt(d.repeats)} / ${fmtInt(d.eligible)})<br/>95% CI: ${fmtPct(d.low95, 1)}\u2013${fmtPct(d.high95, 1)}"/>
      `;
      if (i % 3 === 0 || i === c90.length - 1) {
        ssvg += `<text x="${x}" y="${SH - 16}" text-anchor="middle" font-size="10" fill="${COLORS.inkMuted}">${d.category}</text>`;
      }
    });
    ssvg += `</svg>`;
    const stabEl = document.getElementById('chart-02-stability');
    stabEl.innerHTML = ssvg;
    bindTooltips(stabEl);

    const omit180 = DATA.robustness.find((r) => r.variant.includes('180'));
    const omit90Obj = DATA.robustness.find((r) => r.variant.includes('90'));
    document.getElementById('metrics-02-robustness').innerHTML = `
      <div class="mini-stat"><span class="mini-stat-label">All Eligible Cohorts</span><span class="mini-stat-val">${fmtPct(overall90, 1)}</span><span class="mini-stat-sub">Includes Dec 2009 left-censored base</span></div>
      <div class="mini-stat"><span class="mini-stat-label">First 90 Days Omitted</span><span class="mini-stat-val neg">${fmtPct(omit90Obj.rate, 1)}</span><span class="mini-stat-sub">${fmtInt(omit90Obj.repeats)} / ${fmtInt(omit90Obj.eligible)} buyers</span></div>
      <div class="mini-stat"><span class="mini-stat-label">First 180 Days Omitted</span><span class="mini-stat-val neg">${fmtPct(omit180.rate, 1)}</span><span class="mini-stat-sub">${fmtInt(omit180.repeats)} / ${fmtInt(omit180.eligible)} buyers</span></div>
    `;

    document.getElementById('footer-02').innerHTML =
      `<span>Source: Audited UK B2C retail cohort tables (<code>analytics.json</code>). Same-day invoices are combined into shopping days; each horizon excludes right-censored entrants.</span>`;

    // View toggle
    document.querySelectorAll('[data-m02-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-m02-view');
        document.querySelectorAll('[data-m02-view]').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('m02-panel-horizons').classList.toggle('hidden', view !== 'horizons');
        document.getElementById('m02-panel-heatmap').classList.toggle('hidden', view !== 'heatmap');
        document.getElementById('m02-panel-stability').classList.toggle('hidden', view !== 'stability');
      });
    });
  }

  /* -------------------- MODULE 03: Customer Value & Wholesale Separation -------------------- */
  function renderModule03() {
    const sec = COPY.sections[2];
    renderSectionHeader('copy-03', '03', sec, false);
    renderInsightsGrid('insights-03', sec);

    const actions = {
      Core: { label: 'Protect \u00B7 no voucher', cls: 'pill-pine' },
      'Large basket': { label: 'Priority pilot (\u00A310)', cls: 'pill-claret' },
      'At risk': { label: 'Viable at 45% margin', cls: 'pill-neutral' },
      New: { label: 'Product guidance', cls: 'pill-neutral' },
      Other: { label: 'Routine service', cls: 'pill-neutral' },
      'Wholesale proxy': { label: 'Separate B2B terms', cls: 'pill-neutral' }
    };

    function renderSensitivity(cap) {
      const row = DATA.sensitivity.find((s) => s.cap === cap);
      const removed = 5334 - row.buyers;
      document.getElementById('m03-sensitivity-strip').innerHTML = `
        <div class="mini-stat"><span class="mini-stat-label">Retail-proxy buyers</span><span class="mini-stat-val">${fmtInt(row.buyers)}</span><span class="mini-stat-sub">${removed === 0 ? 'Unfiltered UK universe' : `${removed} wholesale proxy removed`}</span></div>
        <div class="mini-stat"><span class="mini-stat-label">Mean Invoice (AOV)</span><span class="mini-stat-val">${fmtGbp(row.aov, 0)}</span><span class="mini-stat-sub">${fmtInt(row.invoices)} clean invoices</span></div>
        <div class="mini-stat"><span class="mini-stat-label">Gross Retail Sales</span><span class="mini-stat-val">${fmtGbp(row.sales_gbp / 1e6, 2)}m</span><span class="mini-stat-sub">${row.frequency.toFixed(2)} invoices / buyer</span></div>
        <div class="mini-stat"><span class="mini-stat-label">Top 10% Sales Share</span><span class="mini-stat-val">${fmtPct(row.top10, 1)}</span><span class="mini-stat-sub">Top 20%: ${fmtPct(row.top20, 1)}</span></div>
        <div class="mini-stat"><span class="mini-stat-label">90-Day Repeat Rate</span><span class="mini-stat-val pos">${fmtPct(row.repeat90, 1)}</span><span class="mini-stat-sub">Stable across 500\u20132,000 cap</span></div>
      `;
    }

    function renderSegments(includeWholesale) {
      const segOrder = ['Core', 'Wholesale proxy', 'Large basket', 'At risk', 'Other', 'New'];
      const list = segOrder
        .map((name) => DATA.segments.find((s) => s.segment === name))
        .filter((s) => s && (includeWholesale || s.segment !== 'Wholesale proxy'));

      const maxSales = Math.max(...list.map((s) => s.sales_gbp));
      const W = 500, rowH = 38, H = list.length * rowH + 22;
      const pL = 112, pR = 84, barW = W - pL - pR;
      let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
      list.forEach((s, i) => {
        const y = 12 + i * rowH;
        const w = Math.max(4, (s.sales_gbp / maxSales) * barW);
        const fill =
          s.segment === 'Large basket'
            ? COLORS.claret
            : s.segment === 'Core'
            ? COLORS.pine
            : s.segment === 'Wholesale proxy'
            ? COLORS.ochre
            : COLORS.slate;
        svg += `
          <text x="${pL - 10}" y="${y + 15}" text-anchor="end" font-size="11.5" font-weight="${s.segment === 'Large basket' || s.segment === 'Core' ? '700' : '500'}" fill="${COLORS.ink}">${s.segment}</text>
          <rect x="${pL}" y="${y + 3}" width="${barW}" height="18" rx="2" fill="${COLORS.tinted}"/>
          <rect x="${pL}" y="${y + 3}" width="${w}" height="18" rx="2" fill="${fill}"
                data-tip="<strong>${s.segment}</strong><br/>Sales: ${fmtGbp(s.sales_gbp)}<br/>Customers: ${fmtInt(s.customers)}<br/>Mean invoice: ${fmtGbp(s.aov)}<br/>Avg spend/buyer: ${fmtGbp(s.spend)}"/>
          <text x="${pL + barW + 8}" y="${y + 16}" font-size="11" font-weight="600" fill="${COLORS.inkSecondary}">${fmtGbp(s.sales_gbp / 1000, 0)}k</text>
        `;
      });
      svg += `</svg>`;
      const stage = document.getElementById('chart-03-segments');
      stage.innerHTML = svg;
      bindTooltips(stage);

      document.getElementById('table-03-segments').innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>Segment</th>
              <th class="num">Buyers</th>
              <th class="num">Mean Inv.</th>
              <th class="num">Sales</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map((s) => {
                const act = actions[s.segment] || { label: '\u2014', cls: 'pill-neutral' };
                const rowCls = s.segment === 'Large basket' ? 'row-highlight' : s.segment === 'Wholesale proxy' ? 'row-muted' : '';
                return `<tr class="${rowCls}">
                  <td>${s.segment}</td>
                  <td class="num">${fmtInt(s.customers)}</td>
                  <td class="num">${fmtGbp(s.aov)}</td>
                  <td class="num">${fmtGbp(s.sales_gbp)}</td>
                  <td><span class="pill ${act.cls}">${act.label}</span></td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>`;
    }

    renderSensitivity(1000);
    renderSegments(true);

    document.querySelectorAll('#m03-cap-control [data-cap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cap = Number(btn.getAttribute('data-cap'));
        document.querySelectorAll('#m03-cap-control [data-cap]').forEach((b) => b.classList.toggle('active', b === btn));
        renderSensitivity(cap);
      });
    });

    document.getElementById('m03-include-wholesale').addEventListener('change', (e) => {
      renderSegments(e.target.checked);
    });

    document.getElementById('footer-03').innerHTML =
      `<span>Source: Final 365 complete days (${fmtInt(DATA.reconciliation[0].active_buyers)} active buyers, ${fmtGbp(DATA.reconciliation[0].gross)} gross merchandise sales). Segment results below remain fixed at the 1,000-unit baseline. Wholesale proxy flags accounts purchasing &ge;1,000 units on their first observed UK day (median first-day units: ${DATA.tail[0].median_units}; 99th pct: ${fmtInt(DATA.tail[0].p99)}; peak: ${fmtInt(DATA.tail[0].peak)}).</span>`;
  }

  /* -------------------- MODULE 04: £10,000 Budget Simulator -------------------- */
  function renderModule04() {
    const sec = COPY.sections[3];
    renderSectionHeader('copy-04', '04', sec, false);
    renderInsightsGrid('insights-04', sec);

    const budgetCap = DATA.assumptions.budget; // 10000
    const segOrder = ['Large basket', 'At risk', 'New', 'Core'];
    const decCount = {};
    DATA.segments.forEach((s) => (decCount[s.segment] = s.customers));
    const baseBySeg = {};
    DATA.baseline.forEach((b) => (baseBySeg[b.segment] = b));

    const elMargin = document.getElementById('sim-margin');
    const elLiftLb = document.getElementById('sim-lift-lb');
    const elLiftAr = document.getElementById('sim-lift-ar');
    const elVoucher = document.getElementById('sim-voucher');
    const elContact = document.getElementById('sim-contact');
    const elReach = document.getElementById('sim-reach');

    const presets = {
      Base: { margin: 35, liftLb: 5.0, liftAr: 4.0, liftNew: 4.0, liftCore: 1.0, voucher: 10, contact: 1.0, reach: 80 },
      'Half lift': { margin: 35, liftLb: 2.5, liftAr: 2.0, liftNew: 2.0, liftCore: 0.5, voucher: 10, contact: 1.0, reach: 80 },
      'Thin margin': { margin: 25, liftLb: 5.0, liftAr: 4.0, liftNew: 4.0, liftCore: 1.0, voucher: 10, contact: 1.0, reach: 80 },
      'High margin': { margin: 45, liftLb: 5.0, liftAr: 4.0, liftNew: 4.0, liftCore: 1.0, voucher: 10, contact: 1.0, reach: 80 }
    };

    let currentLiftNew = 0.04;
    let currentLiftCore = 0.01;

    function updateSimulator() {
      const margin = Number(elMargin.value) / 100;
      const liftLb = Number(elLiftLb.value) / 100;
      const liftAr = Number(elLiftAr.value) / 100;
      const voucher = Number(elVoucher.value);
      const contact = Number(elContact.value);
      const reach = Number(elReach.value) / 100;

      document.getElementById('val-margin').textContent = Math.round(margin * 100) + '%';
      document.getElementById('val-lift-lb').textContent = '+' + (liftLb * 100).toFixed(1) + ' pp';
      document.getElementById('val-lift-ar').textContent = '+' + (liftAr * 100).toFixed(1) + ' pp';
      document.getElementById('val-voucher').textContent = fmtGbp(voucher, 0);
      document.getElementById('val-contact').textContent = fmtGbp(contact, 2);
      document.getElementById('val-reach').textContent = Math.round(reach * 100) + '%';

      const lifts = {
        'Large basket': liftLb,
        'At risk': liftAr,
        New: currentLiftNew,
        Core: currentLiftCore
      };

      const maxLiabilityPerContact = contact + voucher;
      const rows = segOrder.map((seg) => {
        const b = baseBySeg[seg];
        const audience = Math.floor(decCount[seg] * reach);
        const lift = lifts[seg];
        const expectedCost = contact + voucher * (b.p0 + lift);
        const unitProfit = lift * b.returning_basket * margin - expectedCost;
        const denom = b.returning_basket * margin - voucher;
        const breakEven = denom > 0 ? (contact + voucher * b.p0) / denom : null;
        return {
          segment: seg,
          audience,
          p0: b.p0,
          basket: b.returning_basket,
          lift,
          breakEven,
          expectedCost,
          unitProfit,
          contacts: 0,
          reserved: 0,
          projectedCost: 0,
          profit: 0
        };
      });

      // Greedy allocation by positive unitProfit descending
      let remaining = budgetCap;
      [...rows]
        .filter((r) => r.unitProfit > 0)
        .sort((a, b) => b.unitProfit - a.unitProfit)
        .forEach((r) => {
          const maxContacts = Math.floor(remaining / maxLiabilityPerContact);
          const alloc = Math.min(r.audience, Math.max(0, maxContacts));
          r.contacts = alloc;
          r.reserved = alloc * maxLiabilityPerContact;
          r.projectedCost = alloc * r.expectedCost;
          r.profit = alloc * r.unitProfit;
          remaining -= r.reserved;
        });

      const totalContacts = rows.reduce((a, r) => a + r.contacts, 0);
      const totalReserved = rows.reduce((a, r) => a + r.reserved, 0);
      const totalProjectedCost = rows.reduce((a, r) => a + r.projectedCost, 0);
      const totalProfit = rows.reduce((a, r) => a + r.profit, 0);
      const blendedRoiLabel = totalProjectedCost > 0 ? fmtPct(totalProfit / totalProjectedCost, 1) : 'N/A';

      // Summary strip
      document.getElementById('sim-summary-strip').innerHTML = `
        <div class="mini-stat"><span class="mini-stat-label">Funded Contacts</span><span class="mini-stat-val">${fmtInt(totalContacts)}</span><span class="mini-stat-sub">${rows.filter((r) => r.contacts > 0).map((r) => r.segment).join(' + ') || 'None profitable'}</span></div>
        <div class="mini-stat"><span class="mini-stat-label">Max Liability Reserved</span><span class="mini-stat-val">${fmtGbp(totalReserved)}</span><span class="mini-stat-sub">${fmtGbp(remaining)} held back from \u00A310,000</span></div>
        <div class="mini-stat"><span class="mini-stat-label">Expected Cash Outlay</span><span class="mini-stat-val">${fmtGbp(totalProjectedCost)}</span><span class="mini-stat-sub">Contacts + expected redemptions</span></div>
        <div class="mini-stat"><span class="mini-stat-label">Modelled Net Contribution</span><span class="mini-stat-val ${totalProfit > 0 ? 'pos' : 'neg'}">${fmtGbp(totalProfit)}</span><span class="mini-stat-sub">Modelled ROI: ${blendedRoiLabel}</span></div>
      `;

      // Budget stacked bar
      const segColors = { 'Large basket': COLORS.pine, 'At risk': COLORS.slate, New: COLORS.ochre, Core: COLORS.claret };
      const barSegs = rows
        .filter((r) => r.reserved > 0)
        .map(
          (r) => `<div class="budget-bar-seg" style="width:${(r.reserved / budgetCap) * 100}%;background:${segColors[r.segment]}" title="${r.segment}: ${fmtGbp(r.reserved)}"></div>`
        )
        .join('');
      document.getElementById('sim-budget-bar').innerHTML = `
        <div class="budget-bar-track">${barSegs}</div>
        <div class="budget-bar-meta">
          <span><strong>Committed cap:</strong> ${fmtGbp(totalReserved)} (${((totalReserved / budgetCap) * 100).toFixed(1)}%)</span>
          <span><strong>Uncommitted reserve:</strong> ${fmtGbp(remaining)} (${((remaining / budgetCap) * 100).toFixed(1)}%)</span>
        </div>`;

      // Chart 1: Unit profit per contact
      const W = 480, H = 200, labelX = 86, plotL = 148, plotR = W - 56, pT = 16, pB = 26;
      const cW = plotR - plotL;
      const maxAbs = Math.max(8, ...rows.map((r) => Math.abs(r.unitProfit)));
      const xZero = plotL + cW / 2;
      const scaleX = (v) => (v / maxAbs) * (cW / 2);

      let svgP = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
      svgP += `<line x1="${xZero}" y1="${pT - 4}" x2="${xZero}" y2="${H - pB}" stroke="${COLORS.ink}" stroke-width="1.2"/>`;
      rows.forEach((r, i) => {
        const y = pT + 10 + i * 40;
        const dx = scaleX(r.unitProfit);
        const x = dx >= 0 ? xZero : xZero + dx;
        const w = Math.max(2, Math.abs(dx));
        const fill = r.unitProfit > 0 ? COLORS.pine : COLORS.claret;
        const txtX = dx >= 0 ? xZero + w + 6 : x - 6;
        const anchor = dx >= 0 ? 'start' : 'end';
        svgP += `
          <text x="${labelX}" y="${y + 14}" text-anchor="end" font-size="11.5" font-weight="600" fill="${COLORS.ink}">${r.segment}</text>
          <rect x="${x}" y="${y + 2}" width="${w}" height="18" rx="2" fill="${fill}"
                data-tip="<strong>${r.segment}</strong><br/>Unit profit: ${fmtGbp(r.unitProfit, 2)} / contact<br/>Expected cost: ${fmtGbp(r.expectedCost, 2)}<br/>Contacts funded: ${fmtInt(r.contacts)}"/>
          <text x="${txtX}" y="${y + 15}" text-anchor="${anchor}" font-size="11" font-weight="700" fill="${fill}">${fmtGbp(r.unitProfit, 2)}</text>
        `;
      });
      svgP += `<text x="${xZero}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="${COLORS.inkMuted}">\u00A30 break-even</text></svg>`;
      const pStage = document.getElementById('chart-04-profit');
      pStage.innerHTML = svgP;
      bindTooltips(pStage);

      // Chart 2: Assumed Lift vs Break-even Lift
      const pL = 96, pR = 54;
      const maxPp = Math.max(0.11, ...rows.map((r) => Math.max(r.lift, r.breakEven || 0)));
      const bx = (v) => pL + (Math.min(v, maxPp) / maxPp) * (W - pL - pR);
      let svgB = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
      [0, 0.025, 0.05, 0.075, 0.1].forEach((t) => {
        if (t <= maxPp + 0.001) {
          const x = bx(t);
          svgB += `<line x1="${x}" y1="${pT}" x2="${x}" y2="${H - pB}" stroke="${COLORS.rule}" stroke-dasharray="${t === 0 ? '' : '3,3'}"/>
                   <text x="${x}" y="${H - 8}" text-anchor="middle" font-size="10" fill="${COLORS.inkMuted}">${(t * 100).toFixed(1)} pp</text>`;
        }
      });
      rows.forEach((r, i) => {
        const y = pT + 18 + i * 40;
        const xLift = bx(r.lift);
        const xBe = r.breakEven !== null ? bx(r.breakEven) : null;
        const pass = r.unitProfit > 0;
        svgB += `<text x="${pL - 10}" y="${y + 4}" text-anchor="end" font-size="11.5" font-weight="600" fill="${COLORS.ink}">${r.segment}</text>`;
        if (xBe !== null) {
          svgB += `<line x1="${Math.min(xLift, xBe)}" y1="${y}" x2="${Math.max(xLift, xBe)}" y2="${y}" stroke="${pass ? COLORS.pine : COLORS.claret}" stroke-width="2.5" opacity="0.65"/>`;
          svgB += `<rect x="${xBe - 3.5}" y="${y - 6}" width="7" height="12" rx="1" fill="${COLORS.ink}"
                    data-tip="<strong>${r.segment} Break-Even</strong><br/>Required lift: ${fmtPp(r.breakEven, 2)}"/>`;
        }
        svgB += `<circle cx="${xLift}" cy="${y}" r="5.5" fill="${pass ? COLORS.pine : COLORS.claret}" stroke="#FFFFFF" stroke-width="1.5"
                  data-tip="<strong>${r.segment} Assumed Lift</strong><br/>Assumed: ${fmtPp(r.lift, 1)} vs Break-even: ${r.breakEven !== null ? fmtPp(r.breakEven, 2) : 'N/A'}"/>`;
      });
      svgB += `
        <g transform="translate(${pL}, 10)">
          <circle cx="4" cy="-3" r="4" fill="${COLORS.pine}"/><text x="12" y="1" font-size="10" fill="${COLORS.inkMuted}">Assumed lift (profitable)</text>
          <circle cx="136" cy="-3" r="4" fill="${COLORS.claret}"/><text x="144" y="1" font-size="10" fill="${COLORS.inkMuted}">Assumed lift (loss)</text>
          <rect x="242" y="-7" width="6" height="9" fill="${COLORS.ink}"/><text x="252" y="1" font-size="10" fill="${COLORS.inkMuted}">Break-even</text>
        </g>
      </svg>`;
      const bStage = document.getElementById('chart-04-breakeven');
      bStage.innerHTML = svgB;
      bindTooltips(bStage);

      // Detailed table
      document.getElementById('table-04-sim').innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>Segment</th>
              <th class="num">Reachable</th>
              <th class="num">Base p<sub>0</sub></th>
              <th class="num">Return Basket</th>
              <th class="num">Break-Even</th>
              <th class="num">Assumed Lift</th>
              <th class="num">Unit Profit</th>
              <th class="num">Allocated</th>
              <th class="num">Modelled Profit</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `<tr class="${r.contacts > 0 ? 'row-highlight' : ''}">
                  <td>${r.segment}</td>
                  <td class="num">${fmtInt(r.audience)}</td>
                  <td class="num">${fmtPct(r.p0, 1)}</td>
                  <td class="num">${fmtGbp(r.basket, 0)}</td>
                  <td class="num">${r.breakEven !== null ? fmtPp(r.breakEven, 2) : '\u2014'}</td>
                  <td class="num">${fmtPp(r.lift, 1)}</td>
                  <td class="num" style="color:${r.unitProfit > 0 ? COLORS.pine : COLORS.claret};font-weight:700">${fmtGbp(r.unitProfit, 2)}</td>
                  <td class="num">${fmtInt(r.contacts)}</td>
                  <td class="num" style="font-weight:700">${fmtGbp(r.profit, 0)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`;
    }

    function applyPreset(name) {
      const p = presets[name];
      if (!p) return;
      elMargin.value = p.margin;
      elLiftLb.value = p.liftLb;
      elLiftAr.value = p.liftAr;
      currentLiftNew = p.liftNew / 100;
      currentLiftCore = p.liftCore / 100;
      elVoucher.value = p.voucher;
      elContact.value = p.contact;
      elReach.value = p.reach;
      document.querySelectorAll('#m04-presets .preset-btn').forEach((b) =>
        b.classList.toggle('active', b.getAttribute('data-preset') === name)
      );
      updateSimulator();
    }

    document.querySelectorAll('#m04-presets .preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyPreset(btn.getAttribute('data-preset')));
    });

    [elMargin, elLiftLb, elLiftAr, elVoucher, elContact, elReach].forEach((input) => {
      input.addEventListener('input', () => {
        document.querySelectorAll('#m04-presets .preset-btn').forEach((b) => b.classList.remove('active'));
        updateSimulator();
      });
    });

    applyPreset('Base');

    document.getElementById('footer-04').innerHTML =
      `<span>Formula: Unit profit = Lift &times; Returning Basket &times; Margin &minus; [Contact + Voucher &times; (<em>p</em><sub>0</sub> + Lift)]. Maximum liability per contact = Contact + Voucher. All figures match <code>analytics.json</code> audited scenarios at preset values.</span>`;
  }

  /* -------------------- MODULE 05: A/B Experiment Power Calculator -------------------- */
  function renderModule05() {
    const p0 = DATA.power[0].p0; // 0.312217195
    const pilotPerArm = DATA.power[0].available_per_arm; // 296
    const pilotMde = DATA.power[0].mde; // 0.11081463
    const elLift = document.getElementById('pwr-lift');
    const elWeekly = document.getElementById('pwr-weekly');

    function updatePower() {
      const lift = Number(elLift.value) / 100;
      const weekly = Number(elWeekly.value);
      document.getElementById('val-pwr-lift').textContent = '+' + (lift * 100).toFixed(1) + ' pp';
      document.getElementById('val-pwr-weekly').textContent = weekly + ' / week';

      const reqPerArm = calcRequiredPerArm(p0, lift);
      const totalReq = reqPerArm * 2;
      const pilotPower = calcPower(pilotPerArm, p0, lift);
      const intakeWeeks = Math.ceil(totalReq / weekly);
      const totalWeeks = intakeWeeks + 13; // +13 weeks for 90-day read
      const fullTestCover = reqPerArm * 11; // £1 contact + £10 voucher max liability

      // Power curve SVG
      const W = 960, H = 250, pL = 52, pR = 28, pT = 22, pB = 42;
      const cW = W - pL - pR, cH = H - pT - pB;
      const maxN = Math.max(2400, Math.min(4500, Math.ceil((reqPerArm * 1.35) / 500) * 500));
      const xPos = (n) => pL + (Math.min(n, maxN) / maxN) * cW;
      const yPos = (pw) => pT + (1 - pw) * cH;

      let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
      [0, 0.2, 0.4, 0.6, 0.8, 1.0].forEach((t) => {
        const y = yPos(t);
        const is80 = Math.abs(t - 0.8) < 1e-6;
        svg += `<line x1="${pL}" y1="${y}" x2="${W - pR}" y2="${y}" stroke="${is80 ? COLORS.pine : COLORS.rule}" stroke-width="${is80 ? 1.3 : 1}" stroke-dasharray="${is80 ? '5,4' : t === 0 ? '' : '3,3'}"/>
                <text x="${pL - 8}" y="${y + 4}" text-anchor="end" font-size="11" font-weight="${is80 ? '700' : '400'}" fill="${is80 ? COLORS.pine : COLORS.inkMuted}">${Math.round(t * 100)}%</text>`;
      });

      const stepN = maxN / 5;
      for (let n = 0; n <= maxN; n += stepN) {
        const x = xPos(n);
        svg += `<text x="${x}" y="${H - 14}" text-anchor="middle" font-size="10.5" fill="${COLORS.inkMuted}">${fmtInt(n)}</text>`;
      }
      svg += `<text x="${pL + cW / 2}" y="${H - 1}" text-anchor="middle" font-size="10.5" fill="${COLORS.inkMuted}">Sample size per arm (n)</text>`;

      // Curve path
      const pts = [];
      for (let i = 1; i <= 80; i++) {
        const n = Math.max(40, (i / 80) * maxN);
        pts.push(`${xPos(n).toFixed(1)},${yPos(calcPower(n, p0, lift)).toFixed(1)}`);
      }
      svg += `<polyline points="${pts.join(' ')}" fill="none" stroke="${COLORS.slate}" stroke-width="2.5"/>`;

      // Marker 1: Current Pilot (n = 296)
      const px = xPos(pilotPerArm), py = yPos(pilotPower);
      svg += `
        <line x1="${px}" y1="${py}" x2="${px}" y2="${yPos(0)}" stroke="${COLORS.claret}" stroke-dasharray="3,3"/>
        <circle cx="${px}" cy="${py}" r="6" fill="${COLORS.claret}" stroke="#FFFFFF" stroke-width="2"
                data-tip="<strong>Feasibility Pilot (n = 296/arm)</strong><br/>Power at +${(lift*100).toFixed(1)} pp: ${fmtPct(pilotPower, 1)}<br/>80% Power MDE: ${fmtPp(pilotMde, 1)}"/>
        <text x="${px + 12}" y="${Math.min(yPos(0) - 6, py + 18)}" font-size="11.5" font-weight="700" fill="${COLORS.claret}" paint-order="stroke" stroke="#FFFFFF" stroke-width="4">Pilot (296/arm): ${fmtPct(pilotPower, 1)}</text>
      `;

      // Marker 2: Required 80% Power
      if (reqPerArm <= maxN) {
        const rx = xPos(reqPerArm), ry = yPos(0.8);
        const placeLeft = rx > pL + 210;
        svg += `
          <line x1="${rx}" y1="${ry}" x2="${rx}" y2="${yPos(0)}" stroke="${COLORS.pine}" stroke-dasharray="3,3"/>
          <circle cx="${rx}" cy="${ry}" r="6" fill="${COLORS.pine}" stroke="#FFFFFF" stroke-width="2"
                  data-tip="<strong>Confirmatory Trial (80% Power)</strong><br/>Required: ${fmtInt(reqPerArm)} / arm (${fmtInt(totalReq)} total)<br/>Conversion readout: ${totalWeeks} weeks at ${weekly}/wk"/>
          <text x="${placeLeft ? rx - 12 : rx + 12}" y="${ry - 10}" text-anchor="${placeLeft ? 'end' : 'start'}" font-size="11.5" font-weight="700" fill="${COLORS.pine}" paint-order="stroke" stroke="#FFFFFF" stroke-width="4">80% Power: ${fmtInt(reqPerArm)}/arm</text>
        `;
      } else {
        svg += `<text x="${W - pR - 6}" y="${yPos(0.8) - 8}" text-anchor="end" font-size="11" font-weight="700" fill="${COLORS.pine}" paint-order="stroke" stroke="#FFFFFF" stroke-width="4">80% Power requires ${fmtInt(reqPerArm)}/arm (off scale)</text>`;
      }

      svg += `</svg>`;
      const stage = document.getElementById('chart-05-power');
      stage.innerHTML = svg;
      bindTooltips(stage);

      const pilotPowered = pilotPower >= 0.8;
      const pilotStatusCls = pilotPowered ? 'pos' : 'neg';
      const pilotStatusNote = pilotPowered
        ? 'Meets 80% threshold (does not replace independent confirmatory trial)'
        : 'Underpowered for efficacy claim';

      document.getElementById('metrics-05-power').innerHTML = `
        <div class="mini-stat"><span class="mini-stat-label">Required per Arm (80%)</span><span class="mini-stat-val pos">${fmtInt(reqPerArm)}</span><span class="mini-stat-sub">${fmtInt(totalReq)} total randomised buyers</span></div>
        <div class="mini-stat"><span class="mini-stat-label">Pilot Power (296/Arm)</span><span class="mini-stat-val ${pilotStatusCls}">${fmtPct(pilotPower, 1)}</span><span class="mini-stat-sub">${pilotStatusNote}</span></div>
        <div class="mini-stat"><span class="mini-stat-label">Pilot MDE (80% Power)</span><span class="mini-stat-val">${fmtPp(pilotMde, 1)}</span><span class="mini-stat-sub">Min. detectable effect at n = 296</span></div>
        <div class="mini-stat"><span class="mini-stat-label">Time to Conversion Readout</span><span class="mini-stat-val">${totalWeeks} weeks</span><span class="mini-stat-sub">${intakeWeeks} wk intake + 13 wk read (+30d refund &amp; displacement checks)</span></div>
        <div class="mini-stat"><span class="mini-stat-label">Full-Test Max Cover</span><span class="mini-stat-val">${fmtGbp(fullTestCover)}</span><span class="mini-stat-sub">Planned treated arm (${fmtInt(reqPerArm)} &times; \u00A311 max cover)</span></div>
      `;
    }

    document.querySelectorAll('#m05-lift-presets [data-lift]').forEach((btn) => {
      btn.addEventListener('click', () => {
        elLift.value = btn.getAttribute('data-lift');
        document.querySelectorAll('#m05-lift-presets [data-lift]').forEach((b) => b.classList.toggle('active', b === btn));
        updatePower();
      });
    });

    [elLift, elWeekly].forEach((inp) => {
      inp.addEventListener('input', () => {
        document.querySelectorAll('#m05-lift-presets [data-lift]').forEach((b) =>
          b.classList.toggle('active', Number(b.getAttribute('data-lift')) === Number(elLift.value))
        );
        updatePower();
      });
    });

    updatePower();

    document.getElementById('footer-05').innerHTML =
      `<span>Source: Two-proportion normal approximation matching <code>05_AB_Testing/Experiment.md</code> and <code>analytics.json</code> (p<sub>0</sub> = 31.22%, two-sided &alpha; = 5%). Keep pilot observations strictly separate from any newly registered confirmatory trial.</span>`;
  }

  /* -------------------- Appendix & Scroll Spy -------------------- */
  function renderAppendix() {
    document.getElementById('source-footnote').innerHTML = `
      <strong>Primary Data Source &amp; Licence:</strong> ${COPY.source}
      DOI: <a href="${COPY.doi}" target="_blank" rel="noopener">${COPY.doi}</a>.
      This case study analyses a single UK non-store gift retailer across December 2009 &ndash; December 2011 as a methodological benchmark; historical transactions cannot establish causal campaign lift or 2026 UK retail demand.
    `;
  }

  function initScrollSpy() {
    const links = Array.from(document.querySelectorAll('.nav-link'));
    const targets = links.map((l) => document.getElementById(l.getAttribute('data-target'))).filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            links.forEach((l) => l.classList.toggle('active', l.getAttribute('data-target') === id));
          }
        });
      },
      { rootMargin: '-22% 0px -65% 0px' }
    );
    targets.forEach((t) => observer.observe(t));
  }

  /* -------------------- Init -------------------- */
  renderMasthead();
  renderModule01();
  renderModule02();
  renderModule03();
  renderModule04();
  renderModule05();
  renderAppendix();
  initScrollSpy();
})();
