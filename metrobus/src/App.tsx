import { useEffect, useRef, useState } from "react";
import "@fontsource/oswald/500.css";
import "@fontsource/oswald/700.css";
import "@fontsource/barlow-semi-condensed/700.css";
import "@fontsource/barlow-semi-condensed/800.css";
import "@fontsource/kaushan-script/400.css";
import { createViewer, type View } from "./bus/viewer";
import type { Weather } from "./bus/environment";

const views: [View, string][] = [
  ["foto", "Fotoğraf açısı"],
  ["sag", "Sağ yan"],
  ["sol", "Sol yan"],
  ["on", "Ön"],
  ["led", "LED yakın plan"],
  ["arka", "Arka"],
  ["drone", "Drone"],
  ["durak", "Durak"],
  ["ic", "İç mekân"],
];
const weathers: [Weather, string][] = [
  ["bulutlu", "Bulutlu"],
  ["acik", "Açık"],
  ["aksam", "Akşam"],
  ["gece", "Gece"],
];

function Btn({ on, onClick, children }: { on?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${on ? "bg-[#d3121a] text-white" : "bg-white/10 text-white/85 hover:bg-white/20"}`}
    >
      {children}
    </button>
  );
}

export default function App() {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ReturnType<typeof createViewer> | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState<View>("foto");
  const [weather, setWeather] = useState<Weather>("bulutlu");
  const [t, setT] = useState({ doors: false, drive: false, station: false, dims: false, rotate: false });
  const [led, setLed] = useState("HAYIRLI OLSUN");
  const [open, setOpen] = useState(() => window.innerWidth > 700);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let dead = false;
    const sample = "BÜYÜKŞEHİR Sakarya yollarda İĞŞ 54";
    const fonts = ["700 40px Oswald", "500 40px Oswald", "700 40px 'Barlow Semi Condensed'", "800 40px 'Barlow Semi Condensed'", "400 40px 'Kaushan Script'"];
    Promise.all(fonts.map((f) => document.fonts.load(f, sample)))
      .catch(() => undefined)
      .then(() => {
        if (dead || !host.current) return;
        try {
          viewer.current = createViewer(host.current, "HAYIRLI OLSUN");
          setReady(true);
        } catch (e) {
          console.error(e);
          setError("3D sahne açılamadı. Tarayıcınızda WebGL / donanım hızlandırma açık olmalı.");
        }
      });
    return () => {
      dead = true;
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, []);

  const go = (v: View) => {
    setView(v);
    if (v === "durak" && !t.station) toggle("station");
    viewer.current?.setView(v);
  };

  const toggle = (k: keyof typeof t) => {
    const next = { ...t, [k]: !t[k] };
    // durakta beklerken sürüş, sürerken açık kapı olmaz
    if (k === "drive" && next.drive) next.doors = next.station = false;
    if ((k === "doors" || k === "station") && next[k]) next.drive = false;
    setT(next);
    const v = viewer.current;
    v?.setDoors(next.doors);
    v?.setDriving(next.drive);
    v?.setStation(next.station);
    v?.setDims(next.dims);
    v?.setRotate(next.rotate);
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0b0e13] text-white" style={{ fontFamily: "'Barlow Semi Condensed', sans-serif" }}>
      <div ref={host} className="absolute inset-0 touch-none" />

      {!ready && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center">
          <p className="text-lg font-bold">{error || "Metrobüs hazırlanıyor…"}</p>
        </div>
      )}

      <header className="pointer-events-none absolute left-3 top-3 rounded-lg border-l-4 border-[#d3121a] bg-black/55 px-3 py-2 backdrop-blur">
        <h1 className="text-lg font-extrabold leading-tight sm:text-2xl">Sakarya Metrobüs</h1>
        <p className="text-xs text-white/75">Otokar KENT XL · 20,995 × 2,540 × 3,245 m · 1 birim = 1 metre</p>
      </header>

      {ready && (
        <section className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-[430px]">
          <button onClick={() => setOpen(!open)} className="mb-2 rounded-md bg-black/60 px-3 py-1.5 text-xs font-bold backdrop-blur">
            {open ? "Paneli gizle" : "Kontrolleri aç"}
          </button>
          {open && (
            <div className="max-h-[48dvh] space-y-2.5 overflow-y-auto rounded-xl bg-black/65 p-3 backdrop-blur-md">
              <div className="flex flex-wrap gap-1.5">
                {views.map(([k, n]) => (
                  <Btn key={k} on={view === k} onClick={() => go(k)}>
                    {n}
                  </Btn>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 border-t border-white/10 pt-2.5">
                {weathers.map(([k, n]) => (
                  <Btn
                    key={k}
                    on={weather === k}
                    onClick={() => {
                      setWeather(k);
                      viewer.current?.setWeather(k);
                    }}
                  >
                    {n}
                  </Btn>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 border-t border-white/10 pt-2.5">
                <Btn on={t.doors} onClick={() => toggle("doors")}>Kapıları aç</Btn>
                <Btn on={t.drive} onClick={() => toggle("drive")}>Sür</Btn>
                <Btn on={t.station} onClick={() => toggle("station")}>Durak göster</Btn>
                <Btn on={t.dims} onClick={() => toggle("dims")}>Ölçüler</Btn>
                <Btn on={t.rotate} onClick={() => toggle("rotate")}>Döndür</Btn>
              </div>
              <label className="flex items-center gap-2 border-t border-white/10 pt-2.5 text-xs font-bold">
                LED tabela
                <input
                  value={led}
                  maxLength={18}
                  onChange={(e) => {
                    setLed(e.target.value);
                    viewer.current?.setLed(e.target.value);
                  }}
                  className="min-w-0 flex-1 rounded-md bg-white/10 px-2 py-1.5 uppercase outline-none focus:ring-2 focus:ring-[#d3121a]"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                <Btn onClick={() => viewer.current?.screenshot()}>Fotoğraf çek</Btn>
                <Btn
                  onClick={async () => {
                    if (exporting) return;
                    setExporting(true);
                    try {
                      await viewer.current?.exportGLB();
                    } finally {
                      setExporting(false);
                    }
                  }}
                >
                  {exporting ? "Hazırlanıyor…" : "3D modeli indir (.glb)"}
                </Btn>
              </div>
              <p className="text-[11px] text-white/55">Sürükle: döndür · Tekerlek / iki parmak: yakınlaştır · Sağ tık: kaydır</p>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
