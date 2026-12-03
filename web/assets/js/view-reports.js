/* 研报追踪：当前持仓与观察池个股的券商研报、评级和预测汇总 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;
  let S = null;

  const POSITIVE = ['买入', '增持', '推荐', '强烈推荐', '优于大市', '跑赢行业', '强推'];
  const NEGATIVE = ['减持', '卖出', '弱于大市', '回避', '中性偏空'];
  const NEUTRAL = ['中性', '持有', '同步大市', '观望'];

  function mount(root) {
    S = {
      root,
      days: Number(U.storage.get('reports.days', 90)) || 90,
      group: U.storage.get('reports.group', 'all') || 'all',
      results: {},
      items: store.allItems(),
      loading: true,
      expanded: new Set(),
      ac: new AbortController(),
    };
    root.innerHTML = shell();
    bind();
    load();
  }

  function unmount() {
    if (!S) return;
    if (S.ac) S.ac.abort();
    S = null;
  }

  function shell() {
    const groups = store.loadWatchlist().groups;
    return '' +
      '<div class="view-sticky">' +
      '<div class="view-head">' +
        '<div><div class="view-title">研报追踪</div><div class="view-sub">当前持仓 / 观察池个股的券商研报、评级与预测汇总</div></div>' +
        '<div class="view-head-actions">' +
          '<select class="input report-select" id="report-group">' +
            '<option value="all">全部分组</option>' +
            groups.map(g => '<option value="' + g.id + '"' + (S.group === g.id ? ' selected' : '') + '>' + U.escapeHtml(g.name) + '</option>').join('') +
          '</select>' +
          '<select class="input report-select" id="report-days">' +
            [30, 90, 180, 365].map(d => '<option value="' + d + '"' + (S.days === d ? ' selected' : '') + '>近 ' + d + ' 天</option>').join('') +
          '</select>' +
          '<button class="btn btn-sm" data-action="refresh">' + U.icon('refresh', 'icon-sm') + '刷新</button>' +
        '</div>' +
      '</div>' +
      '</div>' +
      '<div id="report-summary"></div>' +
      '<div id="report-list"></div>';
  }

  function bind() {
    const groupSel = U.$('#report-group', S.root);
    const daysSel = U.$('#report-days', S.root);
    if (groupSel) groupSel.addEventListener('change', () => {
      S.group = groupSel.value;
      U.storage.set('reports.group', S.group);
      render();
    });
    if (daysSel) daysSel.addEventListener('change', () => {
      S.days = Number(daysSel.value) || 90;
      U.storage.set('reports.days', S.days);
      load();
    });
    S.root.addEventListener('click', e => {
      if (e.target.closest('[data-action="refresh"]')) {
        load();
        return;
      }
      if (e.target.closest('[data-action="open-stock"]')) {
        const secid = e.target.closest('[data-action="open-stock"]').getAttribute('data-secid');
        IW.drawer.open(secid);
        return;
      }
      const reportLink = e.target.closest('a[href]');
      if (reportLink) return;
      const head = e.target.closest('[data-toggle]');
      if (head) {
        const secid = head.getAttribute('data-toggle');
        if (S.expanded.has(secid)) S.expanded.delete(secid);
        else S.expanded.add(secid);
        render();
      }
    }, { signal: S.ac.signal });
  }

  function visibleItems() {
    return S.items.filter(item => S.group === 'all' || item.groupId === S.group);
  }

  async function load() {
    if (!S) return;
    const st = S;
    st.loading = true;
    st.results = {};
    render();
    const items = st.items;
    await Promise.all(items.map(async item => {
      let entry;
      try {
        entry = { data: await API.reports(item.secid, st.days, item.name) };
      } catch (error) {
        entry = { error: error && error.message ? error.message : '研报接口不可用' };
      }
      // Unmount replaces S; writing into a dead state or re-rendering would
      // throw, so drop results that arrive after the view is gone.
      if (!S || S !== st) return;
      st.results[item.secid] = entry;
      // Paint as results arrive so slow HK sources do not block the whole page.
      render();
    }));
    if (!S || S !== st) return;
    st.loading = false;
    render();
  }

  function ratingGroup(rating) {
    const value = String(rating || '');
    if (POSITIVE.some(x => value.includes(x))) return 'positive';
    if (NEGATIVE.some(x => value.includes(x))) return 'negative';
    if (NEUTRAL.some(x => value.includes(x))) return 'neutral';
    return 'unknown';
  }

  function ratingBadge(rating) {
    const group = ratingGroup(rating);
    return '<span class="rating-badge is-' + group + '">' + U.escapeHtml(rating || '未评级') + '</span>';
  }

  function summarize(item, reports, total, consensus) {
    if (!reports.length) return '近 ' + S.days + ' 天暂无券商研报。';
    const isHK = item.market === 116;
    if (isHK) return summarizeHK(reports, consensus);
    const counts = { positive: 0, neutral: 0, negative: 0, unknown: 0 };
    reports.forEach(r => counts[ratingGroup(r.rating)] += 1);
    const latest = reports[0];
    const parts = [];
    parts.push('近 ' + S.days + ' 天 ' + (total || reports.length) + ' 篇');
    const ratingParts = [];
    if (counts.positive) ratingParts.push('买入/增持 ' + counts.positive);
    if (counts.neutral) ratingParts.push('中性 ' + counts.neutral);
    if (counts.negative) ratingParts.push('减持 ' + counts.negative);
    if (ratingParts.length) parts.push(ratingParts.join(' / '));
    if (latest) {
      parts.push('最新 ' + (latest.org || '机构') + ' ' + latest.date + (latest.rating ? ' 「' + latest.rating + '」' : ''));
    }
    const eps = reports.map(r => r.epsThisYear).filter(v => v != null);
    if (eps.length) {
      const avg = eps.reduce((s, v) => s + v, 0) / eps.length;
      const latestEps = latest && latest.epsThisYear != null ? latest.epsThisYear : avg;
      parts.push('当年 EPS 预测 ' + U.fmtPrice(latestEps));
    }
    const targets = [];
    reports.forEach(r => { if (r.targetLow != null) targets.push(r.targetLow); if (r.targetHigh != null) targets.push(r.targetHigh); });
    if (targets.length) {
      const low = Math.min.apply(null, targets);
      const high = Math.max.apply(null, targets);
      parts.push('目标价 ' + (low === high ? U.fmtPrice(low) : U.fmtPrice(low) + '–' + U.fmtPrice(high)));
    }
    return parts.join('；') + '。';
  }

  /** HK headlines are market-wide broker columns, so the consensus strip carries the numbers. */
  function summarizeHK(reports, consensus) {
    const parts = [];
    if (consensus && consensus.available) {
      parts.push((consensus.analysts == null ? '—' : consensus.analysts) + ' 位分析师一致评级「' + consensus.rating + '」');
      if (consensus.targetAvg != null) parts.push('平均目标价 HK$' + U.fmtPrice(consensus.targetAvg));
      if (consensus.targetLow != null && consensus.targetHigh != null) {
        parts.push('区间 ' + U.fmtPrice(consensus.targetLow) + '–' + U.fmtPrice(consensus.targetHigh));
      }
    }
    const relevant = reports.filter(r => r.relevant).length;
    parts.push('另有 ' + reports.length + ' 篇 ET Net 大行報告标题' + (relevant ? '（' + relevant + ' 篇直接提及该股）' : '（多为行业或大市评论，请展开核对）'));
    return parts.join('；') + '。';
  }

  function renderSummary(items) {
    const summary = U.$('#report-summary', S.root);
    if (!summary) return;
    if (S.loading && Object.keys(S.results).length === 0) {
      summary.innerHTML = '<div class="report-loading"><div class="spinner"></div><b>正在读取研报</b><span>逐个读取持仓 / 观察池个股的券商研报</span></div>';
      return;
    }
    let total = 0;
    let covered = 0;
    let hk = 0;
    let hkCovered = 0;
    let latestDate = '';
    const counts = { positive: 0, neutral: 0, negative: 0, unknown: 0 };
    items.forEach(item => {
      const result = S.results[item.secid];
      if (!result || !result.data) return;
      const data = result.data;
      const reports = data.reports || [];
      if (item.market === 116) {
        hk += 1;
        if (reports.length) hkCovered += 1;
        return;
      }
      if (reports.length) {
        covered += 1;
        total += Number(data.total) || reports.length;
        reports.forEach(r => counts[ratingGroup(r.rating)] += 1);
        if (reports[0] && reports[0].date > latestDate) latestDate = reports[0].date;
      }
    });
    const core = items.filter(i => i.groupId === 'core').length;
    const watch = items.filter(i => i.groupId === 'watch').length;
    const positive = counts.positive;
    const known = counts.positive + counts.neutral + counts.negative + counts.unknown;
    const bullish = known ? Math.round(positive / known * 100) : null;
    let text = '当前追踪 ' + items.length + ' 只（核心 ' + core + ' / 观察 ' + watch + '）。';
    text += total
      ? 'A 股 ' + covered + ' 只在近 ' + S.days + ' 天共 ' + total + ' 篇研报，买入/增持 ' + positive + ' 篇' + (bullish != null ? '，占最近研报的 ' + bullish + '%' : '') + '；最新研报日期 ' + (latestDate || '—') + '。'
      : '近 ' + S.days + ' 天没有取到 A 股券商研报。';
    text += hk
      ? '港股 ' + hk + ' 只中 ' + hkCovered + ' 只有 ET Net 大行報告。'
      : '';
    summary.innerHTML =
      '<div class="report-summary-card">' +
        '<div class="report-stats">' +
          '<div><b>' + items.length + '</b><span>追踪个股</span></div>' +
          '<div><b>' + covered + '</b><span>有研报的 A 股</span></div>' +
          '<div><b>' + total + '</b><span>A 股研报</span></div>' +
          '<div><b class="up">' + positive + '</b><span>买入 / 增持</span></div>' +
          '<div><b>' + hkCovered + ' / ' + hk + '</b><span>港股大行報告</span></div>' +
        '</div>' +
        '<div class="report-overall">' + U.escapeHtml(text) + '</div>' +
      '</div>';
  }

  function render() {
    if (!S) return;
    const items = visibleItems();
    const list = U.$('#report-list', S.root);
    renderSummary(items);
    if (!list) return;
    if (!items.length) {
      list.innerHTML = '<div class="card report-empty">' + U.icon('report') + '<b>没有可追踪的个股</b><span>先在「自选监控」中添加核心持仓或观察池股票。</span></div>';
      return;
    }
    if (S.loading && Object.keys(S.results).length === 0) {
      list.innerHTML = '<div class="report-skeletons">' + items.map(() => '<div class="card report-skeleton"><div class="skeleton sk-line w40"></div><div class="skeleton sk-line w70"></div><div class="skeleton" style="height:70px;margin-top:8px;border-radius:8px"></div></div>').join('') + '</div>';
      return;
    }
    list.innerHTML = '<div class="report-cards">' + items.map(renderCard).join('') + '</div>';
  }

  function renderCard(item) {
    const result = S.results[item.secid];
    const groupTag = '<span class="tag tag-outline">' + U.escapeHtml(item.groupName || '') + '</span>';
    if (!result) {
      return '<div class="card report-card"><div class="report-card-head"><div class="report-name">' + U.escapeHtml(item.name) + ' <span>' + item.code + '</span></div>' + groupTag + '</div><div class="report-card-empty">等待研报数据…</div></div>';
    }
    if (result.error) {
      return '<div class="card report-card"><div class="report-card-head"><div class="report-name">' + U.escapeHtml(item.name) + ' <span>' + item.code + '</span></div>' + groupTag + '</div><div class="report-card-empty">研报读取失败：' + U.escapeHtml(result.error) + '</div></div>';
    }
    const data = result.data;
    const isHK = item.market === 116;
    if (data.source === 'unavailable') {
      return '<div class="card report-card"><div class="report-card-head"><div class="report-name">' + U.escapeHtml(item.name) + ' <span>' + item.code + (isHK ? ' · 港股' : '') + '</span></div>' + groupTag + '</div><div class="report-card-empty">' + U.escapeHtml(data.message || '研报源暂时不可用') + '</div></div>';
    }
    const reports = data.reports || [];
    const latest = reports[0];
    const expanded = S.expanded.has(item.secid);
    const total = Number(data.total) || reports.length;

    const sourceTag = isHK ? '港股' : '';
    const consensus = data.consensus;
    const headStats = isHK && consensus && consensus.available
      ? '<b>' + (consensus.analysts == null ? '—' : consensus.analysts) + '</b> 位分析师 ' + ratingBadge(consensus.rating) +
        (consensus.targetAvg == null ? '' : ' · 目标 HK$' + U.fmtPrice(consensus.targetAvg))
      : '<b>' + total + '</b> 篇' + (latest ? ' · ' + ratingBadge(latest.rating) + ' · ' + latest.date : '');
    const head = '<div class="report-card-head" data-toggle="' + item.secid + '">' +
      '<div class="report-name">' + U.escapeHtml(item.name) + ' <span>' + item.code + (isHK ? '.HK' : item.secid.startsWith('1.') ? '.SH' : '.SZ') + '</span></div>' +
      groupTag +
      (sourceTag ? '<span class="tag tag-blue">' + sourceTag + '</span>' : '') +
      '<div class="report-head-stats">' + headStats + '</div>' +
      '<button class="icon-btn report-open" data-action="open-stock" data-secid="' + item.secid + '" title="打开个股">' + U.icon('chevron', 'icon-sm') + '</button>' +
      '</div>';
    if (!reports.length) {
      return '<div class="card report-card">' + head + consensusBlock(data, isHK) + '<div class="report-card-empty">' + U.escapeHtml(data.message || ('近 ' + S.days + ' 天暂无券商研报。')) + '</div></div>';
    }
    const rows = reports.map(report => {
      const low = report.targetLow;
      const high = report.targetHigh;
      const target = low != null || high != null
        ? '目标价 ' + (low != null && high != null && low !== high
          ? U.fmtPrice(low) + '–' + U.fmtPrice(high)
          : U.fmtPrice(low != null ? low : high))
        : '';
      return '<div class="report-item">' +
        '<div class="ri-date">' + report.date.slice(5) + '</div>' +
        '<div class="ri-main"><a href="' + U.escapeHtml(report.url) + '" target="_blank" rel="noopener">' + U.escapeHtml(report.title) + '</a>' +
          '<div>' + U.escapeHtml(report.org || '大行報告') + (report.researcher ? ' · ' + U.escapeHtml(report.researcher) : '') +
          (isHK && report.relevant === false ? ' <span class="ri-tag">可能相關</span>' : '') + '</div></div>' +
        '<div class="ri-rating">' + ratingBadge(report.rating) + '</div>' +
        '<div class="ri-forecast">' + (report.epsThisYear != null ? 'EPS ' + U.fmtPrice(report.epsThisYear) : '') + (report.peThisYear != null ? ' / PE ' + U.fmtNum(report.peThisYear, 1) : '') + (target ? '<br>' + target : '') + '</div>' +
      '</div>';
    }).join('');
    return '<div class="card report-card' + (expanded ? ' is-expanded' : '') + '">' + head +
      consensusBlock(data, isHK) +
      '<div class="report-card-summary">' + U.escapeHtml(summarize(item, reports, total, consensus)) + '</div>' +
      (expanded ? '<div class="report-items">' + rows + '</div>' : '') +
      '<button class="btn btn-sm report-expand" data-toggle="' + item.secid + '">' + (expanded ? '收起研报' : '展开 ' + reports.length + ' 篇研报') + '</button>' +
      '</div>';
  }

  /** HK cards carry an analyst-consensus strip because the public report feed has no structured rows. */
  function consensusBlock(data, isHK) {
    if (!isHK) return '';
    const consensus = data && data.consensus;
    if (!consensus || !consensus.available) {
      return '<div class="report-consensus is-missing"><span>分析师一致预期暂不可用</span></div>';
    }
    const target = value => value == null ? '—' : U.fmtPrice(value);
    const range = consensus.targetLow != null && consensus.targetHigh != null
      ? target(consensus.targetLow) + '–' + target(consensus.targetHigh)
      : '—';
    const ratingClass = ratingGroup(consensus.rating);
    return '<div class="report-consensus">' +
      '<div><span>分析师</span><b>' + (consensus.analysts == null ? '—' : consensus.analysts) + ' 位</b></div>' +
      '<div><span>一致评级</span><b class="rating-text is-' + ratingClass + '">' + U.escapeHtml(consensus.rating || '—') + '</b></div>' +
      '<div><span>平均目标价</span><b>' + (consensus.targetAvg == null ? '—' : 'HK$' + U.fmtPrice(consensus.targetAvg)) + '</b></div>' +
      '<div><span>目标区间</span><b>' + range + '</b></div>' +
      '</div>';
  }

  IW.views.reports = { mount, unmount };
})();
