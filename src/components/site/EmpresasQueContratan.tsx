import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { useAliadas } from "@/lib/aliadas";
import { contratandoAhora, detalle, type Casilla } from "@/lib/contratando-ahora";
import { directorioEmpresas } from "@/lib/directorio-empresas";
import { useVacantes } from "@/lib/vacantes";

/**
 * Prueba social para empresas: nombres reales de quienes tienen vacantes abiertas en Enlace este mes.
 * Cuáles salen y en qué orden se decide en lib/contratando-ahora (Neuro STEM Talent siempre primero).
 * Si los datos todavía no llegan, no se muestra nada (nunca cifras en cero).
 */
export function EmpresasQueContratan() {
  const { jobs } = useVacantes();
  const { esAliada } = useAliadas();
  const filas = useMemo(() => directorioEmpresas(jobs), [jobs]);
  const total = useMemo(() => filas.filter((f) => !f.recluta).length, [filas]);
  const lista = useMemo(() => contratandoAhora(filas, esAliada), [filas, esAliada]);
  if (total < 6) return null;

  return (
    <section aria-labelledby="t-contratan" className="border-b border-border px-4 py-10 sm:px-6 md:py-12">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Contratando ahora</p>
            <h2 id="t-contratan" className="mt-1 font-display text-2xl font-extrabold tracking-tight md:text-[1.75rem]">
              {total.toLocaleString("es-DO")} empresas e instituciones tienen vacantes abiertas este mes
            </h2>
          </div>
          <Link to="/empresas-contratando" className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-primary hover:underline">Verlas todas <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-2.5 md:grid-cols-4 lg:gap-3">
          {lista.map((c) => <Empresa key={c.slug} c={c} />)}
        </ul>
      </div>
    </section>
  );
}

function Empresa({ c }: { c: Casilla }) {
  const [cuantas, sigue] = detalle(c);
  return (
    <li className="min-w-0">
      <Link to="/empresa/$id" params={{ id: c.slug }} className="flex h-full items-center gap-2.5 rounded-2xl border border-border bg-surface p-2.5 shadow-[0_1px_2px_rgb(20_33_58/.05)] transition hover:border-[#1d6ff2]/50 hover:shadow-[var(--shadow-soft)] lg:gap-3 lg:p-3">
        <EmpresaAvatar nombre={c.completo} estado={c.tipo === "estado"} className="size-10 lg:size-12" />
        <span className="min-w-0 leading-tight">
          <span className="line-clamp-2 text-[13px] font-bold lg:text-sm">{c.nombre}</span>
          {/* Lo que sigue solo sale si cabe en una línea: en el celular bastan las vacantes. */}
          <span className="mt-0.5 block text-xs text-muted-foreground">{cuantas}<span className="max-sm:hidden md:max-lg:hidden">{sigue}</span></span>
        </span>
      </Link>
    </li>
  );
}
