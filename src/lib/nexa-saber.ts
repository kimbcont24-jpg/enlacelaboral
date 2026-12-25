/**
 * Lo que Nexa sabe además de buscar (22 dic 2026): derechos laborales, la vacante que se está viendo, tu CV y la práctica de entrevista.
 *
 * DERECHOS: cifras del Código de Trabajo (Ley 16-92) leídas en la copia oficial del Ministerio de Trabajo el 22 dic 2026.
 * La reforma laboral aprobada en primera lectura en mayo de 2026 perimió y se reintrodujo en el Senado el 27 ago 2026: NO es ley.
 * Si se promulga, hay que revisar este archivo (paternidad, vacaciones, horas extras y teletrabajo son lo que más cambia).
 */
import { claridad, cierreDe, verificacion } from "@/lib/claridad";
import { cercania } from "@/lib/cercania";
import { DIVISOR_DIA, pesos, salarioNeto } from "@/lib/calculos";
import type { CV } from "@/lib/cv";
import { rolDe } from "@/lib/cv-ayuda";
import { GENERALES, POR_ROL, revisarRespuesta, type Pregunta } from "@/lib/entrevista";
import { viaAplicar } from "@/lib/mensajes";
import { montoDe, type Respuesta } from "@/lib/nexa";
import { contextoNexa } from "@/lib/nexa-contexto";
import { nombreEmpresa, presentar } from "@/lib/presentar";
import { MINIMOS } from "@/lib/radar-salarial";
import { recomendar } from "@/lib/recomendar";
import { sinTildes } from "@/lib/buscar";
import { deLaEmpresa, esDeLinkedIn, type Vacante } from "@/lib/vacantes";

/* ---------------- Derechos laborales ---------------- */
const LEY = "Según el Código de Trabajo vigente (Ley 16-92). Es orientación general; para tu caso, consulta gratis al Ministerio de Trabajo.";
const ley = (texto: string, puntos: string[] = [], mas: Partial<Respuesta> = {}): Respuesta => ({ texto, puntos: [...puntos, LEY], ...mas });

export function responderHoraExtra(texto: string): Respuesta {
  const n = montoDe(texto, true);
  if (!n) return ley("Las horas extra se pagan con recargo:", ["Hasta 68 horas a la semana: al menos 35 % más que la hora normal.", "De la 68 en adelante: al menos 100 % más.", "Dime tu sueldo mensual y te calculo cuánto vale tu hora extra."], { espera: "extra" });
  const hora = n / DIVISOR_DIA / 8;
  return ley(`Con ${pesos(n)} al mes, tu hora normal vale unos ${pesos(hora)}.`, [`Hora extra (35 % más): ${pesos(hora * 1.35)}`, `Después de 68 horas en la semana, o en feriado (100 % más): ${pesos(hora * 2)}`, "Calculado con jornada de 8 horas y 23.83 días al mes."]);
}

const DERECHOS: { re: RegExp; r: () => Respuesta }[] = [
  { re: /embaraz|licencia (de|por) maternidad|pre ?natal|post ?natal|dar a luz/, r: () => ley("El embarazo te protege en el trabajo.", ["Es nulo que la empresa termine tu contrato por desahucio durante el embarazo y hasta 3 meses después del parto.", "La licencia de maternidad es de 14 semanas (Convenio 183 de la OIT, ratificado por el país)."]) },
  { re: /paternidad|(nacio|nacimiento de) mi hij/, r: () => ley("Por el nacimiento de un hijo, al padre le tocan 2 días de licencia con sueldo.", ["Hay un proyecto en el Congreso para ampliarla, pero todavía no es ley."]) },
  { re: /licencia (por|de) (matrimonio|casarme|boda)|me voy a casar|(murio|fallecio|muerte de) (mi|un|una)|licencia por (luto|duelo|muerte|fallecimiento)/, r: () => ley("La ley da licencias con sueldo:", ["Matrimonio: 5 días.", "Fallecimiento de padres, abuelos, hijos o pareja: 3 días.", "Nacimiento de un hijo, para el padre: 2 días."]) },
  { re: /\bvacaciones\b/, r: () => ley("Te tocan vacaciones pagadas desde que cumples un año continuo:", ["De 1 a 5 años: 14 días laborables.", "Con 5 años o más: 18 días laborables.", "Si sales antes del año pero con más de 5 meses, te pagan una parte (de 6 a 12 días)."], { enlaces: [{ t: "Calcular mi liquidación", to: "/herramientas/liquidacion" }] }) },
  { re: /(trabajo|trabajar|turno|hora|horas) (nocturn[oa]s?|de noche) (se )?(paga|pagan|cobra)|recargo nocturno|pagan? (mas )?(de|por la) noche/, r: () => ley("La jornada nocturna va de 9:00 p. m. a 7:00 a. m. y se paga al menos 15 % más que la hora normal.") },
  { re: /feriados?\b|dias? no laborables?/, r: () => ley("Si trabajas un feriado, ese día se paga doble (100 % más). Si trabajas en tu descanso semanal, te toca ese mismo recargo o un descanso compensatorio.") },
  { re: /cuantas horas (se |debo |puedo |tengo que )?(trabaj|son)|jornada (legal|maxima|laboral|de trabajo)|44 horas|dia libre|descanso semanal/, r: () => ley("La jornada normal es de hasta 8 horas al día y 44 a la semana.", ["Te toca un descanso de 36 horas seguidas cada semana.", "Lo que pase de ahí son horas extra."]) },
  { re: /periodo (de prueba|probatorio)|tres meses de prueba|3 meses de prueba/, r: () => ley("El Código no fija un «período de prueba» con ese nombre. Las empresas usan los primeros 3 meses porque el preaviso y la cesantía empiezan a contar desde ahí.", ["Desde el primer día te tocan sueldo, inscripción en la seguridad social (TSS), regalía proporcional y horas extra."]) },
  { re: /salario minimo|sueldo minimo|minimo (de ley|legal)/, r: () => ({ texto: "Salario mínimo mensual del sector privado no sectorizado, vigente desde febrero de 2026:", puntos: [...MINIMOS.map((m) => `${m.t}: ${pesos(m.v)}`), "Otros sectores, como hoteles, zonas francas o construcción, tienen su propia tarifa. Confírmala con el Ministerio de Trabajo."] }) },
  { re: /bonificacion|participacion (en|de) los beneficios|\bbono de ley/, r: () => ley("La bonificación es el 10 % de las ganancias netas de la empresa, repartido entre quienes tienen contrato por tiempo indefinido.", ["Tope: 45 días de salario con menos de 3 años, y 60 días con 3 años o más.", "Se paga entre 90 y 120 días después del cierre fiscal. Si la empresa no tuvo ganancias, no toca."]) },
  { re: /no me (han pagado|pagan|pagaron|quieren pagar)|me deben (el |mi |la )?(sueldo|salario|quincena|regalia)|atraso (en|con) el pago/, r: () => ley("Tu sueldo tiene que pagarse en la fecha acordada, y nunca puede pasar más de un mes entre un pago y otro.", ["Reúne pruebas: contrato, mensajes, volantes o depósitos.", "Pide el pago por escrito y, si no responden, ve al Ministerio de Trabajo. Orientan sin costo."]) },
  { re: /(no me (tienen|han) (en |inscrit).{0,12}(tss|seguro)|inscri.{0,20}\btss\b|\btss\b|seguridad social|seguro medico de ley)/, r: () => ley("La empresa debe inscribirte en la seguridad social (TSS) desde que empiezas. Eso te da seguro de salud, pensión y riesgos laborales.", ["Si te descuentan AFP y SFS pero no apareces inscrito, puedes reclamar en la DIDA o en la TSS."]) },
  { re: /(derecho|firmar|copia|sin) .{0,14}contrato|contrato (verbal|escrito|de trabajo)/, r: () => ley("Aunque no hayas firmado nada, si trabajas bajo órdenes y te pagan, hay contrato y tienes los mismos derechos.", ["Pide el contrato por escrito, léelo completo y guarda una copia.", "Revisa sueldo, horario, funciones y fecha de inicio antes de firmar."]) },
  { re: /(pueden|puede) (preguntar|pedir|exigir).{0,40}(edad|hijos|religion|estado civil|embaraz|vih|foto|sexo)|prueba de (embarazo|vih|sida)|por mi edad|discrimin/, r: () => ley("Te deben evaluar por lo que sabes hacer. El Código prohíbe discriminar por sexo, edad, raza, religión u opinión política, entre otras razones.", ["Tampoco te pueden exigir una prueba de VIH para contratarte (Ley 135-11).", "Si una vacante de Enlace discrimina, repórtala y la revisamos."], { enlaces: [{ t: "Reportar una vacante", to: "/contacto", search: { tipo: "denuncia" } }] }) },
  { re: /renunci(ar|o|e)\b|carta de renuncia/, r: () => ley("Si renuncias, avisa por escrito y guarda copia. El preaviso depende del tiempo que llevas:", ["De 3 a 6 meses: 7 días.", "De 6 meses a 1 año: 14 días.", "Más de 1 año: 28 días.", "No te toca cesantía, pero sí sueldo pendiente, vacaciones y regalía proporcionales."], { enlaces: [{ t: "Calcular lo que me toca", to: "/herramientas/liquidacion" }] }) },
];

export function responderDerechos(texto: string, espera?: Respuesta["espera"]): Respuesta | null {
  const t = sinTildes(texto).replace(/[¿¡]/g, "").trim();
  if (espera === "extra" && montoDe(texto, true) && t.length < 40) return responderHoraExtra(texto);
  if (/horas? extras?|sobretiempo/.test(t)) return responderHoraExtra(texto);
  return DERECHOS.find((d) => d.re.test(t))?.r() ?? null;
}
export const TEMAS_DERECHOS = ["Horas extra", "Vacaciones", "Salario mínimo", "Período de prueba", "Embarazo", "Bonificación", "Renunciar", "No me han pagado"];

/* ---------------- La vacante que se está viendo ---------------- */
export type PreguntaVacante = "piden" | "hacer" | "ofrecen" | "sueldo" | "donde" | "horario" | "aplicar" | "encajo" | "confiable" | "parecidas";
export const SOBRE_VACANTE: [PreguntaVacante, string][] = [["encajo", "¿Encajo?"], ["hacer", "¿Qué se hace?"], ["piden", "¿Qué piden?"], ["sueldo", "¿Cuánto paga?"], ["ofrecen", "¿Qué ofrecen?"], ["donde", "¿Me queda cerca?"], ["horario", "¿Qué horario?"], ["aplicar", "¿Cómo aplico?"], ["confiable", "¿Es confiable?"], ["parecidas", "Ver parecidas"]];

const RE_VACANTE: [PreguntaVacante, RegExp][] = [
  ["encajo", /encajo|califico|soy apt[oa]|cumplo|me sirve|sirvo para|va conmigo/],
  ["parecidas", /parecid[ao]s|similares|otras (como|asi)/],
  ["confiable", /confiable|es real|verificad|es seria|estafa/],
  ["aplicar", /como (aplico|aplicar|postul|se aplica|hago para aplicar)|donde (mando|envio) (el|mi) (cv|curriculum)/],
  ["horario", /horario|turnos?\b|fines? de semana|a que hora|que dias/],
  ["sueldo", /(sueldo|salario)(?! (minimo|neto))|cuanto (pagan?|ofrecen|gana|se gana|es el pago)\b(?!.*\b(un|una|a los)\b)/],
  ["donde", /donde (es|queda|esta|seria)|cerca|lejos|ubicacion|direccion/],
  ["ofrecen", /que (ofrecen|dan)|beneficios/],
  ["hacer", /que (hay que|se|voy a|tengo que|tendria que|haria) ?(hacer|hace)?|funciones|de que (trata|es)|dia a dia|un dia (normal|en)|como es (el|un|ese|este) (dia|trabajo|puesto)/],
  ["piden", /que (piden|pide|requieren|necesito|exigen)|requisitos|piden experiencia/],
];
/** ¿La pregunta es sobre la vacante abierta? Solo frases cortas; «cajera en Santiago» sigue siendo una búsqueda. */
export function preguntaDeVacante(texto: string): PreguntaVacante | null {
  const t = sinTildes(texto).replace(/[¿¡?!]/g, "").trim();
  return t.length > 80 ? null : RE_VACANTE.find(([, re]) => re.test(t))?.[0] ?? null;
}

const corta = (l: string[], n = 6) => l.map((x) => x.replace(/[.;]\s*$/, "")).filter(Boolean).slice(0, n);

export function responderVacante(p: Exclude<PreguntaVacante, "parecidas">, job: Vacante, cv: CV | null, mia: string): Respuesta {
  const v = presentar(job);
  const mas = { chips: SOBRE_VACANTE.filter(([k]) => k !== p).slice(0, 4).map(([k, t]) => ({ t, vac: k })) };
  const nada = (que: string): Respuesta => ({ texto: `La vacante no dice ${que}. Pregúntalo antes de la entrevista.`, ...mas });
  if (p === "piden") {
    const l = corta([...v.imprescindibles, ...v.cualidades], 8);
    if (!l.length && job.experiencia === "No indica") return nada("los requisitos");
    return { texto: "Esto es lo que piden:", puntos: [...(job.experiencia !== "No indica" ? [`Experiencia: ${job.experiencia.toLowerCase()}`] : []), ...l, ...(v.suman.length ? [`Suma si tienes: ${corta(v.suman, 3).join("; ")}`] : [])], ...mas };
  }
  if (p === "hacer") {
    const l = corta(v.funciones, 8);
    // Si la vacante no lo detalla, Nexa cuenta lo general del oficio y dice que es eso: general.
    const d = contextoNexa.vacante?.id === job.id ? contextoNexa.dia : null;
    if (d && l.length < 3) return { texto: `${l.length ? `La vacante solo dice: ${l.join("; ")}.` : "La vacante no trae una lista de funciones."} ${d.deArea ? `Por el título no puedo saber el puesto exacto. Así suele ser el trabajo en el área (${d.nombre.toLowerCase()}):` : `Esto es lo que se suele hacer en este puesto, en general (${d.nombre.toLowerCase()}):`}`, puntos: [...d.pasos.map(([m, q]) => `${m}: ${q.charAt(0).toLowerCase()}${q.slice(1)}`), `Lo que más pesa: ${d.pesa.charAt(0).toLowerCase()}${d.pesa.slice(1)}`, `Pregunta en la entrevista: ${d.pregunta}`], ...mas };
    return l.length ? { texto: "Esto es lo que harías:", puntos: l, ...mas } : v.resumen[0] ? { texto: v.resumen[0].slice(0, 400), ...mas } : nada("las funciones");
  }
  if (p === "ofrecen") { const l = corta(v.ofrece, 8); return l.length ? { texto: "Esto es lo que ofrecen:", puntos: l, ...mas } : nada("qué beneficios ofrece"); }
  if (p === "sueldo") {
    if (job.salarioMin <= 0) return { texto: v.salarioTexto ? `Sobre el sueldo, la vacante dice: ${v.salarioTexto}.` : "La vacante no publica el sueldo. En el Radar salarial ves lo que ofrecen puestos parecidos, para que llegues con una cifra clara.", enlaces: [{ t: "Ver cuánto se paga", to: "/salarios", search: { q: job.titulo } }], ...mas };
    const n = salarioNeto(job.salarioMin);
    return { texto: `Ofrecen ${job.salario.replace(" - ", " a ")} al mes. De ${pesos(job.salarioMin)} te llegarían unos ${pesos(n.neto)} después de los descuentos de ley.`, enlaces: [{ t: "Ver el detalle", to: "/herramientas/salario-neto", search: { bruto: job.salarioMin } }], ...mas };
  }
  if (p === "donde") {
    const lugar = [job.modalidad === "Remoto" ? "Es desde casa." : `Es en ${job.provincia}, ${job.modalidad.toLowerCase()}.`, ...corta(v.lugares, 2).map((x) => `${x}.`)].join(" ");
    const c = cercania(job, mia);
    if (!c && !mia && job.modalidad !== "Remoto") return { texto: `${lugar} ¿En qué provincia vives? Así te digo si te queda cerca.`, espera: "vivo" };
    return { texto: `${lugar}${c ? ` ${c.texto}.` : ""}`, ...mas };
  }
  if (p === "horario") {
    const frases = `${job.descripcion}. ${job.requisitos.join(". ")}`.replace(/([ap])\.\s?m\./gi, "$1m").split(/(?<=[.;\n])\s+/).filter((x) => /horario|lunes|turno|a\. ?m|p\. ?m|\d\s?(am|pm)\b|fines? de semana|rotativ/i.test(x) && x.length < 260);
    return frases.length ? { texto: `Es de ${job.tipo.toLowerCase()}. La vacante dice:`, puntos: corta(frases, 3), ...mas } : { texto: `Dice que es de ${job.tipo.toLowerCase()}, pero no detalla el horario. Pregúntalo antes de la entrevista.`, ...mas };
  }
  if (p === "aplicar") {
    if (job.estado !== "publicada") return { texto: "Esta vacante ya se cerró. Te busco parecidas.", chips: [{ t: "Ver parecidas", vac: "parecidas" }] };
    const via = viaAplicar(job).clave;
    const dicho = esDeLinkedIn(job) ? "Se aplica en LinkedIn, fuera de Enlace." : via === "whatsapp" ? "Le escribes a la empresa por WhatsApp. Te preparamos el mensaje." : via === "correo" ? "Envías tu CV por correo. Te preparamos el mensaje." : via === "sitio" ? "Se aplica en el portal de la empresa." : "Llenas un formulario corto aquí mismo, sin crear cuenta.";
    const f = cierreDe(job);
    return { texto: `${dicho} Aplicar es gratis.`, puntos: [...(esDeLinkedIn(job) || via === "sitio" ? [] : [cv?.nombre ? "Ya tienes un CV guardado: se puede enviar con tu aplicación." : "Todavía no tienes un CV guardado aquí. Puedes crearlo gratis antes de aplicar."]), ...(f.deLaEmpresa ? [`Fecha límite: ${f.fecha.toLocaleDateString("es-DO", { day: "numeric", month: "long" })}.`] : [])], aplicar: job, enlaces: cv?.nombre ? [] : [{ t: "Crear mi CV", to: "/cv" }] };
  }
  if (p === "confiable") {
    const c = claridad(job), ve = verificacion(job);
    return { texto: `Trae ${c.puntos} de los ${c.total} datos clave de una vacante clara.`, puntos: [`${ve.texto}.`, deLaEmpresa(job) ? "La envió la empresa a Enlace." : `La compartió Enlace. Fuente: ${job.fuente || "no indicada"}.`, ...(c.falta.length ? [`Le falta: ${c.falta.join(", ").toLowerCase()}.`] : []), "Si alguien te pide dinero para entrevistarte o contratarte, no pagues y repórtalo."], enlaces: [{ t: "Reportar esta vacante", to: "/contacto", search: { tipo: "denuncia", v: job.id } }], ...mas };
  }
  // encajo
  if (!cv || !(cv.puesto.trim() || cv.habilidades.trim())) return { texto: "Para decirte si encajas necesito conocer tu perfil. Crea tu CV (gratis) o dime en 3 toques qué buscas, y lo comparo con cada vacante.", enlaces: [{ t: "Crear mi CV", to: "/cv" }, { t: "Decir qué busco", to: "/guardadas", search: { ver: "parati" } }], ...mas };
  const r = recomendar(cv, [job], new Set(), 1)[0];
  const piden = corta(v.imprescindibles, 4);
  return r
    ? { texto: `${r.puntos >= 8 ? "Encajas bien con esta vacante." : "Tienes puntos en común con esta vacante."} Coincide con: ${r.porque.join(", ")}.`, puntos: piden.length ? ["Confirma que cumples lo que piden:", ...piden] : [], aplicar: job.estado === "publicada" ? job : undefined, ...mas }
    : { texto: "No veo coincidencias claras entre tu CV y esta vacante. Eso no te descarta: puede que a tu CV le falte decir algo que sí sabes hacer.", puntos: piden.length ? ["Si cumples esto, agrégalo a tu CV y aplica:", ...piden] : [], enlaces: [{ t: "Editar mi CV", to: "/cv" }], ...mas };
}

/* ---------------- Vacantes según el CV ---------------- */
export function responderCV(cv: CV | null, jobs: Vacante[], aplicadas: Set<string>): Respuesta {
  if (!cv || !(cv.puesto.trim() || cv.habilidades.trim())) return { texto: "Todavía no tengo tu perfil en este dispositivo. Crea tu CV gratis o dime en 3 toques qué buscas, y te traigo las que encajan contigo.", enlaces: [{ t: "Crear mi CV", to: "/cv" }, { t: "Decir qué busco", to: "/guardadas", search: { ver: "parati" } }] };
  const r = recomendar(cv, jobs, aplicadas, 30);
  if (!r.length) return { texto: "Hoy no veo vacantes que se parezcan a tu CV. Prueba con otro nombre para tu puesto o agrega habilidades.", enlaces: [{ t: "Editar mi CV", to: "/cv" }], chips: [{ t: "Guíame en 3 toques", hace: "guia" }] };
  return { texto: `Estas se parecen a tu CV${cv.puesto.trim() ? ` (${cv.puesto.trim()})` : ""}. Primero las que más coinciden${aplicadas.size ? ", sin repetir las que ya aplicaste" : ""}.`, jobs: r.map((x) => x.job), porque: Object.fromEntries(r.map((x) => [x.job.id, x.porque.join(", ")])), enlaces: [{ t: "Ver todas las mías", to: "/guardadas", search: { ver: "parati" } }] };
}

/* ---------------- Práctica de entrevista ---------------- */
export type Practica = { puesto: string; preguntas: Pregunta[]; i: number; bien: number; total: number };
const general = (id: string) => GENERALES.find((g) => g.id === id)!;

/** Cinco preguntas: dos del puesto (si se reconoce) y las que casi siempre hacen. */
export function crearPractica(puesto: string, cv: CV | null): Practica {
  const rol = rolDe({ puesto: puesto || cv?.puesto || "", experiencia: puesto ? [] : cv?.experiencia ?? [] });
  const propias = rol ? (POR_ROL[rol.id] ?? []).slice(0, 2) : [];
  const preguntas = [general("g1"), ...(propias.length ? propias : [general("g4"), general("g2")]), general("g6"), general("g7")];
  return { puesto: puesto || cv?.puesto.trim() || "", preguntas, i: 0, bien: 0, total: 0 };
}

export function evaluar(p: Practica, respuesta: string): { r: Respuesta; sigue: Practica | null } {
  const q = p.preguntas[p.i]!;
  const rev = revisarRespuesta(q, respuesta);
  const bien = p.bien + rev.filter((x) => x.ok).length, total = p.total + rev.length;
  const marcas = rev.map((x) => `${x.ok ? "✓" : "→"} ${x.texto}`);
  const sig = p.i + 1;
  if (sig < p.preguntas.length) {
    return { r: { texto: rev.every((x) => x.ok) ? "Muy buena respuesta." : rev.some((x) => x.ok) ? "Vas bien. Esto la haría más fuerte:" : "Buen comienzo. Mejórala así:", puntos: [...marcas, `Lo que buscan: ${q.buscan}`] }, sigue: { ...p, i: sig, bien, total } };
  }
  const parte = total ? bien / total : 0;
  return {
    r: {
      texto: `Terminaste la práctica: cumpliste ${bien} de ${total} puntos que se revisan. ${parte >= 0.8 ? "Llegas con buena base. Repítela en voz alta una vez más." : parte >= 0.5 ? "Tienes la base. Trabaja los ejemplos concretos, que es lo que más se recuerda." : "Es normal al principio. Prepara dos historias reales de trabajo o estudio y vuelve a intentarlo."}`,
      puntos: [...marcas, "Reviso el largo, los ejemplos y las cifras de tu respuesta; no sustituyo la opinión de una persona."],
      enlaces: [{ t: "Ver más preguntas y consejos", to: "/entrevista", search: p.puesto ? { q: p.puesto } : undefined }], chips: [{ t: "Practicar otra vez", hace: "practica" }],
    }, sigue: null,
  };
}
export const saludoPractica = (p: Practica) => `Hagamos una entrevista corta${p.puesto ? ` para ${p.puesto}` : ""}: ${p.preguntas.length} preguntas. Responde como lo dirías en persona. Nada de esto se guarda ni se envía.`;
export const empresaDeVacante = (job: Vacante) => (job.particular ? "Hogar particular" : nombreEmpresa(job.empresa));
