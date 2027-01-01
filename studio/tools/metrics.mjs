// Her assetin LOD0/1/2 üçgen, çizim ve üretim süresi; ayrıca LOD012 GLB boyutu ve glTF doğrulaması.
// Kullanım: npm run build && node tools/metrics.mjs qa/olcum.csv [glb-testi: id,id,...]
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire((process.env.PW || process.cwd()) + '/x.js')
const { chromium } = require('playwright')
const server = http.createServer((q, r) => {
  const p = path.join('dist', decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/, '/index.html'))
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'content-type': p.endsWith('.html') ? 'text/html' : p.endsWith('.webp') ? 'image/webp' : 'application/octet-stream' })
  fs.createReadStream(p).pipe(r)
}).listen(4178)
const [out, glb = ''] = process.argv.slice(2)
let browser, page
async function open() {
  await browser?.close().catch(() => {})
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  page = await browser.newPage({ viewport: { width: 200, height: 150 } })
  await page.goto('http://localhost:4178/')
  await page.waitForFunction(() => window.__studio, null, { timeout: 60000 })
}
await open()
const all = await page.evaluate(() => window.__studio.assets.map((a) => a.id))
const done = new Set(fs.existsSync(out) ? fs.readFileSync(out, 'utf8').split('\n').map((l) => l.split(';')[0]) : [])
const ids = all.filter((id) => !done.has(id))
if (!done.size) fs.writeFileSync(out, 'kimlik;ad;lod0_ucgen;lod1_ucgen;lod2_ucgen;lod0_cizim;carpisma;lod0_uretim_ms;glb_lod012_MB;gltf_hata;yeniden_ice_aktarma\n')
const start = Date.now()
let count = 0
for (const id of ids) {
  if (Date.now() - start > Number(process.env.LIMIT || 480) * 1000) break
  if (count++ % 8 === 0 || glb.split(',').includes(id)) await open()
  try {
    const m = await page.evaluate(async ([id, wantGlb]) => {
      const { viewer, assets } = window.__studio
      const def = assets.find((a) => a.id === id)
      const out = await viewer.measure(def)
      if (wantGlb) Object.assign(out, await viewer.roundTrip(def))
      return out
    }, [id, glb === 'all' || glb.split(',').includes(id)])
    let errors = ''
    if (m.glb) {
      const validator = require('gltf-validator')
      const bytes = Uint8Array.from(Buffer.from(m.glb, 'base64'))
      const report = await validator.validateBytes(bytes, { maxIssues: 20 })
      errors = report.issues.numErrors
      if (errors) console.log(id, report.issues.messages.filter((x) => x.severity === 0).slice(0, 3).map((x) => x.code + ' ' + x.pointer).join(' | '))
    }
    fs.appendFileSync(out, [id, m.title, ...m.tris, m.calls, m.colliders, m.ms, m.mb ?? '', errors, m.meshes ? `tamam (${m.meshes} mesh)` : ''].join(';') + '\n')
  } catch (e) { count = 0; fs.appendFileSync(out, `${id};HATA ${e.message.split('\n')[0].slice(0, 160)}\n`) }
}
console.log('kalan', all.length - fs.readFileSync(out, 'utf8').trim().split('\n').length + 1)
await browser.close()
server.close()
