import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Lock, Users } from "lucide-react";

import { PreguntaSemana } from "@/components/site/PreguntaSemana";
import { cargarResumenPublico, pesos, type ResumenPublico } from "@/lib/encuestas";

/**
 * Radar salarial · «Lo que esperan ganar los candidatos»: sale de la pregunta de expectativa salarial.
 * Se publica por área cuando la pregunta llega a su mínimo; el detalle por puesto queda para el Pro.
 * Mientras tanto, invita a responder ahí mismo.
 */
export function EsperanCandidatos() {
  const [x, setX] = useState<ResumenPublico | null | undefined>(undefined);
  const cargar = () => void cargarResumenPublico().then((l) => setX(l.find((e) => e.slug === "expectativa-salarial") ?? null));
  useEffect(cargar, []);
  if (!x) return null;

  const filas = (x.resultado?.items ?? []).filter((i) => i.mediana);
  return (
    <section aria-labelledby="esperan" className="rounded-3xl border border-border bg-surface p-6 md:p-8">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#0a2f5c]"><Users className="size-3.5" aria-hidden="true" /> Nuevo · la otra mitad del mercado</p>
      <h2 id="esperan" className="mt-3 text-2xl font-extrabold md:text-3xl">Lo que esperan ganar los candidatos</h2>
      <p className="mt-2 max-w-3xl text-muted-foreground">Arriba ves lo que ofrecen las vacantes. Aquí, lo que las personas dicen que esperan ganar en su próximo empleo, de forma anónima. Cuando las dos cifras se alejan, ahí está la razón de muchas vacantes que no se llenan.</p>

      {x.listo && filas.length > 0 ? (
        <>
          <div className="mt-6 overflow-hidden rounded-2xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr><th className="px-4 py-3">Área</th><th className="px-4 py-3">Esperan</th><th className="px-4 py-3">Ofrecen</th><th className="hidden px-4 py-3 text-right sm:table-cell">Diferencia</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filas.map((i) => {
                  const d = i.ofrecido ? Math.round(((i.mediana! - i.ofrecido) / i.ofrecido) * 100) : null;
                  return (
                    <tr key={i.t}>
                      <td className="px-4 py-3 font-semibold">{i.t}</td>
                      <td className="px-4 py-3 font-bold tabular-nums">{pesos(i.mediana!)}</td>
                      <td className="px-4 py-3 tabular-nums">{i.ofrecido ? pesos(i.ofrecido) : <span className="text-muted-foreground">Pocos datos</span>}</td>
                      <td className={`hidden px-4 py-3 text-right font-bold tabular-nums sm:table-cell ${d === null ? "text-muted-foreground" : d > 5 ? "text-[#b45309]" : d < -5 ? "text-[#0f7a43]" : ""}`}>{d === null ? "—" : `${d > 0 ? "+" : ""}${d} %`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{x.total.toLocaleString("es-DO")} respuestas. Solo se muestran áreas con 3 respuestas o más; cifras redondeadas. «Ofrecen» = sueldo típico publicado en los últimos 4 meses.</p>
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-[#0a2f5c] p-4 text-white">
            <Lock className="size-5 text-[#ffd84d]" aria-hidden="true" />
            <p className="flex-1 text-sm"><strong>Por puesto</strong> (cajera, auxiliar contable, chofer…) y tu oferta frente a lo que esperan: parte del Observatorio Pro.</p>
            <Link to="/contacto" search={{ tipo: "empresa" }} className="rounded-xl bg-[#ffd84d] px-4 py-2 text-sm font-extrabold text-[#0a2f5c]">Acceso anticipado</Link>
          </div>
        </>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-[1fr_1.4fr] md:items-start">
          <div className="rounded-2xl border-2 border-dashed border-[#bcd3f7] bg-[#f6f9ff] p-5">
            <p className="font-extrabold text-[#0a2f5c]">Se está armando con tus respuestas</p>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#dbe6f7]"><div className="h-full rounded-full bg-[#ffd84d]" style={{ width: `${Math.min(100, (x.total / x.minimo) * 100)}%` }} /></div>
            <p className="mt-2 text-sm font-bold text-[#0a2f5c]">Van {x.total} de {x.minimo} respuestas</p>
            <p className="mt-1 text-sm text-muted-foreground">Responde y te mostramos al momento lo que esperan en tu área frente a lo que ofrecen las vacantes.</p>
          </div>
          <PreguntaSemana slug="expectativa-salarial" onRespondida={cargar} />
        </div>
      )}
    </section>
  );
}
