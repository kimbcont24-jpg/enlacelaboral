/**
 * Aula «Háblame de ti» · contenido y fechas (25 dic 2026).
 * Lo que cambia de una edición a otra está en este archivo. Las horas son de República Dominicana.
 * Lo del equipo (guiones, palabras al aire y mensajes) no está aquí: va cifrado en equipo.json (ver scripts/aula-equipo.mjs).
 */
export const CORREO = "info@enlacelaboralrd.com";
export const SITIO = "https://enlacelaboralrd.com";

/** Huella del código de entrada de los participantes. El código en claro no se guarda en el repositorio, que es público. */
export const HUELLA_CODIGO = "598b37f6dd3b1073e06634b12f78ddee2c6cf0f18cfde9d503cdf62ec52e054e";
/** Huellas de las dos palabras al aire. */
export const HUELLA_PALABRA = { s1: "da0d6b3001a41cb3bf3edc3b719b82433b42920cc8d798571ae334496a744e79", s2: "483d7195111ea4f640d90a84611aaea1eff9ab00d478db2c4f32a85d832e2a87" };

export const VIVO = [
  { id: "clase", dia: "2027-01-19", ini: "19:30", fin: "20:45", t: "¿Por qué no me llaman?", tipo: "Clase abierta y gratis", dura: "1 hora y 15 minutos", lleva: "Los tres", trae: "Ten a mano tu CV, aunque esté viejo, papel y lápiz.", zoom: "" },
  { id: "s1", dia: "2027-01-30", ini: "09:30", fin: "12:00", t: "Háblame de ti", tipo: "Primer sábado", dura: "2 horas y media", lleva: "Entrevista", trae: "Trae el logro que escribiste y una vacante que te interese.", zoom: "" },
  { id: "s2", dia: "2027-02-06", ini: "09:30", fin: "12:00", t: "Que no te tiemble la voz", tipo: "Segundo sábado", dura: "2 horas y media", lleva: "Voz, nervios y rechazo", trae: "Trae tu respuesta de 60 segundos, agua, un celular para grabarte y una vacante a la que ya te postulaste.", zoom: "" },
];
export const PRUEBA = { id: "prueba", dia: "2027-01-29", ini: "19:00", fin: "19:20", t: "Sala de prueba de Zoom", tipo: "Prueba", trae: "Entra aunque sea un minuto para probar tu micrófono." };
export const CIERRE = "2027-03-15";

/** Las tres personas. Con «nombre» vacío se enseña solo su papel. */
export const VOCES = [
  { id: "kim", papel: "La entrevista", nombre: "", que: "Viene de reclutamiento y empleabilidad. Sabe lo que piensa quien contrata.", c: "lila" },
  { id: "loc", papel: "La voz", nombre: "", que: "Locutora y especialista en marca personal. Hace que lo tuyo se oiga como fue.", c: "amarillo" },
  { id: "psi", papel: "La calma", nombre: "", que: "Psicólogo clínico y locutor. Trabaja los nervios, el bloqueo y el rechazo.", c: "celeste" },
];
/** Sus bienvenidas grabadas. Las pone «node scripts/aula-equipo.mjs voz kim ruta/audio». Vacío, el aula no las menciona. */
export const BIENVENIDA = {};
export const VOCES_NOTA = "Los tres son locutores, facilitadores certificados por INFOTEP y han trabajado en Recursos Humanos.";

export const ESTACIONES = [
  { n: "Escríbela", d: "Busca una historia tuya, real. Algo que hiciste bien, aunque nadie te felicitara." },
  { n: "Cuéntala", d: "En 60 segundos y sin recitar el CV. La armamos juntos el sábado 30 de enero." },
  { n: "Dila", d: "Con tu voz y con tu acento. El sábado 6 de febrero te grabas dos veces y oyes la diferencia." },
  { n: "Envíala", d: "Arregla tu perfil, escribe el mensaje y mándaselo a alguien que contrata." },
];

/** Cada pista del aula. «abre» es el día en que se puede usar. */
export const PISTAS = [
  { id: "logro", e: 0, t: "Tu logro", d: "Tres preguntas y te queda en una línea.", min: 5, boton: "Escribir mi logro" },
  { id: "frase", e: 0, t: "Tu frase", d: "La misma para el CV, LinkedIn y WhatsApp.", min: 5, boton: "Escribir mi frase" },
  { id: "zoom", e: 0, t: "Zoom listo", d: "Déjalo instalado y probado antes del sábado.", min: 5, boton: "Preparar Zoom" },

  { id: "sesenta", e: 1, t: "Tus 60 segundos", d: "Tu respuesta a «háblame de ti», con reloj.", min: 15, abre: "2027-01-30", boton: "Armar mis 60 segundos" },
  { id: "historias", e: 1, t: "Tres historias", d: "Con tres bien pensadas contestas casi todo.", min: 15, abre: "2027-01-30", boton: "Escribir mis historias" },
  { id: "asustan", e: 1, t: "Las que asustan", d: "La debilidad, la salida, el tiempo sin empleo y el dinero.", min: 10, abre: "2027-01-30", boton: "Ver las preguntas" },
  { id: "traducela", e: 1, t: "Tradúcela", d: "Descubre lo que de verdad te preguntan.", min: 2, abre: "2027-01-30", boton: "Jugar" },
  { id: "observar", e: 1, t: "Cuando te toque observar", d: "Lo que hay que mirar en la sala de tres.", min: 7, abre: "2027-01-30", boton: "Abrir la hoja" },
  { id: "nexa", e: 1, t: "Practica con Nexa", d: "Te pregunta en voz alta y te escucha.", min: 10, abre: "2027-01-30", boton: "Practicar" },

  { id: "calienta", e: 2, t: "Calienta la voz", d: "Tres minutos antes de hablar.", min: 3, abre: "2027-02-05", boton: "Empezar" },
  { id: "voz", e: 2, t: "Tu voz, antes y después", d: "Dos grabaciones y cinco controles.", min: 15, abre: "2027-02-06", boton: "Abrir la consola" },
  { id: "blanco", e: 2, t: "Si te quedas en blanco", d: "Tres pasos y una respiración.", min: 5, abre: "2027-02-06", boton: "Practicar" },
  { id: "no", e: 2, t: "Cuando te digan que no", d: "Una hoja privada para ese día.", min: 10, abre: "2027-02-06", boton: "Abrir la hoja" },

  { id: "perfil", e: 3, t: "Que te encuentren bien", d: "Seis arreglos para LinkedIn y WhatsApp.", min: 25, abre: "2027-02-01", boton: "Revisar mi perfil" },
  { id: "mensaje", e: 3, t: "Tu mensaje", d: "Se llena con lo que ya escribiste.", min: 5, abre: "2027-02-06", boton: "Escribir el mensaje" },
  { id: "semana", e: 3, t: "Tu semana", d: "Qué vas a hacer, qué día, a qué hora y desde dónde.", min: 5, boton: "Llenar mi semana" },
  { id: "constancia", e: 3, t: "Tu constancia", d: "Lleva dibujada la forma de tu voz.", min: 5, abre: "2027-02-09", boton: "Ver mi constancia" },
];

/* ---------- Escríbela ---------- */
export const RECUERDOS = [
  "¿Alguna vez te pidieron que te quedaras un rato más porque contigo salía mejor?",
  "¿Le enseñaste a alguien nuevo a hacer el trabajo?",
  "¿Resolviste algo que los demás estaban evitando?",
  "¿Un cliente que llegó molesto se fue tranquilo?",
  "¿Ordenaste algo que estaba hecho un desorden?",
  "¿Encontraste una forma más rápida o más barata de hacer algo?",
  "Si nunca has trabajado, ¿sacaste adelante un proyecto de estudios?",
  "¿Ayudaste en la iglesia, en el barrio o en un negocio de la familia?",
  "¿Cuidaste de alguien mientras hacías otras cosas?",
];
export const YAMILET = { nombre: "Yamilet", quien: "24 años, cajera. Quiere pasar a servicio al cliente.", antes: "Encargada de la caja", logro: "Entrené a dos compañeras nuevas para la temporada de diciembre y a la semana ya cobraban solas.", frase: "Cajera con dos años resolviendo reclamos de clientes",
  sesenta: ["Soy cajera. Tengo dos años en una tienda por departamentos, donde cuadro caja todos los días y atiendo los reclamos.", "En diciembre me dejaron entrenar a dos compañeras nuevas, y ahí me di cuenta de que lo que más me gusta es resolverle a la gente.", "Por eso me interesó esta vacante de servicio al cliente."] };
export const RAFAEL = { nombre: "Rafael", quien: "43 años, contable. Lleva nueve meses sin empleo.", antes: "Contable. Disponible de inmediato", frase: "Contable con 15 años en cierres mensuales e impuestos de medianas empresas",
  sesenta: ["Soy contable y tengo 15 años trabajando cierres mensuales e impuestos en medianas empresas.", "En la última organicé el archivo de proveedores, que estaba en papel. Mi puesto se eliminó en abril y desde entonces he llevado la contabilidad de dos negocios pequeños.", "Busco volver a un equipo fijo, y esta vacante es justo lo que sé hacer."] };

/* ---------- Cuéntala ---------- */
export const PARTES = [
  { t: "Qué hago", s: 15, p: "Quién eres en el trabajo y desde cuándo.", c: "amarillo" },
  { t: "Qué logré", s: 25, p: "Tu logro, contado con calma.", c: "lila" },
  { t: "Por qué me interesa este puesto", s: 20, p: "Esta parte la cambias según la vacante.", c: "celeste" },
];
export const HISTORIAS = [
  { id: "problema", nexa: "problema", t: "Un problema que resolví", pista: "Un día que todo salió mal y tú ayudaste.", sirve: "la presión, la iniciativa y los errores", c: "amarillo" },
  { id: "persona", nexa: "desacuerdo", t: "Una persona difícil", pista: "Alguien molesto que terminó tranquilo.", sirve: "los clientes, el equipo y los conflictos", c: "lila", ej: ["Un cliente quería devolver un abanico sin factura y estaba gritando.", "Le pedí un minuto, busqué la compra con la supervisora por la fecha y le expliqué qué podíamos hacer.", "Se llevó un cambio y volvió a comprar la semana siguiente."] },
  { id: "aprender", nexa: "aprender", t: "Algo que aprendí rápido", pista: "La primera semana en algo nuevo.", sirve: "los cambios, la tecnología y la falta de experiencia", c: "celeste" },
];
export const LINEAS = [["Qué pasaba", "Dónde estabas y cuál era el lío."], ["Qué hiciste tú", "Lo tuyo, aunque fuera un equipo."], ["Qué cambió", "Cómo quedó después."]];
export const ASUSTAN = [
  { id: "debilidad", q: "¿Cuál es tu debilidad?", mal: "Soy muy perfeccionista", bien: "Me costaba pedir ayuda y me atrasaba. Ahora, si a media mañana no he resuelto, pregunto" },
  { id: "salida", q: "¿Por qué saliste?", mal: "El jefe era imposible", bien: "El puesto se eliminó» o «ya no había espacio para crecer, y busco servicio al cliente" },
  { id: "tiempo", q: "¿Qué has hecho este tiempo?", mal: "Nada, buscando", bien: "He llevado la contabilidad de dos negocios y tomé un curso de Excel" },
  { id: "experiencia", q: "No tienes experiencia", mal: "Pero aprendo rápido", bien: "En un empleo formal no. En el negocio de mi tía atendí clientes y cobré todos los fines de semana" },
];
export const PREGUNTAR = ["¿Cómo es un día normal en este puesto?", "¿Qué esperan de la persona en los primeros tres meses?", "¿Cuáles son los próximos pasos?"];
export const TRADUCELA = [
  { q: "Cuéntame de un cliente difícil", r: 0, d: "Quieren ver cómo lo resuelves." },
  { q: "¿Por qué nosotros?", r: 1, d: "Quieren saber si te interesa este trabajo o cualquiera." },
  { q: "¿Cómo llegarías hasta aquí?", r: 2, d: "La distancia y el horario pesan." },
  { q: "¿Cómo trabajas bajo presión?", r: 0, d: "Contéstala con un caso." },
  { q: "¿Dónde te ves en tres años?", r: 1, d: "Y de paso, si te vas a quedar." },
  { q: "¿Puedes trabajar fines de semana?", r: 2, d: "Aquí conviene la verdad desde el principio." },
  { q: "¿Has usado un sistema de facturación?", r: 0, d: "Si no lo has usado, di cuál aprendiste y en cuánto tiempo." },
  { q: "¿Cómo te gusta que te dirijan?", r: 2, d: "Están pensando en quién sería tu supervisor." },
  { q: "Háblame de ti", r: 3, d: "Esta trae las tres adentro. Por eso le dedicas 60 segundos." },
];
export const RESPUESTAS = ["¿Puedes hacer el trabajo?", "¿Lo quieres?", "¿Encajas aquí?"];
export const OBSERVAR = ["Empezó por lo que más importa para el puesto", "Contó un ejemplo concreto", "Dijo qué hizo él o ella", "Contestó lo que le preguntaron", "Hizo una pregunta al final"];

/* ---------- Dila ---------- */
export const CALIENTA = [
  { t: "Bosteza con la boca cerrada", d: "Despacio, tres o cuatro veces. Se abre la garganta.", s: 40, f: "bostezo" },
  { t: "Vibra los labios", d: "Como un motor pequeño. Sube y baja el tono.", s: 40, f: "labios" },
  { t: "Mastica un «mmm»", d: "Con la boca cerrada, como si algo estuviera muy bueno.", s: 50, f: "mmm" },
  { t: "Di los días de la semana", d: "Exagera la boca en cada uno.", s: 50, f: "dias" },
];
/** Cuando los tres graben el calentamiento, se sube el archivo a public/aula/ y se pone aquí su ruta. Vacío, el aula lleva los ejercicios con reloj y tono. */
export const CALIENTA_AUDIO = "";
export const CONTROLES = [
  { id: "volumen", t: "Volumen", falla: "El final de la frase se apaga.", ej: "Di la primera frase para alguien al otro lado de la mesa. La última palabra va igual de fuerte que la primera." },
  { id: "ritmo", t: "Ritmo", falla: "Corre, o arrastra tanto que parece duda.", ej: "Lee tu logro en tres velocidades y quédate con la del medio." },
  { id: "pausa", t: "Pausa", falla: "Todo sale pegado.", ej: "Marca dos barras en tu respuesta y calla un segundo en cada una." },
  { id: "melodia", t: "Melodía", falla: "Todo suena igual, como una lista.", ej: "Sube la palabra más importante de cada frase. Escoge solo una." },
  { id: "muletillas", t: "Muletillas", falla: "«Este», «o sea», «y nada» cada dos palabras.", ej: "Cuenta algo por 30 segundos y cambia cada muletilla por silencio." },
];
export const BLANCO = [
  { t: "Suelta el aire", d: "Despacio, y pon los pies en el piso." },
  { t: "Gana tiempo con una frase", d: "«Déjeme pensar en un buen ejemplo».", copia: "Déjeme pensar en un buen ejemplo." },
  { t: "Vuelve por la pregunta", d: "«Me preguntó por un cliente difícil. Tuve uno que…»." },
];
export const RARAS = ["¿Qué objeto de tu casa se parece a ti?", "Si tu último trabajo fuera una comida, ¿cuál sería?", "¿Qué harías con un día de 30 horas?", "¿Qué le enseñarías a alguien en cinco minutos?", "Véndeme el vaso que tienes más cerca.", "¿Qué canción pondrías al entrar a trabajar?"];
export const TROPIEZOS = [
  { si: "no me responden en siete días", ent: "escribo un mensaje de seguimiento y sigo con la próxima" },
  { si: "me dicen que no", ent: "me doy la tarde y al otro día anoto una cosa que hice bien y una por practicar" },
  { si: "llevo tres días sin buscar", ent: "llamo a alguien de confianza y hacemos una postulación juntos" },
];

/* ---------- Envíala ---------- */
export const PERFIL = [
  { t: "Mi frase profesional está debajo de mi nombre", d: "En LinkedIn es el titular.", l: "LinkedIn" },
  { t: "La foto es reciente, se me ve la cara y el fondo es sencillo", d: "Una pared y luz de ventana alcanzan.", l: "LinkedIn" },
  { t: "Mi último trabajo tiene al menos un logro", d: "Pega el que escribiste aquí.", l: "LinkedIn" },
  { t: "Mi ciudad y mi forma de contacto están al día", d: "Llámate desde otro teléfono y pruébalo.", l: "LinkedIn" },
  { t: "Le pedí una recomendación a alguien con quien trabajé", d: "Dile para qué puesto la quieres.", l: "LinkedIn" },
  { t: "La foto y la información de mi WhatsApp se pueden enseñar en una entrevista", d: "Es lo primero que ve quien te escribe.", l: "WhatsApp" },
];
export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const ENCUESTA = ["¿Cuántos nervios sentías al empezar y cuántos ahora?", "¿Qué vas a usar esta misma semana?", "¿Qué le quitarías al taller?", "¿Se lo recomendarías a alguien que busca empleo?"];
export const NOTA_FIJA = "Este taller es formación. No garantiza empleo ni influye en tus postulaciones. En Enlace Laboral, buscar vacantes y postularte es gratis.";
