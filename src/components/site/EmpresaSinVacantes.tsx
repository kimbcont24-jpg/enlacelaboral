import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";

import { JobCardFina } from "@/components/site/JobCard";
import type { HistoriaEmpresa } from "@/lib/empresas-historicas";
import type { Vacante } from "@/lib/vacantes";

const fecha = (f: string) => new Date(`${f}T12:00:00Z`).toLocaleDateString("es-DO", { day: "numeric", month: "long", timeZone: "UTC" });

/** Página de empleos de una empresa que hoy no tiene vacantes: lo dice claro y ofrece qué hacer. */
export function EmpresaSinVacantes({ nombre, slug, historia, parecidas, portal }: { nombre: string; slug: string; historia: HistoriaEmpresa | null; parecidas: Vacante[]; portal: string | null }) {
  return (
    <>
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-lg font-extrabold">{nombre} no tiene vacantes abiertas en Enlace ahora mismo</h2>
        <p className="mt-2 text-muted-foreground">Esta página sigue aquí: cuando salga una nueva, la verás en este mismo lugar.</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <a href="#alerta" className="btn-aplicar inline-flex h-11 items-center rounded-xl px-5">Recibir empleos parecidos</a>
          <Link to="/empresa/$id" params={{ id: slug }} className="inline-flex h-11 items-center rounded-xl border border-border px-5 font-bold hover:border-primary">Seguir a la empresa</Link>
          {portal && <a href={portal} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-5 font-bold hover:border-primary">Su portal de empleo <ExternalLink className="size-4" aria-hidden="true" /></a>}
        </div>
      </div>

      {historia && historia.puestos.length > 0 && (
        <section className="mt-8" aria-label={`Puestos anteriores de ${nombre}`}>
          <h2 className="text-xl font-extrabold tracking-tight">Puestos que ha tenido antes</h2>
          <p className="mt-1 text-sm text-muted-foreground">Ya están cerrados. Te dan una idea de los perfiles que esta empresa suele buscar.</p>
          <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-surface">
            {historia.puestos.map((p) => (
              <li key={p.titulo} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-5 py-3">
                <span className="font-semibold">{p.titulo}</span>
                <span className="text-sm text-muted-foreground">{[p.provincia?.replace(/\s*\(.*?\)/, ""), fecha(p.fecha)].filter(Boolean).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {parecidas.length > 0 && (
        <section className="mt-8" aria-label="Empleos parecidos">
          <h2 className="text-xl font-extrabold tracking-tight">Empleos parecidos abiertos hoy</h2>
          <p className="mt-1 text-sm text-muted-foreground">De otras empresas, en las mismas áreas.</p>
          <div className="mt-4 space-y-2.5">{parecidas.map((j) => <JobCardFina key={j.id} job={j} />)}</div>
        </section>
      )}
    </>
  );
}
