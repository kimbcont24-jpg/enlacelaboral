/**
 * Examen de Nexa: respuestas como las dice la gente, con lo que una entrevistadora diría que falta.
 * Son respuestas inventadas. Cuando haya respuestas reales donadas con permiso, van aquí.
 * Correr: npx esbuild scripts/pruebas/nexa-examen.ts --bundle --format=esm --platform=node --alias:@=./src --outfile=/tmp/examen.mjs && node /tmp/examen.mjs
 */
import { GENERALES, POR_ROL, type Pregunta } from "@/lib/entrevista";
import { MAS, SIGUE } from "@/lib/entrevista-guion";
import { analizar, mejorVoz, repregunta, temasDe } from "@/lib/entrevista-escucha";

const TODAS: Pregunta[] = [...GENERALES, ...MAS, ...Object.values(POR_ROL).flat(), ...temasDe({ titulo: "", requisitos: ["liderazgo excel inglés servicio al cliente metas de ventas inventario turnos rotativos licencia de conducir bajo presión trabajo en equipo organizada comunicación conciliaciones control de calidad manejo de efectivo manipulación de alimentos sap kpi negociación gestión de cobros proactivo atención al detalle estudiante disponibilidad para viajar puntual"] }).map((t) => t.q)];
const q = (id: string) => { const x = TODAS.find((p) => p.id === id); if (!x) throw new Error(id); return x; };
/** [pregunta, respuesta, lo que se acepta como consejo principal; "ok" = completa] */
const CASOS: [string, string, string[]][] = [
  ["g1", "bueno yo soy maría tengo tres años en servicio al cliente en un call center y antes estuve en una tienda de ropa me gusta mucho tratar con la gente y quiero este puesto porque me queda un horario que me permite estudiar y porque quiero crecer en esta área", ["ok"]],
  ["g1", "yo soy una persona responsable trabajadora puntual me gusta aprender y soy muy amigable con todo el mundo me llevo bien con la gente y siempre doy lo mejor de mí en todo lo que hago en la vida", ["contexto"]],
  ["g1", "me llamo josé", ["corta"]],
  ["g1", "llevo cinco años de chofer para una suplidora he manejado camiones de tres toneladas en la ruta del cibao y nunca he tenido un accidente conozco bien las calles de santiago la vega y moca", ["motivo"]],
  ["g2", "porque necesito trabajo", ["corta", "motivo"]],
  ["g2", "vi que ustedes tienen varias sucursales y que están creciendo me gusta el área de farmacia y como yo trabajé en una siento que puedo aportar desde el primer día", ["ok"]],
  ["g3", "se terminó el contrato era temporal por la temporada alta y ahora busco algo más estable", ["ok"]],
  ["g3", "me fui porque el jefe era un abusador y no me pagaba las horas extras una porquería de sitio", ["malo"]],
  ["g3", "pasaba dos horas en guagua todos los días y decidí buscar algo más cerca de mi casa", ["ok"]],
  ["g4", "soy responsable puntual proactivo y trabajo bien bajo presión también soy muy organizado y me adapto rápido a los cambios", ["prueba"]],
  ["g4", "soy muy organizada en mi último trabajo el archivo era un desorden y yo lo puse por fecha y por cliente y ya la gente encontraba los papeles en un minuto", ["ok"]],
  ["g5", "me da vergüenza hablar en público delante de mucha gente cuando hay reuniones grandes me pongo nerviosa", ["mejorar"]],
  ["g5", "me cuesta delegar pero estoy tratando de repartir las tareas al principio de la semana y revisar solo al final", ["ok"]],
  ["g5", "ninguna yo no tengo debilidades", ["corta", "mejorar"]],
  ["g6", "un cliente llegó molesto porque le cobraron dos veces yo revisé el sistema vi que era verdad le pedí disculpas y le devolví el dinero ahí mismo el señor se fue tranquilo y siguió comprando con nosotros", ["ok", "numero"]],
  ["g6", "bueno en el hotel se fue la luz con el restaurante lleno y nosotros nos organizamos todos y resolvimos la situación entre todos los compañeros buscando velas y sirviendo lo que ya estaba hecho", ["tu"]],
  ["g6", "en el almacén se perdió una mercancía y yo me puse a revisar las cámaras y las facturas de toda la semana hasta que encontré el error de quien la despachó", ["resultado"]],
  ["g6", "yo siempre resuelvo los problemas hablando con la gente porque hablando se entiende la gente y yo soy una persona muy tranquila que no le gusta pelear con nadie", ["contexto", "accion"]],
  ["g6", "una vez en la empresa hubo un problema con una factura", ["corta"]],
  ["g7", "lo que ustedes entiendan", ["cifra"]],
  ["g7", "entre treinta y treinta y cinco mil pesos dependiendo de los beneficios", ["ok"]],
  ["g7", "busco unos 28 mil mensuales", ["ok"]],
  ["g7", "yo gano 25,000 ahora mismo y me gustaría subir a 32,000", ["ok"]],
  ["g10", "no está todo claro gracias", ["pregunta", "corta"]],
  ["g10", "sí cuánta gente hay en el equipo y cómo se mide el desempeño", ["ok"]],
  ["g11", "envié un correo a un cliente con el precio equivocado me di cuenta como a la hora lo llamé le expliqué y le mandé la cotización corregida el cliente la aceptó y desde ahí reviso dos veces antes de enviar", ["ok"]],
  ["g11", "la verdad es que yo casi no me equivoco porque soy muy cuidadoso con mi trabajo y siempre estoy pendiente de todo lo que me ponen a hacer en el día a día", ["contexto", "accion", "resultado"]],
  ["g12", "que soy responsable y que siempre llegaba temprano una vez cubrí a dos compañeros en diciembre y la tienda abrió a su hora", ["ok"]],
  ["g13", "tengo que dar quince días de preaviso donde estoy así que a mediados de mes", ["ok"]],
  ["g14", "vivo en los alcarrizos y cojo el metro me toma como cuarenta minutos", ["ok"]],
  ["g16", "porque yo necesito mucho este trabajo y le voy a poner todas las ganas del mundo se lo aseguro que no se va a arrepentir", ["prueba"]],
  ["caja0", "cuento otra vez con calma reviso los vouchers y si no aparece se lo digo a la supervisora de una vez para que quede por escrito", ["ok", "ejemplo"]],
  ["caja0", "eso a mí no me pasa", ["corta"]],
  ["caja2", "lo paso por la máquina y si no pasa le digo con respeto que me dé otro o que pague con tarjeta y llamo al encargado", ["ok", "ejemplo"]],
  ["cliente0", "lo dejo hablar no le subo la voz y después le explico lo que puedo hacer por él en el call center me pasó con una señora que tenía dos meses sin servicio yo le abrí el caso y la llamé al otro día", ["ok"]],
  ["almacen2", "vuelvo a contar y busco en las otras ubicaciones a ver si está mal puesto y si no aparece lo reporto antes de tocar el sistema", ["ok", "ejemplo"]],
  ["ventas2", "la meta eran cincuenta contratos al mes y yo cerraba entre cuarenta y ocho y sesenta", ["ok", "ejemplo"]],
  ["seguridad0", "le digo que no puede pasar sin autorización y llamo a la persona que él dice que lo está esperando si no me confirman no entra y lo escribo en el libro", ["ok", "ejemplo"]],
  ["chofer2", "tengo categoría tres está vigente hasta el 2028 he manejado camiones y guaguas de pasajeros", ["ok"]],
  ["primer0", "porque aprendo rápido en el liceo yo era la que organizaba las actividades y nunca falté", ["ok"]],
  ["mantenimiento2", "bajo el breaker le pongo el candado y verifico con el tester que no haya corriente antes de meter la mano", ["ok", "ejemplo"]],
  ["t-excel", "hago reportes de ventas con tablas dinámicas y uso buscarv para cruzar los códigos con los precios lo hacía todas las semanas en la distribuidora", ["ok", "ejemplo"]],
  ["t-cliente", "una señora llegó gritando que su pedido no estaba la escuché busqué el pedido estaba en otra sucursal lo mandé a buscar y se lo llevaron a su casa esa misma tarde ella llamó para dar las gracias", ["ok", "numero"]],
  ["t-puntual", "salgo una hora antes y si hay tapón cojo el metro", ["ok", "ejemplo", "corta"]],
  ["g6", "o sea yo trabajaba en una tienda y o sea llegó un cliente eh molesto entonces o sea yo lo atendí tú sabes y le cambié el producto y o sea al final se fue contento eran como 30 personas en la fila", ["muletillas"]],
];
let bien = 0; const mal: string[] = [];
for (const [id, t, vale] of CASOS) { const a = analizar(q(id), t), r = a.mejora?.id ?? "ok"; if (vale.includes(r)) bien++; else mal.push(`${id}: dio «${r}», se esperaba ${vale.join(" o ")} | tiene ${a.tiene.join(",")} | ${t.slice(0, 90)}`); }
console.log(`${bien} de ${CASOS.length}`); mal.forEach((x) => console.log(" -", x));
const sin = TODAS.filter((x) => !SIGUE[x.id] && !["g8", "g10", "t-ingles"].includes(x.id)).map((x) => x.id);
const sobran = Object.keys(SIGUE).filter((k) => !TODAS.some((x) => x.id === k));
console.log("sin repregunta propia:", sin.join(" ") || "ninguna", "| sobran:", sobran.join(" ") || "ninguna", "| preguntas:", TODAS.length, "| repreguntas:", Object.keys(SIGUE).length);
console.log("caja:", repregunta(q("caja0"), analizar(q("caja0"), CASOS.find((c) => c[0] === "caja0")![1]), 0)?.t);
const V = (l: string) => l.split(";").map((x) => { const [name, lang] = x.split("|"); return { name: name!, lang: lang! }; });
console.log("Edge:", mejorVoz(V("Microsoft Sabina - Spanish (Mexico)|es-MX;Microsoft Ramona Online (Natural) - Spanish (Dominican Republic)|es-DO;Microsoft Elvira Online (Natural) - Spanish (Spain)|es-ES"), "es")?.name);
console.log("Chrome:", mejorVoz(V("Microsoft Helena - Spanish (Spain)|es-ES;Google español|es-ES;Google español de Estados Unidos|es-US"), "es")?.name);
console.log("iPhone:", mejorVoz(V("Eddy (Spanish (Mexico))|es-MX;Grandma (Spanish (Mexico))|es-MX;Mónica|es-ES;Paulina|es-MX"), "es")?.name);
/** Segunda tanda: se escribió después de ajustar las reglas con la primera, para medir con respuestas que Nexa no había visto. */
const NUEVOS: [string, string, string[]][] = [
  ["g1", "soy enfermera graduada de la uasd tengo dos años en emergencias en un hospital público y me interesa esta clínica porque quiero especializarme en cuidados intensivos", ["ok"]],
  ["g1", "bueno mi nombre es luis tengo veintidós años vivo en villa mella con mi mamá y mis dos hermanos me gusta el baloncesto y la música", ["contexto", "motivo"]],
  ["g2", "me gusta el ambiente que se ve en sus redes y sé que dan entrenamiento a la gente nueva yo estoy buscando un sitio donde aprender", ["ok"]],
  ["g3", "cerraron la sucursal donde yo estaba y nos liquidaron a todos en octubre", ["ok"]],
  ["g4", "se me da bien enseñar cuando entraba gente nueva a la línea siempre me la ponían a mí y entrené como a quince personas", ["ok"]],
  ["g4", "aprendo rápido soy honesta y me gusta trabajar en equipo", ["prueba", "corta"]],
  ["g5", "me cuesta decir que no y se me llenaba el día ahora anoto todo en una agenda y le pregunto a mi jefa qué va primero", ["ok"]],
  ["g6", "se dañó el freezer un domingo y yo estaba sola llamé al técnico moví la carne al otro freezer y no se perdió nada", ["ok", "numero"]],
  ["g6", "un compañero no llegaba nunca a tiempo y yo hablé con él en privado le pregunté qué le pasaba y le dije que nos estaba afectando a todos", ["resultado"]],
  ["g6", "tuvimos que entregar un pedido grande y trabajamos hasta la noche y lo sacamos entre todos", ["tu", "corta"]],
  ["g7", "treinta y cinco mil", ["ok", "corta"]],
  ["g7", "yo prefiero que ustedes me digan primero cuánto pagan", ["cifra"]],
  ["g10", "me gustaría saber cuándo dan respuesta y si hay posibilidad de crecer", ["ok"]],
  ["g11", "di mal una vuelta le entregué quinientos pesos de más a un cliente lo reporté me lo descontaron y desde ese día cuento el dinero en voz alta", ["ok"]],
  ["g14", "en san cristóbal tengo motor propio en una hora estoy aquí", ["ok"]],
  ["g16", "yo sé usar el sistema que piden en la vacante lo usé dos años y entrené a tres personas en eso", ["ok"]],
  ["caja1", "saludo a la gente que está esperando para que sepan que ya voy y si la fila crece pido que abran otra caja", ["ok", "ejemplo"]],
  ["almacen0", "comparo la orden con lo que está en la paleta cuento por caja y le pongo mi inicial cuando está completo", ["ok", "ejemplo"]],
  ["limpieza2", "se lo llevo a la supervisora y le pido que lo anote una vez encontré un anillo en un baño y la huésped lo recuperó", ["ok"]],
  ["produccion2", "la aparto y le aviso a calidad porque si sigue saliendo así se daña el lote entero", ["ok", "ejemplo"]],
];
let b2 = 0; const m2: string[] = [];
for (const [id, t, vale] of NUEVOS) { const a = analizar(q(id), t), r = a.mejora?.id ?? "ok"; if (vale.includes(r)) b2++; else m2.push(`${id}: dio «${r}», se esperaba ${vale.join(" o ")} | tiene ${a.tiene.join(",")} | ${t.slice(0, 90)}`); }
console.log(`Segunda tanda: ${b2} de ${NUEVOS.length}`); m2.forEach((x) => console.log(" -", x));
