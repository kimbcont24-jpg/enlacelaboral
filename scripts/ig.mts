// Imágenes de Instagram (1080×1350) generadas en GitHub Actions, sin depender de Vercel (15 nov 2026).
// Uso: IDS="id1,id2,..." npx tsx scripts/ig.mts  → carga/ig/<id>.png por vacante + portada-, lista- y cierre-<primer id>.png
// (el workflow los pasa a .jpg: Instagram rechaza los PNG)
// Se sirven por raw.githubusercontent.com. Se borran las de más de 3 días para no llenar el repo.
import { readFileSync, writeFileSync, readdirSync, statSync, unlinkSync, mkdirSync } from "node:fs";
const env = Object.fromEntries(readFileSync(".env", "utf8").split("\n").filter((l) => l.includes("=")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const SB = env.SUPABASE_URL, KEY = env.SUPABASE_PUBLISHABLE_KEY;
const real = globalThis.fetch;
globalThis.fetch = (async (u: string, init?: RequestInit) => {
  const s = String(u);
  if (s.startsWith("http://local/")) return new Response(readFileSync("public" + s.slice(12)));
  return real(u as never, init);
}) as typeof fetch;
const { vacanteIG2, portadaIG2, listaIG2, cierreIG2 } = await import("../src/lib/ig.ts");
// Estilo del 24 dic 2026: portada (7 que se turnan) → vacantes → lista → cierre. Ver src/lib/og-ig.ts.
const dia = Math.floor((Date.now() - 4 * 3600e3) / 864e5);
// Dos carruseles al día (11:47 y 18:47): cada uno avanza un turno.
const turno = dia * 2 + (new Date(Date.now() - 4 * 3600e3).getUTCHours() >= 15 ? 1 : 0);
const ids = String(process.env.IDS ?? "").split(",").map((x) => x.trim()).filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 9);
if (!ids.length) { console.log("sin ids"); process.exit(0); }
const r = await real(`${SB}/rest/v1/vacantes?select=id,titulo,area,provincia,modalidad,tipo,salario_min,salario_max,etiquetas&id=in.(${ids.join(",")})`, { headers: { apikey: KEY, authorization: `Bearer ${KEY}` } });
const filas = (await r.json()) as { id: string; titulo: string; area: string; provincia: string; modalidad: string; tipo: string; salario_min: number | null; salario_max: number | null; etiquetas: string[] | null }[];
const pesos = (n: number) => "RD$" + Math.round(n).toLocaleString("en-US");
const meta = (f: { etiquetas: string[] | null }, k: string) => (f.etiquetas ?? []).find((e) => e.startsWith(`m:${k}:`))?.slice(k.length + 3) ?? "";
const empresa = (f: { etiquetas: string[] | null }) => { const e = meta(f, "empresa").trim(); return !e || /confidencial/i.test(e) ? "Empresa no indicada" : e; };
mkdirSync("carga/ig", { recursive: true });
const orden = ids.map((id) => filas.find((f) => f.id === id)).filter(Boolean) as typeof filas;
for (const [pos, f] of orden.entries()) {
  const min = f.salario_min ?? 0, max = f.salario_max ?? 0;
  const png = await vacanteIG2({ id: f.id, titulo: f.titulo, empresa: empresa(f), provincia: f.provincia, modalidad: f.modalidad, area: f.area, salario: max > min ? `${pesos(min)} – ${pesos(max)}` : min > 0 ? pesos(min) : "" }, pos, dia, "http://local");
  writeFileSync(`carga/ig/${f.id}.png`, png);
  console.log("ok", f.id, f.titulo);
}
const fecha = new Date(Date.now() - 4 * 3600e3).toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const resumen = orden.map((f) => ({ titulo: f.titulo, empresa: empresa(f), area: f.area, provincia: (f.provincia.match(/\(([^)]+)\)/)?.[1] ?? f.provincia).replace("Remoto desde RD", "Remoto"), salario: (f.salario_min ?? 0) > 0 ? pesos(f.salario_min!) : "" }));
const portada = await portadaIG2(resumen, fecha.charAt(0).toUpperCase() + fecha.slice(1), turno, "http://local");
writeFileSync(`carga/ig/portada-${orden[0]!.id}.png`, portada);
console.log("portada", `carga/ig/portada-${orden[0]!.id}.png`);
writeFileSync(`carga/ig/lista-${orden[0]!.id}.png`, await listaIG2(resumen, turno, "http://local"));
writeFileSync(`carga/ig/cierre-${orden[0]!.id}.png`, await cierreIG2(turno, "http://local"));
console.log("lista y cierre", orden[0]!.id);
for (const n of readdirSync("carga/ig")) { const p = `carga/ig/${n}`; if (Date.now() - statSync(p).mtimeMs > 3 * 864e5) unlinkSync(p); }
