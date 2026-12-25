// Revisa las guías de «Un día en este trabajo»: npx tsx --tsconfig tsconfig.json scripts/pruebas/dia-a-dia.ts [títulos.json]
// Con un archivo (lista de títulos), además dice cuántos tienen guía y cuáles no.
import { readFileSync } from "node:fs";
import { diaDe, FAMILIAS, leerGuia } from "../../src/lib/dia-a-dia";
import { guiaDe, type Familia } from "../../src/lib/dia-quien";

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
  ["Médico Auditor", "oficina/auditor-medico"], ["Mecánico de Montacargas", "obra/mecanico"], ["Odontólogo/a General", "salud/odontologia"], ["Operador", null], ["Encargado/a de Estación", null], ["Supervisor/a de Estación", "mandos/sup-estacion"], ["Representante Estación de Servicio (Estación de Combustible)", "servicios/bombero-gas"], ["Utility", null], ["Personal Operativo", null], ["Jornada de empleo – Varias posiciones", null],
];
for (const [t, k] of CASOS) { const g = guiaDe(t)?.join("/") ?? null; if (g !== k) fallos.push(`«${t}» → ${g}, debía ser ${k}`); if (g && !(await diaDe(t))) fallos.push(`«${t}»: la guía ${g} no existe`); }
if (process.argv[2]) {
  const titulos = JSON.parse(readFileSync(process.argv[2], "utf8")) as string[];
  const sin = new Map<string, number>();
  for (const t of titulos) { const g = guiaDe(t); if (!g) sin.set(t, (sin.get(t) ?? 0) + 1); else if (!ids.has(g.join("/"))) fallos.push(`falta la guía ${g.join("/")} (${t})`); }
  const n = [...sin.values()].reduce((a, b) => a + b, 0);
  console.log(`${titulos.length - n} de ${titulos.length} con guía. Sin guía: ${[...sin].sort((a, b) => b[1] - a[1]).map(([t, c]) => (c > 1 ? `${t} (${c})` : t)).join(" · ")}`);
}
console.log(`${ids.size} guías en ${Object.keys(FAMILIAS).length} familias.`, fallos.length ? `\nFALLOS:\n${fallos.join("\n")}` : "Todo bien.");
export type { Familia };
process.exit(fallos.length ? 1 : 0);
