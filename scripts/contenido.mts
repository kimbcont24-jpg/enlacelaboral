// Feed editorial (no vacantes): genera las láminas de una semana en JPG (15 nov 2026).
// Uso: SEMANA=2026-11-16 npx tsx scripts/contenido.mts → carga/contenido/img/<semana>/<slug>-<n>.png (el workflow las pasa a JPG)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const real = globalThis.fetch;
globalThis.fetch = (async (u: string, init?: RequestInit) => { const s = String(u); return s.startsWith("http://local/") ? new Response(readFileSync("public" + s.slice(12))) : real(u as never, init); }) as typeof fetch;
const { imagenLamina, completarEncuesta } = await import("../src/lib/feed.ts");
// Encuestas: la pregunta y sus resultados se leen de la base pública (clave publishable de .env).
const env = Object.fromEntries(readFileSync(".env", "utf8").split("\n").map((x) => x.match(/^(\w+)="?([^"]*)"?$/)).filter(Boolean).map((m) => [m![1], m![2]]));
async function datosEncuesta(slug: string) {
  const r = await real(`${env.VITE_SUPABASE_URL}/rest/v1/rpc/encuesta_para_redes`, { method: "POST", headers: { apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY!, Authorization: `Bearer ${env.VITE_SUPABASE_PUBLISHABLE_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_slug: slug }) });
  if (!r.ok) throw new Error(`encuesta ${slug}: ${r.status}`);
  return r.json();
}
// «Foto con gancho»: busca fotos de uso comercial libre (CC0 / dominio público) en Openverse y las mete como data URL.
const creditos: { slug: string; buscar?: string; url: string; fuente?: string; licencia?: string }[] = [];
async function aDataUrl(url: string): Promise<string | null> {
  const r = await real(url, { headers: { "User-Agent": "EnlaceLaboralRD/1.0 (contenido)" } }).catch(() => null);
  if (!r || !r.ok) return null;
  const tipo = r.headers.get("content-type") ?? "image/jpeg";
  if (!tipo.startsWith("image/") || tipo.includes("svg")) return null;
  const b = Buffer.from(await r.arrayBuffer());
  if (b.length > 15_000_000) return null;
  return `data:${tipo};base64,${b.toString("base64")}`;
}
async function resolverFoto(lam: any, slug: string) {
  if (lam.foto && !String(lam.foto).startsWith("data:")) {
    const d = await aDataUrl(lam.foto);
    creditos.push({ slug, url: lam.foto });
    return { ...lam, foto: d ?? undefined };
  }
  if (!lam.buscar) return lam;
  // 1) Pexels (fotos de personas reales, uso comercial libre sin atribución) si hay clave PEXELS_API_KEY.
  const pk = process.env.PEXELS_API_KEY;
  if (pk) {
    const params = new URLSearchParams({ query: lam.buscar, orientation: "portrait", per_page: "15", locale: "es-ES" });
    const r = await real(`https://api.pexels.com/v1/search?${params}`, { headers: { Authorization: pk } }).catch(() => null);
    const fotos: any[] = r && r.ok ? ((await r.json()).photos ?? []) : [];
    console.log("pexels", lam.buscar, r?.status, fotos.length, "resultados");
    for (let k = lam.n ?? 0; k < fotos.length; k++) {
      const url = fotos[k].src?.large2x ?? fotos[k].src?.original;
      const d = url ? await aDataUrl(url) : null;
      if (d) { creditos.push({ slug, buscar: lam.buscar, url, fuente: fotos[k].url, licencia: "Pexels (uso libre)" }); return { ...lam, foto: d }; }
    }
  }
  // 2) Openverse, solo fotografías CC0 / dominio público.
  // Se prueba la búsqueda completa y, si no hay nada, con menos palabras (Openverse tiene menos fotos CC0).
  const palabras = String(lam.buscar).split(/\s+/);
  let res: any[] = [];
  for (const q of [palabras.join(" "), palabras.slice(0, 3).join(" "), palabras.slice(0, 2).join(" ")]) {
    const params = new URLSearchParams({ q, license: "cc0,pdm", page_size: "20", category: "photograph", extension: "jpg" });
    const r = await real(`https://api.openverse.org/v1/images/?${params}`, { headers: { "User-Agent": "EnlaceLaboralRD/1.0 (contenido)" } }).catch(() => null);
    if (!r || !r.ok) { console.warn("openverse", r?.status, r ? (await r.text()).slice(0, 200) : "sin respuesta"); continue; }
    res = (await r.json()).results ?? [];
    console.log("openverse", q, res.length, "resultados");
    if (res.length) break;
  }
  // Fotos verticales o cuadradas primero (la pieza es 4:5) y de buen tamaño.
  const buenas = res.filter((x) => (x.width ?? 0) >= 900 && (x.height ?? 0) >= 900).sort((a, b) => (b.height / b.width) - (a.height / a.width));
  const lista = [...buenas, ...res.filter((x) => !buenas.includes(x))];
  for (let k = lam.n ?? 0; k < lista.length; k++) {
    const d = await aDataUrl(lista[k].url);
    if (d) { creditos.push({ slug, buscar: lam.buscar, url: lista[k].url, fuente: lista[k].foreign_landing_url, licencia: lista[k].license }); return { ...lam, foto: d }; }
  }
  console.warn("sin foto para", slug, lam.buscar);
  return lam;
}
const semana = String(process.env.SEMANA ?? "");
const plan = JSON.parse(readFileSync(`carga/contenido/${semana}.json`, "utf8"));
const dir = `carga/contenido/img/${semana}`;
mkdirSync(dir, { recursive: true });
for (const post of plan.posts) {
  const n = post.laminas.length;
  for (let i = 0; i < n; i++) {
    let lam = post.laminas[i];
    if (lam.tipo === "encuesta" && lam.slug && !lam.pregunta) lam = completarEncuesta(lam, await datosEncuesta(lam.slug));
    if (lam.tipo === "foto") lam = await resolverFoto(lam, `${post.slug}-${i + 1}`);
    let png: Buffer | Uint8Array | undefined;
    // Si una foto no se puede dibujar (formato raro), se prueba con la siguiente; al final, sin foto.
    for (let intento = 0; !png; intento++) {
      try {
        png = await imagenLamina(lam, post.paleta, n > 1 ? `${i + 1}/${n}` : null, "http://local");
      } catch (e) {
        if (lam.tipo !== "foto" || !lam.foto) throw e;
        console.warn("foto no se pudo dibujar, pruebo otra", post.slug, intento, String(e).slice(0, 120));
        creditos.pop();
        const base = post.laminas[i];
        lam = intento < 4 ? await resolverFoto({ ...base, n: (base.n ?? 0) + intento + 1 }, `${post.slug}-${i + 1}`) : { ...base, foto: undefined, buscar: undefined };
      }
    }
    writeFileSync(`${dir}/${post.slug}-${i + 1}.png`, png);
  }
  console.log("ok", post.dia, post.slug, n);
}
// Registro de fotos usadas (fuente y licencia), por si alguna vez hay que demostrar que eran libres.
writeFileSync(`${dir}/fotos.json`, JSON.stringify(creditos, null, 2));
