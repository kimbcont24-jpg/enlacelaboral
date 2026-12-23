import { Link } from "@tanstack/react-router";
import { Calculator, Download, Share2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { salarioNeto } from "@/lib/calculos";
import {
  MIN_RANGO, pesos, posicion, resumir,
  type Observacion,
} from "@/lib/radar-salarial";

const AZUL = "#1d6ff2";
const NAVY = "#0a2f5c";
const ORO = "#ffd84d";

const sinMovimiento = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Número que sube hasta su valor la primera vez que aparece en pantalla. */
export function Contador({ valor, formato = (n: number) => Math.round(n).toLocaleString("es-DO"), ms = 1200 }: { valor: number; formato?: (n: number) => string; ms?: number }) {
  const [v, setV] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const actual = useRef(0);
  const visto = useRef(false);
  useEffect(() => {
    if (sinMovimiento()) { actual.current = valor; setV(valor); return; }
    let raf = 0;
    let fin: ReturnType<typeof setTimeout> | undefined;
    const el = ref.current;
    // Sube (o baja) desde el número que ya se ve, no desde cero.
    const correr = () => {
      visto.current = true;
      const t0 = performance.now(), desde = actual.current;
      const paso = () => {
        const p = Math.min(1, Math.max(0, (performance.now() - t0) / ms));
        actual.current = desde + (valor - desde) * (1 - Math.pow(1 - p, 3));
        setV(actual.current);
        if (p < 1) raf = requestAnimationFrame(paso);
      };
      raf = requestAnimationFrame(paso);
      // Respaldo: si el navegador no anima, queda el número real.
      fin = setTimeout(() => { if (actual.current !== valor) { cancelAnimationFrame(raf); actual.current = valor; setV(valor); } }, ms + 200);
    };
    if (visto.current || !el || typeof IntersectionObserver === "undefined") { correr(); return () => { cancelAnimationFrame(raf); clearTimeout(fin); }; }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { correr(); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); clearTimeout(fin); };
  }, [valor, ms]);
  return <span ref={ref} className="tabular-nums">{formato(v)}</span>;
}

// ---------------- Barra de rango ----------------

/** Franja = donde cae la mitad de las vacantes; marca amarilla = sueldo típico. */
export function BarraRango({ desde, hasta, medio, techo, alta }: { desde: number; hasta: number; medio: number; techo: number; alta?: boolean }) {
  const w = (v: number) => Math.min(100, (v / techo) * 100);
  return (
    <span className={`relative block rounded-full bg-muted ${alta ? "h-4" : "h-2.5"}`} aria-hidden="true">
      <span className="absolute inset-y-0 rounded-full bg-[#8ebcff]" style={{ left: `${w(desde)}%`, width: `${Math.max(1.5, w(hasta) - w(desde))}%` }} />
      <span className="absolute -inset-y-1 w-1.5 -translate-x-1/2 rounded-full bg-[#ffc61a] ring-2 ring-surface" style={{ left: `${w(medio)}%` }} />
    </span>
  );
}

// ---------------- Compara tu sueldo ----------------

const RAPIDOS = [20_000, 25_000, 30_000, 40_000, 60_000];

export function Comparador({ salario, onSalario, comparables, etiqueta }: { salario: number; onSalario: (n: number) => void; comparables: Observacion[]; etiqueta: string }) {
  const [txt, setTxt] = useState(salario ? salario.toLocaleString("en-US") : "");
  const r = useMemo(() => resumir(comparables), [comparables]);
  const de10 = salario && r && r.n >= MIN_RANGO ? posicion(salario, r) : null;
  const neto = salario ? salarioNeto(salario) : null;

  const cambiar = (v: string) => {
    const n = Math.min(2_000_000, Number(v.replace(/\D/g, "")) || 0);
    setTxt(n ? n.toLocaleString("en-US") : "");
    onSalario(n);
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-surface">
      <div className="grid md:grid-cols-[1fr_1.35fr]">
        <div className="bg-[#eaf2ff] p-6 text-[#0a2f5c] md:p-8">
          <h2 id="compara" className="scroll-mt-24 text-2xl font-extrabold md:text-3xl">Compara tu sueldo o una oferta</h2>
          <p className="mt-2 text-[#0a2f5c]/80">Escribe el monto mensual, antes de descuentos. No lo guardamos.</p>
          <label className="mt-5 flex h-14 items-center gap-2 rounded-2xl border border-[#0a2f5c]/15 bg-white px-4 text-[#14213a] focus-within:ring-4 focus-within:ring-[#ffd84d]">
            <span className="font-extrabold text-[#556275]">RD$</span>
            <span className="sr-only">Sueldo mensual antes de descuentos</span>
            <input inputMode="numeric" autoComplete="off" value={txt} onChange={(e) => cambiar(e.target.value)} placeholder="35,000" className="h-full w-full min-w-0 bg-transparent text-2xl font-extrabold tabular-nums outline-none placeholder:text-[#556275]/50" />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {RAPIDOS.map((n) => <button key={n} type="button" onClick={() => cambiar(String(n))} className="min-h-9 rounded-full bg-white px-3 text-sm font-bold tabular-nums ring-1 ring-[#0a2f5c]/15 hover:bg-[#ffd84d]">{n.toLocaleString("en-US")}</button>)}
          </div>
        </div>

        {!salario ? (
          <div className="grid place-items-center p-8 text-center text-muted-foreground"><p className="max-w-xs">Aquí verás cómo queda frente a las vacantes publicadas y cuánto te llega después de los descuentos.</p></div>
        ) : (
          <div className="grid gap-6 p-6 sm:grid-cols-2 md:p-8" aria-live="polite">
            <div>
              <h3 className="font-extrabold">Frente a las vacantes</h3>
              {de10 !== null ? (
                <>
                  <Medidor de10={de10} />
                  <p className="text-center font-bold leading-snug">{de10 === 0 ? "Está entre los sueldos más bajos" : de10 === 10 ? "Está entre los sueldos más altos" : `Está por encima de ${de10} de cada 10`} {de10 === 0 || de10 === 10 ? `de las ${etiqueta}` : etiqueta}</p>
                  <p className="mt-1 text-center text-sm text-muted-foreground">{r!.n} vacantes. Sueldo típico: {pesos(r!.mediana)}</p>
                </>
              ) : <p className="mt-3 text-sm text-muted-foreground">Hay pocas vacantes con sueldo para comparar ({r?.n ?? 0}). Quita un filtro o busca un puesto más general.</p>}
            </div>
            <div>
              <h3 className="font-extrabold">Lo que te llega</h3>
              <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums text-success">{pesos(neto!.neto)}</p>
              <p className="text-sm text-muted-foreground">al mes, o {pesos(neto!.neto / 2)} por quincena</p>
              <dl className="mt-4 divide-y divide-border text-sm">
                {([["AFP", neto!.afp], ["Seguro de salud (SFS)", neto!.sfs], ["Impuesto sobre la renta (ISR)", neto!.isr]] as const).map(([t, v]) => (
                  <div key={t} className="flex justify-between gap-3 py-2"><dt className="text-muted-foreground">{t}</dt><dd className="font-bold tabular-nums">{pesos(v)}</dd></div>
                ))}
              </dl>
              <Link to="/herramientas/salario-neto" search={{ bruto: salario }} className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#1557c4] hover:underline"><Calculator className="size-4" aria-hidden="true" /> Ver el cálculo completo</Link>
            </div>
          </div>
        )}
      </div>
      {de10 !== null && de10 >= 5 && <Compartir de10={de10} etiqueta={etiqueta} />}
    </div>
  );
}

/** Medio círculo que se llena según cuántas vacantes de cada 10 pagan menos. */
function Medidor({ de10 }: { de10: number }) {
  const [p, setP] = useState(0);
  useEffect(() => { const t = setTimeout(() => setP(de10 / 10), 60); return () => clearTimeout(t); }, [de10]);
  const R = 80, L = Math.PI * R;
  const ang = Math.PI * (1 - p);
  return (
    <svg viewBox="0 0 200 120" className="mx-auto mt-2 w-full max-w-[240px]" aria-hidden="true">
      <defs><linearGradient id="medidor" x1="0" x2="1"><stop offset="0" stopColor="#e0a800" /><stop offset="1" stopColor={AZUL} /></linearGradient></defs>
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--muted)" strokeWidth={16} strokeLinecap="round" />
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="url(#medidor)" strokeWidth={16} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - p)} style={{ transition: sinMovimiento() ? undefined : "stroke-dashoffset 900ms cubic-bezier(.16,1,.3,1)" }} />
      <circle cx={100 + R * Math.cos(ang)} cy={100 - R * Math.sin(ang)} r={9} fill={NAVY} stroke="white" strokeWidth={3} style={{ transition: sinMovimiento() ? undefined : "all 900ms cubic-bezier(.16,1,.3,1)" }} />
      <text x={100} y={92} textAnchor="middle" className="fill-foreground text-[34px] font-extrabold">{de10}/10</text>
    </svg>
  );
}

// ---------------- Tarjeta para compartir ----------------

function Compartir({ de10, etiqueta }: { de10: number; etiqueta: string }) {
  const [estado, setEstado] = useState<"" | "creando" | "listo">("");
  const linea = `Mi sueldo está por encima de ${de10} de cada 10 ${etiqueta}.`;

  const crear = async () => {
    setEstado("creando");
    const blob = await tarjeta(`${de10} de cada 10`, "vacantes publicadas ofrecen menos que mi sueldo");
    const archivo = new File([blob], "mi-radar-salarial.png", { type: "image/png" });
    const url = `${window.location.origin}/salarios`;
    const texto = `${linea} ¿Y el tuyo? Compáralo gratis en el Radar salarial de Enlace Laboral: ${url}`;
    try {
      if (navigator.canShare?.({ files: [archivo] })) { await navigator.share({ files: [archivo], text: texto }); setEstado("listo"); return; }
    } catch { /* la persona canceló */ setEstado(""); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = archivo.name;
    a.click();
    setEstado("listo");
  };
  const whatsapp = () => window.open(`https://wa.me/?text=${encodeURIComponent(`${linea} ¿Y el tuyo? Compáralo gratis: ${window.location.origin}/salarios`)}`, "_blank", "noopener");

  return (
    <div className="flex flex-col items-start gap-3 border-t border-border bg-[#fff8dc] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <p className="text-sm text-[#5c4700]"><b>Comparte tu resultado sin decir cuánto ganas.</b> La tarjeta solo muestra tu posición, nunca el monto.</p>
      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={() => void crear()} disabled={estado === "creando"} className="inline-flex items-center gap-2 rounded-xl bg-[#0a2f5c] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#123f78] disabled:opacity-60">
          {estado === "creando" ? "Creando…" : <><Download className="size-4" aria-hidden="true" /> Tarjeta para historias</>}
        </button>
        <button type="button" onClick={whatsapp} className="inline-flex items-center gap-2 rounded-xl bg-[#15803d] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#178a45]"><Share2 className="size-4" aria-hidden="true" /> WhatsApp</button>
      </div>
    </div>
  );
}

/** Imagen 1080×1920 para estados e historias. */
async function tarjeta(grande: string, texto: string): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1920;
  const g = c.getContext("2d")!;
  const fuente = getComputedStyle(document.body).fontFamily || "sans-serif";
  const fondo = g.createLinearGradient(0, 0, 1080, 1920);
  fondo.addColorStop(0, "#07213f"); fondo.addColorStop(1, "#0f4aa8");
  g.fillStyle = fondo; g.fillRect(0, 0, 1080, 1920);
  // ondas de radar
  g.strokeStyle = "rgba(255,216,77,.18)"; g.lineWidth = 3;
  for (const rr of [220, 380, 540, 700]) { g.beginPath(); g.arc(900, 360, rr, 0, Math.PI * 2); g.stroke(); }
  // puntos
  for (let i = 0; i < 60; i++) { g.fillStyle = i % 7 === 0 ? ORO : "rgba(255,255,255,.25)"; g.beginPath(); g.arc(120 + ((i * 97) % 840), 1380 + ((i * 53) % 260), i % 7 === 0 ? 12 : 9, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = ORO; g.font = `800 44px ${fuente}`; g.fillText("RADAR SALARIAL DOMINICANO", 90, 260);
  g.fillStyle = "#fff"; g.font = `800 230px ${fuente}`; g.fillText(grande, 80, 760);
  g.font = `700 64px ${fuente}`;
  envolver(g, texto, 90, 880, 900, 80);
  g.fillStyle = "rgba(255,255,255,.75)"; g.font = `500 46px ${fuente}`;
  envolver(g, "¿Y el tuyo? Compáralo gratis con los sueldos que publican las vacantes.", 90, 1180, 900, 62);
  g.fillStyle = ORO; g.beginPath(); g.roundRect(90, 1700, 900, 120, 60); g.fill();
  g.fillStyle = NAVY; g.font = `800 50px ${fuente}`; g.textAlign = "center";
  g.fillText("enlacelaboralrd.com/salarios", 540, 1778);
  return new Promise((ok) => c.toBlob((b) => ok(b!), "image/png"));
}

function envolver(g: CanvasRenderingContext2D, texto: string, x: number, y: number, max: number, alto: number) {
  let linea = "";
  for (const p of texto.split(" ")) {
    const prueba = linea ? `${linea} ${p}` : p;
    if (g.measureText(prueba).width > max && linea) { g.fillText(linea, x, y); linea = p; y += alto; } else linea = prueba;
  }
  if (linea) g.fillText(linea, x, y);
}
