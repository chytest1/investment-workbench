/* 投资工作台 · 本地状态（自选、笔记、设置、预警） */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;

  const DEFAULT_WATCH = {
    version: 1,
    groups: [
      {
        id: 'core', name: '核心持仓', items: [
          { secid: '1.600519', code: '600519', name: '贵州茅台', market: 1 },
          { secid: '0.300750', code: '300750', name: '宁德时代', market: 0 },
          { secid: '116.00700', code: '00700', name: '腾讯控股', market: 116 },
          { secid: '1.601318', code: '601318', name: '中国平安', market: 1 }
        ]
      },
      {
        id: 'watch', name: '观察池', items: [
          { secid: '0.000858', code: '000858', name: '五粮液', market: 0 },
          { secid: '0.002594', code: '002594', name: '比亚迪', market: 0 },
          { secid: '1.688981', code: '688981', name: '中芯国际', market: 1 },
          { secid: '116.09988', code: '09988', name: '阿里巴巴-W', market: 116 }
        ]
      }
    ]
  };

  const DEFAULT_SETTINGS = {
    anomaly: { chg: 5, vol: 2, ma20: true, extreme: true },
    dataMode: 'auto',
    compact: false
  };

  let watchlist = null;

  function normMarket(secid, market) {
    if (market != null) return market;
    return U.toNum(String(secid).split('.')[0]);
  }

  function loadWatchlist() {
    if (watchlist) return watchlist;
    const saved = U.storage.get('watchlist.v1', null);
    if (saved && Array.isArray(saved.groups) && saved.groups.length) {
      watchlist = saved;
      watchlist.groups.forEach(g => {
        g.items = (g.items || []).filter(it => it && it.secid);
        g.items.forEach(it => { it.market = normMarket(it.secid, it.market); });
      });
    } else {
      watchlist = JSON.parse(JSON.stringify(DEFAULT_WATCH));
    }
    return watchlist;
  }

  function saveWatchlist() {
    U.storage.set('watchlist.v1', watchlist);
    U.bus.emit('watchlist:change', watchlist);
  }

  function allItems() {
    const out = [];
    loadWatchlist().groups.forEach(g => g.items.forEach(it => out.push(Object.assign({ groupId: g.id, groupName: g.name }, it))));
    return out;
  }

  function findItem(secid) {
    return allItems().find(it => it.secid === secid) || null;
  }

  function addStock(stock, groupId) {
    const wl = loadWatchlist();
    if (findItem(stock.secid)) return { ok: false, reason: 'exists' };
    let group = wl.groups.find(g => g.id === groupId) || wl.groups[0];
    if (!group) {
      group = { id: 'core', name: '核心持仓', items: [] };
      wl.groups.unshift(group);
    }
    group.items.push({
      secid: stock.secid, code: stock.code, name: stock.name,
      market: normMarket(stock.secid, stock.market), industry: stock.industry || ''
    });
    saveWatchlist();
    return { ok: true, group: group.name };
  }

  function removeStock(secid) {
    const wl = loadWatchlist();
    let removed = false;
    wl.groups.forEach(g => {
      const idx = g.items.findIndex(it => it.secid === secid);
      if (idx >= 0) { g.items.splice(idx, 1); removed = true; }
    });
    if (removed) saveWatchlist();
    return removed;
  }

  function moveToGroup(secid, groupId) {
    const wl = loadWatchlist();
    let item = null;
    wl.groups.forEach(g => {
      const idx = g.items.findIndex(it => it.secid === secid);
      if (idx >= 0) { item = g.items.splice(idx, 1)[0]; }
    });
    if (!item) return false;
    const target = wl.groups.find(g => g.id === groupId);
    if (!target) return false;
    target.items.push(item);
    saveWatchlist();
    return true;
  }

  function reorder(groupId, orderedSecids) {
    const wl = loadWatchlist();
    const g = wl.groups.find(x => x.id === groupId);
    if (!g) return;
    const map = {};
    g.items.forEach(it => { map[it.secid] = it; });
    const next = orderedSecids.map(s => map[s]).filter(Boolean);
    g.items.forEach(it => { if (!orderedSecids.includes(it.secid)) next.push(it); });
    g.items = next;
    saveWatchlist();
  }

  function removeGroup(groupId) {
    const wl = loadWatchlist();
    if (wl.groups.length <= 1) return false;
    wl.groups = wl.groups.filter(g => g.id !== groupId);
    saveWatchlist();
    return true;
  }

  function addGroup(name) {
    const wl = loadWatchlist();
    const clean = String(name || '').trim();
    if (!clean) return null;
    if (wl.groups.some(g => g.name === clean)) return null;
    const g = { id: U.uid('g'), name: clean, items: [] };
    wl.groups.push(g);
    saveWatchlist();
    return g;
  }

  function setItemIndustry(secid, industry) {
    const wl = loadWatchlist();
    wl.groups.forEach(g => g.items.forEach(it => { if (it.secid === secid && industry) it.industry = industry; }));
    U.storage.set('watchlist.v1', wl);
  }

  function watchCount() { return allItems().length; }

  /* ---------------- 设置 ---------------- */
  function getSettings() {
    const saved = U.storage.get('settings.v1', null) || {};
    return {
      anomaly: Object.assign({}, DEFAULT_SETTINGS.anomaly, saved.anomaly || {}),
      dataMode: saved.dataMode === 'demo' ? 'demo' : 'auto',
      compact: !!saved.compact
    };
  }
  function saveSettings(patch) {
    const next = Object.assign(getSettings(), patch || {});
    next.anomaly = Object.assign({}, getSettings().anomaly, (patch && patch.anomaly) || {});
    U.storage.set('settings.v1', next);
    return next;
  }
  function resetSettings() {
    U.storage.set('settings.v1', JSON.parse(JSON.stringify(DEFAULT_SETTINGS)));
    return getSettings();
  }

  /* ---------------- 观察笔记 ---------------- */
  function getNote(secid) {
    const notes = U.storage.get('notes.v1', {});
    return notes[secid] || '';
  }
  function setNote(secid, text) {
    const notes = U.storage.get('notes.v1', {});
    if (text && text.trim()) notes[secid] = text;
    else delete notes[secid];
    U.storage.set('notes.v1', notes);
    U.storage.set('notes.savedAt', Date.now());
  }

  IW.store = {
    loadWatchlist, saveWatchlist, allItems, findItem, addStock, removeStock, moveToGroup,
    reorder, addGroup, removeGroup, setItemIndustry, watchCount,
    getSettings, saveSettings, resetSettings,
    getNote, setNote,
    DEFAULT_SETTINGS
  };
})();
