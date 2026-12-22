import { useMemo, useState } from "react";
import { Check, Minus, X } from "lucide-react";

import { btnTexto } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { leerCvTexto, type CvTexto } from "@/lib/cv-texto";
import { coincidencia, partirMensaje, primerNombre, type Candidato } from "@/lib/panel";
import { cumple, textoRespuesta } from "@/lib/preguntas";
import type { Vacante } from "@/lib/vacantes";

/** Todo lo que se sabe de una aplicación, ya separado. */
export function leerAplicacion(c: Candidato, v: Vacante | undefined) {
  const m = partirMensaje(c.mensaje);
  const cv = m.cv ? leerCvTexto(m.cv) : null;
  return { mensaje: m.mensaje, cv, k: v && m.cv ? coincidencia(`${m.mensaje}\n${m.cv}`, v.requisitos) : null, f: cumple(c.respuestas ?? []) };
}
export type Aplicacion = ReturnType<typeof leerAplicacion>;

/** Una línea que dice quién es: su último trabajo, su formación o lo que escribió. */
export function quienEs(a: Aplicacion): string {
  const cv = a.cv;
  if (cv) return cv.experiencia[0]?.que || cv.puesto || cv.formacion[0] || cv.resumen.split("\n")[0] || cv.suelto.split("\n").find((l) => l.trim().length > 8)?.trim() || "Envió su CV";
  return a.mensaje ? `«${a.mensaje.replace(/\s+/g, " ").trim()}»` : "Aplicó sin CV";
}

const Bloque = ({ t, extra, children }: { t: string; extra?: string; children: React.ReactNode }) => (
  <section aria-label={t}>
    <h3 className="text-[15px] font-extrabold">{t}{extra && <span className="ml-2 font-normal text-muted-foreground">{extra}</span>}</h3>
    <div className="mt-2">{children}</div>
  </section>
);

/** Lo que decide: sus respuestas, lo que pide la vacante, su mensaje y su CV. Se usa en la portada y en la ficha. */
export function Aplicacion({ c, corta = false }: { c: Candidato; /** En la portada: solo lo primero, con «ver todo». */ corta?: boolean }) {
  const p = usePanel();
  const v = p.vacante(c.vacante_id);
  const a = useMemo(() => leerAplicacion(c, v), [c, v]);
  const [todo, setTodo] = useState(false);
  const nombre = primerNombre(c.nombre);
  const abierto = !corta || todo;

  return (
    <div className="space-y-5 text-[15px] leading-relaxed">
      {(c.respuestas ?? []).length > 0 && (
        <Bloque t="Lo que le preguntaste">
          <ul className="space-y-1.5">
            {c.respuestas.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-4">
                <span className="min-w-0 text-muted-foreground">{r.texto}</span>
                <span className={`inline-flex shrink-0 items-center gap-1.5 text-right font-bold ${r.ok === false ? "text-destructive" : r.ok ? "text-success" : ""}`}>{textoRespuesta(r)}{r.ok === true && <Check className="size-4" strokeWidth={3} aria-label="Es lo que buscas" />}{r.ok === false && <X className="size-4" strokeWidth={3} aria-label="No es lo que buscas" />}</span>
              </li>
            ))}
          </ul>
        </Bloque>
      )}

      {a.k && (
        <Bloque t="Lo que pides y su CV menciona" extra={`${a.k.ok.length} de ${a.k.total}`}>
          <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {a.k.ok.map((r) => <li key={r} className="flex items-start gap-2"><Check className="mt-1 size-4 shrink-0 text-success" strokeWidth={3} aria-hidden="true" /> {r}</li>)}
            {a.k.falta.map((r) => <li key={r} className="flex items-start gap-2 text-muted-foreground"><Minus className="mt-1 size-4 shrink-0" aria-hidden="true" /> <span>{r}<span className="sr-only"> (no lo menciona)</span></span></li>)}
          </ul>
          {!corta && a.k.falta.length > 0 && <p className="mt-2 text-sm text-muted-foreground">El guion significa que su CV no lo menciona. Quizás lo tiene: pregúntale.</p>}
        </Bloque>
      )}

      {a.mensaje && <Bloque t="Lo que escribió"><p className={`whitespace-pre-line ${corta && !todo ? "line-clamp-3" : ""}`}>{a.mensaje}</p></Bloque>}

      {a.cv ? (
        <Bloque t="Su CV">
          <Cv cv={a.cv} corto={!abierto} />
          {corta && <button type="button" onClick={() => setTodo((x) => !x)} className={`${btnTexto} mt-1`}>{todo ? "Ver menos" : "Ver el CV completo"}</button>}
        </Bloque>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl bg-background px-4 py-2.5">
          <p>{a.mensaje ? "No envió CV." : `${nombre} aplicó sin CV ni mensaje.`}</p>
          <button type="button" onClick={() => p.escribir(c, "cv")} className={btnTexto}>Pedírselo</button>
        </div>
      )}
    </div>
  );
}

function Cv({ cv, corto }: { cv: CvTexto; corto: boolean }) {
  if (cv.suelto) return <p className={`whitespace-pre-line ${corto ? "line-clamp-5" : ""}`}>{cv.suelto}</p>;
  const exp = corto ? cv.experiencia.slice(0, 2) : cv.experiencia;
  return (
    <div className="space-y-4">
      {!corto && cv.resumen && <p className="whitespace-pre-line">{cv.resumen}</p>}
      {exp.length > 0 && (
        <ul className="space-y-3">
          {exp.map((e, i) => (
            <li key={i} className="border-l-2 border-[#1d6ff2]/35 pl-3.5">
              <p className="font-bold leading-snug">{e.que}</p>
              {e.cuando && <p className="text-sm text-muted-foreground">{e.cuando}</p>}
              {!corto && e.logros.length > 0 && <ul className="mt-1 list-disc space-y-0.5 pl-5">{e.logros.map((l, j) => <li key={j}>{l}</li>)}</ul>}
            </li>
          ))}
        </ul>
      )}
      {!corto && ([["Formación", cv.formacion], ["Cursos", cv.cursos]] as const).map(([t, xs]) => xs.length > 0 && (
        <div key={t}><h4 className="font-bold">{t}</h4><ul className="mt-1 space-y-0.5">{xs.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      ))}
      {!corto && cv.datos.map((d) => <p key={d.k}><span className="font-bold">{d.k}:</span> {d.v}</p>)}
      {corto && !exp.length && <p>{cv.formacion[0] ?? cv.resumen ?? ""}</p>}
    </div>
  );
}
