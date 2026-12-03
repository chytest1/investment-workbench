/**
 * Client half of the investment workbench bundle.
 *
 * The workbench keeps its own light A-share visual language. It is rendered
 * inside a shadow root in the Harness main panel so its styles and element ids
 * cannot affect the surrounding Chat UI. A Host route supplies market data.
 */
window.__ModuleLoader__.load({
  id: "@m.yang/investment-workbench",
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'investment-workbench'

    const CSS = "/* ============================================================\n   投资工作台 · 基础层\n   配色遵循 A 股习惯：涨红 #E4393C / 跌绿 #1BA035 / 平灰 #8A919F\n   ============================================================ */\n:host, .iw-panel-root {\n  --bg: #F5F6F8;\n  --card: #FFFFFF;\n  --line: #EAECEF;\n  --line-strong: #DDE1E7;\n  --text: #1D2129;\n  --text-2: #4E5969;\n  --text-3: #86909C;\n  --text-4: #A9B0BC;\n  --primary: #2B5AED;\n  --primary-soft: #EEF2FF;\n  --primary-soft-2: #E2E9FF;\n  --up: #E4393C;\n  --up-soft: #FDEDED;\n  --down: #1BA035;\n  --down-soft: #EAF6ED;\n  --flat: #8A919F;\n  --flat-soft: #F1F3F5;\n  --warn: #D97706;\n  --warn-soft: #FFF6E8;\n  --radius: 12px;\n  --radius-sm: 8px;\n  --shadow: 0 1px 2px rgba(16, 24, 40, .04), 0 1px 3px rgba(16, 24, 40, .02);\n  --shadow-pop: 0 12px 32px rgba(16, 24, 40, .12), 0 2px 8px rgba(16, 24, 40, .06);\n  --mono: \"SFMono-Regular\", \"Cascadia Mono\", \"JetBrains Mono\", Consolas, \"Liberation Mono\", ui-monospace, monospace;\n  --sans: -apple-system, BlinkMacSystemFont, \"Segoe UI\", \"PingFang SC\", \"Hiragino Sans GB\", \"Microsoft YaHei\", \"Noto Sans SC\", sans-serif;\n  --sidebar-w: 224px;\n  --topbar-h: 66px;\n}\n\n* { box-sizing: border-box; }\n[hidden] { display: none !important; }\nhtml, body { margin: 0; padding: 0; }\nhtml { -webkit-text-size-adjust: 100%; }\nbody {\n  background: var(--bg);\n  color: var(--text);\n  font-family: var(--sans);\n  font-size: 14px;\n  line-height: 1.55;\n  -webkit-font-smoothing: antialiased;\n  text-rendering: optimizeLegibility;\n}\nbutton, input, textarea, select { font: inherit; color: inherit; }\nbutton { cursor: pointer; }\na { color: inherit; text-decoration: none; }\nh1, h2, h3, h4, p { margin: 0; }\nul, ol { margin: 0; padding: 0; list-style: none; }\n::selection { background: rgba(43, 90, 237, .16); }\n\n/* 滚动条 */\n* { scrollbar-width: thin; scrollbar-color: #D6DAE1 transparent; }\n*::-webkit-scrollbar { width: 8px; height: 8px; }\n*::-webkit-scrollbar-thumb { background: #D6DAE1; border-radius: 8px; border: 2px solid transparent; background-clip: content-box; }\n*::-webkit-scrollbar-thumb:hover { background: #BFC5CF; background-clip: content-box; }\n*::-webkit-scrollbar-track { background: transparent; }\n\n/* ---------- 数字与涨跌色 ---------- */\n.num {\n  font-family: var(--mono);\n  font-variant-numeric: tabular-nums;\n  font-feature-settings: \"tnum\" 1, \"lnum\" 1;\n  letter-spacing: -.2px;\n}\n.up { color: var(--up); }\n.down { color: var(--down); }\n.flat { color: var(--flat); }\n.bg-up { background: var(--up-soft); }\n.bg-down { background: var(--down-soft); }\n.arrow { font-size: .82em; margin-right: 3px; vertical-align: .04em; }\n.muted { color: var(--text-3); }\n.small { font-size: 12px; }\n.strong { font-weight: 600; }\n\n/* ---------- 通用图标 ---------- */\n.icon {\n  width: 18px; height: 18px; flex: none;\n  fill: none; stroke: currentColor; stroke-width: 1.7;\n  stroke-linecap: round; stroke-linejoin: round;\n}\n.icon-sm { width: 15px; height: 15px; }\n.icon-lg { width: 22px; height: 22px; }\n\n/* ---------- 布局骨架 ---------- */\n.app-shell { min-height: 100vh; }\n.sidebar {\n  position: fixed; inset: 0 auto 0 0; width: var(--sidebar-w); z-index: 40;\n  display: flex; flex-direction: column;\n  background: #fff; border-right: 1px solid var(--line);\n}\n.main-shell { margin-left: var(--sidebar-w); min-height: 100vh; display: flex; flex-direction: column; }\n.view-root {\n  flex: 1; min-width: 0; padding: 22px 26px 40px;\n  outline: none;\n  max-width: 1640px; width: 100%; margin: 0 auto;\n}\n\n/* ---------- 品牌 ---------- */\n.brand {\n  display: flex; align-items: center; gap: 11px;\n  height: var(--topbar-h); padding: 0 20px; border-bottom: 1px solid transparent;\n}\n.brand-mark {\n  width: 34px; height: 34px; border-radius: 10px;\n  display: grid; place-items: center; color: #fff;\n  background: linear-gradient(145deg, #2B5AED, #5B83FF);\n  box-shadow: 0 4px 10px rgba(43, 90, 237, .28);\n}\n.brand-mark svg { width: 20px; height: 20px; }\n.brand-copy { display: flex; flex-direction: column; line-height: 1.15; }\n.brand-copy b { font-size: 15px; letter-spacing: .2px; }\n.brand-copy small { font-size: 9.5px; letter-spacing: 1.7px; color: var(--text-4); margin-top: 3px; }\n\n/* ---------- 导航 ---------- */\n.nav { flex: 1; padding: 12px 12px; overflow-y: auto; }\n.nav-label {\n  font-size: 10.5px; letter-spacing: 1.4px; color: var(--text-4);\n  padding: 4px 10px 8px; text-transform: uppercase;\n}\n.nav-item {\n  position: relative; display: flex; align-items: center; gap: 11px;\n  height: 42px; padding: 0 12px; margin-bottom: 3px;\n  border-radius: 10px; color: var(--text-2); font-weight: 500;\n  transition: background .15s, color .15s;\n}\n.nav-item .icon { color: var(--text-3); transition: color .15s; }\n.nav-item:hover { background: #F7F8FA; color: var(--text); }\n.nav-item.is-active { background: var(--primary-soft); color: var(--primary); font-weight: 600; }\n.nav-item.is-active .icon { color: var(--primary); }\n.nav-item.is-active::before {\n  content: \"\"; position: absolute; left: -6px; top: 11px; bottom: 11px; width: 3px;\n  border-radius: 3px; background: var(--primary);\n}\n.nav-count { margin-left: auto; font-size: 11px; color: var(--text-4); font-family: var(--mono); font-style: normal; }\n.nav-badge {\n  margin-left: auto; min-width: 18px; height: 18px; padding: 0 5px;\n  display: inline-grid; place-items: center;\n  font-size: 10.5px; font-style: normal; font-weight: 600; color: #fff;\n  background: var(--up); border-radius: 9px;\n}\n\n/* ---------- 侧栏底部 ---------- */\n.sidebar-foot { padding: 12px 16px 16px; border-top: 1px solid var(--line); }\n.source-note { display: flex; gap: 9px; align-items: flex-start; padding: 9px 10px; border-radius: 10px; background: #FAFBFC; }\n.source-dot {\n  width: 7px; height: 7px; border-radius: 50%; background: var(--text-4);\n  margin-top: 5px; box-shadow: 0 0 0 3px rgba(138, 145, 159, .14);\n}\n.source-dot.live { background: var(--down); box-shadow: 0 0 0 3px rgba(27, 160, 53, .14); }\n.source-dot.demo { background: var(--warn); box-shadow: 0 0 0 3px rgba(217, 119, 6, .14); }\n.source-note b { display: block; font-size: 11.5px; font-weight: 600; }\n.source-note small { display: block; font-size: 10.5px; color: var(--text-4); margin-top: 1px; }\n.sidebar-meta { margin-top: 10px; font-size: 10px; color: var(--text-4); line-height: 1.5; }\n\n/* ---------- 顶栏 ---------- */\n.topbar {\n  position: sticky; top: 0; z-index: 30;\n  height: var(--topbar-h); flex: none;\n  display: flex; align-items: center; gap: 20px;\n  padding: 0 26px;\n  background: rgba(255, 255, 255, .92);\n  backdrop-filter: saturate(1.6) blur(10px);\n  border-bottom: 1px solid var(--line);\n}\n.topbar-title { min-width: 168px; }\n.topbar-title h1 { font-size: 14.5px; font-weight: 600; letter-spacing: .2px; line-height: 1.2; }\n.topbar-title p { font-size: 10.5px; color: var(--text-3); margin-top: 3px; white-space: nowrap; }\n\n/* ---------- 搜索 ---------- */\n.search { position: relative; width: min(360px, 32vw); flex: none; }\n.search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--text-3); width: 16px; height: 16px; }\n#global-search {\n  width: 100%; height: 38px; padding: 0 62px 0 36px;\n  border: 1px solid var(--line-strong); border-radius: 9px;\n  background: #F7F8FA; outline: none;\n  font-size: 12.5px; transition: border-color .15s, background .15s, box-shadow .15s;\n}\n#global-search::placeholder { color: var(--text-4); }\n#global-search:focus { background: #fff; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(43, 90, 237, .1); }\n.search kbd {\n  position: absolute; right: 8px; top: 50%; transform: translateY(-50%);\n  font-family: var(--sans); font-size: 10px; color: var(--text-4);\n  background: #fff; border: 1px solid var(--line); border-radius: 5px;\n  padding: 2px 5px; line-height: 1.3;\n}\n.search-panel {\n  position: absolute; top: calc(100% + 8px); left: 0; right: 0;\n  background: #fff; border: 1px solid var(--line); border-radius: 12px;\n  box-shadow: var(--shadow-pop); overflow: hidden; z-index: 60;\n}\n.search-head {\n  display: flex; justify-content: space-between; align-items: center;\n  padding: 10px 13px; font-size: 11px; color: var(--text-3);\n  background: #FAFBFC; border-bottom: 1px solid var(--line);\n}\n.search-head span { font-weight: 600; color: var(--text-2); letter-spacing: .3px; }\n.search-list { max-height: 330px; overflow-y: auto; padding: 5px; }\n.search-item {\n  display: flex; align-items: center; gap: 10px; width: 100%;\n  padding: 8px 9px; border: 0; background: transparent; border-radius: 8px; text-align: left;\n}\n.search-item:hover, .search-item.is-active { background: var(--primary-soft); }\n.search-item .si-main { min-width: 0; flex: 1; }\n.search-item .si-name { font-size: 13px; font-weight: 550; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.search-item .si-meta { font-size: 10.5px; color: var(--text-3); font-family: var(--mono); margin-top: 1px; }\n.search-item .si-add {\n  width: 26px; height: 26px; border-radius: 7px; border: 1px solid var(--line);\n  background: #fff; color: var(--text-2); display: grid; place-items: center; flex: none;\n}\n.search-item .si-add:hover { border-color: var(--primary); color: var(--primary); background: #fff; }\n.search-empty { padding: 22px 14px; text-align: center; color: var(--text-3); font-size: 12px; }\n.search-group-label { padding: 8px 10px 4px; font-size: 10px; color: var(--text-4); letter-spacing: .8px; }\n\n/* ---------- 顶栏右侧 ---------- */\n.topbar-actions { margin-left: auto; display: flex; align-items: center; gap: 10px; flex: none; }\n.status-pill {\n  display: inline-flex; align-items: center; gap: 7px;\n  height: 30px; padding: 0 11px;\n  border: 1px solid var(--line); border-radius: 999px; background: #fff;\n  font-size: 11.5px; color: var(--text-2); transition: border-color .15s;\n}\n.status-pill:hover { border-color: var(--line-strong); }\n.status-light { width: 7px; height: 7px; border-radius: 50%; background: var(--text-4); }\n.status-pill.is-live .status-light { background: var(--down); box-shadow: 0 0 0 3px rgba(27,160,53,.13); animation: pulse 2.4s infinite; }\n.status-pill.is-demo .status-light { background: var(--warn); box-shadow: 0 0 0 3px rgba(217,119,6,.13); }\n.status-pill.is-lag .status-light { background: #5B7CFA; box-shadow: 0 0 0 3px rgba(91,124,250,.13); }\n.status-pill.is-err .status-light { background: var(--up); box-shadow: 0 0 0 3px rgba(228,57,60,.13); }\n@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .45; } }\n.updated-at { font-family: var(--mono); font-size: 11px; color: var(--text-3); white-space: nowrap; }\n.icon-btn {\n  width: 34px; height: 34px; border-radius: 9px; border: 1px solid transparent;\n  background: transparent; color: var(--text-2); display: grid; place-items: center;\n  transition: background .15s, color .15s, border-color .15s;\n}\n.icon-btn:hover { background: #F4F5F7; color: var(--text); }\n.icon-btn.is-spinning .icon { animation: spin .9s linear infinite; }\n@keyframes spin { to { transform: rotate(360deg); } }\n\n/* ---------- 通用按钮 ---------- */\n.btn {\n  display: inline-flex; align-items: center; justify-content: center; gap: 6px;\n  height: 34px; padding: 0 13px; border-radius: 8px;\n  border: 1px solid var(--line-strong); background: #fff; color: var(--text-2);\n  font-size: 12.5px; font-weight: 500; white-space: nowrap;\n  transition: border-color .15s, background .15s, color .15s, box-shadow .15s;\n}\n.btn:hover { border-color: #C9CFD8; color: var(--text); background: #FCFCFD; }\n.btn-primary { background: var(--primary); border-color: var(--primary); color: #fff; box-shadow: 0 2px 5px rgba(43,90,237,.18); }\n.btn-primary:hover { background: #244FD6; border-color: #244FD6; color: #fff; }\n.btn-soft { background: var(--primary-soft); border-color: transparent; color: var(--primary); }\n.btn-soft:hover { background: var(--primary-soft-2); color: var(--primary); border-color: transparent; }\n.btn-sm { height: 28px; padding: 0 10px; font-size: 11.5px; border-radius: 7px; }\n.btn-ghost { border-color: transparent; background: transparent; color: var(--text-2); }\n.btn-ghost:hover { background: #F4F5F7; border-color: transparent; }\n.btn-danger { color: var(--up); }\n.btn:disabled { opacity: .5; cursor: not-allowed; }\n\n/* ---------- 卡片 ---------- */\n.card {\n  background: var(--card); border: 1px solid var(--line);\n  border-radius: var(--radius); box-shadow: var(--shadow);\n  min-width: 0;\n}\n.card-head {\n  display: flex; align-items: center; gap: 10px;\n  padding: 15px 18px; min-height: 54px;\n}\n.card-head.bordered { border-bottom: 1px solid var(--line); }\n.card-title { font-size: 13.5px; font-weight: 650; letter-spacing: .2px; display: flex; align-items: center; gap: 7px; }\n.card-title .icon { color: var(--text-3); width: 16px; height: 16px; }\n.card-sub { font-size: 11px; color: var(--text-3); }\n.card-tools { margin-left: auto; display: flex; align-items: center; gap: 8px; }\n.card-body { padding: 4px 18px 18px; }\n\n/* ---------- 分段控件 ---------- */\n.seg { display: inline-flex; padding: 3px; background: #F1F3F5; border-radius: 8px; gap: 2px; }\n.seg button {\n  height: 27px; padding: 0 11px; border: 0; border-radius: 6px;\n  background: transparent; color: var(--text-3);\n  font-size: 11.5px; font-weight: 500; transition: background .15s, color .15s, box-shadow .15s;\n  white-space: nowrap;\n}\n.seg button:hover { color: var(--text); }\n.seg button.is-active { background: #fff; color: var(--text); font-weight: 600; box-shadow: 0 1px 2px rgba(16,24,40,.08); }\n.seg.seg-sm button { height: 24px; padding: 0 9px; font-size: 11px; }\n\n/* ---------- 标签 ---------- */\n.tag {\n  display: inline-flex; align-items: center; gap: 3px;\n  height: 20px; padding: 0 6px; border-radius: 5px;\n  font-size: 10.5px; font-weight: 550; line-height: 1;\n  background: var(--flat-soft); color: var(--flat);\n  white-space: nowrap;\n}\n.tag-up { background: var(--up-soft); color: var(--up); }\n.tag-down { background: var(--down-soft); color: var(--down); }\n.tag-blue { background: var(--primary-soft); color: var(--primary); }\n.tag-warn { background: var(--warn-soft); color: var(--warn); }\n.tag-outline { background: #fff; border: 1px solid var(--line); color: var(--text-3); }\n\n/* ---------- 骨架屏 ---------- */\n.skeleton { position: relative; overflow: hidden; background: #F0F2F5; border-radius: 6px; }\n.skeleton::after {\n  content: \"\"; position: absolute; inset: 0;\n  background: linear-gradient(90deg, transparent, rgba(255,255,255,.72), transparent);\n  transform: translateX(-100%); animation: shimmer 1.5s infinite;\n}\n@keyframes shimmer { 100% { transform: translateX(100%); } }\n.sk-line { height: 12px; margin: 7px 0; }\n.sk-line.w40 { width: 40%; } .sk-line.w60 { width: 60%; } .sk-line.w80 { width: 80%; }\n.sk-card { padding: 18px; }\n\n/* ---------- 空状态 / 错误 ---------- */\n.empty {\n  display: flex; flex-direction: column; align-items: center; justify-content: center;\n  text-align: center; padding: 40px 20px; color: var(--text-3); gap: 5px;\n}\n.empty-graphic {\n  width: 58px; height: 58px; border-radius: 16px; display: grid; place-items: center;\n  background: #F4F6F9; color: var(--text-4); margin-bottom: 10px;\n}\n.empty-graphic .icon { width: 26px; height: 26px; }\n.empty h3 { font-size: 14px; color: var(--text-2); font-weight: 600; }\n.empty p { font-size: 12px; max-width: 360px; line-height: 1.7; }\n.empty .btn { margin-top: 12px; }\n.error-box {\n  display: flex; align-items: center; gap: 10px;\n  padding: 12px 14px; margin: 10px 0;\n  background: #FFF7F7; border: 1px solid #FAD9D9; border-radius: 9px;\n  color: #B42318; font-size: 12px;\n}\n.error-box .icon { color: var(--up); }\n.error-box .btn { margin-left: auto; }\n\n/* ---------- Toast ---------- */\n.toast-root {\n  position: fixed; right: 22px; bottom: 22px; z-index: 200;\n  display: flex; flex-direction: column; gap: 9px; pointer-events: none;\n}\n.toast {\n  pointer-events: auto; display: flex; gap: 10px; align-items: flex-start;\n  width: 330px; padding: 12px 13px;\n  background: #fff; border: 1px solid var(--line); border-left: 3px solid var(--primary);\n  border-radius: 10px; box-shadow: var(--shadow-pop);\n  animation: toast-in .22s cubic-bezier(.22,.8,.3,1);\n}\n.toast.is-out { animation: toast-out .2s ease forwards; }\n.toast-icon { width: 26px; height: 26px; border-radius: 7px; display: grid; place-items: center; background: var(--primary-soft); color: var(--primary); flex: none; }\n.toast.is-alert { border-left-color: var(--up); }\n.toast.is-alert .toast-icon { background: var(--up-soft); color: var(--up); }\n.toast.is-success { border-left-color: var(--down); }\n.toast.is-success .toast-icon { background: var(--down-soft); color: var(--down); }\n.toast-main { flex: 1; min-width: 0; }\n.toast-title { font-size: 12.5px; font-weight: 600; }\n.toast-desc { font-size: 11.5px; color: var(--text-3); margin-top: 2px; line-height: 1.5; }\n.toast-close { border: 0; background: transparent; color: var(--text-4); padding: 2px; line-height: 0; }\n.toast-close:hover { color: var(--text-2); }\n@keyframes toast-in { from { opacity: 0; transform: translateY(8px) scale(.98); } }\n@keyframes toast-out { to { opacity: 0; transform: translateY(6px); } }\n\n/* ---------- 遮罩 / 弹层 ---------- */\n.overlay {\n  position: fixed; inset: 0; z-index: 100;\n  background: rgba(17, 24, 39, .28);\n  opacity: 0; transition: opacity .2s; backdrop-filter: blur(1px);\n}\n.overlay.is-open { opacity: 1; }\n.modal-backdrop {\n  position: fixed; inset: 0; z-index: 150;\n  background: rgba(17, 24, 39, .26);\n  display: flex; align-items: center; justify-content: center; padding: 24px;\n  animation: fade-in .16s ease; backdrop-filter: blur(1px);\n}\n@keyframes fade-in { from { opacity: 0; } }\n.modal {\n  width: 560px; max-width: 100%; max-height: 88vh; display: flex; flex-direction: column;\n  background: #fff; border-radius: 14px; box-shadow: var(--shadow-pop);\n  animation: modal-in .2s cubic-bezier(.22,.8,.3,1); overflow: hidden;\n}\n@keyframes modal-in { from { transform: translateY(10px) scale(.985); opacity: .6; } }\n.modal-head { display: flex; align-items: center; gap: 10px; padding: 17px 20px; border-bottom: 1px solid var(--line); }\n.modal-head h2 { font-size: 15px; font-weight: 650; }\n.modal-head .icon-btn { margin-left: auto; }\n.modal-body { padding: 18px 20px; overflow-y: auto; }\n.modal-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 13px 20px; border-top: 1px solid var(--line); background: #FAFBFC; }\n\n/* ---------- 表格通用 ---------- */\n.table-wrap { overflow-x: auto; }\ntable.data { width: 100%; border-collapse: separate; border-spacing: 0; }\ntable.data th {\n  position: sticky; top: 0; z-index: 2;\n  padding: 10px 10px; text-align: right;\n  font-size: 10.5px; font-weight: 500; color: var(--text-3);\n  background: #FAFBFC; border-bottom: 1px solid var(--line);\n  white-space: nowrap; user-select: none;\n}\ntable.data th:first-child, table.data td:first-child { text-align: left; padding-left: 18px; }\ntable.data th:last-child, table.data td:last-child { padding-right: 18px; }\ntable.data td {\n  padding: 11px 10px; text-align: right; font-size: 12.5px;\n  border-bottom: 1px solid #F2F3F5; white-space: nowrap;\n}\ntable.data tbody tr:last-child td { border-bottom: 0; }\ntable.data tbody tr { transition: background .12s; }\ntable.data tbody tr:hover { background: #FAFBFD; }\ntable.data th.sortable { cursor: pointer; }\ntable.data th.sortable:hover { color: var(--text-2); }\n.th-sort { display: inline-flex; align-items: center; gap: 3px; }\n.th-sort .icon { width: 11px; height: 11px; opacity: .45; }\nth.is-sorted .th-sort { color: var(--primary); font-weight: 600; }\nth.is-sorted .icon { opacity: 1; }\n\n/* ---------- 行内小标签 ---------- */\n.dot { display: inline-block; width: 5px; height: 5px; border-radius: 50%; background: currentColor; vertical-align: 2px; margin-right: 4px; }\n.divider { height: 1px; background: #F2F3F5; margin: 12px 0; }\n.hint { font-size: 11px; color: var(--text-4); }\n.hidden { display: none !important; }\n.nowrap { white-space: nowrap; }\n\n/* ---------- 表单 ---------- */\n.field { display: flex; flex-direction: column; gap: 6px; }\n.field > label { font-size: 12px; color: var(--text-2); font-weight: 550; }\n.input, .select, .textarea {\n  width: 100%; height: 36px; padding: 0 11px;\n  border: 1px solid var(--line-strong); border-radius: 8px; background: #fff;\n  outline: none; font-size: 12.5px; transition: border-color .15s, box-shadow .15s;\n}\n.textarea { height: auto; min-height: 96px; padding: 9px 11px; resize: vertical; line-height: 1.65; }\n.input:focus, .select:focus, .textarea:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(43,90,237,.1); }\n.check { display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; color: var(--text-2); cursor: pointer; }\n.check input { width: 15px; height: 15px; accent-color: var(--primary); cursor: pointer; }\n.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }\n.form-hint { font-size: 11px; color: var(--text-4); line-height: 1.5; }\n\n/* ---------- 响应式 ---------- */\n@media (max-width: 1180px) {\n  :host, .iw-panel-root { --sidebar-w: 76px; }\n  .brand { padding: 0; justify-content: center; }\n  .brand-copy, .nav-label, .nav-item span, .nav-count, .sidebar-foot { display: none; }\n  .nav { padding: 12px 10px; }\n  .nav-item { justify-content: center; padding: 0; height: 44px; }\n  .nav-item.is-active::before { left: -10px; }\n  .topbar { padding: 0 20px; gap: 14px; }\n  .topbar-title { min-width: 0; }\n  .topbar-title p { display: none; }\n  .search { width: min(320px, 36vw); }\n  .view-root { padding: 18px 20px 34px; }\n}\n@media (max-width: 900px) {\n  :host, .iw-panel-root { --sidebar-w: 0px; --topbar-h: 60px; }\n  .sidebar {\n    top: auto; bottom: 0; right: 0; width: 100%; height: 58px;\n    flex-direction: row; border-right: 0; border-top: 1px solid var(--line); z-index: 90;\n  }\n  .brand, .sidebar-foot { display: none; }\n  .nav { display: flex; padding: 5px 8px; gap: 2px; }\n  .nav-item { flex: 1; height: 46px; margin: 0; flex-direction: column; gap: 2px; font-size: 9.5px; }\n  .nav-item span { display: block; }\n  .nav-item.is-active::before { left: 30%; right: 30%; top: -5px; bottom: auto; width: auto; height: 3px; border-radius: 0 0 3px 3px; }\n  .main-shell { margin-left: 0; padding-bottom: 58px; }\n  .topbar { padding: 0 14px; gap: 10px; }\n  .topbar-title { display: none; }\n  .search { width: 100%; flex: 1; }\n  .updated-at, .search kbd { display: none; }\n  .view-root { padding: 14px 12px 26px; }\n  .topbar-actions { gap: 4px; }\n  .status-pill { padding: 0 9px; }\n  .status-text { font-size: 11px; }\n}\n@media (max-width: 560px) {\n  .status-text { display: none; }\n  .status-pill { padding: 0 8px; }\n  .form-row { grid-template-columns: 1fr; }\n}\n\n/* ============================================================\n   投资工作台 · 视图层\n   ============================================================ */\n\n/* ---------- 页面头 ---------- */\n.view-head { display: flex; align-items: flex-end; gap: 16px; margin-bottom: 16px; }\n.vh-left h2 { font-size: 16px; font-weight: 650; letter-spacing: .2px; }\n.vh-left p { font-size: 11.5px; color: var(--text-3); margin-top: 3px; }\n.vh-actions { margin-left: auto; display: flex; align-items: center; justify-content: flex-end; gap: 10px; flex-wrap: wrap; }\n.vh-time { font-family: var(--mono); font-size: 10.5px; color: var(--text-4); }\n\n/* ---------- 数据提示条 ---------- */\n.data-banner {\n  display: flex; align-items: center; gap: 9px;\n  padding: 9px 13px; margin-bottom: 14px;\n  border: 1px solid #FBE4C0; background: var(--warn-soft); border-radius: 9px;\n  font-size: 11.5px; color: #92500B;\n}\n.data-banner .icon { width: 15px; height: 15px; flex: none; }\n.data-banner .btn { margin-left: auto; }\n.data-banner.is-live { border-color: #D8EADB; background: #F2FAF4; color: #1B7A35; }\n\n/* ---------- 指数卡片 ---------- */\n.index-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }\n.index-card {\n  position: relative; padding: 14px 15px 8px; overflow: hidden; cursor: pointer;\n  transition: box-shadow .18s, transform .18s, border-color .18s;\n}\n.index-card:hover { box-shadow: 0 4px 14px rgba(16,24,40,.09); border-color: #C9D6FA; transform: translateY(-1px); }\n.index-card:active { transform: translateY(0); }\n.index-card::after {\n  content: \"\"; position: absolute; left: 0; top: 0; bottom: 0; width: 3px;\n  background: var(--flat); opacity: .9;\n}\n.index-card.tone-up::after { background: var(--up); }\n.index-card.tone-down::after { background: var(--down); }\n.ic-top { display: flex; align-items: flex-start; gap: 6px; }\n.ic-name { font-size: 13px; font-weight: 600; letter-spacing: .1px; }\n.ic-code { font-family: var(--mono); font-size: 9.5px; color: var(--text-4); margin-top: 2px; }\n.ic-market { margin-left: auto; font-size: 9px; color: var(--text-4); border: 1px solid var(--line); border-radius: 4px; padding: 0 4px; line-height: 16px; }\n.ic-price-row { display: flex; align-items: baseline; gap: 8px; margin-top: 7px; }\n.ic-price { font-size: clamp(20px, 1.75vw, 25px); font-weight: 600; letter-spacing: -.4px; font-family: var(--mono); font-variant-numeric: tabular-nums; line-height: 1.15; }\n.ic-pct { font-family: var(--mono); font-size: 12px; font-weight: 600; white-space: nowrap; }\n.ic-sub { display: flex; align-items: center; justify-content: space-between; margin-top: 3px; font-size: 10px; color: var(--text-3); gap: 4px; }\n.ic-sub b { font-family: var(--mono); font-weight: 500; }\n.ic-spark { height: 58px; margin: 4px -7px -2px; position: relative; }\n.ic-spark canvas { display: block; width: 100%; height: 100%; }\n.ic-spark-label {\n  position: absolute; right: 8px; top: 2px; font-size: 8.5px; color: var(--text-4);\n  font-family: var(--mono); letter-spacing: .3px; pointer-events: none;\n}\n.ic-open {\n  position: absolute; right: 8px; bottom: 3px; font-size: 9px; color: var(--text-4);\n  opacity: 0; transition: opacity .15s; pointer-events: none;\n}\n.index-card:hover .ic-open { opacity: 1; color: var(--primary); }\n.ic-open i { font-style: normal; margin-left: 2px; font-family: var(--mono); }\n.ic-foot { display: flex; justify-content: space-between; font-size: 9.5px; color: var(--text-4); margin-top: 2px; }\n.ic-skel { height: 132px; padding: 16px; display: flex; flex-direction: column; gap: 9px; }\n\n/* ---------- 一句话市场特征 ---------- */\n.feature-bar {\n  display: flex; align-items: center; gap: 11px; margin-top: 12px;\n  padding: 11px 15px; border: 1px solid #DCE4FF; border-radius: 11px;\n  background: linear-gradient(100deg, #F2F5FF 0%, #F8FAFF 55%, #FCFDFF 100%);\n  position: relative; overflow: hidden;\n}\n.feature-bar::before {\n  content: \"\"; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--primary); opacity: .75;\n}\n.feature-icon {\n  width: 26px; height: 26px; border-radius: 8px; flex: none;\n  display: grid; place-items: center; background: #fff; color: var(--primary);\n  box-shadow: 0 1px 3px rgba(43,90,237,.16);\n}\n.feature-icon .icon { width: 15px; height: 15px; }\n.feature-main { min-width: 0; flex: 1; }\n.feature-label { font-size: 9.5px; color: #6B7DC0; letter-spacing: .8px; font-weight: 600; }\n.feature-text { font-size: 12.5px; color: #26356E; font-weight: 550; line-height: 1.6; margin-top: 1px; }\n.feature-rules { font-size: 9.5px; color: #8593C4; font-family: var(--mono); white-space: nowrap; align-self: flex-start; margin-top: 3px; }\n\n/* ---------- 总览网格 ---------- */\n.overview-grid { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); gap: 12px; margin-top: 12px; }\n.overview-grid .card { height: 100%; }\n.senti-top { display: flex; align-items: center; gap: 18px; padding: 4px 0 10px; }\n.senti-count { display: flex; align-items: baseline; gap: 6px; }\n.senti-count b { font-family: var(--mono); font-size: 26px; font-weight: 650; letter-spacing: -.6px; }\n.senti-count span { font-size: 10.5px; color: var(--text-3); }\n.senti-divider { width: 1px; height: 30px; background: var(--line); }\n.breadth-bar { display: flex; height: 11px; border-radius: 6px; overflow: hidden; background: #F1F3F5; }\n.breadth-bar .bb-up { background: linear-gradient(90deg, #E4393C, #F0686B); }\n.breadth-bar .bb-flat { background: #D9DEE5; }\n.breadth-bar .bb-down { background: linear-gradient(90deg, #4FBE6B, #1BA035); }\n.breadth-legend { display: flex; justify-content: space-between; margin-top: 7px; font-size: 10px; color: var(--text-3); }\n.breadth-legend i { display: inline-block; width: 7px; height: 7px; border-radius: 2px; margin-right: 4px; vertical-align: 0; }\n.stat-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 10px; margin-top: 12px; }\n.stat {\n  padding: 9px 11px; background: #FAFBFC; border: 1px solid #F1F3F5; border-radius: 9px;\n  min-width: 0;\n}\n.stat-label { font-size: 10px; color: var(--text-3); display: flex; align-items: center; gap: 4px; }\n.stat-value { font-family: var(--mono); font-size: 16px; font-weight: 600; margin-top: 2px; font-variant-numeric: tabular-nums; letter-spacing: -.3px; }\n.stat-value small { font-size: 10px; color: var(--text-3); font-weight: 400; margin-left: 2px; }\n.stat-delta { font-size: 10px; color: var(--text-3); margin-top: 1px; font-family: var(--mono); }\n.stat-delta.up { color: var(--up); background: none; }\n.stat-delta.down { color: var(--down); background: none; }\n\n/* ---------- Treemap ---------- */\n.treemap-card { margin-top: 12px; }\n.treemap { position: relative; height: 376px; margin: 0 2px; border-radius: 8px; overflow: hidden; background: #F7F8FA; }\n.tm-cell {\n  position: absolute; border: 2px solid #fff; border-radius: 6px;\n  padding: 7px 8px; overflow: hidden; cursor: default;\n  transition: filter .14s, box-shadow .14s;\n  display: flex; flex-direction: column; gap: 1px;\n}\n.tm-cell:hover { filter: brightness(1.05); box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.9), 0 3px 10px rgba(16,24,40,.14); z-index: 3; }\n.tm-name { font-size: 11px; font-weight: 600; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.tm-pct { font-family: var(--mono); font-size: 10.5px; font-weight: 600; }\n.tm-meta { font-family: var(--mono); font-size: 9px; opacity: .7; margin-top: auto; white-space: nowrap; overflow: hidden; }\n.tm-cell.is-tiny { padding: 4px 5px; }\n.tm-cell.is-tiny .tm-name { font-size: 9.5px; }\n.tm-cell.is-tiny .tm-pct, .tm-cell.is-tiny .tm-meta { display: none; }\n.treemap-foot { display: flex; align-items: center; gap: 12px; padding: 9px 2px 0; font-size: 10px; color: var(--text-4); }\n.tm-scale { display: flex; align-items: center; gap: 4px; }\n.tm-gradient { width: 130px; height: 7px; border-radius: 4px; background: linear-gradient(90deg, #1BA035, #CFE8D4 45%, #F2F3F5 50%, #F6D3D3 55%, #E4393C); }\n.treemap-foot .spacer { margin-left: auto; }\n\n/* ---------- 自选工具栏 ---------- */\n.watch-toolbar { display: flex; align-items: center; gap: 10px; padding: 9px 12px; flex-wrap: wrap; }\n.group-tabs { display: flex; gap: 2px; padding: 3px; background: #F3F4F6; border-radius: 9px; }\n.group-tab {\n  height: 29px; padding: 0 11px; border: 0; border-radius: 7px; background: transparent;\n  color: var(--text-2); font-size: 12px; font-weight: 500; display: inline-flex; align-items: center; gap: 6px;\n  transition: background .15s, color .15s, box-shadow .15s;\n}\n.group-tab:hover { color: var(--text); }\n.group-tab.is-active { background: #fff; color: var(--text); font-weight: 600; box-shadow: 0 1px 2px rgba(16,24,40,.09); }\n.group-tab em { font-style: normal; font-family: var(--mono); font-size: 10px; color: var(--text-4); }\n.group-tab.is-active em { color: var(--primary); }\n.watch-tools { margin-left: auto; display: flex; align-items: center; gap: 7px; }\n.watch-filter { position: relative; }\n.watch-filter .icon { position: absolute; left: 9px; top: 50%; transform: translateY(-50%); width: 14px; height: 14px; color: var(--text-4); }\n.watch-filter input {\n  width: 168px; height: 31px; padding: 0 10px 0 29px;\n  border: 1px solid var(--line); border-radius: 7px; background: #FAFBFC; outline: none; font-size: 11.5px;\n}\n.watch-filter input:focus { border-color: var(--primary); background: #fff; }\n.table-card { margin-top: 12px; overflow: hidden; }\n.table-card .data th:first-child, .table-card .data td:first-child { padding-left: 12px; }\n.table-card .data th:last-child, .table-card .data td:last-child { padding-right: 14px; }\n.wl-table th { padding-top: 9px; padding-bottom: 9px; }\n.wl-table td { height: 50px; }\n.wl-row { cursor: pointer; }\n.wl-row.is-dragging { opacity: .4; background: #F7F8FA; }\n.wl-row.is-drag-over td { box-shadow: inset 0 2px 0 var(--primary); }\n.wl-row.is-anomaly td { background: #FFFDFD; }\n.wl-row.is-anomaly.tone-down td { background: #FCFEFC; }\n.wl-row.is-anomaly:hover td { background: #FBF9FE; }\n.wl-grip { width: 18px; display: inline-grid; place-items: center; color: #C9CFD8; cursor: grab; opacity: 0; transition: opacity .12s; }\n.wl-row:hover .wl-grip { opacity: 1; }\n.wl-grip:active { cursor: grabbing; }\n.wl-name-cell { display: flex; align-items: center; gap: 8px; text-align: left; }\n.wl-name-main { min-width: 0; }\n.wl-name-main b { display: block; font-size: 12.5px; font-weight: 600; line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 120px; }\n.wl-name-main span { display: block; font-family: var(--mono); font-size: 9.5px; color: var(--text-4); margin-top: 1px; }\n.wl-flags { display: inline-flex; gap: 3px; align-items: center; }\n.flag {\n  width: 17px; height: 17px; border-radius: 5px; display: inline-grid; place-items: center;\n  font-size: 9px; font-weight: 700; line-height: 1; border: 1px solid transparent;\n}\n.flag-up { background: var(--up-soft); color: var(--up); border-color: #F8D4D5; }\n.flag-down { background: var(--down-soft); color: var(--down); border-color: #CFE8D5; }\n.flag-vol { background: #FFF4E5; color: #C77700; border-color: #FBE2BE; }\n.flag-ma { background: var(--primary-soft); color: var(--primary); border-color: #D6E0FF; }\n.flag-ext { background: #F5EEFF; color: #7C4DDB; border-color: #E6D8FA; }\n.flag-neutral { background: #F1F3F5; color: var(--text-3); }\n.wl-empty-hint { font-size: 9.5px; color: var(--up); margin-left: 4px; }\ntd.wl-flags-cell { width: 1%; padding-left: 4px; }\n.wl-num { font-family: var(--mono); font-variant-numeric: tabular-nums; }\n.wl-sub { color: var(--text-4); font-size: 10px; }\n.wl-price { font-weight: 600; }\n.wl-sort-hint { font-size: 10px; color: var(--text-3); display: inline-flex; align-items: center; gap: 5px; }\n.wl-sort-hint button { border: 0; background: none; color: var(--primary); font-size: 10px; padding: 0; }\n.wl-metrics-loading { color: var(--text-4); font-family: var(--mono); }\n\n/* ---------- 自选空状态 ---------- */\n.watch-empty { padding: 58px 20px; }\n\n/* ---------- 个股抽屉 ---------- */\n.drawer-backdrop { position: fixed; inset: 0; background: rgba(17,24,39,.3); z-index: 110; opacity: 0; transition: opacity .22s; }\n.drawer-backdrop.is-open { opacity: 1; }\n.drawer {\n  position: fixed; top: 0; right: 0; bottom: 0; width: min(880px, 94vw); z-index: 120;\n  background: #fff; box-shadow: -24px 0 60px rgba(16,24,40,.16);\n  transform: translateX(101%); transition: transform .26s cubic-bezier(.22,.8,.3,1);\n  display: flex; flex-direction: column;\n}\n.drawer.is-open { transform: none; }\n.drawer-head { padding: 18px 24px 14px; border-bottom: 1px solid var(--line); background: #fff; }\n.dh-top { display: flex; align-items: flex-start; gap: 14px; }\n.dh-id { min-width: 0; }\n.dh-name { font-size: 20px; font-weight: 650; letter-spacing: .2px; line-height: 1.25; display: flex; align-items: center; gap: 8px; }\n.dh-name .tag { transform: translateY(1px); }\n.dh-code { font-family: var(--mono); font-size: 10.5px; color: var(--text-3); margin-top: 4px; display: flex; gap: 10px; flex-wrap: wrap; }\n.dh-price { margin-left: auto; text-align: right; flex: none; }\n.dh-price b { font-family: var(--mono); font-size: 28px; font-weight: 600; letter-spacing: -.6px; line-height: 1.1; }\n.dh-price .dh-change { font-family: var(--mono); font-size: 12.5px; font-weight: 600; margin-top: 2px; }\n.dh-actions { display: flex; gap: 4px; margin-left: 6px; }\n.dh-meta { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-top: 12px; font-size: 10.5px; color: var(--text-3); }\n.dh-meta b { color: var(--text-2); font-family: var(--mono); font-weight: 500; }\n.drawer-close { position: absolute; top: 16px; right: 18px; }\n.drawer-body { flex: 1; overflow-y: auto; padding: 16px 24px 40px; scroll-behavior: smooth; }\n.chart-card { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }\n.chart-toolbar { display: flex; align-items: center; gap: 8px; padding: 7px 10px; background: #FAFBFC; border-bottom: 1px solid var(--line); }\n.chart-toolbar .spacer { margin-left: auto; }\n.chart-legend { display: flex; gap: 10px; font-size: 9.5px; color: var(--text-3); font-family: var(--mono); }\n.chart-legend i { display: inline-block; width: 9px; height: 2px; margin-right: 3px; vertical-align: 3px; border-radius: 1px; }\n.chart-wrap { position: relative; height: 372px; }\n.chart-wrap canvas { display: block; width: 100%; height: 100%; cursor: crosshair; }\n.chart-loading { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(255,255,255,.72); font-size: 11px; color: var(--text-3); z-index: 2; }\n.chart-levels-legend { display: flex; gap: 8px; flex-wrap: wrap; padding: 8px 12px 10px; border-top: 1px solid #F2F3F5; background: #FCFCFD; }\n.level-pill { display: inline-flex; align-items: center; gap: 5px; font-size: 10px; color: var(--text-2); padding: 2px 7px; background: #fff; border: 1px solid var(--line); border-radius: 5px; font-family: var(--mono); }\n.level-pill i { width: 8px; height: 0; border-top: 2px dashed currentColor; display: inline-block; }\n.section { margin-top: 20px; }\n.section-head { display: flex; align-items: center; gap: 8px; margin-bottom: 9px; }\n.section-title { font-size: 13px; font-weight: 650; display: flex; align-items: center; gap: 6px; }\n.section-title .icon { width: 15px; height: 15px; color: var(--text-3); }\n.section-tools { margin-left: auto; display: flex; gap: 8px; align-items: center; }\n.rule-disclaimer {\n  display: flex; align-items: center; gap: 6px; padding: 6px 10px; margin-bottom: 9px;\n  border: 1px solid #FBE4C0; background: #FFF9EE; border-radius: 7px;\n  font-size: 10.5px; color: #9A5B0C; line-height: 1.5;\n}\n.rule-disclaimer .icon { width: 13px; height: 13px; flex: none; }\n.factor-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }\n.factor-group { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; background: #fff; }\n.fg-head { display: flex; align-items: center; gap: 6px; padding: 7px 11px; background: #FAFBFC; border-bottom: 1px solid var(--line); font-size: 11px; font-weight: 600; }\n.fg-head .icon { width: 13px; height: 13px; color: var(--text-3); }\n.fg-head em { margin-left: auto; font-style: normal; font-size: 9.5px; color: var(--text-4); font-family: var(--mono); }\n.fg-body { padding: 2px 0; }\n.factor { padding: 8px 11px; border-bottom: 1px dashed #F0F2F5; }\n.factor:last-child { border-bottom: 0; }\n.factor-top { display: flex; align-items: center; gap: 5px; }\n.f-dir { font-size: 9px; font-weight: 700; padding: 0 4px; line-height: 15px; border-radius: 4px; letter-spacing: .2px; }\n.f-dir.up { background: var(--up-soft); color: var(--up); }\n.f-dir.down { background: var(--down-soft); color: var(--down); }\n.f-dir.flat { background: #F1F3F5; color: var(--text-3); }\n.f-stars { font-size: 9px; letter-spacing: 1.5px; color: #F0A020; margin-left: 2px; }\n.f-stars .off { color: #E5E8ED; }\n.f-time { margin-left: auto; font-size: 9px; color: var(--text-4); font-family: var(--mono); }\n.factor-title { font-size: 11px; color: var(--text); line-height: 1.55; margin-top: 4px; }\n.factor-basis { font-size: 9.5px; color: var(--text-3); font-family: var(--mono); line-height: 1.55; margin-top: 2px; word-break: break-word; }\n.factor-meta { display: flex; gap: 8px; font-size: 9px; color: var(--text-4); margin-top: 3px; }\n.factor-empty { padding: 12px 11px; font-size: 10.5px; color: var(--text-4); }\n.key-levels { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; }\n.level-chip { padding: 7px 10px; background: #FAFBFC; border: 1px solid var(--line); border-radius: 8px; min-width: 0; }\n.level-chip label { display: flex; align-items: center; gap: 4px; font-size: 9.5px; color: var(--text-3); }\n.level-chip label i { width: 7px; height: 0; border-top: 2px dashed currentColor; }\n.level-chip b { display: block; font-family: var(--mono); font-size: 13px; font-weight: 600; margin-top: 1px; }\n.level-chip small { font-size: 9px; color: var(--text-4); font-family: var(--mono); }\n.news-list { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }\n.news-item { display: flex; gap: 10px; padding: 10px 12px; border-bottom: 1px solid #F2F3F5; transition: background .12s; }\n.news-item:last-child { border-bottom: 0; }\n.news-item:hover { background: #FAFBFF; }\n.news-dot { width: 5px; height: 5px; border-radius: 50%; background: #D6DAE1; margin-top: 7px; flex: none; }\n.news-main { flex: 1; min-width: 0; }\n.news-title { font-size: 11.5px; line-height: 1.6; color: var(--text); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }\n.news-item:hover .news-title { color: var(--primary); }\n.news-meta { display: flex; gap: 8px; font-size: 9.5px; color: var(--text-4); margin-top: 3px; }\n.news-arrow { color: var(--text-4); align-self: center; opacity: 0; transition: opacity .12s; }\n.news-item:hover .news-arrow { opacity: 1; }\n.note-box { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }\n.note-area { display: block; width: 100%; min-height: 104px; border: 0; outline: none; resize: vertical; padding: 11px 13px; font-size: 12px; line-height: 1.75; color: var(--text); background: #fff; font-family: var(--sans); }\n.note-area::placeholder { color: var(--text-4); }\n.note-foot { display: flex; align-items: center; justify-content: space-between; padding: 6px 11px; background: #FAFBFC; border-top: 1px solid var(--line); font-size: 9.5px; color: var(--text-4); }\n.note-foot .saved { color: var(--down); }\n\n.switch { position: relative; display: inline-block; width: 30px; height: 17px; flex: none; }\n.switch input { opacity: 0; width: 0; height: 0; }\n.switch span { position: absolute; inset: 0; border-radius: 9px; background: #D9DEE5; transition: background .18s; cursor: pointer; }\n.switch span::after { content: \"\"; position: absolute; width: 13px; height: 13px; border-radius: 50%; background: #fff; left: 2px; top: 2px; transition: transform .18s; box-shadow: 0 1px 2px rgba(0,0,0,.15); }\n.switch input:checked + span { background: var(--primary); }\n.switch input:checked + span::after { transform: translateX(13px); }\n/* ---------- 设置弹层 ---------- */\n.settings-section { margin-bottom: 20px; }\n.settings-section:last-child { margin-bottom: 4px; }\n.settings-title { font-size: 11px; font-weight: 650; color: var(--text-2); letter-spacing: .4px; margin-bottom: 9px; display: flex; align-items: center; gap: 6px; }\n.settings-title .icon { width: 14px; height: 14px; color: var(--text-3); }\n.settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }\n.setting-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px dashed #F2F3F5; }\n.setting-row:last-child { border-bottom: 0; }\n.setting-row .sr-main { flex: 1; }\n.setting-row .sr-title { font-size: 12px; font-weight: 500; }\n.setting-row .sr-desc { font-size: 10px; color: var(--text-4); margin-top: 1px; line-height: 1.5; }\n.number-input { width: 82px; height: 31px; padding: 0 8px; border: 1px solid var(--line-strong); border-radius: 7px; font-family: var(--mono); font-size: 12px; outline: none; text-align: right; }\n.number-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(43,90,237,.1); }\n.settings-note { font-size: 10.5px; color: var(--text-4); line-height: 1.7; padding: 8px 10px; background: #FAFBFC; border-radius: 7px; }\n.settings-about { font-size: 10.5px; color: var(--text-3); line-height: 1.8; }\n.settings-about code { font-family: var(--mono); font-size: 10px; background: #F1F3F5; padding: 1px 4px; border-radius: 3px; }\n\n/* ---------- 添加自选弹层 ---------- */\n.add-tabs { display: flex; gap: 2px; padding: 3px; background: #F3F4F6; border-radius: 8px; margin-bottom: 14px; }\n.add-tabs button { flex: 1; height: 29px; border: 0; border-radius: 6px; background: transparent; font-size: 11.5px; color: var(--text-3); }\n.add-tabs button.is-active { background: #fff; color: var(--text); font-weight: 600; box-shadow: 0 1px 2px rgba(16,24,40,.08); }\n.add-search { position: relative; }\n.add-results { border: 1px solid var(--line); border-radius: 8px; margin-top: 8px; max-height: 230px; overflow-y: auto; }\n.add-result { display: flex; align-items: center; gap: 8px; width: 100%; padding: 8px 10px; border: 0; border-bottom: 1px solid #F3F4F6; background: #fff; text-align: left; }\n.add-result:last-child { border-bottom: 0; }\n.add-result:hover { background: var(--primary-soft); }\n.add-result .ar-name { font-size: 12px; font-weight: 550; }\n.add-result .ar-code { font-family: var(--mono); font-size: 9.5px; color: var(--text-4); margin-top: 1px; }\n.add-result .ar-add { margin-left: auto; color: var(--primary); font-size: 10.5px; }\n.selected-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }\n.sel-chip { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 7px; border-radius: 6px; background: var(--primary-soft); color: var(--primary); font-size: 10.5px; }\n.sel-chip button { border: 0; background: none; color: inherit; padding: 0; line-height: 0; }\n.batch-hint { font-size: 10px; color: var(--text-4); line-height: 1.6; margin-top: 6px; }\n\n/* ---------- 悬浮提示 ---------- */\n.hover-tip {\n  position: fixed; z-index: 300; pointer-events: none;\n  background: rgba(29,33,41,.94); color: #fff; border-radius: 7px;\n  padding: 7px 9px; font-size: 10.5px; line-height: 1.6;\n  box-shadow: 0 6px 20px rgba(0,0,0,.2); max-width: 260px;\n  transform: translate(-50%, -100%); opacity: 0; transition: opacity .1s;\n}\n.hover-tip.is-on { opacity: 1; }\n.hover-tip b { font-family: var(--mono); }\n.hover-tip .ht-row { display: flex; justify-content: space-between; gap: 14px; }\n.hover-tip .ht-row span:first-child { color: #AEB6C4; }\n\n/* ---------- 响应式 ---------- */\n@media (max-width: 1400px) {\n  .index-grid { gap: 10px; }\n  .ic-price { font-size: 21px; }\n}\n@media (max-width: 1240px) {\n  .index-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }\n  .index-card:nth-child(4), .index-card:nth-child(5) { grid-column: span 1; }\n  .overview-grid { grid-template-columns: 1fr; }\n}\n@media (max-width: 1024px) {\n}\n@media (max-width: 780px) {\n  .index-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n  .index-card:nth-child(5) { grid-column: span 2; }\n  .index-card { padding: 12px 12px 7px; }\n  .ic-price { font-size: 19px; }\n  .ic-price-row { gap: 5px; }\n  .ic-pct { font-size: 10.5px; }\n  .ic-sub { font-size: 9.5px; }\n  .ic-spark { height: 50px; }\n  .treemap { height: 320px; }\n  .factor-grid { grid-template-columns: 1fr; }\n  .key-levels { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n  .drawer { width: 100%; }\n  .drawer-body { padding: 14px 15px 32px; }\n  .drawer-head { padding: 15px 16px 12px; }\n  .chart-wrap { height: 320px; }\n  .view-head { flex-wrap: wrap; gap: 8px; }\n  .vh-actions { margin-left: 0; width: 100%; }\n  .watch-tools { width: 100%; margin-left: 0; }\n  .watch-filter { flex: 1; }\n  .watch-filter input { width: 100%; }\n  .form-row, .settings-grid { grid-template-columns: 1fr; }\n  .toast { width: min(330px, calc(100vw - 28px)); }\n  .toast-root { right: 14px; bottom: 74px; }\n  .table-card { border-radius: 10px; }\n  .wl-table { min-width: 780px; }\n}\n\n/* ---------- 补充：总览情绪区 / 自选行 / 分析表 ---------- */\n.senti-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.22fr); gap: 24px; padding-top: 4px; align-items: start; }\n.senti-left { min-width: 0; }\n.senti-count b { line-height: 1.15; }\n.breadth-legend { gap: 10px; flex-wrap: wrap; }\n.breadth-legend span { white-space: nowrap; }\n.index-card.is-focus { box-shadow: 0 0 0 2px var(--primary), 0 8px 20px rgba(43,90,237,.13); }\n\n.wl-name-cell { min-width: 0; }\n.wl-name-main { flex: 0 1 auto; }\n.wl-del {\n  width: 20px; height: 20px; padding: 0; margin-left: 2px; flex: none;\n  border: 0; border-radius: 5px; background: transparent; color: var(--text-4);\n  display: grid; place-items: center; opacity: 0; transition: opacity .12s, background .12s, color .12s;\n}\n.wl-row:hover .wl-del { opacity: 1; }\n.wl-del:hover { background: var(--up-soft); color: var(--up); }\n.th-arrow { font-style: normal; font-size: 8.5px; color: var(--text-4); margin-left: 1px; }\nth.is-sorted .th-arrow { color: var(--primary); }\n.wl-foot {\n  display: flex; justify-content: space-between; align-items: center; gap: 12px;\n  padding: 8px 14px; border-top: 1px solid var(--line); background: #FAFBFC;\n  font-size: 10px; color: var(--text-3);\n}\n.tech-state.up { background: var(--up-soft); color: var(--up); }\n.tech-state.down { background: var(--down-soft); color: var(--down); }\n.tech-state.flat { background: var(--flat-soft); color: var(--text-3); }\n.analysis-foot { display: flex; align-items: center; gap: 5px; }\n.modal .field { margin-bottom: 12px; }\n.modal .field:last-child { margin-bottom: 0; }\n.rank-row .dot { width: 5px; height: 5px; }\n\n@media (max-width: 1000px) {\n  .senti-layout { grid-template-columns: 1fr; gap: 14px; }\n}\n@media (max-width: 780px) {\n  .wl-foot { flex-direction: column; align-items: flex-start; gap: 3px; }\n}\n\n.group-tab.group-add { width: 30px; padding: 0; justify-content: center; color: var(--text-3); flex: none; }\n.group-tab.group-add:hover { background: #EAECEF; color: var(--text); }\n\n@media (max-width: 780px) {\n  .feature-bar { flex-wrap: wrap; align-items: flex-start; padding: 10px 12px; gap: 8px; }\n  .feature-main { flex: 1 1 calc(100% - 40px); }\n  .feature-rules { display: none; }\n  .feature-text { font-size: 11.5px; line-height: 1.65; }\n  .feature-icon { width: 24px; height: 24px; }\n  .feature-label { font-size: 9px; }\n  .card-head { padding: 13px 14px; }\n  .card-body { padding: 4px 14px 14px; }\n}\n\n/* ---------- 技术面 / 投资价值分析 ---------- */\n.val-wrap { display: flex; flex-direction: column; gap: 12px; }\n.val-head { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px; background: #FAFBFC; }\n.val-score { flex: none; width: 64px; text-align: center; padding: 6px 4px; border-radius: 8px; background: #fff; border: 1px solid var(--line); }\n.val-score b { display: block; font-family: var(--mono); font-size: 22px; line-height: 1.1; letter-spacing: -.5px; }\n.val-score span { display: block; font-size: 9px; color: var(--text-3); margin-top: 2px; }\n.val-score.is-good b { color: var(--up); }\n.val-score.is-mid b { color: #C77700; }\n.val-score.is-low b { color: var(--down); }\n.val-score.is-na b { color: var(--text-4); }\n.val-verdict { flex: 1; min-width: 0; }\n.val-verdict-title { font-size: 12.5px; font-weight: 650; color: var(--text); }\n.val-verdict-sub { font-size: 10.5px; color: var(--text-3); line-height: 1.65; margin-top: 3px; }\n.val-scores { display: flex; gap: 6px; flex: none; }\n.val-scores .val-score { width: 52px; }\n.val-scores .val-score b { font-size: 17px; }\n.val-flags { display: flex; flex-wrap: wrap; gap: 5px; }\n.val-flag { font-size: 9.5px; padding: 2px 7px; border-radius: 4px; background: var(--warn-soft); color: #9A5B0C; border: 1px solid #FBE4C0; }\n.val-block { border: 1px solid var(--line); border-radius: 9px; overflow: hidden; background: #fff; }\n.val-block-title { display: flex; align-items: center; justify-content: space-between; padding: 8px 11px; background: #FAFBFC; border-bottom: 1px solid var(--line); font-size: 11px; font-weight: 600; }\n.val-source { font-size: 9px; color: var(--text-4); font-family: var(--mono); font-weight: 400; }\n.val-tech-summary { font-size: 10.5px; color: var(--text-2); line-height: 1.7; padding: 8px 11px 4px; }\n.val-checks { padding: 2px 0; }\n.val-check { display: flex; align-items: center; gap: 7px; padding: 5px 11px; border-bottom: 1px dashed #F2F3F5; font-size: 10.5px; }\n.val-check:last-child { border-bottom: 0; }\n.val-check-icon { width: 15px; height: 15px; border-radius: 50%; display: inline-grid; place-items: center; flex: none; font-size: 9px; font-weight: 700; }\n.val-check.is-pass .val-check-icon { background: var(--up-soft); color: var(--up); }\n.val-check.is-fail .val-check-icon { background: var(--down-soft); color: var(--down); }\n.val-check.is-unknown .val-check-icon { background: #F1F3F5; color: var(--text-3); }\n.val-check-label { flex: 1; min-width: 0; color: var(--text-2); }\n.val-check b { font-family: var(--mono); font-size: 9.5px; font-weight: 500; color: var(--text-3); text-align: right; }\n.val-checks-compact { display: grid; grid-template-columns: 1fr 1fr; }\n.val-checks-compact .val-check { border-bottom: 0; padding: 4px 11px; }\n.val-two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: start; }\n.val-table-wrap { overflow-x: auto; }\n.val-table { width: 100%; border-collapse: separate; border-spacing: 0; min-width: 640px; }\n.val-table th { padding: 6px 8px; text-align: right; font-size: 9.5px; color: var(--text-3); background: #FAFBFC; border-bottom: 1px solid var(--line); white-space: nowrap; }\n.val-table th:first-child, .val-table td:first-child { text-align: left; padding-left: 11px; }\n.val-table td { padding: 6px 8px; text-align: right; font-size: 10.5px; border-bottom: 1px dashed #F2F3F5; white-space: nowrap; }\n.val-table tr:last-child td { border-bottom: 0; }\n.val-note { font-size: 9px; color: var(--text-4); padding: 5px 11px 7px; }\n.val-empty { padding: 18px 12px; font-size: 10.5px; color: var(--text-4); text-align: center; }\n.val-disclaimer { font-size: 9.5px; color: var(--text-4); line-height: 1.6; padding: 0 2px; }\n@media (max-width: 700px) {\n  .val-head { flex-wrap: wrap; }\n  .val-scores { margin-left: 76px; }\n  .val-two { grid-template-columns: 1fr; }\n  .val-checks-compact { grid-template-columns: 1fr; }\n}\n\n/* ---------- 自选股批量分析 ---------- */\n.wa-backdrop { position: absolute; inset: 0; z-index: 115; background: rgba(17,24,39,.3); opacity: 0; transition: opacity .22s; }\n.wa-backdrop.is-open { opacity: 1; }\n.wa-panel {\n  position: absolute; top: 0; right: 0; bottom: 0; z-index: 116;\n  width: min(920px, 100%); display: flex; flex-direction: column;\n  background: #fff; box-shadow: -24px 0 60px rgba(16,24,40,.16);\n  transform: translateX(101%); transition: transform .26s cubic-bezier(.22,.8,.3,1);\n}\n.wa-panel.is-open { transform: none; }\n.wa-head { display: flex; align-items: flex-start; gap: 12px; padding: 18px 20px 14px; border-bottom: 1px solid var(--line); }\n.wa-title { font-size: 17px; font-weight: 650; }\n.wa-sub { font-size: 10.5px; color: var(--text-3); margin-top: 3px; }\n.wa-head-actions { margin-left: auto; display: flex; align-items: center; gap: 4px; }\n.wa-summary { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; padding: 12px 20px; background: #FAFBFC; border-bottom: 1px solid var(--line); }\n.wa-stat { text-align: center; padding: 6px 4px; }\n.wa-stat b { display: block; font-family: var(--mono); font-size: 18px; line-height: 1.2; }\n.wa-stat span { display: block; font-size: 9.5px; color: var(--text-3); margin-top: 2px; }\n.wa-list { flex: 1; overflow-y: auto; padding: 6px 12px 16px; }\n.wa-row {\n  display: grid; grid-template-columns: minmax(120px, 1.35fr) minmax(90px, .9fr) 58px 58px minmax(120px, 1.5fr) minmax(150px, 1.7fr) 16px;\n  align-items: center; gap: 8px; padding: 10px 8px; border-bottom: 1px solid #F2F3F5; cursor: pointer;\n  transition: background .12s;\n}\n.wa-row:hover { background: #FAFBFF; }\n.wa-name b { display: block; font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.wa-name span { display: block; font-family: var(--mono); font-size: 9px; color: var(--text-4); margin-top: 1px; }\n.wa-price b { display: block; font-size: 12px; font-weight: 600; }\n.wa-price span { display: block; font-family: var(--mono); font-size: 9.5px; }\n.wa-score { text-align: center; }\n.wa-badge { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; width: 48px; height: 38px; border-radius: 7px; background: #F7F8FA; border: 1px solid var(--line); }\n.wa-badge b { font-family: var(--mono); font-size: 14px; line-height: 1.1; }\n.wa-badge span { font-size: 8px; color: var(--text-3); margin-top: 1px; }\n.wa-badge.is-good { background: var(--up-soft); border-color: #F8D4D5; }\n.wa-badge.is-good b { color: var(--up); }\n.wa-badge.is-mid { background: var(--warn-soft); border-color: #FBE4C0; }\n.wa-badge.is-mid b { color: #C77700; }\n.wa-badge.is-low { background: var(--down-soft); border-color: #CFE8D5; }\n.wa-badge.is-low b { color: var(--down); }\n.wa-badge.is-na b { color: var(--text-4); }\n.wa-verdict .tag { white-space: normal; text-align: left; line-height: 1.45; }\n.wa-metrics { font-family: var(--mono); font-size: 9.5px; color: var(--text-3); line-height: 1.5; }\n.wa-arrow { color: var(--text-4); }\n.wa-foot { padding: 8px 20px 12px; border-top: 1px solid var(--line); font-size: 9px; color: var(--text-4); line-height: 1.5; background: #FAFBFC; }\n@media (max-width: 820px) {\n  .wa-summary { grid-template-columns: repeat(3, 1fr); }\n  .wa-row { grid-template-columns: 1.4fr 1fr 54px 54px 16px; }\n  .wa-row .wa-verdict, .wa-row .wa-metrics { display: none; }\n}\n\n/* ---------- 价值筛选 ---------- */\n.screen-presets { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-bottom: 10px; }\n.sc-presets-label { font-size: 10px; color: var(--text-4); margin-right: 4px; }\n.sc-preset { height: 27px; padding: 0 10px; border: 1px solid var(--line); border-radius: 6px; background: #fff; font-size: 10.5px; color: var(--text-3); }\n.sc-preset:hover { border-color: var(--primary); color: var(--primary); }\n.sc-preset.is-active { background: var(--primary-soft); border-color: #DCE4FF; color: var(--primary); font-weight: 600; }\n.screen-rule-card { padding: 14px 16px 11px; margin-bottom: 12px; }\n.screen-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px 12px; }\n.sc-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }\n.sc-field > span { font-size: 9.5px; color: var(--text-3); }\n.sc-input-wrap { position: relative; }\n.sc-input-wrap .input { width: 100%; padding-right: 28px; }\n.sc-input-wrap em { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); font-style: normal; font-size: 9px; color: var(--text-4); pointer-events: none; }\n.sc-field .input { height: 31px; font-family: var(--mono); font-size: 11px; }\n.screen-foot { display: flex; align-items: center; gap: 9px; margin-top: 12px; flex-wrap: wrap; }\n.screen-foot .spacer { flex: 1; }\n.sc-check { display: flex; align-items: center; gap: 6px; font-size: 10.5px; color: var(--text-2); }\n.sc-check input { accent-color: var(--primary); }\n.screen-guigui-note { margin-top: 10px; padding: 8px 10px; border-radius: 7px; background: #F8FAFF; border: 1px solid #E7EDFB; font-size: 9.5px; color: var(--text-3); line-height: 1.7; }\n.screen-guigui-note b { color: var(--primary); }\n.screen-result-card { padding: 0; }\n.screen-result-card .card-head { padding: 11px 15px; }\n.screen-result-card #sc-results { padding: 0 14px 12px; }\n.screen-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; min-height: 220px; text-align: center; color: var(--text-3); font-size: 10.5px; }\n.screen-empty .icon { width: 30px; height: 30px; color: var(--text-4); margin-bottom: 4px; }\n.screen-empty b { font-size: 12px; color: var(--text-2); font-weight: 600; }\n.screen-empty span { max-width: 440px; line-height: 1.7; color: var(--text-4); }\n.screen-loading { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 42px 10px; color: var(--text-3); font-size: 11px; }\n.screen-loading b { color: var(--text-2); }\n.screen-loading span { color: var(--text-4); font-size: 9.5px; }\n.screen-loading .spinner { margin-bottom: 3px; }\n.screen-summary { display: flex; align-items: center; gap: 20px; padding: 9px 2px 11px; border-bottom: 1px solid var(--line); margin-bottom: 2px; flex-wrap: wrap; }\n.screen-summary > div:not(.screen-summary-note) { display: flex; align-items: baseline; gap: 3px; }\n.screen-summary b { font-family: var(--mono); font-size: 15px; }\n.screen-summary span { font-size: 9px; color: var(--text-4); }\n.screen-summary-note { margin-left: auto; max-width: 56%; font-size: 9px; color: var(--text-4); line-height: 1.5; text-align: right; }\n.screen-table-wrap { overflow-x: auto; }\n.screen-table { min-width: 1200px; width: 100%; }\n.sc-industry { max-width: 92px; overflow: hidden; text-overflow: ellipsis; color: var(--text-3); font-size: 9.5px; }\n.screen-table th { white-space: nowrap; font-size: 9.5px; }\n.screen-table td { padding: 8px 7px; font-size: 10.5px; white-space: nowrap; border-bottom: 1px solid #F2F3F5; }\n.screen-table tr:last-child td { border-bottom: 0; }\n.screen-table tbody tr { cursor: pointer; }\n.screen-table tbody tr:hover td { background: #FAFBFF; }\n.sc-name { font-size: 11.5px; font-weight: 600; }\n.sc-code { font-family: var(--mono); font-size: 9px; color: var(--text-4); margin-top: 1px; }\n.sc-pct { font-family: var(--mono); font-size: 9px; margin-top: 1px; }\n.sc-score { display: inline-grid; place-items: center; width: 30px; height: 22px; border-radius: 5px; font-family: var(--mono); font-size: 11px; font-weight: 650; background: #F5F6F8; color: var(--text-3); }\n.sc-score.is-good { background: var(--up-soft); color: var(--up); }\n.sc-score.is-mid { background: var(--warn-soft); color: #C77700; }\n.sc-score.is-low { background: var(--down-soft); color: var(--down); }\n.sc-score.is-na { color: var(--text-4); }\n.sc-tags { max-width: 190px; white-space: normal; }\n.sc-tags .tag { margin: 1px 2px 1px 0; font-size: 8.5px; }\n.sc-add { width: 23px; height: 23px; border: 1px solid var(--line); border-radius: 5px; color: var(--primary); }\n.sc-in-watch { font-size: 9px; color: var(--text-4); }\n.screen-disclaimer { padding: 9px 2px 1px; font-size: 9px; color: var(--text-4); line-height: 1.6; }\n.guigui-help { font-size: 11px; color: var(--text-2); line-height: 1.85; }\n.guigui-help p { margin: 0 0 9px; }\n.guigui-help ol { margin: 0 0 10px; padding-left: 20px; }\n.guigui-help li { margin-bottom: 7px; }\n.guigui-help b { color: var(--text); }\n.guigui-warning { padding: 8px 10px; background: var(--warn-soft); border: 1px solid #FBE4C0; border-radius: 7px; color: #8A5A0A; font-size: 10px; }\n@media (max-width: 1100px) { .screen-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }\n@media (max-width: 760px) { .screen-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .screen-summary-note { display: none; } }\n.spinner { width: 22px; height: 22px; border-radius: 50%; border: 2px solid #E6EAF2; border-top-color: var(--primary); animation: spin .8s linear infinite; }\n.view-head-actions { margin-left: auto; display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }\n.screen-factors { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; margin-top: 8px; } .screen-factor { padding: 7px 9px; border: 1px solid var(--line); border-radius: 7px; background: #fff; } .screen-factor b { display: block; font-size: 10px; color: var(--text-2); } .screen-factor span { display: block; font-size: 9px; color: var(--text-4); line-height: 1.5; margin-top: 2px; } .screen-factor em { display: inline-block; margin-top: 4px; font-style: normal; font-size: 8px; color: var(--primary); background: var(--primary-soft); padding: 1px 5px; border-radius: 3px; } @media (max-width: 900px) { .screen-factors { grid-template-columns: repeat(2, minmax(0, 1fr)); } }\n\n/* ---------- 龟龟投资法（个股） ---------- */\n.val-gugui-flow { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; padding: 8px 10px 2px; }\n.val-gugui-card { padding: 7px 8px; border: 1px solid var(--line); border-radius: 7px; background: #FAFBFC; min-width: 0; }\n.val-gugui-card > span { display: block; font-size: 9px; color: var(--text-4); }\n.val-gugui-card b { display: block; font-size: 12px; color: var(--text); margin-top: 2px; font-family: var(--mono); }\n.val-gugui-card small { display: block; font-size: 8.5px; color: var(--text-4); margin-top: 2px; line-height: 1.4; }\n.val-gugui-card em { display: inline-block; margin-top: 4px; font-style: normal; font-size: 8px; padding: 1px 5px; border-radius: 3px; background: #F1F3F5; color: var(--text-3); }\n.val-gugui-card em.is-pass { background: var(--up-soft); color: var(--up); }\n.val-gugui-card em.is-fail { background: var(--down-soft); color: var(--down); }\n.val-gugui-card em.is-unknown { background: #F1F3F5; color: var(--text-3); }\n@media (max-width: 900px) { .val-gugui-flow { grid-template-columns: repeat(2, minmax(0, 1fr)); } }\n\n/* ---------- 搜索加入分组 ---------- */\n.search-add-target { display: flex; align-items: baseline; gap: 8px; padding: 8px 10px; margin-bottom: 12px; border: 1px solid var(--line); border-radius: 8px; background: #FAFBFC; }\n.search-add-target b { font-size: 12.5px; }\n.search-add-target span { font-family: var(--mono); font-size: 10px; color: var(--text-4); }\n.group-choice-list { display: flex; flex-direction: column; gap: 5px; max-height: 230px; overflow-y: auto; }\n.group-choice { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 7px; background: #fff; cursor: pointer; }\n.group-choice:hover { border-color: #C9D6FA; background: #FAFBFF; }\n.group-choice input { accent-color: var(--primary); }\n.group-choice span { flex: 1; font-size: 11.5px; }\n.group-choice em { font-style: normal; font-family: var(--mono); font-size: 9px; color: var(--text-4); }\n\n/* ---------- 研报追踪 ---------- */\n.report-select { height: 31px; width: auto; min-width: 86px; font-size: 10.5px; }\n.report-summary-card { padding: 13px 16px; margin-bottom: 12px; border: 1px solid var(--line); border-radius: 10px; background: #fff; }\n.report-stats { display: flex; gap: 24px; flex-wrap: wrap; }\n.report-stats > div { min-width: 76px; }\n.report-stats b { display: block; font-family: var(--mono); font-size: 20px; line-height: 1.2; }\n.report-stats span { display: block; font-size: 9.5px; color: var(--text-4); margin-top: 2px; }\n.report-overall { margin-top: 10px; padding-top: 9px; border-top: 1px dashed var(--line); font-size: 10.5px; color: var(--text-2); line-height: 1.75; }\n.report-loading { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px; color: var(--text-3); font-size: 11px; }\n.report-loading b { color: var(--text-2); }\n.report-loading span { font-size: 9.5px; color: var(--text-4); }\n.report-cards { display: flex; flex-direction: column; gap: 9px; }\n.report-card { padding: 0; overflow: hidden; }\n.report-card-head { display: flex; align-items: center; gap: 9px; padding: 11px 14px; cursor: pointer; flex-wrap: wrap; }\n.report-card-head:hover { background: #FAFBFF; }\n.report-name { font-size: 13px; font-weight: 650; }\n.report-name span { font-family: var(--mono); font-size: 9.5px; color: var(--text-4); font-weight: 400; margin-left: 3px; }\n.report-head-stats { margin-left: auto; font-family: var(--mono); font-size: 9.5px; color: var(--text-3); display: flex; align-items: center; gap: 4px; }\n.report-head-stats b { font-size: 12px; color: var(--text-2); }\n.report-open { width: 24px; height: 24px; color: var(--text-3); }\n.report-card-summary { padding: 0 14px 10px; font-size: 10.5px; color: var(--text-2); line-height: 1.7; }\n.report-card-empty { padding: 12px 14px 15px; font-size: 10.5px; color: var(--text-4); line-height: 1.7; }\n.report-card-empty a { color: var(--primary); margin-left: 4px; }\n.report-items { border-top: 1px solid var(--line); }\n.report-item { display: grid; grid-template-columns: 42px minmax(0, 1fr) 70px 118px; gap: 9px; align-items: center; padding: 8px 14px; border-bottom: 1px dashed #F2F3F5; }\n.report-item:last-child { border-bottom: 0; }\n.report-item:hover { background: #FAFBFF; }\n.ri-date { font-family: var(--mono); font-size: 9px; color: var(--text-4); }\n.ri-main { min-width: 0; }\n.ri-main a { display: block; font-size: 10.5px; color: var(--text); line-height: 1.45; text-decoration: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ri-main a:hover { color: var(--primary); text-decoration: underline; }\n.ri-main div { font-size: 9px; color: var(--text-4); margin-top: 2px; }\n.ri-forecast { font-family: var(--mono); font-size: 9px; color: var(--text-3); line-height: 1.55; text-align: right; }\n.ri-rating { text-align: left; }\n.rating-badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 9px; background: #F1F3F5; color: var(--text-3); white-space: nowrap; }\n.rating-badge.is-positive { background: var(--up-soft); color: var(--up); }\n.rating-badge.is-neutral { background: var(--warn-soft); color: #9A5B0C; }\n.rating-badge.is-negative { background: var(--down-soft); color: var(--down); }\n.report-expand { margin: 0 14px 11px; }\n.report-card.is-expanded .report-expand { margin-top: 6px; }\n.report-empty { display: flex; flex-direction: column; align-items: center; gap: 7px; min-height: 210px; justify-content: center; text-align: center; color: var(--text-4); font-size: 10.5px; }\n.report-empty .icon { width: 28px; height: 28px; }\n.report-empty b { color: var(--text-2); font-size: 12px; }\n.report-skeletons { display: flex; flex-direction: column; gap: 8px; }\n.report-skeleton { padding: 14px; }\n@media (max-width: 760px) {\n  .report-item { grid-template-columns: 38px minmax(0, 1fr) 64px; }\n  .ri-forecast { display: none; }\n  .report-head-stats { width: 100%; margin-left: 0; }\n}\n\n/* ---------- 港股一致预期 ---------- */\n.report-consensus { display: flex; gap: 18px; flex-wrap: wrap; margin: 0 14px 10px; padding: 9px 12px; border: 1px solid #E4EBFA; border-radius: 8px; background: #F7FAFF; }\n.report-consensus.is-missing { font-size: 10px; color: var(--text-4); }\n.report-consensus > div { min-width: 80px; }\n.report-consensus span { display: block; font-size: 9px; color: var(--text-4); }\n.report-consensus b { display: block; margin-top: 2px; font-family: var(--mono); font-size: 12px; color: var(--text); }\n.rating-text.is-positive { color: var(--up); }\n.rating-text.is-neutral { color: #9A5B0C; }\n.rating-text.is-negative { color: var(--down); }\n.rating-text.is-unknown { color: var(--text-2); }\n.ri-tag { display: inline-block; margin-left: 4px; padding: 0 4px; border-radius: 3px; background: #F1F3F5; color: var(--text-4); font-size: 8px; }\n\n/* ---------- 公告 ---------- */\n.ann-summary { padding: 10px 12px; margin-bottom: 9px; border: 1px solid #E4EBFA; border-radius: 8px; background: #F7FAFF; }\n.ann-summary-text { font-size: 10.5px; color: var(--text-2); line-height: 1.7; }\n.ann-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 7px; }\n.ann-chip { font-size: 8.5px; padding: 1px 6px; border-radius: 4px; background: #fff; border: 1px solid var(--line); color: var(--text-3); }\n.ann-list { display: flex; flex-direction: column; }\n.ann-item { display: flex; gap: 9px; padding: 7px 2px; border-bottom: 1px dashed #F2F3F5; text-decoration: none; color: inherit; }\n.ann-item:last-child { border-bottom: 0; }\n.ann-item:hover .ann-title { color: var(--primary); }\n.ann-date { flex: none; width: 38px; font-family: var(--mono); font-size: 9px; color: var(--text-4); padding-top: 1px; }\n.ann-main { min-width: 0; flex: 1; }\n.ann-title { display: block; font-size: 10.5px; color: var(--text); line-height: 1.5; }\n.ann-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 3px; font-size: 8.5px; color: var(--text-4); }\n.ann-tag { padding: 1px 5px; border-radius: 3px; background: #F1F3F5; color: var(--text-3); }\n.ann-tag.is-risk { background: var(--down-soft); color: var(--down); }\n.ann-tag.is-dividend { background: var(--up-soft); color: var(--up); }\n.ann-tag.is-earnings { background: var(--primary-soft); color: var(--primary); }\n.ann-tag.is-buyback { background: #F3EEFB; color: #7A4FBF; }\n.ann-empty { padding: 14px 2px; font-size: 10.5px; color: var(--text-4); }\n.ann-more { padding: 7px 2px 1px; font-size: 9px; color: var(--text-4); }\n\n/* ============================================================\n   顶部固定选择栏（sticky control dock）\n   ============================================================ */\n.view-sticky {\n  position: sticky; top: 0; z-index: 26;\n  margin: 0 -26px 14px;\n  padding: 12px 26px 10px;\n  background: rgba(242, 244, 247, .82);\n  -webkit-backdrop-filter: blur(20px) saturate(1.6);\n  backdrop-filter: blur(20px) saturate(1.6);\n  border-bottom: 1px solid rgba(255, 255, 255, .65);\n  box-shadow: 0 10px 24px -26px rgba(16, 24, 40, .55);\n}\n.view-sticky .view-head { margin-bottom: 0; }\n.view-sticky > .watch-toolbar {\n  margin: 8px 0 0; padding: 0; background: none; border: 0; box-shadow: none;\n  -webkit-backdrop-filter: none; backdrop-filter: none;\n}\n.view-sticky > .screen-presets { margin: 9px 0 0; }\n\n/* DSH main-panel embedding: keep the workbench design inside a shadow root. */\n.iw-panel-root {\n  height: 100%;\n  min-height: 0;\n  position: relative;\n  overflow: hidden;\n  background: var(--bg);\n  color: var(--text);\n  font-family: var(--sans);\n  font-size: 14px;\n  line-height: 1.55;\n  container-type: inline-size;\n}\n.iw-body { height: 100%; width: 100%; }\n.iw-head { display: none; }\n.iw-embed.app-shell {\n  height: 100%;\n  min-height: 0;\n  display: flex;\n  overflow: hidden;\n}\n.iw-embed .sidebar {\n  position: absolute;\n  inset: 0 auto 0 0;\n  width: 76px;\n  z-index: 40;\n}\n.iw-embed .brand { height: 62px; padding: 0; justify-content: center; }\n.iw-embed .brand-copy,\n.iw-embed .nav-label,\n.iw-embed .nav-item span,\n.iw-embed .nav-count,\n.iw-embed .sidebar-foot { display: none; }\n.iw-embed .nav { padding: 10px 10px; }\n.iw-embed .nav-item {\n  justify-content: center;\n  height: 44px;\n  padding: 0;\n  margin-bottom: 2px;\n}\n.iw-embed .nav-item.is-active::before { left: -10px; }\n.iw-embed .main-shell {\n  margin-left: 76px;\n  width: calc(100% - 76px);\n  height: 100%;\n  min-height: 0;\n  display: flex;\n  flex-direction: column;\n}\n.iw-embed .topbar {\n  height: 60px;\n  flex: none;\n  padding: 0 18px;\n  gap: 14px;\n  position: relative;\n  top: 0;\n}\n.iw-embed .topbar-title { min-width: 0; }\n.iw-embed .topbar-title h1 { font-size: 14.5px; }\n.iw-embed .topbar-title p { font-size: 10px; }\n.iw-embed .search { width: min(300px, 30vw); }\n.iw-embed .view-root {\n  flex: 1;\n  min-height: 0;\n  height: auto;\n  max-width: none;\n  margin: 0;\n  padding: 16px 18px 30px;\n  overflow-y: auto;\n  overflow-x: hidden;\n}\n.iw-embed .index-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }\n.iw-embed .overview-grid { grid-template-columns: 1fr; }\n.iw-embed .treemap { height: 300px; }\n.iw-embed .sidebar .nav-item.is-active { background: var(--primary-soft); }\n.iw-embed .wl-table { min-width: 760px; }\n.iw-panel-root .drawer-backdrop,\n.iw-panel-root .drawer,\n.iw-panel-root .modal-backdrop,\n.iw-panel-root .toast-root { position: absolute; }\n.iw-panel-root .drawer { width: min(760px, 100%); }\n.iw-panel-root .drawer-backdrop { inset: 0; }\n.iw-panel-root .drawer-body { padding: 14px 18px 28px; }\n.iw-panel-root .drawer-head { padding: 14px 18px 12px; }\n.iw-panel-root .modal-backdrop { inset: 0; padding: 16px; }\n.iw-panel-root .modal { max-height: 92%; }\n.iw-panel-root .toast-root { right: 14px; bottom: 14px; }\n.iw-panel-root .toast { width: 310px; }\n.iw-embed .chart-wrap { height: 320px; }\n.iw-embed .search-panel { z-index: 80; }\n\n@container (min-width: 1180px) {\n  .iw-embed .index-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }\n  .iw-embed .index-card:nth-child(5) { grid-column: auto; }\n}\n\n@container (max-width: 820px) {\n  .iw-embed .index-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n  .iw-embed .index-card:nth-child(5) { grid-column: span 2; }\n  .iw-embed .topbar-title { display: none; }\n  .iw-embed .search { width: min(300px, 46vw); }\n  .iw-embed .view-root { padding: 12px 12px 24px; }\n  .iw-embed .overview-grid,\n  .iw-embed .senti-layout { grid-template-columns: 1fr; }\n}\n\n/* ============================================================\n   毛玻璃层（glassmorphism）—— 面板内所有浮层与容器共用\n   ============================================================ */\n.iw-panel-root {\n  background:\n    radial-gradient(1180px 560px at 4% -12%, rgba(43, 90, 237, .16), transparent 60%),\n    radial-gradient(940px 500px at 104% 2%, rgba(228, 57, 60, .11), transparent 58%),\n    radial-gradient(820px 560px at 46% 118%, rgba(27, 160, 53, .10), transparent 62%),\n    #EEF1F6;\n}\n.iw-embed .sidebar {\n  background: rgba(255, 255, 255, .58);\n  -webkit-backdrop-filter: blur(24px) saturate(1.8);\n  backdrop-filter: blur(24px) saturate(1.8);\n  border-right: 1px solid rgba(255, 255, 255, .7);\n  box-shadow: 1px 0 0 rgba(16, 24, 40, .04);\n}\n.iw-embed .topbar {\n  background: rgba(255, 255, 255, .55);\n  -webkit-backdrop-filter: blur(26px) saturate(1.9);\n  backdrop-filter: blur(26px) saturate(1.9);\n  border-bottom: 1px solid rgba(255, 255, 255, .68);\n  box-shadow: 0 1px 0 rgba(16, 24, 40, .05);\n}\n.iw-panel-root .card {\n  background: rgba(255, 255, 255, .70);\n  border-color: rgba(255, 255, 255, .82);\n  -webkit-backdrop-filter: blur(16px) saturate(1.5);\n  backdrop-filter: blur(16px) saturate(1.5);\n  box-shadow: 0 1px 2px rgba(16, 24, 40, .05), 0 18px 40px -32px rgba(16, 24, 40, .6);\n}\n.iw-panel-root .drawer {\n  background: rgba(255, 255, 255, .86);\n  -webkit-backdrop-filter: blur(30px) saturate(1.6);\n  backdrop-filter: blur(30px) saturate(1.6);\n}\n.iw-panel-root .drawer-head {\n  background: rgba(255, 255, 255, .58);\n  -webkit-backdrop-filter: blur(22px) saturate(1.6);\n  backdrop-filter: blur(22px) saturate(1.6);\n}\n.iw-panel-root .modal {\n  background: rgba(255, 255, 255, .90);\n  -webkit-backdrop-filter: blur(30px) saturate(1.6);\n  backdrop-filter: blur(30px) saturate(1.6);\n}\n.iw-panel-root .modal-foot { background: rgba(250, 251, 252, .62); }\n.iw-panel-root .toast {\n  background: rgba(255, 255, 255, .92);\n  -webkit-backdrop-filter: blur(22px) saturate(1.6);\n  backdrop-filter: blur(22px) saturate(1.6);\n}\n.iw-embed .search-panel {\n  background: rgba(255, 255, 255, .92);\n  -webkit-backdrop-filter: blur(24px) saturate(1.6);\n  backdrop-filter: blur(24px) saturate(1.6);\n}\n.iw-panel-root .drawer-backdrop,\n.iw-panel-root .modal-backdrop {\n  -webkit-backdrop-filter: blur(2px);\n  backdrop-filter: blur(2px);\n}\n.iw-embed .view-sticky {\n  margin: 0 -18px 12px;\n  padding: 10px 18px 9px;\n  background: rgba(240, 243, 247, .80);\n  -webkit-backdrop-filter: blur(22px) saturate(1.7);\n  backdrop-filter: blur(22px) saturate(1.7);\n}\n.iw-embed .view-sticky > .watch-toolbar,\n.iw-embed .view-sticky > .screen-presets { margin-top: 8px; }\n.iw-embed .group-tabs { background: rgba(255, 255, 255, .6); }\n.iw-embed .sc-preset { background: rgba(255, 255, 255, .78); }\n.iw-embed .sc-preset.is-active { background: rgba(238, 242, 255, .92); }\n.iw-embed .report-select { background: rgba(255, 255, 255, .82); }\n.iw-embed .btn { background: rgba(255, 255, 255, .78); }\n.iw-embed .btn-primary { background: var(--primary); }\n.iw-embed .index-card:hover {\n  background: rgba(255, 255, 255, .84);\n  box-shadow: 0 10px 26px -18px rgba(16, 24, 40, .55);\n}\n/* The wrapper is opaque by default (standalone build), which would hide the\n   mesh gradient that the frosted surfaces sample from. */\n.iw-body,\n.iw-embed.app-shell,\n.iw-embed .main-shell,\n.iw-embed .view-root { background: transparent; }\n\n.iw-body {\n  background: transparent;\n  color: var(--text);\n  font-family: var(--sans);\n  font-size: 14px;\n  line-height: 1.55;\n}\n"
    const HTML = "\r\n\r\n<div class=\"app-shell iw-embed\">\r\n  <!-- ============ 左侧导航 ============ -->\r\n  <aside class=\"sidebar\">\r\n    <a class=\"brand\" href=\"#/overview\" aria-label=\"投资工作台\">\r\n      <span class=\"brand-mark\">\r\n        <svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M7 22l6-7 4.5 3.5L25 9\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M19.5 9H25v5.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\r\n      </span>\r\n      <span class=\"brand-copy\"><b>投资工作台</b><small>INVEST DESK</small></span>\r\n    </a>\r\n\r\n    <nav class=\"nav\" aria-label=\"主导航\">\r\n      <div class=\"nav-label\">工作台</div>\r\n      <a class=\"nav-item\" href=\"#/overview\" data-view=\"overview\" title=\"市场总览\">\r\n        <svg class=\"icon\"><use href=\"#i-grid\"/></svg><span>市场总览</span>\r\n      </a>\r\n      <a class=\"nav-item\" href=\"#/watchlist\" data-view=\"watchlist\" title=\"自选监控\">\r\n        <svg class=\"icon\"><use href=\"#i-star\"/></svg><span>自选监控</span><em class=\"nav-count\" id=\"nav-watch-count\"></em>\r\n      </a>\r\n      <a class=\"nav-item\" href=\"#/reports\" data-view=\"reports\" title=\"研报追踪\">\r\n        <svg class=\"icon\"><use href=\"#i-report\"/></svg><span>研报追踪</span>\r\n      </a>\r\n      <a class=\"nav-item\" href=\"#/announcements\" data-view=\"announcements\" title=\"公告追踪\">\r\n        <svg class=\"icon\"><use href=\"#i-note\"/></svg><span>公告追踪</span>\r\n      </a>\r\n      <a class=\"nav-item\" href=\"#/screener\" data-view=\"screener\" title=\"价值筛选\">\r\n        <svg class=\"icon\"><use href=\"#i-filter\"/></svg><span>价值筛选</span>\r\n      </a>\r\n\r\n    </nav>\r\n\r\n    <div class=\"sidebar-foot\">\r\n      <div class=\"source-note\">\r\n        <span class=\"source-dot\" id=\"source-dot\"></span>\r\n        <div>\r\n          <b id=\"source-name\">正在连接行情源</b>\r\n          <small id=\"source-desc\">东方财富 · 公开行情</small>\r\n        </div>\r\n      </div>\r\n      <div class=\"sidebar-meta\">数据仅供研究参考，不构成投资建议</div>\r\n    </div>\r\n  </aside>\r\n\r\n  <!-- ============ 主区域 ============ -->\r\n  <div class=\"main-shell\">\r\n    <header class=\"topbar\">\r\n      <div class=\"topbar-title\">\r\n        <h1 id=\"topbar-date\">—</h1>\r\n        <p id=\"topbar-session\">正在连接行情源</p>\r\n      </div>\r\n\r\n      <div class=\"search\" id=\"search\">\r\n        <svg class=\"icon search-icon\"><use href=\"#i-search\"/></svg>\r\n        <input id=\"global-search\" type=\"text\" placeholder=\"搜索股票 / 指数，支持拼音首字母\" autocomplete=\"off\" spellcheck=\"false\" aria-label=\"全局搜索\">\r\n        <kbd>Ctrl K</kbd>\r\n        <div class=\"search-panel\" id=\"search-panel\" hidden>\r\n          <div class=\"search-head\"><span>搜索结果</span><small>点击打开个股详情</small></div>\r\n          <div class=\"search-list\" id=\"search-list\"></div>\r\n        </div>\r\n      </div>\r\n\r\n      <div class=\"topbar-actions\">\r\n        <button class=\"status-pill\" id=\"data-status\" type=\"button\" title=\"数据状态\">\r\n          <span class=\"status-light\"></span>\r\n          <span class=\"status-text\">连接中</span>\r\n        </button>\r\n        <span class=\"updated-at\" id=\"updated-at\">—</span>\r\n        <button class=\"icon-btn\" id=\"refresh-btn\" type=\"button\" title=\"立即刷新 (R)\">\r\n          <svg class=\"icon\"><use href=\"#i-refresh\"/></svg>\r\n        </button>\r\n        <button class=\"icon-btn\" id=\"settings-btn\" type=\"button\" title=\"设置\">\r\n          <svg class=\"icon\"><use href=\"#i-settings\"/></svg>\r\n        </button>\r\n      </div>\r\n    </header>\r\n\r\n    <main class=\"view-root\" id=\"view-root\" tabindex=\"-1\"></main>\r\n  </div>\r\n</div>\r\n\r\n<div id=\"drawer-root\"></div>\r\n<div id=\"modal-root\"></div>\r\n<div class=\"toast-root\" id=\"toast-root\" aria-live=\"polite\"></div>\r\n\r\n<!-- ============ 图标 ============ -->\r\n<svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\">\r\n  <defs>\r\n    <symbol id=\"i-grid\" viewBox=\"0 0 24 24\"><rect x=\"3.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.6\"/><rect x=\"13.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.6\"/><rect x=\"3.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.6\"/><rect x=\"13.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.6\"/></symbol>\r\n    <symbol id=\"i-star\" viewBox=\"0 0 24 24\"><path d=\"M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9z\"/></symbol>\r\n    <symbol id=\"i-chart\" viewBox=\"0 0 24 24\"><path d=\"M4 20V4\"/><path d=\"M4 20h16\"/><path d=\"M7.5 15.5l3.5-4 3 2.4L20 7\"/></symbol>\r\n    <symbol id=\"i-filter\" viewBox=\"0 0 24 24\"><path d=\"M4 5h16l-6.2 7.2V19l-3.6 1.6v-8.4z\"/></symbol>\r\n    <symbol id=\"i-report\" viewBox=\"0 0 24 24\"><path d=\"M6 3.5h9l3 3v14H6z\"/><path d=\"M15 3.5v3h3\"/><path d=\"M9 10h6M9 13.5h6M9 17h4\"/></symbol>\r\n    <symbol id=\"i-search\" viewBox=\"0 0 24 24\"><circle cx=\"10.8\" cy=\"10.8\" r=\"6.3\"/><path d=\"M15.4 15.4L20 20\"/></symbol>\r\n    <symbol id=\"i-refresh\" viewBox=\"0 0 24 24\"><path d=\"M20 12a8 8 0 11-2.4-5.7\"/><path d=\"M20 4v5h-5\"/></symbol>\r\n    <symbol id=\"i-settings\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"3.1\"/><path d=\"M19.4 15a1.7 1.7 0 00.3 1.9l.1.1-2.7 2.7-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.6v.2h-3.8v-.2a1.7 1.7 0 00-1-1.6 1.7 1.7 0 00-1.9.3l-.1.1L4.6 17l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.6-1H3v-3.8h.4a1.7 1.7 0 001.6-1 1.7 1.7 0 00-.3-1.9L4.6 7 7.3 4.3l.1.1a1.7 1.7 0 001.9.3 1.7 1.7 0 001-1.6V3h3.8v.2a1.7 1.7 0 001 1.6 1.7 1.7 0 001.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 00-.3 1.9 1.7 1.7 0 001.6 1h.4v3.8h-.4a1.7 1.7 0 00-1.6 1.2z\"/></symbol>\r\n    <symbol id=\"i-plus\" viewBox=\"0 0 24 24\"><path d=\"M12 5v14M5 12h14\"/></symbol>\r\n    <symbol id=\"i-close\" viewBox=\"0 0 24 24\"><path d=\"M6 6l12 12M18 6L6 18\"/></symbol>\r\n    <symbol id=\"i-chevron\" viewBox=\"0 0 24 24\"><path d=\"M9 6l6 6-6 6\"/></symbol>\r\n    <symbol id=\"i-grip\" viewBox=\"0 0 24 24\"><circle cx=\"9\" cy=\"7\" r=\"1\"/><circle cx=\"15\" cy=\"7\" r=\"1\"/><circle cx=\"9\" cy=\"12\" r=\"1\"/><circle cx=\"15\" cy=\"12\" r=\"1\"/><circle cx=\"9\" cy=\"17\" r=\"1\"/><circle cx=\"15\" cy=\"17\" r=\"1\"/></symbol>\r\n    <symbol id=\"i-external\" viewBox=\"0 0 24 24\"><path d=\"M14 4h6v6\"/><path d=\"M20 4l-8.5 8.5\"/><path d=\"M18 14v4a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h4\"/></symbol>\r\n    <symbol id=\"i-note\" viewBox=\"0 0 24 24\"><path d=\"M5 4.5h14v11l-4.5 4.5H5z\"/><path d=\"M9 9h6M9 12.5h4\"/></symbol>\r\n    <symbol id=\"i-warning\" viewBox=\"0 0 24 24\"><path d=\"M12 3.8L21 20H3z\"/><path d=\"M12 9.5v5M12 17.2v.3\"/></symbol>\r\n    <symbol id=\"i-info\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 11v5M12 7.8v.3\"/></symbol>\r\n    <symbol id=\"i-check\" viewBox=\"0 0 24 24\"><path d=\"M5 12.5l4.5 4.5L19 7\"/></symbol>\r\n    <symbol id=\"i-alert\" viewBox=\"0 0 24 24\"><path d=\"M12 4l8.5 15H3.5z\"/><path d=\"M12 10v4M12 16.8v.2\"/></symbol>\r\n    <symbol id=\"i-flame\" viewBox=\"0 0 24 24\"><path d=\"M12 3.5c3 4.3 5.5 6.4 5.5 9.8A5.5 5.5 0 016.5 13c0-2.1 1-3.4 2.5-4.8.4 1.3 1 2.2 1.8 2.6-.4-2.6.2-5.2 1.2-7.3z\"/></symbol>\r\n    <symbol id=\"i-target\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><circle cx=\"12\" cy=\"12\" r=\"4.5\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/></symbol>\r\n  </defs>\r\n</svg>\r\n\r\n\r\n\r\n\r\n\r\n\r\n\r\n\r\n\r\n\r\n\r\n\r\n\r\n\r\n\r\n\r\n"

    function PanelIcon(props) {
      const size = typeof props.size === 'number' ? props.size : 20
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': true, style: { display: 'block', opacity: props.active ? 1 : 0.74 },
      },
        h('path', { d: 'M4 20V4M4 20h16', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
        h('path', { d: 'M7 15l4-4.5 3 2.3L19 7', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('rect', { x: 6, y: 9, width: 2, height: 4, rx: 0.6, fill: '#E4393C' }),
        h('rect', { x: 16, y: 12, width: 2, height: 5, rx: 0.6, fill: '#1BA035' }),
      )
    }

    function makeDocument(shadow) {
      const real = window.document
      const body = shadow.querySelector('.iw-body')
      const head = shadow.querySelector('.iw-head')
      const root = shadow.querySelector('.iw-panel-root')
      return {
        get body() { return body },
        get head() { return head },
        get documentElement() { return root },
        get defaultView() { return window },
        get readyState() { return 'complete' },
        get hidden() { return real.hidden },
        get visibilityState() { return real.visibilityState },
        get activeElement() { return shadow.activeElement },
        get title() { return real.title },
        set title(_value) {},
        getElementById(id) { return shadow.getElementById(id) },
        querySelector(selector) { return shadow.querySelector(selector) },
        querySelectorAll(selector) { return shadow.querySelectorAll(selector) },
        createElement(tag, options) { return real.createElement(tag, options) },
        createElementNS(ns, tag) { return real.createElementNS(ns, tag) },
        createTextNode(text) { return real.createTextNode(text) },
        createDocumentFragment() { return real.createDocumentFragment() },
        addEventListener(type, listener, options) { shadow.addEventListener(type, listener, options) },
        removeEventListener(type, listener, options) { shadow.removeEventListener(type, listener, options) },
        execCommand(command) { return real.execCommand(command) },
      }
    }

    function boot(document) {

/* ---- core.js ---- */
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

;

/* ---- demo.js ---- */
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

;

/* ---- api.js ---- */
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

;

/* ---- rules.js ---- */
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

;

/* ---- charts.js ---- */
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

;

/* ---- value.js ---- */
/* 投资工作台 · 技术面与投资价值分析
   规则表可读、可改；不调用大模型，也不构成投资建议。 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;

  /* =========================================================
     技术面评分
     ========================================================= */
  const TECHNICAL_RULES = [
    { id: 'price>ma20', label: '现价站上 MA20', weight: 12, test: c => c.metrics.price > c.metrics.ma20, actual: c => '现价 ' + U.fmtPrice(c.metrics.price) + ' / MA20 ' + U.fmtPrice(c.metrics.ma20) },
    { id: 'ma5>ma20', label: 'MA5 位于 MA20 上方', weight: 10, test: c => c.metrics.ma5 > c.metrics.ma20, actual: c => 'MA5 ' + U.fmtPrice(c.metrics.ma5) + ' / MA20 ' + U.fmtPrice(c.metrics.ma20) },
    { id: 'ma20>ma60', label: 'MA20 位于 MA60 上方', weight: 10, test: c => c.metrics.ma20 != null && c.metrics.ma60 != null ? c.metrics.ma20 > c.metrics.ma60 : null, actual: c => 'MA20 ' + U.fmtPrice(c.metrics.ma20) + ' / MA60 ' + U.fmtPrice(c.metrics.ma60) },
    { id: 'price>ma60', label: '现价站上 MA60', weight: 8, test: c => c.metrics.ma60 != null ? c.metrics.price > c.metrics.ma60 : null, actual: c => '现价 ' + U.fmtPrice(c.metrics.price) + ' / MA60 ' + U.fmtPrice(c.metrics.ma60) },
    { id: 'macd', label: 'MACD 处于多头', weight: 10, test: c => c.metrics.dif != null && c.metrics.dea != null ? c.metrics.dif > c.metrics.dea : null, actual: c => 'DIF ' + U.fmtNum(c.metrics.dif, 2) + ' / DEA ' + U.fmtNum(c.metrics.dea, 2) },
    { id: 'macd-cross', label: '近期 MACD 金叉', weight: 5, test: c => c.metrics.macdCross === 'up' ? true : (c.metrics.macdCross === 'down' ? false : null), actual: c => c.metrics.macdCross === 'up' ? '金叉' : (c.metrics.macdCross === 'down' ? '死叉' : '无新交叉') },
    { id: 'rsi', label: 'RSI 处于 40–70 的健康区间', weight: 10, test: c => c.metrics.rsi14 != null ? (c.metrics.rsi14 >= 40 && c.metrics.rsi14 <= 70) : null, actual: c => 'RSI(14) ' + U.fmtNum(c.metrics.rsi14, 1) },
    { id: 'r20', label: '近 20 日涨幅为正', weight: 10, test: c => c.metrics.r20 != null ? c.metrics.r20 > 0 : null, actual: c => '20 日 ' + U.fmtPct(c.metrics.r20) },
    { id: 'near-high', label: '靠近 20 日高点（≥90%）', weight: 8, test: c => c.metrics.high20 ? c.metrics.price / c.metrics.high20 >= 0.9 : null, actual: c => '距 20 日高 ' + (((c.metrics.high20 - c.metrics.price) / c.metrics.high20) * 100).toFixed(1) + '%' },
    { id: 'volume', label: '量比处于 1–2.5 的温和放量区', weight: 7, test: c => c.quote.volRatio != null ? (c.quote.volRatio >= 1 && c.quote.volRatio <= 2.5) : null, actual: c => '量比 ' + U.fmtNum(c.quote.volRatio, 2) },
    { id: 'support', label: '距近期支撑位 3% 以上', weight: 5, test: c => c.metrics.support ? (c.metrics.price - c.metrics.support) / c.metrics.price > 0.03 : null, actual: c => '支撑 ' + U.fmtPrice(c.metrics.support) }
  ];

  function technical(quote, metrics) {
    if (!metrics) return { score: null, label: '数据不足', passed: 0, known: 0, checks: [], summary: 'K 线数据暂不可用。' };
    const ctx = { quote, metrics };
    let knownWeight = 0, passedWeight = 0;
    const checks = TECHNICAL_RULES.map(rule => {
      let pass = null;
      try { pass = rule.test(ctx); } catch (e) { pass = null; }
      if (pass !== null) {
        knownWeight += rule.weight;
        if (pass) passedWeight += rule.weight;
      }
      return { id: rule.id, label: rule.label, weight: rule.weight, pass, actual: (() => { try { return rule.actual(ctx); } catch (e) { return '—'; } })() };
    });
    const score = knownWeight ? Math.round((passedWeight / knownWeight) * 100) : null;
    const label = score == null ? '数据不足' : score >= 75 ? '强势' : score >= 55 ? '中性偏强' : score >= 35 ? '偏弱' : '弱势';
    const passCount = checks.filter(c => c.pass === true).length;
    const summary = score == null ? '技术指标暂不可用。'
      : '技术评分 ' + score + '（' + label + '），在 ' + checks.filter(c => c.pass !== null).length + ' 项有效规则中通过 ' + passCount + ' 项；' +
        (metrics.ma5 > metrics.ma20 ? '短期均线偏多，' : '短期均线偏空，') +
        (metrics.r20 != null ? '近 20 日' + U.fmtPct(metrics.r20) + '。' : '。');
    return { score, label, passed: passCount, known: checks.filter(c => c.pass !== null).length, checks, summary };
  }

  /* =========================================================
     巴菲特 / 格雷厄姆规则
     ========================================================= */
  function pct(v) { return v == null ? '—' : U.fmtNum(v, 1) + '%'; }
  function times(v) { return v == null ? '—' : U.fmtNum(v, 2) + ' 倍'; }
  function money(v) { return v == null ? '—' : U.fmtAmount(v); }

  function growthRate(annual, key) {
    const rows = annual.filter(x => x[key] != null);
    if (rows.length < 2) return null;
    const latest = rows[0][key], oldest = rows[rows.length - 1][key];
    if (latest <= 0 || oldest <= 0) return null;
    return (Math.pow(latest / oldest, 1 / (rows.length - 1)) - 1) * 100;
  }

  const BUFFETT_RULES = [
    {
      id: 'B-ROE', label: '长期 ROE 不低于 15%', weight: 20,
      test: f => f.latest.roe == null && f.roeAvg == null ? null : (f.latest.roe != null ? f.latest.roe >= 15 : true) && (f.roeAvg == null || f.roeAvg >= 12),
      actual: f => '最新 ' + pct(f.latest.roe) + ' / 近年均值 ' + pct(f.roeAvg)
    },
    {
      id: 'B-MOAT', label: '毛利率 ≥ 30% 且近年波动收敛', weight: 15,
      test: f => f.latest.grossMargin == null ? null : (f.latest.grossMargin >= 30 && (f.grossMin == null || f.grossMin >= 20) && (f.grossRange == null || f.grossRange <= 10)),
      actual: f => '最新 ' + pct(f.latest.grossMargin) + ' / 近年区间 ' + pct(f.grossMin) + '–' + pct(f.grossMax)
    },
    {
      id: 'B-MARGIN', label: '净利率 ≥ 10%', weight: 10,
      test: f => f.latest.netMargin == null ? null : f.latest.netMargin >= 10,
      actual: f => pct(f.latest.netMargin)
    },
    {
      id: 'B-DEBT', label: '资产负债率 ≤ 50%', weight: 15,
      test: f => f.latest.debtRatio == null ? null : f.latest.debtRatio <= 50,
      actual: f => pct(f.latest.debtRatio)
    },
    {
      id: 'B-CASH', label: '经营现金流为正且占营收 ≥ 5%', weight: 15,
      test: f => f.latest.ocfPerShare == null && f.latest.ocfToRevenue == null ? null : (f.latest.ocfPerShare == null || f.latest.ocfPerShare > 0) && (f.latest.ocfToRevenue == null || f.latest.ocfToRevenue >= 5),
      actual: f => '每股经营现金流 ' + (f.latest.ocfPerShare == null ? '—' : U.fmtPrice(f.latest.ocfPerShare)) + ' / 占营收 ' + pct(f.latest.ocfToRevenue)
    },
    {
      id: 'B-GROWTH', label: '营收与净利润近年保持增长', weight: 15,
      test: f => f.revenueCagr == null && f.profitCagr == null ? null : (f.revenueCagr == null || f.revenueCagr > 0) && (f.profitCagr == null || f.profitCagr > 0),
      actual: f => '营收年化 ' + pct(f.revenueCagr) + ' / 净利年化 ' + pct(f.profitCagr)
    },
    {
      id: 'B-PRICE', label: 'PE 不超过 30 倍', weight: 10,
      test: f => f.pe == null ? null : f.pe <= 30,
      actual: f => times(f.pe)
    }
  ];

  const GRAHAM_RULES = [
    { id: 'G-PE', label: 'PE ≤ 15', weight: 18, test: f => f.pe == null ? null : f.pe <= 15, actual: f => times(f.pe) },
    { id: 'G-PB', label: 'PB ≤ 1.5', weight: 18, test: f => f.pb == null ? null : f.pb <= 1.5, actual: f => times(f.pb) },
    { id: 'G-PEPB', label: 'PE × PB ≤ 22.5', weight: 14, test: f => f.pe == null || f.pb == null ? null : f.pe * f.pb <= 22.5, actual: f => f.pe == null || f.pb == null ? '—' : U.fmtNum(f.pe * f.pb, 1) },
    { id: 'G-CURRENT', label: '流动比率 ≥ 2', weight: 12, test: f => f.latest.currentRatio == null ? null : f.latest.currentRatio >= 2, actual: f => times(f.latest.currentRatio) },
    { id: 'G-DEBT', label: '资产负债率 ≤ 50%', weight: 10, test: f => f.latest.debtRatio == null ? null : f.latest.debtRatio <= 50, actual: f => pct(f.latest.debtRatio) },
    {
      id: 'G-STABLE', label: '近年净利润持续为正', weight: 15,
      test: f => f.annual.length < 3 ? null : f.annual.every(x => x.netProfit != null && x.netProfit > 0),
      actual: f => f.annual.length < 3 ? '不足 3 年' : f.annual.filter(x => x.netProfit > 0).length + ' / ' + f.annual.length + ' 年为正'
    },
    { id: 'G-MOS', label: '价格低于格雷厄姆数', weight: 13, test: f => f.grahamNumber == null ? null : f.price <= f.grahamNumber, actual: f => f.grahamNumber == null ? '—' : '格雷厄姆数 ' + U.fmtPrice(f.grahamNumber) },
    {
      id: 'G-DIVIDEND', label: '有分红记录', weight: 10,
      test: f => (f.latest.dividendPerShare == null && f.latest.dividendRatio == null) ? null : ((f.latest.dividendPerShare || 0) > 0 || (f.latest.dividendRatio || 0) > 0),
      actual: f => f.latest.dividendPerShare == null && f.latest.dividendRatio == null ? '未接入' : '每股 ' + (f.latest.dividendPerShare == null ? '—' : U.fmtPrice(f.latest.dividendPerShare))
    }
  ];

  // Walter Schloss: deep asset/earnings discounts, low leverage, a real earnings
  // record and enough liquidity. He deliberately did not demand Buffett-style
  // moats or high ROE; the two frameworks should be read side by side.
  const SCHLOSS_RULES = [
    { id: 'S-PB', label: 'PB ≤ 1.0（资产折价）', weight: 25, test: f => f.pb == null ? null : f.pb <= 1, actual: f => times(f.pb) },
    { id: 'S-PE', label: 'PE ≤ 10（低市盈率）', weight: 20, test: f => f.pe == null ? null : f.pe <= 10, actual: f => times(f.pe) },
    { id: 'S-PEPB', label: 'PE × PB ≤ 15（深度折价）', weight: 5, test: f => f.pe == null || f.pb == null ? null : f.pe * f.pb <= 15, actual: f => f.pe == null || f.pb == null ? '—' : U.fmtNum(f.pe * f.pb, 1) },
    { id: 'S-DEBT', label: '资产负债率 ≤ 50%（低杠杆）', weight: 15, test: f => f.latest.debtRatio == null ? null : f.latest.debtRatio <= 50, actual: f => pct(f.latest.debtRatio) },
    {
      id: 'S-STABLE', label: '近年净利润持续为正', weight: 15,
      test: f => f.annual.length < 3 ? null : f.annual.every(x => x.netProfit != null && x.netProfit > 0),
      actual: f => f.annual.length < 3 ? '不足 3 年' : f.annual.filter(x => x.netProfit > 0).length + ' / ' + f.annual.length + ' 年为正'
    },
    { id: 'S-CASH', label: '经营现金流为正', weight: 10, test: f => f.latest.ocfPerShare == null ? null : f.latest.ocfPerShare > 0, actual: f => f.latest.ocfPerShare == null ? '—' : U.fmtPrice(f.latest.ocfPerShare) + ' / 股' },
    { id: 'S-CURRENT', label: '流动比率 ≥ 1.5', weight: 10, test: f => f.latest.currentRatio == null ? null : f.latest.currentRatio >= 1.5, actual: f => times(f.latest.currentRatio) }
  ];

  // GuiGui's four-factor chain. Only factors 2 and 3 can be proxied with the
  // available public financial fields; business quality stays explicitly manual.
  const GUIGUI_RULES = [
    {
      id: 'GG-BIZ', label: '商业模式代理：毛利率 ≥30%、净利率 ≥10%、ROE ≥10%', weight: 20,
      test: f => (f.latest.grossMargin == null && f.latest.netMargin == null && f.latest.roe == null) ? null
        : (f.latest.grossMargin == null || f.latest.grossMargin >= 30) &&
          (f.latest.netMargin == null || f.latest.netMargin >= 10) &&
          (f.latest.roe == null || f.latest.roe >= 10),
      actual: f => '毛利 ' + pct(f.latest.grossMargin) + ' / 净利 ' + pct(f.latest.netMargin) + ' / ROE ' + pct(f.latest.roe)
    },
    {
      id: 'GG-MOAT', label: '毛利率近年波动 ≤10 个百分点', weight: 10,
      test: f => f.grossRange == null ? null : f.grossRange <= 10,
      actual: f => f.grossRange == null ? '样本不足' : '区间 ' + pct(f.grossMin) + '–' + pct(f.grossMax)
    },
    {
      id: 'GG-RETURN', label: '穿透回报（股息率近似）达到目标', weight: 25,
      test: f => f.divYield == null ? null : f.divYield >= f.divTarget,
      actual: f => f.divYield == null ? '分红数据未接入' : pct(f.divYield) + ' / 目标 ' + f.divTarget + '%'
    },
    {
      id: 'GG-CASH', label: '经营现金流为正且占营收 ≥5%', weight: 20,
      test: f => (f.latest.ocfPerShare == null && f.latest.ocfToRevenue == null) ? null
        : (f.latest.ocfPerShare == null || f.latest.ocfPerShare > 0) && (f.latest.ocfToRevenue == null || f.latest.ocfToRevenue >= 5),
      actual: f => '每股 ' + (f.latest.ocfPerShare == null ? '—' : U.fmtPrice(f.latest.ocfPerShare)) + ' / 占营收 ' + pct(f.latest.ocfToRevenue)
    },
    {
      id: 'GG-DEBT', label: '资产负债率 ≤60%', weight: 15,
      test: f => f.latest.debtRatio == null ? null : f.latest.debtRatio <= 60,
      actual: f => pct(f.latest.debtRatio)
    },
    {
      id: 'GG-PRICE', label: 'PE ≤20（价格纪律）', weight: 10,
      test: f => f.pe == null ? null : f.pe <= 20,
      actual: f => times(f.pe)
    }
  ];

  function evaluate(defs, f) {
    let knownWeight = 0, passedWeight = 0;
    const checks = defs.map(rule => {
      let pass = null;
      try { pass = rule.test(f); } catch (e) { pass = null; }
      if (pass !== null) {
        knownWeight += rule.weight;
        if (pass) passedWeight += rule.weight;
      }
      return { id: rule.id, label: rule.label, weight: rule.weight, pass, actual: (() => { try { return rule.actual(f); } catch (e) { return '—'; } })() };
    });
    return {
      score: knownWeight ? Math.round((passedWeight / knownWeight) * 100) : null,
      passed: checks.filter(c => c.pass === true).length,
      known: checks.filter(c => c.pass !== null).length,
      checks
    };
  }

  function analyze(ctx) {
    const quote = ctx.quote || {};
    const metrics = ctx.metrics || null;
    const f = ctx.fundamentals || null;
    const tech = technical(quote, metrics);
    if (!f || !f.latest) {
      return {
        tech,
        fundamentals: f,
        buffett: { score: null, passed: 0, known: 0, checks: [] },
        graham: { score: null, passed: 0, known: 0, checks: [] },
        schloss: { score: null, passed: 0, known: 0, checks: [] },
        gugui: { score: null, passed: 0, known: 0, checks: [], businessScore: null, divYield: null, divTarget: 3, position: '—', summary: '财报数据不可用' },
        value: { score: null, verdict: '财报数据不可用', summary: '未能取得该标的的财务报表，技术面评分仍可参考。', marginOfSafety: null },
        rows: [], flags: ['财报数据不可用']
      };
    }
    const latest = f.latest;
    const annual = (f.annual || []).slice();
    const roeValues = annual.map(x => x.roe).filter(v => v != null);
    const grossValues = annual.map(x => x.grossMargin).filter(v => v != null);
    const bps = latest.bps != null ? latest.bps : (annual[0] && annual[0].bps);
    const annualEps = (annual[0] && annual[0].eps) != null ? annual[0].eps : latest.eps;
    const pe = quote.pe != null && quote.pe > 0 ? quote.pe : null;
    const pb = (quote.pb != null && quote.pb > 0) ? quote.pb : (bps && quote.price ? quote.price / bps : null);
    const annualDps = (annual[0] && annual[0].dividendPerShare != null) ? annual[0].dividendPerShare : latest.dividendPerShare;
    const divYield = latest.dividendYield != null
      ? latest.dividendYield
      : (annualDps != null && quote.price ? annualDps / quote.price * 100 : null);
    const divTarget = quote.market === 116 ? 4 : 3;
    const grahamNumber = (annualEps != null && annualEps > 0 && bps != null && bps > 0) ? Math.sqrt(22.5 * annualEps * bps) : null;
    const mos = (grahamNumber != null && quote.price != null) ? ((grahamNumber - quote.price) / grahamNumber) * 100 : null;
    const fctx = {
      latest, annual, quote, pe, pb,
      roeAvg: roeValues.length ? roeValues.reduce((s, v) => s + v, 0) / roeValues.length : null,
      grossMin: grossValues.length ? Math.min.apply(null, grossValues) : null,
      grossMax: grossValues.length ? Math.max.apply(null, grossValues) : null,
      grossRange: grossValues.length >= 2 ? Math.max.apply(null, grossValues) - Math.min.apply(null, grossValues) : null,
      revenueCagr: growthRate(annual, 'revenue'),
      profitCagr: growthRate(annual, 'netProfit'),
      grahamNumber, price: quote.price,
      divYield, divTarget
    };
    const buffett = evaluate(BUFFETT_RULES, fctx);
    const graham = evaluate(GRAHAM_RULES, fctx);
    const schloss = evaluate(SCHLOSS_RULES, fctx);
    const gugui = evaluate(GUIGUI_RULES, fctx);
    const business = evaluate(GUIGUI_RULES.slice(0, 2), fctx);
    gugui.businessScore = business.score;
    gugui.divYield = divYield;
    gugui.divTarget = divTarget;
    gugui.returnPass = divYield == null ? null : divYield >= divTarget;
    gugui.cashPass = fctx.latest.ocfPerShare == null && fctx.latest.ocfToRevenue == null ? null
      : (fctx.latest.ocfPerShare == null || fctx.latest.ocfPerShare > 0) && (fctx.latest.ocfToRevenue == null || fctx.latest.ocfToRevenue >= 5);
    gugui.position = gugui.score == null ? '—' : gugui.score >= 75 ? '20–30%' : gugui.score >= 60 ? '10–20%' : gugui.score >= 45 ? '5–10%' : '≤5% / 观察';
    gugui.summary = '商业模式代理 ' + (business.score == null ? '—' : business.score + ' 分') + '（人工确认）；穿透回报约 ' +
      (divYield == null ? '未接入' : pct(divYield)) + '（目标 ' + divTarget + '%）；经营现金流' +
      (gugui.cashPass == null ? '数据不足' : gugui.cashPass ? '达标' : '未达标') + '；建议单票上限 ' + gugui.position + '，最终仓位需人工决定。';
    const scores = [buffett.score, graham.score].filter(v => v != null);
    let valueScore = scores.length ? Math.round(buffett.score != null && graham.score != null ? buffett.score * 0.6 + graham.score * 0.4 : scores[0]) : null;
    // A high Graham score can never make a low-ROE business look like a quality
    // compounder; cap the composite when the core Buffett quality gate fails.
    if (valueScore != null && latest.roe != null && latest.roe < 10) valueScore = Math.min(valueScore, 55);
    if (valueScore != null && latest.netProfit != null && latest.netProfit < 0) valueScore = Math.min(valueScore, 40);
    if (valueScore != null && latest.debtRatio != null && latest.debtRatio > 70) valueScore = Math.min(valueScore, 50);
    let verdict = '数据不足';
    if (valueScore != null) {
      if (valueScore >= 75) verdict = mos != null && mos > 0 ? '质量与估值均较优，存在安全边际' : '质量较优，估值仍需等待';
      else if (valueScore >= 60) verdict = '质地尚可，建议跟踪估值';
      else if (valueScore >= 45) verdict = '估值与质量一般，安全边际有限';
      else verdict = '当前安全边际不足';
    }
    const flags = [];
    if (pe != null && pe > 40) flags.push('PE 偏高');
    if (latest.debtRatio != null && latest.debtRatio > 70) flags.push('负债率偏高');
    if (latest.netProfit != null && latest.netProfit < 0) flags.push('最新净利润为负');
    if (latest.ocfPerShare != null && latest.ocfPerShare < 0) flags.push('经营现金流为负');
    if (latest.roe != null && latest.roe < 8) flags.push('ROE 偏低');
    else if (latest.roe != null && latest.roe < 10) flags.push('ROE 低于 10%');
    if (annual.length < 3) flags.push('年报样本不足 3 年');
    if (!flags.length) flags.push('未触发明显财务风险规则');
    const summary = 'ROE ' + pct(latest.roe) + '、毛利率 ' + pct(latest.grossMargin) + '、资产负债率 ' + pct(latest.debtRatio) +
      '；PE ' + times(pe) + '、PB ' + times(pb) + '。' +
      (grahamNumber != null ? '格雷厄姆数约 ' + U.fmtPrice(grahamNumber) + '，现价' + (mos > 0 ? '低于' : '高于') + '该值 ' + Math.abs(mos).toFixed(1) + '%。' : '') +
      '巴菲特规则通过 ' + buffett.passed + '/' + buffett.known + ' 项，格雷厄姆规则通过 ' + graham.passed + '/' + graham.known + ' 项，施洛斯规则通过 ' + schloss.passed + '/' + schloss.known + ' 项，龟龟规则通过 ' + gugui.passed + '/' + gugui.known + ' 项。';
    return {
      tech, fundamentals: f, buffett, graham, schloss, gugui,
      value: { score: valueScore, verdict, summary, marginOfSafety: mos, grahamNumber, pe, pb },
      rows: annual.slice(0, 5), flags
    };
  }

  /* =========================================================
     渲染
     ========================================================= */
  function checkHtml(check) {
    const cls = check.pass === true ? 'is-pass' : check.pass === false ? 'is-fail' : 'is-unknown';
    const icon = check.pass === true ? '✓' : check.pass === false ? '×' : '?';
    return '<div class="val-check ' + cls + '"><span class="val-check-icon">' + icon + '</span>' +
      '<span class="val-check-label">' + U.escapeHtml(check.label) + '</span>' +
      '<b>' + U.escapeHtml(check.actual) + '</b></div>';
  }

  function rowsHtml(rows, currency) {
    if (!rows.length) return '<div class="val-empty">暂无年度财报数据</div>';
    return '<div class="val-table-wrap"><table class="data val-table"><thead><tr>' +
      '<th>报告期</th><th>营收</th><th>净利润</th><th>ROE</th><th>毛利率</th><th>净利率</th><th>负债率</th><th>经营现金流/股</th>' +
      '</tr></thead><tbody>' + rows.map(row =>
        '<tr><td>' + U.escapeHtml(row.date.slice(0, 7)) + '</td>' +
        '<td class="num">' + money(row.revenue) + '</td>' +
        '<td class="num ' + U.dirOf(row.netProfit) + '">' + money(row.netProfit) + '</td>' +
        '<td class="num">' + pct(row.roe) + '</td>' +
        '<td class="num">' + pct(row.grossMargin) + '</td>' +
        '<td class="num">' + pct(row.netMargin) + '</td>' +
        '<td class="num">' + pct(row.debtRatio) + '</td>' +
        '<td class="num">' + (row.ocfPerShare == null ? '—' : U.fmtPrice(row.ocfPerShare)) + '</td></tr>'
      ).join('') + '</tbody></table></div><div class="val-note">单位：' + U.escapeHtml(currency || '原始币种') + '；年报口径，最多 5 期。</div>';
  }

  function scoreBadge(score, label) {
    const cls = score == null ? 'is-na' : score >= 70 ? 'is-good' : score >= 50 ? 'is-mid' : 'is-low';
    return '<div class="val-score ' + cls + '"><b>' + (score == null ? '—' : score) + '</b><span>' + U.escapeHtml(label) + '</span></div>';
  }

  function render(result, opts) {
    const o = opts || {};
    const f = result.fundamentals;
    const header = '<div class="val-head">' +
      scoreBadge(result.value.score, '综合价值') +
      '<div class="val-verdict"><div class="val-verdict-title">' + U.escapeHtml(result.value.verdict) + '</div>' +
      '<div class="val-verdict-sub">' + U.escapeHtml(result.value.summary) + '</div></div>' +
      '<div class="val-scores">' + scoreBadge(result.buffett.score, '巴菲特') + scoreBadge(result.graham.score, '格雷厄姆') + scoreBadge(result.schloss.score, '施洛斯') + '</div>' +
      '</div>';
    const flags = '<div class="val-flags">' + result.flags.map(flag => '<span class="val-flag">' + U.escapeHtml(flag) + '</span>').join('') + '</div>';
    const table = '<div class="val-block"><div class="val-block-title">财务报表概览' + (f ? '<span class="val-source">F10 · ' + U.escapeHtml(f.currency || '') + '</span>' : '') + '</div>' + rowsHtml(result.rows, f && f.currency) + '</div>';
    const buffett = '<div class="val-block"><div class="val-block-title">巴菲特体系 · ' + result.buffett.passed + '/' + result.buffett.known + '</div>' +
      '<div class="val-checks">' + result.buffett.checks.map(checkHtml).join('') + '</div></div>';
    const graham = '<div class="val-block"><div class="val-block-title">格雷厄姆体系 · ' + result.graham.passed + '/' + result.graham.known + '</div>' +
      '<div class="val-checks">' + result.graham.checks.map(checkHtml).join('') + '</div></div>';
    const tech = result.tech ? '<div class="val-block"><div class="val-block-title">技术面 · ' + (result.tech.score == null ? '—' : result.tech.score + ' 分 · ' + result.tech.label) + '</div>' +
      '<div class="val-tech-summary">' + U.escapeHtml(result.tech.summary) + '</div>' +
      '<div class="val-checks val-checks-compact">' + result.tech.checks.map(checkHtml).join('') + '</div></div>' : '';
    const schloss = '<div class="val-block val-schloss"><div class="val-block-title">施洛斯体系 · ' + result.schloss.passed + '/' + result.schloss.known + '</div>' +
      '<div class="val-tech-summary">低 PB、低 PE、低负债、盈利有记录、现金为正；施洛斯不要求护城河或高 ROE，强调分散持有、简单生意和耐心。' +
      (result.schloss.known === 0 ? ' 当前缺少财务字段，无法评分。' : '') + '</div>' +
      '<div class="val-checks val-checks-compact">' + result.schloss.checks.map(checkHtml).join('') + '</div></div>';
    const g = result.gugui;
    const ocf = result.fundamentals && result.fundamentals.latest ? result.fundamentals.latest.ocfPerShare : null;
    const stateClass = value => value === true ? 'is-pass' : value === false ? 'is-fail' : 'is-unknown';
    const guiguiCards =
      '<div class="val-gugui-card"><span>① 商业模式</span><b>代理 ' + (g.businessScore == null ? '—' : g.businessScore) + ' 分</b><small>毛利 / 净利 / ROE 代理</small><em class="is-unknown">人工确认</em></div>' +
      '<div class="val-gugui-card"><span>② 穿透回报</span><b>' + (g.divYield == null ? '—' : pct(g.divYield)) + '</b><small>目标 ' + g.divTarget + '% · 股息率近似</small><em class="' + stateClass(g.returnPass) + '">' + (g.returnPass === true ? '达标' : g.returnPass === false ? '未达标' : '未接入') + '</em></div>' +
      '<div class="val-gugui-card"><span>③ 可支配现金</span><b>' + (ocf == null ? '—' : U.fmtPrice(ocf)) + '</b><small>经营现金流 / 股</small><em class="' + stateClass(g.cashPass) + '">' + (g.cashPass === true ? '达标' : g.cashPass === false ? '未达标' : '数据不足') + '</em></div>' +
      '<div class="val-gugui-card"><span>④ 仓位</span><b>' + U.escapeHtml(g.position) + '</b><small>单票上限，不是建议</small><em class="is-unknown">人工决定</em></div>';
    const gugui = '<div class="val-block val-gugui"><div class="val-block-title">龟龟投资法 · 四因子 · ' + (g.score == null ? '—' : g.score + ' 分') + '</div>' +
      '<div class="val-tech-summary">流水线顺序：商业模式 → 穿透回报率 → 可支配现金结余 → 仓位；不要求高 ROE，但要求现金真实、价格有回报。自动项只是代理，商业模式必须人工确认。</div>' +
      '<div class="val-gugui-flow">' + guiguiCards + '</div>' +
      '<div class="val-checks val-checks-compact">' + g.checks.map(checkHtml).join('') + '</div>' +
      '<div class="val-note">' + U.escapeHtml(g.summary) + '</div></div>';
    const disclaimer = '<div class="val-disclaimer">以上为规则自动归纳，依据公开财报与行情数据，仅供研究参考，不构成投资建议。</div>';
    return '<div class="val-wrap">' + header + flags + tech + table +
      '<div class="val-two">' + buffett + graham + '</div>' + schloss + gugui + disclaimer + '</div>';
  }

  IW.value = { analyze, technical, render, pct, times, money, BUFFETT_RULES, GRAHAM_RULES, SCHLOSS_RULES, TECHNICAL_RULES };
})();

;

/* ---- store.js ---- */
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

;

/* ---- view-overview.js ---- */
/* 市场总览（M1） */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;

  let S = null;

  function shell() {
    return '' +
      '<div class="view-head">' +
        '<div class="vh-left"><h2>市场总览</h2><p>指数、情绪与板块结构 · 指数每 5 秒刷新</p></div>' +
        '<div class="vh-actions">' +
          '<div class="seg" id="period-seg">' +
            '<button type="button" data-period="intraday">分时</button>' +
            '<button type="button" data-period="day">日 K</button>' +
            '<button type="button" data-period="week">周 K</button>' +
          '</div>' +
          '<span class="vh-time" id="ov-time">更新于 —</span>' +
        '</div>' +
      '</div>' +
      '<div id="ov-banner"></div>' +
      '<div class="index-grid" id="index-grid">' +
        U.skeletonIndexCard().repeat(5) +
      '</div>' +
      '<div id="feature-slot"><div class="feature-bar"><div class="feature-icon">' + U.icon('chart') + '</div><div class="feature-main"><div class="skeleton sk-line" style="width:54%;height:13px"></div></div></div></div>' +
      '<div class="card sentiment-card" id="sentiment-card">' +
        '<div class="card-head bordered">' +
          '<div class="card-title">' + U.icon('chart') + '市场情绪</div>' +
          '<div class="card-tools"><span class="card-sub">涨跌家数按行业板块汇总</span></div>' +
        '</div>' +
        '<div class="card-body" id="senti-body">' +
          '<div class="sk-card" style="padding:0 0 6px">' +
            '<div class="skeleton" style="height:26px;width:40%"></div>' +
            '<div class="skeleton" style="height:11px;margin-top:14px"></div>' +
            '<div class="skeleton sk-line w60" style="margin-top:14px"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card treemap-card">' +
        '<div class="card-head bordered">' +
          '<div class="card-title">' + U.icon('grid') + '市场结构<span class="card-sub" style="font-weight:400;margin-left:4px">行业板块热力图 · 面积 = 成交额，颜色 = 涨跌幅</span></div>' +
          '<div class="card-tools"><span class="card-sub" id="tm-count">—</span></div>' +
        '</div>' +
        '<div class="card-body" style="padding-top:10px">' +
          '<div class="treemap" id="treemap"></div>' +
          '<div class="treemap-foot">' +
            '<div class="tm-scale"><span>跌</span><span class="tm-gradient"></span><span>涨</span></div>' +
            '<span>颜色深浅代表涨跌幅大小</span>' +
            '<span class="spacer"></span>' +
            '<span id="tm-updated">—</span>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function startTimers() {
    if (!S || S.timers.length) return;
    S.timers.push(setInterval(() => { if (!document.hidden) refreshQuotes(); }, 5000));
    S.timers.push(setInterval(() => { if (!document.hidden) { refreshSparks(); refreshMarket(); } }, 60000));
  }

  function clearTimers() {
    if (!S) return;
    S.timers.forEach(t => clearInterval(t));
    S.timers = [];
  }

  function mount(root) {
    S = {
      root: root, refs: {}, quotes: [], sparks: {}, sectors: [], limits: null, north: null,
      amountPrev: null, period: U.storage.get('period', 'intraday'), cardEls: {},
      sparkSeq: 0, timers: [], marketAt: 0, mounted: true, error: '',
      ac: new AbortController()
    };
    if (['intraday', 'day', 'week'].indexOf(S.period) < 0) S.period = 'intraday';
    root.innerHTML = shell();
    S.refs.grid = U.$('#index-grid', root);
    S.refs.feature = U.$('#feature-slot', root);
    S.refs.senti = U.$('#senti-body', root);
    S.refs.treemap = U.$('#treemap', root);
    S.refs.tmCount = U.$('#tm-count', root);
    S.refs.tmUpdated = U.$('#tm-updated', root);
    S.refs.banner = U.$('#ov-banner', root);
    S.refs.time = U.$('#ov-time', root);
    S.refs.period = U.$('#period-seg', root);

    paintPeriodButtons();
    bind();
    refreshAll();
    startTimers();
    if (IW.app) IW.app.markUpdated();
  }

  function bind() {
    S.root.addEventListener('click', e => {
      const periodBtn = e.target.closest('[data-period]');
      if (periodBtn) {
        const p = periodBtn.getAttribute('data-period');
        if (p && p !== S.period) {
          S.period = p;
          U.storage.set('period', p);
          paintPeriodButtons();
          paintSparkLabels();
          refreshSparks();
        }
        return;
      }
      const indexCard = e.target.closest('.index-card[data-secid]');
      if (indexCard) {
        const secid = indexCard.getAttribute('data-secid');
        if (IW.drawer) IW.drawer.open(secid);
        return;
      }
      const action = e.target.closest('[data-action]');
      if (!action) return;
      const name = action.getAttribute('data-action');
      if (name === 'retry-market') refreshMarket();
      if (name === 'retry-quotes') refreshQuotes();
      if (name === 'retry-connect' && IW.app) IW.app.reconnect();
    }, { signal: S.ac.signal });
    S.onResize = U.debounce(() => {
      paintSparks();
      renderTreemap();
    }, 180);
    window.addEventListener('resize', S.onResize, { signal: S.ac.signal });
  }

  function paintPeriodButtons() {
    if (!S.refs.period) return;
    U.$$('button', S.refs.period).forEach(b => {
      b.classList.toggle('is-active', b.getAttribute('data-period') === S.period);
    });
    paintSparkLabels();
  }

  function paintSparkLabels() {
    const label = S.period === 'intraday' ? '分时' : (S.period === 'day' ? '60 日' : '52 周');
    Object.keys(S.cardEls).forEach(secid => {
      const el = S.cardEls[secid].root.querySelector('.ic-spark-label');
      if (el) el.textContent = label;
    });
  }

  async function refreshAll() {
    await Promise.all([refreshQuotes(), refreshSparks(), refreshMarket()]);
    if (S) S.refs.time.textContent = '更新于 ' + U.hms();
  }

  async function refreshQuotes() {
    if (!S) return;
    const list = await API.quotes(API.INDEX_META);
    if (!S) return;
    if (!list || !list.length) {
      S.error = '指数行情加载失败';
      paintBanner();
      return;
    }
    S.quotes = list;
    const mode = API.state.mode;
    paintCards();
    if (S.lastMode && S.lastMode !== mode) refreshSparks();
    S.lastMode = mode;
    if (S.sectors.length) { paintSentiment(); paintFeature(); }
    paintBanner();
    if (IW.app) IW.app.markUpdated();
    S.refs.time.textContent = '更新于 ' + U.hms();
  }

  function buildCards() {
    const grid = S.refs.grid;
    grid.innerHTML = '';
    S.cardEls = {};
    API.INDEX_META.forEach(meta => {
      const card = document.createElement('article');
      card.className = 'card index-card';
      card.setAttribute('data-secid', meta.secid);
      const suffix = meta.code + (meta.market === 1 ? '.SH' : (meta.market === 0 ? '.SZ' : ''));
      card.innerHTML = '' +
        '<div class="ic-top">' +
          '<div><div class="ic-name">' + U.escapeHtml(meta.name) + '</div>' +
          '<div class="ic-code">' + U.escapeHtml(suffix) + '</div></div>' +
          '<span class="ic-market">' + (meta.market === 1 ? '沪' : meta.market === 0 ? '深' : '港') + '</span>' +
        '</div>' +
        '<div class="ic-price-row"><span class="ic-price num">—</span><span class="ic-pct num flat">—</span></div>' +
        '<div class="ic-sub"><span>涨跌 <b class="ic-chg">—</b></span><span>成交 <b class="ic-amount">—</b></span></div>' +
        '<div class="ic-spark"><canvas></canvas><span class="ic-spark-label">分时</span><span class="ic-open">详情<i>›</i></span></div>';
      grid.appendChild(card);
      S.cardEls[meta.secid] = {
        root: card,
        price: card.querySelector('.ic-price'),
        pct: card.querySelector('.ic-pct'),
        chg: card.querySelector('.ic-chg'),
        amount: card.querySelector('.ic-amount'),
        canvas: card.querySelector('canvas')
      };
    });
    paintSparkLabels();
  }

  function paintCards() {
    if (!S.quotes.length) return;
    if (!Object.keys(S.cardEls).length) buildCards();
    API.INDEX_META.forEach(meta => {
      const q = S.quotes.find(x => x.secid === meta.secid);
      const card = S.cardEls[meta.secid];
      if (!q || !card) return;
      const dir = U.dirOf(q.pct);
      card.root.classList.remove('tone-up', 'tone-down', 'tone-flat');
      card.root.classList.add('tone-' + dir);
      card.price.textContent = U.fmtPrice(q.price, 2);
      card.price.className = 'ic-price num ' + dir;
      card.pct.innerHTML = '<span class="arrow">' + U.arrowOf(q.pct) + '</span>' + U.fmtPct(q.pct);
      card.pct.className = 'ic-pct num ' + dir;
      card.chg.textContent = U.fmtSigned(q.chg, 2);
      card.chg.className = 'ic-chg ' + dir;
      card.amount.textContent = U.fmtAmount(q.amount);
      card.amount.className = 'ic-amount';
      card.canvas.title = meta.name + ' ' + (S.period === 'intraday' ? '分时走势' : (S.period === 'day' ? '近 60 日' : '近 52 周'));
    });
    paintSparks();
  }

  async function refreshSparks() {
    if (!S) return;
    const seq = ++S.sparkSeq;
    const period = S.period;
    const results = await Promise.all(API.INDEX_META.map(async meta => {
      try {
        if (period === 'intraday') {
          const t = await API.trends(meta);
          return { secid: meta.secid, points: t.points.map(p => p.price), base: t.prevClose };
        }
        const bars = await API.kline(meta, period === 'week' ? 102 : 101, period === 'week' ? 52 : 60, 5 * 60 * 1000);
        return { secid: meta.secid, points: bars.map(b => b.close), base: bars.length ? bars[0].close : null };
      } catch (e) {
        return { secid: meta.secid, points: [], base: null };
      }
    }));
    if (!S || seq !== S.sparkSeq || period !== S.period) return;
    results.forEach(r => {
      if (r.points.length) S.sparks[r.secid] = r;
      else delete S.sparks[r.secid];
    });
    paintSparks();
  }

  function paintSparks() {
    if (!S) return;
    API.INDEX_META.forEach(meta => {
      const card = S.cardEls[meta.secid];
      if (!card) return;
      const data = S.sparks[meta.secid];
      if (!data || !data.points.length) {
        const canvas = card.canvas;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.restore();
        }
        return;
      }
      const q = S.quotes.find(x => x.secid === meta.secid);
      const dir = q ? U.dirOf(q.pct) : 'flat';
      IW.charts.sparkline(card.canvas, data.points, {
        baseline: data.base,
        color: dir === 'up' ? '#E4393C' : (dir === 'down' ? '#1BA035' : '#8A919F')
      });
    });
  }

  async function refreshMarket() {
    if (!S) return;
    S.error = '';
    try {
      const [sectors, limits, north, prevAmt] = await Promise.all([
        API.sectors(), API.limits(), API.north(), fetchAmountPrev()
      ]);
      if (!S) return;
      S.sectors = sectors || [];
      S.limits = limits;
      S.north = north;
      S.amountPrev = prevAmt;
      S.marketAt = Date.now();
      paintSentiment();
      paintFeature();
      renderTreemap();
    } catch (e) {
      if (!S) return;
      S.error = '板块数据加载失败';
      S.refs.senti.innerHTML = U.errorState('市场情绪数据加载失败', 'retry-market');
      S.refs.treemap.innerHTML = U.errorState('行业板块数据加载失败', 'retry-market');
    }
  }

  async function fetchAmountPrev() {
    try {
      const [sh, sz] = await Promise.all([
        API.kline(API.INDEX_META[0], 101, 4, 5 * 60 * 1000),
        API.kline(API.INDEX_META[1], 101, 4, 5 * 60 * 1000)
      ]);
      if (sh.length < 2 || sz.length < 2) return null;
      const prevSh = sh[sh.length - 2], prevSz = sz[sz.length - 2];
      if (!prevSh.amount || !prevSz.amount) return null;
      return prevSh.amount + prevSz.amount;
    } catch (e) { return null; }
  }

  function breadth() {
    const list = S.sectors || [];
    let adv = 0, dec = 0;
    list.forEach(s => { adv += s.adv || 0; dec += s.dec || 0; });
    return { adv, dec, total: adv + dec, count: list.length };
  }

  function marketAmount() {
    const sh = S.quotes.find(q => q.secid === '1.000001');
    const sz = S.quotes.find(q => q.secid === '0.399001');
    if (!sh || !sz || !sh.amount || !sz.amount) return null;
    return sh.amount + sz.amount;
  }

  function paintSentiment() {
    const b = breadth();
    const amount = marketAmount();
    const ratio = b.dec ? (b.adv / b.dec) : null;
    const upPct = b.total ? (b.adv / b.total) * 100 : 50;
    const downPct = 100 - upPct;
    const limitUp = S.limits && S.limits.up != null ? S.limits.up : null;
    const limitDown = S.limits && S.limits.down != null ? S.limits.down : null;
    const amtDelta = (amount && S.amountPrev) ? ((amount / S.amountPrev - 1) * 100) : null;

    const northText = S.north && S.north.value ? U.fmtAmount(S.north.value * 1e4) : '—';
    const html = '' +
      '<div class="senti-layout">' +
        '<div class="senti-left">' +
          '<div class="senti-top">' +
            '<div class="senti-count"><b class="up num">' + (b.adv ? U.fmtNum(b.adv, 0) : '—') + '</b><span>上涨家数</span></div>' +
            '<div class="senti-divider"></div>' +
            '<div class="senti-count"><b class="down num">' + (b.dec ? U.fmtNum(b.dec, 0) : '—') + '</b><span>下跌家数</span></div>' +
          '</div>' +
          '<div class="breadth-bar" title="上涨 ' + upPct.toFixed(1) + '% / 下跌 ' + downPct.toFixed(1) + '%">' +
            '<span class="bb-up" style="width:' + upPct.toFixed(2) + '%"></span>' +
            '<span class="bb-down" style="width:' + downPct.toFixed(2) + '%"></span>' +
          '</div>' +
          '<div class="breadth-legend">' +
            '<span><i style="background:var(--up)"></i>上涨 ' + upPct.toFixed(1) + '%</span>' +
            '<span><i style="background:var(--down)"></i>下跌 ' + downPct.toFixed(1) + '%</span>' +
            '<span>' + (ratio ? '涨跌比 ' + ratio.toFixed(2) : '涨跌比 —') + '</span>' +
          '</div>' +
          '<div class="hint" style="margin-top:7px">共统计 ' + (b.count || '—') + ' 个行业板块的涨跌家数</div>' +
        '</div>' +
        '<div class="stat-grid">' +
          '<div class="stat"><div class="stat-label">涨停家数</div><div class="stat-value up">' + (limitUp == null ? '—' : U.fmtNum(limitUp, 0)) + '<small>家</small></div><div class="stat-delta">' + (limitUp == null ? '接口暂无数据' : '短线情绪参考') + '</div></div>' +
          '<div class="stat"><div class="stat-label">跌停家数</div><div class="stat-value ' + (limitDown ? 'down' : 'flat') + '">' + (limitDown == null ? '—' : U.fmtNum(limitDown, 0)) + '<small>家</small></div><div class="stat-delta">' + (limitDown == null ? '接口暂无数据' : '风险释放参考') + '</div></div>' +
          '<div class="stat"><div class="stat-label">两市成交额</div><div class="stat-value">' + (amount ? U.fmtAmount(amount) : '—') + '</div><div class="stat-delta ' + (amtDelta != null ? U.dirOf(amtDelta) : '') + '">' + (amtDelta == null ? '较上日 —' : '较上日 ' + (amtDelta > 0 ? '▲' : '▼') + ' ' + Math.abs(amtDelta).toFixed(1) + '%') + '</div></div>' +
          '<div class="stat" title="北向资金实时净买额自 2024 年起不再逐笔披露，接口无有效数据时显示 —"><div class="stat-label">北向资金</div><div class="stat-value flat">' + northText + '</div><div class="stat-delta">' + (northText === '—' ? '实时数据未披露' : '当日净买额') + '</div></div>' +
        '</div>' +
      '</div>';

    S.refs.senti.innerHTML = html;
  }

  function buildFeatureCtx() {
    const b = breadth();
    const amount = marketAmount();
    const sorted = (S.sectors || []).slice().sort((x, y) => (y.pct || 0) - (x.pct || 0));
    return {
      indices: S.quotes, adv: b.adv || null, dec: b.dec || null,
      amount: amount, amountPrev: S.amountPrev,
      limitUp: S.limits ? S.limits.up : null,
      limitDown: S.limits ? S.limits.down : null,
      topSector: sorted[0] || null
    };
  }

  function paintFeature() {
    const ctx = buildFeatureCtx();
    const f = IW.rules.marketFeature(ctx);
    S.feature = f;
    const ruleText = f.ruleIds.length ? f.ruleIds.join(' · ') : '—';
    S.refs.feature.innerHTML = '' +
      '<div class="feature-bar">' +
        '<div class="feature-icon">' + U.icon('chart') + '</div>' +
        '<div class="feature-main">' +
          '<div class="feature-label">一句话市场特征 · 规则生成</div>' +
          '<div class="feature-text">' + U.escapeHtml(f.text) + '</div>' +
        '</div>' +
        '<span class="feature-rules" title="触发规则：' + U.escapeHtml(ruleText) + '">' + U.escapeHtml(ruleText) + '</span>' +
      '</div>';
  }

  function renderTreemap() {
    if (!S || !S.refs.treemap) return;
    const list = (S.sectors || []).slice().sort((a, b) => (b.amount || 0) - (a.amount || 0)).slice(0, 42);
    if (!list.length) {
      S.refs.treemap.innerHTML = U.emptyState({
        icon: 'grid', title: '板块数据暂不可用',
        desc: '行业板块接口暂未返回数据，指数与自选行情不受影响。',
        action: { id: 'retry-market', label: '重试板块' }
      });
      if (S.refs.tmCount) S.refs.tmCount.textContent = '—';
      return;
    }
    IW.charts.treemap(S.refs.treemap, list);
    if (S.refs.tmCount) S.refs.tmCount.textContent = '前 ' + list.length + ' 个板块';
    if (S.refs.tmUpdated) S.refs.tmUpdated.textContent = '板块更新 ' + U.hms(new Date(S.marketAt || Date.now()));
  }

  function paintBanner() {
    if (!S.refs.banner) return;
    if (API.state.mode === 'demo') {
      S.refs.banner.innerHTML = '' +
        '<div class="data-banner">' + U.icon('warning') +
          '<span>实时行情接口不可用，当前为<b>演示数据</b>，仅用于界面与规则演示。</span>' +
          '<button class="btn btn-sm" data-action="retry-connect">重试连接</button>' +
        '</div>';
    } else if (API.state.lastError && API.state.failures > 0) {
      S.refs.banner.innerHTML = '' +
        '<div class="data-banner">' + U.icon('warning') +
          '<span>行情刷新异常（' + U.escapeHtml(API.state.lastError) + '），正在展示最近一次成功数据。</span>' +
          '<button class="btn btn-sm" data-action="retry-connect">重试</button>' +
        '</div>';
    } else {
      S.refs.banner.innerHTML = '';
    }
  }

  function pause() { clearTimers(); }
  function resume() {
    if (!S) return;
    startTimers();
    refreshAll();
  }
  function unmount() {
    if (!S) return;
    clearTimers();
    // Click and resize listeners live on the persistent #view-root and window,
    // so abort them explicitly; otherwise each visit stacks another copy and a
    // single click runs N handlers.
    if (S.ac) S.ac.abort();
    S = null;
  }

  IW.views = IW.views || {};
  IW.views.overview = { mount, unmount, pause, resume, refreshAll };
})();

;

/* ---- view-watchlist.js ---- */
/* 自选股监控（M2） */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;

  const COLS = [
    { key: 'name', label: '名称 / 代码', align: 'left' },
    { key: 'price', label: '现价' },
    { key: 'pct', label: '涨跌幅' },
    { key: 'amount', label: '成交额' },
    { key: 'turnover', label: '换手率' },
    { key: 'volRatio', label: '量比' },
    { key: 'r5', label: '5 日涨幅' },
    { key: 'r20', label: '20 日涨幅' },
    { key: 'pe', label: 'PE(动)' },
    { key: 'flags', label: '异动', sortable: false }
  ];

  let S = null;

  function shell() {
    return '' +
      '<div class="view-sticky">' +
      '<div class="view-head">' +
        '<div class="vh-left"><h2>自选监控</h2><p>自选股实时行情、异动标记与快速详情 · 每 3 秒刷新</p></div>' +
        '<div class="vh-actions"><span class="vh-time" id="wl-time">—</span></div>' +
      '</div>' +
      '<div class="watch-toolbar">' +
        '<div class="group-tabs" id="group-tabs"></div>' +
        '<div class="watch-tools">' +
          '<span class="wl-sort-hint" id="sort-hint" hidden></span>' +
          '<div class="watch-filter">' + U.icon('search') + '<input id="watch-filter" type="text" placeholder="筛选名称 / 代码" autocomplete="off"></div>' +
          '<button class="btn btn-sm" data-action="analyze" title="技术面与投资价值批量分析">' + U.icon('chart', 'icon-sm') + '投资分析</button>' +
          '<button class="btn btn-sm btn-primary" data-action="add">' + U.icon('plus', 'icon-sm') + '添加</button>' +
        '</div>' +
      '</div>' +
      '</div>' +
      '<div class="card table-card" id="watch-table-card">' +
        '<div class="table-wrap" id="watch-table-wrap"></div>' +
        '<div class="wl-foot" id="watch-foot"></div>' +
      '</div>';
  }

  function mount(root) {
    S = {
      root: root, refs: {}, groupId: U.storage.get('watch.group', 'all'),
      sort: null, filter: '', quotes: [], metrics: {}, rowEls: {},
      unsubs: [], dragSecid: null, loaded: false, ac: new AbortController()
    };
    root.innerHTML = shell();
    S.refs.tabs = U.$('#group-tabs', root);
    S.refs.tableWrap = U.$('#watch-table-wrap', root);
    S.refs.card = U.$('#watch-table-card', root);
    S.refs.foot = U.$('#watch-foot', root);
    S.refs.time = U.$('#wl-time', root);
    S.refs.sortHint = U.$('#sort-hint', root);
    S.refs.filter = U.$('#watch-filter', root);

    if (store.loadWatchlist().groups.every(g => g.id !== S.groupId)) S.groupId = 'all';
    bind();
    renderTabs();
    renderSkeleton();
    syncFromApp();
    if (IW.app) { IW.app.refreshWatch(true); IW.app.loadMetrics(); }
    startClock();
    S.unsubs.push(U.bus.on('watch:quotes', data => {
      S.quotes = data.quotes || [];
      S.loaded = true;
      paintRows();
      S.refs.time.textContent = '更新于 ' + U.hms(new Date(data.at || Date.now()));
    }));
    S.unsubs.push(U.bus.on('watch:metrics', map => {
      S.metrics = map || {};
      paintRows();
    }));
    S.unsubs.push(U.bus.on('watchlist:change', () => {
      renderTabs();
      renderTable();
      if (IW.app) IW.app.refreshWatch(true);
    }));
  }

  function startClock() {
    S.clock && clearInterval(S.clock);
    S.clock = setInterval(() => {
      if (!document.hidden && S && S.refs.time) S.refs.time.textContent = '更新于 ' + U.hms();
    }, 1000);
  }

  function bind() {
    S.root.addEventListener('click', e => {
      const del = e.target.closest('[data-del]');
      if (del) {
        e.stopPropagation();
        const secid = del.getAttribute('data-del');
        const item = store.findItem(secid);
        if (item && store.removeStock(secid)) {
          IW.ui.toast({ title: '已移出自选', desc: item.name + ' ' + item.code, type: 'success' });
          if (IW.app) IW.app.refreshWatch(true);
        }
        return;
      }
      if (e.target.closest('[data-action="add-group"]')) {
        openGroupModal();
        return;
      }
      const tab = e.target.closest('[data-group]');
      if (tab) {
        S.groupId = tab.getAttribute('data-group');
        U.storage.set('watch.group', S.groupId);
        renderTabs();
        renderTable();
        return;
      }
      const sortTh = e.target.closest('[data-sort]');
      if (sortTh) {
        const key = sortTh.getAttribute('data-sort');
        if (key === 'flags') return;
        if (!S.sort || S.sort.key !== key) S.sort = { key: key, dir: 'desc' };
        else if (S.sort.dir === 'desc') S.sort = { key: key, dir: 'asc' };
        else S.sort = null;
        renderTable();
        return;
      }
      const clear = e.target.closest('[data-action="clear-sort"]');
      if (clear) { S.sort = null; renderTable(); return; }
      const action = e.target.closest('[data-action]');
      if (action && action.getAttribute('data-action') === 'add') {
        openAddModal(S.groupId === 'all' ? null : S.groupId);
        return;
      }
      if (action && action.getAttribute('data-action') === 'analyze') {
        IW.watchAnalysis.open();
        return;
      }
      if (e.target.closest('.wl-grip')) return;
      const row = e.target.closest('.wl-row');
      if (row) {
        const secid = row.getAttribute('data-secid');
        if (secid) IW.app.openStock(secid);
      }
    }, { signal: S.ac.signal });

    S.refs.filter.addEventListener('input', U.debounce(() => {
      S.filter = S.refs.filter.value.trim().toLowerCase();
      renderTable();
    }, 150));

    // 拖拽排序
    S.refs.tableWrap.addEventListener('dragstart', e => {
      const row = e.target.closest('.wl-row');
      if (!row || !row.draggable) return;
      S.dragSecid = row.getAttribute('data-secid');
      row.classList.add('is-dragging');
      try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', S.dragSecid); } catch (err) {}
    });
    S.refs.tableWrap.addEventListener('dragover', e => {
      if (!S.dragSecid) return;
      const row = e.target.closest('.wl-row');
      if (!row || row.getAttribute('data-secid') === S.dragSecid) return;
      e.preventDefault();
      U.$$('.wl-row.is-drag-over', S.refs.tableWrap).forEach(r => r.classList.remove('is-drag-over'));
      row.classList.add('is-drag-over');
    });
    S.refs.tableWrap.addEventListener('drop', e => {
      if (!S.dragSecid) return;
      e.preventDefault();
      const row = e.target.closest('.wl-row');
      if (!row) return;
      const target = row.getAttribute('data-secid');
      const group = S.groupId;
      if (!group || group === 'all' || S.sort) return;
      const g = store.loadWatchlist().groups.find(x => x.id === group);
      if (!g) return;
      const ids = g.items.map(it => it.secid);
      const from = ids.indexOf(S.dragSecid);
      let to = ids.indexOf(target);
      if (from < 0 || to < 0 || from === to) return;
      ids.splice(from, 1);
      to = ids.indexOf(target);
      ids.splice(to, 0, S.dragSecid);
      store.reorder(group, ids);
      renderTable();
      IW.ui.toast({ title: '顺序已保存', desc: '拖拽排序已写入本地', type: 'success', duration: 2200 });
    });
    S.refs.tableWrap.addEventListener('dragend', () => {
      S.dragSecid = null;
      U.$$('.wl-row', S.refs.tableWrap).forEach(r => r.classList.remove('is-dragging', 'is-drag-over'));
    });
  }

  function syncFromApp() {
    if (!IW.app) return;
    const q = IW.app.getWatchQuotes();
    if (q && q.length) { S.quotes = q; S.loaded = true; }
    const m = IW.app.getMetrics();
    if (m) S.metrics = m;
  }

  function currentGroup() {
    return store.loadWatchlist().groups.find(g => g.id === S.groupId) || null;
  }

  function itemsInView() {
    let items;
    if (S.groupId === 'all') items = store.allItems();
    else {
      const g = currentGroup();
      items = g ? g.items.map(it => Object.assign({ groupId: g.id, groupName: g.name }, it)) : [];
    }
    if (S.filter) {
      items = items.filter(it => (it.name || '').toLowerCase().includes(S.filter) || (it.code || '').toLowerCase().includes(S.filter));
    }
    if (S.sort) {
      const key = S.sort.key, dir = S.sort.dir === 'asc' ? 1 : -1;
      items = items.slice().sort((a, b) => {
        const va = sortValue(a, key), vb = sortValue(b, key);
        if (va == null && vb == null) return 0;
        if (va == null) return 1;
        if (vb == null) return -1;
        if (typeof va === 'string') return va.localeCompare(vb, 'zh-CN') * dir;
        return (va - vb) * dir;
      });
    }
    return items;
  }

  function sortValue(item, key) {
    if (key === 'name') return item.name || item.code;
    const q = quoteOf(item.secid);
    const m = S.metrics[item.secid];
    if (key === 'r5') return m ? m.r5 : null;
    if (key === 'r20') return m ? m.r20 : null;
    if (!q) return null;
    return q[key] == null ? null : q[key];
  }

  function quoteOf(secid) { return S.quotes.find(q => q.secid === secid) || null; }

  function renderTabs() {
    if (!S || !S.refs.tabs) return;
    const wl = store.loadWatchlist();
    let html = '<button class="group-tab' + (S.groupId === 'all' ? ' is-active' : '') + '" data-group="all">全部 <em>' + store.watchCount() + '</em></button>';
    wl.groups.forEach(g => {
      html += '<button class="group-tab' + (S.groupId === g.id ? ' is-active' : '') + '" data-group="' + g.id + '">' + U.escapeHtml(g.name) + ' <em>' + g.items.length + '</em></button>';
    });
    html += '<button class="group-tab group-add" type="button" data-action="add-group" title="新建分组">' + U.icon('plus', 'icon-sm') + '</button>';
    S.refs.tabs.innerHTML = html;
    const nav = document.getElementById('nav-watch-count');
    if (nav) nav.textContent = store.watchCount() || '';
  }

  function renderSkeleton() {
    if (!S.refs.tableWrap) return;
    let rows = '';
    for (let i = 0; i < 6; i++) {
      rows += '<tr><td colspan="10"><div class="skeleton sk-line" style="margin:9px 0;width:' + (60 + (i % 3) * 12) + '%"></div></td></tr>';
    }
    S.refs.tableWrap.innerHTML = '<table class="data wl-table"><thead>' + headHtml() + '</thead><tbody>' + rows + '</tbody></table>';
    S.refs.foot.innerHTML = '<span>正在加载自选行情…</span>';
  }

  function headHtml() {
    return '<tr>' + COLS.map(c => {
      const sorted = S.sort && S.sort.key === c.key;
      const arrow = sorted ? (S.sort.dir === 'asc' ? '↑' : '↓') : '↕';
      return '<th class="' + (c.sortable === false ? '' : 'sortable') + (sorted ? ' is-sorted' : '') + '" ' +
        (c.sortable === false ? '' : 'data-sort="' + c.key + '"') + ' style="text-align:' + (c.align || 'right') + '">' +
        '<span class="th-sort">' + c.label + (c.sortable === false ? '' : ' <i class="th-arrow">' + arrow + '</i>') + '</span></th>';
    }).join('') + '</tr>';
  }

  function renderTable() {
    if (!S || !S.refs) return;
    const items = itemsInView();
    const wl = store.loadWatchlist();
    const total = store.watchCount();

    if (!total) {
      S.refs.tableWrap.innerHTML = '<div class="empty watch-empty"><div class="empty-graphic">' + U.icon('star') + '</div>' +
        '<h3>自选池还是空的</h3><p>添加你关注的股票，行情、异动与规则解读会在这里汇总。支持输入代码、名称或拼音首字母，也支持粘贴多行代码批量添加。</p>' +
        '<button class="btn btn-primary" data-action="add">' + U.icon('plus', 'icon-sm') + '添加第一只股票</button></div>';
      S.refs.foot.innerHTML = '<span>默认分组：核心持仓 / 观察池</span>';
      S.rowEls = {};
      return;
    }
    if (!items.length) {
      const groupName = S.groupId === 'all' ? '' : (currentGroup() || {}).name || '';
      S.refs.tableWrap.innerHTML = '<div class="empty watch-empty"><div class="empty-graphic">' + U.icon('search') + '</div>' +
        '<h3>' + (S.filter ? '没有匹配的股票' : (groupName ? '「' + U.escapeHtml(groupName) + '」暂无股票' : '暂无股票')) + '</h3>' +
        '<p>' + (S.filter ? '换个名称或代码试试。' : '可以把股票添加到这个分组，或用「添加」按钮新建。') + '</p>' +
        '<button class="btn btn-soft" data-action="add">' + U.icon('plus', 'icon-sm') + '添加股票</button></div>';
      S.refs.foot.innerHTML = '<span>共 ' + total + ' 只自选</span>';
      S.rowEls = {};
      return;
    }

    let rows = '';
    items.forEach((item, idx) => {
      const q = quoteOf(item.secid);
      const m = S.metrics[item.secid];
      const pct = q ? q.pct : null;
      const dir = U.dirOf(pct);
      const flags = q ? IW.rules.detectAnomalies(q, m, store.getSettings().anomaly) : [];
      const anomaly = flags.length > 0;
      const digits = item.market === 116 ? 3 : 2;
      rows += '<tr class="wl-row ' + (anomaly ? 'is-anomaly ' : '') + 'tone-' + dir + '" data-secid="' + item.secid + '"' +
        ((S.groupId !== 'all' && !S.sort) ? ' draggable="true"' : '') + '>' +
        '<td><div class="wl-name-cell">' +
          '<span class="wl-grip" title="拖拽排序">' + U.icon('grip', 'icon-sm') + '</span>' +
          '<div class="wl-name-main"><b>' + U.escapeHtml(item.name || item.code) + '</b><span>' + item.code + (item.market === 1 ? '.SH' : item.market === 0 ? '.SZ' : '.HK') + '</span></div>' +
          '<button class="wl-del" data-del="' + item.secid + '" title="移出自选">' + U.icon('close', 'icon-sm') + '</button>' +
        '</div></td>' +
        '<td class="wl-price wl-num ' + dir + '" data-f="price">' + (q ? U.fmtPrice(q.price, digits) : '—') + '</td>' +
        '<td data-f="pct"><span class="wl-num ' + dir + '">' + (q ? '<span class="arrow">' + U.arrowOf(q.pct) + '</span>' + U.fmtPct(q.pct) : '—') + '</span></td>' +
        '<td class="wl-num" data-f="amount">' + (q ? U.fmtAmount(q.amount) : '—') + '</td>' +
        '<td class="wl-num" data-f="turnover">' + (q && q.turnover != null ? q.turnover.toFixed(2) + '%' : '—') + '</td>' +
        '<td class="wl-num" data-f="volRatio">' + (q && (q.volRatio != null ? q.volRatio : (m && m.volRatioCalc)) != null ? (q.volRatio != null ? q.volRatio : m.volRatioCalc).toFixed(2) : '—') + '</td>' +
        '<td class="wl-num ' + (m ? U.dirOf(m.r5) : '') + '" data-f="r5">' + (m && m.r5 != null ? U.fmtPct(m.r5) : '<span class="wl-metrics-loading">···</span>') + '</td>' +
        '<td class="wl-num ' + (m ? U.dirOf(m.r20) : '') + '" data-f="r20">' + (m && m.r20 != null ? U.fmtPct(m.r20) : '<span class="wl-metrics-loading">···</span>') + '</td>' +
        '<td class="wl-num" data-f="pe">' + (q && q.pe != null ? q.pe.toFixed(1) : '—') + '</td>' +
        '<td class="wl-flags-cell" data-f="flags"><span class="wl-flags">' + flagsHtml(flags) + '</span></td>' +
      '</tr>';
    });

    S.refs.tableWrap.innerHTML = '<table class="data wl-table"><thead>' + headHtml() + '</thead><tbody>' + rows + '</tbody></table>';
    S.rowEls = {};
    U.$$('.wl-row', S.refs.tableWrap).forEach(row => { S.rowEls[row.getAttribute('data-secid')] = row; });

    S.refs.foot.innerHTML = '<span>共 ' + total + ' 只 · 当前显示 ' + items.length + ' 只</span>' +
      '<span class="wl-sort-hint">' + (S.sort ? '排序中，拖拽已暂停' : (S.groupId === 'all' ? '进入具体分组后可拖拽排序' : '拖拽左侧手柄调整顺序')) + '</span>';

    if (S.sort && S.refs.sortHint) {
      const label = (COLS.find(c => c.key === S.sort.key) || {}).label || S.sort.key;
      S.refs.sortHint.hidden = false;
      S.refs.sortHint.innerHTML = '按' + label + (S.sort.dir === 'asc' ? '升序' : '降序') + ' <button type="button" data-action="clear-sort">取消</button>';
    } else if (S.refs.sortHint) {
      S.refs.sortHint.hidden = true;
    }
    S.lastIds = items.map(it => it.secid).join('|');
    paintRows();
  }

  function flagsHtml(flags) {
    if (!flags || !flags.length) return '';
    const cls = { chg: '', vol: 'flag-vol', ma20: 'flag-ma', high: 'flag-ext', low: 'flag-ext' };
    return flags.slice(0, 4).map(f => {
      const tone = f.kind === 'chg' ? (f.tone === 'up' ? 'flag-up' : 'flag-down') : (cls[f.kind] || 'flag-neutral');
      return '<span class="flag ' + tone + '" title="' + U.escapeHtml(f.title) + '">' + f.icon + '</span>';
    }).join('');
  }

  function paintRows() {
    if (!S || !S.rowEls || !S.refs.tableWrap) return;
    const items = itemsInView();
    const settings = store.getSettings();
    // 行集合变化时重建
    const ids = items.map(i => i.secid).join('|');
    if (S.lastIds !== ids) { S.lastIds = ids; renderTable(); return; }

    items.forEach(item => {
      const row = S.rowEls[item.secid];
      const q = quoteOf(item.secid);
      if (!row || !q) return;
      const m = S.metrics[item.secid];
      const dir = U.dirOf(q.pct);
      row.classList.remove('tone-up', 'tone-down', 'tone-flat');
      row.classList.add('tone-' + dir);
      const flags = IW.rules.detectAnomalies(q, m, settings.anomaly);
      row.classList.toggle('is-anomaly', flags.length > 0);
      const digits = item.market === 116 ? 3 : 2;
      setCell(row, 'price', U.fmtPrice(q.price, digits), 'wl-price wl-num ' + dir);
      const pctCell = row.querySelector('[data-f="pct"]');
      if (pctCell) pctCell.innerHTML = '<span class="wl-num ' + dir + '"><span class="arrow">' + U.arrowOf(q.pct) + '</span>' + U.fmtPct(q.pct) + '</span>';
      setCell(row, 'amount', U.fmtAmount(q.amount));
      setCell(row, 'turnover', q.turnover != null ? q.turnover.toFixed(2) + '%' : '—');
      const vr = q.volRatio != null ? q.volRatio : (m && m.volRatioCalc);
      setCell(row, 'volRatio', vr != null ? vr.toFixed(2) : '—');
      if (m) {
        setCell(row, 'r5', m.r5 != null ? U.fmtPct(m.r5) : '—', 'wl-num ' + U.dirOf(m.r5));
        setCell(row, 'r20', m.r20 != null ? U.fmtPct(m.r20) : '—', 'wl-num ' + U.dirOf(m.r20));
      }
      setCell(row, 'pe', q.pe != null ? q.pe.toFixed(1) : '—');
      const flagCell = row.querySelector('[data-f="flags"]');
      if (flagCell) flagCell.innerHTML = '<span class="wl-flags">' + flagsHtml(flags) + '</span>';
    });
  }

  function setCell(row, field, text, cls) {
    const el = row.querySelector('[data-f="' + field + '"]');
    if (!el) return;
    el.textContent = text;
    if (cls != null) el.className = cls;
  }

  /* ---------------- 新建分组 ---------------- */
  function openGroupModal() {
    if (!IW.ui || !IW.ui.modal) return;
    IW.ui.modal({
      title: '新建分组',
      icon: 'star',
      width: 420,
      body: '<div class="field"><label>分组名称</label><input class="input" id="new-group-name" type="text" maxlength="12" placeholder="例如：短线观察、港股、ETF"></div>' +
        '<div class="form-hint" style="margin-top:6px">分组用于归类自选股，添加股票时可选择目标分组。</div>',
      footer: [
        { label: '取消', onClick: close => close() },
        {
          label: '创建', primary: true, onClick: (close) => {
            const input = U.$('#new-group-name');
            const name = input ? input.value.trim() : '';
            if (!name) {
              IW.ui.toast({ title: '请输入分组名称', type: 'alert', duration: 2200 });
              return;
            }
            const g = store.addGroup(name);
            if (!g) {
              IW.ui.toast({ title: '分组已存在', desc: name, type: 'alert', duration: 2200 });
              return;
            }
            S.groupId = g.id;
            U.storage.set('watch.group', g.id);
            close();
            renderTabs();
            renderTable();
            IW.ui.toast({ title: '分组已创建', desc: '「' + name + '」，可把新股票加入其中', type: 'success', duration: 2600 });
          }
        }
      ],
      onMount: body => { const input = U.$('#new-group-name', body); if (input) setTimeout(() => input.focus(), 30); }
    });
  }

  /* ---------------- 添加自选股 ---------------- */
  function openAddModal(defaultGroup) {
    if (!IW.ui || !IW.ui.modal) return;
    const groups = store.loadWatchlist().groups;
    const groupId = defaultGroup || (groups[0] && groups[0].id) || 'core';
    const body = '' +
      '<div class="add-tabs"><button type="button" data-tab="single" class="is-active">单个添加</button><button type="button" data-tab="batch">批量粘贴</button></div>' +
      '<div data-pane="single">' +
        '<div class="field"><label>搜索股票</label>' +
          '<div class="add-search"><input class="input" id="add-search" type="text" placeholder="代码、名称或拼音首字母，如 600519 / gzmt" autocomplete="off"></div>' +
          '<div class="add-results" id="add-results"><div class="search-empty">输入关键词开始搜索</div></div>' +
          '<div class="selected-chips" id="add-chips"></div>' +
        '</div>' +
      '</div>' +
      '<div data-pane="batch" hidden>' +
        '<div class="field"><label>批量粘贴代码</label>' +
          '<textarea class="textarea" id="batch-input" placeholder="每行一个代码，支持：&#10;600519 / 600519.SH&#10;000001.SZ&#10;00700.HK 或 00700&#10;也用逗号、空格分隔"></textarea>' +
          '<div class="batch-hint">添加时会向行情接口校验代码并获取名称；无法识别的代码会跳过。</div>' +
        '</div>' +
      '</div>' +
      '<div class="field" style="margin-top:14px"><label>加入分组</label><select class="select" id="add-group">' +
        groups.map(g => '<option value="' + g.id + '"' + (g.id === groupId ? ' selected' : '') + '>' + U.escapeHtml(g.name) + '</option>').join('') +
      '</select></div>';

    const selected = [];
    let activeTab = 'single';
    let submitHandler = null;

    const modal = IW.ui.modal({
      title: '添加自选股',
      icon: 'plus',
      width: 600,
      body: body,
      footer: [
        { label: '取消', onClick: close => close() },
        { label: '添加', primary: true, onClick: (close, btn) => { if (submitHandler) submitHandler(close, btn); } }
      ],
      onMount: (bodyEl, close) => {
        const input = U.$('#add-search', bodyEl);
        const results = U.$('#add-results', bodyEl);
        const chips = U.$('#add-chips', bodyEl);
        const groupSelect = U.$('#add-group', bodyEl);
        const batch = U.$('#batch-input', bodyEl);

        const renderChips = () => {
          chips.innerHTML = selected.map(s =>
            '<span class="sel-chip">' + U.escapeHtml(s.name) + ' <button type="button" data-remove="' + s.secid + '">' + U.icon('close', 'icon-sm') + '</button></span>'
          ).join('');
        };

        const doSearch = U.debounce(async () => {
          const q = input.value.trim();
          if (!q) {
            results.innerHTML = '<div class="search-empty">输入关键词开始搜索</div>';
            return;
          }
          results.innerHTML = '<div class="search-empty">搜索中…</div>';
          let list = await API.suggest(q);
          list = (list || []).filter(it => it.type !== 'index' && it.secid);
          if (!input.value.trim()) return;
          if (!list.length) {
            results.innerHTML = '<div class="search-empty">没有找到匹配的 A 股 / 港股</div>';
            return;
          }
          results.innerHTML = list.map((it, i) =>
            '<button type="button" class="add-result" data-idx="' + i + '">' +
              '<div><div class="ar-name">' + U.escapeHtml(it.name) + '</div><div class="ar-code">' + it.code + ' · ' + it.marketName + '</div></div>' +
              '<span class="ar-add">' + (selected.some(s => s.secid === it.secid) ? '已选择' : '选择') + '</span>' +
            '</button>'
          ).join('');
          U.$$('.add-result', results).forEach(btn => {
            btn.addEventListener('click', () => {
              const it = list[+btn.getAttribute('data-idx')];
              if (!it || selected.some(s => s.secid === it.secid)) return;
              selected.push(it);
              renderChips();
              U.$$('.add-result', results).forEach(b => { b.querySelector('.ar-add').textContent = '选择'; });
              U.$$('.add-result', results).forEach(b => {
                const item = list[+b.getAttribute('data-idx')];
                if (selected.some(s => s.secid === item.secid)) b.querySelector('.ar-add').textContent = '已选择';
              });
            });
          });
        }, 260);

        input.addEventListener('input', doSearch);
        input.focus();

        chips.addEventListener('click', e => {
          const btn = e.target.closest('[data-remove]');
          if (!btn) return;
          const secid = btn.getAttribute('data-remove');
          const idx = selected.findIndex(s => s.secid === secid);
          if (idx >= 0) selected.splice(idx, 1);
          renderChips();
        });

        U.$$('[data-tab]', bodyEl).forEach(tabBtn => {
          tabBtn.addEventListener('click', () => {
            activeTab = tabBtn.getAttribute('data-tab');
            U.$$('[data-tab]', bodyEl).forEach(b => b.classList.toggle('is-active', b.getAttribute('data-tab') === activeTab));
            U.$$('[data-pane]', bodyEl).forEach(p => { p.hidden = p.getAttribute('data-pane') !== activeTab; });
            const footBtn = document.querySelector('.modal-foot .btn-primary');
            if (footBtn) footBtn.textContent = activeTab === 'batch' ? '批量添加' : '添加';
          });
        });

        submitHandler = async function (close, btn) {
          if (activeTab === 'single') {
            if (!selected.length) {
              IW.ui.toast({ title: '还没有选择股票', desc: '搜索后点击结果即可选中', type: 'alert', duration: 2600 });
              return;
            }
            const gid = groupSelect.value;
            let added = 0, exists = 0;
            selected.forEach(s => {
              const r = store.addStock(s, gid);
              if (r.ok) added++; else if (r.reason === 'exists') exists++;
            });
            close();
            renderTabs();
            renderTable();
            IW.ui.toast({ title: '已添加 ' + added + ' 只自选', desc: exists ? exists + ' 只已在自选池中' : '行情将在 3 秒内刷新', type: 'success' });
            if (IW.app) IW.app.refreshWatch(true);
            return;
          }
          // 批量
          const raw = String(batch.value || '');
          const tokens = raw.split(/[\s,，;；]+/).map(t => t.trim()).filter(Boolean);
          if (!tokens.length) {
            IW.ui.toast({ title: '请输入至少一个代码', desc: '支持每行一个或用逗号分隔', type: 'alert', duration: 2600 });
            return;
          }
          const metas = [];
          tokens.forEach(t => {
            const m = parseCode(t);
            if (m && !metas.some(x => x.secid === m.secid)) metas.push(m);
          });
          if (!metas.length) {
            IW.ui.toast({ title: '代码格式无法识别', desc: '示例：600519、000001.SZ、00700.HK', type: 'alert', duration: 3200 });
            return;
          }
          btn.disabled = true;
          btn.textContent = '校验中…';
          let quotes = [];
          try { quotes = await API.quotes(metas); } catch (e) { quotes = []; }
          let added = 0, skipped = tokens.length - metas.length;
          metas.forEach(m => {
            const q = quotes.find(x => x.secid === m.secid);
            if (!q || !q.name) { skipped++; return; }
            const r = store.addStock({ secid: m.secid, code: m.code, name: q.name, market: m.market, industry: q.industry }, groupSelect.value);
            if (r.ok) added++; else skipped++;
          });
          close();
          renderTabs();
          renderTable();
          IW.ui.toast({
            title: added ? '已添加 ' + added + ' 只自选' : '没有添加成功',
            desc: skipped ? skipped + ' 个代码已跳过（重复或无法识别）' : '行情将在 3 秒内刷新',
            type: added ? 'success' : 'alert'
          });
          if (IW.app) IW.app.refreshWatch(true);
        }
      }
    });
    // 让 footer 主按钮触发当前 pane 的提交（modal 内部已绑定 onClick）
    return modal;
  }

  function parseCode(raw) {
    let s = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!s) return null;
    let m;
    if ((m = s.match(/^(SH|SZ)(\d{6})$/))) return { code: m[2], market: m[1] === 'SH' ? 1 : 0, secid: (m[1] === 'SH' ? '1.' : '0.') + m[2], name: '' };
    if ((m = s.match(/^(HK)(\d{5})$/))) return { code: m[2], market: 116, secid: '116.' + m[2], name: '' };
    if ((m = s.match(/^(\d{6})\.(SH|SZ)$/))) return { code: m[1], market: m[2] === 'SH' ? 1 : 0, secid: (m[2] === 'SH' ? '1.' : '0.') + m[1], name: '' };
    if ((m = s.match(/^(\d{5})\.HK$/))) return { code: m[1], market: 116, secid: '116.' + m[1], name: '' };
    if ((m = s.match(/^(\d{6})$/))) return { code: m[1], market: /^[69]/.test(m[1]) ? 1 : 0, secid: (/^[69]/.test(m[1]) ? '1.' : '0.') + m[1], name: '' };
    if ((m = s.match(/^(\d{5})$/))) return { code: m[1], market: 116, secid: '116.' + m[1], name: '' };
    return null;
  }

  function unmount() {
    if (!S) return;
    if (S.clock) clearInterval(S.clock);
    S.unsubs.forEach(fn => fn());
    if (S.ac) S.ac.abort();
    S = null;
  }

  IW.views = IW.views || {};
  IW.views.watchlist = { mount, unmount, pause() {}, resume() {}, openAddModal };
})();

;

/* ---- view-reports.js ---- */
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

;

/* ---- view-announcements.js ---- */
/* 公告追踪：自选池个股的交易所披露公告汇总与规则归纳 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;
  let S = null;

  function mount(root) {
    S = {
      root,
      group: U.storage.get('ann.group', 'all') || 'all',
      range: Number(U.storage.get('ann.days', 90)) || 90,
      items: store.allItems(),
      results: {},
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
        '<div><div class="view-title">公告追踪</div><div class="view-sub">当前持仓 / 观察池个股的交易所披露公告与规则归纳</div></div>' +
        '<div class="view-head-actions">' +
          '<select class="input report-select" id="ann-group">' +
            '<option value="all">全部分组</option>' +
            groups.map(g => '<option value="' + g.id + '"' + (S.group === g.id ? ' selected' : '') + '>' + U.escapeHtml(g.name) + '</option>').join('') +
          '</select>' +
          '<button class="btn btn-sm" data-action="refresh">' + U.icon('refresh', 'icon-sm') + '刷新</button>' +
        '</div>' +
      '</div>' +
      '</div>' +
      '<div id="ann-overview"></div>' +
      '<div id="ann-cards"></div>';
  }

  function bind() {
    const groupSel = U.$('#ann-group', S.root);
    if (groupSel) {
      groupSel.addEventListener('change', () => {
        S.group = groupSel.value;
        U.storage.set('ann.group', S.group);
        render();
      }, { signal: S.ac.signal });
    }
    S.root.addEventListener('click', e => {
      if (e.target.closest('[data-action="refresh"]')) {
        load(true);
        return;
      }
      const open = e.target.closest('[data-action="open-stock"]');
      if (open) {
        IW.drawer.open(open.getAttribute('data-secid'));
        return;
      }
      const toggle = e.target.closest('[data-toggle]');
      if (toggle) {
        const secid = toggle.getAttribute('data-toggle');
        if (S.expanded.has(secid)) S.expanded.delete(secid);
        else S.expanded.add(secid);
        render();
      }
    }, { signal: S.ac.signal });
  }

  function visibleItems() {
    return S.items.filter(item => S.group === 'all' || item.groupId === S.group);
  }

  async function load(force) {
    if (!S) return;
    const st = S;
    st.loading = true;
    st.results = {};
    render();
    await Promise.all(st.items.map(async item => {
      let entry;
      try {
        entry = { data: await API.announcements(item.secid, 20) };
      } catch (error) {
        entry = { error: error && error.message ? error.message : '公告接口不可用' };
      }
      if (!S || S !== st) return;
      st.results[item.secid] = entry;
      render();
    }));
    if (!S || S !== st) return;
    st.loading = false;
    render();
  }

  function render() {
    if (!S) return;
    const items = visibleItems();
    paintOverview(items);
    const box = U.$('#ann-cards', S.root);
    if (!box) return;
    if (!items.length) {
      box.innerHTML = '<div class="card report-empty">' + U.icon('report') + '<b>没有可追踪的个股</b><span>先在「自选监控」中添加股票。</span></div>';
      return;
    }
    if (S.loading && Object.keys(S.results).length === 0) {
      box.innerHTML = '<div class="report-skeletons">' + items.map(() => '<div class="card report-skeleton"><div class="skeleton sk-line w40"></div><div class="skeleton sk-line w70"></div></div>').join('') + '</div>';
      return;
    }
    box.innerHTML = '<div class="report-cards">' + items.map(card).join('') + '</div>';
  }

  function paintOverview(items) {
    const el = U.$('#ann-overview', S.root);
    if (!el) return;
    if (S.loading && Object.keys(S.results).length === 0) {
      el.innerHTML = '<div class="report-loading"><div class="spinner"></div><b>正在读取公告</b><span>逐个读取持仓 / 观察池个股的交易所披露</span></div>';
      return;
    }
    let total = 0;
    let covered = 0;
    let risk = 0;
    let dividend = 0;
    let earnings = 0;
    let latest = { date: '', name: '', title: '' };
    const touched = new Set();
    items.forEach(item => {
      const entry = S.results[item.secid];
      if (!entry || !entry.data) return;
      const list = entry.data.list || [];
      if (!list.length) return;
      covered += 1;
      total += list.length;
      touched.add(item.secid);
      list.forEach(one => {
        if (one.category === 'risk') risk += 1;
        if (one.category === 'dividend') dividend += 1;
        if (one.category === 'earnings') earnings += 1;
        if (one.date > latest.date) latest = { date: one.date, name: item.name, title: one.title };
      });
    });
    const core = items.filter(i => i.groupId === 'core').length;
    const watch = items.filter(i => i.groupId === 'watch').length;
    let text = '当前追踪 ' + items.length + ' 只（核心 ' + core + ' / 观察 ' + watch + '）。';
    if (total) {
      text += covered + ' 只有公告，合计 ' + total + ' 条；分红派息 ' + dividend + ' 条、业绩 ' + earnings + ' 条';
      text += risk ? '，其中风险类 ' + risk + ' 条需重点核对' : '，未发现风险类公告';
      text += '；最新 ' + latest.date + ' ' + latest.name + '「' + (latest.title.length > 24 ? latest.title.slice(0, 24) + '…' : latest.title) + '」。';
    } else {
      text += '近期没有取到公告。';
    }
    el.innerHTML = '<div class="report-summary-card">' +
      '<div class="report-stats">' +
        '<div><b>' + items.length + '</b><span>追踪个股</span></div>' +
        '<div><b>' + covered + '</b><span>有公告</span></div>' +
        '<div><b>' + total + '</b><span>公告总数</span></div>' +
        '<div><b class="up">' + dividend + '</b><span>分红派息</span></div>' +
        '<div><b class="' + (risk ? 'down' : '') + '">' + risk + '</b><span>风险类</span></div>' +
      '</div>' +
      '<div class="report-overall">' + U.escapeHtml(text) + '</div>' +
      '</div>';
  }

  function card(item) {
    const entry = S.results[item.secid];
    const groupTag = '<span class="tag tag-outline">' + U.escapeHtml(item.groupName || '') + '</span>';
    const nameHtml = '<div class="report-name">' + U.escapeHtml(item.name) + ' <span>' + item.code + (item.market === 116 ? '.HK' : (item.secid.startsWith('1.') ? '.SH' : '.SZ')) + '</span></div>';
    if (!entry) {
      return '<div class="card report-card"><div class="report-card-head">' + nameHtml + groupTag + '</div><div class="report-card-empty">等待公告数据…</div></div>';
    }
    if (entry.error) {
      return '<div class="card report-card"><div class="report-card-head">' + nameHtml + groupTag + '</div><div class="report-card-empty">公告读取失败：' + U.escapeHtml(entry.error) + '</div></div>';
    }
    const data = entry.data;
    const list = data.list || [];
    if (!list.length) {
      return '<div class="card report-card"><div class="report-card-head">' + nameHtml + groupTag + '</div><div class="report-card-empty">近期没有披露公告。</div></div>';
    }
    const riskCount = list.filter(one => one.category === 'risk').length;
    const head = '<div class="report-card-head" data-toggle="' + item.secid + '">' + nameHtml + groupTag +
      (riskCount ? '<span class="tag tag-down">风险 ' + riskCount + '</span>' : '') +
      '<div class="report-head-stats"><b>' + list.length + '</b> 条 · ' + U.escapeHtml(list[0].date) + '</div>' +
      '<button class="icon-btn report-open" data-action="open-stock" data-secid="' + item.secid + '" title="打开个股">' + U.icon('chevron', 'icon-sm') + '</button>' +
      '</div>';
    const expanded = S.expanded.has(item.secid);
    const shown = expanded ? list : list.slice(0, 3);
    const rows = shown.map(one =>
      '<a class="ann-item" href="' + U.escapeHtml(one.url) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="ann-date">' + U.escapeHtml(String(one.date || '').slice(5)) + '</span>' +
        '<span class="ann-main"><span class="ann-title">' + U.escapeHtml(one.title) + '</span>' +
        '<span class="ann-meta"><span class="ann-tag is-' + one.category + '">' + U.escapeHtml(one.categoryLabel) + '</span></span></span>' +
      '</a>').join('');
    return '<div class="card report-card' + (expanded ? ' is-expanded' : '') + '">' + head +
      '<div class="report-card-summary">' + U.escapeHtml(data.summary || '') + '</div>' +
      '<div class="ann-list">' + rows + '</div>' +
      (list.length > 3
        ? '<button class="btn btn-sm report-expand" data-toggle="' + item.secid + '">' + (expanded ? '收起公告' : '展开全部 ' + list.length + ' 条') + '</button>'
        : '') +
      '</div>';
  }

  IW.views.announcements = { mount, unmount };
})();

;

/* ---- view-screener.js ---- */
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

;

/* ---- watch-analysis.js ---- */
/* 自选股批量分析：技术面 + 财报 + 巴菲特/格雷厄姆规则 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;

  let S = null;

  function open() {
    close(true);
    const items = store.allItems();
    if (!items.length) {
      IW.ui.toast({ title: '自选池为空', desc: '先添加股票再做批量分析', type: 'alert', duration: 2600 });
      return;
    }
    const root = document.getElementById('drawer-root');
    const backdrop = document.createElement('div');
    backdrop.className = 'wa-backdrop';
    const panel = document.createElement('aside');
    panel.className = 'wa-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', '自选股投资分析');
    panel.innerHTML = shell(items);
    root.appendChild(backdrop);
    root.appendChild(panel);
    S = { items, panel, backdrop, fundamentals: {}, errors: {}, metrics: IW.app.getMetrics() || {}, mounted: true, unsubs: [] };
    requestAnimationFrame(() => { backdrop.classList.add('is-open'); panel.classList.add('is-open'); });
    document.body.style.overflow = 'hidden';

    backdrop.addEventListener('click', () => close());
    panel.addEventListener('click', e => {
      if (e.target.closest('[data-action="close"]')) return close();
      if (e.target.closest('[data-action="refresh"]')) return loadAll(true);
      if (e.target.closest('[data-action="retry"]')) return loadAll(true);
      const row = e.target.closest('[data-secid]');
      if (row) {
        const secid = row.getAttribute('data-secid');
        close(true);
        IW.drawer.open(secid);
      }
    });
    S.unsubs.push(U.bus.on('watch:quotes', data => { if (S) { S.quotes = data.quotes || []; paintRows(); } }));
    S.unsubs.push(U.bus.on('watch:metrics', map => { if (S) { S.metrics = map || {}; paintRows(); } }));
    S.quotes = IW.app.getWatchQuotes() || [];
    paintRows();
    IW.app.loadMetrics();
    loadAll();
  }

  function shell(items) {
    return '' +
      '<div class="wa-head">' +
        '<div><div class="wa-title">自选股投资分析</div><div class="wa-sub">技术面 + 财务报表 + 巴菲特 / 格雷厄姆规则</div></div>' +
        '<div class="wa-head-actions">' +
          '<button class="btn btn-sm" data-action="refresh">刷新财报</button>' +
          '<button class="icon-btn" data-action="close" title="关闭">' + U.icon('close') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="wa-summary" id="wa-summary"></div>' +
      '<div class="wa-list" id="wa-list">' + items.map(rowShell).join('') + '</div>' +
      '<div class="wa-foot">规则自动归纳，依据公开财报与行情数据，仅供研究参考，不构成投资建议。</div>';
  }

  function rowShell(item) {
    return '<div class="wa-row" data-secid="' + item.secid + '">' +
      '<div class="wa-name"><b>' + U.escapeHtml(item.name || item.code) + '</b><span>' + item.code + (item.market === 116 ? '.HK' : (item.market === 1 ? '.SH' : '.SZ')) + '</span></div>' +
      '<div class="wa-price" data-f="price">—</div>' +
      '<div class="wa-score" data-f="tech">—</div>' +
      '<div class="wa-score" data-f="value">—</div>' +
      '<div class="wa-verdict" data-f="verdict">等待财报…</div>' +
      '<div class="wa-metrics" data-f="metrics">—</div>' +
      '<span class="wa-arrow">' + U.icon('chevron', 'icon-sm') + '</span>' +
      '</div>';
  }

  function quoteOf(secid) {
    return (S.quotes || []).find(q => q.secid === secid) || null;
  }

  function analysisOf(item) {
    const quote = quoteOf(item.secid);
    if (!quote) return null;
    const m = S.metrics[item.secid] || null;
    return IW.value.analyze({
      quote: Object.assign({}, quote, { volRatio: quote.volRatio != null ? quote.volRatio : (m ? m.volRatioCalc : null) }),
      metrics: m,
      fundamentals: S.fundamentals[item.secid] || null
    });
  }

  function paintRows() {
    if (!S) return;
    const list = U.$('#wa-list', S.panel);
    if (!list) return;
    const techScores = [], valueScores = [], good = { n: 0 }, poor = { n: 0 };
    S.items.forEach(item => {
      const row = list.querySelector('[data-secid="' + item.secid + '"]');
      const quote = quoteOf(item.secid);
      const analysis = analysisOf(item);
      const tech = analysis && analysis.tech ? analysis.tech.score : null;
      const value = analysis && analysis.value ? analysis.value.score : null;
      if (tech != null) techScores.push(tech);
      if (value != null) { valueScores.push(value); if (value >= 70) good.n++; if (value < 45) poor.n++; }
      if (!row) return;
      const priceEl = row.querySelector('[data-f="price"]');
      if (priceEl && quote) {
        const digits = item.market === 116 ? 3 : 2;
        priceEl.innerHTML = '<b class="num ' + U.dirOf(quote.pct) + '">' + U.fmtPrice(quote.price, digits) + '</b>' +
          '<span class="num ' + U.dirOf(quote.pct) + '">' + U.fmtPct(quote.pct) + '</span>';
      }
      const techEl = row.querySelector('[data-f="tech"]');
      if (techEl) techEl.innerHTML = techBadge(tech, '技术');
      const valueEl = row.querySelector('[data-f="value"]');
      if (valueEl) valueEl.innerHTML = techBadge(value, '价值');
      const verdictEl = row.querySelector('[data-f="verdict"]');
      if (verdictEl) {
        if (S.errors[item.secid]) verdictEl.innerHTML = '<span class="tag tag-warn">财报不可用</span>';
        else if (!analysis) verdictEl.innerHTML = '<span class="tag tag-outline">等待行情</span>';
        else if (!analysis.fundamentals) verdictEl.innerHTML = '<span class="tag tag-outline">财报加载中…</span>';
        else verdictEl.innerHTML = '<span class="tag ' + (value >= 70 ? 'tag-up' : value < 45 ? 'tag-down' : 'tag-blue') + '">' + U.escapeHtml(analysis.value.verdict) + '</span>';
      }
      const metricsEl = row.querySelector('[data-f="metrics"]');
      if (metricsEl) {
        if (analysis && analysis.fundamentals) {
          const f = analysis.fundamentals.latest;
          metricsEl.innerHTML = 'PE ' + (analysis.value.pe == null ? '—' : U.fmtNum(analysis.value.pe, 1)) +
            ' · PB ' + (analysis.value.pb == null ? '—' : U.fmtNum(analysis.value.pb, 2)) +
            ' · ROE ' + (f.roe == null ? '—' : f.roe.toFixed(1) + '%') +
            ' · 负债 ' + (f.debtRatio == null ? '—' : f.debtRatio.toFixed(1) + '%');
        } else {
          metricsEl.textContent = '—';
        }
      }
    });
    const summary = U.$('#wa-summary', S.panel);
    if (summary) {
      const avg = arr => arr.length ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : '—';
      summary.innerHTML = '<div class="wa-stat"><b>' + S.items.length + '</b><span>自选股</span></div>' +
        '<div class="wa-stat"><b>' + avg(techScores) + '</b><span>平均技术分</span></div>' +
        '<div class="wa-stat"><b>' + avg(valueScores) + '</b><span>平均价值分</span></div>' +
        '<div class="wa-stat"><b class="up">' + good.n + '</b><span>价值评分 ≥ 70</span></div>' +
        '<div class="wa-stat"><b class="down">' + poor.n + '</b><span>价值评分 < 45</span></div>';
    }
  }

  function techBadge(score, label) {
    if (score == null) return '<span class="wa-badge is-na">—</span>';
    const cls = score >= 70 ? 'is-good' : score >= 50 ? 'is-mid' : 'is-low';
    return '<span class="wa-badge ' + cls + '"><b>' + score + '</b><span>' + label + '</span></span>';
  }

  async function loadAll(force) {
    if (!S) return;
    const list = U.$('#wa-list', S.panel);
    if (list) list.querySelectorAll('[data-f="verdict"]').forEach(el => { el.innerHTML = '<span class="tag tag-outline">财报加载中…</span>'; });
    S.fundamentals = {};
    S.errors = {};
    // Sequential loading keeps the public F10 endpoint from being hit in a
    // burst and lets each row fill in as soon as its report arrives.
    for (const item of S.items) {
      if (!S) return;
      try {
        S.fundamentals[item.secid] = await API.fundamentals(item.secid, force);
      } catch (e) {
        S.errors[item.secid] = e.message || '财报接口不可用';
      }
      if (!S) return;
      paintRows();
    }
  }

  function close(immediate) {
    if (!S) return;
    const snap = S;
    S = null;
    snap.unsubs.forEach(off => off());
    document.body.style.overflow = '';
    snap.backdrop.classList.remove('is-open');
    snap.panel.classList.remove('is-open');
    const done = () => { snap.backdrop.remove(); snap.panel.remove(); };
    if (immediate) done(); else setTimeout(done, 260);
  }

  IW.watchAnalysis = { open, close };
})();

;

/* ---- drawer.js ---- */
/* 个股详情抽屉（M3） */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;

  let S = null;

  function digitsFor(market) { return market === 116 ? 3 : 2; }

  function metaOf(secid) {
    const item = store.findItem(secid);
    const idx = API.indexMetaBySecid(secid);
    const parts = String(secid).split('.');
    return {
      secid: secid,
      code: (item && item.code) || (idx && idx.code) || parts[1],
      name: (item && item.name) || (idx && idx.name) || '',
      market: U.toNum(parts[0]),
      industry: (item && item.industry) || (idx ? '指数' : ''),
      isIndex: !!idx
    };
  }

  function open(secid) {
    if (S && S.secid === secid) return;
    close(true);
    const meta = metaOf(secid);
    S = { secid: secid, meta: meta, klt: 101, timer: null, mounted: true, bars: [], quote: null, news: [] };

    const backdrop = document.createElement('div');
    backdrop.className = 'drawer-backdrop';
    const drawer = document.createElement('aside');
    drawer.className = 'drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', meta.name + ' 详情');
    drawer.innerHTML = skeleton(meta);
    document.getElementById('drawer-root').appendChild(backdrop);
    document.getElementById('drawer-root').appendChild(drawer);
    S.backdrop = backdrop;
    S.drawer = drawer;

    requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      drawer.classList.add('is-open');
    });
    document.body.style.overflow = 'hidden';

    backdrop.addEventListener('click', () => close());
    drawer.addEventListener('click', e => {
      if (e.target.closest('[data-action="close"]')) return close();
      const star = e.target.closest('[data-action="toggle-watch"]');
      if (star) return toggleWatch();
      const kltBtn = e.target.closest('[data-klt]');
      if (kltBtn) {
        const klt = +kltBtn.getAttribute('data-klt');
        if (klt !== S.klt) {
          S.klt = klt;
          U.$$('[data-klt]', drawer).forEach(b => b.classList.toggle('is-active', +b.getAttribute('data-klt') === klt));
          loadChart(true);
        }
        return;
      }
      if (e.target.closest('[data-action="retry-drawer"]')) {
        loadAll();
      }
      if (e.target.closest('[data-action="retry-value"]')) {
        loadValue();
      }
      if (e.target.closest('[data-action="retry-announcements"]')) {
        loadAnnouncements();
      }
      if (e.target.closest('[data-action="go-announcements"]')) {
        close(true);
        if (IW.app) IW.app.navigate('announcements');
      }
    });

    S.onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', S.onKey);

    loadAll();
    S.timer = setInterval(() => { if (!document.hidden && S) refreshQuiet(); }, 60000);
  }

  function skeleton(meta) {
    return '' +
      '<div class="drawer-head">' +
        '<div class="dh-top">' +
          '<div class="dh-id"><div class="dh-name">' + U.escapeHtml(meta.name || meta.code) + '</div><div class="dh-code">' + U.escapeHtml(meta.code) + '</div></div>' +
          '<div class="dh-actions" style="margin-left:auto">' +
            '<button class="icon-btn" data-action="close" aria-label="关闭">' + U.icon('close') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="drawer-body">' +
        '<div class="skeleton" style="height:120px;border-radius:10px"></div>' +
        '<div class="skeleton" style="height:372px;border-radius:10px;margin-top:14px"></div>' +
        '<div class="skeleton sk-line w40" style="margin-top:24px"></div>' +
        '<div class="skeleton" style="height:180px;border-radius:10px;margin-top:12px"></div>' +
      '</div>';
  }

  async function loadAll() {
    if (!S) return;
    const meta = S.meta;
    try {
      const [quotes, bars, news] = await Promise.all([
        API.quotes([meta]).catch(() => []),
        API.kline(meta, S.klt, 180, 60000).catch(() => []),
        API.news(meta.name || meta.code).catch(() => [])
      ]);
      if (!S) return;
      const quote = quotes.find(q => q.secid === meta.secid) || null;
      if (!quote) {
        S.drawer.innerHTML = skeleton(meta).replace(
          '<div class="skeleton" style="height:120px;border-radius:10px"></div>',
          U.errorState('未能获取该股票的行情，请检查代码或稍后重试', 'retry-drawer')
        );
        return;
      }
      S.quote = quote;
      S.bars = bars || [];
      S.news = news || [];
      if (quote.name) S.meta.name = quote.name;
      if (quote.industry) S.meta.industry = quote.industry;
      render();
      loadValue();
      loadAnnouncements();
    } catch (e) {
      if (!S) return;
      S.drawer.innerHTML = skeleton(meta).replace(
        '<div class="skeleton" style="height:120px;border-radius:10px"></div>',
        U.errorState('详情加载失败：' + (e.message || '网络异常'), 'retry-drawer')
      );
    }
  }

  async function refreshQuiet() {
    if (!S || !S.quote) return;
    try {
      const [quotes, bars, news] = await Promise.all([
        API.quotes([S.meta]),
        API.kline(S.meta, S.klt, 180, 60000),
        API.news(S.meta.name || S.meta.code)
      ]);
      if (!S) return;
      const q = quotes.find(x => x.secid === S.secid);
      if (q) S.quote = q;
      if (bars && bars.length) S.bars = bars;
      if (news) S.news = news;
      S.metrics = null;
      paintHeader();
      drawChart();
      paintLevels();
      paintFactors();
      paintValue();
      paintNews();
    } catch (e) {}
  }

  async function loadValue() {
    if (!S || !S.drawer || S.meta.isIndex) return;
    const wrap = U.$('#value-body', S.drawer);
    if (wrap) {
      wrap.innerHTML = '<div class="sk-card" style="padding:0"><div class="skeleton sk-line w40"></div><div class="skeleton" style="height:90px;margin-top:8px;border-radius:8px"></div></div>';
    }
    try {
      const data = await API.fundamentals(S.secid);
      if (!S) return;
      S.fundamentals = data;
      S.valueError = null;
      paintValue();
    } catch (e) {
      if (!S) return;
      S.fundamentals = null;
      S.valueError = e.message || '财报接口不可用';
      paintValue();
    }
  }

  async function loadAnnouncements() {
    if (!S || !S.drawer || S.meta.isIndex) return;
    try {
      const data = await API.announcements(S.secid, 20);
      if (!S) return;
      S.announcements = data;
      S.announcementError = null;
    } catch (e) {
      if (!S) return;
      S.announcements = null;
      S.announcementError = e.message || '公告接口不可用';
    }
    paintAnnouncements();
  }

  async function loadChart(showLoading) {
    if (!S) return;
    const wrap = U.$('.chart-wrap', S.drawer);
    if (showLoading && wrap) {
      let loading = U.$('.chart-loading', wrap);
      if (!loading) {
        loading = document.createElement('div');
        loading.className = 'chart-loading';
        wrap.appendChild(loading);
      }
      loading.textContent = '加载 K 线…';
      loading.style.display = 'grid';
    }
    const bars = await API.kline(S.meta, S.klt, 180, 60000);
    if (!S) return;
    S.bars = bars;
    S.metrics = null;
    drawChart();
    paintLevels();
    paintFactors();
    paintValue();
    if (wrap) {
      const loading = U.$('.chart-loading', wrap);
      if (loading) loading.style.display = 'none';
    }
  }

  function render() {
    if (!S || !S.drawer) return;
    S.drawer.innerHTML = '' +
      '<div class="drawer-head">' +
        '<div class="dh-top">' +
          '<div class="dh-id">' +
            '<div class="dh-name" id="dh-name"></div>' +
            '<div class="dh-code" id="dh-code"></div>' +
          '</div>' +
          '<div class="dh-price" id="dh-price"></div>' +
          '<div class="dh-actions">' +
            (S.meta.isIndex ? '' : '<button class="icon-btn" data-action="toggle-watch" id="dh-watch" title="加入自选">' + U.icon('star') + '</button>') +
            '<button class="icon-btn" data-action="close" title="关闭 (Esc)">' + U.icon('close') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="dh-meta" id="dh-meta"></div>' +
      '</div>' +
      '<div class="drawer-body">' +
        '<div class="chart-card">' +
          '<div class="chart-toolbar">' +
            '<div class="seg seg-sm" id="drawer-period">' +
              '<button type="button" data-klt="101" class="is-active">日 K</button>' +
              '<button type="button" data-klt="102">周 K</button>' +
              '<button type="button" data-klt="103">月 K</button>' +
            '</div>' +
            '<div class="chart-legend">' +
              '<span><i style="background:#F0A020"></i>MA5</span>' +
              '<span><i style="background:#2B5AED"></i>MA10</span>' +
              '<span><i style="background:#9B51E0"></i>MA20</span>' +
              '<span><i style="background:#8A919F"></i>MA60</span>' +
            '</div>' +
            '<span class="spacer"></span><span class="card-sub">前复权</span>' +
          '</div>' +
          '<div class="chart-wrap"><canvas id="drawer-chart"></canvas><div class="chart-loading">加载 K 线…</div></div>' +
          '<div class="chart-levels-legend" id="drawer-levels"></div>' +
        '</div>' +
        '<section class="section">' +
          '<div class="section-head">' +
            '<div class="section-title">' + U.icon('flame') + '利多 / 利空因素<span class="tag tag-blue">规则引擎</span></div>' +
            '<div class="section-tools"><span class="hint" id="factor-time"></span></div>' +
          '</div>' +
          '<div class="rule-disclaimer">' + U.icon('info') + '<span>以下为规则自动归纳，仅供研究参考，不构成投资建议。</span></div>' +
          '<div class="factor-grid" id="factor-grid"></div>' +
        '</section>' +
        '<section class="section">' +
          '<div class="section-head"><div class="section-title">' + U.icon('target') + '关键价位</div><span class="hint">已在 K 线上以虚线标注</span></div>' +
          '<div class="key-levels" id="key-levels"></div>' +
        '</section>' +
        (S.meta.isIndex ? '' :
        '<section class="section">' +
          '<div class="section-head">' +
            '<div class="section-title">' + U.icon('chart') + '投资价值分析<span class="tag tag-blue">规则引擎</span></div>' +
            '<span class="hint">技术面 + 财报 + 巴菲特 / 格雷厄姆</span>' +
          '</div>' +
          '<div id="value-body"><div class="sk-card" style="padding:0"><div class="skeleton sk-line w40"></div><div class="skeleton" style="height:90px;margin-top:8px;border-radius:8px"></div></div></div>' +
        '</section>') +
        (S.meta.isIndex ? '' :
        '<section class="section">' +
          '<div class="section-head">' +
            '<div class="section-title">' + U.icon('report') + '公告追踪<span class="tag tag-blue">规则归纳</span></div>' +
            '<div class="section-tools"><button class="btn btn-sm" data-action="go-announcements">全部公告</button></div>' +
          '</div>' +
          '<div id="ann-summary"></div>' +
          '<div id="ann-list"></div>' +
        '</section>') +
        '<section class="section">' +
          '<div class="section-head"><div class="section-title">' + U.icon('note') + '相关新闻</div><div class="section-tools"><span class="hint" id="news-count"></span></div></div>' +
          '<div class="news-list" id="news-list"></div>' +
        '</section>' +
        '<section class="section">' +
          '<div class="section-head"><div class="section-title">' + U.icon('note') + '我的观察笔记</div><span class="hint">自动保存到本地浏览器</span></div>' +
          '<div class="note-box">' +
            '<textarea class="note-area" id="stock-note" placeholder="记录你的观察：核心逻辑、风险点、关键价位、后续跟踪计划…"></textarea>' +
            '<div class="note-foot"><span>仅保存在当前浏览器，不上传服务器</span><span id="note-status"></span></div>' +
          '</div>' +
        '</section>' +
      '</div>';

    paintHeader();
    drawChart();
    const loadingEl = U.$('.chart-loading', S.drawer);
    if (loadingEl && S.bars.length) loadingEl.style.display = 'none';
    paintLevels();
    paintFactors();
    paintWatchBtn();
    paintValue();
    paintAnnouncements();
    paintNews();
    mountNote();
    IW.charts.bindResize(U.$('#drawer-chart', S.drawer), drawChart);
  }

  function paintHeader() {
    if (!S || !S.quote) return;
    const q = S.quote;
    const d = digitsFor(S.meta.market);
    const dir = U.dirOf(q.pct);
    const isIndex = !!S.meta.isIndex;
    const nameEl = U.$('#dh-name', S.drawer);
    if (nameEl) {
      const tag = isIndex
        ? (S.meta.market === 100 || S.meta.market === 124 ? '港股指数' : 'A 股指数')
        : API.marketName(S.meta.market);
      nameEl.innerHTML = U.escapeHtml(q.name || S.meta.name) +
        '<span class="tag ' + (isIndex ? 'tag-outline' : (S.meta.market === 116 ? 'tag-outline' : 'tag-blue')) + '">' + tag + '</span>';
    }
    const codeEl = U.$('#dh-code', S.drawer);
    if (codeEl) {
      const suffix = isIndex ? '' : (S.meta.market === 1 ? '.SH' : S.meta.market === 0 ? '.SZ' : '.HK');
      const kind = isIndex ? '指数' : (q.industry || S.meta.industry || '—');
      codeEl.innerHTML = '<span>' + U.escapeHtml(S.meta.code + suffix) + '</span><span>' + U.escapeHtml(kind) + '</span><span>数据时间 ' + U.hm(new Date(q.time || Date.now())) + '</span>';
    }
    const priceEl = U.$('#dh-price', S.drawer);
    if (priceEl) {
      priceEl.innerHTML = '<b class="num ' + dir + '">' + U.fmtPrice(q.price, d) + '</b>' +
        '<div class="dh-change ' + dir + '"><span class="arrow">' + U.arrowOf(q.pct) + '</span>' +
        U.fmtNum(Math.abs(U.toNum(q.chg) || 0), d) + '（' + U.fmtPct(q.pct) + '）</div>';
    }
    const metaEl = U.$('#dh-meta', S.drawer);
    if (metaEl) {
      const amplitude = q.prevClose ? (Number(q.high) - Number(q.low)) / Number(q.prevClose) * 100 : null;
      const items = isIndex ? [
        ['今开', U.fmtPrice(q.open, d)],
        ['最高', U.fmtPrice(q.high, d)],
        ['最低', U.fmtPrice(q.low, d)],
        ['昨收', U.fmtPrice(q.prevClose, d)],
        ['振幅', amplitude == null || !Number.isFinite(amplitude) ? '—' : amplitude.toFixed(2) + '%'],
        ['成交额', U.fmtAmount(q.amount)]
      ] : [
        ['今开', U.fmtPrice(q.open, d)],
        ['最高', U.fmtPrice(q.high, d)],
        ['最低', U.fmtPrice(q.low, d)],
        ['昨收', U.fmtPrice(q.prevClose, d)],
        ['成交额', U.fmtAmount(q.amount)],
        ['换手率', q.turnover != null ? q.turnover.toFixed(2) + '%' : '—'],
        ['量比', (q.volRatio != null ? q.volRatio : (metrics() && metrics().volRatioCalc)) != null ? (q.volRatio != null ? q.volRatio : metrics().volRatioCalc).toFixed(2) : '—'],
        ['PE(动)', q.pe != null ? q.pe.toFixed(1) : '—'],
        ['总市值', q.mktCap != null ? U.fmtAmount(q.mktCap) : '—']
      ];
      metaEl.innerHTML = items.map(it => '<span>' + it[0] + ' <b class="' + (it[0] === '最高' ? 'up' : it[0] === '最低' ? 'down' : '') + '">' + it[1] + '</b></span>').join('');
    }
  }

  function metrics() {
    if (!S) return null;
    if (S.metrics === undefined || S.metrics === null) {
      S.metrics = IW.rules.computeMetrics(S.bars, S.quote);
    }
    return S.metrics;
  }

  function paintValue() {
    if (!S || !S.drawer || S.meta.isIndex) return;
    const body = U.$('#value-body', S.drawer);
    if (!body || !S.quote) return;
    if (S.valueError) {
      body.innerHTML = U.errorState('财报数据暂不可用：' + S.valueError, 'retry-value');
      return;
    }
    if (!S.fundamentals) {
      body.innerHTML = '<div class="val-empty">正在读取财报数据…</div>';
      return;
    }
    const m = metrics();
    const q = Object.assign({}, S.quote, {
      volRatio: S.quote.volRatio != null ? S.quote.volRatio : (m ? m.volRatioCalc : null)
    });
    const analysis = IW.value.analyze({ quote: q, metrics: m, fundamentals: S.fundamentals });
    body.innerHTML = IW.value.render(analysis);
  }

  function drawChart() {
    if (!S || !S.drawer) return;
    const canvas = U.$('#drawer-chart', S.drawer);
    if (!canvas || !S.bars.length) return;
    const m = metrics();
    const d = digitsFor(S.meta.market);
    const levels = m ? [
      { price: m.support, label: '支撑 ' + U.fmtPrice(m.support, d), color: '#1BA035', dash: [5, 4] },
      { price: m.resistance, label: '压力 ' + U.fmtPrice(m.resistance, d), color: '#E4393C', dash: [5, 4] },
      { price: m.high20, label: '20日高 ' + U.fmtPrice(m.high20, d), color: '#B07ACC', dash: [2, 3] },
      { price: m.low20, label: '20日低 ' + U.fmtPrice(m.low20, d), color: '#7C9BD6', dash: [2, 3] }
    ] : [];
    IW.charts.kline(canvas, { bars: S.bars, levels: levels, digits: d });
  }

  function paintLevels() {
    if (!S || !S.drawer) return;
    const el = U.$('#drawer-levels', S.drawer);
    if (!el) return;
    const m = metrics();
    if (!m) { el.innerHTML = ''; return; }
    const d = digitsFor(S.meta.market);
    const defs = [
      { color: '#1BA035', label: '支撑（10日）', value: m.support, gap: (m.price - m.support) / m.price * 100 },
      { color: '#E4393C', label: '压力（10日）', value: m.resistance, gap: (m.resistance - m.price) / m.price * 100 },
      { color: '#B07ACC', label: '20 日高点', value: m.high20, gap: (m.high20 - m.price) / m.price * 100 },
      { color: '#7C9BD6', label: '20 日低点', value: m.low20, gap: (m.low20 - m.price) / m.price * 100 }
    ];
    el.innerHTML = defs.map(x =>
      '<span class="level-pill" style="color:' + x.color + '"><i></i>' + x.label + ' ' + U.fmtPrice(x.value, d) +
      '<span class="muted" style="color:var(--text-4)">（' + (x.gap >= 0 ? '+' : '') + x.gap.toFixed(1) + '%）</span></span>'
    ).join('');
  }

  function paintFactors() {
    if (!S || !S.drawer) return;
    const grid = U.$('#factor-grid', S.drawer);
    if (!grid) return;
    const factors = IW.rules.buildFactors({
      quote: S.quote, metrics: metrics(), bars: S.bars, news: S.news, name: S.meta.name
    });
    S.factors = factors;
    const cats = [
      { key: 'tech', label: '技术面', icon: 'chart' },
      { key: 'fund', label: '基本面', icon: 'info' },
      { key: 'flow', label: '资金面', icon: 'flame' },
      { key: 'news', label: '消息面', icon: 'note' }
    ];
    grid.innerHTML = cats.map(cat => {
      const list = factors.filter(f => f.cat === cat.key);
      return '<div class="factor-group">' +
        '<div class="fg-head">' + U.icon(cat.icon) + cat.label + '<em>' + list.length + ' 条</em></div>' +
        '<div class="fg-body">' + list.map(factorHtml).join('') + '</div>' +
      '</div>';
    }).join('');
    const timeEl = U.$('#factor-time', S.drawer);
    if (timeEl) timeEl.textContent = '归纳于 ' + U.hm(new Date());
  }

  function factorHtml(f) {
    const dirCls = f.direction === '利多' ? 'up' : (f.direction === '利空' ? 'down' : 'flat');
    return '<div class="factor">' +
      '<div class="factor-top">' +
        '<span class="f-dir ' + dirCls + '">' + f.direction + '</span>' +
        U.stars(f.strength) +
        '<span class="f-time">' + U.escapeHtml(f.time || '') + '</span>' +
      '</div>' +
      '<div class="factor-title">' + U.escapeHtml(f.title) + '</div>' +
      '<div class="factor-basis">依据：' + U.escapeHtml(f.basis) + '</div>' +
      '<div class="factor-meta"><span>来源：' + U.escapeHtml(f.source) + '</span><span>规则 ' + U.escapeHtml(f.id) + '</span></div>' +
    '</div>';
  }

  function paintAnnouncements() {
    if (!S || !S.drawer || S.meta.isIndex) return;
    const summaryEl = U.$('#ann-summary', S.drawer);
    const listEl = U.$('#ann-list', S.drawer);
    if (!summaryEl || !listEl) return;
    if (S.announcementError) {
      listEl.innerHTML = U.errorState('公告读取失败：' + S.announcementError, 'retry-announcements');
      summaryEl.innerHTML = '';
      return;
    }
    if (!S.announcements) {
      summaryEl.innerHTML = '';
      listEl.innerHTML = '<div class="ann-empty">正在读取公告…</div>';
      return;
    }
    const data = S.announcements;
    const list = data.list || [];
    if (!list.length) {
      summaryEl.innerHTML = '';
      listEl.innerHTML = '<div class="ann-empty">近期没有披露公告。</div>';
      return;
    }
    const counts = {};
    list.forEach(item => { counts[item.categoryLabel] = (counts[item.categoryLabel] || 0) + 1; });
    const chips = Object.keys(counts)
      .sort((a, b) => counts[b] - counts[a])
      .map(label => '<span class="ann-chip">' + U.escapeHtml(label) + ' ' + counts[label] + '</span>')
      .join('');
    summaryEl.innerHTML = '<div class="ann-summary">' +
      '<div class="ann-summary-text">' + U.escapeHtml(data.summary || '') + '</div>' +
      '<div class="ann-chips">' + chips + '</div>' +
      '</div>';
    const shown = list.slice(0, 8);
    listEl.innerHTML = '<div class="ann-list">' + shown.map(item =>
      '<a class="ann-item" href="' + U.escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="ann-date">' + U.escapeHtml(String(item.date || '').slice(5)) + '</span>' +
        '<span class="ann-main"><span class="ann-title">' + U.escapeHtml(item.title) + '</span>' +
        '<span class="ann-meta"><span class="ann-tag is-' + item.category + '">' + U.escapeHtml(item.categoryLabel) + '</span>' +
        (item.columns && item.columns.length ? U.escapeHtml(item.columns.slice(0, 2).join(' · ')) : '') + '</span></span>' +
      '</a>'
    ).join('') + '</div>' +
      (list.length > shown.length ? '<div class="ann-more">共 ' + list.length + ' 条，可在「公告追踪」查看全部</div>' : '');
  }

  function paintNews() {
    if (!S || !S.drawer) return;
    const el = U.$('#news-list', S.drawer);
    if (!el) return;
    if (!S.news.length) {
      el.innerHTML = '<div class="empty" style="padding:24px 12px"><p>暂无相关新闻，稍后自动重试</p></div>';
      return;
    }
    const countEl = U.$('#news-count', S.drawer);
    if (countEl) countEl.textContent = '共 ' + S.news.length + ' 条 · 按时间倒序';
    el.innerHTML = S.news.map(n => {
      const title = U.escapeHtml(n.title);
      const meta = '<div class="news-meta"><span>' + U.escapeHtml(n.source || '—') + '</span><span>' + U.escapeHtml(String(n.time || '').slice(0, 16)) + '</span>' + (n.demo ? '<span class="tag tag-warn">演示</span>' : '') + '</div>';
      if (n.url) {
        return '<a class="news-item" href="' + U.escapeHtml(n.url) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="news-dot"></span><div class="news-main"><div class="news-title">' + title + '</div>' + meta + '</div>' +
          '<span class="news-arrow">' + U.icon('external', 'icon-sm') + '</span></a>';
      }
      return '<div class="news-item"><span class="news-dot"></span><div class="news-main"><div class="news-title">' + title + '</div>' + meta + '</div></div>';
    }).join('');
  }

  function mountNote() {
    const area = U.$('#stock-note', S.drawer);
    const status = U.$('#note-status', S.drawer);
    if (!area) return;
    const noteSecid = S.secid;
    area.value = store.getNote(noteSecid);
    if (status) status.textContent = area.value ? '已载入上次记录' : '尚未记录';
    const save = U.debounce(() => {
      store.setNote(noteSecid, area.value);
      if (status) {
        status.textContent = '已自动保存 ' + U.hms();
        status.classList.add('saved');
      }
    }, 500);
    area.addEventListener('input', save);
  }

  function paintWatchBtn() {
    if (!S || !S.drawer) return;
    const btn = U.$('#dh-watch', S.drawer);
    if (!btn) return;
    const item = store.findItem(S.secid);
    btn.title = item ? '移出自选' : '加入自选';
    btn.style.color = item ? '#F0A020' : '';
    btn.innerHTML = '<svg class="icon"><use href="#i-star" style="' + (item ? 'fill:currentColor' : '') + '"/></svg>';
  }

  function toggleWatch() {
    if (!S || !S.quote) return;
    const item = store.findItem(S.secid);
    if (item) {
      store.removeStock(S.secid);
      IW.ui.toast({ title: '已移出自选', desc: item.name + ' ' + item.code, type: 'success' });
    } else {
      const r = store.addStock({
        secid: S.secid, code: S.meta.code, name: S.quote.name || S.meta.name,
        market: S.meta.market, industry: S.quote.industry || S.meta.industry
      }, 'core');
      if (r.ok) IW.ui.toast({ title: '已加入自选', desc: '已放入「' + r.group + '」', type: 'success' });
      else IW.ui.toast({ title: '已在自选池中', desc: '无需重复添加', type: 'alert', duration: 2200 });
    }
    paintWatchBtn();
    if (IW.app) IW.app.refreshWatch(true);
  }

  function close(immediate) {
    if (!S) return;
    const snap = S;
    S = null;
    if (snap.timer) clearInterval(snap.timer);
    if (snap.onKey) document.removeEventListener('keydown', snap.onKey);
    document.body.style.overflow = '';
    if (snap.backdrop) snap.backdrop.classList.remove('is-open');
    if (snap.drawer) snap.drawer.classList.remove('is-open');
    const done = () => {
      if (snap.backdrop) snap.backdrop.remove();
      if (snap.drawer) snap.drawer.remove();
    };
    if (immediate) done(); else setTimeout(done, 260);
  }

  IW.drawer = { open, close };
})();

;

/* ---- app.js ---- */
/* 投资工作台 · 应用外壳、路由、轮询与全局交互 */
(function () {
  'use strict';
  const IW = window.IW = window.IW || {};
  const U = IW.util;
  const API = IW.api;
  const store = IW.store;

  const VIEW_META = {
    overview: { title: '市场总览', subtitle: '指数、情绪与板块结构' },
    watchlist: { title: '自选监控', subtitle: '自选股行情、异动与详情' },
    reports: { title: '研报追踪', subtitle: '持仓与观察个股的券商研报、评级和预测汇总' },
    announcements: { title: '公告追踪', subtitle: '持仓与观察个股的交易所披露公告与规则归纳' },
    screener: { title: '价值筛选', subtitle: 'A 股 / 港股 · 自定义规则 · 巴菲特 / 格雷厄姆 / 龟龟投资法' }
  };

  let activeName = '';
  let activeView = null;
  let updatedAt = 0;
  let watchTimer = null;
  let metricsTimer = null;
  let statusTimer = null;
  let watchPromise = null;
  let watchQuotes = [];
  let metricsMap = {};
  let metricsAt = 0;
  let metricsBusy = false;
  let statusCache = '';
  let lastWatchMode = '';

  const BASE_TITLE = '投资工作台';
  let pageTitle = BASE_TITLE;

  /* =========================================================
     UI：toast / modal
     ========================================================= */
  const ui = {};
  ui.toast = function (opts) {
    const o = opts || {};
    const root = document.getElementById('toast-root');
    if (!root) return;
    const type = o.type || '';
    const iconName = type === 'alert' ? 'warning' : (type === 'success' ? 'check' : 'info');
    const node = document.createElement('div');
    node.className = 'toast ' + (type ? 'is-' + type : '');
    node.innerHTML = '<div class="toast-icon">' + U.icon(iconName) + '</div>' +
      '<div class="toast-main"><div class="toast-title">' + U.escapeHtml(o.title || '') + '</div>' +
      (o.desc ? '<div class="toast-desc">' + U.escapeHtml(o.desc) + '</div>' : '') + '</div>' +
      '<button class="toast-close" aria-label="关闭">' + U.icon('close', 'icon-sm') + '</button>';
    const close = () => {
      if (!node.parentNode) return;
      node.classList.add('is-out');
      setTimeout(() => node.remove(), 220);
    };
    node.querySelector('.toast-close').addEventListener('click', close);
    root.appendChild(node);
    while (root.children.length > 4) root.firstElementChild.remove();
    setTimeout(close, o.duration || 4200);
  };

  ui.closeModal = function () {
    const back = document.querySelector('.modal-backdrop');
    if (!back) return;
    if (typeof back._close === 'function') back._close();
    else back.remove();
    document.body.style.overflow = document.querySelector('.drawer.is-open') ? 'hidden' : '';
  };

  ui.modal = function (opts) {
    ui.closeModal();
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    const box = document.createElement('div');
    box.className = 'modal';
    box.style.width = (opts.width || 560) + 'px';
    box.innerHTML = '<div class="modal-head"><h2>' + U.escapeHtml(opts.title || '') + '</h2>' +
      '<button class="icon-btn" data-close aria-label="关闭">' + U.icon('close') + '</button></div>' +
      '<div class="modal-body"></div>' +
      '<div class="modal-foot"></div>';
    const bodyEl = box.querySelector('.modal-body');
    const footEl = box.querySelector('.modal-foot');
    bodyEl.innerHTML = opts.body || '';
    let keyHandler = null;
    const close = () => {
      if (keyHandler) document.removeEventListener('keydown', keyHandler);
      keyHandler = null;
      back.remove();
      document.body.style.overflow = document.querySelector('.drawer.is-open') ? 'hidden' : '';
      if (opts.onClose) opts.onClose();
    };
    back._close = close;
    (opts.footer || []).forEach(btn => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ' + (btn.primary ? 'btn-primary' : '');
      b.textContent = btn.label;
      b.addEventListener('click', () => {
        if (btn.onClick) btn.onClick(close, b);
        else close();
      });
      footEl.appendChild(b);
    });
    back.appendChild(box);
    document.getElementById('modal-root').appendChild(back);
    document.body.style.overflow = 'hidden';
    back.addEventListener('click', e => { if (e.target === back) close(); });
    box.querySelector('[data-close]').addEventListener('click', close);
    keyHandler = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', keyHandler);
    if (opts.onMount) opts.onMount(bodyEl, close);
    return { close: close, el: box };
  };

  IW.ui = ui;

  /* =========================================================
     数据轮询
     ========================================================= */
  function mergedMetas() {
    const map = {};
    store.allItems().forEach(it => {
      map[it.secid] = { secid: it.secid, code: it.code, name: it.name, market: it.market, industry: it.industry };
    });
    return Object.keys(map).map(k => map[k]);
  }

  function refreshWatch(force) {
    if (document.hidden && !force) return Promise.resolve(watchQuotes);
    if (watchPromise) return watchPromise;
    const metas = mergedMetas();
    if (!metas.length) {
      watchQuotes = [];
      U.bus.emit('watch:quotes', { quotes: [], at: Date.now() });
      return Promise.resolve([]);
    }
    watchPromise = API.quotes(metas).then(quotes => {
      watchQuotes = quotes || [];
      updatedAt = Date.now();
      const mode = API.state.mode;
      U.bus.emit('watch:quotes', { quotes: watchQuotes, at: updatedAt });
      updateStatus();
      if (!metricsAt) loadMetrics();
      else if (lastWatchMode && lastWatchMode !== mode) loadMetrics(true);
      lastWatchMode = mode;
      return watchQuotes;
    }).catch(err => {
      API.state.lastError = err.message || '行情刷新失败';
      return watchQuotes;
    }).finally(() => { watchPromise = null; });
    return watchPromise;
  }

  async function loadMetrics(force) {
    if (metricsBusy) return;
    if (!force && metricsAt && Date.now() - metricsAt < 5 * 60 * 1000) return;
    const items = store.allItems();
    if (!items.length) return;
    metricsBusy = true;
    try {
      const results = await Promise.all(items.map(async it => {
        try {
          const bars = await API.kline(it, 101, 140, 5 * 60 * 1000);
          const q = watchQuotes.find(x => x.secid === it.secid) || null;
          return [it.secid, IW.rules.computeMetrics(bars, q)];
        } catch (e) { return [it.secid, null]; }
      }));
      const map = API.state.mode === 'live' ? {} : Object.assign({}, metricsMap);
      results.forEach(r => { if (r[1]) map[r[0]] = r[1]; });
      metricsMap = map;
      metricsAt = Date.now();
      U.bus.emit('watch:metrics', map);
    } finally {
      metricsBusy = false;
    }
  }

  function startLoops() {
    stopLoops();
    watchTimer = setInterval(() => { if (!document.hidden) refreshWatch(); }, 3000);
    metricsTimer = setInterval(() => { if (!document.hidden) loadMetrics(true); }, 5 * 60 * 1000);
  }
  function stopLoops() {
    if (watchTimer) clearInterval(watchTimer);
    if (metricsTimer) clearInterval(metricsTimer);
    watchTimer = null;
    metricsTimer = null;
  }

  /* =========================================================
     状态与徽标
     ========================================================= */
  function updateStatus() {
    const st = API.statusInfo();
    const pill = document.getElementById('data-status');
    const light = document.getElementById('source-dot');
    const name = document.getElementById('source-name');
    const desc = document.getElementById('source-desc');
    if (pill) {
      pill.className = 'status-pill ' + (st.cls || '');
      const txt = pill.querySelector('.status-text');
      if (txt) txt.textContent = st.label;
      pill.title = st.title;
    }
    if (light) light.className = 'source-dot ' + (st.mode === 'live' ? 'live' : (st.mode === 'demo' ? 'demo' : ''));
    if (name) name.textContent = st.mode === 'live' ? '公开行情' : (st.mode === 'demo' ? '演示数据' : '正在连接行情源');
    if (desc) desc.textContent = st.mode === 'demo' ? '离线兜底 · 仅界面演示' : (st.mode === 'live' ? '公开接口 · 免密钥' : '公开接口 · 自动切换数据源');
    const upd = document.getElementById('updated-at');
    if (upd) upd.textContent = updatedAt ? U.hms(new Date(updatedAt)) : '—';
    const p = U.partsInCN();
    const session = U.marketSession();
    const dateEl = document.getElementById('topbar-date');
    const sessEl = document.getElementById('topbar-session');
    if (dateEl) dateEl.textContent = IW.embed ? '投资工作台' : (p.month + '月' + p.day + '日 ' + p.weekday);
    if (sessEl) sessEl.textContent = (IW.embed ? ((VIEW_META[activeName] || VIEW_META.overview).title + ' · ') : '') + session.label + ' · ' + (st.mode === 'demo' ? '演示数据' : (st.mode === 'live' ? '公开行情' : '连接行情源'));
    statusCache = st.label + '|' + st.mode + '|' + (updatedAt ? Math.floor(updatedAt / 1000) : 0);
  }

  function updateNavBadge() {
    const nav = document.getElementById('nav-watch-count');
    if (nav) nav.textContent = store.watchCount() || '';
  }

  function markUpdated(ts) {
    updatedAt = ts || Date.now();
    const upd = document.getElementById('updated-at');
    if (upd) upd.textContent = U.hms(new Date(updatedAt));
  }

  /* =========================================================
     路由
     ========================================================= */
  function parseRoute() {
    const hash = IW.embed ? ((IW.nav && IW.nav.hash) || '#/overview') : (location.hash || '');
    const raw = hash.replace(/^#\/?/, '').split('?')[0];
    return VIEW_META[raw] ? raw : 'overview';
  }

  function route() {
    const name = parseRoute();
    if (name === activeName) return;
    if (activeView && activeView.unmount) activeView.unmount();
    activeName = name;
    const root = document.getElementById('view-root');
    root.innerHTML = '';
    const meta = VIEW_META[name];
    pageTitle = BASE_TITLE + ' · ' + meta.title;
    if (!IW.embed) document.title = pageTitle;
    U.$$('.nav-item').forEach(a => a.classList.toggle('is-active', a.getAttribute('data-view') === name));
    if (IW.drawer) IW.drawer.close(true);
    // The investment-analysis overlay lives in #drawer-root, outside the view,
    // so it must be dismissed explicitly or it would cover the next view.
    if (IW.watchAnalysis) { try { IW.watchAnalysis.close(true); } catch (e) {} }
    activeView = IW.views[name];
    try {
      activeView.mount(root);
    } catch (e) {
      root.innerHTML = U.errorState('页面渲染失败：' + (e.message || e), 'reload-page');
      console.error(e);
    }
    if (IW.embed) root.scrollTop = 0;
    else window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function navigate(name) {
    if (!VIEW_META[name]) return;
    if (IW.embed) {
      IW.nav = { hash: '#/' + name };
      route();
    } else {
      location.hash = '#/' + name;
    }
  }

  /* =========================================================
     全局搜索
     ========================================================= */
  function setupSearch() {
    const input = document.getElementById('global-search');
    const panel = document.getElementById('search-panel');
    const list = document.getElementById('search-list');
    const wrap = document.getElementById('search');
    if (!input || !panel || !list) return;
    let seq = 0;
    let activeIdx = -1;

    function hide() {
      panel.hidden = true;
      activeIdx = -1;
    }
    function show() { panel.hidden = false; }

    function indexMatches(q) {
      const s = q.toLowerCase();
      return API.INDEX_META.filter(m =>
        m.name.toLowerCase().includes(s) || m.short.toLowerCase().includes(s) ||
        m.code.toLowerCase().includes(s) || (s === 'hs' && m.secid === '100.HSI')
      );
    }

    function paint(indices, stocks, q) {
      let html = '';
      if (indices.length) {
        html += '<div class="search-group-label">指数</div>';
        html += indices.map(m => {
          const suffix = m.code + (m.market === 1 ? '.SH' : m.market === 0 ? '.SZ' : '');
          return '<div class="search-item" data-secid="' + m.secid + '" data-type="index" tabindex="0">' +
            '<div class="si-main"><div class="si-name">' + U.escapeHtml(m.name) + '</div><div class="si-meta">' + suffix + ' · 打开市场总览</div></div>' +
            '</div>';
        }).join('');
      }
      if (stocks.length) {
        html += '<div class="search-group-label">股票</div>';
        html += stocks.map(it => {
          const inWatch = store.findItem(it.secid);
          return '<div class="search-item" data-secid="' + it.secid + '" data-type="stock" data-name="' + U.escapeHtml(it.name) + '" tabindex="0">' +
            '<div class="si-main"><div class="si-name">' + U.escapeHtml(it.name) + '</div><div class="si-meta">' + it.code + ' · ' + (it.marketName || '') + '</div></div>' +
            (inWatch ? '<span class="tag tag-blue">已自选</span>' : '<button class="si-add" data-add="' + it.secid + '" title="加入自选">' + U.icon('plus', 'icon-sm') + '</button>') +
            '</div>';
        }).join('');
      }
      if (!indices.length && !stocks.length) {
        html = '<div class="search-empty">没有找到「' + U.escapeHtml(q) + '」<br>试试股票代码、名称或拼音首字母</div>';
      }
      list.innerHTML = html;
    }

    const run = U.debounce(async () => {
      const q = input.value.trim();
      if (!q) { hide(); return; }
      const my = ++seq;
      list.innerHTML = '<div class="search-empty">搜索中…</div>';
      show();
      const indices = indexMatches(q).slice(0, 2);
      let stocks = [];
      try { stocks = await API.suggest(q); } catch (e) { stocks = []; }
      if (my !== seq) return;
      stocks = stocks.filter(s => s.type !== 'index' && !indices.some(i => i.secid === s.secid));
      paint(indices, stocks.slice(0, 8), q);
      activeIdx = -1;
    }, 220);

    input.addEventListener('input', run);
    input.addEventListener('focus', () => { if (input.value.trim()) run(); });
    input.addEventListener('keydown', e => {
      const items = U.$$('.search-item', list);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!items.length) return;
        activeIdx = (activeIdx + 1) % items.length;
        items.forEach((it, i) => it.classList.toggle('is-active', i === activeIdx));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!items.length) return;
        activeIdx = activeIdx <= 0 ? items.length - 1 : activeIdx - 1;
        items.forEach((it, i) => it.classList.toggle('is-active', i === activeIdx));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const target = items[activeIdx >= 0 ? activeIdx : 0];
        if (target) select(target);
      } else if (e.key === 'Escape') {
        hide();
        input.blur();
      }
    });

    function select(item) {
      const secid = item.getAttribute('data-secid');
      const type = item.getAttribute('data-type');
      hide();
      input.value = '';
      if (type === 'index') {
        navigate('overview');
        setTimeout(() => flashIndex(secid), 80);
      } else {
        IW.drawer.open(secid);
      }
    }

    function openGroupPicker(secid, name, code, market, addBtn) {
      if (!ui || !ui.modal) return;
      const groups = store.loadWatchlist().groups;
      const lastGroup = U.storage.get('watch.group', '');
      const initial = groups.some(g => g.id === lastGroup) ? lastGroup : (groups[0] && groups[0].id) || 'core';
      const body = '' +
        '<div class="search-add-target"><b>' + U.escapeHtml(name) + '</b><span>' + U.escapeHtml(code) + ' · ' + (market === 116 ? '港股' : market === 1 ? '沪市' : '深市') + '</span></div>' +
        '<div class="field"><label>加入哪个分组</label>' +
          '<div class="group-choice-list">' +
            groups.map(g => '<label class="group-choice">' +
              '<input type="radio" name="search-add-group" value="' + g.id + '"' + (g.id === initial ? ' checked' : '') + '>' +
              '<span>' + U.escapeHtml(g.name) + '</span><em>' + g.items.length + ' 只</em>' +
            '</label>').join('') +
          '</div>' +
        '</div>' +
        '<div class="form-hint">默认记住上一次选择的分组；也可以先到「自选监控」里新建分组。</div>';
      ui.modal({
        title: '加入自选分组',
        icon: 'star',
        width: 420,
        body: body,
        footer: [
          { label: '取消', onClick: close => close() },
          {
            label: '加入自选', primary: true, onClick: (close) => {
              const checked = U.$('input[name="search-add-group"]:checked');
              const groupId = checked ? checked.value : initial;
              const r = store.addStock({ secid: secid, code: code, name: name, market: market }, groupId);
              if (r.ok) {
                U.storage.set('watch.group', groupId);
                ui.toast({ title: '已加入自选', desc: name + ' · ' + r.group, type: 'success', duration: 2400 });
                if (addBtn && addBtn.isConnected) addBtn.outerHTML = '<span class="tag tag-blue">已自选</span>';
                refreshWatch(true);
                updateNavBadge();
                close();
              } else {
                ui.toast({ title: '已在自选池中', desc: name, type: 'alert', duration: 2200 });
              }
            }
          }
        ],
        onMount: body => {
          const checked = U.$('input[name="search-add-group"]:checked', body);
          if (checked) setTimeout(() => checked.focus(), 30);
        }
      });
    }

    list.addEventListener('mousedown', e => {
      // mousedown 抢在 input blur 之前处理
      e.preventDefault();
      const addBtn = e.target.closest('[data-add]');
      if (addBtn) {
        e.stopPropagation();
        const item = addBtn.closest('.search-item');
        const secid = addBtn.getAttribute('data-add');
        const name = item.getAttribute('data-name');
        const code = (U.$('.si-meta', item) || {}).textContent || '';
        const market = U.toNum(String(secid).split('.')[0]);
        openGroupPicker(secid, name, String(code).split(' ')[0].split('·')[0].trim(), market, addBtn);
        return;
      }
      const item = e.target.closest('.search-item');
      if (item) select(item);
    });

    onDocument('click', e => {
      if (!wrap.contains(e.target)) hide();
    });
  }

  function flashIndex(secid) {
    let tries = 0;
    const tick = () => {
      const card = document.querySelector('.index-card[data-secid="' + secid + '"]');
      if (!card) {
        if (tries++ < 10) setTimeout(tick, 300);
        return;
      }
      card.classList.add('is-focus');
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => card.classList.remove('is-focus'), 1800);
    };
    tick();
  }

  /* =========================================================
     设置
     ========================================================= */
  function openSettings() {
    const s = store.getSettings();
    const st = API.statusInfo();
    const body = '' +
      '<div class="settings-section">' +
        '<div class="settings-title">' + U.icon('alert') + '自选股异动阈值</div>' +
        '<div class="settings-grid">' +
          '<div class="field"><label>单日涨跌幅超过（%）</label><input class="input" id="set-chg" type="number" min="0.5" step="0.5" value="' + s.anomaly.chg + '"></div>' +
          '<div class="field"><label>放量超过（量比倍数）</label><input class="input" id="set-vol" type="number" min="0.5" step="0.1" value="' + s.anomaly.vol + '"></div>' +
        '</div>' +
        '<div class="setting-row" style="margin-top:6px"><div class="sr-main"><div class="sr-title">MA20 突破提醒</div><div class="sr-desc">站上或跌破 20 日均线时，在自选列表行内高亮并打标</div></div>' +
          '<label class="switch"><input type="checkbox" id="set-ma20" ' + (s.anomaly.ma20 ? 'checked' : '') + '><span></span></label></div>' +
        '<div class="setting-row"><div class="sr-main"><div class="sr-title">20 日新高 / 新低提醒</div><div class="sr-desc">创 20 日新高或新低时打标</div></div>' +
          '<label class="switch"><input type="checkbox" id="set-extreme" ' + (s.anomaly.extreme ? 'checked' : '') + '><span></span></label></div>' +
      '</div>' +
      '<div class="settings-section">' +
        '<div class="settings-title">' + U.icon('refresh') + '数据源</div>' +
        '<div class="field"><label>行情模式</label><select class="select" id="set-mode">' +
          '<option value="auto"' + (s.dataMode === 'auto' ? ' selected' : '') + '>自动 · 优先实时行情，失败时降级演示</option>' +
          '<option value="demo"' + (s.dataMode === 'demo' ? ' selected' : '') + '>仅演示数据 · 不请求外部接口</option>' +
        '</select></div>' +
        '<div class="settings-note" style="margin-top:9px">当前状态：' + U.escapeHtml(st.label) + '（' + U.escapeHtml(st.title) + '）<br>行情优先使用东方财富公开接口，历史行情在必要时自动切换腾讯公开接口；两者都不可用时降级为演示数据。北向资金实时净买额自 2024 年起不再逐笔披露，无有效数据时显示 “—”。</div>' +
      '</div>' +
      '<div class="settings-section">' +
        '<div class="settings-title">' + U.icon('info') + '刷新频率</div>' +
        '<div class="settings-note">指数 5 秒 · 自选股 3 秒 · K 线与新闻 60 秒。<br>页面隐藏（切换标签页）时暂停所有轮询，回到前台立即刷新一次。</div>' +
      '</div>' +
      '<div class="settings-about">投资工作台 v1.0 · 所有规则与结论均在浏览器内计算，数据仅保存在本地 localStorage。</div>';

    ui.modal({
      title: '设置',
      icon: 'settings',
      width: 580,
      body: body,
      footer: [
        {
          label: '重置阈值', onClick: (close, btn) => {
            const d = store.resetSettings();
            U.$('#set-chg').value = d.anomaly.chg;
            U.$('#set-vol').value = d.anomaly.vol;
            U.$('#set-ma20').checked = d.anomaly.ma20;
            U.$('#set-extreme').checked = d.anomaly.extreme;
            U.$('#set-mode').value = d.dataMode;
            ui.toast({ title: '已恢复默认阈值', type: 'success', duration: 2200 });
          }
        },
        {
          label: '保存', primary: true, onClick: (close) => {
            const chg = parseFloat(U.$('#set-chg').value);
            const vol = parseFloat(U.$('#set-vol').value);
            const mode = U.$('#set-mode').value;
            const anomaly = {
              chg: isFinite(chg) && chg > 0 ? chg : 5,
              vol: isFinite(vol) && vol > 0 ? vol : 2,
              ma20: U.$('#set-ma20').checked,
              extreme: U.$('#set-extreme').checked
            };
            store.saveSettings({ anomaly: anomaly, dataMode: mode });
            close();
            const wasDemo = API.state.mode === 'demo';
            if (mode === 'demo') API.setForcedDemo(true);
            else if (wasDemo || API.state.forcedDemo) { API.setForcedDemo(false); API.resetConnection(); }
            refreshWatch(true);
            loadMetrics(true);
            if (activeView && activeView.refreshAll) activeView.refreshAll();
            updateStatus();
            ui.toast({ title: '设置已保存', desc: mode === 'demo' ? '已切换为演示数据' : '异动阈值已生效', type: 'success' });
          }
        }
      ]
    });
  }

  /* =========================================================
     启动
     ========================================================= */
  function reconnect() {
    if (store.getSettings().dataMode === 'demo') {
      ui.toast({ title: '当前为“仅演示数据”模式', desc: '在设置中切换为自动行情后即可重新连接', type: 'alert', duration: 3600 });
      openSettings();
      return;
    }
    API.setForcedDemo(false);
    API.resetConnection();
    updateStatus();
    ui.toast({ title: '正在重新连接行情源', desc: '请稍候…', duration: 2200 });
    refreshWatch(true);
    loadMetrics(true);
    if (activeView && activeView.refreshAll) activeView.refreshAll();
  }

  function setupTopbar() {
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        refreshBtn.classList.add('is-spinning');
        refreshWatch(true);
        loadMetrics(true);
        if (activeView && activeView.refreshAll) activeView.refreshAll();
        setTimeout(() => refreshBtn.classList.remove('is-spinning'), 900);
        ui.toast({ title: '正在刷新', desc: '指数、自选与图表数据', duration: 1600 });
      });
    }
    const settingsBtn = document.getElementById('settings-btn');
    if (settingsBtn) settingsBtn.addEventListener('click', openSettings);
    const status = document.getElementById('data-status');
    if (status) {
      status.addEventListener('click', () => {
        if (API.state.mode === 'demo') reconnect();
        else if (API.state.mode === 'live' && API.state.lastError) reconnect();
        else openSettings();
      });
    }
    onDocument('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const input = document.getElementById('global-search');
        if (input) input.focus();
      }
    });
  }

  const windowCleanups = [];
  function onWindow(type, fn) {
    window.addEventListener(type, fn);
    windowCleanups.push(() => window.removeEventListener(type, fn));
  }
  /** Same as onWindow for listeners that must live on the shadow document. */
  function onDocument(type, fn) {
    document.addEventListener(type, fn);
    windowCleanups.push(() => document.removeEventListener(type, fn));
  }

  function setupVisibility() {
    // Visibility is a document-level event; a shadow root does not receive it.
    const onVisibility = () => {
      if (window.document.hidden) {
        stopLoops();
        if (activeView && activeView.pause) activeView.pause();
      } else {
        startLoops();
        if (activeView && activeView.resume) activeView.resume();
        refreshWatch(true);
        loadMetrics();
        updateStatus();
      }
    };
    window.document.addEventListener('visibilitychange', onVisibility);
    windowCleanups.push(() => window.document.removeEventListener('visibilitychange', onVisibility));
  }

  function init() {
    const settings = store.getSettings();
    if (settings.dataMode === 'demo') API.setForcedDemo(true);

    setupTopbar();
    setupSearch();
    setupVisibility();
    setupRouting();

    const nav = document.getElementById('nav-watch-count');
    if (nav) nav.textContent = store.watchCount() || '';
    updateNavBadge();
    updateStatus();

    busOffs.push(U.bus.on('watchlist:change', () => {
      updateNavBadge();
      refreshWatch(true);
      loadMetrics(true);
    }));


    if (!IW.embed && !location.hash) {
      history.replaceState(null, '', '#/overview');
    }
    route();
    startLoops();
    refreshWatch(true);
    loadMetrics();

    statusTimer = setInterval(updateStatus, 1000);
  }

  function setupRouting() {
    if (!IW.embed) onWindow('hashchange', route);
    onDocument('click', e => {
      const link = e.target.closest('a[href^="#/"]');
      if (link && IW.embed) {
        e.preventDefault();
        navigate(link.getAttribute('href').replace(/^#\//, ''));
        return;
      }
      const reload = e.target.closest('[data-action="reload-page"]');
      if (reload) {
        if (IW.embed) { activeName = ''; route(); }
        else location.reload();
      }
    });
  }

  /* 暴露给视图 */
  const busOffs = [];
  IW.app = {
    markUpdated,
    reconnect,
    openStock(secid) { IW.drawer.open(secid); },
    refreshWatch,
    loadMetrics,
    getWatchQuotes() { return watchQuotes; },
    getMetrics() { return metricsMap; },
    navigate,
    openSettings,
    refreshActive() { if (activeView && activeView.refreshAll) activeView.refreshAll(); },
    destroy() {
      stopLoops();
      if (statusTimer) clearInterval(statusTimer);
      statusTimer = null;
      if (activeView && activeView.unmount) { try { activeView.unmount(); } catch (e) {} }
      activeView = null;
      if (IW.drawer) { try { IW.drawer.close(true); } catch (e) {} }
      if (IW.watchAnalysis) { try { IW.watchAnalysis.close(true); } catch (e) {} }
      try { ui.closeModal(); } catch (e) {}
      busOffs.splice(0).forEach(off => { try { off(); } catch (e) {} });
      windowCleanups.splice(0).forEach(off => { try { off(); } catch (e) {} });
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

    }

    function WorkbenchPanel() {
      const hostRef = React.useRef(null)
      React.useEffect(() => {
        const host = hostRef.current
        if (!host) return undefined
        const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' })
        shadow.innerHTML = '<style>' + CSS + '</style><div class="iw-panel-root"><div class="iw-head"></div><div class="iw-body">' + HTML + '</div></div>'
        const document = makeDocument(shadow)
        const previous = window.IW
        window.IW = { embed: true, nav: { hash: '#/overview' }, doc: document }
        let failure = null
        try {
          boot(document)
        } catch (error) {
          failure = error
          console.error('investment-workbench: panel boot failed', error)
          const pane = shadow.querySelector('.iw-panel-root')
          if (pane) {
            pane.innerHTML = '<div style="padding:40px;font:13px/1.8 -apple-system,BlinkMacSystemFont,\'Segoe UI\',sans-serif;color:#B42318">投资工作台启动失败：' +
              String(error && error.message || error).replace(/[<>&]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[ch])) + '</div>'
          }
        }
        const resize = () => window.dispatchEvent(new Event('resize'))
        const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
        if (observer) observer.observe(host)
        return () => {
          if (observer) observer.disconnect()
          try {
            if (window.IW && window.IW.app && typeof window.IW.app.destroy === 'function') window.IW.app.destroy()
          } catch (error) { console.error('investment-workbench: panel teardown failed', error) }
          try { shadow.innerHTML = '' } catch (error) {}
          window.IW = previous
        }
      }, [])
      return h('div', {
        ref: hostRef,
        className: 'iw-panel-host',
        style: { height: '100%', minHeight: 0, width: '100%', overflow: 'hidden' },
      })
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, {
          zh: { title: '投资工作台' },
          en: { title: 'Investment workbench' },
        }), 'investment-workbench: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: 'investment-workbench',
        }, WorkbenchPanel))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: 'investment-workbench', order: 30,
          label: () => t('title'),
        }, PanelIcon))
      },
    }
  },
})
