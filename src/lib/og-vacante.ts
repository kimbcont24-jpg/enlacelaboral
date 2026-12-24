import { h, marca, type Nodo } from "./og";
import { AZUL, AZUL2, BLANCO, CIELO, GRIS, HIELO, NAVY, NOCHE, OBJETOS, SOL, SOL2, pantalla, type Objeto } from "./og-objetos";
import { normalizar } from "./clasificacion";

/**
 * Imagen de vista previa de una vacante (1200×630) para WhatsApp, Telegram, Facebook y LinkedIn.
 * Aprobada por Kim el 23 dic 2026. Cuatro diseños que se turnan según el id de la vacante (siempre el mismo para la misma):
 * escena (objeto del oficio), carnet («Tu foto aquí»), cartel (letra gigante) y sueldo (solo si hay salario publicado).
 * Letra: Sofia Sans Extra Condensed Black (OFL). Los dibujos están en og-objetos.ts.
 */
export type DatosVacante = { id: string; titulo: string; empresa: string; provincia: string; modalidad: string; salario: string; area?: string };

const ANCHOS: Record<string, number> = {" ":0.126,"!":0.242,"\"":0.372,"#":0.444,"$":0.453,"%":0.677,"&":0.473,"'":0.187,"(":0.218,")":0.218,"*":0.321,"+":0.42,",":0.269,"-":0.343,".":0.247,"/":0.331,"0":0.439,"1":0.383,"2":0.398,"3":0.411,"4":0.455,"5":0.417,"6":0.438,"7":0.409,"8":0.442,"9":0.437,":":0.237,";":0.257,"<":0.42,"=":0.42,">":0.42,"?":0.381,"@":0.664,"A":0.463,"B":0.44,"C":0.468,"D":0.469,"E":0.395,"F":0.389,"G":0.473,"H":0.48,"I":0.216,"J":0.216,"K":0.462,"L":0.361,"M":0.582,"N":0.481,"O":0.472,"P":0.421,"Q":0.472,"R":0.452,"S":0.408,"T":0.404,"U":0.472,"V":0.464,"W":0.645,"X":0.446,"Y":0.446,"Z":0.404,"[":0.21,"\\":0.331,"]":0.21,"^":0.39,"_":0.378,"`":0.252,"a":0.38,"b":0.394,"c":0.383,"d":0.394,"e":0.394,"f":0.295,"g":0.388,"h":0.398,"i":0.199,"j":0.196,"k":0.408,"l":0.199,"m":0.588,"n":0.398,"o":0.394,"p":0.393,"q":0.394,"r":0.3,"s":0.362,"t":0.32,"u":0.395,"v":0.395,"w":0.562,"x":0.409,"y":0.391,"z":0.364,"{":0.243,"|":0.209,"}":0.243,"~":0.42," ":0.126,"¡":0.234,"¢":0.453,"£":0.453,"¤":0.453,"¥":0.453,"¦":0.209,"§":0.366,"¨":0.364,"©":0.476,"ª":0.288,"«":0.444,"¬":0.42,"­":0.343,"®":0.372,"¯":0.254,"°":0.287,"±":0.42,"²":0.366,"³":0.366,"´":0.252,"µ":0.393,"¶":0.43,"·":0.257,"¸":0.22,"¹":0.366,"º":0.278,"»":0.444,"¼":0.911,"½":0.934,"¾":0.899,"¿":0.38,"À":0.463,"Á":0.463,"Â":0.463,"Ã":0.463,"Ä":0.463,"Å":0.463,"Æ":0.62,"Ç":0.468,"È":0.395,"É":0.395,"Ê":0.395,"Ë":0.395,"Ì":0.216,"Í":0.216,"Î":0.216,"Ï":0.216,"Ð":0.478,"Ñ":0.481,"Ò":0.472,"Ó":0.472,"Ô":0.472,"Õ":0.472,"Ö":0.472,"×":0.42,"Ø":0.472,"Ù":0.472,"Ú":0.472,"Û":0.472,"Ü":0.472,"Ý":0.446,"Þ":0.421,"ß":0.442,"à":0.38,"á":0.38,"â":0.38,"ã":0.38,"ä":0.38,"å":0.38,"æ":0.58,"ç":0.383,"è":0.394,"é":0.394,"ê":0.394,"ë":0.394,"ì":0.199,"í":0.199,"î":0.199,"ï":0.199,"ð":0.394,"ñ":0.398,"ò":0.394,"ó":0.394,"ô":0.394,"õ":0.394,"ö":0.394,"÷":0.42,"ø":0.394,"ù":0.395,"ú":0.395,"û":0.395,"ü":0.395,"ý":0.391,"þ":0.393,"ÿ":0.391}
export const S = "Sofia Condensed", F = "Figtree";
export const div = (style: Record<string, unknown>, ...c: unknown[]) => h("div", { style }, ...c);
export const anchoDe = (t: string) => [...t].reduce((s, c) => s + (ANCHOS[c] ?? 0.45), 0);

const CONECTOR = /^(de|del|y|e|o|en|la|el|los|las|a|al|para|con|por|&|\/)$/i, GUION = /^[–—-]$/;
/** Parte el texto en líneas que caben en `ancho` con letra `tam`. Null si una palabra no cabe o si queda un «de» solo en su línea. */
function partir(t: string, ancho: number, tam: number, esp: number): string[] | null {
  const mide = (x: string) => anchoDe(x) * tam + esp * x.length;
  const lineas: string[][] = [[]];
  for (const p of t.split(/\s+/)) {
    if (mide(p) > ancho) return null;
    const l = lineas[lineas.length - 1]!;
    if (!l.length || mide([...l, p].join(" ")) <= ancho) { l.push(p); continue; }
    // «Encargado de | Compras» se lee mejor como «Encargado | de Compras».
    const baja: string[] = [];
    while (l.length > 1 && CONECTOR.test(l[l.length - 1]!) && mide([l[l.length - 1]!, ...baja, p].join(" ")) <= ancho) baja.unshift(l.pop()!);
    lineas.push([...baja, p]);
  }
  // Un guion en el borde de la línea sobra: el cambio de línea ya separa.
  const out = lineas.map((l) => { const x = [...l]; while (x.length > 1 && GUION.test(x[0]!)) x.shift(); while (x.length > 1 && GUION.test(x[x.length - 1]!)) x.pop(); return x; }).filter((l) => !(l.length === 1 && GUION.test(l[0]!)));
  return out.length > 1 && out.some((l) => l.every((x) => CONECTOR.test(x))) ? null : out.map((l) => l.join(" "));
}
/** El tamaño más grande con el que el título entra completo en la caja. */
function ajustar(t: string, ancho: number, alto: number, max: number, inter = 0.86, min = 44) {
  for (let tam = max; tam >= min; tam -= 2) {
    const ls = partir(t, ancho, tam, -tam * 0.012);
    if (ls && ls.length * tam * inter <= alto) return { tam, ls };
  }
  const ls = partir(t, ancho, min, 0) ?? [t], caben = Math.max(1, Math.floor(alto / (min * inter)));
  return { tam: min, ls: ls.length > caben ? [...ls.slice(0, caben - 1), `${ls[caben - 1]!.replace(/[\s,/(–-]+$/, "")}…`] : ls };
}
export const bloque = (t: string, ancho: number, alto: number, max: number, color: string, inter = 0.86) => {
  const { tam, ls } = ajustar(t, ancho, alto, max, inter);
  return div({ flexDirection: "column", fontFamily: S, fontWeight: 900, fontSize: tam, lineHeight: inter, letterSpacing: -tam * 0.012, color }, ...ls.map((l) => div({ whiteSpace: "nowrap" }, l)));
};
export const logo = (tam: number, c1: string, c2: string) => div({ alignItems: "center", gap: tam * 0.4 }, marca(Math.round(tam * 1.35), c1, c2),
  div({ fontFamily: F, fontWeight: 800, fontSize: tam, letterSpacing: -0.6, color: c1 }, h("span", {}, "Enlace"), h("span", { style: { color: c2, marginLeft: tam * 0.24 } }, "Laboral")));
export const svg = (w: number, al: number, dentro: string, vb = `0 0 ${w} ${al}`) => {
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${al}" viewBox="${vb}">${dentro}</svg>`;
  return h("img", { src: `data:image/svg+xml;base64,${btoa(s)}`, width: w, height: al, style: { width: w, height: al } });
};
export const lienzo = (bg: string, ...c: unknown[]) => div({ width: 1200, height: 630, position: "relative", overflow: "hidden", background: bg, fontFamily: F }, ...c);
const PIN = (c: string, t = 30) => svg(t, t, `<path d="M12 1.5a8.2 8.2 0 0 0-8.2 8.2C3.800 15.600 12 22.800 12 22.800s8.200-7.200 8.200-13.100A8.200 8.200 0 0 0 12 1.500zm0 11.400a3.200 3.200 0 1 1 0-6.400 3.200 3.200 0 0 1 0 6.400z" fill="${c}"/>`, "0 0 24 24");


/* ═════════ QUÉ OBJETO LE TOCA ═════════ Gana la primera regla; si trae varios, los reparte el id. Sobre el título sin tildes y en minúscula. */
export const REGLAS: [RegExp, string[]][] = [
  [/piloto|\bb737|first officer|equipaje|cabin/, ["maleta"]],
  [/odontolog|dental|dentist|ortodon/, ["muela"]],
  [/farmac|visitador(a|\/a|\(a\))? (a )?medic/, ["capsula"]],
  [/bioanalist|laboratori|quimic|flebotom|microbiolog|formulacion|mezcla(?!dor)/, ["matraz"]],
  [/enfermer|\bmedic[oa]s?\b|\bdoctor|paramedic|fisioterap|terapeut|radiolog|imagenes medicas|salud ocupacional|nurse|nutricion|pediatra|\bsalud\b|hospital|\w+olog[oa]\b(?! industrial)|optometr|psicolog|veterinar|clinic/, ["estetoscopio"]],
  [/montacarg|operador(a|\/a|\(a\))? de (pala|equipo pesado)|forklift/, ["montacargas"]],
  [/mensajer|delivery|motorista|motorizad|repartidor/, ["motocasco"]],
  [/chofer|conductor|driver|patanista|ayudante de camion/, ["camion", "volante"]],
  [/valet|parquead|taxi|flotilla|\bflota\b|transport/, ["volante", "camion"]],
  [/abogad|paralegal|\blegal|juridic|notari|alguacil|\bjuez|defensor|cumplimiento|compliance|licitacion/, ["mazo"]],
  [/docente|\bmaestr[oa]s?\b(?! (constructor|de obra|plomer|electric))|profesor|teacher|\btutor|educa|academic|pedagog|orientador|escolar|bibliotec|preescolar|facilitador/, ["libros"]],
  [/estilista|lashista|peluquer|barber|manicur|pedicur|cosmetolog|maquillad|esteticista|salon de belleza|\bunas\b|cejas|pestanas|shampoo|lavacabeza/, ["tijera"]],
  [/costur|textil|tela|sastre|modista|confeccion|tapicer|bordad/, ["hilo"]],
  [/barista|cafeter|\bcafe\b|panader|reposter|pasteler/, ["cafe"]],
  [/bartender|cantiner|coctel|sommelier/, ["copa"]],
  [/\bbar\b|camarer[oa](?!.*(habitacion|piso))|camarero|cantiner|\bhost(ess)?\b|meser|capitan de|sommelier|bebidas/, ["copa", "cafe"]],
  [/cocin|\bchef|\bcook|steward|lavaplat|fregad|plancha|parrill|carnicer|pizz|restaurante|comedor|pantr|pantrista|\bhorne|alimentos|delicatessen|partida|gastronom/, ["sarten"]],
  [/camarist|housekeep|ama de llaves|habitacion|lavander|gobernant|houseman/, ["cama"]],
  [/refrigeracion|aire acondicionado|climatiz|hvac|chiller/, ["aire"]],
  [/seguridad y salud|seguridad industrial|\behs\b|\bsst\b|higiene y seguridad/, ["casco"]],
  [/ciberseg|seguridad (de la informacion|informatica)/, ["laptop"]],
  [/\bseguridad\b|sereno|vigilan|guardian|custodi|escolta|monitoreo|portero|control de acceso|proteccion|cctv|prevencion de perdidas/, ["radio"]],
  [/\belectric|electromecanic|electronic|energia|solar|fotovoltaic|liniero/, ["bombillo"]],
  [/arquitect|dibujante|agrimensor|topograf|autocad|interiorist/, ["plano"]],
  [/carpinter|ebanist|albanil|constructor|sheetrock|herrer|soldador|plomer|pintor|terminador|varillero|instalador|vidrier|ferreter/, ["martillo", "casco"]],
  [/construccion|\bobras?\b|civil|estructural|infraestructura civil|\bresidente|capataz|presupuesto(s)? de obra/, ["casco", "plano"]],
  [/mecanic|mantenimiento|plomer|hidrosanit|repuesto|combustible|\btaller\b|gomer|automotriz|tecnic[oa](\/a|\(a\))? (de |en )?(campo|equipos|maquin)|reparacion|cerrajer|facilidades/, ["llave", "engranajes"]],
  [/software|desarrollad|developer|programad|devops|full ?stack|front ?end|back ?end|\bqa\b|\bti\b|\bit\b|informatic|\bsistemas\b|\bredes\b(?! social)|cloud|\bllm\b|\bbim\b|tecnologi|integraciones|soporte tecnico|help ?desk|telecomunic|\bux\b|scrum|base de datos|\bsap\b/, ["laptop"]],
  [/disen|grafic|\bcreativ|ilustrador|decorad|\bvisual/, ["muestrario"]],
  [/redes sociales|social media|community|contenido|video|fotograf|camarograf|audiovisual|editor|periodist|influencer|digital|content|\bads\b|media planner/, ["celular"]],
  [/mercadeo|marketing|publicidad|\bmarca|comunicacion|promotor|promocion|relaciones publicas|\btrade\b/, ["megafono", "celular"]],
  [/recursos humanos|\brrhh\b|gestion humana|talento|reclut|seleccion|\bhr\b|people|capacitacion|gestion de personal/, ["curriculum"]],
  [/cajer|\bcaja\b/, ["registradora"]],
  [/cobr|credito|banc|tesorer|prestamo|inversion|financ|finanz|\btax\b|\baml\b|banking|medios de pago|riesgo|seguros|suscripcion|negocios|efectivo|controller|sucursal|tarjeta/, ["monedas", "calculadora"]],
  [/contab|contador|impuesto|auditor|nomina|\bfactur|costos|presupuesto|conciliacion|cuentas por|fiscal|accounting/, ["calculadora"]],
  [/\bdomestic|ninera|del hogar|hogar|cuidador|adulto mayor|envejeciente|mayordom|inmobiliari|bienes raices/, ["casa"]],
  [/limpieza|conserj|lavado\b|brillador|car ?wash|gobernacion|\bpisos|\baseo\b|lavador|servicios generales|areas publicas|utility|desinfec|fumigad/, ["spray"]],
  [/agronom|agricol|agropecuar|jardin|\bfinca|cultiv|ambiental|medio ambiente|cosecha|avicol|invernadero/, ["planta"]],
  [/recepcion(?! de mercanc)|front ?desk|front office|concierge|botones|bellboy|guest|huesped|hotel|resort|\bspa\b/, ["campana"]],
  [/aeropuerto|aerolinea|tripulant|viaje|turis|\btour|reservas|animador|animacion|excursion|entreten|natacion|guardavida|salvavida|piscin|\bclub\b|disc jockey|\bdj\b|gimnasio|entrenador|deport|minibar/, ["maleta"]],
  [/servicio al cliente|atencion al|call center|contact center|telemercad|televenta|telefon|customer|representante de servicio|agente bilingue|\bcallcenter/, ["audifonos"]],
  [/compras|comprador|\bbuyer|suministro/, ["cajas"]],
  [/almacen|bodega|inventari|despach|logistic|suministro|compras|comprador|\bbuyer|abarrote|perecedero|roperia|aduana|importaci|exportaci|\bstock|distribucion|estibador|empaque|empacador|mercancia|supply|materiales|pasiller|pickead|surtidor|reparto|dispatch|materia prima|abastecimiento|aprovisionamiento|material handler|almacenist|recibidor|picking/, ["cajas", "montacargas"]],
  [/gondoler|reponedor|mercaderist/, ["cajas", "bolsa"]],
  [/tienda|vendedor|retail|dependient|boutique/, ["bolsa", "etiqueta"]],
  [/\bventa|comercial|\bsales|cuentas?\b|account|afiliacion|captacion|desarrollo de negocio|asesor/, ["etiqueta", "barras", "bolsa"]],
  [/datos|\bdata\b|business intelligence|\bbi\b|estadistic|\bkpi|inteligencia|economista|planificacion|control de gestion/, ["barras"]],
  [/produccion|operari|\bplanta\b|manufactur|calidad|quality|operador|maquin|ensambl|industrial|procesos|extrusi|confiabilidad/, ["engranajes"]],
  [/ingenier/, ["plano", "casco", "engranajes"]],
  [/evento|banquet|convencion|proyecto|project|agenda|coordinador/, ["calendario"]],
  [/turno|por hora|medio tiempo|part.?time|temporal/, ["reloj"]],
  [/asistente|secretari|oficinista|registro|reclamacion|administraci|admision|administrativ|auxiliar|oficina|digitador|archivo|documenta|recepcionista/, ["carpeta"]],
  [/analista|operaciones/, ["barras", "carpeta"]],
  [/tecnic/, ["llave"]],
];
const POR_AREA: Record<string, string[]> = {
  "Ventas": ["etiqueta", "bolsa"], "Servicio al Cliente": ["audifonos"], "Administración": ["carpeta"], "Contabilidad y Finanzas": ["calculadora"], "Recursos Humanos": ["curriculum"], "Tecnología": ["laptop"], "Mercadeo y Comunicación": ["megafono"],
  "Logística": ["cajas"], "Producción": ["engranajes"], "Ingeniería y Construcción": ["casco"], "Mantenimiento y Técnicos": ["llave"], "Hotelería y Turismo": ["maleta"], "Gastronomía y Restaurantes": ["sarten"], "Salud": ["estetoscopio"], "Educación": ["libros"],
  "Legal": ["mazo"], "Seguridad": ["radio"], "Limpieza y Servicios Generales": ["spray"], "Belleza y Cuidado Personal": ["tijera"], "Agropecuaria y Medio Ambiente": ["planta"],
};
/** Gerencias y direcciones llevan la silla vacía una de cada dos veces. */
const JEFATURA = /^(gerente|director|vicepresident|general manager|ceo|presidente|jefe|gte\b)/;
export const semilla = (id: string) => { let n = 2166136261; for (const ch of id) { n ^= ch.charCodeAt(0); n = Math.imul(n, 16777619); } n ^= n >>> 13; n = Math.imul(n, 1540483477); return (n ^ (n >>> 15)) >>> 0; };
export function objetoDe(titulo: string, area = "", n = 0): string {
  const x = normalizar(tituloCorto(titulo)), todo = normalizar(titulo);
  if (JEFATURA.test(x) && n % 2 === 0) return "silla";
  const lista = (REGLAS.find(([re]) => re.test(x)) ?? REGLAS.find(([re]) => re.test(todo)))?.[1] ?? POR_AREA[area] ?? ["silla"];
  return lista[Math.floor(n / 2) % lista.length]!;
}

/* ═════════ TEXTOS ═════════ */
/** Título para la imagen: sin las aclaraciones largas entre paréntesis («(temporal 3 meses)»); deja «(a)». */
export const tituloCorto = (x: string) => { const y = x.replace(/\s*\((?!(a|as|es|o|os|e)\))[^)]*\)?/gi, "").replace(/\s+/g, " ").replace(/[\s,–-]+$/, "").trim(); return y || x; };
/** Empresa a la vista. Las confidenciales y las genéricas («Empresa (vía …)») no se nombran. */
export function empresaCorta(x: string): string {
  if (!x || /confidencial|no indicada|^(…|\.\.\.)/i.test(x)) return "";
  const y = x.replace(/\s*\(\s*v[ií]a[^)]*\)?/gi, "").trim();
  if (y.length > 34 && / \(/.test(y)) return y.replace(/\s*\([^)]*\)?/g, "").trim();
  return /^(una |importante |prestigiosa |reconocida )?(empresa|compañ[ií]a|cliente|familia|hogar|negocio|instituci[oó]n)( (de|del|en|privada|multinacional|importante|l[ií]der|reconocida|agroindustrial|internacional|nacional)\b.*)?$/i.test(y) ? "" : y;
}
export const lugarCorto = (d: DatosVacante) => (/remoto/i.test(d.modalidad) ? "Remoto" : (d.provincia.match(/\(([^)]+)\)/)?.[1] ?? d.provincia).trim());
export const salarioCorto = (x: string) => x.replace(/\s*[–-]\s*(RD\$)?/, " a ");
/** Texto en Figtree que baja de tamaño para caber en una línea; los nombres largos van en dos. */
export const linea = (x: string, ancho: number, max: number, color: string, dos = false) => {
  const cabe = Math.floor(ancho / (x.length * 0.575));
  if (dos && cabe < 27) return div({ fontSize: 28, fontWeight: 800, color, lineHeight: 1.12, display: "block", maxWidth: ancho, lineClamp: 2 }, x);
  const tam = Math.max(22, Math.min(max, cabe));
  const caben = Math.floor(ancho / (tam * 0.575));
  return div({ fontSize: tam, fontWeight: 800, color, whiteSpace: "nowrap" }, x.length > caben ? `${x.slice(0, caben - 1).trim()}…` : x);
};
export const lugarN = (x: string, tam: number, color: string, pin = color) => div({ alignItems: "center", gap: 8, fontSize: tam, fontWeight: 800, color, whiteSpace: "nowrap" }, PIN(pin, tam + 3), x);
export const placa = (x: string, tam: number, bg: string, color: string) => div({ padding: `${tam * 0.1}px ${tam * 0.36}px ${tam * 0.17}px`, borderRadius: 14, background: bg, color, fontFamily: S, fontWeight: 900, fontSize: tam, lineHeight: 1, whiteSpace: "nowrap" }, x);
export const oscuro = (bg: string) => bg === AZUL || bg === NAVY;
export const tintaDe = (bg: string) => (oscuro(bg) ? BLANCO : bg === HIELO ? NAVY : NOCHE);
export const elegir = <T,>(l: T[], n: number) => l[n % l.length]!;
export const dibujo = (o: Objeto, salario: string, tam = 1) => svg(Math.round(640 * tam), Math.round(630 * tam), o.dibujo.replace("@PANTALLA@", pantalla(salario)), "0 0 640 630");

/* ═════════ 1 · ESCENA ═════════ */
export function escena(d: DatosVacante, n: number): Nodo {
  const o = OBJETOS[objetoDe(d.titulo, d.area, n)]!, bg = elegir(o.fondos, n >>> 8), tinta = tintaDe(bg);
  const titulo = tituloCorto(d.titulo), empresa = empresaCorta(d.empresa), lugar = lugarCorto(d), sal = salarioCorto(d.salario);
  // Salario y lugar en la misma línea si caben; si no, uno sobre otro.
  const enFila = !sal || anchoDe(sal) * 60 + 64 + lugar.length * 18.5 + 44 <= 600;
  return lienzo(bg,
    o.piso ? div({ position: "absolute", left: 0, top: 588, width: 1200, height: 42, background: "rgba(0,0,0,0.13)" }) : null,
    div({ position: "absolute", left: 580, top: 0 }, dibujo(o, d.salario)),
    div({ position: "absolute", left: 52, top: 42, bottom: enFila ? 62 : 54, width: 610, flexDirection: "column", justifyContent: "space-between" },
      logo(30, tinta, oscuro(bg) ? CIELO : bg === SOL ? NAVY : bg === CIELO ? NAVY : AZUL),
      div({ flexDirection: "column", gap: 14 }, bloque(titulo, 548, (enFila ? 306 : 262) + (empresa ? (empresa.length > 33 ? -30 : 0) : 36), 190, tinta), empresa ? linea(empresa, 530, 33, tinta, true) : null),
      div(enFila ? { alignItems: "center", gap: 18 } : { flexDirection: "column", alignItems: "flex-start", gap: 12 },
        sal ? placa(sal, 60, oscuro(bg) ? SOL : NOCHE, oscuro(bg) ? NOCHE : BLANCO) : null, lugarN(lugar, 31, tinta))));
}

/* ═════════ 2 · CARNET ═════════ */
export function carnet(d: DatosVacante, n: number): Nodo {
  const [bg, sombra] = elegir([[SOL, SOL2], [AZUL, AZUL2], [CIELO, "#6aa5ee"]], n >>> 8) as [string, string];
  const titulo = tituloCorto(d.titulo), empresa = empresaCorta(d.empresa), lugar = lugarCorto(d), sal = salarioCorto(d.salario);
  const s = `<path d="M430 -20H520L632 92H560z" fill="${NAVY}"/><path d="M770 -20H680L568 92H640z" fill="${NOCHE}"/><rect x="556" y="78" width="88" height="30" rx="8" fill="${GRIS}"/><rect x="584" y="100" width="32" height="40" rx="8" fill="#93a7c4"/>`;
  const silueta = `<circle cx="123" cy="118" r="56" fill="#9cc2f7"/><path d="M14 320Q14 200 123 200Q232 200 232 320z" fill="#9cc2f7"/>`;
  return lienzo(bg,
    div({ position: "absolute", left: 0, top: 0 }, svg(1200, 630, s)),
    div({ position: "absolute", left: 72, top: 112, width: 1056, height: 478, transform: "rotate(-2deg)" },
      div({ position: "absolute", left: 14, top: 16, width: 1056, height: 478, borderRadius: 40, background: sombra }),
      div({ position: "absolute", left: 0, top: 0, width: 1056, height: 478, borderRadius: 40, background: BLANCO, overflow: "hidden" },
        div({ position: "absolute", left: 0, top: 0, width: 1056, height: 84, background: NAVY }),
        div({ position: "absolute", left: 34, top: 20 }, logo(30, BLANCO, CIELO)),
        div({ position: "absolute", left: 478, top: 22, width: 100, height: 26, borderRadius: 13, background: bg }),
        div({ position: "absolute", right: 34, top: 25, fontSize: 26, fontWeight: 800, color: BLANCO }, "enlacelaboralrd.com"),
        div({ position: "absolute", left: 34, top: 116, width: 254, height: 328, borderRadius: 22, background: HIELO, overflow: "hidden", border: `4px dashed ${AZUL}` },
          div({ position: "absolute", left: 0, top: 0 }, svg(246, 320, silueta)),
          div({ position: "absolute", left: 0, bottom: 18, width: 246, justifyContent: "center" }, div({ padding: "7px 20px", borderRadius: 99, background: AZUL, color: BLANCO, fontSize: 27, fontWeight: 800 }, "Tu foto aquí"))),
        div({ position: "absolute", left: 322, top: 110, width: 700, height: 340, flexDirection: "column", justifyContent: "space-between" },
          div({ flexDirection: "column", gap: 10 }, empresa ? linea(empresa, 690, 32, AZUL) : null, bloque(titulo, 694, empresa ? 212 : 254, 196, NAVY)),
          div({ alignItems: "center", gap: 18 }, sal ? placa(sal, sal.length > 12 ? 50 : 58, SOL, NOCHE) : null, lugarN(lugar, sal.length > 12 ? 27 : 31, NOCHE, AZUL))))));
}

/* ═════════ 3 · CARTEL ═════════ */
export function cartel(d: DatosVacante, n: number): Nodo {
  const [bg, tinta, banda, tb] = elegir([[SOL, NOCHE, NOCHE, SOL], [AZUL, BLANCO, SOL, NOCHE], [NAVY, BLANCO, SOL, NOCHE], [HIELO, NAVY, AZUL, BLANCO], [CIELO, NOCHE, NAVY, BLANCO], [SOL, NOCHE, AZUL, BLANCO]], n >>> 8) as [string, string, string, string];
  const empresa = empresaCorta(d.empresa), sal = salarioCorto(d.salario);
  return lienzo(bg,
    div({ position: "absolute", left: 48, top: 36, right: 48, justifyContent: "space-between", alignItems: "center" }, logo(30, tinta, tinta), linea(empresa || "enlacelaboralrd.com", 700, 30, tinta)),
    div({ position: "absolute", left: 46, top: 106, width: 1108, height: 376, alignItems: "center" }, bloque(tituloCorto(d.titulo).toUpperCase(), 1100, 376, 330, tinta, 0.9)),
    div({ position: "absolute", left: 0, bottom: 0, width: 1200, height: 138, background: banda, color: tb, alignItems: "center", justifyContent: "space-between", padding: "0 48px" },
      div({ fontFamily: S, fontWeight: 900, fontSize: sal ? (sal.length > 12 ? 92 : 112) : 82, lineHeight: 1, letterSpacing: -1, whiteSpace: "nowrap" }, sal || "Aplica gratis"), lugarN(lugarCorto(d), 36, tb)));
}

/* ═════════ 4 · SUELDO ═════════ El salario a todo lo ancho; solo cuando está publicado */
export function sueldo(d: DatosVacante, n: number): Nodo {
  const nombre = objetoDe(d.titulo, d.area, n), o = OBJETOS[nombre === "calculadora" ? "monedas" : nombre]!, bg = elegir(o.fondos, n >>> 8), tinta = tintaDe(bg), empresa = empresaCorta(d.empresa);
  const resalta = oscuro(bg) ? SOL : bg === HIELO ? AZUL : NAVY;
  return lienzo(bg,
    div({ position: "absolute", left: 838, top: 630 - Math.round(630 * 0.57) }, dibujo(o, d.salario, 0.57)),
    div({ position: "absolute", left: 48, top: 36, right: 48, justifyContent: "space-between", alignItems: "center" }, logo(30, tinta, oscuro(bg) ? CIELO : NAVY), lugarN(lugarCorto(d), 32, tinta)),
    div({ position: "absolute", left: 44, top: 84 }, bloque(salarioCorto(d.salario), 1112, 204, 226, resalta, 0.9)),
    div({ position: "absolute", left: 50, top: 300, width: 780, height: 290, flexDirection: "column", justifyContent: "center", gap: 14 }, bloque(tituloCorto(d.titulo), 770, empresa ? 226 : 280, 140, tinta), empresa ? linea(empresa, 760, 34, tinta) : null));
}

/** Dibujos que entran cortados por arriba: en pequeño, junto al salario, se verían rotos. */
const CORTADOS = new Set(["radio", "sarten", "etiqueta", "martillo", "matraz"]);
/** Qué diseño le toca. La mitad o más lleva el objeto del oficio. */
export function disenoDe(d: DatosVacante): "escena" | "carnet" | "cartel" | "sueldo" {
  const k = (semilla(d.id) >>> 16) % 100;
  const monto = Number((d.salario.match(/[\d,]+/)?.[0] ?? "0").replace(/,/g, ""));
  // El salario gigante solo cuando llama la atención por sí mismo.
  if (monto >= 40_000 && !CORTADOS.has(objetoDe(d.titulo, d.area, semilla(d.id)))) return k < 40 ? "sueldo" : k < 76 ? "escena" : k < 92 ? "carnet" : "cartel";
  return k < 58 ? "escena" : k < 84 ? "carnet" : "cartel";
}
const DISENOS = { escena, carnet, cartel, sueldo };
export const nodoVacante = (d: DatosVacante, diseno = disenoDe(d)): Nodo => DISENOS[diseno](d, semilla(d.id));
