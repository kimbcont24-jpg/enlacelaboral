import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, MessageSquareWarning, Printer } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnMorado, btnTexto, btnWhats, campoLista, fijarFondo, Persona } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { Barras } from "@/components/panel/Evaluacion";
import { leerAplicacion } from "@/components/panel/Hoja";
import { guiaPara, NOMBRES_GUIAS } from "@/lib/entrevista-guias";
import { ESCALA, mediaDe, NO_PREGUNTES, nota1 } from "@/lib/evaluacion";
import { evaluacionDe, primerNombre, type Candidato } from "@/lib/panel";
import { imprimirGuia } from "@/lib/hojas-imprimir";

type Borrador = { guia?: string; n: number[]; notas: string[]; opinion: string };
const clave = (id: string) => `guia-entrevista-${id}`;
const claveVacante = (id: string) => `guia-vacante-${id}`;
const leer = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? "null") as T | null; } catch { return null; } };

/**
 * La entrevista con las preguntas delante y el CV al lado. Se puntúa mientras se conversa y al final queda un resultado que se puede
 * comparar con el de los demás, porque todos respondieron lo mismo. Lo que se va llenando se guarda en este dispositivo hasta terminar.
 */
export function GuiaEntrevista({ c, onCerrar }: { c: Candidato; onCerrar: () => void }) {
  const p = usePanel();
  const puesto = p.puesto(c.vacante_id);
  const nombre = primerNombre(c.nombre);
  const antes = evaluacionDe(c);
  // La primera entrevista de la vacante decide la guía: con las mismas preguntas para todos, la comparación es pareja.
  const deOtros = p.candidatos.filter((x) => x.vacante_id === c.vacante_id && x.id !== c.id).map(evaluacionDe).find(Boolean)?.guia;
  const fija = antes?.guia ?? deOtros;
  const [cual, setCual] = useState<string>(() => fija ?? leer<Borrador>(clave(c.id))?.guia ?? leer<string>(claveVacante(c.vacante_id)) ?? guiaPara(puesto).nombre);
  const guia = useMemo(() => guiaPara(puesto, cual), [puesto, cual]);
  const vacio: Borrador = { n: guia.preguntas.map((x) => antes?.respuestas.find((r) => r.c === x.c)?.n ?? 0), notas: guia.preguntas.map((x) => antes?.respuestas.find((r) => r.c === x.c)?.nota ?? ""), opinion: antes?.opinion ?? "" };
  const [b, setB] = useState<Borrador>(() => { const g = leer<Borrador>(clave(c.id)); return g?.n?.length === guia.preguntas.length ? g : vacio; });
  const [guardando, setGuardando] = useState(false);
  const [listo, setListo] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const cv = useMemo(() => leerAplicacion(c, p.vacante(c.vacante_id)), [c, p]);
  const hechas = b.n.filter(Boolean).length, total = guia.preguntas.length;
  const media = mediaDe(b.n.map((n) => ({ n })));

  useEffect(() => {
    toast.dismiss();
    const soltar = fijarFondo();
    const foco = document.activeElement as HTMLElement | null;
    caja.current?.focus({ preventScroll: true });
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    document.addEventListener("keydown", f);
    return () => { soltar(); document.removeEventListener("keydown", f); foco?.focus?.({ preventScroll: true }); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (p.demo || listo) return; try { localStorage.setItem(clave(c.id), JSON.stringify(b)); } catch { /* sin almacenamiento */ } }, [b, c.id, p.demo, listo]);

  const cambiarGuia = (nombre: string) => {
    const de = guiaPara(puesto, nombre).preguntas.map((x) => guia.preguntas.findIndex((y) => y.c === x.c)); // lo ya anotado en las preguntas que se repiten se queda
    setB((x) => ({ ...x, guia: nombre, n: de.map((i) => (i < 0 ? 0 : x.n[i]!)), notas: de.map((i) => (i < 0 ? "" : x.notas[i]!)) }));
    setCual(nombre);
    if (!p.demo) try { localStorage.setItem(claveVacante(c.vacante_id), JSON.stringify(nombre)); } catch { /* sin almacenamiento */ }
  };
  const poner = (i: number, n: number) => setB((x) => ({ ...x, n: x.n.map((y, j) => (j === i ? (y === n ? 0 : n) : y)) }));
  const guardar = async () => {
    setGuardando(true);
    const respuestas = guia.preguntas.map((x, i) => ({ c: x.c, n: b.n[i]!, ...(b.notas[i]?.trim() ? { nota: b.notas[i]!.trim().slice(0, 600) } : {}) })).filter((r) => r.n > 0 || r.nota);
    const ok = await p.actualizar(c, { puntaje: Math.max(1, Math.min(5, Math.round(media))) }, { tipo: "evaluacion", texto: `Entrevista: ${nota1(media)} de 5`, eval: { guia: guia.nombre, media, respuestas, ...(b.opinion.trim() ? { opinion: b.opinion.trim().slice(0, 1200) } : {}) } });
    setGuardando(false);
    if (!ok) return;
    try { localStorage.removeItem(clave(c.id)); } catch { /* sin almacenamiento */ }
    setListo(true);
    caja.current?.scrollTo({ top: 0 });
  };
  // Con quién se puede comparar: los que ya van avanzados en la misma vacante.
  const pares = p.candidatos.filter((x) => x.vacante_id === c.vacante_id && x.id !== c.id && ["revision", "entrevista"].includes(x.etapa)).slice(0, 3);

  return (
    <div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Entrevista con ${c.nombre}`} className="vista-entra fixed inset-0 z-[70] overflow-y-auto bg-background outline-none">
      <div className="sticky top-0 z-20 border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[76rem] items-center gap-3 px-3 sm:px-6">
          <button type="button" onClick={onCerrar} aria-label="Salir de la guía" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted"><ArrowLeft className="size-6" /></button>
          <div className="min-w-0 flex-1"><p className="truncate text-[17px] font-extrabold leading-tight">Entrevista con {c.nombre}</p><p className="truncate text-sm text-muted-foreground">{puesto}</p></div>
          {!listo && <>
            <div className="hidden items-center gap-3 sm:flex" aria-live="polite">
              <span className="flex gap-1" aria-hidden="true">{b.n.map((n, i) => <span key={i} className={`h-2 w-6 rounded-full transition-colors ${n ? "bg-[#7c3aed]" : "bg-[#14213a]/12"}`} />)}</span>
              <span className="text-[15px] font-bold tabular-nums">{hechas} de {total}</span>
            </div>
            <button type="button" disabled={!hechas || guardando} onClick={() => void guardar()} className={btnMorado}>{guardando ? "Guardando…" : "Terminar"}</button>
          </>}
        </div>
      </div>

      {listo ? (
        <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
          <section className="rounded-3xl border border-border bg-surface p-6 sm:p-9">
            <div className="flex items-center gap-4"><Persona nombre={c.nombre} className="size-14 text-xl" /><div><p className="text-[15px] text-muted-foreground">Resultado de {nombre}</p><p className="text-5xl font-extrabold leading-none tracking-tight">{nota1(media)} <span className="text-xl font-bold text-muted-foreground">de 5</span></p></div></div>
            <div className="mt-6"><Barras respuestas={guia.preguntas.map((x, i) => ({ c: x.c, n: b.n[i]!, nota: b.notas[i] })).filter((r) => r.n)} /></div>
            {hechas < total && <p className="mt-4 text-sm text-muted-foreground">Calculado con {hechas} de {total} preguntas.</p>}
            <div className="mt-7 flex flex-wrap gap-2 border-t border-border pt-5">
              {c.etapa !== "contratado" && <button type="button" onClick={() => { onCerrar(); void p.mover(c, "contratado"); }} className={btnWhats}><Check className="size-5" strokeWidth={3} aria-hidden="true" /> Contratar</button>}
              {pares.length > 0 && <button type="button" onClick={() => { onCerrar(); p.comparar([c.id, ...pares.map((x) => x.id)]); }} className={btnLinea}>Comparar con {pares.length === 1 ? primerNombre(pares[0]!.nombre) : `los otros ${pares.length}`}</button>}
              <button type="button" onClick={onCerrar} className={`${btnTexto} px-3`}>Decidir después</button>
            </div>
          </section>
        </div>
      ) : (
        <div className="mx-auto grid max-w-[76rem] items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
          <div>
          <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[15px]">
            {fija ? <p><strong>Preguntas para {guia.nombre.toLowerCase()}.</strong>{deOtros === fija && <span className="text-muted-foreground"> Las mismas que respondieron los demás de esta vacante.</span>}</p> : <>
              <label htmlFor="cual-guia" className="font-bold">Preguntas para</label>
              <select id="cual-guia" value={guia.nombre} onChange={(e) => cambiarGuia(e.target.value)} className={`${campoLista} !h-11 font-semibold sm:!w-72`}>{NOMBRES_GUIAS.map((n) => <option key={n}>{n}</option>)}</select>
              <span className="text-muted-foreground">Usa las mismas con todos y podrás compararlos.</span>
            </>}
          </div>
          <ol className="space-y-4">
            {guia.preguntas.map((x, i) => (
              <li key={x.c} className={`rounded-2xl border bg-surface p-5 transition-colors sm:p-6 ${b.n[i] ? "border-[#7c3aed]/40" : "border-border"}`}>
                <p className="flex items-center gap-2 text-sm font-bold text-[#5b21b6]"><span className={`grid size-6 place-items-center rounded-full text-[13px] tabular-nums ${b.n[i] ? "bg-[#7c3aed] text-white" : "bg-[#7c3aed]/12"}`}>{b.n[i] ? <Check className="size-3.5" strokeWidth={3.5} aria-hidden="true" /> : i + 1}</span>{x.c}</p>
                <p className="mt-2 text-pretty text-lg font-bold leading-snug sm:text-xl">{x.p}</p>
                <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-[15px] leading-snug sm:grid-cols-2">
                  <div className="flex gap-2"><dt><Check className="mt-0.5 size-4 text-success" strokeWidth={3} aria-label="Buena señal" /></dt><dd>{x.bien}</dd></div>
                  <div className="flex gap-2"><dt><AlertTriangle className="mt-0.5 size-4 text-[#b45309]" aria-label="Pregunta más" /></dt><dd className="text-muted-foreground">{x.ojo}</dd></div>
                </dl>
                <div className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-2" role="radiogroup" aria-label={`Puntaje de ${x.c}`}>
                  {ESCALA.map((t, k) => { const n = k + 1, si = b.n[i] === n; return <button key={n} type="button" role="radio" aria-checked={si} aria-label={`${n}: ${t}`} onClick={() => poner(i, n)} className={`flex min-h-12 flex-col items-center justify-center rounded-xl border px-1 py-1.5 text-center transition-colors ${si ? "border-[#7c3aed] bg-[#7c3aed] text-white" : "border-[#14213a]/18 hover:border-[#7c3aed]"}`}><span className="text-lg font-extrabold leading-none tabular-nums">{n}</span><span className={`mt-1 hidden text-[13px] leading-tight sm:block ${si ? "text-white/90" : "text-muted-foreground"}`}>{k === 4 ? "Muy bien" : t}</span></button>; })}
                </div>
                <textarea value={b.notas[i]} onChange={(e) => setB((y) => ({ ...y, notas: y.notas.map((z, j) => (j === i ? e.target.value : z)) }))} rows={1} maxLength={600} aria-label={`Apuntes de ${x.c}`} placeholder="Apunta lo que dijo" className="mt-3 block max-h-40 min-h-11 w-full resize-none rounded-xl border border-transparent bg-background px-3.5 py-2.5 text-[15px] outline-none [field-sizing:content] focus:border-[#7c3aed] focus:bg-surface" />
              </li>
            ))}
            <li className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
              <label htmlFor="opinion-guia" className="text-lg font-bold">Tu impresión general</label>
              <textarea id="opinion-guia" value={b.opinion} onChange={(e) => setB((y) => ({ ...y, opinion: e.target.value }))} rows={3} maxLength={1200} placeholder="Qué te convenció y qué falta confirmar. Sale en la terna para gerencia." className="mt-2 w-full resize-y rounded-xl border border-[#14213a]/20 bg-surface px-3.5 py-2.5 text-[15px] outline-none focus:border-[#7c3aed]" />
            </li>
          </ol>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-[5.5rem]">
            <section className="rounded-2xl border border-border bg-surface p-5 text-[15px]">
              <h2 className="font-extrabold">Su CV, a mano</h2>
              {cv.cv?.experiencia.length ? <ul className="mt-2 space-y-2">{cv.cv.experiencia.slice(0, 4).map((e, i) => <li key={i} className="border-l-2 border-[#7c3aed]/35 pl-3"><p className="font-semibold leading-snug">{e.que}</p>{e.cuando && <p className="text-sm text-muted-foreground">{e.cuando}</p>}</li>)}</ul>
                : <p className="mt-1.5 text-muted-foreground">{cv.mensaje ? `«${cv.mensaje.slice(0, 220)}»` : "No envió CV. Pídele que te cuente su experiencia."}</p>}
              {cv.k && cv.k.falta.length > 0 && <><h3 className="mt-4 font-extrabold">Confirma si tiene</h3><ul className="mt-1.5 space-y-1">{cv.k.falta.slice(0, 5).map((f) => <li key={f} className="flex gap-2"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-[#7c3aed]" />{f}</li>)}</ul></>}
            </section>
            <section className="rounded-2xl bg-[#ffd84d]/25 p-5 text-[15px]"><h2 className="flex items-center gap-2 font-extrabold"><MessageSquareWarning className="size-5 text-[#8a6500]" aria-hidden="true" /> Mejor no preguntes</h2><p className="mt-1.5 leading-snug">{NO_PREGUNTES}</p></section>
            <button type="button" onClick={() => { if (!imprimirGuia(guia, c.nombre, puesto, p.empresa.nombre)) toast.error("Permite las ventanas emergentes para imprimir la guía."); }} className={btnTexto}><Printer className="size-4" aria-hidden="true" /> Imprimir la guía en papel</button>
          </aside>
        </div>
      )}
    </div>
  );
}
