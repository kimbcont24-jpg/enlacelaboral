import { ArrowRight, Users } from "lucide-react";
import { useEffect, useState } from "react";

import { leerTokenBanco } from "@/lib/banco";

/** Invitación corta al Banco de Talento. No sale si en este equipo ya se inscribió. */
export function InvitaBanco({ origen, className = "", grande = false }: { origen: string; className?: string; grande?: boolean }) {
  const [ya, setYa] = useState(true);
  useEffect(() => setYa(!!leerTokenBanco()), []);
  if (ya) return null;
  const href = `/banco-de-talento?o=${origen}`;

  if (grande) {
    return (
      <section className={`px-4 sm:px-6 ${className}`}>
        <a href={href} className="hero-dark group relative mx-auto flex max-w-[75rem] flex-col gap-4 overflow-hidden rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#ffd84d] text-[#071A33]"><Users className="size-7" /></span>
          <div className="relative min-w-0 flex-1">
            <p className="text-sm font-bold text-[#ffd84d]">Gratis · 1 minuto · Tú decides</p>
            <p className="font-display text-2xl font-extrabold leading-tight">Deja que las empresas te encuentren</p>
            <p className="mt-1 text-white/85">Entra al Banco de Talento y te recomendamos a empresas verificadas. Tu teléfono y tu correo no se muestran.</p>
          </div>
          <span className="relative inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 font-bold text-[#071A33] transition group-hover:gap-3">Quiero entrar <ArrowRight className="size-5" /></span>
        </a>
      </section>
    );
  }

  return (
    <a href={href} className={`flex items-center gap-3 rounded-2xl border border-[#1d6ff2]/25 bg-surface p-4 text-left hover:border-[#1d6ff2] ${className}`}>
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#1d6ff2]/10 text-[#1557c4]"><Users className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-extrabold">¿Quieres que otras empresas te encuentren?</span>
        <span className="block text-sm text-muted-foreground">Entra gratis al Banco de Talento en 1 minuto. Te recomendamos y tú decides.</span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-[#1557c4]" />
    </a>
  );
}
