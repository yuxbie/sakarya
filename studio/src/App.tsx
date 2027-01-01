import { useEffect, useMemo, useRef, useState } from 'react'
import { createViewer, type Light, type Stats } from './engine/viewer'
import { GLOBAL, PRESETS, type AssetDef, type Param, type Values } from './engine/types'
import { ASSETS, SCENES, byId } from './models'

const SCAN_PARAMS: Param[] = [
  { k: 'scale', label: 'Ölçek', type: 'range', def: 1, min: 0.5, max: 2, step: 0.01 },
  { k: 'tint', label: 'Renk tonu', type: 'color', def: '#ffffff' },
]
const paramsOf = (d: AssetDef) => (d.kind === 'proc' ? d.params : SCAN_PARAMS)
const STORE = 'sakarya-studio-v1'

function download(name: string, blob: Blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

const btn = (on?: boolean) => `rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${on ? 'bg-emerald-400 text-emerald-950' : 'bg-white/10 text-white/85 hover:bg-white/20'}`

function Control({ p, value, onChange }: { p: Param; value: Values[string] | undefined; onChange: (v: Values[string]) => void }) {
  const v = value ?? p.def
  if (p.type === 'range')
    return (
      <label className="block text-xs">
        <span className="flex justify-between gap-2 text-white/80"><span>{p.label}</span><span className="tabular-nums text-emerald-300">{Number(v)}</span></span>
        <input type="range" className="w-full accent-emerald-400" min={p.min} max={p.max} step={p.step} value={Number(v)} onChange={(e) => onChange(Number(e.target.value))} />
      </label>
    )
  return (
    <label className="flex items-center justify-between gap-2 text-xs text-white/80">
      <span>{p.label}</span>
      {p.type === 'color' && <input type="color" className="h-6 w-12 bg-transparent" value={String(v)} onChange={(e) => onChange(e.target.value)} />}
      {p.type === 'bool' && <input type="checkbox" className="size-4 accent-emerald-400" checked={Boolean(v)} onChange={(e) => onChange(e.target.checked)} />}
      {p.type === 'text' && <input className="w-40 rounded bg-white/10 px-2 py-1" value={String(v)} maxLength={40} onChange={(e) => onChange(e.target.value)} />}
    </label>
  )
}

export default function App() {
  const host = useRef<HTMLDivElement>(null)
  const viewer = useRef<ReturnType<typeof createViewer> | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const [id, setId] = useState(() => location.hash.slice(1) || 'P10-07')
  const [all, setAll] = useState<Record<string, Values>>(() => {
    try { return JSON.parse(localStorage.getItem(STORE) ?? '{}') } catch { return {} }
  })
  const [search, setSearch] = useState('')
  const [pack, setPack] = useState('')
  const [light, setLight] = useState<Light>('gunduz')
  const [lod, setLod] = useState<number | 'auto'>(0)
  const [flags, setFlags] = useState({ wire: false, col: false, human: false, anim: false, ao: true })
  const [stats, setStats] = useState<Stats | null>(null)
  const [busy, setBusy] = useState('Dokular yükleniyor…')
  const [panel, setPanel] = useState<'list' | 'settings' | null>(null)
  const shown = useRef('')

  const scene = SCENES.find((s) => s.id === id)
  const def = scene ? null : (ASSETS.find((a) => a.id === id) ?? byId('P10-07'))
  const values = useMemo(() => all[def?.id ?? ''] ?? {}, [all, def])
  const packs = useMemo(() => [...new Set(ASSETS.map((a) => a.pack))].sort(), [])
  const list = ASSETS.filter((a) => (!pack || a.pack === pack) && `${a.id} ${a.title}`.toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr')))

  useEffect(() => {
    const v = createViewer(host.current!, setStats)
    viewer.current = v
    shown.current = ''
    Object.assign(window, { __studio: { viewer: v, assets: ASSETS, scenes: SCENES } })
    return () => v.dispose()
  }, [])

  useEffect(() => {
    const t = setTimeout(async () => {
      const v = viewer.current
      if (!v) return
      const reframe = shown.current !== id
      shown.current = id
      setBusy('Model hazırlanıyor…')
      try {
        await v.show(scene ? scene.items() : [{ def: def!, values, at: [0, 0, 0] }], reframe)
        setBusy('')
      } catch (e) {
        console.error(e)
        setBusy('Model yüklenemedi: ' + (e instanceof Error ? e.message : String(e)))
      }
    }, 120)
    return () => clearTimeout(t)
  }, [id, values, def, scene])

  useEffect(() => { history.replaceState(null, '', '#' + id) }, [id])
  useEffect(() => { localStorage.setItem(STORE, JSON.stringify(all)) }, [all])
  useEffect(() => { viewer.current?.setLight(light) }, [light])
  useEffect(() => { viewer.current?.setLod(lod) }, [lod])
  useEffect(() => {
    const v = viewer.current
    if (!v) return
    v.setWire(flags.wire); v.setColliders(flags.col); v.setHuman(flags.human); v.setAnimate(flags.anim); v.setAO(flags.ao)
  }, [flags])

  const set = (k: string, v: Values[string]) => def && setAll((a) => ({ ...a, [def.id]: { ...a[def.id], [k]: v } }))
  const replace = (v: Values) => def && setAll((a) => ({ ...a, [def.id]: v }))
  const wetLight = (l: Light) => {
    setLight(l)
    if (def) set('wet', l === 'yagmur' ? 0.85 : 0)
  }
  const pick = (next: string) => { setId(next); setPanel(null) }
  const doExport = async (mode: 'lod' | 'paket') => {
    if (!def || !viewer.current) return
    setBusy('GLB hazırlanıyor…')
    download(`Sakarya_${def.id}_${mode === 'paket' ? 'LOD012' : `LOD${stats?.lod ?? 0}`}.glb`, await viewer.current.exportGLB(def, values, mode))
    setBusy('')
  }

  return (
    <main className="flex h-dvh w-screen flex-col overflow-hidden bg-[#0e1315] text-white">
      <header className="flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2">
        <div>
          <h1 className="text-sm font-black tracking-[0.25em] sm:text-base">SAKARYA <span className="text-emerald-300">/ 3D ATÖLYE</span></h1>
          <p className="hidden text-[11px] text-white/50 sm:block">{ASSETS.length} asset · 1 birim = 1 metre · oyun amaçlı örnek ölçüler, sahada doğrulanmış nesne değildir</p>
        </div>
        <div className="flex flex-wrap justify-end gap-1">
          {([['gunduz', 'Gündüz'], ['aksam', 'Akşam'], ['yagmur', 'Yağmur'], ['studyo', 'Stüdyo']] as [Light, string][]).map(([k, n]) => (
            <button key={k} className={btn(light === k)} onClick={() => wetLight(k)}>{n}</button>
          ))}
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <nav className={`${panel === 'list' ? 'absolute inset-y-0 left-0 z-20 flex' : 'hidden'} w-64 flex-col border-r border-white/10 bg-[#12191c] lg:static lg:flex`}>
          <div className="space-y-2 p-2">
            <input className="w-full rounded-md bg-white/10 px-2 py-1.5 text-sm outline-none focus:ring-1 focus:ring-emerald-400" placeholder="Asset ara…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="w-full rounded-md bg-[#222c30] px-2 py-1.5 text-xs" value={pack} onChange={(e) => setPack(e.target.value)}>
              <option value="">Tüm paketler</option>
              {packs.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            <p className="px-1 py-1 text-[10px] font-bold uppercase tracking-widest text-white/40">Toplu sahneler</p>
            {SCENES.map((s) => (
              <button key={s.id} onClick={() => pick(s.id)} className={`block w-full rounded px-2 py-1 text-left text-sm ${id === s.id ? 'bg-emerald-400 text-emerald-950' : 'hover:bg-white/10'}`}>{s.title}</button>
            ))}
            {packs.filter((p) => !pack || p === pack).map((p) => {
              const items = list.filter((a) => a.pack === p)
              return items.length ? (
                <div key={p}>
                  <p className="px-1 pb-1 pt-3 text-[10px] font-bold uppercase tracking-widest text-white/40">{p}</p>
                  {items.map((a) => (
                    <button key={a.id} onClick={() => pick(a.id)} className={`flex w-full gap-2 rounded px-2 py-1 text-left text-sm ${id === a.id ? 'bg-emerald-400 text-emerald-950' : 'hover:bg-white/10'}`}>
                      <span className="w-12 shrink-0 pt-0.5 font-mono text-[10px] opacity-60">{a.id}</span>
                      <span>{a.title}</span>
                    </button>
                  ))}
                </div>
              ) : null
            })}
          </div>
        </nav>

        <section className="relative min-w-0 flex-1">
          <div ref={host} className="absolute inset-0 touch-none" />
          {busy && <div className="pointer-events-none absolute inset-x-0 top-14 z-10 mx-auto w-fit rounded-full bg-black/75 px-4 py-1.5 text-xs">{busy}</div>}
          <div className="absolute left-2 right-2 top-2 flex flex-wrap gap-1">
            <button className={`${btn(panel === 'list')} lg:hidden`} onClick={() => setPanel(panel === 'list' ? null : 'list')}>☰ Liste</button>
            <button className={btn()} onClick={() => viewer.current?.frame()}>Kadraj</button>
            <button className={btn()} onClick={() => viewer.current?.frame(0.5, 0.18, 0.5)}>Yaklaş</button>
            {([['wire', 'Tel kafes'], ['col', 'Çarpışma'], ['human', 'İnsan 1,75'], ['anim', 'Hareket'], ['ao', 'GTAO']] as [keyof typeof flags, string][]).map(([k, n]) => (
              <button key={k} className={btn(flags[k])} onClick={() => setFlags({ ...flags, [k]: !flags[k] })}>{n}</button>
            ))}
            <select className="rounded-md bg-[#222c30] px-2 text-xs" value={String(lod)} onChange={(e) => setLod(e.target.value === 'auto' ? 'auto' : Number(e.target.value))} aria-label="Detay seviyesi">
              <option value="0">LOD0 yakın</option><option value="1">LOD1 orta</option><option value="2">LOD2 uzak</option><option value="auto">Otomatik LOD</option>
            </select>
            <button className={`${btn(panel === 'settings')} ml-auto md:hidden`} onClick={() => setPanel(panel === 'settings' ? null : 'settings')}>⚙ Ayarlar</button>
          </div>
          {stats && (
            <div className="pointer-events-none absolute bottom-2 left-2 rounded-lg bg-black/65 px-3 py-2 text-[11px] leading-5 tabular-nums text-white/85 backdrop-blur">
              <div><b className="text-emerald-300">LOD{stats.lod}</b> · {stats.triangles.toLocaleString('tr')} üçgen · {stats.calls} çizim · {stats.materials} malzeme</div>
              <div>{stats.size.map((s) => s.toFixed(2)).join(' × ')} m · {stats.colliders} çarpışma kutusu</div>
              <div>çizim {stats.frameMs.toFixed(1)} ms (CPU, bu cihaz) · üretim {Math.round(stats.buildMs)} ms</div>
            </div>
          )}
        </section>

        <aside className={`${panel === 'settings' ? 'absolute inset-y-0 right-0 z-20 block' : 'hidden'} w-72 overflow-y-auto border-l border-white/10 bg-[#12191c] p-3 md:static md:block`}>
          {def ? (
            <div className="space-y-4">
              <div>
                <p className="font-mono text-[11px] text-emerald-300">{def.id}</p>
                <h2 className="text-lg font-bold leading-tight">{def.title}</h2>
                <p className="text-[11px] text-white/50">{def.kind === 'glb' ? 'Orijinal LED tabelalı model · Tek detay seviyesi' : def.kind === 'scan' ? 'Taranmış gerçek model · Poly Haven (CC0)' : 'Özgün parametrik model'}{def.note ? ` · ${def.note}` : ''}</p>
              </div>
              {def.kind === 'glb' ? (
                <a className={btn(true)} href={def.url} download>Orijinal GLB dosyasını indir</a>
              ) : <>
              <div className="flex flex-wrap gap-1">
                {PRESETS.map(([n, v]) => <button key={n} className={btn()} onClick={() => replace({ ...v })}>{n}</button>)}
              </div>
              <details open className="space-y-2">
                <summary className="cursor-pointer text-xs font-bold uppercase tracking-wider text-white/60">Biçim ve renk</summary>
                {paramsOf(def).map((p) => <Control key={def.id + p.k} p={p} value={values[p.k]} onChange={(v) => set(p.k, v)} />)}
              </details>
              <details open className="space-y-2">
                <summary className="cursor-pointer text-xs font-bold uppercase tracking-wider text-white/60">Yüzey ve eskime</summary>
                {GLOBAL.map((p) => <Control key={def.id + p.k} p={p} value={values[p.k]} onChange={(v) => set(p.k, v)} />)}
              </details>
              <div className="grid grid-cols-2 gap-1">
                <button className={btn(true)} onClick={() => doExport('paket')}>GLB: LOD0/1/2 + çarpışma</button>
                <button className={btn(true)} onClick={() => doExport('lod')}>GLB: yalnız bu LOD</button>
                <button className={btn()} onClick={() => download(`${def.id}.json`, new Blob([JSON.stringify({ id: def.id, values }, null, 2)], { type: 'application/json' }))}>JSON kaydet</button>
                <button className={btn()} onClick={() => file.current?.click()}>JSON yükle</button>
                <button className={`${btn()} col-span-2`} onClick={() => replace({})}>Sıfırla</button>
              </div>
              </>}
              <input ref={file} type="file" accept=".json" hidden onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                try {
                  const data = JSON.parse(await f.text())
                  if (!ASSETS.some((a) => a.id === data.id)) throw new Error('bilinmeyen kimlik')
                  setAll((a) => ({ ...a, [data.id]: data.values ?? {} }))
                  setId(data.id)
                } catch (err) {
                  setBusy('JSON okunamadı: ' + (err instanceof Error ? err.message : ''))
                }
              }} />
            </div>
          ) : (
            <div className="space-y-2 text-sm text-white/70">
              <h2 className="text-lg font-bold text-white">{scene?.title}</h2>
              <p>Oyun amaçlı örnek yerleşimdir. Gerçek bir Sakarya parkının ölçümü veya konumu değildir.</p>
              <p className="text-xs">Tek bir parçayı özelleştirmek ve GLB almak için soldaki listeden seçin.</p>
            </div>
          )}
        </aside>
      </div>
    </main>
  )
}
