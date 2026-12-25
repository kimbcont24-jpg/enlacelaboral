import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

import { TarjetaEspera, VacanteTarjeta } from "@/components/site/VacanteTarjeta";
import { useAhora } from "@/lib/reloj";
import type { Vacante } from "@/lib/vacantes";

/** Cuántas tarjetas del día se muestran de entrada, y cuántas más trae cada «Ver 10 más». */
export const NUEVAS_EN_PORTADA = 10;

/** «sábado, 19 de diciembre»: la fecha larga de RD del encabezado. */
export const fechaLargaRD = (d: Date | number) => new Date(d).toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Santo_Domingo" });

/** El total de cada día y la fecha ya escrita, que calcula el servidor (así servidor y navegador pintan igual). */
export type ResumenDia = { nHoy: number; nAyer: number; fechaHoy: string; fechaAyer: string; /** Las áreas con más vacantes de cada día (falta en páginas guardadas antes del 24 dic 2026). */ areasHoy?: AreaDia[]; areasAyer?: AreaDia[] };
export type AreaDia = [area: string, vacantes: number];

/** Las áreas con más vacantes de una lista, para los atajos de debajo de la fila. «Otros» no le dice nada a nadie: no sale. */
export function areasDelDia(jobs: Pick<Vacante, "area">[]): AreaDia[] {
  const m = new Map<string, number>();
  for (const { area } of jobs) if (area && area !== "Otros") m.set(area, (m.get(area) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
}

/**
 * «Nuevas de hoy»: las vacantes que entraron hoy (o ayer), justo debajo del pulso.
 * Una sola fila que se desliza: no alarga la portada y deja ver de una vez lo recién publicado.
 * Las 10 primeras vienen en la página; para ver ayer o seguir más allá se pide la lista completa (`pedir`).
 */
export function NuevasHoy({ total, hoy, ayer, resumen, completa, pedir, alMostrar }: { /** Todas las vacantes abiertas. */ total: number; hoy: Vacante[]; ayer: Vacante[]; resumen: ResumenDia | null; /** Ya llegó la lista completa. */ completa: boolean; pedir: () => void; /** Cuántas se ven en la fila (para no repetirlas más abajo). */ alMostrar: (n: number) => void }) {
  const ahora = useAhora();
  const nHoy = completa || !resumen ? hoy.length : resumen.nHoy;
  const nAyer = completa || !resumen ? ayer.length : resumen.nAyer;
  // Si hoy todavía no ha entrado ninguna (madrugada), se abre con las de ayer.
  const [dia, setDia] = useState<"hoy" | "ayer">(nHoy ? "hoy" : "ayer");
  const [van, setVan] = useState(NUEVAS_EN_PORTADA);
  useEffect(() => { setDia(nHoy ? "hoy" : "ayer"); }, [nHoy > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const fila = useRef<HTMLUListElement>(null);
  const [borde, setBorde] = useState({ ini: true, fin: false });
  const lista = (dia === "hoy" ? hoy : ayer).slice(0, van);
  const nLista = dia === "hoy" ? nHoy : nAyer;
  const areas = useMemo(() => (completa || !resumen ? areasDelDia(dia === "hoy" ? hoy : ayer) : (dia === "hoy" ? resumen.areasHoy : resumen.areasAyer) ?? []), [completa, resumen, dia, hoy, ayer]);
  // Tarjetas que la persona pidió y vienen en camino.
  const enCamino = completa ? 0 : Math.max(0, Math.min(van, nLista) - lista.length);
  const resto = nLista - Math.min(van, nLista);
  const medir = () => { const el = fila.current; if (el) setBorde({ ini: el.scrollLeft < 8, fin: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 }); };
  useEffect(() => { fila.current?.scrollTo({ left: 0 }); }, [dia]);
  useEffect(medir, [dia, lista.length, resto]);
  // Con el teclado, al traer más el foco pasa a la primera tarjeta nueva (con el dedo o el ratón no se mueve nada).
  const foco = useRef(-1);
  useEffect(() => { if (foco.current >= 0 && lista.length > foco.current) { fila.current?.children[foco.current]?.querySelector<HTMLElement>("a")?.focus(); foco.current = -1; } }, [lista.length]);
  useEffect(() => alMostrar(van), [van, alMostrar]);
  if (!nHoy && !nAyer) return null;

  const mover = (sentido: 1 | -1) => fila.current?.scrollBy({ left: sentido * Math.max(280, fila.current.clientWidth * 0.8), behavior: "smooth" });
  const elegir = (d: "hoy" | "ayer") => { setDia(d); setVan(NUEVAS_EN_PORTADA); pedir(); };
  const fecha = resumen ? (dia === "ayer" ? resumen.fechaAyer : resumen.fechaHoy) : fechaLargaRD(ahora - (dia === "ayer" ? 864e5 : 0));
  const pestana = (activa: boolean) => `inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors ${activa ? "bg-primary text-white" : "bg-surface text-primary ring-1 ring-border hover:ring-primary"}`;
  const boton = "hidden size-10 place-items-center rounded-full border border-border bg-surface text-primary transition hover:border-primary disabled:opacity-35 lg:grid";
  const celda = "grid w-[82vw] max-w-[19rem] shrink-0 snap-start sm:w-[19rem]";

  return (
    <section id="hoy" aria-labelledby="t-hoy" className="ini-c scroll-mt-24 pt-7 sm:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[#ffd84d] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[.14em] text-[#0a2f5c]">
            <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#0a2f5c] opacity-50" /><span className="relative inline-flex size-2 rounded-full bg-[#0a2f5c]" /></span>
            Recién publicadas
          </p>
          <h2 id="t-hoy" className="ini-h1 mt-3">{dia === "hoy" ? "Vacantes nuevas de hoy" : "Vacantes nuevas de ayer"}</h2>
          <p className="mt-2 text-muted-foreground">{nLista === 1 ? "1 vacante entró" : `${nLista.toLocaleString("es-DO")} vacantes entraron`} {dia === "hoy" ? "hoy" : "ayer"}, {fecha}. Las más nuevas primero.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Elegir día" className="flex items-center gap-2">
            {nHoy > 0 && <button type="button" aria-pressed={dia === "hoy"} onClick={() => elegir("hoy")} className={pestana(dia === "hoy")}>Hoy <span className="tabular-nums opacity-80">{nHoy}</span></button>}
            {nAyer > 0 && <button type="button" aria-pressed={dia === "ayer"} onPointerEnter={pedir} onClick={() => elegir("ayer")} className={pestana(dia === "ayer")}>Ayer <span className="tabular-nums opacity-80">{nAyer}</span></button>}
          </div>
          <button type="button" aria-label="Ver las anteriores" onClick={() => mover(-1)} disabled={borde.ini} className={boton}><ChevronLeft className="size-5" aria-hidden="true" /></button>
          <button type="button" aria-label="Ver las siguientes" onClick={() => mover(1)} disabled={borde.fin} className={boton}><ChevronRight className="size-5" aria-hidden="true" /></button>
        </div>
      </div>

      <ul ref={fila} data-hilo="fila" onScroll={medir} className="-mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-4 pt-1 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 [&::-webkit-scrollbar]:hidden">
        {lista.map((job) => <li key={job.id} className={celda}><VacanteTarjeta job={job} /></li>)}
        {Array.from({ length: Math.min(enCamino, 4) }, (_, i) => <li key={`e${i}`} aria-hidden="true" className={celda}><TarjetaEspera /></li>)}
        {resto > 0 && (
          <li className="grid w-[60vw] max-w-[14rem] shrink-0 snap-start sm:w-[15rem] sm:max-w-none">
            <button type="button" onPointerEnter={pedir} onClick={(e) => { if (!e.detail) foco.current = lista.length; pedir(); setVan((v) => v + NUEVAS_EN_PORTADA); }}
              className="group flex flex-col items-center justify-center gap-2.5 rounded-3xl border border-dashed border-primary/40 bg-[#ebf1fc] p-6 text-center transition-colors hover:border-primary hover:bg-[#e2ebfb]">
              <span className="font-display text-4xl font-bold tabular-nums tracking-tight text-primary">+{resto}</span>
              <span className="text-sm font-bold text-primary">{resto === 1 ? "vacante" : "vacantes"} más de {dia}</span>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1557c4] group-hover:underline">Ver {Math.min(resto, NUEVAS_EN_PORTADA)} más <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
            </button>
          </li>
        )}
      </ul>

      {/* Cierre de la fila: el botón grande a todas las vacantes, y debajo los atajos del día */}
      <div className="mt-1 rounded-3xl bg-[#0a2f5c] p-4 text-white sm:p-6">
        <Link to="/vacantes" className="group flex min-h-[4.75rem] items-center justify-between gap-4 rounded-2xl bg-[#ffd84d] px-5 py-3.5 text-[#0a2f5c] transition-colors hover:bg-[#ffe37a] sm:min-h-[6rem] sm:px-8">
          <span className="min-w-0">
            <span className="block font-display text-[1.3rem] font-extrabold leading-tight tracking-tight sm:text-[2rem]">Ver todas las vacantes</span>
            {total > 0 && <span className="mt-1 block text-[.95rem] font-semibold sm:text-[1.05rem]">{total.toLocaleString("es-DO")} empleos abiertos en todo el país</span>}
          </span>
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#0a2f5c] text-white transition-transform group-hover:translate-x-1 sm:size-14"><ArrowRight className="size-6 sm:size-7" aria-hidden="true" /></span>
        </Link>
        <ul aria-label={`Vacantes de ${dia} por área`} className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
          <li className="shrink-0"><Link to="/vacantes" search={{ fecha: dia }} className="inline-flex h-11 items-center whitespace-nowrap rounded-full bg-white px-4 text-sm font-bold text-[#0a2f5c] transition-colors hover:bg-[#ffd84d]">{nLista === 1 ? `Solo la de ${dia}` : `Solo las ${nLista.toLocaleString("es-DO")} de ${dia}`}</Link></li>
          {areas.length > 1 && areas.map(([area, n]) => (
            <li key={area} className="shrink-0">
              <Link to="/vacantes" search={{ fecha: dia, area }} aria-label={`${area}: ${n} ${n === 1 ? "vacante" : "vacantes"} de ${dia}`} className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-white/15 px-4 text-sm font-bold text-white transition-colors hover:bg-white hover:text-[#0a2f5c]">{area} <span className="tabular-nums opacity-80">{n}</span></Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
