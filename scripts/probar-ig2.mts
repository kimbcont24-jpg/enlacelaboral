// Muestras locales del diseño v2: npx tsx scripts/probar-ig2.mts → /tmp/muestras
import { readFileSync, writeFileSync } from "node:fs";
const real = globalThis.fetch;
globalThis.fetch = (async (u: string, i?: RequestInit) => String(u).startsWith("http://local/") ? new Response(readFileSync("public" + String(u).slice(12))) : real(u as never, i)) as typeof fetch;
const { vacanteIGEstilo, portadaIG2 } = await import("../src/lib/ig.ts");
const S = "Empresa no indicada";
const v = [
  { id: "1", titulo: "Chofer de Reparto", empresa: "Sigma Alimentos", provincia: "Santiago", modalidad: "Presencial", tipo: "Tiempo completo", salario: "", conSalario: false },
  { id: "2", titulo: "Auxiliar de Almacén", empresa: "Dipefa Import", provincia: "Santo Domingo", modalidad: "Presencial", tipo: "Tiempo completo", salario: "RD$27,000", conSalario: true },
  { id: "3", titulo: "Coordinador(a) de Gestión Humana", empresa: S, provincia: "Distrito Nacional", modalidad: "Presencial", tipo: "Tiempo completo", salario: "RD$40,000", conSalario: true },
  { id: "4", titulo: "Camarista / Pasillero(a) de Áreas Públicas / Houseman", empresa: "W Punta Cana Adult All-Inclusive", provincia: "La Altagracia (Punta Cana)", modalidad: "Presencial", tipo: "Tiempo completo", salario: "", conSalario: false },
];
for (let e = 0; e < 4; e++) for (let i = 0; i < v.length; i++) writeFileSync(`/tmp/muestras/e${e}-v${i}.png`, await vacanteIGEstilo(v[i]!, e, "http://local"));
const lista = v.map((x) => ({ titulo: x.titulo, empresa: x.empresa, provincia: x.provincia, salario: x.salario }));
for (let d = 0; d < 5; d++) writeFileSync(`/tmp/muestras/portada-${d}.png`, await portadaIG2(lista, "Sábado 28 de noviembre", d, "http://local"));
console.log("listo");
