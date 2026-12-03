/* 投资工作台 · 图表（原生 Canvas，无第三方依赖） */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;

  const MONO = '"SFMono-Regular", "Cascadia Mono", Consolas, monospace';
  const COLORS = { up: '#E4393C', down: '#1BA035', flat: '#8A919F', grid: '#F0F2F5', axis: '#A9B0BC', text: '#4E5969', primary: '#2B5AED' };
  const MA_COLORS = { 5: '#F0A020', 10: '#2B5AED', 20: '#9B51E0', 60: '#8A919F' };

  function fit(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, dpr };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  /* =========================================================
     迷你走势线
     ========================================================= */
  function sparkline(canvas, points, opts) {
    if (!canvas || !points || points.length < 2) return;
    const { ctx, w, h } = fit(canvas);
    const o = opts || {};
    const pad = { t: 6, r: 2, b: 4, l: 2 };
    const vals = points.map(p => typeof p === 'number' ? p : p.price).filter(v => v != null && isFinite(v));
    if (vals.length < 2) return;
    const base = o.baseline != null ? o.baseline : vals[0];
    let min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if (base != null) { min = Math.min(min, base); max = Math.max(max, base); }
    if (max === min) { max += 1; min -= 1; }
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const xOf = i => pad.l + (i / (vals.length - 1)) * pw;
    const yOf = v => pad.t + (1 - (v - min) / (max - min)) * ph;
    const last = vals[vals.length - 1];
    const color = o.color || (last > base ? COLORS.up : (last < base ? COLORS.down : COLORS.flat));
    ctx.clearRect(0, 0, w, h);

    // 基准线
    if (base != null) {
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(138,145,159,.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.l, yOf(base));
      ctx.lineTo(w - pad.r, yOf(base));
      ctx.stroke();
      ctx.restore();
    }

    // 面积
    const grad = ctx.createLinearGradient(0, pad.t, 0, h);
    grad.addColorStop(0, hexA(color, .18));
    grad.addColorStop(1, hexA(color, 0));
    ctx.beginPath();
    ctx.moveTo(xOf(0), h - pad.b);
    vals.forEach((v, i) => ctx.lineTo(xOf(i), yOf(v)));
    ctx.lineTo(xOf(vals.length - 1), h - pad.b);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // 折线
    ctx.beginPath();
    vals.forEach((v, i) => { if (i === 0) ctx.moveTo(xOf(i), yOf(v)); else ctx.lineTo(xOf(i), yOf(v)); });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // 末点
    ctx.beginPath();
    ctx.arc(xOf(vals.length - 1), yOf(last), 2.4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(xOf(vals.length - 1), yOf(last), 5, 0, Math.PI * 2);
    ctx.fillStyle = hexA(color, .14);
    ctx.fill();
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* =========================================================
     K 线图（蜡烛 + 均线 + 成交量 + 十字光标 + 关键价位）
     ========================================================= */
  function kline(canvas, opts) {
    if (!canvas || !opts || !opts.bars || !opts.bars.length) return;
    canvas._klineOpts = opts;
    buildKline(canvas);
    if (!canvas._klineBound) {
      canvas._klineBound = true;
      bindKlineEvents(canvas);
    }
  }

  function klineGeom(w, h) {
    const pad = { t: 16, r: 58, b: 20, l: 8 };
    const volH = Math.max(44, Math.round(h * 0.19));
    const priceH = Math.max(60, h - pad.t - pad.b - volH - 12);
    return { pad, volH, priceH, volTop: pad.t + priceH + 12 };
  }

  function buildKline(canvas) {
    const opts = canvas._klineOpts;
    if (!opts) return;
    const { ctx, w, h, dpr } = fit(canvas);
    const bars = opts.bars;
    const g = klineGeom(w, h);
    const plotW = w - g.pad.l - g.pad.r;

    const maSeries = {};
    [5, 10, 20, 60].forEach(n => {
      const out = [];
      for (let i = 0; i < bars.length; i++) {
        if (i < n - 1) { out.push(null); continue; }
        let s = 0;
        for (let j = i - n + 1; j <= i; j++) s += Number(bars[j].close);
        out.push(s / n);
      }
      maSeries[n] = out;
    });

    const values = [];
    bars.forEach(b => { values.push(b.high, b.low); });
    Object.keys(maSeries).forEach(n => maSeries[n].forEach(v => { if (v != null) values.push(v); }));
    (opts.levels || []).forEach(l => values.push(l.price));
    let yMax = Math.max.apply(null, values), yMin = Math.min.apply(null, values);
    const padY = (yMax - yMin) * 0.06 || yMax * 0.01;
    yMax += padY; yMin -= padY;

    const maxVol = Math.max.apply(null, bars.map(b => b.volume || 0)) || 1;
    const step = plotW / bars.length;
    const bw = Math.max(1, Math.min(9, step * 0.62));
    const xOf = i => g.pad.l + step * i + step / 2;
    const yOf = v => g.pad.t + (1 - (v - yMin) / (yMax - yMin)) * g.priceH;

    const drawBase = (c) => {
      c.clearRect(0, 0, w, h);
      // 网格
      c.font = '10px ' + MONO;
      c.textBaseline = 'middle';
      for (let i = 0; i <= 4; i++) {
        const y = g.pad.t + (g.priceH / 4) * i;
        c.strokeStyle = COLORS.grid;
        c.lineWidth = 1;
        c.beginPath(); c.moveTo(g.pad.l, y); c.lineTo(w - g.pad.r, y); c.stroke();
        const val = yMax - (yMax - yMin) * (i / 4);
        c.fillStyle = COLORS.axis;
        c.textAlign = 'left';
        c.fillText(U.fmtPrice(val, opts.digits), w - g.pad.r + 7, y);
      }

      // 关键价位虚线
      (opts.levels || []).forEach(l => {
        if (l.price == null || !isFinite(l.price)) return;
        const y = yOf(l.price);
        if (y < g.pad.t - 2 || y > g.pad.t + g.priceH + 2) return;
        c.save();
        c.strokeStyle = l.color || '#A9B0BC';
        c.lineWidth = 1;
        c.setLineDash(l.dash || [4, 4]);
        c.beginPath(); c.moveTo(g.pad.l, y); c.lineTo(w - g.pad.r, y); c.stroke();
        c.setLineDash([]);
        c.fillStyle = l.color || '#86909C';
        c.fillRect(w - g.pad.r - 2, y - 1, 2, 2);
        c.restore();
      });

      // 蜡烛
      bars.forEach((b, i) => {
        const up = b.close >= b.open;
        const color = b.close === b.open ? COLORS.flat : (up ? COLORS.up : COLORS.down);
        const x = xOf(i);
        c.strokeStyle = color;
        c.fillStyle = color;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x, yOf(b.high));
        c.lineTo(x, yOf(b.low));
        c.stroke();
        const yo = yOf(b.open), yc = yOf(b.close);
        const top = Math.min(yo, yc), bh = Math.max(1, Math.abs(yc - yo));
        c.fillRect(x - bw / 2, top, bw, bh);

        // 成交量
        const vh = ((b.volume || 0) / maxVol) * g.volH;
        c.fillStyle = hexA(color, .32);
        c.fillRect(x - bw / 2, g.volTop + g.volH - vh, bw, vh);
      });

      // 均线
      [5, 10, 20, 60].forEach(n => {
        const arr = maSeries[n];
        c.strokeStyle = MA_COLORS[n];
        c.lineWidth = 1.2;
        c.beginPath();
        let started = false;
        arr.forEach((v, i) => {
          if (v == null) return;
          const x = xOf(i), y = yOf(v);
          if (!started) { c.moveTo(x, y); started = true; } else c.lineTo(x, y);
        });
        c.stroke();
      });

      // 日期轴
      c.fillStyle = COLORS.axis;
      c.font = '9px ' + MONO;
      c.textAlign = 'center';
      const labelCount = Math.min(5, bars.length);
      for (let i = 0; i < labelCount; i++) {
        const idx = Math.round((bars.length - 1) * i / (labelCount - 1 || 1));
        const b = bars[idx];
        c.fillText(String(b.date).slice(5), U.clamp(xOf(idx), 20, w - g.pad.r - 20), h - 8);
      }
      // 量能区基准线
      c.strokeStyle = COLORS.grid;
      c.beginPath(); c.moveTo(g.pad.l, g.volTop); c.lineTo(w - g.pad.r, g.volTop); c.stroke();
      // 最新价标签
      const last = bars[bars.length - 1];
      const ly = yOf(last.close);
      const lc = last.close >= last.open ? COLORS.up : COLORS.down;
      c.fillStyle = lc;
      roundRect(c, w - g.pad.r + 2, ly - 8, g.pad.r - 6, 16, 3);
      c.fill();
      c.fillStyle = '#fff';
      c.font = '9px ' + MONO;
      c.textAlign = 'center';
      c.fillText(U.fmtPrice(last.close, opts.digits), w - g.pad.r / 2 + 1, ly);
    };

    // 缓存底图
    const base = document.createElement('canvas');
    base.width = Math.round(w * dpr);
    base.height = Math.round(h * dpr);
    const bctx = base.getContext('2d');
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBase(bctx);
    canvas._klineGeom = { g, step, xOf, yOf, w, h, yMin, yMax, plotW, bw };
    canvas._klineBase = base;

    // 主画布
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(base, 0, 0, w, h);
    canvas._klineDraw = { ctx, w, h, drawBase, base };
    if (canvas._klineHover != null) paintKlineHover(canvas, canvas._klineHover);
  }

  function paintKlineHover(canvas, index) {
    const opts = canvas._klineOpts;
    const geom = canvas._klineGeom;
    const draw = canvas._klineDraw;
    if (!opts || !geom || !draw) return;
    const { ctx, w, h } = draw;
    const bars = opts.bars;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(draw.base, 0, 0, w, h);
    const i = U.clamp(index, 0, bars.length - 1);
    const b = bars[i];
    const x = geom.xOf(i), y = geom.yOf(b.close);

    ctx.save();
    ctx.strokeStyle = 'rgba(78,89,105,.55)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(x, geom.g.pad.t); ctx.lineTo(x, geom.g.pad.t + geom.g.priceH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(geom.g.pad.l, y); ctx.lineTo(w - geom.g.pad.r, y); ctx.stroke();
    ctx.setLineDash([]);
    // y 轴价格气泡
    ctx.fillStyle = '#1D2129';
    roundRect(ctx, w - geom.g.pad.r + 2, y - 8, geom.g.pad.r - 6, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '9px ' + MONO;
    ctx.textAlign = 'center';
    ctx.fillText(U.fmtPrice(b.close, opts.digits), w - geom.g.pad.r / 2 + 1, y);
    // x 轴日期气泡
    ctx.fillStyle = '#1D2129';
    const tw = 58;
    roundRect(ctx, U.clamp(x - tw / 2, 0, w - tw), h - 19, tw, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(String(b.date).slice(2), U.clamp(x, tw / 2, w - tw / 2), h - 11);
    ctx.restore();

    // OHLC 信息卡
    const up = b.close >= b.open;
    const color = b.close === b.open ? COLORS.flat : (up ? COLORS.up : COLORS.down);
    const lines = [
      b.date,
      '开 ' + U.fmtPrice(b.open, opts.digits) + '   高 ' + U.fmtPrice(b.high, opts.digits),
      '低 ' + U.fmtPrice(b.low, opts.digits) + '   收 ' + U.fmtPrice(b.close, opts.digits),
      '涨跌 ' + U.fmtSigned(b.chg, 2) + ' (' + U.fmtPct(b.pct) + ')',
      '量 ' + U.fmtVolume(b.volume)
    ];
    const boxW = 170, boxH = 13 * lines.length + 14;
    const bx = x > w / 2 ? geom.g.pad.l + 8 : w - geom.g.pad.r - boxW - 8;
    const by = geom.g.pad.t + 8;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    ctx.strokeStyle = 'rgba(234,236,239,1)';
    ctx.shadowColor = 'rgba(16,24,40,.08)';
    ctx.shadowBlur = 8;
    roundRect(ctx, bx, by, boxW, boxH, 7);
    ctx.fill(); ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    lines.forEach((line, idx) => {
      ctx.font = (idx === 0 ? '600 10px ' : '10px ') + MONO;
      ctx.fillStyle = idx === 0 ? '#1D2129' : (idx === 3 ? color : '#4E5969');
      ctx.fillText(line, bx + 9, by + 12 + idx * 13);
    });
    ctx.restore();
    canvas._klineHover = i;
  }

  function bindKlineEvents(canvas) {
    const move = e => {
      const geom = canvas._klineGeom;
      if (!geom || !canvas._klineOpts) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (y < geom.g.pad.t - 2 || y > geom.g.pad.t + geom.g.priceH + 4) {
        if (canvas._klineHover != null) { canvas._klineHover = null; paintBaseOnly(canvas); }
        return;
      }
      let idx = Math.floor((x - geom.g.pad.l) / geom.step);
      idx = U.clamp(idx, 0, canvas._klineOpts.bars.length - 1);
      if (idx !== canvas._klineHover) paintKlineHover(canvas, idx);
    };
    canvas.addEventListener('mousemove', move);
    canvas.addEventListener('mouseleave', () => {
      canvas._klineHover = null;
      paintBaseOnly(canvas);
    });
  }

  function paintBaseOnly(canvas) {
    const draw = canvas._klineDraw;
    if (!draw) return;
    const { ctx, w, h } = draw;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(draw.base, 0, 0, w, h);
  }

  /* =========================================================
     多指数归一化曲线
     ========================================================= */
  function multiline(canvas, series, opts) {
    if (!canvas || !series || !series.length) return;
    canvas._multi = { series: series, opts: opts || {} };
    buildMulti(canvas);
    if (!canvas._multiBound) {
      canvas._multiBound = true;
      bindMultiEvents(canvas);
    }
  }

  function buildMulti(canvas) {
    const data = canvas._multi;
    if (!data) return;
    const { ctx, w, h } = fit(canvas);
    const series = data.series.filter(s => s.visible !== false);
    const pad = { t: 14, r: 48, b: 22, l: 36 };
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const values = [];
    series.forEach(s => s.points.forEach(p => values.push(p.value)));
    if (!values.length) return;
    let min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    const padY = (max - min) * 0.12 || 1;
    min -= padY; max += padY;
    const n = Math.max.apply(null, series.map(s => s.points.length));
    const xOf = i => pad.l + (i / Math.max(1, n - 1)) * pw;
    const yOf = v => pad.t + (1 - (v - min) / (max - min)) * ph;

    const drawBase = c => {
      c.clearRect(0, 0, w, h);
      c.font = '10px ' + MONO;
      c.textBaseline = 'middle';
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + (ph / 4) * i;
        c.strokeStyle = COLORS.grid;
        c.beginPath(); c.moveTo(pad.l, y); c.lineTo(w - pad.r, y); c.stroke();
        c.fillStyle = COLORS.axis;
        c.textAlign = 'left';
        c.fillText((max - (max - min) * i / 4).toFixed(1), w - pad.r + 6, y);
      }
      series.forEach(s => {
        c.strokeStyle = s.color;
        c.lineWidth = 1.8;
        c.lineJoin = 'round';
        c.beginPath();
        s.points.forEach((p, i) => { if (i === 0) c.moveTo(xOf(i), yOf(p.value)); else c.lineTo(xOf(i), yOf(p.value)); });
        c.stroke();
        const last = s.points[s.points.length - 1];
        c.beginPath(); c.arc(xOf(s.points.length - 1), yOf(last.value), 2.6, 0, Math.PI * 2);
        c.fillStyle = s.color; c.fill();
      });
      c.fillStyle = COLORS.axis;
      c.font = '9px ' + MONO;
      c.textAlign = 'center';
      const dates = series[0].points;
      const labelCount = Math.min(4, dates.length);
      for (let i = 0; i < labelCount; i++) {
        const idx = Math.round((dates.length - 1) * i / (labelCount - 1 || 1));
        c.fillText(String(dates[idx].date).slice(5), xOf(idx), h - 8);
      }
    };

    const base = document.createElement('canvas');
    base.width = Math.round(w * (window.devicePixelRatio || 1));
    base.height = Math.round(h * (window.devicePixelRatio || 1));
    const bctx = base.getContext('2d');
    bctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
    drawBase(bctx);
    canvas._multiDraw = { ctx, w, h, base, geom: { pad, pw, ph, xOf, yOf, n, series, min, max } };
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(base, 0, 0, w, h);
    if (canvas._multiHover != null) paintMultiHover(canvas, canvas._multiHover);
  }

  function paintMultiHover(canvas, index) {
    const draw = canvas._multiDraw;
    const data = canvas._multi;
    if (!draw || !data) return;
    const { ctx, w, h, geom } = draw;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(draw.base, 0, 0, w, h);
    const series = geom.series;
    if (!series.length) return;
    const maxLen = Math.max.apply(null, series.map(s => s.points.length));
    const i = U.clamp(index, 0, maxLen - 1);
    const x = geom.xOf(i);
    ctx.save();
    ctx.strokeStyle = 'rgba(78,89,105,.5)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(x, geom.pad.t); ctx.lineTo(x, geom.pad.t + geom.ph); ctx.stroke();
    ctx.setLineDash([]);
    series.forEach(s => {
      const p = s.points[Math.min(i, s.points.length - 1)];
      if (!p) return;
      ctx.beginPath(); ctx.arc(x, geom.yOf(p.value), 3, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.strokeStyle = s.color; ctx.lineWidth = 1.6; ctx.stroke();
    });
    const date = series[0].points[Math.min(i, series[0].points.length - 1)].date;
    const boxW = 164, rowH = 15;
    const boxH = 20 + series.length * rowH;
    const bx = x > w / 2 ? geom.pad.l + 6 : w - geom.pad.r - boxW - 6;
    const by = geom.pad.t + 6;
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.strokeStyle = COLORS.grid;
    ctx.shadowColor = 'rgba(16,24,40,.09)'; ctx.shadowBlur = 8;
    roundRect(ctx, bx, by, boxW, boxH, 7); ctx.fill(); ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = '9px ' + MONO; ctx.fillStyle = COLORS.axis;
    ctx.fillText(date, bx + 10, by + 11);
    series.forEach((s, idx) => {
      const p = s.points[Math.min(i, s.points.length - 1)];
      const prev = s.points[0];
      const chg = prev ? (p.value / prev.value - 1) * 100 : 0;
      const yy = by + 25 + idx * rowH;
      ctx.fillStyle = s.color;
      ctx.fillRect(bx + 10, yy - 1, 7, 3);
      ctx.fillStyle = COLORS.text;
      ctx.font = '9.5px ' + MONO;
      ctx.fillText(s.name, bx + 22, yy);
      ctx.textAlign = 'right';
      ctx.fillStyle = chg >= 0 ? COLORS.up : COLORS.down;
      ctx.fillText((chg > 0 ? '+' : '') + chg.toFixed(2) + '%', bx + boxW - 10, yy);
      ctx.textAlign = 'left';
    });
    ctx.restore();
    canvas._multiHover = i;
  }

  function bindMultiEvents(canvas) {
    canvas.addEventListener('mousemove', e => {
      const draw = canvas._multiDraw;
      if (!draw) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const idx = Math.round((x - draw.geom.pad.l) / (draw.geom.pw / Math.max(1, draw.geom.n - 1)));
      const clamped = U.clamp(idx, 0, draw.geom.n - 1);
      if (clamped !== canvas._multiHover) paintMultiHover(canvas, clamped);
    });
    canvas.addEventListener('mouseleave', () => {
      const draw = canvas._multiDraw;
      if (!draw) return;
      canvas._multiHover = null;
      draw.ctx.clearRect(0, 0, draw.w, draw.h);
      draw.ctx.drawImage(draw.base, 0, 0, draw.w, draw.h);
    });
  }

  /* =========================================================
     Treemap（面积 = 成交额，颜色 = 涨跌幅）
     ========================================================= */
  function worst(row, area, side) {
    const max = Math.max.apply(null, row.map(r => r.area));
    const min = Math.min.apply(null, row.map(r => r.area));
    return Math.max((side * side * max) / (area * area), (area * area) / (side * side * min));
  }

  function squarify(items, x, y, w, h) {
    const total = items.reduce((s, it) => s + it.value, 0);
    if (!total) return [];
    const scale = (w * h) / total;
    let nodes = items.map(it => Object.assign({}, it, { area: it.value * scale }));
    const out = [];
    let cx = x, cy = y, cw = w, ch = h;
    while (nodes.length && cw > 0 && ch > 0) {
      const side = Math.min(cw, ch);
      let row = [nodes[0]], area = nodes[0].area, i = 1;
      while (i < nodes.length) {
        const nextArea = area + nodes[i].area;
        if (worst(row, area, side) >= worst(row.concat(nodes[i]), nextArea, side)) {
          row.push(nodes[i]); area = nextArea; i++;
        } else break;
      }
      if (cw >= ch) {
        const colW = area / ch;
        let yy = cy;
        row.forEach(n => {
          const nh = n.area / colW;
          out.push(Object.assign({}, n, { x: cx, y: yy, w: colW, h: nh }));
          yy += nh;
        });
        cx += colW; cw -= colW;
      } else {
        const rowH = area / cw;
        let xx = cx;
        row.forEach(n => {
          const nw = n.area / rowH;
          out.push(Object.assign({}, n, { x: xx, y: cy, w: nw, h: rowH }));
          xx += nw;
        });
        cy += rowH; ch -= rowH;
      }
      nodes = nodes.slice(row.length);
    }
    return out;
  }

  function tmColor(pct) {
    const p = U.clamp(pct == null ? 0 : pct, -6, 6);
    if (Math.abs(p) < 0.08) return { bg: '#F2F4F7', fg: '#5E6673', meta: 'rgba(94,102,115,.75)', strong: false };
    const t = Math.min(1, Math.abs(p) / 4);
    const alpha = 0.1 + 0.85 * t;
    const base = p > 0 ? '228,57,60' : '27,160,53';
    const strong = alpha > 0.5;
    return {
      bg: 'rgba(' + base + ',' + alpha.toFixed(2) + ')',
      fg: strong ? '#FFFFFF' : (p > 0 ? '#8E2427' : '#14532D'),
      meta: strong ? 'rgba(255,255,255,.82)' : (p > 0 ? 'rgba(142,36,39,.7)' : 'rgba(20,83,45,.7)'),
      strong: strong
    };
  }

  let tipEl = null;
  function ensureTip() {
    if (!tipEl) {
      tipEl = document.createElement('div');
      tipEl.className = 'hover-tip';
      document.body.appendChild(tipEl);
    }
    return tipEl;
  }
  const tip = {
    show(evt, html) {
      const t = ensureTip();
      t.innerHTML = html;
      t.classList.add('is-on');
      const pad = 12;
      const x = U.clamp(evt.clientX, 110, window.innerWidth - 110);
      let y = evt.clientY - 14;
      if (y < 110) y = evt.clientY + 24;
      t.style.left = x + 'px';
      t.style.top = y + 'px';
    },
    hide() { if (tipEl) tipEl.classList.remove('is-on'); }
  };

  function treemap(container, sectors) {
    if (!container || !sectors || !sectors.length) return;
    const rect = container.getBoundingClientRect();
    const W = Math.max(100, rect.width), H = Math.max(100, rect.height);
    const items = sectors.slice()
      .map(s => ({ value: Math.max(1, s.amount || 0), data: s }))
      .sort((a, b) => b.value - a.value);
    const nodes = squarify(items, 0, 0, W, H);
    container.innerHTML = '';
    nodes.forEach(n => {
      const s = n.data;
      const c = tmColor(s.pct);
      const cell = document.createElement('div');
      cell.className = 'tm-cell' + (n.w < 52 || n.h < 26 ? ' is-tiny' : '');
      cell.style.cssText = 'left:' + n.x + 'px;top:' + n.y + 'px;width:' + Math.max(0, n.w) + 'px;height:' + Math.max(0, n.h) + 'px;background:' + c.bg + ';color:' + c.fg + ';';
      let html = '<div class="tm-name">' + U.escapeHtml(s.name) + '</div>';
      if (n.h >= 40) html += '<div class="tm-pct">' + U.fmtPct(s.pct).replace('+', '+') + '</div>';
      if (n.h >= 62 && n.w >= 96) html += '<div class="tm-meta" style="color:' + c.meta + '">' + U.fmtAmount(s.amount) + '</div>';
      cell.innerHTML = html;
      cell.addEventListener('mousemove', e => {
        tip.show(e, '<b>' + U.escapeHtml(s.name) + '</b>' +
          '<div class="ht-row"><span>涨跌幅</span><b style="color:' + (s.pct >= 0 ? '#FF8A8D' : '#7BE39A') + '">' + U.fmtPct(s.pct) + '</b></div>' +
          '<div class="ht-row"><span>成交额</span><span>' + U.fmtAmount(s.amount) + '</span></div>' +
          '<div class="ht-row"><span>上涨/下跌</span><span>' + (s.adv == null ? '—' : s.adv + ' / ' + s.dec) + '</span></div>' +
          (s.lead ? '<div class="ht-row"><span>领涨股</span><span>' + U.escapeHtml(s.lead) + '</span></div>' : ''));
      });
      cell.addEventListener('mouseleave', tip.hide);
      container.appendChild(cell);
    });
  }

  function bindResize(canvas, cb) {
    if (typeof ResizeObserver === 'undefined') return;
    if (canvas._resizeObs) canvas._resizeObs.disconnect();
    let raf = null;
    const obs = new ResizeObserver(() => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { raf = null; cb(); });
    });
    obs.observe(canvas.parentElement || canvas);
    canvas._resizeObs = obs;
  }

  IW.charts = { sparkline, kline, multiline, treemap, bindResize, tip, tmColor, MA_COLORS };
})();
