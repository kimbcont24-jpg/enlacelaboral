import type { CSSProperties } from "react";

import { MARCAS, Medalla } from "@/components/insignias/Sello";
import { DETALLE } from "@/lib/insignias-areas";
import { MESES_VIGENCIA, MINUTOS_MAX, PRUEBAS } from "@/lib/insignias-datos";

type Css = CSSProperties & Record<`--${string}`, string | number>;

const AREAS = DETALLE.servicio_cliente.areas;
/** Los mismos cuatro lados en una palabra, para las columnas estrechas del celular. */
const CORTO = ["Escuchar", "Resolver", "Cumplir", "Calmar"];
const FILAS = ["Fácil", "Mediana", "Mediana", "Difícil"];
const TONOS = ["#fff1ad", "#ffd640", "#ffd640", "#ff9f1c"];
const RADIO = (55.4 / 120) * 100;

/** Las 16 situaciones: su lugar en la tabla (área × dificultad) y su lugar en el borde de la insignia. */
const SITUACIONES = MARCAS.map(({ a0, a1 }, i) => {
  const col = Math.floor(i / 4), fila = i % 4;
  const g = (a0 + a1) / 2, t = (g * Math.PI) / 180;
  let giro = g + 90; if (giro > 180) giro -= 360;
  return { i, col, fila, gx: (col - 1.5) * 20 + 6, gy: (fila - 1.5) * 20 + 6, rx: RADIO * Math.cos(t), ry: RADIO * Math.sin(t), ra: giro };
});

const min = Math.min(...PRUEBAS.map((p) => p.minutos)), max = Math.max(...PRUEBAS.map((p) => p.minutos));

/** Los cuatro momentos de la escena, con el tramo del recorrido en que manda cada uno. */
const PASOS: { t: string; d: string; de: number; a: number }[] = [
  { t: "Cada habilidad se mira por cuatro lados", d: "Atender bien a un cliente no es una sola cosa. La prueba separa escuchar, resolver, dar seguimiento y manejar los momentos difíciles.", de: -1, a: 0.42 },
  { t: "A todo el mundo le toca la misma dificultad", d: "En cada área hay una situación fácil, dos medianas y una difícil. Cambian de una persona a otra, y el orden de las respuestas también.", de: 0.42, a: 0.57 },
  { t: "Las 16 forman el borde de tu insignia", d: "Se van encendiendo mientras respondes. Al terminar ves en cuáles áreas te fue bien y cuáles te conviene practicar.", de: 0.57, a: 0.81 },
  { t: "El color del borde dice el nivel", d: "Plata es nivel Sólido, con 70 % o más de los puntos. Oro es Destacado, con 85 % o más.", de: 0.81, a: 9 },
];

const REGLAS: [string, string][] = [
  ["La corrección", "La hace el sistema, con la misma regla para todas las personas. La mejor respuesta vale dos puntos y, en algunas situaciones, una respuesta aceptable vale uno."],
  ["El tiempo", `Calculamos entre ${min} y ${max} minutos según la prueba. El máximo son ${MINUTOS_MAX} y el reloj no se detiene.`],
  ["El control", "Si respondes sin leer, marcas siempre la misma opción o sales de la pantalla más de tres veces, no da insignia aunque tengas los puntos."],
  ["Los intentos", "Dos cada 15 días por prueba. La segunda vez, al menos 12 de las 16 situaciones son nuevas."],
  ["La vigencia", `${MESES_VIGENCIA} meses. Después la renuevas repitiendo la prueba.`],
  ["Lo que no controla", "Se hace en línea y nadie te está mirando. Por eso a la empresa le sugerimos dos preguntas para confirmarla en la entrevista."],
];

/** «Cómo está hecha»: la tabla de 4 áreas × 4 situaciones se convierte, al bajar, en el borde de la insignia. */
export function PorDentro() {
  return (
    <section id="como-esta-hecha" className="ins-dentro ins-oscuro" aria-labelledby="t-dentro">
      <div data-scrub="steps" data-nexa-no className="ins-dentro-alto">
        <div className="ins-dentro-pega ins-caja">
          <div>
            <h2 id="t-dentro" className="ins-t ins-t2">Cómo está hecha una prueba</h2>
            <ol className="ins-pasos">
              {PASOS.map((p) => <li key={p.t} style={{ "--de": p.de, "--a": p.a } as Css}><b>{p.t}</b><span>{p.d}</span></li>)}
            </ol>
          </div>
          <div className="ins-escena" role="img" aria-label="Una tabla de 4 áreas por 4 situaciones se transforma en el borde de 16 marcas de la insignia">
            {AREAS.map((a, c) => <span key={a.id} aria-hidden="true" className="ins-escena-area" style={{ "--gx": (c - 1.5) * 20 + 6, "--col": c } as Css}><span>{a.nombre}</span><span>{CORTO[c]}</span></span>)}
            {FILAS.map((f, k) => <span key={k} aria-hidden="true" className="ins-escena-nivel" style={{ "--gy": (k - 1.5) * 20 + 6, "--fila": k } as Css}>{f}</span>)}
            {SITUACIONES.map((s) => <i key={s.i} aria-hidden="true" className="ins-situ" style={{ "--i": s.i, "--col": s.col, "--fila": s.fila, "--gx": s.gx, "--gy": s.gy, "--rx": +s.rx.toFixed(3), "--ry": +s.ry.toFixed(3), "--ra": +s.ra.toFixed(2), "--tono": TONOS[s.fila] } as Css} />)}
            <div className="ins-escena-final" aria-hidden="true"><Medalla prueba="servicio_cliente" nivel="destacado" size={540} oscuro /></div>
          </div>
        </div>
      </div>
      <div className="ins-caja" style={{ paddingBottom: "clamp(64px, 9vw, 120px)", paddingTop: 20 }}>
        <h3 className="ins-t ins-t3">Las reglas</h3>
        <dl className="ins-reglas" style={{ marginTop: 20 }}>
          {REGLAS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
        </dl>
      </div>
    </section>
  );
}
