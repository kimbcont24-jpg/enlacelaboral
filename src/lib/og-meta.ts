import type { IdFicha } from "./og-fijas";

/** Etiquetas de la imagen de vista previa (WhatsApp, Facebook, LinkedIn, X). Imágenes en public/og/paginas o /og/empleos/<slug>.png. */
export const IMG_VERSION = "1";

export function metaImagen(url: string, alt: string) {
  return [
    { property: "og:image", content: url },
    { property: "og:image:type", content: "image/png" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: url },
  ];
}

/** Las que cambiaron después: con otro número, WhatsApp y Facebook vuelven a buscar la imagen. */
const VERSION_PROPIA: Record<string, string> = { insignias: "2", "gestion-humana": "2", portada: "2", vacantes: "2", cv: "2", empresas: "2", entrevista: "2" };
export const imagenPagina = (nombre: "portada" | "vacantes" | "empresas" | "cv" | "entrevista" | "insignias" | "gestion-humana" | "blog" | IdFicha) =>
  `https://enlacelaboralrd.com/og/paginas/${nombre}.png?v=${VERSION_PROPIA[nombre] ?? IMG_VERSION}`;

/** Sube este número cuando cambie el diseño de los grupos, para que WhatsApp y Facebook vuelvan a buscar la imagen. */
const VERSION_GRUPOS = "10";
/**
 * Imagen de una página /empleos/<slug> o de una empresa (con su nombre). `diseno`: 1 a 4 en lib/og-grupos; 5 a 9, los anteriores, en lib/og-grupos-clasicos; 10 y 11, los propios de cada área, en lib/og-areas.
 * `total` solo sirve para que WhatsApp busque la imagen otra vez cuando cambia la cantidad: el número que se dibuja lo cuenta el servidor.
 */
export const imagenLanding = (slug: string, empresa?: string, diseno?: number, total?: number) =>
  `https://enlacelaboralrd.com/og/empleos/${slug}.png?${empresa ? `n=${encodeURIComponent(empresa)}&` : ""}v=${VERSION_GRUPOS}${diseno ? `&d=${diseno}` : ""}${total ? `&t=${total}` : ""}`;

/** La misma imagen en pequeño (480 px), para verlas todas juntas en el panel. */
export const miniaturaLanding = (slug: string, diseno?: number, empresa?: string) => `/og/empleos/${slug}.png?${empresa ? `n=${encodeURIComponent(empresa)}&` : ""}v=${VERSION_GRUPOS}${diseno ? `&d=${diseno}` : ""}&m=1`;

/** Imagen de una búsqueda del listado: /vacantes?q=Servicio. */
export const imagenBusqueda = (q: string, provincia = "", diseno?: number, total?: number) =>
  `https://enlacelaboralrd.com/og/busqueda.png?q=${encodeURIComponent(q)}${provincia ? `&p=${encodeURIComponent(provincia)}` : ""}&v=${VERSION_GRUPOS}${diseno ? `&d=${diseno}` : ""}${total ? `&t=${total}` : ""}`;

/** Portada de un artículo del blog. */
export const imagenArticulo = (slug: string) => `https://enlacelaboralrd.com/og/blog/${slug}.png?v=2`;

/** Sube este número cuando cambie el diseño de las vacantes (og-vacante.ts), para que WhatsApp y Facebook vuelvan a buscar la imagen. */
const VERSION_VACANTE = "3";
export const imagenDeVacante = (id: string) => `https://enlacelaboralrd.com/og/vacantes/${id}.png?v=${VERSION_VACANTE}`;
