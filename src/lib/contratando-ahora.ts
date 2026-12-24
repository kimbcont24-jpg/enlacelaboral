import { esInstitucionEstado } from "@/lib/colecciones";
import type { FilaDirectorio } from "@/lib/directorio-empresas";

/**
 * Qué empresas salen en «Contratando ahora» (/empresas) y en qué orden. Pedido de Kim, 21 dic 2026:
 *  1. Neuro STEM Talent siempre en la primera casilla. Velvety y Centro Gráfico, siempre presentes.
 *  2. Siempre al menos una institución del Estado.
 *  3. Dos casillas para las aliadas que publican directo con Enlace.
 *  4. Las demás, empresas que la gente conoce y quiere, y solo si hoy tienen vacantes abiertas.
 * Nunca se inventan vacantes: las que salen siempre, sin vacantes abiertas, lo dicen de otra forma (ver `detalle`).
 */
export type Casilla = { slug: string; /** Como se lee en la casilla. */ nombre: string; /** Como está en las vacantes (de ahí salen su logo o sus siglas). */ completo: string; vacantes: number; tipo: "consultora" | "estado" | "empresa"; directo: boolean };

type Turno = "nst" | "velvety" | "grafico" | "estado" | "aliada" | "gusta";
/** El orden de las 16 casillas (4 por fila en computadora). */
const TURNOS: Turno[] = [
  "nst", "gusta", "velvety", "gusta",
  "gusta", "grafico", "gusta", "estado",
  "gusta", "gusta", "aliada", "gusta",
  "gusta", "gusta", "aliada", "gusta",
];

const SIEMPRE = {
  nst: { slug: "neuro-stem-talent", nombre: "Neuro STEM Talent", tipo: "consultora" },
  velvety: { slug: "velvety", nombre: "Velvety", tipo: "empresa" },
  grafico: { slug: "centro-grafico", nombre: "Centro Gráfico", tipo: "empresa" },
} as const;
/** Si un día ninguna institución del Estado tiene vacantes abiertas, sale esta. */
const ESTADO_FIJA = { slug: "banreservas", nombre: "Banreservas" };

/**
 * Las que la gente quiere, por orden: las empresas top de Kim (13 y 21 dic), las más votadas en el Duelo de empresas
 * y en «Empresas donde RD sueña trabajar», y las más vistas en Enlace. Para sumar una, basta con poner su dirección aquí.
 */
const GUSTAN = [
  /^arajet$/, /^banco-bhd$/, /^grupo-ramos$/, /^claro(-|$)/, /^banreservas$/, /^cerveceria-nacional/, /^pepsico/, /^supermercados-bravo$/, /^(grupo|farmacias?)-carol$/,
  /^kfc$/, /^grupo-rica$/, /^centro-cuesta-nacional$/, /^melia-/, /^banco-popular/, /^ikea/, /^grupo-puntacana$/, /^altice/, /^nestle/, /^hyatt-vivid/, /^grupo-sid$/,
  /^helados-bon$/, /^caribbean-cinemas$/, /^starbucks/, /^scotiabank/, /^plaza-lama$/, /^eaton$/, /^mcdonald/, /^four-seasons/, /^costasur-casa-de-campo$/, /^(afp-)?crecer$/,
];

export const esMuyBuscada = (slug: string) => GUSTAN.some((r) => r.test(slug));

const clave = (n: string) => n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "").replace(/(srl|sas|sa|inc)$/, "");
/** «Poder Judicial de la República Dominicana» → «Poder Judicial»; «Claro RD» → «Claro»; sin lo que va entre paréntesis. */
const corto = (n: string) => n.replace(/\s*\([^)]*\)/g, "").replace(/\s+(de la República Dominicana|RD)$/i, "").trim() || n;

/** `esAliada`: la empresa tiene su cuenta verificada en Enlace (lib/aliadas). */
export function contratandoAhora(filas: FilaDirectorio[], esAliada: (nombre: string) => boolean, tope = TURNOS.length): Casilla[] {
  const porSlug = new Map(filas.map((f) => [f.slug, f]));
  const aCasilla = (f: FilaDirectorio, tipo?: Casilla["tipo"]): Casilla => ({
    slug: f.slug, nombre: corto(f.nombre), completo: f.nombre, vacantes: f.vacantes, tipo: tipo ?? (esInstitucionEstado(f.nombre) ? "estado" : "empresa"), directo: f.aliada || esAliada(f.nombre),
  });
  const mas = filas.filter((f) => !f.recluta && !/sisalril|riesgos laborales/i.test(f.nombre)).sort((a, b) => b.vacantes - a.vacantes || b.ultima.localeCompare(a.ultima));
  const fijas = new Set<string>(Object.values(SIEMPRE).map((x) => x.slug));
  const libres = mas.filter((f) => !fijas.has(f.slug));

  const filaDe: Record<"estado" | "aliada" | "gusta", FilaDirectorio[]> = {
    estado: libres.filter((f) => esInstitucionEstado(f.nombre)),
    aliada: libres.filter((f) => f.aliada && f.vacantes >= 2),
    gusta: GUSTAN.flatMap((r) => libres.filter((f) => r.test(f.slug))),
  };

  // Sin repetir la misma empresa escrita distinto («Chiller Service» / «Chillerservice»).
  const vistas = new Set<string>(Object.values(SIEMPRE).map((x) => clave(x.nombre)));
  const tomar = (de: FilaDirectorio[]): FilaDirectorio | undefined => {
    const f = de.find((x) => !vistas.has(clave(x.nombre)));
    if (f) vistas.add(clave(f.nombre));
    return f;
  };

  const lista: Casilla[] = [];
  for (const turno of TURNOS.slice(0, tope)) {
    if (turno === "nst" || turno === "velvety" || turno === "grafico") {
      const x = SIEMPRE[turno];
      const f = porSlug.get(x.slug);
      lista.push(f ? aCasilla(f, x.tipo) : { ...x, completo: x.nombre, vacantes: 0, directo: true });
      continue;
    }
    // Si se acaban las de ese turno, entra la que más vacantes tenga.
    const f = tomar(filaDe[turno]) ?? (turno === "estado" ? undefined : tomar(libres));
    if (f) lista.push(aCasilla(f));
    else if (turno === "estado") lista.push({ ...ESTADO_FIJA, completo: ESTADO_FIJA.nombre, vacantes: 0, tipo: "estado", directo: false });
  }
  return lista;
}

/** La línea debajo del nombre: lo principal y, si hay espacio, lo que le sigue («9 vacantes» + « · trato directo»). */
export function detalle({ vacantes: n, tipo, directo }: Casilla): [string, string] {
  if (!n) return [tipo === "consultora" ? "Consultora activa" : tipo === "estado" ? "Institución del Estado" : "Empresa aliada", ""];
  const sigue = tipo === "consultora" ? " · consultora" : tipo === "estado" ? (n === 1 ? " pública" : " públicas") : directo ? " · trato directo" : "";
  return [`${n} ${n === 1 ? "vacante" : "vacantes"}`, sigue];
}
