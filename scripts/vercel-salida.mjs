// Ajusta la salida para Vercel después de compilar.
//
// Problema: Nitro le pone «guárdalo un año (immutable)» a TODO lo que empiece por /assets/,
// incluso a los archivos que no existen (404). Si alguien entraba justo durante una publicación,
// su navegador guardaba el 404 un año y la página quedaba rota («Cargando vacantes…» sin fin).
//
// Arreglo: esa cabecera se aplica solo cuando el archivo existe de verdad (fase «hit» de Vercel).
// Los que no existen pasan al servidor, que responde 404 sin guardar (src/server.ts).
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const ruta = ".vercel/output/config.json";
if (!existsSync(ruta)) {
  console.log("vercel-salida: no hay salida de Vercel (compilación local), nada que ajustar");
  process.exit(0);
}

const config = JSON.parse(readFileSync(ruta, "utf8"));
const rutas = Array.isArray(config.routes) ? config.routes : [];
const esCacheAssets = (r) => r && typeof r.src === "string" && r.src.startsWith("/assets/") && r.headers && /immutable/.test(r.headers["cache-control"] ?? "") && !r.dest && !r.handle;

const cabecera = rutas.find(esCacheAssets)?.headers ?? { "cache-control": "public, max-age=31536000, immutable" };
const sinCabecera = rutas.filter((r) => !esCacheAssets(r));

if (sinCabecera.some((r) => r.handle === "hit")) {
  console.log("vercel-salida: ya tenía fase hit, no se toca");
  process.exit(0);
}

config.routes = [...sinCabecera, { handle: "hit" }, { src: "^/assets/(.*)$", headers: cabecera, continue: true }];
writeFileSync(ruta, JSON.stringify(config, null, 2));
console.log("vercel-salida: caché de un año solo para archivos de /assets que existen");
