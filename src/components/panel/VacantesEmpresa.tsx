import { lazy, Suspense, useState } from "react";
import { Loader2, Search } from "lucide-react";

import { btnLinea, btnPrimario, campoPanel, Esqueleto, hoja, Pestanas, Titulo, Vacio } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { FilaVacante } from "@/components/panel/FilaVacante";
import { estadoVacante } from "@/lib/panel";
import type { Vacante } from "@/lib/vacantes";

const Jornadas = lazy(() => import("@/components/panel/JornadasEmpresa").then((m) => ({ default: m.JornadasEmpresa })));

type Grupo = "abiertas" | "revision" | "guardadas";
const grupoDe = (v: Vacante): Grupo => { const e = estadoVacante(v).id; return e === "revision" ? "revision" : e === "activa" || e === "vencida" ? "abiertas" : "guardadas"; };
const normal = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Todas las vacantes de la empresa, con lo que pasó en cada una. Las jornadas de empleo son una pestaña más. */
export function VacantesEmpresa({ vista }: { vista: "vacantes" | "jornadas" }) {
  const p = usePanel();
  const [elegido, setElegido] = useState<Grupo | null>(null);
  const [q, setQ] = useState("");
  const [cuantas, setCuantas] = useState(30);
  const [cargando, setCargando] = useState(false);
  const cuenta = (g: Grupo) => p.vacantes.filter((v) => grupoDe(v) === g).length;
  // Abre donde hay algo: si no hay abiertas, lo que está en revisión (recién publicado) se ve de una vez.
  const grupo: Grupo = elegido ?? ((["abiertas", "revision", "guardadas"] as const).find((g) => cuenta(g) > 0) ?? "abiertas");
  const lista = p.vacantes.filter((v) => (q.trim() ? normal(`${v.titulo} ${v.provincia}`).includes(normal(q.trim())) : grupoDe(v) === grupo));
  const faltan = p.totalVacantes - p.vacantes.length;

  const opciones = [
    { id: "abiertas" as const, t: "Abiertas", n: cuenta("abiertas") },
    ...(cuenta("revision") ? [{ id: "revision" as const, t: "En revisión", n: cuenta("revision") }] : []),
    ...(cuenta("guardadas") ? [{ id: "guardadas" as const, t: "Pausadas y cerradas", n: cuenta("guardadas") }] : []),
    { id: "jornadas" as const, t: "Jornadas de empleo" },
  ];

  return (
    <>
      <Titulo titulo="Vacantes" sub={vista === "jornadas" ? undefined : "Cada una se ve 30 días. Renuévala si sigues buscando o ciérrala cuando la cubras."} />
      <Pestanas etiqueta="Vacantes y jornadas" opciones={opciones} activa={vista === "jornadas" ? "jornadas" : grupo} onCambio={(id) => { if (id === "jornadas") p.ir("jornadas"); else { setElegido(id); setQ(""); if (vista === "jornadas") p.ir("vacantes"); } }} />
      <div className="mt-5">
        {vista === "jornadas" ? <Suspense fallback={<Esqueleto filas={2} />}><Jornadas /></Suspense>
          : !p.vacantes.length ? <Vacio titulo="Publica tu primera vacante" texto="Es gratis y toma dos minutos. Las personas aplican desde Enlace y te llegan a este panel."><button type="button" onClick={() => p.ir("publicar")} className={btnPrimario}>Publicar una vacante</button></Vacio>
          : (
            <>
              {p.totalVacantes > 8 && (
                <label className="relative mb-3 block max-w-md">
                  <span className="sr-only">Buscar una vacante</span>
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por puesto o provincia" className={`${campoPanel} pl-11`} />
                </label>
              )}
              {lista.length === 0 ? <Vacio titulo="No hay vacantes aquí" texto={q ? "Ninguna coincide con lo que buscas." : "Cuando publiques o cierres una vacante, aparece en su pestaña."} />
                : <><h2 className="sr-only">{vista === "vacantes" ? opciones.find((o) => o.id === grupo)?.t : ""}</h2><ul className={`${hoja} @container divide-y divide-border`}>{lista.slice(0, cuantas).map((v) => <FilaVacante key={v.id} v={v} />)}</ul></>}
              {(lista.length > cuantas || faltan > 0) && (
                <div className="mt-4 text-center">
                  <button type="button" disabled={cargando} className={btnLinea} onClick={async () => { if (lista.length > cuantas) return setCuantas((n) => n + 30); setCargando(true); await p.cargarMas(); setCuantas((n) => n + 30); setCargando(false); }}>{cargando && <Loader2 className="size-5 animate-spin" />} Ver más vacantes</button>
                  {faltan > 0 && <p className="mt-2 text-sm text-muted-foreground">Estás viendo {p.vacantes.length.toLocaleString("es-DO")} de {p.totalVacantes.toLocaleString("es-DO")}.</p>}
                </div>
              )}
            </>
          )}
      </div>
    </>
  );
}
