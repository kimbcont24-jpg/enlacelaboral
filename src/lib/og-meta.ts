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

export const imagenPagina = (nombre: "portada" | "vacantes" | "empresas" | "cv" | "entrevista" | "insignias") =>
  `https://enlacelaboralrd.com/og/paginas/${nombre}.png?v=${IMG_VERSION}`;

/** Imagen de una página /empleos/<slug> o de una empresa (con su nombre). */
export const imagenLanding = (slug: string, empresa?: string) =>
  `https://enlacelaboralrd.com/og/empleos/${slug}.png${empresa ? `?n=${encodeURIComponent(empresa)}` : ""}`;
