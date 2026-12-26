/**
 * Símbolos de las secciones Enlace como archivos sueltos (public/dibujos/secciones/*.svg), para PuertaSeccion.
 * Así las páginas /empleos/… no cargan las escenas completas. Si cambia un símbolo: npx tsx scripts/simbolos-secciones.mts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SimboloGH } from "../src/components/gestion-humana/Marca";
import { SimboloIndustria } from "../src/components/site/EscenaIndustria";
import { SimboloDirectivos, SimboloMandos } from "../src/components/site/EscenaLiderazgo";
import { SimboloPrimerEmpleo } from "../src/components/site/EscenaPrimerEmpleo";
import { SimboloSalud } from "../src/components/site/EscenaSalud";
import { SimboloBilingue } from "../src/components/site/MarcaBilingue";
import { SimboloTech } from "../src/components/site/MarcaTech";
import { SimboloTurismo } from "../src/components/site/MarcaTurismo";

const DIR = "public/dibujos/secciones";
const piezas = {
  turismo: createElement(SimboloTurismo), industria: createElement(SimboloIndustria), salud: createElement(SimboloSalud, { oscuro: true }), bilingue: createElement(SimboloBilingue), tech: createElement(SimboloTech),
  "gestion-humana": createElement(SimboloGH), "primer-empleo": createElement(SimboloPrimerEmpleo), "mandos-medios": createElement(SimboloMandos), directivos: createElement(SimboloDirectivos),
};
mkdirSync(DIR, { recursive: true });
for (const [id, el] of Object.entries(piezas)) {
  const svg = renderToStaticMarkup(el).replace(/^<svg(?![^>]*xmlns=)/, '<svg xmlns="http://www.w3.org/2000/svg"').replace(/ (class|aria-hidden)="[^"]*"/g, "");
  writeFileSync(`${DIR}/${id}.svg`, svg);
}
