import { useState } from "react";

export type Punto = { k: string; t: string; vistas: number; apl: number };

/**
 * Vistas y aplicaciones en el tiempo: dos franjas con los mismos días, cada una con su propia escala (nunca dos ejes en una).
 * Si aplican pocas personas al día, cada una es un punto; si son muchas, barras.
 */
export function Franja({ puntos, por = "día", alto = "h-28 sm:h-32" }: { puntos: Punto[]; por?: "día" | "semana"; alto?: string }) {
  const [i, setI] = useState<number | null>(null);
  const max = Math.max(1, ...puntos.map((d) => d.vistas)), maxA = Math.max(0, ...puntos.map((d) => d.apl));
  const d = i === null ? null : puntos[i];
  const dePuntos = maxA > 0 && maxA <= 4;
  return (
    <figure onPointerLeave={() => setI(null)}>
      <div className="flex items-end justify-between gap-4 text-sm">
        <span className="font-semibold">Veces que se abrió cada {por}</span>
        <span aria-live="polite" className="text-right tabular-nums text-muted-foreground">{d ? <><strong className="text-foreground">{d.t}</strong>: {d.vistas === 1 ? "1 vista" : `${d.vistas.toLocaleString("es-DO")} vistas`}{d.apl ? `, ${d.apl === 1 ? "1 aplicó" : `${d.apl} aplicaron`}` : ""}</> : `Lo más alto, ${max.toLocaleString("es-DO")}`}</span>
      </div>
      <div className={`mt-2 flex items-stretch gap-[2px] border-b border-[#c9d2e0] ${alto}`} aria-hidden="true">
        {puntos.map((x, k) => (
          <button key={x.k} type="button" tabIndex={-1} onPointerEnter={() => setI(k)} onClick={() => setI(k)} className="flex flex-1 cursor-default items-end justify-center">
            <span className={`block w-full max-w-6 rounded-t-[4px] transition-colors [print-color-adjust:exact] ${i === k ? "bg-[#1d4fa8]" : "bg-[#5f8fdb]"}`} style={{ height: x.vistas ? `${Math.max(3, (x.vistas / max) * 100)}%` : 0 }} />
          </button>
        ))}
      </div>
      {dePuntos && (
        <div className="mt-2 flex gap-[2px]" aria-hidden="true">
          {puntos.map((x, k) => <span key={x.k} onPointerEnter={() => setI(k)} className="flex min-h-3 flex-1 flex-col items-center gap-[2px]">{Array.from({ length: x.apl }, (_, j) => <span key={j} className="size-2.5 rounded-full bg-[#0a2f5c] [print-color-adjust:exact]" />)}</span>)}
        </div>
      )}
      {maxA > 4 && (
        <>
          <p className="mt-4 flex justify-between text-sm"><span className="font-semibold">Personas que aplicaron</span><span className="text-muted-foreground">Lo más alto, {maxA}</span></p>
          <div className="mt-1.5 flex h-14 items-stretch gap-[2px] border-b border-[#c9d2e0]" aria-hidden="true">
            {puntos.map((x, k) => <span key={x.k} onPointerEnter={() => setI(k)} className="flex flex-1 items-end justify-center"><span className="block w-full max-w-6 rounded-t-[4px] bg-[#0a2f5c] [print-color-adjust:exact]" style={{ height: x.apl ? `${Math.max(5, (x.apl / maxA) * 100)}%` : 0 }} /></span>)}
          </div>
        </>
      )}
      <div className="mt-1.5 flex justify-between text-sm text-muted-foreground" aria-hidden="true"><span>{puntos[0]?.t}</span><span>{por === "día" ? "Hoy" : "Esta semana"}</span></div>
      {dePuntos && <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><span className="size-2.5 rounded-full bg-[#0a2f5c] [print-color-adjust:exact]" aria-hidden="true" /> Cada punto es una persona que aplicó</p>}
      <table className="sr-only"><caption>Vistas y aplicaciones por {por}</caption><thead><tr><th>{por === "día" ? "Día" : "Semana"}</th><th>Vistas</th><th>Aplicaciones</th></tr></thead><tbody>{puntos.map((x) => <tr key={x.k}><td>{x.t}</td><td>{x.vistas}</td><td>{x.apl}</td></tr>)}</tbody></table>
    </figure>
  );
}

const DIA = 864e5;
/** Día en hora dominicana (UTC-4 todo el año), como lo guarda la base: «2026-12-22». */
export const diaRD = (t: number | string) => new Date(new Date(t).getTime() - 4 * 36e5).toISOString().slice(0, 10);
const corta = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString("es-DO", { day: "numeric", month: "short" }).replace(".", "");

/** Arma los puntos entre dos momentos, por día o por semana. */
export function puntosDe({ desde, hasta, porDia, fechas, semana = false }: { desde: number; hasta: number; porDia: Record<string, number>[]; fechas: string[]; semana?: boolean }): Punto[] {
  const n = Math.max(1, Math.round((hasta - desde) / DIA) + 1);
  const apl = new Map<string, number>();
  for (const f of fechas) { const k = diaRD(f); apl.set(k, (apl.get(k) ?? 0) + 1); }
  const dias = Array.from({ length: n }, (_, i) => { const k = diaRD(hasta - (n - 1 - i) * DIA); return { k, t: corta(k), vistas: porDia.reduce((a, x) => a + (x[k] ?? 0), 0), apl: apl.get(k) ?? 0 }; });
  if (!semana) return dias;
  const out: Punto[] = [];
  for (let i = dias.length; i > 0; i -= 7) { const xs = dias.slice(Math.max(0, i - 7), i); out.unshift({ k: xs[0]!.k, t: xs[0]!.t, vistas: xs.reduce((a, x) => a + x.vistas, 0), apl: xs.reduce((a, x) => a + x.apl, 0) }); }
  return out;
}
