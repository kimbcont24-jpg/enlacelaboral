/**
 * Lectura de una página de PDF en el orden en que la leería una persona (22 dic 2026).
 * Antes, si las dos columnas del CV estaban a menos de 40 puntos, se leía el renglón completo
 * y «Educación» terminaba mezclada dentro del perfil. Ahora se busca dónde arranca la segunda columna.
 */
export type Trozo = { x: number; fin: number; y: number; t: string };

/** Espacio que ya no es de una palabra a otra, sino de una columna a otra (en puntos). */
const HUECO = 12;
const FECHA = /(19|20)\d{2}|actual|presente/i;

/** Junta los trozos de cada renglón, separando donde hay un hueco grande. */
function renglones(trozos: Trozo[]) {
  const filas = new Map<number, Trozo[]>();
  for (const p of trozos) {
    const y = Math.round(p.y / 3) * 3;
    if (!filas.has(y)) filas.set(y, []);
    filas.get(y)!.push(p);
  }
  return [...filas.entries()].sort((a, b) => b[0] - a[0]).map(([, ps]) => {
    ps.sort((a, b) => a.x - b.x);
    const segs: Trozo[] = [];
    for (const p of ps) {
      // Los espacios sueltos a veces miden todo el hueco entre columnas: no cuentan como texto.
      if (!p.t.trim()) { const u = segs[segs.length - 1]; if (u && p.fin - p.x < HUECO && !u.t.endsWith(" ")) u.t += " "; continue; }
      const u = segs[segs.length - 1];
      if (u && p.x - u.fin < HUECO) { u.t += p.x - u.fin > 1.5 && !u.t.endsWith(" ") ? ` ${p.t}` : p.t; u.fin = Math.max(u.fin, p.fin); }
      else segs.push({ ...p });
    }
    return segs.map((s) => ({ ...s, t: s.t.replace(/\s+/g, " ").trim() })).filter((s) => s.t);
  }).filter((f) => f.length);
}

type Filas = ReturnType<typeof renglones>;

/** Dónde empieza la segunda columna, y entre qué renglones existe. */
function buscarColumna(filas: Filas, ancho: number): { x: number; desde: number; hasta: number } | null {
  const todos = filas.flatMap((f) => f);
  let mejor: { x: number; desde: number; hasta: number; n: number } | null = null;
  for (const x of new Set(todos.filter((s) => s.x > ancho * 0.2 && s.x < ancho * 0.75).map((s) => Math.floor(s.x)))) {
    const arranca = (s: Trozo) => s.x >= x - 1 && s.x <= x + 4;
    const con = filas.map((f, i) => (f.some(arranca) ? i : -1)).filter((i) => i >= 0);
    if (con.length < 5) continue;
    const desde = con[0]!, hasta = con[con.length - 1]!;
    const tramo = filas.slice(desde, hasta + 1);
    const cruzan = tramo.filter((f) => f.some((s) => s.x < x - 6 && s.fin > x - 3)).length;
    if (cruzan > Math.max(1, tramo.length * 0.08)) continue;
    const izq = tramo.flatMap((f) => f.filter((s) => s.fin <= x - 3)), der = tramo.flatMap((f) => f.filter((s) => s.x >= x - 6));
    if (izq.length < 5) continue;
    // Una fila de fechas alineadas no es una columna: es la fecha de cada trabajo.
    const fechas = (l: Trozo[]) => l.filter((s) => s.t.length < 32 && FECHA.test(s.t)).length / l.length;
    if (fechas(izq) > 0.4 || fechas(der) > 0.4) continue;
    if (!mejor || con.length > mejor.n || (con.length === mejor.n && x < mejor.x)) mejor = { x, desde, hasta, n: con.length };
  }
  return mejor;
}

/** Devuelve los renglones de la página ya ordenados. `esTitulo` reconoce «Experiencia», «Educación»… */
export function leerPagina(trozos: Trozo[], ancho: number, esTitulo: (t: string) => boolean, primera: boolean): string[] {
  const filas = renglones(trozos);
  const c = buscarColumna(filas, ancho);
  if (!c) return filas.map((f) => f.map((s) => s.t).join(" "));
  const cruza = (f: Trozo[]) => f.some((s) => s.x < c.x - 6 && s.fin > c.x - 3);
  // Las columnas pueden empezar antes o terminar después que la segunda: se extienden mientras nada las cruce.
  let a = c.desde, b = c.hasta;
  while (a > 0 && !cruza(filas[a - 1]!)) a--;
  while (b < filas.length - 1 && !cruza(filas[b + 1]!)) b++;
  // El nombre y el contacto van antes del primer título.
  if (primera) { const t = filas.findIndex((f, i) => i >= a && f.some((s) => esTitulo(s.t))); if (t > a && t <= b) a = t; }
  // Títulos a la izquierda y contenido a la derecha: se lee por renglón, con cada título delante de lo suyo.
  const grupos: { fila: number; y: number; t: string }[] = [];
  for (let i = a; i <= b; i++) for (const s of filas[i]!.filter((z) => z.x < c.x - 6)) {
    const u = grupos[grupos.length - 1];
    if (u && u.y - s.y < 18) { u.t += ` ${s.t}`; u.y = s.y; } else grupos.push({ fila: i, y: s.y, t: s.t });
  }
  const titulos = grupos.filter((g) => esTitulo(g.t)).length;
  if (titulos >= 3 && titulos >= grupos.length * 0.6) {
    return filas.flatMap((f, i) => i < a || i > b ? [f.map((s) => s.t).join(" ")] : [...grupos.filter((g) => g.fila === i).map((g) => g.t), f.filter((s) => s.x >= c.x - 6).map((s) => s.t).join(" ")].filter(Boolean));
  }
  const izq: string[] = [], der: string[] = [];
  for (const f of filas.slice(a, b + 1)) {
    const i = f.filter((s) => s.x < c.x - 6).map((s) => s.t).join(" "), d = f.filter((s) => s.x >= c.x - 6).map((s) => s.t).join(" ");
    if (i) izq.push(i);
    if (d) der.push(d);
  }
  const antes = filas.slice(0, a).flatMap((f) => (cruza(f) ? [f.map((s) => s.t).join(" ")] : [f.filter((s) => s.x >= c.x - 6), f.filter((s) => s.x < c.x - 6)].map((l) => l.map((s) => s.t).join(" ")).filter(Boolean)));
  const largo = (l: string[]) => l.join("").length;
  // Primero la columna con más texto: es la principal.
  return [...antes, ...(largo(der) > largo(izq) ? [...der, ...izq] : [...izq, ...der]), ...filas.slice(b + 1).map((f) => f.map((s) => s.t).join(" "))];
}
