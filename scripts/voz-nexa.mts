/**
 * Graba las frases de Nexa con la voz dominicana Ramona (Microsoft Azure). Lo corre .github/workflows/voz-nexa.yml.
 * Solo graba lo que falta. La llave viene del secreto AZURE_SPEECH_KEY: nunca se escribe ni se imprime.
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { POR_ROL } from "@/lib/entrevista";
import { TEMAS } from "@/lib/entrevista-escucha";
import { frasesDeNexa } from "@/lib/entrevista-guion";
import { claveVoz } from "@/lib/nexa-voz";

const llave = process.env["AZURE_SPEECH_KEY"]?.trim(), region = (process.env["AZURE_SPEECH_REGION"] || "eastus").trim().toLowerCase().replace(/\s/g, ""), tope = Number(process.env["CUANTAS"] || 0);
const base = process.env["VOZ_URL"] || `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, pausa = Number(process.env["PAUSA_MS"] || 3300); // el plan gratis admite 20 por minuto
const DIR = "public/voz/nexa", LISTA = "src/lib/nexa-voz.json";
if (!llave) { console.error("Falta el secreto AZURE_SPEECH_KEY en GitHub."); process.exit(1); }
const frases = frasesDeNexa([...Object.values(POR_ROL).flat().map((x) => x.p), ...TEMAS.map((x) => x.p)]);
const claves = new Map(frases.map((f) => [claveVoz(f), f]));
if (claves.size !== frases.length) { console.error("Dos frases comparten nombre de audio."); process.exit(1); }
const ingles = (t: string) => /^(This position|Now in English)/.test(t);
const xml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
mkdirSync(DIR, { recursive: true });
for (const f of readdirSync(DIR)) if (!claves.has(f.replace(/\.mp3$/, ""))) rmSync(`${DIR}/${f}`); // frases que ya no están en el guion

async function grabar(t: string): Promise<Buffer> {
  const [lang, voz] = ingles(t) ? ["en-US", "en-US-JennyNeural"] : ["es-DO", "es-DO-RamonaNeural"];
  for (let n = 1; ; n++) {
    const r = await fetch(base, { method: "POST", headers: { "Ocp-Apim-Subscription-Key": llave!, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "enlace-laboral" }, body: `<speak version='1.0' xml:lang='${lang}'><voice name='${voz}'>${xml(t)}</voice></speak>` });
    if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 500) return b; }
    if (r.status === 401 || r.status === 403) throw new Error(`Azure no aceptó la llave en la región «${region}». Revisa que la llave y la región sean del mismo recurso.`);
    if (n >= 5) throw new Error(`Azure respondió ${r.status}`);
    await espera(pausa * 4 * n);
  }
}
let nuevas = 0, fallo = "";
for (const [k, t] of claves) {
  if (existsSync(`${DIR}/${k}.mp3`)) continue;
  if (tope && nuevas >= tope) break;
  try { writeFileSync(`${DIR}/${k}.mp3`, await grabar(t)); nuevas++; } catch (e) { fallo = (e as Error).message; break; } // lo ya grabado se conserva
  if (nuevas % 25 === 0) console.log(`${nuevas} grabadas`);
  await espera(pausa);
}
const l = [...claves.keys()].filter((k) => existsSync(`${DIR}/${k}.mp3`)).sort();
writeFileSync(LISTA, `${JSON.stringify(l)}\n`);
console.log(`Nuevas: ${nuevas}. Grabadas en total: ${l.length} de ${claves.size}.`);
if (fallo) { console.error(fallo); if (!nuevas) process.exit(1); }
