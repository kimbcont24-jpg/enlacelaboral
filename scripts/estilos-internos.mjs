// Deja fuera de la hoja de estilos pública lo que solo usan el panel, el admin y el Centro de Talento (24 dic 2026).
//
// Antes cada visitante bajaba también los estilos de esas pantallas. Ahora esas tres páginas cargan además su hoja
// (src/estilos/interno.css). La lista se calcula sola en cada compilación siguiendo los `import`: si mañana una página
// pública usa una pieza del panel, esa pieza vuelve a la hoja pública sin que nadie tenga que acordarse.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const RAIZ = path.resolve(import.meta.dirname, "../src");
const INTERNAS = /^(admin|panel|centro-talento)(\.|$)/;

const archivos = [];
(function recorrer(d) {
  for (const f of readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) recorrer(p);
    else if (/\.tsx?$/.test(p) && !p.endsWith("routeTree.gen.ts")) archivos.push(p);
  }
})(RAIZ);

const resolver = (desde, s) => {
  const base = s.startsWith("@/") ? path.join(RAIZ, s.slice(2)) : s.startsWith(".") ? path.resolve(path.dirname(desde), s) : null;
  return base && ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((e) => base + e).find((p) => existsSync(p) && statSync(p).isFile());
};
const usa = new Map(archivos.map((f) => [f, [...readFileSync(f, "utf8").matchAll(/(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']/g)].map((m) => resolver(f, m[1])).filter(Boolean)]));
const alcanza = (inicio) => {
  const vistos = new Set(inicio), cola = [...inicio];
  while (cola.length) for (const d of usa.get(cola.pop()) ?? []) if (!vistos.has(d)) { vistos.add(d); cola.push(d); }
  return vistos;
};

const esInterna = (f) => path.dirname(f) === path.join(RAIZ, "routes") && INTERNAS.test(path.basename(f));
const internas = alcanza(archivos.filter(esInterna));
// Todo lo que no es exclusivo de esas páginas cuenta como público (también lo que nadie importa).
const publicas = alcanza(archivos.filter((f) => !internas.has(f)));
const fuera = [...internas].filter((f) => !publicas.has(f)).sort();

writeFileSync(path.join(RAIZ, "estilos/publico.css"),
  "/* Generado por scripts/estilos-internos.mjs en cada compilación. No editar a mano. */\n" +
  fuera.map((f) => `@source not "../${path.relative(RAIZ, f).split(path.sep).join("/")}";`).join("\n") + "\n");
console.log(`estilos-internos: ${fuera.length} archivos del panel y el admin fuera de la hoja pública`);
