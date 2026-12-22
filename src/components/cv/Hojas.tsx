import { Fragment, type CSSProperties, type ReactNode } from "react";

import "@/fuentes/cv/letras-cv.css";
import "./hojas.css";
import { emisorTxt, esInsignia, infoPrueba, NIVEL_TXT, serieInsignia, verificarUrl } from "@/lib/insignias-datos";
import { lineasLogros, type CV } from "@/lib/cv";
import { colorDe, disenoDe, letrasDe, ordenDe, TITULOS, type Bloque, type Color, type Fuente, type Plantilla } from "@/lib/cv-disenos";

export { COLORES, FUENTES, PLANTILLAS, type Color, type Fuente, type Plantilla } from "@/lib/cv-disenos";

/*
 * Reglas de estas hojas (de ellas dependen el PDF y el corte de página):
 * - Todo adorno es un elemento real con fondo o borde sólido. Nada de ::before, imágenes, sombras ni transparencias.
 * - El orden del código es el orden de lectura (así lo leen los filtros de las empresas).
 * - `data-b` marca lo que no se puede partir entre dos páginas; `data-b="c"` va siempre con lo que sigue.
 * - Medidas: letra con --f y espacios con --u (los calcula Pagina.tsx para llenar la hoja).
 */

type Datos = ReturnType<typeof preparar>;
function preparar(cv: CV) {
  const lista = (t: string) => t.split(",").map((h) => h.trim()).filter(Boolean);
  const linkedin = cv.linkedin.trim();
  return {
    nombre: cv.nombre.trim() || "Tu nombre",
    puesto: cv.puesto.trim(),
    contacto: [
      cv.telefono.trim() && { t: cv.telefono.trim(), k: "Teléfono" },
      cv.correo.trim() && { t: cv.correo.trim(), k: "Correo", href: /^\S+@\S+\.\S+$/.test(cv.correo.trim()) ? `mailto:${cv.correo.trim()}` : undefined },
      cv.ciudad.trim() && { t: cv.ciudad.trim(), k: "Ciudad" },
      linkedin && { t: linkedin.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, ""), k: "LinkedIn", href: /linkedin\.com\//i.test(linkedin) ? (/^https?:/i.test(linkedin) ? linkedin : `https://${linkedin}`) : undefined },
    ].filter(Boolean) as { t: string; k: string; href?: string }[],
    hab: lista(cv.habilidades),
    idiomas: lista(cv.idiomas),
    exp: cv.experiencia.filter((e) => e.puesto.trim() || e.empresa.trim()),
    edu: cv.educacion.filter((e) => e.titulo.trim()),
    cursos: (cv.cursos ?? []).filter((c) => c.nombre.trim()),
    insignias: (cv.insignias ?? []).filter(esInsignia),
    licencia: cv.licencia.trim(), disponibilidad: cv.disponibilidad.trim(), referencias: cv.referencias,
    resumen: cv.resumen.trim(),
    vacio: !cv.nombre && !cv.resumen && !cv.experiencia.some((e) => e.puesto.trim()),
  };
}
const fechas = (d: string, h: string) => [d.trim(), h.trim() || (d.trim() ? "Actualidad" : "")].filter(Boolean).join(" – ");

function Contacto({ d, sep = true, etiquetas = false }: { d: Datos; sep?: boolean; etiquetas?: boolean }) {
  if (!d.contacto.length) return null;
  return (
    <ul className="cvh-contacto">
      {d.contacto.map((x, i) => (
        <li key={x.k} data-b="">{etiquetas && <span className="cvh-etq">{x.k}</span>}{x.href ? <a href={x.href} tabIndex={-1} data-enlace="">{(x.t.match(/[^/@]+[/@]?|[/@]/g) ?? [x.t]).map((q, k) => <Fragment key={k}>{k > 0 && <wbr />}{q}</Fragment>)}</a> : <span>{x.t}</span>}{sep && i < d.contacto.length - 1 && <span className="cvh-sep">|</span>}</li>
      ))}
    </ul>
  );
}

function Lista({ items }: { items: string[] }) {
  return <ul className="cvh-lista">{items.map((x, i) => <li key={i} data-b={items.length > 2 && i === items.length - 2 ? "c" : ""}><span className="cvh-punto">•</span><span>{x}</span></li>)}</ul>;
}

/** Qué secciones tienen contenido. */
function hay(b: Bloque, d: Datos, datosArriba: boolean): boolean {
  switch (b) {
    case "perfil": return !!d.resumen;
    case "exp": return d.exp.length > 0;
    case "edu": return d.edu.length > 0;
    case "cursos": return d.cursos.length > 0;
    case "hab": return d.hab.length > 0;
    case "insignias": return d.insignias.length > 0;
    case "idiomas": return d.idiomas.length > 0;
    case "otros": return (!datosArriba && !!(d.licencia || d.disponibilidad)) || !!d.referencias;
  }
}

function Contenido({ b, d, plantilla, datosArriba }: { b: Bloque; d: Datos; plantilla: Plantilla; datosArriba: boolean }): ReactNode {
  if (b === "perfil") return <p className="cvh-perfil" data-b="">{d.resumen}</p>;
  if (b === "exp") return d.exp.map((e, i) => {
    const logros = lineasLogros(e.logros), f = fechas(e.desde, e.hasta);
    const empresaPrimero = plantilla === "academico" && !!e.empresa.trim();
    const [uno, dos] = empresaPrimero ? [e.empresa, e.puesto] : [e.puesto || e.empresa, e.puesto ? e.empresa : ""];
    return (
      <div key={i} className="cvh-item">
        {plantilla === "linea" && <span className="cvh-nodo" />}
        <div className="cvh-cab" data-b={logros.length ? "c" : ""}>
          <div className="cvh-fila"><h4>{uno}{plantilla === "compacto" && dos && ","}</h4>{plantilla === "compacto" && dos && <span className="cvh-empresa">{dos}</span>}{f && <span className="cvh-fecha">{f}</span>}</div>
          {plantilla !== "compacto" && dos && <p className="cvh-empresa">{dos}</p>}
        </div>
        {logros.length === 1 ? <p className="cvh-logro" data-b="">{logros[0]}</p> : logros.length > 1 && <Lista items={logros} />}
      </div>
    );
  });
  if (b === "edu") return d.edu.map((e, i) => (
    <div key={i} className="cvh-item cvh-edu" data-b={d.edu.length < 4 && i < d.edu.length - 1 ? "c" : ""}>
      {plantilla === "linea" && <span className="cvh-nodo" />}
      <div className="cvh-fila"><h4>{e.titulo}{plantilla === "compacto" && e.centro && ","}</h4>{plantilla === "compacto" && e.centro && <span className="cvh-empresa">{e.centro}</span>}{e.anio && <span className="cvh-fecha">{e.anio}</span>}</div>
      {plantilla !== "compacto" && e.centro && <p className="cvh-empresa">{e.centro}</p>}
    </div>
  ));
  if (b === "cursos") return <ul className="cvh-cursos">{d.cursos.map((c, i) => <li key={i} data-b=""><b>{c.nombre}</b>{(c.centro.trim() || c.anio.trim()) && <span className="cvh-gris">{[c.centro.trim(), c.anio.trim()].filter(Boolean).map((x) => `, ${x}`).join("")}</span>}</li>)}</ul>;
  if (b === "hab") return <Lista items={d.hab} />;
  if (b === "idiomas") return <p data-b="">{d.idiomas.join(", ")}</p>;
  if (b === "insignias") return <><ul className="cvh-cursos">{d.insignias.map((i) => <li key={i.ref} data-b=""><b>{infoPrueba(i.prueba)?.nombre}</b><span className="cvh-gris">, nivel {NIVEL_TXT[i.nivel].toLowerCase()}. {emisorTxt(i)}, serie <a href={verificarUrl(i.ref)}>{serieInsignia(i.ref)}</a></span></li>)}</ul><p className="cvh-nota" data-b="">Se comprueban con la serie en enlacelaboralrd.com/insignias</p></>;
  return (
    <ul className="cvh-cursos">
      {!datosArriba && d.disponibilidad && <li data-b=""><b>Disponibilidad:</b> {d.disponibilidad}</li>}
      {!datosArriba && d.licencia && <li data-b=""><b>Licencia de conducir:</b> {d.licencia}</li>}
      {d.referencias && <li data-b="">Referencias disponibles a solicitud.</li>}
    </ul>
  );
}

function Secciones({ bloques, d, plantilla, datosArriba = false }: { bloques: Bloque[]; d: Datos; plantilla: Plantilla; datosArriba?: boolean }) {
  return <>{bloques.filter((b) => hay(b, d, datosArriba)).map((b) => (
    <section key={b} className={`cvh-sec cvh-${b}`}>
      <div className="cvh-tit" data-b="c"><h3>{TITULOS[b]}</h3></div>
      <div className="cvh-cont"><Contenido b={b} d={d} plantilla={plantilla} datosArriba={datosArriba} /></div>
    </section>
  ))}</>;
}

const LADO: Bloque[] = ["hab", "idiomas", "otros"];

export function HojaCV({ cv, plantilla, color, fuente = "s" }: { cv: CV; plantilla: Plantilla; color: Color; fuente?: Fuente }) {
  const d = preparar(cv);
  const { c, suave } = colorDe(color);
  const letras = letrasDe(plantilla, fuente);
  const def = disenoDe(plantilla);
  const estilo = { "--c": c, "--suave": suave, "--fc": letras.cuerpo.css, "--ft": letras.titulos.css, "--nk": Math.max(0.72, Math.min(1, 24 / d.nombre.length)) } as CSSProperties;
  const orden = ordenDe(plantilla, cv.formacionPrimero);
  const aviso = d.vacio && <p className="cvh-aviso">Llena el formulario y tu CV aparece aquí al instante.</p>;
  const nombre = <h2 className="cvh-nombre" data-b="">{d.nombre}</h2>;
  const puesto = d.puesto && <p className="cvh-puesto" data-b=""><span>{d.puesto}</span></p>;
  const hoja = (contenido: ReactNode) => <article lang="es" className={`cv-hoja cvh cvh-d-${def.id}`} style={estilo}>{contenido}</article>;

  if (plantilla === "moderno") return hoja(
    <div className="cvh-grid">
      <div className="cvh-main"><header className="cvh-cabeza">{nombre}{puesto}</header>{aviso}<Secciones bloques={orden.filter((b) => !LADO.includes(b))} d={d} plantilla={plantilla} /></div>
      <aside className="cvh-lado">
        {d.contacto.length > 0 && <section className="cvh-sec"><div className="cvh-tit" data-b="c"><h3>Contacto</h3></div><Contacto d={d} sep={false} etiquetas /></section>}
        <Secciones bloques={LADO} d={d} plantilla={plantilla} />
      </aside>
    </div>,
  );
  if (plantilla === "nordico" || plantilla === "creativo") return hoja(
    <>
      <header className="cvh-cabeza"><div className="cvh-id">{nombre}{puesto}</div><div className="cvh-ct"><Contacto d={d} sep={plantilla === "nordico"} /></div></header>
      <div className="cvh-grid">
        <div className="cvh-main">{aviso}<Secciones bloques={orden.filter((b) => !LADO.includes(b))} d={d} plantilla={plantilla} /></div>
        <aside className="cvh-lado"><Secciones bloques={LADO} d={d} plantilla={plantilla} /></aside>
      </div>
    </>,
  );

  // Técnico: lo que se pregunta primero en un puesto operativo va arriba.
  const datosArriba = plantilla === "tecnico" && !!(d.disponibilidad || d.licencia);
  const partes = d.nombre.split(/\s+/);
  return hoja(
    <>
      <header className="cvh-cabeza">
        {plantilla === "minimal" && partes.length > 1 ? <h2 className="cvh-nombre" data-b="">{partes[0]} <b>{partes.slice(1).join(" ")}</b></h2> : nombre}
        {puesto}
        <Contacto d={d} />
        {datosArriba && <dl className="cvh-datos" data-b="">{d.disponibilidad && <div><dt>Disponibilidad</dt><dd>{d.disponibilidad}</dd></div>}{d.licencia && <div><dt>Licencia de conducir</dt><dd>{d.licencia}</dd></div>}</dl>}
      </header>
      <div className="cvh-main">{aviso}<Secciones bloques={orden} d={d} plantilla={plantilla} datosArriba={datosArriba} /></div>
    </>,
  );
}
