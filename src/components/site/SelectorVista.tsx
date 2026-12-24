import { Link } from "@tanstack/react-router";
import { LayoutGrid, Layers, PanelLeft, Rows3, type LucideIcon } from "lucide-react";

import type { VistaListado } from "@/lib/vista-listado";

const OPCIONES: { id: VistaListado; nombre: string; I: LucideIcon }[] = [
  { id: "detalle", nombre: "Con detalle", I: PanelLeft },
  { id: "tarjetas", nombre: "Tarjetas", I: LayoutGrid },
  { id: "compacta", nombre: "Compacta", I: Rows3 },
];

function Grupo({ opciones, activa, onElegir, className }: { opciones: typeof OPCIONES; activa: VistaListado; onElegir: (v: VistaListado) => void; className: string }) {
  return (
    <div role="group" aria-label="Forma de ver las vacantes" className={`items-center gap-0.5 rounded-full border border-border bg-surface p-1 ${className}`}>
      {opciones.map(({ id, nombre, I }) => (
        <button key={id} type="button" onClick={() => onElegir(id)} aria-pressed={activa === id} title={nombre} className={`inline-flex h-10 w-9 min-[380px]:w-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-sm font-semibold transition-colors sm:h-9 sm:w-auto sm:px-3.5 lg:h-8 ${activa === id ? "bg-[#0a2f5c] text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
          <I className="size-4 shrink-0" aria-hidden="true" /> <span className="sr-only sm:not-sr-only">{nombre}</span>
        </button>
      ))}
      <Link to="/descubrir" title="Una vacante a la vez, deslizando" className="inline-flex h-10 w-9 min-[380px]:w-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:h-9 sm:w-auto sm:px-3.5 lg:h-8">
        <Layers className="size-4 shrink-0" aria-hidden="true" /> <span className="sr-only sm:not-sr-only">Deslizar</span>
      </Link>
    </div>
  );
}

/** Junto al total de vacantes. En el celular, solo los íconos: dos vistas (el detalle al lado no cabe) y el modo de deslizar. */
export function SelectorVista({ vista, onElegir }: { vista: VistaListado; onElegir: (v: VistaListado) => void }) {
  return (
    <>
      <Grupo opciones={OPCIONES.slice(1)} activa={vista === "compacta" ? "compacta" : "tarjetas"} onElegir={onElegir} className="flex lg:hidden" />
      <Grupo opciones={OPCIONES} activa={vista} onElegir={onElegir} className="hidden lg:flex" />
    </>
  );
}
