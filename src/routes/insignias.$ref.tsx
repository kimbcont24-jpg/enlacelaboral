import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Check, CalendarX } from "lucide-react";

import { Comprobar } from "@/components/insignias/Miradas";
import { PerfilaParaEmpresas } from "@/components/insignias/Ruta";
import { Medalla } from "@/components/insignias/Sello";
import insCss from "@/components/insignias/insignias.css?url";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { DETALLE } from "@/lib/insignias-areas";
import { MESES_VIGENCIA, NIVEL_TXT, NIVEL_UMBRAL, SITUACIONES, estaVigente, infoPrueba, linkedinUrl, serieInsignia, vigenteHasta } from "@/lib/insignias-datos";
import { consultarInsignias, type EstadoInsignia } from "@/lib/insignias.functions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Verificación pública de una insignia: la abre la empresa desde el CV o la aplicación. */
export const Route = createFileRoute("/insignias/$ref")({
  loader: async ({ params }): Promise<{ insignia: EstadoInsignia | null; error: boolean }> => {
    if (!UUID.test(params.ref)) return { insignia: null, error: false };
    try {
      const [e] = await consultarInsignias([params.ref]);
      return { insignia: e && e.estado === "terminada" && e.nivel ? e : null, error: false };
    } catch {
      return { insignia: null, error: true };
    }
  },
  head: () => ({
    meta: [{ title: "Comprobar una insignia | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }],
    links: [{ rel: "stylesheet", href: insCss }],
  }),
  component: Verificar,
});

const larga = (d: Date | null) => d?.toLocaleDateString("es-DO", { timeZone: "America/Santo_Domingo", day: "numeric", month: "long", year: "numeric" }) ?? "";

function Verificar() {
  const { insignia, error } = Route.useLoaderData();
  const info = insignia ? infoPrueba(insignia.prueba) : null;

  if (!insignia || !info || !insignia.nivel) {
    return (
      <div className="ins ver min-h-screen">
        <Header />
        <main className="ins-caja pru-aviso" style={{ minHeight: "60vh" }}>
          <h1 className="ins-t ins-t2">{error ? "No pudimos comprobarla ahora" : "Esta insignia no existe"}</h1>
          <p>{error ? "No hubo respuesta del servidor. Intenta de nuevo en unos minutos." : "El enlace no corresponde a ninguna insignia ganada en Enlace Laboral. Si lo viste en un CV, pídele a la persona el enlace completo."}</p>
          <Link to="/insignias" className="ins-btn">Qué es una insignia</Link>
        </main>
        {!error && <div className="ins-caja" style={{ paddingBottom: 72 }}><Comprobar /></div>}
        <Footer />
      </div>
    );
  }

  const { prueba, nivel, version } = insignia;
  const det = DETALLE[prueba];
  const fecha = insignia.fecha ? new Date(insignia.fecha) : null;
  const vigente = estaVigente(insignia.fecha);
  const hasta = vigenteHasta(insignia.fecha);
  const quien = insignia.nombre ?? "Esta persona";

  return (
    <div className="ins ver min-h-screen" style={{ "--c": info.color, "--ct": info.tinta } as React.CSSProperties}>
      <Header />
      <main>
        <article className="ver-hoja">
          <header className="ver-cab ins-oscuro">
            <span className="ins-trazar"><Medalla prueba={prueba} nivel={nivel} size={210} oscuro /></span>
            <div>
              <p className="ver-estado" data-vencida={vigente ? undefined : ""}>{vigente ? <BadgeCheck className="size-5" aria-hidden="true" /> : <CalendarX className="size-5" aria-hidden="true" />} {vigente ? "Insignia auténtica y vigente" : "Auténtica, pero ya venció"}</p>
              <h1 className="ins-t">{info.nombre}, nivel {NIVEL_TXT[nivel]}</h1>
              <p>{version === 2
                ? `${quien} hizo una prueba en línea de ${SITUACIONES} situaciones de trabajo y ${nivel === "destacado" ? "resolvió casi todas, también las difíciles" : "resolvió bien la mayoría"}.`
                : `${quien} hizo una prueba en línea de ${insignia.items} preguntas y respondió bien ${nivel === "destacado" ? "casi todas" : "la mayoría"}.`}</p>
              <dl className="ver-datos">
                {fecha && <div><dt>Fecha</dt><dd>{larga(fecha)}</dd></div>}
                {hasta && <div><dt>{vigente ? "Vale hasta" : "Venció"}</dt><dd>{larga(hasta)}</dd></div>}
                <div><dt>Serie</dt><dd>{serieInsignia(insignia.ref)}</dd></div>
              </dl>
            </div>
          </header>

          <div className="ver-cuerpo">
            {version === 2 && (
              <section className="ver-bloque" data-dos="">
                <div>
                  <h2>Lo que hizo en la prueba</h2>
                  <ul>{det.resolvio[nivel].map((x) => <li key={x}><Check aria-hidden="true" /><span>{x}</span></li>)}</ul>
                </div>
                <div>
                  <h2>Las cuatro áreas que mira</h2>
                  <ul>{det.areas.map((a) => <li key={a.id}><span><b>{a.nombre}</b><small>{a.mira}</small></span></li>)}</ul>
                </div>
              </section>
            )}
            <section className="ver-bloque" data-fila="">
              <h2>Para confirmarlo en la entrevista</h2>
              <div>
                <ul>{det.entrevista.map((x) => <li key={x}><span>{x}</span></li>)}</ul>
              </div>
            </section>
            <section className="ver-bloque" data-fila="">
              <h2>Cómo se calificó</h2>
              <div>
                {version === 2
                  ? <p>Cuatro situaciones por área: una fácil, dos medianas y una difícil, igual para todas las personas. La corrige el sistema, tiene reloj y se anula si la persona sale de la pantalla más de tres veces. El nivel {NIVEL_TXT[nivel]} pide {NIVEL_UMBRAL[nivel]}.</p>
                  : <p>Salió de la primera versión de la prueba, con {insignia.items} preguntas y reloj. Pedía {nivel === "destacado" ? "85" : "70"} % o más de respuestas correctas. Desde finales de diciembre de 2026 la prueba es más completa, con {SITUACIONES} situaciones en cuatro áreas.</p>}
              </div>
            </section>
            <section className="ver-bloque" data-fila="">
              <h2>Lo que no dice</h2>
              <div>
                <p>No es un curso, un título ni un certificado de estudios, y no reemplaza la entrevista ni las referencias. La prueba se hace en línea y sin supervisión, así que tampoco asegura quién la respondió. Mira una sola habilidad y vale {MESES_VIGENCIA} meses.</p>
              </div>
            </section>
          </div>
          <PerfilaParaEmpresas />
        </article>
        <p className="ins-caja" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 28px", paddingBottom: 56, textAlign: "center" }}>
          <Link to="/insignias" className="ins-enlace">Cómo funcionan las insignias</Link>
          {vigente && insignia.fecha && <a href={linkedinUrl({ ref: insignia.ref, prueba, nivel, fecha: insignia.fecha })} target="_blank" rel="noopener noreferrer" className="ins-enlace">¿Es tuya? Agrégala a LinkedIn</a>}
        </p>
      </main>
      <Footer />
    </div>
  );
}
