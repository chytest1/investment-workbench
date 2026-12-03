/* 个股详情抽屉（M3） */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;

  let S = null;

  function digitsFor(market) { return market === 116 ? 3 : 2; }

  function metaOf(secid) {
    const item = store.findItem(secid);
    const idx = API.indexMetaBySecid(secid);
    const parts = String(secid).split('.');
    return {
      secid: secid,
      code: (item && item.code) || (idx && idx.code) || parts[1],
      name: (item && item.name) || (idx && idx.name) || '',
      market: U.toNum(parts[0]),
      industry: (item && item.industry) || (idx ? '指数' : ''),
      isIndex: !!idx
    };
  }

  function open(secid) {
    if (S && S.secid === secid) return;
    close(true);
    const meta = metaOf(secid);
    S = { secid: secid, meta: meta, klt: 101, timer: null, mounted: true, bars: [], quote: null, news: [] };

    const backdrop = document.createElement('div');
    backdrop.className = 'drawer-backdrop';
    const drawer = document.createElement('aside');
    drawer.className = 'drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', meta.name + ' 详情');
    drawer.innerHTML = skeleton(meta);
    document.getElementById('drawer-root').appendChild(backdrop);
    document.getElementById('drawer-root').appendChild(drawer);
    S.backdrop = backdrop;
    S.drawer = drawer;

    requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      drawer.classList.add('is-open');
    });
    document.body.style.overflow = 'hidden';

    backdrop.addEventListener('click', () => close());
    drawer.addEventListener('click', e => {
      if (e.target.closest('[data-action="close"]')) return close();
      const star = e.target.closest('[data-action="toggle-watch"]');
      if (star) return toggleWatch();
      const kltBtn = e.target.closest('[data-klt]');
      if (kltBtn) {
        const klt = +kltBtn.getAttribute('data-klt');
        if (klt !== S.klt) {
          S.klt = klt;
          U.$$('[data-klt]', drawer).forEach(b => b.classList.toggle('is-active', +b.getAttribute('data-klt') === klt));
          loadChart(true);
        }
        return;
      }
      if (e.target.closest('[data-action="retry-drawer"]')) {
        loadAll();
      }
      if (e.target.closest('[data-action="retry-value"]')) {
        loadValue();
      }
      if (e.target.closest('[data-action="retry-announcements"]')) {
        loadAnnouncements();
      }
      if (e.target.closest('[data-action="go-announcements"]')) {
        close(true);
        if (IW.app) IW.app.navigate('announcements');
      }
    });

    S.onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', S.onKey);

    loadAll();
    S.timer = setInterval(() => { if (!document.hidden && S) refreshQuiet(); }, 60000);
  }

  function skeleton(meta) {
    return '' +
      '<div class="drawer-head">' +
        '<div class="dh-top">' +
          '<div class="dh-id"><div class="dh-name">' + U.escapeHtml(meta.name || meta.code) + '</div><div class="dh-code">' + U.escapeHtml(meta.code) + '</div></div>' +
          '<div class="dh-actions" style="margin-left:auto">' +
            '<button class="icon-btn" data-action="close" aria-label="关闭">' + U.icon('close') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="drawer-body">' +
        '<div class="skeleton" style="height:120px;border-radius:10px"></div>' +
        '<div class="skeleton" style="height:372px;border-radius:10px;margin-top:14px"></div>' +
        '<div class="skeleton sk-line w40" style="margin-top:24px"></div>' +
        '<div class="skeleton" style="height:180px;border-radius:10px;margin-top:12px"></div>' +
      '</div>';
  }

  async function loadAll() {
    if (!S) return;
    const meta = S.meta;
    try {
      const [quotes, bars, news] = await Promise.all([
        API.quotes([meta]).catch(() => []),
        API.kline(meta, S.klt, 180, 60000).catch(() => []),
        API.news(meta.name || meta.code).catch(() => [])
      ]);
      if (!S) return;
      const quote = quotes.find(q => q.secid === meta.secid) || null;
      if (!quote) {
        S.drawer.innerHTML = skeleton(meta).replace(
          '<div class="skeleton" style="height:120px;border-radius:10px"></div>',
          U.errorState('未能获取该股票的行情，请检查代码或稍后重试', 'retry-drawer')
        );
        return;
      }
      S.quote = quote;
      S.bars = bars || [];
      S.news = news || [];
      if (quote.name) S.meta.name = quote.name;
      if (quote.industry) S.meta.industry = quote.industry;
      render();
      loadValue();
      loadAnnouncements();
    } catch (e) {
      if (!S) return;
      S.drawer.innerHTML = skeleton(meta).replace(
        '<div class="skeleton" style="height:120px;border-radius:10px"></div>',
        U.errorState('详情加载失败：' + (e.message || '网络异常'), 'retry-drawer')
      );
    }
  }

  async function refreshQuiet() {
    if (!S || !S.quote) return;
    try {
      const [quotes, bars, news] = await Promise.all([
        API.quotes([S.meta]),
        API.kline(S.meta, S.klt, 180, 60000),
        API.news(S.meta.name || S.meta.code)
      ]);
      if (!S) return;
      const q = quotes.find(x => x.secid === S.secid);
      if (q) S.quote = q;
      if (bars && bars.length) S.bars = bars;
      if (news) S.news = news;
      S.metrics = null;
      paintHeader();
      drawChart();
      paintLevels();
      paintFactors();
      paintValue();
      paintNews();
    } catch (e) {}
  }

  async function loadValue() {
    if (!S || !S.drawer || S.meta.isIndex) return;
    const wrap = U.$('#value-body', S.drawer);
    if (wrap) {
      wrap.innerHTML = '<div class="sk-card" style="padding:0"><div class="skeleton sk-line w40"></div><div class="skeleton" style="height:90px;margin-top:8px;border-radius:8px"></div></div>';
    }
    try {
      const data = await API.fundamentals(S.secid);
      if (!S) return;
      S.fundamentals = data;
      S.valueError = null;
      paintValue();
    } catch (e) {
      if (!S) return;
      S.fundamentals = null;
      S.valueError = e.message || '财报接口不可用';
      paintValue();
    }
  }

  async function loadAnnouncements() {
    if (!S || !S.drawer || S.meta.isIndex) return;
    try {
      const data = await API.announcements(S.secid, 20);
      if (!S) return;
      S.announcements = data;
      S.announcementError = null;
    } catch (e) {
      if (!S) return;
      S.announcements = null;
      S.announcementError = e.message || '公告接口不可用';
    }
    paintAnnouncements();
  }

  async function loadChart(showLoading) {
    if (!S) return;
    const wrap = U.$('.chart-wrap', S.drawer);
    if (showLoading && wrap) {
      let loading = U.$('.chart-loading', wrap);
      if (!loading) {
        loading = document.createElement('div');
        loading.className = 'chart-loading';
        wrap.appendChild(loading);
      }
      loading.textContent = '加载 K 线…';
      loading.style.display = 'grid';
    }
    const bars = await API.kline(S.meta, S.klt, 180, 60000);
    if (!S) return;
    S.bars = bars;
    S.metrics = null;
    drawChart();
    paintLevels();
    paintFactors();
    paintValue();
    if (wrap) {
      const loading = U.$('.chart-loading', wrap);
      if (loading) loading.style.display = 'none';
    }
  }

  function render() {
    if (!S || !S.drawer) return;
    S.drawer.innerHTML = '' +
      '<div class="drawer-head">' +
        '<div class="dh-top">' +
          '<div class="dh-id">' +
            '<div class="dh-name" id="dh-name"></div>' +
            '<div class="dh-code" id="dh-code"></div>' +
          '</div>' +
          '<div class="dh-price" id="dh-price"></div>' +
          '<div class="dh-actions">' +
            (S.meta.isIndex ? '' : '<button class="icon-btn" data-action="toggle-watch" id="dh-watch" title="加入自选">' + U.icon('star') + '</button>') +
            '<button class="icon-btn" data-action="close" title="关闭 (Esc)">' + U.icon('close') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="dh-meta" id="dh-meta"></div>' +
      '</div>' +
      '<div class="drawer-body">' +
        '<div class="chart-card">' +
          '<div class="chart-toolbar">' +
            '<div class="seg seg-sm" id="drawer-period">' +
              '<button type="button" data-klt="101" class="is-active">日 K</button>' +
              '<button type="button" data-klt="102">周 K</button>' +
              '<button type="button" data-klt="103">月 K</button>' +
            '</div>' +
            '<div class="chart-legend">' +
              '<span><i style="background:#F0A020"></i>MA5</span>' +
              '<span><i style="background:#2B5AED"></i>MA10</span>' +
              '<span><i style="background:#9B51E0"></i>MA20</span>' +
              '<span><i style="background:#8A919F"></i>MA60</span>' +
            '</div>' +
            '<span class="spacer"></span><span class="card-sub">前复权</span>' +
          '</div>' +
          '<div class="chart-wrap"><canvas id="drawer-chart"></canvas><div class="chart-loading">加载 K 线…</div></div>' +
          '<div class="chart-levels-legend" id="drawer-levels"></div>' +
        '</div>' +
        '<section class="section">' +
          '<div class="section-head">' +
            '<div class="section-title">' + U.icon('flame') + '利多 / 利空因素<span class="tag tag-blue">规则引擎</span></div>' +
            '<div class="section-tools"><span class="hint" id="factor-time"></span></div>' +
          '</div>' +
          '<div class="rule-disclaimer">' + U.icon('info') + '<span>以下为规则自动归纳，仅供研究参考，不构成投资建议。</span></div>' +
          '<div class="factor-grid" id="factor-grid"></div>' +
        '</section>' +
        '<section class="section">' +
          '<div class="section-head"><div class="section-title">' + U.icon('target') + '关键价位</div><span class="hint">已在 K 线上以虚线标注</span></div>' +
          '<div class="key-levels" id="key-levels"></div>' +
        '</section>' +
        (S.meta.isIndex ? '' :
        '<section class="section">' +
          '<div class="section-head">' +
            '<div class="section-title">' + U.icon('chart') + '投资价值分析<span class="tag tag-blue">规则引擎</span></div>' +
            '<span class="hint">技术面 + 财报 + 巴菲特 / 格雷厄姆</span>' +
          '</div>' +
          '<div id="value-body"><div class="sk-card" style="padding:0"><div class="skeleton sk-line w40"></div><div class="skeleton" style="height:90px;margin-top:8px;border-radius:8px"></div></div></div>' +
        '</section>') +
        (S.meta.isIndex ? '' :
        '<section class="section">' +
          '<div class="section-head">' +
            '<div class="section-title">' + U.icon('report') + '公告追踪<span class="tag tag-blue">规则归纳</span></div>' +
            '<div class="section-tools"><button class="btn btn-sm" data-action="go-announcements">全部公告</button></div>' +
          '</div>' +
          '<div id="ann-summary"></div>' +
          '<div id="ann-list"></div>' +
        '</section>') +
        '<section class="section">' +
          '<div class="section-head"><div class="section-title">' + U.icon('note') + '相关新闻</div><div class="section-tools"><span class="hint" id="news-count"></span></div></div>' +
          '<div class="news-list" id="news-list"></div>' +
        '</section>' +
        '<section class="section">' +
          '<div class="section-head"><div class="section-title">' + U.icon('note') + '我的观察笔记</div><span class="hint">自动保存到本地浏览器</span></div>' +
          '<div class="note-box">' +
            '<textarea class="note-area" id="stock-note" placeholder="记录你的观察：核心逻辑、风险点、关键价位、后续跟踪计划…"></textarea>' +
            '<div class="note-foot"><span>仅保存在当前浏览器，不上传服务器</span><span id="note-status"></span></div>' +
          '</div>' +
        '</section>' +
      '</div>';

    paintHeader();
    drawChart();
    const loadingEl = U.$('.chart-loading', S.drawer);
    if (loadingEl && S.bars.length) loadingEl.style.display = 'none';
    paintLevels();
    paintFactors();
    paintWatchBtn();
    paintValue();
    paintAnnouncements();
    paintNews();
    mountNote();
    IW.charts.bindResize(U.$('#drawer-chart', S.drawer), drawChart);
  }

  function paintHeader() {
    if (!S || !S.quote) return;
    const q = S.quote;
    const d = digitsFor(S.meta.market);
    const dir = U.dirOf(q.pct);
    const isIndex = !!S.meta.isIndex;
    const nameEl = U.$('#dh-name', S.drawer);
    if (nameEl) {
      const tag = isIndex
        ? (S.meta.market === 100 || S.meta.market === 124 ? '港股指数' : 'A 股指数')
        : API.marketName(S.meta.market);
      nameEl.innerHTML = U.escapeHtml(q.name || S.meta.name) +
        '<span class="tag ' + (isIndex ? 'tag-outline' : (S.meta.market === 116 ? 'tag-outline' : 'tag-blue')) + '">' + tag + '</span>';
    }
    const codeEl = U.$('#dh-code', S.drawer);
    if (codeEl) {
      const suffix = isIndex ? '' : (S.meta.market === 1 ? '.SH' : S.meta.market === 0 ? '.SZ' : '.HK');
      const kind = isIndex ? '指数' : (q.industry || S.meta.industry || '—');
      codeEl.innerHTML = '<span>' + U.escapeHtml(S.meta.code + suffix) + '</span><span>' + U.escapeHtml(kind) + '</span><span>数据时间 ' + U.hm(new Date(q.time || Date.now())) + '</span>';
    }
    const priceEl = U.$('#dh-price', S.drawer);
    if (priceEl) {
      priceEl.innerHTML = '<b class="num ' + dir + '">' + U.fmtPrice(q.price, d) + '</b>' +
        '<div class="dh-change ' + dir + '"><span class="arrow">' + U.arrowOf(q.pct) + '</span>' +
        U.fmtNum(Math.abs(U.toNum(q.chg) || 0), d) + '（' + U.fmtPct(q.pct) + '）</div>';
    }
    const metaEl = U.$('#dh-meta', S.drawer);
    if (metaEl) {
      const amplitude = q.prevClose ? (Number(q.high) - Number(q.low)) / Number(q.prevClose) * 100 : null;
      const items = isIndex ? [
        ['今开', U.fmtPrice(q.open, d)],
        ['最高', U.fmtPrice(q.high, d)],
        ['最低', U.fmtPrice(q.low, d)],
        ['昨收', U.fmtPrice(q.prevClose, d)],
        ['振幅', amplitude == null || !Number.isFinite(amplitude) ? '—' : amplitude.toFixed(2) + '%'],
        ['成交额', U.fmtAmount(q.amount)]
      ] : [
        ['今开', U.fmtPrice(q.open, d)],
        ['最高', U.fmtPrice(q.high, d)],
        ['最低', U.fmtPrice(q.low, d)],
        ['昨收', U.fmtPrice(q.prevClose, d)],
        ['成交额', U.fmtAmount(q.amount)],
        ['换手率', q.turnover != null ? q.turnover.toFixed(2) + '%' : '—'],
        ['量比', (q.volRatio != null ? q.volRatio : (metrics() && metrics().volRatioCalc)) != null ? (q.volRatio != null ? q.volRatio : metrics().volRatioCalc).toFixed(2) : '—'],
        ['PE(动)', q.pe != null ? q.pe.toFixed(1) : '—'],
        ['总市值', q.mktCap != null ? U.fmtAmount(q.mktCap) : '—']
      ];
      metaEl.innerHTML = items.map(it => '<span>' + it[0] + ' <b class="' + (it[0] === '最高' ? 'up' : it[0] === '最低' ? 'down' : '') + '">' + it[1] + '</b></span>').join('');
    }
  }

  function metrics() {
    if (!S) return null;
    if (S.metrics === undefined || S.metrics === null) {
      S.metrics = IW.rules.computeMetrics(S.bars, S.quote);
    }
    return S.metrics;
  }

  function paintValue() {
    if (!S || !S.drawer || S.meta.isIndex) return;
    const body = U.$('#value-body', S.drawer);
    if (!body || !S.quote) return;
    if (S.valueError) {
      body.innerHTML = U.errorState('财报数据暂不可用：' + S.valueError, 'retry-value');
      return;
    }
    if (!S.fundamentals) {
      body.innerHTML = '<div class="val-empty">正在读取财报数据…</div>';
      return;
    }
    const m = metrics();
    const q = Object.assign({}, S.quote, {
      volRatio: S.quote.volRatio != null ? S.quote.volRatio : (m ? m.volRatioCalc : null)
    });
    const analysis = IW.value.analyze({ quote: q, metrics: m, fundamentals: S.fundamentals });
    body.innerHTML = IW.value.render(analysis);
  }

  function drawChart() {
    if (!S || !S.drawer) return;
    const canvas = U.$('#drawer-chart', S.drawer);
    if (!canvas || !S.bars.length) return;
    const m = metrics();
    const d = digitsFor(S.meta.market);
    const levels = m ? [
      { price: m.support, label: '支撑 ' + U.fmtPrice(m.support, d), color: '#1BA035', dash: [5, 4] },
      { price: m.resistance, label: '压力 ' + U.fmtPrice(m.resistance, d), color: '#E4393C', dash: [5, 4] },
      { price: m.high20, label: '20日高 ' + U.fmtPrice(m.high20, d), color: '#B07ACC', dash: [2, 3] },
      { price: m.low20, label: '20日低 ' + U.fmtPrice(m.low20, d), color: '#7C9BD6', dash: [2, 3] }
    ] : [];
    IW.charts.kline(canvas, { bars: S.bars, levels: levels, digits: d });
  }

  function paintLevels() {
    if (!S || !S.drawer) return;
    const el = U.$('#drawer-levels', S.drawer);
    if (!el) return;
    const m = metrics();
    if (!m) { el.innerHTML = ''; return; }
    const d = digitsFor(S.meta.market);
    const defs = [
      { color: '#1BA035', label: '支撑（10日）', value: m.support, gap: (m.price - m.support) / m.price * 100 },
      { color: '#E4393C', label: '压力（10日）', value: m.resistance, gap: (m.resistance - m.price) / m.price * 100 },
      { color: '#B07ACC', label: '20 日高点', value: m.high20, gap: (m.high20 - m.price) / m.price * 100 },
      { color: '#7C9BD6', label: '20 日低点', value: m.low20, gap: (m.low20 - m.price) / m.price * 100 }
    ];
    el.innerHTML = defs.map(x =>
      '<span class="level-pill" style="color:' + x.color + '"><i></i>' + x.label + ' ' + U.fmtPrice(x.value, d) +
      '<span class="muted" style="color:var(--text-4)">（' + (x.gap >= 0 ? '+' : '') + x.gap.toFixed(1) + '%）</span></span>'
    ).join('');
  }

  function paintFactors() {
    if (!S || !S.drawer) return;
    const grid = U.$('#factor-grid', S.drawer);
    if (!grid) return;
    const factors = IW.rules.buildFactors({
      quote: S.quote, metrics: metrics(), bars: S.bars, news: S.news, name: S.meta.name
    });
    S.factors = factors;
    const cats = [
      { key: 'tech', label: '技术面', icon: 'chart' },
      { key: 'fund', label: '基本面', icon: 'info' },
      { key: 'flow', label: '资金面', icon: 'flame' },
      { key: 'news', label: '消息面', icon: 'note' }
    ];
    grid.innerHTML = cats.map(cat => {
      const list = factors.filter(f => f.cat === cat.key);
      return '<div class="factor-group">' +
        '<div class="fg-head">' + U.icon(cat.icon) + cat.label + '<em>' + list.length + ' 条</em></div>' +
        '<div class="fg-body">' + list.map(factorHtml).join('') + '</div>' +
      '</div>';
    }).join('');
    const timeEl = U.$('#factor-time', S.drawer);
    if (timeEl) timeEl.textContent = '归纳于 ' + U.hm(new Date());
  }

  function factorHtml(f) {
    const dirCls = f.direction === '利多' ? 'up' : (f.direction === '利空' ? 'down' : 'flat');
    return '<div class="factor">' +
      '<div class="factor-top">' +
        '<span class="f-dir ' + dirCls + '">' + f.direction + '</span>' +
        U.stars(f.strength) +
        '<span class="f-time">' + U.escapeHtml(f.time || '') + '</span>' +
      '</div>' +
      '<div class="factor-title">' + U.escapeHtml(f.title) + '</div>' +
      '<div class="factor-basis">依据：' + U.escapeHtml(f.basis) + '</div>' +
      '<div class="factor-meta"><span>来源：' + U.escapeHtml(f.source) + '</span><span>规则 ' + U.escapeHtml(f.id) + '</span></div>' +
    '</div>';
  }

  function paintAnnouncements() {
    if (!S || !S.drawer || S.meta.isIndex) return;
    const summaryEl = U.$('#ann-summary', S.drawer);
    const listEl = U.$('#ann-list', S.drawer);
    if (!summaryEl || !listEl) return;
    if (S.announcementError) {
      listEl.innerHTML = U.errorState('公告读取失败：' + S.announcementError, 'retry-announcements');
      summaryEl.innerHTML = '';
      return;
    }
    if (!S.announcements) {
      summaryEl.innerHTML = '';
      listEl.innerHTML = '<div class="ann-empty">正在读取公告…</div>';
      return;
    }
    const data = S.announcements;
    const list = data.list || [];
    if (!list.length) {
      summaryEl.innerHTML = '';
      listEl.innerHTML = '<div class="ann-empty">近期没有披露公告。</div>';
      return;
    }
    const counts = {};
    list.forEach(item => { counts[item.categoryLabel] = (counts[item.categoryLabel] || 0) + 1; });
    const chips = Object.keys(counts)
      .sort((a, b) => counts[b] - counts[a])
      .map(label => '<span class="ann-chip">' + U.escapeHtml(label) + ' ' + counts[label] + '</span>')
      .join('');
    summaryEl.innerHTML = '<div class="ann-summary">' +
      '<div class="ann-summary-text">' + U.escapeHtml(data.summary || '') + '</div>' +
      '<div class="ann-chips">' + chips + '</div>' +
      '</div>';
    const shown = list.slice(0, 8);
    listEl.innerHTML = '<div class="ann-list">' + shown.map(item =>
      '<a class="ann-item" href="' + U.escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="ann-date">' + U.escapeHtml(String(item.date || '').slice(5)) + '</span>' +
        '<span class="ann-main"><span class="ann-title">' + U.escapeHtml(item.title) + '</span>' +
        '<span class="ann-meta"><span class="ann-tag is-' + item.category + '">' + U.escapeHtml(item.categoryLabel) + '</span>' +
        (item.columns && item.columns.length ? U.escapeHtml(item.columns.slice(0, 2).join(' · ')) : '') + '</span></span>' +
      '</a>'
    ).join('') + '</div>' +
      (list.length > shown.length ? '<div class="ann-more">共 ' + list.length + ' 条，可在「公告追踪」查看全部</div>' : '');
  }

  function paintNews() {
    if (!S || !S.drawer) return;
    const el = U.$('#news-list', S.drawer);
    if (!el) return;
    if (!S.news.length) {
      el.innerHTML = '<div class="empty" style="padding:24px 12px"><p>暂无相关新闻，稍后自动重试</p></div>';
      return;
    }
    const countEl = U.$('#news-count', S.drawer);
    if (countEl) countEl.textContent = '共 ' + S.news.length + ' 条 · 按时间倒序';
    el.innerHTML = S.news.map(n => {
      const title = U.escapeHtml(n.title);
      const meta = '<div class="news-meta"><span>' + U.escapeHtml(n.source || '—') + '</span><span>' + U.escapeHtml(String(n.time || '').slice(0, 16)) + '</span>' + (n.demo ? '<span class="tag tag-warn">演示</span>' : '') + '</div>';
      if (n.url) {
        return '<a class="news-item" href="' + U.escapeHtml(n.url) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="news-dot"></span><div class="news-main"><div class="news-title">' + title + '</div>' + meta + '</div>' +
          '<span class="news-arrow">' + U.icon('external', 'icon-sm') + '</span></a>';
      }
      return '<div class="news-item"><span class="news-dot"></span><div class="news-main"><div class="news-title">' + title + '</div>' + meta + '</div></div>';
    }).join('');
  }

  function mountNote() {
    const area = U.$('#stock-note', S.drawer);
    const status = U.$('#note-status', S.drawer);
    if (!area) return;
    const noteSecid = S.secid;
    area.value = store.getNote(noteSecid);
    if (status) status.textContent = area.value ? '已载入上次记录' : '尚未记录';
    const save = U.debounce(() => {
      store.setNote(noteSecid, area.value);
      if (status) {
        status.textContent = '已自动保存 ' + U.hms();
        status.classList.add('saved');
      }
    }, 500);
    area.addEventListener('input', save);
  }

  function paintWatchBtn() {
    if (!S || !S.drawer) return;
    const btn = U.$('#dh-watch', S.drawer);
    if (!btn) return;
    const item = store.findItem(S.secid);
    btn.title = item ? '移出自选' : '加入自选';
    btn.style.color = item ? '#F0A020' : '';
    btn.innerHTML = '<svg class="icon"><use href="#i-star" style="' + (item ? 'fill:currentColor' : '') + '"/></svg>';
  }

  function toggleWatch() {
    if (!S || !S.quote) return;
    const item = store.findItem(S.secid);
    if (item) {
      store.removeStock(S.secid);
      IW.ui.toast({ title: '已移出自选', desc: item.name + ' ' + item.code, type: 'success' });
    } else {
      const r = store.addStock({
        secid: S.secid, code: S.meta.code, name: S.quote.name || S.meta.name,
        market: S.meta.market, industry: S.quote.industry || S.meta.industry
      }, 'core');
      if (r.ok) IW.ui.toast({ title: '已加入自选', desc: '已放入「' + r.group + '」', type: 'success' });
      else IW.ui.toast({ title: '已在自选池中', desc: '无需重复添加', type: 'alert', duration: 2200 });
    }
    paintWatchBtn();
    if (IW.app) IW.app.refreshWatch(true);
  }

  function close(immediate) {
    if (!S) return;
    const snap = S;
    S = null;
    if (snap.timer) clearInterval(snap.timer);
    if (snap.onKey) document.removeEventListener('keydown', snap.onKey);
    document.body.style.overflow = '';
    if (snap.backdrop) snap.backdrop.classList.remove('is-open');
    if (snap.drawer) snap.drawer.classList.remove('is-open');
    const done = () => {
      if (snap.backdrop) snap.backdrop.remove();
      if (snap.drawer) snap.drawer.remove();
    };
    if (immediate) done(); else setTimeout(done, 260);
  }

  IW.drawer = { open, close };
})();
