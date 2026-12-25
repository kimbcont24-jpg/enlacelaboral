import { PerfilOficial } from "@/components/empresa/PerfilOficial";
import perfilOficialCss from "@/components/empresa/perfil-oficial.css?url";
import { datosCasa, type DatosCasa } from "@/lib/perfil-casa";
import { calcularPulso, type CifrasPulso } from "@/components/site/PulsoHoy";
import { SimboloRemoto } from "@/components/site/MarcaRemoto";
import { esRemotoOHibrido } from "@/lib/remoto";
import { SimboloTech } from "@/components/site/MarcaTech";
import { SimboloGH } from "@/components/gestion-humana/Marca";
import { esTech } from "@/lib/tech";
import { esGestionHumana } from "@/lib/gestion-humana";
import { SimboloBilingue } from "@/components/site/MarcaBilingue";
import { esBilingue } from "@/lib/bilingue";
import { EscenaSaludCompacta, LogoSalud, SelloSalud, SimboloSalud } from "@/components/site/EscenaSalud";
import { EMPRESA_NO_SALUD, EMPRESA_SALUD, esSalud } from "@/lib/salud";
import { SimboloPrimerEmpleo } from "@/components/site/EscenaPrimerEmpleo";
import { esPrimerEmpleo } from "@/lib/primer-empleo";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { leerMarca } from "@/lib/grupos-enlace";
import { imagenLanding, imagenPagina, metaImagen } from "@/lib/og-meta";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Award, BadgeCheck, Bell, BellRing, Briefcase, CheckCircle2, ChevronDown, Eye, Globe, Handshake, TrendingUp, MapPin, PenLine, Share2, ShieldCheck, Sparkles, Star, Users } from "lucide-react";
import { toast } from "sonner";

import { Calificaciones } from "@/components/empresa/Calificaciones";
import { Estrellas } from "@/components/empresa/Estrellas";
import { ADN, Aparece, Clima, Contador, MapaContrata, Parecidas, Preparate, Salarios, Transparencia } from "@/components/empresa/Radiografia";
import { Opinar } from "@/components/empresa/Opinar";
import { MarcaEmpleadora } from "@/components/empresa/Marca";
import { ReclamaEmpresa } from "@/components/empresa/Reclama";
import { SelloEmpresa } from "@/components/empresa/Sello";
import { PERFIL_PROPIO, selloDe, useAudiencia, useMarca } from "@/lib/motivar-empresas";
import { SimboloEstado } from "@/components/site/SelloEstado";
import { esInstitucionEstado } from "@/lib/colecciones";
import { clienteSinNombre } from "@/lib/directorio-empresas";
import { directorioFijo } from "@/lib/directorio-fijo";
import { EmpresaAvatar, LogoCirculo } from "@/components/site/EmpresaAvatar";
import { EscenaPlaya } from "@/components/site/EscenaPlaya";
import { LogoTurismo, SelloTurismo, SimboloTurismo } from "@/components/site/MarcaTurismo";
import { EscenaIndustria, LogoIndustria, SelloIndustria, SimboloIndustria } from "@/components/site/EscenaIndustria";
import { SECTOR_ESTETICA, esEstetica, sectorVisible } from "@/lib/estetica";
import { ROL_COMERCIAL, esEmpresaIndustrial, esIndustrial } from "@/lib/industria";
import { EMPRESA_TURISTICA, esTuristica } from "@/lib/turismo";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { VacanteTarjeta } from "@/components/site/VacanteTarjeta";
import { supabase } from "@/integrations/supabase/client";
import { esEmpresaGenerica, slug as slugDe } from "@/lib/empleos";
import { empleosEsPrincipal, empresasHistoricas } from "@/lib/empresas-historicas";
import { senalesEmpresa, sitioSeguro, type EmpresaPublica } from "@/lib/empresa-publica";
import { cargarOpiniones, general, useOpiniones, type OpinionesEmpresa, type TipoOpinion } from "@/lib/opiniones";
import { colorEmpresa, haceDias, radiografia, useSeguirEmpresa, type Radiografia } from "@/lib/perfil-empresa";
import { empresaDe, publicadasCompartidas, rowToVacante, SELECT, SITIO, type Vacante, type VacanteRow } from "@/lib/vacantes";
import { useAhora } from "@/lib/reloj";

/** Las mismas cifras de la portada; en provincias no cuenta «Remoto» ni repite una con y sin paréntesis. */
function pulsoCasa(todas: Vacante[]): CifrasPulso | null {
  const p = calcularPulso(todas);
  return p && { ...p, provincias: new Set(todas.map((v) => (v.provincia ?? "").replace(/\s*\(.*?\)/, "")).filter((x) => x && !/remoto/i.test(x))).size };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** ¿Está en el registro de consultoras? (tabla consultoras). Solo se pregunta cuando no tiene vacantes abiertas que lo digan. */
const esConsultora = async (s: string) => {
  const { data } = await supabase.rpc("es_perfil_consultora" as never, { p_slug: s } as never);
  return (data as unknown) === true;
};

type Datos = { slug: string; nombre: string; /** Consultora o firma de reclutamiento: su perfil reúne lo que publica para sus clientes. */ consultora: boolean; cuenta: EmpresaPublica | null; vacantes: Vacante[]; opiniones: OpinionesEmpresa | null; rx: Radiografia; pulso: CifrasPulso | null; /** Solo el perfil oficial de Enlace. */ casa: DatosCasa | null; /** Institución fija del directorio que nunca ha publicado en Enlace (su perfil no se manda a Google). */ fija: boolean; portal: string | null; /** Su página de empleos (/empleos/<slug>) es la que se manda a Google: así no compiten dos páginas de la misma empresa. */ principalEmpleos: boolean };

/**
 * Perfil de empresa: /empresa/<id> (empresa con cuenta) o /empresa/<slug> (cualquier empresa con vacantes en Enlace).
 * Datos, vacantes abiertas y calificaciones (proceso de selección y trabajar aquí).
 */
export const Route = createFileRoute("/empresa/$id")({
  loader: async ({ params, context }): Promise<Datos> => {
    const id = params.id.toLowerCase();
    let cuenta: EmpresaPublica | null = null;
    let vacantes: Vacante[] = [];
    let nombre = "";
    let fija = false;
    let portal: string | null = null;
    const todas = await publicadasCompartidas(context.queryClient).catch(() => [] as Vacante[]);
    if (UUID.test(id)) {
      // La cuenta de la propia plataforma es dueña de las vacantes que se reúnen de otras empresas:
      // su perfil es el oficial (/empresa/enlace-rd), que no las presenta como suyas.
      const { data: casa } = await supabase.rpc("empresa_audiencia" as never, { p_slug: PERFIL_PROPIO } as never);
      if ((casa as { empresa_id?: string | null } | null)?.empresa_id === id) throw redirect({ to: "/empresa/$id", params: { id: PERFIL_PROPIO }, statusCode: 301 });
      const { data } = await supabase.rpc("empresa_publica", { p_empresa: id, p_vacante: null });
      cuenta = ((data ?? []) as EmpresaPublica[])[0] ?? null;
      if (!cuenta) throw notFound();
      nombre = cuenta.nombre;
      const { data: v } = await supabase.from("vacantes").select(SELECT).eq("empresa_id", id).eq("estado", "publicada").not("etiquetas", "cs", "{m:confidencial:si}").gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString()).order("created_at", { ascending: false }).limit(60);
      vacantes = ((v ?? []) as unknown as VacanteRow[]).map(rowToVacante);
    } else {
      if (!/^[a-z0-9-]{2,120}$/.test(id)) throw notFound();
      // «Empresa (vía X)», «Empresa confidencial»…: no son una empresa real, no tienen perfil. Se manda a las vacantes.
      if (/^(empresa|empresas|compania|cliente|confidencial|empresa-confidencial|empresa-no-indicada|una-empresa|importante-empresa)$/.test(id)) throw redirect({ to: "/vacantes", statusCode: 301 });
      // Perfil de una consultora: todas las vacantes que publica, aunque sean para clientes (etiqueta m:recluta).
      // Y al revés: «Empresa ferretera (vía X)» describe al cliente, no es una empresa con perfil propio.
      const deRecluta = (j: Vacante) => !!j.recluta && slugDe(j.recluta) === id;
      vacantes = todas.filter((j) => deRecluta(j) || (j.empresa !== "Empresa no indicada" && slugDe(j.empresa) === id && !((j.recluta || j.reclutador) && clienteSinNombre(j.empresa))));
      nombre = vacantes.find(deRecluta)?.recluta ?? vacantes[0]?.empresa ?? "";
      if (!nombre) {
        // «Hospital privado (vía X)»: la descripción de un cliente lleva al perfil de la consultora que publica.
        const deCliente = todas.find((j) => j.recluta && slugDe(j.empresa) === id);
        if (deCliente) throw redirect({ to: "/empresa/$id", params: { id: slugDe(deCliente.recluta!) }, statusCode: 302 });
        const { data } = await supabase.rpc("empresa_por_slug" as never, { p_slug: id } as never);
        nombre = typeof data === "string" ? empresaDe(data) : "";
        if (/\(\s*v[ií]a\s/i.test(nombre) && clienteSinNombre(nombre)) throw redirect({ to: "/vacantes", statusCode: 301 });
        // «acerh-dominicana», «acerh-group»… llevan al perfil único de la consultora.
        const unico = slugDe(nombre);
        if (unico && unico !== id && (await esConsultora(unico))) throw redirect({ to: "/empresa/$id", params: { id: unico }, statusCode: 301 });
      }
      // Instituciones y empresas del directorio que todavía no han publicado (Acuario Nacional, CAASD…): también tienen perfil.
      if (!nombre && id !== PERFIL_PROPIO) {
        const h = (await directorioFijo()).find((x) => slugDe(x.empresa ?? "") === id);
        if (h) { nombre = h.empresa; fija = true; portal = /^https:\/\//i.test(h.portal ?? "") ? h.portal! : null; }
      }
      if (!nombre && id === PERFIL_PROPIO) nombre = "Enlace RD";
      if (!nombre || /confidencial|^empresa no indicada$/i.test(nombre)) throw notFound();
      // Si una empresa verificada reclamó este perfil, se muestran sus datos y también las vacantes que publica ella.
      const { data: aud } = await supabase.rpc("empresa_audiencia" as never, { p_slug: id } as never);
      const eid = (aud as { empresa_id?: string | null } | null)?.empresa_id ?? null;
      if (eid) {
        const { data } = await supabase.rpc("empresa_publica", { p_empresa: eid, p_vacante: null });
        cuenta = ((data ?? []) as EmpresaPublica[])[0] ?? null;
        // El perfil de la propia plataforma no suma vacantes: la cuenta de Enlace es dueña de las que se reúnen de otras empresas.
        if (cuenta && id !== PERFIL_PROPIO) {
          const { data: v } = await supabase.from("vacantes").select(SELECT).eq("empresa_id", eid).eq("estado", "publicada").not("etiquetas", "cs", "{m:confidencial:si}").gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString()).order("created_at", { ascending: false }).limit(60);
          const propias = ((v ?? []) as unknown as VacanteRow[]).map(rowToVacante);
          const ya = new Set(vacantes.map((x) => x.id));
          vacantes = [...propias.filter((x) => !ya.has(x.id)), ...vacantes];
        }
      }
    }
    const slug = slugDe(nombre);
    const opiniones = await cargarOpiniones(slug).catch(() => null);
    const consultora = todas.some((j) => !!j.recluta && slugDe(j.recluta) === slug) || (vacantes.length === 0 && (await esConsultora(slug)));
    return { slug, nombre, consultora, cuenta, vacantes, opiniones, rx: radiografia(nombre, vacantes, todas), pulso: slug === PERFIL_PROPIO ? pulsoCasa(todas) : null, casa: slug === PERFIL_PROPIO ? await datosCasa(todas) : null, fija, portal, principalEmpleos: slug !== PERFIL_PROPIO && empleosEsPrincipal(slug, todas, await empresasHistoricas()) };
  },
  head: ({ loaderData, match }) => {
    // Enlace del panel «Todos los diseños»: ?c=wa3 trae el canal y el diseño de la imagen.
    const diseno = leerMarca((match.search as { c?: unknown }).c)?.diseno;
    if (!loaderData) return { meta: [{ title: "Empresa | Enlace Laboral" }, { name: "robots", content: "noindex" }] };
    const { nombre, vacantes, opiniones, slug } = loaderData;
    if (slug === PERFIL_PROPIO) {
      const titulo = "Enlace RD: perfil oficial de Enlace Laboral";
      const texto = "Reclutadores al servicio de la gente. Mira cómo revisamos las vacantes, lo que entró hoy y lo que puedes hacer gratis en Enlace Laboral.";
      return {
        meta: [{ title: titulo }, { name: "description", content: texto }, { property: "og:title", content: titulo }, { property: "og:description", content: texto }, ...metaImagen(imagenPagina("nosotros"), "Reclutadores al servicio de la gente")],
        links: [{ rel: "canonical", href: `${SITIO}/empresa/${slug}` }, { rel: "preconnect", href: "https://images.unsplash.com" }, { rel: "stylesheet", href: perfilOficialCss }],
      };
    }
    const g = general(opiniones ?? undefined);
    // La gente busca «<empresa> empleos / vacantes»: esas palabras van primero.
    const title = `${nombre}: empleos, vacantes y opiniones | Enlace Laboral`;
    const desc = `${g.promedio != null ? `${nombre} tiene ${g.promedio.toFixed(1)} de 5 estrellas en ${g.total} opiniones. ` : `Opiniones sobre ${nombre} y su proceso de selección. `}${vacantes.length ? `${vacantes.length} ${vacantes.length === 1 ? "vacante abierta" : "vacantes abiertas"} en República Dominicana.` : "Mira sus vacantes en Enlace Laboral."}`;
    const ld = g.promedio != null ? {
      "@context": "https://schema.org", "@type": "EmployerAggregateRating",
      itemReviewed: { "@type": "Organization", name: nombre }, ratingValue: g.promedio, ratingCount: g.total, bestRating: 5, worstRating: 1,
    } : null;
    return {
      meta: [{ title }, ...(loaderData.fija || esEmpresaGenerica(nombre) ? [{ name: "robots", content: "noindex, follow" }] : []), { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }, ...metaImagen(imagenLanding(slug, nombre, diseno, vacantes.length), loaderData.fija ? `${nombre} en Enlace Laboral` : `${nombre} tiene vacantes abiertas`)],
      links: [{ rel: "canonical", href: `${SITIO}/${loaderData.principalEmpleos ? "empleos" : "empresa"}/${slug}` }],
      scripts: ld ? [{ type: "application/ld+json", children: JSON.stringify(ld) }] : [],
    };
  },
  notFoundComponent: () => (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold">No encontramos esta empresa</h1>
        <p className="mt-2 text-muted-foreground">Puede que el enlace esté incompleto o que ya no tenga vacantes.</p>
        <Link to="/vacantes" className="btn-aplicar mt-6 inline-grid h-12 place-items-center rounded-xl px-6">Ver todas las vacantes</Link>
      </main>
      <Footer />
    </div>
  ),
  component: PerfilEmpresa,
});

const CHIP_BASE = "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full pl-1 pr-3 font-sans text-[12.5px] font-bold leading-none transition";
const CHIP_ALIADA = `${CHIP_BASE} bg-[#ffd84d] text-[#0a2f5c] shadow-[0_6px_16px_-10px_rgb(245_167_0/0.9)] ring-1 ring-[#e0a200]/40 hover:brightness-95`;
const CHIP_SECTOR = `${CHIP_BASE} bg-white text-[#0a2f5c] ring-1 ring-[#0a2f5c]/15 hover:ring-[#0a2f5c]/40`;

const SECCIONES: [string, string][] = [["sobre", "Resumen"], ["cultura", "Por qué aquí"], ["vacantes", "Vacantes"], ["transparencia", "Transparencia"], ["salarios", "Lo que paga"], ["clima", "Clima"], ["calificaciones", "Opiniones"], ["preparate", "Entrevista"]];

function PerfilEmpresa() {
  // La hora con que se calculan los tiempos: la de la página al conectarla; después, la real (ver lib/reloj).
  const horaPintado = useAhora();
  const d = Route.useLoaderData();
  const { data: opiniones } = useOpiniones(d.slug, d.opiniones ?? undefined);
  const [opinar, setOpinar] = useState<TipoOpinion | null>(null);
  const [todas, setTodas] = useState(false);
  const g = general(opiniones);
  const e = d.cuenta;
  const web = sitioSeguro(e?.sitio_web ?? null);
  const v = d.vacantes;
  const rx = d.rx;
  const color = colorEmpresa(d.nombre);
  const { data: aud, refetch: recargarAud } = useAudiencia(d.slug);
  const alCambiar = useCallback(() => void recargarAud(), [recargarAud]);
  const seguir = useSeguirEmpresa(d.slug, d.nombre, alCambiar);
  const { data: marca } = useMarca(e?.id);
  const conMarca = !!marca && !!((marca.fotos ?? []).length || (marca.beneficios ?? []).length || marca.cultura || marca.dia);
  const secciones = useMemo(() => SECCIONES.filter(([id]) => id !== "cultura" || conMarca), [conMarca]);
  const activa = useSeccionActiva(secciones.map(([id]) => id));
  const sello = rx.transparencia ? selloDe(rx.transparencia.puntaje, v.length) : null;
  const seguidores = aud?.seguidores ?? 0;

  // Vacantes nuevas desde la última visita (solo si la sigue en este navegador).
  const nuevas = useMemo(() => new Set(seguir.sigue && seguir.visto ? v.filter((x) => x.creado > seguir.visto!).map((x) => x.id) : []), [seguir.sigue, seguir.visto, v]);
  const ordenadas = useMemo(() => [...v].sort((a, b) => Number(nuevas.has(b.id)) - Number(nuevas.has(a.id))), [v, nuevas]);
  const visibles = todas ? ordenadas : ordenadas.slice(0, 6);

  const pctSueldo = v.length ? Math.round((rx.conSalario / v.length) * 100) : 0;
  const ultima = haceDias(rx.ultima, horaPintado);
  // Una consultora con cuenta verificada sigue activa aunque hoy no tenga vacantes abiertas: también atiende a empresas.
  const consultoraActiva = d.consultora && !!e?.verificada;
  const contratando = rx.ultima != null && horaPintado - new Date(rx.ultima).getTime() < 7 * 864e5;
  const provincias = rx.provincias.map((p) => p.nombre);
  // Sectores (una empresa puede ser de varios: un hotel, una planta de consumo masivo…). Cada sector da su sello y su enlace.
  const nPE = v.filter(esPrimerEmpleo).length;
  const nBi = v.filter(esBilingue).length;
  const nTech = v.filter(esTech).length;
  const nRemoto = v.filter(esRemotoOHibrido).length;
  const nGH = v.filter(esGestionHumana).length;
  const nTur = v.filter(esTuristica).length;
  const turistica = EMPRESA_TURISTICA.test(d.nombre) || (v.length > 0 && nTur / v.length >= .5);
  const planta = v.filter((x) => !ROL_COMERCIAL.test(x.titulo)); // mercaderistas y vendedores no deciden
  const nInd = planta.filter(esIndustrial).length;
  const industrial = esEmpresaIndustrial(d.nombre) || (planta.length > 0 && nInd / planta.length >= .5);
  // La escena de la portada es la del sector principal: el que más vacantes tiene (si el nombre es de hotel, turismo).
  const nSal = v.filter(esSalud).length;
  const saludNombre = EMPRESA_SALUD.test(d.nombre) && !EMPRESA_NO_SALUD.test(d.nombre) && !esEmpresaIndustrial(d.nombre) && !EMPRESA_TURISTICA.test(d.nombre);
  const salud = saludNombre || (v.length > 0 && nSal / v.length >= .5);
  const sectorPrevio: "turismo" | "industria" | null = turistica && (!industrial || EMPRESA_TURISTICA.test(d.nombre) || nTur >= nInd) ? "turismo" : industrial ? "industria" : turistica ? "turismo" : null;
  // Salud gana si el nombre es de una institución de salud (hospital, clínica, laboratorio, farmacia…).
  const principal: "turismo" | "industria" | "salud" | null = saludNombre ? "salud" : sectorPrevio ?? (salud ? "salud" : null);
  // Sello dorado «aliada» y marco que gira: solo empresas que registraron su cuenta (no el perfil de la propia plataforma).
  // Mismo criterio que la vitrina: tiene cuenta enlazada al perfil o publica directo con su cuenta («Publicada por la empresa»).
  const registrada = (!!e || v.some((x) => x.fuente === "Publicada por la empresa")) && d.slug !== PERFIL_PROPIO;

  const delEstado = !d.consultora && (esInstitucionEstado(d.nombre) || v.some((x) => x.categorias.includes("sector:publico")));

  const compartir = async () => {
    const url = `${SITIO}/empresa/${d.slug}`;
    const texto = `${d.nombre} en Enlace Laboral: ${v.length ? `${v.length} ${v.length === 1 ? "vacante abierta" : "vacantes abiertas"}, ` : ""}opiniones y qué tan claras son sus vacantes.`;
    try {
      if (navigator.share) await navigator.share({ title: d.nombre, text: texto, url });
      else { await navigator.clipboard.writeText(`${texto} ${url}`); toast.success("Enlace copiado"); }
    } catch { /* cancelado */ }
  };
  const alternarSeguir = () => {
    const ahora = seguir.alternar();
    toast.success(ahora ? `Sigues a ${d.nombre}` : `Dejaste de seguir a ${d.nombre}`, { description: ahora ? "Cuando vuelvas te marcamos las vacantes nuevas. Se guarda en este celular o computadora." : undefined });
  };

  if (d.slug === PERFIL_PROPIO) {
    return <PerfilOficial nombre={d.nombre} marca={marca} pulso={d.pulso} casa={d.casa} vacantes={v} opiniones={opiniones} sigue={seguir.sigue} onSeguir={alternarSeguir} onCompartir={() => void compartir()} />;
  }

  return (
    <div className="min-h-screen bg-[#f3f6fb] text-foreground">
      <Header />
      {marca?.portada ? (
        /* Portada con la foto que subió la empresa (20 dic 2026) */
        <div className="relative h-60 overflow-hidden bg-[#06142a] sm:h-80">
          <img src={marca.portada} alt={`Portada de ${d.nombre}`} className="absolute inset-0 size-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#06142a]/35 via-transparent to-[#06142a]/55" />
          {principal && (() => { const S = { turismo: { to: "/turismo", t: "Turismo", I: SimboloTurismo }, industria: { to: "/industria", t: "Industria", I: SimboloIndustria }, salud: { to: "/salud", t: "Salud", I: SimboloSalud } }[principal]; return (
            <Link to={S.to} className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-2xl bg-[#06142a]/60 px-3 py-2 text-white ring-1 ring-white/15 backdrop-blur-md transition hover:bg-[#06142a]/80 sm:left-6 sm:top-6"><S.I className="size-7" /><span className="leading-tight"><span className="block text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/70">Enlace</span><span className="block font-display text-lg font-bold">{S.t}</span></span></Link>
          ); })()}
        </div>
      ) : principal === "turismo" ? (
        /* Portada Enlace Turismo: playa al atardecer */
        <div className="relative h-60 overflow-hidden bg-[#06142a] sm:h-80">
          <EscenaPlaya compacta className="absolute inset-0 size-full" />
          <Link to="/turismo" className="absolute left-4 top-4 rounded-2xl bg-[#06142a]/60 px-3 py-2 ring-1 ring-white/15 backdrop-blur-md transition hover:bg-[#06142a]/80 sm:left-6 sm:top-6" aria-label="Volver a Enlace Turismo"><LogoTurismo claro className="scale-90 sm:scale-100" /></Link>
        </div>
      ) : principal === "salud" ? (
        /* Portada Enlace Salud: monitor cardíaco */
        <div className="relative h-60 overflow-hidden bg-[#04212b] sm:h-80">
          <EscenaSaludCompacta className="absolute inset-0 size-full" />
          <Link to="/salud" className="absolute left-4 top-4 rounded-2xl bg-[#04212b]/60 px-3 py-2 ring-1 ring-white/15 backdrop-blur-md transition hover:bg-[#04212b]/80 sm:left-6 sm:top-6" aria-label="Volver a Enlace Salud"><LogoSalud claro className="scale-90 sm:scale-100" /></Link>
        </div>
      ) : principal === "industria" ? (
        /* Portada Enlace Industria: parque industrial al amanecer */
        <div className="relative h-60 overflow-hidden bg-[#06142a] sm:h-80">
          <EscenaIndustria compacta className="absolute inset-0 size-full" />
          <Link to="/industria" className="absolute left-4 top-4 rounded-2xl bg-[#06142a]/60 px-3 py-2 ring-1 ring-white/15 backdrop-blur-md transition hover:bg-[#06142a]/80 sm:left-6 sm:top-6" aria-label="Volver a Enlace Industria"><LogoIndustria claro className="scale-90 sm:scale-100" /></Link>
        </div>
      ) : (
      /* Portada con el color de la empresa */
      <div className="relative h-44 overflow-hidden sm:h-60" style={{ backgroundColor: "#0a2f5c" }}>
        <div aria-hidden="true" className="absolute -left-24 -top-32 size-[28rem] rounded-full opacity-70 blur-3xl animate-[flota_14s_ease-in-out_infinite]" style={{ backgroundColor: color }} />
        <div aria-hidden="true" className="absolute -right-10 top-0 size-80 rounded-full bg-[#1d6ff2] opacity-50 blur-3xl animate-[flota_18s_ease-in-out_infinite_reverse]" />
        <div aria-hidden="true" className="absolute -bottom-36 left-1/3 size-80 rounded-full bg-[#f5a700] opacity-25 blur-3xl" />
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.1]" style={{ backgroundImage: "radial-gradient(white 1px, transparent 1px)", backgroundSize: "18px 18px" }} />
        <p aria-hidden="true" className="absolute -bottom-6 right-4 select-none whitespace-nowrap font-display text-[5rem] font-bold leading-none text-white/[0.06] sm:text-[8rem]">{d.nombre}</p>
      </div>
      )}

      <main className="mx-auto -mt-20 max-w-6xl px-4 pb-28 sm:-mt-24 sm:px-6 lg:pb-16">
        {/* Tarjeta principal */}
        <section className="relative rounded-3xl border border-white/60 bg-surface/95 p-5 shadow-[0_30px_60px_-35px_rgb(10_47_92/0.55)] backdrop-blur sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="relative -mt-16 w-fit sm:-mt-24">
              {/* Con logo: el aro y, alrededor, un punteado amarillo fino y suave. Sin marco blanco. */}
              {marca?.logo && <svg aria-hidden="true" viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[7px] size-[calc(100%+14px)]"><circle className="fx-marcha" cx="50" cy="50" r="49" fill="none" stroke="#ffd84d" strokeOpacity="0.75" strokeWidth="1.5" strokeDasharray="3 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>}
              {marca?.logo ? <LogoCirculo src={marca.logo} className="size-24 sm:size-32" /> : (
                <div className="rounded-[1.75rem] bg-white p-2 shadow-xl">{principal === "turismo" ? <SelloTurismo aliado={registrada} gira={registrada} className="size-20 sm:size-28" /> : principal === "industria" ? <SelloIndustria aliado={registrada} gira={registrada} className="size-20 sm:size-28" /> : principal === "salud" ? <SelloSalud aliado={registrada} gira={registrada} className="size-20 sm:size-28" /> : <EmpresaAvatar nombre={d.nombre} className="size-20 text-4xl sm:size-28 sm:text-6xl" />}</div>
              )}
              {!contratando && consultoraActiva && <span className="absolute -bottom-2 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0f7a43] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-lg"><span className="size-2 rounded-full bg-white" /> Activa</span>}
              {contratando && <span className="absolute -bottom-2 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0f7a43] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-lg"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-75" /><span className="relative inline-flex size-2 rounded-full bg-white" /></span> Contratando</span>}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-[1.7rem] font-bold leading-[1.05] tracking-tight md:text-[2.5rem]">{d.nombre}</h1>
              {/* 1) Sellos de confianza: lo que la empresa se ganó o demostró (20 dic 2026) */}
              {d.consultora && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] px-3 py-1 text-[12.5px] font-bold text-[#0a2f5c] ring-1 ring-[#0a2f5c]/15" title="Recluta personal para otras empresas"><Users className="size-4" aria-hidden="true" /> Consultora de reclutamiento · busca personal para sus clientes</p>}
              {d.consultora && <Link to="/consultoras" className="ml-2 text-[13px] font-semibold text-[#1557c4] hover:underline">Ver Enlace Consultoras</Link>}
              {delEstado && (
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <Link to="/empleos/$slug" params={{ slug: "sector-publico" }} hash="instituciones" title="Distintivo de Enlace Laboral, no es un sello oficial" className={`${CHIP_BASE} bg-[#0a2f5c] text-white hover:bg-[#0d3b73]`}><span className="grid size-6 place-items-center rounded-full bg-white/15 text-[#ffd84d]"><SimboloEstado className="size-4" /></span>Institución del Estado</Link>
                  <span className="text-[13px] text-muted-foreground">Sus vacantes son empleos públicos.{d.portal && <> <a href={d.portal} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1557c4] hover:underline">Ver su portal de vacantes</a></>}</span>
                </div>
              )}
              {(e?.verificada || sello || registrada) && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2" aria-label="Sellos de confianza">
                  {e?.verificada && <span className={`${CHIP_BASE} bg-[#e9f8f0] text-[#0b5a32] ring-1 ring-[#0f7a43]/20`} title="Verificamos que existe con su RNC y un contacto real"><span className="grid size-6 place-items-center rounded-full bg-[#0f7a43] text-white"><BadgeCheck className="size-4" /></span>Verificada</span>}
                  {sello && <a href="#transparencia" className="transition hover:brightness-95"><SelloEmpresa s={sello} tam="fila" /></a>}
                  {registrada && <span className={`${CHIP_BASE} bg-[#0a2f5c] text-white ring-1 ring-[#0a2f5c]`} title={e ? "Tiene cuenta en Enlace y maneja su perfil y sus vacantes" : "Nos envía sus vacantes directo"}><span className="grid size-6 place-items-center rounded-full bg-white/15 text-[#ffd84d]"><Handshake className="size-4" /></span>Aliada de Enlace</span>}
                </div>
              )}
              {/* 2) Sección principal (su sector) y 3) las demás secciones donde también contrata */}
              {(() => {
                const sec = {
                  turismo: { to: "/turismo", t: "Enlace Turismo", I: SimboloTurismo },
                  industria: { to: "/industria", t: "Enlace Industria", I: SimboloIndustria },
                  salud: { to: "/salud", t: "Enlace Salud", I: SimboloSalud },
                  tech: { to: "/tech", t: "Enlace Tech", I: SimboloTech },
                } as const;
                const techFuerte = v.length > 0 && nTech / v.length >= .5;
                const top: keyof typeof sec | null = principal ?? (techFuerte ? "tech" : null);
                const otras: { to: string; t: string; I: (p: { className?: string }) => React.ReactNode }[] = [];
                if (turistica && top !== "turismo") otras.push({ ...sec.turismo, t: "Turismo" });
                if (industrial && top !== "industria") otras.push({ ...sec.industria, t: "Industria" });
                if (salud && top !== "salud") otras.push({ ...sec.salud, t: "Salud" });
                if (nTech > 0 && top !== "tech") otras.push({ ...sec.tech, t: "Tecnología" });
                if (nGH > 0) otras.push({ to: "/gestion-humana", t: "Gestión Humana", I: SimboloGH });
                if (nPE > 0) otras.push({ to: "/primer-empleo", t: "Primer empleo", I: SimboloPrimerEmpleo });
                if (nRemoto > 0) otras.push({ to: "/remoto", t: "Remoto", I: SimboloRemoto });
                if (nBi > 0) otras.push({ to: "/bilingue", t: "Bilingüe", I: SimboloBilingue });
                const P = top ? sec[top] : null;
                const estetica = top === "salud" && esEstetica(d.nombre); // «Enlace Salud · Medicina estética», directo a ese filtro
                const chip = P && { className: registrada ? CHIP_ALIADA : CHIP_SECTOR, children: <><span className="grid size-6 place-items-center rounded-full bg-white/70"><P.I className="size-5" /></span>{P.t}{estetica && ` · ${SECTOR_ESTETICA}`}</> };
                return (
                  <>
                    {P && chip && (
                      <div className="mt-2">
                        {estetica ? <Link to="/salud" search={{ tipo: "estetica" }} hash="vacantes" {...chip} /> : <Link to={P.to} {...chip} />}
                      </div>
                    )}
                    {otras.length > 0 && (
                      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
                        <span className="font-semibold">{P ? "También contrata en:" : "Contrata en:"}</span>
                        {otras.map((o, k) => (
                          <span key={o.to} className="inline-flex items-center gap-2">
                            {k > 0 && <span aria-hidden="true" className="text-border">·</span>}
                            <Link to={o.to} className="inline-flex items-center gap-1 font-semibold text-[#1557c4] hover:underline"><o.I className="size-4" />{o.t}</Link>
                          </span>
                        ))}
                      </p>
                    )}
                  </>
                );
              })()}
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                {(d.consultora || e?.sector) && <span className="inline-flex items-center gap-1.5"><Briefcase className="size-4" /> {d.consultora ? "Consultoría y reclutamiento" : sectorVisible(d.nombre, e?.sector)}</span>}
                {(e?.provincia || provincias[0]) && <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" /> {e?.provincia ?? provincias[0]}{provincias.length > 1 ? ` y ${provincias.length - 1} más` : ""}</span>}
                {web && <a href={web} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 hover:underline"><Globe className="size-4" /> {new URL(web).hostname.replace(/^www\./, "")}</a>}
                {ultima && <span className="inline-flex items-center gap-1.5"><Sparkles className="size-4" /> Última vacante {ultima}</span>}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                {g.promedio != null ? (
                  <a href="#calificaciones" className="inline-flex items-center gap-2 font-bold"><span className="text-lg">{g.promedio.toFixed(1)}</span><Estrellas valor={g.promedio} /><span className="text-sm font-semibold text-muted-foreground">({g.total} opiniones)</span></a>
                ) : (
                  <a href="#calificaciones" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground"><Star className="size-4 text-[#f5a700]" fill="currentColor" strokeWidth={0} /> {g.total ? `${g.total} ${g.total === 1 ? "opinión" : "opiniones"}` : "Sin opiniones todavía"}</a>
                )}
                <span className="text-border">·</span>
                <button type="button" onClick={() => setOpinar("trabajo")} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1557c4] hover:underline"><PenLine className="size-4" /> Calificar empresa</button>
                {seguidores >= 3 && <><span className="text-border">·</span><span className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground"><Users className="size-4" /> {seguidores.toLocaleString("es-DO")} la siguen</span></>}
              </div>
            </div>
            <div className="hidden gap-2 sm:flex sm:self-start">
              <button type="button" onClick={() => void compartir()} aria-label="Compartir" className="grid size-11 place-items-center rounded-full border border-border hover:bg-secondary"><Share2 className="size-4" /></button>
              <BotonSeguir sigue={seguir.sigue} onClick={alternarSeguir} />
            </div>
          </div>

          {/* Cifras clave */}
          <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-5">
            <Cifra t="Personas vieron sus vacantes" href="#vacantes" ancho extra={(aud?.vistas ?? 0) > 0 ? `+${(aud?.vistas ?? 0).toLocaleString("es-DO")} este mes` : undefined}>{(aud?.vistasTotal ?? 0) > 0 ? <Contador a={aud!.vistasTotal} /> : "–"}</Cifra>
            <Cifra t="Vacantes abiertas" href="#vacantes"><Contador a={v.length} /></Cifra>
            <Cifra t="Índice de transparencia" href="#transparencia">{rx.transparencia ? <><Contador a={rx.transparencia.puntaje} /><span className="text-base text-muted-foreground">/100</span></> : "–"}</Cifra>
            <Cifra t="Dicen el sueldo" href="#salarios">{v.length ? <Contador a={pctSueldo} sufijo="%" /> : "–"}</Cifra>
            <Cifra t={g.promedio != null ? `${g.total} opiniones` : "Calificación"} href="#calificaciones">{g.promedio != null ? <span className="inline-flex items-center gap-1.5">{g.promedio.toFixed(1)}<Star className="size-5 text-[#f5a700]" fill="currentColor" strokeWidth={0} /></span> : <span className="text-base text-muted-foreground">Sé la primera</span>}</Cifra>
          </dl>

          <nav className="sticky top-16 z-20 -mx-5 mt-5 -mb-2 flex gap-1 overflow-x-auto bg-surface/95 px-5 py-2 text-sm font-bold backdrop-blur [scrollbar-width:none] sm:-mx-7 sm:px-7" aria-label="Secciones">
            {secciones.map(([id, t]) => (
              <a key={id} href={`#${id}`} aria-current={activa === id ? "true" : undefined}
                className={`shrink-0 rounded-full px-4 py-2 transition-colors ${activa === id ? "bg-[#0a2f5c] text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>{t}{id === "vacantes" ? ` (${v.length})` : ""}</a>
            ))}
          </nav>
        </section>

        {(e || registrada) && (
          <p className="mt-4 flex items-start gap-3 rounded-2xl border border-[#0f7a43]/20 bg-[#ecfaf2] p-4 text-sm text-[#0b5a32]">
            <TrendingUp className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <span><b>{d.nombre} tiene cuenta {e?.verificada ? "verificada " : ""}en Enlace{sello ? ` y sello ${sello.t}` : ""}.</b> Las empresas con cuenta{sello ? " y sello" : ""} suelen tener más alcance en Enlace: sus vacantes reciben más visitas y más aplicaciones.</span>
          </p>
        )}
        {!e && !registrada && <ReclamaEmpresa slug={d.slug} nombre={d.nombre} a={aud} vacantes={v.length} puntaje={rx.transparencia?.puntaje ?? null} sello={sello} />}

        {seguir.sigue && nuevas.size > 0 && (
          <a href="#vacantes" className="mt-4 flex items-center gap-3 rounded-2xl bg-[#0f7a43] p-4 font-bold text-white shadow-lg entra">
            <BellRing className="size-5 shrink-0" /> {nuevas.size} {nuevas.size === 1 ? "vacante nueva" : "vacantes nuevas"} desde tu última visita
          </a>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="min-w-0 space-y-6">
            {/* Sobre */}
            <Aparece id="sobre" className="rounded-3xl border border-border bg-surface p-6 md:p-7">
              <h2 className="font-display text-xl font-bold tracking-tight">Sobre {d.nombre}</h2>
              <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">{e?.descripcion?.trim() || resumenAuto(d.nombre, rx, d.consultora)}</p>
              {rx.areas.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{rx.areas.map((a) => <span key={a.t} className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">{a.t}</span>)}</div>}
              {e && senalesEmpresa(e).length > 0 && (
                <ul className="mt-4 space-y-1.5 text-sm">{senalesEmpresa(e).map((t) => <li key={t} className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-4 text-[#0f7a43]" /> {t}</li>)}</ul>
              )}
              {e && <p className="mt-4 text-xs text-muted-foreground">Este perfil lo maneja la empresa. ¿Trabajas en {d.nombre} y no reconoces a quien lo maneja? <Link to="/contacto" search={{ tipo: "perfil", empresa: d.slug }} hash="escribir" className="font-semibold underline">Avísanos</Link>.</p>}
            </Aparece>

            {marca && <MarcaEmpleadora m={marca} nombre={d.nombre} />}

            {/* Vacantes */}
            <Aparece id="vacantes">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 className="font-display text-xl font-bold tracking-tight">{v.length ? `${v.length} ${v.length === 1 ? "vacante abierta" : "vacantes abiertas"}` : consultoraActiva ? "Consultora activa" : "Sin vacantes abiertas ahora"}</h2>
                {v.length > 0 && !seguir.sigue && <button type="button" onClick={alternarSeguir} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1557c4] hover:underline"><Bell className="size-4" /> Avísame de las nuevas</button>}
              </div>
              {v.length === 0 ? (
                <div className="mt-3 rounded-3xl border border-dashed border-border bg-surface p-6">
                  <p className="text-muted-foreground">{consultoraActiva ? `${d.nombre} recluta para otras empresas. Síguela para ver sus próximas vacantes${web ? " o visita su página si tu empresa necesita contratar" : ""}.` : "Ahora mismo no tiene vacantes abiertas en Enlace."}</p>
                  <button type="button" onClick={alternarSeguir} className="btn-aplicar mt-4 inline-flex h-11 items-center gap-2 rounded-full px-5"><Bell className="size-4" /> {seguir.sigue ? "Ya la sigues" : "Seguir a esta empresa"}</button>
                </div>
              ) : (
                <>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {visibles.map((x) => (
                      <div key={x.id} className="relative">
                        {nuevas.has(x.id) && <span className="absolute -top-2 left-4 z-10 rounded-full bg-[#0f7a43] px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow">Nueva para ti</span>}
                        <VacanteTarjeta job={x} />
                      </div>
                    ))}
                  </div>
                  {ordenadas.length > 6 && (
                    <button type="button" onClick={() => setTodas(!todas)} className="mx-auto mt-4 flex h-11 items-center gap-2 rounded-full border border-border bg-surface px-5 font-bold hover:bg-secondary">
                      {todas ? "Ver menos" : `Ver las ${ordenadas.length} vacantes`} <ChevronDown className={`size-4 transition-transform ${todas ? "rotate-180" : ""}`} />
                    </button>
                  )}
                  {d.principalEmpleos && <p className="mt-4 text-center text-sm"><Link to="/empleos/$slug" params={{ slug: d.slug }} className="font-bold text-[#1557c4] hover:underline">Empleos y vacantes en {d.nombre} →</Link></p>}
                </>
              )}
            </Aparece>

            <Transparencia r={rx} nombre={d.nombre} />
            <Salarios r={rx} />
            <MapaContrata r={rx} />
            <ADN r={rx} />
            <Clima o={opiniones} onOpinar={() => setOpinar("trabajo")} />

            {/* Calificaciones */}
            <div className="rounded-3xl border border-border bg-surface p-6 md:p-7">
              <Calificaciones datos={opiniones} nombre={d.nombre} onOpinar={setOpinar} />
            </div>

            <Preparate r={rx} o={opiniones} nombre={d.nombre} />
            <Parecidas r={rx} />
          </div>

          <aside className="hidden h-fit space-y-4 lg:sticky lg:top-36 lg:block">
            <div className="relative overflow-hidden rounded-3xl bg-[#0a2f5c] p-6 text-white">
              <div aria-hidden="true" className="absolute -right-12 -top-12 size-40 rounded-full opacity-60 blur-2xl" style={{ backgroundColor: color }} />
              <p className="relative text-lg font-extrabold leading-tight">¿Aplicaste o trabajaste en {d.nombre}?</p>
              <p className="relative mt-2 text-sm text-white/80">Tu opinión ayuda a otra persona a decidir. Nunca mostramos tu nombre.</p>
              <div className="relative mt-4 grid gap-2">
                <button type="button" onClick={() => setOpinar("trabajo")} className="h-11 rounded-full bg-white font-bold text-[#0a2f5c] hover:bg-white/90">Opinar de trabajar aquí</button>
                <button type="button" onClick={() => setOpinar("proceso")} className="h-11 rounded-full border border-white/40 font-bold hover:bg-white/10">Opinar del proceso de selección</button>
              </div>
            </div>
            <div className="rounded-3xl border border-border bg-surface p-5">
              <p className="font-extrabold">No te pierdas sus vacantes</p>
              <p className="mt-1 text-sm text-muted-foreground">Síguela y, cuando vuelvas, te marcamos lo nuevo.</p>
              <div className="mt-3"><BotonSeguir sigue={seguir.sigue} onClick={alternarSeguir} ancho /></div>
            </div>
            <Link to="/empresas-claras" className="flex gap-3 rounded-3xl border border-border bg-surface p-5 text-sm hover:border-[#f5a700]">
              <Award className="size-5 shrink-0 text-[#e0a200]" />
              <span><span className="block font-extrabold">{sello ? `${d.nombre} tiene el sello ${sello.t}` : "Empresas con vacantes claras"}</span><span className="text-muted-foreground">Mira el ranking del mes: las que dicen sueldo, requisitos y funciones.</span></span>
            </Link>
            <div className="flex gap-3 rounded-3xl border border-border bg-surface p-5 text-sm text-muted-foreground">
              <ShieldCheck className="size-5 shrink-0 text-[#0f7a43]" />
              <p>{e?.verificada ? "Verificamos que esta empresa existe con su RNC y un contacto real." : "Revisamos cada vacante de esta empresa antes de publicarla."} Aplicar es gratis: ninguna empresa seria te cobra por contratarte.</p>
            </div>
          </aside>
        </div>
      </main>

      {/* Barra fija en el celular */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-border bg-surface/95 p-3 backdrop-blur lg:hidden" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <button type="button" onClick={() => void compartir()} aria-label="Compartir" className="grid size-12 shrink-0 place-items-center rounded-full border border-border"><Share2 className="size-4" /></button>
        <BotonSeguir sigue={seguir.sigue} onClick={alternarSeguir} compacto />
        {v.length > 0
          ? <a href="#vacantes" className="btn-aplicar inline-flex h-12 flex-1 items-center justify-center rounded-full px-4">Ver {v.length} {v.length === 1 ? "vacante" : "vacantes"}</a>
          : <button type="button" onClick={() => setOpinar("trabajo")} className="btn-aplicar inline-flex h-12 flex-1 items-center justify-center rounded-full px-4">Calificar empresa</button>}
      </div>

      <Footer />
      {opinar && <Opinar slug={d.slug} nombre={d.nombre} tipoInicial={opinar} onCerrar={() => setOpinar(null)} />}
    </div>
  );
}

function resumenAuto(nombre: string, r: Radiografia, consultora = false): string {
  if (consultora && r.total) {
    const areas = r.areas.slice(0, 2).map((a) => a.t.toLowerCase()).join(" y ");
    return `${nombre} es una consultora de reclutamiento: busca personal para otras empresas, y por eso algunas de sus vacantes no dicen el nombre del cliente. En los últimos 30 días reunimos ${r.total} ${r.total === 1 ? "vacante suya" : "vacantes suyas"} en Enlace Laboral${areas ? `, sobre todo en ${areas}` : ""}. Abajo ves qué tan claras son, cuánto pagan y lo que opinan quienes aplicaron con ella.`;
  }
  if (consultora) return `${nombre} es una consultora de reclutamiento: busca personal para otras empresas. Hoy no tiene vacantes abiertas en Enlace Laboral.`;
  if (!r.total) return `Hoy no hay vacantes abiertas de ${nombre} en Enlace Laboral. Aquí ves lo que opinan las personas que aplicaron o trabajaron ahí.`;
  const areas = r.areas.slice(0, 2).map((a) => a.t.toLowerCase()).join(" y ");
  const donde = r.provincias.slice(0, 2).map((p) => p.nombre.replace(/\s*\(.*\)/, "")).join(" y ");
  return `${nombre} busca talento sobre todo en ${areas}${donde ? `, en ${donde}` : ""}. En los últimos 30 días reunimos ${r.total} ${r.total === 1 ? "vacante suya" : "vacantes suyas"} en Enlace Laboral${r.sinExperiencia ? `, ${r.sinExperiencia} sin pedir experiencia` : ""}. Abajo ves qué tan claras son, cuánto pagan y lo que opinan quienes aplicaron o trabajaron ahí.`;
}

function Cifra({ t, href, children, extra, ancho }: { t: string; href: string; children: React.ReactNode; extra?: string; ancho?: boolean }) {
  return (
    <a href={href} className={`group relative bg-surface p-4 transition-colors hover:bg-[#f7f9fd] ${ancho ? "col-span-2 md:col-span-1" : ""}`}>
      <dd className="flex items-baseline gap-1.5 font-display text-2xl font-bold leading-none md:text-[1.7rem]">{ancho && <Eye className="size-5 self-center text-[#1d6ff2]" aria-hidden="true" />}{children}</dd>
      <dt className="mt-1.5 text-xs font-semibold text-muted-foreground group-hover:text-foreground">{t}</dt>
      {extra && <dd className="mt-1.5 w-fit rounded-full bg-[#ecfaf2] px-2 py-0.5 text-[10.5px] font-bold tabular-nums text-[#0f7a43] ring-1 ring-[#0f7a43]/15">{extra}</dd>}
    </a>
  );
}

function BotonSeguir({ sigue, onClick, ancho = false, compacto = false }: { sigue: boolean; onClick: () => void; ancho?: boolean; compacto?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={sigue}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-bold transition-all ${compacto ? "h-12 px-4" : "h-11 px-5"} ${ancho ? "w-full" : ""} ${sigue ? "border border-[#0f7a43]/30 bg-[#0f7a43]/10 text-[#0f7a43]" : "border border-[#0a2f5c] bg-[#0a2f5c] text-white hover:bg-[#0d3a70]"}`}>
      {sigue ? <BellRing className="size-4" /> : <Bell className="size-4" />} {sigue ? "Siguiendo" : "Seguir"}
    </button>
  );
}

/** Qué sección se está leyendo, para resaltarla en la barra. */
function useSeccionActiva(ids: string[]) {
  const [activa, setActiva] = useState(ids[0] ?? "");
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const vis = new Map<string, number>();
    const io = new IntersectionObserver((es) => {
      for (const x of es) vis.set(x.target.id, x.isIntersecting ? x.boundingClientRect.top : Infinity);
      const top = [...vis.entries()].filter(([, y]) => y !== Infinity).sort((a, b) => Math.abs(a[1] - 140) - Math.abs(b[1] - 140))[0];
      if (top) setActiva(top[0]);
    }, { rootMargin: "-130px 0px -55% 0px" });
    for (const id of ids) { const el = document.getElementById(id); if (el) io.observe(el); }
    return () => io.disconnect();
  }, [ids.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  return activa;
}
