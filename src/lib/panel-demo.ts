import { ponerDesvio } from "@/integrations/supabase/client";

/**
 * La demo del panel de empresas (/panel?demo=1): una empresa inventada con candidatos inventados.
 *
 * Es el panel de verdad, sin copiar ni una pantalla: lo que cambia es quién contesta. Mientras la demo está abierta,
 * todas las llamadas a la base de datos se quedan en este archivo (ver `ponerDesvio` en el cliente de Supabase), así que
 * se puede contratar, descartar y publicar sin guardar ni enviar nada. Al cerrarla, todo se borra.
 * Se descarga solo cuando alguien abre la demo.
 */

const UID = "00000000-0000-4000-8000-000000000001";
const EMPRESA = "00000000-0000-4000-8000-0000000000e1";
export const SESION_DEMO = { id: UID, correo: "rrhh@example.com" };

type Fila = Record<string, unknown> & { id?: string };
type Base = Record<string, Fila[]>;
const DIA = 864e5;
const hace = (dias: number, horas = 0) => new Date(Date.now() - dias * DIA - horas * 36e5).toISOString();
const cita = (dias: number, hora: number) => { const d = new Date(); d.setDate(d.getDate() + dias); d.setHours(hora, 0, 0, 0); return d.toISOString(); };
const vid = (n: number) => `00000000-0000-4000-8000-0000000001${String(n).padStart(2, "0")}`;
const cid = (n: number) => `00000000-0000-4000-8000-0000000002${String(n).padStart(2, "0")}`;

const cv = (nombre: string, puesto: string, contacto: string, resumen: string, trabajos: [string, string[]][], formacion: string[], habilidades: string) =>
  [`${nombre} · ${puesto}`, contacto, `\n${resumen}`, `\nExperiencia\n${trabajos.map(([t, l]) => `• ${t}${l.map((x) => `\n  - ${x}`).join("")}`).join("\n")}`, `\nFormación\n${formacion.map((x) => `• ${x}`).join("\n")}`, `\nHabilidades: ${habilidades}`].join("\n");

function crearBase(): Base {
  const vacante = (n: number, titulo: string, area: string, provincia: string, min: number, max: number | null, dias: number, estado: string, requisitos: string[], descripcion: string, extra: Fila = {}): Fila => ({
    id: vid(n), titulo, area, provincia, modalidad: "Presencial", tipo: "Tiempo completo", experiencia: "1-3 años", salario_min: min, salario_max: max, descripcion, requisitos,
    etiquetas: ["m:empresa:Ferretería Ejemplo", "m:fuente:Publicada por la empresa"], estado, created_at: hace(dias), verificada_at: null, destacada: false, destacada_hasta: null, preguntas: [], owner_id: UID, empresa_id: EMPRESA, ...extra,
  });
  const PREGUNTA = "¿Puedes empezar en las próximas dos semanas?";
  const persona = (n: number, vac: number, nombre: string, contacto: string, dias: number, horas: number, mensaje: string, etapa = "nuevo", extra: Fila = {}): Fila => ({
    candidato_id: null, id: cid(n), vacante_id: vid(vac), nombre, contacto, mensaje, created_at: hace(dias, horas), etapa, nota: null, etapa_at: etapa === "nuevo" ? null : hace(Math.max(0, dias - 1)), puntaje: null,
    entrevista_at: null, entrevista_lugar: null, historial: [], respuestas: vac === 1 ? [{ id: "q1", texto: PREGUNTA, respuesta: n === 4 ? "no" : "si", ok: n !== 4 }] : [], ...extra,
  });
  const conCv = (saludo: string, c: string) => `${saludo}\n\n--- CV ---\n${c}`;
  const escribio = (dias: number, texto: string) => ({ t: hace(dias), tipo: "mensaje", texto });
  /** Una guía de entrevista ya llena. */
  const evaluo = (dias: number, guia: string, rs: [string, number, string?][], opinion: string) => {
    const media = Math.round((rs.reduce((a, r) => a + r[1], 0) / rs.length) * 10) / 10;
    return { t: hace(dias, 3), tipo: "evaluacion", texto: `Entrevista: ${media} de 5`, eval: { guia, media, opinion, respuestas: rs.map(([c, n, nota]) => ({ c, n, ...(nota ? { nota } : {}) })) } };
  };

  return {
    empresas: [{ id: EMPRESA, owner_id: UID, nombre: "Ferretería Ejemplo", verificada: true, contacto_nombre: "Carolina Méndez", contacto_email: "rrhh@example.com", contacto_telefono: "809-555-0100", sector: "Comercio", provincia: "Santo Domingo", descripcion: "Ferretería con tres sucursales en el Gran Santo Domingo. Vendemos materiales de construcción, pintura y herramientas desde 1998, y somos un equipo de 48 personas.", sitio_web: null, plan: "gratis", plan_hasta: null, prueba_usada: false, plantillas: {}, marca: { beneficios: ["Almuerzo o comedor", "Comisiones", "Descuentos para empleados"] }, perfil_slug: null }],
    vacantes: [
      vacante(1, "Vendedor de tienda", "Ventas", "Santo Domingo", 25000, 30000, 6, "publicada", ["Bachiller", "Experiencia en ventas o servicio al cliente", "Manejo de Excel", "Facilidad para comunicarse"], "Atender a los clientes en la tienda y ayudarles a encontrar lo que buscan.\n- Asesorar sobre productos y precios\n- Mantener los estantes ordenados\n- Cumplir la meta de ventas del mes\n\nHorario: lunes a sábado, de 8:00 a. m. a 5:00 p. m.", { preguntas: [{ id: "q1", texto: PREGUNTA, tipo: "si_no", esperada: "si" }] }),
      vacante(2, "Cajera", "Ventas", "Distrito Nacional", 24000, null, 12, "publicada", ["Bachiller", "Experiencia en caja", "Manejo de efectivo"], "Cobrar con rapidez y buen trato.\n- Manejar efectivo, tarjetas y transferencias\n- Hacer el cuadre al final del turno\n- Apoyar en la tienda cuando haga falta"),
      vacante(3, "Chofer de reparto", "Logística", "Santo Domingo", 0, null, 26, "publicada", ["Licencia categoría 3", "Conocer el Gran Santo Domingo"], "Entregar materiales a clientes en la ruta del día.\n- Revisar el pedido antes de salir\n- Entregar a tiempo y cobrar cuando aplique\n- Cuidar el camión"),
      vacante(4, "Auxiliar de almacén", "Logística", "Distrito Nacional", 23000, 26000, 41, "cerrada", ["Bachiller", "Inventario"], "Recibir, ordenar y despachar mercancía en el almacén."),
    ],
    aplicaciones: [
      persona(1, 1, "Yokasta Peralta", "809-555-0101", 0, 1, conCv("Buenas tardes. Trabajé cuatro años en tiendas y me gusta atender a la gente. Vivo a 15 minutos de la sucursal.", cv("Yokasta Peralta", "Vendedora de tienda", "809-555-0101 · yokasta@example.com · Santo Domingo Este", "Vendedora con cuatro años en tiendas. Me gusta conocer el producto y explicarlo sin apuro.", [["Vendedora en Tienda Plaza Central (2022 – actualidad)", ["Atiendo entre 40 y 60 clientes al día", "Llegué a la meta 10 de los últimos 12 meses"]], ["Cajera en Supermercado La Esquina (2020 – 2022)", ["Cuadre de caja diario sin faltantes"]]], ["Bachiller, Liceo Las Américas (2019)", "Técnico en Ventas, INFOTEP (2021)"], "ventas, servicio al cliente, Excel, cuadre de caja, trabajo en equipo"))),
      persona(2, 1, "Luis Alberto Rosario", "829-555-0102", 0, 3, "Saludos, me interesa la vacante. Trabajé dos años en una ferretería en San Cristóbal y conozco de pintura, plomería y electricidad básica."),
      persona(3, 2, "Mariel Guzmán", "mariel@example.com", 0, 6, conCv("Hola, tengo experiencia en caja y puedo trabajar fines de semana.", cv("Mariel Guzmán", "Cajera", "849-555-0103 · mariel@example.com · Distrito Nacional", "Cajera con tres años de experiencia en farmacia y supermercado.", [["Cajera en Farmacia Buena Salud (2021 – actualidad)", ["Manejo de efectivo, tarjetas y seguros médicos"]]], ["Bachiller, Politécnico Loyola (2020)"], "manejo de efectivo, atención al cliente, Excel básico"))),
      persona(4, 1, "Ramón Antonio Núñez", "809-555-0104", 1, 2, "Buenas, estoy interesado."),
      persona(5, 3, "Franklin Reyes", "829-555-0105", 1, 5, conCv("Tengo licencia categoría 3 y 8 años manejando camión en la capital.", cv("Franklin Reyes", "Chofer", "829-555-0105 · Santo Domingo Norte", "Chofer con ocho años de experiencia en reparto. Récord limpio.", [["Chofer de reparto en Distribuidora del Este (2017 – actualidad)", ["Ruta diaria de 18 entregas", "Cobro contra entrega"]]], ["Bachiller, Liceo Juan Pablo Duarte (2012)"], "manejo de camión, cobros, mecánica básica"))),
      persona(6, 1, "Génesis Almonte", "849-555-0106", 2, 1, "Hola, es mi primer empleo. Terminé el bachillerato este año y aprendo rápido. Puedo ir a una entrevista cuando digan."),
      persona(7, 2, "Rosanna Ventura", "rosanna@example.com", 4, 0, ""),
      persona(8, 1, "Edwin Castillo", "829-555-0108", 3, 2, conCv("Me gustaría crecer en su empresa.", cv("Edwin Castillo", "Asesor de ventas", "829-555-0108 · edwin@example.com · Santo Domingo Oeste", "Asesor de ventas de materiales de construcción.", [["Asesor de ventas en Materiales del Sur (2019 – 2024)", ["Cartera de 60 maestros constructores", "Cotizaciones en Excel"]]], ["Estudiante de Mercadeo, UASD"], "ventas, Excel, cotizaciones, licencia de conducir")), "revision", { puntaje: 4, nota: "Conoce a muchos maestros constructores. Preguntarle por el horario del sábado.", historial: [{ t: hace(2), tipo: "etapa", texto: "Pasó a «Me interesan»" }, { t: hace(1, 5), tipo: "comentario", texto: "Conoce a muchos maestros constructores. Preguntarle por el horario del sábado.", por: "rafael" }, evaluo(1, "Ventas", [["Escuchar al cliente", 4, "Contó cómo ayudó a un maestro a corregir una lista de materiales."], ["Manejo del no", 4], ["Metas", 5, "Sabe su número: 11 de 12 meses."], ["Responsabilidad", 3, "Vive lejos: toma dos transportes."], ["Motivación", 5]], "Sabe vender materiales. Falta confirmar el sábado.")] }),
      persona(9, 2, "Laura Michelle Tejada", "809-555-0109", 5, 0, "Tengo dos años en caja y referencias.", "revision", { historial: [escribio(4, "Le escribiste por WhatsApp: pedir su CV")] }),
      persona(10, 1, "Paola Rodríguez", "829-555-0110", 5, 4, conCv("Buenos días, adjunto mi CV.", cv("Paola Rodríguez", "Vendedora", "829-555-0110 · paola@example.com · Santo Domingo", "Seis años en ventas al detalle.", [["Encargada de piso en Tiendas La Nueva (2020 – 2025)", ["Equipo de cinco vendedores", "Inventario semanal"]]], ["Bachiller (2017)"], "ventas, liderazgo, inventario, Excel")), "entrevista", { puntaje: 4, entrevista_at: cita(1, 10), entrevista_lugar: "Sucursal principal, preguntar por Carolina", nota: "Puede empezar el lunes. Pide RD$30,000.", historial: [{ t: hace(3), tipo: "entrevista", texto: "Entrevista agendada" }, escribio(3, "Le escribiste por WhatsApp: invitar a entrevista"), { t: hace(2, 6), tipo: "comentario", texto: "Puede empezar el lunes. Pide RD$30,000." }] }),
      persona(11, 2, "Nathalie Cruz", "849-555-0111", 8, 0, "Cajera con experiencia en banco.", "entrevista", { puntaje: 4, entrevista_at: cita(-1, 15), entrevista_lugar: "Llamada telefónica", historial: [{ t: hace(4), tipo: "entrevista", texto: "Entrevista agendada" }, escribio(4, "Le escribiste por WhatsApp: invitar a entrevista")] }),
      persona(12, 4, "Starlin Marte", "809-555-0112", 30, 0, "Trabajé en almacén tres años.", "contratado", { puntaje: 5, etapa_at: hace(20, 1), historial: [{ t: hace(28), tipo: "etapa", texto: "Pasó a «Me interesan»" }, { t: hace(27), tipo: "entrevista", texto: "Entrevista agendada" }, { t: hace(20, 1), tipo: "etapa", texto: "Pasó a «Contratados»" }], entrevista_at: hace(24), entrevista_lugar: "Sucursal principal" }),
      persona(14, 1, "Carlos Manuel Frías", "849-555-0114", 5, 6, conCv("Saludos. Llevo tres años vendiendo pintura y herramientas.", cv("Carlos Manuel Frías", "Vendedor", "849-555-0114 · carlos@example.com · Distrito Nacional", "Vendedor de pintura y herramientas con tres años de experiencia.", [["Vendedor en Pinturas del Caribe (2022 – 2025)", ["Mezcla de colores y asesoría en tienda"]]], ["Bachiller, Liceo Salomé Ureña (2020)"], "ventas, servicio al cliente, pintura, facilidad para comunicarse")), "entrevista", { puntaje: 4, entrevista_at: cita(-2, 11), entrevista_lugar: "Sucursal principal", historial: [{ t: hace(4), tipo: "entrevista", texto: "Entrevista agendada" }, escribio(4, "Le escribiste por WhatsApp: invitar a entrevista"), evaluo(2, "Ventas", [["Escuchar al cliente", 4, "Hace buenas preguntas antes de ofrecer."], ["Manejo del no", 3], ["Metas", 3, "No recordaba el número exacto."], ["Responsabilidad", 5, "Referencias excelentes."], ["Motivación", 4]], "Conoce el producto y es muy responsable. Le falta soltura con las metas.")] }),
      persona(15, 4, "Wilkin Peña", "829-555-0115", 34, 0, conCv("Tengo experiencia en almacén y también manejo.", cv("Wilkin Peña", "Auxiliar de almacén y chofer", "829-555-0115 · Santo Domingo Este", "Cinco años entre almacén y reparto.", [["Chofer y almacenista en Distribuidora Oriental (2019 – 2024)", ["Inventario semanal", "Ruta de reparto en el Gran Santo Domingo"]]], ["Bachiller (2016)"], "inventario, licencia categoría 3, montacargas, rutas de Santo Domingo")), "descartado", { etapa_at: hace(20), historial: [{ t: hace(20), tipo: "etapa", texto: "Pasó a «Descartados»: el puesto se cubrió", motivo: "El puesto se cubrió" }] }),
      persona(16, 2, "Yesenia Marte", "yesenia@example.com", 10, 0, "Trabajé dos años en caja. Vivo en San Pedro de Macorís.", "descartado", { etapa_at: hace(8), historial: [{ t: hace(8), tipo: "etapa", texto: "Pasó a «Descartados»" }, { t: hace(8), tipo: "motivo", texto: "Motivo: vive lejos", motivo: "Vive lejos", por: "rafael" }] }),
      persona(17, 2, "Joel Encarnación", "849-555-0117", 11, 0, "Busco empleo de cajero, con sueldo de RD$32,000 en adelante.", "descartado", { etapa_at: hace(9), historial: [{ t: hace(9), tipo: "etapa", texto: "Pasó a «Descartados»: pide más sueldo", motivo: "Pide más sueldo" }] }),
      persona(13, 4, "Pedro Julio Mejía", "829-555-0113", 33, 0, "Me interesa.", "descartado", { etapa_at: hace(25), historial: [{ t: hace(25), tipo: "etapa", texto: "Pasó a «Descartados»: poca experiencia", motivo: "Poca experiencia" }] }),
    ],
    // Lo que ya se les respondió. A Joel no hay por dónde avisarle: no dejó correo.
    respondidas: [{ id: cid(13), tipo: "descartado", estado: "enviada", cuando: hace(24) }, { id: cid(15), tipo: "descartado", estado: "enviada", cuando: hace(19) }, { id: cid(12), tipo: "contratado", estado: "enviada", cuando: hace(20) }],
    solicitudes_empresa: [],
    miembros: [{ id: "m1", email: "rafael@example.com", nombre: "Rafael Santana", estado: "activo", created_at: hace(40), soy_yo: false }],
    banco: [
      { id: "b1", nombre: "Anyelina F.", puesto: "Vendedora", area: "Ventas", nivel: "Operativo", provincia: "Santo Domingo", experiencia: "3a5", estudios: "Bachiller", habilidades: "ventas, atención al cliente, inventario, Excel", disponibilidad: "Inmediata", modalidad: "Presencial", movilidad: true, resumen: "Cuatro años vendiendo en tiendas de hogar. Me gusta explicar el producto y dar seguimiento al cliente.", desde: hace(9), coincide: 86, solicitud: null },
      { id: "b2", nombre: "José Miguel B.", puesto: "Asesor comercial", area: "Ventas", nivel: "Técnico", provincia: "Distrito Nacional", experiencia: "mas5", estudios: "Técnico", habilidades: "ventas, cotizaciones, cobros, licencia de conducir", disponibilidad: "En 15 días", modalidad: "Presencial", movilidad: false, resumen: "Vendí materiales eléctricos a constructoras durante seis años.", desde: hace(3), coincide: 74, solicitud: null },
      { id: "b3", nombre: "Katherine de los S.", puesto: "Cajera", area: "Ventas", nivel: "Operativo", provincia: "Santiago", experiencia: "1a3", estudios: "Estudiante universitario", habilidades: "caja, servicio al cliente, Excel", disponibilidad: "Inmediata", modalidad: "Me da igual", movilidad: true, resumen: "Cajera en supermercado. Estudio Contabilidad los fines de semana.", desde: hace(15), coincide: 48, solicitud: null },
    ],
    cuentas: [{ id: "c1", nombre: "Héctor L.", puesto: "Encargado de tienda", ciudad: "Santo Domingo Este", resumen: "Diez años en tiendas de materiales, los últimos cuatro como encargado.", habilidades: "inventario, liderazgo, ventas, compras", idiomas: "Español", disponibilidad: "En 15 días", licencia: "Categoría 2", experiencia: [{ puesto: "Encargado de tienda", empresa: "Ferretería del Centro", desde: "2021", hasta: "" }, { puesto: "Vendedor", empresa: "Ferretería del Centro", desde: "2015", hasta: "2021" }], educacion: [{ titulo: "Bachiller", centro: "" }], actualizado: hace(5), invitado: false }],
    banco_solicitudes: [],
    invitaciones: [],
    opiniones: [
      { id: "o1", tipo: "proceso", estrellas: 4, titulo: "Me respondieron rápido", positivo: "Me llamaron a los dos días y el sueldo era el que decía la vacante.", mejorar: "La entrevista empezó media hora tarde.", fecha: hace(12), respuesta: "Gracias por contarlo. Desde este mes dejamos 15 minutos entre una entrevista y otra para no hacer esperar a nadie.", respuesta_fecha: hace(10) },
      { id: "o2", tipo: "proceso", estrellas: 5, titulo: "Buen trato", positivo: "Me explicaron el puesto completo y me dijeron que no con respeto.", fecha: hace(4) },
    ],
    jornadas: [{ id: "00000000-0000-4000-8000-0000000003a1", owner_id: UID, empresa_id: EMPRESA, titulo: "Jornada de empleo Ferretería Ejemplo", descripcion: null, fecha: cita(9, 9), hasta: cita(9, 13), lugar: "Sucursal principal, 2do piso", provincia: "Santo Domingo", puestos: ["Vendedor de tienda", "Cajera", "Chofer de reparto"], llevar: "CV impreso y cédula. Llega 15 minutos antes.", cupo: 40, estado: "publicada", created_at: hace(3) }],
    inscripciones_jornada: ([["Massiel Durán", "829-555-0121", "Cajera"], ["Robinson Féliz", "809-555-0122", "Chofer de reparto"], ["Ana Lucía Brito", "ana@example.com", "Vendedor de tienda"], ["Kelvin Santos", "849-555-0124", "Vendedor de tienda"], ["Yudelka Ramos", "829-555-0125", "Cajera"]] as const).map(([nombre, contacto, puesto], i) => ({ id: `00000000-0000-4000-8000-0000000004b${i}`, jornada_id: "00000000-0000-4000-8000-0000000003a1", nombre, contacto, puesto, mensaje: i % 2 ? null : "Tengo experiencia y puedo empezar pronto.", asistio: null, created_at: hace(0, 5 + i * 9) })),
  };
}

const MERCADO: Fila[] = ([["Vendedor de tienda", 21, 20000, 900], ["Cajera", 14, 19500, 700], ["Chofer de reparto", 12, 24000, 1100], ["Auxiliar de almacén", 16, 19000, 650]] as const).flatMap(([titulo, n, base, salto], k) =>
  Array.from({ length: n }, (_, i) => ({ id: `00000000-0000-4000-8000-00000009${k}0${String(i).padStart(2, "0")}`, titulo, area: k === 0 || k === 1 ? "Ventas" : "Logística", provincia: "Santo Domingo", tipo: "Tiempo completo", experiencia: "1-3 años", salario_min: base + (i % 12) * salto, salario_max: null, created_at: hace(5 + i * 7) })));

/** A qué hora saldría una respuesta: las mismas reglas de la base (`privado.hora_respuesta`), para que la demo diga la verdad. */
function horaRespuesta(tipo: string): string {
  const no = tipo === "descartado", d = new Date(Date.now() + (no ? 30 : 10) * 6e4);
  d.setMinutes(Math.ceil((d.getMinutes() + d.getSeconds() / 60) / 10) * 10, 0, 0);
  const [abre, cierra] = no ? [8, 18] : [7, 20.84];
  const libre = () => no && (d.getDay() === 0 || ["12-24", "12-25", "12-31", "01-01"].includes(`${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`));
  if (d.getHours() < abre!) d.setHours(abre!, 0);
  while (d.getHours() + d.getMinutes() / 60 > cierra! || libre()) { d.setDate(d.getDate() + 1); d.setHours(no ? 9 : 7, 0); }
  return d.toISOString();
}

const plano = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Contesta como contestaría la base, con lo que hay en memoria. */
function responder(b: Base, url: string, metodo: string, headers: Headers, cuerpo: unknown): Response {
  const u = new URL(url);
  const enviado = typeof cuerpo === "string" ? (() => { try { return JSON.parse(cuerpo) as unknown; } catch { return null; } })() : null;
  const uno = (headers.get("accept") ?? "").includes("vnd.pgrst.object");
  const json = (x: unknown, h: Record<string, string> = {}) => new Response(JSON.stringify(uno && Array.isArray(x) ? x[0] ?? null : x), { status: 200, headers: { "content-type": "application/json", ...h } });
  if (!u.pathname.startsWith("/rest/v1/")) return new Response(JSON.stringify({ message: "demo" }), { status: 400, headers: { "content-type": "application/json" } });
  const ruta = u.pathname.slice("/rest/v1/".length);

  if (ruta.startsWith("rpc/")) {
    const a = (enviado ?? {}) as Record<string, string | null>;
    const busca = (xs: Fila[]) => xs.filter((x) => (!a["p_q"] || plano(JSON.stringify(x)).includes(plano(a["p_q"]))) && (!a["p_provincia"] || plano(x["provincia"] ?? x["ciudad"]).includes(plano(a["p_provincia"]))));
    switch (ruta.slice(4)) {
      case "mi_dueno": return json(UID);
      case "vistas_mis_vacantes": return json([[31, 7, 0], [22, 13, 0], [9, 24, 0], [12, 14, 27]].flatMap(([n, dias, desde], k) => Array.from({ length: dias! }, (_, i) => ({ vacante_id: vid(k + 1), dia: hace(i + desde!).slice(0, 10), n: Math.max(1, n! - ((i * 7) % 11)) }))));
      case "empresa_audiencia": return json({ vistas: 412, vistas_total: 655, aplicaciones: 13, seguidores: 9, empresa_id: EMPRESA });
      case "empresa_publica": return json([{ ...b["empresas"]![0], activas: 3, responde_pct: 64, contratados: 1 }]);
      case "mi_empresa_slug": return json("ferreteria-ejemplo");
      // Dos opiniones de ejemplo, para que se vea cómo se responden en público.
      case "opiniones_empresa_publicas": return json({ slug: "ferreteria-ejemplo", nombre: "Ferretería Ejemplo", general: { promedio: null, total: 2 }, resumen: { proceso: { total: 2 }, trabajo: { total: 0 } }, opiniones: b["opiniones"] });
      case "responder_opinion": { const o = b["opiniones"]!.find((x) => x.id === a["p_id"]); if (o) Object.assign(o, { respuesta: a["p_texto"] || undefined, respuesta_fecha: hace(0) }); return json(null); }
      case "respuestas_panel": return json(Object.fromEntries(b["aplicaciones"]!.map((c) => [c.id, { ...(c.id === cid(17) ? {} : { canal: "correo" }), avisos: Object.fromEntries(b["respondidas"]!.filter((r) => r.id === c.id).map((r) => [r["tipo"], { estado: r["estado"], cuando: r["cuando"] }])) }])));
      case "responder_candidatos": {
        const { p_ids, p_tipo, p_probar } = enviado as { p_ids: string[]; p_tipo: string; p_probar: boolean };
        const ya = p_ids.filter((id) => b["respondidas"]!.some((r) => r.id === id && r["tipo"] === p_tipo)), sin_canal = p_ids.filter((id) => id === cid(17));
        const programadas = p_ids.filter((id) => !ya.includes(id) && !sin_canal.includes(id)).map((id) => ({ id, cuando: horaRespuesta(p_tipo) }));
        const evento = { t: hace(0), tipo: "respuesta", texto: p_tipo === "descartado" ? "Confirmaste enviarle la respuesta: no sigue en el proceso" : p_tipo === "entrevista" ? "Confirmaste enviarle la invitación a la entrevista" : "Confirmaste enviarle la buena noticia" };
        if (!p_probar) for (const x of programadas) {
          b["respondidas"]!.push({ id: x.id, tipo: p_tipo, estado: "programada", cuando: x.cuando });
          const c = b["aplicaciones"]!.find((y) => y.id === x.id)!;
          c["historial"] = [...(c["historial"] as unknown[]), evento];
        }
        return json({ programadas, sin_canal, ya, no_van: [], evento });
      }
      case "cancelar_respuestas": {
        const ids = (enviado as { p_ids: string[] }).p_ids;
        const canceladas = [...new Set(b["respondidas"]!.filter((r) => ids.includes(r.id!) && r["estado"] === "programada").map((r) => r.id!))];
        b["respondidas"] = b["respondidas"]!.filter((r) => !(canceladas.includes(r.id!) && r["estado"] === "programada"));
        return json({ canceladas, evento: { t: hace(0), tipo: "respuesta", texto: "Cancelaste el envío antes de que saliera" } });
      }
      case "equipo_lista": return json(b["miembros"]);
      case "equipo_invitar": b["miembros"]!.push({ id: `m${Date.now()}`, email: a["p_email"], nombre: a["p_nombre"], estado: "pendiente", created_at: hace(0), soy_yo: false }); return json(true);
      case "equipo_quitar": b["miembros"] = b["miembros"]!.filter((m) => m.id !== a["p_id"]); return json(true);
      case "banco_buscar": return json(busca(b["banco"]!));
      case "talento_buscar": return json(busca(b["cuentas"]!));
      case "banco_solicitar": b["banco_solicitudes"]!.unshift({ id: `s${Date.now()}`, elegible_id: a["p_elegible"], vacante_id: a["p_vacante"], estado: "pendiente", created_at: hace(0) }); return json(null);
      case "invitar_candidato": b["invitaciones"]!.unshift({ id: `i${Date.now()}`, candidato_id: a["p_candidato"], vacante_id: a["p_vacante"], estado: "pendiente", created_at: hace(0) }); return json(null);
      default: return json(null);
    }
  }

  // Sueldos de vacantes parecidas, también inventados: con las tres de esta empresa no habría con qué comparar.
  if (ruta === "vacantes" && u.searchParams.has("salario_min")) return json(MERCADO);
  const tabla = (b[ruta] ??= []);
  const filtros = [...u.searchParams].filter(([k, v]) => !["select", "order", "offset", "limit", "columns", "on_conflict"].includes(k) && !k.includes(".") && /^(eq|in)\./.test(v));
  const pasa = (f: Fila) => filtros.every(([k, v]) => (v.startsWith("eq.") ? String(f[k]) === v.slice(3) : v.slice(4, -1).split(",").map((x) => x.replace(/^"|"$/g, "")).includes(String(f[k]))));
  if (metodo === "POST") {
    const nuevas = (Array.isArray(enviado) ? enviado : [enviado]).map((x) => ({ id: crypto.randomUUID?.() ?? String(Date.now()), created_at: hace(0), verificada_at: null, destacada: false, destacada_hasta: null, ...(x as Fila) }));
    tabla.unshift(...nuevas);
    return json(nuevas);
  }
  if (metodo === "PATCH") { const xs = tabla.filter(pasa); xs.forEach((f) => Object.assign(f, enviado)); return json(xs); }
  if (metodo === "DELETE") { b[ruta] = tabla.filter((f) => !pasa(f)); return json([]); }
  const xs = tabla.filter(pasa);
  const desde = Number(u.searchParams.get("offset") ?? 0), limite = Number(u.searchParams.get("limit") ?? 1000);
  const pagina = xs.slice(desde, desde + limite);
  return json(metodo === "HEAD" ? null : pagina, { "content-range": `${pagina.length ? `${desde}-${desde + pagina.length - 1}` : "*"}/${xs.length}` });
}

/** Pone la demo a contestar. Devuelve cómo apagarla. */
export function encenderDemo(): () => void {
  const base = crearBase();
  const desvio = async (url: string, metodo: string, headers: Headers, cuerpo: unknown) => {
    // Una pausa corta para que se sienta como el panel de verdad.
    await new Promise((r) => setTimeout(r, 120));
    return responder(base, url, metodo, headers, cuerpo);
  };
  ponerDesvio(desvio);
  return () => ponerDesvio(null);
}
