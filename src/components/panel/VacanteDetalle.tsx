import { useMemo } from "react";
import { ArrowLeft, Check, CircleHelp, ListChecks, MoreHorizontal, NotebookPen, Pencil, Scale, Share2, Star, Wallet } from "lucide-react";

import { NotaEstado, useVacante } from "@/components/panel/accionesVacante";
import { btnLinea, btnPrimario, btnTexto, hoja, Menu, Persona } from "@/components/panel/comun";
import { OpcionesCompartir } from "@/components/panel/Compartir";
import { usePanel, type CampoVacante } from "@/components/panel/contexto";
import { Franja, puntosDe } from "@/components/panel/Franja";
import { ETAPAS, evaluacionDe, motivoDe, primerNombre, type Candidato, type Etapa } from "@/lib/panel";
import { MIN_RANGO, pesos, useReferenciaSalario } from "@/lib/radar-salarial";
import { YaLosConoces } from "@/components/panel/YaLosConoces";
import { useAhora } from "@/lib/reloj";
import { sinRespuesta } from "@/lib/respuestas";
import type { Vacante } from "@/lib/vacantes";

const TINTE: Record<string, string> = { nuevo: "bg-[#fff1b8] text-[#3d2f00]", revision: "bg-[#dfeafe] text-[#123f8f]", entrevista: "bg-[#ebe2fd] text-[#4c1d95]", contratado: "bg-[#d5f0e0] text-[#0b5c33]" };

/**
 * La página de una vacante: en qué paso va cada persona, cuánta gente llega y qué la haría rendir más.
 * Responde «¿cómo va esto?» sin salir a otra pantalla, y siempre termina en algo que se puede hacer.
 */
export function VacanteDetalle({ v }: { v: Vacante }) {
  const p = usePanel();
  const a = useVacante(v);
  const { e, activa, suyos, s } = a;
  const finalistas = suyos.filter((c) => c.etapa === "entrevista" || c.etapa === "revision").sort((x, y) => (evaluacionDe(y)?.media ?? 0) - (evaluacionDe(x)?.media ?? 0) || (y.puntaje ?? 0) - (x.puntaje ?? 0));
  const P = a.principal;
  const abierta = activa || e.id === "vencida";
  return (
    <div className={a.cambiando ? "opacity-60" : ""}>
      <button type="button" onClick={() => p.ir("vacantes")} className={`${btnTexto} -ml-1 -mt-2`}><ArrowLeft className="size-5" aria-hidden="true" /> Vacantes</button>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-balance font-display text-[1.45rem] font-extrabold leading-tight tracking-tight sm:text-[1.9rem]">{v.titulo}</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px]">
            <span className="text-muted-foreground">{[v.provincia, v.modalidad, v.salario || "sin sueldo publicado"].filter(Boolean).join(", ")}</span>
            {activa && s?.tipo === "renovar" ? null : activa ? <span className="inline-flex items-center gap-2 font-semibold text-success"><span className="size-2 rounded-full bg-success" aria-hidden="true" />{a.situacion}</span> : <span className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${e.tono}`}>{e.label}</span>}
            {v.destacada && <span className="inline-flex items-center gap-1 font-semibold text-[#8a6500]"><Star className="size-4 fill-current" aria-hidden="true" /> Destacada</span>}
          </p>
          <NotaEstado v={v} className="mt-2 max-w-xl" />
          {s && (s.tipo === "renovar" || s.tipo === "fecha" || s.tipo === "cerrar") && <p className="mt-2 text-[15px]"><span className="font-semibold">{s.texto}</span> <button type="button" onClick={a.resolver} className="font-bold text-[#1557c4] underline-offset-4 hover:underline">{s.accion}</button></p>}
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button type="button" onClick={P.f} className={`${P.fuerte ? btnPrimario : btnLinea} max-sm:flex-1`}>{P.I && <P.I className="size-5" aria-hidden="true" />} {P.t}</button>
          {activa && P.t !== "Compartir" && <button type="button" onClick={() => p.compartir(v)} className={`${btnLinea} max-sm:hidden`}><Share2 className="size-5" aria-hidden="true" /> Compartir</button>}
          <button type="button" onClick={() => p.editarVacante(v)} className={`${btnLinea} ${P.t === "Editar" ? "hidden" : ""}`}><Pencil className="size-5" aria-hidden="true" /> Editar</button>
          <Menu etiqueta={`Más opciones de ${v.titulo}`} grupos={a.grupos} claseBoton="grid size-11 place-items-center rounded-xl hover:bg-[#14213a]/[0.06]" boton={<MoreHorizontal className="size-6" aria-hidden="true" />} />
        </div>
      </div>

      <Camino v={v} suyos={suyos} finalistas={finalistas} />

      <div className={`mt-6 grid items-start gap-6 lg:gap-8 ${activa ? "lg:grid-cols-[minmax(0,1fr)_21rem]" : ""}`}>
        <div className="min-w-0 space-y-6">
          <Llegada v={v} suyos={suyos} vistas={a.vistas} />
          {abierta && <Mejorar v={v} />}
          {abierta && <YaLosConoces v={v} />}
        </div>
        {activa && (
          <section aria-label="Que la vea más gente" className={`${hoja} p-5`}>
            <h2 className="text-lg font-extrabold">Que la vea más gente</h2>
            <p className="mb-4 mt-1 text-[15px] text-muted-foreground">Mándala a los grupos donde está tu gente o ponla en la puerta de tu local.</p>
            <OpcionesCompartir v={v} />
          </section>
        )}
      </div>
    </div>
  );
}

/* ───────── En qué paso va cada quien ───────── */

function Camino({ v, suyos, finalistas }: { v: Vacante; suyos: Candidato[]; finalistas: Candidato[] }) {
  const p = usePanel();
  const de = (e: Etapa) => suyos.filter((c) => c.etapa === e);
  const pasos = ETAPAS.filter((e) => e.id !== "descartado");
  const fuera = de("descartado"), noSaben = fuera.filter((c) => sinRespuesta(c, p.respuestas));
  const motivos = new Map<string, number>();
  for (const c of fuera) { const m = motivoDe(c); if (m) motivos.set(m, (motivos.get(m) ?? 0) + 1); }
  const [mas] = [...motivos].sort((x, y) => y[1] - x[1]);
  if (!suyos.length) return null;
  return (
    <section aria-label="En qué paso va cada persona" className="mt-6">
      <ol className="pnl-camino grid gap-1.5 lg:grid-cols-4 lg:gap-0">
        {pasos.map((e, i) => {
          const xs = de(e.id);
          return (
            <li key={e.id} className="min-w-0">
              <button type="button" disabled={!xs.length} onClick={() => p.ir("candidatos", { vacante: v.id, etapa: e.id })} className={`pnl-tramo flex h-full w-full items-center gap-4 px-5 py-4 text-left transition-[filter] enabled:hover:brightness-[0.97] lg:min-h-[7.2rem] lg:flex-col lg:items-start lg:justify-between lg:gap-2 ${i ? "lg:pl-10" : "lg:pl-6"} ${xs.length ? TINTE[e.id] : "bg-[#eef1f6] text-[#5a6780]"}`}>
                <span className="flex min-w-0 flex-1 items-baseline gap-2.5 lg:flex-none"><span className="text-[1.9rem] font-extrabold leading-none tracking-tight">{xs.length}</span><span className="truncate text-[15px] font-bold">{e.id === "nuevo" ? "Por revisar" : e.id === "contratado" && xs.length === 1 ? "Contratado" : e.label}</span></span>
                {xs.length > 0 && <span className="flex shrink-0 items-center" aria-hidden="true">{xs.slice(0, 4).map((c) => <span key={c.id} className="-ml-2 rounded-full ring-2 ring-white/90 first:ml-0"><Persona nombre={c.nombre} className="size-9 text-[13px]" /></span>)}{xs.length > 4 && <span className="ml-2 text-sm font-bold">y {xs.length - 4} más</span>}</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-[15px]">
        {finalistas.length > 1 && <button type="button" onClick={() => p.comparar(finalistas.slice(0, 4).map((c) => c.id))} className={btnTexto}><Scale className="size-5" aria-hidden="true" /> Comparar a {finalistas.length === 2 ? `${primerNombre(finalistas[0]!.nombre)} y ${primerNombre(finalistas[1]!.nombre)}` : `tus ${Math.min(4, finalistas.length)} finalistas`}</button>}
        {fuera.length > 0 && <button type="button" onClick={() => p.ir("candidatos", { vacante: v.id, etapa: "descartado" })} className="min-h-11 text-left text-muted-foreground hover:text-foreground hover:underline">{fuera.length === 1 ? "Descartaste a 1 persona" : `Descartaste a ${fuera.length} personas`}{mas && mas[1] > 1 ? `, ${mas[1]} por: ${mas[0].toLowerCase()}` : ""}</button>}
        {noSaben.length > 0 && <button type="button" onClick={() => p.responder(noSaben.map((c) => c.id), { tipo: "descartado" })} className={btnTexto}>{noSaben.length === 1 ? `Responderle a ${primerNombre(noSaben[0]!.nombre)}` : `Responderles a ${noSaben.length} que no lo saben`}</button>}
      </div>
    </section>
  );
}

/* ───────── Cuánta gente llega ───────── */

function Llegada({ v, suyos, vistas }: { v: Vacante; suyos: Candidato[]; vistas: number }) {
  const p = usePanel();
  const ahora = useAhora();
  const porDia = p.vistas[v.id]?.porDia;
  const puntos = useMemo(() => puntosDe({ desde: Math.max(new Date(v.creado).getTime(), ahora - 29 * 864e5), hasta: ahora, porDia: [porDia ?? {}], fechas: suyos.map((c) => c.created_at) }), [v.creado, ahora, porDia, suyos]);
  const cada = suyos.length ? Math.round(vistas / suyos.length) : 0;
  return (
    <section aria-label="Cuánta gente llega" className={`${hoja} p-5 sm:p-6`}>
      <h2 className="text-lg font-extrabold">{vistas === 0 ? "Todavía no la ha visto nadie" : `${vistas === 1 ? "La vio 1 persona" : `La vieron ${vistas.toLocaleString("es-DO")} personas`} y ${suyos.length === 0 ? "aún no aplica nadie" : suyos.length === 1 ? "aplicó 1" : `aplicaron ${suyos.length}`}`}</h2>
      <p className="mt-1 text-[15px] text-muted-foreground">{vistas === 0 ? "Compártela en tus redes y grupos para que empiecen a llegar." : suyos.length === 0 ? "La gente entra y no aplica. Mira abajo qué le falta a la vacante." : cada > 1 ? `De cada ${cada} que la abren, aplica 1.` : "Casi todo el que la abre, aplica."}</p>
      {puntos.length > 2 && vistas > 0 && <div className="mt-5"><Franja puntos={puntos} /></div>}
    </section>
  );
}

/* ───────── Qué la haría rendir más ───────── */

function Mejorar({ v }: { v: Vacante }) {
  const p = usePanel();
  const ref = useReferenciaSalario(v, true)?.resumen ?? null;
  const tieneSueldo = v.salarioMin > 0;
  const pendientes: { I: typeof Wallet; t: string; d: string; campo: CampoVacante; boton: string }[] = [
    ...(!v.preguntas?.length ? [{ I: CircleHelp, t: "Hazles una pregunta al aplicar", d: "Por ejemplo, si pueden empezar pronto. La respuesta te llega junto al CV.", campo: "p-preguntas" as const, boton: "Agregar pregunta" }] : []),
    ...(v.requisitos.filter((r) => r.trim()).length < 3 ? [{ I: ListChecks, t: "Escribe al menos tres requisitos", d: "Con ellos, el panel te dice qué menciona el CV de cada persona y qué no.", campo: "p-req" as const, boton: "Agregar requisitos" }] : []),
    ...(v.descripcion.trim().length < 160 ? [{ I: NotebookPen, t: "Cuenta un poco más del trabajo", d: "Las tareas de un día normal, el horario y lo que ofreces.", campo: "p-desc" as const, boton: "Completar la descripción" }] : []),
  ];
  return (
    <section aria-label="Para que apliquen más personas" className={`${hoja} p-5 sm:p-6`}>
      <h2 className="text-lg font-extrabold">Para que apliquen más personas</h2>
      <div className="mt-4 divide-y divide-border">
        {ref ? <Sueldo v={v} r={ref} /> : !tieneSueldo && (
          <Paso I={Wallet} t="Di cuánto paga" d="Es lo primero que la gente quiere saber. Con un rango basta." boton="Agregar sueldo" f={() => p.editarVacante(v, { campo: "sueldo" })} />
        )}
        {pendientes.map((x) => <Paso key={x.campo} I={x.I} t={x.t} d={x.d} boton={x.boton} f={() => p.editarVacante(v, { campo: x.campo })} />)}
        {!pendientes.length && tieneSueldo && <p className="flex items-start gap-4 py-4 text-[15px] first:pt-0 last:pb-0"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#d5f0e0] text-[#0b5c33]"><Check className="size-5" strokeWidth={3} aria-hidden="true" /></span><span><span className="block font-extrabold">Dice todo lo que la gente busca</span><span className="text-muted-foreground">Sueldo, requisitos, funciones y una pregunta para filtrar. Ahora lo que suma es compartirla.</span></span></p>}
      </div>
    </section>
  );
}

const Paso = ({ I, t, d, boton, f }: { I: typeof Wallet; t: string; d: string; boton: string; f: () => void }) => (
  <div className="flex flex-wrap items-start gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0 sm:flex-nowrap">
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#ece7fd] text-[#4b3aa8]"><I className="size-5" aria-hidden="true" /></span>
    <p className="min-w-0 flex-1 basis-52 text-[15px]"><span className="block font-extrabold">{t}</span><span className="text-muted-foreground">{d}</span></p>
    <button type="button" onClick={f} className={`${btnLinea} shrink-0 max-sm:ml-14`}>{boton}</button>
  </div>
);

/** Lo que ofreces frente a lo que publican vacantes parecidas en Enlace. Con pocas vacantes se dice que es solo una orientación. */
function Sueldo({ v, r }: { v: Vacante; r: { n: number; p25: number; mediana: number; p75: number; min: number; max: number } }) {
  const p = usePanel();
  const tuyo = v.salarioMin > 0;
  const alto = v.salarioMax && v.salarioMax > v.salarioMin ? v.salarioMax : v.salarioMin;
  const pocas = r.n < MIN_RANGO;
  const [bajo, tope] = pocas ? [r.min, r.max] : [r.p25, r.p75];
  const ini = Math.min(bajo, tuyo ? v.salarioMin : bajo) * 0.92, fin = Math.max(tope, tuyo ? alto : tope) * 1.05;
  const x = (n: number) => ((n - ini) / (fin - ini)) * 100;
  const medio = (v.salarioMin + alto) / 2;
  const frase = !tuyo ? "Di cuánto paga" : medio < bajo ? "Ofreces menos que vacantes parecidas" : medio > tope ? "Ofreces más que vacantes parecidas" : "Tu sueldo está en el rango de vacantes parecidas";
  return (
    <div className="flex flex-wrap items-start gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0 sm:flex-nowrap">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#ece7fd] text-[#4b3aa8]"><Wallet className="size-5" aria-hidden="true" /></span>
      <div className="min-w-0 flex-1 basis-52 text-[15px]">
        <p className="font-extrabold">{frase}</p>
        <p className="text-muted-foreground">En Enlace publican entre <strong className="text-foreground">{pesos(bajo)}</strong> y <strong className="text-foreground">{pesos(tope)}</strong> al mes ({r.n} vacantes en 12 meses{pocas ? ": son pocas, tómalo como orientación" : ""}).</p>
        <div className="relative mt-4 h-3 max-w-xl rounded-full bg-[#e6ebf3]" role="img" aria-label={tuyo ? `Tú ofreces ${v.salario}. Las parecidas, entre ${pesos(bajo)} y ${pesos(tope)}.` : `Las parecidas ofrecen entre ${pesos(bajo)} y ${pesos(tope)}.`}>
          <span className="absolute inset-y-0 rounded-full bg-[#b9aeea]" style={{ left: `${x(bajo)}%`, right: `${100 - x(tope)}%` }} />
          {tuyo && <span className="absolute -inset-y-1.5 min-w-3 rounded-full border-2 border-white bg-[#1d6ff2] shadow" style={{ left: `${x(v.salarioMin)}%`, width: `${Math.max(0, x(alto) - x(v.salarioMin))}%` }} />}
        </div>
        <p className="mt-2.5 flex flex-wrap gap-x-5 text-sm text-muted-foreground"><span className="inline-flex items-center gap-2"><span className="h-2.5 w-5 rounded-full bg-[#b9aeea]" aria-hidden="true" /> Vacantes parecidas</span>{tuyo ? <span className="inline-flex items-center gap-2"><span className="h-2.5 w-5 rounded-full bg-[#1d6ff2]" aria-hidden="true" /> Lo que ofreces</span> : <span>La mitad ofrece {pesos(r.mediana)} o más</span>}</p>
      </div>
      <button type="button" onClick={() => p.editarVacante(v, { campo: "sueldo" })} className={`${btnLinea} shrink-0 max-sm:ml-14`}>{tuyo ? "Cambiar el sueldo" : "Agregar sueldo"}</button>
    </div>
  );
}
