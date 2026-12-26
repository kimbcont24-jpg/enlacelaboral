import type { Nodo } from "./og";
import { ARTE, estadoArea } from "./og-areas";
import * as E from "./og-escenas";
import { deFicha, FICHAS, obj, renglones, type Ficha } from "./og-fijas";
import type { DatosGrupo, VacanteReal } from "./og-grupos";
import { sello } from "./og-grupos";
import { AZUL, AZUL2, BLANCO, CIELO, HIELO, NAVY, NOCHE, SOL } from "./og-objetos";
import { PROVINCIAS } from "./og-provincias";
import { ajustar, anchoDe, bloque, dibujo, div, F, lienzo, logo, oscuro, placa, S, semilla, tintaDe } from "./og-vacante";
import type { IdPagina } from "./variantes";

/**
 * Modelos para compartir de cada página (25 dic 2026). Kim: «quiero tener variedad y más cosas para compartir, esto es lo que trae gente».
 * El modelo va en el enlace: enlacelaboralrd.com/cv?c=wa3 sale con el tercero. Qué modelos hay y cómo se llaman: lib/variantes.ts.
 * Se dibujan en el servidor (/og/p/<página>-<n>.png) y en vertical para los estados (/og/estado/<página>-<n>.png).
 */
export type Vivo = { total: number; reales: VacanteReal[] };
type F2 = Ficha & { arte?: E.Escena; /** Tamaño del dibujo en vertical (1.36 si no se dice). */ alza?: number };
type Entera = { ancha: (v: Vivo) => Nodo | null; alta?: () => Nodo; ficha: F2 };

const X = (dib: string, arte: E.Escena | undefined, fondo: string, titulo: string, texto: string, boton: string, ruta: string, forma: Ficha["forma"] = "escena", otro?: string): F2 => ({ dibujo: dib, arte, fondo, otro, forma, titulo, texto, boton, ruta });

/** Las páginas que tenían la imagen básica: cada una con sus propias escenas. El orden es el número del modelo. */
const PROPIAS: Partial<Record<IdPagina, (F2 | Entera)[]>> = {
  portada: [
    { ...X("mapa", E.postales, AZUL, "Empleos|en todo|el país", "Busca vacantes en las 32 provincias.", "Busca la tuya", ""), alza: 1.2 },
    X("sobre", E.chat, CIELO, "¿Buscas|trabajo?", "Mira las vacantes abiertas en RD y pásalas a tu gente.", "Aplica gratis", ""),
    { ancha: () => E.losetas("¿Buscas trabajo?", "Vacantes de todos los oficios en RD"), alta: () => E.losetasAlta("¿Buscas trabajo?", "Vacantes de todos los oficios en RD"), ficha: X("casco", undefined, NAVY, "¿Buscas|trabajo?", "", "Aplica gratis", "") },
    X("camion", E.guagua, CIELO, "Súbete,|que hay|trabajo", "Vacantes en todo el país. Aplicar es gratis.", "Mira las vacantes", ""),
    X("tarjetas", E.clasificados, NAVY, "¿Todavía|buscas así?", "Las vacantes de RD están al día y en un solo lugar.", "Búscalas aquí", ""),
    X("curriculum", E.gafete, SOL, "Aquí falta|tu foto", "Busca tu próximo empleo en RD y aplica gratis.", "Mira las vacantes", ""),
    X("calendario", E.lunes, CIELO, "¿Y si|empiezas|el lunes?", "Hay vacantes abiertas en todo el país.", "Aplica gratis", ""),
    X("mapa", E.mapa, AZUL, "¿Dónde|quieres|trabajar?", "Elige tu provincia y tu oficio.", "Mira qué hay", ""),
    { ancha: (v) => (v.reales.length >= 4 ? E.salidas(v.reales, v.total) : null), ficha: X("maleta", undefined, NAVY, "Vacantes|abiertas", "Todo el empleo de RD en un solo lugar.", "Aplica gratis", "") },
    { ancha: (v) => (v.total >= 20 ? E.contador(v.total) : null), ficha: X("barras", undefined, AZUL, "Vacantes|en todo RD", "Nuevas todos los días.", "Aplica gratis", "") },
  ],
  vacantes: [
    X("tarjetas", E.mural, AZUL, "Vacantes|para todos|los oficios", "Nuevas todos los días, en todo el país.", "Míralas", "vacantes"),
    X("silla", E.sillaLibre, SOL, "Esta silla|está libre", "Mira las vacantes abiertas en RD y aplica.", "Aplica gratis", "vacantes"),
    { ancha: (v) => (v.reales.length >= 4 ? E.salidas(v.reales, v.total) : null), ficha: X("maleta", undefined, NAVY, "Vacantes|abiertas", "Todo el empleo de RD en un solo lugar.", "Aplica gratis", "vacantes") },
    { ancha: (v) => (v.total >= 20 ? E.contador(v.total) : null), ficha: X("barras", undefined, AZUL, "Vacantes|en todo RD", "Nuevas todos los días.", "Aplica gratis", "vacantes") },
    { ancha: () => E.losetas("Vacantes en RD", "¿Cuál es tu oficio?"), alta: () => E.losetasAlta("Vacantes en RD", "¿Cuál es tu oficio?"), ficha: X("casco", undefined, NAVY, "Vacantes|en RD", "", "Aplica gratis", "vacantes") },
  ],
  cv: [
    X("curriculum", E.hoja, AZUL, "Crea tu CV|gratis", "Lo llenas en minutos y lo descargas en PDF.", "Hazlo ahora", "cv"),
    X("curriculum", E.antesDespues, SOL, "Bota ese|CV viejo", "Haz uno nuevo, gratis y listo para enviar.", "Hazlo ahora", "cv"),
    X("curriculum", undefined, NAVY, "¿Tu CV está|listo para|hoy?", "Créalo gratis y descárgalo en PDF.", "Empieza", "cv", "mitad", SOL),
  ],
  empresas: [
    X("cartelpegado", E.solicita, AZUL, "¿Necesitas|personal?", "Publica tu vacante gratis en 2 minutos.", "Publícala", "empresas"),
    X("sobre", E.bandeja, SOL, "Candidatos|en tu correo", "Publica tu vacante gratis y recibe las aplicaciones.", "Publica gratis", "empresas"),
    X("silla", E.sillaLibre, CIELO, "¿Te falta|alguien en|el equipo?", "Publica tu vacante gratis en Enlace Laboral.", "Publica gratis", "empresas"),
    X("equipo", undefined, AZUL, "Arma tu|equipo", "Publicar tus vacantes es gratis.", "Publica gratis", "empresas", "mitad", SOL),
  ],
  entrevista: [
    X("entrevista", E.hablame, AZUL, "¿Qué vas|a contestar?", "Practica tu entrevista gratis, con preguntas frecuentes.", "Practica ahora", "entrevista"),
    X("entrevista", E.puerta, CIELO, "¿Listo para|entrar?", "Practica tu entrevista antes de que te llamen.", "Practica gratis", "entrevista"),
    X("entrevista", undefined, NAVY, "Practica tu|entrevista", "Preguntas frecuentes y cómo hablar de salario.", "Empieza gratis", "entrevista", "mitad", CIELO),
  ],
  "regalia-pascual": [
    X("monedas", E.regalo, CIELO, "¿Te pagaron|bien la|regalía?", "Calcula cuánto te toca, en segundos.", "Calcúlala gratis", "herramientas/regalia-pascual"),
    X("calculadora", undefined, SOL, "Saca la|cuenta de|tu regalía", "Tu doble sueldo, según lo que trabajaste.", "Calcúlala gratis", "herramientas/regalia-pascual"),
  ],
  // Estas ya tenían una imagen propia buena: se les suman otras.
  "gestion-humana": [X("equipo", undefined, SOL, "Para la gente|de Gestión|Humana", "Vacantes y recursos para quienes trabajan con personas.", "Entra", "gestion-humana")],
  insignias: [X("medalla", undefined, NAVY, "Demuestra|lo que sabes", "Pruebas gratis. Gana una insignia para tu CV.", "Haz una prueba", "insignias")],
  blog: [X("cafe", undefined, CIELO, "Léelo con|un café", "Entre líneas, el blog sobre el trabajo en RD.", "Lee gratis", "blog")],
  duelo: [X("trofeo", undefined, AZUL, "¿Aquí|o allá?", "Elige entre dos empresas y arma tu top 3.", "Juega", "duelo")],
};
/** De la ficha de siempre sale otro fondo, para que el modelo «Dibujo» de las demás páginas no sea idéntico al actual. */
const OTRO: Record<string, string> = { [AZUL]: SOL, [SOL]: AZUL, [NAVY]: CIELO, [CIELO]: NAVY, [HIELO]: AZUL };
const girada = (f: Ficha): Ficha => { const o = obj(f.dibujo), nuevo = o.fondos.find((x) => x !== f.fondo && x !== f.otro && [AZUL, SOL, NAVY, CIELO, HIELO].includes(x)) ?? o.fondos.find((x) => x !== f.fondo && x in OTRO) ?? OTRO[f.fondo]!; return { ...f, fondo: nuevo, otro: undefined, forma: f.forma === "zurda" ? "escena" : "zurda" }; };

const propias = (id: IdPagina): (F2 | Entera)[] => PROPIAS[id] ?? [girada((FICHAS as Record<string, Ficha>)[id]!)];
const fichaDe = (x: F2 | Entera): F2 => ("ancha" in x ? x.ficha : x);
/** La ficha que presta el texto al cartel y a los colores: la primera de la página. */
const base = (id: IdPagina): F2 => ((FICHAS as Record<string, Ficha>)[id] as F2 | undefined) ?? (id === "portada" ? { ...fichaDe(PROPIAS.portada![1]!), dibujo: "casco" } : fichaDe(PROPIAS[id]![0]!));

/* ───────── Dos modelos que tienen todas ───────── */
const GAMA: [string, string, string, string][] = [[SOL, NOCHE, NOCHE, SOL], [AZUL, BLANCO, SOL, NOCHE], [NAVY, SOL, AZUL, BLANCO], [CIELO, NOCHE, NAVY, BLANCO]];
const gama = (id: string) => GAMA[semilla(id) % GAMA.length]!;
const sinSaltos = (x: string) => x.replace(/\|/g, " ");
function cartel(id: string, f: Ficha): Nodo {
  const [bg, tinta, banda, tb] = gama(id);
  // Si el texto deja libre la derecha, ahí va el dibujo.
  const tx = sinSaltos(f.titulo).toUpperCase(), { tam, ls } = ajustar(tx, 1104, 384, 330, 0.9), sobra = 1108 - Math.max(...ls.map((l) => anchoDe(l) * tam * 0.99)), o = obj(f.dibujo), k = Math.min(0.72, (sobra - 10) / 600);
  return lienzo(bg, k > 0.4 && f.dibujo !== "entrevista" ? div({ position: "absolute", left: 1190 - Math.round(640 * k), top: 500 - Math.round(622 * k) }, dibujo(o, "", k)) : null, div({ position: "absolute", left: 48, top: 34, right: 48, justifyContent: "space-between", alignItems: "center" }, logo(30, tintaDe(bg), oscuro(bg) ? CIELO : NAVY), div({ fontSize: 28, fontWeight: 800, color: tintaDe(bg) }, "enlacelaboralrd.com")),
    div({ position: "absolute", left: 46, top: 100, width: 1108, height: 384, alignItems: "center" }, bloque(tx, 1104, 384, 330, tinta, 0.9)),
    div({ position: "absolute", left: 0, bottom: 0, width: 1200, height: 130, background: banda, color: tb, alignItems: "center", justifyContent: "space-between", padding: "0 48px", gap: 30 }, div({ fontSize: 30, fontWeight: 800, lineHeight: 1.2, maxWidth: 760 }, f.texto), placa(f.boton, 60, tb, banda)));
}
const VARIOS = ["sarten", "casco", "laptop", "estetoscopio"];
function colores(f: Ficha, varios = false): Nodo {
  const o = obj(f.dibujo), t = [...new Set([...o.fondos, SOL, CIELO, AZUL])].filter((x) => o.fondos.includes(x)), bg = [NAVY, SOL, HIELO, AZUL, CIELO].find((x) => !o.fondos.includes(x))!;
  const q = (i: number) => varios ? div({ position: "absolute", left: 600 + (i % 2) * 300, top: Math.floor(i / 2) * 315, width: 300, height: 315, background: [CIELO, SOL, SOL, CIELO][i]!, overflow: "hidden" }, div({ position: "absolute", left: -10, top: 0 }, dibujo(obj(VARIOS[i]!), "", 0.5))) : div({ position: "absolute", left: 600 + (i % 2) * 300, top: Math.floor(i / 2) * 315, width: 300, height: 315, background: t[(i === 1 || i === 2 ? 1 : 0) % t.length]!, overflow: "hidden" }, div({ position: "absolute", left: -10, top: 0 }, dibujo(o, "", 0.5)));
  const tinta = tintaDe(bg);
  return lienzo(bg, q(0), q(1), q(2), q(3), div({ position: "absolute", left: 52, top: 42, bottom: 48, width: 520, flexDirection: "column", justifyContent: "space-between" }, logo(30, tinta, oscuro(bg) ? CIELO : bg === HIELO ? AZUL : NAVY),
    div({ flexDirection: "column", gap: 20 }, renglones(f.titulo, 505, 296, tinta), div({ fontSize: 29, fontWeight: 600, lineHeight: 1.24, color: tinta, maxWidth: 490 }, f.texto)),
    div({ alignItems: "center", gap: 18 }, placa(f.boton, 44, oscuro(bg) ? SOL : NOCHE, oscuro(bg) ? NOCHE : BLANCO), div({ fontSize: 24, fontWeight: 800, color: tinta, whiteSpace: "nowrap" }, "enlacelaboralrd.com"))));
}

/* ───────── Vertical, para estados e historias (1080×1920) ─────────
   WhatsApp e Instagram tapan arriba (nombre) y abajo (respuesta): el texto se queda entre 150 y 1,730. */
const alto = (bg: string, ...x: unknown[]) => div({ width: 1080, height: 1920, position: "relative", overflow: "hidden", background: bg, fontFamily: F }, ...x);
const pieAlto = (boton: string, ruta: string, bg: string) => {
  const url = `enlacelaboralrd.com${ruta ? `/${ruta}` : ""}`, os = bg === NAVY || bg === AZUL;
  return div({ position: "absolute", left: 0, bottom: 0, width: 1080, height: 420, background: os ? SOL : NAVY, color: os ? NOCHE : BLANCO, flexDirection: "column", alignItems: "center", paddingTop: 48, gap: 26 }, placa(boton, 88, os ? NOCHE : SOL, os ? SOL : NOCHE), div({ fontSize: Math.min(50, Math.floor(980 / (url.length * 0.56))), fontWeight: 800, whiteSpace: "nowrap" }, url));
};
function vertical(f: F2): Nodo {
  const bg = f.forma !== "mitad" ? f.fondo : [AZUL, SOL, NAVY, CIELO, HIELO].includes(f.otro!) ? f.otro! : SOL, t = tintaDe(bg), arte = f.arte ?? E.deDibujo(f.dibujo), k = f.alza ?? 1.36, n = f.titulo.split("|").length;
  return alto(bg, div({ position: "absolute", left: Math.round((1080 - 640 * k) / 2), top: 1500 - Math.round(630 * k) }, arte(k)),
    pieAlto(f.boton, f.ruta, bg),
    div({ position: "absolute", left: 0, top: 144, width: 1080, justifyContent: "center" }, logo(40, t, oscuro(bg) ? CIELO : bg === HIELO ? AZUL : NAVY)),
    div({ position: "absolute", left: 0, top: 216, width: 1080, height: 410, flexDirection: "column", alignItems: "center", justifyContent: "center" }, centrado(f.titulo, 980, n > 2 ? 390 : 360, t)));
}
const centrado = (x: string, ancho: number, h: number, color: string) => { const nodo = renglones(x, ancho, h, color, 230) as Nodo & { props: { style: Record<string, unknown> } }; nodo.props.style["alignItems"] = "center"; return nodo; };

/** Un grupo o una provincia en vertical: el dibujo o el sello, con la cantidad real. */
export function estadoGrupo(d: DatosGrupo): Nodo {
  if (ARTE[d.clave] && !d.donde && !d.provincia) return estadoArea(d);
  const prov = d.provincia && PROVINCIAS[d.provincia] ? d.provincia : "", n = semilla(d.clave), o = obj(prov && d.clave === prov ? prov : d.objeto);
  const soloProv = !!prov && d.clave === prov, arte = prov ? PROVINCIAS[prov]!.fondos[0]! : "", bg = soloProv ? (arte === AZUL ? SOL : n % 2 ? AZUL : NAVY) : o.fondos[n % o.fondos.length]!, t = tintaDe(bg), num = d.total >= 3;
  const nombre = [d.nombre, d.donde].filter(Boolean).join(" ");
  return alto(bg, soloProv ? div({ position: "absolute", left: 182, top: 690, transform: "rotate(3deg)" }, sello(prov, arte, 1.38)) : div({ position: "absolute", left: 105, top: 1500 - 857 }, dibujo(o, "", 1.36)),
    !soloProv && prov ? div({ position: "absolute", left: 770, top: 1130, transform: "rotate(8deg)" }, sello(prov, arte, 0.54)) : null,
    pieAlto("Aplica gratis", d.clave.length <= 24 && /^[a-z0-9-]+$/.test(d.clave) ? `empleos/${d.clave}` : "", bg),
    div({ position: "absolute", left: 0, top: 140, width: 1080, justifyContent: "center" }, logo(38, t, oscuro(bg) ? CIELO : NAVY)),
    div({ position: "absolute", left: 0, top: 212, width: 1080, height: 450, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: num ? 6 : 14 },
      num ? div({ fontFamily: S, fontWeight: 900, fontSize: 218, lineHeight: 0.84, color: oscuro(bg) ? SOL : AZUL2 }, d.total.toLocaleString("en-US")) : null,
      div({ fontSize: 48, fontWeight: 800, color: t }, `${num ? "vacantes" : "Vacantes"} ${d.antes}`.trim()), bloque(nombre, 990, num ? 170 : 300, num ? 150 : 210, t, 0.9)));
}

/** La imagen horizontal del modelo `n` (desde 2; el 1 es la de siempre, en public/og/paginas). Null si no existe o si faltan los datos del día. */
export function nodoVariante(id: IdPagina, n: number, v: Vivo): Nodo | null {
  const l = propias(id), x = l[n - 2];
  if (x) return "ancha" in x ? x.ancha(v) ?? deFicha(x.ficha) : deFicha(x, x.arte);
  return n === l.length + 2 ? cartel(id, base(id)) : n === l.length + 3 ? colores(base(id), id === "portada" || id === "vacantes") : null;
}
/** El vertical del mismo modelo. El 1 es el de la ficha de siempre (las páginas con escenas propias no lo tienen: saldría repetido). */
export function nodoEstado(id: IdPagina, n: number): Nodo | null {
  const l = propias(id), x = n === 1 ? (PROPIAS[id] ? undefined : base(id)) : l[n - 2];
  if (!x) return null;
  return "ancha" in x ? (x.alta ? x.alta() : null) : vertical(x);
}
export const cuentaPropias = (id: IdPagina) => propias(id).map((x) => ("ancha" in x ? (x.alta ? "ambas" : "ancha") : "ambas"));
