import { EspacioMarca, FranjaReclutador } from "@/components/site/EspacioMarca";
import { imagenBusqueda, imagenLanding, imagenPagina, metaImagen } from "@/lib/og-meta";
import { busquedaLimpia, leerMarca } from "@/lib/grupos-enlace";
import { landingsArea, landingsProvincia, nombreCorto, tituloLanding } from "@/lib/empleos";
import { abrirNexa } from "@/lib/nexa-contexto";
import { contarBusqueda } from "@/lib/busquedas";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { Fragment, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { Loader2, Sparkles } from "lucide-react";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { JobCard, JobCardFina } from "@/components/site/JobCard";
import { FilaVacante, VistaPrevia } from "@/components/site/VistaPrevia";
import { VacanteTarjeta } from "@/components/site/VacanteTarjeta";
import { CabezaCompacta, FilaCompacta } from "@/components/site/FilaCompacta";
import { SelectorVista } from "@/components/site/SelectorVista";
import { contarVistaListado, listadoRecordado, recordarListado, useVistaListado } from "@/lib/vista-listado";
import { SearchBar } from "@/components/site/SearchBar";
import { FiltrosRapidos, filtrosVacios, type Filtros } from "@/components/site/Filtros";
import { diaRD, useVacantes } from "@/lib/vacantes";
import { useAhora } from "@/lib/reloj";
import { cuantasAbren, fechaFiltro, filtrosDeBusqueda, resultadosListado, TANDA_LISTADO, type Orden } from "@/lib/listado";
import { AlertaForm } from "@/components/site/AlertaForm";
import { CanalWhatsApp } from "@/components/site/CanalWhatsApp";
import { InvitaBanco } from "@/components/site/InvitaBanco";
import { SigueInstagram } from "@/components/site/SigueInstagram";
import { tienePerfil, useAfinidades } from "@/lib/afinidad";
import { Anuncio } from "@/components/site/Anuncio";

type Search = { q?: string; provincia?: string; area?: string; modalidad?: string; tipo?: string; experiencia?: string; salarioMin?: string; incl?: string; fecha?: string; claras?: string; c?: string };

const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);

/**
 * Título e imagen al compartir una búsqueda (22 dic 2026). Antes /vacantes?q=Servicio salía en WhatsApp con la tarjeta general,
 * sin decir de qué eran las vacantes. Si la búsqueda no trae resultados, queda la general.
 */
function vistaPrevia(s: Search, total: number | undefined) {
  const general = { title: "Vacantes en República Dominicana | Enlace Laboral", desc: "Busca vacantes en toda República Dominicana. Filtra por área, ubicación, salario y modalidad.", imagen: imagenPagina("vacantes"), alt: "Vacantes de empleo en RD. Vacantes nuevas todos los días en todo el país.", propia: false };
  if (total === 0) return general;
  const diseno = leerMarca(s.c)?.diseno;
  const q = busquedaLimpia(s.q), area = landingsArea.find((l) => l.nombre === s.area), prov = landingsProvincia.find((l) => l.nombre === s.provincia);
  const donde = prov ? (prov.nombre === "Remoto desde RD" ? "desde casa" : `en ${nombreCorto(prov.nombre)}`) : "";
  const que = q ? `Vacantes de ${q}` : area ? tituloLanding(area) : prov ? "Vacantes" : "";
  if (!que) return general;
  const titulo = `${que}${donde ? ` ${donde}` : ""}`;
  return {
    title: `${titulo}${total ? ` (${total})` : ""} | Enlace Laboral`,
    desc: `${total ? `${total === 1 ? "1 vacante publicada" : `${total} vacantes publicadas`}` : "Vacantes publicadas"} ${donde || "en República Dominicana"}. Aplica gratis, sin cuenta.`,
    imagen: q ? imagenBusqueda(q, prov?.nombre, diseno, total) : imagenLanding(area ? (prov && prov.nombre !== "Remoto desde RD" ? `${area.slug}-en-${prov.slug}` : area.slug) : prov!.slug, undefined, diseno, total),
    alt: titulo, propia: true,
  };
}

export const Route = createFileRoute("/vacantes/")({
  validateSearch: (s: Record<string, unknown>): Search => ({ q: str(s["q"]), provincia: str(s["provincia"]), area: str(s["area"]), modalidad: str(s["modalidad"]), tipo: str(s["tipo"]), experiencia: str(s["experiencia"]), salarioMin: str(s["salarioMin"]), incl: str(s["incl"]), fecha: ["hoy", "ayer", "semana"].includes(String(s["fecha"])) ? String(s["fecha"]) : undefined, claras: s["claras"] === "si" ? "si" : undefined, c: str(s["c"]) }),
  // El servidor manda con la página las primeras 30 vacantes de esa búsqueda (ver lib/listado): el listado se ve
  // desde el primer momento. En el navegador no se pide nada aquí: la lista completa llega como siempre.
  // Solo lo arma el servidor, y se importa aquí adentro a propósito: lo que usa un `loader` viaja en el arranque de TODAS
  // las páginas (y este trae los filtros y la búsqueda). En el navegador esta rama ni siquiera existe.
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => ({ primeras: import.meta.env.SSR ? await (await import("@/lib/listado")).primerasDelListado(deps) : null }),
  head: ({ match, loaderData }) => {
    const busqueda = match.search as Search;
    const v = vistaPrevia(busqueda, loaderData?.primeras?.total);
    // og:url con la búsqueda: Facebook sigue la dirección canónica, que es la del listado general.
    const og = v.propia ? [{ property: "og:title", content: v.title }, { property: "og:description", content: v.desc }, { property: "og:url", content: `https://enlacelaboralrd.com/vacantes?${new URLSearchParams(Object.entries({ q: busqueda.q, area: busqueda.area, provincia: busqueda.provincia }).filter((e): e is [string, string] => !!e[1]))}` }] : [];
    return { meta: [{ title: v.title }, { name: "description", content: v.desc }, ...og, ...metaImagen(v.imagen, v.alt)], links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/vacantes" }] };
  },
  component: Vacantes,
});

const TODAS = "Toda República Dominicana";

function Vacantes() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { jobs, cargando: cargandoLista, error, reintentar } = useVacantes();
  const { primeras } = Route.useLoaderData();
  // Al volver atrás desde una vacante, el listado se arma como se dejó (ver lib/vista-listado).
  const router = useRouter();
  const [previo] = useState(() => listadoRecordado(router.state.location.state.__TSR_key));
  const [puesto, setPuesto] = useState(previo?.puesto ?? search.q ?? "");
  const [provinciaBuscador, setProvinciaBuscador] = useState(previo?.provincia ?? search.provincia ?? TODAS);
  const [filtros, setFiltros] = useState<Filtros>(() => previo?.filtros ?? filtrosDeBusqueda(search));
  const [orden, setOrden] = useState<Orden>(previo?.orden ?? "reciente");
  const [query, setQuery] = useState(previo?.query ?? search.q ?? "");
  const [visibles, setVisibles] = useState(previo?.visibles ?? TANDA_LISTADO);
  const [modo, elegirModo] = useVistaListado();
  const alAbrir = useRef(search);
  const ultimo = useRef({ filtros, query, orden });
  // Mientras baja la lista completa se muestra la primera tanda que vino dentro de la página, siempre que la persona
  // no haya cambiado nada todavía (misma búsqueda, mismos filtros y mismo orden con que el servidor la armó).
  const adelanto = cargandoLista && primeras && orden === "reciente" && query === (search.q ?? "") && JSON.stringify(filtros) === JSON.stringify(filtrosDeBusqueda(search)) ? primeras : null;
  // «Cargando» solo cuando de verdad no hay nada que mostrar todavía.
  const cargando = cargandoLista && !adelanto;
  const [elegida, setElegida] = useState<string | null>(null);

  useEffect(() => {
    if (previo && search === alAbrir.current) return;
    setFiltros((f) => ({ ...f, area: search.area ?? f.area, provincia: search.provincia ?? f.provincia, modalidad: search.modalidad ?? f.modalidad, experiencia: search.experiencia ?? f.experiencia, fecha: fechaFiltro(search.fecha) ?? f.fecha }));
  }, [search.area, search.provincia, search.modalidad, search.experiencia, search.fecha]);
  // Nexa manda una búsqueda completa: se ponen exactamente esos filtros y se quitan los de antes (si no, al pedirle otra cosa
  // estando aquí se quedaban pegados y el total no era el que Nexa dijo).
  useEffect(() => {
    const aplicar = (e: Event) => { setFiltros(filtrosDeBusqueda((e as CustomEvent<Search>).detail)); setProvinciaBuscador((e as CustomEvent<Search>).detail.provincia ?? TODAS); };
    window.addEventListener("nexa:filtros", aplicar);
    return () => window.removeEventListener("nexa:filtros", aplicar);
  }, []);
  // Si la búsqueda cambia en la dirección (atrás/adelante, enlace de otra parte), la caja y los resultados la siguen.
  useEffect(() => { if (previo && search === alAbrir.current) return; setQuery(search.q ?? ""); setPuesto(search.q ?? ""); }, [search.q]);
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
  useEffect(() => { if (ultimo.current.filtros === filtros && ultimo.current.query === query && ultimo.current.orden === orden) return; ultimo.current = { filtros, query, orden }; setVisibles(TANDA_LISTADO); setElegida(null); }, [filtros, query, orden]);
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

  /** Abrir una vacante (o aplicar) desde el listado: se recuerda cómo estaba y se cuenta desde qué vista fue. */
  const alTocar = (e: MouseEvent) => {
    const t = e.target as Element;
    if (t.closest('a[href^="/vacantes/"]')) recordarListado(router.state.location.state.__TSR_key, { puesto, provincia: provinciaBuscador, filtros, orden, query, visibles });
    else if (!t.closest(".btn-aplicar, [data-aplicar]") && t.closest("button")?.textContent !== "Aplicar") return;
    contarVistaListado(modo, "clic");
  };
  const lista = resultados.slice(0, visibles);
  /** Lo que va entre las vacantes cuando es una lista de arriba abajo. */
  const intercalado = (job: (typeof lista)[number], i: number, clase = "") => {
    const algo = <>{(i === 7 || i === 27) && <InvitaBanco origen="listado" area={filtros.area || job.area} turno={i === 7 ? 0 : 1} />}{i % 10 === 9 && <Anuncio className="py-2" />}{i % 10 === 4 && <EspacioMarca espacio="listado" area={filtros.area || job.area} indice={i} turno={Math.floor(i / 10) + (filtros.area ? 1 : 0)} />}</>;
    if (!clase) return algo;
    return i === 7 || i === 27 || i % 10 === 9 || i % 10 === 4 ? <div className={clase}>{algo}</div> : null;
  };

  const ahora = useAhora();
  // Después de las destacadas del día se dice dónde empiezan las más nuevas (solo en el listado normal: sin búsqueda ni filtro de fecha).
  const abren = orden === "reciente" && !query && !filtros.fecha ? cuantasAbren(resultados) : 0;
  const rotulo = (i: number, clase = "") => {
    const v = resultados[i];
    if (!abren || i !== abren || !v) return null;
    const dia = diaRD(v.creado);
    return <h2 className={`text-base font-bold ${clase || "pt-2"}`}>{dia === diaRD(ahora) ? "Publicadas hoy" : dia === diaRD(ahora - 864e5) ? "Publicadas ayer" : "Las más nuevas"}</h2>;
  };
  const invita = !conPerfil && totalVacantes > 0;
  const invitaPerfil = (clase = "") => (
          <Link to="/guardadas" search={{ ver: "parati" }} className={`${clase} flex items-center gap-3 rounded-2xl border border-dashed border-[#1d6ff2]/40 px-4 py-3 text-sm hover:border-[#1d6ff2]`}>
            <Sparkles className="size-5 shrink-0 text-[#1557c4]" />
            <span className="min-w-0 flex-1"><b>¿Quieres ver primero las que encajan contigo?</b> <span className="text-muted-foreground">Dinos qué buscas en 3 toques y las marcamos.</span></span>
            <span className="shrink-0 font-bold text-[#1557c4]">Empezar</span>
          </Link>
  );
  /** Los avisos que antes iban arriba salen entre las vacantes, para que lo primero que se vea sea una vacante. La línea para quien recluta no sale a quien ya dijo qué empleo busca. */
  const movil = (i: number, clase = "empty:hidden md:hidden") => i === 5 && invita ? <div className={clase}>{invitaPerfil()}</div> : i === 11 ? <div className={clase.replace(" md:hidden", "")}><FranjaReclutador area={filtros.area || undefined} ocultar={conPerfil} /></div> : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-4 sm:px-6">
        {/* Tableta y computadora (25 dic 2026): título y buscador, atajos, y total con las vistas: tres líneas y enseguida las vacantes. */}
        <div className="lg:flex lg:items-center lg:gap-6">
        <h1 className="text-xl font-bold tracking-tight md:text-2xl lg:max-w-[8.5rem] lg:shrink-0 lg:text-[1.4rem] lg:leading-[1.15]">{filtros.fecha === "hoy" ? "Vacantes publicadas hoy" : filtros.fecha === "ayer" ? "Vacantes publicadas ayer" : filtros.fecha === "7" ? "Vacantes de los últimos 7 días" : "Vacantes disponibles"}</h1>
        <div className="mt-3 min-w-0 flex-1 lg:mt-0"><SearchBar compacta area={filtros.area} onArea={(area) => setFiltros((f) => ({ ...f, area }))} puesto={puesto} provincia={provinciaBuscador} onPuesto={setPuesto} onProvincia={(p) => { setProvinciaBuscador(p); setFiltros((f) => ({ ...f, provincia: p === TODAS ? "" : p })); }} onSubmit={buscar} /></div>
        </div>
        <FiltrosRapidos value={filtros} onChange={(f) => { if (f.provincia !== filtros.provincia) setProvinciaBuscador(f.provincia || TODAS); setFiltros(f); }} className="mt-3" />
        {!cargando && conPerfil && paraMi > 0 && (
          <div className="mt-2 flex items-center gap-2.5 rounded-2xl border border-[#1d6ff2]/25 bg-[#1d6ff2]/[0.05] py-1.5 pl-3 pr-1.5 text-sm md:hidden">
            <Sparkles className="size-5 shrink-0 text-[#1557c4]" />
            <p className="min-w-0 flex-1"><b>{paraMi} {paraMi === 1 ? "vacante encaja" : "vacantes encajan"} contigo</b></p>
            {orden !== "parati" ? <button type="button" onClick={() => setOrden("parati")} className="h-9 shrink-0 rounded-xl bg-[#1d6ff2] px-4 font-bold text-white hover:bg-[#155fd4]">Verlas primero</button>
              : <Link to="/guardadas" search={{ ver: "parati" }} className="shrink-0 font-semibold text-[#1557c4] hover:underline">Cambiar lo que busco</Link>}
          </div>
        )}
        <div className="mt-2 flex items-center gap-2 md:mt-3 md:gap-3">
          <p className="mr-auto whitespace-nowrap text-sm text-muted-foreground md:mr-0"><span className="font-bold text-foreground">{totalResultados.toLocaleString("en-US")}</span> {totalResultados === 1 ? "vacante" : "vacantes"}</p>
          {/* Lo de «encajan contigo», en la misma línea del total. */}
          <div className="mr-auto hidden min-w-0 md:block">
            {!cargando && conPerfil && paraMi > 0 && (orden !== "parati"
              ? <button type="button" onClick={() => setOrden("parati")} title={`Según lo que buscas${perfil.puesto.trim() ? ` (${perfil.puesto.trim()})` : ""}. Las marcamos con ✦.`} className="inline-flex h-9 max-w-full items-center gap-1.5 whitespace-nowrap rounded-full bg-[#1d6ff2]/10 px-3.5 text-sm font-bold text-[#1557c4] hover:bg-[#1d6ff2]/20"><Sparkles className="size-4 shrink-0" aria-hidden="true" /> {paraMi} {paraMi === 1 ? "encaja" : "encajan"}<span className="hidden lg:inline">contigo</span><span className="hidden font-semibold underline underline-offset-2 min-[1200px]:inline">Verlas primero</span></button>
              : <Link to="/guardadas" search={{ ver: "parati" }} className="text-sm font-semibold text-[#1557c4] hover:underline">✦ Primero las tuyas · Cambiar lo que busco</Link>)}
            {!cargando && invita && <Link to="/guardadas" search={{ ver: "parati" }} title="Dinos qué buscas en 3 toques y las marcamos." className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#1d6ff2]/10 px-3.5 text-sm font-bold text-[#1557c4] hover:bg-[#1d6ff2]/20"><Sparkles className="size-4 shrink-0" aria-hidden="true" /> ¿Cuáles encajan contigo?</Link>}
          </div>
          <div className="order-last shrink-0 sm:order-none"><SelectorVista vista={modo} onElegir={elegirModo} /></div>
          <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} aria-label="Ordenar" className="h-10 min-w-0 rounded-full border border-border bg-surface pl-2.5 pr-0 text-sm font-medium sm:px-4 md:max-lg:w-36 md:px-3">
            {conPerfil && <option value="parati">Más parecidas a mí</option>}
            <option value="reciente">Recientes</option>
            <option value="salario">Mayor salario</option>
            <option value="claridad">Más completas</option>
          </select>
        </div>
        {error && !cargando && jobs.length === 0 && (
          <div className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center">
            <p className="font-bold">No pudimos traer las vacantes en este momento</p>
            <p className="mt-2 text-sm text-muted-foreground">Es algo de nuestro lado, no de tu conexión. Intenta de nuevo en unos minutos.</p>
            <button type="button" onClick={reintentar} className="btn-aplicar mt-5 rounded-xl px-5 py-3 text-sm">Intentar de nuevo</button>
          </div>
        )}
        {cargando && (<div className="mt-6 flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando vacantes…</div>)}
        {!cargando && resultados.length > 0 && (
          <div onClickCapture={alTocar}>
            {/* Celular y tableta: tarjetas finas, en todas las vistas menos la compacta */}
            {modo !== "compacta" && <div className="mt-3 space-y-2.5 md:mt-4 lg:hidden">{lista.map((job, i) => (<Fragment key={job.id}>{rotulo(i)}<JobCardFina job={job} />{movil(i)}{intercalado(job, i)}</Fragment>))}</div>}
            {/* Computadora, «Con detalle»: lista a la izquierda y la vacante al lado */}
            {modo === "detalle" && (
              <div className="mt-4 hidden lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
                <div className="space-y-2.5">{lista.map((job, i) => (<Fragment key={job.id}>{rotulo(i)}<FilaVacante job={job} activa={vista?.id === job.id} onElegir={() => setElegida(job.id)} />{i === 11 && movil(i)}{intercalado(job, i)}</Fragment>))}</div>
                <div className="sticky top-24">{vista && <VistaPrevia job={vista} />}</div>
              </div>
            )}
            {/* Computadora, «Tarjetas»: de tres en tres. Lo intercalado ocupa la línea completa y solo sale al cerrar una fila, para no dejar huecos. */}
            {modo === "tarjetas" && (
              <div className="mt-4 hidden gap-4 lg:grid lg:grid-cols-3">{lista.map((job, i) => (
                <Fragment key={job.id}>
                  {/* Si las destacadas no llenan la fila, va sin título: así no queda un hueco. */}
                  {abren % 3 === 0 && rotulo(i, "col-span-full")}
                  <VacanteTarjeta job={job} conFecha />
                  {(i === 8 || i === 26) && <div className="col-span-full"><InvitaBanco origen="listado" area={filtros.area || job.area} turno={i === 8 ? 0 : 1} /></div>}
                  {i === 14 && <div className="col-span-full empty:hidden"><FranjaReclutador area={filtros.area || undefined} ocultar={conPerfil} /></div>}
                  {i % 12 === 11 && <div className="col-span-full empty:hidden"><Anuncio className="py-2" /></div>}
                  {i % 12 === 5 && <div className="col-span-full empty:hidden"><EspacioMarca espacio="listado" area={filtros.area || job.area} indice={i} turno={Math.floor(i / 12) + (filtros.area ? 1 : 0)} /></div>}
                </Fragment>
              ))}</div>
            )}
            {/* «Compacta»: una por línea, en computadora y en celular */}
            {modo === "compacta" && (
              <div className="mt-3 overflow-hidden rounded-2xl border border-border bg-surface md:mt-4">
                <CabezaCompacta />
                <div className="divide-y divide-border">{lista.map((job, i) => (<Fragment key={job.id}>{rotulo(i, "bg-secondary/60 px-4 py-2")}<FilaCompacta job={job} />{movil(i, "p-3 empty:hidden md:hidden")}{intercalado(job, i, "p-3 empty:hidden")}</Fragment>))}</div>
              </div>
            )}
          </div>
        )}
        <div className="mt-6 space-y-4">
          {!cargando && totalResultados > visibles && (
            <button type="button" onClick={() => setVisibles((v) => v + TANDA_LISTADO)} className={`mx-auto flex h-12 items-center justify-center rounded-xl border border-border bg-surface px-6 text-sm font-bold text-primary hover:border-primary ${modo === "detalle" ? "lg:mx-0 lg:w-[26rem] xl:w-[28rem]" : ""}`}>Ver {Math.min(TANDA_LISTADO, totalResultados - visibles)} más ({totalResultados - visibles} sin mostrar)</button>
          )}
          {!cargando && !error && resultados.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center sm:p-12">
              <p className="font-bold">No encontramos vacantes{query ? ` de «${query}»` : ""} con esos filtros</p>
              <p className="mt-2 text-sm text-muted-foreground">Prueba con otra palabra (por ejemplo «ventas» en vez de «vendedor de tienda»), otra ubicación, o crea una alerta abajo y te avisamos cuando salga.</p>
              {filtros.fecha === "hoy" && <button type="button" onClick={() => setFiltros((f) => ({ ...f, fecha: "ayer" }))} className="btn-aplicar mr-2 mt-5 rounded-xl px-5 py-3 text-sm">Ver las de ayer</button>}
              {query && <button type="button" onClick={() => abrirNexa([query, filtros.provincia].filter(Boolean).join(" en "))} className="mr-2 mt-5 rounded-xl bg-[#ffd84d] px-5 py-3 text-sm font-extrabold text-[#0a2f5c] hover:brightness-95">Que Nexa busque algo parecido</button>}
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
