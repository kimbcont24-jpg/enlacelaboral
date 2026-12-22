import { useState } from "react";
import { Check, Mail, MessageCircle, Send } from "lucide-react";

import { btnLinea, btnPrimario, btnWhats, hoja } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { conPunto, cuandoEs, primerNombre, type Candidato } from "@/lib/panel";
import { useAhora } from "@/lib/reloj";
import { avisoDe, seLoDijo, sinRespuesta, tieneCanal } from "@/lib/respuestas";

const elDia = (iso: string) => `el ${new Date(iso).toLocaleDateString("es-DO", { day: "numeric", month: "long" })}`;

/** Qué sabe esta persona de la decisión que tiene hoy, en una frase, y lo que se puede hacer al respecto. */
export function useEstadoRespuesta(c: Candidato) {
  const p = usePanel();
  const ahora = useAhora();
  const [cancelando, setCancelando] = useState(false);
  const a = avisoDe(c, p.respuestas), escrito = seLoDijo(c), canal = tieneCanal(c, p.respuestas);
  const saliendo = a?.estado === "programada" && new Date(a.cuando).getTime() <= ahora;
  const estado = a?.estado === "enviada" ? "enviada" as const : saliendo ? "saliendo" as const : a?.estado === "programada" ? "programada" as const : escrito ? "escrito" as const : a?.estado === "fallo" ? "fallo" as const : canal ? "pendiente" as const : "sincanal" as const;
  return { estado, cuando: a?.cuando ?? escrito ?? "", cancelando, cancelar: () => { setCancelando(true); void p.cancelarRespuestas([c.id]).finally(() => setCancelando(false)); } };
}

/** Pie de la ficha de alguien que no sigue: si todavía no lo sabe, el botón para decírselo está aquí y no en «Descartar». */
export function PieDescartado({ c, onVolver }: { c: Candidato; onVolver: () => void }) {
  const p = usePanel();
  const { estado, cuando, cancelar, cancelando } = useEstadoRespuesta(c);
  const nombre = primerNombre(c.nombre);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="mr-auto min-w-0 basis-full text-[15px] lg:basis-0 lg:grow">
        {estado === "pendiente" ? <span className="font-bold">{nombre} no sabe que no sigue.</span>
          : estado === "programada" ? <><span className="font-bold">{conPunto(`Tu respuesta sale ${cuandoEs(cuando)}`)}</span> <span className="text-muted-foreground">Todavía la puedes cancelar.</span></>
          : estado === "saliendo" ? <span className="font-bold">Tu respuesta está saliendo.</span>
          : estado === "enviada" ? <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Check className="size-4 shrink-0" strokeWidth={3} aria-hidden="true" /> Le respondiste {elDia(cuando)}.</span>
          : estado === "escrito" ? <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Check className="size-4 shrink-0" strokeWidth={3} aria-hidden="true" /> Le escribiste {elDia(cuando)}.</span>
          : estado === "fallo" ? <span className="font-bold">El correo no le llegó.</span>
          : <span className="text-muted-foreground">{nombre} no dejó correo.</span>}
      </p>
      <button type="button" onClick={onVolver} className={`${btnLinea} max-lg:flex-1`}>Volver a considerar</button>
      {estado === "pendiente" && <button type="button" onClick={() => p.responder([c.id], { tipo: "descartado" })} className={`${btnPrimario} max-lg:flex-1`}><Send className="size-5" aria-hidden="true" /> Responderle</button>}
      {estado === "programada" && <button type="button" disabled={cancelando} onClick={cancelar} className={`${btnLinea} max-lg:flex-1`}>Cancelar el envío</button>}
      {(estado === "fallo" || estado === "sincanal") && <button type="button" onClick={() => p.escribir(c, "descartado")} className={`${btnWhats} max-lg:flex-1`}><MessageCircle className="size-5" aria-hidden="true" /> Escribirle</button>}
    </div>
  );
}

/** Lo mismo para una buena noticia: contratar en el panel tampoco le avisa a nadie. */
export function AvisoContratado({ c }: { c: Candidato }) {
  const p = usePanel();
  const { estado, cuando, cancelar, cancelando } = useEstadoRespuesta(c);
  const nombre = primerNombre(c.nombre);
  if (estado === "programada" || estado === "saliendo") return <p className="mr-auto min-w-0 basis-full text-[15px] font-bold lg:basis-0 lg:grow">{estado === "saliendo" ? "La noticia está saliendo." : <>{conPunto(`La noticia le llega ${cuandoEs(cuando)}`)} <button type="button" disabled={cancelando} onClick={cancelar} className="min-h-9 font-bold text-[#1557c4] underline-offset-4 hover:underline">Cancelar</button></>}</p>;
  return (
    <>
      <p className="mr-auto min-w-0 basis-full text-[15px] font-bold text-success lg:basis-0 lg:grow">{nombre} es parte del equipo.{estado === "pendiente" && <span className="font-normal text-muted-foreground"> Todavía no se lo has dicho por aquí.</span>}</p>
      {estado === "pendiente" && <button type="button" onClick={() => p.responder([c.id], { tipo: "contratado" })} className={btnPrimario}><Send className="size-5" aria-hidden="true" /> Darle la noticia</button>}
    </>
  );
}

/** Dentro de la cita: ¿ya sabe que la invitaste? */
export function AvisoEntrevista({ c }: { c: Candidato }) {
  const p = usePanel();
  const ahora = useAhora();
  const { estado, cuando, cancelar, cancelando } = useEstadoRespuesta(c);
  if (c.etapa !== "entrevista" || !c.entrevista_at || new Date(c.entrevista_at).getTime() < ahora) return null;
  const enlace = "min-h-9 font-bold text-[#4c1d95] underline underline-offset-4";
  return (
    <p className="mt-1.5 flex flex-wrap items-center gap-x-3 pl-7">
      {estado === "programada" ? <><span>{conPunto(`La invitación le llega ${cuandoEs(cuando)}`)}</span><button type="button" disabled={cancelando} onClick={cancelar} className={enlace}>Cancelar el envío</button></>
        : estado === "saliendo" ? <span>La invitación está saliendo.</span>
        : estado === "enviada" ? <span>Le enviamos la invitación {elDia(cuando)}.</span>
        : estado === "escrito" ? <span>Le escribiste {elDia(cuando)}.</span>
        : <><span className="font-bold">Todavía no le has avisado.</span><button type="button" onClick={() => p.escribir(c, "entrevista")} className={enlace}>Avisarle ahora</button></>}
    </p>
  );
}

/** En la portada: gente que ya no sigue y no lo sabe. Se recuerda, no se hace solo. */
export function PorResponder() {
  const p = usePanel();
  const ahora = useAhora();
  const xs = p.candidatos.filter((c) => sinRespuesta(c, p.respuestas, ahora));
  if (!xs.length) return null;
  const n = xs.length;
  return (
    <section aria-label="Sin respuesta" className={`${hoja} p-5`}>
      <h2 className="flex items-center gap-2 font-extrabold"><Mail className="size-5 shrink-0 text-[#8a6500]" aria-hidden="true" /> {n === 1 ? `${primerNombre(xs[0]!.nombre)} no sabe que no sigue` : `${n} personas no saben que no siguen`}</h2>
      <p className="mt-1.5 text-[15px] text-muted-foreground">Descartar no {n === 1 ? "le" : "les"} envía nada. Una respuesta clara deja cerrar y seguir buscando.</p>
      <button type="button" onClick={() => p.responder(xs.map((c) => c.id), { tipo: "descartado" })} className={`${btnLinea} mt-3`}>{n === 1 ? "Responderle" : "Responderles"}</button>
    </section>
  );
}
