import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";

/**
 * Vercel Web Analytics con rutas (23 dic 2026). El guion solo sabe la dirección (/vacantes/4696f199…); aquí se le dice
 * también la plantilla (/vacantes/[id]) para que la pestaña «Routes» agrupe todas las vacantes, empresas, artículos, etc.
 * Es lo mismo que hace el paquete oficial (@vercel/analytics) cuando recibe `route` y `path`, sin sumar otra dependencia.
 * Por eso el guion va con `data-disable-auto-track`: si no, cada página se contaría dos veces.
 */
export const plantillaDeRuta = (fullPath: string) => fullPath.replace(/\/+$/, "").replace(/\$([A-Za-z0-9_]+)/g, "[$1]") || "/";

/** Enlaces personales: el código de la dirección no debe salir del sitio. */
const PERSONALES = "sigues|oportunidad|terna|renovar|tu-vacante";
export const scriptAnalitica =
  "window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};" +
  `window.va("beforeSend",function(e){return Object.assign({},e,{url:e.url.replace(/\\/(${PERSONALES})\\/[^\\/?#]+/,"/$1/[privado]")})});`;

/** La última página enviada: un mismo paso nunca se cuenta dos veces. */
let ultima = "";

export function Analitica() {
  // Texto y no objeto: así solo cambia cuando cambia la página de verdad.
  const clave = useRouterState({
    select: (st) => {
      const m = st.matches[st.matches.length - 1];
      const aqui = (st.resolvedLocation ?? st.location).pathname;
      if (!m || (m.routeId === "__root__")) return `/404|${aqui}`;
      return `${plantillaDeRuta(m.fullPath)}|${m.pathname.replace(/\/+$/, "") || "/"}`;
    },
  });
  useEffect(() => {
    if (clave === ultima) return;
    ultima = clave;
    const [route, path] = clave.split("|") as [string, string];
    const privada = new RegExp(`^/(${PERSONALES})/`).test(path);
    (window as unknown as { va?: (tipo: string, datos: object) => void }).va?.("pageview", { route, path: privada ? route : path });
  }, [clave]);
  return null;
}
