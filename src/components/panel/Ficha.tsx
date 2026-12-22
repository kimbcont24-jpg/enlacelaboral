import { useEffect, useMemo, useRef } from "react";
import { ArrowLeft, CalendarClock, Check, ChevronLeft, ChevronRight, ClipboardList, Copy, Mail, MapPin, MessageCircle, Phone, Scale, ThumbsUp, X } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnMorado, btnPrimario, btnTexto, btnWhats, EtapaPill, fijarFondo, Persona, TOPE } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { ResultadoEntrevista } from "@/components/panel/Evaluacion";
import { Aplicacion } from "@/components/panel/Hoja";
import { SeccionInsignias } from "@/components/panel/InsigniasCandidato";
import { Notas } from "@/components/panel/Notas";
import { canales, telBonito } from "@/lib/cv-texto";
import { insigniaDelPuesto, useInsigniasVerificadas } from "@/lib/insignias-panel";
import { autorDe, claveContacto, cuandoEs, descargarIcs, enlaceGoogleCalendar, estadoVacante, evaluacionDe, MOTIVOS, motivoDe, primerNombre, type Candidato, type Etapa } from "@/lib/panel";
import { useAhora } from "@/lib/reloj";
import { hace } from "@/lib/vacantes";

/**
 * Todo sobre una persona, con la decisión siempre a la vista abajo.
 * En computadora vive al lado de la lista y se lee bajando la página, sin barra propia (en una laptop esa ventanita era muy baja).
 * Con `onCerrar` (celular, o desde el tablero) ocupa la pantalla y se mueve por dentro.
 */
export function Ficha({ c, lista, onDecidir, onAbrir, onCerrar }: { c: Candidato; lista: Candidato[]; onDecidir: (c: Candidato, e: Etapa) => void; onAbrir: (id: string) => void; onCerrar?: () => void }) {
  const p = usePanel();
  const ahora = useAhora();
  const caja = useRef<HTMLDivElement>(null);
  const todo = useRef<HTMLElement>(null);
  const volver = useRef<HTMLButtonElement>(null);
  const v = p.vacante(c.vacante_id);
  const puesto = p.puesto(c.vacante_id);
  const nombre = primerNombre(c.nombre);
  const { tel, correo } = canales(c);
  const solo = useMemo(() => [c], [c]);
  const insignias = useInsigniasVerificadas(solo).get(c.id);
  const otras = p.candidatos.filter((x) => x.id !== c.id && claveContacto(x.contacto) === claveContacto(c.contacto));
  const i = lista.findIndex((x) => x.id === c.id);

  // Al pasar a otra persona se empieza a leer desde arriba.
  const encima = !!onCerrar;
  useEffect(() => {
    if (encima) { caja.current?.scrollTo({ top: 0 }); return; }
    const y = todo.current?.getBoundingClientRect().top ?? TOPE;
    if (y < TOPE) window.scrollBy({ top: y - TOPE, behavior: "instant" });
  }, [c.id, encima]);
  // Celular: la lista de atrás no se mueve, y Esc vuelve.
  useEffect(() => {
    if (!onCerrar) return;
    toast.dismiss();
    volver.current?.focus({ preventScroll: true });
    const soltar = fijarFondo();
    const f = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector('[aria-modal="true"]')) onCerrar(); };
    document.addEventListener("keydown", f);
    return () => { soltar(); document.removeEventListener("keydown", f); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copiar = async (t: string) => { try { await navigator.clipboard.writeText(t); toast.success("Copiado"); } catch { toast.error("No se pudo copiar"); } };
  // Las notas tienen su propio lugar: en el historial van solo los hechos.
  const linea = [{ t: c.created_at, texto: `Aplicó a ${puesto}` }, ...c.historial.filter((h) => h.tipo !== "comentario").map((h) => ({ t: h.t, texto: h.por ? `${h.texto} (${autorDe(h.por)})` : h.texto }))].reverse();
  const yaPaso = !!c.entrevista_at && new Date(c.entrevista_at).getTime() < ahora;
  const evaluada = !!evaluacionDe(c);
  const motivo = motivoDe(c);
  /** Los demás que van avanzados en la misma vacante: con ellos se compara. */
  const rivales = ["revision", "entrevista"].includes(c.etapa) ? p.candidatos.filter((x) => x.vacante_id === c.vacante_id && x.id !== c.id && ["revision", "entrevista"].includes(x.etapa)).sort((a, b) => (evaluacionDe(b)?.media ?? 0) - (evaluacionDe(a)?.media ?? 0) || (b.puntaje ?? 0) - (a.puntaje ?? 0)) : [];
  const no = "border-[#14213a]/20 hover:!border-destructive hover:!text-destructive";

  return (
    <article ref={todo} aria-label={`Ficha de ${c.nombre}`} className={`flex flex-col bg-surface ${encima ? "h-full min-h-0" : "min-h-[calc(100dvh-var(--hueco,15rem))]"}`}>
      {onCerrar && (
        <header className="flex h-14 shrink-0 items-center gap-1 border-b border-border px-1.5">
          <button ref={volver} type="button" onClick={onCerrar} aria-label="Volver a la lista" className="grid size-11 place-items-center rounded-full"><ArrowLeft className="size-6" /></button>
          <p className="min-w-0 flex-1 truncate font-bold">{puesto}</p>
          {i >= 0 && lista.length > 1 && (
            <div className="flex items-center text-sm text-muted-foreground">
              <button type="button" disabled={i <= 0} onClick={() => onAbrir(lista[i - 1]!.id)} aria-label="Persona anterior" className="grid size-11 place-items-center disabled:opacity-30"><ChevronLeft className="size-5" /></button>
              <span className="tabular-nums">{i + 1} de {lista.length}</span>
              <button type="button" disabled={i >= lista.length - 1} onClick={() => onAbrir(lista[i + 1]!.id)} aria-label="Persona siguiente" className="grid size-11 place-items-center disabled:opacity-30"><ChevronRight className="size-5" /></button>
            </div>
          )}
        </header>
      )}

      <div ref={caja} className={`flex-1 ${encima ? "min-h-0 overflow-y-auto overscroll-contain" : ""}`}>
        <div className="px-5 pb-8 pt-5 sm:px-7 sm:pt-6">
          <div className="flex items-start gap-4">
            <Persona nombre={c.nombre} className="size-14 text-xl" />
            <div className="min-w-0 flex-1">
              <h2 className="text-[1.6rem] font-extrabold leading-tight tracking-tight">{c.nombre}</h2>
              <p className="mt-1 text-[15px] text-muted-foreground">Aplicó a <span className="font-semibold text-foreground">{puesto}</span> <span className="whitespace-nowrap">{hace(c.created_at, ahora)}</span></p>
              {c.etapa !== "nuevo" && <EtapaPill etapa={c.etapa} className="mt-2 sm:hidden" />}
            </div>
            {c.etapa !== "nuevo" && <EtapaPill etapa={c.etapa} className="mt-1.5 max-sm:hidden" />}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {(tel || correo) && <button type="button" onClick={() => p.escribir(c)} className={tel ? btnWhats : btnPrimario}>{tel ? <MessageCircle className="size-5" aria-hidden="true" /> : <Mail className="size-5" aria-hidden="true" />} Escribirle</button>}
            {tel && <a href={`tel:+${tel}`} className={btnLinea}><Phone className="size-5" aria-hidden="true" /> Llamar</a>}
            <button type="button" onClick={() => void copiar(tel ? telBonito(tel) : correo ?? c.contacto)} title="Copiar" className="inline-flex min-h-11 min-w-0 max-w-full items-center gap-2 rounded-xl px-2 text-[15px] font-semibold text-muted-foreground hover:text-foreground"><span className="truncate tabular-nums">{tel ? telBonito(tel) : correo ?? c.contacto}</span><Copy className="size-4 shrink-0" aria-hidden="true" /></button>
          </div>

          <div className="mt-6 grid gap-x-10 gap-y-7 min-[1200px]:grid-cols-[minmax(0,1fr)_16.5rem]">
            <div className="min-w-0 space-y-7">
              {c.entrevista_at && (
                <section aria-label="Entrevista" className="rounded-2xl bg-[#7c3aed]/[0.07] p-4 text-[15px]">
                  <p className="flex items-start gap-2 font-extrabold text-[#4c1d95]"><CalendarClock className="mt-0.5 size-5 shrink-0" aria-hidden="true" /> {yaPaso ? "La entrevista fue" : "Entrevista"} {cuandoEs(c.entrevista_at, ahora)}</p>
                  {c.entrevista_lugar && <p className="mt-1 flex items-start gap-2"><MapPin className="mt-0.5 size-5 shrink-0 text-[#4c1d95]" aria-hidden="true" /> <span className="min-w-0 break-words">{c.entrevista_lugar}</span></p>}
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-4 pl-7 font-bold text-[#4c1d95]">
                    {c.etapa === "entrevista" && <button type="button" onClick={() => p.agendar(c)} className="min-h-9 underline underline-offset-4">Cambiar la cita</button>}
                    {!yaPaso && <><a href={enlaceGoogleCalendar(c, puesto) ?? "#"} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center underline underline-offset-4">Google Calendar</a><button type="button" onClick={() => descargarIcs(c, puesto)} className="min-h-9 underline underline-offset-4">Outlook o iPhone</button></>}
                  </p>
                </section>
              )}
              <ResultadoEntrevista c={c} onAbrir={() => p.entrevistar(c)} />
              {c.etapa === "descartado" && (
                <section aria-label="Por qué no sigue" className="rounded-2xl bg-background p-4 text-[15px]">
                  {motivo ? <p><span className="font-extrabold">Motivo:</span> {motivo.toLowerCase()}.</p> : (
                    <>
                      <p className="font-extrabold">¿Por qué no sigue? <span className="font-normal text-muted-foreground">La persona no lo ve.</span></p>
                      <div className="mt-2 flex flex-wrap gap-1.5">{MOTIVOS.map((m) => <button key={m} type="button" onClick={() => void p.actualizar(c, {}, { tipo: "motivo", texto: `Motivo: ${m.toLowerCase()}`, motivo: m })} className="min-h-10 rounded-full border border-[#14213a]/20 bg-surface px-3.5 text-sm font-semibold hover:border-[#1d6ff2] hover:text-[#1557c4]">{m}</button>)}</div>
                    </>
                  )}
                </section>
              )}
              <SeccionInsignias lista={insignias} delPuesto={insigniaDelPuesto(insignias, v)} />
              <Aplicacion c={c} />
            </div>

            <div className="space-y-6 border-t border-border pt-6 min-[1200px]:border-l min-[1200px]:border-t-0 min-[1200px]:pl-7 min-[1200px]:pt-0">
              <Notas key={c.id} c={c} />
              {rivales.length > 0 && (
                <section aria-label="Comparar">
                  <h3 className="text-[15px] font-extrabold">{rivales.length === 1 ? "Hay otra persona en carrera" : `Hay otras ${rivales.length} personas en carrera`}</h3>
                  <button type="button" onClick={() => p.comparar([c.id, ...rivales.slice(0, 3).map((x) => x.id)])} className={`${btnTexto} text-left`}><Scale className="size-5 shrink-0" aria-hidden="true" /> Compararlas lado a lado</button>
                </section>
              )}
              {!evaluada && c.etapa === "revision" && <button type="button" onClick={() => p.entrevistar(c)} className={`${btnTexto} text-left`}><ClipboardList className="size-5 shrink-0" aria-hidden="true" /> Guía de preguntas para hablar con {nombre}</button>}
              {otras.length > 0 && (
                <section aria-label="También aplicó a">
                  <h3 className="text-[15px] font-extrabold">También aplicó a</h3>
                  <ul className="mt-1.5">{otras.map((o) => <li key={o.id}><button type="button" onClick={() => p.abrir(o.id)} className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-[15px] font-semibold text-[#1557c4] hover:underline"><span className="min-w-0 truncate">{p.puesto(o.vacante_id)}</span><EtapaPill etapa={o.etapa} className="shrink-0" /></button></li>)}</ul>
                </section>
              )}
              <details className="group text-[15px]">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-extrabold [&::-webkit-details-marker]:hidden">Historial <ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden="true" /></summary>
                <ol className="space-y-3 border-l-2 border-border pl-4">
                  {linea.map((h, j) => <li key={j}><span className="font-semibold">{h.texto}</span><span className="block text-sm text-muted-foreground">{new Date(h.t).toLocaleString("es-DO", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}</span></li>)}
                </ol>
              </details>
            </div>
          </div>
        </div>
      </div>

      <footer className={`shrink-0 border-t border-border bg-surface px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-7 lg:pb-3 ${encima ? "" : "sticky bottom-0 z-10"}`}>
        {c.etapa === "nuevo" && (
          <div className="flex gap-2">
            <button type="button" onClick={() => onDecidir(c, "descartado")} className={`${btnLinea} ${no} min-h-12 flex-1 lg:flex-none lg:px-6`}><X className="size-5" aria-hidden="true" /> Descartar</button>
            <button type="button" onClick={() => onDecidir(c, "revision")} className={`${btnPrimario} min-h-12 flex-[1.4] lg:ml-auto lg:flex-none lg:px-10`}><ThumbsUp className="size-5" aria-hidden="true" /> Me interesa</button>
          </div>
        )}
        {c.etapa === "revision" && (
          <div className="flex gap-2">
            <button type="button" onClick={() => onDecidir(c, "descartado")} className={`${btnLinea} ${no} min-h-12 lg:px-6`}><X className="size-5" aria-hidden="true" /> Descartar</button>
            <button type="button" onClick={() => p.agendar(c)} className={`${btnPrimario} min-h-12 flex-1 lg:ml-auto lg:flex-none lg:px-10`}><CalendarClock className="size-5" aria-hidden="true" /> Invitar a entrevista</button>
          </div>
        )}
        {c.etapa === "entrevista" && (
          <div className="grid grid-cols-2 gap-2 lg:flex lg:items-center">
            <p className="col-span-2 text-[15px] font-bold lg:mr-auto">{evaluada ? `¿Contratas a ${nombre}?` : yaPaso ? `¿Cómo te fue con ${nombre}?` : c.entrevista_at ? <span className="inline-block first-letter:uppercase">{cuandoEs(c.entrevista_at, ahora)}</span> : "Falta ponerle fecha"}</p>
            <button type="button" onClick={() => onDecidir(c, "descartado")} className={`${btnLinea} ${no} min-h-12 lg:px-6`}>Descartar</button>
            <button type="button" onClick={() => onDecidir(c, "contratado")} className={`${evaluada || yaPaso ? btnWhats : `${btnLinea} hover:!border-[#15803d] hover:!text-[#116b33]`} min-h-12 lg:px-8 ${evaluada ? "lg:order-last" : ""}`}><Check className="size-5" strokeWidth={3} aria-hidden="true" /> Contratar</button>
            {!evaluada && (c.entrevista_at
              ? <button type="button" onClick={() => p.entrevistar(c)} className={`${btnMorado} col-span-2 min-h-12 lg:px-6`}><ClipboardList className="size-5" aria-hidden="true" /> {yaPaso ? "Anotar cómo le fue" : "Guía de preguntas"}</button>
              : <button type="button" onClick={() => p.agendar(c)} className={`${btnPrimario} col-span-2 min-h-12 lg:px-6`}><CalendarClock className="size-5" aria-hidden="true" /> Poner fecha</button>)}
          </div>
        )}
        {c.etapa === "contratado" && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto text-[15px] font-bold text-success">{nombre} es parte del equipo.</p>
            <button type="button" onClick={() => onDecidir(c, "revision")} className={btnLinea}>Fue un error</button>
            {v && ["activa", "vencida"].includes(estadoVacante(v).id) && <button type="button" onClick={() => void p.accionVacante(v, "cerrar")} className={btnPrimario}>Cerrar la vacante</button>}
          </div>
        )}
        {c.etapa === "descartado" && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-[15px] text-muted-foreground">Descartaste a {nombre}{c.etapa_at ? ` el ${new Date(c.etapa_at).toLocaleDateString("es-DO", { day: "numeric", month: "long" })}` : ""}.</p>
            <button type="button" onClick={() => onDecidir(c, "revision")} className={btnLinea}>Volver a considerar</button>
          </div>
        )}
      </footer>
    </article>
  );
}
