/* 价值筛选 · A 股 / 港股 · 自定义规则 · 巴菲特 / 格雷厄姆 / 龟龟投资法 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;

  const PRESETS = {
    guigui: { market: 'ALL', peMax: 15, pbMax: 1.5, divMin: 4, roeMin: 10, debtMax: 60, capMin: 50, capMax: 0, cash: true, clean: true, limit: 60, sort: 'score', industryScope: 'all', hkConnect: 'all' },
    buffett: { market: 'ALL', peMax: 20, pbMax: 3, divMin: 0, roeMin: 15, debtMax: 50, capMin: 100, capMax: 0, cash: true, clean: true, limit: 60, sort: 'score', industryScope: 'all', hkConnect: 'all' },
    graham: { market: 'ALL', peMax: 15, pbMax: 1.5, divMin: 2, roeMin: 8, debtMax: 50, capMin: 30, capMax: 0, cash: false, clean: true, limit: 60, sort: 'score', industryScope: 'all', hkConnect: 'all' },
    cigar: { market: 'HK', peMax: 15, pbMax: 0.6, divMin: 5, roeMin: 0, debtMax: 80, capMin: 10, capMax: 100, cash: true, clean: true, limit: 40, sort: 'score', industryScope: 'all', hkConnect: 'all' },
    custom: null,
  };
  const PRESET_LABELS = { guigui: '龟龟投资法', buffett: '巴菲特', graham: '格雷厄姆', cigar: '烟蒂股', custom: '自定义' };
  let S = null;

  function mount(root) {
    const saved = U.storage.get('screener.v1', null);
    const initial = Object.assign({ preset: 'guigui' }, PRESETS.guigui, saved || {});
    if (!PRESETS[initial.preset]) initial.preset = 'guigui';
    S = { root, preset: initial.preset, values: initial, rows: [], meta: null, loading: false, ac: new AbortController() };
    root.innerHTML = shell();
    bind();
    paintPreset(S.preset, false);
    fillForm(S.values);
    renderIdle();
  }

  function unmount() {
    if (!S) return;
    if (S.ac) S.ac.abort();
    S = null;
  }

  function shell() {
    return '' +
      '<div class="view-sticky">' +
      '<div class="view-head">' +
        '<div><div class="view-title">价值筛选</div><div class="view-sub">A 股 / 港股 · 自定义规则 · 巴菲特 / 格雷厄姆 / 龟龟投资法</div></div>' +
        '<div class="view-head-actions">' +
          '<button class="btn btn-sm" data-action="help">' + U.icon('filter', 'icon-sm') + '龟龟框架</button>' +
        '</div>' +
      '</div>' +
      '<div class="screen-presets" id="sc-presets">' +
        '<span class="sc-presets-label">规则模板</span>' +
        Object.keys(PRESET_LABELS).map(key => '<button type="button" class="sc-preset" data-preset="' + key + '">' + PRESET_LABELS[key] + '</button>').join('') +
      '</div>' +
      '</div>' +
      '<div class="card screen-rule-card">' +
        '<div class="screen-grid">' +
          fieldSelect('sc-market', '市场', [['A', 'A 股'], ['HK', '港股'], ['ALL', 'A 股 + 港股']]) +
          fieldSelect('sc-industry-scope', '行业范围', [['all', '全部行业'], ['noncycle', '非周期行业（排除周期）']]) +
          fieldSelect('sc-hk-scope', '港股范围', [['all', '全部港股'], ['connect', '仅港股通']]) +
          fieldInput('sc-pe', 'PE 上限', '倍', 'number') +
          fieldInput('sc-pb', 'PB 上限', '倍', 'number') +
          fieldInput('sc-div', '股息率下限', '%', 'number') +
          fieldInput('sc-roe', 'ROE 下限', '%', 'number') +
          fieldInput('sc-debt', '资产负债率上限', '%', 'number') +
          fieldInput('sc-cap-min', '市值下限', '亿', 'number') +
          fieldInput('sc-cap-max', '市值上限', '亿（0 不限）', 'number') +
          fieldSelect('sc-limit', '结果数量', [['30', '30 只'], ['60', '60 只'], ['100', '100 只'], ['200', '200 只']]) +
          fieldSelect('sc-sort', '排序', [['score', '综合评分'], ['div', '股息率'], ['roe', 'ROE'], ['pe', 'PE（低到高）'], ['cap', '市值']]) +
        '</div>' +
        '<div class="screen-foot">' +
          '<label class="sc-check"><input type="checkbox" id="sc-cash"><span>要求经营现金流为正</span></label>' +
          '<label class="sc-check"><input type="checkbox" id="sc-clean"><span>排除利润异常（增速 &gt;300% / 净利率 &gt;80% / PE &lt;3）</span></label>' +
          '<span class="spacer"></span>' +
          '<button class="btn btn-sm" data-action="reset">重置</button>' +
          '<button class="btn btn-sm btn-primary" data-action="run">' + U.icon('search', 'icon-sm') + '开始筛选</button>' +
        '</div>' +
        '<div class="screen-guigui-note" id="sc-note"></div>' +
        '<div class="screen-factors" id="sc-factors"></div>' +
      '</div>' +
      '<div class="card screen-result-card">' +
        '<div class="card-head"><div class="card-title">筛选结果</div><div class="card-sub" id="sc-result-sub">尚未筛选</div></div>' +
        '<div id="sc-results"></div>' +
      '</div>';
  }

  function fieldInput(id, label, suffix) {
    return '<label class="sc-field"><span>' + label + '</span><div class="sc-input-wrap"><input class="input" id="' + id + '" type="number" step="0.1" min="0"><em>' + suffix + '</em></div></label>';
  }
  function fieldSelect(id, label, options) {
    return '<label class="sc-field"><span>' + label + '</span><select class="input" id="' + id + '">' +
      options.map(o => '<option value="' + o[0] + '">' + o[1] + '</option>').join('') + '</select></label>';
  }

  function bind() {
    S.root.addEventListener('click', e => {
      const preset = e.target.closest('[data-preset]');
      if (preset) {
        const key = preset.getAttribute('data-preset');
        paintPreset(key, true);
        return;
      }
      const action = e.target.closest('[data-action]');
      if (!action) {
        const row = e.target.closest('[data-secid]');
        if (row) return IW.drawer.open(row.getAttribute('data-secid'));
        return;
      }
      const name = action.getAttribute('data-action');
      if (name === 'run') run();
      else if (name === 'reset') reset();
      else if (name === 'help') showHelp();
      else if (name === 'retry') run();
      else if (name === 'add') {
        e.stopPropagation();
        addToWatch(action.getAttribute('data-add'));
      }
    }, { signal: S.ac.signal });
  }

  function paintPreset(key, fill) {
    if (!S) return;
    S.preset = key;
    U.$$('[data-preset]', S.root).forEach(btn => btn.classList.toggle('is-active', btn.getAttribute('data-preset') === key));
    if (fill) {
      if (key === 'custom') {
        // Keep the current inputs; custom means the user edits freely.
      } else {
        fillForm(PRESETS[key]);
      }
    }
    const note = U.$('#sc-note', S.root);
    if (note) {
      if (key === 'guigui') {
        note.innerHTML = '<b>龟龟口径：</b>四因子按「商业模式 → 穿透回报率 → 可支配现金结余 → 仓位」流水线；股息率目标 A 股 ≥3%、港股 ≥4%。这里用股息率近似穿透回报，用经营现金流代理可支配现金；商业模式与烟蒂资产垫仍需人工复核。';
      } else if (key === 'cigar') {
        note.innerHTML = '<b>烟蒂股口径：</b>仅适用于港股，优先 PB ≤0.6、股息率 ≥5%、小市值且经营现金流为正；股息率异常高（如 >15%）可能包含特别股息，需查公告确认是否可持续。净现金与 T0/T1/T2 资产垫需要资产负债表，自动筛选只能做候选池，不能替代清算价值核算。';
      } else if (key === 'buffett') {
        note.innerHTML = '<b>巴菲特口径：</b>高 ROE、低负债、持续现金流、合理价格；不追求烟蒂式清仓价值。';
      } else if (key === 'graham') {
        note.innerHTML = '<b>格雷厄姆口径：</b>低 PE、低 PB、PE×PB 约束、盈利稳定与安全边际；不要求高成长。';
      } else {
        note.innerHTML = '<b>自定义：</b>所有阈值由你决定；港股会在预筛后对前 40 只做 F10 财报深度校验。';
      }
    }
    renderFactors(key);
    if (fill && key !== 'custom') save();
  }

  function renderFactors(key) {
    const box = S && U.$('#sc-factors', S.root);
    if (!box) return;
    if (key === 'guigui') {
      box.innerHTML =
        '<div class="screen-factor"><b>① 商业模式</b><span>看得懂 / 低资本开支 / 收现金 / 有壁垒</span><em>人工确认</em></div>' +
        '<div class="screen-factor"><b>② 穿透回报率</b><span>股息率近似：A ≥3% · 港股 ≥4%，理想 5%</span><em>规则筛选</em></div>' +
        '<div class="screen-factor"><b>③ 可支配现金</b><span>经营现金流为正；资本开支需读财报扣减</span><em>代理指标</em></div>' +
        '<div class="screen-factor"><b>④ 仓位</b><span>顶级生意 20–30%；有缺陷 5–10%；同行业 ≤40%</span><em>人工仓位</em></div>';
    } else if (key === 'cigar') {
      box.innerHTML =
        '<div class="screen-factor"><b>资产垫</b><span>现金 − 负债 &gt; 市值（T0/T1/T2）</span><em>需资产负债表</em></div>' +
        '<div class="screen-factor"><b>现金流</b><span>经营现金流不能为负，且达到对应等级门槛</span><em>已纳入</em></div>' +
        '<div class="screen-factor"><b>可分现金</b><span>持续分红或资产处置，否则与股东无关</span><em>人工复核</em></div>' +
        '<div class="screen-factor"><b>仓位/退出</b><span>单票 10–15%；家底亏完、停派息、事件兑现在退出</span><em>人工执行</em></div>';
    } else if (key === 'buffett') {
      box.innerHTML =
        '<div class="screen-factor"><b>质量</b><span>长期 ROE ≥15%、毛利率稳定、净利率健康</span><em>规则</em></div>' +
        '<div class="screen-factor"><b>现金</b><span>经营现金流为正，负债率 ≤50%</span><em>规则</em></div>' +
        '<div class="screen-factor"><b>成长</b><span>营收与利润保持增长，不依赖一次性收益</span><em>规则</em></div>' +
        '<div class="screen-factor"><b>价格</b><span>PE 不高于 20 倍，保留估值纪律</span><em>规则</em></div>';
    } else if (key === 'graham') {
      box.innerHTML =
        '<div class="screen-factor"><b>低估值</b><span>PE ≤15、PB ≤1.5、PE×PB ≤22.5</span><em>规则</em></div>' +
        '<div class="screen-factor"><b>偿债</b><span>流动比率与负债率处于安全区</span><em>规则</em></div>' +
        '<div class="screen-factor"><b>稳定</b><span>近年盈利持续为正，强周期行业需额外谨慎</span><em>规则</em></div>' +
        '<div class="screen-factor"><b>安全边际</b><span>价格低于格雷厄姆数，保留缓冲</span><em>规则</em></div>';
    } else {
      box.innerHTML = '';
    }
  }

  function fillForm(values) {
    if (!S || !values) return;
    const set = (id, value) => { const el = U.$('#' + id, S.root); if (el) el.value = value; };
    set('sc-market', values.market || 'ALL');
    set('sc-industry-scope', values.industryScope || 'all');
    set('sc-hk-scope', (values.hkConnect === 'connect' || values.hkConnect === '1' || values.hkConnect === true) ? 'connect' : 'all');
    set('sc-pe', values.peMax == null ? 15 : values.peMax);
    set('sc-pb', values.pbMax == null ? 1.5 : values.pbMax);
    set('sc-div', values.divMin == null ? 4 : values.divMin);
    set('sc-roe', values.roeMin == null ? 10 : values.roeMin);
    set('sc-debt', values.debtMax == null ? 60 : values.debtMax);
    set('sc-cap-min', values.capMin == null ? 50 : values.capMin);
    set('sc-cap-max', values.capMax == null ? 0 : values.capMax);
    set('sc-limit', String(values.limit || 60));
    set('sc-sort', values.sort || 'score');
    const cash = U.$('#sc-cash', S.root);
    if (cash) cash.checked = values.cash !== false;
    const clean = U.$('#sc-clean', S.root);
    if (clean) clean.checked = values.clean !== false;
  }

  function readForm() {
    const num = id => { const el = U.$('#' + id, S.root); return el ? Number(el.value) : 0; };
    const value = id => { const el = U.$('#' + id, S.root); return el ? el.value : ''; };
    return {
      preset: S.preset,
      market: value('sc-market') || 'ALL',
      industryScope: value('sc-industry-scope') || 'all',
      hkConnect: value('sc-hk-scope') === 'connect' ? '1' : '0',
      peMax: num('sc-pe'),
      pbMax: num('sc-pb'),
      divMin: num('sc-div'),
      roeMin: num('sc-roe'),
      debtMax: num('sc-debt'),
      capMin: num('sc-cap-min'),
      capMax: num('sc-cap-max') || 0,
      cash: U.$('#sc-cash', S.root).checked ? '1' : '0',
      clean: U.$('#sc-clean', S.root).checked,
      limit: Number(value('sc-limit')) || 60,
      sort: value('sc-sort') || 'score'
    };
  }

  function save() {
    if (!S) return;
    const values = readForm();
    S.values = values;
    U.storage.set('screener.v1', Object.assign({ preset: S.preset }, values));
  }

  function run() {
    if (!S || S.loading) return;
    const rules = readForm();
    if (rules.market === 'HK' && rules.industryScope === 'noncycle') {
      IW.ui.toast({ title: '非周期行业排除仅支持 A 股', desc: '港股行业分类尚未接入，可改用「全部行业」并配合港股通范围', type: 'alert', duration: 2800 });
      return;
    }
    S.values = rules;
    save();
    S.loading = true;
    S.rows = [];
    const results = U.$('#sc-results', S.root);
    const sub = U.$('#sc-result-sub', S.root);
    if (sub) sub.textContent = '正在筛选…';
    if (results) {
      results.innerHTML = '<div class="screen-loading"><div class="spinner"></div><b>正在筛选</b><span>' +
        (rules.market === 'HK' || rules.market === 'ALL' ? '港股需要先拉取全市场报价，再对候选读取 F10 财报，约 10–30 秒' : '正在读取东财选股器与财务指标') +
        '</span></div>';
    }
    API.screen(rules).then(data => {
      if (!S) return;
      S.loading = false;
      S.rows = data.rows || [];
      S.meta = data.meta || null;
      renderResults();
    }).catch(err => {
      if (!S) return;
      S.loading = false;
      const msg = err && err.message ? err.message : '筛选接口不可用';
      if (sub) sub.textContent = '筛选失败';
      if (results) results.innerHTML = U.errorState('筛选失败：' + msg, 'retry');
    });
  }

  function reset() {
    if (!S) return;
    paintPreset('guigui', true);
    S.rows = [];
    S.meta = null;
    renderIdle();
  }

  function renderIdle() {
    const results = S && U.$('#sc-results', S.root);
    const sub = S && U.$('#sc-result-sub', S.root);
    if (sub) sub.textContent = '尚未筛选';
    if (results) {
      results.innerHTML = '<div class="screen-empty">' + U.icon('filter') +
        '<b>选择模板或自定义条件，然后开始筛选</b>' +
        '<span>覆盖沪深 A 股与港股主板；港股会在报价预筛后做 F10 财报校验。结果可一键加入自选或打开个股详情。</span>' +
        '</div>';
    }
  }

  function isAnomaly(row) {
    return (row.profitGrowth != null && row.profitGrowth > 300) ||
      (row.netMargin != null && row.netMargin > 80) ||
      (row.pe != null && row.pe > 0 && row.pe < 3);
  }

  function rowScore(row) {
    const parts = [];
    if (row.pe != null && row.pe > 0) {
      parts.push({ v: row.pe <= 10 ? 100 : row.pe <= 15 ? 85 : row.pe <= 20 ? 65 : row.pe <= 30 ? 40 : 15, w: 20 });
    }
    if (row.pb != null && row.pb > 0) {
      parts.push({ v: row.pb <= 1 ? 100 : row.pb <= 1.5 ? 85 : row.pb <= 2 ? 60 : row.pb <= 3 ? 35 : 15, w: 20 });
    }
    if (row.dividendYield != null) {
      parts.push({ v: row.dividendYield >= 7 ? 100 : row.dividendYield >= 5 ? 90 : row.dividendYield >= 4 ? 75 : row.dividendYield >= 3 ? 60 : 25, w: 20 });
    }
    if (row.roe != null) {
      parts.push({ v: row.roe >= 20 ? 100 : row.roe >= 15 ? 85 : row.roe >= 10 ? 65 : row.roe >= 8 ? 45 : 20, w: 20 });
    }
    if (row.debtRatio != null) {
      parts.push({ v: row.debtRatio <= 30 ? 100 : row.debtRatio <= 50 ? 80 : row.debtRatio <= 65 ? 55 : 20, w: 10 });
    }
    if (row.ocfPerShare != null) {
      parts.push({ v: row.ocfPerShare > 0 ? 100 : 0, w: 10 });
    }
    if (!parts.length) return null;
    const total = parts.reduce((sum, p) => sum + p.w, 0);
    const raw = Math.round(parts.reduce((sum, p) => sum + p.v * p.w, 0) / total);
    return isAnomaly(row) ? Math.max(0, raw - 30) : raw;
  }

  function renderResults() {
    if (!S) return;
    const results = U.$('#sc-results', S.root);
    const sub = U.$('#sc-result-sub', S.root);
    if (!results) return;
    let rows = S.rows.slice();
    const rules = S.values || {};
    if (rules.market !== 'HK') rows = rows.filter(row => !/ST/u.test(row.name || ''));
    const removedAnomaly = rules.clean ? rows.filter(isAnomaly).length : 0;
    if (rules.clean) rows = rows.filter(row => !isAnomaly(row));
    const sort = rules.sort || 'score';
    rows.sort((a, b) => {
      if (sort === 'div') return (b.dividendYield || 0) - (a.dividendYield || 0);
      if (sort === 'roe') return (b.roe || 0) - (a.roe || 0);
      if (sort === 'pe') return (a.pe || 1e9) - (b.pe || 1e9);
      if (sort === 'cap') return (b.marketCap || 0) - (a.marketCap || 0);
      return (rowScore(b) || 0) - (rowScore(a) || 0);
    });
    rows = rows.slice(0, rules.limit || 60);
    S.rows = rows;
    const aCount = rows.filter(r => r.market === 'A').length;
    const hkCount = rows.filter(r => r.market === 'HK').length;
    const meta = S.meta || {};
    if (sub) sub.textContent = rows.length + ' 只 · A ' + aCount + ' / 港股 ' + hkCount + (meta.hkDeep ? ' · 港股财报校验 ' + meta.hkDeep : '');
    if (!rows.length) {
      results.innerHTML = '<div class="screen-empty">' + U.icon('search') +
        '<b>没有符合条件的标的</b><span>可以放宽 PE / PB / 股息率或市值条件，或切换市场后重试。</span></div>';
      return;
    }
    const notes = (meta.notes || []).slice();
    if (removedAnomaly) notes.push('已排除一次性利润异常 ' + removedAnomaly + ' 只');
    results.innerHTML =
      '<div class="screen-summary">' +
        '<div><b>' + rows.length + '</b><span>命中</span></div>' +
        '<div><b>' + aCount + '</b><span>A 股</span></div>' +
        '<div><b>' + hkCount + '</b><span>港股</span></div>' +
        '<div><b>' + (meta.hkUniverse || 0) + '</b><span>港股报价样本</span></div>' +
        '<div class="screen-summary-note">' + notes.map(U.escapeHtml).join(' · ') + '</div>' +
      '</div>' +
      '<div class="screen-table-wrap"><table class="data screen-table"><thead><tr>' +
        '<th>名称 / 代码</th><th>市场</th><th>行业</th><th>现价</th><th>PE</th><th>PB</th><th>股息率</th><th>ROE</th><th>负债率</th><th>市值</th><th>现金流</th><th>评分</th><th>标签</th><th></th>' +
      '</tr></thead><tbody>' + rows.map(rowHtml).join('') + '</tbody></table></div>' +
      '<div class="screen-disclaimer">规则筛选结果，仅供研究参考，不构成投资建议。港股 PB/ROE 等来自 F10 深度校验，未校验的字段显示「—」。</div>';
  }

  function rowHtml(row) {
    const d = row.market === 'HK' ? 3 : 2;
    const score = rowScore(row);
    const tags = [];
    if (row.dividendYield >= 5) tags.push('高股息');
    if (row.pe != null && row.pe > 0 && row.pe <= 10 && row.pb != null && row.pb <= 1) tags.push('低估值');
    if (row.roe != null && row.roe >= 15) tags.push('高质量');
    if (row.market === 'HK' && row.pb != null && row.pb <= 0.6 && row.dividendYield >= 5) tags.push('烟蒂候选');
    if (row.dividendYield != null && row.dividendYield > 15) tags.push('特别股息?');
    if (isAnomaly(row)) tags.push('利润异常');
    const inWatch = store.findItem(row.secid);
    return '<tr class="sc-row" data-secid="' + row.secid + '">' +
      '<td><div class="sc-name">' + U.escapeHtml(row.name || row.code) + '</div><div class="sc-code">' + row.code + (row.market === 'HK' ? '.HK' : (row.secid.startsWith('1.') ? '.SH' : '.SZ')) + '</div></td>' +
      '<td><span class="tag ' + (row.market === 'HK' ? 'tag-blue' : 'tag-outline') + '">' + (row.market === 'HK' ? '港股' : 'A 股') + '</span></td>' +
      '<td class="sc-industry">' + (row.industry ? U.escapeHtml(row.industry) : '—') + '</td>' +
      '<td class="num"><b class="' + U.dirOf(row.pct) + '">' + U.fmtPrice(row.price, d) + '</b><div class="sc-pct ' + U.dirOf(row.pct) + '">' + U.fmtPct(row.pct) + '</div></td>' +
      '<td class="num">' + numText(row.pe, 1) + '</td>' +
      '<td class="num">' + numText(row.pb, 2) + '</td>' +
      '<td class="num">' + (row.dividendYield == null ? '—' : row.dividendYield.toFixed(1) + '%') + '</td>' +
      '<td class="num">' + (row.roe == null ? '—' : row.roe.toFixed(1) + '%') + '</td>' +
      '<td class="num">' + (row.debtRatio == null ? '—' : row.debtRatio.toFixed(1) + '%') + '</td>' +
      '<td class="num">' + (row.marketCap == null ? '—' : U.fmtAmount(row.marketCap)) + '</td>' +
      '<td class="num">' + (row.ocfPerShare == null ? '—' : (row.ocfPerShare > 0 ? '<span class="up">正</span>' : '<span class="down">负</span>')) + '</td>' +
      '<td><span class="sc-score ' + (score == null ? 'is-na' : score >= 75 ? 'is-good' : score >= 55 ? 'is-mid' : 'is-low') + '">' + (score == null ? '—' : score) + '</span></td>' +
      '<td class="sc-tags">' + tags.map(t => '<span class="tag tag-outline">' + t + '</span>').join('') + '</td>' +
      '<td>' + (inWatch ? '<span class="sc-in-watch">已自选</span>' : '<button class="icon-btn sc-add" data-action="add" data-add="' + row.secid + '" title="加入自选">' + U.icon('plus', 'icon-sm') + '</button>') + '</td>' +
    '</tr>';
  }

  function numText(value, digits) {
    return value == null ? '—' : Number(value).toFixed(digits);
  }

  function addToWatch(secid) {
    const row = (S && S.rows.find(item => item.secid === secid)) || null;
    if (!row) return;
    const result = store.addStock({ secid: row.secid, code: row.code, name: row.name, market: row.market === 'HK' ? 116 : row.secid.startsWith('1.') ? 1 : 0 }, 'core');
    if (result && result.ok) {
      IW.ui.toast({ title: '已加入自选', desc: row.name + ' · ' + result.group, type: 'success', duration: 2200 });
      if (IW.app) IW.app.refreshWatch(true);
      renderResults();
    } else {
      IW.ui.toast({ title: '已在自选中', desc: row.name, type: 'alert', duration: 2000 });
    }
  }

  function showHelp() {
    if (!IW.ui || !IW.ui.modal) return;
    IW.ui.modal({
      title: '龟龟投资法 · 筛选口径',
      icon: 'filter',
      width: 720,
      body: '' +
        '<div class="guigui-help">' +
          '<p><b>选股四因子是一条有顺序的流水线，不是并列打分：</b></p>' +
          '<ol>' +
            '<li><b>商业模式</b>：看得懂、资本开支低、收现金、竞争格局好、有定价权、弱周期；「看不懂」一票否决。</li>' +
            '<li><b>穿透回报率</b>：悲观净利润 × 公告承诺的最低分红比例 ÷ 市值。自动筛选用「股息率」近似，实际应查公告分红下限。</li>' +
            '<li><b>可支配现金结余</b>：经营现金流 − 资本开支 − 利息 − 租金等。自动筛选用「每股经营现金流 / 经营现金流为正」代理，未扣除资本开支。</li>' +
            '<li><b>仓位</b>：顶级生意单票 20~30%，有明显缺陷 5~10%，政策风险 ≤5%；同行业最多 2 只、合计不超过 30~40%。</li>' +
          '</ol>' +
          '<p><b>目标线：</b>A 股股息率不低于 3%，港股不低于 4%；理想 5%。</p>' +
          '<p><b>烟蒂股（仅港股）：</b>资产垫（现金 − 负债 / 有息负债 / 流动资产 − 总负债）高于市值、现金流不能为负、现金必须可分（持续分红或资产处置）。本模块用 PB、股息率、市值和经营现金流筛候选，T0/T1/T2 净现金资产垫需读资产负债表人工复核。</p>' +
          '<p class="guigui-warning">自动筛选只能覆盖可量化的代理指标，不能识别周期行业、特别股息、一次性收益和资产垫真实性；不能替代商业模式判断、财报附注阅读和仓位管理。结果不构成投资建议。</p>' +
        '</div>',
      footer: [{ label: '知道了', primary: true, onClick: close => close() }]
    });
  }

  IW.views.screener = { mount, unmount };
})();
