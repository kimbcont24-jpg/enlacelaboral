import { Briefcase, MapPin, Search } from "lucide-react";

import { areas, provincias } from "@/lib/data";

type Props = { puesto: string; provincia: string; onPuesto: (v: string) => void; onProvincia: (v: string) => void; onSubmit?: () => void; ctaLabel?: string; /** En el celular ocupa una sola línea: la ubicación va aparte, junto a los filtros. */ compacta?: boolean; /** Con `onArea`, la barra lleva también el área (tableta y computadora) y es más baja: puesto, área y lugar en una sola línea. */ area?: string; onArea?: (v: string) => void };

export function SearchBar({ puesto, provincia, onPuesto, onProvincia, onSubmit, ctaLabel = "Buscar empleo", compacta = false, area = "", onArea }: Props) {
  const baja = !!onArea;
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }} className={`buscador flex rounded-2xl border border-border bg-surface shadow-[var(--shadow-soft)] md:flex-row md:items-center md:gap-2 ${baja ? "md:p-1.5" : "md:p-2.5"} ${compacta ? "items-center gap-1 p-1.5" : "flex-col gap-2 p-2.5"}`}>
      <div className={`flex min-w-0 flex-1 items-center gap-3 px-3 ${baja ? "md:py-1.5" : "md:py-2.5"} ${compacta ? "py-1.5" : "py-2.5"}`}>
        <Search className="size-5 shrink-0 text-muted-foreground" />
        <input value={puesto} onChange={(e) => onPuesto(e.target.value)} placeholder={compacta ? "Puesto o empresa" : "Puesto, empresa o palabra clave"} aria-label="Puesto, empresa, área o palabra clave" className={`w-full min-w-0 bg-transparent text-base outline-none ${baja ? "" : "md:text-lg"}`} />
      </div>
      {onArea && (
        <>
          <div className="hidden h-8 w-px bg-border md:block" />
          <div className="hidden min-w-0 items-center gap-2 px-2 md:flex md:w-36 xl:w-44">
            <Briefcase className={`size-5 shrink-0 ${area ? "text-primary" : "text-muted-foreground"}`} aria-hidden="true" />
            <select value={area} onChange={(e) => onArea(e.target.value)} aria-label="Área" className={`w-full min-w-0 truncate bg-transparent py-1.5 text-base outline-none ${area ? "font-semibold text-primary" : ""}`}>
              <option value="">Área</option>
              {areas.map((a) => (<option key={a} value={a}>{a}</option>))}
            </select>
          </div>
        </>
      )}
      <div className="hidden h-8 w-px bg-border md:block" />
      <div className={`min-w-0 items-center px-3 md:flex ${baja ? "gap-2 py-1.5 md:w-44 xl:w-52" : "flex-1 gap-3 py-2.5"} ${compacta ? "hidden" : "flex"}`}>
        <MapPin className="size-5 shrink-0 text-muted-foreground" />
        <select value={provincia} onChange={(e) => onProvincia(e.target.value)} aria-label="Ubicación" className={`w-full min-w-0 truncate bg-transparent text-base outline-none ${baja ? "" : "md:text-lg"}`}>
          {provincias.map((p) => (<option key={p} value={p}>{p === provincias[0] ? "Todo el país" : p}</option>))}
        </select>
      </div>
      <button type="submit" className={`btn-aplicar shrink-0 rounded-xl md:text-base ${baja ? "md:px-6 md:py-2.5" : "md:px-8 md:py-3.5"} ${compacta ? "h-11 px-4 text-sm md:h-auto" : "px-8 py-3.5 text-base"}`}>{compacta ? <><span className="md:hidden">Buscar</span><span className="hidden md:inline">{ctaLabel}</span></> : ctaLabel}</button>
    </form>
  );
}
