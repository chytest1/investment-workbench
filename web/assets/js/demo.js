/* 投资工作台 · 演示数据引擎（离线兜底）
   仅在实时行情不可用时启用，所有内容都会带上“演示”标记。 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;

  const STOCKS = [
    { code: '600519', name: '贵州茅台', secid: '1.600519', py: 'gzmt', industry: '白酒Ⅱ', pe: 20.9, base: 1439 },
    { code: '300750', name: '宁德时代', secid: '0.300750', py: 'ndsd', industry: '电池', pe: 26.4, base: 262 },
    { code: '00700', name: '腾讯控股', secid: '116.00700', py: 'txkg', industry: '互联网服务', pe: 23.8, base: 344 },
    { code: '601318', name: '中国平安', secid: '1.601318', py: 'zgpa', industry: '保险Ⅱ', pe: 7.9, base: 55.2 },
    { code: '000858', name: '五粮液', secid: '0.000858', py: 'wly', industry: '白酒Ⅱ', pe: 15.8, base: 118.6 },
    { code: '002594', name: '比亚迪', secid: '0.002594', py: 'byd', industry: '乘用车', pe: 21.7, base: 302 },
    { code: '688981', name: '中芯国际', secid: '1.688981', py: 'zxgj', industry: '半导体', pe: 78.5, base: 92.4 },
    { code: '09988', name: '阿里巴巴-W', secid: '116.09988', py: 'albb', industry: '互联网服务', pe: 17.6, base: 121.5 },
    { code: '000001', name: '平安银行', secid: '0.000001', py: 'payh', industry: '股份制银行Ⅱ', pe: 5.2, base: 11.6 },
    { code: '600036', name: '招商银行', secid: '1.600036', py: 'zsyh', industry: '股份制银行Ⅱ', pe: 7.1, base: 42.3 },
    { code: '601899', name: '紫金矿业', secid: '1.601899', py: 'zjky', industry: '铜', pe: 16.2, base: 28.4 },
    { code: '300059', name: '东方财富', secid: '0.300059', py: 'dfcf', industry: '证券Ⅱ', pe: 34.6, base: 23.8 },
    { code: '002415', name: '海康威视', secid: '0.002415', py: 'hkws', industry: '安防设备', pe: 19.4, base: 31.2 },
    { code: '600030', name: '中信证券', secid: '1.600030', py: 'zxzq', industry: '证券Ⅱ', pe: 16.8, base: 27.5 },
    { code: '000333', name: '美的集团', secid: '0.000333', py: 'mdjt', industry: '白色家电', pe: 13.5, base: 72.4 },
    { code: '601012', name: '隆基绿能', secid: '1.601012', py: 'ljln', industry: '光伏设备', pe: 28.2, base: 17.8 },
    { code: '600276', name: '恒瑞医药', secid: '1.600276', py: 'hryy', industry: '化学制药', pe: 45.3, base: 56.9 },
    { code: '000651', name: '格力电器', secid: '0.000651', py: 'gldq', industry: '白色家电', pe: 8.4, base: 43.6 },
    { code: '601888', name: '中国中免', secid: '1.601888', py: 'zgzm', industry: '旅游零售Ⅱ', pe: 24.1, base: 68.2 },
    { code: '600900', name: '长江电力', secid: '1.600900', py: 'cjdl', industry: '电力', pe: 19.7, base: 28.9 },
    { code: '002475', name: '立讯精密', secid: '0.002475', py: 'lxjm', industry: '消费电子', pe: 22.8, base: 42.1 },
    { code: '688041', name: '海光信息', secid: '1.688041', py: 'hgxx', industry: '半导体', pe: 96.2, base: 138 },
    { code: '300308', name: '中际旭创', secid: '0.300308', py: 'zjxc', industry: '通信设备', pe: 31.4, base: 168 },
    { code: '603259', name: '药明康德', secid: '1.603259', py: 'ymkd', industry: '医疗服务', pe: 21.3, base: 62.5 },
    { code: '601398', name: '工商银行', secid: '1.601398', py: 'gsyh', industry: '国有大型银行Ⅱ', pe: 5.8, base: 6.2 },
    { code: '601857', name: '中国石油', secid: '1.601857', py: 'zgsy', industry: '油气开采Ⅱ', pe: 8.1, base: 8.9 },
    { code: '600887', name: '伊利股份', secid: '1.600887', py: 'ylgf', industry: '乳品', pe: 18.9, base: 27.6 },
    { code: '000725', name: '京东方A', secid: '0.000725', py: 'jdfa', industry: '面板', pe: 26.5, base: 4.5 },
    { code: '002230', name: '科大讯飞', secid: '0.002230', py: 'kdxf', industry: '软件服务', pe: 88.4, base: 48.2 },
    { code: '300124', name: '汇川技术', secid: '0.300124', py: 'hcjs', industry: '工控设备', pe: 35.7, base: 62.8 },
    { code: '601088', name: '中国神华', secid: '1.601088', py: 'zgsh', industry: '煤炭开采', pe: 11.2, base: 42.6 },
    { code: '600309', name: '万华化学', secid: '1.600309', py: 'whhx', industry: '聚氨酯', pe: 15.6, base: 78.3 },
    { code: '601668', name: '中国建筑', secid: '1.601668', py: 'zgjz', industry: '房屋建设Ⅱ', pe: 4.6, base: 5.8 },
    { code: '000002', name: '万科A', secid: '0.000002', py: 'wka', industry: '房地产开发', pe: 12.4, base: 8.1 },
    { code: '600048', name: '保利发展', secid: '1.600048', py: 'blfz', industry: '房地产开发', pe: 9.8, base: 9.6 },
    { code: '600690', name: '海尔智家', secid: '1.600690', py: 'hezj', industry: '白色家电', pe: 13.1, base: 26.4 },
    { code: '000063', name: '中兴通讯', secid: '0.000063', py: 'zxtx', industry: '通信设备', pe: 18.7, base: 34.2 },
    { code: '002714', name: '牧原股份', secid: '0.002714', py: 'mygf', industry: '生猪养殖', pe: 14.8, base: 42.7 },
    { code: '300015', name: '爱尔眼科', secid: '0.300015', py: 'aeryk', industry: '医疗服务', pe: 35.2, base: 14.3 },
    { code: '688256', name: '寒武纪', secid: '1.688256', py: 'hwj', industry: '半导体', pe: 210, base: 620 },
    { code: '300502', name: '新易盛', secid: '0.300502', py: 'xys', industry: '通信设备', pe: 29.8, base: 118 },
    { code: '002371', name: '北方华创', secid: '0.002371', py: 'bfhc', industry: '半导体设备', pe: 37.5, base: 356 },
    { code: '600104', name: '上汽集团', secid: '1.600104', py: 'sqjt', industry: '乘用车', pe: 10.2, base: 16.9 },
    { code: '09999', name: '网易-S', secid: '116.09999', py: 'wys', industry: '互联网服务', pe: 15.3, base: 158 },
    { code: '06862', name: '海底捞', secid: '116.06862', py: 'hdl', industry: '餐饮', pe: 11.9, base: 9.6 },
    { code: '06078', name: '海吉亚医疗', secid: '116.06078', py: 'hjyl', industry: '医疗服务', pe: 33.8, base: 10.25 },
    { code: '06049', name: '保利物业', secid: '116.06049', py: 'blwy', industry: '物业管理', pe: 12.4, base: 25.8 },
    { code: '02669', name: '中海物业', secid: '116.02669', py: 'zhwy', industry: '物业管理', pe: 10.8, base: 3.2 },
    { code: '00696', name: '中国民航信息网络', secid: '116.00696', py: 'zgmhxxwl', industry: '软件服务', pe: 14.2, base: 9.1 },
    { code: '01066', name: '威高股份', secid: '116.01066', py: 'wggf', industry: '医疗器械', pe: 9.6, base: 3.2 }
  ];

  const INDICES = [
    { code: '000001', name: '上证指数', secid: '1.000001', market: 1, base: 3538.95, type: 'index' },
    { code: '399001', name: '深证成指', secid: '0.399001', market: 0, base: 10454.37, type: 'index' },
    { code: '399006', name: '创业板指', secid: '0.399006', market: 0, base: 2280.20, type: 'index' },
    { code: 'HSI', name: '恒生指数', secid: '100.HSI', market: 100, base: 22383.74, type: 'index' },
    { code: 'HSTECH', name: '恒生科技指数', secid: '124.HSTECH', market: 124, base: 3508.00, type: 'index' }
  ];

  const SECTOR_NAMES = ['半导体', '通信设备', '电池', '光伏设备', '消费电子', '软件服务', '互联网服务', '证券Ⅱ', '保险Ⅱ', '股份制银行Ⅱ', '国有大型银行Ⅱ', '白酒Ⅱ', '食品加工', '化学制药', '医疗服务', '医疗器械', '乘用车', '汽车零部件', '工业金属', '贵金属', '煤炭开采', '油气开采Ⅱ', '电力', '燃气Ⅱ', '房地产开发', '建筑装饰', '水泥', '白色家电', '家居用品', '旅游零售Ⅱ', '酒店餐饮', '航空机场', '物流', '养殖业', '种植业', '军工电子Ⅱ', '航天装备Ⅱ', '机器人', '影视院线', '游戏Ⅱ', '出版', '教育', '环保', '化工新材料'];

  /* ------------- 随机数 ------------- */
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seedStr) {
    let a = hash(seedStr);
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gauss(r) {
    let u = 0, v = 0;
    while (u === 0) u = r();
    while (v === 0) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /* ------------- 日线 ------------- */
  const barCache = new Map();

  function tradingDays(count, endDate) {
    const out = [];
    const d = new Date((endDate || new Date()).getTime());
    while (out.length < count) {
      const p = U.partsInCN(d);
      if (p.weekday !== '周六' && p.weekday !== '周日') out.unshift(U.ymdCompact(d));
      d.setDate(d.getDate() - 1);
    }
    return out;
  }

  function dailyBars(meta, count) {
    const key = meta.secid + ':' + count;
    if (barCache.has(key)) return barCache.get(key);
    const isIndex = meta.type === 'index';
    const r = rng(meta.secid + ':daily');
    const known = STOCKS.find(s => s.secid === meta.secid) || INDICES.find(s => s.secid === meta.secid);
    const base = meta.base || (known && known.base) || 30;
    const dates = tradingDays(count);
    const bars = [];
    let price = base * (0.78 + r() * 0.18);
    const sigma = isIndex ? 0.0095 : 0.018;
    for (let i = 0; i < count; i++) {
      const drift = (r() - 0.48) * 0.0015;
      const pct = (drift + gauss(r) * sigma) * 100;
      const open = price * (1 + (r() - 0.5) * sigma * 0.8);
      const close = price * (1 + pct / 100);
      const high = Math.max(open, close) * (1 + r() * sigma * 0.7);
      const low = Math.min(open, close) * (1 - r() * sigma * 0.7);
      const INDEX_AMT = { '1.000001': 7.4e11, '0.399001': 8.1e11, '0.399006': 4.0e11, '100.HSI': 2.5e11, '124.HSTECH': 6.8e10 };
      const amount = isIndex
        ? (INDEX_AMT[meta.secid] || 5e11) * (0.72 + r() * 0.58)
        : 4.0e5 * Math.pow(30 / base, 0.7) * (0.55 + r() * 1.1) * base * 100;
      const volume = isIndex ? amount / (base * 0.5) : amount / (base * 100);
      bars.push({
        date: dates[i].slice(0, 4) + '-' + dates[i].slice(4, 6) + '-' + dates[i].slice(6, 8),
        open: U.round(open, 2), close: U.round(close, 2),
        high: U.round(high, 2), low: U.round(low, 2),
        volume: Math.round(volume), amount: Math.round(amount),
        pct: U.round(pct, 2), chg: U.round(close - price, 2), turnover: U.round(0.4 + r() * 3, 2)
      });
      price = close;
    }
    // 将末值缩放到 meta.base，保持形态
    const scale = base / bars[bars.length - 1].close;
    bars.forEach(b => {
      b.open = U.round(b.open * scale, 2); b.close = U.round(b.close * scale, 2);
      b.high = U.round(b.high * scale, 2); b.low = U.round(b.low * scale, 2);
      b.chg = U.round(b.close - b.open, 2);
    });
    for (let i = 0; i < bars.length; i++) {
      if (i === 0) { bars[i].pct = 0; bars[i].chg = 0; continue; }
      const prev = bars[i - 1].close;
      bars[i].pct = U.round((bars[i].close / prev - 1) * 100, 2);
      bars[i].chg = U.round(bars[i].close - prev, 2);
    }
    const sliced = bars.slice(-count);
    barCache.set(key, sliced);
    return sliced;
  }

  function aggregate(daily, size) {
    const out = [];
    for (let i = 0; i < daily.length; i += size) {
      const chunk = daily.slice(i, i + size);
      if (!chunk.length) continue;
      const first = chunk[0], last = chunk[chunk.length - 1];
      out.push({
        date: last.date, open: first.open, close: last.close,
        high: Math.max.apply(null, chunk.map(b => b.high)),
        low: Math.min.apply(null, chunk.map(b => b.low)),
        volume: chunk.reduce((s, b) => s + b.volume, 0),
        amount: chunk.reduce((s, b) => s + b.amount, 0),
        pct: 0, chg: 0, turnover: U.round(chunk.reduce((s, b) => s + (b.turnover || 0), 0), 2)
      });
    }
    for (let i = 0; i < out.length; i++) {
      if (!i) continue;
      out[i].pct = U.round((out[i].close / out[i - 1].close - 1) * 100, 2);
      out[i].chg = U.round(out[i].close - out[i - 1].close, 2);
    }
    return out;
  }

  function bars(meta, klt, lmt) {
    const daily = dailyBars(meta, klt === 103 ? 1200 : 420);
    let list;
    if (klt === 102) list = aggregate(daily, 5);
    else if (klt === 103) list = aggregate(daily, 20);
    else list = daily;
    return list.slice(-(lmt || 180));
  }

  function quote(meta) {
    const stock0 = STOCKS.find(s => s.secid === meta.secid);
    const index0 = INDICES.find(s => s.secid === meta.secid);
    const minfo = Object.assign({}, meta, { base: meta.base || (stock0 && stock0.base) || (index0 && index0.base) || 30 });
    const list = dailyBars(minfo, 60);
    const last = list[list.length - 1], prev = list[list.length - 2] || last;
    const r = rng(meta.secid + ':q');
    const stock = stock0;
    return {
      secid: meta.secid, code: meta.code || last.code, market: meta.market,
      name: meta.name || (stock && stock.name) || meta.code,
      price: last.close, pct: U.round((last.close / prev.close - 1) * 100, 2),
      chg: U.round(last.close - prev.close, 2),
      open: last.open, high: last.high, low: last.low, prevClose: prev.close,
      volume: last.volume, amount: last.amount,
      turnover: stock ? U.round(0.3 + r() * 4, 2) : null,
      volRatio: U.round(0.55 + r() * 2.2, 2),
      pe: stock ? stock.pe : null,
      mktCap: stock ? stock.base * 1e8 * (8 + r() * 30) : null,
      industry: stock ? stock.industry : (meta.type === 'index' ? '指数' : ''),
      time: Date.now(), demo: true
    };
  }

  function trends(meta) {
    const q = quote(meta);
    const r = rng(meta.secid + ':trend');
    const n = 240;
    const points = [];
    let p = q.prevClose * (1 + (r() - 0.5) * 0.004);
    const drift = (q.price - p) / n;
    for (let i = 0; i < n; i++) {
      p += drift + gauss(r) * q.prevClose * 0.0007;
      if (i === n - 1) p = q.price;
      const mm = i < 120 ? 570 + i : 780 + (i - 120);
      const hh = Math.floor(mm / 60), mi = mm % 60;
      points.push({ time: (hh < 10 ? '0' : '') + hh + ':' + (mi < 10 ? '0' : '') + mi, price: U.round(p, 2), avg: null });
    }
    return { prevClose: q.prevClose, points };
  }

  function sectors() {
    const r = rng('sectors:' + U.ymd());
    return SECTOR_NAMES.map((name, i) => {
      const pct = U.round((gauss(r) * 1.9 + (i < 8 ? 1.4 : 0)), 2);
      const amount = Math.round((20 + r() * 520) * 1e8);
      return {
        code: 'BK' + (9000 + i), name, pct,
        amount, adv: Math.round(10 + r() * 80), dec: Math.round(5 + r() * 60),
        lead: STOCKS[Math.floor(r() * STOCKS.length)].name,
        r5: U.round(pct * 1.6 + gauss(r) * 2, 2),
        r10: U.round(pct * 2.2 + gauss(r) * 4, 2),
        r20: U.round(pct * 2.8 + gauss(r) * 7, 2),
        demo: true
      };
    });
  }

  function news(name) {
    const r = rng('news:' + name + U.ymd());
    const pool = [
      { t: '行业景气度跟踪：板块估值处于近三年中位数附近', s: '演示数据' },
      { t: name + ' 近期量价表现回顾，机构关注度环比回升', s: '演示数据' },
      { t: '机构调研纪要：关注需求恢复节奏与盈利弹性', s: '演示数据' },
      { t: '产业链价格周报：上游报价趋稳，下游库存回落', s: '演示数据' },
      { t: '券商观点汇总：维持行业“中性偏乐观”判断', s: '演示数据' }
    ];
    const now = Date.now();
    return pool.map((item, i) => ({
      title: item.t, source: item.s,
      time: U.ymd(new Date(now - i * 3600 * 1000 * (2 + r() * 3))) + ' ' + U.hm(new Date(now - i * 3600 * 1000 * (2 + r() * 3))),
      url: '', demo: true
    }));
  }

  function limits() {
    const r = rng('limit:' + U.ymd());
    return { up: 40 + Math.floor(r() * 120), down: 3 + Math.floor(r() * 20), date: U.ymdCompact(), demo: true };
  }

  function suggest(q) {
    const s = String(q || '').trim().toLowerCase();
    if (!s) return [];
    const all = INDICES.concat(STOCKS.map(x => ({ code: x.code, name: x.name, secid: x.secid, market: +x.secid.split('.')[0], type: 'stock', py: x.py })));
    return all.filter(x =>
      x.code.toLowerCase().startsWith(s) || x.name.toLowerCase().indexOf(s) >= 0 ||
      (x.py || '').indexOf(s) >= 0
    ).slice(0, 10).map(x => ({
      code: x.code, name: x.name, secid: x.secid, market: x.market,
      type: x.type, marketName: x.market === 116 ? '港股' : (x.market === 1 ? '沪市' : (x.market === 0 ? '深市' : '指数'))
    }));
  }

  IW.demo = { INDICES, STOCKS, quote, bars, trends, sectors, news, limits, suggest, isDemo: true };
})();
