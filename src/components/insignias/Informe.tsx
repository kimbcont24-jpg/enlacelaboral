import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Linkedin, MessageCircle } from "lucide-react";

import { BotonImagenInsignia } from "@/components/insignias/Compartir";
import { AreasResultado } from "@/components/insignias/Miradas";
import { SiguientePaso } from "@/components/insignias/Ruta";
import { Medalla } from "@/components/insignias/Sello";
import { DETALLE, marcasDe } from "@/lib/insignias-areas";
import { MINUTOS_MAX, NIVEL_TXT, infoPrueba, leerVacanteOrigen, linkedinUrl, olvidarVacanteOrigen, verificarUrl, type Insignia, type PruebaInsignia } from "@/lib/insignias";
import type { EntregaTerminada } from "@/lib/insignias.functions";

const ALERTAS: Record<string, string> = {
  incompleta: "quedaron situaciones sin responder",
  muy_rapida: "las respuestas llegaron demasiado rápido para haber leído cada situación",
  respuestas_iguales: "todas las respuestas fueron la misma opción",
  salio_de_la_prueba: "saliste de la pantalla más de tres veces",
};
const puntosTxt = (n: number) => (n === 1 ? "1 punto" : `${n} puntos`);

/** El resultado, para la persona: cómo le fue por área, qué practicar y qué hacer con la insignia. Ninguna empresa lo ve; el equipo de Enlace, sí (ver /privacidad). */
export function Informe({ r, prueba, refPrueba }: { r: EntregaTerminada; prueba: PruebaInsignia; refPrueba: string }) {
  const info = infoPrueba(prueba)!;
  const det = DETALLE[prueba];
  const [origen] = useState(() => (typeof window !== "undefined" ? leerVacanteOrigen() : null));
  const puntos = r.puntos ?? r.aciertos, maximo = r.maximo ?? r.total;
  const unidad = r.maximo ? puntosTxt : (n: number) => (n === 1 ? "1 respuesta" : `${n} respuestas`);
  const motivos = r.alertas.map((a) => ALERTAS[a]).filter(Boolean);
  const falta = (pct: number) => Math.max(1, Math.ceil(maximo * pct - 1e-9) - puntos);
  const minutos = r.segundos ? Math.max(1, Math.round(r.segundos / 60)) : null;
  const ins: Insignia | null = r.nivel ? { ref: refPrueba, prueba, nivel: r.nivel, fecha: new Date().toISOString(), emisor: "enlace" } : null;
  const wa = ins ? `https://wa.me/?text=${encodeURIComponent(`Gané la insignia de ${info.nombre} en Enlace Laboral, nivel ${NIVEL_TXT[ins.nivel]}. Se comprueba aquí: ${verificarUrl(ins.ref)}`)}` : "";

  return (
    <main className="pru-informe">
      <section className="pru-res ins-oscuro">
        <div>
          <span className="ins-trazar" style={{ "--desde": "250ms" } as React.CSSProperties}><Medalla prueba={prueba} nivel={r.nivel} marcas={r.areas?.length ? marcasDe(prueba, r.areas) : (puntos / maximo) * 16} size={232} oscuro /></span>
          <h1 className="ins-t">{r.nivel ? `Ganaste la insignia de ${info.nombre}` : motivos.length ? "Esta vez no podemos darte la insignia" : "Esta vez no llegaste a la insignia"}</h1>
          <p className="pru-puntos"><b>{puntos}</b> de {maximo} {r.maximo ? "puntos" : "respuestas"}{r.nivel ? `, nivel ${NIVEL_TXT[r.nivel]}` : ""}</p>
          <p>
            {r.nivel && !r.maximo ? `Respondiste bien ${r.nivel === "destacado" ? "casi todas las preguntas. Es el nivel más alto." : "la mayoría de las preguntas."}`
              : r.nivel === "destacado" ? `Resolviste casi todas las situaciones${minutos && minutos < MINUTOS_MAX ? ` en ${minutos} minutos` : ""}. Es el nivel más alto.`
              : r.nivel === "solido" ? `Resolviste bien la mayoría de las situaciones. Te ${falta(0.85) === 1 ? "faltó" : "faltaron"} ${unidad(falta(0.85))} para Destacado.`
              : motivos.length ? `La razón: ${motivos.join(" y ")}. Ninguna empresa ve esto y puedes repetirla.`
              : `Te ${falta(0.7) === 1 ? "faltó" : "faltaron"} ${unidad(falta(0.7))}. Ninguna empresa lo ve, y no sale en tu CV ni en tus aplicaciones.`}
          </p>
        </div>
      </section>

      <div className="pru-lado">
        {ins && (
          <section className="pru-bloque">
            <h2>Ya está en tu CV</h2>
            <p>Sale en el CV que haces aquí y en las aplicaciones que envías con nuestro formulario. Si aplicas por correo o por WhatsApp, adjunta ese CV.</p>
            <div className="pru-acciones">
              {origen
                ? <Link to="/vacantes/$id" params={{ id: origen.id }} onClick={olvidarVacanteOrigen} className="ins-btn">Volver a la vacante y aplicar</Link>
                : <Link to="/cv" className="ins-btn">Ver mi CV</Link>}
              <a href={wa} target="_blank" rel="noopener noreferrer" className="ins-btn ins-btn-linea ins-btn-chico"><MessageCircle className="size-5" aria-hidden="true" /> WhatsApp</a>
              <a href={linkedinUrl(ins)} target="_blank" rel="noopener noreferrer" className="ins-btn ins-btn-linea ins-btn-chico"><Linkedin className="size-5" aria-hidden="true" /> LinkedIn</a>
              <BotonImagenInsignia i={ins} className="ins-btn ins-btn-linea ins-btn-chico" texto="Imagen para mi estado" />
            </div>
            {origen && <p className="pru-nota">{origen.titulo}</p>}
          </section>
        )}
        {!!r.areas?.length && (
          <section className="pru-bloque">
            <h2>Cómo te fue por área</h2>
            <AreasResultado prueba={prueba} areas={r.areas} />
            <p className="pru-nota">Este detalle es para ti y ninguna empresa lo ve. Lo puedes volver a mirar en este dispositivo.</p>
          </section>
        )}
        <section className="pru-bloque">
          <h2>Para tu próxima entrevista</h2>
          <p>{det.cuenta}</p>
        </section>
        <SiguientePaso prueba={prueba} nivel={r.nivel} />
        <div className="pru-acciones">
          {!ins && (origen
            ? <Link to="/vacantes/$id" params={{ id: origen.id }} onClick={olvidarVacanteOrigen} className="ins-btn">Volver a la vacante: puedes aplicar igual</Link>
            : <Link to="/vacantes" className="ins-btn">Ver vacantes</Link>)}
          <Link to="/insignias" className={ins ? "ins-btn ins-btn-tinta" : "ins-enlace"}>{ins ? "Hacer otra prueba" : "Ir a las insignias"}</Link>
        </div>
      </div>
    </main>
  );
}
