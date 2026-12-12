import { ArrowRight, Sparkles, Users } from "lucide-react";
import { useEffect, useState } from "react";

import { leerTokenBanco, misOportunidades } from "@/lib/banco";

/**
 * Banco de Talento en el resto del sitio.
 * - Si en este equipo nadie se ha inscrito: invitación a entrar.
 * - Si ya está inscrito y una empresa pidió su perfil: aviso destacado para responder.
 * - Si está inscrito sin nada pendiente: no estorba.
 */
export function InvitaBanco({ origen, className = "", grande = false }: { origen: string; className?: string; grande?: boolean }) {
  const [token, setToken] = useState<string | null>(null);
  const [pendientes, setPendientes] = useState(0);
  useEffect(() => {
    const t = leerTokenBanco();
    setToken(t);
    if (t) void misOportunidades(t).then((o) => setPendientes(o.filter((x) => x.estado === "pendiente").length));
  }, []);
  if (token === null) return null;

  if (token) {
    if (!pendientes) return null;
    return (
      <div className={grande ? `px-4 sm:px-6 ${className}` : className}>
        <a href={`/banco-de-talento?t=${token}`} className="mx-auto flex max-w-[75rem] items-center gap-3 rounded-2xl border-2 border-[#1d6ff2] bg-surface p-4 text-left">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#1d6ff2] text-white"><Sparkles className="size-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">{pendientes === 1 ? "Una empresa pidió tu perfil" : `${pendientes} empresas pidieron tu perfil`}</span>
            <span className="block text-sm text-muted-foreground">Mira la oportunidad y dinos sí o no con un toque.</span>
          </span>
          <ArrowRight className="size-5 shrink-0 text-[#1557c4]" />
        </a>
      </div>
    );
  }

  const href = `/banco-de-talento?o=${origen}`;
  if (grande) {
    return (
      <section className={`px-4 sm:px-6 ${className}`}>
        <a href={href} className="hero-dark group relative mx-auto flex max-w-[75rem] flex-col gap-4 overflow-hidden rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#ffd84d] text-[#071A33]"><Users className="size-7" /></span>
          <div className="relative min-w-0 flex-1">
            <p className="text-sm font-bold text-[#ffd84d]">Banco de Talento · Gratis · 1 minuto</p>
            <p className="font-display text-2xl font-extrabold leading-tight">Que las empresas te busquen a ti</p>
            <p className="mt-1 text-white/85">Las empresas verificadas piden los perfiles que encajan con sus vacantes. Tú decides a cuál dices que sí. Tu teléfono y tu correo no se muestran.</p>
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
        <span className="block font-extrabold">¿Quieres que otras empresas te busquen?</span>
        <span className="block text-sm text-muted-foreground">Entra gratis al Banco de Talento en 1 minuto. Las empresas te piden y tú decides.</span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-[#1557c4]" />
    </a>
  );
}
