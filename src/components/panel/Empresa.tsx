import { lazy, Suspense } from "react";

import { Esqueleto, Pestanas, Titulo } from "@/components/panel/comun";
import { usePanel, type Seccion } from "@/components/panel/contexto";
import { EstadoReclamo } from "@/components/panel/EstadoReclamo";
import { PerfilEmpresa } from "@/components/panel/PerfilEmpresa";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { planActivo } from "@/lib/panel";

const Equipo = lazy(() => import("@/components/panel/Equipo").then((m) => ({ default: m.Equipo })));
const Mensajes = lazy(() => import("@/components/panel/Mensajes").then((m) => ({ default: m.Mensajes })));
const Opiniones = lazy(() => import("@/components/panel/OpinionesEmpresa").then((m) => ({ default: m.OpinionesEmpresa })));
const Informe = lazy(() => import("@/components/panel/Informe").then((m) => ({ default: m.Informe })));
const Planes = lazy(() => import("@/components/panel/Planes").then((m) => ({ default: m.Planes })));

type Vista = Extract<Seccion, "empresa" | "equipo" | "mensajes" | "opiniones" | "informe" | "planes">;

/** Mi empresa: la página que ven los candidatos y todo lo que se configura de vez en cuando, en un solo lugar. */
export function Empresa({ vista: pedida }: { vista: Vista }) {
  const p = usePanel();
  // Un enlace viejo a «Planes» mientras todo es gratis abre la página de la empresa, no una pantalla vacía.
  const vista = pedida === "planes" && !PAGOS_ACTIVOS ? "empresa" : pedida;
  const opciones: { id: Vista; t: string }[] = [
    { id: "empresa", t: "Página y datos" }, { id: "equipo", t: "Equipo" }, { id: "mensajes", t: "Mensajes" }, { id: "opiniones", t: "Opiniones" }, { id: "informe", t: "Informe" },
    ...(PAGOS_ACTIVOS ? [{ id: "planes" as const, t: planActivo(p.empresa) ? "Mi plan" : "Planes" }] : []),
  ];
  return (
    <>
      <div className="print:hidden">
        <Titulo titulo="Mi empresa" />
        <Pestanas etiqueta="Partes de Mi empresa" opciones={opciones} activa={vista} onCambio={(id) => p.ir(id)} />
      </div>
      <div className="mt-6 print:mt-0">
        <Suspense fallback={<Esqueleto filas={3} />}>
          {vista === "empresa" && <>{!p.demo && <EstadoReclamo />}<PerfilEmpresa /></>}
          {vista === "equipo" && <Equipo />}
          {vista === "mensajes" && <Mensajes />}
          {vista === "opiniones" && <Opiniones />}
          {vista === "informe" && <Informe />}
          {vista === "planes" && <Planes />}
        </Suspense>
      </div>
    </>
  );
}
