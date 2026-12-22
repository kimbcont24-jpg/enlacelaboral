import type { PruebaInsignia } from "./insignias-datos";

/**
 * En cuántas vacantes abiertas se menciona cada habilidad (22 dic 2026). Se cuenta en el servidor sobre el texto de la
 * vacante (título, descripción y requisitos). Es una mención, no un requisito confirmado: así se dice en la página.
 */
const PATRONES: Record<PruebaInsignia, RegExp> = {
  servicio_cliente: /\b(servicio|atencion) (al|a) (cliente|clientes|usuario|usuarios|publico|huesped|huespedes|paciente|pacientes)\b/,
  excel_word: /\bexcel\b|\bofimatic|\bmicrosoft office\b|\bms office\b|\bpaquetes? (de )?office\b|\bmicrosoft word\b|\boffice 365\b/,
  atencion_detalle: /\batencion (al|a los) detalles?\b|\bdetallista\b|\bminucios|\bmeticulos|\borientad[oa] al detalle\b/,
  organizacion: /\borganizad[oa]s?\b|\bcapacidad (de|para) (organizacion|organizar|planificar)|\borganizacion y planificacion|\bplanificacion y organizacion|\bmanejo de (la )?agenda|\bpriorizar\b|\bmanejo de prioridades|\b(manejo|gestion|administracion) del tiempo\b/,
  ingles_trabajo: /\bingles\b|\bbilingues?\b|\benglish\b/,
  almacen_inventario: /\balmacen(es)?\b|\balmacenista|\binventarios?\b|\bmontacarg/,
  calculo_caja: /\bcajer[oa]s?\b|\bcaja registradora\b|\bcuadres? de caja|\bmanejo de (efectivo|caja|valores|dinero)\b/,
  ortografia_redaccion: /\bortograf|\bredaccion\b|\bredactar\b|\bcomunicacion (oral y |verbal y )?escrita\b/,
};
const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export type DemandaInsignias = { total: number; pruebas: Record<PruebaInsignia, number> };

export function contarDemanda(l: { titulo: string; descripcion?: string | null; requisitos?: string[] | null }[]): DemandaInsignias {
  const ids = Object.keys(PATRONES) as PruebaInsignia[];
  const pruebas = Object.fromEntries(ids.map((k) => [k, 0])) as DemandaInsignias["pruebas"];
  for (const v of l) {
    const t = plano(`${v.titulo} ${v.descripcion ?? ""} ${(v.requisitos ?? []).join(" ")}`);
    for (const k of ids) if (PATRONES[k].test(t)) pruebas[k]++;
  }
  return { total: l.length, pruebas };
}
