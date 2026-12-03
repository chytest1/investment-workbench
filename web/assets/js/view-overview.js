/* 市场总览（M1） */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;

  let S = null;

  function shell() {
    return '' +
      '<div class="view-head">' +
        '<div class="vh-left"><h2>市场总览</h2><p>指数、情绪与板块结构 · 指数每 5 秒刷新</p></div>' +
        '<div class="vh-actions">' +
          '<div class="seg" id="period-seg">' +
            '<button type="button" data-period="intraday">分时</button>' +
            '<button type="button" data-period="day">日 K</button>' +
            '<button type="button" data-period="week">周 K</button>' +
          '</div>' +
          '<span class="vh-time" id="ov-time">更新于 —</span>' +
        '</div>' +
      '</div>' +
      '<div id="ov-banner"></div>' +
      '<div class="index-grid" id="index-grid">' +
        U.skeletonIndexCard().repeat(5) +
      '</div>' +
      '<div id="feature-slot"><div class="feature-bar"><div class="feature-icon">' + U.icon('chart') + '</div><div class="feature-main"><div class="skeleton sk-line" style="width:54%;height:13px"></div></div></div></div>' +
      '<div class="card sentiment-card" id="sentiment-card">' +
        '<div class="card-head bordered">' +
          '<div class="card-title">' + U.icon('chart') + '市场情绪</div>' +
          '<div class="card-tools"><span class="card-sub">涨跌家数按行业板块汇总</span></div>' +
        '</div>' +
        '<div class="card-body" id="senti-body">' +
          '<div class="sk-card" style="padding:0 0 6px">' +
            '<div class="skeleton" style="height:26px;width:40%"></div>' +
            '<div class="skeleton" style="height:11px;margin-top:14px"></div>' +
            '<div class="skeleton sk-line w60" style="margin-top:14px"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card treemap-card">' +
        '<div class="card-head bordered">' +
          '<div class="card-title">' + U.icon('grid') + '市场结构<span class="card-sub" style="font-weight:400;margin-left:4px">行业板块热力图 · 面积 = 成交额，颜色 = 涨跌幅</span></div>' +
          '<div class="card-tools"><span class="card-sub" id="tm-count">—</span></div>' +
        '</div>' +
        '<div class="card-body" style="padding-top:10px">' +
          '<div class="treemap" id="treemap"></div>' +
          '<div class="treemap-foot">' +
            '<div class="tm-scale"><span>跌</span><span class="tm-gradient"></span><span>涨</span></div>' +
            '<span>颜色深浅代表涨跌幅大小</span>' +
            '<span class="spacer"></span>' +
            '<span id="tm-updated">—</span>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function startTimers() {
    if (!S || S.timers.length) return;
    S.timers.push(setInterval(() => { if (!document.hidden) refreshQuotes(); }, 5000));
    S.timers.push(setInterval(() => { if (!document.hidden) { refreshSparks(); refreshMarket(); } }, 60000));
  }

  function clearTimers() {
    if (!S) return;
    S.timers.forEach(t => clearInterval(t));
    S.timers = [];
  }

  function mount(root) {
    S = {
      root: root, refs: {}, quotes: [], sparks: {}, sectors: [], limits: null, north: null,
      amountPrev: null, period: U.storage.get('period', 'intraday'), cardEls: {},
      sparkSeq: 0, timers: [], marketAt: 0, mounted: true, error: '',
      ac: new AbortController()
    };
    if (['intraday', 'day', 'week'].indexOf(S.period) < 0) S.period = 'intraday';
    root.innerHTML = shell();
    S.refs.grid = U.$('#index-grid', root);
    S.refs.feature = U.$('#feature-slot', root);
    S.refs.senti = U.$('#senti-body', root);
    S.refs.treemap = U.$('#treemap', root);
    S.refs.tmCount = U.$('#tm-count', root);
    S.refs.tmUpdated = U.$('#tm-updated', root);
    S.refs.banner = U.$('#ov-banner', root);
    S.refs.time = U.$('#ov-time', root);
    S.refs.period = U.$('#period-seg', root);

    paintPeriodButtons();
    bind();
    refreshAll();
    startTimers();
    if (IW.app) IW.app.markUpdated();
  }

  function bind() {
    S.root.addEventListener('click', e => {
      const periodBtn = e.target.closest('[data-period]');
      if (periodBtn) {
        const p = periodBtn.getAttribute('data-period');
        if (p && p !== S.period) {
          S.period = p;
          U.storage.set('period', p);
          paintPeriodButtons();
          paintSparkLabels();
          refreshSparks();
        }
        return;
      }
      const indexCard = e.target.closest('.index-card[data-secid]');
      if (indexCard) {
        const secid = indexCard.getAttribute('data-secid');
        if (IW.drawer) IW.drawer.open(secid);
        return;
      }
      const action = e.target.closest('[data-action]');
      if (!action) return;
      const name = action.getAttribute('data-action');
      if (name === 'retry-market') refreshMarket();
      if (name === 'retry-quotes') refreshQuotes();
      if (name === 'retry-connect' && IW.app) IW.app.reconnect();
    }, { signal: S.ac.signal });
    S.onResize = U.debounce(() => {
      paintSparks();
      renderTreemap();
    }, 180);
    window.addEventListener('resize', S.onResize, { signal: S.ac.signal });
  }

  function paintPeriodButtons() {
    if (!S.refs.period) return;
    U.$$('button', S.refs.period).forEach(b => {
      b.classList.toggle('is-active', b.getAttribute('data-period') === S.period);
    });
    paintSparkLabels();
  }

  function paintSparkLabels() {
    const label = S.period === 'intraday' ? '分时' : (S.period === 'day' ? '60 日' : '52 周');
    Object.keys(S.cardEls).forEach(secid => {
      const el = S.cardEls[secid].root.querySelector('.ic-spark-label');
      if (el) el.textContent = label;
    });
  }

  async function refreshAll() {
    await Promise.all([refreshQuotes(), refreshSparks(), refreshMarket()]);
    if (S) S.refs.time.textContent = '更新于 ' + U.hms();
  }

  async function refreshQuotes() {
    if (!S) return;
    const list = await API.quotes(API.INDEX_META);
    if (!S) return;
    if (!list || !list.length) {
      S.error = '指数行情加载失败';
      paintBanner();
      return;
    }
    S.quotes = list;
    const mode = API.state.mode;
    paintCards();
    if (S.lastMode && S.lastMode !== mode) refreshSparks();
    S.lastMode = mode;
    if (S.sectors.length) { paintSentiment(); paintFeature(); }
    paintBanner();
    if (IW.app) IW.app.markUpdated();
    S.refs.time.textContent = '更新于 ' + U.hms();
  }

  function buildCards() {
    const grid = S.refs.grid;
    grid.innerHTML = '';
    S.cardEls = {};
    API.INDEX_META.forEach(meta => {
      const card = document.createElement('article');
      card.className = 'card index-card';
      card.setAttribute('data-secid', meta.secid);
      const suffix = meta.code + (meta.market === 1 ? '.SH' : (meta.market === 0 ? '.SZ' : ''));
      card.innerHTML = '' +
        '<div class="ic-top">' +
          '<div><div class="ic-name">' + U.escapeHtml(meta.name) + '</div>' +
          '<div class="ic-code">' + U.escapeHtml(suffix) + '</div></div>' +
          '<span class="ic-market">' + (meta.market === 1 ? '沪' : meta.market === 0 ? '深' : '港') + '</span>' +
        '</div>' +
        '<div class="ic-price-row"><span class="ic-price num">—</span><span class="ic-pct num flat">—</span></div>' +
        '<div class="ic-sub"><span>涨跌 <b class="ic-chg">—</b></span><span>成交 <b class="ic-amount">—</b></span></div>' +
        '<div class="ic-spark"><canvas></canvas><span class="ic-spark-label">分时</span><span class="ic-open">详情<i>›</i></span></div>';
      grid.appendChild(card);
      S.cardEls[meta.secid] = {
        root: card,
        price: card.querySelector('.ic-price'),
        pct: card.querySelector('.ic-pct'),
        chg: card.querySelector('.ic-chg'),
        amount: card.querySelector('.ic-amount'),
        canvas: card.querySelector('canvas')
      };
    });
    paintSparkLabels();
  }

  function paintCards() {
    if (!S.quotes.length) return;
    if (!Object.keys(S.cardEls).length) buildCards();
    API.INDEX_META.forEach(meta => {
      const q = S.quotes.find(x => x.secid === meta.secid);
      const card = S.cardEls[meta.secid];
      if (!q || !card) return;
      const dir = U.dirOf(q.pct);
      card.root.classList.remove('tone-up', 'tone-down', 'tone-flat');
      card.root.classList.add('tone-' + dir);
      card.price.textContent = U.fmtPrice(q.price, 2);
      card.price.className = 'ic-price num ' + dir;
      card.pct.innerHTML = '<span class="arrow">' + U.arrowOf(q.pct) + '</span>' + U.fmtPct(q.pct);
      card.pct.className = 'ic-pct num ' + dir;
      card.chg.textContent = U.fmtSigned(q.chg, 2);
      card.chg.className = 'ic-chg ' + dir;
      card.amount.textContent = U.fmtAmount(q.amount);
      card.amount.className = 'ic-amount';
      card.canvas.title = meta.name + ' ' + (S.period === 'intraday' ? '分时走势' : (S.period === 'day' ? '近 60 日' : '近 52 周'));
    });
    paintSparks();
  }

  async function refreshSparks() {
    if (!S) return;
    const seq = ++S.sparkSeq;
    const period = S.period;
    const results = await Promise.all(API.INDEX_META.map(async meta => {
      try {
        if (period === 'intraday') {
          const t = await API.trends(meta);
          return { secid: meta.secid, points: t.points.map(p => p.price), base: t.prevClose };
        }
        const bars = await API.kline(meta, period === 'week' ? 102 : 101, period === 'week' ? 52 : 60, 5 * 60 * 1000);
        return { secid: meta.secid, points: bars.map(b => b.close), base: bars.length ? bars[0].close : null };
      } catch (e) {
        return { secid: meta.secid, points: [], base: null };
      }
    }));
    if (!S || seq !== S.sparkSeq || period !== S.period) return;
    results.forEach(r => {
      if (r.points.length) S.sparks[r.secid] = r;
      else delete S.sparks[r.secid];
    });
    paintSparks();
  }

  function paintSparks() {
    if (!S) return;
    API.INDEX_META.forEach(meta => {
      const card = S.cardEls[meta.secid];
      if (!card) return;
      const data = S.sparks[meta.secid];
      if (!data || !data.points.length) {
        const canvas = card.canvas;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.restore();
        }
        return;
      }
      const q = S.quotes.find(x => x.secid === meta.secid);
      const dir = q ? U.dirOf(q.pct) : 'flat';
      IW.charts.sparkline(card.canvas, data.points, {
        baseline: data.base,
        color: dir === 'up' ? '#E4393C' : (dir === 'down' ? '#1BA035' : '#8A919F')
      });
    });
  }

  async function refreshMarket() {
    if (!S) return;
    S.error = '';
    try {
      const [sectors, limits, north, prevAmt] = await Promise.all([
        API.sectors(), API.limits(), API.north(), fetchAmountPrev()
      ]);
      if (!S) return;
      S.sectors = sectors || [];
      S.limits = limits;
      S.north = north;
      S.amountPrev = prevAmt;
      S.marketAt = Date.now();
      paintSentiment();
      paintFeature();
      renderTreemap();
    } catch (e) {
      if (!S) return;
      S.error = '板块数据加载失败';
      S.refs.senti.innerHTML = U.errorState('市场情绪数据加载失败', 'retry-market');
      S.refs.treemap.innerHTML = U.errorState('行业板块数据加载失败', 'retry-market');
    }
  }

  async function fetchAmountPrev() {
    try {
      const [sh, sz] = await Promise.all([
        API.kline(API.INDEX_META[0], 101, 4, 5 * 60 * 1000),
        API.kline(API.INDEX_META[1], 101, 4, 5 * 60 * 1000)
      ]);
      if (sh.length < 2 || sz.length < 2) return null;
      const prevSh = sh[sh.length - 2], prevSz = sz[sz.length - 2];
      if (!prevSh.amount || !prevSz.amount) return null;
      return prevSh.amount + prevSz.amount;
    } catch (e) { return null; }
  }

  function breadth() {
    const list = S.sectors || [];
    let adv = 0, dec = 0;
    list.forEach(s => { adv += s.adv || 0; dec += s.dec || 0; });
    return { adv, dec, total: adv + dec, count: list.length };
  }

  function marketAmount() {
    const sh = S.quotes.find(q => q.secid === '1.000001');
    const sz = S.quotes.find(q => q.secid === '0.399001');
    if (!sh || !sz || !sh.amount || !sz.amount) return null;
    return sh.amount + sz.amount;
  }

  function paintSentiment() {
    const b = breadth();
    const amount = marketAmount();
    const ratio = b.dec ? (b.adv / b.dec) : null;
    const upPct = b.total ? (b.adv / b.total) * 100 : 50;
    const downPct = 100 - upPct;
    const limitUp = S.limits && S.limits.up != null ? S.limits.up : null;
    const limitDown = S.limits && S.limits.down != null ? S.limits.down : null;
    const amtDelta = (amount && S.amountPrev) ? ((amount / S.amountPrev - 1) * 100) : null;

    const northText = S.north && S.north.value ? U.fmtAmount(S.north.value * 1e4) : '—';
    const html = '' +
      '<div class="senti-layout">' +
        '<div class="senti-left">' +
          '<div class="senti-top">' +
            '<div class="senti-count"><b class="up num">' + (b.adv ? U.fmtNum(b.adv, 0) : '—') + '</b><span>上涨家数</span></div>' +
            '<div class="senti-divider"></div>' +
            '<div class="senti-count"><b class="down num">' + (b.dec ? U.fmtNum(b.dec, 0) : '—') + '</b><span>下跌家数</span></div>' +
          '</div>' +
          '<div class="breadth-bar" title="上涨 ' + upPct.toFixed(1) + '% / 下跌 ' + downPct.toFixed(1) + '%">' +
            '<span class="bb-up" style="width:' + upPct.toFixed(2) + '%"></span>' +
            '<span class="bb-down" style="width:' + downPct.toFixed(2) + '%"></span>' +
          '</div>' +
          '<div class="breadth-legend">' +
            '<span><i style="background:var(--up)"></i>上涨 ' + upPct.toFixed(1) + '%</span>' +
            '<span><i style="background:var(--down)"></i>下跌 ' + downPct.toFixed(1) + '%</span>' +
            '<span>' + (ratio ? '涨跌比 ' + ratio.toFixed(2) : '涨跌比 —') + '</span>' +
          '</div>' +
          '<div class="hint" style="margin-top:7px">共统计 ' + (b.count || '—') + ' 个行业板块的涨跌家数</div>' +
        '</div>' +
        '<div class="stat-grid">' +
          '<div class="stat"><div class="stat-label">涨停家数</div><div class="stat-value up">' + (limitUp == null ? '—' : U.fmtNum(limitUp, 0)) + '<small>家</small></div><div class="stat-delta">' + (limitUp == null ? '接口暂无数据' : '短线情绪参考') + '</div></div>' +
          '<div class="stat"><div class="stat-label">跌停家数</div><div class="stat-value ' + (limitDown ? 'down' : 'flat') + '">' + (limitDown == null ? '—' : U.fmtNum(limitDown, 0)) + '<small>家</small></div><div class="stat-delta">' + (limitDown == null ? '接口暂无数据' : '风险释放参考') + '</div></div>' +
          '<div class="stat"><div class="stat-label">两市成交额</div><div class="stat-value">' + (amount ? U.fmtAmount(amount) : '—') + '</div><div class="stat-delta ' + (amtDelta != null ? U.dirOf(amtDelta) : '') + '">' + (amtDelta == null ? '较上日 —' : '较上日 ' + (amtDelta > 0 ? '▲' : '▼') + ' ' + Math.abs(amtDelta).toFixed(1) + '%') + '</div></div>' +
          '<div class="stat" title="北向资金实时净买额自 2024 年起不再逐笔披露，接口无有效数据时显示 —"><div class="stat-label">北向资金</div><div class="stat-value flat">' + northText + '</div><div class="stat-delta">' + (northText === '—' ? '实时数据未披露' : '当日净买额') + '</div></div>' +
        '</div>' +
      '</div>';

    S.refs.senti.innerHTML = html;
  }

  function buildFeatureCtx() {
    const b = breadth();
    const amount = marketAmount();
    const sorted = (S.sectors || []).slice().sort((x, y) => (y.pct || 0) - (x.pct || 0));
    return {
      indices: S.quotes, adv: b.adv || null, dec: b.dec || null,
      amount: amount, amountPrev: S.amountPrev,
      limitUp: S.limits ? S.limits.up : null,
      limitDown: S.limits ? S.limits.down : null,
      topSector: sorted[0] || null
    };
  }

  function paintFeature() {
    const ctx = buildFeatureCtx();
    const f = IW.rules.marketFeature(ctx);
    S.feature = f;
    const ruleText = f.ruleIds.length ? f.ruleIds.join(' · ') : '—';
    S.refs.feature.innerHTML = '' +
      '<div class="feature-bar">' +
        '<div class="feature-icon">' + U.icon('chart') + '</div>' +
        '<div class="feature-main">' +
          '<div class="feature-label">一句话市场特征 · 规则生成</div>' +
          '<div class="feature-text">' + U.escapeHtml(f.text) + '</div>' +
        '</div>' +
        '<span class="feature-rules" title="触发规则：' + U.escapeHtml(ruleText) + '">' + U.escapeHtml(ruleText) + '</span>' +
      '</div>';
  }

  function renderTreemap() {
    if (!S || !S.refs.treemap) return;
    const list = (S.sectors || []).slice().sort((a, b) => (b.amount || 0) - (a.amount || 0)).slice(0, 42);
    if (!list.length) {
      S.refs.treemap.innerHTML = U.emptyState({
        icon: 'grid', title: '板块数据暂不可用',
        desc: '行业板块接口暂未返回数据，指数与自选行情不受影响。',
        action: { id: 'retry-market', label: '重试板块' }
      });
      if (S.refs.tmCount) S.refs.tmCount.textContent = '—';
      return;
    }
    IW.charts.treemap(S.refs.treemap, list);
    if (S.refs.tmCount) S.refs.tmCount.textContent = '前 ' + list.length + ' 个板块';
    if (S.refs.tmUpdated) S.refs.tmUpdated.textContent = '板块更新 ' + U.hms(new Date(S.marketAt || Date.now()));
  }

  function paintBanner() {
    if (!S.refs.banner) return;
    if (API.state.mode === 'demo') {
      S.refs.banner.innerHTML = '' +
        '<div class="data-banner">' + U.icon('warning') +
          '<span>实时行情接口不可用，当前为<b>演示数据</b>，仅用于界面与规则演示。</span>' +
          '<button class="btn btn-sm" data-action="retry-connect">重试连接</button>' +
        '</div>';
    } else if (API.state.lastError && API.state.failures > 0) {
      S.refs.banner.innerHTML = '' +
        '<div class="data-banner">' + U.icon('warning') +
          '<span>行情刷新异常（' + U.escapeHtml(API.state.lastError) + '），正在展示最近一次成功数据。</span>' +
          '<button class="btn btn-sm" data-action="retry-connect">重试</button>' +
        '</div>';
    } else {
      S.refs.banner.innerHTML = '';
    }
  }

  function pause() { clearTimers(); }
  function resume() {
    if (!S) return;
    startTimers();
    refreshAll();
  }
  function unmount() {
    if (!S) return;
    clearTimers();
    // Click and resize listeners live on the persistent #view-root and window,
    // so abort them explicitly; otherwise each visit stacks another copy and a
    // single click runs N handlers.
    if (S.ac) S.ac.abort();
    S = null;
  }

  IW.views = IW.views || {};
  IW.views.overview = { mount, unmount, pause, resume, refreshAll };
})();
