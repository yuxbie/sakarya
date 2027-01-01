// Başsız Chromium ile her modeli sabit kameralardan çeker, üçgen ve süre ölçer.
// Kullanım: node tools/qa.mjs <çıktı klasörü> <id[:yaw:pitch:zoom]...>   (önce npm run build)
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire((process.env.PW || process.cwd()) + '/x.js')
const { chromium } = require('playwright')
const types = { '.html': 'text/html', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' }
const server = http.createServer((q, r) => {
  const p = path.join('dist', decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/, '/index.html'))
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' })
  fs.createReadStream(p).pipe(r)
}).listen(4177)
const [out, ...list] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: Number(process.env.W || 960), height: Number(process.env.H || 640) } })
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(e.message))
await page.goto('http://localhost:4177/')
await page.waitForFunction(() => window.__studio, null, { timeout: 60000 })
const report = []
for (const spec of list) {
  const [id, yaw = 0.65, pitch = 0.25, zoom = 1, light = 'gunduz'] = spec.split(':')
  try {
    const r = await page.evaluate(async ([id, yaw, pitch, zoom, light]) => {
      const { viewer, assets, scenes } = window.__studio
      viewer.setAnimate(false)
      await viewer.setLight(light)
      const t = performance.now()
      const scene = scenes.find((s) => s.id === id)
      if (id.startsWith('old-')) await viewer.showExternal('old/' + id.slice(4) + '.glb')
      else await viewer.show(scene ? scene.items() : [{ def: assets.find((a) => a.id === id), values: light === 'yagmur' ? { wet: 0.85 } : {}, at: [0, 0, 0] }])
      const build = performance.now() - t
      viewer.frame(yaw, pitch, zoom)
      await new Promise((ok) => setTimeout(ok, 100))
      const t1 = performance.now()
      const img = viewer.screenshot()
      return { build: Math.round(build), frame: Math.round(performance.now() - t1), img }
    }, [id, Number(yaw), Number(pitch), Number(zoom), light])
    fs.writeFileSync(`${out}/${spec.replaceAll(':', '_')}.jpg`, Buffer.from(r.img.split(',')[1], 'base64'))
    report.push(`${spec} üretim ${r.build}ms`)
  } catch (e) { report.push(`${spec} HATA ${e.message.slice(0, 300)}`) }
}
console.log(report.join('\n'))
if (errors.length) console.log('KONSOL:', [...new Set(errors)].slice(0, 8).join('\n'))
await browser.close()
server.close()
