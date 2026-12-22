/**
 * Búsqueda que entiende cómo escribe la gente en el celular:
 * sin tildes («tecnico» = «técnico»), en mayúsculas o minúsculas, palabras en cualquier orden
 * y singular/plural («cajeros» encuentra «cajero»).
 */

/** Quita tildes y pasa a minúsculas: «Técnico Eléctrico» → «tecnico electrico», «Diseñador» → «disenador». */
export function sinTildes(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

const VACIAS = new Set(["de", "del", "la", "las", "el", "los", "en", "y", "o", "a", "para", "con", "por", "un", "una", "que", "busco", "empleo", "trabajo", "vacante", "vacantes"]);

/** Palabras útiles de lo que escribió la persona. */
export function palabras(q: string): string[] {
  const todas = sinTildes(q).split(/[^a-z0-9+#]+/).filter(Boolean);
  const utiles = todas.filter((p) => !VACIAS.has(p));
  return utiles.length ? utiles : todas;
}

/**
 * Variantes de una palabra: plural («cajeros» → «cajero») y género («cajera» ↔ «cajero», «vendedora» → «vendedor»).
 * 22 dic 2026: los títulos se muestran como «Cajero/a», y quien escribía «cajera» no los encontraba;
 * por eso la gente cortaba la palabra («cajer», «nutri», «arquitect»).
 */
const VARIANTES = new Map<string, string[]>();
function variantes(p: string): string[] {
  const guardada = VARIANTES.get(p);
  if (guardada) return guardada;
  const v = [p];
  if (p.length >= 7 && p.endsWith("es")) v.push(p.slice(0, -2));
  if (p.length >= 5 && p.endsWith("s")) v.push(p.slice(0, -1));
  for (const x of [...v]) {
    if (x.length >= 7 && x.endsWith("ora")) v.push(x.slice(0, -1));
    else if (x.length >= 6 && /[^i]a$/.test(x)) v.push(`${x.slice(0, -1)}o`);
    else if (x.length >= 6 && /[^i]o$/.test(x)) v.push(`${x.slice(0, -1)}a`);
  }
  if (VARIANTES.size > 500) VARIANTES.clear();
  VARIANTES.set(p, v);
  return v;
}

const tiene = (texto: string, p: string) => variantes(p).some((v) => texto.includes(v));

export type Buscable = { titulo: string; empresa: string; area: string; provincia?: string; categorias: string[]; descripcion?: string; requisitos?: string[] };

// 19 dic 2026 · El texto de cada vacante ya pasado a minúsculas y sin tildes se guarda la primera vez que se usa.
// Antes se volvía a calcular para las ~2,600 vacantes en cada búsqueda y en cada cálculo de «parecidas»
// (era lo que más tardaba). El resultado es exactamente el mismo.
const NORMAL = new WeakMap<object, { titulo: string; principal: string; todo?: string }>();

/**
 * 0 = no coincide. Mientras más alto, más relevante:
 * 3 todas las palabras en el título, 2 en título/empresa/área, 1 aparecen en descripción o requisitos.
 */
export function relevancia(j: Buscable, ps: string[]): number {
  if (!ps.length) return 1;
  let n = NORMAL.get(j);
  if (!n) {
    n = { titulo: sinTildes(j.titulo), principal: sinTildes(`${j.titulo} ${j.empresa} ${j.area} ${j.provincia ?? ""} ${j.categorias.join(" ")}`) };
    NORMAL.set(j, n);
  }
  const { titulo, principal } = n;
  if (ps.every((p) => tiene(titulo, p))) return 3;
  if (ps.every((p) => tiene(principal, p))) return 2;
  const todo = (n.todo ??= `${principal} ${sinTildes(`${j.descripcion ?? ""} ${(j.requisitos ?? []).join(" ")}`)}`);
  return ps.every((p) => tiene(todo, p)) ? 1 : 0;
}
