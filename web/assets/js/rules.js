/* 投资工作台 · 规则引擎
   所有结论均由下列「可读规则表」拼装，不调用任何大模型。
   修改阈值或文案，直接改这张表即可。 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;

  /* =========================================================
     一、指标计算
     ========================================================= */
  function avg(arr) {
    if (!arr.length) return null;
    return arr.reduce((s, v) => s + v, 0) / arr.length;
  }
  function lastN(arr, n, offset) {
    const end = arr.length - (offset || 0);
    return arr.slice(Math.max(0, end - n), end);
  }
  function smaSeries(values, n) {
    const out = [];
    for (let i = 0; i < values.length; i++) {
      if (i < n - 1) { out.push(null); continue; }
      let s = 0;
      for (let j = i - n + 1; j <= i; j++) s += Number(values[j]);
      out.push(s / n);
    }
    return out;
  }
  function emaSeries(values, n) {
    const k = 2 / (n + 1);
    const out = [];
    let prev = null;
    values.forEach((v, i) => {
      if (i === 0) prev = v; else prev = v * k + prev * (1 - k);
      out.push(prev);
    });
    return out;
  }
  function macdSeries(closes) {
    const e12 = emaSeries(closes, 12), e26 = emaSeries(closes, 26);
    const dif = closes.map((_, i) => e12[i] - e26[i]);
    const dea = emaSeries(dif, 9);
    return { dif, dea, hist: dif.map((v, i) => (v - dea[i]) * 2) };
  }
  function rsi(closes, n) {
    if (closes.length < n + 1) return null;
    let gain = 0, loss = 0;
    for (let i = closes.length - n; i < closes.length; i++) {
      const d = closes[i] - closes[i - 1];
      if (d >= 0) gain += d; else loss -= d;
    }
    if (gain + loss === 0) return 50;
    return 100 * gain / (gain + loss);
  }
  function crossWithin(arr1, arr2, lookback) {
    const len = arr1.length;
    for (let i = Math.max(1, len - lookback); i < len; i++) {
      if (arr1[i - 1] <= arr2[i - 1] && arr1[i] > arr2[i]) return 'up';
      if (arr1[i - 1] >= arr2[i - 1] && arr1[i] < arr2[i]) return 'down';
    }
    return null;
  }

  function computeMetrics(bars, quote) {
    if (!bars || bars.length < 5) return null;
    const closes = bars.map(b => b.close);
    const highs = bars.map(b => b.high);
    const lows = bars.map(b => b.low);
    const price = (quote && quote.price != null) ? quote.price : closes[closes.length - 1];
    closes[closes.length - 1] = price;

    const ma5 = avg(lastN(closes, 5));
    const ma10 = avg(lastN(closes, 10));
    const ma20 = avg(lastN(closes, 20));
    const ma60 = avg(lastN(closes, 60));
    const ma20Prev = avg(lastN(closes, 20, 1));
    const ma60Prev5 = avg(lastN(closes, 60, 5));
    const ma5Prev = avg(lastN(closes, 5, 1));

    const ma5Series = smaSeries(closes, 5);
    const ma20Series = smaSeries(closes, 20);
    const cross = crossWithin(ma5Series.slice(-6), ma20Series.slice(-6), 3);

    const macd = macdSeries(closes);
    const macdCross = crossWithin(macd.dif.slice(-5), macd.dea.slice(-5), 3);
    const dif = macd.dif[macd.dif.length - 1];
    const dea = macd.dea[macd.dea.length - 1];

    const prevHighs = highs.slice(-21, -1);
    const prevLows = lows.slice(-21, -1);
    const high20Prev = prevHighs.length ? Math.max.apply(null, prevHighs) : Math.max.apply(null, highs);
    const low20Prev = prevLows.length ? Math.min.apply(null, prevLows) : Math.min.apply(null, lows);
    const high20 = Math.max.apply(null, highs.slice(-20));
    const low20 = Math.min.apply(null, lows.slice(-20));

    const support = Math.min.apply(null, lows.slice(-10));
    const resistance = Math.max.apply(null, highs.slice(-10));

    const volAvg5 = avg(lastN(bars.map(b => b.volume), 5, 1));
    const volRatioCalc = volAvg5 ? bars[bars.length - 1].volume / volAvg5 : null;

    return {
      price, ma5, ma10, ma20, ma60, ma20Prev, ma60Prev5, ma5Prev,
      ma5Cross: cross, macdCross,
      dif, dea,
      high20, low20, high20Prev, low20Prev,
      support, resistance,
      r5: closes.length > 5 ? (price / closes[closes.length - 6] - 1) * 100 : null,
      r20: closes.length > 20 ? (price / closes[closes.length - 21] - 1) * 100 : null,
      rsi14: rsi(closes, 14),
      volAvg5, volRatioCalc,
      isNewHigh: price >= high20Prev,
      isNewLow: price <= low20Prev,
      aboveMa20: ma20 != null && price > ma20,
      ma20Rising: ma20 != null && ma20Prev != null && ma20 > ma20Prev,
      barsCount: bars.length
    };
  }

  /* =========================================================
     二、自选股异动规则（阈值可在设置中调整）
     ========================================================= */
  const DEFAULT_THRESHOLDS = { chg: 5, vol: 2, ma20: true, extreme: true };

  function detectAnomalies(quote, metrics, thresholds) {
    const t = Object.assign({}, DEFAULT_THRESHOLDS, thresholds || {});
    const flags = [];
    if (!quote) return flags;
    const pct = quote.pct;
    if (pct != null && Math.abs(pct) >= t.chg) {
      flags.push({
        kind: 'chg', tone: pct > 0 ? 'up' : 'down',
        label: pct > 0 ? '涨' : '跌', icon: pct > 0 ? '▲' : '▼',
        title: '单日涨跌幅 ' + U.fmtPct(pct) + '，超过 ±' + t.chg + '%'
      });
    }
    const vr = quote.volRatio != null ? quote.volRatio : (metrics && metrics.volRatioCalc);
    if (vr != null && vr >= t.vol) {
      flags.push({ kind: 'vol', tone: 'warn', label: '量', icon: '⚡', title: '量比 ' + vr.toFixed(2) + '，超过 ' + t.vol + ' 倍均量' });
    }
    if (t.ma20 && metrics && metrics.ma20 != null && quote.prevClose != null) {
      const crossedUp = quote.prevClose < metrics.ma20Prev && quote.price >= metrics.ma20;
      const crossedDown = quote.prevClose >= metrics.ma20Prev && quote.price < metrics.ma20;
      if (crossedUp || crossedDown) {
        flags.push({
          kind: 'ma20', tone: crossedUp ? 'up' : 'down', label: 'MA', icon: 'M',
          title: crossedUp ? '站上 MA20（' + U.fmtPrice(metrics.ma20) + '）' : '跌破 MA20（' + U.fmtPrice(metrics.ma20) + '）'
        });
      }
    }
    if (t.extreme && metrics) {
      if (metrics.isNewHigh) flags.push({ kind: 'high', tone: 'up', label: '新高', icon: '↗', title: '创 20 日新高' });
      if (metrics.isNewLow) flags.push({ kind: 'low', tone: 'down', label: '新低', icon: '↘', title: '创 20 日新低' });
    }
    return flags;
  }

  /* =========================================================
     三、利多 / 利空因素规则表
     ctx = { quote, metrics, bars, news, name }
     每条规则：when → direction / strength / title / basis
     ========================================================= */
  const FACTOR_RULES = [
    /* ---------- 技术面 ---------- */
    {
      id: 'T-MA-CROSS-UP', cat: 'tech', when: c => c.metrics && c.metrics.ma5Cross === 'up',
      direction: '利多', strength: 3,
      title: 'MA5 上穿 MA20，短期均线转强',
      basis: c => 'MA5 ' + U.fmtPrice(c.metrics.ma5) + ' / MA20 ' + U.fmtPrice(c.metrics.ma20)
    },
    {
      id: 'T-MA-CROSS-DOWN', cat: 'tech', when: c => c.metrics && c.metrics.ma5Cross === 'down',
      direction: '利空', strength: 3,
      title: 'MA5 下穿 MA20，短期均线走弱',
      basis: c => 'MA5 ' + U.fmtPrice(c.metrics.ma5) + ' / MA20 ' + U.fmtPrice(c.metrics.ma20)
    },
    {
      id: 'T-ABOVE-MA20', cat: 'tech', when: c => c.metrics && c.metrics.aboveMa20 && c.metrics.ma20Rising,
      direction: '利多', strength: 2,
      title: '股价站上 MA20 且均线向上，中期趋势偏强',
      basis: c => '现价 ' + U.fmtPrice(c.metrics.price) + ' / MA20 ' + U.fmtPrice(c.metrics.ma20)
    },
    {
      id: 'T-BELOW-MA20', cat: 'tech', when: c => c.metrics && !c.metrics.aboveMa20,
      direction: '利空', strength: 2,
      title: '股价位于 MA20 下方，中期趋势承压',
      basis: c => '现价 ' + U.fmtPrice(c.metrics.price) + ' / MA20 ' + U.fmtPrice(c.metrics.ma20)
    },
    {
      id: 'T-ABOVE-MA60', cat: 'tech',
      when: c => c.metrics && c.metrics.ma60 != null && c.metrics.price > c.metrics.ma60,
      direction: '利多', strength: 2,
      title: '股价位于 MA60 上方，长期趋势保持向上',
      basis: c => '现价 ' + U.fmtPrice(c.metrics.price) + ' / MA60 ' + U.fmtPrice(c.metrics.ma60)
    },
    {
      id: 'T-BELOW-MA60', cat: 'tech',
      when: c => c.metrics && c.metrics.ma60 != null && c.metrics.price < c.metrics.ma60,
      direction: '利空', strength: 2,
      title: '股价位于 MA60 下方，长期趋势偏弱',
      basis: c => '现价 ' + U.fmtPrice(c.metrics.price) + ' / MA60 ' + U.fmtPrice(c.metrics.ma60)
    },
    {
      id: 'T-MACD-GOLD', cat: 'tech', when: c => c.metrics && c.metrics.macdCross === 'up',
      direction: '利多', strength: 3,
      title: 'MACD 金叉，动能由弱转强',
      basis: c => 'DIF ' + c.metrics.dif.toFixed(2) + ' / DEA ' + c.metrics.dea.toFixed(2)
    },
    {
      id: 'T-MACD-DEATH', cat: 'tech', when: c => c.metrics && c.metrics.macdCross === 'down',
      direction: '利空', strength: 3,
      title: 'MACD 死叉，短期动能减弱',
      basis: c => 'DIF ' + c.metrics.dif.toFixed(2) + ' / DEA ' + c.metrics.dea.toFixed(2)
    },
    {
      id: 'T-RSI-HOT', cat: 'tech', when: c => c.metrics && c.metrics.rsi14 != null && c.metrics.rsi14 > 70,
      direction: '利空', strength: 2,
      title: 'RSI 进入超买区，短线回调风险上升',
      basis: c => 'RSI(14) = ' + c.metrics.rsi14.toFixed(1)
    },
    {
      id: 'T-RSI-COLD', cat: 'tech', when: c => c.metrics && c.metrics.rsi14 != null && c.metrics.rsi14 < 30,
      direction: '利多', strength: 2,
      title: 'RSI 处于超卖区，存在技术性修复空间',
      basis: c => 'RSI(14) = ' + c.metrics.rsi14.toFixed(1)
    },
    {
      id: 'T-BREAK-HIGH', cat: 'tech', when: c => c.metrics && c.metrics.isNewHigh,
      direction: '利多', strength: 4,
      title: '创 20 日新高，突破形态确认',
      basis: c => '20 日高点 ' + U.fmtPrice(c.metrics.high20Prev) + '，现价 ' + U.fmtPrice(c.metrics.price)
    },
    {
      id: 'T-BREAK-LOW', cat: 'tech', when: c => c.metrics && c.metrics.isNewLow,
      direction: '利空', strength: 4,
      title: '创 20 日新低，弱势格局延续',
      basis: c => '20 日低点 ' + U.fmtPrice(c.metrics.low20Prev) + '，现价 ' + U.fmtPrice(c.metrics.price)
    },
    {
      id: 'T-NEAR-RESIST', cat: 'tech',
      when: c => c.metrics && c.metrics.resistance && (c.metrics.resistance - c.metrics.price) / c.metrics.price < 0.02,
      direction: '利空', strength: 2,
      title: '股价临近近期压力位，上行阻力加大',
      basis: c => '压力位 ' + U.fmtPrice(c.metrics.resistance) + '，距离 ' + (((c.metrics.resistance - c.metrics.price) / c.metrics.price) * 100).toFixed(1) + '%'
    },
    {
      id: 'T-NEAR-SUPPORT', cat: 'tech',
      when: c => c.metrics && c.metrics.support && (c.metrics.price - c.metrics.support) / c.metrics.price < 0.02,
      direction: '利多', strength: 2,
      title: '股价临近近期支撑位，下行空间相对有限',
      basis: c => '支撑位 ' + U.fmtPrice(c.metrics.support) + '，距离 ' + (((c.metrics.price - c.metrics.support) / c.metrics.price) * 100).toFixed(1) + '%'
    },
    {
      id: 'T-5D-HOT', cat: 'tech', when: c => c.metrics && c.metrics.r5 != null && c.metrics.r5 > 12,
      direction: '利空', strength: 2,
      title: '5 日累计涨幅偏大，注意获利回吐',
      basis: c => '5 日涨幅 ' + U.fmtPct(c.metrics.r5)
    },

    /* ---------- 基本面 ---------- */
    {
      id: 'F-PE-LOW', cat: 'fund', when: c => c.quote && c.quote.pe != null && c.quote.pe > 0 && c.quote.pe < 15,
      direction: '利多', strength: 2,
      title: '市盈率处于较低区间，估值安全边际较高',
      basis: c => 'PE(动) ' + c.quote.pe.toFixed(1) + ' 倍'
    },
    {
      id: 'F-PE-HIGH', cat: 'fund', when: c => c.quote && c.quote.pe != null && c.quote.pe >= 60,
      direction: '利空', strength: 2,
      title: '市盈率偏高，对业绩兑现的要求较高',
      basis: c => 'PE(动) ' + c.quote.pe.toFixed(1) + ' 倍'
    },
    {
      id: 'F-PE-MID', cat: 'fund', when: c => c.quote && c.quote.pe != null && c.quote.pe >= 15 && c.quote.pe < 60,
      direction: '中性', strength: 1,
      title: '估值处于中性区间，缺乏明显估值优势',
      basis: c => 'PE(动) ' + c.quote.pe.toFixed(1) + ' 倍'
    },
    {
      id: 'F-CAP-BIG', cat: 'fund', when: c => c.quote && c.quote.mktCap != null && c.quote.mktCap > 8e11,
      direction: '中性', strength: 1,
      title: '大市值标的，流动性充裕但弹性相对有限',
      basis: c => '总市值 ' + U.fmtAmount(c.quote.mktCap)
    },
    {
      id: 'F-PE-MISSING', cat: 'fund', when: c => !c.quote || c.quote.pe == null,
      direction: '中性', strength: 1,
      title: '该标的暂无市盈率数据，基本面判断需结合财报',
      basis: () => '行情接口未返回 PE 字段'
    },

    /* ---------- 资金面 ---------- */
    {
      id: 'M-VOL-UP', cat: 'flow', when: c => c.quote && c.quote.volRatio != null && c.quote.volRatio >= 2 && (c.quote.pct || 0) >= 0,
      direction: '利多', strength: 3,
      title: '放量上涨，资金参与度明显提升',
      basis: c => '量比 ' + c.quote.volRatio.toFixed(2) + '，成交额 ' + U.fmtAmount(c.quote.amount)
    },
    {
      id: 'M-VOL-DOWN', cat: 'flow', when: c => c.quote && c.quote.volRatio != null && c.quote.volRatio >= 2 && (c.quote.pct || 0) < 0,
      direction: '利空', strength: 3,
      title: '放量下跌，抛压有所释放',
      basis: c => '量比 ' + c.quote.volRatio.toFixed(2) + '，成交额 ' + U.fmtAmount(c.quote.amount)
    },
    {
      id: 'M-LOW-VOL', cat: 'flow', when: c => c.quote && c.quote.volRatio != null && c.quote.volRatio <= 0.6,
      direction: '中性', strength: 1,
      title: '成交缩量，资金观望情绪较浓',
      basis: c => '量比 ' + c.quote.volRatio.toFixed(2)
    },
    {
      id: 'M-TURNOVER-HOT', cat: 'flow', when: c => c.quote && c.quote.turnover != null && c.quote.turnover > 8,
      direction: '中性', strength: 2,
      title: '换手率偏高，多空分歧加大',
      basis: c => '换手率 ' + c.quote.turnover.toFixed(2) + '%'
    },
    {
      id: 'M-AMOUNT-BIG', cat: 'flow', when: c => c.quote && c.quote.amount != null && c.quote.amount > 5e9,
      direction: '中性', strength: 1,
      title: '成交额较大，流动性充裕',
      basis: c => '成交额 ' + U.fmtAmount(c.quote.amount)
    },
    {
      id: 'M-5D-INFLOW', cat: 'flow', when: c => c.metrics && c.metrics.r5 != null && c.metrics.r5 > 8 && c.quote && c.quote.volRatio >= 1.2,
      direction: '利多', strength: 2,
      title: '5 日量价齐升，短线资金持续流入',
      basis: c => '5 日涨幅 ' + U.fmtPct(c.metrics.r5) + '，量比 ' + c.quote.volRatio.toFixed(2)
    },
    {
      id: 'M-5D-OUTFLOW', cat: 'flow', when: c => c.metrics && c.metrics.r5 != null && c.metrics.r5 < -8,
      direction: '利空', strength: 2,
      title: '5 日跌幅较大，资金流出迹象明显',
      basis: c => '5 日涨幅 ' + U.fmtPct(c.metrics.r5)
    },

    /* ---------- 消息面（关键词命中，仅统计标题） ---------- */
    {
      id: 'N-BULL', cat: 'news',
      when: c => c.news && c.news.filter(n => /增持|回购|中标|预增|扭亏|获批|签约|提价|涨价|分红|突破|中标/.test(n.title)).length > 0,
      direction: '利多', strength: c => Math.min(5, 2 + c.news.filter(n => /增持|回购|中标|预增|扭亏|获批|签约|提价|涨价|分红|突破/.test(n.title)).length),
      title: c => {
        const hits = c.news.filter(n => /增持|回购|中标|预增|扭亏|获批|签约|提价|涨价|分红|突破/.test(n.title));
        return '新闻标题出现“' + keywordOf(hits[0].title) + '”等积极表述';
      },
      basis: c => {
        const hits = c.news.filter(n => /增持|回购|中标|预增|扭亏|获批|签约|提价|涨价|分红|突破/.test(n.title));
        return '命中 ' + hits.length + ' 条：' + hits.slice(0, 2).map(n => '《' + n.title + '》').join('、');
      }
    },
    {
      id: 'N-BEAR', cat: 'news',
      when: c => c.news && c.news.filter(n => /减持|亏损|立案|处罚|退市|下调|跌停|违约|诉讼|风险提示/.test(n.title)).length > 0,
      direction: '利空', strength: c => Math.min(5, 2 + c.news.filter(n => /减持|亏损|立案|处罚|退市|下调|跌停|违约|诉讼|风险提示/.test(n.title)).length),
      title: c => {
        const hits = c.news.filter(n => /减持|亏损|立案|处罚|退市|下调|跌停|违约|诉讼|风险提示/.test(n.title));
        return '新闻标题出现“' + keywordOf(hits[0].title) + '”等谨慎表述';
      },
      basis: c => {
        const hits = c.news.filter(n => /减持|亏损|立案|处罚|退市|下调|跌停|违约|诉讼|风险提示/.test(n.title));
        return '命中 ' + hits.length + ' 条：' + hits.slice(0, 2).map(n => '《' + n.title + '》').join('、');
      }
    },
    {
      id: 'N-NEUTRAL', cat: 'news',
      when: c => !c.news || c.news.filter(n => /增持|回购|中标|预增|扭亏|获批|签约|提价|涨价|分红|突破|减持|亏损|立案|处罚|退市|下调|跌停|违约|诉讼|风险提示/.test(n.title)).length === 0,
      direction: '中性', strength: 1,
      title: '近期新闻标题未出现明显方向性关键词',
      basis: c => c.news && c.news.length ? '已检索 ' + c.news.length + ' 条新闻/公告' : '暂无新闻数据'
    }
  ];

  function keywordOf(title) {
    const m = String(title).match(/增持|回购|中标|预增|扭亏|获批|签约|提价|涨价|分红|突破|减持|亏损|立案|处罚|退市|下调|跌停|违约|诉讼|风险提示/);
    return m ? m[0] : '';
  }

  const CAT_LABEL = { tech: '技术面', fund: '基本面', flow: '资金面', news: '消息面' };
  const CAT_ORDER = ['tech', 'fund', 'flow', 'news'];
  const CAT_ICON = { tech: 'chart', fund: 'info', flow: 'flame', news: 'note' };

  function buildFactors(ctx) {
    const factors = [];
    FACTOR_RULES.forEach(rule => {
      let hit = false;
      try { hit = !!rule.when(ctx); } catch (e) { hit = false; }
      if (!hit) return;
      const direction = typeof rule.direction === 'function' ? rule.direction(ctx) : rule.direction;
      const strength = typeof rule.strength === 'function' ? rule.strength(ctx) : rule.strength;
      const title = typeof rule.title === 'function' ? rule.title(ctx) : rule.title;
      const basis = typeof rule.basis === 'function' ? rule.basis(ctx) : rule.basis;
      let time = U.hm(new Date());
      let source = '规则引擎';
      if (rule.cat === 'news' && ctx.news && ctx.news.length) {
        time = ctx.news[0].time || time;
        source = ctx.news[0].source || '新闻';
      } else if (rule.cat === 'tech') {
        source = 'K 线指标';
      } else if (rule.cat === 'fund') {
        source = '行情快照';
      } else if (rule.cat === 'flow') {
        source = '成交数据';
      }
      factors.push({
        id: rule.id, cat: rule.cat, catLabel: CAT_LABEL[rule.cat], icon: CAT_ICON[rule.cat],
        direction: direction, strength: U.clamp(strength || 1, 1, 5),
        title: title, basis: basis, source: source, time: time
      });
    });
    // 每类至少保留一条，避免面板空白
    CAT_ORDER.forEach(cat => {
      if (!factors.some(f => f.cat === cat)) {
        factors.push({
          id: cat + '-FALLBACK', cat: cat, catLabel: CAT_LABEL[cat], icon: CAT_ICON[cat],
          direction: '中性', strength: 1,
          title: cat === 'news' ? '暂无可用新闻，消息面维持中性' : '该维度暂无显著信号',
          basis: cat === 'news' ? '新闻接口未返回结果' : '规则表未命中',
          source: '规则引擎', time: U.hm(new Date())
        });
      }
    });
    factors.sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat) || b.strength - a.strength);
    return factors;
  }

  /* =========================================================
     四、一句话市场特征
     ========================================================= */
  function marketFeature(ctx) {
    const idx = ctx.indices || [];
    const up = idx.filter(q => q && q.pct > 0);
    const down = idx.filter(q => q && q.pct < 0);
    const strongest = idx.slice().sort((a, b) => (b.pct || 0) - (a.pct || 0))[0];
    const weakest = idx.slice().sort((a, b) => (a.pct || 0) - (b.pct || 0))[0];
    const avgPct = idx.length ? idx.reduce((s, q) => s + (q.pct || 0), 0) / idx.length : 0;
    const clauses = [];
    const ruleIds = [];

    if (idx.length) {
      if (up.length >= 4 && avgPct > 0.3) {
        clauses.push('指数普涨，' + strongest.name + '领涨 ' + U.fmtPct(strongest.pct));
        ruleIds.push('IDX-UP');
      } else if (down.length >= 4 && avgPct < -0.3) {
        clauses.push('指数普跌，' + weakest.name + '领跌 ' + U.fmtPct(weakest.pct));
        ruleIds.push('IDX-DOWN');
      } else {
        clauses.push('指数分化，' + strongest.name + ' ' + U.fmtPct(strongest.pct) + '、' + weakest.name + ' ' + U.fmtPct(weakest.pct));
        ruleIds.push('IDX-MIX');
      }
    }

    const amt = ctx.amount, prevAmt = ctx.amountPrev;
    if (amt && prevAmt && prevAmt > 0) {
      const ratio = amt / prevAmt;
      if (ratio < 0.9) {
        clauses.push('成交额较上一交易日萎缩 ' + Math.round((1 - ratio) * 100) + '%，量能未跟上');
        ruleIds.push('AMT-SHRINK');
      } else if (ratio > 1.1) {
        clauses.push('成交额较上一交易日放大 ' + Math.round((ratio - 1) * 100) + '%');
        ruleIds.push('AMT-EXPAND');
      } else {
        clauses.push('成交额与上一交易日基本持平');
        ruleIds.push('AMT-FLAT');
      }
    }

    const adv = ctx.adv, dec = ctx.dec;
    if (adv != null && dec != null && (adv + dec) > 0) {
      const ratio = adv / (adv + dec);
      if (ratio > 0.65) {
        clauses.push('上涨家数占比 ' + Math.round(ratio * 100) + '%，个股赚钱效应较好');
        ruleIds.push('BREADTH-STRONG');
      } else if (ratio < 0.35) {
        clauses.push('仅 ' + Math.round(ratio * 100) + '% 个股上涨，个股承压');
        ruleIds.push('BREADTH-WEAK');
      } else {
        clauses.push('涨跌家数接近，多空分歧');
        ruleIds.push('BREADTH-MIX');
      }
    }

    if (ctx.limitUp != null) {
      if (ctx.limitUp >= 80) {
        clauses.push('涨停 ' + ctx.limitUp + ' 家，短线情绪活跃');
        ruleIds.push('LIMIT-HOT');
      } else if (ctx.limitUp <= 30) {
        clauses.push('涨停仅 ' + ctx.limitUp + ' 家，情绪偏谨慎');
        ruleIds.push('LIMIT-COLD');
      }
    }

    if (ctx.topSector && Math.abs(ctx.topSector.pct) >= 5) {
      clauses.push(ctx.topSector.name + (ctx.topSector.pct > 0 ? ' 大涨 ' : ' 大跌 ') + U.fmtPct(ctx.topSector.pct).replace('+', '') + '，结构性行情突出');
      ruleIds.push('SECTOR-EXTREME');
    }

    const selected = clauses.slice(0, 4);
    return {
      text: selected.join('；') + '。',
      ruleIds: ruleIds.slice(0, 4),
      tone: avgPct > 0.2 ? 'up' : (avgPct < -0.2 ? 'down' : 'flat'),
      avgPct: avgPct
    };
  }



  IW.rules = {
    computeMetrics, detectAnomalies, buildFactors, marketFeature,
    DEFAULT_THRESHOLDS, CAT_LABEL, CAT_ORDER, FACTOR_RULES
  };
})();
