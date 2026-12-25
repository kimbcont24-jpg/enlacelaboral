import { GENERALES, type Pregunta } from "@/lib/entrevista";
import { MOLDES } from "@/lib/entrevista-preparar";

/**
 * Guion de Nexa (25 dic 2026): cómo saluda, cómo pasa de una pregunta a otra y qué repregunta en cada caso.
 * Son frases fijas a propósito: así se pueden grabar una vez con una voz dominicana. Al cambiar una, hay que volver a grabarla.
 */
const g = (id: string) => GENERALES.find((x) => x.id === id)!;

/** Preguntas muy comunes en RD que no están en la lista de la página. */
export const MAS: Pregunta[] = [
  { id: "g11", p: "Cuéntame de una vez que te equivocaste en el trabajo.", buscan: "Que lo admitas y que hayas aprendido.", como: "Escoge un error real que ya resolviste. Di qué pasó, cómo lo arreglaste y qué haces distinto ahora.", tipo: "historia", evita: "Decir que nunca te has equivocado, o culpar a otra persona." },
  { id: "g12", p: "Si llamo a tu último supervisor, ¿qué me va a decir de ti?", buscan: "Que te conozcas y que la referencia coincida.", como: "Di dos cosas que esa persona diría y un hecho que lo demuestre. Avísale antes a esa persona que pueden llamarla.", evita: "Prometer una referencia que no vas a poder conseguir." },
  { id: "g13", p: "¿Desde cuándo podrías empezar?", buscan: "Una fecha clara.", como: "Si estás trabajando, di que debes dar tu preaviso y cuántos días son. Si no, di el día exacto. Ser responsable con tu empleo actual habla bien de ti." },
  { id: "g14", p: "¿Por qué zona vives y cómo llegarías hasta aquí?", buscan: "Que puedas llegar a tiempo todos los días.", como: "Di el sector, en qué te mueves y cuánto te toma en hora pico. Si es lejos, cuenta cómo lo vas a resolver. No tienes que dar tu dirección exacta." },
  { id: "g15", p: "¿Estás participando en otros procesos?", buscan: "Saber si tienen que decidir rápido.", como: "Puedes decir que sí sin nombrar empresas. Agrega por qué esta vacante te interesa más." },
  { id: "g16", p: "Hay más personas para este puesto. ¿Por qué te escogería a ti?", buscan: "Que sepas qué aportas, con prueba.", como: "Escoge lo que más pide la vacante y cuenta algo que hiciste que lo demuestre. No te compares con los demás.", evita: "«Porque lo necesito» o «porque soy el mejor»." },
  { id: "g17", p: "¿Qué sabes de esta empresa?", buscan: "Que hayas dedicado diez minutos a buscar.", como: "Di a qué se dedica, algo reciente que viste y por qué te llamó la atención." },
];

/** Otras formas de decir lo mismo, para que no suene igual cada vez. La primera es la escrita en la lista. */
const FORMAS: Record<string, string[]> = {
  g1: ["Para empezar, cuéntame quién eres y qué has hecho.", "Preséntate. ¿A qué te dedicas y qué te trae por aquí?"],
  g2: ["De todas las vacantes que hay, ¿por qué esta?"],
  g3: ["¿Qué pasó con tu último empleo? ¿Por qué saliste?"],
  g4: ["¿En qué se te da bien trabajar? Dame un ejemplo."],
  g5: ["¿Qué te cuesta trabajo y estás tratando de mejorar?"],
  g6: ["Cuéntame de un problema que se te presentó y cómo lo resolviste.", "Piensa en un día difícil en el trabajo. ¿Qué pasó y qué hiciste?"],
  g7: ["Hablemos de salario. ¿Cuánto tienes en mente?", "¿Cuál es tu aspiración salarial?"],
  g10: ["Ya terminé con mis preguntas. ¿Qué quieres saber tú?", "Ahora te toca a ti. ¿Qué me quieres preguntar?"],
};
/** Para quien busca su primer empleo: las historias pueden venir de la escuela, la casa o la comunidad. */
const PRIMERA: Record<string, string> = {
  g6: "Cuéntame de un problema que hayas resuelto. Puede ser de la escuela, de tu casa o de tu comunidad.",
  g11: "Cuéntame de una vez que te equivocaste en algo importante. ¿Qué hiciste después?",
  g12: "Si llamo a un profesor o a alguien que te conozca bien, ¿qué me va a decir de ti?",
};
function decirla(q: Pregunta, vuelta: number, primera: boolean): Pregunta {
  if (primera && PRIMERA[q.id]) return { ...q, p: PRIMERA[q.id]! };
  const l = [q.p, ...(FORMAS[q.id] ?? [])];
  return { ...q, p: l[vuelta % l.length]! };
}

/** El orden de una entrevista de aquí: conocerse, el puesto, una historia, lo práctico, el salario y las preguntas de la persona. */
export function armar(o: { real: boolean; /** La llamada corta de filtro: presentación, puesto, cómo llegas, salario y fecha. */ filtro?: boolean; delPuesto: Pregunta[]; temas: Pregunta[]; vuelta: number; primera: boolean }): Pregunta[] {
  const gira = <T,>(l: T[], n: number) => l.map((_, i) => l[(i + o.vuelta * n) % l.length]!).slice(0, n);
  const m = (id: string) => MAS.find((x) => x.id === id)!, n = o.real ? 2 : 1;
  if (o.filtro) return [g("g1"), [...gira(o.temas, 1), ...gira(o.delPuesto, 1), g("g4")][0]!, m("g14"), g("g7"), m("g13")].map((q) => decirla(q, o.vuelta, o.primera));
  const base = [...gira(o.temas, n), ...gira(o.delPuesto, n), ...gira([g("g4"), g("g2"), g("g5")], n)].slice(0, n);
  const historia = gira([g("g6"), m("g11")], 1)[0]!;
  const practica = gira(o.primera ? [m("g14"), m("g16"), m("g12"), m("g13")] : [m("g14"), g("g3"), m("g16"), m("g13"), m("g12"), m("g15"), m("g17")], 1)[0]!;
  return (o.real ? [g("g1"), ...base, historia, practica, g("g7"), g("g10")] : [g("g1"), ...base, historia]).map((q) => decirla(q, o.vuelta, o.primera));
}

export const SALUDOS = { calma: "Hola, soy Nexa. Vamos con calma, esto es para practicar.", filtro: "Buenas, te llama Nexa, de reclutamiento. Son cinco preguntas rápidas.", real: "Buenas, soy Nexa. Gracias por venir. Vamos a empezar." };
export const DESPEDIDA = "Eso es todo de mi parte. Gracias por tu tiempo.";
const PUENTES = {
  bien: ["Muy claro, gracias.", "Bien, eso me dice bastante.", "Gracias por contármelo."],
  normal: ["De acuerdo.", "Entiendo.", "Bien, sigamos.", "Gracias."],
  salario: ["Perfecto, lo anoto."],
  salto: ["No pasa nada, sigamos."],
};
export const puente = (tipo: keyof typeof PUENTES, i: number) => PUENTES[tipo][i % PUENTES[tipo].length]!;

/** Cuando a la respuesta le falta algo, según lo que falte. */
const FALTA: Record<string, string[]> = {
  malo: ["¿Y qué te gustaría encontrar aquí?"],
  cifra: ["Necesito un número para avanzar. ¿Qué rango tienes en mente?"],
  pregunta: ["¿Seguro que no quieres saber nada del puesto?"],
  corta: ["Cuéntame un poco más.", "Dame más detalles, por favor."],
  tu: ["Me hablas del equipo. ¿Qué hiciste tú?"],
  accion: ["¿Y qué hiciste tú?"],
  resultado: ["¿Y en qué terminó eso?", "¿Y qué pasó al final?"],
  contexto: ["¿Dónde fue eso y qué hacías ahí?"],
  motivo: ["¿Y por qué te interesa este puesto?"],
  numero: ["¿De cuántos clientes, personas o pesos hablamos?"],
  mejorar: ["¿Y qué estás haciendo para mejorarlo?"],
  prueba: ["Dame un ejemplo de eso."],
  larga: ["Si me lo resumes en dos frases, ¿qué me dirías?"],
};
export const porLoQueFalta = (id: string, i: number): string | null => { const l = FALTA[id]; return l ? l[i % l.length]! : null; };

/** Cuando la respuesta está completa: lo que una persona con experiencia entrevistando preguntaría después. */
export const SIGUE: Record<string, string> = {
  g1: "¿Qué es lo que más te gusta de lo que haces?", g2: "¿Y qué harías si te llaman de otro sitio la semana que viene?", g3: "¿Volverías a trabajar ahí?", g4: "¿Y cómo nos serviría eso aquí?", g5: "¿Te ha traído problemas alguna vez?",
  g6: "Si te pasara otra vez, ¿qué harías distinto?", g7: "Está un poco por encima de lo que teníamos pensado. ¿Qué tan flexible eres?", g9: "¿Y qué te falta aprender para llegar ahí?",
  g11: "¿Quién se dio cuenta del error, tú u otra persona?", g12: "¿Y qué me diría que tienes que mejorar?", g13: "¿Y si te necesitara antes?", g14: "¿Y si un día hay un tapón o no pasa la guagua?", g15: "Si te hacen dos ofertas, ¿qué pesa más para ti?", g16: "¿Y qué te falta para este puesto?", g17: "¿Y a quién crees que le vendemos o le servimos?",
  cliente0: "¿Y si te insulta?", cliente1: "¿Qué hacías el mes que no llegabas a la meta?", cliente2: "¿El cliente se quedó tranquilo?", cliente3: "¿Y si el supervisor no contesta?",
  caja0: "¿Y si es poco dinero? ¿Lo pondrías de tu bolsillo sin decir nada?", caja1: "¿Y si alguien se queja de que otro se coló?", caja2: "¿Y si el cliente te dice que ese billete se lo diste tú?", caja3: "¿Cuánto era lo más que manejabas en un turno?",
  ventas0: "Está caro. ¿Por qué lo compraría?", ventas1: "¿Cuántas veces insistes antes de parar?", ventas2: "¿Y el mes que peor te fue, qué pasó?", ventas3: "¿Cuántos de esos contactos terminaban comprando?",
  almacen0: "¿Alguna vez salió uno mal? ¿Qué hiciste?", almacen1: "¿Cuál es la carga más delicada que has movido?", almacen2: "¿Y si el supervisor te dice que lo ajustes y ya?", almacen3: "¿Qué haces si un compañero no usa su equipo de protección?",
  admin0: "¿Y si dos jefes te piden algo para la misma hora?", admin1: "¿Qué fue lo más complicado que hiciste en Excel?", admin2: "¿Y si quien te pregunta es un gerente de otra área?", admin3: "¿Y si nadie se ha dado cuenta del error?",
  contabilidad0: "¿Cuánto tiempo le dedicas antes de pedir ayuda?", contabilidad1: "¿Y cuál te dio más trabajo?", contabilidad2: "¿Qué haces si un área no te entrega a tiempo?", contabilidad3: "¿Y si te lo pide por segunda vez?",
  chofer0: "¿Y si el cliente ya no quiere recibir la mercancía?", chofer1: "¿Qué haces si oyes un ruido raro en plena ruta?", chofer2: "¿Has tenido algún accidente?", chofer3: "¿Y si la otra persona quiere arreglarlo ahí mismo?",
  turismo0: "¿Y si el hotel está lleno y no hay otra habitación?", turismo1: "Now in English, please. How would you welcome a guest?", turismo2: "¿Y si un cliente se levanta para irse?", turismo3: "¿Me das un ejemplo de algo que ya hiciste?",
  tecnologia0: "¿Cómo te aseguraste de que no volviera a pasar?", tecnologia1: "¿Qué fue lo último que aprendiste y dónde lo usaste?", tecnologia2: "¿Y si sigue sin entenderte?", tecnologia3: "¿Y si uno de los cinco es el gerente general?",
  produccion0: "¿Y si te piden subir el ritmo y ves que la calidad baja?", produccion1: "¿Cómo llegarías al turno de noche?", produccion2: "¿Y si para avisar hay que detener la línea?", produccion3: "¿Qué haces si te incomoda para trabajar?",
  rrhh0: "¿Y si el líder insiste y es el gerente general?", rrhh1: "¿Y qué decisión se tomó con ese dato?", rrhh2: "¿Y si te pide que no se lo digas a nadie?", rrhh3: "¿Y si el problema es el salario?",
  salud0: "¿Y si el familiar levanta la voz?", salud1: "¿Qué haces si no entiendes la letra de la orden?", salud2: "¿Y si llega otro paciente más grave?", salud3: "¿Y si ese compañero te pide que no digas nada?",
  educacion0: "¿Y si lo vuelve a hacer al día siguiente?", educacion1: "¿Qué cambias cuando la mitad del grupo no aprobó?", educacion2: "¿Y qué hace el resto del grupo mientras tanto?", educacion3: "¿Y si la familia tiene razón?",
  marketing0: "¿Qué no funcionó de esa campaña?", marketing1: "¿Qué quitarías de lo que hacemos hoy?", marketing2: "¿Y si el comentario es verdad?", marketing3: "¿Y cómo mediste ese resultado?",
  mantenimiento0: "¿Y si producción te presiona para arrancarla ya?", mantenimiento1: "¿Cuál de los dos hacías más?", mantenimiento2: "¿Y si te dicen que no hay tiempo para eso?", mantenimiento3: "¿Cómo sabes que una pieza ya no aguanta?",
  ingenieria0: "¿Y a quién se lo dices primero?", ingenieria1: "¿Has tenido que detener un trabajo por seguridad?", ingenieria2: "¿Qué parte haces sin ayuda?", ingenieria3: "¿Quién cedió más?",
  seguridad0: "¿Y si te dice que es familia del dueño?", seguridad1: "¿Qué haces si el relevo no llega?", seguridad2: "¿Entras o esperas apoyo?", seguridad3: "¿Cuál te falta por renovar?",
  limpieza0: "¿Y si te dan la mitad del tiempo?", limpieza1: "¿Qué dos productos nunca se mezclan?", limpieza2: "¿Y si nadie te vio encontrarlo?", limpieza3: "¿Y si te contesta mal?",
  primer0: "¿Y qué harías la primera semana para aprender rápido?", primer1: "¿Qué parte crees que te va a costar más?", primer2: "¿Quién te ayudó?", primer3: "¿Y en época de exámenes?",
  "h-aprender": "¿Y cuánto te tomó hacerlo sin ayuda?",
  "t-liderar": "¿Y si esa persona lleva más años que tú en la empresa?", "t-excel": "¿Qué fórmula usas más?", "t-cliente": "¿Qué aprendiste de ese cliente?", "t-ventas": "¿Y qué cambiaste el mes siguiente?", "t-inventario": "¿Y qué hacías cuando faltaba algo?", "t-turnos": "¿Hay algún día que no puedas?", "t-ruta": "¿Has tenido multas o accidentes?",
  "t-presion": "¿Qué dejaste para el otro día?", "t-equipo": "¿Y cómo quedó la relación con esa persona?", "t-orden": "¿Y cuando algo se te olvida, qué haces?", "t-comunicacion": "¿Qué haces ahora para que no se repita?", "t-calidad": "¿Alguna vez detuviste algo porque no cumplía?", "t-estudia": "¿Y si te cambian el horario de una materia?", "t-conta": "¿Con qué sistema lo hacías?", "t-iniciativa": "¿Alguien te lo pidió o salió de ti?", "t-detalle": "¿Se te ha pasado algo alguna vez?", "t-datos": "¿Y quién usó ese reporte?", "t-cocina": "¿Qué haces si un plato vuelve a la cocina?", "t-caja": "¿Te ha faltado dinero alguna vez?", "t-sistemas": "¿Qué haces cuando el sistema se cae?", "t-negociar": "¿Y qué tuviste que ceder?", "t-cobros": "¿Y si te promete pagar y no paga?", "t-puntual": "¿Y si se te presenta algo camino al trabajo?", "t-viajar": "¿Cuántos días podrías estar fuera?",
};
/** Repreguntas en inglés, para leerlas y escucharlas en ese idioma. */
export const EN_INGLES = new Set(["turismo1"]);

/** Todo lo que Nexa puede decir en voz alta, sin repetir. Sirve de guion para grabar su voz. */
export function frasesDeNexa(preguntas: string[]): string[] {
  return [...new Set([...Object.values(SALUDOS), ...Object.values(PUENTES).flat(), DESPEDIDA, ...GENERALES.map((x) => x.p), ...MAS.map((x) => x.p), ...Object.values(FORMAS).flat(), ...Object.values(PRIMERA), ...MOLDES.map((x) => x.q.p), ...preguntas, ...Object.values(FALTA).flat(), ...Object.values(SIGUE)])];
}
