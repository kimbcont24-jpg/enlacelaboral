import type { Vacante } from "@/lib/vacantes";

/**
 * Enlace Turismo (/turismo, 18 dic 2026): vacantes del sector turístico, por polo y por área.
 * Una vacante es turística si su área es «Hotelería y Turismo» o si la empresa es un hotel, resort,
 * marina, excursión o aerolínea conocida (así entran también cocina, A&B o contabilidad de un hotel).
 */
export const EMPRESA_TURISTICA = new RegExp(
  String.raw`hotel|resort|hyatt|meli[aá]|barcel[oó]|iberostar|\briu\b|majestic|paradisus|palladium|excellence|secrets|dreams|zo[eë]try|club med|sanctuary|cap ?cana|marina|dominicus|catalonia|lopesan|nickelodeon|eden roc|hard rock|four seasons|aloft|hilton|marriott|sheraton|embassy suites|courtyard|doubletree|w punta|moon palace|occidental|serenade|royalton|be live|whala|impressive|princess|sunscape|breathless|santo domingo bay|holiday inn|intercontinental|renaissance|zem[ií]|casa de campo|amresorts|playa|beach|aeropuerto|arajet|aerol[ií]nea|\btui\b|amstar|hotelbeds|excursi|\btours?\b|turis|vacation club|cruceros?|tain[oó] bay|amber cove`,
  "i",
);

/** Puestos que solo existen en turismo (el área «Hotelería y Turismo» sola mete gimnasios, eventos y hospitales). */
const PUESTO_TURISTICO = /camarist|ama de llaves|gobernant|housekeep|houseman|pasiller|front ?desk|front office|concierge|botones|bell ?boy|maletero|guest|hu[eé]sped|animador|animaci[oó]n tur|entertainment|salvavidas|socorrista|resort|hotel|turis|excursi|\btour|\bspa\b|buceo|tripulant|azafat|aerol[ií]nea/i;

export const esTuristica = (v: Pick<Vacante, "area" | "empresa" | "titulo">) =>
  EMPRESA_TURISTICA.test(v.empresa) || PUESTO_TURISTICO.test(v.titulo);

export type Polo = { id: string; nombre: string; region: string; resumen: string };
export const POLOS: Polo[] = [
  { id: "punta-cana", nombre: "Punta Cana – Bávaro", region: "La Altagracia", resumen: "El polo con más hoteles del país. Contrata todo el año y se dispara de diciembre a abril." },
  { id: "cap-cana", nombre: "Cap Cana", region: "La Altagracia", resumen: "Marina, golf y lujo: servicio impecable y trato muy personal." },
  { id: "miches", nombre: "Miches", region: "El Seibo", resumen: "El destino que está naciendo: hoteles nuevos que arman sus equipos desde cero." },
  { id: "la-romana", nombre: "Bayahíbe – La Romana", region: "La Romana", resumen: "Puerta a Saona y Catalina: excursiones, buceo y resorts." },
  { id: "santo-domingo", nombre: "Santo Domingo", region: "Distrito Nacional", resumen: "Zona Colonial, hoteles de ciudad y turismo de negocios." },
  { id: "samana", nombre: "Samaná", region: "Samaná", resumen: "Ecoturismo, Las Terrenas y la temporada de ballenas." },
  { id: "puerto-plata", nombre: "Puerto Plata", region: "Norte", resumen: "Cruceros en Taíno Bay y Amber Cove, Sosúa y Cabarete." },
  { id: "otros", nombre: "Otros destinos", region: "Todo el país", resumen: "Turismo en el resto del país: Santiago, Jarabacoa, Barahona y más." },
];

export function poloDe(v: Pick<Vacante, "provincia" | "empresa" | "titulo" | "descripcion">): string {
  const t = `${v.empresa} ${v.titulo} ${v.descripcion.slice(0, 400)}`;
  const p = v.provincia;
  if (/cap ?cana/i.test(t)) return "cap-cana";
  if (/miches/i.test(t) || /seibo/i.test(p)) return "miches";
  if (/romana/i.test(p) || /la romana|bayah[ií]be|dominicus|casa de campo/i.test(t)) return "la-romana";
  if (/altagracia|punta cana|b[aá]varo|hig[uü]ey/i.test(p) || /punta cana|b[aá]varo|uvero alto/i.test(t)) return "punta-cana";
  if (/saman[aá]/i.test(p) || /las terrenas|saman[aá]/i.test(t)) return "samana";
  if (/puerto plata/i.test(p) || /sos[uú]a|cabarete|amber cove|tain[oó] bay/i.test(t)) return "puerto-plata";
  if (/distrito nacional|santo domingo/i.test(p)) return "santo-domingo";
  return "otros";
}

export const AREAS_TURISMO = [
  { id: "recepcion", nombre: "Recepción y huéspedes", re: /recep|front|guest|hu[eé]sped|concierge|reserv|botones|bell|check|hostess de lobby|telefonist|operador.*pbx/i },
  { id: "housekeeping", nombre: "Housekeeping", re: /camarist|housekeep|ama de llaves|pasiller|houseman|lavander|[aá]reas p[uú]blicas|gobernant|valet de habitac/i },
  { id: "ayb", nombre: "Alimentos y bebidas", re: /meser|camarer|bartender|\bbar\b|barman|hostess|a ?& ?b|f ?& ?b|alimentos|runner|sommel|capit[aá]n|steward|food|beverage|restaurante/i },
  { id: "cocina", nombre: "Cocina", re: /cocin|chef|pastel|panader|sous|commis|stewarding/i },
  { id: "spa", nombre: "Spa y bienestar", re: /\bspa\b|masaj|terapeut|fitness|gimnasio|est[eé]tic|salvavid|socorrist|wellness/i },
  { id: "animacion", nombre: "Animación y excursiones", re: /anima|entertain|excursi|\btour|gu[ií]a|buceo|recreac|deport/i },
  { id: "ventas", nombre: "Ventas y marketing", re: /venta|vendedor|marketing|comercial|revenue|ejecutiv|grupos|convenciones|eventos/i },
  { id: "mantenimiento", nombre: "Mantenimiento", re: /manten|t[eé]cnico|electric|plomer|jardin|refriger|ingenier[ií]a de hotel/i },
  { id: "administracion", nombre: "Administración y otras", re: /./ },
] as const;

export function areaTurismoDe(v: Pick<Vacante, "titulo">): string {
  return AREAS_TURISMO.find((a) => a.re.test(v.titulo))!.id;
}

/** Oficios de la cinta infinita. */
export const OFICIOS = ["Recepcionistas", "Chefs", "Bartenders", "Camaristas", "Guías", "Concierges", "Animadores", "Meseros", "Terapeutas de spa", "Instructores de buceo", "Ama de llaves", "Ventas de excursiones", "Cocineros", "Hostess", "Salvavidas"];
