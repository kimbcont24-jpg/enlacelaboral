// Fuentes del generador de flyers. Va aparte para que el <head> del generador no obligue
// a cargar todo lib/flyers en el arranque de cada página.
/** Pesos de cada familia: los mismos para mostrar en pantalla y para incrustar en el PNG. */
export const ESPEC_FUENTES: Record<string, string> = {
  Unbounded: "Unbounded:wght@700;800",
  Figtree: "Figtree:wght@400;500;600;700;800",
  Manrope: "Manrope:wght@400;500;600;700;800",
  "Archivo Black": "Archivo+Black",
  Archivo: "Archivo:wght@400;500;600;700;800",
  "Bebas Neue": "Bebas+Neue",
  Barlow: "Barlow:wght@400;500;600;700;800",
  Fraunces: "Fraunces:ital,opsz,wght@0,9..144,600;0,9..144,700;1,9..144,600",
  "DM Sans": "DM+Sans:wght@400;500;600;700;800",
  "Playfair Display": "Playfair+Display:ital,wght@0,700;0,800;1,600",
  "Source Sans 3": "Source+Sans+3:wght@400;500;600;700;800",
  "Baloo 2": "Baloo+2:wght@600;700;800",
  Nunito: "Nunito:wght@400;500;600;700;800",
  "Space Grotesk": "Space+Grotesk:wght@400;500;600;700",
};
export const urlFuentes = (familias: string[]) =>
  `https://fonts.googleapis.com/css2?${[...new Set(familias)].map((f) => `family=${ESPEC_FUENTES[f] ?? f.replace(/ /g, "+")}`).join("&")}&display=swap`;
export const GOOGLE_FONTS = urlFuentes(Object.keys(ESPEC_FUENTES).filter((f) => f !== "Unbounded" && f !== "Figtree"));
