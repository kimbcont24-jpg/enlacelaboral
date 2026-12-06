/**
 * Insignias en el panel de empresas (5 dic 2026).
 *
 * La aplicación trae el enlace de verificación de cada insignia (en el CV o en el mensaje). Aquí no se
 * le cree al texto: cada referencia se confirma contra la base y solo cuenta si la prueba está terminada,
 * logró nivel y el primer nombre coincide con el de quien aplica. Así nadie pega la insignia de otra persona.
 */
import { useEffect, useMemo, useState } from "react";
import { consultarInsignias, type EstadoInsignia } from "./insignias.functions";
import { infoPrueba, pruebaParaVacante, refsEnTexto, type Nivel, type PruebaInsignia } from "./insignias-datos";

export type InsigniaVerificada = { ref: string; prueba: PruebaInsignia; nivel: Nivel; fecha: string | null; nombre: string | null; delCandidato: boolean };

const cache = new Map<string, EstadoInsignia | null>();
const plano = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const primerNombre = (t: string) => plano(t).split(/\s+/)[0] ?? "";

type Aplicacion = { id: string; nombre: string; mensaje: string | null };

/** Insignias confirmadas de cada aplicación: id de la aplicación → insignias (mejor nivel primero). */
export function useInsigniasVerificadas(candidatos: Aplicacion[]): Map<string, InsigniaVerificada[]> {
  const porCandidato = useMemo(() => new Map(candidatos.map((c) => [c.id, refsEnTexto(c.mensaje)] as const).filter(([, r]) => r.length)), [candidatos]);
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    const faltan = [...new Set([...porCandidato.values()].flat())].filter((r) => !cache.has(r));
    if (!faltan.length) return;
    let vivo = true;
    void (async () => {
      for (let i = 0; i < faltan.length; i += 20) {
        const lote = faltan.slice(i, i + 20);
        try {
          const estados = await consultarInsignias({ data: { refs: lote } });
          for (const r of lote) cache.set(r, estados.find((e) => e.ref.toLowerCase() === r) ?? null);
        } catch { /* se reintenta la próxima vez que se abra el panel */ }
      }
      if (vivo) setVuelta((n) => n + 1);
    })();
    return () => { vivo = false; };
  }, [porCandidato]);

  return useMemo(() => {
    const m = new Map<string, InsigniaVerificada[]>();
    for (const c of candidatos) {
      const lista: InsigniaVerificada[] = [];
      for (const ref of porCandidato.get(c.id) ?? []) {
        const e = cache.get(ref);
        if (!e || e.estado !== "terminada" || !e.nivel) continue;
        lista.push({ ref, prueba: e.prueba, nivel: e.nivel, fecha: e.fecha, nombre: e.nombre, delCandidato: !!e.nombre && primerNombre(e.nombre) === primerNombre(c.nombre) });
      }
      // Una por prueba (la de mejor nivel) y primero las que sí son de la persona.
      const unicas = [...new Map(lista.sort((a, b) => Number(a.nivel === "destacado") - Number(b.nivel === "destacado")).map((i) => [i.prueba, i])).values()]
        .sort((a, b) => Number(b.delCandidato) - Number(a.delCandidato) || Number(b.nivel === "destacado") - Number(a.nivel === "destacado"));
      if (unicas.length) m.set(c.id, unicas);
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidatos, porCandidato, vuelta]);
}

/** Insignias válidas para mostrar como sello (las que sí están a nombre de quien aplica). */
export const propias = (l: InsigniaVerificada[] | undefined) => (l ?? []).filter((i) => i.delCandidato);

/** ¿Alguna insignia responde a lo que pide la vacante? */
export function insigniaDelPuesto(l: InsigniaVerificada[] | undefined, v: { titulo: string; area?: string; requisitos?: string[] } | null | undefined): InsigniaVerificada | null {
  if (!v) return null;
  const p = pruebaParaVacante(v);
  return p ? propias(l).find((i) => i.prueba === p.id) ?? null : null;
}

export const nombrePrueba = (p: PruebaInsignia) => infoPrueba(p)?.nombre ?? p;
