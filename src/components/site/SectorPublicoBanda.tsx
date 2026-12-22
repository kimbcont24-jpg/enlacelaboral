import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BellRing, ExternalLink } from "lucide-react";

import { SimboloEstado } from "@/components/site/SelloEstado";
import { CONCURSA_URL, esSectorPublico } from "@/lib/colecciones";
import type { Vacante } from "@/lib/vacantes";

/** Banda del sector público en la portada: plazas del Estado y cómo aplicar por Concursa. */
export function SectorPublicoBanda({ jobs }: { jobs: Vacante[] }) {
  const { total, nuevas } = useMemo(() => {
    const semana = Date.now() - 7 * 864e5;
    const l = jobs.filter(esSectorPublico);
    return { total: l.length, nuevas: l.filter((j) => new Date(j.creado).getTime() >= semana).length };
  }, [jobs]);

  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0a2f5c] text-white shadow-lg">
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 size-64 rounded-full bg-[#1d6ff2]/30 blur-2xl" />
      <SimboloEstado className="pointer-events-none absolute -bottom-6 right-4 size-40 text-white/[0.06] sm:right-10" />
      <div className="relative flex flex-col gap-5 p-6 sm:p-7 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider ring-1 ring-white/20">
            <SimboloEstado className="size-3.5 text-[#ffd84d]" /> Sector público
          </span>
          <h3 className="mt-3 text-xl font-extrabold leading-tight sm:text-2xl">Empleos en el Estado dominicano</h3>
          <p className="mt-1.5 text-sm text-white/80 sm:text-base">Ministerios, ayuntamientos, hospitales y empresas públicas. Te explicamos cómo aplicar por Concursa, el portal oficial de concursos del MAP.</p>
          <p className="mt-3 text-sm font-semibold text-white/90">
            {total > 0 ? <><b className="text-2xl font-extrabold text-white">{total}</b> {total === 1 ? "vacante abierta" : "vacantes abiertas"}{nuevas > 0 && <span className="ml-2 rounded-full bg-white/15 px-2 py-0.5 ring-1 ring-white/25 text-xs font-bold">+{nuevas} esta semana</span>}</> : jobs.length === 0 ? "Revisamos las plazas del Estado todos los días." : "Ahora mismo no hay plazas abiertas: activa tu alerta y te escribimos el mismo día que salga una."}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Link to="/empleos/$slug" params={{ slug: "sector-publico" }} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 font-bold text-[#0a2f5c] shadow transition-transform hover:-translate-y-0.5">
            Ver empleos del Estado <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link to="/empleos/$slug" params={{ slug: "sector-publico" }} hash="alerta-estado" className="inline-flex h-11 items-center gap-2 rounded-xl bg-cta px-5 font-bold text-white shadow transition-transform hover:-translate-y-0.5">
            <BellRing className="estado-campana size-4" aria-hidden="true" /> Avísame de nuevas plazas
          </Link>
          <Link to="/empleos/$slug" params={{ slug: "sector-publico" }} hash="instituciones" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/30 transition-colors hover:bg-white/20">
            Todas las instituciones
          </Link>
          <a href={CONCURSA_URL} target="_blank" rel="noopener" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/30 transition-colors hover:bg-white/20">
            Ir a Concursa <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
