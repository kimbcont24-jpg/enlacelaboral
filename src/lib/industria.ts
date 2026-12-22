import type { Vacante } from "@/lib/vacantes";
import { esTuristica } from "@/lib/turismo";

/**
 * Enlace Industria (/industria, 19 dic 2026): vacantes de zonas francas, plantas y manufactura, por parque y por área.
 * Una vacante es industrial si la empresa es una planta, zona franca o manufacturera conocida, o si el puesto
 * solo existe en una planta (operario, calidad, montacargas, mantenimiento industrial…). Las de hoteles quedan en Turismo.
 */
const EMPRESA_INDUSTRIAL = new RegExp(
  String.raw`industri|zona franca|free zone|manufactur|f[aá]brica|\bplanta\b|textil|pl[aá]stic|envase|packag|cart[oó]n|corrugad|metal|acero|alumin|cement|baxter|medtronic|nissha|b\. ?braun|eaton|hanes|gildan|fresenius|edwards|biomerics|medline|cardinal health|rockwell|cervecer|induveca|grupo rica|molinos|argos|domicem|termo envases|skyplast|bisono|cano industrial|claudette|invema|nestl[eé]|unilever|colgate|procter|helados bon|mercasid|la famosa|baldom|mabe|tabacalera|tabaco|cigar|davidoff|vitarte|pasteurizadora|agroindustr|ferquido|cerveza|refrescos|bepensa|coca.?cola|pepsi|pinturas|popular de pinturas|lanco|farmac[eé]utic|dispositivos m[eé]dicos|hospira|b braun|amphenol|\blear\b|ge healthcare|smith ?& ?nephew|tecnoplast|plasticos|ensambl|electromec|siderurg|metaldom|gerdau|fundici|imprenta|litograf|empaque|inyecci|extrusi|caribbean packaging|atlantic caribbean|zona industrial|velvety|higi[eé]nic|papel tissue|detergent|jab[oó]n|cosm[eé]tic`,
  "i",
);

const PUESTO_INDUSTRIAL = /operari|producci[oó]n|ensambl|montacarg|calidad|inspector|planificador|supervisor de (producci|planta|l[ií]nea|turno)|l[ií]der de l[ií]nea|t[eé]cnico (de |en )?(mantenimiento|electromec|industrial|instrumentaci|refrigeraci|el[eé]ctric|electr[oó]nic|mec[aá]nic|automatizaci)|electromec|soldad|tornero|\btorno\b|maquinista|operador(a)? de (m[aá]quina|montacarg|equipo|planta|extrus|inyec|caldera)|empaque|empacador|manufactura|ingenier[oa] (industrial|de procesos|de calidad|de manufactura|de producci|mec[aá]nic)|seguridad industrial|\bsso\b|\bhse\b|\behs\b|\bplanta\b|almac[eé]n|almacenista|guardaalmac|despacho|bodega|caldera|metrolog|\blean\b|kaizen|mantenimiento industrial/i;

/** Puestos que no son de planta aunque la empresa sea industrial (ventas, TI, salud, gasolineras…). */
const NO_INDUSTRIAL = /vend|ventas|mercaderist|promotor|cajer|\bTI\b|software|datos|sistemas|desarroll|psic[oó]log|m[eé]dic|enfermer|farmac[eé]utic[oa] (regente|de mostrador)|pista|estaci[oó]n de servicio|combustible|call center|servicio al cliente/i;
const SALUD_U_OFICINA = /medicina|cirug|cirujan|est[eé]tic|odontol|dental|cl[ií]nica|hospital|centro m[eé]dico|impuestos|ministerio|direcci[oó]n general|banco|seguros/i;

/**
 * ¿Es industrial por su nombre? Las palabras de la lista también salen en nombres que no son de una planta: «Instituto de
 * Cirugía Plástica Estética» no es una fábrica de plásticos (22 dic 2026, lo vio Kim). Por eso la lista no se exporta: el
 * perfil de la empresa y Enlace Salud usan esta función, con las mismas exclusiones que /industria.
 */
export const esEmpresaIndustrial = (nombre: string) => EMPRESA_INDUSTRIAL.test(nombre) && !SALUD_U_OFICINA.test(nombre);

/** Roles comerciales: no cuentan para decidir si el perfil de una empresa es industrial. */
export const ROL_COMERCIAL = /vend|ventas|mercaderist|promotor|ejecutiv[oa] de (cuentas|negocios)/i;

export const esIndustrial = (v: Pick<Vacante, "area" | "empresa" | "titulo">) =>
  !esTuristica(v) && !NO_INDUSTRIAL.test(v.titulo) && !SALUD_U_OFICINA.test(v.empresa) &&
  (EMPRESA_INDUSTRIAL.test(v.empresa) || v.area === "Producción" || PUESTO_INDUSTRIAL.test(v.titulo));

export type Parque = { id: string; nombre: string; region: string; resumen: string };
export const PARQUES: Parque[] = [
  { id: "haina", nombre: "Haina – San Cristóbal", region: "San Cristóbal", resumen: "Puerto, zonas industriales y plantas químicas, de plásticos y de alimentos." },
  { id: "santiago", nombre: "Santiago", region: "Cibao", resumen: "Corazón de las zonas francas del Cibao: textiles, tabaco, dispositivos médicos." },
  { id: "las-americas", nombre: "Las Américas – San Isidro", region: "Santo Domingo Este", resumen: "Zonas francas junto al aeropuerto: dispositivos médicos, logística y servicios." },
  { id: "santo-domingo", nombre: "Santo Domingo", region: "Gran Santo Domingo", resumen: "Plantas de alimentos, bebidas, envases y la manufactura local más grande del país." },
  { id: "san-pedro", nombre: "San Pedro de Macorís", region: "Este", resumen: "Zona franca histórica, ingenios y manufactura de exportación." },
  { id: "la-romana", nombre: "La Romana", region: "Este", resumen: "Zona franca, tabaco y una de las industrias azucareras más grandes del Caribe." },
  { id: "cibao", nombre: "Cibao y Norte", region: "La Vega, Moca, Puerto Plata…", resumen: "Agroindustria, zonas francas regionales y plantas de alimentos." },
  { id: "otros", nombre: "Otros parques", region: "Todo el país", resumen: "Plantas y zonas francas en el resto del país: Sur, Noroeste y más." },
];

export function parqueDe(v: Pick<Vacante, "provincia" | "empresa" | "titulo" | "descripcion">): string {
  const t = `${v.empresa} ${v.titulo} ${v.descripcion.slice(0, 400)}`;
  const p = v.provincia;
  if (/haina/i.test(t) || /san crist[oó]bal/i.test(p)) return "haina";
  if (/las am[eé]ricas|san isidro|zona franca de los alcarrizos/i.test(t)) return "las-americas";
  if (/santiago/i.test(p)) return "santiago";
  if (/san pedro/i.test(p)) return "san-pedro";
  if (/romana/i.test(p)) return "la-romana";
  if (/distrito nacional|santo domingo/i.test(p)) return /este\b/i.test(p) ? "las-americas" : "santo-domingo";
  if (/vega|espaillat|moca|puerto plata|duarte|s[aá]nchez ram[ií]rez|monse[nñ]or nouel|valverde|hermanas|salcedo|mar[ií]a trinidad/i.test(p)) return "cibao";
  return "otros";
}

export const AREAS_INDUSTRIA = [
  { id: "produccion", nombre: "Producción y operarios", re: /operari|producci[oó]n|ensambl|empaque|empacador|l[ií]nea|manufactura|costur|maquinista|operador(a)? de (m[aá]quina|equipo|extrus|inyec)/i },
  { id: "calidad", nombre: "Calidad", re: /calidad|quality|inspector|metrolog|auditor de calidad|laboratorio/i },
  { id: "mantenimiento", nombre: "Mantenimiento", re: /manten|t[eé]cnico|electromec|electric|mec[aá]nic|soldad|torn|refriger|caldera|instrumentaci/i },
  { id: "almacen", nombre: "Almacén y logística", re: /almac|montacarg|bodega|despacho|log[ií]stic|inventari|chofer|recepci[oó]n de mercanc|compras|import/i },
  { id: "ingenieria", nombre: "Ingeniería y procesos", re: /ingenier|proceso|lean|mejora continua|planificador|planificaci/i },
  { id: "seguridad", nombre: "Seguridad industrial", re: /seguridad (industrial|y salud)|\bsso\b|\bhse\b|\behs\b|salud ocupacional|medio ambiente/i },
  { id: "supervision", nombre: "Supervisión y gerencia", re: /supervis|gerente|jefe|coordinador|encargad|l[ií]der|director/i },
  { id: "administracion", nombre: "Administración y otras", re: /./ },
] as const;

export function areaIndustriaDe(v: Pick<Vacante, "titulo">): string {
  return AREAS_INDUSTRIA.find((a) => a.re.test(v.titulo))!.id;
}

export const OFICIOS_INDUSTRIA = ["Operarios", "Técnicos de mantenimiento", "Montacarguistas", "Inspectores de calidad", "Ingenieros industriales", "Supervisores de producción", "Electromecánicos", "Soldadores", "Torneros", "Almacenistas", "Planificadores", "Empacadores", "Técnicos de SSO", "Mecánicos industriales", "Líderes de línea"];
