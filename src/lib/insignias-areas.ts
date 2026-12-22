/**
 * Lo que hay dentro de cada prueba: sus 4 áreas, el texto del informe privado de la persona y las preguntas que le
 * sirven a la empresa para confirmar en la entrevista. Los identificadores de área son los mismos de la base.
 */
import { infoPrueba, type Nivel, type PruebaInsignia } from "./insignias-datos";

export type AreaPrueba = {
  id: string;
  nombre: string;
  /** Qué se mira en esta área. */
  mira: string;
  /** Informe de la persona: cuando le fue bien y cuando conviene practicar. */
  fuerte: string;
  practicar: string;
};

export type DetallePrueba = {
  /** Qué hace la persona durante la prueba. */
  haces: string;
  paraQuien: string;
  /** Cómo se nombra dentro de una frase: «este puesto pide…». */
  enFrase: string;
  /** Búsqueda de vacantes relacionadas. */
  buscar: string;
  areas: [AreaPrueba, AreaPrueba, AreaPrueba, AreaPrueba];
  /** Lo que resolvió en la prueba, según el nivel (para la empresa). */
  resolvio: Record<Nivel, string[]>;
  /** Para que la empresa lo confirme en la entrevista. */
  entrevista: [string, string];
  /** Para que la persona lo cuente en la entrevista. */
  cuenta: string;
  /** Tema para practicar antes de repetirla (capacitación). */
  fortalecer: string;
  calculadora?: boolean;
};

export const DETALLE: Record<PruebaInsignia, DetallePrueba> = {
  servicio_cliente: {
    haces: "Respondes chats, llamadas y casos de mostrador: un cobro doble, una entrega atrasada, un cliente que sube la voz.",
    paraQuien: "Call center, tiendas, banca, salud, hoteles y recepción.",
    enFrase: "servicio al cliente", buscar: "servicio cliente",
    areas: [
      { id: "escucha", nombre: "Escuchar y entender", mira: "Captar qué necesita la persona, aunque no lo diga claro.", fuerte: "Captas lo que el cliente necesita y se lo confirmas antes de ofrecer una solución.", practicar: "Antes de responder, repite con tus palabras lo que te dijeron y pregunta si es así." },
      { id: "solucion", nombre: "Resolver el caso", mira: "Dar una salida concreta sin prometer de más.", fuerte: "Buscas salidas concretas y dices con claridad qué se puede y qué no.", practicar: "Cuando tengas que decir que no, di enseguida lo que sí puedes hacer." },
      { id: "seguimiento", nombre: "Cumplir y dar seguimiento", mira: "Hacer lo que dijiste, a la hora que dijiste.", fuerte: "Cumples lo que prometes y dejas el caso listo para que otra persona lo siga.", practicar: "Si a la hora prometida no tienes la respuesta, llama igual y explica qué falta." },
      { id: "dificil", nombre: "Momentos difíciles", mira: "Mantener la calma cuando hay gritos, quejas o amenazas.", fuerte: "Mantienes la calma y te quedas en el problema, no en el insulto.", practicar: "Contesta al problema antes que al tono. El cliente se calma cuando ve que algo se mueve." },
    ],
    resolvio: {
      solido: ["Reconoció el problema del cliente antes de responder.", "Dio salidas concretas en la mayoría de los casos.", "Respondió con respeto a clientes molestos."],
      destacado: ["Distinguió lo urgente de lo que podía esperar.", "Cumplió lo prometido o avisó a tiempo.", "Resolvió también los casos difíciles: amenazas, reclamos repetidos y promesas incumplidas."],
    },
    entrevista: ["Cuénteme de un cliente molesto que haya atendido. ¿Qué fue lo primero que le dijo?", "¿Qué hace cuando prometió una respuesta para hoy y todavía no la tiene?"],
    cuenta: "Ten listo un caso real: un cliente molesto, qué le dijiste primero y cómo terminó.",
    fortalecer: "atención por WhatsApp y manejo de clientes difíciles",
  },
  excel_word: {
    haces: "Trabajas sobre hojas de cálculo y documentos: eliges la fórmula, encuentras el error y dejas el archivo listo.",
    paraQuien: "Asistentes, auxiliares, contabilidad, Gestión Humana y cualquier puesto de oficina.",
    enFrase: "Excel y Word", buscar: "excel",
    areas: [
      { id: "formulas", nombre: "Fórmulas", mira: "Elegir la fórmula correcta para lo que te piden.", fuerte: "Escoges la fórmula que toca y entiendes qué hace cada parte.", practicar: "Practica SUMAR.SI, BUSCARV y el signo de pesos ($) con una tabla real de tu trabajo." },
      { id: "datos", nombre: "Ordenar y limpiar datos", mira: "Filtrar, quitar repetidos y dejar una lista confiable.", fuerte: "Sabes limpiar una lista sin perder información.", practicar: "Haz una copia del archivo antes de tocarlo y prueba filtros, validación y tablas dinámicas." },
      { id: "errores", nombre: "Encontrar errores", mira: "Notar cuando un total no cuadra y saber por qué.", fuerte: "Notas cuando algo no cuadra y llegas a la causa.", practicar: "Antes de entregar, toca cada total y mira qué celdas está sumando." },
      { id: "documentos", nombre: "Documentos en Word", mira: "Estilos, saltos de página, cambios y correspondencia.", fuerte: "Usas las herramientas de Word en vez de acomodar todo a mano.", practicar: "Usa estilos de título y saltos de página en tu próximo documento." },
    ],
    resolvio: {
      solido: ["Eligió bien las fórmulas más usadas.", "Encontró errores en totales y referencias.", "Usó las herramientas básicas de Word."],
      destacado: ["Escogió fórmulas con condiciones y búsquedas.", "Explicó por qué fallaba un total y cómo arreglarlo.", "Organizó datos para responder varias preguntas a la vez."],
    },
    entrevista: ["Muéstreme o cuénteme un archivo que haya armado usted. ¿Qué fórmulas lleva?", "¿Cómo revisa que un total esté bien antes de entregarlo?"],
    cuenta: "Lleva un ejemplo: un archivo que hiciste, para qué servía y cuánto tiempo ahorró.",
    fortalecer: "Excel y Word con ayuda de la IA: fórmulas, reportes y documentos en minutos",
  },
  atencion_detalle: {
    haces: "Comparas documentos, buscas datos mal escritos y sigues instrucciones al pie de la letra.",
    paraQuien: "Calidad, digitación, facturación, archivo, laboratorio, farmacia y producción.",
    enFrase: "atención al detalle", buscar: "detalle",
    areas: [
      { id: "comparar", nombre: "Comparar documentos", mira: "Ver qué cambió entre dos papeles que parecen iguales.", fuerte: "Ves la diferencia aunque los dos documentos parezcan iguales.", practicar: "Compara línea por línea, con el dedo o una regla, y sigue después del primer error." },
      { id: "datos", nombre: "Detectar datos mal escritos", mira: "Notar una fecha, un código o un monto que no puede ser.", fuerte: "Notas el dato raro antes de que cause un problema.", practicar: "Pregúntate si el dato puede existir: una fecha, un total, un número al que le falta una cifra." },
      { id: "instrucciones", nombre: "Seguir instrucciones", mira: "Hacer cada paso en su orden, sin saltarse condiciones.", fuerte: "Sigues los pasos completos, también las condiciones pequeñas.", practicar: "Lee la instrucción entera antes de empezar y marca las palabras «solo», «máximo» y «hasta»." },
      { id: "orden", nombre: "Archivar y clasificar", mira: "Poner cada cosa donde otra persona la pueda encontrar.", fuerte: "Dejas las cosas en un orden que cualquiera puede seguir.", practicar: "Repasa el orden alfabético con apellidos parecidos y el orden de fechas de un año a otro." },
    ],
    resolvio: {
      solido: ["Encontró la mayoría de las diferencias entre documentos.", "Detectó datos incompletos o mal escritos.", "Siguió instrucciones con varias condiciones."],
      destacado: ["Encontró más de un error en el mismo documento.", "Notó diferencias pequeñas en códigos, montos y fechas.", "Cumplió instrucciones con condiciones que se cruzan."],
    },
    entrevista: ["Cuénteme de un error que usted encontró y que otros no habían visto.", "¿Cómo revisa su trabajo cuando tiene prisa?"],
    cuenta: "Piensa en un error que encontraste a tiempo y en lo que se evitó con eso.",
    fortalecer: "control de calidad y revisión de datos con herramientas digitales",
  },
  organizacion: {
    haces: "Tienes poco tiempo, varias tareas y una agenda que se cruza. Decides qué va primero.",
    paraQuien: "Asistentes, coordinación, supervisión, secretariado y quienes llevan varias cosas a la vez.",
    enFrase: "organización", buscar: "coordinador",
    areas: [
      { id: "prioridades", nombre: "Decidir qué va primero", mira: "Separar lo urgente de lo que puede esperar.", fuerte: "Escoges bien por dónde empezar y sabes explicar por qué.", practicar: "Antes de empezar el día, escribe qué vence hoy y qué pasa si no se hace." },
      { id: "tiempo", nombre: "Calcular el tiempo", mira: "Saber cuánto toma algo y a qué hora hay que empezar.", fuerte: "Calculas bien cuánto toma cada cosa y cuándo hay que arrancar.", practicar: "Planifica de atrás hacia adelante: parte de la hora de entrega y resta cada paso." },
      { id: "agenda", nombre: "Manejar la agenda", mira: "Encontrar espacio, evitar choques y confirmar bien.", fuerte: "Encuentras el espacio que sirve para todos y confirmas con los datos completos.", practicar: "Al confirmar una cita, pon siempre fecha, hora, lugar y con quién." },
      { id: "imprevistos", nombre: "Resolver imprevistos", mira: "Reaccionar cuando el plan se cae.", fuerte: "Cuando algo falla, avisas temprano y buscas otra salida.", practicar: "Si algo se atrasa, avisa ese mismo día y lleva una alternativa." },
    ],
    resolvio: {
      solido: ["Ordenó tareas según su urgencia.", "Calculó tiempos de entrega sencillos.", "Avisó a tiempo cuando el plan cambió."],
      destacado: ["Organizó varias tareas con límites distintos sin que ninguna venciera.", "Coordinó horarios de varias personas.", "Resolvió imprevistos sin detener el resto del trabajo."],
    },
    entrevista: ["Cuénteme de un día en que le pidieron dos cosas urgentes a la vez. ¿Qué hizo?", "¿Cómo lleva el control de lo que tiene pendiente?"],
    cuenta: "Prepara un ejemplo de un día complicado: qué tenías pendiente, qué hiciste primero y cómo quedó lo demás.",
    fortalecer: "organización del trabajo con calendario, tareas y herramientas digitales",
  },
  ingles_trabajo: {
    haces: "Lees correos y chats en inglés y eliges cómo responder. Mide lectura y escritura; la pronunciación no se evalúa aquí.",
    paraQuien: "Call center, hoteles, turismo, reservas, ventas en línea y soporte.",
    enFrase: "inglés", buscar: "ingles",
    areas: [
      { id: "comprender", nombre: "Entender mensajes", mira: "Leer un correo o un chat y saber qué te piden.", fuerte: "Lees un mensaje de trabajo en inglés y captas lo que te piden.", practicar: "Lee avisos y correos cortos en inglés y busca primero qué quiere la persona." },
      { id: "responder", nombre: "Responder bien", mira: "Escoger una respuesta clara y con buen trato.", fuerte: "Respondes con claridad y con el tono que se espera en un trabajo.", practicar: "Apréndete frases completas de trabajo: «Could you hold for a moment?», «May I take a message?»." },
      { id: "vocabulario", nombre: "Vocabulario del trabajo", mira: "Palabras de oficina, ventas, envíos y horarios.", fuerte: "Manejas las palabras que más se usan en el trabajo.", practicar: "Haz una lista de 20 palabras de tu área y cuidado con las que se parecen al español." },
      { id: "gramatica", nombre: "Escribir sin errores", mira: "Tiempos verbales, preguntas y frases de todos los días.", fuerte: "Escribes frases correctas en presente y en pasado.", practicar: "Repasa el pasado simple y las preguntas con «did»." },
    ],
    resolvio: {
      solido: ["Entendió correos y chats de trabajo en inglés.", "Eligió respuestas claras y con buen trato.", "Usó bien el vocabulario más común."],
      destacado: ["Entendió condiciones y negociaciones por correo.", "Respondió reclamos con el tono adecuado.", "Evitó los errores que vienen de traducir del español."],
    },
    entrevista: ["Haga una parte de la entrevista en inglés: esta insignia no evalúa la conversación.", "¿En qué situaciones ha usado el inglés para trabajar?"],
    cuenta: "Practica en voz alta cómo te presentas en inglés en un minuto. Eso no lo mide la insignia y te lo van a pedir.",
    fortalecer: "inglés para atención al cliente y correos de trabajo",
  },
  almacen_inventario: {
    haces: "Cuentas existencias, recibes mercancía, armas pedidos y cuidas la seguridad del área.",
    paraQuien: "Almacén, logística, zonas francas, supermercados, despacho y mercadeo en tiendas.",
    enFrase: "manejo de almacén e inventario", buscar: "almacen",
    areas: [
      { id: "conteo", nombre: "Conteo y existencias", mira: "Contar, comparar con el sistema y saber cuándo pedir.", fuerte: "Cuentas bien y sabes explicar una diferencia de inventario.", practicar: "Cuando no cuadre, busca primero una guía sin registrar antes de cambiar el número." },
      { id: "recepcion", nombre: "Recibir mercancía", mira: "Revisar antes de firmar.", fuerte: "Revisas la mercancía y dejas el problema por escrito antes de firmar.", practicar: "Compara siempre tres cosas: código, cantidad y fecha de vencimiento." },
      { id: "despacho", nombre: "Despachar pedidos", mira: "Armar el pedido completo y a tiempo.", fuerte: "Armas pedidos completos y en un orden que ahorra tiempo.", practicar: "Antes de sellar, compara cada línea del pedido con la caja, no solo el total." },
      { id: "seguridad", nombre: "Orden y seguridad", mira: "Trabajar sin poner a nadie en riesgo.", fuerte: "Trabajas pensando en tu seguridad y en la de los demás.", practicar: "Repasa cómo levantar peso, dónde van los químicos y qué hacer con un derrame." },
    ],
    resolvio: {
      solido: ["Calculó existencias y diferencias de inventario.", "Revisó la mercancía antes de recibirla.", "Reconoció los riesgos más comunes del área."],
      destacado: ["Despachó según la fecha de vencimiento.", "Encontró la causa de una diferencia de inventario.", "Organizó varios despachos con hora de salida."],
    },
    entrevista: ["¿Qué hace cuando el conteo físico no cuadra con el sistema?", "Cuénteme de una vez que no quiso recibir una mercancía. ¿Por qué?"],
    cuenta: "Ten listo un ejemplo de una diferencia de inventario: cómo la encontraste y cómo la arreglaste.",
    fortalecer: "control de inventario con Excel y herramientas digitales", calculadora: true,
  },
  calculo_caja: {
    haces: "Cobras, aplicas descuentos e ITBIS y cuadras una caja. La prueba trae calculadora.",
    paraQuien: "Cajeros, vendedores, farmacias, supermercados, restaurantes y tiendas.",
    enFrase: "manejo de caja", buscar: "cajero",
    areas: [
      { id: "cambio", nombre: "Cobrar y dar el cambio", mira: "Sumar, cobrar y devolver lo correcto.", fuerte: "Cobras y devuelves lo correcto, también con pagos mixtos.", practicar: "Cuenta el cambio hacia arriba: desde el precio hasta lo que te pagaron." },
      { id: "descuentos", nombre: "Descuentos y ofertas", mira: "Aplicar bien una oferta, aunque sea enredada.", fuerte: "Aplicas ofertas y descuentos dobles sin confundirte.", practicar: "Con dos descuentos, aplica uno y después el otro. Nunca los sumes." },
      { id: "itbis", nombre: "ITBIS y porcentajes", mira: "Sumarlo, quitarlo y saber qué está exento.", fuerte: "Sabes sumar el ITBIS y también sacarlo de un total.", practicar: "Para sumarlo, multiplica por 1.18; para quitarlo, divide entre 1.18." },
      { id: "cuadre", nombre: "Cuadrar la caja", mira: "Saber cuánto debe haber y por qué falta o sobra.", fuerte: "Sabes cuánto debe haber en la caja y encuentras la diferencia.", practicar: "Separa siempre efectivo y tarjeta, y anota cada salida de dinero en el momento." },
    ],
    resolvio: {
      solido: ["Cobró y devolvió el cambio correcto.", "Aplicó descuentos e ITBIS.", "Calculó el efectivo que debía haber al cierre."],
      destacado: ["Resolvió ofertas combinadas y precios con ITBIS incluido.", "Encontró el error detrás de un faltante.", "Cuadró una caja con pagos, devoluciones y retiros."],
    },
    entrevista: ["¿Qué hace si al cuadrar le faltan RD$500?", "Cuénteme cómo es su cierre de caja, paso por paso."],
    cuenta: "Explica paso por paso cómo cuadras una caja y qué haces si algo no da.",
    fortalecer: "herramientas digitales para caja, ventas e inventario", calculadora: true,
  },
  ortografia_redaccion: {
    haces: "Corriges mensajes, correos y avisos, y eliges el que se entiende mejor.",
    paraQuien: "Recepción, secretariado, atención por escrito, mercadeo y oficina.",
    enFrase: "buena redacción", buscar: "redaccion",
    areas: [
      { id: "acentos", nombre: "Acentos y letras", mira: "Las palabras de todos los días, bien escritas.", fuerte: "Escribes las palabras de uso diario con sus acentos.", practicar: "Repasa los acentos de las diez palabras que más usas en tus correos." },
      { id: "puntuacion", nombre: "Puntuación", mira: "Comas, puntos y mayúsculas en su sitio.", fuerte: "Pones las comas y los puntos donde ayudan a entender.", practicar: "Lee en voz alta: el punto va donde terminas una idea." },
      { id: "palabras", nombre: "La palabra correcta", mira: "A ver o haber, hecho o echo, por qué o porque.", fuerte: "Distingues las palabras que suenan igual y se escriben distinto.", practicar: "Anota las parejas que te confunden (haya y halla, sino y si no) con un ejemplo tuyo." },
      { id: "mensajes", nombre: "Mensajes claros", mira: "Que quien lee no tenga que preguntar nada.", fuerte: "Tus mensajes dicen lo que hace falta sin dar vueltas.", practicar: "Antes de enviar, revisa si dice qué, cuándo y dónde." },
    ],
    resolvio: {
      solido: ["Reconoció los errores de ortografía más comunes.", "Escogió mensajes claros y con buen trato.", "Usó bien las comas y los puntos."],
      destacado: ["Corrigió errores que mucha gente pasa por alto.", "Resumió un correo largo en una línea.", "Escogió el tono adecuado para un cliente y para un compañero."],
    },
    entrevista: ["Pídale que escriba un correo corto durante la entrevista.", "¿Qué revisa antes de enviar un mensaje importante?"],
    cuenta: "Escribe tu mensaje de presentación con calma: es la primera muestra de cómo redactas.",
    fortalecer: "redacción de correos profesionales con apoyo de la IA",
  },
};

export const areaDe = (prueba: PruebaInsignia, id: string) => DETALLE[prueba].areas.find((a) => a.id === id) ?? null;

/** Resultado por área que devuelve la base al terminar. */
export type PuntosArea = { area: string; puntos: number; maximo: number };
export type NotaArea = "fuerte" | "bien" | "practicar";
export const notaArea = (a: PuntosArea): NotaArea => { const p = a.maximo ? a.puntos / a.maximo : 0; return p >= 0.85 ? "fuerte" : p >= 0.6 ? "bien" : "practicar"; };
export const NOTA_TXT: Record<NotaArea, string> = { fuerte: "Muy bien", bien: "Bien", practicar: "Por practicar" };

/** Las áreas del resultado, en el orden de la prueba (la base las devuelve en orden alfabético). */
export function areasEnOrden(prueba: PruebaInsignia, l: PuntosArea[]): { info: AreaPrueba; r: PuntosArea }[] {
  return DETALLE[prueba].areas.flatMap((info) => { const r = l.find((x) => x.area === info.id); return r ? [{ info, r }] : []; });
}

/** Marcas encendidas del borde de la insignia (4 por área): cuántas y a medias, según los puntos. */
export const marcasDe = (prueba: PruebaInsignia, l: PuntosArea[]) => areasEnOrden(prueba, l).map(({ r }) => (r.maximo ? (r.puntos / r.maximo) * 4 : 0));

export const nombreConNivel = (prueba: PruebaInsignia, nivel: Nivel) => `${infoPrueba(prueba)?.nombre}, nivel ${nivel === "destacado" ? "Destacado" : "Sólido"}`;
