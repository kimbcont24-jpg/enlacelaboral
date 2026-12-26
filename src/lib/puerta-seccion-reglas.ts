/** Cuántas vacantes tiene la sección, con las mismas reglas de su página. Se carga aparte, solo cuando la página lleva una puerta. */
import { esBilingue } from "@/lib/bilingue";
import { esGestionHumana } from "@/lib/gestion-humana";
import { esIndustrial } from "@/lib/industria";
import { esDirectivo, esMandoMedio } from "@/lib/liderazgo";
import { esPrimerEmpleo } from "@/lib/primer-empleo";
import type { IdSeccion } from "@/lib/puerta-seccion";
import { esSalud } from "@/lib/salud";
import { esTech } from "@/lib/tech";
import { esTuristica } from "@/lib/turismo";
import type { Vacante } from "@/lib/vacantes";

const REGLAS: Record<IdSeccion, (j: Vacante) => boolean> = {
  turismo: esTuristica, industria: esIndustrial, salud: esSalud, bilingue: esBilingue, tech: esTech, "gestion-humana": esGestionHumana,
  "primer-empleo": esPrimerEmpleo, "mandos-medios": esMandoMedio, directivos: esDirectivo,
};

/** `total`: las de la sección. `fuera`: las que no salen en la página donde está la puerta. */
export function contarSeccion(id: IdSeccion, jobs: Vacante[], aqui: Vacante[]): { total: number; fuera: number } {
  const suyas = jobs.filter(REGLAS[id]), vistas = new Set(aqui.map((j) => j.id));
  return { total: suyas.length, fuera: suyas.filter((j) => !vistas.has(j.id)).length };
}
