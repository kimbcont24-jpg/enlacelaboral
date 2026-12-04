/**
 * Letras de los flyers del canal. Vienen con el sitio (no de Google), así el PNG sale igual en cualquier
 * teléfono y no depende de servicios de afuera. Solo el juego «latin» (trae tildes, ñ, ¿ y ¡).
 */
import antonUrl from "@fontsource/anton/files/anton-latin-400-normal.woff2?url";
import bri600Url from "@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-600-normal.woff2?url";
import bri800Url from "@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2?url";
import fig500Url from "@fontsource/figtree/files/figtree-latin-500-normal.woff2?url";
import fig700Url from "@fontsource/figtree/files/figtree-latin-700-normal.woff2?url";
import fig800Url from "@fontsource/figtree/files/figtree-latin-800-normal.woff2?url";
import serifItUrl from "@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2?url";
import serifUrl from "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2?url";

const CARAS: { familia: string; peso: number; estilo: "normal" | "italic"; url: string }[] = [
  { familia: "FC Anton", peso: 400, estilo: "normal", url: antonUrl },
  { familia: "FC Bricolage", peso: 600, estilo: "normal", url: bri600Url },
  { familia: "FC Bricolage", peso: 800, estilo: "normal", url: bri800Url },
  { familia: "FC Figtree", peso: 500, estilo: "normal", url: fig500Url },
  { familia: "FC Figtree", peso: 700, estilo: "normal", url: fig700Url },
  { familia: "FC Figtree", peso: 800, estilo: "normal", url: fig800Url },
  { familia: "FC Serif", peso: 400, estilo: "normal", url: serifUrl },
  { familia: "FC Serif", peso: 400, estilo: "italic", url: serifItUrl },
];

const cara = (c: (typeof CARAS)[number], src: string) =>
  `@font-face{font-family:"${c.familia}";font-style:${c.estilo};font-weight:${c.peso};font-display:block;src:url(${src}) format("woff2");}`;

let cargando: Promise<void> | null = null;
/** Pone las letras en la página y espera a que estén listas para dibujar. */
export function cargarFuentesCanal(): Promise<void> {
  if (cargando) return cargando;
  cargando = (async () => {
    if (!document.getElementById("fc-fuentes")) {
      const s = document.createElement("style");
      s.id = "fc-fuentes";
      s.textContent = CARAS.map((c) => cara(c, c.url)).join("\n");
      document.head.appendChild(s);
    }
    await Promise.all(CARAS.map((c) => document.fonts.load(`${c.estilo} ${c.peso} 40px "${c.familia}"`).catch(() => [])));
  })();
  return cargando;
}

let incrustado: Promise<string> | null = null;
/** El mismo CSS, con las letras dentro (data URL), para que html-to-image las ponga en el PNG. */
export function cssFuentesCanal(): Promise<string> {
  if (incrustado) return incrustado;
  incrustado = Promise.all(CARAS.map(async (c) => {
    const blob = await (await fetch(c.url)).blob();
    const datos = await new Promise<string>((ok, mal) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = mal; fr.readAsDataURL(blob); });
    return cara(c, datos);
  })).then((l) => l.join("\n"));
  incrustado.catch(() => { incrustado = null; });
  return incrustado;
}
