import { Download, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { medirSalarios } from "@/lib/salario-aportes";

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

// ---------------- Tarjeta para compartir ----------------

export function Compartir({ de10, etiqueta }: { de10: number; etiqueta: string }) {
  const [estado, setEstado] = useState<"" | "creando" | "listo">("");
  const linea = `Mi sueldo está por encima de ${de10} de cada 10 ${etiqueta}.`;

  const crear = async () => {
    medirSalarios("sueldo_compartir");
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
  const whatsapp = () => { medirSalarios("sueldo_compartir"); window.open(`https://wa.me/?text=${encodeURIComponent(`${linea} ¿Y el tuyo? Compáralo gratis: ${window.location.origin}/salarios`)}`, "_blank", "noopener"); };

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
