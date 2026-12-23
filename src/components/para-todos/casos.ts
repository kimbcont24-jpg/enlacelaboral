// Los cinco casos de «Empleo para todas las personas» (textos revisados el 22 dic 2026: Kim pidió explicarlo mejor).
//
// Regla de Kim (9 nov 2026): no se crean casos por edad, sexo, estado civil ni familia; eso también separa a la gente.
// Qué vacante entra en cada caso lo decide `enCamino` (lib/inclusion); la frase `regla` lo cuenta en palabras sencillas,
// así que si cambia una hay que cambiar la otra.
import { Accessibility, Brain, Clock, GraduationCap, Sprout } from "lucide-react";

import type { Compromiso } from "@/lib/inclusion";

export type CasoId = Compromiso;
export type Recurso = { n: string; d: string; url?: string };
export type Caso = {
  id: CasoId; I: typeof Sprout; color: string;
  /** En las tarjetas y las pestañas. */ corto: string;
  /** Como lo diría la persona. */ titulo: string;
  /** Foto libre de Unsplash, ilustrativa. En «Neurodivergencia» no sale nadie: una condición no se le pone a la cara de una persona. */ foto: string; /** Cómo recorta Unsplash [la tarjeta, la foto grande]. Por defecto busca la cara. */ recorte?: [string, string];
  para: string;
  /** Qué vacantes salen. */ regla: string;
  /** Solo cuentan las que la empresa marcó: puede haber cero, y se dice así. */ soloMarcadas?: { como: string; pero: string };
  plan: { t: string; d: string; link?: { to: string; t: string } }[];
  /** Un mensaje listo para copiar. Lo que va entre corchetes lo llena la persona. */ decir: { cuando: string; texto: string };
  derechos: string[];
  ayuda: Recurso[];
};

const INFOTEP: Recurso = { n: "INFOTEP", d: "Cursos técnicos gratis en todo el país y Formación Dual: estudias y practicas en una empresa.", url: "https://www.infotep.gob.do" };
const SENAE: Recurso = { n: "Servicio Nacional de Empleo", d: "Del Ministerio de Trabajo: bolsa de empleo, ferias y oficinas que te orientan.", url: "https://mt.gob.do" };
const CONADIS: Recurso = { n: "CONADIS", d: "Consejo Nacional de Discapacidad: orientación, programas y ferias de empleo inclusivas.", url: "https://conadis.gob.do" };
const OPORTUNIDAD: Recurso = { n: "Oportunidad 14-24", d: "Programa del Gobierno para jóvenes de 14 a 24 años que no estudian ni trabajan: enseña un oficio y ayuda a conseguir empleo." };

export const CASOS: Caso[] = [
  {
    id: "primer-empleo", I: Sprout, color: "#0f7a43", corto: "Primer empleo", titulo: "Busco mi primer empleo",
    foto: "photo-1662850886700-4ec19bd30d11",
    para: "Para quien nunca ha trabajado o apenas está empezando.",
    regla: "Salen las que dicen «sin experiencia» y las que llevan la marca «Primer empleo».",
    plan: [
      { t: "Descubre qué se te da bien", d: "La Brújula son 12 preguntas y dura 3 minutos. Te dice qué puestos buscar sin experiencia.", link: { to: "/herramientas/brujula", t: "Hacer la Brújula" } },
      { t: "Haz tu CV con lo que ya has hecho", d: "Sirve lo de la escuela, la iglesia, un deporte, un voluntariado o ayudar en el negocio de la familia.", link: { to: "/cv", t: "Hacer mi CV gratis" } },
      { t: "Practica la entrevista", d: "Las preguntas que más hacen y cómo responderlas con tus palabras.", link: { to: "/entrevista", t: "Practicar" } },
      { t: "Aplica a varias esta semana", d: "No esperes que una te responda para aplicar a la otra." },
    ],
    decir: { cuando: "En el mensaje al aplicar", texto: "Hola. Este sería mi primer empleo. En [la escuela o el negocio de mi familia] me encargaba de [lo que hacías] y aprendo rápido. ¿El puesto incluye entrenamiento? Gracias." },
    derechos: [
      "Desde el primer día te toca al menos el salario mínimo de tu sector y que te inscriban en la TSS (seguro de salud y pensión).",
      "Ninguna empresa seria te cobra por entrevistarte, entrenarte o contratarte.",
    ],
    ayuda: [INFOTEP, SENAE],
  },
  {
    id: "estudiantes", I: GraduationCap, color: "#1d6ff2", corto: "Estudiantes", titulo: "Estoy estudiando",
    foto: "photo-1546525848-3ce03ca516f6",
    para: "Para quien necesita un trabajo que le deje ir a clases.",
    regla: "Salen las pasantías, las de medio tiempo y las que llevan la marca «Para estudiantes».",
    plan: [
      { t: "Empieza por pasantías y medio tiempo", d: "Son las que mejor se acomodan a un horario de clases." },
      { t: "Pregunta en tu universidad o instituto", d: "Muchos tienen bolsa de empleo y acuerdos de pasantía con empresas." },
      { t: "Pon tus estudios en el CV", d: "Tu carrera, el año que cursas, los proyectos de clase y los cursos cortos.", link: { to: "/cv", t: "Hacer mi CV" } },
    ],
    decir: { cuando: "En la entrevista", texto: "Estudio de [hora] a [hora] y puedo trabajar [días y horas]. ¿El horario del puesto es fijo o cambia? ¿Me permitiría llegar a clases?" },
    derechos: [
      "El medio tiempo también lleva salario e inscripción en la TSS (seguro de salud y pensión).",
      "Si tienes entre 14 y 24 años y ahora no estudias ni trabajas, Oportunidad 14-24 te enseña un oficio gratis.",
    ],
    ayuda: [INFOTEP, OPORTUNIDAD],
  },
  {
    id: "horario-flexible", I: Clock, color: "#be185d", corto: "Horario flexible", titulo: "Necesito otro horario",
    foto: "photo-1606787842412-2b5ad3552bac",
    para: "Para quien cuida a alguien, tiene otro trabajo o no puede cumplir una jornada completa.",
    regla: "Salen las de medio tiempo, las de trabajo desde casa y las que llevan la marca «Horario flexible».",
    plan: [
      { t: "Define tu horario antes de aplicar", d: "Anota los días y las horas que sí puedes. Es de lo primero que te van a preguntar." },
      { t: "Pregunta por los turnos", d: "Es una pregunta normal: si rotan, cada cuánto y con cuánto tiempo avisan." },
      { t: "Activa una alerta", d: "Te escribimos cuando entren vacantes nuevas y no tienes que buscar todos los días." },
    ],
    decir: { cuando: "En la entrevista", texto: "Me interesa el puesto. Puedo trabajar [días y horas]. ¿Los turnos son fijos o rotan? ¿Con cuánto tiempo avisan los cambios?" },
    derechos: [
      "En Enlace Laboral ningún aviso puede preguntar si tienes hijos ni cuál es tu estado civil.",
      "El medio tiempo y el trabajo desde casa también llevan salario y TSS (seguro de salud y pensión).",
    ],
    ayuda: [SENAE, INFOTEP],
  },
  {
    id: "discapacidad", I: Accessibility, color: "#6d28d9", corto: "Discapacidad", titulo: "Tengo una discapacidad",
    foto: "photo-1633466158216-d1c0e8b1b0b4", recorte: ["focalpoint&fp-x=.42&fp-y=.4", "focalpoint&fp-x=.42&fp-y=.5"],
    para: "Para quien tiene una discapacidad física, visual, auditiva, intelectual o psicosocial, se note o no.",
    regla: "Salen solo las que la empresa marcó como inclusivas. No lo adivinamos ni lo marcamos por ella.",
    soloMarcadas: { como: "como inclusiva", pero: "Ninguna puede pedirte «perfecto estado de salud»." },
    plan: [
      { t: "Aplica a lo que sabes hacer", d: "Busca por puesto, como cualquier persona. No tienes que esperar una vacante especial." },
      { t: "Tú decides si lo cuentas", d: "No tienes la obligación de ponerlo en el CV. Dilo cuando te haga falta un ajuste." },
      { t: "Pide el ajuste por escrito", d: "Intérprete de señas, un lugar con rampa o más tiempo. Aquí tienes el mensaje listo." },
      { t: "Pregunta por las ferias inclusivas", d: "Las organizan el Ministerio de Trabajo y CONADIS." },
    ],
    decir: { cuando: "Para pedir un ajuste", texto: "Hola. Me interesa la vacante de [puesto]. Para la entrevista necesito [intérprete de señas, un lugar con rampa o más tiempo]. ¿Me confirman si es posible? Gracias." },
    derechos: [
      "La Ley 5-13 manda que al menos el 5 % de los empleos del Estado y el 2 % de los del sector privado sean para personas con discapacidad.",
      "En Enlace Laboral ningún aviso puede pedir «sin discapacidad» ni «perfecto estado de salud».",
    ],
    ayuda: [CONADIS, SENAE],
  },
  {
    id: "neurodivergencia", I: Brain, color: "#0e7490", corto: "Neurodivergencia", titulo: "Soy neurodivergente",
    foto: "photo-1783118975868-5c746e0480e8",
    para: "Para quien aprende, se concentra o se relaciona de otra manera: autismo, TDAH, dislexia y otras. Con diagnóstico o sin él.",
    regla: "Salen solo las que la empresa marcó como inclusivas para personas neurodivergentes. No lo adivinamos ni lo marcamos por ella.",
    soloMarcadas: { como: "como inclusiva para personas neurodivergentes", pero: "Ninguna puede pedirte «sin autismo» ni «sin TDAH»." },
    plan: [
      { t: "Busca lo que va con tu forma de trabajar", d: "Con tareas claras, con datos, con las manos, de noche o desde casa. Empieza por lo que te funciona." },
      { t: "Tú decides si lo cuentas", d: "Tu diagnóstico no va en el CV. Dilo solo si te sirve para pedir algo." },
      { t: "Pide lo que te ayuda", d: "Las preguntas por escrito, un lugar tranquilo, instrucciones paso a paso o más tiempo en una prueba." },
      { t: "Enseña lo que haces bien", d: "Lleva un ejemplo: un archivo, un proyecto, algo que resolviste.", link: { to: "/cv", t: "Hacer mi CV" } },
    ],
    decir: { cuando: "Antes de la entrevista", texto: "Hola. Me interesa la vacante de [puesto]. ¿Me pueden enviar por escrito las preguntas o los temas de la entrevista? Así puedo prepararme mejor. Gracias." },
    derechos: [
      "En Enlace Laboral ningún aviso puede pedir «sin autismo», «sin TDAH» ni «sin trastornos mentales».",
      "La Ley 34-23 protege a las personas autistas. Si tu condición está reconocida como discapacidad, también te cubre la Ley 5-13.",
    ],
    ayuda: [CONADIS, { n: "Fundaciones de autismo y TDAH", d: "Orientan a familias y a personas adultas, y a veces conocen empresas que contratan." }],
  },
];
export const esCaso = (x: string): x is CasoId => CASOS.some((c) => c.id === x);

/** Lo que no puede decir un aviso → lo que sí puede decir (vacío: no hay reemplazo, se quita) → por qué. */
export const CAMBIOS: [no: string, si: string, porque: string][] = [
  ["De 18 a 30 años", "", "Tu edad no dice lo que sabes hacer."],
  ["Conserje masculino", "Conserje", "El trabajo lo puede hacer cualquier persona."],
  ["Buena presencia", "Trato amable", "Casi siempre se usa para escoger por la apariencia."],
  ["CV con foto", "CV", "Para llamarte a una entrevista no hace falta verte la cara."],
  ["Soltera, sin hijos", "Disponible para turnos rotativos", "Tu familia no es un requisito. El horario sí se puede preguntar."],
  ["Perfecto estado de salud", "Cargar cajas de hasta 15 kg", "Se dice la tarea, no cómo tiene que ser tu cuerpo."],
  ["Que sea cristiano", "", "Tu religión no tiene que ver con el puesto."],
];

export const PREGUNTAS: [p: string, r: string][] = [
  ["¿Esto es un programa del Gobierno?", "No. Es una parte de Enlace Laboral, una plataforma privada y gratis para quien busca empleo. Lo que sí hacemos es decirte qué instituciones públicas te apoyan."],
  ["¿Tengo que inscribirme o pagar algo?", "No. Eliges tu caso, ves las vacantes y aplicas. No necesitas cuenta y nunca te cobramos. Si alguien te pide dinero por un empleo, desconfía: es una señal de estafa."],
  ["¿La empresa va a saber qué caso elegí?", "No. Elegir un caso solo cambia lo que ves en esta página. A la empresa le llega tu aplicación como la de cualquier persona."],
  ["¿Tengo que decir que tengo una discapacidad o un diagnóstico?", "No. Tú decides si lo cuentas, a quién y cuándo. Conviene decirlo cuando necesitas un ajuste para la entrevista o para el puesto."],
  ["¿Qué quiere decir que una vacante es «inclusiva»?", "Que la empresa lo marcó al publicarla y se compromete a adaptar la entrevista y el puesto cuando haga falta. Si una vacante no lo dice, puedes aplicar igual."],
  ["Tengo más de 40 años. ¿Por qué no hay un caso para mí?", "Porque separar a la gente por edad también es excluirla. Todas las vacantes de Enlace Laboral son para ti: ninguna puede poner un límite de edad."],
  ["¿Y si en la entrevista me preguntan la edad o si tengo hijos?", "Puedes volver al puesto: «¿Eso cambia algo del trabajo? Con gusto le cuento mi experiencia». Si crees que te descartaron por eso, el Ministerio de Trabajo te orienta gratis."],
];

/** Lo que una empresa se compromete a hacer cuando marca cada casilla al publicar. */
export const PROMESAS: Record<CasoId, string> = {
  "primer-empleo": "Enseñas el trabajo a quien empieza.",
  estudiantes: "El horario deja ir a clases.",
  "horario-flexible": "Acuerdas turnos que se puedan cumplir.",
  discapacidad: "Adaptas la entrevista y el puesto cuando hace falta.",
  neurodivergencia: "Das instrucciones claras y ajustes sencillos.",
};
