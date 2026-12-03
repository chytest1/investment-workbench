/* 投资工作台 · 技术面与投资价值分析
   规则表可读、可改；不调用大模型，也不构成投资建议。 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;

  /* =========================================================
     技术面评分
     ========================================================= */
  const TECHNICAL_RULES = [
    { id: 'price>ma20', label: '现价站上 MA20', weight: 12, test: c => c.metrics.price > c.metrics.ma20, actual: c => '现价 ' + U.fmtPrice(c.metrics.price) + ' / MA20 ' + U.fmtPrice(c.metrics.ma20) },
    { id: 'ma5>ma20', label: 'MA5 位于 MA20 上方', weight: 10, test: c => c.metrics.ma5 > c.metrics.ma20, actual: c => 'MA5 ' + U.fmtPrice(c.metrics.ma5) + ' / MA20 ' + U.fmtPrice(c.metrics.ma20) },
    { id: 'ma20>ma60', label: 'MA20 位于 MA60 上方', weight: 10, test: c => c.metrics.ma20 != null && c.metrics.ma60 != null ? c.metrics.ma20 > c.metrics.ma60 : null, actual: c => 'MA20 ' + U.fmtPrice(c.metrics.ma20) + ' / MA60 ' + U.fmtPrice(c.metrics.ma60) },
    { id: 'price>ma60', label: '现价站上 MA60', weight: 8, test: c => c.metrics.ma60 != null ? c.metrics.price > c.metrics.ma60 : null, actual: c => '现价 ' + U.fmtPrice(c.metrics.price) + ' / MA60 ' + U.fmtPrice(c.metrics.ma60) },
    { id: 'macd', label: 'MACD 处于多头', weight: 10, test: c => c.metrics.dif != null && c.metrics.dea != null ? c.metrics.dif > c.metrics.dea : null, actual: c => 'DIF ' + U.fmtNum(c.metrics.dif, 2) + ' / DEA ' + U.fmtNum(c.metrics.dea, 2) },
    { id: 'macd-cross', label: '近期 MACD 金叉', weight: 5, test: c => c.metrics.macdCross === 'up' ? true : (c.metrics.macdCross === 'down' ? false : null), actual: c => c.metrics.macdCross === 'up' ? '金叉' : (c.metrics.macdCross === 'down' ? '死叉' : '无新交叉') },
    { id: 'rsi', label: 'RSI 处于 40–70 的健康区间', weight: 10, test: c => c.metrics.rsi14 != null ? (c.metrics.rsi14 >= 40 && c.metrics.rsi14 <= 70) : null, actual: c => 'RSI(14) ' + U.fmtNum(c.metrics.rsi14, 1) },
    { id: 'r20', label: '近 20 日涨幅为正', weight: 10, test: c => c.metrics.r20 != null ? c.metrics.r20 > 0 : null, actual: c => '20 日 ' + U.fmtPct(c.metrics.r20) },
    { id: 'near-high', label: '靠近 20 日高点（≥90%）', weight: 8, test: c => c.metrics.high20 ? c.metrics.price / c.metrics.high20 >= 0.9 : null, actual: c => '距 20 日高 ' + (((c.metrics.high20 - c.metrics.price) / c.metrics.high20) * 100).toFixed(1) + '%' },
    { id: 'volume', label: '量比处于 1–2.5 的温和放量区', weight: 7, test: c => c.quote.volRatio != null ? (c.quote.volRatio >= 1 && c.quote.volRatio <= 2.5) : null, actual: c => '量比 ' + U.fmtNum(c.quote.volRatio, 2) },
    { id: 'support', label: '距近期支撑位 3% 以上', weight: 5, test: c => c.metrics.support ? (c.metrics.price - c.metrics.support) / c.metrics.price > 0.03 : null, actual: c => '支撑 ' + U.fmtPrice(c.metrics.support) }
  ];

  function technical(quote, metrics) {
    if (!metrics) return { score: null, label: '数据不足', passed: 0, known: 0, checks: [], summary: 'K 线数据暂不可用。' };
    const ctx = { quote, metrics };
    let knownWeight = 0, passedWeight = 0;
    const checks = TECHNICAL_RULES.map(rule => {
      let pass = null;
      try { pass = rule.test(ctx); } catch (e) { pass = null; }
      if (pass !== null) {
        knownWeight += rule.weight;
        if (pass) passedWeight += rule.weight;
      }
      return { id: rule.id, label: rule.label, weight: rule.weight, pass, actual: (() => { try { return rule.actual(ctx); } catch (e) { return '—'; } })() };
    });
    const score = knownWeight ? Math.round((passedWeight / knownWeight) * 100) : null;
    const label = score == null ? '数据不足' : score >= 75 ? '强势' : score >= 55 ? '中性偏强' : score >= 35 ? '偏弱' : '弱势';
    const passCount = checks.filter(c => c.pass === true).length;
    const summary = score == null ? '技术指标暂不可用。'
      : '技术评分 ' + score + '（' + label + '），在 ' + checks.filter(c => c.pass !== null).length + ' 项有效规则中通过 ' + passCount + ' 项；' +
        (metrics.ma5 > metrics.ma20 ? '短期均线偏多，' : '短期均线偏空，') +
        (metrics.r20 != null ? '近 20 日' + U.fmtPct(metrics.r20) + '。' : '。');
    return { score, label, passed: passCount, known: checks.filter(c => c.pass !== null).length, checks, summary };
  }

  /* =========================================================
     巴菲特 / 格雷厄姆规则
     ========================================================= */
  function pct(v) { return v == null ? '—' : U.fmtNum(v, 1) + '%'; }
  function times(v) { return v == null ? '—' : U.fmtNum(v, 2) + ' 倍'; }
  function money(v) { return v == null ? '—' : U.fmtAmount(v); }

  function growthRate(annual, key) {
    const rows = annual.filter(x => x[key] != null);
    if (rows.length < 2) return null;
    const latest = rows[0][key], oldest = rows[rows.length - 1][key];
    if (latest <= 0 || oldest <= 0) return null;
    return (Math.pow(latest / oldest, 1 / (rows.length - 1)) - 1) * 100;
  }

  const BUFFETT_RULES = [
    {
      id: 'B-ROE', label: '长期 ROE 不低于 15%', weight: 20,
      test: f => f.latest.roe == null && f.roeAvg == null ? null : (f.latest.roe != null ? f.latest.roe >= 15 : true) && (f.roeAvg == null || f.roeAvg >= 12),
      actual: f => '最新 ' + pct(f.latest.roe) + ' / 近年均值 ' + pct(f.roeAvg)
    },
    {
      id: 'B-MOAT', label: '毛利率 ≥ 30% 且近年波动收敛', weight: 15,
      test: f => f.latest.grossMargin == null ? null : (f.latest.grossMargin >= 30 && (f.grossMin == null || f.grossMin >= 20) && (f.grossRange == null || f.grossRange <= 10)),
      actual: f => '最新 ' + pct(f.latest.grossMargin) + ' / 近年区间 ' + pct(f.grossMin) + '–' + pct(f.grossMax)
    },
    {
      id: 'B-MARGIN', label: '净利率 ≥ 10%', weight: 10,
      test: f => f.latest.netMargin == null ? null : f.latest.netMargin >= 10,
      actual: f => pct(f.latest.netMargin)
    },
    {
      id: 'B-DEBT', label: '资产负债率 ≤ 50%', weight: 15,
      test: f => f.latest.debtRatio == null ? null : f.latest.debtRatio <= 50,
      actual: f => pct(f.latest.debtRatio)
    },
    {
      id: 'B-CASH', label: '经营现金流为正且占营收 ≥ 5%', weight: 15,
      test: f => f.latest.ocfPerShare == null && f.latest.ocfToRevenue == null ? null : (f.latest.ocfPerShare == null || f.latest.ocfPerShare > 0) && (f.latest.ocfToRevenue == null || f.latest.ocfToRevenue >= 5),
      actual: f => '每股经营现金流 ' + (f.latest.ocfPerShare == null ? '—' : U.fmtPrice(f.latest.ocfPerShare)) + ' / 占营收 ' + pct(f.latest.ocfToRevenue)
    },
    {
      id: 'B-GROWTH', label: '营收与净利润近年保持增长', weight: 15,
      test: f => f.revenueCagr == null && f.profitCagr == null ? null : (f.revenueCagr == null || f.revenueCagr > 0) && (f.profitCagr == null || f.profitCagr > 0),
      actual: f => '营收年化 ' + pct(f.revenueCagr) + ' / 净利年化 ' + pct(f.profitCagr)
    },
    {
      id: 'B-PRICE', label: 'PE 不超过 30 倍', weight: 10,
      test: f => f.pe == null ? null : f.pe <= 30,
      actual: f => times(f.pe)
    }
  ];

  const GRAHAM_RULES = [
    { id: 'G-PE', label: 'PE ≤ 15', weight: 18, test: f => f.pe == null ? null : f.pe <= 15, actual: f => times(f.pe) },
    { id: 'G-PB', label: 'PB ≤ 1.5', weight: 18, test: f => f.pb == null ? null : f.pb <= 1.5, actual: f => times(f.pb) },
    { id: 'G-PEPB', label: 'PE × PB ≤ 22.5', weight: 14, test: f => f.pe == null || f.pb == null ? null : f.pe * f.pb <= 22.5, actual: f => f.pe == null || f.pb == null ? '—' : U.fmtNum(f.pe * f.pb, 1) },
    { id: 'G-CURRENT', label: '流动比率 ≥ 2', weight: 12, test: f => f.latest.currentRatio == null ? null : f.latest.currentRatio >= 2, actual: f => times(f.latest.currentRatio) },
    { id: 'G-DEBT', label: '资产负债率 ≤ 50%', weight: 10, test: f => f.latest.debtRatio == null ? null : f.latest.debtRatio <= 50, actual: f => pct(f.latest.debtRatio) },
    {
      id: 'G-STABLE', label: '近年净利润持续为正', weight: 15,
      test: f => f.annual.length < 3 ? null : f.annual.every(x => x.netProfit != null && x.netProfit > 0),
      actual: f => f.annual.length < 3 ? '不足 3 年' : f.annual.filter(x => x.netProfit > 0).length + ' / ' + f.annual.length + ' 年为正'
    },
    { id: 'G-MOS', label: '价格低于格雷厄姆数', weight: 13, test: f => f.grahamNumber == null ? null : f.price <= f.grahamNumber, actual: f => f.grahamNumber == null ? '—' : '格雷厄姆数 ' + U.fmtPrice(f.grahamNumber) },
    {
      id: 'G-DIVIDEND', label: '有分红记录', weight: 10,
      test: f => (f.latest.dividendPerShare == null && f.latest.dividendRatio == null) ? null : ((f.latest.dividendPerShare || 0) > 0 || (f.latest.dividendRatio || 0) > 0),
      actual: f => f.latest.dividendPerShare == null && f.latest.dividendRatio == null ? '未接入' : '每股 ' + (f.latest.dividendPerShare == null ? '—' : U.fmtPrice(f.latest.dividendPerShare))
    }
  ];

  // Walter Schloss: deep asset/earnings discounts, low leverage, a real earnings
  // record and enough liquidity. He deliberately did not demand Buffett-style
  // moats or high ROE; the two frameworks should be read side by side.
  const SCHLOSS_RULES = [
    { id: 'S-PB', label: 'PB ≤ 1.0（资产折价）', weight: 25, test: f => f.pb == null ? null : f.pb <= 1, actual: f => times(f.pb) },
    { id: 'S-PE', label: 'PE ≤ 10（低市盈率）', weight: 20, test: f => f.pe == null ? null : f.pe <= 10, actual: f => times(f.pe) },
    { id: 'S-PEPB', label: 'PE × PB ≤ 15（深度折价）', weight: 5, test: f => f.pe == null || f.pb == null ? null : f.pe * f.pb <= 15, actual: f => f.pe == null || f.pb == null ? '—' : U.fmtNum(f.pe * f.pb, 1) },
    { id: 'S-DEBT', label: '资产负债率 ≤ 50%（低杠杆）', weight: 15, test: f => f.latest.debtRatio == null ? null : f.latest.debtRatio <= 50, actual: f => pct(f.latest.debtRatio) },
    {
      id: 'S-STABLE', label: '近年净利润持续为正', weight: 15,
      test: f => f.annual.length < 3 ? null : f.annual.every(x => x.netProfit != null && x.netProfit > 0),
      actual: f => f.annual.length < 3 ? '不足 3 年' : f.annual.filter(x => x.netProfit > 0).length + ' / ' + f.annual.length + ' 年为正'
    },
    { id: 'S-CASH', label: '经营现金流为正', weight: 10, test: f => f.latest.ocfPerShare == null ? null : f.latest.ocfPerShare > 0, actual: f => f.latest.ocfPerShare == null ? '—' : U.fmtPrice(f.latest.ocfPerShare) + ' / 股' },
    { id: 'S-CURRENT', label: '流动比率 ≥ 1.5', weight: 10, test: f => f.latest.currentRatio == null ? null : f.latest.currentRatio >= 1.5, actual: f => times(f.latest.currentRatio) }
  ];

  // GuiGui's four-factor chain. Only factors 2 and 3 can be proxied with the
  // available public financial fields; business quality stays explicitly manual.
  const GUIGUI_RULES = [
    {
      id: 'GG-BIZ', label: '商业模式代理：毛利率 ≥30%、净利率 ≥10%、ROE ≥10%', weight: 20,
      test: f => (f.latest.grossMargin == null && f.latest.netMargin == null && f.latest.roe == null) ? null
        : (f.latest.grossMargin == null || f.latest.grossMargin >= 30) &&
          (f.latest.netMargin == null || f.latest.netMargin >= 10) &&
          (f.latest.roe == null || f.latest.roe >= 10),
      actual: f => '毛利 ' + pct(f.latest.grossMargin) + ' / 净利 ' + pct(f.latest.netMargin) + ' / ROE ' + pct(f.latest.roe)
    },
    {
      id: 'GG-MOAT', label: '毛利率近年波动 ≤10 个百分点', weight: 10,
      test: f => f.grossRange == null ? null : f.grossRange <= 10,
      actual: f => f.grossRange == null ? '样本不足' : '区间 ' + pct(f.grossMin) + '–' + pct(f.grossMax)
    },
    {
      id: 'GG-RETURN', label: '穿透回报（股息率近似）达到目标', weight: 25,
      test: f => f.divYield == null ? null : f.divYield >= f.divTarget,
      actual: f => f.divYield == null ? '分红数据未接入' : pct(f.divYield) + ' / 目标 ' + f.divTarget + '%'
    },
    {
      id: 'GG-CASH', label: '经营现金流为正且占营收 ≥5%', weight: 20,
      test: f => (f.latest.ocfPerShare == null && f.latest.ocfToRevenue == null) ? null
        : (f.latest.ocfPerShare == null || f.latest.ocfPerShare > 0) && (f.latest.ocfToRevenue == null || f.latest.ocfToRevenue >= 5),
      actual: f => '每股 ' + (f.latest.ocfPerShare == null ? '—' : U.fmtPrice(f.latest.ocfPerShare)) + ' / 占营收 ' + pct(f.latest.ocfToRevenue)
    },
    {
      id: 'GG-DEBT', label: '资产负债率 ≤60%', weight: 15,
      test: f => f.latest.debtRatio == null ? null : f.latest.debtRatio <= 60,
      actual: f => pct(f.latest.debtRatio)
    },
    {
      id: 'GG-PRICE', label: 'PE ≤20（价格纪律）', weight: 10,
      test: f => f.pe == null ? null : f.pe <= 20,
      actual: f => times(f.pe)
    }
  ];

  function evaluate(defs, f) {
    let knownWeight = 0, passedWeight = 0;
    const checks = defs.map(rule => {
      let pass = null;
      try { pass = rule.test(f); } catch (e) { pass = null; }
      if (pass !== null) {
        knownWeight += rule.weight;
        if (pass) passedWeight += rule.weight;
      }
      return { id: rule.id, label: rule.label, weight: rule.weight, pass, actual: (() => { try { return rule.actual(f); } catch (e) { return '—'; } })() };
    });
    return {
      score: knownWeight ? Math.round((passedWeight / knownWeight) * 100) : null,
      passed: checks.filter(c => c.pass === true).length,
      known: checks.filter(c => c.pass !== null).length,
      checks
    };
  }

  function analyze(ctx) {
    const quote = ctx.quote || {};
    const metrics = ctx.metrics || null;
    const f = ctx.fundamentals || null;
    const tech = technical(quote, metrics);
    if (!f || !f.latest) {
      return {
        tech,
        fundamentals: f,
        buffett: { score: null, passed: 0, known: 0, checks: [] },
        graham: { score: null, passed: 0, known: 0, checks: [] },
        schloss: { score: null, passed: 0, known: 0, checks: [] },
        gugui: { score: null, passed: 0, known: 0, checks: [], businessScore: null, divYield: null, divTarget: 3, position: '—', summary: '财报数据不可用' },
        value: { score: null, verdict: '财报数据不可用', summary: '未能取得该标的的财务报表，技术面评分仍可参考。', marginOfSafety: null },
        rows: [], flags: ['财报数据不可用']
      };
    }
    const latest = f.latest;
    const annual = (f.annual || []).slice();
    const roeValues = annual.map(x => x.roe).filter(v => v != null);
    const grossValues = annual.map(x => x.grossMargin).filter(v => v != null);
    const bps = latest.bps != null ? latest.bps : (annual[0] && annual[0].bps);
    const annualEps = (annual[0] && annual[0].eps) != null ? annual[0].eps : latest.eps;
    const pe = quote.pe != null && quote.pe > 0 ? quote.pe : null;
    const pb = (quote.pb != null && quote.pb > 0) ? quote.pb : (bps && quote.price ? quote.price / bps : null);
    const annualDps = (annual[0] && annual[0].dividendPerShare != null) ? annual[0].dividendPerShare : latest.dividendPerShare;
    const divYield = latest.dividendYield != null
      ? latest.dividendYield
      : (annualDps != null && quote.price ? annualDps / quote.price * 100 : null);
    const divTarget = quote.market === 116 ? 4 : 3;
    const grahamNumber = (annualEps != null && annualEps > 0 && bps != null && bps > 0) ? Math.sqrt(22.5 * annualEps * bps) : null;
    const mos = (grahamNumber != null && quote.price != null) ? ((grahamNumber - quote.price) / grahamNumber) * 100 : null;
    const fctx = {
      latest, annual, quote, pe, pb,
      roeAvg: roeValues.length ? roeValues.reduce((s, v) => s + v, 0) / roeValues.length : null,
      grossMin: grossValues.length ? Math.min.apply(null, grossValues) : null,
      grossMax: grossValues.length ? Math.max.apply(null, grossValues) : null,
      grossRange: grossValues.length >= 2 ? Math.max.apply(null, grossValues) - Math.min.apply(null, grossValues) : null,
      revenueCagr: growthRate(annual, 'revenue'),
      profitCagr: growthRate(annual, 'netProfit'),
      grahamNumber, price: quote.price,
      divYield, divTarget
    };
    const buffett = evaluate(BUFFETT_RULES, fctx);
    const graham = evaluate(GRAHAM_RULES, fctx);
    const schloss = evaluate(SCHLOSS_RULES, fctx);
    const gugui = evaluate(GUIGUI_RULES, fctx);
    const business = evaluate(GUIGUI_RULES.slice(0, 2), fctx);
    gugui.businessScore = business.score;
    gugui.divYield = divYield;
    gugui.divTarget = divTarget;
    gugui.returnPass = divYield == null ? null : divYield >= divTarget;
    gugui.cashPass = fctx.latest.ocfPerShare == null && fctx.latest.ocfToRevenue == null ? null
      : (fctx.latest.ocfPerShare == null || fctx.latest.ocfPerShare > 0) && (fctx.latest.ocfToRevenue == null || fctx.latest.ocfToRevenue >= 5);
    gugui.position = gugui.score == null ? '—' : gugui.score >= 75 ? '20–30%' : gugui.score >= 60 ? '10–20%' : gugui.score >= 45 ? '5–10%' : '≤5% / 观察';
    gugui.summary = '商业模式代理 ' + (business.score == null ? '—' : business.score + ' 分') + '（人工确认）；穿透回报约 ' +
      (divYield == null ? '未接入' : pct(divYield)) + '（目标 ' + divTarget + '%）；经营现金流' +
      (gugui.cashPass == null ? '数据不足' : gugui.cashPass ? '达标' : '未达标') + '；建议单票上限 ' + gugui.position + '，最终仓位需人工决定。';
    const scores = [buffett.score, graham.score].filter(v => v != null);
    let valueScore = scores.length ? Math.round(buffett.score != null && graham.score != null ? buffett.score * 0.6 + graham.score * 0.4 : scores[0]) : null;
    // A high Graham score can never make a low-ROE business look like a quality
    // compounder; cap the composite when the core Buffett quality gate fails.
    if (valueScore != null && latest.roe != null && latest.roe < 10) valueScore = Math.min(valueScore, 55);
    if (valueScore != null && latest.netProfit != null && latest.netProfit < 0) valueScore = Math.min(valueScore, 40);
    if (valueScore != null && latest.debtRatio != null && latest.debtRatio > 70) valueScore = Math.min(valueScore, 50);
    let verdict = '数据不足';
    if (valueScore != null) {
      if (valueScore >= 75) verdict = mos != null && mos > 0 ? '质量与估值均较优，存在安全边际' : '质量较优，估值仍需等待';
      else if (valueScore >= 60) verdict = '质地尚可，建议跟踪估值';
      else if (valueScore >= 45) verdict = '估值与质量一般，安全边际有限';
      else verdict = '当前安全边际不足';
    }
    const flags = [];
    if (pe != null && pe > 40) flags.push('PE 偏高');
    if (latest.debtRatio != null && latest.debtRatio > 70) flags.push('负债率偏高');
    if (latest.netProfit != null && latest.netProfit < 0) flags.push('最新净利润为负');
    if (latest.ocfPerShare != null && latest.ocfPerShare < 0) flags.push('经营现金流为负');
    if (latest.roe != null && latest.roe < 8) flags.push('ROE 偏低');
    else if (latest.roe != null && latest.roe < 10) flags.push('ROE 低于 10%');
    if (annual.length < 3) flags.push('年报样本不足 3 年');
    if (!flags.length) flags.push('未触发明显财务风险规则');
    const summary = 'ROE ' + pct(latest.roe) + '、毛利率 ' + pct(latest.grossMargin) + '、资产负债率 ' + pct(latest.debtRatio) +
      '；PE ' + times(pe) + '、PB ' + times(pb) + '。' +
      (grahamNumber != null ? '格雷厄姆数约 ' + U.fmtPrice(grahamNumber) + '，现价' + (mos > 0 ? '低于' : '高于') + '该值 ' + Math.abs(mos).toFixed(1) + '%。' : '') +
      '巴菲特规则通过 ' + buffett.passed + '/' + buffett.known + ' 项，格雷厄姆规则通过 ' + graham.passed + '/' + graham.known + ' 项，施洛斯规则通过 ' + schloss.passed + '/' + schloss.known + ' 项，龟龟规则通过 ' + gugui.passed + '/' + gugui.known + ' 项。';
    return {
      tech, fundamentals: f, buffett, graham, schloss, gugui,
      value: { score: valueScore, verdict, summary, marginOfSafety: mos, grahamNumber, pe, pb },
      rows: annual.slice(0, 5), flags
    };
  }

  /* =========================================================
     渲染
     ========================================================= */
  function checkHtml(check) {
    const cls = check.pass === true ? 'is-pass' : check.pass === false ? 'is-fail' : 'is-unknown';
    const icon = check.pass === true ? '✓' : check.pass === false ? '×' : '?';
    return '<div class="val-check ' + cls + '"><span class="val-check-icon">' + icon + '</span>' +
      '<span class="val-check-label">' + U.escapeHtml(check.label) + '</span>' +
      '<b>' + U.escapeHtml(check.actual) + '</b></div>';
  }

  function rowsHtml(rows, currency) {
    if (!rows.length) return '<div class="val-empty">暂无年度财报数据</div>';
    return '<div class="val-table-wrap"><table class="data val-table"><thead><tr>' +
      '<th>报告期</th><th>营收</th><th>净利润</th><th>ROE</th><th>毛利率</th><th>净利率</th><th>负债率</th><th>经营现金流/股</th>' +
      '</tr></thead><tbody>' + rows.map(row =>
        '<tr><td>' + U.escapeHtml(row.date.slice(0, 7)) + '</td>' +
        '<td class="num">' + money(row.revenue) + '</td>' +
        '<td class="num ' + U.dirOf(row.netProfit) + '">' + money(row.netProfit) + '</td>' +
        '<td class="num">' + pct(row.roe) + '</td>' +
        '<td class="num">' + pct(row.grossMargin) + '</td>' +
        '<td class="num">' + pct(row.netMargin) + '</td>' +
        '<td class="num">' + pct(row.debtRatio) + '</td>' +
        '<td class="num">' + (row.ocfPerShare == null ? '—' : U.fmtPrice(row.ocfPerShare)) + '</td></tr>'
      ).join('') + '</tbody></table></div><div class="val-note">单位：' + U.escapeHtml(currency || '原始币种') + '；年报口径，最多 5 期。</div>';
  }

  function scoreBadge(score, label) {
    const cls = score == null ? 'is-na' : score >= 70 ? 'is-good' : score >= 50 ? 'is-mid' : 'is-low';
    return '<div class="val-score ' + cls + '"><b>' + (score == null ? '—' : score) + '</b><span>' + U.escapeHtml(label) + '</span></div>';
  }

  function render(result, opts) {
    const o = opts || {};
    const f = result.fundamentals;
    const header = '<div class="val-head">' +
      scoreBadge(result.value.score, '综合价值') +
      '<div class="val-verdict"><div class="val-verdict-title">' + U.escapeHtml(result.value.verdict) + '</div>' +
      '<div class="val-verdict-sub">' + U.escapeHtml(result.value.summary) + '</div></div>' +
      '<div class="val-scores">' + scoreBadge(result.buffett.score, '巴菲特') + scoreBadge(result.graham.score, '格雷厄姆') + scoreBadge(result.schloss.score, '施洛斯') + '</div>' +
      '</div>';
    const flags = '<div class="val-flags">' + result.flags.map(flag => '<span class="val-flag">' + U.escapeHtml(flag) + '</span>').join('') + '</div>';
    const table = '<div class="val-block"><div class="val-block-title">财务报表概览' + (f ? '<span class="val-source">F10 · ' + U.escapeHtml(f.currency || '') + '</span>' : '') + '</div>' + rowsHtml(result.rows, f && f.currency) + '</div>';
    const buffett = '<div class="val-block"><div class="val-block-title">巴菲特体系 · ' + result.buffett.passed + '/' + result.buffett.known + '</div>' +
      '<div class="val-checks">' + result.buffett.checks.map(checkHtml).join('') + '</div></div>';
    const graham = '<div class="val-block"><div class="val-block-title">格雷厄姆体系 · ' + result.graham.passed + '/' + result.graham.known + '</div>' +
      '<div class="val-checks">' + result.graham.checks.map(checkHtml).join('') + '</div></div>';
    const tech = result.tech ? '<div class="val-block"><div class="val-block-title">技术面 · ' + (result.tech.score == null ? '—' : result.tech.score + ' 分 · ' + result.tech.label) + '</div>' +
      '<div class="val-tech-summary">' + U.escapeHtml(result.tech.summary) + '</div>' +
      '<div class="val-checks val-checks-compact">' + result.tech.checks.map(checkHtml).join('') + '</div></div>' : '';
    const schloss = '<div class="val-block val-schloss"><div class="val-block-title">施洛斯体系 · ' + result.schloss.passed + '/' + result.schloss.known + '</div>' +
      '<div class="val-tech-summary">低 PB、低 PE、低负债、盈利有记录、现金为正；施洛斯不要求护城河或高 ROE，强调分散持有、简单生意和耐心。' +
      (result.schloss.known === 0 ? ' 当前缺少财务字段，无法评分。' : '') + '</div>' +
      '<div class="val-checks val-checks-compact">' + result.schloss.checks.map(checkHtml).join('') + '</div></div>';
    const g = result.gugui;
    const ocf = result.fundamentals && result.fundamentals.latest ? result.fundamentals.latest.ocfPerShare : null;
    const stateClass = value => value === true ? 'is-pass' : value === false ? 'is-fail' : 'is-unknown';
    const guiguiCards =
      '<div class="val-gugui-card"><span>① 商业模式</span><b>代理 ' + (g.businessScore == null ? '—' : g.businessScore) + ' 分</b><small>毛利 / 净利 / ROE 代理</small><em class="is-unknown">人工确认</em></div>' +
      '<div class="val-gugui-card"><span>② 穿透回报</span><b>' + (g.divYield == null ? '—' : pct(g.divYield)) + '</b><small>目标 ' + g.divTarget + '% · 股息率近似</small><em class="' + stateClass(g.returnPass) + '">' + (g.returnPass === true ? '达标' : g.returnPass === false ? '未达标' : '未接入') + '</em></div>' +
      '<div class="val-gugui-card"><span>③ 可支配现金</span><b>' + (ocf == null ? '—' : U.fmtPrice(ocf)) + '</b><small>经营现金流 / 股</small><em class="' + stateClass(g.cashPass) + '">' + (g.cashPass === true ? '达标' : g.cashPass === false ? '未达标' : '数据不足') + '</em></div>' +
      '<div class="val-gugui-card"><span>④ 仓位</span><b>' + U.escapeHtml(g.position) + '</b><small>单票上限，不是建议</small><em class="is-unknown">人工决定</em></div>';
    const gugui = '<div class="val-block val-gugui"><div class="val-block-title">龟龟投资法 · 四因子 · ' + (g.score == null ? '—' : g.score + ' 分') + '</div>' +
      '<div class="val-tech-summary">流水线顺序：商业模式 → 穿透回报率 → 可支配现金结余 → 仓位；不要求高 ROE，但要求现金真实、价格有回报。自动项只是代理，商业模式必须人工确认。</div>' +
      '<div class="val-gugui-flow">' + guiguiCards + '</div>' +
      '<div class="val-checks val-checks-compact">' + g.checks.map(checkHtml).join('') + '</div>' +
      '<div class="val-note">' + U.escapeHtml(g.summary) + '</div></div>';
    const disclaimer = '<div class="val-disclaimer">以上为规则自动归纳，依据公开财报与行情数据，仅供研究参考，不构成投资建议。</div>';
    return '<div class="val-wrap">' + header + flags + tech + table +
      '<div class="val-two">' + buffett + graham + '</div>' + schloss + gugui + disclaimer + '</div>';
  }

  IW.value = { analyze, technical, render, pct, times, money, BUFFETT_RULES, GRAHAM_RULES, SCHLOSS_RULES, TECHNICAL_RULES };
})();
