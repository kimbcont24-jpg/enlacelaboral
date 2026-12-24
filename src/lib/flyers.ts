/**
 * Generador de flyers de vacantes. Todo se arma en el navegador de quien lo usa:
 * sin IA, sin servidor y sin guardar nada en la base de datos.
 */
import type { Compromiso } from "@/lib/inclusion";
import type { ObjetoId } from "@/lib/flyers-objetos";

export type Datos = {
  cabecera: string;
  empresa: string;
  logo: string | null;
  foto: string | null;
  puesto: string;
  cantidad: string;
  ubicacion: string;
  modalidad: string;
  jornada: string;
  horario: string;
  salMin: string;
  salMax: string;
  periodo: string;
  beneficios: string[];
  requisitos: string[];
  funciones: string[];
  compromisos: Compromiso[];
  correo: string;
  whatsapp: string;
  enlace: string;
  extraAplicar: string;
  fechaLimite: string;
};

export type Mostrar = {
  logo: boolean;
  foto: boolean;
  funciones: boolean;
  beneficios: boolean;
  compromisos: boolean;
  qr: boolean;
  antiestafa: boolean;
  marca: boolean;
};

export type Diseno = {
  plantilla: PlantillaId;
  formato: FormatoId;
  paleta: string;
  marcaPri: string;
  marcaAcc: string;
  /** Objeto 3D: «auto» lo elige según el puesto. */
  objeto: ObjetoId | "auto" | "ninguno";
  /** Impacto: lo esencial en grande. Completo: todos los requisitos, funciones y beneficios. */
  detalle: "impacto" | "completo";
  mostrar: Mostrar;
};

// ---------- Formatos (todos de 1080 px de ancho) ----------
export type FormatoId = "post" | "ig" | "cuadrado" | "historia" | "carta";
export const FORMATOS: { id: FormatoId; nombre: string; uso: string; w: number; h: number; escala: number }[] = [
  { id: "post", nombre: "Post vertical", uso: "Instagram, Facebook y LinkedIn (4:5)", w: 1080, h: 1350, escala: 1 },
  { id: "ig", nombre: "Instagram 3:4", uso: "Se ve completo en la cuadrícula del perfil", w: 1080, h: 1440, escala: 1 },
  { id: "cuadrado", nombre: "Cuadrado", uso: "Facebook, LinkedIn y grupos (1:1)", w: 1080, h: 1080, escala: 1 },
  { id: "historia", nombre: "Historia / Estado", uso: "Historias de Instagram y estados de WhatsApp (9:16)", w: 1080, h: 1920, escala: 1 },
  { id: "carta", nombre: "Hoja carta", uso: "Para imprimir y pegar en mural o vitrina", w: 1080, h: 1398, escala: 2.5 },
];

// ---------- Paletas ----------
// a = color que llena el flyer · c = color que resalta · papel = claro · tinta = oscuro.
export type Paleta = { id: string; nombre: string; a: string; c: string; papel: string; tinta: string };
export const PALETAS: Paleta[] = [
  { id: "enlace", nombre: "Enlace", a: "#1d6ff2", c: "#ffd84d", papel: "#f3f7fd", tinta: "#071d3d" },
  { id: "marino", nombre: "Marino", a: "#0a2f5c", c: "#ffd84d", papel: "#f3f7fd", tinta: "#051a36" },
  { id: "caribe", nombre: "Caribe", a: "#007f86", c: "#ff8a5c", papel: "#fdf8ee", tinta: "#04272b" },
  { id: "larimar", nombre: "Larimar", a: "#5cc0df", c: "#0b2a6b", papel: "#eefaff", tinta: "#08203f" },
  { id: "flamboyan", nombre: "Flamboyán", a: "#e0341d", c: "#ffd166", papel: "#fff4e8", tinta: "#2a0903" },
  { id: "mango", nombre: "Mango", a: "#ffa51f", c: "#c21950", papel: "#fff6e0", tinta: "#3a0d1e" },
  { id: "chinola", nombre: "Chinola", a: "#ffd02b", c: "#5a1fa8", papel: "#fffbe8", tinta: "#220a45" },
  { id: "jacaranda", nombre: "Jacaranda", a: "#6236e0", c: "#ffd84d", papel: "#f6f1ff", tinta: "#190a3f" },
  { id: "lila", nombre: "Lila", a: "#c6acff", c: "#3a12a0", papel: "#faf6ff", tinta: "#1d0a4a" },
  { id: "palma", nombre: "Palma", a: "#0b6b3a", c: "#ffd23f", papel: "#f4f9ed", tinta: "#06281a" },
  { id: "cacao", nombre: "Cacao", a: "#6b2f1a", c: "#ffb347", papel: "#fff4e6", tinta: "#2a0f07" },
  { id: "grafito", nombre: "Grafito", a: "#232830", c: "#ffcf3f", papel: "#f3f3f1", tinta: "#0f1115" },
  { id: "marca", nombre: "Mi marca", a: "#0a2f5c", c: "#1d6ff2", papel: "#f5f7fa", tinta: "#0b1626" },
];

// ---------- Plantillas: cada una es una idea, no solo un color ----------
export type PlantillaId = "protagonista" | "carnet" | "silla" | "portada" | "cartel" | "rotulo" | "baldosa" | "tablero" | "chat" | "volante" | "neon" | "pieza";
export const PLANTILLAS: { id: PlantillaId; nombre: string; idea: string; paleta: string; foto?: boolean }[] = [
  { id: "protagonista", nombre: "Protagonista", idea: "El oficio sale del papel", paleta: "enlace" },
  { id: "carnet", nombre: "Carnet", idea: "Tu nombre ya tiene espacio", paleta: "flamboyan" },
  { id: "tablero", nombre: "Tablero", idea: "Próxima salida: tu nuevo empleo", paleta: "grafito" },
  { id: "silla", nombre: "Falta alguien", idea: "Un puesto vacío bajo la luz", paleta: "jacaranda" },
  { id: "rotulo", nombre: "Rótulo", idea: "Letrero pintado, de los de aquí", paleta: "mango" },
  { id: "chat", nombre: "El grupo", idea: "La vacante que todos reenvían", paleta: "caribe" },
  { id: "baldosa", nombre: "Baldosa", idea: "Mosaico criollo en tus colores", paleta: "larimar" },
  { id: "volante", nombre: "Volante", idea: "Tu próximo volante de pago", paleta: "chinola" },
  { id: "cartel", nombre: "Cartel", idea: "Serigrafía de concierto", paleta: "palma", foto: true },
  { id: "portada", nombre: "Portada", idea: "Tu empresa en portada de revista", paleta: "cacao", foto: true },
  { id: "neon", nombre: "Neón", idea: "Encendido desde la esquina", paleta: "lila" },
  { id: "pieza", nombre: "La pieza", idea: "Lo que le falta a tu equipo", paleta: "marino" },
];

export const CABECERAS = ["Estamos contratando", "Únete a nuestro equipo", "Vacante disponible", "Te estamos buscando", "Oportunidad de empleo", "Buscamos talento"];
export const MODALIDADES = ["Presencial", "Híbrido", "Remoto"];
export const JORNADAS = ["Tiempo completo", "Medio tiempo", "Por turnos", "Fines de semana", "Pasantía", "Temporal"];
export const PERIODOS = ["al mes", "quincenal", "por hora", "semanal", "por proyecto"];
export const BENEFICIOS = ["Seguro médico", "Seguro complementario", "Bonificación", "Comisiones", "Incentivos por metas", "Transporte", "Almuerzo", "Horario flexible", "Capacitación", "Crecimiento interno", "Días libres rotativos", "Uniformes", "Trabajo desde casa", "Pago de horas extra"];
export const UBICACIONES = ["Distrito Nacional", "Santo Domingo Este", "Santo Domingo Norte", "Santo Domingo Oeste", "Santiago", "La Vega", "San Cristóbal", "Puerto Plata", "La Romana", "Punta Cana", "San Pedro de Macorís", "La Altagracia", "Moca", "San Francisco de Macorís", "Bonao", "Baní", "Higüey", "Azua", "Barahona", "Samaná", "Nagua", "Mao", "Montecristi", "Toda la República"];

export const DATOS_EJEMPLO: Datos = {
  cabecera: "Estamos contratando",
  empresa: "Tu Empresa",
  logo: null,
  foto: null,
  puesto: "Representante de servicio al cliente",
  cantidad: "3 posiciones",
  ubicacion: "Santo Domingo Este",
  modalidad: "Presencial",
  jornada: "Tiempo completo",
  horario: "Lunes a viernes, 8:00 a. m. a 5:00 p. m.",
  salMin: "28000",
  salMax: "32000",
  periodo: "al mes",
  beneficios: ["Seguro médico", "Bonificación", "Capacitación"],
  requisitos: ["Bachiller terminado", "Buena comunicación oral y escrita", "Manejo básico de computadora"],
  funciones: ["Atender llamadas y mensajes de la clientela", "Registrar casos y darles seguimiento"],
  compromisos: ["primer-empleo"],
  correo: "empleos@tuempresa.com",
  whatsapp: "8095550100",
  enlace: "",
  extraAplicar: "",
  fechaLimite: "",
};

export const DISENO_INICIAL: Diseno = {
  plantilla: "protagonista",
  formato: "post",
  paleta: "enlace",
  marcaPri: "#0a2f5c",
  marcaAcc: "#1d6ff2",
  objeto: "auto",
  detalle: "impacto",
  mostrar: { logo: true, foto: true, funciones: true, beneficios: true, compromisos: true, qr: true, antiestafa: true, marca: true },
};

/** Un diseño guardado antes (o a medias) se completa y, si su plantilla ya no existe, pasa a la primera. */
export function disenoSeguro(g: Partial<Diseno> | null | undefined): Diseno {
  const x = { ...DISENO_INICIAL, ...(g ?? {}), mostrar: { ...DISENO_INICIAL.mostrar, ...(g?.mostrar ?? {}) } };
  if (!PLANTILLAS.some((t) => t.id === x.plantilla)) x.plantilla = DISENO_INICIAL.plantilla;
  if (!PALETAS.some((t) => t.id === x.paleta)) x.paleta = PLANTILLAS.find((t) => t.id === x.plantilla)!.paleta;
  if (!FORMATOS.some((t) => t.id === x.formato)) x.formato = "post";
  if (x.detalle !== "completo") x.detalle = "impacto";
  return x;
}

// ---------- Ayudas de texto ----------
const miles = (s: string) => {
  const n = Number(String(s).replace(/[^\d.]/g, ""));
  return n > 0 ? Math.round(n).toLocaleString("en-US") : "";
};

export function salarioTexto(d: Pick<Datos, "salMin" | "salMax" | "periodo">): string {
  const a = miles(d.salMin);
  const b = miles(d.salMax);
  if (!a && !b) return "";
  const rango = a && b && a !== b ? `RD$${a} – ${b}` : `RD$${a || b}`;
  return `${rango} ${d.periodo}`.trim();
}

/** Número dominicano listo para wa.me (809/829/849 → 1 + 10 dígitos). */
export function whatsappNumero(t: string): string {
  const n = t.replace(/\D/g, "");
  if (n.length === 10 && /^8[024]9/.test(n)) return `1${n}`;
  return n;
}
export function whatsappBonito(t: string): string {
  const n = t.replace(/\D/g, "").replace(/^1(?=8[024]9\d{7}$)/, "");
  return n.length === 10 ? `${n.slice(0, 3)}-${n.slice(3, 6)}-${n.slice(6)}` : t.trim();
}
export const enlaceBonito = (u: string) => {
  const t = u.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/[?#].*$/, "").replace(/\/$/, "");
  // Un enlace a una vacante de Enlace Laboral se muestra corto: el código QR lleva directo a ella.
  return /^enlacelaboralrd\.com\/vacantes\/[\w-]{8,}/i.test(t) ? "enlacelaboralrd.com" : t;
};

/** A dónde lleva el código QR: el enlace si hay; si no, el WhatsApp con un mensaje listo. */
export function destinoQR(d: Datos): string {
  if (d.enlace.trim()) return /^https?:\/\//i.test(d.enlace.trim()) ? d.enlace.trim() : `https://${d.enlace.trim()}`;
  if (d.whatsapp.replace(/\D/g, "").length >= 10) {
    const msg = `Hola, me interesa la vacante de ${d.puesto || "su empresa"}${d.empresa ? ` en ${d.empresa}` : ""}.`;
    return `https://wa.me/${whatsappNumero(d.whatsapp)}?text=${encodeURIComponent(msg)}`;
  }
  if (d.correo.includes("@")) return `mailto:${d.correo.trim()}?subject=${encodeURIComponent(`Aplicación: ${d.puesto}`)}`;
  return "";
}

export function fechaBonita(iso: string): string {
  if (!iso) return "";
  const f = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(f.getTime())) return "";
  return f.toLocaleDateString("es-DO", { day: "numeric", month: "long" });
}

export const limpiar = (l: string[]) => l.map((x) => x.trim()).filter(Boolean);

/** Paleta final: «Mi marca» se arma con los dos colores elegidos. */
export function paletaDe(dis: Pick<Diseno, "paleta" | "marcaPri" | "marcaAcc">): Paleta {
  const p = PALETAS.find((x) => x.id === dis.paleta) ?? PALETAS[0];
  if (p.id !== "marca") return p;
  const a = dis.marcaPri;
  return { ...p, a, c: dis.marcaAcc, papel: mezclar(a, "#ffffff", 0.94), tinta: luminancia(a) < 0.02 ? a : mezclar(a, "#05070c", 0.8) };
}

// ---------- Color ----------
const hexRgb = (h: string): [number, number, number] => {
  const s = h.replace("#", "");
  const f = s.length === 3 ? s.split("").map((c) => c + c).join("") : s.padEnd(6, "0");
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
};
const rgbHex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
export function luminancia(h: string): number {
  const [r, g, b] = hexRgb(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
export const textoSobre = (h: string) => (contraste(h, "#ffffff") >= contraste(h, "#111111") ? "#ffffff" : "#111111");
export function mezclar(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexRgb(a);
  const [r2, g2, b2] = hexRgb(b);
  return rgbHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/** Saca los dos colores principales del logo (sin blancos, negros ni transparencias). */
export async function coloresDelLogo(src: string): Promise<[string, string] | null> {
  const img = new Image();
  img.src = src;
  await img.decode().catch(() => null);
  if (!img.naturalWidth) return null;
  const c = document.createElement("canvas");
  const t = 64;
  c.width = t;
  c.height = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * t));
  const x = c.getContext("2d");
  if (!x) return null;
  x.drawImage(img, 0, 0, c.width, c.height);
  const px = x.getImageData(0, 0, c.width, c.height).data;
  const cubos = new Map<string, { n: number; t: number; r: number; g: number; b: number }>();
  for (let i = 0; i < px.length; i += 4) {
    const [r, g, b, a] = [px[i], px[i + 1], px[i + 2], px[i + 3]];
    if (a < 200) continue;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max > 235 && min > 225) continue; // blanco
    if (max < 25) continue; // negro
    const k = `${r >> 5}-${g >> 5}-${b >> 5}`;
    const e = cubos.get(k) ?? { n: 0, t: 0, r: 0, g: 0, b: 0 };
    e.n += 0.25 + (max - min) / 40; // pesa más lo que tiene color
    e.t++;
    e.r += r; e.g += g; e.b += b;
    cubos.set(k, e);
  }
  const lista = [...cubos.values()].sort((m, n) => n.n - m.n).map((e) => {
    return rgbHex(e.r / e.t, e.g / e.t, e.b / e.t);
  });
  if (!lista.length) return null;
  const pri = lista[0];
  const acc = lista.find((h) => contraste(h, pri) > 2.2) ?? mezclar(pri, luminancia(pri) > 0.3 ? "#000000" : "#ffffff", 0.55);
  return [pri, acc];
}

/** Lee una imagen subida, la achica (para que el flyer pese poco) y la devuelve como data URL. Nada sale del navegador. */
export function leerImagen(file: File, max = 1400): Promise<string> {
  return new Promise((ok, mal) => {
    const fr = new FileReader();
    fr.onerror = () => mal(new Error("No se pudo leer la imagen"));
    fr.onload = async () => {
      const src = String(fr.result);
      if (file.type === "image/svg+xml") return ok(src);
      const img = new Image();
      img.src = src;
      try { await img.decode(); } catch { return ok(src); }
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k);
      c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      const png = file.type === "image/png" || file.type === "image/webp";
      ok(c.toDataURL(png ? "image/png" : "image/jpeg", 0.9));
    };
    fr.readAsDataURL(file);
  });
}

// ---------- Textos para publicar ----------
export function textoPublicacion(d: Datos, red: "redes" | "whatsapp"): string {
  const b = red === "whatsapp" ? (s: string) => `*${s}*` : (s: string) => s;
  const sal = salarioTexto(d);
  const req = limpiar(d.requisitos);
  const ben = limpiar(d.beneficios);
  const datos = [d.ubicacion, d.modalidad, d.jornada].filter(Boolean).join(" · ");
  const aplicar = [
    d.correo.trim() && `CV a ${d.correo.trim()}`,
    d.whatsapp.replace(/\D/g, "").length >= 10 && `WhatsApp ${whatsappBonito(d.whatsapp)}`,
    d.enlace.trim() && enlaceBonito(d.enlace),
    d.extraAplicar.trim(),
  ].filter(Boolean).join(" · ");
  const lineas = [
    `${b(`${d.puesto || "Vacante"}${d.empresa ? ` en ${d.empresa}` : ""}`)}${d.cantidad ? ` (${d.cantidad})` : ""}`,
    datos && `📍 ${datos}`,
    d.horario && `🕘 ${d.horario}`,
    sal && `💰 ${sal}`,
    req.length > 0 && `✅ Requisitos: ${req.join("; ")}`,
    ben.length > 0 && `🎁 Ofrecemos: ${ben.join(", ")}`,
    aplicar && `📩 Cómo aplicar: ${aplicar}`,
    d.fechaLimite && `🗓 Recibimos aplicaciones hasta el ${fechaBonita(d.fechaLimite)}.`,
    "",
    "Aplicar es gratis. Nunca pagues por un empleo.",
  ];
  if (red === "redes") {
    const lugar = d.ubicacion.replace(/\s+/g, "").normalize("NFD").replace(/[̀-ͯ]/g, "");
    lineas.push("", `#EmpleoRD #VacantesRD #TrabajoRD${lugar && lugar !== "TodalaRepublica" ? ` #Empleo${lugar}` : ""}`);
  }
  return lineas.filter((l) => l !== false && l !== undefined).join("\n").replace(/\n{3,}/g, "\n\n");
}

/** Texto alternativo para lectores de pantalla (personas ciegas o con baja visión). */
export function textoAlternativo(d: Datos): string {
  const sal = salarioTexto(d);
  const req = limpiar(d.requisitos);
  return [
    `Flyer de vacante. ${d.empresa || "La empresa"} busca ${d.puesto || "personal"}${d.ubicacion ? ` en ${d.ubicacion}` : ""}.`,
    [d.modalidad, d.jornada].filter(Boolean).join(", ") + (d.horario ? `, ${d.horario}.` : "."),
    sal && `Salario: ${sal}.`,
    req.length > 0 && `Requisitos: ${req.join("; ")}.`,
    d.correo.trim() && `Envía tu CV a ${d.correo.trim()}.`,
    d.whatsapp.replace(/\D/g, "").length >= 10 && `WhatsApp: ${whatsappBonito(d.whatsapp)}.`,
  ].filter(Boolean).join(" ").replace(/\s+\./g, ".").trim();
}

export const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "vacante";

// ---------- Desde el panel de empresa: «Crear flyer de esta vacante» ----------
const CLAVE_DESDE = "enlace:flyer:desde";
export type DesdeVacante = { datos: Partial<Datos>; logoUrl?: string; fotoUrl?: string; vacante: string; formato?: FormatoId };

/** Guarda los datos de la vacante para que el generador los abra ya llenos (solo en esta pestaña). */
export function prepararDesdeVacante(x: DesdeVacante) {
  try { sessionStorage.setItem(CLAVE_DESDE, JSON.stringify(x)); } catch { /* sin almacenamiento */ }
}
export function tomarDesdeVacante(): DesdeVacante | null {
  try {
    const t = sessionStorage.getItem(CLAVE_DESDE);
    if (!t) return null;
    sessionStorage.removeItem(CLAVE_DESDE);
    return JSON.parse(t) as DesdeVacante;
  } catch { return null; }
}
/** Baja una imagen pública (logo o foto de la empresa) y la deja como data URL para el PNG. */
export async function imagenDeUrl(url: string, max = 1400): Promise<string | null> {
  try {
    const blob = await (await fetch(url)).blob();
    if (!blob.type.startsWith("image/")) return null;
    return await leerImagen(new File([blob], "img", { type: blob.type }), max);
  } catch { return null; }
}
