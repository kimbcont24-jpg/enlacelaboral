import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck } from "lucide-react";

import { DueloNombre } from "@/components/site/DueloNombre";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { SILUETA } from "@/components/inicio/isla";
import { SECCIONES_ENLACE } from "@/lib/menu-sitio";
import type { ConteosInicio, Cuenta, FeriaInicio, ArticuloInicio, ObservatorioInicio, PaquetePortada } from "@/lib/paquete-portada";
import { useAhora } from "@/lib/reloj";
import { cn } from "@/lib/utils";

/**
 * Los tramos del inicio que van después de las vacantes (22 dic 2026). Todos comparten lo mismo: fondo del sitio sin cajas,
 * un dato útil y un camino claro. El hilo (ver hilo.ts) pasa por ellos en orden: cada <Tramo> le dice cuál es con `h`.
 * Los números vienen contados desde el servidor (lib/paquete-portada); si alguno falta, se muestra el texto sin el número.
 */
const n = (x: number) => x.toLocaleString("es-DO");
const vacantes = (x: number) => `${n(x)} ${x === 1 ? "vacante" : "vacantes"}`;

export function Tramo({ h, id, className, children, ...resto }: { h: string; id?: string; className?: string; children: ReactNode; "aria-labelledby"?: string; style?: CSSProperties }) {
  return <section id={id} data-h={h} className={cn("ini-tramo", className)} {...resto}><svg className="ini-hilo" aria-hidden="true" />{children}</section>;
}

// ── Ferias de empleo ─────────────────────────────────────────────────────────────────────────────
const RD = "America/Santo_Domingo";
const parteFecha = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString("es-DO", { ...o, timeZone: RD }).replace(".", "");
const diaNumero = (t: number | string) => Math.floor((new Date(t).getTime() - 4 * 3600e3) / 864e5);
/** «Hoy», «Mañana», «En 5 días», según el día de aquí (no el del servidor). */
const cuando = (iso: string, ahora: number) => { const d = diaNumero(iso) - diaNumero(ahora); return d <= 0 ? "Hoy" : d === 1 ? "Mañana" : d <= 45 ? `En ${d} días` : ""; };
/** Si el título ya trae a quien la organiza («Jornada de entrevistas: Empresa X (…)»), se queda con lo primero: el nombre va debajo. */
const sinQuien = (titulo: string, quien: string) => { const i = titulo.toLowerCase().indexOf(quien.toLowerCase()); return i > 6 ? titulo.slice(0, i).replace(/[\s:,·(–-]+$/, "") : titulo; };
/** Ciudades de referencia en el mapa (en % del dibujo). Se quitan si quedan encima de la feria. */
const CIUDADES: [string, number, number, string?][] = [["Santiago", 35.7, 22], ["Punta Cana", 95.6, 53, "izq"], ["Santo Domingo", 55.9, 61.1]];

export function FeriasTramo({ ferias }: { ferias: FeriaInicio[] | null }) {
  const ahora = useAhora();
  const proximas = (ferias ?? []).filter((f) => diaNumero(f.fecha) >= diaNumero(ahora));
  const [una] = proximas;
  const lugar = (x: number, y: number) => ({ "--x": x, "--y": y }) as CSSProperties;
  return (
    <Tramo h="fer" className="ini-fer" aria-labelledby="t-ferias">
      <div className="ini-c">
        <div className="ini-isla" data-hilo="isla">
          <svg viewBox="160 25 810 566" aria-hidden="true"><path d={SILUETA} /></svg>
          {CIUDADES.filter(([, x, y]) => !una || Math.hypot(x - una.x, (y - una.y) * 0.7) > 12).map(([c, x, y, lado]) => <span key={c} className={lado} style={lugar(x, y)}><em>{c}</em></span>)}
          {una && <span className="faro" style={lugar(una.x, una.y)}><em>{una.provincia}</em></span>}
        </div>
        <div className="ini-fer-t">
          <h2 id="t-ferias" className="ini-h2">Ferias de empleo</h2>
          <p className="ini-bajada">Lleva tu CV y habla con la empresa en persona.</p>
          {proximas.length > 0 ? (
            <ul className="ini-fechas">
              {proximas.map((f) => (
                <li key={f.id}>
                  <Link to="/jornadas/$id" params={{ id: f.id }}>
                    <span className="ini-dia">{parteFecha(f.fecha, { day: "numeric" })}<small>{parteFecha(f.fecha, { month: "short" })}</small></span>
                    <span><strong>{sinQuien(f.titulo, f.quien)}</strong><small>{[cuando(f.fecha, ahora), `${f.quien}, ${f.provincia}`].filter(Boolean).join(" · ")}</small></span>
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : ferias ? <p className="mt-4 text-[1.05rem]">Ahora mismo no hay una con fecha confirmada. Te avisamos por correo cuando salga la próxima.</p> : null}
          <p className="ini-dos-enlaces"><Link to="/jornadas" className="ini-ir">Ver el mapa de ferias</Link><Link to="/jornadas" hash="alertas" className="ini-ir">Avísame si hay una cerca</Link></p>
        </div>
      </div>
    </Tramo>
  );
}

// ── Secciones Enlace ─────────────────────────────────────────────────────────────────────────────
/** Salen de lib/menu-sitio, igual que en el menú: una sección nueva aparece aquí sola. */
const PARADAS = SECCIONES_ENLACE.opciones.filter((o) => o.to !== "/emprende");

export function SeccionesTramo({ conteos }: { conteos: ConteosInicio | undefined }) {
  return (
    <Tramo h="par" className="ini-par" aria-labelledby="t-secciones">
      <div className="ini-c">
        <h2 id="t-secciones" className="ini-h2">Secciones Enlace</h2>
        <p className="ini-bajada">Por sector y por nivel del puesto.</p>
        <ul className="ini-paradas" data-hilo="paradas">
          {PARADAS.map((o) => {
            const cuantas = conteos?.secciones[o.to] ?? 0;
            return (
              <li key={o.to} style={{ "--k": o.color } as CSSProperties}>
                <Link to={o.to}><i><o.icono aria-hidden="true" /></i><span>{o.corto ?? o.label}</span><b>{cuantas >= 10 ? vacantes(cuantas) : o.pie ?? "Ver"}</b></Link>
              </li>
            );
          })}
        </ul>
      </div>
    </Tramo>
  );
}

// ── Empleos por área, nivel y provincia ──────────────────────────────────────────────────────────
type Reparto = "area" | "nivel" | "provincia";
const REPARTOS: [Reparto, string][] = [["area", "Área"], ["nivel", "Nivel"], ["provincia", "Provincia"]];

export function ExploraTramo({ conteos, total }: { conteos: ConteosInicio | undefined; total: number }) {
  const [vista, setVista] = useState<Reparto>("area");
  const [cambio, setCambio] = useState(false);
  // Las barras cambian de sitio: el hilo vuelve a medir por dónde van las ramas.
  useEffect(() => { if (cambio) window.dispatchEvent(new Event("inicio:medir")); }, [vista, cambio]);
  const lista: Cuenta[] = conteos ? { area: conteos.areas, nivel: conteos.niveles, provincia: conteos.provincias }[vista] : [];
  const resto = !conteos || vista === "nivel" ? 0 : vista === "area" ? conteos.otrasAreas[1] : conteos.otrasProvincias;
  const mayor = Math.max(1, lista[0]?.[1] ?? 1);
  // Dos columnas en computadora: las que quedan a la izquierda crecen hacia el centro, de donde sale el hilo.
  const filas = lista.length + (resto > 0 ? 1 : 0) + 1, mitad = Math.ceil(filas / 2);
  const ancho = (x: number) => ({ "--p": ((x / mayor) * 100).toFixed(1) }) as CSSProperties;
  if (!conteos) return null;
  return (
    <Tramo h="exp" className="ini-exp" aria-labelledby="t-explora">
      <div className="ini-c">
        <div className="ini-exp-h" data-hilo="exp-h">
          <h2 id="t-explora" className="ini-h2">{total > 0 ? `${n(total)} empleos` : "Empleos"} por {vista === "area" ? "área" : vista}</h2>
          <div role="group" aria-label="Cómo repartir los empleos" className="ini-pest">
            {REPARTOS.map(([v, t]) => <button key={v} type="button" aria-pressed={vista === v} onClick={() => { setVista(v); setCambio(true); }}>{t}</button>)}
          </div>
        </div>
        <ul key={vista} className={cn("ini-ramas", cambio && "crece")} data-hilo="ramas" style={{ "--n": mitad } as CSSProperties}>
          {lista.map(([t, c, slug], i) => <li key={slug} className={i < mitad ? "izq" : undefined} style={ancho(c)}><Link to="/empleos/$slug" params={{ slug }}><span>{t}</span><b>{n(c)}</b></Link></li>)}
          {resto > 0 && <li className="resto"><Link to="/explorar" search={{ ver: vista === "area" ? "area" : "provincia" }}><span>{vista === "area" ? `Las otras ${conteos.otrasAreas[0]} áreas` : "Las demás provincias"}</span><b>{n(resto)}</b></Link></li>}
          <li className="estado" style={ancho(conteos.estado[0])}><Link to="/empleos/$slug" params={{ slug: "sector-publico" }}><span>En el Estado</span>{conteos.estado[1] > 0 && <small>{conteos.estado[1]} {conteos.estado[1] === 1 ? "nueva" : "nuevas"}<span className="lg"> esta semana</span></small>}<b>{n(conteos.estado[0])}</b></Link></li>
        </ul>
      </div>
    </Tramo>
  );
}

// ── Observatorio Laboral ─────────────────────────────────────────────────────────────────────────
const pesos = (x: number) => `RD$${Math.round(x).toLocaleString("es-DO")}`;

export function ObservatorioTramo({ datos }: { datos: ObservatorioInicio | null | undefined }) {
  const [anio, mes] = (datos?.mes ?? "2026-01").split("-").map(Number) as [number, number];
  const fecha = (dia: number, o: Intl.DateTimeFormatOptions) => new Date(Date.UTC(anio, mes - 1, dia, 12)).toLocaleDateString("es-DO", { ...o, timeZone: "UTC" }).replace(".", "");
  // Del mes en curso solo se dibujan los días que ya pasaron (los de adelante vienen en cero).
  const dias = datos?.dias ?? [];
  let fin = dias.length;
  if (datos?.enCurso) while (fin > 1 && !dias[fin - 1]) fin--;
  const van = dias.slice(0, fin), tope = Math.max(1, ...van), pico = van.indexOf(tope), a = Math.max(1, van.length - 1);
  const nombre = datos ? fecha(1, { month: "long" }) : "";
  return (
    <Tramo h="obs" className="ini-obs" aria-labelledby="t-observatorio">
      <div className="ini-c">
        <div className="ini-obs-t">
          <h2 id="t-observatorio" className="ini-h2">Observatorio Laboral</h2>
          <p>{datos ? <>En {nombre} {datos.enCurso ? "van" : "entraron"} <b>{n(datos.total)} vacantes nuevas</b> de {n(datos.empresas)} empresas. Solo el <b>{datos.pctSalario}{"\u00a0"}%</b> dice el sueldo{datos.p25 && datos.p75 ? <>, y la mitad de esos sueldos va de {pesos(datos.p25)} a {pesos(datos.p75)}</> : null}.</> : "Cuántas vacantes se publican cada mes en el país, qué piden y cuánto ofrecen."}</p>
          <Link to="/observatorio" className="ini-ir">Ver todos los datos del mes</Link>
        </div>
        {van.length > 2 && (
          <div className="ini-graf" data-hilo="graf" data-dias={van.join(" ")} role="img" aria-label={`Vacantes nuevas por día, del 1 al ${van.length} de ${nombre}. El día más alto fue el ${fecha(pico + 1, { weekday: "long" })} ${pico + 1}, con ${tope}.`}>
            <svg viewBox={`0 0 ${a} ${tope}`} preserveAspectRatio="none" aria-hidden="true"><path d={`M0 ${tope}L${van.map((v, i) => `${i} ${tope - v}`).join("L")}L${a} ${tope}Z`} /></svg>
            <span className="ley">Vacantes nuevas por día</span>
            <span className={cn("pico", pico / a > 0.72 && "izq")} style={{ "--x": ((pico / a) * 100).toFixed(1) } as CSSProperties}><em><b>{tope}</b>el {fecha(pico + 1, { weekday: "long" })} {pico + 1}</em></span>
            <span className="desde">1 {fecha(1, { month: "short" })}</span><span className="hasta">{datos!.enCurso ? "Hoy" : `${van.length} ${fecha(1, { month: "short" })}`}</span>
          </div>
        )}
      </div>
    </Tramo>
  );
}

// ── Empleo para todas las personas ───────────────────────────────────────────────────────────────
const PROHIBIDO = ["Edad", "Sexo", "Foto", "Estado civil", "Buena presencia"];
const CAMINOS: [id: string, titulo: string, detalle: string][] = [
  ["primer-empleo", "Mi primer empleo", "Sin pedir experiencia"], ["estudiantes", "Estudiantes", "Pasantías y medio tiempo"], ["horario-flexible", "Horario flexible", "Medio tiempo o desde casa"],
  ["discapacidad", "Personas con discapacidad", "Empresas comprometidas"], ["neurodivergencia", "Personas neurodivergentes", "Autismo, TDAH, dislexia"],
];

export function TodasTramo({ conteos }: { conteos: ConteosInicio | undefined }) {
  return (
    <Tramo h="todas" className="ini-todas ini-osc" aria-labelledby="t-para-todos">
      <div className="ini-c ini-dos">
        <div>
          <h2 id="t-para-todos" className="ini-h2">Empleo para todas las personas</h2>
          <p className="pide">Aquí está prohibido pedir:</p>
          <ul className="ini-tachar" data-hilo="tachar">{PROHIBIDO.map((t, i) => <li key={t} style={{ "--i": i } as CSSProperties}><span>{t}</span></li>)}</ul>
          <p data-hilo="programa">Revisamos cada aviso. <Link to="/empleo-para-todos" className="ini-ir">Conoce el programa</Link></p>
        </div>
        <ul className="ini-caminos">
          {CAMINOS.map(([id, t, d]) => <li key={id}><Link to="/empleo-para-todos" hash={id}><strong>{t}</strong><small>{d}</small>{conteos?.caminos[id] ? <b>{n(conteos.caminos[id])}</b> : <ArrowRight aria-hidden="true" />}</Link></li>)}
        </ul>
      </div>
    </Tramo>
  );
}

// ── Consejos, herramientas, insignias y blog ─────────────────────────────────────────────────────
type Atajo = [titulo: string, detalle: string, enlace: ReactNode];
const guia = (hash: string) => (t: ReactNode) => <Link to="/recursos" hash={hash}>{t}</Link>;
/** Los dibujos son de una sola línea: los hace el hilo al pasar. Estos quedan para quien navega sin movimiento o sin JavaScript. */
const HERRAMIENTAS: { t: string; d: string; boton: ReactNode; vista: string; dibujo: string; lee: [ReactNode, string][] }[] = [
  {
    t: "Tu CV", d: "Lo armas aquí en 5 minutos y lo bajas en PDF o Word.", boton: <Link to="/cv" className="ini-boton">Crear mi CV gratis</Link>, vista: "46 4 160 144",
    dibujo: "M50 14L50 134Q50 144 60 144L142 144Q152 144 152 134L152 44L118 8L74 8C62 8 60 22 66 32C70 40 78 46 88 46C100 46 104 24 90 22C76 20 72 46 88 46C104 46 110 58 104 66L74 66C66 66 66 84 74 84L128 84C136 84 136 102 128 102L74 102C66 102 66 120 74 120L128 120",
    lee: [[guia("cv-una-pagina")(<>En una página que se entiende en segundos <small>3 min</small></>), "a"], [guia("sin-experiencia")(<>Sin experiencia: qué poner en tu CV <small>2 min</small></>), "b"]],
  },
  {
    t: "Tus insignias", d: "Resuelve 16 situaciones de trabajo. Si te va bien, sale en tu CV.", boton: <Link to="/insignias" className="ini-boton">Ganar una insignia</Link>, vista: "52 4 160 144",
    dibujo: "M84 97L70 142L85 132L100 146L115 132L130 142L116 97M100 14C124 14 144 33 144 57C144 81 124 100 100 100C76 100 56 81 56 57C56 33 76 14 100 14M80 57L94 72L122 43",
    lee: [[<Link key="a" to="/insignias" search={{ prueba: "servicio_cliente" }}>Empieza por Servicio al cliente <small>12 min</small></Link>, "a"], [<Link key="b" to="/insignias">Excel, inglés, caja, almacén y más <small>8 pruebas</small></Link>, "b"]],
  },
  {
    t: "Tu entrevista", d: "Practica con las preguntas que más hacen aquí.", boton: <Link to="/entrevista" className="ini-boton">Practicar mi entrevista</Link>, vista: "12 4 180 144",
    dibujo: "M46 88L36 88Q16 88 16 68L16 34Q16 14 36 14L128 14Q148 14 148 34L148 68Q148 88 128 88L72 88L46 112L46 88M40 52C45 40 51 40 55 52C59 64 65 64 70 52C75 40 81 40 85 52C89 64 95 64 100 52C105 40 111 40 115 52C118 61 122 62 126 56M166 58Q186 60 186 80L186 106Q186 122 170 122L168 122L172 142L148 122L112 122Q98 122 98 106",
    lee: [[guia("hablame-de-ti")(<>«Háblame de ti» en un minuto <small>2 min</small></>), "a"], [guia("cuanto-quieres-ganar")(<>«¿Cuánto quieres ganar?» <small>2 min</small></>), "b"]],
  },
  {
    t: "Tu sueldo", d: "Mira cuánto ofrecen por tu puesto antes de decir un número.", boton: <Link to="/salarios" className="ini-boton">Ver el radar salarial</Link>, vista: "28 4 160 144",
    dibujo: "M100 8C138 8 168 38 168 76C168 114 138 144 100 144C62 144 32 114 32 76C32 38 62 8 100 8M120 54C114 40 80 40 80 57C80 77 122 72 122 94C122 114 84 114 78 98M100 30L100 122",
    lee: [[<Link key="a" to="/herramientas/salario-neto">Cuánto te llega neto al bolsillo <small>Calculadora</small></Link>, "a"], [<Link key="b" to="/herramientas">Todas las herramientas gratis <small>Ver</small></Link>, "b"]],
  },
];

export function ConsejosTramo({ cita, firma, blog }: { cita: string; firma: string; blog: ArticuloInicio[] }) {
  return (
    <Tramo h="prep" className="ini-prep" aria-labelledby="t-consejos">
      <div className="ini-c">
        <div className="ini-con-h">
          <h2 id="t-consejos" className="ini-h2">Consejos para tu <span className="ini-sub" data-hilo="sub">búsqueda<svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 9C50 3 130 2 198 6" /></svg></span></h2>
          <Link to="/recursos" className="ini-todos">Ver todos <ArrowRight aria-hidden="true" /></Link>
        </div>
        <figure className="ini-cita" data-hilo="cita">
          <i aria-hidden="true" /><i aria-hidden="true" />
          <span className="ini-aro" data-hilo="aro"><img src="/img/kimberly-contreras-132.webp" alt="" width={66} height={66} loading="lazy" decoding="async" /><BadgeCheck aria-hidden="true" /></span>
          <div><blockquote>{cita.split(/\s+/).filter(Boolean).map((p, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{p} </span>)}</blockquote><figcaption>{firma}</figcaption></div>
        </figure>
        <ul className="ini-pasos" data-hilo="pasos">
          {HERRAMIENTAS.map((x) => (
            <li key={x.t}>
              <div className="ini-dib" data-hilo="dib"><svg viewBox={x.vista} preserveAspectRatio="xMinYMid meet" aria-hidden="true"><path d={x.dibujo} /></svg></div>
              <h3>{x.t}</h3><p>{x.d}</p>{x.boton}
              <ul>{x.lee.map(([e, k]) => <li key={k}>{e}</li>)}</ul>
            </li>
          ))}
        </ul>
        <div className="ini-blog" data-hilo="blog">
          <div><h3>Blog «Entre líneas»</h3><Link to="/blog" className="ini-ir">Ver todos los artículos</Link></div>
          <ul>{blog.map((a) => <li key={a.slug}><Link to="/blog/$slug" params={{ slug: a.slug }}><strong>{a.titulo}</strong><small>{a.tema}, {a.min} min</small></Link></li>)}</ul>
        </div>
      </div>
    </Tramo>
  );
}

// ── Duelo de empresas y sección para empresas ────────────────────────────────────────────────────
export function DueloTramo({ duelos }: { duelos: PaquetePortada["duelos"] }) {
  // La página trae varios; al abrir se escoge uno, para que cambien en cada visita.
  const [cual, setCual] = useState(0);
  useEffect(() => { if (duelos.length > 1) setCual(Math.floor(Math.random() * duelos.length)); }, [duelos.length]);
  const d = duelos[cual] ?? duelos[0];
  if (!d) return null;
  return (
    <Link to="/duelo" data-hilo="duelo" className="ini-duelo group">
      <span className="due-arena ini-arena" aria-hidden="true">
        {[d[0], d[1]].map((nombre, i) => <span key={i} className={`due-lado ${i ? "due-b" : "due-a"}`}><span className="due-cont"><span><DueloNombre nombre={nombre} /><span className="due-sector">{d[2]}</span></span></span></span>)}
        <span className="due-vs font-display">VS</span>
      </span>
      <span className="ini-duelo-pie"><span className="ini-c">
        <span><strong>¿Dónde prefieres trabajar?</strong><small>Duelo de empresas: 10 rondas en un minuto y sale tu top 3.</small></span>
        <em>Jugar <ArrowRight aria-hidden="true" /></em>
      </span></span>
    </Link>
  );
}

export function EmpresasTramo({ conteos }: { conteos: ConteosInicio | undefined }) {
  const podio = conteos?.podio ?? [];
  return (
    <Tramo h="emp" className="ini-emp" aria-labelledby="t-empresas">
      <div className="ini-c ini-dos">
        <div>
          <h2 id="t-empresas" className="ini-h2">¿Tu empresa busca gente?</h2>
          <p>Publica gratis y llega a candidatos de todo el país. Puedes subir la foto del flyer, y revisamos cada vacante.</p>
          <Link to="/empresas" className="ini-boton">Publicar vacante gratis</Link>
        </div>
        {podio.length === 3 && (
          <div>
            <h3>{conteos!.conSello} empresas ya tienen el sello «Empresa con vacantes claras»</h3>
            <ol className="ini-podio">
              {podio.map(([slug, nombre, sello, puntos], i) => (
                <li key={slug} className={`p${i + 1}`}>
                  <Link to="/empresa/$id" params={{ id: slug }}><EmpresaAvatar nombre={nombre} claro className="mx-auto size-[3.25rem]" /><strong>{nombre}</strong><small>{sello}, {puntos} pts</small></Link>
                  <div data-hilo={`p${i + 1}`}>{i + 1}</div>
                </li>
              ))}
            </ol>
            <p data-hilo="ranking">Mide la información que traen sus vacantes, no la calidad del empleo. <Link to="/empresas-claras" className="ini-ir">Ver el ranking completo</Link></p>
          </div>
        )}
      </div>
    </Tramo>
  );
}
