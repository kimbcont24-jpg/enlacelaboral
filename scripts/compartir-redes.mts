// Grupos y empresas aliadas para LinkedIn, Facebook e historias de Instagram (24 dic 2026). Lo lanza compartir.yml.
// Uso: TIPO=grupo|aliada [SLUG=chofer] npx tsx scripts/compartir-redes.mts → carga/compartir/<fecha>-<slug>-{historia,tarjeta}.png y carga/compartir/pieza.json
// Elige lo que lleva más tiempo sin salir (canales «…-grupo» y «…-aliada» de carga/redes-publicadas.json) y con más vacantes nuevas.
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(".env", "utf8").split("\n").filter((l) => l.includes("=")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const SB = env.SUPABASE_URL, KEY = env.SUPABASE_PUBLISHABLE_KEY, cab = { apikey: KEY, authorization: `Bearer ${KEY}` };
const real = globalThis.fetch;
globalThis.fetch = (async (u: string, init?: RequestInit) => (String(u).startsWith("http://local/") ? new Response(readFileSync("public" + String(u).slice(12))) : real(u as never, init))) as typeof fetch;
const { SELECT, rowToVacante, unificarEmpresas } = await import("../src/lib/vacantes.ts");
const E = await import("../src/lib/empleos.ts"), { todosLosGrupos } = await import("../src/lib/grupos.ts"), G = await import("../src/lib/og-grupos.ts");
const { historiaGrupo, historiaEmpresa } = await import("./og-historia.ts"), { empresa: tarjetaEmpresa } = await import("../src/lib/og-empresa.ts"), { logoListo } = await import("../src/lib/og-logo.ts"), { render } = await import("../src/lib/og.ts");
type V = ReturnType<typeof rowToVacante>;

const filas: unknown[] = [];
if (process.env.FILAS) filas.push(...JSON.parse(readFileSync(process.env.FILAS, "utf8")));
else for (let a = 0; ; a += 1000) {
  const r = await real(`${SB}/rest/v1/vacantes?select=${SELECT}&estado=eq.publicada&created_at=gte.${new Date(Date.now() - 30 * 864e5).toISOString()}&order=created_at.desc,id&limit=1000&offset=${a}`, { headers: cab });
  if (!r.ok) throw new Error("base " + r.status);
  const x = (await r.json()) as unknown[]; filas.push(...x); if (x.length < 1000) break;
}
const { fechaLimite } = await import("../src/lib/claridad.ts");
// Sin las que ya cerraron, para que la cantidad sea la misma de la página.
const jobs = unificarEmpresas(filas.map((f) => rowToVacante(f as never))).filter((v) => { const f = fechaLimite(v); return !f || f.getTime() >= Date.now(); });
const ahora = new Date(Date.now() - 4 * 3600e3), hoy = ahora.toISOString().slice(0, 10);
type Reg = { canal: string; fecha: string; slug?: string; tipo?: string };
const reg = (JSON.parse(readFileSync("carga/redes-publicadas.json", "utf8")) as Reg[]).filter((r) => /-(grupo|aliada)$/.test(r.canal) && r.slug);
const ultimo = (s: string) => reg.filter((r) => r.slug === s).map((r) => r.fecha).sort().at(-1) ?? "";
const dias = (s: string) => { const u = ultimo(s); return u ? (Date.now() - Date.parse(u)) / 864e5 : 999; };
const nuevas = (l: V[]) => l.filter((v) => Date.now() - Date.parse(v.creado) < 3 * 864e5).length;
const pesos = (n: number) => "RD$" + Math.round(n).toLocaleString("en-US");
// En la imagen no salen títulos que piden un sexo («Cajera», «Promotoras»).
const neutral = (v: V) => !/\b(cajeras?|promotoras?|secretarias?|vendedoras?|encargadas?|recepcionista femenina|señoritas?|femenin[ao]|masculino)\b(?!\s*[\/(])/i.test(v.titulo);
const TIPO = process.env.TIPO === "aliada" ? "aliada" : "grupo", SLUG = (process.env.SLUG ?? "").trim();
mkdirSync("carga/compartir", { recursive: true });
let slug = "", nombre = "", titulo = "", tipo = "", lista: V[] = [], diseno = 0, historia: unknown, tarjeta: unknown, reales: ReturnType<typeof G.realesDe> = [];

if (TIPO === "grupo") {
  const fichas = todosLosGrupos().map((g) => { const l = E.filtrarLanding(g.landing, jobs); return { g, l, n: nuevas(l) }; }).filter((f) => f.l.length >= 8);
  // «De todo»: oficio, provincia, área y oportunidad se turnan; primero el tipo que lleva más tiempo sin salir.
  const tipos = ["oficio", "provincia", "area", "oportunidad"].sort((a, b) => { const u = (t: string) => reg.filter((r) => r.tipo === t).map((r) => r.fecha).sort().at(-1) ?? ""; return u(a).localeCompare(u(b)); });
  const libres = fichas.filter((f) => dias(f.g.landing.slug) >= 10 && f.n > 0);
  const f = SLUG ? fichas.find((x) => x.g.landing.slug === SLUG) : tipos.map((t) => libres.filter((x) => x.g.tipo === t).sort((a, b) => b.n - a.n)[0]).find(Boolean) ?? fichas.sort((a, b) => dias(b.g.landing.slug) - dias(a.g.landing.slug))[0];
  if (!f) throw new Error("sin grupo para compartir");
  lista = f.l; slug = f.g.landing.slug; nombre = f.g.nombre; titulo = f.g.titulo; tipo = f.g.tipo;
  reales = G.realesDe(f.g.landing, lista.filter(neutral));
  const d = G.datosGrupo(f.g.landing, lista.length, reales);
  // En provincias el sello; en lo demás se turnan dibujo, vacantes reales, número y colores.
  diseno = tipo === "provincia" ? 1 : ((reg.filter((r) => r.canal === "facebook-grupo").length) % 4) + 1;
  const ganchos = tipo === "provincia" ? ["¿Buscas empleo cerca de casa?", "Tu próximo empleo puede estar cerca"] : tipo === "oficio" ? ["Si esto es lo tuyo, mira", "Te están buscando"] : ["¿Y si una es para ti?", "Mira quién está contratando"];
  historia = historiaGrupo(d, ganchos[Math.floor(Date.now() / 864e5) % 2]!); tarjeta = G.nodoGrupo(d, diseno as never);
} else {
  const r = await real(`${SB}/rest/v1/rpc/empresas_aliadas_slugs`, { method: "POST", headers: { ...cab, "content-type": "application/json" }, body: "{}" });
  if (!r.ok) throw new Error("aliadas " + r.status);
  const cuentas = new Set(((await r.json()) as unknown[]).map((x) => (typeof x === "string" ? x : String(Object.values(x as object)[0] ?? ""))));
  const FUERA = /^(neuro-stem-talent|verox|sisalril|recludr|enlace)/; // NST tiene su propio espacio; las otras, por regla de Kim
  // Aliada = cuenta verificada o publicó directo. Sin las que marcaron que no quieren salir en redes.
  const noRedes = new Set(filas.filter((f) => ((f as { etiquetas?: string[] }).etiquetas ?? []).includes("m:redes:no")).map((f) => (f as { id: string }).id));
  const m = new Map<string, V[]>();
  for (const v of jobs) { const e = v.recluta ?? v.empresa; if (!e || v.reclutador || noRedes.has(v.id) || E.esEmpresaGenerica(e) || /confidencial|no indicada/i.test(e)) continue; const s = E.slug(e); m.set(s, [...(m.get(s) ?? []), v]); }
  const c = [...m].filter(([s, l]) => !FUERA.test(s) && (cuentas.has(s) || l.some((v) => v.fuente === "Publicada por la empresa")));
  const f = SLUG ? c.find(([s]) => s === SLUG) : c.sort((a, b) => ultimo(a[0]).localeCompare(ultimo(b[0])) || Number(cuentas.has(b[0])) - Number(cuentas.has(a[0])) || b[1].length - a[1].length)[0];
  if (!f) throw new Error("sin aliada con vacantes");
  [slug, lista] = f; nombre = (lista[0]!.recluta ?? lista[0]!.empresa).trim(); titulo = `Vacantes en ${nombre}`; tipo = "aliada";
  reales = G.realesDe(null, lista.filter(neutral).map((v, i) => ({ ...v, empresa: `${v.empresa} ${i}` }))).map((v) => ({ ...v, empresa: nombre }));
  const logo = existsSync(`public/logos/${slug}.webp`) ? await logoListo(`http://local/logos/${slug}.webp`, "http://local") : null, d = { nombre, slug, total: lista.length, logo };
  historia = historiaEmpresa(d, reales); tarjeta = tarjetaEmpresa(d);
}

const base = `carga/compartir/${hoy}-${slug}`;
writeFileSync(`${base}-historia.png`, await render(historia as never, 1080, 1920, "http://local"));
writeFileSync(`${base}-tarjeta.png`, await render(tarjeta as never, 1200, 630, "http://local"));
const cuenta = (k: (v: V) => string) => [...lista.reduce((m, v) => m.set(k(v), (m.get(k(v)) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([x, n]) => `${x} (${n})`);
const conSalario = lista.filter((v) => v.salarioMin > 0), raw = "https://raw.githubusercontent.com/kimbcont24-jpg/enlacelaboral/main/";
const enlace = (c: string) => `https://enlacelaboralrd.com/empleos/${slug}?c=${c}${TIPO === "grupo" && diseno > 1 ? diseno : ""}`;
writeFileSync("carga/compartir/pieza.json", JSON.stringify({
  generada: new Date().toISOString(), corrida: process.env.CORRIDA ?? "", clase: TIPO, tipo, slug, nombre, titulo, total: lista.length, nuevas_3_dias: nuevas(lista), con_salario: conSalario.length,
  salario_mas_alto: conSalario.length ? pesos(Math.max(...conSalario.map((v) => v.salarioMin))) : "", provincias: cuenta((v) => v.provincia), empresas: TIPO === "grupo" ? cuenta((v) => v.empresa).filter((x) => !/no indicada|confidencial/i.test(x)) : [],
  ejemplos: lista.filter(neutral).slice(0, 8).map((v) => ({ titulo: v.titulo, provincia: v.provincia, salario: v.salarioMin > 0 ? pesos(v.salarioMin) : "" })), en_la_imagen: reales,
  enlace_facebook: enlace("fb"), enlace_linkedin: enlace("li"), historia: `${raw}${base}-historia.jpg`, tarjeta: `${raw}${base}-tarjeta.jpg`,
}, null, 1) + "\n");
for (const n of readdirSync("carga/compartir")) { const f = n.match(/^(\d{4}-\d\d-\d\d)-/)?.[1]; if (f && Date.now() - Date.parse(f) > 5 * 864e5) unlinkSync(`carga/compartir/${n}`); }
console.log(TIPO, slug, lista.length);
