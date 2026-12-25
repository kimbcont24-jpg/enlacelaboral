// Revisa las guías de «Un día en este trabajo»: npx tsx --tsconfig tsconfig.json scripts/pruebas/dia-a-dia.ts [vacantes.json]
// Con un archivo ([{titulo, area, empresa, descripcion}]), además dice cuáles se quedan con la guía de su área.
import { readFileSync } from "node:fs";
import { diaDe, FAMILIAS, leerGuia } from "../../src/lib/dia-a-dia";
import { guiaDe, puestoDe, type Familia } from "../../src/lib/dia-quien";

const fallos: string[] = [];
const ids = new Set<string>();
for (const [f, traer] of Object.entries(FAMILIAS)) for (const l of (await traer()).default.split("\n")) {
  const d = leerGuia(l), k = `${f}/${d.id}`, mal = (m: string) => fallos.push(`${k}: ${m}`);
  if (l.split("|").length !== 11) mal("no tiene 11 campos");
  if (ids.has(k)) mal("repetida");
  ids.add(k);
  if (d.cno && !/^\d{4}$/.test(d.cno)) mal("código CNO raro");
  for (const t of [d.frase, d.pesa, ...d.pasos.map((p) => p[1])]) if (!/^[A-ZÁÉÍÓÚÑ¿«]/.test(t) || !/[.»]$/.test(t)) mal(`mayúscula o punto: ${t}`);
  if (!/^[a-záéíóúñ].*\.$/.test(d.gusta)) mal(`gusta: ${d.gusta}`);
  if (!/^(¿|Si .*¿).*\?$/.test(d.pregunta)) mal(`pregunta: ${d.pregunta}`);
  for (const [, q] of d.pasos) if (q.length > 75) mal(`paso largo (${q.length}): ${q}`);
}
// Título → guía que debe salir. Los null son nombres que cambian según la empresa: ahí no se adivina.
const CASOS: [string, string | null][] = [
  ["Cajero/a", "ventas/cajero"], ["Supervisor/a de Cocina", "mandos/sup-cocina"], ["Gerente de Tienda", "mandos/ger-tienda"], ["Coordinador(a) de Gestión Humana", "mandos/coo-rrhh"],
  ["Técnico de Habitaciones", "hotel/tec-habitaciones"], ["Camarista", "hotel/camarista"], ["Abogado/a con Experiencia en Cobro", "oficina/abogado"], ["Chofer con experiencia en limpieza", "servicios/chofer"],
  ["Supervisor de Contabilidad y Fiscalidad", "mandos/sup-contabilidad"], ["Auxiliar de Tienda", "ventas/tienda"], ["Técnico Liniero de Fibra Óptica", "obra/telecom"], ["Asistente de Gerencia", "oficina/asist-ejecutiva"],
  ["Médico Auditor", "oficina/auditor-medico"], ["Mecánico de Montacargas", "obra/mecanico"], ["Odontólogo/a General", "salud/odontologia"], ["Operador", null], ["Analista de Adquisición de Talento", "oficina/reclutamiento"], ["Analista de Gestión Humana", "oficina/rrhh"], ["Supervisor de Producción Nocturno", "mandos/sup-produccion"], ["Supervisor de Mantenimiento de Habitaciones", "mandos/sup-mantenimiento"], ["Supervisor/a de Recepción", "mandos/sup-recepcion"], ["Técnico(a) Verificador de Calidad", "industria/calidad"], ["Encargado/a de Captación y Desarrollo Organizacional", "mandos/sup-rrhh"], ["Pasantías universitarias (Jornada de Atracción de Talento Joven)", "oficina/pasantia"], ["Operario de banda de selección", "industria/reciclaje"], ["Técnico/a de Cocina", "obra/equipos-cocina"], ["Vacantes de Bares – Hyatt Vivid Punta Cana", "hotel/bartender"], ["Representante Estación de Servicio (Estación de Combustible)", "servicios/bombero-gas"], ["Utility", null], ["Personal Operativo", null], ["Jornada de empleo – Varias posiciones", null],
];
for (const [t, k] of CASOS) { const g = puestoDe(t)?.join("/") ?? null; if (g !== k) fallos.push(`«${t}» → ${g}, debía ser ${k}`); }
// El mismo título en empresas distintas: decide lo que dice la vacante. Y sin pistas, su área.
const CON_TEXTO: [string, string, string, string][] = [
  ["Encargado/a de Estación", "Ventas", "Motor Plan, alquiler de vehículos", "mandos/sup-renta"], ["Supervisor/a de Estación", "Ventas", "Next busca supervisor", "mandos/sup-estacion"], ["Encargado/a de Estación", "Ventas", "", "areas/ventas"],
  ["Utility", "Limpieza y Servicios Generales", "Limpieza y orden", "servicios/utility"], ["Operador", "Producción", "", "industria/operario"], ["Operador", "Logística", "", "areas/logistica"], ["Personal Operativo", "Operaciones", "", "areas/operaciones"],
  ["Jornada de empleo – Varias posiciones", "Hotelería y Turismo", "", "areas/varios"], ["Algo que nadie conoce", "Un área nueva", "", "areas/otros"],
];
for (const [t, a, x, k] of CON_TEXTO) { const g = guiaDe(t, a, x).join("/"); if (g !== k) fallos.push(`«${t}» en ${a} → ${g}, debía ser ${k}`); }
if (process.argv[2]) {
  const vs = JSON.parse(readFileSync(process.argv[2], "utf8")) as { titulo: string; area?: string; empresa?: string; descripcion?: string }[];
  const area: string[] = [];
  for (const v of vs) { const d = await diaDe(v); if (!d) fallos.push(`sin guía: ${v.titulo}`); else if (d.deArea) area.push(`${v.titulo} → ${d.nombre}`); }
  console.log(`${vs.length} vacantes: ${vs.length - area.length} con la guía de su puesto y ${area.length} con la de su área:\n${area.join("\n")}`);
}
console.log(`${ids.size} guías en ${Object.keys(FAMILIAS).length} familias.`, fallos.length ? `\nFALLOS:\n${fallos.join("\n")}` : "Todo bien.");
export type { Familia };
process.exit(fallos.length ? 1 : 0);
