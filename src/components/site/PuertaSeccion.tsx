import type { CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { PUERTAS, type IdSeccion } from "@/lib/puerta-seccion";
import { TEMAS } from "@/lib/temas-seccion";

/**
 * Invitación a la sección Enlace de esta página, con el símbolo y los colores de la sección. Todo el bloque se toca.
 * El motivo para entrar es un dato real: cuántas vacantes hay allá que aquí no salen. Con menos de 10, se dice qué hay en la sección.
 */
export function PuertaSeccion({ id, total, fuera, pais }: { id: IdSeccion; total: number; fuera: number; pais: boolean }) {
  const p = PUERTAS[id], t = TEMAS[`/${id}`]!;
  return (
    <Link to={`/${id}`} className="puerta" style={{ "--p-fondo": t.fondo, "--p-panel": t.panel, "--p-acento": t.acento, "--p-sobre": t.sobreAcento } as CSSProperties}>
      <img src={`/dibujos/secciones/${id}.svg`} alt="" width={64} height={64} />
      <span className="puerta-texto">
        <strong>{p.pregunta}</strong>
        <span>{fuera >= 10 ? <><b>{fuera.toLocaleString("es-DO")} vacantes más</b> te esperan en {p.nombre}{pais ? ", en todo el país" : ""}. </> : total >= 10 ? <><b>{total.toLocaleString("es-DO")} vacantes</b> en {p.nombre}. </> : null}<span className="puerta-gana">{p.gana}</span></span>
      </span>
      <span className="puerta-boton">Entrar a {p.nombre} <ArrowRight aria-hidden="true" /></span>
    </Link>
  );
}
