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
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 320, height: 240 } })
await page.goto('http://localhost:4178/')
await page.waitForFunction(() => window.__studio, null, { timeout: 60000 })
const ids = await page.evaluate(() => window.__studio.assets.map((a) => a.id))
const rows = ['kimlik;ad;lod0_ucgen;lod1_ucgen;lod2_ucgen;lod0_cizim;carpisma;lod0_uretim_ms;glb_lod012_MB;gltf_hata;yeniden_ice_aktarma']
for (const id of ids) {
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
    rows.push([id, m.title, ...m.tris, m.calls, m.colliders, m.ms, m.mb ?? '', errors, m.meshes ? `tamam (${m.meshes} mesh)` : ''].join(';'))
  } catch (e) { rows.push(`${id};HATA ${e.message.slice(0, 160)}`) }
}
fs.writeFileSync(out, rows.join('\n') + '\n')
console.log(rows.length - 1, 'satır;', rows.filter((r) => r.includes('HATA')).join('\n'))
await browser.close()
server.close()
