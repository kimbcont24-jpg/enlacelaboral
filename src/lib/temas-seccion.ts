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
  "/salud": { fondo: "#030d14", panel: "#071a24", acento: "#2ee6c1", sobreAcento: "#030d14", sombra: "#7fd8ff" },
  "/bilingue": { fondo: "#0d1440", panel: "#18227a", acento: "#ffd23f", sobreAcento: "#0d1440", sombra: "#ff3b5c" },
  "/remoto": { fondo: "#1f120a", panel: "#2d1b10", acento: "#ffb547", sobreAcento: "#1f120a", sombra: "#ff6b8b" },
  "/tech": { fondo: "#070b14", panel: "#0f1626", acento: "#39ff88", sobreAcento: "#070b14", sombra: "#ff4fd8" },
  "/mandos-medios": { fondo: "#1e0b4b", panel: "#2e1470", acento: "#ffd84d", sobreAcento: "#1e0b4b", sombra: "#a78bfa" },
  "/directivos": { fondo: "#0b1530", panel: "#132448", acento: "#d4a64a", sobreAcento: "#0b1530", sombra: "#f6f1e7" },
  // Enlace Vitrina (21 dic 2026): morado y lila, los colores de Kim, con chispa amarilla.
  "/vitrina": { fondo: "#160a2e", panel: "#24124a", acento: "#d4b5ff", sobreAcento: "#160a2e", sombra: "#ffd84d" },
};

export function temaDe(ruta: string): { id: string; vars: Record<string, string> } | null {
  const limpia = ruta.replace(/\/+$/, "") || "/";
  // Toda /vitrina/… (inscripción, pedido y fichas) lleva el tema de la vitrina.
  const clave = limpia.startsWith("/vitrina") ? "/vitrina" : limpia;
  const t = TEMAS[clave];
  if (!t) return null;
  return {
    id: clave.slice(1),
    vars: { "--t-fondo": t.fondo, "--t-panel": t.panel, "--t-acento": t.acento, "--t-sobre": t.sobreAcento, "--t-sombra": t.sombra },
  };
}
