/**
 * Lo del equipo del aula (guiones, palabras al aire y mensajes) va cifrado, porque este repositorio es público.
 * El original sin cifrar está en los documentos privados del proyecto. Nunca se sube aquí.
 *
 *   node scripts/aula-equipo.mjs cerrar  ruta/original.json  CODIGO-DEL-EQUIPO   escribe public/aula/equipo.json
 *   node scripts/aula-equipo.mjs abrir   CODIGO-DEL-EQUIPO                       lo enseña en pantalla
 *   node scripts/aula-equipo.mjs codigos CODIGO  PALABRA-1  PALABRA-2            pone las huellas en public/aula/datos.js
 */
import { readFile, writeFile } from "node:fs/promises";
const DAT = new URL("../public/aula/equipo.json", import.meta.url), DATOS = new URL("../public/aula/datos.js", import.meta.url), VUELTAS = 600000;
const plano = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const b64 = (b) => Buffer.from(b).toString("base64"), de64 = (s) => new Uint8Array(Buffer.from(s, "base64"));
const llave = async (c, sal) => crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: VUELTAS }, await crypto.subtle.importKey("raw", new TextEncoder().encode(plano(c)), "PBKDF2", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
const huella = async (s) => Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`enlace-aula:${plano(s)}`))).toString("hex");
const [, , que, a, b, c] = process.argv;
if (que === "cerrar" && a && b) {
  const t = JSON.stringify(JSON.parse(await readFile(a, "utf8"))), sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  await writeFile(DAT, JSON.stringify({ v: 1, n: VUELTAS, sal: b64(sal), iv: b64(iv), dat: b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await llave(b, sal), new TextEncoder().encode(t))) }));
  console.log("Listo, quedó cerrado en public/aula/equipo.json");
} else if (que === "abrir" && a) {
  const x = JSON.parse(await readFile(DAT, "utf8")); console.log(JSON.stringify(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: de64(x.iv) }, await llave(a, de64(x.sal)), de64(x.dat)))), null, 2));
} else if (que === "codigos" && a && b && c) {
  const h = await Promise.all([a, b, c].map(huella)); let d = await readFile(DATOS, "utf8");
  d = d.replace(/HUELLA_CODIGO = "[^"]*"/, `HUELLA_CODIGO = "${h[0]}"`).replace(/HUELLA_PALABRA = \{[^}]*\}/, `HUELLA_PALABRA = { s1: "${h[1]}", s2: "${h[2]}" }`);
  await writeFile(DATOS, d); console.log("Listo, las huellas quedaron en public/aula/datos.js");
} else { console.log("Uso: cerrar ruta/original.json CODIGO · abrir CODIGO · codigos CODIGO PALABRA-1 PALABRA-2"); process.exitCode = 1; }
