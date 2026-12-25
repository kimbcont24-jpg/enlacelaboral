import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { AlertaGH } from "@/components/gestion-humana/AlertaGH";
import { FilaAliadoGH, FinalistaGH, RadiografiaGH } from "@/components/gestion-humana/AliadoGH";
import { BingoGH } from "@/components/gestion-humana/Bingo";
import ghCss from "@/components/gestion-humana/gestion-humana.css?url";
import { SelloRecibido, TintaGH } from "@/components/gestion-humana/Marca";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { BotonGuardar, ChipConsultora, ChipLinkedIn, SelloReclutador } from "@/components/site/JobCard";
import { useAliadas } from "@/lib/aliadas";
import { iniciarFx } from "@/lib/fx-pagina";
import {
  cuandoGH, enLugar, ESCALONES_GH, filasGH, filtrarGH, GRAN_SD, PIDEN, RAMAS_GH,
  type EscalonGH, type FilaGH, type FiltroGH, type RamaGH, type TemaGH,
} from "@/lib/gestion-humana";
import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { nombreEmpresa } from "@/lib/presentar";
import { slug } from "@/lib/empleos";
import { useLogos } from "@/lib/logos-empresas";
import { useAhora } from "@/lib/reloj";
import { CORREO_EMPRESAS, diaRD, publicadasCompartidas, SITIO, type Vacante } from "@/lib/vacantes";

/**
 * Enlace Gestión Humana (22 dic 2026; carpeta de portada en lila y amarillo desde el 25 dic). La portada es una carpeta:
 * las tres vacantes más nuevas salen como hojas y el resto va en la lista de abajo, separada por pestañas.
 * Debajo, solo tres cosas: lo que piden (contado de las propias vacantes), el bingo y las preguntas de todos los días
 * con su herramienta. Reglas de qué entra y cómo se clasifica en lib/gestion-humana.ts.
 * La marca aliada (Neuro STEM Talent) entra en tres lugares: components/gestion-humana/AliadoGH.tsx.
 */
type Css = CSSProperties & Record<`--${string}`, string | number>;

const POR_PAGINA = 20;
/** Primero las vacantes: el renglón de la marca aliada sale después de la sexta. */
const ANTES_DEL_ALIADO = 6;
/** Las que salen como hojas de la carpeta (en el celular se ve la primera). */
const HOJAS = 3;
const TITULO = "Empleos de Gestión Humana y Recursos Humanos en República Dominicana | Enlace Gestión Humana";
const DESC = "Vacantes de Gestión Humana en República Dominicana: generalistas, reclutamiento, nómina, compensación, capacitación y relaciones laborales. De pasantías a gerencia. Aplica gratis.";
const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

/** Lo que preguntan todas las semanas y la herramienta de Enlace que lo contesta. */
const PREGUNTAS = [
  { q: "«¿Cuánto me toca si me voy?»", to: "/herramientas/liquidacion", t: "Calculadora de liquidación" },
  { q: "«¿Cuánto me van a depositar?»", to: "/herramientas/salario-neto", t: "Calculadora de salario neto" },
  { q: "«¿Y la regalía?»", to: "/herramientas/regalia-pascual", t: "Calculadora de regalía pascual" },
  { q: "«¿Cuánto están pagando afuera por este puesto?»", to: "/salarios", t: "Radar salarial" },
  { q: "«¿Me haces un flyer para la vacante?»", to: "/herramientas/generador-flyers", t: "Generador de flyers" },
] as const;

const uno = <T extends string>(v: unknown, lista: readonly { id: T }[]) => lista.find((x) => x.id === v)?.id;
const suave = (): ScrollBehavior => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
const si = (v: unknown) => (v === true || v === "true" ? true : undefined);

export const Route = createFileRoute("/gestion-humana")({
  validateSearch: (s: Record<string, unknown>): FiltroGH => ({
    rama: uno<RamaGH>(s["rama"], RAMAS_GH), nivel: uno<EscalonGH>(s["nivel"], ESCALONES_GH), pide: uno<TemaGH>(s["pide"], PIDEN),
    lugar: typeof s["lugar"] === "string" && s["lugar"].trim() ? s["lugar"].trim().slice(0, 60) : undefined,
    analista: si(s["analista"]), sueldo: si(s["sueldo"]),
  }),
  loader: async ({ context }) => ({ filas: filasGH(await publicadasCompartidas(context.queryClient).catch(() => [] as Vacante[])) }),
  head: () => ({
    meta: [
      { title: TITULO }, { name: "description", content: DESC },
      { property: "og:title", content: "Enlace Gestión Humana · Empleos del área en RD" }, { property: "og:description", content: DESC },
      ...metaImagen(imagenPagina("gestion-humana"), "Enlace Gestión Humana: vacantes del área en República Dominicana"),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/gestion-humana` }, { rel: "stylesheet", href: ghCss }],
  }),
  component: GestionHumana,
});

function GestionHumana() {
  const { filas } = Route.useLoaderData();
  const raiz = useRef<HTMLDivElement>(null);
  const navigate = useNavigate({ from: "/gestion-humana" });
  const ahora = useAhora();
  const [q, setQ] = useState("");
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);

  const hoy = diaRD(ahora);
  const nuevasHoy = filas.filter((v) => diaRD(v.creado) === hoy).length;
  const semana = filas.filter((v) => ahora - Date.parse(v.creado) < 7 * 864e5).length;
  const [anio, mes, dia] = hoy.split("-") as [string, string, string];
  const fecha = `${Number(dia)} ${MESES[Number(mes) - 1]} ${anio}`;
  const detalle = nuevasHoy > 0 ? `${nuevasHoy} ${nuevasHoy === 1 ? "NUEVA" : "NUEVAS"} HOY` : semana > 0 ? `${semana} ESTA SEMANA` : `${filas.length} ABIERTAS`;

  /** Desde el texto resaltado: deja solo ese filtro y sube al expediente. */
  const verEnExpediente = (f: FiltroGH) => {
    setQ("");
    void navigate({ search: f, replace: true, resetScroll: false });
    document.getElementById("vacantes")?.scrollIntoView({ behavior: suave() });
  };

  return (
    <div ref={raiz} className="gh min-h-screen">
      <TintaGH />
      <Header />
      <main>
        <section className="gh-portada" aria-labelledby="gh-t">
          <div className="gh-caja">
            <div className="gh-carpeta">
              <p className="gh-oreja">Enlace Gestión Humana</p>
              <Hojas filas={filas} ahora={ahora} />
              <div className="gh-bolsillo">
                <h1 id="gh-t" className="gh-t1">Hoy la vacante <br className="sm:hidden" />es para ti.</h1>
                {/* En el celular el número ya lo dice la pestaña «Todas»: ese renglón se les deja a las vacantes. */}
                <p className="gh-bajada">Te pasas el día resolviéndole a todo el mundo. <span className="max-sm:sr-only">{filas.length > 0 ? `Aquí hay ${filas.length} empleos abiertos de tu área.` : "Aquí salen los empleos abiertos de tu área."}</span></p>
                {/* La lista se filtra mientras se escribe; el botón lleva a verla. */}
                <form role="search" className="gh-buscador" onSubmit={(e) => { e.preventDefault(); document.getElementById("vacantes")?.scrollIntoView({ behavior: suave() }); }}>
                  <label className="gh-busca"><span className="sr-only">Buscar por puesto o empresa</span><Search aria-hidden="true" />
                    <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Puesto o empresa" className="gh-campo" /></label>
                  <button type="submit" className="gh-btn gh-btn-uva">Buscar</button>
                </form>
                {filas.length > 0 && <div className="gh-recibido"><SelloRecibido fecha={fecha} detalle={detalle} className="w-full" /></div>}
              </div>
            </div>
            <Expediente filas={filas} ahora={ahora} q={q} setQ={setQ} />
          </div>
        </section>
        {filas.length >= 20 && <LaQueMasSeRepite filas={filas} onVer={verEnExpediente} />}
        <BingoGH />
        <RadiografiaGH />
        <Preguntas />
      </main>
      <Footer />
    </div>
  );
}

/* ---------- Las hojas de la carpeta: las más nuevas de la pestaña abierta ---------- */

function Hojas({ filas, ahora }: { filas: FilaGH[]; ahora: number }) {
  const { rama } = Route.useSearch();
  const { esAliada } = useAliadas();
  const hojas = useMemo(() => filtrarGH(filas, { rama }, "").slice(0, HOJAS), [filas, rama]);
  if (hojas.length === 0) return <div className="gh-hojas gh-hojas-vacia" />;
  return (
    <ul key={rama ?? "todas"} aria-label="Las más nuevas" className="gh-hojas">
      {hojas.map((v, i) => (
        <li key={v.id} className="gh-papel" style={{ "--i": i } as Css}>
          <div className="gh-papel-dia gh-fila-info"><Dia creado={v.creado} ahora={ahora} /><BotonGuardar id={v.id} /></div>
          <p className="gh-papel-t"><Link to="/vacantes/$id" params={{ id: v.id }}>{v.titulo}</Link></p>
          <div className="gh-fila-info"><Empresa v={v} aliada={esAliada(v.empresa, v.fuente)} /><p>{donde(v)}{v.salario && <span className="gh-fila-sueldo">{v.salario}</span>}</p></div>
        </li>
      ))}
    </ul>
  );
}

/** «Santiago, 1-3 años»: si la vacante no dice la experiencia, solo va el lugar. */
const donde = (v: FilaGH) => [v.provincia, v.experiencia.replace(/^Sin/, "sin")].filter(Boolean).join(", ");

function Dia({ creado, ahora }: { creado: string; ahora: number }) {
  const cuando = cuandoGH(creado, ahora);
  return cuando === "Hoy" ? <span className="gh-hoy">Hoy</span> : <span>{cuando}</span>;
}

/** El logo sale solo si la empresa lo subió: aquí no van siglas de colores (25 dic 2026). */
function Empresa({ v, aliada }: { v: FilaGH; aliada: boolean }) {
  const { data: logos } = useLogos();
  const conLogo = !/confidencial/i.test(v.empresa) && !!logos?.[slug(v.empresa.trim())];
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {conLogo && <EmpresaAvatar nombre={v.empresa} className="size-7" />}
      <span>{nombreEmpresa(v.empresa)}</span>
      {aliada && <span className="gh-aliada">Empresa aliada</span>}
      {v.consultora && <ChipConsultora />}
      {v.reclutador && <SelloReclutador />}
      <ChipLinkedIn job={v} />
    </p>
  );
}

/* ---------- La lista: pestañas, filtros y vacantes ---------- */

function Expediente({ filas, ahora, q, setQ }: { filas: FilaGH[]; ahora: number; q: string; setQ: (q: string) => void }) {
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/gestion-humana" });
  const { esAliada } = useAliadas();
  const [abierto, setAbierto] = useState(false);
  const [visibles, setVisibles] = useState(POR_PAGINA);
  useEffect(() => setVisibles(POR_PAGINA), [s.rama, s.nivel, s.lugar, s.pide, s.analista, s.sueldo, q]);
  // En el celular las pestañas no caben todas: la que está abierta siempre queda a la vista (también si se llega con el filtro puesto).
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const caja = tabs.current, t = caja?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (caja && t) caja.scrollTo({ left: t.offsetLeft - (caja.clientWidth - t.offsetWidth) / 2, behavior: suave() });
  }, [s.rama]);

  const filtrar = (c: FiltroGH) => void navigate({ search: (p) => ({ ...p, ...c }), replace: true, resetScroll: false });
  const limpiar = () => { setQ(""); void navigate({ search: { rama: s.rama }, replace: true, resetScroll: false }); };

  // Los números de las pestañas respetan los demás filtros: siempre dicen cuántas se van a ver al tocarlas.
  const sinRama = useMemo(() => filtrarGH(filas, { ...s, rama: undefined }, q), [filas, s, q]);
  const lista = useMemo(() => filtrarGH(filas, s, q), [filas, s, q]);
  const lugares = useMemo(() => {
    const m = new Map<string, number>();
    filas.forEach((v) => m.set(v.provincia, (m.get(v.provincia) ?? 0) + 1));
    return [...m].sort((a, b) => b[1] - a[1]);
  }, [filas]);
  const enSD = filas.filter((v) => enLugar(v.provincia, GRAN_SD)).length;
  const conSueldo = filas.filter((v) => v.salario).length;
  const tema = PIDEN.find((p) => p.id === s.pide);
  const nFiltros = Number(!!s.nivel) + Number(!!s.lugar) + Number(!!s.sueldo);
  // Sin filtros, la lista sigue donde terminan las hojas de la carpeta. Con filtros (o si son pocas) salen todas.
  const hayFiltro = nFiltros > 0 || !!s.pide || !!s.analista || !!q.trim();
  const sigue = !hayFiltro && lista.length > HOJAS * 2;

  return (
    <div id="vacantes" className="gh-expediente">
      <h2 className="sr-only">Vacantes de Gestión Humana</h2>
      <div ref={tabs} role="group" aria-label="Área de Gestión Humana" className="gh-tabs">
        <Pestana activa={!s.rama} n={sinRama.length} onClick={() => filtrar({ rama: undefined })}>Todas</Pestana>
        {RAMAS_GH.map((r) => <Pestana key={r.id} activa={s.rama === r.id} n={sinRama.filter((v) => v.rama === r.id).length} onClick={() => filtrar({ rama: r.id })}>{r.nombre}</Pestana>)}
      </div>
      <div className="gh-hoja">
        <div className="gh-mando">
          <button type="button" aria-expanded={abierto} aria-controls="gh-filtros" onClick={() => setAbierto(!abierto)} className="gh-sueldo gh-abre"><SlidersHorizontal className="size-4" aria-hidden="true" /> Filtros{nFiltros - Number(!!s.sueldo) > 0 && ` (${nFiltros - Number(!!s.sueldo)})`}</button>
          <div id="gh-filtros" data-abierto={abierto} className="gh-filtros">
            <label className="block"><span className="sr-only">Nivel</span>
              <select value={s.nivel ?? ""} onChange={(e) => filtrar({ nivel: uno<EscalonGH>(e.target.value, ESCALONES_GH) })} className="gh-campo">
                <option value="">Todos los niveles</option>
                {ESCALONES_GH.map((e) => <option key={e.id} value={e.id}>{e.nombre} ({filas.filter((v) => v.escalon === e.id).length})</option>)}
              </select></label>
            <label className="block"><span className="sr-only">Lugar</span>
              <select value={s.lugar ?? ""} onChange={(e) => filtrar({ lugar: e.target.value || undefined })} className="gh-campo">
                <option value="">Todo el país</option>
                <option value={GRAN_SD}>{GRAN_SD} ({enSD})</option>
                {lugares.map(([l, n]) => <option key={l} value={l}>{l} ({n})</option>)}
              </select></label>
          </div>
          <button type="button" aria-pressed={!!s.sueldo} onClick={() => filtrar({ sueldo: s.sueldo ? undefined : true })} className="gh-sueldo">Con salario visible ({conSueldo})</button>
        </div>

        {/* Sin filtros, el número ya lo dice la pestaña: el renglón solo sale cuando hace falta (y así las vacantes quedan más arriba). */}
        <div className={hayFiltro && lista.length > 0 ? "gh-resumen" : "sr-only"}>
          <p aria-live="polite">{lista.length === 1 ? "1 vacante" : `${lista.length} vacantes`}{tema ? <> que piden <b>{tema.chip}</b></> : s.analista ? <> de <b>analista</b></> : ""}</p>
          {hayFiltro && lista.length > 0 && <button type="button" onClick={limpiar} className="gh-quita"><X className="size-4" aria-hidden="true" /> Quitar filtros</button>}
        </div>

        {filas.length === 0 ? (
          <div className="gh-vacio">
            <p className="gh-letra text-2xl">Las vacantes no cargaron</p>
            <p className="mt-2 max-w-md text-[var(--gh-gris)]">Vuelve a abrir la página en un minuto. Mientras tanto, puedes ver las del resto del sitio.</p>
            <Link to="/vacantes" className="gh-btn gh-btn-uva mt-5">Ver todas las vacantes</Link>
          </div>
        ) : lista.length > 0 ? (
          <ul key={s.rama ?? "todas"} data-sigue={sigue} className="gh-filas">
            {lista.slice(0, visibles).map((v, i) => (
              <Fragment key={v.id}>
                <Fila v={v} i={i % POR_PAGINA} ahora={ahora} aliada={esAliada(v.empresa, v.fuente)} />
                {i === ANTES_DEL_ALIADO - 1 + (sigue ? HOJAS : 0) && <FilaAliadoGH i={i} />}
              </Fragment>
            ))}
          </ul>
        ) : (
          <div className="gh-vacio">
            <p className="gh-letra text-2xl">No hay vacantes con esos filtros</p>
            <p className="mt-2 max-w-md text-[var(--gh-gris)]">Quita alguno para ver más, o deja tu correo abajo y te avisamos cuando salga una.</p>
            <button type="button" onClick={() => { setQ(""); void navigate({ search: {}, replace: true, resetScroll: false }); }} className="gh-btn gh-btn-uva mt-5">Ver las {filas.length} vacantes</button>
          </div>
        )}
        {lista.length > visibles && <div className="gh-mas"><button type="button" onClick={() => setVisibles(visibles + POR_PAGINA)} className="gh-btn gh-btn-uva">Ver {Math.min(POR_PAGINA, lista.length - visibles)} más de {lista.length}</button></div>}
        <AlertaGH />
      </div>
    </div>
  );
}

function Pestana({ activa, n, onClick, children }: { activa: boolean; n: number; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={activa} onClick={onClick} className="gh-tab">{children} <b>{n}</b></button>;
}

function Fila({ v, i, ahora, aliada }: { v: FilaGH; i: number; ahora: number; aliada: boolean }) {
  return (
    <li className="gh-fila" style={{ "--i": i } as Css}>
      <div className="min-w-0">
        <h3><Link to="/vacantes/$id" params={{ id: v.id }}><span className="gh-marca">{v.titulo}</span></Link></h3>
        <div className="gh-fila-info mt-0.5"><Empresa v={v} aliada={aliada} /></div>
      </div>
      <p className="gh-fila-lugar gh-fila-info">{donde(v)}{v.salario && <span className="gh-fila-sueldo">{v.salario}</span>}</p>
      <p className="gh-fila-dia gh-fila-info"><Dia creado={v.creado} ahora={ahora} /></p>
      <div className="gh-fila-guarda"><BotonGuardar id={v.id} /></div>
    </li>
  );
}

/* ---------- La vacante que más se repite: todas juntas en un solo aviso, con lo que piden resaltado ---------- */

function LaQueMasSeRepite({ filas, onVer }: { filas: FilaGH[]; onVer: (f: FiltroGH) => void }) {
  const n = (id: TemaGH) => filas.filter((v) => v.pide.includes(id)).length;
  const conSueldo = filas.filter((v) => v.salario).length;
  const total = 12;
  let orden = 0;
  /** Una palabra resaltada: el número dice cuántas vacantes lo piden y al tocarla se ven esas. */
  const R = (texto: string, cuantas: number, f: FiltroGH) => {
    const i = orden++;
    return <button key={texto} type="button" onClick={() => onVer(f)} aria-label={`${texto}, ${cuantas} vacantes`} className="gh-resalta" style={{ "--i": i } as Css}>{texto}<sup aria-hidden="true">{cuantas}</sup></button>;
  };
  const P = (texto: string, id: TemaGH) => R(texto, n(id), { pide: id });

  return (
    <section aria-labelledby="gh-repite-t" className="gh-repite">
      <div className="gh-caja">
        <h2 id="gh-repite-t" className="gh-t2">La vacante que más se repite</h2>
        <p className="gh-bajada">Juntamos las {filas.length} en un solo anuncio. El número dice cuántas piden cada cosa. Toca una palabra y ves esas vacantes.</p>
        <p data-scrub="steps" className="gh-parrafo" style={{ "--n": total } as Css}>
          Se busca {R("analista", filas.filter((v) => v.analista).length, { analista: true })} en {R("Santo Domingo", filas.filter((v) => enLugar(v.provincia, GRAN_SD)).length, { lugar: GRAN_SD })} que haya estudiado {P("Psicología", "psicologia")} o {P("Administración", "administracion")}, sepa de {P("reclutamiento", "reclutamiento")} y {P("nómina", "nomina")}, domine {P("Excel", "excel")}, conozca las {P("leyes laborales", "codigo")} y la {P("TSS", "tss")}, organice {P("capacitaciones", "capacitacion")} y lleve {P("indicadores", "indicadores")}. El {R("sueldo", conSueldo, { sueldo: true })} {conSueldo / filas.length < 0.2 ? "casi ninguna lo dice" : conSueldo / filas.length < 0.5 ? "lo dicen pocas" : "lo dice la mayoría"}.
        </p>
      </div>
    </section>
  );
}

/* ---------- Lo que te preguntan, con su respuesta ---------- */

function Preguntas() {
  return (
    <section aria-labelledby="gh-preg-t" className="gh-preguntas">
      <div className="gh-caja">
        <h2 id="gh-preg-t" className="gh-t2">Lo que te preguntan todas las semanas</h2>
        <p className="gh-bajada">Contéstalo en un minuto con estas herramientas. Son gratis.</p>
        <ul className="mt-9">
          {PREGUNTAS.map((p) => (
            <li key={p.to}><Link to={p.to} className="gh-pregunta"><span className="gh-pregunta-q"><span className="gh-marca">{p.q}</span></span><span className="gh-pregunta-r">{p.t}</span></Link></li>
          ))}
          {/* La última la hace el gerente: es la puerta para publicar. */}
          <li data-fx-seen className="gh-pregunta gh-pregunta-publica">
            <div>
              <p className="gh-pregunta-q"><span className="gh-marca">«¿Ya publicaste mi vacante?»</span></p>
              <p className="gh-bajada">Súbela gratis y sin crear cuenta. Si es de Gestión Humana sale en esta página, y los candidatos te llegan al correo o al WhatsApp que pongas.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/empresas" className="gh-btn gh-btn-uva">Publicar mi vacante</Link>
              <a href={`mailto:${CORREO_EMPRESAS}?subject=${encodeURIComponent("Vacante para Enlace Gestión Humana")}`} className="gh-btn gh-btn-linea">Mandarla por correo</a>
            </div>
            <FinalistaGH />
          </li>
        </ul>
      </div>
    </section>
  );
}
