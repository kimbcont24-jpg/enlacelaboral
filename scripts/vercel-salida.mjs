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

// Fotos, videos, flyers, OCR e íconos: antes el navegador los volvía a preguntar en cada visita
// (max-age=0). Ahora los guarda 7 días (íconos 1 día) y, pasado ese tiempo, sigue mostrando su copia
// mientras revisa en segundo plano si cambió. Solo aplica a archivos que existen (fase «hit»).
const medios = { "cache-control": "public, max-age=604800, stale-while-revalidate=2592000" };
const iconos = { "cache-control": "public, max-age=86400, stale-while-revalidate=604800" };

// Aula de los talleres (public/aula): página aparte, sin enlace en el menú y fuera de Google.
// connect-src 'self' es la promesa de privacidad hecha regla: lo que la persona escribe o graba no puede salir a otro sitio.
const aula = {
  "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin", "permissions-policy": "camera=(), microphone=(self), geolocation=(), payment=()",
  "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};

// La dirección /aula se resuelve justo antes de buscar archivos. Tiene que ir DESPUÉS de la regla de Nitro que renueva
// la galleta __vdpl (protección de Vercel que fija a cada visitante en una publicación). Si va antes, quien ya visitó
// el sitio pide los archivos del aula a una publicación vieja y la ve atrasada o en blanco.
const antesDeArchivos = sinCabecera.findIndex((r) => r.handle === "filesystem");
const conAula = sinCabecera.toSpliced(Math.max(antesDeArchivos, 0), 0, { src: "^/aula/?$", dest: "/aula/index.html" });

config.routes = [
  { src: "^/aula(/.*)?$", headers: aula, continue: true },
  // Sin copia en el navegador: con un «304, no cambió» no llega la galleta y el que repite sigue en la versión de ayer.
  { src: "^/aula/?(index\\.html)?$", headers: { "cache-control": "no-store" }, continue: true },
  ...conAula,
  { handle: "hit" },
  { src: "^/assets/(.*)$", headers: cabecera, continue: true },
  { src: "^/(video|img|flyers|ocr|email)/(.*)$", headers: medios, continue: true },
  { src: "^/og/resvg\\.wasm$", headers: medios, continue: true },
  { src: "^/(favicon\\.(svg|ico)|favicon-\\d+\\.png|icon-\\d+\\.png|apple-touch-icon\\.png|enlace-laboral-logo\\.png|site\\.webmanifest)$", headers: iconos, continue: true },
];
writeFileSync(ruta, JSON.stringify(config, null, 2));
console.log("vercel-salida: caché de un año para /assets y de 7 días para fotos, videos y flyers que existen");
