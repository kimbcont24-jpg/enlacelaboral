/**
 * Colores de cada sección «Enlace X» (20 dic 2026, opción 1 elegida por Kim).
 * En estas páginas el menú, el logo, la franja de avisos, el robot Nexa y el botón de accesibilidad
 * toman el fondo y el acento de la sección. El resto del sitio sigue con el azul de Enlace.
 * Lo aplica __root.tsx con data-tema y variables CSS; los estilos están en styles.css («Temas de sección»).
 */
export type TemaSeccion = { fondo: string; panel: string; acento: string; sobreAcento: string; sombra: string };

export const TEMAS: Record<string, TemaSeccion> = {
  "/turismo": { fondo: "#06142a", panel: "#0d2244", acento: "#ffd84d", sobreAcento: "#0a2f5c", sombra: "#3de0c8" },
  "/industria": { fondo: "#06142a", panel: "#0d2244", acento: "#ffd84d", sobreAcento: "#0a2f5c", sombra: "#ff8a3d" },
  "/primer-empleo": { fondo: "#1b0b3a", panel: "#2a1458", acento: "#c6ff3d", sobreAcento: "#1b0b3a", sombra: "#ff4fa3" },
  // Enlace Salud: estos son los de la noche; de día los cambia sitio.css («Enlace Salud · día y noche»).
  "/salud": { fondo: "#04171c", panel: "#07333b", acento: "#7fe3dc", sobreAcento: "#04262c", sombra: "#ffd84d" },
  "/bilingue": { fondo: "#0d1440", panel: "#18227a", acento: "#ffd23f", sobreAcento: "#0d1440", sombra: "#ff3b5c" },
  "/remoto": { fondo: "#0a2f5c", panel: "#123f75", acento: "#8ec1ff", sobreAcento: "#0a2f5c", sombra: "#1d64d8" },
  "/tech": { fondo: "#070b14", panel: "#0f1626", acento: "#39ff88", sobreAcento: "#070b14", sombra: "#ff4fd8" },
  "/mandos-medios": { fondo: "#1e0b4b", panel: "#2e1470", acento: "#ffd84d", sobreAcento: "#1e0b4b", sombra: "#a78bfa" },
  "/consultoras": { fondo: "#2a1a4f", panel: "#3a2670", acento: "#d9c8ff", sobreAcento: "#2a1a4f", sombra: "#ff9ec4" },
  // Enlace Gestión Humana (22 dic 2026): lila y amarillo desde el 25 dic (el botón de publicar en amarillo va en gestion-humana.css).
  "/gestion-humana": { fondo: "#2a1650", panel: "#3b2268", acento: "#cdb4fa", sobreAcento: "#2a1650", sombra: "#ffe94d" },
  "/directivos": { fondo: "#0b1530", panel: "#132448", acento: "#d4a64a", sobreAcento: "#0b1530", sombra: "#f6f1e7" },
  // Enlace Emprende (21 dic 2026): la línea de PeopleBox (blanco, azul noche y mango).
  "/emprende": { fondo: "#0a1045", panel: "#141b5c", acento: "#ffb72b", sobreAcento: "#0a1045", sombra: "#c98400" },
};

export function temaDe(ruta: string): { id: string; vars: Record<string, string> } | null {
  const limpia = ruta.replace(/\/+$/, "") || "/";
  // Toda /emprende/… (inscripción, pedido y fichas) lleva el tema de Enlace Emprende.
  const clave = limpia.startsWith("/emprende") ? "/emprende" : limpia;
  const t = TEMAS[clave];
  if (!t) return null;
  return {
    id: clave.slice(1),
    vars: { "--t-fondo": t.fondo, "--t-panel": t.panel, "--t-acento": t.acento, "--t-sobre": t.sobreAcento, "--t-sombra": t.sombra },
  };
}
