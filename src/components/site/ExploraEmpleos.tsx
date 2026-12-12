import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Map as MapaIcono, MapPin } from "lucide-react";

import { Capitulo } from "@/components/site/Capitulo";
import { SectorPublicoBanda } from "@/components/site/SectorPublicoBanda";
import { areas } from "@/lib/data";
import { NIVELES_INFO, nivelDe } from "@/lib/clasificacion";
import { IconoGenerico, iconosArea, iconosNivel } from "@/components/site/iconos-clasificacion";
import { slug } from "@/lib/empleos";
import type { Vacante } from "@/lib/vacantes";
import { cn } from "@/lib/utils";

type Vista = "area" | "nivel" | "provincia";
const PESTANAS: [Vista, string][] = [["area", "Por área"], ["nivel", "Por nivel"], ["provincia", "Por provincia"]];
const TITULO: Record<Vista, string> = { area: "área", nivel: "nivel del puesto", provincia: "provincia" };
/** En la portada se ven las 11 áreas con más vacantes + el mapa; el resto, con «Ver todas». */
const AREAS_PORTADA = 11;

const slugProvincia = (p: string) => slug(p.replace(/\s*\(.*?\)\s*/g, "").replace("Remoto desde RD", "Remoto"));

/**
 * Áreas y provincias en una sola sección con dos pestañas.
 * En el celular las áreas se deslizan de lado (dos filas) en vez de apilarse hacia abajo.
 */
export function ExploraEmpleos({ jobs, provincias }: { jobs: Vacante[]; provincias: [string, number][] }) {
  const [vista, setVista] = useState<Vista>("area");
  const [todas, setTodas] = useState(false);
  const [todasAreas, setTodasAreas] = useState(false);

  const porArea = useMemo(() => {
    const m = new Map<string, number>();
    for (const j of jobs) m.set(j.area, (m.get(j.area) ?? 0) + 1);
    return areas.map((a) => [a, m.get(a) ?? 0] as const).sort((x, y) => y[1] - x[1]);
  }, [jobs]);

  const porNivel = useMemo(() => {
    const m = new Map<string, number>();
    for (const j of jobs) { const n = nivelDe(j); m.set(n, (m.get(n) ?? 0) + 1); }
    return NIVELES_INFO.map((n) => ({ ...n, total: m.get(n.nivel) ?? 0 }));
  }, [jobs]);

  const areasVisibles = todasAreas ? porArea : porArea.slice(0, AREAS_PORTADA);
  const cifra = (total: number) => (jobs.length === 0 ? "Ver vacantes" : `${total.toLocaleString("es-DO")} ${total === 1 ? "vacante" : "vacantes"}`);

  const LIMITE = 10;
  const visibles = todas ? provincias : provincias.slice(0, LIMITE);

  return (
    <section className="cv-auto px-4 pb-16 pt-6 sm:px-6 sm:pb-20">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Capitulo n={3}>Explora</Capitulo>
            <h2 className="titulo-seccion mt-3">Empleos por {TITULO[vista]}</h2>
          </div>
          <div role="tablist" aria-label="Explorar por" className="grid grid-cols-3 rounded-full bg-secondary p-1 text-sm font-bold sm:w-[22rem]">
            {PESTANAS.map(([v, t]) => (
              <button key={v} type="button" role="tab" aria-selected={vista === v} onClick={() => setVista(v)} className={cn("rounded-full px-2 py-2 transition-colors", vista === v ? "bg-primary text-white shadow" : "text-muted-foreground")}>
                {t}
              </button>
            ))}
          </div>
        </div>

        {vista === "area" ? (
          <div className="-mx-4 mt-5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
            <div className="grid auto-cols-[12.25rem] grid-flow-col grid-rows-2 gap-2.5 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-3 sm:grid-rows-none lg:grid-cols-4">
              {areasVisibles.map(([area, total]) => {
                const Icono = iconosArea[area] ?? IconoGenerico;
                return (
                  <Link key={area} to="/empleos/$slug" params={{ slug: slug(area) }} className="group flex items-center gap-2.5 rounded-2xl border border-border bg-surface px-3 py-2.5 transition-colors hover:border-primary">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white"><Icono className="size-[1.1rem]" /></span>
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate text-[13px] font-bold sm:text-sm">{area}</span>
                      <span className="block text-xs text-muted-foreground">{cifra(total)}</span>
                    </span>
                  </Link>
                );
              })}
              {/* La casilla 12 completa la cuadrícula y lleva al mapa del empleo. */}
              <Link to="/explorar" className="group flex items-center gap-2.5 rounded-2xl border border-dashed border-primary/40 bg-primary/[0.04] px-3 py-2.5 transition-colors hover:border-primary hover:bg-primary/[0.08]">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-white"><MapaIcono className="size-[1.1rem]" aria-hidden="true" /></span>
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[13px] font-bold text-primary sm:text-sm">Mapa del empleo</span>
                  <span className="block text-xs text-muted-foreground">Todas las áreas y provincias →</span>
                </span>
              </Link>
            </div>
            {porArea.length > AREAS_PORTADA && (
              <button type="button" onClick={() => setTodasAreas((x) => !x)} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary">
                {todasAreas ? "Ver menos áreas" : `Ver las ${porArea.length} áreas`}
                <ChevronDown className={cn("size-4 transition-transform", todasAreas && "rotate-180")} aria-hidden="true" />
              </button>
            )}
          </div>
        ) : vista === "nivel" ? (
          <div className="mt-5">
            <p className="max-w-2xl text-sm text-muted-foreground">Del primer peldaño a la alta dirección. El nivel se deduce del nombre del puesto; si la empresa no lo dice claro, puede variar.</p>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {porNivel.map((n) => {
                const Icono = iconosNivel[n.nivel] ?? IconoGenerico;
                return (
                  <Link key={n.slug} to="/empleos/$slug" params={{ slug: n.slug }} title={n.ejemplos} className="group flex items-start gap-2.5 rounded-2xl border border-border bg-surface px-3 py-2.5 transition-colors hover:border-primary">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white"><Icono className="size-[1.1rem]" aria-hidden="true" /></span>
                    <span className="min-w-0 leading-tight">
                      <span className="block text-[13px] font-bold sm:text-sm">{n.seccion}</span>
                      <span className="block text-xs text-muted-foreground">{cifra(n.total)}</span>
                      <span className="mt-0.5 block text-[11px] text-muted-foreground/80">{n.frase}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <div className="flex flex-wrap gap-2">
              {visibles.map(([p, n]) => (
                <Link key={p} to="/empleos/$slug" params={{ slug: slugProvincia(p) }} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface py-1.5 pl-2.5 pr-3 text-[13px] font-semibold transition-colors hover:border-primary hover:text-primary sm:text-sm">
                  <MapPin className="size-3.5 text-primary" aria-hidden="true" /> {p}
                  <span className="rounded-full bg-secondary px-1.5 text-[11px] font-bold text-muted-foreground">{n}</span>
                </Link>
              ))}
            </div>
            {provincias.length > LIMITE && (
              <button type="button" onClick={() => setTodas((x) => !x)} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary">
                {todas ? "Ver menos" : `Ver las ${provincias.length} provincias`}
                <ChevronDown className={cn("size-4 transition-transform", todas && "rotate-180")} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
        {vista === "provincia" && <Link to="/explorar" className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">Ver el mapa completo del empleo en RD →</Link>}
        <div className="mt-10"><SectorPublicoBanda jobs={jobs} /></div>
      </div>
    </section>
  );
}
