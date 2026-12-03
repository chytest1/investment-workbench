/**
 * Client half of the investment workbench bundle.
 *
 * The workbench keeps its own light A-share visual language. It is rendered
 * inside a shadow root in the Harness main panel so its styles and element ids
 * cannot affect the surrounding Chat UI. A Host route supplies market data.
 */
window.__ModuleLoader__.load({
  id: '@local/investment-workbench',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'investment-workbench'

    const CSS = __CSS__
    const HTML = __HTML__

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
__APP__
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
