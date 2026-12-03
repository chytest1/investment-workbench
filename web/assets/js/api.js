/* 投资工作台 · 行情数据层
   数据源：东方财富公开行情接口（JSONP，无需密钥）。
   实时接口不可用时自动降级为演示数据，并在界面上明确标注。 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;

  const INDEX_META = [
    { code: '000001', name: '上证指数', secid: '1.000001', market: 1, short: '上证', type: 'index' },
    { code: '399001', name: '深证成指', secid: '0.399001', market: 0, short: '深证', type: 'index' },
    { code: '399006', name: '创业板指', secid: '0.399006', market: 0, short: '创业板', type: 'index' },
    { code: 'HSI', name: '恒生指数', secid: '100.HSI', market: 100, short: '恒指', type: 'index' },
    { code: 'HSTECH', name: '恒生科技指数', secid: '124.HSTECH', market: 124, short: '恒生科技', type: 'index' }
  ];

  const state = {
    mode: 'connecting',       // connecting | live | demo
    liveOk: false,
    forcedDemo: false,
    lastError: '',
    lastSuccess: 0,
    lastUpdate: 0,
    failures: 0
  };

  const cache = new Map();
  let modeResolve = null;
  let modeSettled = false;
  const modeReady = new Promise(resolve => { modeResolve = resolve; });
  function settleMode() {
    if (modeSettled) return;
    modeSettled = true;
    if (modeResolve) modeResolve();
  }
  async function waitMode() {
    if (state.liveOk || state.mode === 'demo' || state.forcedDemo) return;
    await Promise.race([modeReady, new Promise(r => setTimeout(r, 7000))]);
  }
  function cacheGet(key) { return cache.get(key) || null; }
  function cacheSet(key, value) { cache.set(key, { t: Date.now(), v: value }); }
  function cached(key, ttl, fn) {
    const hit = cacheGet(key);
    if (hit && Date.now() - hit.t < ttl) return Promise.resolve(hit.v);
    return fn().then(v => { cacheSet(key, v); return v; }).catch(err => {
      if (hit) return hit.v;
      throw err;
    });
  }

  const BASE = {
    quote: 'https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&invt=2&secids={secids}&fields=f1,f2,f3,f4,f5,f6,f8,f9,f10,f12,f13,f14,f15,f16,f17,f18,f20,f127&cb={cb}',
    trends: 'https://push2his.eastmoney.com/api/qt/stock/trends2/get?secid={secid}&fields1=f1,f2,f3,f4,f5,f6,f7,f8,f9,f10,f11,f12,f13&fields2=f51,f52,f53,f54,f55,f56,f57,f58&ndays=1&iscr=0&cb={cb}',
    kline: 'https://push2his.eastmoney.com/api/qt/stock/kline/get?secid={secid}&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61&klt={klt}&fqt=1&end=20500101&lmt={lmt}&fltt=2&invt=2&cb={cb}',
    sectors: 'https://push2.eastmoney.com/api/qt/clist/get?pn=1&pz=500&po=1&np=1&fltt=2&invt=2&fid=f3&fs=m:90+t:2&fields=f2,f3,f6,f12,f14,f104,f105,f109,f110,f128,f160&cb={cb}',
    zt: 'https://push2ex.eastmoney.com/getTopicZTPool?ut=7eea3edcaed734bea9cbfc24409ed989&dpt=wz.ztzt&Pageindex=0&pagesize=1&sort=fbt%3Aasc&date={date}&cb={cb}',
    dt: 'https://push2ex.eastmoney.com/getTopicDTPool?ut=7eea3edcaed734bea9cbfc24409ed989&dpt=wz.ztzt&Pageindex=0&pagesize=1&sort=fund%3Aasc&date={date}&cb={cb}',
    north: 'https://push2.eastmoney.com/api/qt/kamt/get?fields1=f1,f2,f3,f4&fields2=f51,f52,f53,f54,f55,f56&cb={cb}',
    suggest: 'https://searchapi.eastmoney.com/api/suggest/get?input={q}&type=14&token=D43BF722C8E33BDC906FB84D85E326E8&count=10&cb={cb}',
    news: 'https://search-api-web.eastmoney.com/search/jsonp?cb={cb}&param={param}'
  };

  function fill(template, vars) {
    return template.replace(/\{(\w+)\}/g, (m, k) => vars[k] == null ? '' : String(vars[k]));
  }

  /** Same-origin Host proxy used inside the DSH panel; avoids browser CORS/CSP. */
  const HOST_PATH = 'api/investment-workbench/data';

  async function hostRequest(kind, params, timeout) {
    const query = new URLSearchParams(Object.assign({ kind: kind }, params || {}));
    const response = await fetch(HOST_PATH + '?' + query.toString(), {
      signal: AbortSignal.timeout(timeout || 12000),
      headers: { accept: 'application/json' }
    });
    let body = null;
    try { body = await response.json(); } catch (e) { body = null; }
    if (!response.ok || !body || body.ok === false) {
      throw new Error((body && body.error) || ('Host route answered HTTP ' + response.status));
    }
    return body.data;
  }

  function upstream(kind, params, url, timeout) {
    if (IW.embed) return hostRequest(kind, params);
    return U.jsonp(url, timeout);
  }

  /* ---------------- 实时行情 ---------------- */
  function normalizeDiff(diff) {
    if (!diff) return [];
    if (Array.isArray(diff)) return diff;
    return Object.keys(diff).map(k => diff[k]);
  }

  function parseQuote(it) {
    const secid = it.f13 + '.' + it.f12;
    return {
      secid: secid,
      code: String(it.f12 || ''),
      market: it.f13,
      name: it.f14 || '',
      price: U.toNum(it.f2),
      pct: U.toNum(it.f3),
      chg: U.toNum(it.f4),
      volume: U.toNum(it.f5),
      amount: U.toNum(it.f6),
      turnover: U.toNum(it.f8),
      pe: U.toNum(it.f9),
      volRatio: U.toNum(it.f10),
      high: U.toNum(it.f15),
      low: U.toNum(it.f16),
      open: U.toNum(it.f17),
      prevClose: U.toNum(it.f18),
      mktCap: U.toNum(it.f20),
      pb: U.toNum(it.f167),
      industry: it.f127 || '',
      time: Date.now()
    };
  }

  const lastQuotes = new Map();
  let lastDemoProbe = 0;

  async function liveQuotes(metas) {
    const secids = metas.map(m => m.secid).join(',');
    const data = await upstream('quote', { secids: secids }, fill(BASE.quote, { secids: secids, cb: '{cb}' }), 8000);
    if (!data || data.rc !== 0 || !data.data) throw new Error('行情接口返回异常');
    const list = normalizeDiff(data.data.diff).map(parseQuote);
    if (!list.length) throw new Error('行情接口无数据');
    const map = {};
    list.forEach(q => { map[q.secid] = q; lastQuotes.set(q.secid, q); });
    return metas.map(m => map[m.secid]).filter(Boolean);
  }

  async function quotes(metas) {
    if (!metas || !metas.length) return [];
    if (state.forcedDemo) { state.mode = 'demo'; settleMode(); return metas.map(m => IW.demo.quote(m)); }

    // 演示模式：每隔 45 秒静默探测一次实时接口，恢复后自动切回
    if (state.mode === 'demo') {
      settleMode();
      if (Date.now() - lastDemoProbe > 45000) {
        lastDemoProbe = Date.now();
        try {
          const list = await liveQuotes(metas);
          cache.clear();
          state.mode = 'live'; state.liveOk = true; state.failures = 0;
          state.lastError = ''; state.lastSuccess = Date.now(); state.lastUpdate = Date.now();
          return list;
        } catch (e) { /* 保持演示模式 */ }
      }
      return metas.map(m => IW.demo.quote(m));
    }

    try {
      const list = await liveQuotes(metas);
      if (!state.liveOk) cache.clear();
      state.mode = 'live'; state.liveOk = true; state.failures = 0;
      state.lastError = ''; state.lastSuccess = Date.now(); state.lastUpdate = Date.now();
      settleMode();
      return list;
    } catch (err) {
      state.failures++;
      state.lastError = err.message || '网络异常';
      // 首次连接失败先重试一次（下一次轮询），避免一次抖动就掉进演示模式
      if (!state.liveOk && state.mode === 'connecting') {
        if (state.failures >= 2) {
          cache.clear();
          state.mode = 'demo';
          settleMode();
          return metas.map(m => IW.demo.quote(m));
        }
        return metas.map(m => lastQuotes.get(m.secid)).filter(Boolean);
      }
      // 已连通行情的会话：短时失败优先复用上一笔，避免用演示数据污染真实行情
      if (state.failures >= 3) {
        cache.clear();
        state.mode = 'demo';
        settleMode();
      }
      return metas.map(m => lastQuotes.get(m.secid) || IW.demo.quote(m));
    }
  }

  /* ---------------- 分时 ---------------- */
  async function trends(meta) {
    const key = 'trend:' + meta.secid + ':' + U.ymd();
    return cached(key, 55000, async () => {
      await waitMode();
      if (state.mode === 'demo' || state.forcedDemo) return IW.demo.trends(meta);
      const data = await upstream('trends', { secid: meta.secid }, fill(BASE.trends, { secid: meta.secid, cb: '{cb}' }), 8000);
      if (!data || data.rc !== 0 || !data.data || !data.data.trends) throw new Error('分时接口返回异常');
      const rows = data.data.trends;
      const points = rows.map(row => {
        const a = String(row).split(',');
        return { time: a[0].slice(11, 16), price: U.toNum(a[2]), avg: U.toNum(a[7]) };
      }).filter(p => p.price !== null);
      const trimmed = points.slice(-240);
      return { prevClose: U.toNum(data.data.preClose), points: trimmed };
    });
  }

  /* ---------------- K 线 ---------------- */
  function parseBars(klines) {
    return klines.map(row => {
      const a = String(row).split(',');
      return {
        date: a[0], open: U.toNum(a[1]), close: U.toNum(a[2]),
        high: U.toNum(a[3]), low: U.toNum(a[4]),
        volume: U.toNum(a[5]), amount: U.toNum(a[6]),
        amplitude: U.toNum(a[7]), pct: U.toNum(a[8]),
        chg: U.toNum(a[9]), turnover: U.toNum(a[10])
      };
    });
  }

  async function kline(meta, klt, lmt, ttl) {
    const key = 'k:' + meta.secid + ':' + klt + ':' + lmt;
    return cached(key, ttl == null ? 60000 : ttl, async () => {
      await waitMode();
      if (state.mode === 'demo' || state.forcedDemo) return IW.demo.bars(meta, klt, lmt);
      const data = await upstream('kline', { secid: meta.secid, klt: klt, lmt: lmt }, fill(BASE.kline, { secid: meta.secid, klt: klt, lmt: lmt, cb: '{cb}' }), 9000);
      if (!data || data.rc !== 0 || !data.data || !data.data.klines) throw new Error('K线接口返回异常');
      return parseBars(data.data.klines);
    });
  }

  /* ---------------- 行业板块 ---------------- */
  async function sectors() {
    return cached('sectors', 60000, async () => {
      await waitMode();
      if (state.mode === 'demo' || state.forcedDemo) return IW.demo.sectors();
      const data = await upstream('sectors', {}, fill(BASE.sectors, { cb: '{cb}' }), 9000);
      if (!data || data.rc !== 0 || !data.data) throw new Error('板块接口返回异常');
      return normalizeDiff(data.data.diff).map(it => ({
        code: it.f12, name: it.f14,
        pct: U.toNum(it.f3), amount: U.toNum(it.f6),
        adv: U.toNum(it.f104), dec: U.toNum(it.f105),
        lead: it.f128 || '',
        r5: U.toNum(it.f109), r10: U.toNum(it.f160), r20: U.toNum(it.f110)
      })).filter(s => s.name && s.pct !== null);
    }).catch(() => []);
  }

  /* ---------------- 涨跌停家数 ---------------- */
  async function limits() {
    return cached('limits:' + U.ymd(), 60000, async () => {
      await waitMode();
      if (state.mode === 'demo' || state.forcedDemo) return IW.demo.limits();
      const date = U.lastTradingDay();
      const results = await Promise.allSettled([
        upstream('zt', { date: date }, fill(BASE.zt, { date: date, cb: '{cb}' }), 7000),
        upstream('dt', { date: date }, fill(BASE.dt, { date: date, cb: '{cb}' }), 7000)
      ]);
      const pick = r => (r.status === 'fulfilled' && r.value && r.value.data) ? U.toNum(r.value.data.tc) : null;
      return { up: pick(results[0]), down: pick(results[1]), date: date };
    }).catch(() => ({ up: null, down: null, date: U.lastTradingDay() }));
  }

  /* ---------------- 北向资金 ---------------- */
  async function north() {
    return cached('north', 60000, async () => {
      await waitMode();
      if (state.mode === 'demo' || state.forcedDemo) return null;
      const data = await upstream('north', {}, fill(BASE.north, { cb: '{cb}' }), 7000);
      if (!data || data.rc !== 0 || !data.data || !data.data.hk2sh) return null;
      const v = U.toNum(data.data.hk2sh.dayNetAmtIn);
      // 2024 年后北向资金实时净买额不再披露，接口返回 0 或空值，此时显示 “—”
      if (!v) return null;
      return { value: v, date: data.data.hk2sh.date2 || '' };
    }).catch(() => null);
  }

  /* ---------------- 新闻 ---------------- */
  function stripTags(s) {
    return String(s || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
  }
  async function news(name) {
    const key = 'news:' + name;
    return cached(key, 5 * 60 * 1000, async () => {
      await waitMode();
      if (state.mode === 'demo' || state.forcedDemo) return IW.demo.news(name);
      const param = {
        uid: '', keyword: name, type: ['cmsArticleWebOld'], client: 'web', clientType: 'web', clientVersion: 'curr',
        param: { cmsArticleWebOld: { searchScope: 'default', sort: 'time', pageIndex: 1, pageSize: 8, preTag: '', postTag: '' } }
      };
      const data = await upstream('news', { name: name }, fill(BASE.news, { param: encodeURIComponent(JSON.stringify(param)), cb: '{cb}' }), 9000);
      if (!data || data.code !== 0 || !data.result) throw new Error('新闻接口返回异常');
      const list = data.result.cmsArticleWebOld || [];
      return list.map(it => ({
        title: stripTags(it.title), source: it.mediaName || '东方财富',
        time: it.date || '', url: it.url || ''
      }));
    }).catch(() => (state.liveOk ? [] : IW.demo.news(name)));
  }

  /* ---------------- 联想搜索 ---------------- */
  function mapSuggest(it) {
    const quoteId = it.QuoteID || '';
    const market = U.toNum(quoteId.split('.')[0]);
    return {
      code: it.Code, name: it.Name, secid: quoteId, market: market,
      type: String(it.Classify || '').toLowerCase().indexOf('index') >= 0 ? 'index' : 'stock',
      marketName: market === 116 ? '港股' : (market === 1 ? '沪市' : (market === 0 ? '深市' : '指数'))
    };
  }
  async function suggest(q) {
    const key = 'sug:' + q;
    return cached(key, 30000, async () => {
      if (state.mode === 'demo' || state.forcedDemo) return IW.demo.suggest(q);
      const data = await upstream('suggest', { q: q }, fill(BASE.suggest, { q: encodeURIComponent(q), cb: '{cb}' }), 6000);
      const rows = data && data.QuotationCodeTable && data.QuotationCodeTable.Data;
      if (!rows) throw new Error('联想接口返回异常');
      return rows
        .filter(it => {
          const market = U.toNum(String(it.QuoteID || '').split('.')[0]);
          // 0 = Shenzhen, 1 = Shanghai, 116 = Hong Kong. Excludes US listings,
          // funds, bonds, warrants and indices from this picker.
          if (market !== 0 && market !== 1 && market !== 116) return false;
          const kind = Number(it.TypeUS);
          if (kind === 2 || kind === 3) return true;
          return it.Classify === 'AStock' || it.Classify === 'HK' || it.Classify === 'HKStock';
        })
        .map(mapSuggest);
    }).catch(() => IW.demo.suggest(q));
  }

  /* ---------------- 状态 ---------------- */
  function statusInfo() {
    const open = U.marketSession().open;
    if (state.mode === 'demo') {
      return {
        mode: 'demo', label: '演示', cls: 'is-demo',
        title: '实时行情不可用' + (state.lastError ? '：' + state.lastError : '') + '，当前为演示数据',
        desc: '演示数据 · 离线可用'
      };
    }
    if (state.mode === 'connecting') {
      return { mode: 'connecting', label: '连接中', cls: '', title: '正在连接东方财富行情接口', desc: '正在连接行情源' };
    }
    const fresh = state.lastSuccess && Date.now() - state.lastSuccess < 25000 && state.failures === 0;
    return {
      mode: 'live',
      label: fresh && open ? '实时' : '延迟',
      cls: fresh && open ? 'is-live' : 'is-lag',
      title: open ? 'A 股交易时段，指数 5 秒 / 自选 3 秒刷新' : '非交易时段，展示最近收盘数据',
      desc: '东方财富 · 公开行情'
    };
  }

  function setForcedDemo(on) {
    state.forcedDemo = !!on;
    if (on) { state.mode = 'demo'; cache.clear(); settleMode(); }
    else { state.mode = 'connecting'; state.failures = 0; state.liveOk = false; cache.clear(); }
  }

  function resetConnection() {
    state.mode = 'connecting'; state.failures = 0; state.liveOk = false; state.lastError = '';
    cache.clear();
  }

  /** F10 financial indicators. Works even when quotes are in demo mode, as long as the Host route is available. */
  async function fundamentals(secid, force) {
    const key = 'fund:' + secid;
    if (force) cache.delete(key);
    return cached(key, 10 * 60 * 1000, async () => {
      if (!IW.embed) throw new Error('财报数据需要 Harness Host 路由');
      return hostRequest('fundamentals', force ? { secid: secid, refresh: '1' } : { secid: secid });
    });
  }

  async function screen(rules) {
    return hostRequest('screen', rules, 60000);
  }

  async function reports(secid, days, name) {
    return hostRequest('reports', { secid: secid, days: days || 90, name: name || '' }, 30000);
  }

  async function announcements(secid, limit) {
    return cached('ann:' + secid + ':' + (limit || 20), 10 * 60 * 1000, async () => {
      if (!IW.embed) throw new Error('公告数据需要 Harness Host 路由');
      return hostRequest('announcements', { secid: secid, pageSize: limit || 20 }, 20000);
    });
  }

  IW.api = {
    INDEX_META, state, quotes, trends, kline, sectors, limits, north, news, suggest, fundamentals, screen, reports, announcements,
    statusInfo, setForcedDemo, resetConnection,
    indexMetaBySecid(secid) { return INDEX_META.find(m => m.secid === secid); },
    marketName(market) { return market === 116 ? '港股' : (market === 100 || market === 124 ? '港股指数' : (market === 1 ? '沪市' : '深市')); }
  };
})();
