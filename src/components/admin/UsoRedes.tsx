import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Kpi, Tarjeta } from "@/components/admin/comun";
import { REDES } from "@/components/site/Redes";
import { nombreLugar, toquesRedes, type RedId, type Toque } from "@/lib/redes-uso";

const n = (x: number) => x.toLocaleString("es-DO");
const fecha = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("es-DO", { day: "numeric", month: "short" });
/** La fecha en RD de hace `atras` días, como la guarda la base (2026-12-22). */
const diaRD = (atras: number) => new Date(Date.now() - atras * 864e5).toLocaleDateString("en-CA", { timeZone: "America/Santo_Domingo" });

const ORDEN: RedId[] = ["instagram", "whatsapp", "linkedin", "telegram"];
const COLUMNAS = ORDEN.map((id) => ({ id, ...REDES.find((r) => r.nombre.toLowerCase() === id)! }));

type Fila = { id: string; nombre: string; por: Record<RedId, number>; total: number };
function agrupar(toques: Toque[], clave: "lugar" | "dia", nombre: (id: string) => string): Fila[] {
  const m = new Map<string, Fila>();
  for (const t of toques) {
    const f = m.get(t[clave]) ?? { id: t[clave], nombre: nombre(t[clave]), por: { instagram: 0, whatsapp: 0, linkedin: 0, telegram: 0 }, total: 0 };
    f.por[t.red] += t.n; f.total += t.n; m.set(t[clave], f);
  }
  return [...m.values()];
}

function Tabla({ primera, filas }: { primera: string; filas: Fila[] }) {
  const tope = Math.max(1, ...filas.map((f) => f.total));
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-border">
          <th scope="col" className="pb-2 text-left text-xs font-semibold text-muted-foreground">{primera}</th>
          {COLUMNAS.map((r) => <th key={r.id} scope="col" title={r.nombre} className="w-11 pb-2 pl-2"><span className="ml-auto grid size-6 place-items-center rounded-md text-white" style={{ background: r.color }}><r.I className="size-3.5" /></span><span className="sr-only">{r.nombre}</span></th>)}
          <th scope="col" className="w-14 pb-2 pl-2 text-right text-xs font-semibold text-muted-foreground">Total</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {filas.map((f) => (
          <tr key={f.id}>
            <th scope="row" className="py-2 text-left font-semibold"><span className="block leading-tight">{f.nombre}</span><span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true"><span className="block h-full rounded-full bg-[#1d6ff2]" style={{ width: `${(f.total / tope) * 100}%` }} /></span></th>
            {COLUMNAS.map((r) => <td key={r.id} className={`py-2 pl-2 text-right tabular-nums ${f.por[r.id] ? "" : "text-muted-foreground/60"}`}>{n(f.por[r.id])}</td>)}
            <td className="py-2 pl-2 text-right font-bold tabular-nums">{n(f.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Panel: cuántas visitas van a cada red y desde qué lugar del sitio. */
export function UsoRedes() {
  const [dias, setDias] = useState(30);
  const [todo, setTodo] = useState<Toque[] | null>(null);
  const [falla, setFalla] = useState(false);
  useEffect(() => {
    let vivo = true;
    toquesRedes(180).then((x) => { if (vivo) setTodo(x); }, () => { if (vivo) setFalla(true); });
    return () => { vivo = false; };
  }, []);
  if (falla) return <p className="text-muted-foreground">No se pudieron leer los números. Recarga la página.</p>;
  if (!todo) return <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>;

  const corte = diaRD(dias - 1), antesDe = diaRD(2 * dias - 1);
  const desde = todo.reduce((a, t) => (t.dia < a ? t.dia : a), "9999");
  const ahora = todo.filter((t) => t.dia >= corte), antes = todo.filter((t) => t.dia >= antesDe && t.dia < corte);
  const suma = (l: Toque[], red?: RedId) => l.reduce((s, t) => s + (!red || t.red === red ? t.n : 0), 0);
  const total = suma(ahora);
  const comparable = desde <= antesDe; // solo se compara cuando el período anterior se contó completo
  const nota = (red: RedId) => (comparable ? `${n(suma(antes, red))} en los ${dias} días anteriores` : total ? `${Math.round((suma(ahora, red) / total) * 100)}% de los toques` : undefined);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">{todo.length ? `Se cuenta desde el ${fecha(desde)}. ` : "Todavía no hay toques contados. "}Cada visita suma una vez por red y por lugar, sin guardar quién fue. Los equipos donde abres este panel no cuentan.</p>
        <div className="inline-flex gap-1 rounded-xl border border-border bg-surface p-1" role="group" aria-label="Período">
          {[7, 30, 90].map((x) => <button key={x} type="button" onClick={() => setDias(x)} aria-pressed={dias === x} className={`h-9 rounded-lg px-3 text-sm font-bold ${dias === x ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}>{x} días</button>)}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {COLUMNAS.map((r) => <Kpi key={r.id} titulo={r.nombre} valor={n(suma(ahora, r.id))} nota={nota(r.id)} />)}
      </div>
      {total > 0 && (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <Tarjeta titulo="Desde qué lugar" ayuda="Dónde estaba el botón que tocaron.">
            <Tabla primera="Lugar" filas={agrupar(ahora, "lugar", nombreLugar).sort((a, b) => b.total - a.total)} />
          </Tarjeta>
          <Tarjeta titulo="Día por día" ayuda="Los últimos 14 días con toques.">
            <Tabla primera="Día" filas={agrupar(ahora, "dia", fecha).sort((a, b) => (a.id < b.id ? 1 : -1)).slice(0, 14)} />
          </Tarjeta>
        </div>
      )}
      <p className="max-w-2xl text-sm text-muted-foreground">Un toque quiere decir que abrió tu red, no que ya te sigue. Compáralo con lo que suben tus seguidores.</p>
    </div>
  );
}
