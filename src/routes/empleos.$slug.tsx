import { Fragment, type ReactNode } from "react";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { imagenLanding, metaImagen } from "@/lib/og-meta";

import { AlertaEstado, AlertaEstadoFlotante } from "@/components/site/AlertaEstado";
import { InstitucionesEstado } from "@/components/site/InstitucionesEstado";
import { SimboloEstado } from "@/components/site/SelloEstado";
import { directorioFijo } from "@/lib/directorio-fijo";
import { institucionesEstado } from "@/lib/estado";
import { AlertaForm } from "@/components/site/AlertaForm";
import { CanalWhatsApp } from "@/components/site/CanalWhatsApp";
import { CompartirEmpleos } from "@/components/site/CompartirEmpleos";
import { SigueInstagram } from "@/components/site/SigueInstagram";
import { EspacioGrupo } from "@/components/site/EspacioMarca";
import { PuertaSeccion } from "@/components/site/PuertaSeccion";
import { InvitaBanco } from "@/components/site/InvitaBanco";
import { Footer } from "@/components/site/Footer";
import { Anuncio } from "@/components/site/Anuncio";
import { Header } from "@/components/site/Header";
import { JobCardFina } from "@/components/site/JobCard";
import { CONCURSA_GUIA, CONCURSA_URL, colecciones } from "@/lib/colecciones";
import { DatosLanding, resumenDatos } from "@/components/site/DatosLanding";
import { GuiaPuntaCana } from "@/components/site/GuiaPuntaCana";
import { dibujoDe } from "@/lib/dibujos";
import { combosActivos, descripcionLanding, empresasActivas, filtrarLanding, landingsArea, landingsNivel, landingsProvincia, landingsPuesto, MIN_VACANTES_COMBO, nombreCorto, resolverLanding, slug as slugDe, tituloLanding, type Landing } from "@/lib/empleos";
import { EmpresaSinVacantes } from "@/components/site/EmpresaSinVacantes";
import { empresasHistoricas, empresaVaAGoogle, historiaEmpresa, parecidasA, resolverConHistoria } from "@/lib/empresas-historicas";
import { seccionDe } from "@/lib/puerta-seccion";
import { leerMarca } from "@/lib/grupos-enlace";
import { publicadasCompartidas, SITIO } from "@/lib/vacantes";

/** Vacantes que se muestran en la página. */
const VISIBLES = 40;

export const Route = createFileRoute("/empleos/$slug")({
  loader: async ({ params, context }) => {
    // La página de empleos remotos ahora es la sección Enlace Remoto (20 dic 2026).
    if (params.slug === "remoto") throw redirect({ to: "/remoto", statusCode: 301 });
    const jobs = await publicadasCompartidas(context.queryClient).catch(() => []);
    // Provincias, áreas y puestos no necesitan el historial; las empresas sí: su página no se borra al quedarse sin vacantes.
    const fija = resolverLanding(params.slug, []);
    const historicas = fija ? new Map() : await empresasHistoricas();
    const landing = fija ?? resolverConHistoria(params.slug, jobs, historicas);
    if (!landing) throw notFound();
    const todas = filtrarLanding(landing, jobs);
    // Solo viajan las 40 que se ven; los totales van ya calculados. La alerta del Estado sí mira la lista completa.
    const lista = landing.slug === "sector-publico" ? todas : todas.slice(0, VISIBLES);
    // Combinaciones con vacantes suficientes ligadas a esta página: puesto → provincias, provincia → puestos.
    const relacionados = landing.tipo === "puesto" || landing.tipo === "area" || landing.tipo === "provincia" ? combosActivos(jobs, landing).slice(0, 16) : landing.tipo === "combo" ? combosActivos(jobs, landing.provincia).filter((c) => c.landing.slug !== landing.slug).slice(0, 10) : [];
    // Sector público: todas las instituciones, tengan o no vacantes. Si la base tarda, salen al menos las que tienen.
    const instituciones = landing.slug === "sector-publico"
      ? institucionesEstado(jobs, await directorioFijo())
      : [];
    // Si la base no respondió (jobs vacío) no se afirma que la empresa está sin vacantes.
    const vacia = landing.tipo === "empresa" && todas.length === 0 && jobs.length > 0;
    const historia = vacia ? await historiaEmpresa(landing.slug) : null;
    const parecidas = vacia ? parecidasA(historia, jobs) : [];
    const portalFijo = vacia ? (await directorioFijo()).find((f) => slugDe(f.empresa ?? "") === landing.slug)?.portal ?? "" : "";
    const portal = /^https:\/\//i.test(portalFijo) ? portalFijo : null;
    const aGoogle = landing.tipo === "empresa" ? empresaVaAGoogle(landing, todas.length, historicas) : true;
    // Si la página tiene su propia sección (Salud → Enlace Salud), se invita a entrar con el número real de vacantes.
    const seccion = seccionDe(landing);
    const puerta = seccion ? { id: seccion, ...(await import("@/lib/puerta-seccion-reglas")).contarSeccion(seccion, jobs, todas) } : null;
    return { landing, puerta, lista, total: todas.length, datos: resumenDatos(todas), areaGrupo: areaDelGrupo(todas), vacia, historia, parecidas, portal, aGoogle, instituciones, relacionados, empresas: empresasActivas(jobs).slice(0, 12) };
  },
  head: ({ loaderData, match }) => {
    // Enlace del panel «Compartir por grupos»: ?c=wa2 trae el canal y el diseño de la imagen.
    const diseno = leerMarca((match.search as { c?: unknown }).c)?.diseno;
    if (!loaderData) return { meta: [{ title: "Página no encontrada | Enlace Laboral" }, { name: "robots", content: "noindex" }] };
    const { landing, lista, total } = loaderData;
    const anio = new Date().toLocaleDateString("en-CA", { timeZone: "America/Santo_Domingo" }).slice(0, 4);
    const n = total ? ` (${total})` : "";
    // Empresas: la gente busca «<empresa> empleo / vacantes», así que el título lleva ambas palabras y el año.
    const title = landing.tipo === "empresa" ? `Empleos y vacantes en ${landing.nombre} ${anio}${n} | Enlace Laboral` : `${tituloLanding(landing)} ${anio}${n} | Enlace Laboral`;
    const desc = landing.tipo === "empresa" ? descripcionEmpresa(landing.nombre, lista, total) : descripcionLanding(landing, total);
    return {
      meta: [{ title }, { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }, ...metaImagen(imagenLanding(landing.slug, landing.tipo === "empresa" ? landing.nombre : undefined, diseno, total), tituloLanding(landing)), ...((landing.tipo === "empresa" ? !loaderData.aGoogle : total === 0) || ((landing.tipo === "combo" || landing.tipo === "puesto") && total < MIN_VACANTES_COMBO) ? [{ name: "robots", content: "noindex, follow" }] : [])],
      links: [{ rel: "canonical", href: `${SITIO}/empleos/${landing.slug}` }],
      scripts: [{ type: "application/ld+json", children: ldLanding(landing, lista, total) }],
    };
  },
  component: Empleos,
});

/** Descripción de la página de una empresa con puestos reales (nunca inventados) para que el resultado en Google diga qué hay adentro. */
function descripcionEmpresa(nombre: string, lista: { titulo: string }[], total: number): string {
  if (!total) return `${nombre} no tiene vacantes abiertas ahora. Mira los puestos que ha tenido antes, empleos parecidos abiertos hoy y activa una alerta gratis.`;
  const cuantas = total === 1 ? "1 vacante abierta" : `${total} vacantes abiertas`;
  const corto = (t: string) => (t.length > 38 ? `${t.slice(0, 36).trimEnd()}…` : t);
  const puestos = [...new Set(lista.map((j) => j.titulo.trim()).filter(Boolean))].slice(0, 2).map(corto);
  const como = puestos.length ? `, como ${puestos.join(" y ")}` : "";
  return `${cuantas} en ${nombre}${como}. Mira el salario cuando la empresa lo indica y aplica gratis, sin cuenta.`;
}

/** Área que más pesa en el grupo («Médico» → Salud), para que las promociones hablen de ella. Si ninguna llega a la mitad, manda la vacante de al lado. */
function areaDelGrupo(lista: { area: string }[]): string {
  const cuenta = new Map<string, number>();
  for (const j of lista) cuenta.set(j.area, (cuenta.get(j.area) ?? 0) + 1);
  const [area, n] = [...cuenta].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  return area !== "Otros" && n * 2 >= lista.length ? area : "";
}

/**
 * Promociones propias entre las vacantes del grupo (23 dic 2026): Neuro STEM Talent, Banco de Talento e Instagram, en ese orden,
 * y un gancho para quien recluta si el grupo es largo. Van en claro y separadas; en grupos cortos se reparten y las que no caben cierran la lista.
 */
function promosDe(lista: { area: string }[], fija: string): { entre: Map<number, ReactNode>; alFinal: ReactNode[] } {
  const visibles = Math.min(lista.length, 40);
  const paso = visibles >= 15 ? 5 : Math.max(2, Math.floor(visibles / 3));
  const primera = visibles >= 15 ? 3 : paso - 1;
  const areaEn = (i: number) => fija || lista[Math.min(i, visibles - 1)]?.area || "";
  const hacer = [
    (i: number) => <EspacioGrupo key="nst" area={areaEn(i)} />,
    (i: number) => <InvitaBanco key="banco" origen="grupo" variante="grupo" area={areaEn(i)} />,
    () => <SigueInstagram key="ig" />,
    (i: number) => <EspacioGrupo key="gancho" area={areaEn(i)} gancho />,
  ];
  const entre = new Map<number, ReactNode>();
  const alFinal: ReactNode[] = [];
  hacer.forEach((f, k) => {
    const i = k === 3 ? 22 : primera + paso * k;
    if (i < visibles - 1) entre.set(i, f(i));
    else if (k < 3) alFinal.push(f(i));
  });
  return { entre, alFinal };
}

function Ruta({ landing, titulo }: { landing: Landing; titulo: string }) {
  return <nav aria-label="Ruta" className="text-sm opacity-80"><Link to="/" className="hover:underline">Inicio</Link> › <Link to="/vacantes" className="hover:underline">Vacantes</Link> › {landing.tipo === "combo" && <><Link to="/empleos/$slug" params={{ slug: landing.base.slug }} className="hover:underline">{tituloLanding(landing.base)}</Link> › </>}<span>{titulo}</span></nav>;
}

/** Grupo de enlaces plegado: están en la página (Google los sigue) y se abren al tocarlos. */
function Grupo({ titulo, activo, enlaces, children }: { titulo: string; activo: string; enlaces: { slug: string; nombre: string }[]; children?: ReactNode }) {
  return (
    <details>
      <summary>{titulo}</summary>
      <ul>
        {enlaces.map((l) => <li key={l.slug}><Link to="/empleos/$slug" params={{ slug: l.slug }} aria-current={l.slug === activo ? "page" : undefined}>{l.nombre}</Link></li>)}
        {children}
      </ul>
    </details>
  );
}

function Empleos() {
  const { landing, puerta, lista, total, datos, areaGrupo, vacia: sinVacantes, historia, parecidas, portal, instituciones, empresas, relacionados } = Route.useLoaderData();
  const titulo = tituloLanding(landing);
  const area = sinVacantes ? historia?.areas.find((a) => a !== "Otros") ?? "" : landing.tipo === "area" ? landing.nombre : landing.tipo === "combo" && landing.base.tipo === "area" ? landing.base.nombre : "";
  const provincia = landing.tipo === "provincia" && landing.nombre !== "Remoto desde RD" ? landing.nombre : landing.tipo === "combo" ? landing.provincia.nombre : "";
  // La página de una empresa es de ella: ahí no van promociones entre sus vacantes.
  const conPromos = landing.tipo !== "empresa" && lista.length > 0;
  const promos = conPromos ? promosDe(lista, area || areaGrupo) : null;
  const tituloRelacionados = landing.tipo === "provincia" ? `Puestos con más vacantes en ${nombreCorto(landing.nombre)}` : landing.tipo === "combo" ? `Otros empleos en ${nombreCorto(landing.provincia.nombre)}` : "Por provincia";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      {landing.tipo !== "empresa" && (
        <section className="emp-hero">
          <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 sm:px-6">
            <div className="min-w-0 flex-1">
              <Ruta landing={landing} titulo={titulo} />
              <h1>{titulo}</h1>
              <p>{total > 0 ? <><b>{total.toLocaleString("es-DO")}</b> {total === 1 ? "vacante abierta" : "vacantes abiertas"}. Aplicar es gratis.</> : "Hoy no hay vacantes abiertas aquí."}</p>
              <DatosLanding d={datos} mostrarProvincias={landing.tipo !== "provincia" && landing.tipo !== "combo"} />
            </div>
            <img src={dibujoDe(landing)} alt="" width={640} height={630} className="emp-dibujo" />
          </div>
        </section>
      )}
      <div className={`mx-auto max-w-7xl px-4 pb-20 sm:px-6 ${landing.tipo === "empresa" ? "pt-10" : "pt-5"}`}>
        {landing.tipo === "empresa" && (
          <>
            <Ruta landing={landing} titulo={titulo} />
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">{titulo}</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">{sinVacantes ? "Qué ha buscado antes, empleos parecidos abiertos hoy y cómo enterarte de los nuevos." : descripcionLanding(landing, total)}</p>
            <Link to="/empresa/$id" params={{ id: landing.slug }} className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-bold text-[#1557c4] hover:border-[#1d6ff2]">Ver perfil de {landing.nombre}: opiniones y calificaciones →</Link>
          </>
        )}
        {relacionados.length > 0 && (
          <nav aria-label={tituloRelacionados} className="emp-rel">
            <ul>
              {relacionados.map(({ landing: l, total }) => <li key={l.slug}><Link to="/empleos/$slug" params={{ slug: l.slug }}>{l.tipo === "combo" ? (landing.tipo === "provincia" || landing.tipo === "combo" ? l.base.nombre : nombreCorto(l.provincia.nombre)) : l.nombre}<span>{total}</span></Link></li>)}
            </ul>
          </nav>
        )}
        {instituciones.length > 0 && <a href="#instituciones" className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 font-bold text-white hover:bg-[#0d3b73]"><SimboloEstado className="size-5 text-[#ffd84d]" /> Ver las {instituciones.length} instituciones del Estado</a>}
        {puerta && <PuertaSeccion {...puerta} pais={!!provincia} />}
        {landing.slug === "sector-publico" && <><AlertaEstado jobs={lista} /><ComoAplicarEstado /><AlertaEstadoFlotante /></>}

        <div className="mt-5 grid gap-8 lg:grid-cols-12">
          <section className="min-w-0 lg:col-span-8" aria-label="Vacantes">
            {lista.length > 0 ? (
              <>
                <div className="space-y-2.5">{lista.slice(0, VISIBLES).map((job, i) => <Fragment key={job.id}><JobCardFina job={job} sinLugar={!!provincia} />{promos?.entre.get(i)}</Fragment>)}{promos?.alFinal}</div>
                {total > VISIBLES && <p className="mt-6 text-center text-sm text-muted-foreground">Mostrando {VISIBLES} de {total.toLocaleString("es-DO")}. <Link to="/vacantes" className="font-semibold text-primary underline">Ver todas las vacantes</Link> y filtrar.</p>}
              </>
            ) : sinVacantes ? (
              <EmpresaSinVacantes nombre={landing.nombre} slug={landing.slug} historia={historia} parecidas={parecidas} portal={portal} />
            ) : (
              <div className="rounded-2xl border border-dashed border-border p-10 text-center">
                <p className="font-bold">Ahora mismo no hay vacantes aquí</p>
                <p className="mt-2 text-sm text-muted-foreground">{landing.slug === "sector-publico" ? <><a href="#alerta-estado" className="font-semibold text-primary underline">Activa la alerta del Estado</a> y te escribimos el mismo día que salga una plaza.</> : "Crea una alerta y te escribimos cuando salga una."} Mientras, mira <Link to="/vacantes" className="font-semibold text-primary underline">todas las vacantes</Link>.</p>
              </div>
            )}
            {landing.slug !== "sector-publico" && <div id="alerta" className="mt-8 scroll-mt-24"><AlertaForm areaInicial={area} provinciaInicial={provincia} /></div>}
          </section>

          <aside className="space-y-6 lg:col-span-4">
            {landing.tipo !== "empresa" && lista.length > 0 && <CompartirEmpleos slug={landing.slug} titulo={titulo} imagen={imagenLanding(landing.slug, undefined, undefined, total)} total={total} />}
            <CanalWhatsApp variante="tarjeta" />
            {!conPromos && <SigueInstagram variante="tarjeta" />}
            <div className="emp-mas">
              <p>Más empleos</p>
              <Grupo titulo="Por provincia" activo={landing.slug} enlaces={landingsProvincia.map((l) => ({ slug: l.slug, nombre: l.slug === "remoto" ? "Desde casa" : l.nombre }))} />
              <Grupo titulo="Por área" activo={landing.slug} enlaces={landingsArea} />
              <Grupo titulo="Por puesto" activo={landing.slug} enlaces={landingsPuesto} />
              <Grupo titulo="Por nivel" activo={landing.slug} enlaces={[...landingsNivel, { slug: "pasantia", nombre: "Pasantías y trainee" }]}>
                <li><Link to="/mandos-medios">Enlace Mandos Medios</Link></li>
                <li><Link to="/directivos">Enlace Directivos</Link></li>
              </Grupo>
              <Grupo titulo="Por tipo de oportunidad" activo={landing.slug} enlaces={colecciones} />
              {empresas.length > 0 && (
                <details>
                  <summary>Empresas contratando</summary>
                  <ul>
                    {empresas.map((e) => <li key={e.slug}><Link to="/empresa/$id" params={{ id: e.slug }}>{e.nombre} <span>{e.total}</span></Link></li>)}
                    <li><Link to="/empresas-contratando" className="font-bold text-primary">Ver todas</Link></li>
                  </ul>
                </details>
              )}
            </div>
          </aside>
        </div>
        {landing.tipo === "provincia" && landing.slug === "la-altagracia" && <GuiaPuntaCana total={total} puestos={relacionados} />}
        <InstitucionesEstado lista={instituciones} />
      </div>
      <Anuncio className="px-4 pb-10" />
      <Footer />
    </div>
  );
}

/** Migas de pan e ItemList para Google: ayuda a que muestre la ruta y entienda que es una lista de empleos. */
function ldLanding(landing: Landing, lista: { id: string; titulo: string }[], total: number): string {
  const url = `${SITIO}/empleos/${landing.slug}`;
  const migas = [{ n: "Inicio", u: SITIO }, { n: "Vacantes", u: `${SITIO}/vacantes` }, ...(landing.tipo === "combo" ? [{ n: tituloLanding(landing.base), u: `${SITIO}/empleos/${landing.base.slug}` }] : []), { n: tituloLanding(landing), u: url }];
  return JSON.stringify([
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: migas.map((m, i) => ({ "@type": "ListItem", position: i + 1, name: m.n, item: m.u })) },
    // La imagen principal de la página, para que Google sepa cuál mostrar.
    ...(landing.tipo !== "empresa" ? [{ "@context": "https://schema.org", "@type": "CollectionPage", "@id": url, url, name: tituloLanding(landing), description: descripcionLanding(landing, total), inLanguage: "es-DO", isPartOf: { "@type": "WebSite", name: "Enlace Laboral RD", url: SITIO }, primaryImageOfPage: { "@type": "ImageObject", url: imagenLanding(landing.slug), contentUrl: imagenLanding(landing.slug), width: 1200, height: 630, caption: `${tituloLanding(landing)} · Enlace Laboral RD` } }] : []),
    ...(lista.length ? [{ "@context": "https://schema.org", "@type": "ItemList", name: tituloLanding(landing), numberOfItems: total, itemListElement: lista.slice(0, 20).map((j, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITIO}/vacantes/${j.id}`, name: j.titulo })) }] : []),
  ]).replace(/</g, "\\u003c");
}

/** Guía corta para entrar al Estado: casi todas las plazas se concursan por el portal Concursa del MAP. */
function ComoAplicarEstado() {
  const pasos = [
    ["Crea tu perfil en Concursa", "Es el portal oficial de concursos públicos del Ministerio de Administración Pública (MAP). Las postulaciones a concursos son solo por ahí, no en persona."],
    ["Carga tus documentos", "Cédula, títulos y certificaciones. Los avisos suelen pedir ser dominicano/a y no estar jubilado/a ni pensionado/a por el Estado."],
    ["Aplica dentro del plazo", "Cada aviso trae fechas exactas para enviar documentos. Si se pasa la fecha, el sistema ya no te deja aplicar."],
    ["Mira si es plaza o registro", "Algunos concursos cubren una vacante de inmediato; otros forman un «registro de elegibles» para plazas futuras."],
  ];
  return (
    <section aria-label="Cómo aplicar a empleos del Estado" className="relative mt-6 overflow-hidden rounded-3xl bg-[#0a2f5c] p-6 text-white sm:p-7">
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-[#c8102e]" />
      <p className="text-xs font-bold uppercase tracking-wider text-white/70">Antes de aplicar</p>
      <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">Cómo entrar a trabajar en el Estado</h2>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {pasos.map(([t, d], i) => (
          <li key={t} className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10">
            <span className="grid size-7 place-items-center rounded-full bg-[#c8102e] text-sm font-extrabold">{i + 1}</span>
            <p className="mt-2 font-bold leading-tight">{t}</p>
            <p className="mt-1 text-sm text-white/75">{d}</p>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-wrap gap-2.5">
        <a href={CONCURSA_URL} target="_blank" rel="noopener" className="inline-flex h-11 items-center rounded-xl bg-white px-5 font-bold text-[#0a2f5c]">Ir a Concursa (MAP)</a>
        <a href={CONCURSA_GUIA} target="_blank" rel="noopener" className="inline-flex h-11 items-center rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/30 hover:bg-white/20">Guía oficial para ciudadanos (PDF)</a>
      </div>
      <p className="mt-4 text-xs text-white/60">Nadie puede cobrarte por «conseguirte» una plaza pública. Si alguien te pide dinero, no es un proceso oficial.</p>
    </section>
  );
}
