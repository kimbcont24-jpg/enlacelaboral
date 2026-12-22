import { supabase } from "@/integrations/supabase/client";

/**
 * Enlace Emprende (21 dic 2026) · idea de Kim: que Enlace conecte TODO, también a los independientes y
 * microempresarios que no contratan a nadie pero le venden a empresas (catering, uniformes, foto, talleres…).
 * No es un directorio de oficios para el barrio: es la vitrina donde las EMPRESAS encuentran proveedores confiables.
 *
 * Interruptor de lanzamiento: en false todas las páginas muestran «Muy pronto» (noindex) y no hay enlaces públicos.
 * Vista previa completa con ?vista=1 en cualquier página de /emprende. Para lanzarla: cambiar a true.
 */
import { VITRINA_ACTIVA } from "./vitrina-flag";
export { VITRINA_ACTIVA };

/** Kim (21 dic 2026): todo gratis para darlo a conocer; el freemium empieza en abril. */
export const GRATIS_HASTA = "31 de marzo de 2027";

export const PRECIO_PRO = 590;

export const NOMBRE_VITRINA = "Enlace Emprende";

/** Mantiene ?vista=1 al moverse entre páginas mientras la sección está oculta. */
export const conVista = (ruta: string, vista?: string) => (VITRINA_ACTIVA || vista !== "1" ? ruta : `${ruta}${ruta.includes("?") ? "&" : "?"}vista=1`);

/** Un solo color de detalle en toda la sección (Kim, 21 dic: «demasiados colores»). */
const AZUL = "#2f6bff";

export type Categoria = { id: string; nombre: string; corto: string; ejemplos: string; color: string };

/** Lo que Gestión Humana y las empresas le compran a independientes, mes tras mes. */
export const CATEGORIAS: Categoria[] = [
  { id: "celebraciones", nombre: "Celebraciones y detalles", corto: "Celebraciones", ejemplos: "Bizcochos, regalos, canastas, flores, decoración", color: AZUL },
  { id: "comida", nombre: "Comida para la oficina", corto: "Comida", ejemplos: "Almuerzos, catering, desayunos, coffee break", color: AZUL },
  { id: "uniformes", nombre: "Uniformes, bordado e impresión", corto: "Uniformes", ejemplos: "Polos, bordados, carnets, rótulos, promocionales", color: AZUL },
  { id: "foto", nombre: "Foto, video y contenido", corto: "Foto y video", ejemplos: "Eventos, fotos del equipo, videos de marca empleadora", color: AZUL },
  { id: "talleres", nombre: "Talleres, capacitación y bienestar", corto: "Talleres", ejemplos: "Facilitadores, coaches, psicología, pausas activas", color: AZUL },
  { id: "digital", nombre: "Diseño, redes y páginas web", corto: "Digital", ejemplos: "Logos, artes, manejo de redes, páginas web", color: AZUL },
  { id: "eventos", nombre: "Eventos, sonido y montaje", corto: "Eventos", ejemplos: "Sonido, animación, montaje, team building", color: AZUL },
  { id: "local", nombre: "Limpieza, mantenimiento y fumigación", corto: "Mantenimiento", ejemplos: "Limpieza profunda, aires, plomería, fumigación", color: AZUL },
  { id: "oficina", nombre: "Contabilidad, trámites y legal", corto: "Trámites", ejemplos: "Contabilidad, nómina, trámites DGII y TSS, notaría", color: AZUL },
  { id: "tecnologia", nombre: "Tecnología y soporte", corto: "Tecnología", ejemplos: "Computadoras, redes, cámaras, soporte técnico", color: AZUL },
  { id: "transporte", nombre: "Transporte y mensajería", corto: "Transporte", ejemplos: "Mensajería, transporte de personal, mudanzas", color: AZUL },
  { id: "especializados", nombre: "Seguridad (SST), ingeniería y certificaciones", corto: "Especializados", ejemplos: "Seguridad y salud en el trabajo, ingeniería, gestión ambiental, normas ISO", color: AZUL },
];

/** Sectores donde el proveedor tiene experiencia (y donde trabaja la empresa que pide). */
export const SECTORES = [
  { id: "electrico", nombre: "Eléctrico y energía" }, { id: "construccion", nombre: "Construcción" }, { id: "manufactura", nombre: "Manufactura y zonas francas" },
  { id: "turismo", nombre: "Hoteles y turismo" }, { id: "salud", nombre: "Salud" }, { id: "alimentos", nombre: "Alimentos y bebidas" },
  { id: "comercio", nombre: "Comercio" }, { id: "logistica", nombre: "Logística y transporte" }, { id: "banca", nombre: "Banca y seguros" },
  { id: "mineria", nombre: "Minería" }, { id: "servicios", nombre: "Oficinas y call centers" }, { id: "estado", nombre: "Instituciones del Estado" },
] as const;
export const nombreSector = (id: string) => SECTORES.find((s) => s.id === id)?.nombre ?? id;

/** Registros oficiales. El proveedor dice cuáles tiene; solo cuentan como revisados cuando Enlace ve el documento (registros_ok). */
export const REGISTROS = [
  { id: "dghsi", nombre: "Higiene y Seguridad Industrial (Ministerio de Trabajo)", corto: "Higiene y Seguridad" },
  { id: "codia", nombre: "CODIA (ingeniería y arquitectura)", corto: "CODIA" },
  { id: "ambiente", nombre: "Ministerio de Medio Ambiente", corto: "Medio Ambiente" },
  { id: "infotep", nombre: "INFOTEP (capacitación)", corto: "INFOTEP" },
  { id: "abogados", nombre: "Colegio de Abogados", corto: "Colegio de Abogados" },
  { id: "contadores", nombre: "Instituto de Contadores (ICPARD)", corto: "ICPARD" },
  { id: "iso", nombre: "Certificación en normas ISO", corto: "ISO" },
  { id: "estado", nombre: "Proveedor del Estado", corto: "Proveedor del Estado" },
  { id: "otro", nombre: "Otro registro o licencia", corto: "Otro registro" },
] as const;
export const nombreRegistro = (id: string) => REGISTROS.find((r) => r.id === id)?.nombre ?? id;
export const registroCorto = (id: string) => REGISTROS.find((r) => r.id === id)?.corto ?? id;

/** Categorías donde pedir sector y registros es lo normal (en las demás van opcionales y sin destacar). */
export const PIDE_REGISTRO = new Set(["especializados", "oficina", "talleres", "local"]);

export const categoria = (id: string) => CATEGORIAS.find((c) => c.id === id) ?? CATEGORIAS[0]!;

export type SelloId = "verificado" | "factura" | "registro" | "responde" | "recomendado" | "fundador" | "inclusivo" | "pro";

/** Los sellos se ganan; los pone el equipo de Enlace (menos «Pro», que es el plan). */
export const SELLOS: { id: SelloId; nombre: string; que: string; color: string }[] = [
  { id: "verificado", nombre: "Identidad verificada", que: "Enlace revisó su cédula o RNC y habló con la persona.", color: AZUL },
  { id: "factura", nombre: "Factura con comprobante", que: "Puede emitir comprobante fiscal: Compras sí le puede pagar.", color: AZUL },
  { id: "registro", nombre: "Registro oficial revisado", que: "Enlace vio el documento de al menos un registro. En la ficha se ve cuál.", color: AZUL },
  { id: "responde", nombre: "Responde rápido", que: "Contesta a las empresas el mismo día.", color: AZUL },
  { id: "recomendado", nombre: "Recomendado por empresas", que: "Empresas que lo contrataron lo recomiendan.", color: AZUL },
  { id: "inclusivo", nombre: "Compra con impacto", que: "Emprendimiento de una persona con discapacidad o neurodivergente.", color: AZUL },
  { id: "fundador", nombre: "Proveedor fundador", que: "De los primeros 100 en creer en Enlace Emprende.", color: AZUL },
  { id: "pro", nombre: "Emprende Pro", que: "Aparece primero en su categoría.", color: AZUL },
];
export const sello = (id: string) => SELLOS.find((s) => s.id === id);

/** El calendario de Gestión Humana en RD: lo que las empresas compran según el mes. */
export const CALENDARIO: { mes: number; momento: string; idea: string; cats: string[] }[] = [
  { mes: 0, momento: "Arranque del año", idea: "Kick-off, metas y la primera reunión con desayuno.", cats: ["comida", "talleres", "uniformes"] },
  { mes: 1, momento: "San Valentín y Mes de la Patria", idea: "El Día del Amor y la Amistad, y el 27 de febrero.", cats: ["celebraciones", "comida", "eventos"] },
  { mes: 2, momento: "Día Internacional de la Mujer", idea: "8 de marzo: detalles, talleres y fotos del equipo.", cats: ["celebraciones", "talleres", "foto"] },
  { mes: 3, momento: "Día de la Secretaria", idea: "Finales de abril: almuerzo, regalo y reconocimiento.", cats: ["celebraciones", "comida"] },
  { mes: 4, momento: "Día de las Madres", idea: "Último domingo de mayo: el detalle que más se agradece.", cats: ["celebraciones", "foto", "eventos"] },
  { mes: 5, momento: "Mitad de año", idea: "Evaluaciones, capacitación y renovar uniformes.", cats: ["talleres", "uniformes", "digital"] },
  { mes: 6, momento: "Día de los Padres", idea: "Último domingo de julio: detalles y un buen almuerzo.", cats: ["celebraciones", "comida"] },
  { mes: 7, momento: "Aniversarios y vacaciones", idea: "Celebrar a la empresa y preparar el último trimestre.", cats: ["eventos", "foto", "digital"] },
  { mes: 8, momento: "Regreso a clases y bienestar", idea: "Útiles para los hijos del personal y salud mental.", cats: ["talleres", "celebraciones"] },
  { mes: 9, momento: "Octubre rosa", idea: "Charlas de prevención, lazos y fotos con propósito.", cats: ["talleres", "uniformes", "foto"] },
  { mes: 10, momento: "Se viene la Navidad", idea: "Cotiza ya: canastas, regalos y la fiesta se agotan.", cats: ["celebraciones", "eventos", "comida"] },
  { mes: 11, momento: "Fiesta de Navidad", idea: "La fiesta, el angelito, las canastas y el cierre del año.", cats: ["eventos", "celebraciones", "comida"] },
];

/** Los próximos 3 momentos a partir de hoy. */
export function proximosMomentos(hoy = new Date()) {
  const m = hoy.getMonth();
  return [0, 1, 2].map((k) => CALENDARIO[(m + k) % 12]!);
}

export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export type Proveedor = {
  slug: string; nombre_comercial: string; categoria: string; servicios: string; descripcion: string | null; provincia: string;
  cubre_todo_pais: boolean; desde_precio: number | null; unidad_precio: string | null; whatsapp: string; instagram: string | null; web: string | null;
  emite_factura: boolean; inclusivo: boolean; clientes: string | null; portafolio: string | null; tiempo_respuesta: string | null;
  sellos: string[]; plan: "gratis" | "pro"; fundador: boolean; indice: number; desde: string; ejemplo?: boolean;
  sectores?: string[]; registros?: string[]; registros_ok?: string[];
};

/** Mismo cálculo que public.vitrina_indice (para la vista previa mientras la persona llena su ficha). */
export function indiceDe(p: Pick<Proveedor, "sellos" | "emite_factura" | "portafolio" | "instagram" | "web" | "descripcion" | "desde_precio">) {
  const s = new Set(p.sellos);
  const partes = [
    { t: "Identidad verificada", v: s.has("verificado") ? 30 : 0, max: 30 },
    { t: "Puede facturar", v: (p.emite_factura ? 15 : 0) + (s.has("factura") ? 5 : 0), max: 20 },
    { t: "Muestra su trabajo", v: p.portafolio || p.instagram || p.web ? 15 : 0, max: 15 },
    { t: "Responde rápido", v: s.has("responde") ? 15 : 0, max: 15 },
    { t: "Recomendado por empresas", v: s.has("recomendado") ? 20 : 0, max: 20 },
    { t: "Ficha completa y precio claro", v: ((p.descripcion ?? "").length >= 80 ? 5 : 0) + (p.desde_precio != null ? 5 : 0), max: 10 },
  ];
  return { total: Math.min(100, partes.reduce((a, b) => a + b.v, 0)), partes };
}

export const rd = (n: number) => `RD$${n.toLocaleString("es-DO")}`;

/** Ejemplos ilustrativos (negocios inventados) para que se entienda la vitrina mientras no hay aprobados. */
export const EJEMPLOS: Proveedor[] = [
  { slug: "ejemplo-dulce-oficina", nombre_comercial: "Dulce Oficina", categoria: "celebraciones", servicios: "Bizcochos personalizados, cupcakes y mesas de dulces para cumpleaños del personal", descripcion: "Repostería para empresas: hacemos el bizcocho del mes con los cumpleañeros y entregamos en tu oficina.", provincia: "Distrito Nacional", cubre_todo_pais: false, desde_precio: 1800, unidad_precio: "por bizcocho", whatsapp: "", instagram: "@dulceoficina", web: null, emite_factura: true, inclusivo: false, clientes: "Una aseguradora y dos call centers", portafolio: null, tiempo_respuesta: "El mismo día", sellos: ["verificado", "factura", "responde", "recomendado", "fundador"], plan: "pro", fundador: true, indice: 100, desde: "", ejemplo: true },
  { slug: "ejemplo-bordados-del-cibao", nombre_comercial: "Bordados del Cibao", categoria: "uniformes", servicios: "Polos, camisas y gorras bordadas con el logo de tu empresa", descripcion: "Taller familiar en Santiago. Pedidos desde 12 piezas y entrega a todo el país.", provincia: "Santiago", cubre_todo_pais: true, desde_precio: 450, unidad_precio: "por polo bordado", whatsapp: "", instagram: "@bordadoscibao", web: null, emite_factura: true, inclusivo: false, clientes: "Zona franca de Santiago", portafolio: null, tiempo_respuesta: "En 24 horas", sellos: ["verificado", "factura", "fundador"], plan: "gratis", fundador: true, indice: 75, desde: "", ejemplo: true },
  { slug: "ejemplo-lente-humano", nombre_comercial: "Lente Humano", categoria: "foto", servicios: "Fotos del equipo, retratos para LinkedIn y videos de marca empleadora", descripcion: null, provincia: "Santo Domingo", cubre_todo_pais: true, desde_precio: 6500, unidad_precio: "por sesión", whatsapp: "", instagram: "@lentehumano", web: null, emite_factura: false, inclusivo: true, clientes: null, portafolio: null, tiempo_respuesta: "El mismo día", sellos: ["verificado", "responde", "inclusivo"], plan: "gratis", fundador: false, indice: 65, desde: "", ejemplo: true },
  { slug: "ejemplo-pausa-viva", nombre_comercial: "Pausa Viva", categoria: "talleres", servicios: "Talleres de manejo del estrés, pausas activas y bienestar emocional", descripcion: "Psicóloga y facilitadora certificada. Talleres de 1 a 4 horas en tu empresa o en línea.", provincia: "Distrito Nacional", cubre_todo_pais: true, desde_precio: 12000, unidad_precio: "por taller", whatsapp: "", instagram: null, web: "pausaviva.do", emite_factura: true, inclusivo: false, clientes: "Banca y salud", portafolio: null, tiempo_respuesta: "En 24 horas", sellos: ["verificado", "factura", "recomendado"], plan: "pro", fundador: false, indice: 95, desde: "", ejemplo: true },
  { slug: "ejemplo-sabor-de-casa", nombre_comercial: "Sabor de Casa", categoria: "comida", servicios: "Almuerzos para el personal, desayunos de reunión y coffee break", descripcion: null, provincia: "Santo Domingo", cubre_todo_pais: false, desde_precio: 275, unidad_precio: "por almuerzo", whatsapp: "", instagram: "@sabordecasard", web: null, emite_factura: false, inclusivo: false, clientes: null, portafolio: null, tiempo_respuesta: "El mismo día", sellos: ["responde"], plan: "gratis", fundador: false, indice: 35, desde: "", ejemplo: true },
  { slug: "ejemplo-pixel-caribe", nombre_comercial: "Pixel Caribe", categoria: "digital", servicios: "Artes para redes, presentaciones y páginas web para empresas", descripcion: null, provincia: "La Romana", cubre_todo_pais: true, desde_precio: 3500, unidad_precio: "por paquete de artes", whatsapp: "", instagram: "@pixelcaribe", web: null, emite_factura: false, inclusivo: true, clientes: null, portafolio: null, tiempo_respuesta: "En 24 horas", sellos: ["verificado", "inclusivo", "fundador"], plan: "gratis", fundador: true, indice: 50, desde: "", ejemplo: true },
  { slug: "ejemplo-prevencion-segura", nombre_comercial: "Prevención Segura", categoria: "especializados", servicios: "Programas de seguridad y salud en el trabajo, evaluación de riesgos y comités mixtos", descripcion: "Equipo de prevención para empresas de energía y construcción: diagnóstico, programa, capacitación y seguimiento.", provincia: "Santo Domingo", cubre_todo_pais: true, desde_precio: null, unidad_precio: null, whatsapp: "", instagram: null, web: null, emite_factura: true, inclusivo: false, clientes: "Empresas eléctricas y constructoras", portafolio: null, tiempo_respuesta: "En 24 horas", sellos: ["registro", "verificado", "factura"], plan: "gratis", fundador: false, indice: 55, desde: "", ejemplo: true, sectores: ["electrico", "construccion"], registros: ["dghsi", "iso"], registros_ok: ["dghsi"] },
];

/** Pedidos de muestra (anónimos) para la pizarra: así se ve lo que las empresas buscan. */
export const PEDIDOS_MUESTRA = [
  { cat: "celebraciones", t: "80 bizcochitos para el cumpleaños del mes", lugar: "Distrito Nacional", cuando: "En 10 días", sector: "Call center" },
  { cat: "uniformes", t: "120 polos bordados para personal de tienda", lugar: "Santiago", cuando: "Este mes", sector: "Retail" },
  { cat: "talleres", t: "Taller de manejo del estrés para 30 supervisores", lugar: "Santo Domingo", cuando: "Próximo mes", sector: "Zona franca" },
  { cat: "foto", t: "Fotos del equipo para la página de empleos", lugar: "La Altagracia", cuando: "En 2 semanas", sector: "Hotel" },
  { cat: "eventos", t: "Sonido y animación para fiesta de 200 personas", lugar: "Distrito Nacional", cuando: "Diciembre", sector: "Banca" },
  { cat: "comida", t: "Almuerzo diario para 25 personas", lugar: "Santo Domingo Oeste", cuando: "Desde ya", sector: "Logística" },
  { cat: "especializados", t: "Proveedor de seguridad y salud en el trabajo, con registro oficial", lugar: "Santo Domingo", cuando: "Este mes", sector: "Construcción" },
];

export type Opinion = { recomienda: boolean; comentario: string | null; fecha: string; empresa: string | null };
export async function opinionesDe(slug: string): Promise<Opinion[]> {
  const { data } = await supabase.rpc("emprende_opiniones_de" as never, { p_slug: slug } as never);
  return Array.isArray(data) ? (data as unknown as Opinion[]) : [];
}

export async function proveedoresPublicos(): Promise<Proveedor[]> {
  const { data, error } = await supabase.rpc("vitrina_publicos" as never);
  if (error || !Array.isArray(data)) return [];
  return data as unknown as Proveedor[];
}

export type Inscripcion = {
  nombre_comercial: string; responsable: string; categoria: string; servicios: string; descripcion: string; provincia: string; cubre_todo_pais: boolean;
  desde_precio: string; unidad_precio: string; whatsapp: string; correo: string; instagram: string; web: string; documento: string;
  emite_factura: boolean; inclusivo: boolean; clientes: string; portafolio: string; tiempo_respuesta: string; acepta_terminos: boolean;
  sectores: string[]; registros: string[]; registro_detalle: string;
};

export const inscripcionVacia: Inscripcion = {
  nombre_comercial: "", responsable: "", categoria: "", servicios: "", descripcion: "", provincia: "", cubre_todo_pais: false,
  desde_precio: "", unidad_precio: "", whatsapp: "", correo: "", instagram: "", web: "", documento: "",
  emite_factura: false, inclusivo: false, clientes: "", portafolio: "", tiempo_respuesta: "", acepta_terminos: false,
  sectores: [], registros: [], registro_detalle: "",
};

export const TIEMPOS = ["El mismo día", "En 24 horas", "En 2 o 3 días"] as const;

const errores: Record<string, string> = {
  acepta_terminos: "Falta aceptar los términos.",
  nombre: "Escribe el nombre de tu negocio.",
  repetido: "Ya recibimos una inscripción con ese WhatsApp hoy. Te escribimos pronto.",
  limite: "Ya recibimos varios pedidos tuyos hoy. Te contactamos pronto.",
};
const mensaje = (e: { message?: string } | null) => {
  const m = e?.message ?? "";
  return Object.entries(errores).find(([k]) => m.includes(k))?.[1] ?? "No se pudo enviar. Revisa los datos e intenta otra vez.";
};

export async function inscribir(f: Inscripcion): Promise<{ ok: true; slug: string; fundador: boolean; publicada: boolean } | { ok: false; error: string }> {
  const { data, error } = await supabase.rpc("vitrina_inscribir" as never, { p: f } as never);
  if (error) return { ok: false, error: mensaje(error) };
  const d = data as unknown as { slug: string; fundador: boolean; estado?: string };
  return { ok: true, slug: d.slug, fundador: d.fundador, publicada: d.estado === "aprobado" };
}

export type Pedido = {
  empresa: string; contacto: string; correo: string; whatsapp: string; categoria: string; necesita: string; cantidad: string;
  para_cuando: string; provincia: string; presupuesto: string; ocasion: string; sector: string; registro: string; acepta_terminos: boolean;
};

export const pedidoVacio: Pedido = { empresa: "", contacto: "", correo: "", whatsapp: "", categoria: "", necesita: "", cantidad: "", para_cuando: "", provincia: "", presupuesto: "", ocasion: "", sector: "", registro: "", acepta_terminos: false };

export async function pedir(p: Pedido): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await supabase.rpc("vitrina_pedir" as never, { p } as never);
  return error ? { ok: false, error: mensaje(error) } : { ok: true };
}

export function contar(slug: string, tipo: "vista" | "contacto") {
  void supabase.rpc("vitrina_contar" as never, { p_slug: slug, p_tipo: tipo } as never);
}

export function enlaceWhatsApp(p: Pick<Proveedor, "whatsapp" | "nombre_comercial">) {
  let n = p.whatsapp.replace(/\D/g, "");
  if (n.length === 10) n = `1${n}`;
  const t = `Hola, ${p.nombre_comercial}. Te encontré en ${NOMBRE_VITRINA} (enlacelaboralrd.com). Quiero una cotización para mi empresa.`;
  return `https://wa.me/${n}?text=${encodeURIComponent(t)}`;
}

export const CONSENTIMIENTO_PROVEEDOR =
  "Autorizo a Enlace Laboral a publicar mi ficha en Enlace Emprende (nombre comercial, servicios, provincia, precios de referencia, sectores, registros que digo tener, redes y WhatsApp) para que empresas me contacten, y a enviarme por correo los pedidos que encajen (puedo dejar de recibirlos cuando quiera). Mi cédula o RNC y mis números de registro son privados: solo se usan para verificarme y nunca se publican. Puedo pedir que oculten o borren mi ficha cuando quiera.";

export const CONSENTIMIENTO_PEDIDO =
  "Autorizo a Enlace Laboral a compartir mi pedido y mi contacto con hasta 3 proveedores de Enlace Emprende que encajen, solo para cotizar lo que pedí, y a escribirme sobre este pedido.";
