import { ArrowRight, Clock3, Gift, MessageCircle, RefreshCcw, Sparkles, TrendingDown, UserRound, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { GRATIS_HASTA, PRECIO_LISTA, RANGO, rd, resumenCalculo, type PedidoTerna } from "@/lib/talento-listo";

/**
 * Calculadora de Talento Listo (12 dic 2026). Idea de la barra de PeopleBox, llevada a reclutamiento:
 *  · Mueves la barra y ves tu equipo llenarse, persona por persona (lo concreto se entiende mejor que un número).
 *  · El precio por persona baja con el volumen y se ve el ahorro frente al precio de lista (anclaje honesto).
 *  · El primer pedido muestra cuánto pagas de verdad con los gratis ya descontados (reciprocidad).
 *  · Se ve el trabajo detrás: cuántas conversaciones hace el equipo para entregarte esa lista (valor percibido).
 */

type Tipo = PedidoTerna["tipo"];

function useContar(valor: number, ms = 450) {
  const [v, setV] = useState(valor);
  const desde = useRef(valor);
  useEffect(() => {
    const reducir = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducir) { setV(valor); desde.current = valor; return; }
    const ini = desde.current; const t0 = performance.now(); let raf = 0;
    const paso = (t: number) => {
      const k = Math.min(1, (t - t0) / ms); const e = 1 - Math.pow(1 - k, 3);
      const x = Math.round(ini + (valor - ini) * e);
      setV(x); desde.current = x;
      if (k < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [valor, ms]);
  return v;
}

const ATAJOS: Record<Tipo, { n: number; t: string }[]> = {
  operativa: [{ n: 5, t: "Una plaza" }, { n: 10, t: "Más pedido" }, { n: 20, t: "Apertura" }, { n: 30, t: "Temporada alta" }],
  profesional: [{ n: 3, t: "Un puesto clave" }, { n: 5, t: "Para escoger" }, { n: 10, t: "Varios puestos" }],
};

export function CalculadoraTalento({ onPedir }: { onPedir: (tipo: Tipo, cantidad: number) => void }) {
  const [tipo, setTipo] = useState<Tipo>("operativa");
  const [n, setN] = useState(10);
  const [texto, setTexto] = useState("10");
  const r = RANGO[tipo];
  const c = resumenCalculo(tipo, n);
  const total = useContar(c.total);
  const primer = useContar(c.primerPedido);
  const pct = ((c.n - r.min) / (r.max - r.min)) * 100;

  const fijar = (x: number) => { const v = Math.min(r.max, Math.max(r.min, Math.round(x))); setN(v); setTexto(String(v)); };
  const cambiarTipo = (t: Tipo) => { setTipo(t); const v = t === "operativa" ? 10 : 5; setN(v); setTexto(String(v)); };

  return (
    <div className="overflow-hidden rounded-[2rem] border border-border bg-surface shadow-[0_30px_80px_-40px_rgba(7,26,51,.45)]">
      <div className="grid lg:grid-cols-[1.15fr_1fr]">
        {/* ── Controles ─────────────────────────────────────────── */}
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="sr-only" htmlFor="tl-cantidad">Cantidad de candidatos</label>
              <input
                id="tl-cantidad" inputMode="numeric" value={texto}
                onChange={(e) => { const t = e.target.value.replace(/\D/g, "").slice(0, 2); setTexto(t); if (t) setN(Math.min(r.max, Math.max(r.min, Number(t)))); }}
                onBlur={() => fijar(Number(texto || r.min))}
                className="h-16 w-24 rounded-2xl border-2 border-border bg-background text-center font-display text-4xl font-extrabold tracking-tight text-[#071A33] outline-none focus:border-[#1d6ff2] dark:text-white"
              />
              <div>
                <p className="text-lg font-extrabold leading-tight">candidatos listos</p>
                <p className="text-sm text-muted-foreground">Paquete <b className="text-foreground">{c.tramo}</b></p>
              </div>
            </div>
            <div role="tablist" aria-label="Tipo de puesto" className="flex rounded-2xl bg-secondary p-1">
              {(["operativa", "profesional"] as Tipo[]).map((t) => (
                <button key={t} role="tab" aria-selected={tipo === t} type="button" onClick={() => cambiarTipo(t)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${tipo === t ? "bg-[#071A33] text-white shadow" : "text-muted-foreground hover:text-foreground"}`}>
                  {t === "operativa" ? "Operativos" : "Profesionales"}
                </button>
              ))}
            </div>
          </div>

          {/* Barra */}
          <div className="relative mt-12 px-1">
            <span className="tl-burbuja pointer-events-none absolute -top-11 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#071A33] px-3 py-1.5 text-sm font-extrabold text-white"
              style={{ left: `calc(${pct}% + ${(0.5 - pct / 100) * 28}px)` }}>
              {c.n} {tipo === "operativa" ? "operativos" : "profesionales"}
            </span>
            <input
              type="range" min={r.min} max={r.max} step={r.paso} value={c.n}
              onChange={(e) => fijar(Number(e.target.value))}
              aria-label="Mueve la barra para elegir cuántos candidatos quieres"
              aria-valuetext={`${c.n} candidatos, ${rd(c.total)}`}
              className="tl-rango w-full" style={{ backgroundSize: "100% 100%", backgroundImage: `linear-gradient(90deg, #ffc23d 0%, #ffd84d ${`${pct}%`}, rgb(127 127 127 / .15) ${`${pct}%`})` }}
            />
            <div className="relative mt-2 h-5 text-xs font-bold text-muted-foreground">
              {r.marcas.map((m) => (
                <button key={m} type="button" onClick={() => fijar(m)}
                  className={`absolute -translate-x-1/2 transition hover:text-foreground ${c.n === m ? "text-[#1d6ff2]" : ""}`}
                  style={{ left: `calc(${((m - r.min) / (r.max - r.min)) * 100}% + ${(0.5 - (m - r.min) / (r.max - r.min)) * 28}px)` }}>{m}</button>
              ))}
            </div>
          </div>

          <p className="mt-6 flex flex-wrap items-center gap-2 text-sm">
            {c.descuento > 0
              ? <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-3 py-1 font-extrabold text-[#166534]"><TrendingDown className="size-4" /> {c.descuento} % menos por persona</span>
              : <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 font-bold">Precio de lista</span>}
            <span className="text-muted-foreground">
              {c.descuento > 0 ? "por volumen, ya aplicado." : `Desde ${tipo === "operativa" ? 10 : 5} personas empieza a bajar el precio.`}
              {" "}¿Más de {r.max}? <a href={`mailto:info@enlacelaboralrd.com?subject=${encodeURIComponent(`Talento Listo: más de ${r.max} candidatos`)}`} className="font-bold text-[#1d6ff2] underline underline-offset-2">Escríbenos</a>
            </span>
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {ATAJOS[tipo].map((a) => (
              <button key={a.n} type="button" onClick={() => fijar(a.n)}
                className={`rounded-xl border px-3 py-2 text-left text-sm transition ${c.n === a.n ? "border-[#1d6ff2] bg-[#f0f6ff] dark:bg-[#0c2347]" : "border-border hover:border-[#1d6ff2]"}`}>
                <b>{a.n}</b> <span className="text-muted-foreground">· {a.t}</span>
              </button>
            ))}
          </div>

          {/* Tu equipo, persona por persona */}
          <div className="mt-7 rounded-2xl bg-secondary/60 p-4">
            <p className="flex items-center justify-between text-sm font-bold">
              <span className="flex items-center gap-2"><Users className="size-4 text-[#1d6ff2]" /> Así se ve tu lista</span>
              <span className="text-xs font-semibold text-muted-foreground"><span className="mr-1 inline-block size-2.5 rounded-full bg-[#ffd84d] align-middle" />gratis en tu primer pedido</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5" aria-hidden>
              {Array.from({ length: c.n }, (_, i) => (
                <span key={`${tipo}-${i}`} className={`tl-persona grid size-8 place-items-center rounded-full ${i < GRATIS_HASTA[tipo] ? "bg-[#ffd84d] text-[#071A33]" : "bg-[#1d6ff2] text-white"}`}
                  style={{ animationDelay: `${Math.min(i, 12) * 18}ms` }}>
                  <UserRound className="size-4" />
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Para entregarte {c.n}, tu reclutador conversa con unas <b className="text-foreground">{c.n * 2} personas</b> del banco y confirma una por una que le interesa y puede empezar.
            </p>
          </div>
        </div>

        {/* ── Resultado ─────────────────────────────────────────── */}
        <div className="hero-dark relative flex flex-col p-6 text-white sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-white/60">Tu pedido</p>
          <p className="mt-2 text-sm text-white/80">{c.n} candidatos {tipo === "operativa" ? "operativos" : "profesionales"} listos</p>
          <p className="mt-1 font-display text-5xl font-extrabold tracking-tight sm:text-6xl" aria-live="polite">{rd(total)}</p>
          <p className="mt-1 text-sm text-white/75">
            {rd(c.porPersona)} por candidato
            {c.ahorro > 0 && <> · <s className="text-white/50">{rd(PRECIO_LISTA[tipo])}</s></>} · más ITBIS
          </p>
          {c.ahorro > 0 && <p className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-[#7ef0b0]"><Sparkles className="size-4" /> Ahorras {rd(c.ahorro)} frente al precio de lista</p>}

          <div className="mt-5 rounded-2xl bg-[#ffd84d] p-4 text-[#071A33]">
            <p className="flex items-center gap-2 text-sm font-extrabold"><Gift className="size-4" /> ¿Es tu primer pedido?</p>
            <p className="mt-1 text-sm">Los primeros {GRATIS_HASTA[tipo]} van por nuestra cuenta. Pagas <b className="text-lg">{primer === 0 ? "RD$0" : rd(primer)}</b>{primer > 0 && " más ITBIS"}.</p>
          </div>

          <ul className="mt-5 grid grid-cols-3 gap-2 text-center">
            {[
              { I: Clock3, v: `${c.horas} h`, t: "para recibirlos" },
              { I: RefreshCcw, v: "15 días", t: "de reemplazos" },
              { I: MessageCircle, v: `~${c.horasAhorradas} h`, t: "de llamadas que no haces" },
            ].map((x) => (
              <li key={x.t} className="rounded-2xl bg-white/[.07] px-2 py-3">
                <x.I className="mx-auto size-4 text-[#ffd84d]" />
                <p className="mt-1 text-lg font-extrabold">{x.v}</p>
                <p className="text-[11px] leading-tight text-white/65">{x.t}</p>
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-6">
            <a href="#pedir" onClick={() => onPedir(tipo, c.n)} className="btn-aplicar flex h-14 items-center justify-center gap-2 rounded-2xl text-base">
              Pedir {c.n} candidatos listos <ArrowRight className="size-5" />
            </a>
            <p className="mt-3 text-center text-xs text-white/55">No pagas nada al pedir: primero verificamos tu empresa y confirmamos el pedido contigo. Las horas de llamadas son una estimación.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
