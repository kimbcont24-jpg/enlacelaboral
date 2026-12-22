import type { ComponentType } from "react";
import { Accessibility, BarChart3, Bell, BellRing, Building2, CalendarCheck, ChevronRight, ExternalLink, LogOut, MessageSquareText, Star, UserSearch, UsersRound } from "lucide-react";

import { hoja, Titulo } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { abrirAccesibilidad } from "@/lib/accesibilidad";

type Fila = { t: string; d?: string; I: ComponentType<{ className?: string }>; f?: () => void; href?: string };

/** Celular: lo que no cabe en la barra de abajo. */
export function Mas({ onSalir }: { onSalir: () => void }) {
  const p = usePanel();
  const activos = p.avisos === "activo";
  const grupos: Fila[][] = [
    [
      { t: "Buscar talento", d: "Personas que quieren que las encuentres", I: UserSearch, f: () => p.ir("talento") },
      { t: "Jornadas de empleo", d: "Entrevista a mucha gente en un día", I: CalendarCheck, f: () => p.ir("jornadas") },
    ],
    [
      { t: "Mi empresa", d: "Logo, datos y tu página", I: Building2, f: () => p.ir("empresa") },
      { t: "Equipo", I: UsersRound, f: () => p.ir("equipo") },
      { t: "Mensajes a candidatos", I: MessageSquareText, f: () => p.ir("mensajes") },
      { t: "Opiniones", I: Star, f: () => p.ir("opiniones") },
      { t: "Informe para gerencia", I: BarChart3, f: () => p.ir("informe") },
    ],
    [
      ...(p.avisos === "no_soporta" ? [] : [{ t: activos ? "Avisos activos en este celular" : "Avisarme cuando alguien aplique", I: activos ? BellRing : Bell, f: () => void p.pedirAvisos() }]),
      { t: "Accesibilidad", d: "Letra más grande y contraste", I: Accessibility, f: abrirAccesibilidad },
      { t: "Ver mi página", d: "Como la ven los candidatos", I: ExternalLink, href: p.demo ? "/empresas-claras" : `/empresa/${p.empresa.perfil_slug ?? p.empresa.id}` },
      { t: p.demo ? "Salir de la demo" : "Salir", I: LogOut, f: onSalir },
    ],
  ];
  const clase = "flex min-h-16 w-full items-center gap-4 px-4 py-2.5 text-left";
  return (
    <>
      <Titulo titulo="Más" />
      <div className="space-y-4">
        {grupos.map((g, i) => (
          <ul key={i} className={`${hoja} divide-y divide-border`}>
            {g.map(({ t, d, I, f, href }) => {
              const dentro = <><I className="size-6 shrink-0 text-[#1d6ff2]" /><span className="min-w-0 flex-1"><span className="block text-base font-bold">{t}</span>{d && <span className="block text-sm text-muted-foreground">{d}</span>}</span><ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" /></>;
              return <li key={t}>{href ? <a href={href} target="_blank" rel="noopener noreferrer" className={clase}>{dentro}</a> : <button type="button" onClick={f} className={clase}>{dentro}</button>}</li>;
            })}
          </ul>
        ))}
      </div>
    </>
  );
}
