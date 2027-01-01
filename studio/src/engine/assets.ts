// Varlık dosyaları önce yanındaki assets/ klasöründen, yoksa GitHub'daki depodan yüklenir.
// Böylece tek dosyalık dist/index.html nereden açılırsa açılsın çalışır.
const REMOTE = 'https://raw.githubusercontent.com/yuxbie/sakarya/main/studio/public/assets/'
let base: Promise<string> | null = null

function resolveBase() {
  return (base ??= fetch('./assets/tex/wood_diff.webp', { method: 'HEAD' })
    .then((r) => (r.ok && (r.headers.get('content-type') ?? '').startsWith('image') ? './assets/' : REMOTE))
    .catch(() => REMOTE))
}

export async function assetUrl(path: string) {
  return (await resolveBase()) + path
}
