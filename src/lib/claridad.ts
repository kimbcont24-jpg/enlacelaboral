import type { Vacante } from "@/lib/vacantes";

export type Claridad = { nivel: "Alta" | "Media" | "Baja"; puntos: number; total: number; tiene: string[]; falta: string[] };

/**
 * Índice de claridad: cuánta información útil trae la vacante.
 * Se calcula con lo que la vacante realmente dice; no es una opinión sobre la empresa.
 */
export function claridad(job: Vacante): Claridad {
  const criterios: [string, boolean][] = [
    ["Salario publicado", job.salarioMin > 0],
    ["Empresa identificada", job.empresa !== "Empresa no indicada"],
    ["Requisitos claros", job.requisitos.length > 0],
    ["Funciones u horario", job.descripcion.trim().length > 20],
    ["Cómo aplicar", job.aplicar.trim().length > 0 || job.fuente === "Enlace Laboral" || job.fuente === "Publicada por la empresa"],
    // El flyer original guardado también es una fuente que la persona puede ver y comprobar.
    ["Fuente verificable", job.fuenteUrl.trim().length > 0 || !!job.imagen?.trim() || job.fuente === "Publicada por la empresa"],
  ];
  const tiene = criterios.filter(([, ok]) => ok).map(([n]) => n);
  const falta = criterios.filter(([, ok]) => !ok).map(([n]) => n);
  const puntos = tiene.length;
  const nivel = puntos >= 5 ? "Alta" : puntos >= 3 ? "Media" : "Baja";
  return { nivel, puntos, total: criterios.length, tiene, falta };
}

/** Vacante con los 6 criterios completos: lleva el sello «Vacante clara». Mide información, no la empresa. */
export const esClara = (job: Vacante) => { const c = claridad(job); return c.puntos === c.total; };
export const SELLO_CLARA = "Vacante clara";

export const esNueva = (job: Vacante) => Date.now() - new Date(job.creado).getTime() < 24 * 3600 * 1000;

const MESES: Record<string, number> = { enero: 0, febrero: 1, marzo: 2, abril: 3, mayo: 4, junio: 5, julio: 6, agosto: 7, septiembre: 8, setiembre: 8, octubre: 9, noviembre: 10, diciembre: 11 };
const DIA = 864e5;

/**
 * Fecha límite que la propia vacante indica («Fecha límite: 15 de diciembre de 2026», «hasta el 11 de diciembre»,
 * «Fecha límite para aplicar: 02/12/2026»). Si el texto no la dice, devuelve null (nunca se inventa).
 * Sin año: se toma el año de publicación (o el siguiente si la fecha ya quedó atrás al publicarse).
 */
export function fechaLimite(job: Pick<Vacante, "descripcion" | "creado">): Date | null {
  const txt = job.descripcion ?? "";
  // Solo frases que hablan del plazo para aplicar; «cierres contables» o «hasta el mediodía» no cuentan.
  const m = txt.match(/(?:fecha\s+l[ií]mite[^.:\n]{0,40}|plazo\s+(?:para\s+\w+|de\s+recepci[oó]n)[^.:\n]{0,30}|(?:recibiremos|recibimos|aplicar|aplica|postular|enviar|env[ií]a|depositar)[^.\n]{0,40}?hasta\s+el|v[aá]lid[ao]\s+hasta(?:\s+el)?|cierra\s+el|cierre\s+de\s+(?:la\s+)?convocatoria[^.:\n]{0,20}|^\s*hasta\s+el)\s*:?\s*(?:el\s+)?(?:(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo),?\s+)?(\d{1,2})(?:\s+de\s+(\p{L}+)(?:\s+(?:de|del)\s+(\d{4}))?|\s*[/-]\s*(\d{1,2})(?:\s*[/-]\s*(\d{2,4}))?)/imu)
    ?? txt.match(/hasta\s+el\s+(?:(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo),?\s+)?(\d{1,2})\s+de\s+(\p{L}+)(?:\s+(?:de|del)\s+(\d{4}))?(?=[\s.,;]+(?:a\s+trav[eé]s|por|v[ií]a|en\s+el\s+portal|para\s+(?:aplicar|postular|enviar)|al\s+correo|\.|,|$))/imu);
  if (!m) return null;
  const dia = Number(m[1]);
  let mes: number | undefined; let anio: number | undefined;
  if (m[2]) { mes = MESES[m[2].toLowerCase()]; anio = m[3] ? Number(m[3]) : undefined; }
  else if (m[4]) { mes = Number(m[4]) - 1; anio = m[5] ? Number(m[5].length === 2 ? `20${m[5]}` : m[5]) : undefined; }
  if (mes === undefined || mes < 0 || mes > 11 || dia < 1 || dia > 31) return null;
  const pub = new Date(job.creado);
  let y = anio ?? pub.getFullYear();
  // Hora RD: la vacante cierra al final de ese día (23:59 en UTC-4 = 03:59 UTC del día siguiente).
  let f = new Date(Date.UTC(y, mes, dia + 1, 3, 59));
  if (!anio && f.getTime() < pub.getTime() - DIA) f = new Date(Date.UTC(++y, mes, dia + 1, 3, 59));
  // Fechas absurdas (más de 1 año después de publicada o antes de publicarse) se ignoran.
  if (f.getTime() > pub.getTime() + 370 * DIA || f.getTime() < pub.getTime() - 2 * DIA) return null;
  return f;
}

/**
 * Cuándo deja de recibir candidatos: la fecha límite que dice la empresa o, si no la dice, 30 días después de publicada
 * (lo que dura visible en Enlace). `deLaEmpresa` distingue las dos para no presentar una estimación como dato.
 */
export function cierreDe(job: Pick<Vacante, "descripcion" | "creado">): { fecha: Date; deLaEmpresa: boolean } {
  const f = fechaLimite(job);
  const visible = new Date(new Date(job.creado).getTime() + 30 * DIA);
  if (f && f.getTime() <= visible.getTime()) return { fecha: f, deLaEmpresa: true };
  return { fecha: visible, deLaEmpresa: false };
}

/** Días que le quedan: hasta la fecha límite de la empresa o, si no la indica, 30 desde que se publicó. */
export const diasRestantes = (job: Pick<Vacante, "creado"> & Partial<Pick<Vacante, "descripcion">>) =>
  Math.max(0, Math.ceil((cierreDe({ creado: job.creado, descripcion: job.descripcion ?? "" }).fecha.getTime() - Date.now()) / DIA));
/** Pasó la fecha límite o más de 30 días publicada: puede que la empresa ya no reciba candidatos. */
export const yaVencio = (job: Pick<Vacante, "creado"> & Partial<Pick<Vacante, "descripcion">>) => diasRestantes(job) <= 0;

const fechaCorta = (f: Date) => f.toLocaleDateString("es-DO", { day: "numeric", month: "short", timeZone: "America/Santo_Domingo" }).replace(".", "");

/** «Cierra el 15 dic» (la empresa lo dice), «Visible hasta el 3 ene» (estimado), «Cierra hoy», «Ya cerró el 2 dic». */
export const venceTexto = (job: Pick<Vacante, "creado"> & Partial<Pick<Vacante, "descripcion">>) => {
  const { fecha, deLaEmpresa } = cierreDe({ creado: job.creado, descripcion: job.descripcion ?? "" });
  const d = diasRestantes(job);
  if (d <= 0) return deLaEmpresa ? `Ya cerró el ${fechaCorta(fecha)}` : "Ya venció";
  if (d === 1) return deLaEmpresa ? "Cierra hoy" : "Vence mañana";
  return deLaEmpresa ? `Cierra el ${fechaCorta(fecha)}` : `Visible hasta el ${fechaCorta(fecha)}`;
};

/**
 * Verificación: cuándo se comprobó por última vez que la vacante sigue abierta.
 * `fresca` (≤ 7 días) se muestra en verde; más vieja, en tono de precaución.
 */
export function verificacion(job: Pick<Vacante, "creado" | "fuente"> & Partial<Pick<Vacante, "verificada">>): { texto: string; corto: string; fresca: boolean; quien: string } {
  const f = new Date(job.verificada || job.creado);
  const dias = Math.max(0, Math.floor((Date.now() - f.getTime()) / DIA));
  const cuando = dias === 0 ? "hoy" : dias === 1 ? "ayer" : `hace ${dias} días`;
  const empresa = job.fuente === "Publicada por la empresa";
  return {
    texto: `${empresa ? "Confirmada por la empresa" : "Verificada por Enlace"} ${cuando}`,
    corto: `Verificada ${cuando}`,
    fresca: dias <= 7,
    quien: empresa ? "La empresa la publicó o renovó desde su panel." : "Enlace revisó la fuente original y confirmó que estaba abierta.",
  };
}

export const NIVELES = ["Primer empleo", "Operativo / técnico", "Profesional", "Gerencial"] as const;
/** Nivel aproximado, deducido del título y la experiencia pedida. No es un dato que la empresa haya declarado. */
export function nivelDe(job: Pick<Vacante, "titulo" | "experiencia">): (typeof NIVELES)[number] {
  const t = job.titulo.toLowerCase();
  if (/gerente|director|directora|jefe|jefa|encargad|head of|líder|lider|coordinador|coordinadora|supervisor|supervisora/.test(t)) return "Gerencial";
  if (job.experiencia === "Sin experiencia") return "Primer empleo";
  if (/t[eé]cnic|operari|operador|auxiliar|ayudante|mensajer|chofer|conductor|repartidor|cajer|vendedor|promotor|almacen|empacador|despachador|montacargas|estibador|seguridad|vigilan|guardi[aá]n|limpieza|conserje|camarist|camarer|pasiller|houseman|steward|botones|ama de llaves|lavander|jardiner|pintor|carpinter|plomer|alba[nñ]il|mec[aá]nic|electricist|soldador|cociner|panader|reposter|carnicer|mesero|mesera|bartender|barista|asistente|recepcion|digitador|teleoperador|agente de (servicio|call|ventas)|personal de/.test(t)) return "Operativo / técnico";
  return "Profesional";
}
