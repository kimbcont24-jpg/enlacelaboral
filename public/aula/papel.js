/** Lo que se lleva la persona: su constancia, su postal, su guion para imprimir y el repaso de antes de entrar. */
import { BLANCO, CONTROLES, DIAS, HISTORIAS, LINEAS, PARTES, PREGUNTAR, VIVO, VOCES } from "./datos.js";
import { unaFrase } from "./arma.js";
import { ICO, LOGO } from "./dibujos.js";
import { $, E, EN_VISTA, avisa, esc, fecha, hora, juntar, miOnda, txt } from "./nucleo.js";
import { claves } from "./voz.js";

/* ---------- Dibujo en lienzo ---------- */
const TINTA = "#0a2f5c", LILA = "#d9cbff", AMARILLO = "#ffd84d";
const letras = () => Promise.all(["800 90px Bricolage", "700 40px Bricolage", "600 30px Figtree", "800 30px Figtree"].map((f) => document.fonts.load(f, "Aá"))).catch(() => {});
export const aImagen = (c) => new Promise((ok) => c.toBlob(ok, "image/png"));
const TRAZOS = [...LOGO.matchAll(/fill="([^"]+)" d="([^"]+)"/g)].map((m) => [m[1], m[2]]);
function logo(x, izq, alto, tope, claro) { const e = alto / 538; x.save(); x.translate(izq, tope); x.scale(e, e); x.translate(-170, -243); TRAZOS.forEach(([c, d]) => { x.fillStyle = claro ? (c === TINTA ? "#fff" : "#8ec1ff") : c; x.fill(new Path2D(d)); }); x.restore(); const l = izq + 684 * e + alto * 0.24; x.font = `900 ${alto * 0.62}px Figtree`; x.letterSpacing = `${-alto * 0.02}px`; x.textBaseline = "alphabetic"; x.fillStyle = claro ? "#fff" : TINTA; x.fillText("Enlace ", l, tope + alto * 0.72); const w = x.measureText("Enlace ").width; x.fillStyle = claro ? "#8ec1ff" : "#1d6ff2"; x.fillText("Laboral", l + w, tope + alto * 0.72); x.letterSpacing = "0px"; }
function parrafo(x, t, izq, tope, ancho, linea) { let l = "", y = tope; for (const w of t.split(" ")) { const n = l ? `${l} ${w}` : w; if (x.measureText(n).width > ancho && l) { x.fillText(l, izq, y); y += linea; l = w; } else l = n; } if (l) x.fillText(l, izq, y); return y + linea; }
/** Reparte un título en las líneas que hagan falta y achica la letra hasta que quepa. */
function titulo(x, t, izq, tope, ancho, max, lineas, hueco = 0.92) { let s = max, r; do { x.font = `800 ${s}px Bricolage`; x.letterSpacing = `${-s * 0.045}px`; r = []; let l = ""; for (const w of t.split(" ")) { const n = l ? `${l} ${w}` : w; if (x.measureText(n).width > ancho && l) { r.push(l); l = w; } else l = n; } r.push(l); s -= 4; } while ((r.length > lineas || r.some((q) => x.measureText(q).width > ancho)) && s > 30); s += 4; r.forEach((q, i) => x.fillText(q, izq, tope + s * 0.78 + i * s * hueco)); x.letterSpacing = "0px"; return tope + s * 0.78 + (r.length - 1) * s * hueco + s * 0.22; }
function ondas(x, izq, ancho, eje, alto, color) { const o = miOnda(), n = o.length, p = ancho / n, g = p * 0.62; x.fillStyle = color; o.forEach((b, i) => { const h = Math.max(g, (b.h || 0) * alto); x.beginPath(); x.roundRect(izq + i * p + (p - g) / 2, eje - h / 2, g, h, g / 2); x.fill(); }); }
const conVoz = () => !!E.voz.despues?.onda;

export async function constancia(c, nombre) {
  await letras(); const x = c.getContext("2d"), W = 1600, H = 1130, M = 96, a = E.pal.s1, b = E.pal.s2, s1 = VIVO.find((v) => v.id === "s1").dia, s2 = VIVO.find((v) => v.id === "s2").dia;
  x.fillStyle = LILA; x.fillRect(0, 0, W, H); logo(x, M, 78, 78, false);
  x.textAlign = "right"; x.fillStyle = TINTA; x.font = "700 32px Figtree"; x.fillText("República Dominicana, 2027", W - M, 128); x.textAlign = "left";
  x.font = "700 40px Bricolage"; x.fillText("Constancia de participación", M, 262); x.fillStyle = TINTA; const f = titulo(x, nombre || "Tu nombre", M - 6, 292, W - 2 * M, 150, 2);
  x.font = "600 35px Figtree"; const dias = a && b ? `los sábados ${fecha.corta(s1)} y ${fecha.corta(s2)} de 2027` : `el sábado ${fecha.corta(a ? s1 : s2)} de 2027`;
  parrafo(x, `Participó en el taller «Háblame de ti», ${dias}. ${a && b ? "Fueron 5 horas de práctica de entrevista, voz y manejo de los nervios." : a ? "Fueron 2 horas y media de práctica de entrevista." : "Fueron 2 horas y media de práctica de voz y manejo de los nervios."}`, M, Math.max(f + 50, 510), W - 2 * M, 49);
  x.fillStyle = AMARILLO; x.fillRect(0, 668, W, 262); ondas(x, M, W - 2 * M, 799, 214, TINTA);
  x.fillStyle = TINTA; x.font = "800 30px Figtree"; x.fillText(conVoz() ? "Esta es la forma de su voz." : "Cada barra es una palabra de su historia.", M, 990);
  const n = VOCES.filter((v) => v.nombre).map((v) => v.nombre); x.font = "600 27px Figtree"; const y = parrafo(x, n.length ? `Lo dieron ${n.length > 1 ? `${n.slice(0, -1).join(", ")} y ${n[n.length - 1]}` : n[0]}, locutores y facilitadores certificados por INFOTEP.` : "Lo dieron tres locutores, facilitadores certificados por INFOTEP.", M, 1032, W - 2 * M, 36);
  x.font = "600 23px Figtree"; x.globalAlpha = 0.8; x.fillText("Constancia emitida por Enlace Laboral. Es un taller de formación y no garantiza empleo.", M, y + 4); x.globalAlpha = 1;
}
export async function postal(c, frase) {
  await letras(); const x = c.getContext("2d"), W = 1080, H = 1350, M = 84; x.fillStyle = TINTA; x.fillRect(0, 0, W, H); x.fillStyle = "#fff"; titulo(x, frase, M - 6, 96, W - 2 * M, 200, 3, 0.9);
  ondas(x, M, W - 2 * M, 870, 400, AMARILLO); x.fillStyle = "#cfe0f7"; x.font = "600 36px Figtree"; x.fillText(conVoz() ? "Esta es la forma de mi voz." : "Mi historia, palabra por palabra.", M, 1142); logo(x, M, 74, 1212, true); x.textAlign = "right"; x.font = "600 30px Figtree"; x.fillStyle = "#cfe0f7"; x.fillText("Taller Háblame de ti", W - M, 1264); x.textAlign = "left";
}

/* ---------- Mi guion: las seis hojas ---------- */
const raya = (t, n = 1) => (t ? `<p class="dicho-r">${esc(t).replace(/\n/g, "<br>")}</p>` : `<p class="raya">${"<i></i>".repeat(n)}</p>`);
const fr = () => unaFrase(txt("f1"), txt("f2"), txt("f3"));
export function guionHTML({ blanco = false, privada = false } = {}) {
  const g = (k) => (blanco ? "" : txt(k)), no = (c, k) => (blanco ? "" : E.voz.notas?.[c]?.[k] ?? ""), plan = blanco ? [] : E.plan;
  const tabla = (cab, filas, cl = "") => `<table class="${cl}"><thead><tr>${cab.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const hoja = (n, t, c) => `<section class="hoja-p"><header><h2>${t}</h2><p>${blanco || !E.nombre ? "Nombre: ______________________" : esc(E.nombre)}</p></header>${c}<footer><span>Taller Háblame de ti</span><span>Enlace Laboral</span><span>Hoja ${n}</span></footer></section>`;
  const h = [
    ["Mi historia", tabla(["Pregunta", "Mi respuesta"], [["Algo que hice bien, aunque nadie lo felicitara", raya(g("l1"), 2)], ["¿Para quién o para qué lo hice?", raya(g("l2"), 1)], ["¿Qué cambió después?", raya(g("l3"), 2)], ["<b>Mi logro en una línea</b><br>Hice ___ para ___ y pasó ___", raya(g("logro"), 3)], ["<b>Mi frase profesional</b><br>Lo que soy, mi experiencia y lo que hago bien", raya(blanco ? "" : fr(), 2)]], "p2")],
    ["Mis 60 segundos", tabla(["Parte", "Tiempo", "Lo mío"], PARTES.map((p, i) => [`<b>${p.t}</b>`, `${p.s} segundos`, raya(g(`p${i}`), 4)]), "p3") + `<p class="linea-p"><b>Lo que más se le quedó a quien me oyó</b></p>${raya(g("eco"), 2)}`],
    ["Mi banco de historias", tabla(["Historia", ...LINEAS.map((l) => (l[0] === "Qué hiciste tú" ? "Qué hice yo" : l[0]))], HISTORIAS.map((x) => [`<b>${x.t}</b><br><small>${x.pista}</small>`, ...[0, 1, 2].map((i) => raya(g(`h.${x.id}.${i}`), 5))]), "p4")],
    ["Mi voz", tabla(["Control", "Primera grabación (1&nbsp;a&nbsp;5)", "Segunda (1&nbsp;a&nbsp;5)"], CONTROLES.map((c) => [`<b>${c.t}</b><br><small>${c.falla}</small>`, `<p class="num">${no("antes", c.id)}</p>`, `<p class="num">${no("despues", c.id)}</p>`]), "p5") + `<p class="linea-p"><b>El control que voy a practicar esta semana</b></p>${raya(blanco ? "" : CONTROLES.find((c) => c.id === E.voz.practico)?.t, 1)}<p class="linea-p"><b>Una diferencia que oí</b></p>${raya(g("v.dif"), 2)}`],
    ...(blanco || privada ? [["Cuando me digan que no", tabla(["Lo que pasó", "Lo que me dije", "Lo que puedo hacer"], [0, 1].map((f) => [0, 1, 2].map((c) => raya(g(`n.${f}.${c}`), 5))), "p6") + `<p class="linea-p"><b>Mi plan para el tropiezo</b></p>${g("n.si") || g("n.ent") ? `<p class="dicho-r">Si ${esc(g("n.si") || "___")}, entonces ${esc(g("n.ent") || "___")}.</p>` : `<p class="dicho-r">Si</p>${raya("", 1)}<p class="dicho-r">entonces</p>${raya("", 1)}`}<p class="linea-p"><b>La persona a la que puedo llamar</b></p>${raya(g("n.quien"), 1)}`]] : []),
    ["Mi plan de la semana", tabla(["Qué voy a hacer", "Día", "Hora", "Dónde", "Hecho"], [0, 1, 2, 3, 4].map((i) => { const x = plan[i] ?? {}; return [raya(x.que, 2), raya(x.que && x.dia !== "" && x.dia !== undefined ? DIAS[x.dia] : "", 1), raya(x.que && x.hora ? hora(x.hora) : "", 1), raya(x.donde, 2), `<i class="cuadro">${x.ya ? ICO.bien : ""}</i>`]; }), "p7")],
  ];
  return h.map(([t, c], i) => hoja(i + 1, t, c)).join("");
}
export function imprimir(o) { if (EN_VISTA) { avisa("En la vista previa no se puede imprimir. En enlacelaboralrd.com sí."); return; } let p = $("#imprime"); if (!p) { p = document.createElement("div"); p.id = "imprime"; document.body.append(p); } p.innerHTML = guionHTML(o); const t = document.title; document.title = o?.blanco ? "Hojas del taller Háblame de ti" : `Mi guion ${E.nombre}`.trim(); print(); document.title = t; }

/* ---------- Antes de entrar ---------- */
export function repasoHTML() {
  const f = fr(), t = juntar("p0", "p1", "p2"), hs = HISTORIAS.filter((h) => txt(`h.${h.id}.0`)), pr = [...PREGUNTAR.filter((_, i) => E.lista.preg?.[i]), txt("preg")].filter(Boolean), falta = (id, q, t = "Escribirla") => `<p class="nada">${q} <a href="#${id}">${t}</a></p>`;
  return `<ol class="repaso">
    <li><h2>Suelta el aire</h2><p>Dos veces, despacio. Pon los pies en el piso.</p></li>
    <li><h2>Quién eres</h2>${f ? `<p class="gr">${esc(f)}</p>` : falta("frase", "Todavía no tienes tu frase.")}</li>
    <li><h2>Lo que vas a contar</h2>${t ? `<p class="gr claves">${claves(t)}</p><button type="button" class="liga" data-ver>${ICO.toca}<span>Ver el texto completo</span></button>` : falta("sesenta", "Todavía no tienes tus 60 segundos.", "Escribirlos")}</li>
    <li><h2>Tus historias</h2>${hs.length ? `<ul>${hs.map((h) => `<li><b>${h.t}</b><span>${esc(txt(`h.${h.id}.0`))}</span></li>`).join("")}</ul>` : falta("historias", "Todavía no has escrito ninguna.", "Escribir una")}</li>
    <li><h2>Si te quedas en blanco</h2><p>${BLANCO[1].d.replace(/\.$/, "")}. Después vuelve por la pregunta que te hicieron.</p></li>
    <li><h2>Lo que vas a preguntar</h2><ul>${(pr.length ? pr : [PREGUNTAR[0], PREGUNTAR[2]]).map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul></li></ol>`;
}
