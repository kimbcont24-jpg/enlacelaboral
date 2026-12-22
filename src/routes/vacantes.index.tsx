import { EspacioMarca, FranjaReclutador } from "@/components/site/EspacioMarca";
import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { contarBusqueda } from "@/lib/busquedas";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { JobCard } from "@/components/site/JobCard";
import { FilaVacante, PanelVacante } from "@/components/site/VistaPrevia";
import { SearchBar } from "@/components/site/SearchBar";
import { FiltrosRapidos, filtrosVacios, type Filtros } from "@/components/site/Filtros";
import { useVacantes } from "@/lib/vacantes";
import { fechaFiltro, filtrosDeBusqueda, resultadosListado, TANDA_LISTADO, type Orden } from "@/lib/listado";
import { AlertaForm } from "@/components/site/AlertaForm";
import { CanalWhatsApp } from "@/components/site/CanalWhatsApp";
import { InvitaBanco } from "@/components/site/InvitaBanco";
import { SigueInstagram } from "@/components/site/SigueInstagram";
import { tienePerfil, useAfinidades } from "@/lib/afinidad";
import { Anuncio } from "@/components/site/Anuncio";

type Search = { q?: string; provincia?: string; area?: string; modalidad?: string; tipo?: string; experiencia?: string; salarioMin?: string; incl?: string; fecha?: string };

const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);

export const Route = createFileRoute("/vacantes/")({
  validateSearch: (s: Record<string, unknown>): Search => ({ q: str(s["q"]), provincia: str(s["provincia"]), area: str(s["area"]), modalidad: str(s["modalidad"]), tipo: str(s["tipo"]), experiencia: str(s["experiencia"]), salarioMin: str(s["salarioMin"]), incl: str(s["incl"]), fecha: ["hoy", "ayer", "semana"].includes(String(s["fecha"])) ? String(s["fecha"]) : undefined }),
  // El servidor manda con la página las primeras 30 vacantes de esa búsqueda (ver lib/listado): el listado se ve
  // desde el primer momento. En el navegador no se pide nada aquí: la lista completa llega como siempre.
  // Solo lo arma el servidor, y se importa aquí adentro a propósito: lo que usa un `loader` viaja en el arranque de TODAS
  // las páginas (y este trae los filtros y la búsqueda). En el navegador esta rama ni siquiera existe.
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => ({ primeras: import.meta.env.SSR ? await (await import("@/lib/listado")).primerasDelListado(deps) : null }),
  head: () => ({ meta: [{ title: "Vacantes en República Dominicana | Enlace Laboral" }, { name: "description", content: "Busca vacantes en toda República Dominicana. Filtra por área, ubicación, salario y modalidad." }, ...metaImagen(imagenPagina("vacantes"), "Vacantes de empleo en RD. Vacantes nuevas todos los días en todo el país.")], links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/vacantes" }] }),
  component: Vacantes,
});

const TODAS = "Toda República Dominicana";

/** Cómo dejó la persona el listado. Vive en la memoria de la pestaña y solo sirve para esa misma entrada del historial. */
type Dejado = { entrada: string; filtros: Filtros; orden: Orden; elegida: string | null; visibles: number };
let dejado: Dejado | null = null;
const entradaActual = () => (typeof window === "undefined" ? "" : String((window.history.state as { __TSR_key?: string } | null)?.__TSR_key ?? ""));

function Vacantes() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { jobs, cargando: cargandoLista, error, reintentar } = useVacantes();
  const { primeras } = Route.useLoaderData();
  const [puesto, setPuesto] = useState(search.q ?? "");
  const [provinciaBuscador, setProvinciaBuscador] = useState(search.provincia ?? TODAS);
  // Al volver atrás (por ejemplo, desde «Ver página completa») el listado sigue donde estaba: mismos filtros, mismas filas y la misma vacante al lado.
  const [previo] = useState(() => (dejado?.entrada && dejado.entrada === entradaActual() ? dejado : null));
  const [filtros, setFiltros] = useState<Filtros>(() => previo?.filtros ?? filtrosDeBusqueda(search));
  const [orden, setOrden] = useState<Orden>(previo?.orden ?? "reciente");
  const [query, setQuery] = useState(search.q ?? "");
  const [visibles, setVisibles] = useState(previo?.visibles ?? TANDA_LISTADO);
  // Mientras baja la lista completa se muestra la primera tanda que vino dentro de la página, siempre que la persona
  // no haya cambiado nada todavía (misma búsqueda, mismos filtros y mismo orden con que el servidor la armó).
  const adelanto = cargandoLista && primeras && orden === "reciente" && query === (search.q ?? "") && JSON.stringify(filtros) === JSON.stringify(filtrosDeBusqueda(search)) ? primeras : null;
  // «Cargando» solo cuando de verdad no hay nada que mostrar todavía.
  const cargando = cargandoLista && !adelanto;
  const [elegida, setElegida] = useState<string | null>(previo?.elegida ?? null);
  // Cuenta los clics en la lista: también al volver a tocar la misma vacante, el panel arranca desde su comienzo.
  const [vez, setVez] = useState(0);

  const recienAbierto = useRef(true);
  useEffect(() => {
    // Al abrir, los filtros ya salieron de la dirección (o de como la persona los dejó).
    if (recienAbierto.current) { recienAbierto.current = false; return; }
    setFiltros((f) => ({ ...f, area: search.area ?? f.area, provincia: search.provincia ?? f.provincia, modalidad: search.modalidad ?? f.modalidad, experiencia: search.experiencia ?? f.experiencia, fecha: fechaFiltro(search.fecha) ?? f.fecha }));
  }, [search.area, search.provincia, search.modalidad, search.experiencia, search.fecha]);
  // Si la búsqueda cambia en la dirección (atrás/adelante, enlace de otra parte), la caja y los resultados la siguen.
  useEffect(() => { setQuery(search.q ?? ""); setPuesto(search.q ?? ""); }, [search.q]);
  // «Lo más buscado esta semana» (portada): cuenta la búsqueda, sin guardar quién buscó.
  useEffect(() => contarBusqueda(search.q), [search.q]);

  const { perfil, mapa: afin } = useAfinidades(jobs);
  const conPerfil = tienePerfil(perfil);
  const completos = useMemo(() => resultadosListado(jobs, filtros, query, orden, afin), [jobs, filtros, query, orden, afin]);
  const resultados = adelanto ? adelanto.lista : completos;
  // Con el adelanto solo hay 30 en mano, pero se sabe cuántas son en total.
  const totalResultados = adelanto ? adelanto.total : completos.length;
  const totalVacantes = adelanto ? adelanto.todas : jobs.length;

  // Al cambiar filtros, búsqueda u orden se vuelve a las primeras 30.
  const clave = JSON.stringify([filtros, query, orden]);
  const claveAnterior = useRef(clave);
  useEffect(() => {
    if (claveAnterior.current === clave) return;
    claveAnterior.current = clave;
    setVisibles(TANDA_LISTADO);
    setElegida(null);
  }, [clave]);
  useEffect(() => { dejado = { entrada: entradaActual(), filtros, orden, elegida, visibles }; }, [filtros, orden, elegida, visibles]);
  const vista = resultados.find((j) => j.id === elegida) ?? resultados[0];
  const paraMi = resultados.filter((j) => afin.has(j.id)).length;
  const hayFiltros = !!query || Object.values(filtros).some(Boolean);
  const limpiar = () => { setPuesto(""); setQuery(""); setProvinciaBuscador(TODAS); setFiltros(filtrosVacios); void navigate({ to: "/vacantes", search: {} }); };
  const sugeridas = useMemo(() => [...afin.values()].sort((a, b) => b.puntos - a.puntos).slice(0, 3).map((r) => r.job), [afin]);

  const buscar = () => {
    setQuery(puesto);
    const prov = provinciaBuscador === TODAS ? "" : provinciaBuscador;
    setFiltros((f) => ({ ...f, provincia: prov }));
    void navigate({ to: "/vacantes", search: { q: puesto || undefined, provincia: prov || undefined } });
  };

  // En computadora va pegado a la lista (el panel de al lado puede ser más alto); en celular, debajo de las tarjetas.
  const verMas = (clase: string) => totalResultados > visibles && (
    <button type="button" onClick={() => setVisibles((v) => v + TANDA_LISTADO)} className={`${clase} h-12 items-center justify-center rounded-xl border border-border bg-surface px-6 text-sm font-bold text-primary hover:border-primary`}>Ver {Math.min(TANDA_LISTADO, totalResultados - visibles)} más ({totalResultados - visibles} sin mostrar)</button>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 md:pt-10">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{filtros.fecha === "hoy" ? "Vacantes publicadas hoy" : filtros.fecha === "ayer" ? "Vacantes publicadas ayer" : filtros.fecha === "7" ? "Vacantes de los últimos 7 días" : "Vacantes disponibles"}</h1>
        <div className="mt-5"><SearchBar puesto={puesto} provincia={provinciaBuscador} onPuesto={setPuesto} onProvincia={setProvinciaBuscador} onSubmit={buscar} /></div>
        <FiltrosRapidos value={filtros} onChange={setFiltros} className="mt-4" />
        {!cargando && conPerfil && paraMi > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[#1d6ff2]/25 bg-[#1d6ff2]/[0.05] px-4 py-3 text-sm">
            <Sparkles className="size-5 shrink-0 text-[#1557c4]" />
            <p className="min-w-0 flex-1"><b>{paraMi} {paraMi === 1 ? "vacante encaja" : "vacantes encajan"} contigo</b> <span className="text-muted-foreground">según lo que buscas{perfil.puesto.trim() ? ` (${perfil.puesto.trim()})` : ""}. Las marcamos con ✦.</span></p>
            {orden !== "parati" ? <button type="button" onClick={() => setOrden("parati")} className="h-9 shrink-0 rounded-xl bg-[#1d6ff2] px-4 font-bold text-white hover:bg-[#155fd4]">Verlas primero</button>
              : <Link to="/guardadas" search={{ ver: "parati" }} className="shrink-0 font-semibold text-[#1557c4] hover:underline">Cambiar lo que busco</Link>}
          </div>
        )}
        {!cargando && !conPerfil && totalVacantes > 0 && (
          <Link to="/guardadas" search={{ ver: "parati" }} className="mt-5 flex items-center gap-3 rounded-2xl border border-dashed border-[#1d6ff2]/40 px-4 py-3 text-sm hover:border-[#1d6ff2]">
            <Sparkles className="size-5 shrink-0 text-[#1557c4]" />
            <span className="min-w-0 flex-1"><b>¿Quieres ver primero las que encajan contigo?</b> <span className="text-muted-foreground">Dinos qué buscas en 3 toques y las marcamos.</span></span>
            <span className="shrink-0 font-bold text-[#1557c4]">Empezar</span>
          </Link>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b md:mt-8 border-border pb-4">
          <p className="text-sm text-muted-foreground"><span className="font-bold text-foreground">{totalResultados}</span> {totalResultados === 1 ? "vacante" : "vacantes"}</p>
          <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} aria-label="Ordenar" className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium">
            {conPerfil && <option value="parati">Más parecidas a mí</option>}
            <option value="reciente">Más recientes</option>
            <option value="salario">Mayor salario</option>
            <option value="claridad">Más completas primero</option>
          </select>
        </div>
        {/* Una línea para quien recluta. No sale a quien ya dijo qué empleo busca. */}
        {!cargando && resultados.length > 0 && <FranjaReclutador area={filtros.area || undefined} ocultar={conPerfil} className="mt-4" />}
        {error && !cargando && jobs.length === 0 && (
          <div className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center">
            <p className="font-bold">No pudimos traer las vacantes en este momento</p>
            <p className="mt-2 text-sm text-muted-foreground">Es algo de nuestro lado, no de tu conexión. Intenta de nuevo en unos minutos.</p>
            <button type="button" onClick={reintentar} className="btn-aplicar mt-5 rounded-xl px-5 py-3 text-sm">Intentar de nuevo</button>
          </div>
        )}
        {cargando && (<div className="mt-6 flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando vacantes…</div>)}
        {!cargando && resultados.length > 0 && (
          <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
            {/* Celular y tableta: tarjetas completas */}
            <div className="space-y-4 lg:hidden">{resultados.slice(0, visibles).map((job, i) => (<Fragment key={job.id}><JobCard job={job} />{(i === 7 || i === 27) && <InvitaBanco origen="listado" area={filtros.area || job.area} turno={i === 7 ? 0 : 1} />}{i % 10 === 9 && <Anuncio className="py-2" />}{i % 10 === 4 && <EspacioMarca espacio="listado" area={filtros.area || job.area} indice={i} turno={Math.floor(i / 10) + (filtros.area ? 1 : 0)} />}</Fragment>))}</div>
            {/* Computadora: lista a la izquierda y la vacante al lado */}
            <div className="hidden lg:block"><div className="space-y-2.5">{resultados.slice(0, visibles).map((job, i) => (<Fragment key={job.id}><FilaVacante job={job} activa={vista?.id === job.id} onElegir={() => { setElegida(job.id); setVez((n) => n + 1); }} />{(i === 7 || i === 27) && <InvitaBanco origen="listado" area={filtros.area || job.area} turno={i === 7 ? 0 : 1} />}{i % 10 === 9 && <Anuncio className="py-2" />}{i % 10 === 4 && <EspacioMarca espacio="listado" area={filtros.area || job.area} indice={i} turno={Math.floor(i / 10) + (filtros.area ? 1 : 0)} />}</Fragment>))}</div>{verMas("mt-4 flex w-full")}</div>
            {vista && <PanelVacante job={vista} vez={vez} />}
          </div>
        )}
        <div className="mt-6 space-y-4">
          {!cargando && verMas("mx-auto flex lg:hidden")}
          {!cargando && !error && resultados.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center sm:p-12">
              <p className="font-bold">No encontramos vacantes{query ? ` de «${query}»` : ""} con esos filtros</p>
              <p className="mt-2 text-sm text-muted-foreground">Prueba con otra palabra (por ejemplo «ventas» en vez de «vendedor de tienda»), otra ubicación, o crea una alerta abajo y te avisamos cuando salga.</p>
              {filtros.fecha === "hoy" && <button type="button" onClick={() => setFiltros((f) => ({ ...f, fecha: "ayer" }))} className="btn-aplicar mr-2 mt-5 rounded-xl px-5 py-3 text-sm">Ver las de ayer</button>}
              {hayFiltros && <button type="button" onClick={limpiar} className="btn-aplicar mt-5 rounded-xl px-5 py-3 text-sm">Ver todas las vacantes ({totalVacantes})</button>}
              {sugeridas.length > 0 && (
                <div className="mt-8 text-left">
                  <p className="mb-3 flex items-center gap-2 text-sm font-extrabold"><Sparkles className="size-4 text-[#1557c4]" /> Mientras, estas encajan contigo:</p>
                  <div className="grid gap-4 md:grid-cols-3">{sugeridas.map((job) => <JobCard key={job.id} job={job} />)}</div>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="mt-10 grid gap-4"><InvitaBanco origen="listado-final" area={filtros.area} turno={2} /><CanalWhatsApp /><SigueInstagram /><AlertaForm areaInicial={filtros.area} provinciaInicial={filtros.provincia} /></div>
      </div>
      <Footer />
    </div>
  );
}
