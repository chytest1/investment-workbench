# 投资工作台 · Investment workbench

![投资工作台面板](https://raw.githubusercontent.com/chytest1/investment-workbench/main/docs/preview.png)

一个 DeepSeek Harness 主栏插件。安装后，左侧栏底部会出现「投资工作台」入口；点击后，整张工作台占据 Harness 的主栏，不再打开独立 HTML 页面，也不占用对话区。

- 市场总览：5 张指数卡 + 分时 / 日 K / 周 K、市场情绪、行业板块 Treemap、规则化市场特征；**点击任意指数卡**（含恒生科技）打开指数详情，看 K 线、均线、关键价位与多空因素
- 自选监控：A 股 / 港股（含 06862.HK、06078.HK）按名称、代码或拼音首字母联想，支持批量粘贴、分组、排序 / 拖拽、异动阈值；全局搜索结果点「+」可选择加入哪个分组；新增「投资分析」批量报告
- 研报追踪：按核心持仓 / 观察池汇总券商研报，统计评级分布、EPS/PE 预测、目标价和最新观点；A 股来自东方财富研报库，港股用分析师一致预期 + ET Net 大行報告
- 公告追踪：汇总自选池个股的交易所披露公告，按分红派息 / 业绩 / 股东股权 / 股份回购 / 融资重组 / 会议决议 / 风险处罚等分类，并给出规则归纳；个股抽屉内也有公告摘要
- 个股抽屉：K 线 + MA + 成交量、四类规则因子、关键价位、投资价值分析（巴菲特 / 格雷厄姆 / 施洛斯 / 龟龟）、新闻、自动保存笔记
- 价值筛选：A 股 / 港股按 PE、PB、股息率、ROE、负债率、市值和经营现金流自定义筛选；内置龟龟投资法、巴菲特、格雷厄姆、烟蒂股模板；行业范围可选择排除周期行业，港股可限定为港股通标的，结果可一键加入自选
- 投资分析：自选股批量技术评分，结合 5 年财报与巴菲特 / 格雷厄姆 / 施洛斯 / 龟龟规则给出价值评分与安全边际；每只股票的抽屉里也有完整财报与检查清单

![自选股投资分析](https://raw.githubusercontent.com/chytest1/investment-workbench/main/docs/preview-analysis.png)

![施洛斯体系](https://raw.githubusercontent.com/chytest1/investment-workbench/main/docs/preview-value-schloss.png)

![龟龟投资法](https://raw.githubusercontent.com/chytest1/investment-workbench/main/docs/preview-value-gugui.png)

![搜索加入分组](https://raw.githubusercontent.com/chytest1/investment-workbench/main/docs/preview-search-group.png)

![指数详情](https://raw.githubusercontent.com/chytest1/investment-workbench/main/docs/preview-index-detail.png)

![研报追踪](https://raw.githubusercontent.com/chytest1/investment-workbench/main/docs/preview-reports.png)

![价值筛选](https://raw.githubusercontent.com/chytest1/investment-workbench/main/docs/preview-screener.png)

![港股通范围](https://raw.githubusercontent.com/chytest1/investment-workbench/main/docs/preview-screener-connect.png)

## 安装

本目录是可直接安装的 bundle：

1. 打开 Harness 的 **插件** 页面 → **添加插件** → 选择本目录；或由 Agent 使用 `install_bundle` 安装。
2. 安装后左侧栏出现「投资工作台」，点击即可。无需重启 Harness；刷新页面会加载最新客户端代码。
3. 升级客户端代码后刷新页面即可；Host 数据层改动需要通过插件开关重新激活或重启 Harness。

## 数据链路

浏览器不能直接访问行情接口（CORS / CSP），所以 Host 侧注册一个鉴权路由：

```
GET /api/investment-workbench/data?kind=quote|trends|kline|sectors|zt|dt|north|news|suggest|fundamentals|screen|reports|announcements&...
```

- `index.js` 代理公开接口并做短缓存（行情 2 秒、分时 30 秒、K 线 / 板块 60 秒、新闻 5 分钟、财报 10 分钟）。
- `fundamentals` 使用东方财富 F10：A 股 `RPT_F10_FINANCE_MAINFINADATA`，港股 `RPT_HKF10_FN_GMAININDICATOR`；统一成营收、净利润、ROE、毛利率、净利率、负债率、流动比率、EPS、BPS、经营现金流等字段。
- `screen`：A 股调用东财条件选股器（PE / PB / 股息率 / ROE / 负债率 / 市值 / 经营现金流）；港股先拉取主板全市场腾讯报价，按 PE、股息率、市值预筛，再对前 40 只候选读取 F10 做 PB、ROE、负债率和现金流深度校验。
- 东方财富行情 / 板块为主；当历史行情或行情接口不可用时，自动切换腾讯公开接口（`qt.gtimg.cn`、`web.ifzq.gtimg.cn`）。
- 两条链路都不可用时，浏览器进入演示模式，顶部状态灯、横幅和新闻标签都会明确标注「演示」；不会把演示数据冒充实时数据。
- 北向资金无实时披露时显示「—」。

## 构建

`client.js` 是由 `web/` 源码打成的单文件客户端模块：

```powershell
node build.mjs
```

`build.mjs` 会把 `web/index.html` 的 body、三份 CSS（base / views / embed）、`web/assets/js/*.js` 合成 `client.js`。工作台在 Shadow DOM 中渲染，CSS 与元素 id 不会影响 Chat 界面；`client.template.js` 负责 Host 插槽注册、面板挂载和 scoped document。

## 面板中的交互

- 视觉采用毛玻璃（glassmorphism）：顶栏、侧边导航、卡片、抽屉、弹层、提示条统一使用半透明底色 + 背景模糊，面板底层是柔和的三色径向渐变。
- 面板顶部保留工作台自己的搜索、数据状态、刷新、设置。
- 自选监控 / 价值筛选 / 研报追踪 / 公告追踪 的选择栏（分组、区间、规则模板、筛选条件）固定在页面顶部，滚动时始终可见。
- 首页指数卡可点击：悬停显示「详情 ›」，点击打开指数抽屉（K 线 + MA5/10/20/60、成交量、关键价位、多空因素、相关新闻）。
- 全局搜索结果的「+」会先弹出分组选择，默认记住上一次选择，不再固定加入核心持仓。
- 内部左侧为 76px 图标导航；个股抽屉、设置弹层、toast 都限制在面板内。
- 页面隐藏时暂停轮询；重新可见时刷新一次。

## 研报追踪

- 自动读取自选池中的核心持仓与观察池，按分组过滤。
- A 股：近 30 / 90 / 180 / 365 天的研报数量、买入/增持/中性/减持分布、最新评级、EPS/PE 预测、目标价。
- 港股：**分析师一致预期**（分析师人数、一致评级、平均/最低/最高目标价）+ **ET Net 大行報告** 标题列表。
- 每只股票给出规则化总结，展开可看研报标题、机构、分析师、评级和预测。
- 数据源：A 股来自东方财富研报公开接口；港股一致预期来自 StockAnalysis（S&P Global 口径），大行報告标题来自 ET Net。

## 公告追踪

- 自动读取自选池中的核心持仓与观察池，按分组过滤。
- A 股与港股统一走东方财富披露接口（`ann_type=A` / `ann_type=H`）。
- 按关键词打分归类：风险处罚、分红派息、业绩、股份回购、股东股权、融资重组、经营数据、会议决议、人事治理、常规披露、其他。
- 每只股票给出规则归纳（数量、分类分布、最新一条、是否含风险类），并可展开全部公告、跳转原文。
- 个股抽屉内同样展示最近 8 条公告与摘要，可一键跳到「公告追踪」。

## 价值筛选与龟龟

龟龟模板按本地《龟龟投资法·完整投资框架》的四因子流水线与烟蒂三要义整理；自动筛选只能覆盖可量化代理指标。

- 规则模板：**龟龟投资法**、**巴菲特**、**格雷厄姆**、**烟蒂股**、**自定义**；所有 PE / PB / 股息率 / ROE / 负债率 / 市值 / 现金流阈值都能改。
- **龟龟口径**：四因子按「商业模式 → 穿透回报率 → 可支配现金结余 → 仓位」的顺序；目标股息率 A 股 ≥3%、港股 ≥4%，理想 5%。自动筛选只能代理后两项，商业模式一定要人工确认。
- **行业范围**：可选「全部行业」或「非周期行业（排除周期）」。非周期选项在 A 股按煤炭、基本金属、化工、钢铁、地产链、汽车、航运、航空、造纸、纺织、机械等周期行业做排除；港股行业分类尚未接入，因此该排除只作用于 A 股。
- **港股通**：港股范围可选「全部港股」或「仅港股通」，港股通标记来自东财 F10 的沪/深港通标的字段。
- **烟蒂股**：仅港股，候选按 PB、股息率、市值和经营现金流筛出；净现金与 T0/T1/T2 资产垫需要读资产负债表，自动结果只作候选池。
- 结果支持一键加入自选、打开个股详情（K 线、财报、巴菲特 / 格雷厄姆 / 施洛斯 / 龟龟清单）。

## 已知限制

- 交易日历只按工作日判断，未接入交易所节假日表。
- 港股财报深度校验只对预筛后的前 40 只候选执行；未进入候选池的股票不会有 PB / ROE 等深度字段。
- 港股研报需要访问 ET Net 与 StockAnalysis，首次打开约需数秒；两者不可用时卡片会显示数据源不可用，而不是空列表。
- 非周期行业排除只覆盖 A 股；港股行业分类尚未接入，港股可用港股通范围做价值筛选。
- 港股通资格来自东财 F10 的沪深港通标记，可能随交易所名单调整，交易前需再次确认。
- 新闻搜索接口只提供 JSONP，Host 已做解包；若上游改版，新闻区会显示「暂无相关新闻」而不是报错。
- 公告来自东方财富披露接口，港股为繁体标题原文；分类由关键词打分得出，仅作归类提示。
- 港股没有公开的「券商研报全文」接口：一致预期来自 StockAnalysis（S&P Global 汇总），大行報告标题来自 ET Net，标题多为行业或大市评论，展开时用「可能相關」标记提示；研报评级是券商观点，不代表本工作台建议，也不构成投资建议。
- 港股 PB 用当前价 ÷ 最新每股净资产估算，财报币种与港币不同时会存在汇率误差；T0/T1/T2 资产垫未自动计算。
- A 股「排除利润异常」按净利润增速 >300%、净利率 >80% 或 PE <3 识别，可能误伤真实高增长 / 特殊行业。
- 腾讯兜底行情不返回量比 / 总市值等全部字段，缺失值显示「—」；K 线兜底不返回成交额，因此「较上日」可能显示「—」。
- 新闻、公告来自公开搜索接口，点击在新窗口打开原文。
- 财报来自东方财富 F10 公开数据，A 股与港股口径不同；分红记录、部分港股字段可能缺失，缺失项在规则清单中标记为「未接入」而不是判为通过。
- 巴菲特 / 格雷厄姆 / 施洛斯 / 龟龟评分为固定规则表，不使用大模型推断，也不构成投资建议。
- 施洛斯体系强调低 PB / 低 PE、低负债、盈利记录和现金，不要求高 ROE 或护城河；与巴菲特/格雷厄姆结论分开看。
- 龟龟四因子中，商业模式和仓位是人工项；穿透回报用股息率近似，可支配现金用经营现金流代理，均不代表完整框架。
- 所有结论由规则表生成，仅供研究参考，不构成投资建议。

## 目录

```
dsh-investment-workbench/
├── index.js              Host 数据路由与双源兜底
├── client.js             构建产物（DSH Client 模块）
├── client.template.js    Client 模板
├── build.mjs             构建脚本
├── web/                  工作台源码（HTML / CSS / JS）
├── locale/               插件标题与描述
├── docs/                 插件详情图
├── icon.svg
└── cordis.patch.yml
```
