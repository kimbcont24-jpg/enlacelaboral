/** Fotos libres de Unsplash (uso gratis). Son ilustrativas: las personas que salen no tienen que ver con el caso ni con Enlace. */
export const U = (id: string, w: number, h: number, recorte = "faces") => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=70&crop=${recorte}`;
