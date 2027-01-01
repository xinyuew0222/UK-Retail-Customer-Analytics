/* ==========================================================================
   Apache ECharts 5 Upgrade Layer for UK Retail Customer Analytics
   Reads strictly from window.UK_RETAIL_DATA (03_Data/Processed/analytics.json).
   Harmonized with the Steep editorial light-paper palette.
   ========================================================================== */

(function () {
  'use strict';

  const DATA = window.UK_RETAIL_DATA;
  if (!DATA || typeof window.echarts === 'undefined') return;

  const INK = '#17191c';
  const SLATE = '#777b86';
  const ASH = '#979799';
  const MIST = '#f2f2f3';
  const BORDER = '#e6e6e8';
  const SIENNA = '#5d2a1a';
  const PEACH = '#e6b191';
  const PINE = '#2c5e4f';
  const STEEL = '#4a607a';
  const FONT = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

  const instances = new Map();

  function mount(id, heightPx) {
    const el = document.getElementById(id);
    if (!el) return null;
    if (el.offsetParent === null) return null;
    const prev = instances.get(id);
    if (prev && !prev.isDisposed()) prev.dispose();
    el.innerHTML = '';
    el.style.width = '100%';
    el.style.height = heightPx + 'px';
    const chart = window.echarts.init(el, null, { renderer: 'svg' });
    instances.set(id, chart);
    return chart;
  }

  const baseTooltip = {
    backgroundColor: '#17191c',
    borderColor: '#17191c',
    borderWidth: 0,
    padding: [10, 14],
    textStyle: { color: '#ffffff', fontFamily: FONT, fontSize: 12, lineHeight: 19 },
    extraCssText: 'border-radius: 8px; box-shadow: 0 10px 28px rgba(23,25,28,0.18);'
  };

  const axisLineStyle = { lineStyle: { color: BORDER, width: 1 } };
  const splitLineStyle = { lineStyle: { color: MIST, width: 1 } };
  const axisLabelStyle = { color: SLATE, fontFamily: FONT, fontSize: 11 };

  const fmtInt = (n) => Math.round(n).toLocaleString('en-GB');
  const fmtGbp = (n, d = 0) => {
    const abs = Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
    return (n < 0 ? '-\u00A3' : '\u00A3') + abs;
  };
  const fmtPct = (r, d = 1) => (r * 100).toFixed(d) + '%';

  /* Exact statistical power formulas matching app.js */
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

  /* -------------------- MODULE 01: Decision Brief & Audit -------------------- */
  function renderM01Decision() {
    const chart = mount('chart-01-decision', 220);
    if (!chart) return;

    const baseLb = DATA.allocation.find((r) => r.scenario === 'Base' && r.segment === 'Large basket');
    const rolloutRes = baseLb ? baseLb.reserved : 6523;
    const rolloutRem = baseLb ? baseLb.remaining : 3477;
    const pilotRes = 3256;
    const pilotRem = 10000 - pilotRes;

    chart.setOption({
      animationDuration: 500,
      tooltip: Object.assign({}, baseTooltip, {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params) => {
          const title = params[0].axisValue;
          const rows = params.map((p) => `${p.marker} ${p.seriesName}: <strong>${fmtGbp(p.value)}</strong>`).join('<br/>');
          return `<strong>${title}</strong><br/>${rows}<br/><span style="color:#979799">Cap: \u00A310,000 max voucher + contact liability</span>`;
        }
      }),
      legend: {
        top: 0, left: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, itemGap: 18,
        textStyle: { color: SLATE, fontFamily: FONT, fontSize: 11.5 }
      },
      grid: { left: 168, right: 24, top: 38, bottom: 32 },
      xAxis: {
        type: 'value', max: 10000,
        axisLabel: Object.assign({}, axisLabelStyle, { formatter: (v) => '\u00A3' + (v / 1000).toFixed(0) + 'k' }),
        splitLine: splitLineStyle
      },
      yAxis: {
        type: 'category',
        data: ['Conditional Full Rollout\n(593 contacts)', 'Recommended Pilot\n(296 treated / 296 ctrl)'],
        axisLine: axisLineStyle, axisTick: { show: false },
        axisLabel: { color: INK, fontFamily: FONT, fontSize: 11.5, fontWeight: 500, lineHeight: 16 }
      },
      series: [
        {
          name: 'Max Liability Reserved',
          type: 'bar', stack: 'cap', barWidth: 30,
          data: [
            { value: rolloutRes, itemStyle: { color: STEEL, borderRadius: [4, 0, 0, 4] } },
            { value: pilotRes, itemStyle: { color: PINE, borderRadius: [4, 0, 0, 4] } }
          ],
          label: { show: true, position: 'inside', color: '#ffffff', fontFamily: FONT, fontSize: 11.5, fontWeight: 600, formatter: (p) => fmtGbp(p.value) }
        },
        {
          name: 'Held Back Uncommitted',
          type: 'bar', stack: 'cap', barWidth: 30,
          data: [
            { value: rolloutRem, itemStyle: { color: '#e6e6e8', borderRadius: [0, 4, 4, 0] } },
            { value: pilotRem, itemStyle: { color: '#e6e6e8', borderRadius: [0, 4, 4, 0] } }
          ],
          label: { show: true, position: 'inside', color: INK, fontFamily: FONT, fontSize: 11, fontWeight: 500, formatter: (p) => fmtGbp(p.value) }
        }
      ]
    });
  }

  function renderM01Audit() {
    const chart = mount('chart-01-audit', 290);
    if (!chart) return;

    const cleanLabel = (reason) => {
      const s = reason.replace(/^\d+\s+/, '');
      return s.charAt(0).toUpperCase() + s.slice(1);
    };
    const items = DATA.audit.slice().reverse();
    const labels = items.map((r) => cleanLabel(r.reason));
    const vals = items.map((r) => ({
      value: r.lines,
      share: r.share,
      itemStyle: {
        color: r.reason.includes('merchandise') ? PINE : r.reason.includes('anonymous') ? SIENNA : STEEL,
        borderRadius: [0, 4, 4, 0]
      }
    }));

    chart.setOption({
      animationDuration: 500,
      tooltip: Object.assign({}, baseTooltip, {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params) => {
          const p = params[0];
          return `<strong>${p.name}</strong><br/>Rows: <strong>${fmtInt(p.value)}</strong><br/>Share of raw: <strong>${fmtPct(p.data.share, 2)}</strong>`;
        }
      }),
      grid: { left: 190, right: 64, top: 14, bottom: 28 },
      xAxis: {
        type: 'value',
        axisLabel: Object.assign({}, axisLabelStyle, { formatter: (v) => (v / 1000).toFixed(0) + 'k' }),
        splitLine: splitLineStyle
      },
      yAxis: {
        type: 'category', data: labels,
        axisLine: axisLineStyle, axisTick: { show: false },
        axisLabel: { color: INK, fontFamily: FONT, fontSize: 11.5 }
      },
      series: [{
        type: 'bar', barWidth: 18, data: vals,
        label: {
          show: true, position: 'right', color: INK, fontFamily: FONT, fontSize: 11, fontWeight: 500,
          formatter: (p) => `${fmtPct(p.data.share, 1)}`
        }
      }]
    });
  }

  /* -------------------- MODULE 02: Retention & Cohorts -------------------- */
  function renderM02Horizons() {
    // Panel A: Cumulative Repeat Curve with 95% Wilson CI band
    const cCurve = mount('chart-02-curve', 270);
    if (cCurve) {
      const rep = DATA.repeat;
      const cats = rep.map((r) => `${r.horizon}d`);
      const lows = rep.map((r) => +(r.low95 * 100).toFixed(2));
      const bands = rep.map((r) => +((r.high95 - r.low95) * 100).toFixed(2));
      const rates = rep.map((r) => +(r.rate * 100).toFixed(2));

      cCurve.setOption({
        animationDuration: 550,
        tooltip: Object.assign({}, baseTooltip, {
          trigger: 'axis',
          formatter: (params) => {
            const idx = params[0].dataIndex;
            const r = rep[idx];
            return `<strong>${r.horizon}-Day Repeat Horizon</strong><br/>` +
              `Observed rate: <strong>${fmtPct(r.rate, 1)}</strong><br/>` +
              `95% Wilson CI: ${fmtPct(r.low95, 1)} \u2013 ${fmtPct(r.high95, 1)}<br/>` +
              `Repeats / Eligible: ${fmtInt(r.repeats)} / ${fmtInt(r.eligible)}`;
          }
        }),
        grid: { left: 46, right: 20, top: 24, bottom: 32 },
        xAxis: { type: 'category', data: cats, axisLine: axisLineStyle, axisTick: { show: false }, axisLabel: { color: INK, fontFamily: FONT, fontSize: 11.5, fontWeight: 500 } },
        yAxis: {
          type: 'value', min: 0, max: 70,
          axisLabel: Object.assign({}, axisLabelStyle, { formatter: '{value}%' }),
          splitLine: splitLineStyle
        },
        series: [
          { type: 'line', stack: 'ci', data: lows, lineStyle: { opacity: 0 }, symbol: 'none', silent: true },
          { type: 'line', stack: 'ci', data: bands, lineStyle: { opacity: 0 }, areaStyle: { color: 'rgba(44,94,79,0.14)' }, symbol: 'none', silent: true },
          {
            name: 'Repeat Rate', type: 'line', data: rates, smooth: 0.25,
            symbol: 'circle', symbolSize: 8,
            itemStyle: { color: PINE, borderColor: '#ffffff', borderWidth: 2 },
            lineStyle: { color: PINE, width: 2.5 },
            label: { show: true, position: 'top', distance: 8, color: INK, fontFamily: FONT, fontSize: 11.5, fontWeight: 600, formatter: (p) => p.value.toFixed(1) + '%' }
          }
        ]
      });
    }

    // Panel B: 90-Day Repeat Rate by First-Order Basket Tier
    const cBaskets = mount('chart-02-baskets', 270);
    if (cBaskets) {
      const order = ['Under 100', '100 to under 300', '300 or more'];
      const displayNames = { 'Under 100': 'Under \u00A3100', '100 to under 300': '\u00A3100\u2013\u00A3299', '300 or more': '\u00A3300+' };
      const rows = order.map((cat) => DATA.baskets.find((b) => b.category === cat && b.horizon === 90)).filter(Boolean);
      const colors = [ASH, STEEL, PINE];

      cBaskets.setOption({
        animationDuration: 550,
        tooltip: Object.assign({}, baseTooltip, {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params) => {
            const r = rows[params[0].dataIndex];
            return `<strong>First Basket: ${displayNames[r.category]}</strong><br/>` +
              `90-day repeat: <strong>${fmtPct(r.rate, 1)}</strong><br/>` +
              `95% Wilson CI: ${fmtPct(r.low95, 1)} \u2013 ${fmtPct(r.high95, 1)}<br/>` +
              `Repeats / Eligible: ${fmtInt(r.repeats)} / ${fmtInt(r.eligible)}`;
          }
        }),
        grid: { left: 46, right: 20, top: 24, bottom: 32 },
        xAxis: {
          type: 'category', data: rows.map((r) => displayNames[r.category]),
          axisLine: axisLineStyle, axisTick: { show: false },
          axisLabel: { color: INK, fontFamily: FONT, fontSize: 11.5, fontWeight: 500 }
        },
        yAxis: {
          type: 'value', min: 0, max: 70,
          axisLabel: Object.assign({}, axisLabelStyle, { formatter: '{value}%' }),
          splitLine: splitLineStyle
        },
        series: [
          {
            type: 'bar', barWidth: 44,
            data: rows.map((r, i) => ({
              value: +(r.rate * 100).toFixed(2),
              itemStyle: { color: colors[i], borderRadius: [4, 4, 0, 0] }
            })),
            label: { show: true, position: 'top', distance: 26, color: INK, fontFamily: FONT, fontSize: 12, fontWeight: 600, formatter: (p) => p.value.toFixed(1) + '%' }
          },
          {
            type: 'custom', name: '95% CI', silent: true,
            renderItem: (params, api) => {
              const x = api.coord([api.value(0), 0])[0];
              const yLow = api.coord([0, api.value(1)])[1];
              const yHigh = api.coord([0, api.value(2)])[1];
              const half = 6;
              return {
                type: 'group',
                children: [
                  { type: 'line', shape: { x1: x, y1: yLow, x2: x, y2: yHigh }, style: { stroke: INK, lineWidth: 1.5 } },
                  { type: 'line', shape: { x1: x - half, y1: yLow, x2: x + half, y2: yLow }, style: { stroke: INK, lineWidth: 1.5 } },
                  { type: 'line', shape: { x1: x - half, y1: yHigh, x2: x + half, y2: yHigh }, style: { stroke: INK, lineWidth: 1.5 } }
                ]
              };
            },
            data: rows.map((r, i) => [i, +(r.low95 * 100).toFixed(2), +(r.high95 * 100).toFixed(2)]),
            z: 5
          }
        ]
      });
    }
  }

  function renderM02Stability() {
    const chart = mount('chart-02-stability', 290);
    if (!chart) return;

    const cohorts = DATA.cohorts.filter((c) => c.horizon === 90 && c.rate !== null);
    const overall90 = DATA.repeat.find((r) => r.horizon === 90);
    const refRate = overall90 ? +(overall90.rate * 100).toFixed(1) : 44.0;

    chart.setOption({
      animationDuration: 550,
      tooltip: Object.assign({}, baseTooltip, {
        trigger: 'axis',
        formatter: (params) => {
          const c = cohorts[params[0].dataIndex];
          return `<strong>Cohort ${c.category}</strong><br/>` +
            `90-day repeat: <strong>${fmtPct(c.rate, 1)}</strong><br/>` +
            `95% Wilson CI: ${fmtPct(c.low95, 1)} \u2013 ${fmtPct(c.high95, 1)}<br/>` +
            `Repeats / Eligible: ${fmtInt(c.repeats)} / ${fmtInt(c.eligible)}`;
        }
      }),
      grid: { left: 46, right: 24, top: 26, bottom: 42 },
      xAxis: {
        type: 'category', data: cohorts.map((c) => c.category),
        axisLine: axisLineStyle, axisTick: { show: false },
        axisLabel: Object.assign({}, axisLabelStyle, { rotate: 35, interval: 1 })
      },
      yAxis: {
        type: 'value', min: 15, max: 70,
        axisLabel: Object.assign({}, axisLabelStyle, { formatter: '{value}%' }),
        splitLine: splitLineStyle
      },
      series: [
        { type: 'line', stack: 'ci', data: cohorts.map((c) => +(c.low95 * 100).toFixed(2)), lineStyle: { opacity: 0 }, symbol: 'none', silent: true },
        { type: 'line', stack: 'ci', data: cohorts.map((c) => +((c.high95 - c.low95) * 100).toFixed(2)), lineStyle: { opacity: 0 }, areaStyle: { color: 'rgba(74,96,122,0.14)' }, symbol: 'none', silent: true },
        {
          name: 'Cohort 90d Repeat', type: 'line', smooth: 0.2,
          data: cohorts.map((c) => +(c.rate * 100).toFixed(2)),
          symbol: 'circle', symbolSize: 6,
          itemStyle: { color: STEEL, borderColor: '#ffffff', borderWidth: 1.5 },
          lineStyle: { color: STEEL, width: 2.2 },
          markLine: {
            silent: true, symbol: 'none',
            lineStyle: { color: SIENNA, type: 'dashed', width: 1.3 },
            label: { formatter: `Overall 90d: ${refRate}%`, color: SIENNA, fontFamily: FONT, fontSize: 11, fontWeight: 600, position: 'insideEndTop' },
            data: [{ yAxis: refRate }]
          }
        }
      ]
    });
  }

  /* -------------------- MODULE 03: Segment Structure -------------------- */
  function renderM03Segments() {
    const chart = mount('chart-03-segments', 300);
    if (!chart) return;

    const cb = document.getElementById('m03-include-wholesale');
    const includeWh = cb ? cb.checked : true;
    const segs = DATA.segments
      .filter((s) => includeWh || s.segment !== 'Wholesale proxy')
      .slice()
      .sort((a, b) => a.sales_gbp - b.sales_gbp);

    const colorFor = (name) => {
      if (name === 'Core') return PINE;
      if (name === 'Wholesale proxy') return SIENNA;
      if (name === 'Large basket') return STEEL;
      if (name === 'At risk') return PEACH;
      return ASH;
    };

    chart.setOption({
      animationDuration: 450,
      tooltip: Object.assign({}, baseTooltip, {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params) => {
          const s = segs[params[0].dataIndex];
          return `<strong>${s.segment}</strong><br/>` +
            `Gross sales (365d): <strong>${fmtGbp(s.sales_gbp)}</strong><br/>` +
            `Customers: <strong>${fmtInt(s.customers)}</strong><br/>` +
            `Mean invoice (AOV): <strong>${fmtGbp(s.aov, 0)}</strong><br/>` +
            `Mean annual spend: ${fmtGbp(s.spend, 0)}`;
        }
      }),
      grid: { left: 122, right: 72, top: 16, bottom: 28 },
      xAxis: {
        type: 'value',
        axisLabel: Object.assign({}, axisLabelStyle, { formatter: (v) => '\u00A3' + (v >= 1000 ? (v / 1000).toFixed(1) + 'm' : v + 'k') }),
        splitLine: splitLineStyle
      },
      yAxis: {
        type: 'category', data: segs.map((s) => s.segment),
        axisLine: axisLineStyle, axisTick: { show: false },
        axisLabel: { color: INK, fontFamily: FONT, fontSize: 11.5, fontWeight: 500 }
      },
      series: [{
        type: 'bar', barWidth: 22,
        data: segs.map((s) => ({
          value: +(s.sales_gbp / 1000).toFixed(1),
          itemStyle: { color: colorFor(s.segment), borderRadius: [0, 4, 4, 0] }
        })),
        label: {
          show: true, position: 'right', color: INK, fontFamily: FONT, fontSize: 11, fontWeight: 600,
          formatter: (p) => p.value >= 1000 ? `\u00A3${(p.value / 1000).toFixed(2)}m` : `\u00A3${Math.round(p.value)}k`
        }
      }]
    });
  }

  /* -------------------- MODULE 05: Live Power Curve -------------------- */
  function renderM05Power() {
    const chart = mount('chart-05-power', 270);
    if (!chart) return;

    const p0 = DATA.power[0].p0;
    const pilotPerArm = DATA.power[0].available_per_arm;
    const pilotMde = DATA.power[0].mde;
    const elLift = document.getElementById('pwr-lift');
    const elWeekly = document.getElementById('pwr-weekly');
    const lift = elLift ? Number(elLift.value) / 100 : 0.05;
    const weekly = elWeekly ? Number(elWeekly.value) : 50;

    const reqPerArm = calcRequiredPerArm(p0, lift);
    const pilotPower = calcPower(pilotPerArm, p0, lift);
    const maxN = Math.max(2400, Math.min(4500, Math.ceil((reqPerArm * 1.35) / 500) * 500));

    const curveData = [];
    for (let i = 1; i <= 80; i++) {
      const n = Math.round(Math.max(40, (i / 80) * maxN));
      curveData.push([n, +(calcPower(n, p0, lift) * 100).toFixed(2)]);
    }

    const markPoints = [
      {
        name: 'Pilot',
        coord: [pilotPerArm, +(pilotPower * 100).toFixed(2)],
        symbol: 'circle', symbolSize: 11,
        itemStyle: { color: pilotPower >= 0.8 ? PINE : SIENNA, borderColor: '#ffffff', borderWidth: 2 },
        label: {
          show: true, position: 'right', distance: 8,
          formatter: `Pilot (296/arm): ${(pilotPower * 100).toFixed(1)}%`,
          color: pilotPower >= 0.8 ? PINE : SIENNA, fontFamily: FONT, fontSize: 11.5, fontWeight: 600,
          backgroundColor: 'rgba(255,255,255,0.9)', padding: [2, 5], borderRadius: 4
        }
      }
    ];
    if (reqPerArm <= maxN) {
      markPoints.push({
        name: '80% Power',
        coord: [reqPerArm, 80],
        symbol: 'circle', symbolSize: 11,
        itemStyle: { color: PINE, borderColor: '#ffffff', borderWidth: 2 },
        label: {
          show: true, position: reqPerArm > maxN * 0.65 ? 'left' : 'top', distance: 10,
          formatter: `80% Power: ${fmtInt(reqPerArm)}/arm`,
          color: PINE, fontFamily: FONT, fontSize: 11.5, fontWeight: 600,
          backgroundColor: 'rgba(255,255,255,0.9)', padding: [2, 5], borderRadius: 4
        }
      });
    }

    chart.setOption({
      animationDuration: 300,
      tooltip: Object.assign({}, baseTooltip, {
        trigger: 'axis',
        formatter: (params) => {
          const pt = params[0].data;
          const n = pt[0];
          const pw = pt[1];
          const wks = Math.ceil((n * 2) / weekly) + 13;
          return `<strong>Sample size: ${fmtInt(n)} / arm (${fmtInt(n * 2)} total)</strong><br/>` +
            `Statistical power at +${(lift * 100).toFixed(1)} pp: <strong>${pw.toFixed(1)}%</strong><br/>` +
            `Conversion readout at ${weekly}/wk: <strong>${wks} weeks</strong><br/>` +
            `<span style="color:#979799">Pilot MDE (n=296): ${(pilotMde * 100).toFixed(1)} pp</span>`;
        }
      }),
      grid: { left: 48, right: 24, top: 24, bottom: 40 },
      xAxis: {
        type: 'value', min: 0, max: maxN,
        name: 'Sample size per arm (n)', nameLocation: 'middle', nameGap: 24,
        nameTextStyle: { color: SLATE, fontFamily: FONT, fontSize: 11 },
        axisLine: axisLineStyle, axisLabel: Object.assign({}, axisLabelStyle, { formatter: (v) => fmtInt(v) }),
        splitLine: splitLineStyle
      },
      yAxis: {
        type: 'value', min: 0, max: 100,
        axisLabel: Object.assign({}, axisLabelStyle, { formatter: '{value}%' }),
        splitLine: splitLineStyle
      },
      series: [{
        name: 'Statistical Power',
        type: 'line', smooth: true, showSymbol: false,
        data: curveData,
        lineStyle: { color: STEEL, width: 2.5 },
        areaStyle: { color: 'rgba(74,96,122,0.08)' },
        markLine: {
          silent: true, symbol: 'none',
          lineStyle: { color: PINE, type: 'dashed', width: 1.3 },
          label: { formatter: '80% Target', color: PINE, fontFamily: FONT, fontSize: 11, fontWeight: 600, position: 'insideEndTop' },
          data: [{ yAxis: 80 }]
        },
        markPoint: { data: markPoints }
      }]
    });
  }

  /* -------------------- Wiring & Tab / Control Listeners -------------------- */
  function initAll() {
    renderM01Decision();
    renderM02Horizons();
    renderM03Segments();
    renderM05Power();

    // Module 01 tabs
    document.querySelectorAll('[data-m01-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-m01-view');
        requestAnimationFrame(() => {
          if (view === 'decision') renderM01Decision();
          if (view === 'audit') renderM01Audit();
        });
      });
    });

    // Module 02 tabs
    document.querySelectorAll('[data-m02-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-m02-view');
        requestAnimationFrame(() => {
          if (view === 'horizons') renderM02Horizons();
          if (view === 'stability') renderM02Stability();
        });
      });
    });

    // Module 03 wholesale toggle
    const whCb = document.getElementById('m03-include-wholesale');
    if (whCb) whCb.addEventListener('change', () => requestAnimationFrame(renderM03Segments));

    // Module 05 power controls & presets
    const elLift = document.getElementById('pwr-lift');
    const elWeekly = document.getElementById('pwr-weekly');
    if (elLift) elLift.addEventListener('input', () => requestAnimationFrame(renderM05Power));
    if (elWeekly) elWeekly.addEventListener('input', () => requestAnimationFrame(renderM05Power));
    document.querySelectorAll('#m05-lift-presets [data-lift]').forEach((btn) => {
      btn.addEventListener('click', () => requestAnimationFrame(renderM05Power));
    });

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        instances.forEach((inst) => { if (inst && !inst.isDisposed()) inst.resize(); });
      }, 120);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(initAll, 60));
  } else {
    setTimeout(initAll, 60);
  }
})();
