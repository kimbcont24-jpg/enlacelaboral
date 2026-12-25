import { useEffect, useMemo, useState } from "react";

import type { Editor } from "@/components/vacante/VistaVacante";
import { leerBorrador, limpiarDiseno, type AlTaller, type DelTaller, type DisenoVacante } from "@/lib/diseno-vacante";

/**
 * Qué diseño usa la página de la vacante:
 *  - visitantes: el publicado (o ninguno: la página de siempre).
 *  - dentro del panel (`?taller=1`, en un marco de este mismo sitio): el que se está armando, en vivo.
 *  - `?taller=borrador`: el borrador guardado, para verlo completo en una pestaña o en el celular.
 */
export function useTaller(publicado: DisenoVacante | null): { diseno: DisenoVacante | null; editor?: Editor; aviso?: string } {
  const [modo, setModo] = useState<"" | "marco" | "borrador">("");
  const [e, setE] = useState<DelTaller | null>(null);
  const [borrador, setBorrador] = useState<DisenoVacante | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("taller");
    if (q === "borrador") { setModo("borrador"); void leerBorrador().then(setBorrador, () => undefined); return; }
    if (q !== "1" || window.parent === window) return;
    const origen = window.location.origin;
    const recibir = (m: MessageEvent) => {
      if (m.origin !== origen || m.source !== window.parent || (m.data as Partial<DelTaller>)?.enlace !== "taller") return;
      const d = m.data as DelTaller;
      const diseno = limpiarDiseno(d.diseno);
      if (!diseno) return;
      setE({ ...d, diseno });
      if (d.ir && d.sel) setTimeout(() => document.querySelector(`[data-dv="${CSS.escape(d.sel!)}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    };
    window.addEventListener("message", recibir);
    setModo("marco");
    window.parent.postMessage({ enlace: "vacante", tipo: "lista" } satisfies AlTaller, origen);
    return () => window.removeEventListener("message", recibir);
  }, []);

  const editor = useMemo<Editor | undefined>(() => {
    if (modo !== "marco" || !e) return undefined;
    const enviar = (m: AlTaller) => window.parent.postMessage(m, window.location.origin);
    return { sel: e.sel, probar: e.probar, alTocar: (id) => enviar({ enlace: "vacante", tipo: "toca", id }), alCambiarLista: (faltan) => enviar({ enlace: "vacante", tipo: "lista", faltan }) };
  }, [modo, e]);

  if (modo === "marco" && e) return { diseno: e.diseno, editor };
  if (modo === "borrador" && borrador) return { diseno: borrador, aviso: "Borrador del panel: así se vería. Los visitantes todavía no lo ven." };
  return { diseno: publicado };
}
