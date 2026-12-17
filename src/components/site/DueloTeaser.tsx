import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Zap } from "lucide-react";

import { cargarPool, colorSector, siglas, type EmpresaDuelo } from "@/lib/duelo";

/** Portada: invitación al Duelo de empresas con un duelo real de ejemplo (cambia en cada visita). */
export function DueloTeaser({ className = "" }: { className?: string }) {
  const [par, setPar] = useState<[EmpresaDuelo, EmpresaDuelo] | null>(null);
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
  const Mono = ({ e }: { e: EmpresaDuelo }) => (
    <span className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
      <span aria-hidden="true" className="grid size-16 place-items-center rounded-2xl font-display text-2xl font-black text-white shadow-lg sm:size-20 sm:text-3xl" style={{ background: `linear-gradient(145deg, ${colorSector(e.sector)}, #061a36 140%)` }}>{siglas(e.nombre)}</span>
      <span className="line-clamp-2 text-sm font-extrabold leading-tight sm:text-base">{e.nombre}</span>
    </span>
  );
  return (
    <section aria-label="Duelo de empresas" className={`px-4 sm:px-6 ${className}`}>
      <Link to="/duelo" className="group relative mx-auto block max-w-3xl overflow-hidden rounded-[1.75rem] bg-[#061a36] p-6 text-white shadow-[0_24px_50px_-28px_rgba(6,26,54,.9)] transition hover:-translate-y-0.5 sm:p-8">
        <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-[#1d6ff2]/40 blur-2xl" />
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#0a2f5c]"><Zap className="size-3.5" aria-hidden="true" /> Duelo de empresas</span>
        <p className="relative mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">¿Dónde prefieres trabajar?</p>
        <div className="relative mt-5 flex items-center gap-3 sm:gap-6">
          <Mono e={par[0]} />
          <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-[#ffd84d] font-display text-lg font-black italic text-[#0a2f5c] shadow-[0_0_30px_rgba(255,216,77,.5)]">VS</span>
          <Mono e={par[1]} />
        </div>
        <span className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#0a2f5c] transition group-hover:bg-[#ffd84d]">Jugar 10 duelos · 1 minuto <ArrowRight className="size-4" aria-hidden="true" /></span>
      </Link>
    </section>
  );
}
