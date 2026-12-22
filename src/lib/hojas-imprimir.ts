import type { Guia } from "@/lib/entrevista-guias";
import { ESCALA, NO_PREGUNTES, nota1 } from "@/lib/entrevista-guias";

/**
 * Hojas tamaño carta que salen del panel de empresas: la terna para gerencia y la guía de entrevista en papel.
 * Se abren en otra pestaña, ya listas, con un botón para imprimirlas o guardarlas en PDF. Nada se guarda en ningún servidor.
 */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const hoy = () => new Date().toLocaleDateString("es-DO", { day: "numeric", month: "long", year: "numeric" });

const CSS = `
@page{size:letter;margin:.5in .6in .45in}
*{box-sizing:border-box;margin:0;padding:0}
body{font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#14213a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
header{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;border-bottom:3px solid #0a2f5c;padding-bottom:14px}
header img{max-height:46px;max-width:170px;object-fit:contain;display:block;margin-bottom:8px}
h1{font-size:25px;line-height:1.15;letter-spacing:-.01em;color:#0a2f5c}
h2{font-size:15px;margin:20px 0 8px;color:#0a2f5c}
.gris{color:#5a6b84}.der{text-align:right;white-space:nowrap}
table{width:100%;border-collapse:collapse;table-layout:fixed}
th,td{vertical-align:top;text-align:left;padding:8px 10px;border-bottom:1px solid #dbe2ec;overflow-wrap:anywhere}
th:first-child{width:1.55in;font-weight:600;color:#5a6b84}
thead th{border-bottom:2px solid #0a2f5c;font-size:16px;color:#14213a!important;font-weight:800}
tr{break-inside:avoid}
.grupo{border:0;padding:16px 0 4px}
.si{color:#0f7a43;font-weight:700}.no{color:#8a95a6}
.num{font-size:21px;font-weight:800;color:#4c1d95}
.barra{display:flex;gap:3px;margin-top:3px}.barra i{height:7px;flex:1;border-radius:9px;background:#e3e8f0}.barra i.on{background:#7c3aed}
.eleg{background:#eef4ff}
.reco{margin-top:20px;border:2px solid #1d6ff2;border-radius:14px;padding:14px 18px;break-inside:avoid}
.reco b{font-size:17px;color:#0a2f5c}
.firma{display:flex;gap:40px;margin-top:44px;break-inside:avoid}.firma div{flex:1;border-top:1px solid #14213a;padding-top:6px;font-size:13px}
footer{margin-top:24px;padding-top:10px;border-top:1px solid #dbe2ec;font-size:12px;color:#5a6b84}
.preg{break-inside:avoid;padding:12px 0;border-bottom:1px solid #dbe2ec}
.preg p{margin-top:3px}.preg .q{font-size:16px;font-weight:700;margin-top:0}
.dos{display:flex;gap:4px 24px;flex-wrap:wrap}.dos p{flex:1 1 2.6in}
.linea{height:27px;border-bottom:1px dotted #9aa8bd}
.pts{display:flex;gap:16px;margin-top:9px;font-size:13px}.pts span{display:flex;align-items:center;gap:6px}.pts i{width:16px;height:16px;border:1.5px solid #14213a;border-radius:4px}
.barra-pantalla{display:none}
@media screen{
body{background:#e6ebf3;padding:76px 16px 40px}
main{width:8.5in;max-width:100%;min-height:11in;margin:0 auto;background:#fff;padding:.55in .6in;box-shadow:0 14px 50px rgba(7,26,51,.18)}
.barra-pantalla{display:flex;position:fixed;inset:0 0 auto;height:60px;align-items:center;justify-content:space-between;gap:16px;padding:0 20px;background:#0a2f5c;color:#fff;font-weight:700}
.barra-pantalla button{font:inherit;min-height:44px;padding:0 20px;border:0;border-radius:12px;background:#1d6ff2;color:#fff;cursor:pointer}
}
@media print{body{font-size:12px;line-height:1.28}header{padding-bottom:7px}header img{max-height:34px;margin-bottom:5px}h1{font-size:21px}th,td{padding:3px 8px}.grupo{padding:7px 0 1px}thead th{font-size:14px}.num{font-size:16px}.barra{margin-top:4px}.barra i{height:6px}.reco{margin-top:10px;padding:8px 14px}.reco b{font-size:15px}.firma{margin-top:32px}h2{margin:12px 0 0;break-after:avoid}.preg{padding:8px 0}.preg .q{font-size:14px}.linea{height:23px}.pts{margin-top:7px;font-size:12px}.pts i{width:14px;height:14px}footer{margin-top:9px;padding-top:5px;font-size:10px}}
@media screen and (max-width:700px){main{padding:24px 18px;overflow-x:auto}}
`;

function abrir(titulo: string, cuerpo: string): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title><style>${CSS}</style></head><body>
<div class="barra-pantalla"><span>${esc(titulo)}</span><button type="button" onclick="window.print()">Imprimir o guardar en PDF</button></div><main>${cuerpo}</main></body></html>`);
  w.document.close();
  return true;
}

const cabeza = (titulo: string, empresa: string, logo: string | undefined, debajo: string) => `<header><div>${logo ? `<img src="${esc(logo)}" alt="">` : ""}<h1>${esc(titulo)}</h1><p class="gris">${debajo}</p></div><p class="gris der">${esc(empresa)}<br>${hoy()}</p></header>`;
const barra = (n: number) => `<span class="barra">${[1, 2, 3, 4, 5].map((x) => `<i${x <= n ? ' class="on"' : ""}></i>`).join("")}</span>`;

/* ───────── Terna ───────── */

/** Un dato por persona. `null` = todavía no se sabe. */
export type CeldaTerna = { si?: boolean | null; texto?: string; nota?: number | null };
export type FilaTerna = { t: string; celdas: CeldaTerna[] };
export type Terna = { puesto: string; empresa: string; logo?: string; detalle: string; personas: string[]; grupos: { t: string; filas: FilaTerna[] }[]; elegida: number | null; razon: string; quien: string };

const celda = (c: CeldaTerna) => {
  if (c.nota !== undefined) return c.nota ? `<span class="num">${nota1(c.nota)}</span> <span class="gris">de 5</span>` : '<span class="no">Sin entrevistar</span>';
  if (c.si !== undefined) return c.si === null ? '<span class="no">No se sabe</span>' : c.si ? `<span class="si">✓ ${esc(c.texto ?? "Sí")}</span>` : `<span class="no">${esc(c.texto ?? "No lo menciona")}</span>`;
  return c.texto ? esc(c.texto).replace(/\n/g, "<br>") : '<span class="no">Sin datos</span>';
};
const esBarra = (c: CeldaTerna) => typeof c.texto === "string" && /^[0-5]$/.test(c.texto) && c.si === undefined;

/** La hoja que se le lleva a quien decide: los finalistas lado a lado y a quién se recomienda. Sin teléfonos ni correos. */
export function imprimirTerna(t: Terna): boolean {
  const fila = (f: FilaTerna) => `<tr><th scope="row">${esc(f.t)}</th>${f.celdas.map((c, i) => `<td${i === t.elegida ? ' class="eleg"' : ""}>${esBarra(c) ? (Number(c.texto) ? barra(Number(c.texto)) : '<span class="no">Sin datos</span>') : celda(c)}</td>`).join("")}</tr>`;
  const cuerpo = `${cabeza(`Finalistas para ${t.puesto}`, t.empresa, t.logo, esc(t.detalle))}
<table style="margin-top:14px"><thead><tr><th></th>${t.personas.map((n, i) => `<th scope="col"${i === t.elegida ? ' class="eleg"' : ""}>${esc(n)}</th>`).join("")}</tr></thead>
${t.grupos.filter((g) => g.filas.length).map((g) => `<tbody><tr><td colspan="${t.personas.length + 1}" class="grupo"><strong style="color:#0a2f5c;font-size:15px">${esc(g.t)}</strong></td></tr>${g.filas.map(fila).join("")}</tbody>`).join("")}</table>
${t.elegida !== null && t.personas[t.elegida] ? `<div class="reco"><b>Recomendamos a ${esc(t.personas[t.elegida]!)}</b>${t.razon ? `<p style="margin-top:4px">${esc(t.razon).replace(/\n/g, "<br>")}</p>` : ""}</div>` : ""}
<div class="firma"><div>Preparado por${t.quien ? `: ${esc(t.quien)}` : ""}</div><div>Decisión y firma de gerencia</div></div>
<footer>Las personas compartieron estos datos solo para este proceso de selección (Ley 172-13). No incluye sus teléfonos ni correos. Preparado con Enlace Laboral.</footer>`;
  return abrir(`Finalistas para ${t.puesto}`, cuerpo);
}

/* ───────── Guía de entrevista ───────── */

export function imprimirGuia(guia: Guia, nombre: string, puesto: string, empresa: string): boolean {
  const linea = `<div class="linea"${guia.preguntas.length > 5 ? ' style="height:19px"' : ""}></div>`; // con seis preguntas, renglones más juntos: así cabe en una hoja
  const cuerpo = `${cabeza(`Entrevista: ${nombre}`, empresa, undefined, esc(puesto))}
${guia.preguntas.map((x, i) => `<div class="preg"><p class="q">${i + 1}. ${esc(x.p)}</p><div class="dos"><p><strong>Buena señal:</strong> ${esc(x.bien)}</p><p class="gris"><strong>Pregunta más si:</strong> ${esc(x.ojo)}</p></div>${linea}${linea}<div class="pts"><strong>${esc(x.c)}</strong>${ESCALA.map((t, k) => `<span><i></i>${k + 1} ${esc(t.split(",")[0]!)}</span>`).join("")}</div></div>`).join("")}
<div class="preg" style="border:0"><h2 style="margin-top:0">Impresión general</h2>${linea}${linea}${guia.preguntas.length > 5 ? "" : linea}</div>
<footer><strong>Mejor no preguntes:</strong> ${esc(NO_PREGUNTES)} Preparado con Enlace Laboral.</footer>`;
  return abrir(`Guía de entrevista: ${nombre}`, cuerpo);
}
