import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { planActivo, type EmpresaPerfil } from "@/lib/panel";

/**
 * Qué incluye cada plan del panel, en un solo sitio.
 * Mientras `PAGOS_ACTIVOS` esté apagado, todo está abierto para todas las empresas. El día que se empiece a cobrar, basta con
 * decidir aquí qué funciones quedan en Gratis: quien no la tenga ve la pantalla de planes al tocarla, sin cambiar nada más.
 */
export const FUNCIONES = {
  /** Guía de entrevista por competencias. */
  guia: "empresa",
  /** Comparar finalistas y la terna para gerencia. */
  comparar: "empresa",
  /** Informe para gerencia. */
  informe: "empresa",
} as const satisfies Record<string, "gratis" | "empresa">;
export type Funcion = keyof typeof FUNCIONES;

export const puede = (empresa: Pick<EmpresaPerfil, "plan" | "plan_hasta">, f: Funcion): boolean =>
  !PAGOS_ACTIVOS || (FUNCIONES[f] as string) === "gratis" || planActivo(empresa);
