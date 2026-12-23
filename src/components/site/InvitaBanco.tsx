import { ArrowRight, Lock, Sparkles, Target, Users } from "lucide-react";
import { useEffect, useState } from "react";

import { leerTokenBanco, misOportunidades } from "@/lib/banco";
import { useVacantesSi } from "@/lib/vacantes";

/** Ganchos que rotan en el listado (21 dic 2026). {a} = área, {n} = vacantes de hoy en esa área. */
const GANCHOS_AREA = [
  "¿Cansado de mandar CV a ciegas? Deja que las empresas de {a} te busquen a ti.",
  "No tienes que aplicar a todas: que las empresas de {a} te encuentren a ti.",
  "Tu perfil, visible para empresas verificadas de {a}. Tu teléfono, no.",
];
const GANCHOS = [
  "¿Cansado de mandar CV a ciegas? Deja que las empresas te busquen a ti.",
  "No tienes que aplicar a todas: que las empresas te encuentren a ti.",
  "Tu perfil, visible para empresas verificadas. Tu teléfono, no.",
];

/**
 * Banco de Talento en el resto del sitio.
 * - Si en este equipo nadie se ha inscrito: invitación a entrar.
 * - Si ya está inscrito y una empresa pidió su perfil: aviso destacado para responder.
 * - Si está inscrito sin nada pendiente: no estorba.
 */
export function InvitaBanco({ origen, className = "", grande = false, area = "", variante = "lista", turno = 0 }: { origen: string; className?: string; grande?: boolean; area?: string; variante?: "lista" | "ficha" | "simple" | "grupo"; turno?: number }) {
  // El conteo solo sale en la tarjeta del listado, donde la lista ya está. En las demás (la banda del pie de página, por ejemplo)
  // no se pide: hacía bajar la lista completa, unos 375 KB, en casi todas las páginas del sitio (22 dic 2026).
  const { jobs } = useVacantesSi(!grande && variante === "lista");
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

  const conArea = !!area && area !== "Otros";
  const n = conArea ? jobs.filter((j) => j.area === area).length : jobs.length;

  if (variante === "ficha") {
    return (
      <a href={`${href}-ficha`} className={`group flex items-center gap-3 rounded-2xl border border-[#1d6ff2]/25 bg-surface p-4 text-left transition hover:border-[#1d6ff2] ${className}`}>
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#ffd84d] text-[#071A33]"><Target className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-extrabold">¿Esta no es para ti? Deja que te busquen{conArea ? ` para ${area}` : ""}.</span>
          <span className="block text-sm text-muted-foreground">Banco de Talento: gratis, en 1 minuto. Te avisamos cuando una empresa verificada pida tu perfil y tú decides.</span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-[#1557c4] transition group-hover:translate-x-1" />
      </a>
    );
  }

  // Páginas de grupo (/empleos/…): clara y corta, con el área ya marcada en el formulario (23 dic 2026).
  if (variante === "grupo") {
    return (
      <a href={`${href}${conArea ? `&a=${encodeURIComponent(area)}` : ""}`} className={`group flex items-center gap-3 rounded-2xl border border-[#1d6ff2]/25 bg-surface p-4 text-left transition hover:border-[#1d6ff2] ${className}`}>
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#ffd84d] text-[#071A33]"><Users className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-extrabold leading-snug">{conArea ? `Que las empresas que buscan gente de ${area} te encuentren a ti` : "Que las empresas te encuentren a ti"}</span>
          <span className="mt-0.5 block text-sm text-muted-foreground">Entra gratis al Banco de Talento en 1 minuto. No se muestra tu teléfono y tú decides a cuál le dices que sí.</span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-[#1557c4] transition group-hover:translate-x-1" />
      </a>
    );
  }

  if (variante === "simple") {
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

  // Listado: tarjeta oscura (no parece una vacante), mensaje según el área y número en vivo.
  const lista = conArea ? GANCHOS_AREA : GANCHOS;
  const gancho = lista[(turno + new Date().getDate()) % lista.length].replace("{a}", area).replace("{n}", n.toLocaleString("es-DO"));
  return (
    <a href={`${href}${conArea ? `&a=${encodeURIComponent(area)}` : ""}`} className={`group relative grid gap-4 overflow-hidden rounded-3xl bg-[#0a2f5c] p-5 text-left text-white ${className}`}>
      <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full bg-[#1d6ff2]/40 blur-2xl" />
      <span className="relative min-w-0">
        <span className="flex items-center gap-2 text-xs font-bold text-[#b9d6ff]">
          {n > 0 && <span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#5dcaa5] opacity-75 motion-reduce:hidden" /><span className="relative inline-flex size-2.5 rounded-full bg-[#5dcaa5]" /></span>}
          {n > 0 ? `Hoy ${n.toLocaleString("es-DO")} vacantes${conArea ? ` de ${area}` : ""}` : "Banco de Talento"} · Gratis · 1 minuto
        </span>
        <span className="mt-2 block font-display text-lg font-extrabold leading-snug">{gancho}</span>
        <span className="mt-2 inline-flex items-center gap-1.5 text-xs text-white/70"><Lock className="size-3.5" /> Las empresas ven tu experiencia, no tu teléfono. Tú dices sí o no.</span>
      </span>
      <span className="relative inline-flex h-12 items-center justify-center gap-2 justify-self-start rounded-xl bg-[#ffd84d] px-5 font-bold text-[#071A33] transition group-hover:gap-3">Que me busquen <ArrowRight className="size-5" /></span>
    </a>
  );
}
