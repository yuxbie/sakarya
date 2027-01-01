import { useEffect, useRef, useState } from "react";
import "@fontsource/barlow-semi-condensed/600.css";
import "@fontsource/barlow-semi-condensed/700.css";
import "@fontsource/barlow-semi-condensed/800.css";
import { createViewer, type View } from "./viewer";
import { SPECS, type BusId } from "./bus/specs";
import { cn } from "./utils/cn";

const VIEWS: [View, string][] = [["capraz", "Çapraz"], ["on", "Ön"], ["sag", "Sağ"], ["sol", "Sol"], ["arka", "Arka"], ["ust", "Üst"]];

const btn = "rounded-md px-3 py-1.5 text-sm font-semibold transition-colors cursor-pointer";

export default function App() {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ReturnType<typeof createViewer> | null>(null);
  const [ready, setReady] = useState(false);
  const [id, setId] = useState<BusId>("conecto");
  const [open, setOpen] = useState(false);
  const [led, setLed] = useState(SPECS.conecto.route);
  const [error, setError] = useState("");
  const sp = SPECS[id];

  useEffect(() => {
    let dead = false;
    Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 40px 'Barlow Semi Condensed'`, "ŞİĞÜA")))
      .catch(() => [])
      .then(() => {
        if (dead || !host.current) return;
        try {
          viewer.current = createViewer(host.current);
          viewer.current.show("conecto");
          // otomatik GLB üretimi için
          (window as unknown as { __viewer: unknown }).__viewer = viewer.current;
          setReady(true);
        } catch (e) {
          setError("WebGL başlatılamadı: " + (e as Error).message);
        }
      });
    return () => {
      dead = true;
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, []);

  const pick = (next: BusId) => {
    setId(next);
    setOpen(false);
    setLed(SPECS[next].route);
    viewer.current?.show(next);
  };

  const download = async () => {
    const data = await viewer.current?.exportGLB();
    if (!data) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type: "model/gltf-binary" }));
    a.download = `${sp.nodeName}.glb`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <main className="flex h-dvh flex-col bg-neutral-950 font-['Barlow_Semi_Condensed'] text-neutral-100">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2">
        <h1 className="text-lg font-extrabold tracking-wide">
          <span className="text-lime-400">SAKARYA</span> YEŞİL OTOBÜSLER
        </h1>
        <nav className="flex flex-wrap gap-1">
          {Object.values(SPECS).map((s) => (
            <button key={s.id} onClick={() => pick(s.id)} className={cn(btn, id === s.id ? "bg-lime-400 text-neutral-950" : "bg-white/10 hover:bg-white/20")}>
              {s.name}
            </button>
          ))}
        </nav>
      </header>

      <div className="relative min-h-0 flex-1">
        <div ref={host} className="absolute inset-0" />
        {!ready && <p className="absolute inset-0 grid place-items-center text-neutral-400">{error || "Model hazırlanıyor…"}</p>}
      </div>

      <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 px-4 py-2">
        <div className="flex flex-wrap gap-1">
          {VIEWS.map(([v, label]) => (
            <button key={v} onClick={() => viewer.current?.frame(v)} className={cn(btn, "bg-white/10 hover:bg-white/20")}>
              {label}
            </button>
          ))}
        </div>
        <button
          onClick={() => {
            viewer.current?.setDoors(!open);
            setOpen(!open);
          }}
          className={cn(btn, "bg-white/10 hover:bg-white/20")}
        >
          {open ? "Kapıları kapat" : "Kapıları aç"}
        </button>
        <label className="flex items-center gap-2 text-sm">
          Tabela
          <input
            value={led}
            maxLength={28}
            onChange={(e) => {
              setLed(e.target.value);
              viewer.current?.setLed(e.target.value);
            }}
            className="w-52 rounded-md border border-white/15 bg-black px-2 py-1 text-amber-400"
          />
        </label>
        <button onClick={download} className={cn(btn, "bg-lime-400 text-neutral-950 hover:bg-lime-300")}>
          GLB indir
        </button>
        <p className="w-full text-xs text-neutral-400">
          {sp.L.toFixed(2)} × {sp.W.toFixed(2)} × {sp.height.toFixed(2)} m · dingil{" "}
          {sp.axles.slice(1).map((a, i) => (a - sp.axles[i]).toFixed(2)).join(" + ")} m · {sp.sources}
        </p>
      </footer>
    </main>
  );
}
