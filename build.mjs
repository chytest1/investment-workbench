/**
 * Assemble the workbench's ordinary Web sources into one DSH client module.
 * Run with: node build.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const web = join(root, 'web')
const read = file => readFileSync(join(web, file), 'utf8')

const cssBase = read('assets/css/base.css')
const cssViews = read('assets/css/views.css')
const cssEmbed = read('assets/css/embed.css')
// Inside a shadow root `:root` matches nothing, so every custom-property block
// must be retargeted — including the ones inside media queries. A plain
// string replace only rewrites the first occurrence and silently drops the
// responsive overrides, so replace globally on a word boundary.
const css = (cssBase + '\n' + cssViews + '\n' + cssEmbed).replace(/:root\b/g, ':host, .iw-panel-root')
const cssExtra = `
.iw-body {
  background: transparent;
  color: var(--text);
  font-family: var(--sans);
  font-size: 14px;
  line-height: 1.55;
}
`
const finalCss = css + cssExtra

const htmlFile = read('index.html')
const bodyMatch = /<body>([\s\S]*)<\/body>/u.exec(htmlFile)
if (bodyMatch === null) throw new Error('index.html has no body')
let html = bodyMatch[1].replace(/<script[\s\S]*?<\/script>/gu, '')
html = html.replace('<div class="app-shell">', '<div class="app-shell iw-embed">')

const jsFiles = [
  'core.js', 'demo.js', 'api.js', 'rules.js', 'charts.js', 'value.js', 'store.js',
  'view-overview.js', 'view-watchlist.js', 'view-reports.js', 'view-announcements.js', 'view-screener.js',
  'watch-analysis.js', 'drawer.js', 'app.js',
]
const js = jsFiles.map(file => `\n/* ---- ${file} ---- */\n` + read('assets/js/' + file)).join('\n;\n')

const template = readFileSync(join(root, 'client.template.js'), 'utf8')
// The module id must match the installed package name, so read it instead of
// hardcoding — the publisher renames @local/* to the registry scope on release.
const pkgName = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).name
const client = template
  .replace('__PKG_NAME__', () => JSON.stringify(pkgName))
  .replace('__CSS__', () => JSON.stringify(finalCss))
  .replace('__HTML__', () => JSON.stringify(html))
  .replace('__APP__', () => js)
writeFileSync(join(root, 'client.js'), client)
console.log(`client.js written: ${(client.length / 1024).toFixed(0)} KiB (id ${pkgName}, html ${(html.length / 1024).toFixed(0)} KiB, js ${(js.length / 1024).toFixed(0)} KiB)`)
