/**
 * Familias de puestos con página propia: /empleos/chofer, /empleos/call-center, /empleos/cajero…
 * Son lo que la gente escribe en Google («empleo de chofer», «trabajo en call center»), más fino que las 11 áreas.
 * Se reconocen por el título de la vacante. El orden importa: la primera familia que encaja se queda con la vacante.
 */
export type Puesto = { slug: string; nombre: string; plural: string; re: RegExp };

const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export const PUESTOS: Puesto[] = [
  { slug: "call-center", nombre: "Call center", plural: "Agentes de call center", re: /call ?cent|contact ?cent|teleoperador|agente (de )?(servicio|atencion|ventas|telefonic|bilingue|call)|customer (service|care|support)|representante de (servicio|atencion|ventas telef)/ },
  { slug: "chofer", nombre: "Chofer", plural: "Choferes y conductores", re: /\bchofer|\bconductor|\bdriver\b|transportista/ },
  { slug: "mensajero", nombre: "Mensajero", plural: "Mensajeros y delivery", re: /mensajer|motoconcho|delivery|repartidor|motorizado/ },
  { slug: "cajero", nombre: "Cajero", plural: "Cajeros", re: /\bcajer|\bcashier/ },
  { slug: "vendedor", nombre: "Vendedor", plural: "Vendedores y asesores de ventas", re: /vendedor|ejecutiv[oa] de ventas|asesor(a)? (de |comercial|ventas)|promotor|representante de ventas|ventas de campo|sales (rep|executive|associate)/ },
  { slug: "mercaderista", nombre: "Mercaderista", plural: "Mercaderistas", re: /mercaderist|reponedor/ },
  { slug: "recepcionista", nombre: "Recepcionista", plural: "Recepcionistas", re: /recepcion|front desk|hostess|anfitrion/ },
  { slug: "secretaria", nombre: "Secretaria", plural: "Secretarias", re: /secretari/ },
  { slug: "auxiliar-administrativo", nombre: "Auxiliar administrativo", plural: "Auxiliares y asistentes administrativos", re: /(auxiliar|asistente|asist\.?) (administrativ|de oficina|de gerencia|ejecutiv)|oficinista|digitador/ },
  { slug: "contador", nombre: "Contador", plural: "Contadores y auxiliares contables", re: /contador|contabl|contabilidad|cuentas por (pagar|cobrar)|tesorer/ },
  { slug: "analista", nombre: "Analista", plural: "Analistas", re: /^analista|\banalista\b/ },
  { slug: "almacen", nombre: "Almacén", plural: "Almacén y despacho", re: /almacen|bodeg|despachador|empacador|montacargu|estibador|picker|inventario|warehouse/ },
  { slug: "operario", nombre: "Operario", plural: "Operarios de producción", re: /operari|operador(a)? de (maquina|produccion|linea|planta|equipo)|ensamblador|costurer/ },
  { slug: "seguridad", nombre: "Seguridad", plural: "Vigilantes y agentes de seguridad", re: /seguridad (fisica|privada)|vigilan|guardian|oficial de seguridad|agente de seguridad|custodio/ },
  { slug: "limpieza", nombre: "Limpieza", plural: "Conserjes y personal de limpieza", re: /conserje|limpieza|camarist|ama de llaves|steward|utility|houseman|lavander|pasiller/ },
  { slug: "camarero", nombre: "Camarero", plural: "Camareros, meseros y bartenders", re: /camarer|meser|bartender|barista|bar ?back|runner|cantiner/ },
  { slug: "cocinero", nombre: "Cocinero", plural: "Cocineros y chefs", re: /cociner|\bchef|ayudante de cocina|steward de cocina|pizzer|panader|reposter|carnicer/ },
  { slug: "enfermera", nombre: "Enfermera", plural: "Enfermeras y enfermeros", re: /enfermer|nurse/ },
  { slug: "medico", nombre: "Médico", plural: "Médicos", re: /medic[oa]\b|doctor(a)?\b|pediatra|ginecolog|cardiolog|odontolog|anestesi|internista|radiolog/ },
  { slug: "bioanalista", nombre: "Bioanalista", plural: "Bioanalistas y laboratorio", re: /bioanalist|laboratori|flebotom/ },
  { slug: "farmacia", nombre: "Farmacia", plural: "Puestos de farmacia", re: /farmac|visitador(a)? medic|regente/ },
  { slug: "docente", nombre: "Docente", plural: "Docentes y profesores", re: /docente|profesor|maestr[oa]\b|tutor|educador|coordinador(a)? academic/ },
  { slug: "ingeniero", nombre: "Ingeniero", plural: "Ingenieros", re: /ingenier/ },
  { slug: "programador", nombre: "Programador", plural: "Programadores y desarrolladores", re: /programador|desarrollador|developer|full ?stack|front ?end|back ?end|software|devops|data (engineer|scien)/ },
  { slug: "soporte-tecnico", nombre: "Soporte técnico", plural: "Soporte técnico e IT", re: /soporte (tecnico|it|ti)|help ?desk|tecnico (de|en) (redes|informatica|computadoras|soporte|sistemas)|administrador de (redes|sistemas)/ },
  { slug: "tecnico", nombre: "Técnico", plural: "Técnicos", re: /^tecnico|\btecnico\b|mecanic|electricist|refrigeracion|plomer|soldador|tornero|electromecanic/ },
  { slug: "diseno-y-marketing", nombre: "Diseño y marketing", plural: "Diseño, marketing y redes", re: /disenador|diseno|marketing|mercadeo|community manager|redes sociales|content|publicist|audiovisual|fotograf/ },
  { slug: "abogado", nombre: "Abogado", plural: "Abogados y legal", re: /abogad|legal|juridic|paralegal|notari/ },
  { slug: "supervisor", nombre: "Supervisor", plural: "Supervisores y encargados", re: /supervisor|encargad|jefe de (turno|area|grupo|tienda)|lider de (equipo|turno)|team lead/ },
  { slug: "gerente", nombre: "Gerente", plural: "Gerentes y directores", re: /gerente|director|head of|subgerente|country manager/ },
  { slug: "pasantia", nombre: "Pasantía", plural: "Pasantías", re: /pasant|practicante|intern\b|internship|trainee/ },
];

/** Normaliza el título para buscar sin tildes ni mayúsculas. «Coordinador(a)» y «Coordinadora» cuentan igual. */
const prep = (titulo: string) => sinTildes(titulo).replace(/\((a|as|o|os)\)/g, "");

/** Familia de puesto de una vacante (o null si no encaja en ninguna). */
export function puestoDe(titulo: string): Puesto | null {
  const t = prep(titulo);
  return PUESTOS.find((p) => p.re.test(t)) ?? null;
}

/** ¿La vacante es de esta familia? (una vacante puede entrar en varias familias: «Supervisor de call center»). */
export const esDelPuesto = (p: Puesto, titulo: string) => p.re.test(prep(titulo));

export const puestoPorSlug = (s: string) => PUESTOS.find((p) => p.slug === s) ?? null;
