import { nombreCorto, type Landing } from "./empleos";
import { piezaGrupo } from "./grupos";
import type { Diseno } from "./grupos-enlace";
import { normalizar } from "./clasificacion";
import type { Nodo } from "./og";
import { AZUL, AZUL2, BLANCO, CIELO, GRIS, HIELO, NAVY, NOCHE, OBJETOS, SOL, SOL2, VERDE2, type Objeto } from "./og-objetos";
import { EXTRAS } from "./og-extras";
import { PROVINCIAS } from "./og-provincias";
import { anchoDe, bloque, dibujo, div, elegir, empresaCorta, lienzo, linea, logo, objetoDe, oscuro, placa, S, salarioCorto, semilla, svg, tintaDe, tituloCorto } from "./og-vacante";

/**
 * Imagen de los enlaces de grupos y provincias (1200×630), con el estilo de las vacantes. 24 dic 2026.
 * Cuatro diseños que se eligen en Admin → Compartir por grupos: 1 dibujo del oficio · 2 vacantes reales · 3 número gigante · 4 cuatro colores.
 * Las provincias llevan un sello de correos con algo propio (og-provincias.ts). La cantidad la cuenta el servidor, nunca viene del enlace.
 */
export type VacanteReal = { titulo: string; empresa: string; lugar: string; salario: string };
export type DatosGrupo = { antes: string; nombre: string; total: number; objeto: string; clave: string; donde?: string; provincia?: string; reales?: VacanteReal[] };

/** Dibujo de cada grupo. Los que no están, salen por su nombre con las reglas de los oficios. */
const DIBUJO: Record<string, string> = {
  ventas: "etiqueta", logistica: "camion", "contabilidad-y-finanzas": "calculadora", "hoteleria-y-turismo": "maleta", "gastronomia-y-restaurantes": "sarten", "mantenimiento-y-tecnicos": "llave", operaciones: "engranajes", produccion: "engranajes",
  administracion: "carpeta", "recursos-humanos": "curriculum", tecnologia: "laptop", "servicio-al-cliente": "audifonos", salud: "estetoscopio", "mercadeo-y-comunicacion": "megafono", "limpieza-y-servicios-generales": "spray", seguridad: "radio",
  "ingenieria-y-construccion": "casco", educacion: "libros", legal: "mazo", "belleza-y-cuidado-personal": "tijera", "agropecuaria-y-medio-ambiente": "planta",
  "call-center": "audifonos", chofer: "volante", mensajero: "motocasco", cajero: "registradora", vendedor: "bolsa", mercaderista: "cajas", recepcionista: "campana", secretaria: "carpeta", "auxiliar-administrativo": "carpeta", contador: "calculadora", analista: "barras",
  almacen: "cajas", operario: "engranajes", limpieza: "spray", camarero: "copa", cocinero: "sarten", enfermera: "estetoscopio", medico: "estetoscopio", bioanalista: "matraz", farmacia: "capsula", docente: "libros", ingeniero: "plano", programador: "laptop",
  "soporte-tecnico": "laptop", tecnico: "llave", "diseno-y-marketing": "muestrario", abogado: "mazo", supervisor: "calendario", gerente: "silla", pasantia: "libros", electricista: "bombillo", mecanico: "llave", refrigeracion: "aire", construccion: "martillo",
  montacargas: "montacargas", ayudante: "cajas", tienda: "bolsa", camarista: "cama", bartender: "copa", panadero: "cafe", carnicero: "sarten", animador: "maleta", "reservas-y-huespedes": "campana", cobros: "monedas", "credito-y-prestamos": "monedas", banca: "monedas",
  auditor: "calculadora", compras: "cajas", "comercio-exterior": "cajas", calidad: "medalla", "seguridad-industrial": "casco", datos: "barras", proyectos: "calendario", arquitecto: "plano", disenador: "muestrario", nomina: "calculadora", reclutador: "curriculum", psicologo: "entrevista",
  "sector-publico": "carpeta", "zonas-francas": "engranajes", "sin-experiencia": "escalera", "con-salario-visible": "monedas", "empleos-bilingues": "entrevista", directivos: "silla", gerenciales: "silla", "supervision-y-coordinacion": "calendario", profesionales: "curriculum",
  "tecnicos-y-oficios": "martillo", asistenciales: "carpeta", operativos: "engranajes", remoto: "casa",
};
const objeto = (n: string): Objeto => OBJETOS[n] ?? EXTRAS[n] ?? OBJETOS["silla"]!;

/** «Vacantes de» o «Vacantes en», según cómo se lea el nombre. */
const ANTES: Record<string, string> = { legal: "en el", banca: "en", tienda: "en", construccion: "en", farmacia: "en", "sector-publico": "en el", "zonas-francas": "en", "con-salario-visible": "con", "sin-experiencia": "", "empleos-bilingues": "", directivos: "para", gerenciales: "", operativos: "para puestos", profesionales: "para" };
const NOMBRE: Record<string, string> = { directivos: "Directivos", "con-salario-visible": "Salario visible", "sin-experiencia": "Sin experiencia", "empleos-bilingues": "Bilingües" };

export function datosGrupo(l: Landing, total: number, reales: VacanteReal[] = []): DatosGrupo {
  if (l.tipo === "provincia") {
    const remoto = l.nombre === "Remoto desde RD";
    return { antes: remoto ? "" : l.nombre === "Distrito Nacional" ? "en el" : "en", nombre: remoto ? "Remotas desde casa" : nombreProvincia(l.nombre), total, objeto: "casa", clave: l.slug, reales, ...(remoto ? {} : { provincia: l.slug }) };
  }
  if (l.tipo === "combo") {
    const b = datosGrupo(l.base, total);
    return { ...b, donde: enProvincia(l.provincia.nombre), clave: l.slug, provincia: l.provincia.slug, reales };
  }
  const nombre = NOMBRE[l.slug] ?? piezaGrupo(l).linea2;
  return { antes: ANTES[l.slug] ?? "de", nombre, total, objeto: DIBUJO[l.slug] ?? objetoDe(nombre), clave: l.slug, reales };
}
/** «La Altagracia (Punta Cana)» → «Punta Cana»: como la busca la gente. Las demás van con su nombre de provincia. */
const nombreProvincia = (p: string) => (/Punta Cana/.test(p) ? "Punta Cana" : nombreCorto(p));
const enProvincia = (p: string) => (p === "Distrito Nacional" ? "en el Distrito Nacional" : `en ${nombreProvincia(p)}`);
/** Lo que alguien buscó en el listado: «Vacantes de Servicio». */
export const datosBusqueda = (q: string, total: number, provincia: Landing | undefined, reales: VacanteReal[]): DatosGrupo =>
  ({ antes: "de", nombre: q, ...(provincia ? { donde: enProvincia(provincia.nombre) } : {}), total, objeto: /^(servicios?|clientes?)$/.test(normalizar(q)) ? "audifonos" : objetoDe(q), clave: normalizar(q) || "busqueda", reales, ...(provincia ? { provincia: provincia.slug } : {}) });

/** Tres vacantes del grupo para enseñarlas en la imagen: de empresas distintas y, si se puede, con el salario a la vista. */
export function realesDe(g: Landing | null, l: { titulo: string; empresa: string; provincia: string; salario: string }[]): VacanteReal[] {
  const vistas = new Set<string>(), out: VacanteReal[] = [];
  // En un oficio o un área, primero las que de verdad son de eso («Lavador de vehículos» no representa a Servicio al Cliente).
  const base = g?.tipo === "combo" ? g.base : g, busca = base && (base.tipo === "area" || base.tipo === "puesto") ? objetosDe(base) : null;
  const pega = (t: string) => !busca || busca.has(objetoDe(t));
  const x = l.map((v) => ({ v, sal: salarioCorto(v.salario) })).filter(({ v }) => tituloCorto(v.titulo).length <= 44);
  for (const { v, sal } of [...x.filter((y) => y.sal && pega(y.v.titulo)), ...x.filter((y) => !y.sal && pega(y.v.titulo)), ...x.filter((y) => !pega(y.v.titulo))]) {
    const k = normalizar(v.empresa), t = normalizar(v.titulo);
    if (vistas.has(k) || vistas.has(t)) continue;
    vistas.add(k); vistas.add(t);
    out.push({ titulo: v.titulo, empresa: v.empresa, lugar: (v.provincia.match(/\(([^)]+)\)/)?.[1] ?? v.provincia).replace("Remoto desde RD", "Remoto"), salario: sal });
    if (out.length === 3) break;
  }
  return out;
}

const objetosDe = (l: Landing) => new Set([DIBUJO[l.slug] ?? "", ...[0, 2, 4].map((n) => objetoDe(piezaGrupo(l).linea2, l.nombre, n + 1))]);

const cifra = (n: number) => n.toLocaleString("en-US");
/** Con una o dos vacantes el número no invita: se pone solo el nombre. */
const conNumero = (d: DatosGrupo) => d.total >= 3;
const rotulo = (d: DatosGrupo, numero: boolean) => { const v = numero ? "vacantes" : "Vacantes"; return d.antes ? `${v} ${d.antes}` : v; };
const web = (color: string, tam = 27) => div({ fontSize: tam, fontWeight: 800, color, whiteSpace: "nowrap" }, "enlacelaboralrd.com");
const acento = (bg: string) => (oscuro(bg) ? SOL : bg === SOL ? AZUL2 : AZUL2);
const numero = (d: DatosGrupo, max: number, ancho: number, color: string) => {
  const x = cifra(d.total), tam = Math.min(max, Math.floor(ancho / (anchoDe(x) * 1.02)));
  return div({ fontFamily: S, fontWeight: 900, fontSize: tam, lineHeight: 0.8, letterSpacing: -tam * 0.012, color, whiteSpace: "nowrap", height: Math.round(tam * 0.74) }, x);
};
/** Número, «vacantes de» y nombre: lo que se lee primero en un teléfono. */
const texto = (d: DatosGrupo, bg: string, ancho: number, alto = 384) => {
  const t = tintaDe(bg), n = conNumero(d);
  return div({ flexDirection: "column", gap: n ? (d.total > 999 ? 24 : 16) : 10, width: ancho }, n ? numero(d, 226, ancho, acento(bg)) : null, div({ fontSize: n ? 38 : 42, fontWeight: 800, color: t, letterSpacing: -0.5 }, rotulo(d, n)), d.donde
    ? div({ flexDirection: "column", gap: 8 }, bloque(d.nombre, ancho, n ? (d.nombre.length > 18 ? 100 : 76) : 190, n ? 92 : 150, t), bloque(d.donde, ancho, n ? 72 : 90, n ? 76 : 100, t))
    : bloque(d.nombre, ancho, n ? alto - 236 : alto - 80, n ? 128 : 190, t));
};
const pie = (bg: string) => div({ alignItems: "center", gap: 22 }, placa("Aplica gratis", 46, oscuro(bg) ? SOL : NOCHE, oscuro(bg) ? NOCHE : BLANCO), web(tintaDe(bg)));
const marcaDe = (bg: string) => logo(30, tintaDe(bg), oscuro(bg) ? CIELO : bg === SOL || bg === CIELO ? NAVY : AZUL);
const columna = (bg: string, ancho: number, ...c: unknown[]) => div({ position: "absolute", left: 52, top: 42, bottom: 48, width: ancho, flexDirection: "column", justifyContent: "space-between" }, marcaDe(bg), ...c, pie(bg));

/* ───────── El sello de la provincia ───────── */
const SELLO_W = 500, SELLO_H = 556;
const marcoSello = (() => {
  const huecos: string[] = [], paso = 27.8;
  for (let i = 0; i <= 18; i++) huecos.push(`<circle cx="${i * paso}" cy="0" r="8.500"/><circle cx="${i * paso}" cy="${SELLO_H}" r="8.500"/>`);
  for (let i = 0; i <= 20; i++) huecos.push(`<circle cx="0" cy="${i * paso}" r="8.500"/><circle cx="${SELLO_W}" cy="${i * paso}" r="8.500"/>`);
  return `<defs><mask id="m"><rect width="${SELLO_W}" height="${SELLO_H}" fill="#fff"/><g fill="#000">${huecos.join("")}</g></mask></defs><g transform="translate(14 18)" opacity="0.16"><rect width="${SELLO_W}" height="${SELLO_H}" mask="url(#m)"/></g><rect width="${SELLO_W}" height="${SELLO_H}" fill="#fff" mask="url(#m)"/>`;
})();
export const sello = (slug: string, fondo: string, k = 1): Nodo => {
  const o = PROVINCIAS[slug]!;
  const arte = `<svg x="30" y="30" width="440" height="433" viewBox="0 0 640 630"><rect width="640" height="630" fill="${fondo}"/>${o.piso ? '<rect y="588" width="640" height="42" fill="#000" opacity="0.13"/>' : ""}${o.dibujo}</svg>`;
  return div({ position: "relative", width: (SELLO_W + 20) * k, height: (SELLO_H + 24) * k },
    svg(Math.round((SELLO_W + 20) * k), Math.round((SELLO_H + 24) * k), marcoSello + arte, `0 0 ${SELLO_W + 20} ${SELLO_H + 24}`),
    k > 0.6 ? div({ position: "absolute", left: 32, top: 476, width: 436, justifyContent: "space-between", alignItems: "center", color: NAVY }, div({ fontSize: 25, fontWeight: 800 }, "República Dominicana"), div({ fontFamily: S, fontWeight: 900, fontSize: 56, lineHeight: 1 }, "RD")) : null);
};
/** Fondo de la imagen distinto al del sello, para que resalte. */
const CAMPO: Record<string, string[]> = { [AZUL]: [SOL, CIELO, NAVY], [CIELO]: [NAVY, SOL, AZUL], [SOL]: [AZUL, NAVY, CIELO], [HIELO]: [AZUL, SOL], [NAVY]: [SOL, CIELO] };
export function provincia(d: DatosGrupo): Nodo {
  const n = semilla(d.clave), arte = elegir(PROVINCIAS[d.provincia!]!.fondos, n >>> 4), bg = elegir(CAMPO[arte]!, n >>> 9);
  return lienzo(bg, div({ position: "absolute", left: 648, top: 26, transform: "rotate(4deg)" }, sello(d.provincia!, arte)), columna(bg, 570, texto(d, bg, 562)));
}

/* ───────── 1 · Dibujo del oficio ───────── */
export function escenaGrupo(d: DatosGrupo): Nodo {
  const n = semilla(d.clave), o = objeto(d.objeto), bg = elegir(o.fondos, n >>> 6);
  return lienzo(bg, o.piso ? div({ position: "absolute", left: 0, top: 588, width: 1200, height: 42, background: "rgba(0,0,0,0.13)" }) : null, div({ position: "absolute", left: 580, top: 0 }, dibujo(o, "")),
    columna(bg, 590, texto(d, bg, 540)));
}

/* ───────── 2 · Vacantes reales ───────── */
/** Empresa y lugar si caben junto al salario; si no, solo el lugar. */
const dondeEs = (v: VacanteReal) => { const x = [empresaCorta(v.empresa), v.lugar].filter(Boolean).join(" · "); return !v.salario || x.length * 23 * 0.575 <= 492 - anchoDe(v.salario) * 40 ? x : v.lugar; };
const ficha = (v: VacanteReal, bg: string) => div({ position: "relative", width: 560, height: 158 },
  div({ position: "absolute", left: 9, top: 11, width: 560, height: 158, borderRadius: 26, background: "rgba(0,0,0,0.16)" }),
  div({ position: "absolute", left: 0, top: 0, width: 560, height: 158, borderRadius: 26, background: BLANCO, padding: "16px 26px 18px", flexDirection: "column", justifyContent: "space-between" },
    div({ height: 78, alignItems: "center" }, bloque(tituloCorto(v.titulo), 508, 78, 62, NAVY, 0.88)),
    div({ justifyContent: "space-between", alignItems: "center", width: 508 },
      linea(dondeEs(v), v.salario ? 492 - anchoDe(v.salario) * 40 : 500, 25, "#4a5f7d"),
      v.salario ? div({ fontFamily: S, fontWeight: 900, fontSize: 40, lineHeight: 1, color: VERDE2, whiteSpace: "nowrap" }, v.salario) : null)));
export function reales(d: DatosGrupo): Nodo {
  const bg = elegir([AZUL, NAVY, CIELO, SOL], semilla(d.clave) >>> 5), l = (d.reales ?? []).slice(0, 3);
  return lienzo(bg, ...l.map((v, i) => div({ position: "absolute", left: [606, 590, 612][i], top: 38 + i * 188, transform: `rotate(${[2.2, -1.6, 1.8][i]}deg)` }, ficha(v, bg))), columna(bg, 520, texto(d, bg, 508)));
}

/* ───────── 3 · Número gigante ───────── */
export function gigante(d: DatosGrupo): Nodo {
  const [bg, tinta, banda, tb] = elegir([[SOL, NOCHE, NOCHE, SOL], [AZUL, BLANCO, SOL, NOCHE], [NAVY, SOL, AZUL, BLANCO], [HIELO, AZUL, NAVY, BLANCO], [CIELO, NOCHE, SOL, NOCHE]].filter(([f]) => objeto(d.objeto).fondos.includes(f!)), semilla(d.clave) >>> 5) as [string, string, string, string];
  const x = cifra(d.total), tam = Math.min(424, Math.floor(670 / (anchoDe(x) * 1.0))), o = objeto(d.objeto), k = 0.66;
  return lienzo(bg, div({ position: "absolute", left: 760, top: 412 - Math.round(630 * k) }, dibujo(o, "", k)),
    div({ position: "absolute", left: 48, top: 36 }, logo(30, tintaDe(bg), oscuro(bg) ? CIELO : NAVY)),
    div({ position: "absolute", left: 42, top: 96, height: 304, alignItems: "center", fontFamily: S, fontWeight: 900, fontSize: tam, lineHeight: 0.8, letterSpacing: -tam * 0.015, color: tinta, whiteSpace: "nowrap" }, x),
    div({ position: "absolute", left: 0, bottom: 0, width: 1200, height: 218, background: banda, color: tb, flexDirection: "column", justifyContent: "center", gap: 6, padding: "0 48px" },
      div({ justifyContent: "space-between", alignItems: "center" }, div({ fontSize: 36, fontWeight: 800 }, rotulo(d, true)), web(tb, 27)), bloque([d.nombre, d.donde].filter(Boolean).join(" "), 1100, 124, 138, tb)));
}

/* ───────── 4 · Cuatro colores ───────── */
export function cuatro(d: DatosGrupo): Nodo {
  // Solo los fondos en los que el dibujo se ve entero; el del texto, uno que no se repita.
  const n = semilla(d.clave), o = objeto(d.objeto), f = o.fondos, bg = [HIELO, SOL, NAVY, CIELO, AZUL].find((x) => !f.includes(x))!;
  const cuadro = (i: number) => div({ position: "absolute", left: 600 + (i % 2) * 300, top: Math.floor(i / 2) * 315, width: 300, height: 315, background: f[((i === 1 || i === 2 ? 1 : i === 3 ? (f.length > 2 ? 2 : 0) : 0) + n) % f.length]!, overflow: "hidden" }, div({ position: "absolute", left: -10, top: 0 }, dibujo(o, "", 0.5)));
  return lienzo(bg, cuadro(0), cuadro(1), cuadro(2), cuadro(3), columna(bg, 520, texto(d, bg, 510)));
}

/* ───────── Combinación: el oficio y el sello de la provincia ───────── */
function combo(d: DatosGrupo): Nodo {
  const n = semilla(d.clave), o = objeto(d.objeto), bg = elegir(o.fondos, n >>> 6), arte = PROVINCIAS[d.provincia!]!.fondos.find((f) => f !== bg) ?? CIELO, k = 0.44;
  return lienzo(bg, o.piso ? div({ position: "absolute", left: 0, top: 588, width: 1200, height: 42, background: "rgba(0,0,0,0.13)" }) : null, div({ position: "absolute", left: 566, top: 0 }, dibujo(o, "")),
    div({ position: "absolute", left: 952, top: 356, transform: "rotate(9deg)" }, sello(d.provincia!, arte, k)), columna(bg, 580, texto(d, bg, 530)));
}

export function nodoGrupo(d: DatosGrupo, diseno?: Diseno): Nodo {
  if (diseno === 2 && (d.reales?.length ?? 0) >= 3) return reales(d);
  if (diseno === 3 && conNumero(d)) return gigante(d);
  if (diseno === 4) return cuatro(d);
  if (!d.provincia || !PROVINCIAS[d.provincia]) return escenaGrupo(d);
  return d.clave === d.provincia ? provincia(d) : combo(d);
}
void GRIS; void SOL2;
