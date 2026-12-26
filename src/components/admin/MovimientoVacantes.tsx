/** Vistas y aplicaciones de cada vacante en Vacantes → Publicadas → Todas (25 dic 2026). Datos: lib/movimiento-vacantes. */
import { useEffect, useRef, useState } from "react";
import { Eye, Loader2, Search } from "lucide-react";

import { VISTAS_PARA_JUZGAR, type FiltroMovimiento, type GrupoVacante, type MovVacante, type Movimientos, type OrdenVacante } from "@/lib/movimiento-vacantes";
import { cn } from "@/lib/utils";

const fmt = (n: number) => n.toLocaleString("es-DO");
const GRUPOS: { k: GrupoVacante; t: string }[] = [
  { k: "visibles", t: "Activas" }, { k: "vencidas", t: "Pasaron de 30 días" }, { k: "revision", t: "Por aprobar" }, { k: "pausada", t: "Pausadas" }, { k: "cerrada", t: "Cerradas" }, { k: "todas", t: "Todas" },
];
const ORDENES: { k: OrdenVacante; t: string }[] = [
  { k: "recientes", t: "Más recientes" }, { k: "mas", t: "Más vistas" }, { k: "semana", t: "Más vistas esta semana" }, { k: "apps", t: "Más aplicaciones" }, { k: "frias", t: "Muchas vistas, 0 aplicaciones" }, { k: "menos", t: "Menos vistas" },
];

export function FiltrosMovimiento({ filtro, grupos, onCambio }: { filtro: FiltroMovimiento; grupos?: Record<string, number>; onCambio: (f: Partial<FiltroMovimiento>) => void }) {
  const [texto, setTexto] = useState(filtro.q);
  const avisar = useRef(onCambio);
  avisar.current = onCambio;
  // Espera a que termine de escribir para no preguntar en cada letra.
  useEffect(() => {
    if (texto.trim() === filtro.q) return;
    const t = setTimeout(() => avisar.current({ q: texto.trim() }), 350);
    return () => clearTimeout(t);
  }, [texto, filtro.q]);
  const total = grupos ? Object.values(grupos).reduce((a, n) => a + n, 0) : undefined;
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar por puesto, empresa o provincia" aria-label="Buscar vacantes" className="h-11 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-primary" />
        </label>
        <select value={filtro.orden} onChange={(e) => onCambio({ orden: e.target.value as OrdenVacante })} aria-label="Ordenar vacantes" className="h-11 rounded-xl border border-input bg-background px-3 text-sm font-semibold outline-none focus:border-primary sm:w-60">
          {ORDENES.map((o) => <option key={o.k} value={o.k}>{o.t}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Estado de la vacante">
        {GRUPOS.map((g) => {
          const n = g.k === "todas" ? total : grupos ? grupos[g.k] ?? 0 : undefined;
          return <button key={g.k} type="button" aria-pressed={filtro.grupo === g.k} onClick={() => onCambio({ grupo: g.k })} className={cn("h-10 rounded-full border px-3.5 text-sm font-semibold", filtro.grupo === g.k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:border-primary")}>{g.t}{n !== undefined && <span className="ml-1.5 tabular-nums opacity-75">{fmt(n)}</span>}</button>;
        })}
      </div>
    </div>
  );
}

export function ResumenMovimiento({ mov, orden, cargando }: { mov: Movimientos | null; orden: OrdenVacante; cargando: boolean }) {
  if (!mov) return <span />;
  return (
    <div className="min-w-0 flex-1 basis-72 text-sm" aria-live="polite">
      <p className="tabular-nums"><b>{fmt(mov.total)}</b> {mov.total === 1 ? "vacante" : "vacantes"} · <b>{fmt(mov.vistas)}</b> vistas, {fmt(mov.semana)} en los últimos 7 días · <b>{fmt(mov.apps)}</b> {mov.apps === 1 ? "aplicación" : "aplicaciones"} en Enlace{mov.sin_vistas > 0 && <> · {fmt(mov.sin_vistas)} sin vistas</>}{cargando && <Loader2 className="ml-2 inline size-4 animate-spin text-primary" aria-label="Actualizando" />}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{orden === "frias" ? `Con ${VISTAS_PARA_JUZGAR} vistas o más y ninguna aplicación en Enlace. En las de correo, alguien pudo escribirle directo a la empresa. No salen las que se aplican por WhatsApp o en otro sitio.` : "Las vistas se cuentan desde el 28 de noviembre de 2026."}</p>
    </div>
  );
}

export function Movimiento({ m }: { m: MovVacante }) {
  const fria = m.via !== "fuera" && m.a === 0 && m.v >= VISTAS_PARA_JUZGAR;
  const pct = m.v > 0 && m.a > 0 && m.a <= m.v ? (m.a / m.v) * 100 : null;
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm tabular-nums">
      <span className="inline-flex items-center gap-1.5"><Eye className="size-4 text-primary" aria-hidden="true" /><b>{fmt(m.v)}</b> {m.v === 1 ? "vista" : "vistas"}{m.s > 0 && m.s < m.v && <span className="text-muted-foreground">({fmt(m.s)} en 7 días)</span>}</span>
      {m.via === "fuera" && m.a === 0
        ? <span className="text-muted-foreground" title="Se aplica por WhatsApp, en otro sitio o con instrucciones: Enlace no puede saber cuántos aplicaron.">Se aplica fuera de Enlace</span>
        : <span title={m.via === "correo" ? "Solo las enviadas desde Enlace. Quien le escribió directo al correo de la empresa no se cuenta." : undefined}><b>{fmt(m.a)}</b> {m.a === 1 ? "aplicación" : "aplicaciones"}{m.via === "correo" && " en Enlace"}{pct !== null && <span className="text-muted-foreground"> ({pct.toLocaleString("es-DO", { maximumFractionDigits: 1 })} % de las vistas)</span>}</span>}
      {fria && <span className="rounded-full bg-[#fff4d6] px-2.5 py-0.5 text-xs font-bold text-[#7a5300]">Muchas vistas y nadie ha aplicado en Enlace</span>}
    </div>
  );
}
