/* 自选股批量分析：技术面 + 财报 + 巴菲特/格雷厄姆规则 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;

  let S = null;

  function open() {
    close(true);
    const items = store.allItems();
    if (!items.length) {
      IW.ui.toast({ title: '自选池为空', desc: '先添加股票再做批量分析', type: 'alert', duration: 2600 });
      return;
    }
    const root = document.getElementById('drawer-root');
    const backdrop = document.createElement('div');
    backdrop.className = 'wa-backdrop';
    const panel = document.createElement('aside');
    panel.className = 'wa-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', '自选股投资分析');
    panel.innerHTML = shell(items);
    root.appendChild(backdrop);
    root.appendChild(panel);
    S = { items, panel, backdrop, fundamentals: {}, errors: {}, metrics: IW.app.getMetrics() || {}, mounted: true, unsubs: [] };
    requestAnimationFrame(() => { backdrop.classList.add('is-open'); panel.classList.add('is-open'); });
    document.body.style.overflow = 'hidden';

    backdrop.addEventListener('click', () => close());
    panel.addEventListener('click', e => {
      if (e.target.closest('[data-action="close"]')) return close();
      if (e.target.closest('[data-action="refresh"]')) return loadAll(true);
      if (e.target.closest('[data-action="retry"]')) return loadAll(true);
      const row = e.target.closest('[data-secid]');
      if (row) {
        const secid = row.getAttribute('data-secid');
        close(true);
        IW.drawer.open(secid);
      }
    });
    S.unsubs.push(U.bus.on('watch:quotes', data => { if (S) { S.quotes = data.quotes || []; paintRows(); } }));
    S.unsubs.push(U.bus.on('watch:metrics', map => { if (S) { S.metrics = map || {}; paintRows(); } }));
    S.quotes = IW.app.getWatchQuotes() || [];
    paintRows();
    IW.app.loadMetrics();
    loadAll();
  }

  function shell(items) {
    return '' +
      '<div class="wa-head">' +
        '<div><div class="wa-title">自选股投资分析</div><div class="wa-sub">技术面 + 财务报表 + 巴菲特 / 格雷厄姆规则</div></div>' +
        '<div class="wa-head-actions">' +
          '<button class="btn btn-sm" data-action="refresh">刷新财报</button>' +
          '<button class="icon-btn" data-action="close" title="关闭">' + U.icon('close') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="wa-summary" id="wa-summary"></div>' +
      '<div class="wa-list" id="wa-list">' + items.map(rowShell).join('') + '</div>' +
      '<div class="wa-foot">规则自动归纳，依据公开财报与行情数据，仅供研究参考，不构成投资建议。</div>';
  }

  function rowShell(item) {
    return '<div class="wa-row" data-secid="' + item.secid + '">' +
      '<div class="wa-name"><b>' + U.escapeHtml(item.name || item.code) + '</b><span>' + item.code + (item.market === 116 ? '.HK' : (item.market === 1 ? '.SH' : '.SZ')) + '</span></div>' +
      '<div class="wa-price" data-f="price">—</div>' +
      '<div class="wa-score" data-f="tech">—</div>' +
      '<div class="wa-score" data-f="value">—</div>' +
      '<div class="wa-verdict" data-f="verdict">等待财报…</div>' +
      '<div class="wa-metrics" data-f="metrics">—</div>' +
      '<span class="wa-arrow">' + U.icon('chevron', 'icon-sm') + '</span>' +
      '</div>';
  }

  function quoteOf(secid) {
    return (S.quotes || []).find(q => q.secid === secid) || null;
  }

  function analysisOf(item) {
    const quote = quoteOf(item.secid);
    if (!quote) return null;
    const m = S.metrics[item.secid] || null;
    return IW.value.analyze({
      quote: Object.assign({}, quote, { volRatio: quote.volRatio != null ? quote.volRatio : (m ? m.volRatioCalc : null) }),
      metrics: m,
      fundamentals: S.fundamentals[item.secid] || null
    });
  }

  function paintRows() {
    if (!S) return;
    const list = U.$('#wa-list', S.panel);
    if (!list) return;
    const techScores = [], valueScores = [], good = { n: 0 }, poor = { n: 0 };
    S.items.forEach(item => {
      const row = list.querySelector('[data-secid="' + item.secid + '"]');
      const quote = quoteOf(item.secid);
      const analysis = analysisOf(item);
      const tech = analysis && analysis.tech ? analysis.tech.score : null;
      const value = analysis && analysis.value ? analysis.value.score : null;
      if (tech != null) techScores.push(tech);
      if (value != null) { valueScores.push(value); if (value >= 70) good.n++; if (value < 45) poor.n++; }
      if (!row) return;
      const priceEl = row.querySelector('[data-f="price"]');
      if (priceEl && quote) {
        const digits = item.market === 116 ? 3 : 2;
        priceEl.innerHTML = '<b class="num ' + U.dirOf(quote.pct) + '">' + U.fmtPrice(quote.price, digits) + '</b>' +
          '<span class="num ' + U.dirOf(quote.pct) + '">' + U.fmtPct(quote.pct) + '</span>';
      }
      const techEl = row.querySelector('[data-f="tech"]');
      if (techEl) techEl.innerHTML = techBadge(tech, '技术');
      const valueEl = row.querySelector('[data-f="value"]');
      if (valueEl) valueEl.innerHTML = techBadge(value, '价值');
      const verdictEl = row.querySelector('[data-f="verdict"]');
      if (verdictEl) {
        if (S.errors[item.secid]) verdictEl.innerHTML = '<span class="tag tag-warn">财报不可用</span>';
        else if (!analysis) verdictEl.innerHTML = '<span class="tag tag-outline">等待行情</span>';
        else if (!analysis.fundamentals) verdictEl.innerHTML = '<span class="tag tag-outline">财报加载中…</span>';
        else verdictEl.innerHTML = '<span class="tag ' + (value >= 70 ? 'tag-up' : value < 45 ? 'tag-down' : 'tag-blue') + '">' + U.escapeHtml(analysis.value.verdict) + '</span>';
      }
      const metricsEl = row.querySelector('[data-f="metrics"]');
      if (metricsEl) {
        if (analysis && analysis.fundamentals) {
          const f = analysis.fundamentals.latest;
          metricsEl.innerHTML = 'PE ' + (analysis.value.pe == null ? '—' : U.fmtNum(analysis.value.pe, 1)) +
            ' · PB ' + (analysis.value.pb == null ? '—' : U.fmtNum(analysis.value.pb, 2)) +
            ' · ROE ' + (f.roe == null ? '—' : f.roe.toFixed(1) + '%') +
            ' · 负债 ' + (f.debtRatio == null ? '—' : f.debtRatio.toFixed(1) + '%');
        } else {
          metricsEl.textContent = '—';
        }
      }
    });
    const summary = U.$('#wa-summary', S.panel);
    if (summary) {
      const avg = arr => arr.length ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : '—';
      summary.innerHTML = '<div class="wa-stat"><b>' + S.items.length + '</b><span>自选股</span></div>' +
        '<div class="wa-stat"><b>' + avg(techScores) + '</b><span>平均技术分</span></div>' +
        '<div class="wa-stat"><b>' + avg(valueScores) + '</b><span>平均价值分</span></div>' +
        '<div class="wa-stat"><b class="up">' + good.n + '</b><span>价值评分 ≥ 70</span></div>' +
        '<div class="wa-stat"><b class="down">' + poor.n + '</b><span>价值评分 < 45</span></div>';
    }
  }

  function techBadge(score, label) {
    if (score == null) return '<span class="wa-badge is-na">—</span>';
    const cls = score >= 70 ? 'is-good' : score >= 50 ? 'is-mid' : 'is-low';
    return '<span class="wa-badge ' + cls + '"><b>' + score + '</b><span>' + label + '</span></span>';
  }

  async function loadAll(force) {
    if (!S) return;
    const list = U.$('#wa-list', S.panel);
    if (list) list.querySelectorAll('[data-f="verdict"]').forEach(el => { el.innerHTML = '<span class="tag tag-outline">财报加载中…</span>'; });
    S.fundamentals = {};
    S.errors = {};
    // Sequential loading keeps the public F10 endpoint from being hit in a
    // burst and lets each row fill in as soon as its report arrives.
    for (const item of S.items) {
      if (!S) return;
      try {
        S.fundamentals[item.secid] = await API.fundamentals(item.secid, force);
      } catch (e) {
        S.errors[item.secid] = e.message || '财报接口不可用';
      }
      if (!S) return;
      paintRows();
    }
  }

  function close(immediate) {
    if (!S) return;
    const snap = S;
    S = null;
    snap.unsubs.forEach(off => off());
    document.body.style.overflow = '';
    snap.backdrop.classList.remove('is-open');
    snap.panel.classList.remove('is-open');
    const done = () => { snap.backdrop.remove(); snap.panel.remove(); };
    if (immediate) done(); else setTimeout(done, 260);
  }

  IW.watchAnalysis = { open, close };
})();
