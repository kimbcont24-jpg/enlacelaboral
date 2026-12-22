import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { AlertaGH } from "@/components/gestion-humana/AlertaGH";
import { FilaAliadoGH, FinalistaGH, RadiografiaGH } from "@/components/gestion-humana/AliadoGH";
import { BingoGH } from "@/components/gestion-humana/Bingo";
import ghCss from "@/components/gestion-humana/gestion-humana.css?url";
import { LogoGH, SelloRecibido, TintaGH } from "@/components/gestion-humana/Marca";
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
import { useAhora } from "@/lib/reloj";
import { CORREO_EMPRESAS, diaRD, publicadasCompartidas, SITIO, type Vacante } from "@/lib/vacantes";

/**
 * Enlace Gestión Humana (22 dic 2026). Las vacantes son la portada: van dentro del expediente, a la primera pantalla.
 * Debajo, solo tres cosas: lo que piden (contado de las propias vacantes), el bingo y las preguntas de todos los días
 * con su herramienta. Reglas de qué entra y cómo se clasifica en lib/gestion-humana.ts.
 * La marca aliada (Neuro STEM Talent) entra en tres lugares: components/gestion-humana/AliadoGH.tsx.
 */
type Css = CSSProperties & Record<`--${string}`, string | number>;

const POR_PAGINA = 20;
/** Primero las vacantes: el renglón de la marca aliada sale después de la sexta. */
const ANTES_DEL_ALIADO = 6;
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
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);

  const hoy = diaRD(ahora);
  const nuevasHoy = filas.filter((v) => diaRD(v.creado) === hoy).length;
  const semana = filas.filter((v) => ahora - Date.parse(v.creado) < 7 * 864e5).length;
  const [anio, mes, dia] = hoy.split("-") as [string, string, string];
  const fecha = `${Number(dia)} ${MESES[Number(mes) - 1]} ${anio}`;
  const detalle = nuevasHoy > 0 ? `${nuevasHoy} ${nuevasHoy === 1 ? "NUEVA" : "NUEVAS"} HOY` : semana > 0 ? `${semana} ESTA SEMANA` : `${filas.length} ABIERTAS`;

  /** Desde el texto resaltado: deja solo ese filtro y sube al expediente. */
  const verEnExpediente = (f: FiltroGH) => {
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
            <div className="gh-entrada">
              <h1 id="gh-t"><LogoGH /> <span className="gh-t1">Hoy la vacante <br className="sm:hidden" />es para ti.</span></h1>
              {/* En el celular el número ya lo dice la pestaña «Todas»: ese renglón se les deja a las vacantes. */}
              <p className="gh-bajada">Te pasas el día resolviéndole a todo el mundo. <span className="max-sm:sr-only">{filas.length > 0 ? `Aquí hay ${filas.length} empleos abiertos de tu área.` : "Aquí salen los empleos abiertos de tu área."}</span></p>
              {filas.length > 0 && <div className="gh-recibido"><SelloRecibido fecha={fecha} detalle={detalle} className="w-full" /></div>}
            </div>
            <Expediente filas={filas} ahora={ahora} />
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

/* ---------- El expediente: pestañas, filtros y vacantes ---------- */

function Expediente({ filas, ahora }: { filas: FilaGH[]; ahora: number }) {
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/gestion-humana" });
  const { esAliada } = useAliadas();
  const [q, setQ] = useState("");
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
  const hayFiltro = nFiltros > 0 || !!s.pide || !!s.analista || !!q.trim();

  return (
    <div id="vacantes" className="gh-expediente">
      <h2 className="sr-only">Vacantes de Gestión Humana</h2>
      <div ref={tabs} role="group" aria-label="Área de Gestión Humana" className="gh-tabs">
        <Pestana activa={!s.rama} n={sinRama.length} onClick={() => filtrar({ rama: undefined })}>Todas</Pestana>
        {RAMAS_GH.map((r) => <Pestana key={r.id} activa={s.rama === r.id} n={sinRama.filter((v) => v.rama === r.id).length} onClick={() => filtrar({ rama: r.id })}>{r.nombre}</Pestana>)}
      </div>
      <div className="gh-folder">
        <div className="gh-hoja">
          <div className="gh-mando">
            <label className="gh-busca"><span className="sr-only">Buscar por puesto o empresa</span><Search aria-hidden="true" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Puesto o empresa" className="gh-campo" /></label>
            <button type="button" aria-expanded={abierto} aria-controls="gh-filtros" onClick={() => setAbierto(!abierto)} className="gh-sueldo gh-abre"><SlidersHorizontal className="size-4" aria-hidden="true" /> Filtros{nFiltros > 0 && ` (${nFiltros})`}</button>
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
              <button type="button" aria-pressed={!!s.sueldo} onClick={() => filtrar({ sueldo: s.sueldo ? undefined : true })} className="gh-sueldo">Con salario visible ({conSueldo})</button>
            </div>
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
              <Link to="/vacantes" className="gh-btn gh-btn-tinta mt-5">Ver todas las vacantes</Link>
            </div>
          ) : lista.length > 0 ? (
            <ul key={s.rama ?? "todas"} className="gh-filas">
              {lista.slice(0, visibles).map((v, i) => (
                <Fragment key={v.id}>
                  <Fila v={v} i={i % POR_PAGINA} ahora={ahora} aliada={esAliada(v.empresa, v.fuente)} />
                  {i === ANTES_DEL_ALIADO - 1 && <FilaAliadoGH i={i} />}
                </Fragment>
              ))}
            </ul>
          ) : (
            <div className="gh-vacio">
              <p className="gh-letra text-2xl">No hay vacantes con esos filtros</p>
              <p className="mt-2 max-w-md text-[var(--gh-gris)]">Quita alguno para ver más, o deja tu correo abajo y te avisamos cuando salga una.</p>
              <button type="button" onClick={() => { setQ(""); void navigate({ search: {}, replace: true, resetScroll: false }); }} className="gh-btn gh-btn-tinta mt-5">Ver las {filas.length} vacantes</button>
            </div>
          )}
          {lista.length > visibles && <div className="gh-mas"><button type="button" onClick={() => setVisibles(visibles + POR_PAGINA)} className="gh-btn gh-btn-tinta">Ver {Math.min(POR_PAGINA, lista.length - visibles)} más de {lista.length}</button></div>}
          <AlertaGH />
        </div>
      </div>
    </div>
  );
}

function Pestana({ activa, n, onClick, children }: { activa: boolean; n: number; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={activa} onClick={onClick} className="gh-tab">{children} <b>{n}</b></button>;
}

function Fila({ v, i, ahora, aliada }: { v: FilaGH; i: number; ahora: number; aliada: boolean }) {
  const cuando = cuandoGH(v.creado, ahora);
  return (
    <li className="gh-fila" style={{ "--i": i } as Css}>
      <EmpresaAvatar nombre={v.empresa} className="size-10 md:size-11" />
      <div className="min-w-0">
        <h3><Link to="/vacantes/$id" params={{ id: v.id }}><span className="gh-marca">{v.titulo}</span></Link></h3>
        <p className="gh-fila-info mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{nombreEmpresa(v.empresa)}</span>
          {aliada && <span className="rounded bg-[#f3e0f8] px-1.5 py-px text-xs font-extrabold text-[var(--gh-tinta)]">Empresa aliada</span>}
          {v.consultora && <ChipConsultora />}
          {v.reclutador && <SelloReclutador />}
          <ChipLinkedIn job={v} />
        </p>
      </div>
      <p className="gh-fila-exp gh-fila-info">{v.experiencia}</p>
      <p className="gh-fila-lugar gh-fila-info">{v.provincia}{v.salario && <span className="gh-fila-sueldo">{v.salario}</span>}</p>
      <p className="gh-fila-dia gh-fila-info">{cuando === "Hoy" ? <span className="gh-hoy">Hoy</span> : cuando}</p>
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
              <Link to="/empresas" className="gh-btn gh-btn-tinta">Publicar mi vacante</Link>
              <a href={`mailto:${CORREO_EMPRESAS}?subject=${encodeURIComponent("Vacante para Enlace Gestión Humana")}`} className="gh-btn gh-btn-linea">Mandarla por correo</a>
            </div>
            <FinalistaGH />
          </li>
        </ul>
      </div>
    </section>
  );
}
