import { FolderPlus, MoreHorizontal, Star } from "lucide-react";

import { NotaEstado, useVacante } from "@/components/panel/accionesVacante";
import { btnLinea, btnPrimario, Menu, Persona } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { primerNombre, type Candidato } from "@/lib/panel";
import type { Vacante } from "@/lib/vacantes";

/** Las caras de quienes están en la hoja, y cuántas más hay. */
const Caras = ({ xs, max = 4 }: { xs: Candidato[]; max?: number }) => (
  <span className="flex items-center">{xs.slice(0, max).map((c) => <span key={c.id} className="-ml-1.5 rounded-full ring-2 ring-white first:ml-0"><Persona nombre={c.nombre} className="size-7 text-[11px]" /></span>)}{xs.length > max && <span className="ml-1.5 text-sm font-bold">y {xs.length - max} más</span>}</span>
);

const cuantas = (n: number, vistas: number) => {
  if (!vistas && !n) return "Todavía no la ha visto nadie.";
  const v = vistas === 0 ? "" : vistas === 1 ? "1 persona la vio" : `${vistas.toLocaleString("es-DO")} personas la vieron`;
  const a = n === 0 ? "aún no aplica nadie" : n === 1 ? "1 aplicó" : `${n.toLocaleString("es-DO")} aplicaron`;
  return v ? `${v} y ${a}.` : `${a[0]!.toUpperCase()}${a.slice(1)}.`;
};

/**
 * Cada vacante es una carpeta: por arriba se asoman las hojas de la gente que tiene dentro.
 * Hoja amarilla = alguien espera respuesta. Una carpeta sin hojas es una vacante que hay que mover.
 */
export function Carpeta({ v }: { v: Vacante }) {
  const a = useVacante(v);
  const { e, activa, s, suyos } = a;
  const gris = ["cerrada", "pausada", "rechazada"].includes(e.id);
  const nuevos = suyos.filter((c) => c.etapa === "nuevo"), siguen = suyos.filter((c) => c.etapa === "revision" || c.etapa === "entrevista"), contratados = suyos.filter((c) => c.etapa === "contratado");
  const P = a.principal;
  const hojas: { k: string; clase: string; dentro: React.ReactNode }[] = [
    ...(nuevos.length ? [{ k: "n", clase: "bg-[#ffd84d] text-[#3d2f00]", dentro: <><Caras xs={nuevos} max={3} /><span className="ml-auto text-sm font-extrabold">{nuevos.length === 1 ? "1 espera" : `${nuevos.length} esperan`}</span></> }] : []),
    ...(siguen.length ? [{ k: "s", clase: "bg-white", dentro: <><Caras xs={siguen} max={3} /><span className="ml-auto text-sm font-bold text-foreground/75">{siguen.length === 1 ? "Sigue en carrera" : "Siguen en carrera"}</span></> }] : []),
    ...(contratados.length ? [{ k: "c", clase: "bg-[#d8f0e2] text-[#0b5c33]", dentro: <><Caras xs={contratados} max={2} /><span className="ml-auto truncate text-sm font-bold">{contratados.length === 1 ? `Contrataste a ${primerNombre(contratados[0]!.nombre)}` : `Contrataste a ${contratados.length}`}</span></> }] : []),
  ];
  return (
    <li className={`pnl-carpeta ${gris ? "pnl-carpeta-gris" : ""} ${a.cambiando ? "opacity-60" : ""}`} data-hojas={hojas.length}>
      <div className="pnl-carpeta-atras" aria-hidden="true" />
      <p className={`pnl-carpeta-pestana ${e.id === "vencida" ? "!text-destructive" : e.id === "revision" ? "!text-[#8a5200]" : ""}`}>{a.situacion}</p>
      {hojas.length > 0 && <button type="button" tabIndex={-1} aria-hidden="true" onClick={a.ver} className="pnl-carpeta-hojas">{hojas.slice(0, 2).reverse().map((h) => <span key={h.k} className={`pnl-carpeta-hoja ${h.clase}`}>{h.dentro}</span>)}</button>}
      <div className="pnl-carpeta-frente">
        <div className="flex items-start gap-2">
          <h3 className="min-w-0 flex-1 text-pretty text-[1.2rem] font-extrabold leading-tight text-[#0a2f5c]"><button type="button" onClick={a.abrir} className="line-clamp-2 text-left after:absolute after:inset-0 after:rounded-2xl">{v.titulo}</button></h3>
          <Menu etiqueta={`Más opciones de ${v.titulo}`} grupos={a.grupos} className="z-20 -mr-2 -mt-1.5" claseBoton="grid size-10 place-items-center rounded-full text-[#0a2f5c] hover:bg-[#14213a]/[0.08]" boton={<MoreHorizontal className="size-6" aria-hidden="true" />} />
        </div>
        <p className="mt-1 text-[15px] text-[#46547a]">{v.provincia}{v.salario ? `, ${v.salario}` : ""}</p>
        {(v.destacada || v.confidencial) && <p className="mt-1 flex flex-wrap gap-x-3 text-sm font-bold text-[#0a2f5c]">{v.destacada && <span className="inline-flex items-center gap-1"><Star className="size-4 fill-[#ffb800] text-[#ffb800]" aria-hidden="true" /> Destacada</span>}{v.confidencial && <span>No se ve tu nombre</span>}</p>}
        <div className="mt-2.5 flex-1 text-[15px] leading-snug">
          {e.id === "revision" || e.id === "rechazada" ? <NotaEstado v={v} className="!text-[#46547a]" /> : <p>{cuantas(suyos.length, a.vistas)}</p>}
          {s && e.id !== "revision" && <p className="mt-1.5"><span className={s.tipo === "renovar" || s.tipo === "fecha" ? "font-semibold" : ""}>{s.tipo === "compartir" ? "Le hace falta que la vea más gente." : s.tipo === "renovar" ? "Le queda poco." : s.texto}</span> {!(P.t === s.accion) && <button type="button" onClick={a.resolver} className="relative z-10 font-bold text-[#1557c4] underline-offset-4 hover:underline">{s.accion}</button>}</p>}
        </div>
        <button type="button" onClick={P.f} className={`${P.fuerte ? btnPrimario : btnLinea} relative z-10 mt-4 w-full`}>{P.I && <P.I className="size-5" aria-hidden="true" />} {P.t}</button>
      </div>
      <span className="sr-only">{activa ? "Vacante abierta" : e.label}. {suyos.length === 1 ? "1 candidato" : `${suyos.length} candidatos`}, {a.esperan} por revisar.</span>
    </li>
  );
}

export function CarpetaNueva() {
  const p = usePanel();
  return (
    <li className="flex pt-[1.9rem]">
      <button type="button" onClick={() => p.ir("publicar")} className="flex min-h-48 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#b9aeea] px-6 text-center text-[15px] font-bold text-[#4b3aa8] transition-colors hover:border-[#7c6ae0] hover:bg-[#ece7fd]/60">
        <FolderPlus className="size-8" strokeWidth={1.8} aria-hidden="true" /> Abrir otra vacante
        <span className="font-normal text-muted-foreground">Gratis, en tres pasos</span>
      </button>
    </li>
  );
}
