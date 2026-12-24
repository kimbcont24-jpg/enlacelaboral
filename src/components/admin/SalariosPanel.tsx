import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";

import { Kpi, Tarjeta, fechaRD } from "@/components/admin/comun";
import { pesos } from "@/lib/radar-salarial";
import { cargarPanel, quitarDeLista, type PanelSalarios } from "@/lib/salario-aportes";

/** Panel: aportes de sueldo por área (nunca uno por uno) y empresas que quieren el informe salarial. */
export function SalariosPanel() {
  const [d, setD] = useState<PanelSalarios | null | undefined>(undefined);
  const cargar = () => void cargarPanel().then(setD, () => setD(null));
  useEffect(cargar, []);
  if (d === undefined) return <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>;
  if (!d) return <p className="text-muted-foreground">No se pudieron leer los datos. Recarga la página.</p>;
  const quitar = async (id: string, empresa: string) => { if (window.confirm(`¿Quitar a ${empresa} de la lista? Se borran sus datos.`) && await quitarDeLista(id)) cargar(); };
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi titulo="Sueldos aportados" valor={d.total} nota={`${d.este_mes} este mes`} />
        <Kpi titulo="Áreas con cifra" valor={d.areas.filter((a) => a.mediana).length} nota={`Desde ${d.minimo} aportes`} />
        <Kpi titulo="Empresas en lista" valor={d.lista.length} nota="Quieren el informe" />
      </div>
      <Tarjeta titulo="Empresas que quieren el informe" ayuda="Dieron permiso solo para avisarles de este informe.">
        {d.lista.length ? <ul className="divide-y divide-border">{d.lista.map((l) => <li key={l.id} className="flex items-start justify-between gap-4 py-3 text-sm"><span className="min-w-0"><b className="block">{l.empresa}</b><span className="block break-words">{l.nombre}, <a href={`mailto:${l.correo}`} className="text-primary underline">{l.correo}</a></span><span className="text-muted-foreground">{l.puesto ? `Quiere comparar: ${l.puesto}. ` : ""}{fechaRD(l.acepto_en)}</span></span><button type="button" onClick={() => void quitar(l.id, l.empresa)} aria-label={`Quitar a ${l.empresa}`} className="grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="size-4" /></button></li>)}</ul> : <p className="text-sm text-muted-foreground">Todavía ninguna.</p>}
      </Tarjeta>
      <Tarjeta titulo="Aportes por área" ayuda="Son anónimos: aquí tampoco se ven uno por uno.">
        {d.areas.length ? <ul className="divide-y divide-border text-sm">{d.areas.map((a) => <li key={a.area} className="flex justify-between gap-4 py-2.5"><span>{a.area}</span><span className="tabular-nums">{a.mediana ? `${pesos(a.mediana)} (${a.n} o más)` : `${a.n} de ${d.minimo}`}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">Todavía ninguno.</p>}
      </Tarjeta>
    </div>
  );
}
