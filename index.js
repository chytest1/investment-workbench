/**
 * Host half of the investment workbench bundle.
 *
 * The browser panel cannot call Eastmoney directly (CORS and page CSP), so this
 * module exposes one authenticated Host route and proxies the fixed public
 * endpoints the panel needs. Results are cached briefly in the Host, which also
 * keeps several open windows from multiplying upstream requests.
 */

const DATA_PATH = '/api/investment-workbench/data'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
const REFERER = 'https://quote.eastmoney.com/'
const TIMEOUT_MS = 9_000
const SUGGEST_TOKEN = 'D43BF722C8E33BDC906FB84D85E326E8'

const TTL = {
  quote: 2_000,
  trends: 30_000,
  kline: 60_000,
  sectors: 60_000,
  zt: 60_000,
  dt: 60_000,
  north: 60_000,
  news: 5 * 60_000,
  suggest: 30_000,
  fundamentals: 10 * 60_000,
  screen: 5 * 60_000,
  reports: 10 * 60_000,
  announcements: 10 * 60_000,
}

const cache = new Map()
const pending = new Map()

export function apply(ctx) {
  ctx.inject(['connection'], (scope) => {
    scope.effect(() => scope.connection.fetch.register({
      path: DATA_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: request => respond(request),
    }), 'investment-workbench: data route')
  })
}

async function respond(request) {
  const url = new URL(request.url)
  const kind = url.searchParams.get('kind') || ''
  const params = {}
  for (const key of ['secids', 'secid', 'klt', 'lmt', 'date', 'name', 'q', 'refresh', 'market', 'preset', 'peMax', 'pbMax', 'divMin', 'roeMin', 'debtMax', 'capMin', 'capMax', 'cash', 'limit', 'sort', 'industryScope', 'hkConnect', 'days', 'pageSize']) {
    const value = url.searchParams.get(key)
    if (value !== null) params[key] = value
  }
  try {
    const data = await read(kind, params)
    return json({ ok: true, data })
  } catch (error) {
    return json({ ok: false, error: error instanceof Error ? error.message : String(error) }, 502)
  }
}

async function read(kind, params) {
  if (!(kind in TTL)) throw new Error('unknown data kind')
  const force = params.refresh === '1'
  const clean = Object.assign({}, params)
  delete clean.refresh
  const key = kind + '\u0000' + JSON.stringify(clean)
  if (force) cache.delete(key)
  const hit = cache.get(key)
  if (hit !== undefined && Date.now() - hit.at < TTL[kind]) return hit.value
  if (pending.has(key)) return pending.get(key)
  const job = fetchPayload(kind, clean).then(value => {
    cache.set(key, { at: Date.now(), value })
    trimCache()
    return value
  }).finally(() => pending.delete(key))
  pending.set(key, job)
  return job
}

async function fetchPayload(kind, params) {
  if (kind === 'fundamentals') return fetchFundamentals(params)
  if (kind === 'screen') return fetchScreen(params)
  if (kind === 'reports') return fetchReports(params)
  if (kind === 'announcements') return fetchAnnouncements(params)
  const target = targetUrl(kind, params)
  // The news search endpoint only answers on the JSONP path, so it must be
  // unwrapped before JSON.parse; response.json() would always throw.
  if (kind === 'news') return fetchJsonp(target, 'https://so.eastmoney.com/')
  try {
    return await fetchJson(target)
  } catch (error) {
    if (kind === 'quote') return fetchTencentQuotes(params, error)
    if (kind === 'kline') return fetchTencentKline(params, error)
    if (kind === 'trends') return fetchTencentTrends(params, error)
    throw error
  }
}

async function fetchJson(target) {
  const response = await fetch(target, {
    headers: {
      accept: 'application/json, text/plain, */*',
      'user-agent': UA,
      referer: REFERER,
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`endpoint answered HTTP ${response.status}`)
  return response.json()
}

/** Strip a `cb({...})` wrapper, then parse. Some endpoints also answer plain JSON. */
function stripJsonp(text) {
  const body = String(text || '').trim()
  if (body.startsWith('{') || body.startsWith('[')) return body
  const open = body.indexOf('(')
  const close = body.lastIndexOf(')')
  if (open < 0 || close <= open) throw new Error('unexpected JSONP payload')
  return body.slice(open + 1, close)
}

async function fetchJsonp(target, referer) {
  const response = await fetch(target, {
    headers: {
      accept: '*/*',
      'user-agent': UA,
      referer: referer || REFERER,
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`endpoint answered HTTP ${response.status}`)
  return JSON.parse(stripJsonp(await response.text()))
}

async function fetchTencentQuotes(params, originalError) {
  const secids = String(params.secids || '').split(',').filter(Boolean)
  if (secids.length === 0) throw originalError
  const symbols = secids.map(tencentSymbol)
  const url = new URL('https://qt.gtimg.cn/q=' + symbols.join(','))
  let text
  try {
    const response = await fetch(url, {
      headers: { 'user-agent': UA, referer: REFERER },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) throw new Error(`Tencent quote answered HTTP ${response.status}`)
    const bytes = await response.arrayBuffer()
    text = new TextDecoder('gbk').decode(bytes)
  } catch (error) {
    throw originalError instanceof Error ? originalError : error
  }
  const bySymbol = {}
  for (const line of text.split(';')) {
    const match = /v_([A-Za-z0-9]+)="([^"]*)"/u.exec(line)
    if (match !== null) bySymbol[match[1]] = match[2]
  }
  const diff = []
  secids.forEach((secid, index) => {
    const symbol = symbols[index]
    const raw = bySymbol[symbol]
    if (!raw) return
    const f = raw.split('~')
    const price = Number(f[3])
    if (!Number.isFinite(price)) return
    const market = secid.startsWith('116.') ? 116 : (secid.startsWith('1.') ? 1 : (secid.startsWith('0.') ? 0 : (secid === '100.HSI' ? 100 : 124)))
    const rawAmount = Number(f[37])
    // Tencent reports A-share and HK-index turnover in 10k units, but HK stock
    // turnover in yuan. Mixing them up inflates a HK stock by 10,000x.
    const amount = Number.isFinite(rawAmount) ? rawAmount * (market === 116 ? 1 : 10_000) : null
    const turnover = Number(f[38])
    diff.push({
      f2: price,
      f3: Number(f[32]),
      f4: Number(f[31]),
      f5: Number(f[6]),
      f6: amount,
      f8: market === 116 && turnover === 0 ? null : turnover,
      f9: Number(f[39]),
      f10: null,
      f12: secid.split('.')[1],
      f13: market,
      f14: f[1],
      f15: Number(f[33]),
      f16: Number(f[34]),
      f17: Number(f[5]),
      f18: Number(f[4]),
      f20: null,
      f127: '',
      f167: null,
    })
  })
  if (diff.length === 0) throw originalError instanceof Error ? originalError : new Error('Tencent quote returned no rows')
  return { rc: 0, data: { diff } }
}

/**
 * Financial indicators from Eastmoney's F10 datasets.
 * A-shares use RPT_F10_FINANCE_MAINFINADATA; HK uses RPT_HKF10_FN_GMAININDICATOR.
 * Values are normalized to a common shape so the value engine is market-agnostic.
 */
async function fetchFundamentals(params) {
  const secid = String(params.secid || '')
  const [market, code] = secid.split('.')
  if (!code) throw new Error('missing secid')
  const isHK = market === '116'
  const url = new URL('https://datacenter.eastmoney.com/securities/api/data/v1/get')
  url.searchParams.set('reportName', isHK ? 'RPT_HKF10_FN_GMAININDICATOR' : 'RPT_F10_FINANCE_MAINFINADATA')
  url.searchParams.set('columns', 'ALL')
  url.searchParams.set('filter', isHK ? `(SECURITY_CODE="${code}")` : `(SECUCODE="${code}.${market === '1' ? 'SH' : 'SZ'}")`)
  url.searchParams.set('pageNumber', '1')
  url.searchParams.set('pageSize', '40')
  url.searchParams.set('sortTypes', '-1')
  url.searchParams.set('sortColumns', 'REPORT_DATE')
  url.searchParams.set('source', 'F10')
  url.searchParams.set('client', 'PC')
  const payload = await fetchJson(url)
  const rows = payload && payload.result && payload.result.data
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('financial data unavailable')
  const num = value => {
    if (value === null || value === undefined || value === '' || value === '-') return null
    const n = Number(value)
    return Number.isFinite(n) ? n : null
  }
  const read = (row) => {
    // Eastmoney's A-share JYXJLYYSR is a decimal ratio (0.64 = 64%), while the
    // HK OCF_SALES field is already a percentage. Normalize both to percent.
    const aOcfRatio = num(row.JYXJLYYSR)
    return {
      date: String(row.REPORT_DATE || row.STD_REPORT_DATE || '').slice(0, 10),
      reportType: isHK ? String(row.DATE_TYPE || '') : String(row.REPORT_TYPE || ''),
      revenue: num(isHK ? row.OPERATE_INCOME : row.TOTALOPERATEREVE),
      netProfit: num(isHK ? row.HOLDER_PROFIT : row.PARENTNETPROFIT),
      roe: num(isHK ? row.ROE : row.ROEJQ),
      grossMargin: num(isHK ? row.GROSS_PROFIT_RATIO : row.XSMLL),
      netMargin: num(isHK ? row.NET_PROFIT_RATIO : row.XSJLL),
      debtRatio: num(isHK ? row.DEBT_ASSET_RATIO : row.ZCFZL),
      currentRatio: num(isHK ? row.CURRENT_RATIO : row.LD),
      quickRatio: num(isHK ? row.SPEED_RATIO : row.SD),
      eps: num(isHK ? row.BASIC_EPS : row.EPSJB),
      bps: num(row.BPS),
      ocfPerShare: num(isHK ? row.PER_NETCASH_OPERATE : row.MGJYXJJE),
      ocfToRevenue: isHK ? num(row.OCF_SALES) : (aOcfRatio == null ? null : aOcfRatio * 100),
      revenueYoY: num(isHK ? row.OPERATE_INCOME_YOY : row.TOTALOPERATEREVETZ),
      profitYoY: num(isHK ? row.HOLDER_PROFIT_YOY : row.PARENTNETPROFITTZ),
      dividendPerShare: num(isHK ? row.DPS_HKD : null),
      dividendRatio: num(isHK ? row.DIVI_RATIO : null),
    }
  }
  const periods = rows.map(read).filter(item => item.date)
  const annual = []
  const seenYears = new Set()
  for (const item of periods) {
    const isAnnual = item.reportType.includes('年报') || item.date.endsWith('12-31')
    if (!isAnnual) continue
    const year = item.date.slice(0, 4)
    if (seenYears.has(year)) continue
    seenYears.add(year)
    annual.push(item)
    if (annual.length >= 5) break
  }
  const latest = periods[0]
  // The F10 main-indicator dataset has no dividend-yield column for A-shares.
  // One lightweight screener row supplies the current yield for the GuiGui
  // "pass-through return" proxy; failure is non-fatal.
  if (!isHK) {
    try {
      const dividendUrl = new URL('https://data.eastmoney.com/dataapi/xuangu/list')
      dividendUrl.searchParams.set('sty', 'SECUCODE,ZXGXL')
      dividendUrl.searchParams.set('filter', `(SECURITY_CODE="${code}")`)
      dividendUrl.searchParams.set('p', '1')
      dividendUrl.searchParams.set('ps', '5')
      dividendUrl.searchParams.set('source', 'SELECT_SECURITIES')
      dividendUrl.searchParams.set('client', 'WEB')
      const dividendPayload = await fetchJson(dividendUrl)
      const dividendRow = dividendPayload && dividendPayload.result && dividendPayload.result.data && dividendPayload.result.data[0]
      const yieldValue = numberOrNull(dividendRow && dividendRow.ZXGXL)
      if (yieldValue !== null) latest.dividendYield = yieldValue
    } catch (error) {
      // Keep the rest of the financial analysis available when the extra row fails.
    }
  }
  return {
    secid,
    market: isHK ? 'HK' : 'A',
    code,
    name: rows[0].SECURITY_NAME_ABBR || '',
    currency: (rows[0].CURRENCY || '').trim() || (isHK ? 'CNY/HKD' : 'CNY'),
    source: 'eastmoney-f10',
    latest,
    annual,
    periods: periods.slice(0, 16),
    updatedAt: Date.now(),
  }
}

/**
 * Broker research reports.
 * A-shares use Eastmoney's structured report API. Hong Kong is not covered by
 * that API, so HK falls back to ET Net's 大行報告 feed, which lists real broker
 * report headlines (rating, target price, broker) linked to each HK ticker.
 */
async function fetchReports(params) {
  const [market, code] = String(params.secid || '').split('.')
  if (!code) throw new Error('missing secid')
  const days = Math.max(7, Math.min(365, Number(params.days) || 90))
  if (market === '116') return fetchHKReports(code, days, String(params.name || ''))
  return fetchAReports(code, days)
}

const HK_RATING_MAP = {
  'strong buy': '强力买入',
  buy: '买入',
  outperform: '增持',
  hold: '中性',
  underperform: '减持',
  sell: '卖出',
  'strong sell': '卖出',
  '': '',
}

function hkConsensusRating(raw) {
  const key = String(raw || '').trim().toLowerCase()
  return { key, label: HK_RATING_MAP[key] || String(raw || '') }
}

/** Analyst consensus for a HK ticker, from StockAnalysis's server-rendered forecast page. */
async function fetchHKConsensus(code) {
  // StockAnalysis slugs use four-digit HK codes: 00700 → 0700, 06862 → 6862.
  const four = String(code).slice(-4)
  const candidates = [four, String(code).replace(/^0+/u, '') || String(code)]
    .filter((value, index, list) => value && list.indexOf(value) === index)
  for (const candidate of candidates) {
    try {
      const response = await fetch(`https://stockanalysis.com/quote/hkg/${candidate}/forecast/`, {
        headers: { accept: 'text/html', 'user-agent': UA },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (!response.ok) continue
      const html = await response.text()
      const head = /According to ([\d,]+) analysts?[^.]*?consensus rating of "([^"]+)" and an average price target of \$?([\d,]+(?:\.\d+)?)/i.exec(html)
      if (!head) continue
      const range = /lowest is \$?([\d,]+(?:\.\d+)?)[^,]*?and the highest is \$?([\d,]+(?:\.\d+)?)/i.exec(html)
      const rating = hkConsensusRating(head[2])
      const toNumber = value => {
        const n = Number(String(value).replace(/,/g, ''))
        return Number.isFinite(n) ? n : null
      }
      return {
        available: true,
        analysts: toNumber(head[1]),
        rating: rating.label,
        ratingKey: rating.key,
        targetAvg: toNumber(head[3]),
        targetLow: range ? toNumber(range[1]) : null,
        targetHigh: range ? toNumber(range[2]) : null,
        currency: 'HKD',
        source: 'stockanalysis.com',
      }
    } catch (error) {
      // Try the next symbol form.
    }
  }
  return { available: false, source: 'stockanalysis.com' }
}

/* ---------------- 港股大行報告（ET Net） ---------------- */
const HK_BROKERS = [
  '高盛', '摩根士丹利', '大摩', '摩根大通', '小摩', '瑞銀', 'UBS', '花旗', '美銀', '美林',
  '滙豐', '匯豐', '中金', '中信', '招商', '法巴', '巴黎銀行', '野村', '麥格理', '里昂',
  '富瑞', '傑富瑞', '德銀', '德意志', '巴克萊', '瑞信', '大和', '交銀', '建銀', '國泰君安',
  '海通', '廣發', '華泰', '東方', '申萬', '中銀', '工銀', '星展', '渣打', '恒生', '大華',
  '華僑', '第一上海', '交銀國際', '招銀國際', '中泰', '天風', '國信', '興業', '光大', '民生',
  '浙商', '平安', '華創', '東吳', '長江', '中銀國際', '建銀國際', '工銀國際', '農銀國際',
]

function decodeHtmlText(bytes) {
  let text = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
  const broken = (text.match(/\uFFFD/g) || []).length
  if (broken > 8) {
    try {
      const big5 = new TextDecoder('big5', { fatal: false }).decode(bytes)
      if ((big5.match(/\uFFFD/g) || []).length < broken) text = big5
    } catch (error) {
      // big5 is optional in older runtimes; keep the utf-8 decode.
    }
  }
  return text
}

function stripHtml(text) {
  return String(text || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (m, d) => String.fromCharCode(Number(d)))
    .replace(/\s+/g, ' ')
    .trim()
}

function etnetDate(raw) {
  const match = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(raw || ''))
  if (!match) return ''
  return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
}

function parseEtnetArticles(html) {
  const out = []
  const blockRe = /<div class="DivArticleList[^"]*">([\s\S]*?)<\/div>/g
  let block
  while ((block = blockRe.exec(html)) !== null) {
    const inner = block[1]
    const dateMatch = /<p class="date">([^<]*)<\/p>/.exec(inner)
    const linkMatch = /<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(inner)
    if (!linkMatch) continue
    const title = stripHtml(linkMatch[2])
    if (!title || title.length < 6 || /^\d+$/u.test(title)) continue
    const href = linkMatch[1].replace(/&amp;/g, '&')
    // Pagination and "more" links are not articles.
    if (!href.includes('newsid=')) continue
    out.push({
      date: dateMatch ? etnetDate(dateMatch[1]) : '',
      title,
      url: href.startsWith('http') ? href : 'https://www.etnet.com.hk/www/tc/stocks/realtime/' + href,
    })
  }
  return out
}

function hkBroker(title) {
  for (const name of HK_BROKERS) {
    if (title.includes(name)) return name
  }
  const tag = /【([^】]{2,12})】/.exec(title)
  if (tag) return tag[1]
  return ''
}

function hkRating(title) {
  const text = String(title || '')
  if (/賣出|卖出/.test(text)) return '减持'
  if (/減持|减持|跑輸|跑输/.test(text)) return '减持'
  if (/買入|买入|強推|增持|跑贏|跑赢|優於大市|优于大市/.test(text)) return '买入'
  if (/中性|持有|同步大市|觀望|观望/.test(text)) return '中性'
  return ''
}

function hkTarget(title) {
  const matches = [...String(title || '').matchAll(/目標價[^0-9]{0,12}([0-9]+(?:\.[0-9]+)?)/g)]
  if (!matches.length) return null
  const value = Number(matches[matches.length - 1][1])
  return Number.isFinite(value) ? value : null
}

function mapHKArticle(article) {
  const target = hkTarget(article.title)
  const rating = hkRating(article.title)
  const targetText = target == null ? '' : '目标价 ' + target + ' 元'
  return {
    title: article.title,
    org: hkBroker(article.title),
    researcher: '',
    date: article.date,
    rating,
    previousRating: '',
    ratingChange: 0,
    epsThisYear: null,
    peThisYear: null,
    epsNextYear: null,
    peNextYear: null,
    targetHigh: target,
    targetLow: target,
    infoCode: '',
    url: article.url,
    kind: 'hk-broker',
    note: targetText,
  }
}

function hkNameKeys(name) {
  const raw = String(name || '').replace(/[-－]\s*[A-Za-z]+$/u, '').trim()
  if (!raw) return []
  const keys = [raw]
  if (/[\u4e00-\u9fa5]/u.test(raw)) {
    // Headlines usually shorten company names (腾讯控股 → 腾讯, 阿里巴巴 → 阿里).
    for (const size of [3, 2]) {
      if (raw.length > size) keys.push(raw.slice(0, size))
    }
  }
  return keys.filter((key, index, list) => key.length >= 2 && list.indexOf(key) === index)
}

async function fetchHKReports(code, days, name) {
  const etCode = code.replace(/^0+/u, '') || code
  const collected = []
  const seen = new Set()
  for (const page of [1, 2]) {
    const target = `https://www.etnet.com.hk/www/tc/stocks/realtime/quote_news_list.php?section=research&code=${etCode}&page=${page}`
    try {
      const response = await fetch(target, {
        headers: {
          accept: 'text/html,application/xhtml+xml',
          'accept-language': 'zh-HK,zh;q=0.9,zh-CN;q=0.8',
          'user-agent': UA,
          referer: `https://www.etnet.com.hk/www/tc/stocks/realtime/quote_news.php?code=${etCode}`,
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (!response.ok) continue
      const html = decodeHtmlText(await response.arrayBuffer())
      for (const article of parseEtnetArticles(html)) {
        if (seen.has(article.url)) continue
        seen.add(article.url)
        collected.push(article)
      }
    } catch (error) {
      // A failed page should not discard the headlines already collected.
    }
    await new Promise(resolve => setTimeout(resolve, 120))
  }
  const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)
  const nameKeys = hkNameKeys(name)
  const consensus = await fetchHKConsensus(code)
  const reports = collected
    .filter(item => !item.date || item.date >= cutoff)
    .map(article => {
      const report = mapHKArticle(article)
      report.relevant = nameKeys.length ? nameKeys.some(key => article.title.includes(key)) : null
      return report
    })
    .sort((a, b) => {
      if (a.relevant !== b.relevant) return a.relevant ? -1 : 1
      return a.date < b.date ? 1 : a.date > b.date ? -1 : 0
    })
    .slice(0, 8)
  const parts = []
  if (consensus.available) {
    parts.push('分析師一致預期來自 StockAnalysis：' + (consensus.analysts || '—') + ' 位分析師，評級「' + consensus.rating + '」')
  }
  parts.push('大行報告標題來自 ET Net，可能包含行業或大市評論')
  return {
    supported: true,
    market: 'HK',
    code,
    total: reports.length,
    days,
    beginTime: cutoff,
    source: 'etnet+stockanalysis',
    sourceLabel: 'ET Net 大行報告 + 分析師一致預期',
    consensus,
    reports,
    message: reports.length || consensus.available
      ? parts.join('；') + '。'
      : '暂时没有取到港股研报数据，请稍后重试。',
  }
}

/* ---------------- A 股研报（东方财富） ---------------- */
async function fetchAReports(code, days) {
  const end = new Date()
  const begin = new Date(end.getTime() - days * 86400000)
  const ymd = value => value.toISOString().slice(0, 10)
  const url = new URL('https://reportapi.eastmoney.com/report/list')
  url.searchParams.set('pageSize', '50')
  url.searchParams.set('beginTime', ymd(begin))
  url.searchParams.set('endTime', ymd(end))
  url.searchParams.set('pageNo', '1')
  url.searchParams.set('qType', '0')
  url.searchParams.set('code', code)
  const response = await fetch(url, {
    headers: {
      accept: 'application/json, text/plain, */*',
      'user-agent': UA,
      referer: 'https://data.eastmoney.com/report/',
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`research report endpoint answered HTTP ${response.status}`)
  const payload = await response.json()
  const rows = Array.isArray(payload && payload.data) ? payload.data : []
  const reports = rows.slice(0, 30).map(item => ({
    title: String(item.title || ''),
    org: String(item.orgSName || item.orgName || ''),
    researcher: String(item.researcher || ''),
    date: String(item.publishDate || '').slice(0, 10),
    rating: String(item.emRatingName || ''),
    previousRating: String(item.lastEmRatingName || ''),
    ratingChange: Number(item.ratingChange),
    epsThisYear: numberOrNull(item.predictThisYearEps),
    peThisYear: numberOrNull(item.predictThisYearPe),
    epsNextYear: numberOrNull(item.predictNextYearEps),
    peNextYear: numberOrNull(item.predictNextYearPe),
    targetHigh: numberOrNull(item.indvAimPriceT),
    targetLow: numberOrNull(item.indvAimPriceL),
    infoCode: String(item.infoCode || ''),
    url: item.infoCode ? 'https://data.eastmoney.com/report/info/' + item.infoCode + '.html' : '',
    kind: 'a-report',
    note: '',
  }))
  return {
    supported: true,
    market: 'A',
    code,
    total: Number(payload.hits) || reports.length,
    days,
    beginTime: ymd(begin),
    endTime: ymd(end),
    source: 'eastmoney',
    sourceLabel: '东方财富研报',
    reports,
    message: '',
  }
}

/* =========================================================
   价值筛选：A 股用东财选股器，港股用全市场报价 + F10 深度校验
   ========================================================= */
const HK_UNIVERSE_TTL = 10 * 60_000
let hkUniverseCache = { at: 0, rows: [], quoted: 0 }
let hkUniversePending = null

const SCREEN_A_FIELDS = [
  'SECUCODE', 'SECURITY_CODE', 'SECURITY_NAME_ABBR', 'NEW_PRICE', 'CHANGE_RATE',
  'PE9', 'PBNEWMRQ', 'ZXGXL', 'TOTAL_MARKET_CAP', 'ROE_WEIGHT', 'DEBT_ASSET_RATIO',
  'CURRENT_RATIO', 'SALE_GPR', 'SALE_NPR', 'TOI_YOY_RATIO', 'NETPROFIT_YOY_RATIO',
  'TOTAL_OPERATE_INCOME', 'PARENT_NETPROFIT', 'PER_NETCASH_OPERATE',
  'INDUSTRY',
].join(',')

// Eastmoney's industry labels used by the A-share screener. Names that do not
// exist are harmless to the IN filter; the list intentionally covers the main
// cyclical chains rather than every industry.
const CYCLICAL_INDUSTRIES = [
  '煤炭', '基本金属', '稀有金属', '金属非金属新材料', '金属制品',
  '化学原料', '化学制品', '化学新材料', '合成纤维及树脂', '橡胶制品',
  '石油行业', '石油石化', '化工', '钢铁', '建筑材料', '其他建材', '水泥建材',
  '建筑施工', '装修装饰', '房地产开发', '商业物业经营',
  '汽车', '汽车零部件', '航运港口', '航运', '港口', '港口航运',
  '航空机场', '航空运输', '物流', '造纸印刷', '纺织',
  '工程机械', '专用设备', '通用设备', '电力',
]

function numberOrNull(value) {
  if (value === null || value === undefined || value === '' || value === '-') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function screenLimits(params, market, preset) {
  const read = (key, fallback) => {
    const value = params[key]
    if (value === null || value === undefined || value === '') return fallback
    const n = Number(value)
    return Number.isFinite(n) ? n : fallback
  }
  const limits = {
    peMax: read('peMax', 20),
    pbMax: read('pbMax', 3),
    divMin: read('divMin', 0),
    roeMin: read('roeMin', 0),
    debtMax: read('debtMax', 100),
    capMin: read('capMin', 0),
    capMax: read('capMax', 0),
    cash: params.cash === '1' || params.cash === 'true',
    sort: params.sort || 'score',
    industryScope: params.industryScope === 'noncycle' ? 'noncycle' : 'all',
    hkConnect: params.hkConnect === '1' || params.hkConnect === 'connect',
  }
  if (preset === 'guigui') {
    limits.peMax = Math.min(limits.peMax > 0 ? limits.peMax : 15, 15)
    limits.pbMax = Math.min(limits.pbMax > 0 ? limits.pbMax : 1.5, 1.5)
    limits.divMin = market === 'HK' ? 4 : 3
    limits.roeMin = Math.max(limits.roeMin, 8)
    limits.debtMax = Math.min(limits.debtMax, 60)
    limits.capMin = Math.max(limits.capMin, 50)
    limits.cash = true
  } else if (preset === 'buffett') {
    limits.roeMin = Math.max(limits.roeMin, 15)
    limits.debtMax = Math.min(limits.debtMax, 50)
    limits.cash = true
  } else if (preset === 'graham') {
    limits.peMax = 15
    limits.pbMax = 1.5
    limits.divMin = Math.max(limits.divMin, 2)
    limits.debtMax = Math.min(limits.debtMax, 50)
  } else if (preset === 'cigar') {
    limits.pbMax = 0.6
    limits.divMin = Math.max(limits.divMin, 5)
    limits.capMax = limits.capMax > 0 ? Math.min(limits.capMax, 100) : 100
    limits.cash = true
  }
  return limits
}

function screenSort(sort) {
  if (sort === 'pe') return { st: 'PE9', sr: 1 }
  if (sort === 'roe') return { st: 'ROE_WEIGHT', sr: -1 }
  if (sort === 'cap') return { st: 'TOTAL_MARKET_CAP', sr: -1 }
  return { st: 'ZXGXL', sr: -1 }
}

async function fetchScreen(params) {
  const market = params.market === 'HK' ? 'HK' : (params.market === 'ALL' ? 'ALL' : 'A')
  const preset = params.preset || 'custom'
  const limit = Math.max(10, Math.min(200, Number(params.limit) || 60))
  const notes = []
  let aRows = [], hkRows = []
  let aTotal = 0, hkMeta = null
  const tasks = []
  const aConfig = screenLimits(params, 'A', preset)
  const hkConfig = screenLimits(params, 'HK', preset)
  const noncycle = aConfig.industryScope === 'noncycle'
  if ((market === 'A' || market === 'ALL') && preset !== 'cigar') {
    tasks.push(screenA(aConfig, limit).then(result => {
      aRows = result.rows
      aTotal = result.total
      if (result.total > result.rows.length) notes.push('A 股共 ' + result.total + ' 只命中，仅展示前 ' + result.rows.length + ' 只')
    }).catch(error => {
      notes.push('A 股筛选暂不可用：' + (error instanceof Error ? error.message : String(error)))
    }))
  }
  if ((market === 'HK' || market === 'ALL') && !noncycle) {
    if (preset === 'cigar' || market === 'HK') {
      tasks.push(screenHK(hkConfig, limit, preset).then(result => {
        hkRows = result.rows
        hkMeta = result.meta
        if (result.meta.note) notes.push(result.meta.note)
      }).catch(error => {
        notes.push('港股筛选暂不可用：' + (error instanceof Error ? error.message : String(error)))
      }))
    } else {
      tasks.push(screenHK(hkConfig, Math.max(20, Math.round(limit / 2)), preset).then(result => {
        hkRows = result.rows
        hkMeta = result.meta
        if (result.meta.note) notes.push(result.meta.note)
      }).catch(error => {
        notes.push('港股筛选暂不可用：' + (error instanceof Error ? error.message : String(error)))
      }))
    }
  }
  if (preset === 'cigar' && market === 'A') {
    notes.push('烟蒂股框架仅适用于港股；A 股没有对应的清算价值机会')
  }
  if (noncycle) {
    notes.push('港股行业分类暂未接入，非周期行业排除仅覆盖 A 股；港股可用「港股通」范围做价值筛选')
  }
  await Promise.all(tasks)
  const rows = aRows.concat(hkRows).sort((x, y) => {
    const d = (y.dividendYield || 0) - (x.dividendYield || 0)
    return d !== 0 ? d : (x.pe || 1e9) - (y.pe || 1e9)
  })
  return {
    rows,
    meta: {
      market, preset,
      aTotal,
      aCount: aRows.length,
      hkCount: hkRows.length,
      hkUniverse: hkMeta ? hkMeta.universe : 0,
      hkDeep: hkMeta ? hkMeta.deep : 0,
      notes,
      asOf: new Date().toISOString(),
    },
  }
}

async function screenA(limits, limit) {
  const markets = ['上交所主板', '深交所主板', '深交所创业板', '上交所科创板']
  const parts = [`(MARKET in (${markets.map(m => `"${m}"`).join(',')}))`, '(NEW_PRICE>0)']
  if (limits.peMax > 0) parts.push('(PE9>0)', `(PE9<=${limits.peMax})`)
  if (limits.pbMax > 0) parts.push('(PBNEWMRQ>0)', `(PBNEWMRQ<=${limits.pbMax})`)
  if (limits.divMin > 0) parts.push(`(ZXGXL>=${limits.divMin})`)
  if (limits.roeMin > 0) parts.push(`(ROE_WEIGHT>=${limits.roeMin})`)
  if (limits.debtMax > 0 && limits.debtMax < 100) parts.push(`(DEBT_ASSET_RATIO<=${limits.debtMax})`)
  if (limits.capMin > 0) parts.push(`(TOTAL_MARKET_CAP>=${limits.capMin})`)
  if (limits.capMax > 0) parts.push(`(TOTAL_MARKET_CAP<=${limits.capMax})`)
  if (limits.cash) parts.push('(PER_NETCASH_OPERATE>0)')
  if (limits.industryScope === 'noncycle') {
    // The screener supports equality filters but not "not in"; a chain of
    // inequalities is evaluated as AND by the upstream parser.
    for (const name of CYCLICAL_INDUSTRIES) parts.push(`(INDUSTRY!="${name}")`)
  }
  const order = screenSort(limits.sort)
  const rows = []
  let total = 0
  let page = 1
  while (rows.length < limit && page <= 4) {
    const url = new URL('https://data.eastmoney.com/dataapi/xuangu/list')
    url.searchParams.set('sty', SCREEN_A_FIELDS)
    url.searchParams.set('filter', parts.join(''))
    url.searchParams.set('p', String(page))
    url.searchParams.set('ps', '100')
    url.searchParams.set('source', 'SELECT_SECURITIES')
    url.searchParams.set('client', 'WEB')
    url.searchParams.set('st', order.st)
    url.searchParams.set('sr', String(order.sr))
    const payload = await fetchJson(url)
    const result = payload && payload.result
    if (!result || !Array.isArray(result.data)) break
    total = Number(result.count) || total
    for (const row of result.data) {
      const name = String(row.SECURITY_NAME_ABBR || '')
      if (name.includes('ST')) continue
      rows.push(mapAScreenRow(row))
      if (rows.length >= limit) break
    }
    if (!result.nextpage) break
    page += 1
  }
  return { rows, total }
}

function mapAScreenRow(row) {
  const secucode = String(row.SECUCODE || '')
  const [code, suffix] = secucode.split('.')
  const market = suffix === 'SH' ? 1 : 0
  return {
    market: 'A',
    secid: market + '.' + code,
    code,
    name: String(row.SECURITY_NAME_ABBR || ''),
    price: numberOrNull(row.NEW_PRICE),
    pct: numberOrNull(row.CHANGE_RATE),
    pe: numberOrNull(row.PE9),
    pb: numberOrNull(row.PBNEWMRQ),
    dividendYield: numberOrNull(row.ZXGXL),
    roe: numberOrNull(row.ROE_WEIGHT),
    debtRatio: numberOrNull(row.DEBT_ASSET_RATIO),
    currentRatio: numberOrNull(row.CURRENT_RATIO),
    grossMargin: numberOrNull(row.SALE_GPR),
    netMargin: numberOrNull(row.SALE_NPR),
    revenueGrowth: numberOrNull(row.TOI_YOY_RATIO),
    profitGrowth: numberOrNull(row.NETPROFIT_YOY_RATIO),
    revenue: numberOrNull(row.TOTAL_OPERATE_INCOME),
    netProfit: numberOrNull(row.PARENT_NETPROFIT),
    ocfPerShare: numberOrNull(row.PER_NETCASH_OPERATE),
    marketCap: numberOrNull(row.TOTAL_MARKET_CAP),
    industry: String(row.INDUSTRY || ''),
    deep: true,
    source: 'eastmoney-xuangu',
    asOf: row.MAX_TRADE_DATE || '',
  }
}

async function fetchHKGbk(url) {
  const response = await fetch(url, {
    headers: { 'user-agent': UA, referer: REFERER },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`endpoint answered HTTP ${response.status}`)
  return new TextDecoder('gbk').decode(await response.arrayBuffer())
}

async function getHKUniverse() {
  if (hkUniverseCache.rows.length && Date.now() - hkUniverseCache.at < HK_UNIVERSE_TTL) return hkUniverseCache
  if (hkUniversePending) return hkUniversePending
  hkUniversePending = (async () => {
    const base = new URL('https://datacenter.eastmoney.com/securities/api/data/v1/get')
    base.searchParams.set('reportName', 'RPT_HKF10_INFO_SECURITYINFO')
    base.searchParams.set('columns', 'SECUCODE,SECURITY_CODE,SECURITY_NAME_ABBR,BOARD,GANGGUTONGBIAODISHEN,GANGGUTONGBIAODIHU')
    base.searchParams.set('pageNumber', '1')
    base.searchParams.set('pageSize', '500')
    base.searchParams.set('sortColumns', 'SECURITY_CODE')
    base.searchParams.set('sortTypes', '1')
    base.searchParams.set('source', 'F10')
    base.searchParams.set('client', 'PC')
    const first = await fetchJson(base)
    const pages = (first && first.result && first.result.pages) || 1
    const universe = (first && first.result && first.result.data) || []
    for (let page = 2; page <= pages; page += 1) {
      const url = new URL(base)
      url.searchParams.set('pageNumber', String(page))
      const payload = await fetchJson(url)
      if (payload && payload.result && Array.isArray(payload.result.data)) universe.push(...payload.result.data)
    }
    const stocks = universe.filter(item => item && /^\d{5}$/u.test(String(item.SECURITY_CODE || '')) && String(item.BOARD || '').includes('主板'))
    const connectByCode = new Map(stocks.map(item => [
      String(item.SECURITY_CODE),
      item.GANGGUTONGBIAODISHEN === '是' || item.GANGGUTONGBIAODIHU === '是',
    ]))
    const quoted = []
    const CHUNK = 60
    for (let i = 0; i < stocks.length; i += CHUNK) {
      const batch = stocks.slice(i, i + CHUNK)
      const symbols = batch.map(item => 'hk' + item.SECURITY_CODE).join(',')
      try {
        const text = await fetchHKGbk('https://qt.gtimg.cn/q=' + symbols)
        for (const line of text.split(';')) {
          const match = /v_([A-Za-z0-9]+)="([^"]*)"/u.exec(line)
          if (!match) continue
          const fields = match[2].split('~')
          const price = numberOrNull(fields[3])
          if (price === null || price <= 0) continue
          const code = match[1].replace(/^hk/u, '')
          quoted.push({
            market: 'HK',
            secid: '116.' + code,
            code,
            name: fields[1] || '',
            price,
            pct: numberOrNull(fields[32]),
            pe: numberOrNull(fields[39]),
            dividendYield: numberOrNull(fields[47]),
            marketCap: numberOrNull(fields[45]) === null ? null : numberOrNull(fields[45]) * 1e8,
            stockConnect: connectByCode.get(code) === true,
            pb: null,
            roe: null,
            debtRatio: null,
            currentRatio: null,
            ocfPerShare: null,
            deep: false,
            source: 'tencent-quote',
          })
        }
      } catch (error) {
        // A single failed batch should not discard the whole universe.
      }
      await new Promise(resolve => setTimeout(resolve, 80))
    }
    hkUniverseCache = { at: Date.now(), rows: quoted, quoted: quoted.length }
    return hkUniverseCache
  })().finally(() => { hkUniversePending = null })
  return hkUniversePending
}

async function screenHK(limits, limit, preset) {
  const universe = await getHKUniverse()
  let base = universe.rows.filter(row => {
    if (row.price === null || row.price <= 0) return false
    if (limits.peMax > 0 && !(row.pe > 0 && row.pe <= limits.peMax)) return false
    if (limits.divMin > 0 && !(row.dividendYield >= limits.divMin)) return false
    if (limits.capMin > 0 && !(row.marketCap >= limits.capMin * 1e8)) return false
    if (limits.capMax > 0 && !(row.marketCap <= limits.capMax * 1e8)) return false
    if (limits.hkConnect && row.stockConnect !== true) return false
    return true
  })
  const needDeep = limits.pbMax > 0 || limits.roeMin > 0 || (limits.debtMax > 0 && limits.debtMax < 100) || limits.cash
  const deepCap = preset === 'cigar' ? 40 : (needDeep ? 40 : 25)
  base = base.sort((x, y) => {
    if (limits.sort === 'pe') return (x.pe || 1e9) - (y.pe || 1e9)
    if (limits.sort === 'cap') return (y.marketCap || 0) - (x.marketCap || 0)
    return (y.dividendYield || 0) - (x.dividendYield || 0)
  })
  const deepRows = base.slice(0, Math.min(base.length, deepCap))
  const enriched = []
  for (let i = 0; i < deepRows.length; i += 4) {
    const batch = deepRows.slice(i, i + 4)
    const mapped = await Promise.all(batch.map(async row => {
      try {
        const fundamentals = await read('fundamentals', { secid: row.secid })
        const latest = fundamentals && fundamentals.latest
        if (!latest) return Object.assign({}, row, { deep: false })
        const pb = latest.bps && row.price ? row.price / latest.bps : null
        return Object.assign({}, row, {
          pb,
          roe: latest.roe,
          debtRatio: latest.debtRatio,
          currentRatio: latest.currentRatio,
          grossMargin: latest.grossMargin,
          netMargin: latest.netMargin,
          ocfPerShare: latest.ocfPerShare,
          revenueGrowth: latest.revenueYoY,
          profitGrowth: latest.profitYoY,
          deep: true,
          currency: fundamentals.currency || '',
        })
      } catch (error) {
        return Object.assign({}, row, { deep: false })
      }
    }))
    enriched.push(...mapped)
  }
  let rows = enriched.filter(row => {
    if (limits.pbMax > 0 && !(row.pb > 0 && row.pb <= limits.pbMax)) return false
    if (limits.roeMin > 0 && !(row.roe !== null && row.roe !== undefined && row.roe >= limits.roeMin)) return false
    if (limits.debtMax > 0 && limits.debtMax < 100 && !(row.debtRatio !== null && row.debtRatio !== undefined && row.debtRatio <= limits.debtMax)) return false
    if (limits.cash && !(row.ocfPerShare > 0)) return false
    return true
  })
  rows = rows.slice(0, limit)
  const scopeNote = limits.hkConnect ? '；范围为港股通标的' : ''
  const note = preset === 'cigar'
    ? '港股烟蒂候选：已按 PB、股息率、市值与经营现金流筛查' + scopeNote + '；净现金/资产垫需结合资产负债表人工复核'
    : '港股先按股息率、PE、市值预筛 ' + base.length + ' 只' + scopeNote + '，再对前 ' + deepRows.length + ' 只读取 F10 财报做深度校验'
  return {
    rows,
    meta: {
      universe: universe.quoted,
      base: base.length,
      deep: deepRows.length,
      note,
    },
  }
}

function tencentSymbol(secid) {
  const [market, code] = String(secid || '').split('.')
  if (secid === '100.HSI') return 'hkHSI'
  if (secid === '124.HSTECH') return 'hkHSTECH'
  if (market === '1') return 'sh' + code
  if (market === '0') return 'sz' + code
  if (market === '116') return 'hk' + code
  return 'sh' + (code || '')
}

/** Eastmoney's history host is intermittently unavailable; Tencent provides the same daily bars. */
async function fetchTencentKline(params, originalError) {
  const symbol = tencentSymbol(params.secid)
  const period = params.klt === '102' ? 'week' : (params.klt === '103' ? 'month' : 'day')
  const limit = Math.min(800, Math.max(1, Number(params.lmt) || 180))
  const url = new URL('https://web.ifzq.gtimg.cn/appstock/app/fqkline/get')
  url.searchParams.set('param', `${symbol},${period},,,${limit},qfq`)
  let payload
  try {
    payload = await fetchJson(url)
  } catch (error) {
    throw originalError instanceof Error ? originalError : error
  }
  const node = payload && payload.data && payload.data[symbol]
  if (!node) throw originalError instanceof Error ? originalError : new Error('Tencent K-line returned no data')
  const rows = node[`qfq${period}`] || node[period]
  if (!Array.isArray(rows)) throw originalError instanceof Error ? originalError : new Error('Tencent K-line returned no bars')
  let previous = Number(node.prec)
  if (!Number.isFinite(previous)) previous = Number(rows[0] && rows[0][1])
  const klines = rows.map(row => {
    const open = Number(row[1]), close = Number(row[2]), high = Number(row[3]), low = Number(row[4]), volume = Number(row[5])
    const pct = previous ? (close / previous - 1) * 100 : 0
    const change = previous ? close - previous : 0
    const line = `${row[0]},${open},${close},${high},${low},${volume},0,0,${pct.toFixed(2)},${change.toFixed(2)},0`
    previous = close
    return line
  })
  return { rc: 0, data: { code: params.secid, klines } }
}

async function fetchTencentTrends(params, originalError) {
  const symbol = tencentSymbol(params.secid)
  const url = new URL('https://web.ifzq.gtimg.cn/appstock/app/minute/query')
  url.searchParams.set('code', symbol)
  let payload
  try {
    payload = await fetchJson(url)
  } catch (error) {
    throw originalError instanceof Error ? originalError : error
  }
  const node = payload && payload.data && payload.data[symbol]
  const list = node && node.data && node.data.data
  if (!Array.isArray(list)) throw originalError instanceof Error ? originalError : new Error('Tencent minute data unavailable')
  const rawDate = String((node.data && node.data.date) || '')
  const date = rawDate.length === 8
    ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
    : (rawDate || new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10))
  const quote = node.qt && node.qt[symbol]
  const preClose = Number(quote && quote[4])
  const trends = list.map(item => {
    const [clock, price, volume, amount] = String(item).split(' ')
    const time = `${String(clock).slice(0, 2)}:${String(clock).slice(2)}`
    const numeric = Number(price)
    return `${date} ${time},${numeric},${numeric},${numeric},${numeric},${volume || 0},${amount || 0},${numeric}`
  })
  return { rc: 0, data: { preClose: Number.isFinite(preClose) ? preClose : null, trends } }
}

/* =========================================================
   公告：东方财富披露接口（A 股 ann_type=A，港股 ann_type=H）
   ========================================================= */
const ANN_CATEGORIES = [
  { key: 'risk', label: '风险处罚', words: ['风险提示', '風險', '处罚', '處罰', '警示', '问询', '問詢', '诉讼', '訴訟', '违规', '違規', '停牌', '退市', '立案', '监管措施', '監管', '谴责', '譴責', '除牌', '特别处理'] },
  { key: 'dividend', label: '分红派息', words: ['分红', '派息', '股息', '权益分派', '分配预案', '分配方案', '送转', '紅利', '派發', '末期息', '中期息', '股利', '利润分配'] },
  { key: 'earnings', label: '业绩', words: ['业绩', '業績', '年报', '年報', '季报', '季報', '中报', '中報', '财报', '財報', '盈警', '盈喜', '盈利警告', '盈利預喜', '业绩快报', '季度業績', '中期業績', '年度業績', '季度报告', '半年度报告', '年度报告', '报告全文', '报告摘要'] },
  { key: 'buyback', label: '股份回购', words: ['股份購回', '股份购回', '回購', '回购', '購回'] },
  { key: 'equity', label: '股东股权', words: ['股东', '股東', '增持', '减持', '減持', '质押', '質押', '解禁', '股权激励', '股權激勵', '持股', '实际控制人', '权益披露', '權益披露'] },
  { key: 'capital', label: '融资重组', words: ['定增', '增发', '發行', '可转债', '可轉債', '并购', '併購', '重组', '重組', '收购', '收購', '配股', '供股', '私有化', '分拆', '債務證券', '债券', '債券', '票据', '票據', '上市通告', '正式通告'] },
  { key: 'operation', label: '经营数据', words: ['合同', '中标', '中標', '订单', '訂單', '产能', '產能', '项目', '項目', '合作', '协议', '经营数据', '經營數據', '经营情况', '經營情況', '产销', '產銷', '销售', '銷量', '经营简报'] },
  { key: 'meeting', label: '会议决议', words: ['董事会', '董事會', '股东大会', '股東大會', '股东会', '監事會', '监事会', '决议', '決議', '会议', '股東週年', '董事会会议', '董事會會議'] },
  { key: 'governance', label: '人事治理', words: ['辞职', '辭職', '聘任', '任命', '高管', '章程', '秘书', '薪酬', '选举', '選舉', '任职变动', '任職變動', '离任', '會計政策', '会计政策'] },
  { key: 'routine', label: '常规披露', words: ['月報表', '月报表', '翌日披露', '证券变动', '證券變動'] },
]

function annCategory(title, columns) {
  // Title and disclosure columns are checked together: HK "翌日披露报表" is
  // only recognisable as a buyback from its column, and an A-share board
  // resolution often carries a "分配预案" column without being a dividend
  // announcement. Title matches therefore outweigh column matches.
  const columnText = (Array.isArray(columns) ? columns : []).map(c => String(c && c.column_name || '')).join(' ')
  const titleText = String(title || '')
  const both = titleText + ' ' + columnText
  let best = null
  let bestScore = 0
  for (const cat of ANN_CATEGORIES) {
    let score = 0
    for (const word of cat.words) {
      if (!both.includes(word)) continue
      score += titleText.includes(word) ? 3 : 1
    }
    if (score > bestScore) { best = cat; bestScore = score }
  }
  return best || { key: 'other', label: '其他' }
}

function cleanAnnTitle(title, name) {
  let text = String(title || '').trim()
  const prefix = String(name || '').trim()
  if (prefix && text.startsWith(prefix + ':')) text = text.slice(prefix.length + 1)
  else if (prefix && text.startsWith(prefix + '：')) text = text.slice(prefix.length + 1)
  const colon = text.indexOf(':')
  if (colon > 0 && colon <= 12 && !/^\d/.test(text)) {
    const head = text.slice(0, colon)
    if (head.length <= 12) text = text.slice(colon + 1)
  }
  return text.trim()
}

function summarizeAnnouncements(reports) {
  if (!reports.length) return '近期没有披露公告。'
  const counts = new Map()
  const byKey = new Map()
  reports.forEach(item => {
    counts.set(item.categoryLabel, (counts.get(item.categoryLabel) || 0) + 1)
    byKey.set(item.category, (byKey.get(item.category) || 0) + 1)
  })
  const ordered = [...counts].sort((a, b) => b[1] - a[1])
  const topKey = [...byKey].sort((a, b) => b[1] - a[1])[0][0]
  const latest = reports[0]
  const parts = ['近 ' + reports.length + ' 条公告']
  parts.push(ordered.slice(0, 3).map(([label, n]) => label + ' ' + n).join(' / '))
  parts.push('最新 ' + latest.date + '「' + (latest.title.length > 26 ? latest.title.slice(0, 26) + '…' : latest.title) + '」')
  const risk = byKey.get('risk') || 0
  if (risk) parts.push('含 ' + risk + ' 条风险类，需重点核对')
  else if (topKey === 'dividend') parts.push('以分红派息为主，关注除权与派息时点')
  else if (topKey === 'earnings') parts.push('以业绩披露为主，关注兑现度')
  else if (topKey === 'buyback') parts.push('以股份回购为主，关注注销比例与执行进度')
  else if (topKey === 'meeting') parts.push('以董事会 / 股东会决议为主，关注议案内容')
  else if (topKey === 'routine') parts.push('以常规披露为主，无实质变化')
  return parts.join('；') + '。'
}

async function fetchAnnouncements(params) {
  const [market, code] = String(params.secid || '').split('.')
  if (!code) throw new Error('missing secid')
  const isHK = market === '116'
  const pageSize = Math.max(5, Math.min(50, Number(params.pageSize) || 20))
  const url = new URL('https://np-anotice-stock.eastmoney.com/api/security/ann')
  url.searchParams.set('sr', '-1')
  url.searchParams.set('page_size', String(pageSize))
  url.searchParams.set('page_index', '1')
  url.searchParams.set('ann_type', isHK ? 'H' : 'A')
  url.searchParams.set('client_source', 'web')
  url.searchParams.set('stock_list', code)
  const response = await fetch(url, {
    headers: {
      accept: 'application/json, text/plain, */*',
      'user-agent': UA,
      referer: 'https://data.eastmoney.com/notices/',
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`announcement endpoint answered HTTP ${response.status}`)
  const payload = await response.json()
  const rows = payload && payload.data && Array.isArray(payload.data.list) ? payload.data.list : []
  const name = (rows[0] && rows[0].codes && rows[0].codes[0] && rows[0].codes[0].short_name) || ''
  const list = rows.map(item => {
    const category = annCategory(item.title, item.columns)
    const title = cleanAnnTitle(item.title, name)
    const date = String(item.notice_date || item.display_time || '').slice(0, 10)
    return {
      code: String(item.art_code || ''),
      title,
      date,
      category: category.key,
      categoryLabel: category.label,
      columns: (Array.isArray(item.columns) ? item.columns : []).map(c => String(c && c.column_name || '')).filter(Boolean),
      url: item.art_code ? `https://data.eastmoney.com/notices/detail/${code}/${item.art_code}.html` : '',
    }
  }).filter(item => item.title)
  return {
    market: isHK ? 'HK' : 'A',
    code,
    name,
    total: Number(payload && payload.data && payload.data.total_hits) || list.length,
    source: 'eastmoney-notice',
    summary: summarizeAnnouncements(list),
    list,
  }
}

function targetUrl(kind, params) {
  const url = new URL('https://push2.eastmoney.com/api/qt/ulist.np/get')
  if (kind === 'quote') {
    url.searchParams.set('fltt', '2')
    url.searchParams.set('invt', '2')
    url.searchParams.set('secids', params.secids || '')
    url.searchParams.set('fields', 'f1,f2,f3,f4,f5,f6,f8,f9,f10,f12,f13,f14,f15,f16,f17,f18,f20,f127,f167')
    return url
  }
  if (kind === 'trends') {
    url.hostname = 'push2his.eastmoney.com'
    url.pathname = '/api/qt/stock/trends2/get'
    url.searchParams.set('secid', params.secid || '')
    url.searchParams.set('fields1', 'f1,f2,f3,f4,f5,f6,f7,f8,f9,f10,f11,f12,f13')
    url.searchParams.set('fields2', 'f51,f52,f53,f54,f55,f56,f57,f58')
    url.searchParams.set('ndays', '1')
    url.searchParams.set('iscr', '0')
    return url
  }
  if (kind === 'kline') {
    url.hostname = 'push2his.eastmoney.com'
    url.pathname = '/api/qt/stock/kline/get'
    url.searchParams.set('secid', params.secid || '')
    url.searchParams.set('fields1', 'f1,f2,f3,f4,f5,f6')
    url.searchParams.set('fields2', 'f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61')
    url.searchParams.set('klt', params.klt || '101')
    url.searchParams.set('fqt', '1')
    url.searchParams.set('end', '20500101')
    url.searchParams.set('lmt', params.lmt || '180')
    url.searchParams.set('fltt', '2')
    url.searchParams.set('invt', '2')
    return url
  }
  if (kind === 'sectors') {
    url.pathname = '/api/qt/clist/get'
    url.searchParams.set('pn', '1')
    url.searchParams.set('pz', '500')
    url.searchParams.set('po', '1')
    url.searchParams.set('np', '1')
    url.searchParams.set('fltt', '2')
    url.searchParams.set('invt', '2')
    url.searchParams.set('fid', 'f3')
    url.searchParams.set('fs', 'm:90+t:2')
    url.searchParams.set('fields', 'f2,f3,f6,f12,f14,f104,f105,f109,f110,f128,f160')
    return url
  }
  if (kind === 'zt' || kind === 'dt') {
    url.hostname = 'push2ex.eastmoney.com'
    url.pathname = kind === 'zt' ? '/getTopicZTPool' : '/getTopicDTPool'
    url.searchParams.set('ut', '7eea3edcaed734bea9cbfc24409ed989')
    url.searchParams.set('dpt', 'wz.ztzt')
    url.searchParams.set('Pageindex', '0')
    url.searchParams.set('pagesize', '1')
    url.searchParams.set('sort', kind === 'zt' ? 'fbt:asc' : 'fund:asc')
    url.searchParams.set('date', params.date || '')
    return url
  }
  if (kind === 'north') {
    url.pathname = '/api/qt/kamt/get'
    url.searchParams.set('fields1', 'f1,f2,f3,f4')
    url.searchParams.set('fields2', 'f51,f52,f53,f54,f55,f56')
    return url
  }
  if (kind === 'news') {
    url.hostname = 'search-api-web.eastmoney.com'
    url.pathname = '/search/jsonp'
    const param = {
      uid: '', keyword: params.name || '', type: ['cmsArticleWebOld'], client: 'web', clientType: 'web', clientVersion: 'curr',
      param: { cmsArticleWebOld: { searchScope: 'default', sort: 'time', pageIndex: 1, pageSize: 8, preTag: '', postTag: '' } },
    }
    url.searchParams.set('param', JSON.stringify(param))
    url.searchParams.set('cb', 'cb')
    return url
  }
  if (kind === 'suggest') {
    url.hostname = 'searchapi.eastmoney.com'
    url.pathname = '/api/suggest/get'
    url.searchParams.set('input', params.q || '')
    url.searchParams.set('type', '14')
    url.searchParams.set('token', SUGGEST_TOKEN)
    url.searchParams.set('count', '10')
    return url
  }
  throw new Error('unknown data kind')
}

function trimCache() {
  if (cache.size <= 240) return
  const oldest = cache.keys().next()
  if (!oldest.done) cache.delete(oldest.value)
}

function json(value, status = 200) {
  return Response.json(value, { status, headers: { 'cache-control': 'no-store' } })
}
