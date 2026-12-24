import { useCallback, useEffect, useState } from "react";
import type { Filtros } from "@/components/site/Filtros";
import type { Orden } from "@/lib/listado";

/**
 * Formas de ver el listado de /vacantes (23 dic 2026, pedido de Kim).
 * «detalle» es la de siempre y la que sale por defecto. La elegida se recuerda en este navegador, sin cuenta.
 * En el celular no cabe el detalle al lado: ahí «detalle» y «tarjetas» son las tarjetas completas de siempre.
 */
export type VistaListado = "detalle" | "tarjetas" | "compacta";
const CLAVE = "enlace-vista-listado";
const esVista = (v: unknown): v is VistaListado => v === "detalle" || v === "tarjetas" || v === "compacta";
const NO_CONTAR = "enlace-no-contar"; // el equipo donde se abre el panel de administración (lib/cv-uso)

/**
 * Cuánto se usa cada vista: «vista» = visitas que vieron el listado así; «clic» = visitas que abrieron o aplicaron desde ahí.
 * Solo números, una vez por visita. Va en el contador que ya existe (`registrar_anuncio`) con la marca `listado-…`.
 */
export function contarVistaListado(vista: VistaListado, tipo: "vista" | "clic") {
  if (typeof window === "undefined" || !/(^|\.)enlacelaboralrd\.com$/.test(location.hostname)) return; // ni pruebas ni copias
  const pc = window.matchMedia("(min-width: 1024px)").matches;
  const real = !pc && vista === "detalle" ? "tarjetas" : vista, espacio = pc ? "computadora" : "celular";
  const k = `enlace-listado-${real}-${espacio}-${tipo}`;
  try { if (localStorage.getItem(NO_CONTAR) || sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* sin almacenamiento */ }
  const env = import.meta.env;
  void fetch(`${env["VITE_SUPABASE_URL"]}/rest/v1/rpc/registrar_anuncio`, {
    method: "POST", keepalive: true,
    headers: { apikey: String(env["VITE_SUPABASE_PUBLISHABLE_KEY"]), "Content-Type": "application/json" },
    body: JSON.stringify({ p_marca: `listado-${real}`, p_espacio: espacio, p_tipo: tipo }),
  }).catch(() => undefined);
}

export function useVistaListado() {
  // El servidor no sabe cuál eligió: pinta la de siempre y el navegador la cambia al conectar.
  const [vista, setVista] = useState<VistaListado>("detalle");
  useEffect(() => {
    let v: VistaListado = "detalle";
    try { const g = localStorage.getItem(CLAVE); if (esVista(g)) v = g; } catch { /* sin almacenamiento */ }
    setVista(v);
    contarVistaListado(v, "vista");
  }, []);
  const elegir = useCallback((v: VistaListado) => {
    setVista(v);
    try { localStorage.setItem(CLAVE, v); } catch { /* solo en esta visita */ }
    contarVistaListado(v, "vista");
  }, []);
  return [vista, elegir] as const;
}

/**
 * Al abrir una vacante desde Tarjetas o Compacta y volver atrás, el listado queda como estaba (filtros, orden y cuántas se veían).
 * Se guarda por entrada del historial: entrar de nuevo a /vacantes por el menú empieza limpio.
 */
export type EstadoListado = { puesto: string; provincia: string; filtros: Filtros; orden: Orden; query: string; visibles: number };
const MEMORIA = new Map<string, EstadoListado>();
export const recordarListado = (entrada: string | undefined, e: EstadoListado) => { if (entrada) MEMORIA.set(entrada, e); };
export const listadoRecordado = (entrada: string | undefined) => (entrada ? MEMORIA.get(entrada) : undefined);
