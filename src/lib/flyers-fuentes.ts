/**
 * Letras de los flyers. Vienen con el sitio (no de Google): el PNG sale igual en cualquier teléfono.
 * Solo el juego «latin», que trae tildes, ñ, ¿ y ¡. En el PNG se incrustan solo las que usa cada plantilla.
 */
import archivo from "@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2?url";
import anton from "@fontsource/anton/files/anton-latin-400-normal.woff2?url";
import brocha from "@fontsource/caveat-brush/files/caveat-brush-latin-400-normal.woff2?url";
import serif from "@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2?url";
import serifIt from "@fontsource/dm-serif-display/files/dm-serif-display-latin-400-italic.woff2?url";
import shrik from "@fontsource/shrikhand/files/shrikhand-latin-400-normal.woff2?url";
import neon from "@fontsource/tilt-neon/files/tilt-neon-latin-400-normal.woff2?url";

type Cara = { f: string; url: string; peso: string; ancho?: string; estilo?: string };
const CARAS: Cara[] = [
  { f: "FL Archivo", url: archivo, peso: "100 900", ancho: "62% 125%" },
  { f: "FL Anton", url: anton, peso: "400" },
  { f: "FL Brocha", url: brocha, peso: "400" },
  { f: "FL Serif", url: serif, peso: "400" },
  { f: "FL Serif", url: serifIt, peso: "400", estilo: "italic" },
  { f: "FL Letrero", url: shrik, peso: "400" },
  { f: "FL Neon", url: neon, peso: "400" },
];
const regla = (c: Cara, src: string) =>
  `@font-face{font-family:"${c.f}";font-style:${c.estilo ?? "normal"};font-weight:${c.peso};${c.ancho ? `font-stretch:${c.ancho};` : ""}font-display:block;src:url(${src}) format("woff2");}`;

let cargando: Promise<void> | null = null;
/** Pone las letras en la página y espera a que estén listas para medir y dibujar. */
export function cargarFuentes(): Promise<void> {
  cargando ??= (async () => {
    if (!document.getElementById("fl-fuentes")) {
      const s = document.createElement("style");
      s.id = "fl-fuentes";
      s.textContent = CARAS.map((c) => regla(c, c.url)).join("\n");
      document.head.appendChild(s);
    }
    await Promise.all(CARAS.map((c) => document.fonts.load(`${c.estilo ?? "normal"} ${c.peso.split(" ").pop()} 40px "${c.f}"`).catch(() => [])));
  })();
  return cargando;
}

const datos = new Map<string, Promise<string>>();
const incrustar = (c: Cara) => {
  let p = datos.get(c.url);
  if (!p) {
    p = (async () => {
      const blob = await (await fetch(c.url)).blob();
      const d = await new Promise<string>((ok, mal) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = mal; fr.readAsDataURL(blob); });
      return regla(c, d);
    })();
    p.catch(() => datos.delete(c.url));
    datos.set(c.url, p);
  }
  return p;
};
/** CSS con las letras dentro (data URL), solo las que de verdad se usan en ese flyer. */
export async function cssFuentesDe(nodo: HTMLElement): Promise<string> {
  const usa = new Set<string>();
  for (const el of [nodo, ...nodo.querySelectorAll<HTMLElement>("*")]) usa.add(getComputedStyle(el).fontFamily.split(",")[0].replace(/["']/g, "").trim());
  return (await Promise.all(CARAS.filter((c) => usa.has(c.f)).map(incrustar))).join("\n");
}
