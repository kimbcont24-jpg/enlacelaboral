import { useState } from "react";
import { Home, MapPinned, Navigation } from "lucide-react";

import { cercania, PROVINCIAS_VIVIR, useMiProvincia } from "@/lib/cercania";
import { cn } from "@/lib/utils";
import type { Vacante } from "@/lib/vacantes";

const nombre = (p: string) => p.replace(/\s*\(.*?\)\s*/g, "");

/** En la ficha (fondo azul): «¿Te queda cerca?» → la persona elige su provincia una vez y queda para todas las vacantes. */
export function CercaDeTi({ job }: { job: Pick<Vacante, "provincia" | "modalidad"> }) {
  const [mia, guardar] = useMiProvincia();
  const [abierto, setAbierto] = useState(false);
  const c = cercania(job, mia);
  // «Toda RD» no dice dónde es: no hay nada que comparar.
  if (job.provincia === "Toda República Dominicana" && job.modalidad !== "Remoto") return null;

  if (abierto) {
    return (
      <label className="vidrio inline-flex items-center gap-2 rounded-full py-1 pl-3.5 pr-1 text-sm font-semibold text-white">
        <Home className="size-4 text-[#8ec1ff]" aria-hidden="true" /> Vivo en
        <select autoFocus value={mia} onChange={(e) => { guardar(e.target.value); setAbierto(false); }} onBlur={() => setAbierto(false)}
          className="max-w-[11rem] rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-[#0a2f5c]">
          <option value="">Elige tu provincia</option>
          {PROVINCIAS_VIVIR.map((p) => <option key={p} value={p}>{nombre(p)}</option>)}
        </select>
      </label>
    );
  }

  if (!c) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="vidrio inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold text-white hover:bg-white/20">
        <MapPinned className="size-4 text-[#8ec1ff]" aria-hidden="true" /> ¿Te queda cerca?
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white py-1 pl-3 pr-1 text-sm font-bold" style={{ color: c.color }} title="Calculado con el centro de cada provincia. Es una guía, no la ruta exacta.">
      <Navigation className="size-3.5" aria-hidden="true" /> {c.texto}
      <button type="button" onClick={() => setAbierto(true)} className="ml-1 rounded-full px-2 py-1 text-xs font-semibold text-muted-foreground hover:bg-secondary" aria-label={`Cambiar mi provincia (ahora: ${nombre(mia)})`}>Cambiar</button>
    </span>
  );
}

/** Chip pequeño para las tarjetas del listado: solo aparece si la persona ya dijo dónde vive. */
export function ChipCercania({ job, className }: { job: Pick<Vacante, "provincia" | "modalidad">; className?: string }) {
  const [mia] = useMiProvincia();
  const c = cercania(job, mia);
  if (!c || c.nivel === "media" || c.nivel === "casa") return null;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold", className)} style={{ color: c.color, background: `color-mix(in srgb, ${c.color} 10%, transparent)` }}>
      <Navigation className="size-3" aria-hidden="true" /> {c.nivel === "lejos" ? "Lejos de ti" : c.texto}
    </span>
  );
}
