// QA görüntülerini etiketli tek sayfada birleştirir: node tools/sheet.mjs <klasör> <çıktı.jpg> [sütun]
import fs from 'node:fs'
import { createRequire } from 'node:module'
const sharp = createRequire((process.env.TOOLS || process.cwd()) + '/x.js')('sharp')
const [dir, out, cols = 3] = process.argv.slice(2)
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort()
const W = 480, H = 360, rows = Math.ceil(files.length / cols)
const parts = await Promise.all(files.map(async (f, i) => ({
  input: await sharp(`${dir}/${f}`).resize(W, H, { fit: 'cover' }).composite([{ input: Buffer.from(`<svg width="${W}" height="24"><rect width="100%" height="24" fill="#000a"/><text x="6" y="17" fill="#fff" font-size="14" font-family="sans-serif">${f.replace('.jpg', '')}</text></svg>`), top: 0, left: 0 }]).jpeg().toBuffer(),
  left: (i % cols) * W, top: Math.floor(i / cols) * H,
})))
await sharp({ create: { width: W * cols, height: H * rows, channels: 3, background: '#222' } }).composite(parts).jpeg({ quality: 82 }).toFile(out)
