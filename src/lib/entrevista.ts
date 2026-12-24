/** Preguntas de entrevista frecuentes en RD, con qué buscan y cómo responder. Sin inventar datos de la persona. */
export type Pregunta = { id: string; p: string; buscan: string; como: string; tipo?: "salario" | "historia" | "normal"; rol?: string; /** Una respuesta de muestra, con la persona inventada. Se enseña siempre como ejemplo. */ ejemplo?: string; /** Lo que resta puntos. */ evita?: string };

export const GENERALES: Pregunta[] = [
  { id: "g1", p: "Háblame de ti.", buscan: "Que te presentes en un minuto, con lo que tiene que ver con el puesto.", como: "Di quién eres en una frase, tu experiencia más relevante (con un logro) y por qué te interesa este puesto. No cuentes tu vida personal.", ejemplo: "Soy auxiliar administrativa y llevo tres años en una distribuidora. Manejo la facturación y el archivo, y el año pasado organicé los expedientes de 200 clientes que estaban en papel. Quiero este puesto porque pide justo eso y porque me interesa aprender de compras.", evita: "Recitar el CV completo o empezar por dónde naciste y con quién vives." },
  { id: "g2", p: "¿Por qué quieres trabajar aquí?", buscan: "Que sepas algo de la empresa y no apliques por aplicar.", como: "Menciona algo concreto de la empresa (qué hacen, su reputación, crecimiento) y cómo encaja con lo que sabes hacer y lo que buscas.", ejemplo: "Vi que abrieron una sucursal en Santiago y que buscan gente para atención al cliente. Yo trabajé dos años en una tienda con mucho público y me gusta ese ritmo. Me interesa entrar a una empresa que está creciendo.", evita: "«Porque me queda cerca» o «porque necesito trabajo». Puede ser verdad, pero no te diferencia de nadie." },
  { id: "g3", p: "¿Por qué estás buscando empleo? (o ¿por qué dejaste tu último trabajo?)", buscan: "Que no hables mal de nadie y que tu motivo sea razonable.", como: "Habla en positivo: buscas crecer, más estabilidad, un horario que te permita estudiar, terminar un contrato. Nunca critiques a tu jefe anterior.", ejemplo: "Mi contrato era por temporada y terminó en octubre. Aprendí mucho de inventario y ahora busco un puesto fijo donde pueda seguir en almacén.", evita: "Inventar un motivo. Si llaman a tu referencia y no coincide, pierdes la confianza que ganaste." },
  { id: "g4", p: "¿Cuáles son tus fortalezas?", buscan: "Dos o tres cualidades útiles para el puesto, con prueba.", como: "Elige 2 fortalezas que pidan en la vacante y da un ejemplo real de cada una (qué hiciste y qué lograste).", ejemplo: "Soy organizada. En mi último trabajo hice una hoja para controlar las entregas y dejamos de perder conduces. También se me da bien tratar con clientes molestos, porque escucho antes de contestar.", evita: "Una lista de adjetivos sin prueba: responsable, puntual, proactivo, dinámico." },
  { id: "g5", p: "¿Cuál es tu mayor debilidad?", buscan: "Honestidad y que estés trabajando en mejorar.", como: "Di algo real pero que no sea clave para el puesto, y explica qué haces para mejorarlo (un curso, una técnica). Evita «soy muy perfeccionista».", ejemplo: "Me costaba hablar en reuniones. Desde hace unos meses llevo mis puntos anotados y me ofrezco a presentar el reporte semanal. Todavía me pongo nerviosa, pero ya lo hago.", evita: "Decir que no tienes ninguna, o confesar algo que el puesto necesita todos los días." },
  { id: "g6", p: "Cuéntame de una vez que resolviste un problema difícil (con un cliente, un compañero o en el trabajo).", buscan: "Cómo actúas bajo presión. Quieren una historia concreta.", como: "Usa el orden: situación (qué pasó), lo que te tocaba, lo que hiciste tú y el resultado. Si puedes, con un número.", tipo: "historia", ejemplo: "Un cliente recibió un pedido incompleto un viernes por la tarde. A mí me tocaba resolver los reclamos. Revisé el conduce, encontré el error y coordiné con el chofer para que saliera otra entrega esa misma tarde. El cliente recibió todo y volvió a comprar el mes siguiente.", evita: "Contar lo que hizo «el equipo» sin decir qué hiciste tú." },
  { id: "g7", p: "¿Cuánto aspiras a ganar?", buscan: "Que conozcas el mercado y que tu aspiración quepa en su presupuesto.", como: "Da un rango realista en pesos según el puesto y tu experiencia (mira el salario de vacantes parecidas). Puedes decir que es negociable según los beneficios.", tipo: "salario", ejemplo: "Por lo que he visto en vacantes parecidas y por mis tres años de experiencia, aspiro a entre [RD$ mínimo] y [RD$ máximo] al mes. Me gustaría conocer también los beneficios.", evita: "«Lo que ustedes me quieran pagar.»" },
  { id: "g8", p: "¿Tienes disponibilidad para horarios rotativos o fines de semana?", buscan: "Que seas claro con tu disponibilidad desde el principio.", como: "Responde con honestidad qué horarios puedes cumplir. Si tienes estudios u otro compromiso, dilo y propone una solución.", ejemplo: "Puedo trabajar de lunes a sábado en cualquier turno. Los domingos en la mañana tengo clases, y podría entrar desde las dos de la tarde.", evita: "Decir que sí a todo y pedir cambios la primera semana." },
  { id: "g9", p: "¿Dónde te ves en 2 o 3 años?", buscan: "Que quieras quedarte y crecer, no irte en tres meses.", como: "Habla de crecer dentro del área: aprender más, asumir más responsabilidades, quizás un puesto de supervisión.", ejemplo: "Me gustaría dominar bien este puesto y, en unos años, estar preparado para supervisar un equipo. Estoy haciendo un curso de Excel pensando en eso.", evita: "«En su puesto», dicho en broma, o contar que piensas poner tu negocio pronto." },
  { id: "g10", p: "¿Tienes alguna pregunta para nosotros?", buscan: "Interés real en el puesto.", como: "Siempre ten 1 o 2 preguntas: ¿cómo es un día normal en este puesto? ¿cómo miden el buen desempeño? ¿cuáles son los próximos pasos del proceso?", ejemplo: "Sí. ¿Qué espera la empresa de la persona en los primeros tres meses? ¿Y cuándo piensan tomar la decisión?", evita: "Contestar que no, que todo quedó claro." },
];

const R = (rol: string, l: [string, string, string][]): Pregunta[] => l.map(([p, buscan, como], i) => ({ id: `${rol}${i}`, p, buscan, como, rol }));

export const POR_ROL: Record<string, Pregunta[]> = {
  cliente: R("cliente", [
    ["¿Qué harías con un cliente muy molesto que te grita por teléfono?", "Calma, empatía y que sepas seguir un proceso.", "Explica que escuchas sin interrumpir, reconoces su molestia, buscas la solución dentro de lo que puedes ofrecer y das seguimiento. Si tienes un ejemplo real, cuéntalo."],
    ["¿Cómo te va con las metas de llamadas y de calidad?", "Que entiendas que en call center se mide todo.", "Cuenta cómo cumpliste metas antes (con números si los tienes) y cómo te organizas para no bajar la calidad."],
    ["Cuéntame de una vez que no podías darle al cliente lo que pedía.", "Que sepas decir que no con respeto.", "Explica qué pidió, por qué no se podía, qué alternativa ofreciste y cómo terminó la llamada."],
    ["¿Qué haces si no sabes la respuesta a lo que te preguntan?", "Que no inventes información.", "Di que lo reconoces, consultas al supervisor o al sistema y vuelves con la respuesta en el tiempo que prometiste."],
  ]),
  caja: R("caja", [
    ["¿Qué haces si al final del turno te falta dinero en la caja?", "Honestidad y que conozcas el procedimiento.", "Di que reportas de inmediato al supervisor, revisas transacciones y comprobantes, y explica cómo evitas errores (contar al recibir, verificar billetes)."],
    ["¿Cómo atiendes una fila larga sin que los clientes se molesten?", "Rapidez sin perder amabilidad.", "Habla de saludar a todos, trabajar con orden, pedir apoyo para abrir otra caja si hace falta y mantener la calma."],
    ["Recibes un billete que te parece falso. ¿Qué haces?", "Que sigas el procedimiento sin acusar a nadie.", "Explica que lo verificas con las medidas de seguridad, pides otra forma de pago con respeto y llamas al supervisor."],
    ["¿Cómo haces el cuadre de caja?", "Que conozcas los pasos.", "Dilos en orden: fondo inicial, efectivo, tarjetas, comprobantes, diferencia y entrega. Si nunca lo has hecho, dilo y cuenta cómo manejas dinero en otra situación."],
  ]),
  ventas: R("ventas", [
    ["Véndeme este bolígrafo (o cualquier producto).", "Que preguntes antes de ofrecer.", "Primero pregunta qué necesita la persona, luego conecta el producto con esa necesidad y cierra con una propuesta clara."],
    ["¿Cómo manejas un «no» del cliente?", "Perseverancia sin presionar de más.", "Explica que preguntas el motivo, respondes la objeción, y si sigue en no, dejas buena impresión y das seguimiento después."],
    ["¿Qué meta tenías y cuánto cumplías?", "Un número real.", "Di la meta del mes, tu promedio y qué hacías cuando ibas atrasado. Si no tenías meta, habla de cuántos clientes atendías."],
    ["¿Cómo consigues clientes nuevos?", "Que tengas un método propio.", "Menciona de dónde salían (visitas, referidos, redes, llamadas), cuántos contactabas por semana y cómo les dabas seguimiento."],
  ]),
  almacen: R("almacen", [
    ["¿Cómo te aseguras de que un pedido salga completo y correcto?", "Orden y cuidado con los detalles.", "Habla de verificar contra la orden, revisar cantidades y estado, y marcar o escanear cada producto."],
    ["¿Tienes experiencia con inventarios o montacargas?", "Qué sabes hacer realmente y si tienes certificación.", "Di con claridad qué has hecho y por cuánto tiempo. Si no lo has hecho, muestra disposición a aprender y menciona algo parecido que sí hiciste."],
    ["El sistema dice que hay 50 unidades y tú cuentas 46. ¿Qué haces?", "Que no ajustes el número sin investigar.", "Cuentas otra vez, revisas entradas, salidas y ubicaciones, y reportas la diferencia por escrito antes de ajustar."],
    ["¿Qué cuidas para no accidentarte tú ni otra persona?", "Hábitos de seguridad.", "Habla de cómo levantas peso, del equipo de protección, de los pasillos despejados y de no pasar por debajo de una carga."],
  ]),
  admin: R("admin", [
    ["¿Cómo organizas tu día cuando tienes muchas tareas a la vez?", "Organización y prioridades.", "Explica tu método: lista de pendientes, lo urgente primero, agenda, y avisar a tiempo si algo se atrasa."],
    ["¿Qué tan bien manejas Excel y Office?", "Nivel real, sin exagerar.", "Da ejemplos de lo que haces: tablas, fórmulas, reportes, correspondencia. Si estás aprendiendo algo, dilo."],
    ["¿Cómo manejas información confidencial?", "Discreción.", "Explica dónde la guardas, quién puede verla y qué respondes cuando alguien te pregunta por algo que no le toca."],
    ["Cometiste un error en un documento que ya se envió. ¿Qué haces?", "Que avises rápido.", "Informas a tu superior, envías la corrección y cuentas qué revisas ahora para que no se repita."],
  ]),
  contabilidad: R("contabilidad", [
    ["¿Qué haces si una conciliación bancaria no cuadra?", "Método y paciencia para encontrar la diferencia.", "Revisa partidas en tránsito, cheques no cobrados, cargos bancarios y errores de registro, paso a paso. Cuenta un caso real si lo tienes."],
    ["¿Qué declaraciones de la DGII has preparado?", "Experiencia concreta.", "Menciona las que has hecho (ITBIS, IR-17, 606, 607…) y con qué sistema. Si no las has hecho, di qué parte conoces."],
    ["¿Cómo organizas un cierre de mes?", "Que trabajes con calendario.", "Di qué haces primero, qué pides a otras áreas, tus fechas límite y cuántos días te toma."],
    ["Un superior te pide registrar un gasto sin comprobante. ¿Qué haces?", "Integridad.", "Explicas el riesgo fiscal, propones cómo sustentarlo y dejas la consulta por escrito."],
  ]),
  chofer: R("chofer", [
    ["¿Qué haces si te retrasa un tapón y no llegas a tiempo a una entrega?", "Responsabilidad y comunicación.", "Avisas de inmediato al supervisor o al cliente, das un tiempo estimado real y buscas la mejor ruta."],
    ["¿Cómo cuidas el vehículo?", "Que lo trates como tuyo.", "Habla de revisar aceite, gomas y luces, reportar averías a tiempo y manejar a la defensiva."],
    ["¿Qué categoría de licencia tienes y qué vehículos has manejado?", "Que cumplas el requisito.", "Di la categoría, si está vigente, los vehículos y las rutas que conoces."],
    ["Tienes un choque leve durante una entrega. ¿Qué haces?", "Calma y procedimiento.", "Primero ves si hay heridos, no te vas del lugar, avisas a la empresa y al seguro, tomas fotos y haces el reporte."],
  ]),
  turismo: R("turismo", [
    ["¿Cómo atenderías a un huésped que se queja de su habitación?", "Servicio y solución rápida.", "Escuchas, te disculpas en nombre del hotel, das una solución o escalas al supervisor, y das seguimiento."],
    ["¿Qué idiomas hablas y en qué nivel?", "Nivel real para atender huéspedes.", "Di tu nivel con honestidad y da un ejemplo de cómo lo has usado. Puede que te hagan una pregunta en inglés: prepárate."],
    ["El restaurante está lleno y faltó un compañero. ¿Cómo te organizas?", "Trabajo en equipo bajo presión.", "Cuenta cómo repartes las mesas, a quién le avisas y cómo le explicas la espera al cliente."],
    ["¿Qué harías para que un huésped quiera volver?", "Detalle en el servicio.", "Da un ejemplo pequeño y real, como recordar su nombre o resolverle algo antes de que lo pida."],
  ]),
  tecnologia: R("tecnologia", [
    ["Cuéntame de un problema técnico difícil que resolviste.", "Cómo piensas y diagnosticas.", "Describe el problema, cómo encontraste la causa, qué hiciste y el resultado. Explícalo simple."],
    ["¿Cómo te mantienes al día con la tecnología?", "Ganas de aprender.", "Menciona cursos, certificaciones, comunidades o proyectos personales."],
    ["¿Cómo le explicas un problema técnico a alguien que no es del área?", "Que te entiendan los usuarios.", "Elige un caso y explícalo ahí mismo sin siglas. Esa es la prueba."],
    ["Tienes cinco solicitudes urgentes. ¿Cuál atiendes primero?", "Criterio para priorizar.", "Habla de a cuánta gente afecta, si detiene la operación y cómo les avisas a los demás cuánto van a esperar."],
  ]),
  produccion: R("produccion", [
    ["¿Cómo cumples la meta de producción sin bajar la calidad?", "Ritmo constante y atención.", "Habla de seguir el método, revisar tu trabajo y avisar si una máquina o material falla."],
    ["¿Tienes disponibilidad para turnos rotativos?", "Claridad con tu horario.", "Responde con honestidad y menciona si tienes transporte para llegar en cada turno."],
    ["Ves que una pieza sale con defecto. ¿Qué haces?", "Que no la dejes pasar.", "La separas, avisas al supervisor o a calidad y revisas si las anteriores salieron igual."],
    ["¿Qué equipo de protección has usado y por qué es importante?", "Que te cuides sin que te persigan.", "Nombra el que usaste (guantes, tapones, lentes, botas) y un riesgo que evita cada uno."],
  ]),
  rrhh: R("rrhh", [
    ["¿Cómo manejas un proceso cuando el líder quiere contratar a alguien que no cumple el perfil?", "Criterio técnico y tacto para decir que no.", "Cuenta que revisas el perfil con el líder, muestras la evidencia de la entrevista y las pruebas, y buscas un acuerdo. Usa un caso real sin dar nombres."],
    ["¿Qué indicadores de Gestión Humana has manejado?", "Que tomes decisiones con datos.", "Menciona los que de verdad llevaste (tiempo de contratación, rotación, ausentismo), cómo los medías y qué cambió gracias a ellos."],
    ["Un colaborador te cuenta algo delicado sobre su supervisor. ¿Qué haces?", "Confidencialidad y procedimiento.", "Escuchas sin prometer silencio total, documentas, explicas los pasos y activas el protocolo que tenga la empresa."],
    ["¿Cómo cubres una vacante que lleva dos meses abierta?", "Que revises la causa antes de publicar otra vez.", "Habla de revisar el perfil y el salario con el líder, cambiar la fuente de reclutamiento y medir en qué etapa se caen los candidatos."],
  ]),
  salud: R("salud", [
    ["¿Qué haces si un familiar reclama por la espera?", "Empatía sin descuidar al paciente.", "Explica que escuchas, informas lo que puedes informar, das un tiempo realista y avisas a la persona encargada si hace falta."],
    ["¿Cómo evitas errores con los medicamentos?", "Que sigas un protocolo siempre.", "Describe cómo verificas paciente, medicamento, dosis, vía y hora, y que preguntas cuando algo no está claro."],
    ["Tienes varios pacientes a la vez. ¿Cómo decides a quién atiendes primero?", "Criterio clínico y prioridad.", "Explica que vas por gravedad según el protocolo, y que avisas al equipo si no das abasto."],
    ["Notas que un compañero cometió un error con un paciente. ¿Qué haces?", "Que el paciente vaya primero.", "Aseguras al paciente, avisas de inmediato a la persona responsable y lo reportas por el canal que corresponde."],
  ]),
  educacion: R("educacion", [
    ["¿Cómo manejas a un estudiante que interrumpe la clase?", "Autoridad con respeto.", "Habla de acuerdos claros desde el inicio, conversar en privado para entender qué pasa e involucrar a la familia u orientación si se repite."],
    ["¿Cómo sabes que tus estudiantes aprendieron?", "Que evalúes más allá de un examen.", "Da ejemplos de cómo compruebas el aprendizaje y qué cambias cuando el grupo no lo logra."],
    ["¿Qué haces con un estudiante que va más atrasado que el grupo?", "Que adaptes la enseñanza.", "Cuenta cómo identificas dónde se quedó, qué actividad distinta le das y cómo compruebas que avanza."],
    ["¿Cómo te comunicas con una familia que está molesta?", "Respeto y límites.", "La recibes en privado, escuchas, muestras evidencias del trabajo del estudiante y acuerdan un próximo paso con fecha."],
  ]),
  marketing: R("marketing", [
    ["Cuéntame de una campaña que hiciste y su resultado.", "Que midas lo que haces.", "Di el objetivo, a quién iba dirigida, qué hiciste y el resultado con números. Lleva tu portafolio."],
    ["¿Qué harías con nuestras redes en el primer mes?", "Que las hayas mirado antes de llegar.", "Menciona algo que ya hacen bien, una oportunidad concreta y cómo medirías el cambio."],
    ["Una publicación recibe comentarios negativos. ¿Qué haces?", "Manejo de crisis con cabeza fría.", "Revisas si el reclamo es válido, consultas antes de responder, contestas sin pelear y llevas el caso a privado."],
    ["¿Cómo trabajas cuando el presupuesto es bajo?", "Que sepas priorizar.", "Cuenta en qué te concentraste, qué dejaste fuera y qué resultado dio."],
  ]),
  mantenimiento: R("mantenimiento", [
    ["Una máquina se detiene en plena producción. ¿Qué haces primero?", "Seguridad y método.", "Primero aseguras el equipo, luego preguntas qué pasó, revisas lo más probable y avisas cuánto puede tardar."],
    ["¿Qué diferencia hay entre mantenimiento preventivo y correctivo?", "Conocimiento básico claro.", "Explícalo con un ejemplo de un equipo que hayas trabajado."],
    ["¿Qué haces antes de tocar un equipo eléctrico?", "Que tu seguridad sea lo primero.", "Cortas la energía, bloqueas y señalizas, compruebas que no hay tensión y usas tu equipo de protección."],
    ["¿Cómo llevas el control de lo que reparas?", "Orden.", "Habla de las órdenes de trabajo, las piezas usadas y la fecha de la próxima revisión."],
  ]),
  ingenieria: R("ingenieria", [
    ["¿Qué haces si un proyecto se está atrasando?", "Que avises a tiempo y propongas salidas.", "Cuenta cómo identificas la causa, reorganizas tareas o recursos y comunicas el impacto en tiempo y costo."],
    ["¿Cómo aseguras la calidad y la seguridad en el trabajo?", "Que no sean solo papeles.", "Habla de inspecciones, charlas cortas, equipo de protección y cómo corriges cuando algo no cumple."],
    ["¿Qué programas y normas manejas?", "Tu nivel real.", "Di cuáles usas, para qué proyecto y con cuánta independencia. Lleva un ejemplo que puedas mostrar."],
    ["Cuéntame de un desacuerdo con un contratista o un cliente.", "Que negocies con datos.", "Explica la diferencia, qué revisaste (planos, contrato, cubicaciones) y a qué acuerdo llegaron."],
  ]),
  seguridad: R("seguridad", [
    ["¿Qué haces si alguien quiere entrar sin autorización?", "Firmeza sin buscar pleito.", "Explica que mantienes la calma, repites la norma, verificas con el responsable y lo dejas por escrito."],
    ["¿Cómo te mantienes alerta en un turno de noche?", "Responsabilidad.", "Menciona cómo descansas antes, organizas tus rondas y llevas el registro de novedades."],
    ["Encuentras una puerta abierta que debía estar cerrada. ¿Qué haces?", "Que no actúes a ciegas.", "Avisas por radio, revisas según el protocolo, no tocas lo que pueda ser evidencia y lo anotas con la hora."],
    ["¿Tienes tus documentos y permisos al día?", "Que puedas empezar pronto.", "Di cuáles tienes, hasta cuándo están vigentes y cuáles estás gestionando."],
  ]),
  limpieza: R("limpieza", [
    ["¿Cómo organizas el trabajo si tienes muchas áreas que limpiar?", "Orden y prioridades.", "Di por dónde empiezas (las áreas de más uso), cómo divides el tiempo y cómo revisas al final."],
    ["¿Qué cuidados tienes con los productos de limpieza?", "Que trabajes seguro.", "Habla de leer la etiqueta, no mezclar productos, usar guantes y guardarlos en su lugar."],
    ["Encuentras dinero o un objeto de valor mientras limpias. ¿Qué haces?", "Honestidad.", "Lo entregas de inmediato a la persona encargada y pides que quede anotado."],
    ["Alguien ensucia un área que acabas de terminar. ¿Cómo reaccionas?", "Buen trato.", "Di que lo resuelves sin discutir y que, si pasa siempre, lo hablas con tu supervisor."],
  ]),
  primer: R("primer", [
    ["No tienes experiencia. ¿Por qué deberíamos contratarte?", "Actitud, ganas de aprender y algo que lo demuestre.", "Habla de lo que sí tienes: estudios, cursos, pasantía, voluntariado, responsabilidades en casa o en la iglesia. Muestra que aprendes rápido con un ejemplo."],
    ["¿Qué sabes de este puesto?", "Que investigaste.", "Explica con tus palabras qué crees que hace la persona en ese puesto y por qué te gusta."],
    ["Cuéntame de algo que tuviste que aprender rápido.", "Capacidad de aprender.", "Usa algo de la escuela, un curso o la casa. Di qué era, cómo lo aprendiste y cuánto te tomó."],
    ["¿Cómo vas a combinar el trabajo con tus estudios?", "Que lo hayas pensado.", "Lleva tu horario de clases claro y di qué días y horas puedes trabajar sin fallar."],
  ]),
};

export const CONSEJOS_DIA = [
  "Cédula, 2 copias de tu CV y los documentos que te pidieron.",
  "Dirección exacta, nombre de quien te recibe y un teléfono por si te retrasas.",
  "Ropa limpia y cómoda, un poco más formal que la del día a día en esa empresa.",
  "Tus 2 historias y tu presentación de un minuto, dichas en voz alta una vez.",
  "Tu rango de salario anotado.",
  "2 preguntas para hacerles a ellos.",
  "Salir con tiempo para llegar 15 minutos antes, contando el tapón.",
  "Celular en silencio antes de entrar.",
];

export type Revision = { ok: boolean; texto: string }[];
/** Revisa la respuesta escrita: largo, ejemplo, número, cosas a evitar. */
export function revisarRespuesta(q: Pregunta, r: string): Revision {
  const t = r.trim();
  const palabras = t ? t.split(/\s+/).length : 0;
  const out: Revision = [];
  out.push({ ok: palabras >= 25 && palabras <= 170, texto: palabras < 25 ? "Muy corta: desarrolla un poco más (unas 3 o 4 frases)." : palabras > 170 ? "Muy larga: resume. En voz alta debe durar menos de 2 minutos." : "Buen largo para responder en voz alta." });
  if (q.tipo === "salario") out.push({ ok: /rd\$|\$|pesos|\d{2}[\s,.]?\d{3}|mil/i.test(t), texto: /rd\$|\$|pesos|\d{2}[\s,.]?\d{3}|mil/i.test(t) ? "Diste una cifra o un rango." : "Di un rango en pesos (ej.: entre RD$25,000 y RD$30,000)." });
  else {
    const ej = /por ejemplo|una vez|cuando|en mi (último|anterior)|logré|logre|me tocó|en [A-ZÁÉÍÓÚ]\w+/i.test(t);
    out.push({ ok: ej, texto: ej ? "Incluiste un ejemplo concreto." : "Agrega un ejemplo real: «Por ejemplo, en mi trabajo anterior…»." });
    if (q.tipo === "historia" || q.id === "g4" || q.id === "g1") out.push({ ok: /\d/.test(t), texto: /\d/.test(t) ? "Tiene un número que lo hace creíble." : "Si puedes, pon un número (clientes, meses, %, metas)." });
  }
  const malo = /(mi jefe era|odio|no s[eé] nada|por (el|la) (dinero|cuarto|paga)|me botaron|chisme|pelea)/i.test(t);
  if (malo) out.push({ ok: false, texto: "Evita hablar mal de otros o decir que solo es por dinero." });
  return out;
}
