import { partir } from "@/lib/piezas";

/**
 * Piezas de marca empleadora para el estado y el canal de WhatsApp (y redes).
 * Se dibujan en el navegador solo con lo que la empresa publicó y sus vacantes reales. No inventan datos.
 */
export type FormatoMarca = { id: "estado" | "canal"; nombre: string; ayuda: string; w: number; h: number };
export const FORMATOS_MARCA: FormatoMarca[] = [
  { id: "estado", nombre: "Estado de WhatsApp", ayuda: "Vertical 9:16 · también sirve para historias de Instagram y Facebook", w: 1080, h: 1920 },
  { id: "canal", nombre: "Canal de WhatsApp", ayuda: "4:5 · también sirve para el feed de Instagram, Facebook y LinkedIn", w: 1080, h: 1350 },
];

export type VacanteCorta = { titulo: string; salario: string; conSalario: boolean; provincia: string };
export type DatosMarca = {
  nombre: string;
  sector: string | null;
  provincia: string | null;
  url: string;
  logo?: string;
  fotos: string[];
  beneficios: string[];
  valores: string[];
  cultura?: string;
  dia?: string;
  vacantes: VacanteCorta[];
  verificada: boolean;
};
export type PiezaMarca = { nombre: string; url: string; blob: Blob };

const AZUL = "#0a2f5c";
const AZUL2 = "#1557c4";
const CTA = "#1d6ff2";
const ORO = "#ffd84d";
const VERDE = "#0f7a43";
const FUENTE = '"Figtree", "Segoe UI", "Helvetica Neue", Arial, sans-serif';

function cargarImagen(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });
}

/** Dibuja la imagen cubriendo el rectángulo (como object-fit: cover), con esquinas redondeadas opcionales. */
function cubrir(x: CanvasRenderingContext2D, img: HTMLImageElement, rx: number, ry: number, rw: number, rh: number, radio = 0) {
  const k = Math.max(rw / img.width, rh / img.height);
  const w = img.width * k, h = img.height * k;
  x.save();
  x.beginPath(); x.roundRect(rx, ry, rw, rh, radio); x.clip();
  x.drawImage(img, rx + (rw - w) / 2, ry + (rh - h) / 2, w, h);
  x.restore();
}

function contener(x: CanvasRenderingContext2D, img: HTMLImageElement, rx: number, ry: number, rw: number, rh: number) {
  const k = Math.min(rw / img.width, rh / img.height);
  const w = img.width * k, h = img.height * k;
  x.drawImage(img, rx + (rw - w) / 2, ry + (rh - h) / 2, w, h);
}

function fondoAzul(x: CanvasRenderingContext2D, w: number, h: number, y0 = 0) {
  const g = x.createLinearGradient(0, y0, w, h);
  g.addColorStop(0, AZUL); g.addColorStop(1, AZUL2);
  x.fillStyle = g; x.fillRect(0, y0, w, h - y0);
  x.fillStyle = "rgba(255,255,255,0.05)";
  x.beginPath(); x.arc(w - 40, y0 + 160, 300, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.arc(-60, h - 60, 260, 0, Math.PI * 2); x.fill();
}

function sello(x: CanvasRenderingContext2D, px: number, py: number, claro: boolean) {
  x.font = `800 38px ${FUENTE}`;
  const w1 = x.measureText("Enlace ").width, w2 = x.measureText("Laboral").width;
  const w = w1 + w2 + 48;
  x.fillStyle = claro ? "rgba(10,47,92,0.55)" : "rgba(255,255,255,0.12)";
  x.beginPath(); x.roundRect(px, py, w, 66, 33); x.fill();
  x.textAlign = "left";
  x.fillStyle = "#fff"; x.fillText("Enlace", px + 24, py + 46);
  x.fillStyle = ORO; x.fillText("Laboral", px + 24 + w1, py + 46);
}

/** Pastilla que salta de línea si no cabe. Devuelve la nueva posición. */
function pastillas(x: CanvasRenderingContext2D, textos: string[], px: number, py: number, ancho: number, fondo: string, color: string, tam = 34, maxFilas = 2, yMax = Infinity): number {
  x.font = `700 ${tam}px ${FUENTE}`;
  const alto = tam + 30;
  let cx = px, cy = py, filas = 1;
  if (py + alto > yMax) return py;
  for (const t of textos) {
    const w = x.measureText(t).width + 44;
    if (cx + w > px + ancho && cx > px) {
      if (filas === maxFilas || cy + (alto + 14) * 2 > yMax) break;
      cx = px; cy += alto + 14; filas++;
    }
    x.fillStyle = fondo; x.beginPath(); x.roundRect(cx, cy, w, alto, alto / 2); x.fill();
    x.fillStyle = color; x.fillText(t, cx + 22, cy + alto / 2 + tam * 0.36);
    cx += w + 12;
  }
  return cy + alto;
}

function iniciales(nombre: string) {
  return nombre.replace(/\b(srl|s\.r\.l\.?|sa|s\.a\.?|eirl)\b/gi, "").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
}

function tarjetaLogo(x: CanvasRenderingContext2D, logo: HTMLImageElement | null, nombre: string, px: number, py: number, t: number) {
  x.save();
  x.shadowColor = "rgba(0,0,0,0.25)"; x.shadowBlur = 30; x.shadowOffsetY = 10;
  x.fillStyle = "#fff"; x.beginPath(); x.roundRect(px, py, t, t, t * 0.22); x.fill();
  x.restore();
  if (logo) contener(x, logo, px + t * 0.1, py + t * 0.1, t * 0.8, t * 0.8);
  else {
    x.fillStyle = AZUL; x.font = `800 ${t * 0.4}px ${FUENTE}`; x.textAlign = "center";
    x.fillText(iniciales(nombre) || "E", px + t / 2, py + t * 0.64); x.textAlign = "left";
  }
}

const qrTam = (f: FormatoMarca) => (f.id === "estado" ? 230 : 190);
const pieY = (f: FormatoMarca) => f.h - qrTam(f) - (f.id === "estado" ? 130 : 70);
/** Hasta dónde puede llegar el contenido sin tocar el botón de abajo. */
const tope = (f: FormatoMarca) => pieY(f) - (f.id === "estado" ? 50 : 34);

/** Cierre común: botón + QR a la página de la empresa en Enlace. */
async function pie(x: CanvasRenderingContext2D, f: FormatoMarca, d: DatosMarca, texto: string, oscuro: boolean) {
  const m = 60;
  const qrT = qrTam(f);
  const yb = pieY(f);
  try {
    const QR = (await import("qrcode")).default;
    const src = await QR.toDataURL(`${d.url}?utm_source=whatsapp&utm_medium=marca`, { margin: 1, width: 480, color: { dark: AZUL, light: "#ffffff" } });
    const img = await cargarImagen(src);
    if (img) {
      x.fillStyle = "#fff"; x.beginPath(); x.roundRect(f.w - m - qrT, yb, qrT, qrT, 24); x.fill();
      x.drawImage(img, f.w - m - qrT + 12, yb + 12, qrT - 24, qrT - 24);
    }
  } catch { /* sin QR */ }
  const anchoB = f.w - m * 2 - qrT - 30;
  x.fillStyle = oscuro ? ORO : CTA;
  x.beginPath(); x.roundRect(m, yb + 10, anchoB, 120, 60); x.fill();
  x.fillStyle = oscuro ? AZUL : "#fff"; x.textAlign = "center";
  x.font = `800 ${texto.length > 22 ? 38 : 44}px ${FUENTE}`;
  x.fillText(texto, m + anchoB / 2, yb + 85);
  x.font = `600 30px ${FUENTE}`;
  x.fillStyle = oscuro ? "rgba(255,255,255,0.85)" : "#4a5b74";
  x.fillText("Escanea o búscala en enlacelaboralrd.com", m + anchoB / 2, yb + qrT - 22);
  x.textAlign = "left";
}

function lienzo(f: FormatoMarca) {
  const c = document.createElement("canvas");
  c.width = f.w; c.height = f.h;
  return { c, x: c.getContext("2d")! };
}

/** 1 · Conoce la empresa: foto, logo, nombre, beneficios y cuántas vacantes tiene. */
async function piezaPresentacion(f: FormatoMarca, d: DatosMarca, imgs: (HTMLImageElement | null)[], logo: HTMLImageElement | null) {
  const { c, x } = lienzo(f);
  const est = f.id === "estado";
  const altoFoto = est ? 690 : 430;
  fondoAzul(x, f.w, f.h);
  const foto = imgs[0];
  if (foto) {
    cubrir(x, foto, 0, 0, f.w, altoFoto);
    const g = x.createLinearGradient(0, altoFoto * 0.45, 0, altoFoto);
    g.addColorStop(0, "rgba(10,47,92,0)"); g.addColorStop(1, "rgba(10,47,92,1)");
    x.fillStyle = g; x.fillRect(0, 0, f.w, altoFoto + 2);
  }
  sello(x, 60, 60, !!foto);
  const m = 60;
  const tLogo = est ? 190 : 130;
  let y = foto ? altoFoto - tLogo * 0.55 : (est ? 300 : 210);
  tarjetaLogo(x, logo, d.nombre, m, y, tLogo);
  y += tLogo + (est ? 70 : 46);
  x.fillStyle = ORO; x.font = `800 ${est ? 36 : 30}px ${FUENTE}`;
  x.fillText(d.verificada ? "EMPRESA VERIFICADA · CONÓCELA" : "CONOCE ESTA EMPRESA", m, y);
  y += est ? 30 : 22;
  const tn = est ? 92 : 66, ti = est ? 100 : 74;
  x.fillStyle = "#fff"; x.font = `800 ${tn}px ${FUENTE}`;
  const ln = partir(x, d.nombre.replace(/\s+(S\.?R\.?L\.?|S\.?A\.?|EIRL)$/i, ""), f.w - m * 2, 2);
  ln.forEach((l, i) => x.fillText(l, m, y + tn + i * ti));
  y += tn + (ln.length - 1) * ti + (est ? 30 : 16);
  const sub = [d.sector, d.provincia].filter(Boolean).join(" · ");
  if (sub) { x.fillStyle = "rgba(255,255,255,0.85)"; x.font = `600 ${est ? 40 : 32}px ${FUENTE}`; x.fillText(sub, m, y + 30); y += est ? 60 : 44; }
  if (d.beneficios.length && y + 120 < tope(f)) {
    y += est ? 50 : 34;
    x.fillStyle = "rgba(255,255,255,0.7)"; x.font = `800 ${est ? 28 : 26}px ${FUENTE}`;
    x.fillText("BENEFICIOS ADEMÁS DE LOS DE LEY", m, y); y += 20;
    y = pastillas(x, d.beneficios.slice(0, est ? 6 : 4), m, y, f.w - m * 2, "rgba(255,216,77,0.16)", "#fff", est ? 34 : 28, est ? 3 : 2, tope(f));
  }
  const n = d.vacantes.length;
  y += est ? 70 : 40;
  if (y + 20 < tope(f)) {
    x.fillStyle = "#fff"; x.font = `800 ${est ? 64 : 52}px ${FUENTE}`;
    x.fillText(n > 0 ? `${n} vacante${n === 1 ? "" : "s"} abierta${n === 1 ? "" : "s"} 👇` : "¿Te gustaría trabajar aquí?", m, y + 20);
  }
  await pie(x, f, d, n > 0 ? "Aplica y síguela en Enlace" : "Síguela en Enlace Laboral", true);
  return c;
}

/** 2 · Así es trabajar aquí: cultura, valores, un día normal y otra foto. */
async function piezaCultura(f: FormatoMarca, d: DatosMarca, imgs: (HTMLImageElement | null)[], logo: HTMLImageElement | null) {
  const { c, x } = lienzo(f);
  const est = f.id === "estado";
  const m = 60;
  x.fillStyle = "#f4f6fa"; x.fillRect(0, 0, f.w, f.h);
  x.fillStyle = AZUL; x.fillRect(0, 0, f.w, est ? 200 : 170);
  sello(x, m, est ? 70 : 52, false);
  let y = est ? 250 : 210;
  const foto = imgs[1] ?? imgs[0];
  if (foto) {
    const alto = est ? 600 : 300;
    cubrir(x, foto, m, y, f.w - m * 2, alto, 36);
    tarjetaLogo(x, logo, d.nombre, f.w - m - 150, y + alto - 110, 130);
    y += alto + (est ? 80 : 60);
  } else y += 40;
  x.fillStyle = CTA; x.font = `800 ${est ? 34 : 30}px ${FUENTE}`;
  x.fillText("ASÍ ES TRABAJAR EN", m, y); y += est ? 76 : 64;
  x.fillStyle = AZUL; x.font = `800 ${est ? 70 : 58}px ${FUENTE}`;
  const ln = partir(x, d.nombre.replace(/\s+(S\.?R\.?L\.?|S\.?A\.?|EIRL)$/i, ""), f.w - m * 2, 2);
  ln.forEach((l, i) => x.fillText(l, m, y + i * (est ? 80 : 66)));
  y += ln.length * (est ? 80 : 66) + 10;
  const texto = d.cultura || d.dia || "";
  if (texto) {
    x.fillStyle = "#1f2d42"; x.font = `500 ${est ? 42 : 36}px ${FUENTE}`;
    const lh = est ? 58 : 50;
    const caben = Math.max(1, Math.floor((tope(f) - y - 40) / lh));
    const ls = partir(x, `«${texto.trim()}»`, f.w - m * 2, Math.min(est ? 6 : 4, caben));
    ls.forEach((l, i) => x.fillText(l, m, y + 40 + i * (est ? 58 : 50)));
    y += 40 + ls.length * (est ? 58 : 50);
  }
  if (d.valores.length && y + 130 < tope(f)) {
    y += est ? 50 : 34;
    x.fillStyle = "#6b7a90"; x.font = `800 ${est ? 28 : 26}px ${FUENTE}`;
    x.fillText("SUS VALORES", m, y); y += 20;
    y = pastillas(x, d.valores.slice(0, 5), m, y, f.w - m * 2, "#eaf1ff", AZUL, est ? 32 : 28, 2, tope(f));
  }
  if (est && d.cultura && d.dia && y + 200 < tope(f)) {
    y += 50;
    x.fillStyle = "#6b7a90"; x.font = `800 28px ${FUENTE}`; x.fillText("UN DÍA NORMAL", m, y);
    x.fillStyle = "#33455f"; x.font = `500 36px ${FUENTE}`;
    partir(x, d.dia, f.w - m * 2, Math.min(3, Math.floor((tope(f) - y - 52) / 48) + 1)).forEach((l, i) => x.fillText(l, m, y + 52 + i * 48));
  }
  await pie(x, f, d, "Conoce más en Enlace Laboral", false);
  return c;
}

/** 3 · Están contratando: sus vacantes reales (o «síguela» si hoy no tiene). */
async function piezaVacantes(f: FormatoMarca, d: DatosMarca, logo: HTMLImageElement | null) {
  const { c, x } = lienzo(f);
  const est = f.id === "estado";
  const m = 60;
  fondoAzul(x, f.w, f.h);
  sello(x, m, 60, false);
  let y = est ? 210 : 170;
  const tL = est ? 150 : 120;
  tarjetaLogo(x, logo, d.nombre, m, y, tL);
  x.fillStyle = "#fff"; x.font = `800 ${est ? 46 : 40}px ${FUENTE}`;
  const nl = partir(x, d.nombre, f.w - m * 3 - tL, 2);
  nl.forEach((l, i) => x.fillText(l, m + tL + 30, y + tL / 2 + 6 + (i - (nl.length - 1) / 2) * 52));
  y += tL + (est ? 90 : 64);
  const n = d.vacantes.length;
  x.fillStyle = ORO; x.font = `800 ${est ? 100 : 80}px ${FUENTE}`;
  x.fillText(n > 0 ? "¡Están" : "Síguela y", m, y); y += est ? 110 : 88;
  x.fillText(n > 0 ? "contratando!" : "entérate primero", m, y); y += est ? 60 : 46;
  if (n > 0) {
    const max = Math.max(1, Math.min(est ? 5 : 3, Math.floor((tope(f) - y - 60) / ((est ? 150 : 128) + 18))));
    const altoT = est ? 150 : 128;
    for (const v of d.vacantes.slice(0, max)) {
      x.fillStyle = "#fff"; x.beginPath(); x.roundRect(m, y, f.w - m * 2, altoT, 28); x.fill();
      x.fillStyle = AZUL; x.font = `800 ${est ? 42 : 38}px ${FUENTE}`;
      x.fillText(partir(x, v.titulo, f.w - m * 2 - 60, 1)[0]!, m + 30, y + (est ? 62 : 54));
      x.font = `700 ${est ? 32 : 28}px ${FUENTE}`;
      x.fillStyle = v.conSalario ? VERDE : "#6b7a90";
      const linea = [v.conSalario ? v.salario : "", v.provincia].filter(Boolean).join(" · ");
      x.fillText(partir(x, linea, f.w - m * 2 - 60, 1)[0] ?? "", m + 30, y + (est ? 112 : 98));
      y += altoT + 18;
    }
    if (n > max) { x.fillStyle = "#fff"; x.font = `700 ${est ? 38 : 34}px ${FUENTE}`; x.fillText(`+ ${n - max} vacante${n - max === 1 ? "" : "s"} más`, m, y + 40); }
  } else {
    x.fillStyle = "rgba(255,255,255,0.9)"; x.font = `600 ${est ? 46 : 40}px ${FUENTE}`;
    partir(x, "Sigue a esta empresa en Enlace Laboral y te avisamos cuando haya una vacante suya.", f.w - m * 2, 4).forEach((l, i) => x.fillText(l, m, y + 40 + i * (est ? 62 : 54)));
  }
  await pie(x, f, d, n > 0 ? "Aplica gratis en Enlace" : "Síguela en Enlace Laboral", true);
  return c;
}

function aPieza(c: HTMLCanvasElement, nombre: string): Promise<PiezaMarca> {
  return new Promise((ok, mal) => c.toBlob((b) => (b ? ok({ nombre, blob: b, url: URL.createObjectURL(b) }) : mal(new Error("imagen"))), "image/png"));
}
const slugA = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export async function crearPiezasMarca(f: FormatoMarca, d: DatosMarca): Promise<PiezaMarca[]> {
  try { await document.fonts.load(`800 40px ${FUENTE}`); await document.fonts.load(`600 40px ${FUENTE}`); await document.fonts.load(`500 40px ${FUENTE}`); } catch { /* letra de respaldo */ }
  const [logo, ...imgs] = await Promise.all([d.logo ? cargarImagen(d.logo) : Promise.resolve(null), ...d.fotos.slice(0, 2).map(cargarImagen)]);
  const base = slugA(d.nombre) || "empresa";
  const lista: Promise<PiezaMarca>[] = [aPieza(await piezaPresentacion(f, d, imgs, logo), `${base}-1-conocela.png`)];
  if (d.cultura || d.dia || d.valores.length) lista.push(aPieza(await piezaCultura(f, d, imgs, logo), `${base}-2-trabajar-aqui.png`));
  lista.push(aPieza(await piezaVacantes(f, d, logo), `${base}-3-vacantes.png`));
  return Promise.all(lista);
}

/* ---------- Textos para acompañar las imágenes ---------- */
export function textoCanalMarca(d: DatosMarca): string {
  const n = d.vacantes.length;
  const nombre = d.nombre;
  const lineas = [
    `*🏢 Conoce a ${nombre}*${d.verificada ? " ✅" : ""}`,
    [d.sector, d.provincia].filter(Boolean).join(" · "),
    "",
  ];
  if (d.cultura) lineas.push(`💬 _«${d.cultura.trim().slice(0, 220)}${d.cultura.trim().length > 220 ? "…" : ""}»_`, "");
  if (d.beneficios.length) lineas.push(`*Beneficios además de los de ley:*`, ...d.beneficios.slice(0, 6).map((b) => `✔️ ${b}`), "");
  if (d.valores.length) lineas.push(`*Sus valores:* ${d.valores.join(" · ")}`, "");
  if (n > 0) {
    lineas.push(`*📌 ${n === 1 ? "Tiene 1 vacante abierta" : `Tienen ${n} vacantes abiertas`}:*`, ...d.vacantes.slice(0, 5).map((v) => `• ${v.titulo}${v.conSalario ? ` · ${v.salario}` : ""}`));
    if (n > 5) lineas.push(`• y ${n - 5} más`);
    lineas.push("");
  }
  lineas.push(
    n > 0 ? "👉 Aplica gratis y síguela para enterarte primero de sus próximas vacantes:" : "👉 Síguela y te avisamos cuando haya una vacante suya:",
    d.url,
    "",
    "Comparte con alguien que esté buscando empleo 🙌",
  );
  return lineas.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

export function textoEstadoMarca(d: DatosMarca): string {
  const n = d.vacantes.length;
  return `${n > 0 ? `🔥 ${d.nombre} está contratando (${n} vacante${n === 1 ? "" : "s"})` : `🏢 Conoce a ${d.nombre}`}. Mira cómo es trabajar ahí, sus beneficios y aplica gratis 👉 ${d.url}`;
}
