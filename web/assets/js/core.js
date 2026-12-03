/* 投资工作台 · 基础工具 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};

  /* ---------------- DOM ---------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  function el(tag, attrs, html) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(k => {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k.startsWith('on') && typeof attrs[k] === 'function') node.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) node.setAttribute(k, attrs[k]);
      });
    }
    if (html !== undefined) node.innerHTML = html;
    return node;
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function icon(name, cls) {
    return '<svg class="icon ' + (cls || '') + '"><use href="#i-' + name + '"/></svg>';
  }

  /* ---------------- 数字格式 ---------------- */
  function toNum(v) {
    if (v === null || v === undefined || v === '' || v === '-') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  function fmtNum(v, digits) {
    const n = toNum(v);
    if (n === null) return '—';
    return n.toLocaleString('zh-CN', {
      minimumFractionDigits: digits == null ? 2 : digits,
      maximumFractionDigits: digits == null ? 2 : digits
    });
  }
  function fmtPrice(v, digits) {
    const n = toNum(v);
    if (n === null) return '—';
    let d = digits;
    if (d == null) d = n >= 1000 ? 2 : (n >= 10 ? 2 : (n >= 1 ? 2 : 3));
    return fmtNum(n, d);
  }
  function fmtPct(v, opt) {
    const n = toNum(v);
    if (n === null) return '—';
    const o = opt || {};
    const d = o.digits == null ? 2 : o.digits;
    const sign = o.sign === false ? '' : (n > 0 ? '+' : (n < 0 ? '' : ''));
    return sign + n.toFixed(d) + '%';
  }
  function fmtSigned(v, digits) {
    const n = toNum(v);
    if (n === null) return '—';
    const d = digits == null ? 2 : digits;
    return (n > 0 ? '+' : '') + fmtNum(n, d);
  }
  function fmtAmount(v) {
    const n = toNum(v);
    if (n === null) return '—';
    const abs = Math.abs(n);
    if (abs >= 1e12) return (n / 1e12).toFixed(2) + '万亿';
    if (abs >= 1e8) return (n / 1e8).toFixed(abs >= 1e10 ? 1 : 2) + '亿';
    if (abs >= 1e4) return (n / 1e4).toFixed(0) + '万';
    return fmtNum(n, 0);
  }
  function fmtVolume(v) {
    const n = toNum(v);
    if (n === null) return '—';
    if (Math.abs(n) >= 1e8) return (n / 1e8).toFixed(2) + '亿手';
    if (Math.abs(n) >= 1e4) return (n / 1e4).toFixed(1) + '万手';
    return fmtNum(n, 0) + '手';
  }
  function dirOf(v) {
    const n = toNum(v);
    if (n === null || n === 0) return 'flat';
    return n > 0 ? 'up' : 'down';
  }
  function arrowOf(v) {
    const n = toNum(v);
    if (n === null || n === 0) return '—';
    return n > 0 ? '▲' : '▼';
  }
  function arrowSpan(v, withText) {
    const d = dirOf(v);
    const cls = d === 'up' ? 'up' : d === 'down' ? 'down' : 'flat';
    return '<span class="' + cls + '"><span class="arrow">' + arrowOf(v) + '</span>' + (withText == null ? '' : withText) + '</span>';
  }
  function stars(n) {
    const k = clamp(Math.round(n || 0), 0, 5);
    let out = '';
    for (let i = 0; i < 5; i++) out += '<span class="' + (i < k ? '' : 'off') + '">★</span>';
    return '<span class="f-stars">' + out + '</span>';
  }
  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
  function round(v, d) { const p = Math.pow(10, d || 0); return Math.round(v * p) / p; }

  /* ---------------- 时间 ---------------- */
  const CN_TZ = 'Asia/Shanghai';
  function partsInCN(date) {
    const d = date || new Date();
    const fmt = new Intl.DateTimeFormat('zh-CN', {
      timeZone: CN_TZ, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, weekday: 'short'
    });
    const p = {};
    fmt.formatToParts(d).forEach(x => { p[x.type] = x.value; });
    return {
      year: +p.year, month: +p.month, day: +p.day,
      hour: +p.hour % 24, minute: +p.minute, second: +p.second,
      weekday: p.weekday
    };
  }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function ymd(date) {
    const p = partsInCN(date);
    return p.year + '-' + pad(p.month) + '-' + pad(p.day);
  }
  function ymdCompact(date) {
    const p = partsInCN(date);
    return '' + p.year + pad(p.month) + pad(p.day);
  }
  function hms(date) {
    const p = partsInCN(date);
    return pad(p.hour) + ':' + pad(p.minute) + ':' + pad(p.second);
  }
  function hm(date) {
    const p = partsInCN(date);
    return pad(p.hour) + ':' + pad(p.minute);
  }
  function timeAgo(ts) {
    if (!ts) return '—';
    const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 5) return '刚刚';
    if (s < 60) return s + ' 秒前';
    if (s < 3600) return Math.floor(s / 60) + ' 分钟前';
    return hm(new Date(ts));
  }
  function marketSession(date) {
    const p = partsInCN(date);
    const mins = p.hour * 60 + p.minute;
    const weekend = p.weekday === '周六' || p.weekday === '周日';
    if (weekend) return { open: false, phase: 'weekend', label: '周末休市' };
    if (mins >= 570 && mins < 690) return { open: true, phase: 'morning', label: '早盘交易中' };
    if (mins >= 690 && mins < 780) return { open: false, phase: 'noon', label: '午间休市' };
    if (mins >= 780 && mins < 900) return { open: true, phase: 'afternoon', label: '午盘交易中' };
    if (mins < 570) return { open: false, phase: 'pre', label: '开盘前' };
    return { open: false, phase: 'closed', label: '已收盘' };
  }
  function lastTradingDay(date) {
    const d = new Date((date || new Date()).getTime());
    for (let i = 0; i < 12; i++) {
      const p = partsInCN(d);
      if (p.weekday !== '周六' && p.weekday !== '周日') return ymdCompact(d);
      d.setDate(d.getDate() - 1);
    }
    return ymdCompact(date);
  }

  /* ---------------- 存储 ---------------- */
  const storage = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem('iw.' + key);
        if (raw == null) return fallback;
        return JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, val) {
      try { localStorage.setItem('iw.' + key, JSON.stringify(val)); return true; }
      catch (e) { return false; }
    },
    remove(key) {
      try { localStorage.removeItem('iw.' + key); } catch (e) {}
    }
  };

  /* ---------------- 异步 ---------------- */
  let cbSeq = 0;
  const netQueue = [];
  let netActive = 0;
  let netLastStart = 0;
  const NET_MAX = 2;
  const NET_GAP = 120;

  function pumpNet() {
    if (netActive >= NET_MAX) return;
    const now = Date.now();
    const wait = Math.max(0, NET_GAP - (now - netLastStart));
    if (wait > 0) { setTimeout(pumpNet, wait); return; }
    const task = netQueue.shift();
    if (!task) return;
    netActive++;
    netLastStart = Date.now();
    Promise.resolve().then(task.fn).then(task.resolve, task.reject).finally(() => {
      netActive--;
      setTimeout(pumpNet, 60);
    });
  }

  function enqueueNet(fn) {
    return new Promise((resolve, reject) => {
      netQueue.push({ fn, resolve, reject });
      pumpNet();
    });
  }

  function jsonpOnce(url, timeout) {
    return new Promise((resolve, reject) => {
      const name = 'iwcb' + (++cbSeq) + Math.random().toString(36).slice(2, 6);
      const script = document.createElement('script');
      let done = false;
      const timer = setTimeout(() => finish(new Error('timeout')), timeout || 8000);
      function finish(err, data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        script.remove();
        if (err) reject(err); else resolve(data);
      }
      window[name] = data => finish(null, data);
      script.onerror = () => finish(new Error('network'));
      script.src = url.replace('{cb}', name);
      document.head.appendChild(script);
    });
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function jsonp(url, timeout) {
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await enqueueNet(() => jsonpOnce(url, timeout));
      } catch (e) {
        lastErr = e;
        if (attempt === 0) await sleep(450 + Math.random() * 350);
      }
    }
    throw lastErr || new Error('network');
  }
  function debounce(fn, wait) {
    let t = null;
    return function () {
      const args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(() => fn.apply(ctx, args), wait);
    };
  }
  function throttle(fn, wait) {
    let last = 0, t = null;
    return function () {
      const args = arguments, ctx = this;
      const now = Date.now();
      const left = wait - (now - last);
      if (left <= 0) { last = now; fn.apply(ctx, args); }
      else if (!t) { t = setTimeout(() => { t = null; last = Date.now(); fn.apply(ctx, args); }, left); }
    };
  }
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* ---------------- 简易事件 ---------------- */
  const handlers = {};
  const bus = {
    on(evt, fn) { (handlers[evt] = handlers[evt] || []).push(fn); return () => bus.off(evt, fn); },
    off(evt, fn) { handlers[evt] = (handlers[evt] || []).filter(f => f !== fn); },
    emit(evt, data) { (handlers[evt] || []).slice().forEach(fn => { try { fn(data); } catch (e) { console.error(e); } }); }
  };

  /* ---------------- 通用 UI 片段 ---------------- */
  function skeletonIndexCard() {
    return '<div class="card index-card"><div class="ic-skel">' +
      '<div class="skeleton sk-line w40"></div>' +
      '<div class="skeleton" style="height:26px;width:62%;margin-top:4px"></div>' +
      '<div class="skeleton sk-line w60"></div>' +
      '<div class="skeleton" style="height:52px;margin-top:auto"></div>' +
      '</div></div>';
  }
  function emptyState(opts) {
    const o = opts || {};
    return '<div class="empty ' + (o.cls || '') + '">' +
      '<div class="empty-graphic">' + icon(o.icon || 'chart') + '</div>' +
      '<h3>' + escapeHtml(o.title || '暂无数据') + '</h3>' +
      '<p>' + escapeHtml(o.desc || '') + '</p>' +
      (o.action ? '<button class="btn ' + (o.action.primary === false ? '' : 'btn-soft') + '" data-action="' + escapeHtml(o.action.id || '') + '">' + escapeHtml(o.action.label) + '</button>' : '') +
      '</div>';
  }
  function errorState(message, retryAction) {
    return '<div class="error-box">' + icon('warning') +
      '<span>' + escapeHtml(message || '数据加载失败') + '</span>' +
      (retryAction ? '<button class="btn btn-sm" data-action="' + escapeHtml(retryAction) + '">重试</button>' : '') +
      '</div>';
  }

  IW.util = {
    $, $$, el, escapeHtml, icon, toNum, fmtNum, fmtPrice, fmtPct, fmtSigned,
    fmtAmount, fmtVolume, dirOf, arrowOf, arrowSpan, stars, clamp, round,
    ymd, ymdCompact, hms, hm, timeAgo, partsInCN, marketSession, lastTradingDay,
    storage, jsonp, debounce, throttle, uid, bus, skeletonIndexCard, emptyState, errorState
  };
})();
