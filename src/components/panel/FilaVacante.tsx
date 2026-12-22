import { MoreHorizontal, Star } from "lucide-react";

import { NotaEstado, useVacante } from "@/components/panel/accionesVacante";
import { btnLinea, btnPrimario, Menu } from "@/components/panel/comun";
import type { Vacante } from "@/lib/vacantes";

const Numero = ({ n, t, alerta, titulo }: { n: number; t: string; alerta?: boolean; titulo?: string }) => (
  <div title={titulo} className="min-w-0 text-center @3xl:w-[5.1rem]">
    <dd className="text-[1.35rem] font-extrabold leading-tight tabular-nums">{alerta && n > 0 ? <span className="rounded-lg bg-[#ffd84d] px-2 text-[#3d2f00]">{n.toLocaleString("es-DO")}</span> : n.toLocaleString("es-DO")}</dd>
    <dt className="text-sm text-muted-foreground">{t}</dt>
  </div>
);

/** Una vacante en una línea: cuánta gente la vio, cuánta aplicó, quién espera, y el paso que más le ayuda ahora. */
export function FilaVacante({ v }: { v: Vacante }) {
  const a = useVacante(v);
  const { e, activa, s } = a;
  const P = a.principal;
  return (
    <li className={`grid gap-x-5 gap-y-4 p-4 sm:p-5 @3xl:grid-cols-[minmax(0,1fr)_auto_14.75rem] @3xl:items-center ${a.cambiando ? "opacity-60" : ""}`}>
      <div className="min-w-0">
        <h3 className="text-lg font-extrabold leading-snug"><button type="button" onClick={a.abrir} className="text-left hover:text-[#1557c4]">{v.titulo}</button></h3>
        <p className="mt-0.5 text-[15px] text-muted-foreground">{v.provincia}{v.salario ? `, ${v.salario}` : ""}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">
          {activa && s?.tipo === "renovar" ? <span><span className="font-semibold">{s.texto}</span> <button type="button" onClick={a.resolver} className="font-bold text-[#1557c4] underline-offset-4 hover:underline">{s.accion}</button></span>
            : activa ? <span className="inline-flex items-center gap-2 font-semibold text-success"><span className="size-2 rounded-full bg-success" aria-hidden="true" />{a.situacion}</span> : <span className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${e.tono}`}>{e.label}</span>}
          {v.destacada && <span className="inline-flex items-center gap-1 font-semibold text-[#8a6500]"><Star className="size-4 fill-current" aria-hidden="true" /> Destacada</span>}
          {v.confidencial && <span className="font-semibold text-[#0a2f5c]">Confidencial: no se ve tu nombre</span>}
        </p>
        <NotaEstado v={v} className="mt-1.5" />
        {s && !(s.tipo === "renovar" && (activa || !a.esperan)) && <p className="mt-1.5 text-[15px]">{s.texto} <button type="button" onClick={a.resolver} className="font-bold text-[#1557c4] underline-offset-4 hover:underline">{s.accion}</button></p>}
        {s?.tipo === "renovar" && e.id === "vencida" && !a.esperan && <p className="mt-1.5 text-[15px] text-muted-foreground">{s.texto}</p>}
      </div>
      <dl className="grid grid-cols-3 rounded-xl bg-background py-2.5 @3xl:flex @3xl:bg-transparent @3xl:py-0">
        <Numero n={a.vistas} t="la vieron" titulo="Personas que han abierto la vacante desde que se publicó" />
        <Numero n={a.suyos.length} t="aplicaron" />
        <Numero n={a.esperan} t="por revisar" alerta />
      </dl>
      <div className="flex items-center gap-1.5 [&>button]:flex-1">
        <button type="button" onClick={P.f} className={P.fuerte ? btnPrimario : btnLinea}>{P.I && <P.I className="size-5" aria-hidden="true" />} {P.t}</button>
        <Menu etiqueta={`Más opciones de ${v.titulo}`} grupos={a.grupos} claseBoton="grid size-11 place-items-center rounded-xl hover:bg-[#14213a]/[0.06]" boton={<MoreHorizontal className="size-6" aria-hidden="true" />} />
      </div>
    </li>
  );
}
