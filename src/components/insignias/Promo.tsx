import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Medalla } from "@/components/insignias/Sello";
import { leerCV } from "@/lib/cv";
import { SITUACIONES, estaVigente, ordenarPorPuesto, useInsignias } from "@/lib/insignias";

/**
 * Tarjeta para invitar a ganar insignias desde Mi CV y Mi búsqueda. Muestra las que tiene (o las tres que más le
 * sirven, apagadas) y ofrece un solo paso: la siguiente prueba según el puesto que busca.
 */
export function PromoInsignias({ className = "" }: { className?: string }) {
  const { ganadas, pendientes } = useInsignias();
  const [puesto, setPuesto] = useState("");
  useEffect(() => { setPuesto(leerCV()?.puesto ?? ""); }, []);
  const vigentes = ganadas.filter((g) => estaVigente(g.fecha));
  const orden = ordenarPorPuesto(puesto);
  const faltan = orden.filter((p) => !vigentes.some((g) => g.prueba === p.id));
  const siguiente = faltan[0];
  const enCurso = pendientes[0];
  const n = vigentes.length;
  return (
    <Link to="/insignias" search={!enCurso && siguiente ? { prueba: siguiente.id } : {}} className={`group flex flex-col gap-4 rounded-[1.4rem] bg-[#06004b] p-5 text-white transition hover:bg-[#120a63] sm:flex-row sm:items-center ${className}`}>
      <span className="flex shrink-0 -space-x-3">
        {vigentes.slice(0, 4).map((g) => <Medalla key={g.ref} prueba={g.prueba} nivel={g.nivel} size={64} oscuro />)}
        {faltan.slice(0, Math.max(1, 3 - n)).map((p) => <Medalla key={p.id} prueba={p.id} size={64} marcas={0} oscuro />)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-extrabold leading-tight">{n === 0 ? "Demuestra lo que sabes hacer" : n === 1 ? "Ya tienes una insignia en tu CV" : `Ya tienes ${n} insignias en tu CV`}</span>
        <span className="mt-1 block text-[15px] leading-snug text-white/80">
          {enCurso ? "Tienes una prueba a medias. El reloj sigue corriendo."
            : siguiente ? `${n === 0 ? "Empieza por" : "Te puede servir la de"} ${siguiente.nombre}: ${SITUACIONES} situaciones de trabajo, unos ${siguiente.minutos} minutos y es gratis.`
            : "Las tienes todas. Puedes repetir una para subir de nivel."}
        </span>
      </span>
      <span className="shrink-0 self-start rounded-full bg-[#f9c400] px-5 py-2.5 text-[15px] font-extrabold text-[#06004b] transition group-hover:bg-[#ffd84a] sm:self-center">{enCurso ? "Continuar" : "Ver la prueba"}</span>
    </Link>
  );
}
