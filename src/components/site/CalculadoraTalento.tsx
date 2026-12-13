import { ArrowRight, CalendarCheck, CalendarClock, Check, Clock3, Gift, Megaphone, MessageCircle, RefreshCcw, Repeat, Sparkles, TrendingDown, UserRound, Wallet, Zap } from "lucide-react";
import { useEffect, useRef, useState, type ComponentType } from "react";

import {
  DESCUENTO_MENSUAL, EXTRAS, GRATIS_HASTA, PRECIO_LISTA, RANGO, cotizar, precioExtra, precioDe, rd, resumenCalculo, urgentePosible,
  type Configuracion, type ExtraId,
} from "@/lib/talento-listo";

/**
 * Calculadora de Talento Listo (12 dic 2026). Idea de la barra de PeopleBox, llevada a reclutamiento:
 *  · Mueves la barra y ves tu lista llenarse, persona por persona (lo concreto se entiende mejor que un número).
 *  · El precio por persona baja con el volumen y se ve el ahorro frente al precio de lista (anclaje honesto).
 *  · Pedido a la medida: una vez o cada mes, y extras con precio claro. El desglose siempre a la vista (sin sorpresas).
 *  · El primer pedido muestra cuánto pagas de verdad con los gratis ya descontados (reciprocidad).
 * Controlada desde la página: la misma configuración la usan los atajos por sector y el formulario.
 */

type Tipo = Configuracion["tipo"];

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
const ICONO_EXTRA: Record<ExtraId, ComponentType<{ className?: string }>> = { urgente: Zap, entrevistas: CalendarCheck, destacada: Megaphone, radar: Wallet };

export const fondoRango = (pct: number) => ({ backgroundSize: "100% 100%", backgroundImage: `linear-gradient(90deg, #ffc23d 0%, #ffd84d ${pct}%, rgb(127 127 127 / .15) ${pct}%)` });

export function CalculadoraTalento({ conf, setConf, onPedir }: { conf: Configuracion; setConf: (c: Configuracion) => void; onPedir: () => void }) {
  const { tipo } = conf;
  const r = RANGO[tipo];
  const c = resumenCalculo(tipo, conf.cantidad);
  const q = cotizar(conf);
  const [texto, setTexto] = useState(String(conf.cantidad));
  useEffect(() => { setTexto(String(conf.cantidad)); }, [conf.cantidad]);
  const total = useContar(q.total);
  const primer = useContar(q.primerPedido);
  const pct = ((c.n - r.min) / (r.max - r.min)) * 100;

  const fijar = (x: number) => setConf({ ...conf, cantidad: Math.min(r.max, Math.max(r.min, Math.round(x))) });
  const cambiarTipo = (t: Tipo) => setConf({ ...conf, tipo: t, cantidad: t === "operativa" ? 10 : 5 });
  const alternar = (id: ExtraId) => setConf({ ...conf, extras: conf.extras.includes(id) ? conf.extras.filter((x) => x !== id) : [...conf.extras, id] });

  return (
    <div className="overflow-hidden rounded-[2rem] border border-border bg-surface shadow-[0_30px_80px_-40px_rgba(7,26,51,.45)]">
      <div className="grid lg:grid-cols-[1.15fr_1fr]">
        {/* ── Controles ─────────────────────────────────────────── */}
        <div className="p-6 sm:p-8">
          <p className="text-xs font-extrabold uppercase tracking-[.16em] text-[#1d6ff2]">1 · ¿Cuántas personas?</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="sr-only" htmlFor="tl-cantidad">Cantidad de candidatos</label>
              <input
                id="tl-cantidad" inputMode="numeric" value={texto}
                onChange={(e) => { const t = e.target.value.replace(/\D/g, "").slice(0, 2); setTexto(t); if (t) fijar(Number(t)); }}
                onBlur={() => { fijar(Number(texto || r.min)); setTexto(String(conf.cantidad)); }}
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
              aria-valuetext={`${c.n} candidatos, ${rd(q.total)}`}
              className="tl-rango w-full" style={fondoRango(pct)}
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

          <div className="mt-4 flex flex-wrap gap-2">
            {ATAJOS[tipo].map((a) => (
              <button key={a.n} type="button" onClick={() => fijar(a.n)}
                className={`rounded-xl border px-3 py-2 text-left text-sm transition ${c.n === a.n ? "border-[#1d6ff2] bg-[#f0f6ff] dark:bg-[#0c2347]" : "border-border hover:border-[#1d6ff2]"}`}>
                <b>{a.n}</b> <span className="text-muted-foreground">· {a.t}</span>
              </button>
            ))}
          </div>

          {/* Una vez o cada mes */}
          <p className="mt-8 text-xs font-extrabold uppercase tracking-[.16em] text-[#1d6ff2]">2 · ¿Una vez o cada mes?</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {([
              { v: "unico", I: CalendarClock, t: "Una vez", d: "Para cubrir un puesto ahora." },
              { v: "mensual", I: Repeat, t: `Cada mes · ${DESCUENTO_MENSUAL} % menos`, d: "Si tu personal rota. Cancelas cuando quieras." },
            ] as const).map((o) => {
              const on = conf.frecuencia === o.v;
              return (
                <button key={o.v} type="button" aria-pressed={on} onClick={() => setConf({ ...conf, frecuencia: o.v })}
                  className={`flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition ${on ? "border-[#1d6ff2] bg-[#f0f6ff] dark:bg-[#0c2347]" : "border-border hover:border-[#1d6ff2]/60"}`}>
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${on ? "bg-[#1d6ff2] text-white" : "bg-secondary text-muted-foreground"}`}><o.I className="size-4" /></span>
                  <span><b className="block text-sm">{o.t}</b><span className="text-xs text-muted-foreground">{o.d}</span></span>
                </button>
              );
            })}
          </div>

          {/* Extras */}
          <p className="mt-8 text-xs font-extrabold uppercase tracking-[.16em] text-[#1d6ff2]">3 · Súmale si quieres <span className="font-semibold normal-case tracking-normal text-muted-foreground">(opcional)</span></p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {EXTRAS.map((e) => {
              const posible = e.id !== "urgente" || urgentePosible(tipo, c.n);
              const on = posible && conf.extras.includes(e.id);
              const I = ICONO_EXTRA[e.id];
              const monto = precioExtra(e, precioDe(tipo, c.n));
              return (
                <button key={e.id} type="button" aria-pressed={on} disabled={!posible} onClick={() => alternar(e.id)}
                  className={`relative flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${on ? "border-[#1d6ff2] bg-[#f0f6ff] dark:bg-[#0c2347]" : "border-border hover:border-[#1d6ff2]/60"}`}>
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${on ? "bg-[#1d6ff2] text-white" : "bg-secondary text-[#1d6ff2]"}`}>{on ? <Check className="size-4" /> : <I className="size-4" />}</span>
                  <span className="min-w-0">
                    <b className="block text-sm leading-snug">{e.nombre}</b>
                    <span className="block text-xs text-muted-foreground">{posible ? e.desc : "Disponible hasta 10 operativos o 5 profesionales."}</span>
                    <span className="mt-1 block text-sm font-extrabold text-[#1d6ff2]">+{rd(monto)}</span>
                  </span>
                  {e.etiqueta && <span className="absolute -top-2 right-3 rounded-full bg-[#ffd84d] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#071A33]">{e.etiqueta}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Resultado ─────────────────────────────────────────── */}
        <div className="hero-dark relative flex flex-col p-6 text-white sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-white/60">Tu pedido {conf.frecuencia === "mensual" && "· cada mes"}</p>
          <p className="mt-2 text-sm text-white/80">{c.n} candidatos {tipo === "operativa" ? "operativos" : "profesionales"} listos{q.extras.length > 0 && ` + ${q.extras.length} extra${q.extras.length > 1 ? "s" : ""}`}</p>
          <p className="mt-1 font-display text-5xl font-extrabold tracking-tight sm:text-6xl" aria-live="polite">{rd(total)}<span className="ml-1 text-lg font-bold text-white/60">{conf.frecuencia === "mensual" ? "/mes" : ""}</span></p>
          <p className="mt-1 text-sm text-white/75">
            {rd(c.porPersona)} por candidato{c.ahorro > 0 && <> · <s className="text-white/50">{rd(PRECIO_LISTA[tipo])}</s></>} · más ITBIS
          </p>

          {/* Desglose */}
          <dl className="mt-4 space-y-1.5 rounded-2xl bg-white/[.06] p-4 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-white/75">{c.n} personas confirmadas</dt><dd className="font-bold">{rd(q.base)}</dd></div>
            {q.descMensual > 0 && <div className="flex justify-between gap-3 text-[#7ef0b0]"><dt>Plan mensual (−{DESCUENTO_MENSUAL} %)</dt><dd className="font-bold">−{rd(q.descMensual)}</dd></div>}
            {q.extras.map((e) => <div key={e.id} className="flex justify-between gap-3"><dt className="text-white/75">{e.nombre}</dt><dd className="font-bold">+{rd(e.monto)}</dd></div>)}
            {c.ahorro > 0 && <p className="flex items-center gap-1.5 border-t border-white/10 pt-2 text-xs font-bold text-[#7ef0b0]"><Sparkles className="size-3.5" /> Ahorras {rd(c.ahorro)} por volumen</p>}
          </dl>

          <div className="mt-4 rounded-2xl bg-[#ffd84d] p-4 text-[#071A33]">
            <p className="flex items-center gap-2 text-sm font-extrabold"><Gift className="size-4" /> ¿Es tu primer pedido?</p>
            <p className="mt-1 text-sm">Los primeros {GRATIS_HASTA[tipo]} van por nuestra cuenta. Pagas <b className="text-lg">{primer === 0 ? "RD$0" : rd(primer)}</b>{primer > 0 && " más ITBIS"}{conf.frecuencia === "mensual" && " el primer mes"}.</p>
          </div>

          {/* Tu lista */}
          <div className="mt-4" aria-hidden>
            <div className="flex flex-wrap gap-1">
              {Array.from({ length: c.n }, (_, i) => (
                <span key={`${tipo}-${i}`} className={`tl-persona grid size-7 place-items-center rounded-full ${i < GRATIS_HASTA[tipo] ? "bg-[#ffd84d] text-[#071A33]" : "bg-white/90 text-[#0a2f5c]"}`}
                  style={{ animationDelay: `${Math.min(i, 12) * 18}ms` }}>
                  <UserRound className="size-3.5" />
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-white/65">Para entregarte {c.n}, tu reclutador conversa con unas <b className="text-white">{c.n * 2} personas</b> y confirma una por una.</p>
          </div>

          <ul className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              { I: q.urgente ? Zap : Clock3, v: `${q.horas} h`, t: "para recibirlos" },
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
            <a href="#pedir" onClick={onPedir} className="btn-aplicar flex h-14 items-center justify-center gap-2 rounded-2xl text-base">
              Pedir {c.n} candidatos listos <ArrowRight className="size-5" />
            </a>
            <p className="mt-3 text-center text-xs text-white/55">No pagas nada al pedir: primero verificamos tu empresa y confirmamos el pedido contigo. Las horas de llamadas son una estimación.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
