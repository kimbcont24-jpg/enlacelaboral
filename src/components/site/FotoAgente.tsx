import { Bot } from "lucide-react";

import type { Agente } from "@/lib/agentes";

/**
 * Retrato de un agente virtual (13 dic 2026). Con foto si la tiene; si no, su inicial con sus colores.
 * Siempre lleva el robotito: es un agente virtual, no una persona.
 */
export function FotoAgente({ ag, px = 48, activo, sinInsignia, className = "" }: { ag: Agente; px?: number; activo?: boolean; sinInsignia?: boolean; className?: string }) {
  const insignia = Math.max(16, Math.round(px * 0.36));
  return (
    <span className={`relative inline-grid shrink-0 place-items-center rounded-full ${className}`} style={{ width: px, height: px, boxShadow: `0 0 0 ${px >= 56 ? 3 : 2}px ${ag.de}, 0 10px 24px -10px ${ag.de}` }} title={`${ag.nombre} · ${ag.rol} virtual`}>
      {activo && <span className="absolute inset-0 animate-ping rounded-full opacity-25" style={{ background: ag.de }} aria-hidden="true" />}
      {ag.foto ? (
        <img src={ag.foto} alt={`${ag.nombre}, ${ag.rol.toLowerCase()} virtual de Enlace Laboral`} width={px} height={px} loading="lazy" decoding="async" className="relative size-full rounded-full object-cover" />
      ) : (
        <span className="relative grid size-full place-items-center rounded-full font-extrabold text-white" style={{ background: `radial-gradient(circle at 30% 25%, ${ag.acento}, ${ag.de} 45%, ${ag.a})`, fontSize: px * 0.42 }}>{ag.nombre[0]}</span>
      )}
      {!sinInsignia && px >= 36 && (
        <span className="absolute -bottom-0.5 -right-0.5 grid place-items-center rounded-full bg-[#050f22] ring-2 ring-white dark:ring-[#050f22]" style={{ width: insignia, height: insignia }} aria-hidden="true">
          <Bot style={{ width: insignia * 0.62, height: insignia * 0.62, color: ag.acento }} />
        </span>
      )}
    </span>
  );
}
