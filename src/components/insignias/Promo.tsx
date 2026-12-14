import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { MarcaEnlace, Medalla } from "@/components/insignias/Sello";
import { leerCV } from "@/lib/cv";
import { PRUEBAS, estaVigente, ordenarPorPuesto, useInsignias } from "@/lib/insignias";

/**
 * Tarjeta para invitar a ganar insignias desde Mi CV y Mi búsqueda.
 * Muestra la colección completa (las ganadas encendidas, las que faltan apagadas), una barra de avance
 * y la siguiente recomendada según el puesto que la persona busca: se ofrece un paso concreto, no un catálogo.
 */
export function PromoInsignias({ className = "" }: { className?: string }) {
  const { ganadas, pendientes } = useInsignias();
  const [puesto, setPuesto] = useState("");
  useEffect(() => { setPuesto(leerCV()?.puesto ?? ""); }, []);
  const vigentes = ganadas.filter((g) => estaVigente(g.fecha));
  const tiene = (id: string) => vigentes.find((g) => g.prueba === id);
  const siguiente = ordenarPorPuesto(puesto).find((p) => !tiene(p.id));
  const enCurso = pendientes[0];
  const total = PRUEBAS.length;
  const n = PRUEBAS.filter((p) => tiene(p.id)).length;
  const titulo = n === 0 ? "Demuestra lo que sabes hacer" : n === total ? "Colección completa. ¡Eres talento verificado!" : `Llevas ${n} de ${total} insignias`;
  const texto = enCurso
    ? "Tienes una prueba en curso: termínala y mira tu resultado."
    : siguiente
      ? `${n === 0 ? "Empieza por" : "Tu siguiente sello:"} «${siguiente.sello}» · ${siguiente.minutos} min, gratis.`
      : "Repite cualquiera para subir de plata a oro o renovarla.";
  return (
    <Link to="/insignias" search={!enCurso && siguiente ? { prueba: siguiente.id } : {}} className={`group relative block overflow-hidden rounded-[1.4rem] bg-[#06004b] p-5 text-white transition hover:-translate-y-0.5 ${className}`} style={{ fontFamily: "Manrope, Figtree, system-ui, sans-serif" }}>
      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 size-48 rounded-full opacity-50 blur-3xl" style={{ background: `radial-gradient(circle, ${siguiente?.color ?? "#5B39F9"}, transparent 70%)` }} />
      <span className="relative flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
        <span className="flex shrink-0 -space-x-2">
          {PRUEBAS.map((p) => { const g = tiene(p.id); return <Medalla key={p.id} prueba={p.id} nivel={g?.nivel} size={44} apagada={!g} />; })}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-xs font-bold text-[#f9c400]"><MarcaEnlace size={16} /> Verificadas por Enlace Laboral</span>
          <span className="mt-0.5 block text-[17px] font-extrabold leading-tight">{titulo}</span>
          <span className="block text-sm text-white/75">{texto}</span>
        </span>
        <ArrowRight className="absolute right-0 top-1 size-5 shrink-0 transition group-hover:translate-x-1 sm:static" />
      </span>
      <span className="relative mt-4 block h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={n} aria-label="Insignias ganadas">
        <span className="block h-full rounded-full bg-gradient-to-r from-[#f9c400] to-[#ff8a5b] transition-[width] duration-700" style={{ width: `${Math.max(6, (n / total) * 100)}%` }} />
      </span>
    </Link>
  );
}
