/**
 * Mide una grabación dentro del equipo de la persona. No reconoce palabras: solo oye fuerza, silencios, rapidez y tono.
 * Es una medida aproximada. Por eso el aula nunca la llama nota y siempre pide que la persona se oiga.
 */
export const HZ = 16000;
const VENT = 400, PASO = 160; // 25 ms cada 10 ms
const entre = (a, x, b) => Math.max(a, Math.min(b, x));
const pct = (v, p) => { if (!v.length) return 0; const s = [...v].sort((a, b) => a - b), i = (s.length - 1) * p, k = Math.floor(i); return s[k] + ((s[k + 1] ?? s[k]) - s[k]) * (i - k); };
const media = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);

/** Deja pasar solo lo que está por encima de «f» (alto) o por debajo. Sirve para quitar el zumbido del abanico o del aire. */
function filtro(y, f, alto) {
  const w = (2 * Math.PI * f) / HZ, c = Math.cos(w), al = Math.sin(w) / 1.4142, a0 = 1 + al, b0 = (alto ? 1 + c : 1 - c) / 2 / a0, b1 = (alto ? -(1 + c) : 1 - c) / a0, a1 = (-2 * c) / a0, a2 = (1 - al) / a0;
  const o = new Float32Array(y.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < y.length; i++) { const x = y[i], v = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = v; o[i] = v; }
  return o;
}
const fuerza = (y, n) => { const o = new Float32Array(n); for (let k = 0; k < n; k++) { let s = 0; for (let i = k * PASO, z = i + VENT; i < z; i++) s += y[i] * y[i]; o[k] = Math.sqrt(s / VENT); } return o; };
const suaviza = (v, r) => Array.from(v, (_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - r); j <= Math.min(v.length - 1, i + r); j++) { s += v[j]; c++; } return s / c; });
const tramos = (v) => { const t = []; let i = 0; while (i < v.length) { if (!v[i]) { i++; continue; } let j = i; while (j < v.length && v[j]) j++; t.push([i, j]); i = j; } return t; };

/** Tono de un pedacito de voz por autocorrelación, a 8 kHz. Devuelve 0 si no hay tono claro. */
function tono(y, i0) {
  const N = 320, min = 20, max = 115; if (i0 + 2 * (N + max) >= y.length) return 0;
  const s = new Float32Array(N + max); for (let i = 0; i < s.length; i++) s[i] = (y[i0 + 2 * i] + y[i0 + 2 * i + 1]) / 2;
  let e0 = 0; for (let i = 0; i < N; i++) e0 += s[i] * s[i]; if (e0 < 1e-7) return 0;
  const r = new Float32Array(max + 1); let mejor = 0, el = 0; for (let i = min; i < min + N; i++) el += s[i] * s[i];
  for (let l = min; l <= max; l++) { let c = 0; for (let i = 0; i < N; i++) c += s[i] * s[i + l]; r[l] = c / Math.sqrt(e0 * el + 1e-12); if (r[l] > mejor) mejor = r[l]; el += s[l + N] !== undefined ? s[l + N] * s[l + N] - s[l] * s[l] : 0; }
  if (mejor < 0.55) return 0;
  // El primer pico casi tan bueno como el mejor evita saltar una octava hacia abajo.
  for (let l = min + 1; l < max; l++) if (r[l] >= mejor * 0.88 && r[l] >= r[l - 1] && r[l] >= r[l + 1]) { const d = (r[l - 1] - r[l + 1]) / (2 * (r[l - 1] - 2 * r[l] + r[l + 1]) || 1); return 8000 / (l + entre(-0.5, d, 0.5)); }
  return 0;
}

export function medir(crudo) {
  const dur = crudo.length / HZ; if (dur < 3) return { mal: "corta", dur };
  const y = filtro(crudo, 90, true), n = Math.floor((y.length - VENT) / PASO), rms = fuerza(y, n), db = Array.from(rms, (x) => 20 * Math.log10(x + 1e-6));
  const fondo = pct(db, 0.08), pico = pct(db, 0.95);
  if (pico < -52) return { mal: "baja", dur };
  if (pico - fondo < 9) return { mal: "ruido", dur };
  const corte = Math.max(fondo + 0.35 * (pico - fondo), pico - 35), v = db.map((d) => d > corte);
  // Junta lo que separa una sílaba de otra y bota los golpes sueltos.
  tramos(v.map((x) => !x)).forEach(([a, b]) => { if (b - a < 15 && a > 0 && b < n) v.fill(true, a, b); });
  tramos(v).forEach(([a, b]) => { if (b - a < 8) v.fill(false, a, b); });
  const voz = tramos(v); if (!voz.length) return { mal: "baja", dur };
  const ini = voz[0][0], fin = voz[voz.length - 1][1], largo = (fin - ini) / 100, habla = voz.reduce((s, [a, b]) => s + b - a, 0) / 100;
  if (habla < 2.5) return { mal: "corta", dur };

  // Frases: lo que va entre un silencio de 0.35 s y otro.
  const frases = [], pausas = [];
  voz.forEach(([a, b], i) => { const u = frases[frases.length - 1]; if (i && a - u[1] < 35) u[1] = b; else { if (i) pausas.push((a - u[1]) / 100); frases.push([a, b]); } });

  // Sílabas: subidas y bajadas de la fuerza donde viven las vocales. Con voces de prueba en español cuenta el 91 % de las reales.
  const vocal = suaviza(Array.from(fuerza(filtro(filtro(crudo, 300, true), 3000, false), n), (x) => 20 * Math.log10(x + 1e-6)), 1);
  let silabas = 0, sube = true, tope = -199, donde = 0, hoyo = 199, ult = -99;
  for (let i = 0; i < n; i++) { const d = vocal[i]; if (sube) { if (d > tope) { tope = d; donde = i; } else if (d < tope - 2.2) { if (v[donde] && donde - ult >= 6) { silabas++; ult = donde; } sube = false; hoyo = d; } } else if (d < hoyo) hoyo = d; else if (d > hoyo + 2.2) { sube = true; tope = d; donde = i; } }

  // Tono: qué tanto sube y baja.
  const f = []; frases.forEach(([a, b]) => { for (let k = a; k < b; k += 2) { const p = v[k] ? tono(y, k * PASO) : 0; if (p) f.push([k, 12 * Math.log2(p / 100)]); } });
  const med = pct(f.map((x) => x[1]), 0.5), limpio = f.map((x) => x[1]).filter((x) => Math.abs(x - med) < 11);
  const melodia = limpio.length > 25 ? pct(limpio, 0.92) - pct(limpio, 0.08) : null;

  // Final de frase: cuánto pierde de fuerza el último pedazo hablado frente al resto de la frase.
  const suave = suaviza(db, 2), colas = frases.filter(([a, b]) => b - a > 90).map(([a, b]) => { const cima = (p, q) => pct(suave.slice(p, q), 0.8); return cima(b - 40, b) - cima(a, b - 40); });

  // La forma de la voz en 48 barras, sin los silencios del principio y del final.
  const cima = pct(rms.slice(ini, fin), 0.97) || 1e-6, onda = Array.from({ length: 48 }, (_, i) => { const a = ini + Math.floor(((fin - ini) * i) / 48), b = Math.max(a + 1, ini + Math.floor(((fin - ini) * (i + 1)) / 48)); return +entre(0.07, (pct(Array.from(rms.slice(a, b)), 0.75) / cima) ** 0.62, 1).toFixed(3); });

  return { dur: +dur.toFixed(1), largo: +largo.toFixed(1), habla: +habla.toFixed(1), pausas: pausas.length, callado: +(pausas.reduce((a, b) => a + b, 0) / largo).toFixed(3), hueco: +Math.max(0, ...pausas).toFixed(1), ritmo: +(silabas / 0.91 / habla).toFixed(2), melodia: melodia === null ? null : +melodia.toFixed(1), cola: colas.length ? +media(colas).toFixed(1) : null, onda };
}

/**
 * Lleva cada medida a su control: x es dónde queda la perilla (0 a 1), y zona es donde suele oírse bien.
 * Los topes salieron de probar voces en español y se dejaron anchos a propósito, para no corregir el acento de nadie.
 */
export const ZONAS = { volumen: [0.5, 1], ritmo: [0.25, 0.77], pausa: [0.22, 0.78], melodia: [0.34, 1], muletillas: [0.55, 1] };
export function controles(m, muletillas) {
  const x = {
    volumen: m.cola === null ? null : entre(0.03, 1 - (-m.cola - 2) / 16, 0.97),
    ritmo: entre(0.03, (m.ritmo - 2) / 7, 0.97),
    pausa: entre(0.03, m.callado / 0.44, 0.97),
    melodia: m.melodia === null ? null : entre(0.03, m.melodia / 12, 0.97),
    muletillas: typeof muletillas === "number" ? entre(0.03, 1 - muletillas / (Math.max(40, m.largo) / 60) / 12, 0.97) : null,
  };
  return Object.fromEntries(Object.entries(x).map(([k, p]) => [k, p === null ? null : { x: +p.toFixed(3), bien: p >= ZONAS[k][0] && p <= ZONAS[k][1], falta: p < ZONAS[k][0] ? ZONAS[k][0] - p : p > ZONAS[k][1] ? p - ZONAS[k][1] : 0, alto: p > ZONAS[k][1] }]));
}
