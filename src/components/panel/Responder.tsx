import { useEffect, useMemo, useRef, useState } from "react";
import { BellRing, CalendarClock, Check, Clock, Loader2, MailX, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnPrimario, btnTexto, btnWhats, campoLista, Dialogo, pieVentana, rotulo } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { asuntoAviso, correoAviso, textoPush, type AvisoCandidato } from "@/lib/correo-candidato";
import { conPunto, cuandoEs, motivoDe, primerNombre, type Candidato } from "@/lib/panel";
import { MOTIVOS_RESPUESTA, type MotivoRespuesta, type ResultadoRespuesta, type TipoRespuesta } from "@/lib/respuestas";

const personas = (n: number) => (n === 1 ? "1 persona" : `${n} personas`);
/** «hoy a las 4:20 p. m.» o, si no caben todas el mismo día, «18 hoy a las 4:20 p. m. y 19 mañana a las 9:00 a. m.». */
export function cuandoSalen(programadas: ResultadoRespuesta["programadas"]): string {
  const por = new Map<string, number>();
  for (const x of programadas) por.set(x.cuando, (por.get(x.cuando) ?? 0) + 1);
  const horas = [...por].sort(([a], [b]) => a.localeCompare(b));
  if (horas.length < 2) return horas[0] ? cuandoEs(horas[0][0]) : "";
  return horas.map(([h, n]) => `${n} ${cuandoEs(h)}`).join(", ").replace(/, ([^,]*)$/, " y $1");
}

/**
 * La única puerta por la que Enlace le escribe a un candidato en nombre de la empresa (22 dic 2026).
 * Primero se ve a quién le llega y qué va a leer, palabra por palabra. Después se pregunta, y solo con ese «sí» sale.
 * El texto no se puede escribir: así nadie recibe algo que le haga daño ni que comprometa a la empresa.
 */
export function Responder({ ids, tipo, motivo: sugerido, alCerrar = false, onCerrar }: { ids: string[]; tipo: TipoRespuesta; motivo?: MotivoRespuesta; /** Viene de cerrar la vacante: se ofrece, no se exige. */ alCerrar?: boolean; onCerrar: () => void }) {
  const p = usePanel();
  const [prueba, setPrueba] = useState<ResultadoRespuesta | null | undefined>();
  const [fuera, setFuera] = useState<Set<string>>(() => new Set());
  const [motivo, setMotivo] = useState<MotivoRespuesta | undefined>(sugerido);
  const [paso, setPaso] = useState<1 | 2>(1);
  const [seguro, setSeguro] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const { enviarRespuestas } = p;
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    let vivo = true;
    setPrueba(undefined);
    void enviarRespuestas(ids, tipo, undefined, true).then((r) => { if (vivo) setPrueba(r); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vuelta]);

  const de = (xs: string[]) => xs.map((id) => p.candidatos.find((c) => c.id === id)).filter((c): c is Candidato => !!c);
  const pueden = de(prueba?.programadas.map((x) => x.id) ?? []);
  const sinCanal = de(prueba?.sin_canal ?? []);
  const van = pueden.filter((c) => !fuera.has(c.id));
  const salen = (prueba?.programadas ?? []).filter((x) => !fuera.has(x.id));
  const una = van.length === 1 ? van[0]! : null;
  const nombre = una ? primerNombre(una.nombre) : "";
  const no = tipo === "descartado";
  const puestos = new Set(pueden.map((c) => c.vacante_id));

  /** Se enseña la carta de la primera persona: es la misma para todas, con el nombre y el puesto de cada una. */
  const muestra = van[0] ?? pueden[0];
  const soloTelefono = !!muestra && van.length > 0 && van.every((c) => p.respuestas[c.id]?.canal === "telefono");
  const carta = useMemo<AvisoCandidato | null>(() => muestra ? {
    id: muestra.id, tipo, correo: soloTelefono ? "" : "x", nombre: primerNombre(muestra.nombre), puesto: p.puesto(muestra.vacante_id), empresa: p.empresa.nombre, vacante_id: muestra.vacante_id,
    entrevista_at: muestra.entrevista_at, entrevista_lugar: muestra.entrevista_lugar, mensaje: null, datos: no && motivo ? { motivo } : null,
  } : null, [muestra, tipo, soloTelefono, p, no, motivo]);

  const titulo = tipo === "entrevista" ? `Invitar a ${primerNombre(de(ids)[0]?.nombre ?? "")} por correo`
    : tipo === "contratado" ? `Darle la noticia a ${primerNombre(de(ids)[0]?.nombre ?? "")}`
    : alCerrar ? "Vacante cerrada. ¿Les respondes a quienes esperan?"
    : ids.length === 1 ? `Responderle a ${primerNombre(de(ids)[0]?.nombre ?? "")}` : "Responderles a quienes no siguen";
  const sub = paso === 2 ? undefined : prueba && !pueden.length ? undefined : ids.length === 1 ? `Por la vacante de ${p.puesto(de(ids)[0]?.vacante_id ?? "")}. Todavía no sale nada.` : "Mira qué van a leer. Todavía no sale nada.";

  const enviar = async () => {
    setEnviando(true);
    const r = await enviarRespuestas(van.map((c) => c.id), tipo, no ? motivo : undefined);
    setEnviando(false);
    if (!r) return;
    onCerrar();
    const n = r.programadas.length, hechas = r.programadas.map((x) => x.id);
    if (!n) return void toast("No hizo falta enviar nada: ya lo sabían.");
    toast.success(conPunto(`Listo. ${n === 1 ? "Sale" : "Salen"} ${cuandoSalen(r.programadas)}`), { description: "Hasta esa hora lo puedes cancelar.", duration: 14_000, action: { label: n === 1 ? "Cancelar el envío" : "Cancelar los envíos", onClick: () => void p.cancelarRespuestas(hechas) } });
  };

  /* ───── Todavía no se sabe, o no hay por dónde ───── */

  if (prueba === undefined) return <Dialogo titulo={titulo} onCerrar={onCerrar}><p role="status" className="flex items-center gap-2 pb-2 text-[15px] text-muted-foreground"><Loader2 className="size-5 animate-spin" aria-hidden="true" /> Preparando la respuesta…</p></Dialogo>;
  if (prueba === null) return (
    <Dialogo titulo="No se pudo preparar la respuesta" sub="Revisa tu internet e intenta otra vez. No se envió nada." onCerrar={onCerrar}>
      <button type="button" onClick={() => setVuelta((x) => x + 1)} className={`${btnPrimario} min-h-12 w-full`}>Intentar otra vez</button>
    </Dialogo>
  );
  if (!pueden.length) {
    const solo = de(ids)[0];
    const tarde = prueba.no_van.length > 0;
    return (
      <Dialogo titulo={prueba.ya.length ? (ids.length === 1 ? "Ya tiene su respuesta" : "Ya tienen su respuesta") : tarde ? "Un correo no llegaría a tiempo" : ids.length === 1 ? `${primerNombre(solo?.nombre ?? "")} no dejó correo` : "Ninguna dejó su correo"}
        sub={prueba.ya.length ? "Nadie recibe dos veces la misma respuesta." : tarde ? "La entrevista es muy pronto. Escríbele por WhatsApp o llama." : ids.length === 1 ? "Escríbele por WhatsApp: el mensaje ya está listo y lo puedes cambiar." : "Puedes escribirles por WhatsApp desde la ficha de cada una."} onCerrar={onCerrar}>
        {solo && ids.length === 1 && !prueba.ya.length ? <button type="button" onClick={() => { onCerrar(); p.escribir(solo, tipo); }} className={`${btnWhats} min-h-12 w-full`}><MessageCircle className="size-5" aria-hidden="true" /> Escribirle</button> : <button type="button" onClick={onCerrar} className={`${btnPrimario} min-h-12 w-full`}>Entendido</button>}
      </Dialogo>
    );
  }

  /* ───── Segundo paso: la pregunta ───── */

  if (paso === 2) {
    const queDice = tipo === "entrevista" ? `¿Le enviamos la invitación a ${nombre}?`
      : tipo === "contratado" ? `¿Le decimos a ${nombre} que el puesto es suyo?`
      : una ? `¿Le decimos a ${nombre} que no sigue?` : `¿Les decimos a ${personas(van.length)} que no siguen?`;
    const listo = tipo === "entrevista" || seguro;
    return (
      <Dialogo key="pregunta" titulo={queDice} onCerrar={onCerrar}>
        <ul className="space-y-3 text-[15px]">
          <li className="flex items-start gap-3"><Clock className="mt-0.5 size-5 shrink-0 text-[#1d6ff2]" aria-hidden="true" /><span><span className="block font-bold">{salen.length === 1 ? "Sale" : "Salen"} {cuandoSalen(salen)}</span><span className="text-muted-foreground">Hasta esa hora lo puedes cancelar.</span></span></li>
          {tipo === "entrevista" && una?.entrevista_at && <li className="flex items-start gap-3"><CalendarClock className="mt-0.5 size-5 shrink-0 text-[#7c3aed]" aria-hidden="true" /><span><span className="block font-bold">La cita es {cuandoEs(una.entrevista_at)}</span><span className="text-muted-foreground">Si falta más de un día, también le recordamos la cita la tarde anterior.</span></span></li>}
          <li className="flex items-start gap-3"><MailX className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" /><span><span className="block font-bold">Después no se puede retirar</span><span className="text-muted-foreground">{no ? (una ? "Es una noticia que pesa. Asegúrate de que ya esté decidido." : "Es una noticia que pesa. Asegúrate de que ya esté decidido para todas.") : "Asegúrate de que la persona y los datos sean los correctos."}</span></span></li>
        </ul>
        {tipo !== "entrevista" && (
          <label className="mt-5 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-[#14213a]/20 px-4 py-3 text-[15px] font-bold has-[:checked]:border-[#1d6ff2] has-[:checked]:bg-[#1d6ff2]/[0.06]">
            <input type="checkbox" checked={seguro} onChange={(e) => setSeguro(e.target.checked)} className="size-5 shrink-0 accent-[#1d6ff2]" />
            {no ? (una ? `Ya lo decidimos: ${nombre} no sigue en este proceso.` : `Ya lo decidimos: estas ${van.length} personas no siguen.`) : `Ya lo decidimos: contratamos a ${nombre}.`}
          </label>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
          <button type="button" disabled={enviando} onClick={() => { setPaso(1); setSeguro(false); }} className={`${btnLinea} min-h-12`}>Volver</button>
          <button type="button" disabled={!listo || enviando} onClick={() => void enviar()} className={`${btnPrimario} min-h-12 flex-1`}>{enviando ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Check className="size-5" strokeWidth={3} aria-hidden="true" />} {tipo === "entrevista" ? "Sí, enviar la invitación" : tipo === "contratado" ? "Sí, darle la noticia" : una ? "Sí, enviar la respuesta" : `Sí, enviar ${van.length} respuestas`}</button>
        </div>
      </Dialogo>
    );
  }

  /* ───── Primer paso: a quién y qué va a leer ───── */

  // La carta va al lado, no debajo: en una laptop bajita se alcanza a leer lo importante sin desplazarse.
  const varias = pueden.length > 1, apuntado = una && no ? motivoDe(una) : null;
  return (
    <Dialogo titulo={titulo} sub={sub} onCerrar={onCerrar} ancho={!no ? "max-w-xl" : varias ? "max-w-4xl" : "max-w-3xl"}>
      <div className={no ? `grid gap-x-8 gap-y-5 ${varias ? "lg:grid-cols-[minmax(0,1fr)_27rem]" : "lg:grid-cols-[15.5rem_minmax(0,1fr)]"}` : ""}>
        {no && (
          <div className="min-w-0 space-y-5">
            {varias && (
              <fieldset>
                <legend className="font-extrabold">{van.length === pueden.length ? `Les llega a ${personas(van.length)}` : `Les llega a ${van.length} de ${pueden.length}`}</legend>
                <ul className="relative mt-2 max-h-56 divide-y divide-border overflow-y-auto rounded-xl border border-border">
                  {pueden.map((c) => (
                    <li key={c.id}><label className="flex min-h-12 cursor-pointer items-center gap-3 px-3.5 py-2 hover:bg-[#14213a]/[0.03]">
                      <input type="checkbox" checked={!fuera.has(c.id)} onChange={() => setFuera((s) => { const n = new Set(s); if (!n.delete(c.id)) n.add(c.id); return n; })} className="size-5 shrink-0 accent-[#1d6ff2]" />
                      <span className="min-w-0"><span className="block truncate text-[15px] font-bold">{c.nombre}</span>{puestos.size > 1 && <span className="block truncate text-sm text-muted-foreground">{p.puesto(c.vacante_id)}</span>}</span>
                    </label></li>
                  ))}
                </ul>
              </fieldset>
            )}
            <label className="block">
              <span className={rotulo}>{van.length > 1 ? "¿Les dices por qué?" : "¿Le dices por qué?"} <span className="font-normal text-muted-foreground">Es opcional.</span></span>
              <select value={motivo ?? ""} onChange={(e) => setMotivo((e.target.value || undefined) as MotivoRespuesta | undefined)} className={`${campoLista} font-semibold`}>
                <option value="">Sin decir el motivo</option>
                {MOTIVOS_RESPUESTA.map((m) => <option key={m.id} value={m.id}>{m.t}</option>)}
              </select>
              {van.length > 1 && motivo && <span className="mt-1.5 block text-sm text-muted-foreground">Va igual para todas: déjalo solo si es verdad para cada una.</span>}
              {apuntado && <span className="mt-2 block text-sm text-muted-foreground">Apuntaste «{apuntado}» para tu informe. Eso no se le dice.</span>}
            </label>
            {sinCanal.length > 0 && <p className="text-[15px] text-muted-foreground"><span className="font-bold text-foreground">{sinCanal.length === 1 ? `${sinCanal[0]!.nombre} no dejó correo.` : `${personas(sinCanal.length)} no dejaron correo.`}</span> Escríbele{sinCanal.length === 1 ? "" : "s"} por WhatsApp desde su ficha.</p>}
          </div>
        )}
        {carta && van.length > 0 ? (soloTelefono ? <Notificacion a={carta} /> : <Carta a={carta} quien={primerNombre(muestra!.nombre)} mas={van.length - 1} />) : <p className="rounded-2xl border border-dashed border-[#14213a]/20 p-6 text-center text-[15px] text-muted-foreground">Elige por lo menos a una persona.</p>}
      </div>
      <div className={`${pieVentana} mt-6 flex items-center gap-2`}>
        <button type="button" onClick={onCerrar} className={alCerrar ? btnTexto : `${btnLinea} min-h-12`}>{alCerrar ? "Ahora no" : "Cancelar"}</button>
        <button type="button" disabled={!van.length} onClick={() => setPaso(2)} className={`${btnPrimario} min-h-12 flex-1 sm:ml-auto sm:flex-none sm:px-10`}>Continuar</button>
      </div>
    </Dialogo>
  );
}

/** El correo de verdad, hecho con el mismo código que lo envía. */
function Carta({ a, quien, mas }: { a: AvisoCandidato; quien: string; mas: number }) {
  const marco = useRef<HTMLIFrameElement>(null);
  const [alto, setAlto] = useState(420);
  const html = useMemo(() => correoAviso(a).replaceAll("https://enlacelaboralrd.com/icon-192.png", "/icon-192.png"), [a]);
  return (
    <section aria-label="Lo que va a leer" className="min-w-0">
      <h3 className="font-extrabold">Así lo lee {quien}{mas > 0 && <span className="font-normal text-muted-foreground"> (y {mas === 1 ? "1 persona más" : `${mas} personas más`}, con su nombre)</span>}</h3>
      <div className="mt-2 overflow-hidden rounded-2xl border border-border">
        <p className="border-b border-border px-4 py-2.5 text-[15px]"><span className="text-muted-foreground">Asunto:</span> <span className="font-bold">{asuntoAviso(a)}</span></p>
        <iframe ref={marco} title={`Correo para ${quien}`} srcDoc={html} sandbox="allow-same-origin" tabIndex={-1} style={{ height: alto }} className="pointer-events-none block w-full bg-[#eef3fa]"
          onLoad={() => { const b = marco.current?.contentDocument?.body; if (b) setAlto(Math.ceil(b.getBoundingClientRect().height)); }} />
      </div>
    </section>
  );
}

/** No dejó correo, pero tiene los avisos encendidos: la respuesta es la notificación. */
function Notificacion({ a }: { a: AvisoCandidato }) {
  const t = textoPush(a);
  return (
    <section aria-label="Lo que va a leer" className="min-w-0">
      <h3 className="font-extrabold">Le llega como notificación a su teléfono</h3>
      <div className="mt-2 flex items-start gap-3 rounded-2xl border border-border bg-background p-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0a2f5c] text-white"><BellRing className="size-5" aria-hidden="true" /></span><p className="min-w-0 text-[15px]"><span className="block font-bold">{t.titulo}</span>{t.cuerpo}</p></div>
      <p className="mt-2 text-sm text-muted-foreground">No dejó su correo.</p>
    </section>
  );
}
