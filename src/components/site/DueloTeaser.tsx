import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { DueloNombre } from "@/components/site/DueloNombre";
import { cargarPool, type Par } from "@/lib/duelo";

/** Portada: invitación al Duelo de empresas con un duelo real de ejemplo (cambia en cada visita). */
export function DueloTeaser({ className = "" }: { className?: string }) {
  const [par, setPar] = useState<Par | null>(null);
  useEffect(() => {
    void cargarPool().then((p) => {
      if (p.length < 2) return;
      const a = p[Math.floor(Math.random() * p.length)]!;
      const mismos = p.filter((e) => e.id !== a.id && e.sector === a.sector);
      const lista = mismos.length ? mismos : p.filter((e) => e.id !== a.id);
      setPar([a, lista[Math.floor(Math.random() * lista.length)]!]);
    });
  }, []);
  if (!par) return null;
  return (
    <section aria-label="Duelo de empresas" className={`px-4 sm:px-6 ${className}`}>
      <Link to="/duelo" className="group mx-auto block max-w-4xl overflow-hidden rounded-[1.75rem] text-white shadow-[0_24px_50px_-28px_rgba(6,26,54,.9)]">
        <span className="due-arena due-mini block">
          {par.map((e, i) => (
            <span key={e.id} className={`due-lado ${i ? "due-b" : "due-a"}`}>
              <span className="due-cont"><span><DueloNombre nombre={e.nombre} /><span className="due-sector">{e.sector}</span></span></span>
            </span>
          ))}
          <span aria-hidden="true" className="due-vs font-display">VS</span>
        </span>
        <span className="relative -mt-px flex flex-wrap items-center justify-between gap-x-6 gap-y-4 bg-[#061a36] p-5 sm:p-6">
          <span>
            <span className="block font-display text-xl font-extrabold leading-tight tracking-tight sm:text-2xl">¿Dónde prefieres trabajar?</span>
            <span className="mt-1 block text-[15px] text-white/85">Duelo de empresas: 10 rondas en un minuto y sale tu top 3.</span>
          </span>
          <span className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-6 text-[15px] font-bold text-[#061a36] transition-colors group-hover:bg-[#ffd84d] max-sm:w-full">Jugar <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
        </span>
      </Link>
    </section>
  );
}
