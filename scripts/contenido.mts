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
const semana = String(process.env.SEMANA ?? "");
const plan = JSON.parse(readFileSync(`carga/contenido/${semana}.json`, "utf8"));
const dir = `carga/contenido/img/${semana}`;
mkdirSync(dir, { recursive: true });
for (const post of plan.posts) {
  const n = post.laminas.length;
  for (let i = 0; i < n; i++) {
    let lam = post.laminas[i];
    if (lam.tipo === "encuesta" && lam.slug && !lam.pregunta) lam = completarEncuesta(lam, await datosEncuesta(lam.slug));
    const png = await imagenLamina(lam, post.paleta, n > 1 ? `${i + 1}/${n}` : null, "http://local");
    writeFileSync(`${dir}/${post.slug}-${i + 1}.png`, png);
  }
  console.log("ok", post.dia, post.slug, n);
}
