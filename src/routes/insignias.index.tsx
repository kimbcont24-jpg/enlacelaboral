import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Catalogo } from "@/components/insignias/Catalogo";
import { Ficha } from "@/components/insignias/Ficha";
import { Mesa } from "@/components/insignias/Mesa";
import { Miradas } from "@/components/insignias/Miradas";
import { PorDentro } from "@/components/insignias/PorDentro";
import { Puente } from "@/components/insignias/Ruta";
import { MARCAS, Medalla } from "@/components/insignias/Sello";
import { Vitrina } from "@/components/insignias/Vitrina";
import insCss from "@/components/insignias/insignias.css?url";
import { iniciarFx } from "@/lib/fx-pagina";
import { MESES_VIGENCIA, PRUEBAS, SITUACIONES, guardarInsignia, infoPrueba, leerPendientes, quitarPendiente, useInsignias, type PruebaInsignia } from "@/lib/insignias";
import { consultarInsignias, pruebasActivas } from "@/lib/insignias.functions";
import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { SITIO } from "@/lib/vacantes";

type Css = React.CSSProperties & Record<`--${string}`, string | number>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NO_DICE: [string, string][] = [
  ["Que hizo un curso", "Aquí no se dan clases. La prueba mira lo que la persona ya sabe."],
  ["Que tiene un título", "Eso lo dan una universidad, un instituto o INFOTEP."],
  ["Que tiene experiencia", "Eso se ve en su CV y en sus referencias."],
  ["Que es la persona para el puesto", "Eso lo decide la empresa después de conocerla."],
];

const PREGUNTAS: [string, string][] = [
  ["¿Esto es un curso?", "No. Es una prueba en línea que dura unos minutos. No enseña ni certifica estudios: mira cómo resuelves situaciones de trabajo y te dice qué practicar. No reemplaza un título ni un certificado de INFOTEP."],
  ["¿Cuánto cuesta?", "Nada. Las pruebas y las insignias son gratis para quien busca empleo."],
  ["¿Qué quiere decir que se puede comprobar?", "Cada insignia tiene una serie y un enlace con el nivel, la fecha y el primer nombre de quien la ganó. Si alguien inventa una en su CV, no aparece en nuestros registros. Lo que no comprobamos es quién estaba frente a la pantalla, porque la prueba se hace en línea."],
  ["¿Y si no me va bien?", "Ninguna empresa lo ve. No sale en tu CV ni en tus aplicaciones, y tú te quedas con el resultado por área para saber qué practicar. Puedes repetirla."],
  ["¿Quién ve mi resultado?", "Tú lo ves completo. Las empresas solo ven la insignia que ganaste, con tu primer nombre, el nivel y la fecha. El equipo de Enlace Laboral puede verlo para dar soporte y evitar abusos, como explica la página de privacidad."],
  ["¿Puedo hacerla desde el celular?", "Sí, está pensada para el celular. Tu avance se guarda solo: si se te va el internet, vuelves a abrir el enlace y sigues donde ibas, mientras quede tiempo."],
  ["Ya tenía una insignia de antes. ¿Todavía sirve?", `Sí, hasta que cumpla ${MESES_VIGENCIA} meses. En su página se aclara que salió de la prueba anterior, que tenía 12 preguntas. Si haces la nueva, se queda el nivel más alto.`],
  ["¿Sirve para aplicar a cualquier vacante?", "Puedes aplicar con insignia o sin ella. Tenerla no te asegura el puesto. Le da a quien recluta algo concreto que mirar cuando dices que sabes hacer algo."],
];

export const Route = createFileRoute("/insignias/")({
  validateSearch: (s: Record<string, unknown>): { insignia?: string; prueba?: PruebaInsignia } => ({
    ...(typeof s["insignia"] === "string" && UUID.test(s["insignia"]) ? { insignia: s["insignia"] } : {}),
    ...(typeof s["prueba"] === "string" && infoPrueba(s["prueba"]) ? { prueba: s["prueba"] as PruebaInsignia } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Insignias de habilidad: demuestra lo que sabes hacer | Enlace Laboral" },
      { name: "description", content: "Resuelve 16 situaciones de trabajo y gana una insignia que la empresa puede comprobar. Servicio al cliente, Excel, inglés, almacén, caja y más. Gratis y desde el celular." },
      { property: "og:title", content: "Demuestra lo que sabes hacer | Insignias de Enlace Laboral" },
      { property: "og:description", content: "16 situaciones de trabajo por habilidad. Si te va bien, tu insignia sale en tu CV y la empresa la puede comprobar." },
      ...metaImagen(imagenPagina("insignias"), "Insignias de habilidad de Enlace Laboral. Pruebas gratis con situaciones de trabajo."),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/insignias` }, { rel: "stylesheet", href: insCss }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: PREGUNTAS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }).replace(/</g, "\\u003c") }],
  }),
  component: PaginaInsignias,
});

function PaginaInsignias() {
  const { insignia: refRegreso, prueba: pruebaPedida } = Route.useSearch();
  const { ganadas, pendientes, resultados, listo } = useInsignias();
  const [disponibles, setDisponibles] = useState<PruebaInsignia[]>(() => PRUEBAS.map((p) => p.id));
  const [elegida, setElegida] = useState<PruebaInsignia | null>(null);
  const [nueva, setNueva] = useState<string | null>(null);
  const [revisando, setRevisando] = useState(false);
  const [aciertos, setAciertos] = useState(0);
  const raiz = useRef<HTMLDivElement>(null);
  const revisado = useRef(false);
  const navigate = Route.useNavigate();

  useEffect(() => { void pruebasActivas().then(setDisponibles); }, []);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);

  // Pruebas pendientes (o la que viene en el enlace): se consulta cómo quedaron y las ganadas pasan al CV.
  const revisar = useCallback(async (avisar: boolean) => {
    const refs = [...new Set([...(refRegreso ? [refRegreso] : []), ...leerPendientes().map((p) => p.ref)])].slice(0, 20);
    if (!refs.length) return;
    setRevisando(true);
    try {
      let vista: string | null = null, alguna = false;
      for (const e of await consultarInsignias(refs)) {
        if (e.estado === "terminada") {
          alguna = true;
          quitarPendiente(e.ref);
          if (e.nivel) {
            guardarInsignia({ ref: e.ref, prueba: e.prueba, nivel: e.nivel, fecha: e.fecha ?? new Date().toISOString(), emisor: "enlace" });
            vista = e.ref;
          }
        } else if (e.estado === "vencida" || e.estado === "cancelada") quitarPendiente(e.ref);
      }
      if (vista) { setNueva(vista); requestAnimationFrame(() => document.getElementById("vitrina")?.scrollIntoView({ behavior: "smooth", block: "center" })); }
      else if (avisar) toast(alguna ? "Esa prueba no dio insignia. Puedes repetirla cuando quieras." : "Todavía no vemos la prueba terminada. Si ya la entregaste, espera un minuto y revisa otra vez.");
    } catch (err) {
      if (avisar) toast.error(err instanceof Error ? err.message : "No se pudo revisar ahora.");
    } finally {
      setRevisando(false);
    }
  }, [refRegreso]);

  useEffect(() => {
    if (!listo || revisado.current) return;
    revisado.current = true;
    void revisar(false);
    if (refRegreso) window.history.replaceState(null, "", "/insignias");
  }, [listo, refRegreso, revisar]);

  // Viene desde una vacante («Este puesto pide…») o de Nexa: se abre esa prueba directo. Al cerrarla se limpia el enlace.
  useEffect(() => { if (pruebaPedida && listo && !refRegreso) setElegida(pruebaPedida); }, [pruebaPedida, listo, refRegreso]);

  const cerrar = useCallback(() => {
    setElegida(null);
    if (pruebaPedida) void navigate({ search: {}, replace: true, resetScroll: false });
  }, [navigate, pruebaPedida]);

  return (
    <div ref={raiz} className="ins min-h-screen">
      <Header />
      <main style={{ background: "var(--tinta)" }}>
        {/* 1. Portada: el aro se traza marca por marca y cada acierto en la mesa enciende una */}
        <section data-fx-stack-first className="ins-portada ins-oscuro">
          <svg className="ins-aro" viewBox="0 0 120 120" aria-hidden="true">
            {MARCAS.map(({ a0, a1 }, i) => {
              const p = (g: number) => { const t = (g * Math.PI) / 180; return `${(60 + 50 * Math.cos(t)).toFixed(3)},${(60 + 50 * Math.sin(t)).toFixed(3)}`; };
              // Se encienden desde las 7 (abajo a la izquierda), que es la parte que se ve detrás de la mesa.
              const orden = (i - 9 + SITUACIONES) % SITUACIONES;
              return <path key={i} d={`M${p(a0)}A50,50 0 0 1 ${p(a1)}`} data-on={orden < aciertos} style={{ "--k": orden } as Css} />;
            })}
          </svg>
          <div className="ins-caja ins-portada-red">
            <div className="ins-portada-texto">
              <h1 className="ins-t">Demuestra lo que sabes hacer</h1>
              <p>Escoge una habilidad y resuelve {SITUACIONES} situaciones como las del trabajo. Si te va bien, ganas una insignia para tu CV que la empresa puede comprobar.</p>
              <p>Es gratis. No es un curso ni un título: dice qué resolviste, con fecha y nivel.</p>
              <div className="ins-acciones">
                <a href="#pruebas" className="ins-btn">Escoger mi prueba</a>
                <a href="#como-esta-hecha" className="ins-enlace">Mira cómo está hecha</a>
              </div>
            </div>
            <Mesa disponibles={disponibles} onHacer={setElegida} onAcierto={setAciertos} />
          </div>
        </section>

        <div data-fx-stack className="ins-hoja">
          {/* 2. Lo que la persona ya tiene */}
          <Vitrina ganadas={ganadas} pendientes={pendientes} resultados={resultados} nueva={nueva} revisando={revisando} onRevisar={() => void revisar(true)} onElegir={setElegida} />

          {/* 3. Las pruebas: las filas cambian de lugar según el trabajo que busca */}
          <Catalogo disponibles={disponibles} ganadas={ganadas} pendientes={pendientes} onElegir={setElegida} />

          {/* 4. La tabla de situaciones se convierte en la insignia */}
          <PorDentro />

          {/* 5. Lo que dice y lo que no: los supuestos se tachan al bajar */}
          <section className="ins-seccion ins-caja ins-dice" aria-labelledby="t-dice">
            <div>
              <h2 id="t-dice" className="ins-t ins-t2">Lo que dice una insignia</h2>
              <div style={{ marginTop: 30 }}><Medalla prueba="excel_word" nivel="destacado" size={156} /></div>
              <p className="ins-dice-si">Esta persona resolvió casi todas las situaciones de Excel y Word de una prueba en línea.</p>
              <p style={{ margin: "14px 0 0", color: "var(--gris)" }}>Eso, la fecha y un enlace para comprobarlo. Nada más.</p>
            </div>
            <div>
              <h2 className="ins-t ins-t3" style={{ marginTop: 8 }}>Lo que no dice</h2>
              <ul data-scrub="steps" className="ins-dice-no">
                {NO_DICE.map(([t, d], i) => <li key={t} style={{ "--i": i } as Css}><b>{t}</b><span>{d}</span></li>)}
              </ul>
            </div>
          </section>

          {/* 6. El mismo resultado visto por la persona y por la empresa */}
          <Miradas />

          {/* 7. De una habilidad a la persona completa */}
          <Puente />

          {/* 8. Preguntas */}
          <section className="ins-seccion ins-caja ins-preguntas" aria-labelledby="t-preguntas">
            <h2 id="t-preguntas" className="ins-t ins-t2">Lo que más preguntan</h2>
            <div>{PREGUNTAS.map(([q, a]) => <details key={q} name="ins-preguntas"><summary>{q}</summary><p>{a}</p></details>)}</div>
          </section>

          {/* 9. Cierre: las ocho caen en su sitio */}
          <section className="ins-cierre ins-seccion" aria-labelledby="t-cierre">
            <div className="ins-caja">
              <h2 id="t-cierre" className="ins-t ins-t2">Escoge una y empieza</h2>
              <ul data-fx-seen className="ins-ocho">
                {PRUEBAS.filter((p) => disponibles.includes(p.id)).map((p, i) => (
                  <li key={p.id} style={{ "--i": i } as Css}><button type="button" onClick={() => setElegida(p.id)}><span><Medalla prueba={p.id} size={92} /></span><span>{p.corto}</span></button></li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </main>
      <Footer />
      <Ficha prueba={elegida} onCerrar={cerrar} />
    </div>
  );
}
