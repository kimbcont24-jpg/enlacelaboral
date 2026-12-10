import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

import { VacanteTarjeta } from "@/components/site/VacanteTarjeta";
import type { Vacante } from "@/lib/vacantes";

/** Cuántas tarjetas del día se muestran en la portada (el resto queda a un toque, en /vacantes?fecha=hoy). */
export const NUEVAS_EN_PORTADA = 10;

/**
 * «Nuevas de hoy»: las vacantes que entraron hoy (o ayer), justo debajo del pulso.
 * Una sola fila que se desliza: no alarga la portada y deja ver de una vez lo recién publicado.
 */
export function NuevasHoy({ hoy, ayer }: { hoy: Vacante[]; ayer: Vacante[] }) {
  // Si hoy todavía no ha entrado ninguna (madrugada), se abre con las de ayer.
  const [dia, setDia] = useState<"hoy" | "ayer">(hoy.length ? "hoy" : "ayer");
  useEffect(() => { setDia(hoy.length ? "hoy" : "ayer"); }, [hoy.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const fila = useRef<HTMLDivElement>(null);
  const [borde, setBorde] = useState({ ini: true, fin: false });
  const lista = dia === "hoy" ? hoy : ayer;
  const medir = () => { const el = fila.current; if (el) setBorde({ ini: el.scrollLeft < 8, fin: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 }); };
  useEffect(() => { fila.current?.scrollTo({ left: 0 }); medir(); }, [dia, lista.length]);
  if (!hoy.length && !ayer.length) return null;

  const mover = (sentido: 1 | -1) => fila.current?.scrollBy({ left: sentido * Math.max(280, fila.current.clientWidth * 0.8), behavior: "smooth" });
  const resto = lista.length - NUEVAS_EN_PORTADA;
  const fecha = new Date(Date.now() - (dia === "ayer" ? 864e5 : 0)).toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Santo_Domingo" });
  const pestana = (activa: boolean) => `inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors ${activa ? "bg-primary text-white" : "bg-surface text-primary ring-1 ring-border hover:ring-primary"}`;
  const boton = "hidden size-10 place-items-center rounded-full border border-border bg-surface text-primary transition hover:border-primary disabled:opacity-35 lg:grid";

  return (
    <section id="hoy" aria-labelledby="t-hoy" className="mx-auto max-w-[75rem] scroll-mt-24 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[#ffd84d] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[.14em] text-[#0a2f5c]">
            <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#0a2f5c] opacity-50" /><span className="relative inline-flex size-2 rounded-full bg-[#0a2f5c]" /></span>
            Recién publicadas
          </p>
          <h2 id="t-hoy" className="titulo-seccion mt-3">{dia === "hoy" ? "Vacantes nuevas de hoy" : "Vacantes nuevas de ayer"}</h2>
          <p className="mt-2 text-muted-foreground">{lista.length === 1 ? "1 vacante entró" : `${lista.length.toLocaleString("es-DO")} vacantes entraron`} {dia === "hoy" ? "hoy" : "ayer"}, {fecha}. Las más nuevas primero.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Elegir día" className="flex items-center gap-2">
            {hoy.length > 0 && <button type="button" aria-pressed={dia === "hoy"} onClick={() => setDia("hoy")} className={pestana(dia === "hoy")}>Hoy <span className="tabular-nums opacity-80">{hoy.length}</span></button>}
            {ayer.length > 0 && <button type="button" aria-pressed={dia === "ayer"} onClick={() => setDia("ayer")} className={pestana(dia === "ayer")}>Ayer <span className="tabular-nums opacity-80">{ayer.length}</span></button>}
          </div>
          <button type="button" aria-label="Ver las anteriores" onClick={() => mover(-1)} disabled={borde.ini} className={boton}><ChevronLeft className="size-5" aria-hidden="true" /></button>
          <button type="button" aria-label="Ver las siguientes" onClick={() => mover(1)} disabled={borde.fin} className={boton}><ChevronRight className="size-5" aria-hidden="true" /></button>
        </div>
      </div>

      <div ref={fila} onScroll={medir} className="-mx-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-3 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 [&::-webkit-scrollbar]:hidden">
        {lista.slice(0, NUEVAS_EN_PORTADA).map((job) => (
          <div key={job.id} className="grid w-[82vw] max-w-[19rem] shrink-0 snap-start sm:w-[19rem]"><VacanteTarjeta job={job} /></div>
        ))}
        {resto > 0 && (
          <Link to="/vacantes" search={{ fecha: dia }} className="group flex w-[70vw] max-w-[15rem] shrink-0 snap-start flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-primary/40 bg-cta/[.05] p-6 text-center transition hover:border-primary hover:bg-cta/[.09]">
            <span className="font-display text-4xl font-extrabold tabular-nums text-primary">+{resto}</span>
            <span className="text-sm font-bold text-primary">vacantes más de {dia}</span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1557c4] group-hover:underline">Verlas todas <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
          </Link>
        )}
      </div>

      <div className="mt-2 flex justify-center sm:justify-start">
        <Link to="/vacantes" search={{ fecha: dia }} className="inline-flex items-center gap-2 rounded-full border border-primary px-5 py-2 text-sm font-bold text-primary hover:bg-primary hover:text-white">Ver las {lista.length.toLocaleString("es-DO")} de {dia} <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>
    </section>
  );
}
