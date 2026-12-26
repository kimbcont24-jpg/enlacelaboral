import "./lib/error-capture";
import { PLUS_ACTIVO } from "@/lib/plus-flag";
import { rutaPlus } from "@/lib/plus-servidor";
import { ADS_TXT } from "@/lib/anuncios";
import { TALENTO_LISTO_ACTIVO } from "@/lib/talento-listo-flag";
import { VITRINA_ACTIVA } from "@/lib/vitrina-flag";
import { TIPOS_CORREO, asuntoEmprende, correoEmprende, ejemploEmprende, enlaceGestion, type CorreoEmprende } from "@/lib/correo-emprende";
import { asuntoAplicacion, correoAplicacion, EJEMPLO_APLICACION, responderA, textoAplicacion, type AplicacionReenvio } from "@/lib/correo-aplicacion";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { agruparAvisos, asuntoAviso, correoAviso, ejemploAviso, textoPush, type AvisoCandidato } from "@/lib/correo-candidato";
import webpush from "web-push";
import { VAPID_PUBLICA } from "@/lib/vapid";

import { consumeLastCapturedError } from "./lib/error-capture";
import { enviarCodigo } from "./lib/enviar-codigo.server";
import { renderErrorPage } from "./lib/error-page";
import { combosActivos, filtrarLanding, landingEmpresa, landingsArea, landingsColeccion, landingsNivel, landingsProvincia, landingsPuesto, MIN_VACANTES_COMBO, nombreCorto, resolverLanding, slug, slugDeLugar, tituloLanding } from "./lib/empleos";
import { empresasHistoricas, empresaVaAGoogle } from "./lib/empresas-historicas";
import { imagenLanding } from "./lib/og-meta";
import { articulo as ogPortadaArticulo } from "./lib/og-blog";
import { nodoEmpresa, puestosDe } from "./lib/og-empresa";
import { datosBusqueda, datosGrupo, nodoGrupo, realesDe, tableroDe } from "./lib/og-grupos";
import { estadoGrupo, nodoEstado, nodoVariante } from "./lib/og-variantes";
import { esPagina, imagenModelo, modeloDeEnlace, modelosDe, paginaDeRuta } from "./lib/variantes";
import { clasico, clasicoBusqueda } from "./lib/og-grupos-clasicos";
import { logoListo } from "./lib/og-logo";
import { ilustracionDe } from "./lib/blog-temas";
import { marcaDe } from "./lib/motivar-empresas";
import { busquedaConocida } from "./lib/grupos";
import { busquedaLimpia, esAnterior, type Diseno } from "./lib/grupos-enlace";
import { NOMBRE_PUESTO, calcularObservatorio, esMesValido, mesActual, mesesObservatorio, nombreMes, rangoMes, type FilaObs, type Observatorio } from "./lib/observatorio";
import { imagenDuelo, imagenObservatorio, imagenVacante, render } from "./lib/og";
import { portadaIG2, vacanteIG2 } from "./lib/ig";
import { categoria, minutosLectura } from "./lib/blog";
import { contarDemanda } from "./lib/insignias-demanda";
import { aligerar, empresaDe, fetchPublicadas, leerMeta, publicadasServidor, rowToVacante, SELECT as SELECT_VACANTES, SITIO, type VacanteRow } from "./lib/vacantes";
import { MAX_OTRAS, otrasDe, parecidasA, parecidasACerrada, type InfoCerrada, type RespuestaParecidas } from "./lib/parecidas";
import { asuntoGracias, correoGracias, EJEMPLO_GRACIAS, type VacanteGracias } from "./lib/correo-gracias";
import { correoAvisoReclamo, correoCodigoReclamo } from "./lib/correo-reclamo";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;
  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;
  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Las fechas que arma el servidor deben salir en hora de RD, igual que en el teléfono de la persona.
// Si el servidor usa UTC, una vacante de las 10 p. m. sale con otro día y React ve dos páginas distintas (error #418).
process.env["TZ"] = "America/Santo_Domingo";

const SB_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SB_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

/** Direcciones viejas o alternas que deben llevar (301) al dominio oficial, para que Google indexe una sola versión. */
const HOSTS_VIEJOS = new Set(["enlace-rd.vercel.app", "www.enlacelaboralrd.com"]);

async function sitemap(): Promise<Response> {
  const origen = SITIO;
  const hoy = new Date().toISOString().slice(0, 10);
  const desde = new Date(Date.now() - 30 * 864e5).toISOString();
  let filas: { id: string; created_at: string; etiquetas: string[] | null; provincia: string | null; area: string | null; titulo: string | null }[] = [];
  try {
    // Supabase entrega máximo 1000 filas por pedido: se piden por lotes hasta tenerlas todas.
    for (let d = 0; d < 50_000; d += 1000) {
      const r = await fetch(`${SB_URL}/rest/v1/vacantes?select=id,created_at,etiquetas,provincia,area,titulo&estado=eq.publicada&created_at=gte.${encodeURIComponent(desde)}&order=created_at.desc,id.asc&offset=${d}&limit=1000`, { headers: { apikey: SB_KEY } });
      if (!r.ok) break;
      const lote = (await r.json()) as typeof filas;
      filas.push(...lote);
      if (lote.length < 1000) break;
    }
  } catch {
    filas = [];
  }
  const fijas = ["/", "/vacantes", "/empresas-contratando", "/turismo", "/industria", "/primer-empleo", "/directo", ...(VITRINA_ACTIVA ? ["/emprende", "/emprende/unete", "/emprende/pedir"] : []), "/salud", "/bilingue", "/tech", "/remoto", "/mandos-medios", "/directivos", "/gestion-humana", "/consultoras", "/empresas", "/recursos", "/cv", "/banco-de-talento", ...(TALENTO_LISTO_ACTIVO ? ["/talento-listo"] : []), ...(PAGOS_ACTIVOS ? ["/impulso"] : []), ...(PLUS_ACTIVO ? ["/plus"] : []), "/herramientas", "/salarios", "/herramientas/salario-neto", "/herramientas/liquidacion", "/herramientas/regalia-pascual", "/herramientas/comparar-ofertas", "/herramientas/brujula", "/entrevista", "/herramientas/verificar-oferta", "/herramientas/generador-flyers", "/insignias", "/empresas-claras", "/pulso", "/encuestas", "/empresas-sonadas", "/duelo", "/jornadas", "/alianzas", "/empleo-para-todos", "/legal", "/seguridad", "/terminos", "/privacidad", "/cookies", ...(PAGOS_ACTIVOS || PLUS_ACTIVO ? ["/reembolsos"] : []), "/nosotros", "/contacto", "/descubrir", "/explorar"].map((p) => `<url><loc>${origen}${p === "/" ? "/" : p}</loc><lastmod>${hoy}</lastmod><changefreq>${p === "/" || p === "/vacantes" ? "hourly" : "weekly"}</changefreq></url>`);
  const vacantes = filas.map((f) => `<url><loc>${origen}/vacantes/${f.id}</loc><lastmod>${f.created_at.slice(0, 10)}</lastmod></url>`);
  let notas: { slug: string; updated_at: string }[] = [];
  try {
    const r = await fetch(`${SB_URL}/rest/v1/blog_articulos?select=slug,updated_at&estado=eq.publicado&order=publicado_at.desc&limit=500`, { headers: { apikey: SB_KEY } });
    if (r.ok) notas = (await r.json()) as typeof notas;
  } catch {
    notas = [];
  }
  let fichas: string[] = [];
  if (VITRINA_ACTIVA) {
    try {
      const r = await fetch(`${SB_URL}/rest/v1/rpc/vitrina_publicos`, { method: "POST", headers: { apikey: SB_KEY, "content-type": "application/json" }, body: "{}" });
      if (r.ok) fichas = ((await r.json()) as { slug: string }[]).map((f) => `<url><loc>${origen}/emprende/${f.slug}</loc><lastmod>${hoy}</lastmod></url>`);
    } catch { fichas = []; }
  }
  const blog = [`<url><loc>${origen}/blog</loc><lastmod>${hoy}</lastmod><changefreq>daily</changefreq></url>`, ...notas.map((n) => `<url><loc>${origen}/blog/${n.slug}</loc><lastmod>${n.updated_at.slice(0, 10)}</lastmod></url>`)];
  // Empresas: solo las que tienen suficientes vacantes y un nombre real (ver empresaIndexable). Antes iban ~1.000
  // páginas de una sola vacante y Google las dejaba en «Descubierta: sin indexar», gastando el rastreo del sitio.
  const porEmpresa = new Map<string, { nombre: string; n: number }>();
  for (const f of filas) for (const t of f.etiquetas ?? []) if (t.startsWith("m:empresa:") && t.length > 10) {
    const nombre = t.slice(10); const k = slug(nombre); const e = porEmpresa.get(k) ?? { nombre, n: 0 }; e.n++; porEmpresa.set(k, e);
  }
  // La página de una empresa sigue en Google aunque hoy no tenga vacantes: cuenta todo su historial (ver lib/empresas-historicas).
  const historicas = await empresasHistoricas();
  for (const h of historicas.values()) if (!porEmpresa.has(h.slug)) porEmpresa.set(h.slug, { nombre: h.nombre, n: 0 });
  const empresas = [...porEmpresa].filter(([k, e]) => { if (historicas.size && !historicas.has(k)) return false; const l = resolverLanding(k, []) ?? landingEmpresa(e.nombre); return l.tipo === "empresa" && empresaVaAGoogle(l, e.n, historicas); }).map(([k]) => k);
  // Provincias y áreas sin vacantes llevan noindex: no se mandan en el sitemap.
  const provConVacantes = new Set(filas.map((f) => f.provincia)); const areaConVacantes = new Set(filas.map((f) => f.area));
  const conVacantes = (l: { tipo: string; nombre: string }) => filas.length === 0 || (l.tipo === "provincia" ? l.nombre === "Remoto desde RD" || provConVacantes.has(l.nombre) : areaConVacantes.has(l.nombre));
  // Con la imagen de cada grupo, para que Google la encuentre (la misma dirección que se ve en la página). Las de empresas no llevan.
  const deEmpresa = new Set(empresas);
  const urlEmpleos = (s: string) => `<url><loc>${origen}/empleos/${s}</loc><lastmod>${porEmpresa.get(s)?.n === 0 ? historicas.get(s)?.ultima ?? hoy : hoy}</lastmod><changefreq>daily</changefreq>${deEmpresa.has(s) ? "" : `<image:image><image:loc>${imagenLanding(s).replace(/&/g, "&amp;")}</image:loc></image:image>`}</url>`;
  const landings = [...landingsColeccion.map((l) => l.slug), ...[...landingsProvincia, ...landingsArea].filter(conVacantes).map((l) => l.slug), ...empresas].filter(Boolean).map(urlEmpleos);
  // Puestos (/empleos/chofer) y combinaciones (/empleos/chofer-en-santiago): solo con 3 vacantes o más.
  const comoVacantes = filas.map((f) => ({ titulo: f.titulo ?? "", provincia: f.provincia ?? "", area: f.area ?? "", modalidad: "" })) as unknown as Parameters<typeof combosActivos>[0];
  const niveles = landingsNivel.filter((l) => filtrarLanding(l, comoVacantes).length >= MIN_VACANTES_COMBO).map((l) => l.slug);
  const puestos = landingsPuesto.filter((l) => filtrarLanding(l, comoVacantes).length >= MIN_VACANTES_COMBO).map((l) => l.slug);
  const combos = combosActivos(comoVacantes).map((c) => c.landing.slug);
  const yaEstan = new Set(landings.map((u) => u.slice(u.indexOf("/empleos/") + 9, u.indexOf("</loc>"))));
  const masLandings = [...new Set([...niveles, ...puestos, ...combos])].filter((s) => !yaEstan.has(s)).map(urlEmpleos);
  const observatorio = [`<url><loc>${origen}/observatorio</loc><lastmod>${hoy}</lastmod><changefreq>weekly</changefreq></url>`, ...mesesObservatorio().map((m) => `<url><loc>${origen}/observatorio/${m}</loc><changefreq>monthly</changefreq></url>`)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${[...fijas, ...observatorio, ...blog, ...landings, ...masLandings, ...fichas, ...vacantes].join("")}</urlset>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600", "vercel-cdn-cache-control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}

/**
 * Si no se puede generar la imagen (p. ej. en Cloudflare gratis, que no permite ese procesamiento),
 * se manda la imagen fija de Enlace Laboral en vez de un error: así WhatsApp y Telegram siempre muestran algo.
 */
const imagenRespaldo = (origen: string) =>
  new Response(null, { status: 302, headers: { location: `${origen}/og/enlace-laboral-rd.png`, "cache-control": "public, max-age=3600" } });

const pesos = (n: number) => `RD$${n.toLocaleString("es-DO")}`;

/** /og/blog/<slug>.png → imagen de vista previa de un artículo del blog. */
async function ogArticulo(slugArt: string, origen: string, mini = false): Promise<Response> {
  type Nota = { titulo: string; categoria: string; autor: string; contenido: string; etiquetas: string[] | null };
  let fila: Nota | null = null;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/blog_articulos?select=titulo,categoria,autor,contenido,etiquetas&slug=eq.${encodeURIComponent(slugArt)}&estado=eq.publicado&limit=1`, { headers: { apikey: SB_KEY } });
    if (r.ok) fila = ((await r.json()) as Nota[])[0] ?? null;
  } catch {
    fila = null;
  }
  if (!fila) return new Response("No encontrado", { status: 404 });
  const c = categoria(fila.categoria);
  try {
    const png = await render(ogPortadaArticulo({ titulo: fila.titulo, tema: c.t, autor: fila.autor, minutos: minutosLectura(fila.contenido), dibujo: ilustracionDe(fila.titulo, fila.categoria, fila.etiquetas ?? []) }), 1200, 630, origen, mini ? 480 : undefined);
    return new Response(png as BodyInit, { headers: mini ? MINIATURA : { "content-type": "image/png", "cache-control": "public, max-age=3600, s-maxage=86400" } });
  } catch (e) {
    console.error(e);
    return imagenRespaldo(origen);
  }
}

/** /og/ig/portada.png?ids=a,b,c → primera lámina del carrusel de Instagram con la lista de vacantes del día (máx. 5). */
async function ogPortadaIG(ids: string, origen: string): Promise<Response> {
  const lista = ids.split(",").filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 5);
  if (!lista.length) return new Response("Faltan ids", { status: 400 });
  let filas: VacanteRow[] = [];
  try {
    const r = await fetch(`${SB_URL}/rest/v1/vacantes?select=${SELECT_VACANTES}&id=in.(${lista.join(",")})`, { headers: { apikey: SB_KEY } });
    if (r.ok) filas = (await r.json()) as VacanteRow[];
  } catch { filas = []; }
  const orden = lista.map((id) => filas.find((f) => f.id === id)).filter(Boolean) as VacanteRow[];
  if (!orden.length) return new Response("No encontradas", { status: 404 });
  const fecha = new Date(Date.now() - 4 * 3600e3).toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  try {
    const dia = Math.floor((Date.now() - 4 * 3600e3) / 864e5);
    const png = await portadaIG2(orden.map((f) => {
      const v = rowToVacante(f);
      return { titulo: v.titulo, empresa: v.empresa, provincia: v.provincia, area: v.area, salario: v.salarioMin > 0 ? pesos(v.salarioMin) : "" };
    }), fecha.charAt(0).toUpperCase() + fecha.slice(1), dia, origen);
    return new Response(png as BodyInit, { headers: { "content-type": "image/png", "cache-control": "public, max-age=3600, s-maxage=86400" } });
  } catch (e) {
    console.error(e);
    return imagenRespaldo(origen);
  }
}

/**
 * /og/observatorio/AAAA-MM.png (1200×630) y /og/observatorio/AAAA-MM-ig.png (1080×1350) → tarjeta del mes para compartir.
 * Toma los números de /api/observatorio (ya guardados en la CDN), así no vuelve a leer la base.
 */
async function ogObservatorio(mes: string, vertical: boolean, origen: string, mini = false): Promise<Response> {
  if (!esMesValido(mes)) return new Response("No encontrado", { status: 404 });
  try {
    const r = await fetch(`${origen}/api/observatorio?mes=${mes}&v=2`);
    if (!r.ok) return imagenRespaldo(origen);
    const d = (await r.json()) as Observatorio;
    if (!d.total) return imagenRespaldo(origen);
    const n = (x: number) => x.toLocaleString("es-DO");
    const png = await imagenObservatorio({
      mes: nombreMes(mes), total: n(d.total), empresas: n(d.empresas), pctSalario: d.pctSalario, sueldo: d.mediana ? `RD$${n(d.mediana)}` : "Pocos datos",
      provincias: (d.mapa ?? []).length, puestos: d.puestos.map((p) => NOMBRE_PUESTO[p.t] ?? p.t), provincia: (d.provincias[0]?.t ?? "").replace(/\s*\(.*?\)/, ""), bajoCanasta: d.alcance?.bajoCanasta ?? null,
    }, origen, vertical, mini ? (vertical ? 270 : 480) : undefined);
    if (mini) return new Response(png as BodyInit, { headers: MINIATURA });
    const seg = d.enCurso ? 21_600 : 2_592_000;
    return new Response(png as BodyInit, { headers: { "content-type": "image/png", "cache-control": "public, max-age=3600", "vercel-cdn-cache-control": `public, s-maxage=${seg}, stale-while-revalidate=86400` } });
  } catch (e) {
    console.error("og observatorio", e);
    return imagenRespaldo(origen);
  }
}

/**
 * /og/duelo.png?t=<id>-<id>-<id> → «Mi top 3 para trabajar en RD» del Duelo de empresas. Con &estado=1, vertical para WhatsApp e historias.
 * Solo acepta ids de empresas del duelo (nunca texto libre), así nadie arma una imagen con otro mensaje.
 */
async function ogDuelo(t: string, origen: string, estado = false): Promise<Response> {
  const ids = t.split("-").map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0).slice(0, 3);
  try {
    if (!ids.length) {
      const png = await imagenDuelo([], origen);
      return new Response(png as BodyInit, { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400", "vercel-cdn-cache-control": "public, s-maxage=2592000" } });
    }
    const r = await fetch(`${SB_URL}/rest/v1/rpc/duelo_pool`, { method: "POST", headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" }, body: "{}" });
    if (!r.ok) return imagenRespaldo(origen);
    const pool = (await r.json()) as { id: number; nombre: string }[];
    const top = ids.map((id) => pool.find((e) => e.id === id)?.nombre).filter((x): x is string => !!x);
    if (!top.length) return imagenRespaldo(origen);
    const png = await imagenDuelo(top, origen, estado);
    return new Response(png as BodyInit, { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400", "vercel-cdn-cache-control": "public, s-maxage=2592000" } });
  } catch (e) {
    console.error("og duelo", e);
    return imagenRespaldo(origen);
  }
}

/** Seis horas en la CDN: la imagen lleva la cantidad de vacantes. Si la página cambió de cantidad, su enlace trae otro `t` y se arma de nuevo. */
const CON_CANTIDAD = { "content-type": "image/png", "cache-control": "public, max-age=3600", "vercel-cdn-cache-control": "public, s-maxage=21600, stale-while-revalidate=86400" };
/** Las miniaturas del panel: solo las ve el equipo, así que se guardan un día entero. */
const MINIATURA = { "content-type": "image/png", "cache-control": "public, max-age=21600", "vercel-cdn-cache-control": "public, s-maxage=86400, stale-while-revalidate=604800" };

/** Logo de una empresa verificada, listo para dibujarse. Null si no tiene. */
async function logoEmpresa(s: string, origen: string) {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/empresas_logos`, { method: "POST", headers: { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" }, body: "{}", signal: AbortSignal.timeout(3000) });
    if (!r.ok) return null;
    const f = ((await r.json()) as { nombre: string; perfil_slug: string | null; logo: string }[]).find((x) => x.perfil_slug === s || slug(x.nombre) === s);
    const url = f && marcaDe({ logo: f.logo }).logo;
    return url ? await logoListo(url, origen) : null;
  } catch {
    return null;
  }
}

/** ¿Tiene su cuenta verificada? Solo esas llevan el diseño «Empresa aliada», diga lo que diga el enlace. */
async function esAliadaServidor(s: string): Promise<boolean> {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/empresas_aliadas_slugs`, { method: "POST", headers: { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" }, body: "{}", signal: AbortSignal.timeout(3000) });
    return r.ok && ((await r.json()) as unknown[]).some((x) => (typeof x === "string" ? x : String(Object.values(x as object)[0] ?? "")) === s);
  } catch {
    return false;
  }
}

/**
 * /og/empleos/<slug>.png → vista previa de las páginas /empleos/* (provincia, área, puesto, colección, combinación; lib/og-grupos)
 * y de las empresas (?n=<nombre>, solo si el nombre corresponde al slug; lib/og-empresa). Estilo del 24 dic 2026.
 * La cantidad se cuenta aquí: lo que diga el enlace no se dibuja.
 */
async function ogLanding(s: string, n: string, origen: string, diseno?: Diseno, mini = false, estado = false): Promise<Response> {
  const jobs = await fetchPublicadas().catch(() => []);
  const l = resolverLanding(s, []);
  // Vertical (1080×1920) para los estados de WhatsApp. Las empresas no lo tienen.
  if (estado) {
    if (!l || l.tipo === "empresa") return new Response("No encontrado", { status: 404 });
    try {
      return new Response((await render(estadoGrupo(datosGrupo(l, filtrarLanding(l, jobs).length)), 1080, 1920, origen, mini ? 270 : undefined)) as BodyInit, { headers: mini ? MINIATURA : CON_CANTIDAD });
    } catch (e) {
      console.error("og estado grupo", e);
      return imagenRespaldo(origen);
    }
  }
  let nodo;
  if (l) {
    const lista = filtrarLanding(l, jobs);
    nodo = esAnterior(diseno) ? clasico(l, diseno!) : nodoGrupo(datosGrupo(l, lista.length, diseno === 2 ? realesDe(l, lista) : []), diseno);
  } else {
    const suyas = jobs.filter((j) => slug(j.empresa) === s || (!!j.recluta && slug(j.recluta) === s)), v = suyas[0];
    const pedido = n.trim().slice(0, 80);
    const nombre = v ? (slug(v.empresa) === s ? v.empresa : v.recluta!) : pedido;
    if (!nombre || slug(nombre) !== s) return imagenRespaldo(origen);
    const [logo, aliada] = await Promise.all([logoEmpresa(s, origen), diseno === 3 ? esAliadaServidor(s) : false]);
    nodo = nodoEmpresa({ nombre, slug: s, total: suyas.length, logo, aliada, puestos: diseno === 2 ? puestosDe(suyas) : [] }, diseno);
  }
  try {
    return new Response((await render(nodo, 1200, 630, origen, mini ? 480 : undefined)) as BodyInit, { headers: mini ? MINIATURA : CON_CANTIDAD });
  } catch (e) {
    console.error("og empleos", e);
    return imagenRespaldo(origen);
  }
}

/** Los modelos de las páginas no cambian solos: un mes en la CDN. Los que llevan vacantes del día, seis horas. */
const FIJA = { "content-type": "image/png", "cache-control": "public, max-age=86400", "vercel-cdn-cache-control": "public, s-maxage=2592000, stale-while-revalidate=86400" };
/** /og/p/<página>-<n>.png (horizontal) y /og/estado/<página>-<n>.png (vertical) → los modelos de cada página para compartir (lib/og-variantes). */
async function ogModelo(id: string, n: number, alto: boolean, origen: string, mini: boolean): Promise<Response> {
  const m = esPagina(id) ? modelosDe(id).find((x) => x.n === n) : undefined;
  if (!m || !esPagina(id) || (alto ? !m.alta : n === 1 || m.nombre === "Anterior")) return new Response("No encontrado", { status: 404 });
  try {
    const delDia = !alto && /de hoy$/.test(m.nombre), jobs = delDia ? await fetchPublicadas().catch(() => []) : [];
    const nodo = alto ? nodoEstado(id, n) : nodoVariante(id, n, { total: jobs.length, reales: delDia ? tableroDe(jobs) : [] });
    if (!nodo) return imagenRespaldo(origen);
    const png = alto ? await render(nodo, 1080, 1920, origen, mini ? 270 : undefined) : await render(nodo, 1200, 630, origen, mini ? 480 : undefined);
    return new Response(png as BodyInit, { headers: mini ? MINIATURA : delDia ? CON_CANTIDAD : FIJA });
  } catch (e) {
    console.error("og modelo", e);
    return imagenRespaldo(origen);
  }
}
/** Un enlace con modelo (/cv?c=wa3) lleva la imagen de ese modelo. Se cambia aquí, al entregar la página, para no tocar cada ruta. */
async function conModelo(url: URL, r: Response): Promise<Response> {
  const n = modeloDeEnlace(url.searchParams.get("c")), id = n > 1 ? paginaDeRuta(url.pathname) : null;
  if (!id || r.status !== 200 || !(r.headers.get("content-type") ?? "").includes("text/html") || !modelosDe(id).some((m) => m.n === n)) return r;
  // En /vacantes con una búsqueda, la imagen es la de la búsqueda.
  if (id === "vacantes" && ["q", "area", "provincia"].some((k) => url.searchParams.has(k))) return r;
  const html = await r.text(), img = `${SITIO}${imagenModelo(id, n)}`, h = new Headers(r.headers);
  h.delete("content-length"); h.delete("etag");
  return new Response(html.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*"/g, `$1${img}"`), { status: 200, headers: h });
}

const disenoDe = (d: string | null) => (/^([1-9]|1[01])$/.test(d ?? "") ? (Number(d) as Diseno) : undefined);

/**
 * /og/busqueda.png?q=Servicio → vista previa de una búsqueda del listado (/vacantes?q=…). Con &p=Santiago, la de provincia.
 * Solo dibuja palabras que salen en las vacantes publicadas: nadie puede armar una imagen de Enlace con otro mensaje.
 */
async function ogBusqueda(q: string, p: string, origen: string, diseno?: Diseno): Promise<Response> {
  const texto = busquedaLimpia(q);
  const prov = landingsProvincia.find((l) => l.nombre === p);
  try {
    const jobs = await fetchPublicadas();
    if (!texto || !busquedaConocida(texto, jobs)) return imagenRespaldo(origen);
    // Se cuenta igual que en el listado, para que la imagen y la página digan lo mismo.
    const { filtrosDeBusqueda, resultadosListado } = await import("./lib/listado");
    const lista = resultadosListado(jobs, filtrosDeBusqueda({ q: texto, provincia: prov?.nombre }), texto, "reciente", new Map());
    return new Response((await render(esAnterior(diseno) ? clasicoBusqueda(texto, prov, diseno!) : nodoGrupo(datosBusqueda(texto, lista.length, prov, diseno === 2 ? realesDe(null, lista) : []), diseno), 1200, 630, origen)) as BodyInit, { headers: CON_CANTIDAD });
  } catch (e) {
    console.error("og busqueda", e);
    return imagenRespaldo(origen);
  }
}

/** /og/vacantes/<id>.png → imagen de vista previa para redes y WhatsApp. /og/ig/<id>.png → versión vertical 1080×1350 para Instagram. */
async function ogVacante(id: string, origen: string, ig = false, mini = false): Promise<Response> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("No encontrada", { status: 404 });
  let fila: VacanteRow | null = null;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/vacantes?select=${SELECT_VACANTES}&id=eq.${id}&limit=1`, { headers: { apikey: SB_KEY } });
    if (r.ok) fila = ((await r.json()) as VacanteRow[])[0] ?? null;
  } catch {
    fila = null;
  }
  if (!fila) return new Response("No encontrada", { status: 404 });
  try {
    // Título, empresa y salario salen igual que en la página de la vacante.
    const v = rowToVacante(fila);
    const comun = { titulo: v.titulo, empresa: v.empresa, provincia: v.provincia, modalidad: v.modalidad, salario: v.salario };
    const png = ig ? await vacanteIG2({ id: v.id, area: v.area, ...comun }, 0, Math.floor(Date.now() / 864e5), origen, mini ? 270 : undefined) : await imagenVacante({ id: v.id, area: v.area, ...comun }, origen, mini ? 480 : undefined);
    return new Response(png as BodyInit, { headers: mini ? MINIATURA : { "content-type": "image/png", "cache-control": "public, max-age=3600, s-maxage=86400" } });
  } catch (e) {
    console.error(e);
    return imagenRespaldo(origen);
  }
}


type PorCompartir = { id: string; titulo: string; empresa: string; provincia: string; modalidad: string; tipo: string; salario_min: number | null; salario_max: number | null; enlace: string };

/** /api/telegram → publica en @enlacelaboral las vacantes pendientes (máx. 5 por vuelta). */
async function telegram(): Promise<Response> {
  const bot = process.env["TELEGRAM_BOT_TOKEN"];
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  if (!bot) return json({ ok: false, error: "falta TELEGRAM_BOT_TOKEN" }, 500);
  const h = { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" };
  const r = await fetch(`${SB_URL}/rest/v1/rpc/redes_pendientes`, { method: "POST", headers: h, body: "{}" });
  if (!r.ok) return json({ ok: false, error: "no se pudo leer vacantes" }, 502);
  const filas = (await r.json()) as PorCompartir[];
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let enviadas = 0;
  const errores: string[] = [];
  for (const v of filas) {
    const sal = v.salario_min ? `RD$${v.salario_min.toLocaleString("es-DO")}${v.salario_max ? " – RD$" + v.salario_max.toLocaleString("es-DO") : ""}` : "";
    const texto = [`<b>${esc(v.titulo)}</b>`, v.empresa ? esc(v.empresa) : "", `📍 ${esc(v.provincia)} · ${esc(v.modalidad)} · ${esc(v.tipo)}`, sal ? `💰 ${sal}` : "", "", `Ver y aplicar: ${v.enlace}${v.enlace.includes("?") ? "&" : "?"}utm_source=telegram&utm_medium=canal`].filter((x, i) => x || i === 4).join("\n");
    const t = await fetch(`https://api.telegram.org/bot${bot}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: "@enlacelaboral", text: texto, parse_mode: "HTML" }) });
    if (t.ok) {
      await fetch(`${SB_URL}/rest/v1/rpc/redes_marcar`, { method: "POST", headers: h, body: JSON.stringify({ p_id: v.id }) });
      enviadas++;
    } else {
      errores.push(`${t.status}: ${((await t.json().catch(() => ({}))) as { description?: string }).description ?? ""}`);
      break;
    }
  }
  return json({ ok: errores.length === 0, pendientes: filas.length, enviadas, errores });
}

type PendienteGracias = { vacante_id: string; titulo: string; empresa: string; provincia: string | null; modalidad: string | null; tipo: string | null; salario_min: number | null; salario_max: number | null; aplicar: string | null; redes: boolean; publicada: string | null; correo: string | null; correo_id: string | null; contacto: string | null; origen: string };

/**
 * /api/gracias-empresas → correo «Su vacante ya está publicada» (17 nov 2026).
 * GET ?clave=…  → grupos listos para enviar (uno por empresa/correo, con asunto y HTML). La clave la valida la base.
 * POST {clave, ids, correo} → marca esas vacantes como agradecidas (no se repite nunca).
 * GET /api/gracias-empresas/ejemplo → vista previa con datos inventados (sin datos reales).
 */
async function graciasEmpresas(request: Request, url: URL): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  if (url.pathname.endsWith("/ejemplo")) return new Response(correoGracias(EJEMPLO_GRACIAS), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0]!.trim();
  if (!pasaLimite(`gracias:${ip}`, 30, 3600e3)) return json({ error: "limite" }, 429);
  const h = { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" };
  if (request.method === "POST") {
    let b: { clave?: string; ids?: string[]; correo?: string };
    try { b = (await request.json()) as typeof b; } catch { return json({ error: "datos" }, 400); }
    const ids = (b.ids ?? []).filter((x) => /^[0-9a-f-]{36}$/i.test(String(x))).slice(0, 30);
    if (!b.clave || !ids.length) return json({ error: "datos" }, 400);
    const r = await fetch(`${SB_URL}/rest/v1/rpc/gracias_marcar`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: String(b.clave), p_ids: ids, p_correo: String(b.correo ?? "").slice(0, 200) }) });
    return json({ ok: r.ok, marcadas: r.ok ? await r.json() : 0 }, r.ok ? 200 : 403);
  }
  const clave = url.searchParams.get("clave") ?? "";
  if (clave.length < 20) return json({ error: "clave" }, 403);
  const r = await fetch(`${SB_URL}/rest/v1/rpc/gracias_pendientes`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave }) });
  if (!r.ok) return json({ error: "clave o base" }, 403);
  // 17 nov 2026 (Kim): «mándale a todos el agradecimiento». Toda vacante publicada recibe su correo
  // (las consultoras ya no llegan a publicarse por la regla de la base, así que no se filtra aquí).
  const filas = (await r.json()) as PendienteGracias[];
  const grupos = new Map<string, PendienteGracias[]>();
  for (const f of filas) {
    const llave = (f.correo ?? `id:${f.correo_id}`).toLowerCase();
    if (!grupos.has(llave)) grupos.set(llave, []);
    if (grupos.get(llave)!.length < 6) grupos.get(llave)!.push(f);
  }
  // ?n= cuántos grupos con HTML devolver (por defecto 1: la tarea envía de uno en uno y así la respuesta nunca se corta).
  const n = Math.min(Math.max(Number(url.searchParams.get("n") ?? 1) || 1, 1), 15);
  const salida = [...grupos.values()].slice(0, n).map((g) => {
    const vac: VacanteGracias[] = g.map((f) => ({ id: f.vacante_id, titulo: f.titulo, empresa: f.empresa, provincia: f.provincia, modalidad: f.modalidad, tipo: f.tipo, salario_min: f.salario_min, salario_max: f.salario_max, aplicar: f.aplicar, redes: f.redes, publicada: f.publicada }));
    const datos = { contacto: g[0]!.contacto, empresa: g[0]!.empresa, vacantes: vac };
    return { correo: g[0]!.correo, correo_id: g[0]!.correo_id, origen: g[0]!.origen, empresa: g[0]!.empresa, ids: g.map((f) => f.vacante_id), asunto: asuntoGracias(datos), html: correoGracias(datos) };
  });
  return json({ pendientes: grupos.size, total: salida.length, grupos: salida });
}

/**
 * /api/alertas-envio → alertas de empleo por correo (19 nov 2026). Las envía la tarea programada desde info@ (Zoho).
 * GET ?clave=…&n=1 → grupos listos (uno por persona, con asunto y HTML). Primero quienes siguen el sector público.
 * POST {clave, ids} → marca esas alertas como enviadas (la próxima vez solo llegan vacantes más nuevas).
 */
async function alertasEnvio(request: Request, url: URL): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0]!.trim();
  if (!pasaLimite(`alertas:${ip}`, 200, 3600e3)) return json({ error: "limite" }, 429);
  const h = { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" };
  if (request.method === "POST") {
    let b: { clave?: string; ids?: string[] };
    try { b = (await request.json()) as typeof b; } catch { return json({ error: "datos" }, 400); }
    const ids = (b.ids ?? []).filter((x) => /^[0-9a-f-]{36}$/i.test(String(x))).slice(0, 10);
    if (!b.clave || !ids.length) return json({ error: "datos" }, 400);
    const r = await fetch(`${SB_URL}/rest/v1/rpc/alertas_envio_marcar`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: String(b.clave), p_ids: ids }) });
    return json({ ok: r.ok, marcadas: r.ok ? await r.json() : 0 }, r.ok ? 200 : 403);
  }
  const clave = url.searchParams.get("clave") ?? "";
  if (clave.length < 20) return json({ error: "clave" }, 403);
  const n = Math.min(Math.max(Number(url.searchParams.get("n") ?? 1) || 1, 1), 15);
  const r = await fetch(`${SB_URL}/rest/v1/rpc/alertas_envio`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave, p_max: n }) });
  if (!r.ok) return json({ error: "clave o base" }, 403);
  const filas = (await r.json()) as { email: string; alerta_ids: string[]; asunto: string; html: string; total: number }[];
  return json({ total: filas.length, grupos: filas.map((f) => ({ correo: f.email, ids: f.alerta_ids, asunto: f.asunto, html: f.html, vacantes: f.total })) });
}

/**
 * /api/alertas-cron → alertas de empleo enviadas por el propio sitio, sin Claude ni Zapier (11 dic 2026).
 * La llama Vercel Cron cada mañana (vercel.json) con «Authorization: Bearer CRON_SECRET».
 * Reparto gratis (Kim: «no gastaré ni un peso»):
 *   1) Resend (plan gratis: 100/día y 3,000/mes, compartidos con códigos de acceso y aplicaciones):
 *      se usa solo lo que sobra, dejando siempre margen para los códigos y las aplicaciones del día.
 *   2) Brevo (plan gratis: 300/día) si existe BREVO_API_KEY. Hasta BREVO_DIARIO (por defecto 250).
 *   3) Lo que quede lo toma la tarea de la tarde por Zoho (info@).
 * La base decide a quién le toca (Estado primero, luego quien lleva más tiempo sin recibir).
 */
const RESEND_DIA = 100, RESEND_MES = 3000;
const RESEND_RESERVA_DIA = 45;   // margen diario para códigos, aplicaciones y avisos (pico real ≈ 40)
const RESEND_RESERVA_MES = 1000; // margen mensual para lo mismo (promedio real ≈ 25/día)
const RESEND_ALERTAS_MAX = 55;   // tope de alertas por Resend en una corrida

async function alertasCron(request: Request, url: URL): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  const secreto = process.env["CRON_SECRET"];
  if (!secreto || request.headers.get("authorization") !== `Bearer ${secreto}`) return json({ error: "no autorizado" }, 401);
  const clave = process.env["ALERTAS_CLAVE"] ?? "";
  const resend = process.env["RESEND_API_KEY"]?.trim();
  // Una llave mal pegada (con saltos de línea o texto extra) no se usa: así no se rompe la corrida de Resend.
  const brevoCruda = process.env["BREVO_API_KEY"]?.trim() ?? "";
  const brevo = /^xkeysib-[A-Za-z0-9-]+$/.test(brevoCruda) ? brevoCruda : undefined;
  if (!clave) return json({ error: "falta ALERTAS_CLAVE" }, 500);
  const h = { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" };
  const rpc = async (fn: string, body: unknown) => {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: h, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`${fn}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  };
  const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
  // Panel «Correos enviados»: si el registro falla, el envío sigue igual.
  const registrar = async (filas: { canal: string; tipo: string; destinatario: string; asunto: string }[]) => {
    if (!filas.length) return;
    try { await rpc("correos_registrar", { p_clave: clave, p_filas: filas }); } catch (e) { console.error("correos_registrar", e); }
  };
  const DESDE = "Enlace Laboral RD <info@enlacelaboralrd.com>";
  const baja = (html: string) => html.match(/https:\/\/enlacelaboralrd\.com\/baja\?t=[0-9a-f]+/i)?.[0];
  const cabeceras = (html: string): Record<string, string> => {
    const b = baja(html);
    return b ? { "List-Unsubscribe": `<${b}>` } : {};
  };
  type Grupo = { email: string; alerta_ids: string[]; asunto: string; html: string; total: number };
  const resumen = { ferias: 0, resend: 0, brevo: 0, errores: [] as string[], presupuesto: { resend: 0, brevo: 0 } };
  const prueba = url.searchParams.get("prueba") === "1"; // solo calcula el presupuesto, no envía

  try {
    const uso = (await rpc("alertas_canal_uso", { p_clave: clave })) as { resend_hoy: number; resend_mes: number; brevo_hoy: number; codigos_hoy: number; aplicaciones_hoy: number };
    // Estimado de lo que Resend ya mandó hoy por otras cosas: cada código = 1, cada aplicación ≈ 2 (empresa + aviso).
    const otrosHoy = uso.codigos_hoy + uso.aplicaciones_hoy * 2;
    const libreDia = RESEND_DIA - RESEND_RESERVA_DIA - otrosHoy - uso.resend_hoy;
    const libreMes = RESEND_MES - RESEND_RESERVA_MES - uso.resend_mes;
    resumen.presupuesto.resend = resend ? Math.max(0, Math.min(RESEND_ALERTAS_MAX, libreDia, libreMes)) : 0;
    const brevoDia = Number(process.env["BREVO_DIARIO"] ?? 250) || 250;
    resumen.presupuesto.brevo = brevo ? Math.max(0, Math.min(brevoDia, 290) - uso.brevo_hoy) : 0;
    if (prueba) return json({ ok: true, prueba: true, uso, ...resumen });

    // 0) Ferias de empleo (promesa de /jornadas): pocas, van primero y salen del mismo presupuesto.
    let quedan = resumen.presupuesto.resend;
    if (resend && quedan > 0) {
      const ferias = (await rpc("ferias_envio", { p_clave: clave, p_max: Math.min(30, quedan) })) as { sus_id: string; email: string; asunto: string; html: string }[];
      if (ferias.length) {
        const r = await fetch("https://api.resend.com/emails/batch", {
          method: "POST",
          headers: { authorization: `Bearer ${resend}`, "content-type": "application/json" },
          body: JSON.stringify(ferias.map((g) => ({ from: DESDE, to: [g.email], subject: g.asunto, html: g.html, reply_to: "info@enlacelaboralrd.com" }))),
        });
        if (r.ok) {
          await rpc("ferias_envio_marcar", { p_clave: clave, p_ids: ferias.map((g) => g.sus_id) });
          await rpc("alertas_canal_registrar", { p_clave: clave, p_canal: "resend", p_n: ferias.length });
          await registrar(ferias.map((g) => ({ canal: "resend", tipo: "feria", destinatario: g.email, asunto: g.asunto })));
          resumen.ferias = ferias.length;
          quedan -= ferias.length;
          await espera(700);
        } else resumen.errores.push(`ferias resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
      }
    }

    // 1) Resend: lotes de hasta 15 personas, un solo pedido por lote (API «batch»).
    while (resend && quedan > 0) {
      const lote = (await rpc("alertas_envio", { p_clave: clave, p_max: Math.min(15, quedan) })) as Grupo[];
      if (!lote.length) break;
      const buenos = lote.filter((g) => g.html.trimEnd().endsWith("</html>"));
      if (buenos.length) {
        const r = await fetch("https://api.resend.com/emails/batch", {
          method: "POST",
          headers: { authorization: `Bearer ${resend}`, "content-type": "application/json" },
          body: JSON.stringify(buenos.map((g) => ({ from: DESDE, to: [g.email], subject: g.asunto, html: g.html, reply_to: "info@enlacelaboralrd.com", headers: cabeceras(g.html) }))),
        });
        if (!r.ok) { resumen.errores.push(`resend ${r.status}: ${(await r.text()).slice(0, 200)}`); break; }
      }
      // Se marcan también los de HTML cortado (raro) para que no traben la fila.
      await rpc("alertas_envio_marcar_sitio", { p_clave: clave, p_ids: lote.flatMap((g) => g.alerta_ids) });
      await rpc("alertas_canal_registrar", { p_clave: clave, p_canal: "resend", p_n: buenos.length });
      await registrar(buenos.map((g) => ({ canal: "resend", tipo: "alerta", destinatario: g.email, asunto: g.asunto })));
      resumen.resend += buenos.length;
      quedan -= lote.length;
      if (lote.length < Math.min(15, quedan + lote.length)) break; // no había más
      await espera(700); // Resend gratis: máx. 2 pedidos por segundo
    }

    // 2) Brevo (si Kim lo conectó): un pedido por lote de 15 («messageVersions»: cada persona con su correo).
    quedan = resumen.presupuesto.brevo;
    while (brevo && quedan > 0) {
      const pedir = Math.min(15, quedan);
      const lote = (await rpc("alertas_envio", { p_clave: clave, p_max: pedir })) as Grupo[];
      if (!lote.length) break;
      const buenos = lote.filter((g) => g.html.trimEnd().endsWith("</html>"));
      if (buenos.length) {
        const r = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": brevo, "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({
            sender: { name: "Enlace Laboral RD", email: "info@enlacelaboralrd.com" },
            replyTo: { email: "info@enlacelaboralrd.com" },
            subject: buenos[0]!.asunto, htmlContent: buenos[0]!.html,
            messageVersions: buenos.map((g) => ({ to: [{ email: g.email }], subject: g.asunto, htmlContent: g.html, headers: cabeceras(g.html) })),
          }),
        });
        if (!r.ok) { resumen.errores.push(`brevo ${r.status}: ${(await r.text()).slice(0, 200)}`); break; }
      }
      await rpc("alertas_envio_marcar_sitio", { p_clave: clave, p_ids: lote.flatMap((g) => g.alerta_ids) });
      if (buenos.length) await rpc("alertas_canal_registrar", { p_clave: clave, p_canal: "brevo", p_n: buenos.length });
      await registrar(buenos.map((g) => ({ canal: "brevo", tipo: "alerta", destinatario: g.email, asunto: g.asunto })));
      resumen.brevo += buenos.length;
      quedan -= lote.length;
      if (lote.length < pedir) break;
      await espera(400);
    }
  } catch (e) {
    resumen.errores.push(String(e).slice(0, 300));
  }
  console.log("alertas-cron", JSON.stringify(resumen));
  return json({ ok: resumen.errores.length === 0, ...resumen });
}

/**
 * /api/aplicaciones-reenvio → «Nueva aplicación» a la empresa (28 nov 2026). Para vacantes que cargó Enlace (la empresa
 * no tiene panel): la aplicación hecha «aquí mismo» se le envía al correo de la vacante desde info@ (Zoho, tarea programada).
 * GET ?clave=…&n=1 → aplicaciones listas (una por correo, con asunto, HTML y responder_a). La clave la valida la base.
 * POST {clave, ids} → las marca como entregadas (enviada_at). GET /api/aplicaciones-reenvio/ejemplo → vista previa.
 */
async function aplicacionesReenvio(request: Request, url: URL): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  if (url.pathname.endsWith("/ejemplo")) return new Response(correoAplicacion(EJEMPLO_APLICACION, url.searchParams.get("via") === "directo" ? "directo" : "equipo"), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0]!.trim();
  if (!pasaLimite(`reenvio:${ip}`, 60, 3600e3)) return json({ error: "limite" }, 429);
  const h = { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" };
  if (request.method === "POST") {
    let b: { clave?: string; ids?: string[] };
    try { b = (await request.json()) as typeof b; } catch { return json({ error: "datos" }, 400); }
    const ids = (b.ids ?? []).filter((x) => /^[0-9a-f-]{36}$/i.test(String(x))).slice(0, 15);
    if (!b.clave || !ids.length) return json({ error: "datos" }, 400);
    const r = await fetch(`${SB_URL}/rest/v1/rpc/reenvio_marcar`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: String(b.clave), p_ids: ids }) });
    return json({ ok: r.ok, marcadas: r.ok ? await r.json() : 0 }, r.ok ? 200 : 403);
  }
  const clave = url.searchParams.get("clave") ?? "";
  if (clave.length < 20) return json({ error: "clave" }, 403);
  const n = Math.min(Math.max(Number(url.searchParams.get("n") ?? 1) || 1, 1), 15);
  const r = await fetch(`${SB_URL}/rest/v1/rpc/reenvio_pendientes`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave, p_max: n }) });
  if (!r.ok) return json({ error: "clave o base" }, 403);
  const filas = (await r.json()) as (AplicacionReenvio & { pendientes: number })[];
  return json({
    pendientes: filas[0]?.pendientes ?? 0,
    total: filas.length,
    aplicaciones: filas.map((a) => ({ id: a.id, correo: a.correo, empresa: a.empresa, puesto: a.titulo, asunto: asuntoAplicacion(a), html: correoAplicacion(a), responder_a: responderA(a) })),
  });
}

const limites = new Map<string, number[]>();
const pasaLimite = (clave: string, max: number, ventanaMs: number) => {
  const ahora = Date.now();
  const lista = (limites.get(clave) ?? []).filter((t) => ahora - t < ventanaMs);
  if (lista.length >= max) { limites.set(clave, lista); return false; }
  lista.push(ahora); limites.set(clave, lista);
  if (limites.size > 5000) limites.clear();
  return true;
};

/**
 * /api/avisos-candidato → le lleva al candidato lo que la empresa decidió enviarle (28 nov 2026). Desde el 22 dic 2026 mover a alguien de paso no envía nada.
 * La llama la base cada 10 minutos (pg_cron, de 7 a. m. a 9 p. m. RD) con su clave. Envía con Resend y marca enviados.
 * GET /api/avisos-candidato/ejemplo?tipo=entrevista|recordatorio|contratado|descartado|invitacion → vista previa.
 */
async function avisosCandidato(request: Request, url: URL): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  if (url.pathname.endsWith("/ejemplo")) {
    const t = url.searchParams.get("tipo") ?? "entrevista";
    const tipo = (["entrevista", "recordatorio", "contratado", "descartado", "invitacion", "cv"].includes(t) ? t : "entrevista") as AvisoCandidato["tipo"];
    return new Response(correoAviso(ejemploAviso(tipo, url.searchParams.get("motivo") ?? undefined)), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
  }
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0]!.trim();
  if (!pasaLimite(`avisos:${ip}`, 30, 3600e3)) return json({ error: "limite" }, 429);
  const clave = url.searchParams.get("clave") ?? "";
  if (clave.length < 20) return json({ error: "clave" }, 403);
  const resend = process.env["RESEND_API_KEY"], desde = process.env["RESEND_FROM"];
  if ((!resend || !desde) && !process.env["VAPID_PRIVADA"]) return json({ error: "sin_proveedor" }, 503);
  const h = { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" };
  const r = await fetch(`${SB_URL}/rest/v1/rpc/avisos_pendientes`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave, p_max: 20 }) });
  if (!r.ok) return json({ error: "clave o base" }, 403);
  const avisos = (await r.json()) as (AvisoCandidato & { correo: string | null; push: { endpoint: string; p256dh: string; auth: string }[] | null })[];
  const enviados: string[] = [];
  const vencidas: string[] = [];
  const vapid = process.env["VAPID_PRIVADA"];
  if (vapid) webpush.setVapidDetails("mailto:info@enlacelaboralrd.com", VAPID_PUBLICA, vapid);
  let pushes = 0;
  for (const [i, a] of agruparAvisos(avisos).entries()) {
    let ok = false;
    // Resend acepta 10 por segundo: con una pausa corta ninguno rebota (el 22 dic rebotaron nueve y salieron diez minutos después).
    if (i) await new Promise((r) => setTimeout(r, 150));
    if (a.correo) {
      try {
        const e = await fetch("https://api.resend.com/emails", {
          method: "POST", headers: { authorization: `Bearer ${resend}`, "content-type": "application/json" },
          body: JSON.stringify({ from: desde, to: [a.correo], subject: asuntoAviso(a), html: correoAviso(a), reply_to: "info@enlacelaboralrd.com" }),
        });
        if (e.ok) ok = true; else console.error("aviso", a.tipo, e.status, await e.text().catch(() => ""));
      } catch (err) { console.error("aviso", err); }
    }
    // Avisos en el teléfono: gratis, y llegan también a quien solo dejó su WhatsApp.
    if (vapid && a.push?.length) {
      const carga = JSON.stringify(textoPush(a));
      for (const s of a.push) {
        try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, carga, { TTL: 86400 }); ok = true; pushes++; }
        catch (err) { const code = (err as { statusCode?: number }).statusCode; if (code === 404 || code === 410) vencidas.push(s.endpoint); else console.error("push", code); }
      }
    }
    if (ok) enviados.push(...a.ids);
  }
  if (enviados.length) await fetch(`${SB_URL}/rest/v1/rpc/avisos_marcar`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave, p_ids: enviados }) });
  // Avisos de Talento Listo (13 dic 2026): al equipo (pedido nuevo, dijo sí, reemplazo, persona nueva, piloto automático),
  // a las empresas (lista lista, alguien dijo sí) y a candidatos (oportunidad nueva, recordatorio). Todo por Web Push.
  let equipo = 0;
  if (vapid) {
    try {
      const re = await fetch(`${SB_URL}/rest/v1/rpc/avisos_equipo_pendientes`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave }) });
      const lista = re.ok ? ((await re.json()) as { id: string; titulo: string; cuerpo: string; url: string; etiqueta: string | null; inv_id: string | null; push: { endpoint: string; p256dh: string; auth: string }[] }[]) : [];
      const listos: string[] = [];
      const invLlegaron: string[] = [];
      for (const a of lista) {
        let llego = false;
        for (const s of a.push ?? []) {
          try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ titulo: a.titulo, cuerpo: a.cuerpo, url: a.url, etiqueta: a.etiqueta ?? undefined }), { TTL: 43200 }); equipo++; llego = true; }
          catch (err) { const code = (err as { statusCode?: number }).statusCode; if (code === 404 || code === 410) vencidas.push(s.endpoint); }
        }
        if (llego && a.inv_id) invLlegaron.push(a.inv_id); // la invitación llegó al celular del candidato: cuenta como enviada
        listos.push(a.id); // sin teléfonos suscritos también se marca: si era una invitación, queda en la cola de WhatsApp
      }
      if (listos.length) await fetch(`${SB_URL}/rest/v1/rpc/avisos_equipo_marcar`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave, p_ids: listos, p_inv: invLlegaron }) });
    } catch (err) { console.error("avisos equipo", err); }
  }
  if (vencidas.length) await fetch(`${SB_URL}/rest/v1/rpc/push_vencidas`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave, p_endpoints: vencidas }) });
  return json({ listos: avisos.length, enviados: enviados.length, pushes, equipo });
}

/**
 * /api/emprende-correos → correos automáticos de Enlace Emprende (21 dic 2026). La llama la base (pg_cron) con su clave,
 * solo si Kim encendió los correos en el panel. Brevo primero (plan gratis, 300/día) y Resend de respaldo.
 * GET /api/emprende-correos/ejemplo?tipo=… → vista previa con datos inventados.
 */
async function emprendeCorreos(request: Request, url: URL): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  if (url.pathname.endsWith("/ejemplo")) {
    const t = TIPOS_CORREO.find((x) => x.id === url.searchParams.get("tipo"))?.id ?? "bienvenida";
    return new Response(correoEmprende(ejemploEmprende(t)), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
  }
  const clave = url.searchParams.get("clave") ?? "";
  if (clave.length < 40) return json({ error: "clave" }, 403);
  const brevoCruda = process.env["BREVO_API_KEY"]?.trim() ?? "";
  const brevo = /^xkeysib-[A-Za-z0-9-]+$/.test(brevoCruda) ? brevoCruda : undefined;
  const resend = process.env["RESEND_API_KEY"]?.trim();
  if (!brevo && !resend) return json({ error: "sin_proveedor" }, 503);
  const h = { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" };
  const r = await fetch(`${SB_URL}/rest/v1/rpc/emprende_correos_tomar`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave }) });
  if (!r.ok) return json({ error: "clave o base" }, 403);
  const lote = (await r.json()) as CorreoEmprende[];
  const filas: Record<"brevo" | "resend", { id: string; ok: boolean; asunto: string }[]> = { brevo: [], resend: [] };
  for (const real of lote) {
    const c: CorreoEmprende = real.prueba ? { ...ejemploEmprende(real.tipo), id: real.id, correo: real.correo } : real;
    let canal: "brevo" | "resend" = brevo ? "brevo" : "resend"; let ok = false; let asunto = "";
    try {
      asunto = (real.prueba ? "[Prueba] " : "") + asuntoEmprende(c); const html = correoEmprende(c);
      const token = c.proveedor?.token ?? c.pedido?.token;
      const headers = { "List-Unsubscribe": `<${token ? enlaceGestion(token, "baja") : "mailto:info@enlacelaboralrd.com?subject=Baja%20Enlace%20Emprende"}>` };
      if (brevo) {
        const e = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": brevo, "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ sender: { name: "Enlace Laboral RD", email: "info@enlacelaboralrd.com" }, replyTo: { email: "info@enlacelaboralrd.com" }, to: [{ email: c.correo }], subject: asunto, htmlContent: html, headers }) });
        ok = e.ok; if (!ok) console.error("emprende brevo", e.status);
      }
      if (!ok && resend) {
        canal = "resend";
        const e = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${resend}`, "content-type": "application/json" }, body: JSON.stringify({ from: "Enlace Laboral RD <info@enlacelaboralrd.com>", to: [c.correo], subject: asunto, html, reply_to: "info@enlacelaboralrd.com", headers }) });
        ok = e.ok; if (!ok) console.error("emprende resend", e.status);
        await new Promise((s) => setTimeout(s, 550));
      }
    } catch (err) { console.error("emprende correo", c.tipo, err); }
    filas[canal].push({ id: c.id, ok, asunto });
  }
  for (const canal of ["brevo", "resend"] as const) {
    if (filas[canal].length) await fetch(`${SB_URL}/rest/v1/rpc/emprende_correos_marcar`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave, p_canal: canal, p_filas: filas[canal] }) });
  }
  return json({ tomados: lote.length, enviados: [...filas.brevo, ...filas.resend].filter((x) => x.ok).length });
}

/**
 * /api/observatorio?mes=AAAA-MM → los números del Observatorio Laboral de ese mes (4 dic 2026).
 * Se calcula con las vacantes publicadas en el mes (abiertas o ya cerradas) y se guarda en la CDN:
 * 6 horas el mes en curso y 30 días los meses cerrados. Así la base y Vercel casi no trabajan.
 */
async function observatorioApi(url: URL): Promise<Response> {
  const mes = url.searchParams.get("mes") ?? mesActual();
  if (!esMesValido(mes)) return new Response(JSON.stringify({ error: "mes" }), { status: 404, headers: { "content-type": "application/json" } });
  // Una sola lectura por mes, con el texto del aviso (descripción y requisitos): de ahí salen el sueldo escrito y lo que piden.
  const filasMes = async (m: string): Promise<FilaObs[]> => {
    const { desde, hasta } = rangoMes(m);
    const filtro = `estado=in.(publicada,cerrada)&created_at=gte.${encodeURIComponent(desde)}&created_at=lt.${encodeURIComponent(hasta)}`;
    const todas: FilaObs[] = [];
    for (let d = 0; d < 20_000; d += 1000) {
      const r = await fetch(`${SB_URL}/rest/v1/vacantes?select=id,titulo,area,provincia,tipo,experiencia,modalidad,salario_min,salario_max,created_at,etiquetas,requisitos,descripcion&${filtro}&order=id&offset=${d}&limit=1000`, { headers: { apikey: SB_KEY } });
      if (!r.ok) throw new Error(`base ${r.status}`);
      const lote = (await r.json()) as FilaObs[];
      todas.push(...lote);
      if (lote.length < 1000) break;
    }
    return todas;
  };
  try {
    const meses = mesesObservatorio();
    const previo = meses[meses.indexOf(mes) + 1];
    const filas = await filasMes(mes);
    let anterior = null;
    if (previo) { const a = calcularObservatorio(previo, await filasMes(previo), null); anterior = { mes: previo, total: a.total, pctSalario: a.pctSalario, mediana: a.mediana, empresas: a.empresas }; }
    const datos = calcularObservatorio(mes, filas, anterior);
    const seg = datos.enCurso ? 21_600 : 2_592_000;
    return new Response(JSON.stringify(datos), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=600", "vercel-cdn-cache-control": `public, s-maxage=${seg}, stale-while-revalidate=86400` } });
  } catch (e) {
    console.error("observatorio", e);
    return new Response(JSON.stringify({ error: "base" }), { status: 503, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  }
}

/**
 * /api/vacantes-lista → la lista de vacantes abiertas (últimos 30 días), guardada 5 min en la CDN de Vercel.
 * Antes cada visita pedía ~3 MB a la base (y eso gasta créditos de Lovable Cloud); ahora la base contesta
 * una vez cada 5 minutos y la CDN entrega la copia comprimida a todos.
 */
/** Enlace corto de «Avisos a reclutadores»: /e/<codigo> lleva a la vacante y cuenta el clic (no cuenta robots que arman vistas previas). */
async function avisoCorto(request: Request, codigo: string): Promise<Response> {
  const sin = { "cache-control": "no-store", "cdn-cache-control": "no-store", "vercel-cdn-cache-control": "no-store" };
  if (!/^[a-f0-9]{7}$/.test(codigo)) return new Response(null, { status: 302, headers: { location: `${SITIO}/vacantes`, ...sin } });
  const h = { apikey: SB_KEY, "content-type": "application/json" };
  let id: string | null = null;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/aviso_destino`, { method: "POST", headers: h, body: JSON.stringify({ p_codigo: codigo }) });
    if (r.ok) id = (await r.json()) as string | null;
  } catch { /* sin base: a las vacantes */ }
  const ua = request.headers.get("user-agent") ?? "";
  if (id && !/bot|crawler|spider|preview|facebookexternalhit|slack|whatsapp|telegram|embedly|linkedin/i.test(ua)) {
    try { await fetch(`${SB_URL}/rest/v1/rpc/aviso_evento`, { method: "POST", headers: h, body: JSON.stringify({ p_codigo: codigo, p_tipo: "vacante" }) }); } catch { /* sin conteo */ }
  }
  return new Response(null, { status: 302, headers: { location: id ? `${SITIO}/vacantes/${id}?utm_source=avisos&utm_medium=reclutadores` : `${SITIO}/vacantes`, ...sin } });
}

// Copia en memoria de la función (11 dic 2026): si la CDN no la tiene en una región, no se vuelve a pedir a la base
// mientras la función siga viva. Junto con la CDN, la base contesta pocas veces por hora.
type ListaMemoria = { hasta: number; filas: VacanteRow[]; json?: string; liviana?: { json: string; etag: string } };
let listaMemoria: ListaMemoria | null = null;
let listaEnCurso: Promise<ListaMemoria> | null = null;

/** Las vacantes abiertas, de la memoria o de la base. Varias visitas a la vez comparten una sola consulta. */
function listaDeLaBase(): Promise<ListaMemoria> {
  if (listaMemoria && listaMemoria.hasta > Date.now()) return Promise.resolve(listaMemoria);
  listaEnCurso ??= (async () => {
    const desde = new Date(Date.now() - 30 * 864e5).toISOString();
    const filas: VacanteRow[] = [];
    for (let d = 0; d < 20_000; d += 1000) {
      const r = await fetch(`${SB_URL}/rest/v1/vacantes?select=${SELECT_VACANTES}&estado=eq.publicada&created_at=gte.${encodeURIComponent(desde)}&order=destacada.desc,created_at.desc,id.asc&offset=${d}&limit=1000`, { headers: { apikey: SB_KEY } });
      if (!r.ok) throw new Error(`base ${r.status}`);
      const lote = (await r.json()) as VacanteRow[];
      filas.push(...lote);
      if (lote.length < 1000) break;
    }
    const m: ListaMemoria = { hasta: Date.now() + 5 * 60_000, filas };
    if (filas.length) listaMemoria = m;
    return m;
  })().finally(() => { listaEnCurso = null; });
  return listaEnCurso;
}

const SIN_GUARDAR = { "content-type": "application/json", "cache-control": "no-store" };

/** Lista completa, formato de siempre. La siguen pidiendo las pestañas que quedaron abiertas con la versión anterior del sitio. */
async function vacantesLista(): Promise<Response> {
  const cabeceras = { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60", "vercel-cdn-cache-control": "public, s-maxage=600, stale-while-revalidate=3600" };
  let m: ListaMemoria;
  try { m = await listaDeLaBase(); } catch (e) {
    console.error("vacantes-lista", e);
    return new Response(JSON.stringify({ error: "base" }), { status: 503, headers: SIN_GUARDAR });
  }
  if (!m.filas.length) return new Response("[]", { status: 503, headers: SIN_GUARDAR });
  m.json ??= JSON.stringify(m.filas);
  return new Response(m.json, { headers: cabeceras });
}

/** Huella corta de un texto (FNV-1a), para saber si la lista cambió sin volver a mandarla. */
function huella(t: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

/**
 * /api/vacantes-v2 (19 dic 2026) → la misma lista, más liviana: sin etiquetas internas ni campos vacíos (ver `aligerar`).
 * El navegador la guarda 5 minutos (antes 1): al pasar de una página a otra ya no se vuelve a bajar.
 * Lleva una huella (ETag): si al revisar no cambió, la respuesta es un «sigue igual» de pocos bytes.
 */
async function vacantesLiviana(request: Request): Promise<Response> {
  let m: ListaMemoria;
  try { m = await listaDeLaBase(); } catch (e) {
    console.error("vacantes-v2", e);
    return new Response(JSON.stringify({ error: "base" }), { status: 503, headers: SIN_GUARDAR });
  }
  if (!m.filas.length) return new Response("[]", { status: 503, headers: SIN_GUARDAR });
  if (!m.liviana) { const json = JSON.stringify(m.filas.map(aligerar)); m.liviana = { json, etag: `W/"${json.length.toString(36)}-${huella(json)}"` }; }
  const cabeceras = { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300", "vercel-cdn-cache-control": "public, s-maxage=600, stale-while-revalidate=3600", etag: m.liviana.etag };
  if (request.headers.get("if-none-match") === m.liviana.etag) return new Response(null, { status: 304, headers: cabeceras });
  return new Response(m.liviana.json, { headers: cabeceras });
}

/**
 * /api/vacantes-total (19 dic 2026) → cuántas vacantes abiertas hay: el número del menú. Sale de la copia en memoria
 * (el mismo número que da la lista), pesa unos bytes y no toca la base. Antes cada visita le pedía ese conteo a la base.
 */
async function vacantesTotal(): Promise<Response> {
  try {
    const total = (await fetchPublicadas()).length;
    if (!total) throw new Error("lista vacía");
    return new Response(JSON.stringify({ total }), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300", "vercel-cdn-cache-control": "public, s-maxage=600, stale-while-revalidate=3600" } });
  } catch (e) {
    console.error("vacantes-total", e);
    return new Response(JSON.stringify({ error: "lista" }), { status: 503, headers: SIN_GUARDAR });
  }
}

/**
 * /api/portada (22 dic 2026) → lo mismo que el servidor mete dentro del inicio (≈15 KB en vez de la lista completa). La pide el
 * navegador solo si la página le llegó sin ese paquete o vieja de la CDN, y al volver al inicio desde otra página del sitio.
 */
async function portada(): Promise<Response> {
  try {
    const p = await (await import("@/lib/paquete-portada")).paquetePortada(8000);
    if (!p) throw new Error("sin paquete");
    return new Response(JSON.stringify(p), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60", "vercel-cdn-cache-control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch (e) {
    console.error("portada", e);
    return new Response(JSON.stringify({ error: "portada" }), { status: 503, headers: SIN_GUARDAR });
  }
}

/**
 * /api/para-todos (22 dic 2026) → los números y las primeras vacantes de cada caso de /empleo-para-todos (≈3 KB en vez de la lista
 * completa). Se pide solo si la página llegó sin ellos o vieja de la CDN, o si la persona viene de otra página del sitio.
 */
async function paraTodos(): Promise<Response> {
  try {
    const r = await (await import("@/lib/paquete-portada")).resumenParaTodos(8000);
    if (!r) throw new Error("sin resumen");
    return new Response(JSON.stringify(r), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60", "vercel-cdn-cache-control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch (e) {
    console.error("para-todos", e);
    return new Response(JSON.stringify({ error: "para-todos" }), { status: 503, headers: SIN_GUARDAR });
  }
}

/**
 * /api/aviso-vivo (24 dic 2026) → los mensajes de la barra de arriba con números reales (≈5 KB). Sale de la misma lista en
 * memoria (no toca la base) y la CDN lo guarda 10 minutos: se calcula pocas veces por hora.
 */
async function avisoVivo(): Promise<Response> {
  try {
    // Si la base falló, el sitio usa una lista de respaldo que trae todo con la fecha de hoy: diría «hoy entraron 300». Mejor sin números.
    const { vacantes: lista, filas } = await publicadasServidor();
    if (!lista.length || !filas.has(lista[0]!.id)) throw new Error("sin la lista real");
    const datos = (await import("@/lib/aviso-vivo-datos")).escribirAvisos(lista);
    return new Response(JSON.stringify(datos), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300", "vercel-cdn-cache-control": "public, s-maxage=600, stale-while-revalidate=1800" } });
  } catch (e) {
    console.error("aviso-vivo", e);
    return new Response(JSON.stringify({ error: "lista" }), { status: 503, headers: SIN_GUARDAR });
  }
}

/**
 * /api/insignias-demanda (22 dic 2026) → en cuántas vacantes abiertas se menciona cada habilidad de las insignias. Sale de
 * la misma lista en memoria (no toca la base) y se guarda una hora en la CDN.
 */
async function insigniasDemanda(): Promise<Response> {
  try {
    const lista = await fetchPublicadas();
    if (!lista.length) throw new Error("lista vacía");
    return new Response(JSON.stringify(contarDemanda(lista)), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=600", "vercel-cdn-cache-control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (e) {
    console.error("insignias-demanda", e);
    return new Response(JSON.stringify({ error: "lista" }), { status: 503, headers: SIN_GUARDAR });
  }
}

/**
 * /api/vacantes-parecidas?id=<vacante> (19 dic 2026) → solo las vacantes que la página de una vacante necesita:
 * las 4 parecidas y unas pocas «otras» para la ventana de Aplicar. Con &cerrada=1: datos de una vacante cerrada
 * y las abiertas que más se le parecen. Pocos KB en lugar de la lista entera (≈500 KB). Misma cuenta que hacía el navegador.
 */
async function vacantesParecidas(url: URL): Promise<Response> {
  const id = (url.searchParams.get("id") ?? "").toLowerCase();
  const cerrada = url.searchParams.get("cerrada") === "1";
  const json = (o: RespuestaParecidas, cache = true) => new Response(JSON.stringify(o), { headers: cache ? { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300", "vercel-cdn-cache-control": "public, s-maxage=600, stale-while-revalidate=3600" } : SIN_GUARDAR });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) return new Response(JSON.stringify({ parecidas: [], filas: [] }), { status: 400, headers: SIN_GUARDAR });
  try {
    const { vacantes, filas } = await publicadasServidor();
    // Si la lista vino del respaldo (sin filas a mano), se contesta igual pero la respuesta no se guarda.
    const completa = vacantes.length > 0 && filas.size > 0;
    const empacar = (...grupos: { id: string }[][]) => { const ids = new Set(grupos.flat().map((j) => j.id)); return [...ids].map((x) => filas.get(x)).filter((f): f is VacanteRow => !!f).map(aligerar); };
    const cab = { apikey: SB_KEY, "content-type": "application/json" };
    if (cerrada) {
      const r = await fetch(`${SB_URL}/rest/v1/rpc/vacante_cerrada_info`, { method: "POST", headers: cab, body: JSON.stringify({ p_id: id }), signal: AbortSignal.timeout(4000) });
      const info = r.ok ? (((await r.json()) as InfoCerrada[] | null) ?? [])[0] ?? null : null;
      if (!info) return json({ parecidas: [], info: null, filas: [] }, r.ok);
      const p = parecidasACerrada(info, vacantes, id);
      return json({ parecidas: p.map((j) => j.id), info: { titulo: info.titulo, area: info.area, provincia: info.provincia }, filas: empacar(p) }, completa);
    }
    let base = vacantes.find((j) => j.id === id) ?? null;
    if (!base) {
      // No está en la lista (ya cerró o tiene más de 30 días): se trae solo esa vacante para poder comparar.
      const r = await fetch(`${SB_URL}/rest/v1/vacantes?select=${SELECT_VACANTES}&id=eq.${id}&limit=1`, { headers: { apikey: SB_KEY }, signal: AbortSignal.timeout(4000) });
      const f = r.ok ? ((await r.json()) as VacanteRow[])[0] : undefined;
      if (f) base = rowToVacante(f);
    }
    if (!base) return json({ parecidas: [], otras: [], filas: [] }, completa);
    const p = parecidasA(base, vacantes);
    const o = otrasDe(base, vacantes, MAX_OTRAS);
    return json({ parecidas: p.map((j) => j.id), otras: o.map((j) => j.id), filas: empacar(p, o) }, completa);
  } catch (e) {
    console.error("vacantes-parecidas", e);
    return new Response(JSON.stringify({ parecidas: [], filas: [] }), { status: 503, headers: SIN_GUARDAR });
  }
}

/**
 * «Reclamar empresa» (29 nov 2026).
 * POST /api/reclamo-codigo → con la sesión de la persona, pide a la base un código de 6 dígitos y lo envía a su correo de trabajo.
 *   El código nunca pasa por el navegador: la base solo lo entrega con la clave interna (REENVIO_CLAVE).
 * POST /api/reclamo-avisos → envía los avisos en cola al correo público de la empresa (tras la aprobación de Kim).
 */
async function reclamoCodigo(request: Request): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0]!.trim();
  if (!pasaLimite(`reclamo:${ip}`, 10, 3600e3)) return json({ estado: "espera" }, 429);
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (token.length < 20) return json({ estado: "sesion" }, 401);
  const clave = process.env["REENVIO_CLAVE"], resend = process.env["RESEND_API_KEY"], desde = process.env["RESEND_FROM"];
  if (!clave || !resend || !desde) return json({ estado: "sin_proveedor" }, 503);
  const r = await fetch(`${SB_URL}/rest/v1/rpc/reclamo_codigo_preparar`, { method: "POST", headers: { apikey: SB_KEY, authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ p_clave: clave }) });
  if (!r.ok) { console.error("reclamo-codigo", r.status, await r.text().catch(() => "")); return json({ estado: r.status === 401 ? "sesion" : "fallo" }, 502); }
  const d = (await r.json()) as { estado: string; correo?: string; codigo?: string; perfil?: string; persona?: string };
  if (d.estado !== "ok" || !d.correo || !d.codigo) return json({ estado: d.estado });
  const c = correoCodigoReclamo({ codigo: d.codigo, perfil: d.perfil ?? "tu empresa", persona: d.persona ?? "" });
  try {
    const e = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${resend}`, "content-type": "application/json" }, body: JSON.stringify({ from: desde, to: [d.correo], subject: c.asunto, html: c.html, text: c.texto, reply_to: "info@enlacelaboralrd.com" }) });
    if (!e.ok) { console.error("reclamo-codigo resend", e.status, await e.text().catch(() => "")); return json({ estado: "fallo" }); }
  } catch (err) { console.error("reclamo-codigo", err); return json({ estado: "fallo" }); }
  return json({ estado: "ok" });
}

async function reclamoAvisos(request: Request): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0]!.trim();
  if (!pasaLimite(`reclamo-avisos:${ip}`, 20, 3600e3)) return json({ error: "limite" }, 429);
  const clave = process.env["REENVIO_CLAVE"], resend = process.env["RESEND_API_KEY"], desde = process.env["RESEND_FROM"];
  if (!clave || !resend || !desde) return json({ error: "sin_proveedor" }, 503);
  const h = { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" };
  const r = await fetch(`${SB_URL}/rest/v1/rpc/reclamo_avisos_pendientes`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave }) });
  if (!r.ok) return json({ error: "base" }, 502);
  const avisos = (await r.json()) as { id: string; correo: string; perfil_nombre: string; slug: string; persona_nombre: string; cargo: string; gracia_hasta: string }[];
  const enviados: string[] = [], fallidos: string[] = [];
  for (const a of avisos) {
    const c = correoAvisoReclamo({ perfil: a.perfil_nombre, slug: a.slug, persona: a.persona_nombre, cargo: a.cargo, gracia_hasta: a.gracia_hasta });
    try {
      const e = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${resend}`, "content-type": "application/json" }, body: JSON.stringify({ from: desde, to: [a.correo], subject: c.asunto, html: c.html, text: c.texto, reply_to: "info@enlacelaboralrd.com" }) });
      (e.ok ? enviados : fallidos).push(a.id);
      if (!e.ok) console.error("reclamo-aviso", e.status, await e.text().catch(() => ""));
    } catch (err) { fallidos.push(a.id); console.error("reclamo-aviso", err); }
  }
  if (enviados.length || fallidos.length) await fetch(`${SB_URL}/rest/v1/rpc/reclamo_avisos_marcar`, { method: "POST", headers: h, body: JSON.stringify({ p_clave: clave, p_enviados: enviados, p_fallidos: fallidos }) });
  return json({ listos: avisos.length, enviados: enviados.length });
}

// ── Respaldo cuando el navegador no logra guardar en la base ──────────────────────
// Desde la mudanza (2 dic) la base del sitio y la del respaldo son la misma Supabase propia.
// Antes de usar el respaldo, el servidor intenta guardar en la tabla real con la llave de servicio:
// así la vacante o la aplicación aparece en el Admin y en el panel aunque el navegador haya fallado
// (celular lento, red que corta). Las tablas respaldo_* quedan solo para una caída real de la base.
const CRM_REST = "https://rdsjrvryaoufnsxjnnow.supabase.co/rest/v1/rpc";
const llaveServicio = () => process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? process.env["SUPABASE_SECRET_KEY"];
/** Inserta una fila en una tabla real con la llave de servicio. `regla` trae el mensaje si la base la rechazó por una regla propia (P0001). */
async function guardarEnBase(tabla: string, fila: Record<string, unknown>): Promise<{ ok: boolean; regla?: string }> {
  const llave = llaveServicio();
  if (!llave || !SB_URL) return { ok: false };
  try {
    const r = await fetch(`${SB_URL}/rest/v1/${tabla}`, { method: "POST", headers: { apikey: llave, authorization: `Bearer ${llave}`, "content-type": "application/json", prefer: "return=minimal,resolution=ignore-duplicates" }, body: JSON.stringify(fila), signal: AbortSignal.timeout(8000) });
    if (r.ok) return { ok: true };
    const txt = await r.text().catch(() => "");
    console.error("guardarEnBase", tabla, r.status, txt);
    try { const j = JSON.parse(txt) as { code?: string; message?: string }; if (j.code === "P0001") return { ok: false, regla: j.message ?? "" }; } catch { /* sin detalle */ }
    return { ok: false };
  } catch (e) { console.error("guardarEnBase", tabla, e); return { ok: false }; }
}
/** Marca una fila del respaldo como ya pasada a la tabla real. */
async function marcarPasado(tabla: "respaldo_aplicaciones" | "respaldo_borradores", id: string): Promise<void> {
  const llave = llaveServicio();
  if (!llave || !SB_URL) return;
  const col = tabla === "respaldo_aplicaciones" ? "pasada_a_lovable" : "pasado_a_lovable";
  await fetch(`${SB_URL}/rest/v1/${tabla}?id=eq.${id}`, { method: "PATCH", headers: { apikey: llave, authorization: `Bearer ${llave}`, "content-type": "application/json" }, body: JSON.stringify({ [col]: new Date().toISOString() }) }).catch(() => undefined);
}
const CRM_PUB = "sb_publishable_nEbr1Ao31lHSJTCtoiQa8Q_bd-xl4qv";
const crmRpc = (fn: string, body: unknown) => fetch(`${CRM_REST}/${fn}`, { method: "POST", headers: { apikey: CRM_PUB, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000) })
  .catch((e: unknown) => { console.error("respaldo crm", fn, e); return new Response(JSON.stringify({ message: "" }), { status: 503 }); });
const mensajeBase = async (r: Response) => { try { const j = (await r.json()) as { message?: string }; return j.message ?? ""; } catch { return ""; } };

/** POST /api/respaldo-aplicar → guarda la aplicación en el respaldo y, si la vacante trae correo, se la manda a la empresa. */
async function respaldoAplicar(request: Request): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  let b: { id?: string; vacante_id?: string; nombre?: string; contacto?: string; mensaje?: string; respuestas?: unknown; correo_aviso?: string };
  try { b = (await request.json()) as typeof b; } catch { return json({ ok: false, error: "datos" }, 400); }
  const id = String(b.id ?? ""), vac = String(b.vacante_id ?? "");
  const nombre = String(b.nombre ?? "").trim().slice(0, 100), contacto = String(b.contacto ?? "").trim().slice(0, 150), mensaje = String(b.mensaje ?? "").trim().slice(0, 8000);
  const uuid = /^[0-9a-f-]{36}$/i;
  if (!uuid.test(id) || !uuid.test(vac) || nombre.length < 2 || contacto.length < 5) return json({ ok: false, error: "Revisa tu nombre y tu contacto." }, 400);
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0]!.trim();
  if (!pasaLimite(`rip:${ip}`, 10, 3600e3)) return json({ ok: false, error: "Demasiadas aplicaciones seguidas. Intenta más tarde." }, 429);

  const r = await crmRpc("respaldo_aplicar", { p_id: id, p_vacante: vac, p_nombre: nombre, p_contacto: contacto, p_mensaje: mensaje || null, p_respuestas: b.respuestas ?? null, p_correo_aviso: b.correo_aviso ? String(b.correo_aviso).slice(0, 150) : null });
  if (!r.ok) {
    const m = await mensajeBase(r);
    return json({ ok: false, error: /Ya aplicaste|Demasiadas|Mucho tráfico|ya no recibe|demasiado larga|Faltan/.test(m) ? m : "No pudimos enviar tus datos. Intenta de nuevo." }, r.status >= 500 ? 502 : 400);
  }
  const v = (await r.json()) as { titulo?: string; correo?: string | null };
  // Copia en la tabla real (Admin, panel de la empresa, reenvío automático). Si ya se mandó por correo, va marcada como enviada.
  const pasarABase = async (enviada: boolean) => {
    const { ok } = await guardarEnBase("aplicaciones", { id, vacante_id: vac, nombre, contacto, mensaje: mensaje || null, respuestas: b.respuestas ?? null, correo_aviso: b.correo_aviso ? String(b.correo_aviso).slice(0, 150) : null, ...(enviada ? { enviada_at: new Date().toISOString() } : {}) });
    if (ok) await marcarPasado("respaldo_aplicaciones", id);
  };
  const clave = process.env["RESEND_API_KEY"], desde = process.env["RESEND_FROM"];
  if (!v.correo || !clave || !desde) { await pasarABase(false); return json({ ok: true, enviado: false }); }

  let empresa = "";
  try {
    const rv = await fetch(`${SB_URL}/rest/v1/vacantes?select=etiquetas&id=eq.${vac}&limit=1`, { headers: { apikey: SB_KEY }, signal: AbortSignal.timeout(5000) });
    const fv = rv.ok ? ((await rv.json()) as { etiquetas: string[] | null }[])[0] : undefined;
    const e = fv ? leerMeta(fv.etiquetas).meta["empresa"] : undefined;
    if (e) empresa = empresaDe(e);
  } catch { /* sin empresa: el correo saluda sin nombre */ }
  const ap: AplicacionReenvio = { id, vacante_id: vac, titulo: v.titulo ?? "su vacante", empresa, correo: v.correo, nombre, contacto, mensaje: mensaje || null, respuestas: respuestasSeguras(b.respuestas), aplico: new Date().toISOString() };
  try {
    if (!(await enviarNuevoCandidato(clave, desde, ap))) { await pasarABase(false); return json({ ok: true, enviado: false }); }
  } catch (err) { console.error("respaldo-aplicar", err); await pasarABase(false); return json({ ok: true, enviado: false }); }
  await crmRpc("respaldo_marcar_enviada", { p_id: id }).catch(() => undefined);
  await pasarABase(true);
  return json({ ok: true, enviado: true });
}

/** POST /api/respaldo-borrador → guarda la vacante que envió una empresa y avisa a info@ para revisarla. */
async function respaldoBorrador(request: Request): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  let b: Record<string, unknown>;
  try { b = (await request.json()) as Record<string, unknown>; } catch { return json({ ok: false, error: "datos" }, 400); }
  const t = (k: string, n: number) => String(b[k] ?? "").trim().slice(0, n);
  const fila = { p_texto: t("texto", 20000), p_titulo: t("titulo", 200), p_empresa: t("empresa", 200), p_provincia: t("provincia", 80), p_contacto_nombre: t("contacto_nombre", 120), p_contacto_email: t("contacto_email", 150), p_contacto_telefono: t("contacto_telefono", 40) || null };
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0]!.trim();
  if (!pasaLimite(`rbo:${ip}`, 8, 3600e3)) return json({ ok: false, error: "Demasiados envíos seguidos. Intenta más tarde." }, 429);
  if (fila.p_titulo.length < 2 || fila.p_texto.length < 30 || !/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(fila.p_contacto_email)) return json({ ok: false, error: "Revisa el puesto, los detalles y el correo de contacto." }, 400);
  // 1) Lo normal: directo a la tabla real de borradores (aparece en Admin → Borradores como cualquier otra).
  const enBase = await guardarEnBase("borradores", { origen: "empresa", estado: "pendiente", fuente: "Publicada por la empresa", texto: fila.p_texto, titulo: fila.p_titulo, empresa: fila.p_empresa, provincia: fila.p_provincia, contacto_nombre: fila.p_contacto_nombre, contacto_email: fila.p_contacto_email, contacto_telefono: fila.p_contacto_telefono });
  if (enBase.ok) return json({ ok: true });
  if (enBase.regla !== undefined) return json({ ok: false, error: enBase.regla.includes("recepcion_pausada") ? "Por ahora no estamos recibiendo vacantes. Vuelve en unas horas." : "Hubo un error al procesar tu solicitud. Por favor, inténtalo más tarde." }, 400);
  // 2) Solo si la base de verdad no responde: tabla de respaldo + aviso a info@.
  const r = await crmRpc("respaldo_borrador", fila);
  if (!r.ok) { const m = await mensajeBase(r); return json({ ok: false, error: m && !/function|permission|relation/i.test(m) ? m : "No se pudo enviar. Intenta otra vez en un momento." }, r.status >= 500 ? 502 : 400); }
  const clave = process.env["RESEND_API_KEY"], desde = process.env["RESEND_FROM"];
  if (clave && desde) {
    const texto = [`Llegó una vacante de empresa que NO se pudo guardar en Borradores (la base no respondió). Quedó en la tabla respaldo_borradores: hay que pasarla a mano.`, "", `Empresa: ${fila.p_empresa}`, `Puesto: ${fila.p_titulo}`, `Contacto: ${fila.p_contacto_nombre} · ${fila.p_contacto_email}${fila.p_contacto_telefono ? ` · ${fila.p_contacto_telefono}` : ""}`, "", fila.p_texto].join("\n");
    try { await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${clave}`, "content-type": "application/json" }, body: JSON.stringify({ from: desde, to: ["info@enlacelaboralrd.com"], subject: `Vacante por revisar: ${fila.p_titulo} — ${fila.p_empresa}`, text: texto, reply_to: fila.p_contacto_email }) }); } catch (err) { console.error("respaldo-borrador aviso", err); }
  }
  return json({ ok: true });
}

/** Respuestas de las preguntas de la vacante, tal como llegan del formulario (lista corta de {pregunta, respuesta}). */
const respuestasSeguras = (r: unknown) => (Array.isArray(r) ? r.slice(0, 20) : null);
/** Envía «Nuevo candidato» por Resend con la plantilla de correo-aplicacion.ts (HTML + texto). */
async function enviarNuevoCandidato(clave: string, desde: string, a: AplicacionReenvio): Promise<boolean> {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${clave}`, "content-type": "application/json" },
    body: JSON.stringify({ from: desde, to: [a.correo], subject: asuntoAplicacion(a), html: correoAplicacion(a, "directo"), text: textoAplicacion(a, "directo"), ...(responderA(a) ? { reply_to: responderA(a) } : {}) }),
  });
  if (!r.ok) console.error("resend", r.status, await r.text().catch(() => ""));
  return r.ok;
}

/** POST /api/aplicar → manda la aplicación al correo que la empresa puso en su vacante. Solo a ese correo. */
async function aplicar(request: Request): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  let b: { id?: string; vacante_id?: string; nombre?: string; contacto?: string; mensaje?: string; respuestas?: unknown };
  try { b = (await request.json()) as typeof b; } catch { return json({ enviado: false, error: "datos" }, 400); }
  const id = String(b.vacante_id ?? ""), nombre = String(b.nombre ?? "").trim().slice(0, 100), contacto = String(b.contacto ?? "").trim().slice(0, 150), mensaje = String(b.mensaje ?? "").trim().slice(0, 8000);
  if (!/^[0-9a-f-]{36}$/i.test(id) || nombre.length < 2 || contacto.length < 5) return json({ enviado: false, error: "datos" }, 400);
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0]!.trim();
  if (!pasaLimite(`ip:${ip}`, 10, 3600e3) || !pasaLimite(`v:${id}:${contacto.toLowerCase()}`, 1, 24 * 3600e3)) return json({ enviado: false, error: "limite" }, 429);

  const clave = process.env["RESEND_API_KEY"], desde = process.env["RESEND_FROM"];
  if (!clave || !desde) return json({ enviado: false, motivo: "sin_proveedor" });

  let fila: VacanteRow | null = null;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/vacantes?select=id,titulo,etiquetas,estado&id=eq.${id}&limit=1`, { headers: { apikey: SB_KEY } });
    if (r.ok) fila = ((await r.json()) as VacanteRow[])[0] ?? null;
  } catch { fila = null; }
  if (!fila || fila.estado !== "publicada") return json({ enviado: false, error: "vacante" }, 404);
  const { meta } = leerMeta(fila.etiquetas);
  const correo = (meta["aplicar"] ?? "").match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0];
  if (!correo) return json({ enviado: false, motivo: "sin_correo" });

  const ap: AplicacionReenvio = {
    id: /^[0-9a-f-]{36}$/i.test(String(b.id ?? "")) ? String(b.id) : crypto.randomUUID(),
    vacante_id: id, titulo: fila.titulo, empresa: meta["empresa"] ? empresaDe(meta["empresa"]) : "", correo,
    nombre, contacto, mensaje: mensaje || null, respuestas: respuestasSeguras(b.respuestas), aplico: new Date().toISOString(),
  };
  try {
    if (!(await enviarNuevoCandidato(clave, desde, ap))) return json({ enviado: false, motivo: "fallo_envio" });
  } catch (e) { console.error(e); return json({ enviado: false, motivo: "fallo_envio" }); }
  // Ya le llegó: se marca entregada para que la tarea de cada hora (Zoho) no la mande otra vez.
  const claveReenvio = process.env["REENVIO_CLAVE"];
  if (claveReenvio) {
    try { await fetch(`${SB_URL}/rest/v1/rpc/reenvio_marcar_por`, { method: "POST", headers: { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" }, body: JSON.stringify({ p_clave: claveReenvio, p_vacante: id, p_contacto: contacto }) }); } catch (e) { console.error("marcar", e); }
  }
  return json({ enviado: true });
}

const ACCIONES_CRM = new Set(["listar", "motor", "cuenta", "priorizar", "excluir_cuenta", "recalcular", "detalle", "actualizar", "estado", "agregar", "verificar_mx", "config", "plantillas", "guardar_plantilla", "vista_previa", "aliados_listar", "aliado_estado", "aliado_guardar", "aliado_previa", "aliados_config"]);

/** POST /api/crm-empresas → CRM de prospección de empresas. Solo administradoras de Enlace (se verifica la sesión y el rol). */
async function crmEmpresas(request: Request): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  const url = process.env["CRM_EMPRESAS_URL"], key = process.env["CRM_EMPRESAS_KEY"], token = process.env["CRM_EMPRESAS_TOKEN"];
  if (!url || !key || !token) return json({ error: "El CRM no está configurado en el servidor." }, 500);
  const jwt = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "Inicia sesión." }, 401);
  const u = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, authorization: `Bearer ${jwt}` } });
  if (!u.ok) return json({ error: "Sesión vencida. Vuelve a entrar." }, 401);
  const user = (await u.json()) as { id?: string; email?: string };
  if (!user.id) return json({ error: "Sesión no válida." }, 401);
  const roles = await fetch(`${SB_URL}/rest/v1/user_roles?select=role&user_id=eq.${user.id}&role=eq.admin`, { headers: { apikey: SB_KEY, authorization: `Bearer ${jwt}` } });
  const lista = roles.ok ? ((await roles.json()) as unknown[]) : [];
  if (!lista.length) return json({ error: "Solo para administradoras." }, 403);
  let b: { accion?: string; args?: unknown };
  try { b = (await request.json()) as typeof b; } catch { return json({ error: "datos" }, 400); }
  const accion = String(b.accion ?? "");
  if (!ACCIONES_CRM.has(accion)) return json({ error: "acción no permitida" }, 400);
  const r = await fetch(`${url}/rest/v1/rpc/crm_enlace`, {
    method: "POST",
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ p_token: token, p_accion: accion, p_args: b.args ?? {}, p_autor: user.email ?? user.id }),
  });
  const cuerpo = await r.text();
  if (!r.ok) {
    let msg = "No se pudo completar.";
    try { msg = ((JSON.parse(cuerpo) as { message?: string }).message ?? msg); } catch { /* sin detalle */ }
    return json({ error: msg }, r.status === 401 || r.status === 403 ? 502 : 400);
  }
  return new Response(cuerpo, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

/**
 * 25 nov 2026: Vercel pausó la cuenta por pasarse de «Fluid Active CPU» (4 h/mes del plan gratis).
 * Causa: cada visita (y cada robot) armaba la página en el servidor desde cero.
 * Ahora las páginas públicas se guardan 10 min en la CDN de Vercel y, al vencer, se sirve la copia
 * guardada mientras se renueva por detrás (hasta 1 día). Cada publicación nueva borra la caché.
 * La sesión vive en el navegador (localStorage), así que el HTML del servidor es igual para todos.
 */
const PRIVADAS = /^\/(admin|panel|cuenta|auth|guardadas|renovar|baja|insignias\/prueba|plus\/mi-plan|_serverFn|api)(\/|$)/;
function conCacheCDN(request: Request, url: URL, response: Response): Response {
  if (request.method !== "GET" && request.method !== "HEAD") return response;
  if (response.status !== 200 || response.headers.has("set-cookie")) return response;
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  const h = new Headers(response.headers);
  if (PRIVADAS.test(url.pathname)) {
    h.set("cache-control", "private, no-store");
  } else {
    h.set("cache-control", "public, max-age=0, must-revalidate");
    h.set("vercel-cdn-cache-control", "public, s-maxage=600, stale-while-revalidate=86400");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: h });
}

/**
 * 29 nov 2026 · Seguridad: cabeceras que protegen a quien visita el sitio.
 * - Nadie puede meter Enlace dentro de otra página (evita clics engañosos sobre el panel o el admin).
 * - El navegador no adivina tipos de archivo, no comparte la dirección completa con otros sitios
 *   y no ofrece cámara, micrófono ni ubicación (el sitio no los usa).
 */
function conSeguridad(response: Response): Response {
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  const h = new Headers(response.headers);
  h.set("x-frame-options", "SAMEORIGIN");
  h.set("content-security-policy", "frame-ancestors 'self'");
  h.set("x-content-type-options", "nosniff");
  h.set("referrer-policy", "strict-origin-when-cross-origin");
  h.set("permissions-policy", "camera=(), microphone=(self), geolocation=(), payment=()");
  h.set("strict-transport-security", "max-age=63072000; includeSubDomains");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: h });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const url = new URL(request.url);
    if (HOSTS_VIEJOS.has(url.hostname) && !url.pathname.startsWith("/api/") && (request.method === "GET" || request.method === "HEAD")) {
      return new Response(null, { status: 301, headers: { location: `${SITIO}${url.pathname}${url.search}`, "cache-control": "public, max-age=86400" } });
    }
    // «Baoruco» pasó a «Bahoruco» (24 dic 2026): los enlaces ya compartidos siguen llegando.
    if (/baoruco/i.test(url.pathname + url.search) && /^\/(empleos|og\/empleos|vacantes)\b/.test(url.pathname) && (request.method === "GET" || request.method === "HEAD")) {
      const bien = (x: string) => x.replace(/baoruco/g, "bahoruco").replace(/Baoruco/g, "Bahoruco");
      return new Response(null, { status: 301, headers: { location: `${SITIO}${bien(url.pathname)}${bien(url.search)}`, "cache-control": "public, max-age=86400" } });
    }
    // «Punta Cana», «Bávaro» e «Higüey» llevan a la página de La Altagracia, que es la de esos lugares (25 dic 2026).
    const lugar = url.pathname.match(/^\/empleos\/([a-z0-9-]{1,120})\/?$/);
    const destino = lugar && (request.method === "GET" || request.method === "HEAD") ? slugDeLugar(lugar[1]!) : null;
    if (destino) return new Response(null, { status: 301, headers: { location: `${SITIO}/empleos/${destino}${url.search}`, "cache-control": "public, max-age=86400" } });
    // Un archivo de /assets que llega aquí no existe (los que existen los sirve Vercel directo).
    // Se responde 404 sin guardar en memoria: así un archivo que faltó un segundo durante una publicación
    // no queda «roto» en el navegador de la gente.
    if (url.pathname.startsWith("/assets/")) {
      return new Response("No encontrado", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store, max-age=0", "cdn-cache-control": "no-store", "vercel-cdn-cache-control": "no-store" } });
    }
    if (url.pathname.startsWith("/e/") && (request.method === "GET" || request.method === "HEAD")) return avisoCorto(request, url.pathname.slice(3).replace(/\/$/, ""));
    if (url.pathname === "/api/vacantes-lista") return vacantesLista();
    if (url.pathname === "/api/vacantes-v2") return vacantesLiviana(request);
    if (url.pathname === "/api/vacantes-parecidas") return vacantesParecidas(url);
    if (url.pathname === "/api/vacantes-total") return vacantesTotal();
    if (url.pathname === "/api/portada") return portada();
    if (url.pathname === "/api/para-todos") return paraTodos();
    if (url.pathname === "/api/aviso-vivo") return avisoVivo();
    if (url.pathname === "/api/insignias-demanda") return insigniasDemanda();
    if (url.pathname === "/api/observatorio") return observatorioApi(url);
    if (url.pathname === "/api/telegram") return telegram();
    if (url.pathname === "/api/gracias-empresas" || url.pathname === "/api/gracias-empresas/ejemplo") return graciasEmpresas(request, url);
    if (url.pathname === "/api/alertas-envio") return alertasEnvio(request, url);
    if (url.pathname === "/api/alertas-cron") return alertasCron(request, url);
    const plus = url.pathname.startsWith("/api/plus-") ? rutaPlus(request, url, { sbUrl: SB_URL, sbKey: SB_KEY, pasaLimite }) : null;
    if (plus) return plus;
    if (url.pathname === "/api/emprende-correos" || url.pathname === "/api/emprende-correos/ejemplo") return emprendeCorreos(request, url);
    if (url.pathname === "/api/aplicaciones-reenvio" || url.pathname === "/api/aplicaciones-reenvio/ejemplo") return aplicacionesReenvio(request, url);
    if (url.pathname === "/api/avisos-candidato" || url.pathname === "/api/avisos-candidato/ejemplo") return avisosCandidato(request, url);
    if (url.pathname === "/api/public/enviar-codigo" && (request.method === "POST" || request.method === "OPTIONS")) return enviarCodigo(request);
    if (url.pathname === "/api/aplicar" && request.method === "POST") return aplicar(request);
    if (url.pathname === "/api/respaldo-aplicar" && request.method === "POST") return respaldoAplicar(request);
    if (url.pathname === "/api/respaldo-borrador" && request.method === "POST") return respaldoBorrador(request);
    if (url.pathname === "/api/reclamo-codigo" && request.method === "POST") return reclamoCodigo(request);
    if (url.pathname === "/api/reclamo-avisos" && request.method === "POST") return reclamoAvisos(request);
    if (url.pathname === "/api/crm-empresas" && request.method === "POST") return crmEmpresas(request);
    if (url.pathname === "/sitemap.xml") return sitemap();
    const og = url.pathname.match(/^\/og\/vacantes\/([0-9a-f-]{36})\.png$/i);
    if (og) return ogVacante(og[1]!, url.origin, false, url.searchParams.has("m"));
    const ogIG = url.pathname.match(/^\/og\/ig\/([0-9a-f-]{36})\.png$/i);
    if (ogIG) return ogVacante(ogIG[1]!, url.origin, true, url.searchParams.has("m"));
    if (url.pathname === "/og/ig/portada.png") return ogPortadaIG(url.searchParams.get("ids") ?? "", url.origin);
    const ogBlog = url.pathname.match(/^\/og\/blog\/([a-z0-9-]{1,90})\.png$/);
    if (ogBlog) return ogArticulo(ogBlog[1]!, url.origin, url.searchParams.has("m"));
    const ogEmp = url.pathname.match(/^\/og\/empleos\/([a-z0-9-]{1,120})\.png$/);
    if (ogEmp) return ogLanding(ogEmp[1]!, url.searchParams.get("n") ?? "", url.origin, disenoDe(url.searchParams.get("d")), url.searchParams.has("m"), url.searchParams.get("e") === "1");
    const ogMod = url.pathname.match(/^\/og\/(p|estado)\/([a-z-]{2,40})-(\d{1,2})\.png$/);
    if (ogMod) return ogModelo(ogMod[2]!, Number(ogMod[3]), ogMod[1] === "estado", url.origin, url.searchParams.has("m"));
    if (url.pathname === "/og/busqueda.png") return ogBusqueda(url.searchParams.get("q") ?? "", url.searchParams.get("p") ?? "", url.origin, disenoDe(url.searchParams.get("d")));
    if (url.pathname === "/og/duelo.png") return ogDuelo(url.searchParams.get("t") ?? "", url.origin, url.searchParams.get("estado") === "1");
    const ogObs = url.pathname.match(/^\/og\/observatorio\/(\d{4}-\d{2})(-ig)?\.png$/);
    if (ogObs) return ogObservatorio(ogObs[1]!, !!ogObs[2], url.origin, url.searchParams.has("m"));
    // ads.txt de Google AdSense: solo existe cuando hay cuenta conectada (VITE_ADSENSE_CLIENT, ver lib/anuncios).
    if (url.pathname === "/ads.txt") {
      return ADS_TXT
        ? new Response(ADS_TXT, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } })
        : new Response("", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
    }
    if (url.pathname === "/robots.txt") {
      return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /panel\nDisallow: /auth\nDisallow: /api/\n\nSitemap: ${SITIO}/sitemap.xml\n`, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" } });
    }
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return conSeguridad(conCacheCDN(request, url, await conModelo(url, await normalizeCatastrophicSsrResponse(response))));
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
