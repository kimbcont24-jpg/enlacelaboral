import { clienteSinNombre } from "@/lib/directorio-empresas";
import type { FilaFija } from "@/lib/directorio-fijo";
import { esInstitucionEstado, sinAcentosEstado as norm } from "@/lib/colecciones";
import { slug } from "@/lib/empleos";
import type { Vacante } from "@/lib/vacantes";

/**
 * Directorio «Todas las instituciones del Estado» (/empleos/sector-publico#instituciones, 21 dic 2026).
 * Junta las que tienen vacantes abiertas con las fijas del directorio (tabla directorio_fijas, sector «publico»).
 */
export type InstitucionEstado = { nombre: string; slug: string; n: number; grupo: GrupoEstado };

export const GRUPOS_ESTADO = [
  { id: "ministerios", t: "Ministerios y Presidencia" },
  { id: "justicia", t: "Justicia, Congreso y control" },
  { id: "salud", t: "Salud y seguridad social" },
  { id: "educacion", t: "Educación y cultura" },
  { id: "finanzas", t: "Finanzas y comercio" },
  { id: "servicios", t: "Agua, energía y transporte" },
  { id: "seguridad", t: "Seguridad y defensa" },
  { id: "campo", t: "Agro y medio ambiente" },
  { id: "otras", t: "Otras instituciones" },
] as const;
export type GrupoEstado = (typeof GRUPOS_ESTADO)[number]["id"];

/** El orden importa: gana la primera regla que coincide. */
const REGLAS: [GrupoEstado, RegExp][] = [
  ["justicia", /^ministerio publico|poder judicial|tribunal|suprema corte|registro inmobiliario|defensa publica|defensor del pueblo|camara de (cuentas|diputados)|senado|contraloria|junta central|etica e integridad|consultoria juridica|incabide|procuraduria/],
  ["ministerios", /^ministerio|presidencia|del presidente|gabinete|comunicacion gubernamental/],
  ["salud", /salud|medicament|promese|trasplante|incort|vih|envejeciente|discapacidad|seguridad social|riesgos laborales|pensiones|auxilios|superate|siuben|asistencia social|\bdrogas$/],
  ["seguridad", /policia|ejercito|armada|fuerza aerea|defensa civil|emergencias|control de drogas|vigilancia y seguridad|penitenciari|migracion|combustibles|pasaportes/],
  ["campo", /agrari|agricola|agropecuari|ganader|pesca|cafe\b|azucar|tabaco|uva|leche|\bconiaf|idiaf|feda\b|inespre|medio ambiente|cambio climatico|marena|parque|botanico|zoologico|acuario|meteorolog|pecuaria|riego|maritimos|geologico|mineri|mineros/],
  ["servicios", /\bcora|coaarom|caasd|inapa|indrhi|\bede(sur|norte|este)|eted\b|egehid|egepc|electric|energia|intrant|transporte|aviacion|aeroportuario|portuaria|indotel|postal|9-1-1/],
  ["educacion", /educa|docente|universidad|infotep|itla|itsc|instituto tec|inabi|inaipi|inafocam|inefi|ninez|museo|biblioteca|archivo general|bellas artes|cine|duartiano|formacion|administracion publica|radio y television|mecenazgo|beisbol/],
  ["finanzas", /banco|banreservas|reservas|impuestos|aduanas|presupuesto|contabilidad|tesoreria|contrataciones|bienes nacionales|credito|superintendencia|valores|onapi|autor|prodominicana|proindustria|competencia|competitividad|consumidor|promipyme|zonas francas|analisis financiero|monte de piedad|desleales|alianzas|calidad|acreditacion|aguja|biotecnolog|loteria|hotelera|turisticas/],
];
const grupoDe = (nombre: string): GrupoEstado => REGLAS.find(([, r]) => r.test(norm(nombre)))?.[0] ?? "otras";

/** «ISFODOSU (Instituto Superior…)» y «Instituto Superior…» son la misma: comparten una de sus formas. */
const formas = (nombre: string) => nombre.split(/[()]|\s—\s/).map((x) => slug(x.trim())).filter((x) => x.length > 2);

export function institucionesEstado(jobs: Vacante[], fijas: FilaFija[]): InstitucionEstado[] {
  const porForma = new Map<string, InstitucionEstado>();
  const todas: InstitucionEstado[] = [];
  const sumar = (nombre: string, n: number) => {
    const f = formas(nombre);
    const ya = f.map((x) => porForma.get(x)).find(Boolean);
    const fila = ya ?? { nombre, slug: slug(nombre), n: 0, grupo: grupoDe(nombre) };
    if (!ya) todas.push(fila);
    // El enlace va a la forma del nombre que tiene las vacantes; el nombre visible es el más completo.
    if (n > 0 && fila.n === 0) fila.slug = slug(nombre);
    if (nombre.length > fila.nombre.length) { fila.nombre = nombre; fila.grupo = grupoDe(nombre); }
    fila.n += n;
    for (const x of f) porForma.set(x, fila);
  };
  const cuenta = new Map<string, number>();
  for (const j of jobs) {
    const e = j.empresa?.trim();
    if (!e || j.recluta || j.reclutador || /confidencial|no indicada|sisalril/i.test(e) || clienteSinNombre(e) && !esInstitucionEstado(e)) continue;
    if (esInstitucionEstado(e) || j.categorias.includes("sector:publico")) cuenta.set(e, (cuenta.get(e) ?? 0) + 1);
  }
  for (const [e, n] of cuenta) sumar(e, n);
  for (const h of fijas) {
    const e = h.empresa?.trim();
    if (!e || /sisalril|\(\s*v[ií]a\s/i.test(e) || !(h.sector === "publico" || (!h.sector && esInstitucionEstado(e)))) continue;
    sumar(e, 0);
  }
  return todas.sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, "es"));
}
