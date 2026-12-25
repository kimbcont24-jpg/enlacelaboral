/**
 * Aula «Háblame de ti» · lo que usan todas las partes: guardado, fechas, onda, sonido y archivos.
 * Todo lo que la persona escribe o graba vive en su equipo. Enlace Laboral no lo recibe.
 */
import { CIERRE, HISTORIAS, HUELLA_CODIGO, HUELLA_PALABRA, PISTAS } from "./datos.js";

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const nodo = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
export const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const entre = (a, x, b) => Math.max(a, Math.min(b, x));
/** Dentro de Claude (vista previa) no hay impresora ni descargas directas; en el sitio sí. */
export const EN_VISTA = typeof window.claude?.use === "function";
export const EN_ENLACE = /(^|\.)enlacelaboralrd\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);

/* ---------- Lo guardado ---------- */
const K = "enlace-aula";
const vacio = () => ({ v: 1, nombre: "", entro: 0, txt: {}, lista: {}, hecho: {}, plan: [], pal: {}, enc: {}, voz: {}, son: true });
function leer() {
  try { const x = JSON.parse(localStorage.getItem(K) ?? "null"); return x && typeof x === "object" && x.v === 1 ? { ...vacio(), ...x } : vacio(); } catch { return vacio(); }
}
export let E = leer();
let reloj = 0, sinGuardar = false;
const escribe = () => { reloj = 0; try { localStorage.setItem(K, JSON.stringify(E)); sinGuardar = false; } catch { sinGuardar = true; } };
export const guardar = () => { clearTimeout(reloj); reloj = setTimeout(escribe, 220); };
export const guardaYa = () => { if (reloj) { clearTimeout(reloj); escribe(); } };
export const noGuarda = () => sinGuardar;
addEventListener("pagehide", guardaYa);
document.addEventListener("visibilitychange", () => { if (document.hidden) guardaYa(); });
/** Si el aula está abierta en dos pestañas, la que no se está usando toma lo último guardado. */
addEventListener("storage", (e) => { if (e.key === K && document.hidden) { E = leer(); dispatchEvent(new Event("aula:otra")); } });
export const txt = (k) => (E.txt[k] ?? "").trim();
export async function borrarTodo() { clearTimeout(reloj); reloj = 0; E = vacio(); try { localStorage.removeItem(K); } catch { /* sin almacenamiento */ } await audio.vacia(); }

/* ---------- Las grabaciones, en la base del navegador ---------- */
const enMemoria = new Map();
const base = () => new Promise((ok, no) => { const r = indexedDB.open("enlace-aula", 1); r.onupgradeneeded = () => r.result.createObjectStore("audio"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const conBase = async (modo, f) => { const b = await base(); try { return await new Promise((ok, no) => { const t = b.transaction("audio", modo), p = f(t.objectStore("audio")); t.oncomplete = () => ok(p?.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); } finally { b.close(); } };
export const audio = {
  async guarda(k, blob) { enMemoria.set(k, blob); try { const datos = await blob.arrayBuffer(); await conBase("readwrite", (s) => s.put({ tipo: blob.type, datos }, k)); } catch { /* queda mientras la página esté abierta */ } },
  async lee(k) { if (enMemoria.has(k)) return enMemoria.get(k); try { const x = await conBase("readonly", (s) => s.get(k)); if (!x) return null; const b = new Blob([x.datos], { type: x.tipo }); enMemoria.set(k, b); return b; } catch { return null; } },
  async quita(k) { enMemoria.delete(k); try { await conBase("readwrite", (s) => s.delete(k)); } catch { /* nada que quitar */ } },
  async vacia() { enMemoria.clear(); try { await conBase("readwrite", (s) => s.clear()); } catch { /* nada que quitar */ } },
};

/* ---------- Fechas, siempre con la hora de República Dominicana ---------- */
let simulada = null;
export const simular = (ts) => { simulada = ts; };
let desfase = 0;
export const ahora = () => simulada ?? Date.now() + desfase;
/** Se guía por la hora del sitio: hay equipos con el reloj atrasado varios minutos y el guion en vivo va por minutos. */
export async function ponEnHora() {
  try { const t = Date.now(), r = await fetch(new URL("./index.html", import.meta.url), { method: "HEAD", cache: "no-store" }), x = Date.parse(r.headers.get("date") ?? "") + 500 - (t + Date.now()) / 2; if (Number.isFinite(x) && Math.abs(x) > 5000) desfase = x; } catch { /* sin conexión, queda la hora del equipo */ }
  return desfase;
}
export const rd = (dia, hora = "00:00") => Date.parse(`${dia}T${hora}:00-04:00`);
const fmt = (o) => new Intl.DateTimeFormat("es-DO", { timeZone: "America/Santo_Domingo", ...o });
const LARGA = fmt({ weekday: "long", day: "numeric", month: "long" }), CORTA = fmt({ day: "numeric", month: "long" }), DIA = fmt({ day: "numeric" }), MES = fmt({ month: "long" }), SEM = fmt({ weekday: "long" }), ISO = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santo_Domingo", year: "numeric", month: "2-digit", day: "2-digit" });
const medio = (d) => rd(d, "12:00");
export const fecha = { larga: (d) => LARGA.format(medio(d)).replace(",", ""), corta: (d) => CORTA.format(medio(d)), dia: (d) => DIA.format(medio(d)), mes: (d) => MES.format(medio(d)), sem: (d) => SEM.format(medio(d)), hoy: () => ISO.format(ahora()) };
export const hora = (h) => { const [a, b] = h.split(":").map(Number); return a === 12 ? `12:${String(b).padStart(2, "0")}\u00a0m.` : `${a % 12 || 12}:${String(b).padStart(2, "0")}\u00a0${a < 12 ? "a.\u00a0m." : "p.\u00a0m."}`; };
export const dias = (d) => Math.round((medio(d) - medio(fecha.hoy())) / 864e5);
export const faltan = (d) => { const n = dias(d); return n < 0 ? "Ya pasó" : n === 0 ? "Es hoy" : n === 1 ? "Es mañana" : `Faltan ${n} días`; };
export const enVivo = (v) => ahora() >= rd(v.dia, v.ini) - 15 * 6e4 && ahora() <= rd(v.dia, v.fin) + 10 * 6e4;
export const cerrada = () => ahora() > rd(CIERRE, "23:59");

/* ---------- Permisos ---------- */
const HEX = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const plano = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const huella = async (s) => HEX(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`enlace-aula:${plano(s)}`)));
export const codigoBueno = async (c) => (await huella(c)) === HUELLA_CODIGO;
export const palabraBuena = async (id, p) => (await huella(p)) === HUELLA_PALABRA[id];
/** El equipo ve todo abierto. Dura lo que dure la pestaña. */
export const equipo = { datos: null, abierto: false };
export const abierta = (p) => equipo.abierto || !p.abre || ahora() >= rd(p.abre);

/* ---------- Avance ---------- */
const lleno = (k, n = 8) => (txt(k).length >= n ? 1 : 0);
export const historiaLista = (id) => [0, 1, 2].every((i) => txt(`h.${id}.${i}`).length > 5);
export function avance(id) {
  const t = {
    logro: () => (lleno("l1") + lleno("l2", 3) + lleno("l3") + lleno("logro", 16) * 3) / 6,
    frase: () => (lleno("f1", 3) + lleno("f2", 3) + lleno("f3", 5)) / 3,
    zoom: () => cuenta("zoom", 4),
    sesenta: () => (lleno("p0") + lleno("p1") + lleno("p2")) / 3,
    historias: () => HISTORIAS.reduce((n, h) => n + [0, 1, 2].filter((i) => txt(`h.${h.id}.${i}`).length > 5).length, 0) / 9,
    asustan: () => entre(0, ["debilidad", "salida", "tiempo", "experiencia"].filter((x) => txt(`a.${x}`).length > 8).length / 2, 1),
    perfil: () => cuenta("perfil", 6),
    voz: () => ((E.voz.antes ? 1 : 0) + (E.voz.despues ? 1 : 0)) / 2,
    no: () => (lleno("n.0.0", 4) + lleno("n.0.1", 4) + lleno("n.0.2", 4) + lleno("n.ent", 4)) / 4,
    mensaje: () => (lleno("m.puesto", 3) + lleno("m.tiempo", 2) + lleno("m.parecido", 3) + (E.hecho.mensaje ? 1 : 0)) / 4,
    semana: () => (E.plan.some((x) => x.que && x.dia !== "" && x.hora) ? 1 : E.plan.some((x) => x.que) ? 0.5 : 0),
    constancia: () => ((E.pal.s1 ? 1 : 0) + (E.pal.s2 ? 1 : 0)) / 2,
  }[id];
  return t ? t() : E.hecho[id] ? 1 : 0;
}
const cuenta = (l, n) => Object.values(E.lista[l] ?? {}).filter(Boolean).length / n;
export const hecha = (id) => avance(id) >= 1;
/** Lo próximo que conviene hacer: la primera pista abierta que falte, sin saltarse una estación. */
export const siguiente = () => PISTAS.find((p) => abierta(p) && !hecha(p.id) && !["nexa", "traducela", "observar"].includes(p.id)) ?? null;

/* ---------- La onda: cada palabra es una barra, y al final la barra es la voz ---------- */
export const palabras = (s) => (s ?? "").trim().split(/\s+/).filter(Boolean);
const alto = (w, i) => { const n = w.length, v = ((w.charCodeAt(0) * 7 + w.charCodeAt(n - 1) * 13 + i * 5) % 17) / 17; return entre(0.16, 0.2 + (Math.min(n, 11) / 11) * 0.56 + v * 0.26, 1); };
export function barras(texto, n) {
  const p = palabras(texto), b = Array(n).fill(0);
  if (!p.length) return b;
  if (p.length <= n) { p.forEach((w, i) => { b[i] = alto(w, i); }); return b; }
  for (let i = 0; i < n; i++) { const a = Math.floor((i * p.length) / n), z = Math.max(a + 1, Math.floor(((i + 1) * p.length) / n)); const g = p.slice(a, z).map(alto); b[i] = Math.max(...g); }
  return b;
}
export const juntar = (...k) => k.map(txt).filter(Boolean).join(" ");
export const N_ONDA = 48;
/** Devuelve 48 alturas y a qué paso pertenece cada una. Con la segunda grabación hecha, toda la onda es la voz de la persona. */
export function miOnda() {
  if (E.voz.despues?.onda?.length === N_ONDA) return E.voz.despues.onda.map((h, i) => ({ h, e: Math.floor(i / 12), voz: true }));
  const t = [juntar("logro", "frase"), [juntar("p0", "p1", "p2"), ...HISTORIAS.map((h) => juntar(`h.${h.id}.0`, `h.${h.id}.1`, `h.${h.id}.2`))].join(" "), "", juntar("m.quien", "m.puesto", "m.parecido", "m.tiempo") + " " + E.plan.map((x) => x.que ?? "").join(" ")];
  const v = E.voz.antes?.onda;
  return t.flatMap((x, e) => (e === 2 && v ? Array.from({ length: 12 }, (_, i) => Math.max(...v.slice(i * 4, i * 4 + 4))) : barras(x, 12)).map((h) => ({ h, e })));
}
export const ondaHTML = (l, clase = "") => `<div class="onda ${clase}" aria-hidden="true">${l.map((b) => `<i${b.h ? ' class="v"' : ""} style="--h:${(+b.h || 0).toFixed(3)}"></i>`).join("")}</div>`;
export function pintaOnda(el, l) { if (!el) return; const c = el.children; l.forEach((b, i) => { const x = c[i]; if (!x) return; x.style.setProperty("--h", (+b.h || 0).toFixed(3)); x.classList.toggle("v", !!b.h); }); }

/* ---------- Sonido, hecho en el navegador ---------- */
let ctx = null;
export function sonido() {
  const C = window.AudioContext ?? window.webkitAudioContext;
  if (!C) return null;
  try { ctx ??= new C(); if (ctx.state === "suspended") void ctx.resume(); return ctx; } catch { return null; }
}
const nota = (f, t, d, v = 0.08, tipo = "sine") => { const c = sonido(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + t; o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d); o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + d + 0.03); };
let ruido = null;
export const son = {
  clic: () => E.son && nota(1500, 0, 0.035, 0.03, "square"),
  tecla: () => { if (!E.son) return; nota(190, 0, 0.07, 0.12, "triangle"); nota(95, 0.005, 0.09, 0.1); },
  aire: () => { if (!E.son) return; [523, 659, 784].forEach((f, i) => nota(f, i * 0.1, 0.5, 0.06)); },
  listo: () => { if (!E.son) return; nota(659, 0, 0.18, 0.06); nota(988, 0.09, 0.32, 0.06); },
  pito: (fuerte) => nota(fuerte ? 988 : 494, 0, fuerte ? 0.35 : 0.13, 0.1),
  /** Estática entre estaciones: sube al alejarse de una y se apaga al llegar. */
  estatica(v) {
    if (!E.son || (!v && !ruido)) return; const c = sonido(); if (!c) return;
    if (!ruido) { const n = c.sampleRate, b = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = "bandpass"; f.frequency.value = 2400; f.Q.value = 0.5; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(); ruido = { f, g }; }
    ruido.g.gain.setTargetAtTime(v * 0.05, c.currentTime, 0.03); ruido.f.frequency.setTargetAtTime(1500 + v * 2200, c.currentTime, 0.05);
  },
};

/* ---------- Avisos, copiar y archivos ---------- */
let tAviso = 0;
export function avisa(t) { const a = $("#aviso"); a.textContent = t; a.dataset.ver = "1"; clearTimeout(tAviso); tAviso = setTimeout(() => { a.dataset.ver = "0"; }, 2600); }
export async function copiar(t, dice = "Copiado") {
  try { await navigator.clipboard.writeText(t); avisa(dice); return true; } catch { /* navegadores viejos */ }
  const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch { /* no se pudo */ } a.remove();
  avisa(ok ? dice : "No se pudo copiar. Mantén presionado el texto y cópialo a mano."); return ok;
}
export async function bajar(blob, nombre) {
  if (EN_VISTA) {
    try { const d = await window.claude.use("downloads"); if (d) { await d.save({ filename: nombre, data: blob }); return true; } } catch { return false; }
    avisa("En la vista previa no se puede bajar. En enlacelaboralrd.com sí."); return false;
  }
  const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000); return true;
}
/** En el celular abre el menú de compartir (WhatsApp, Instagram, correo); si no se puede, lo baja. */
export async function compartir(blob, nombre, texto) {
  const f = new File([blob], nombre, { type: blob.type });
  if (!EN_VISTA && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: texto }); return true; } catch (e) { if (e?.name === "AbortError") return false; } }
  return bajar(blob, nombre);
}
export const whatsapp = (t) => `https://wa.me/?text=${encodeURIComponent(t)}`;

/* ---------- Calendario ---------- */
const limpio = (s) => s.replace(/[-:]/g, "");
const ics = (s) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
/** ev: { id, dia, ini, fin, t, d, avisos: ["-P1D", "-PT1H"] } */
export function calendario(evs) {
  const sello = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const utc = (d, h) => new Date(rd(d, h)).toISOString().replace(/[-:]|\.\d+/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Enlace Laboral//Aula//ES", "CALSCALE:GREGORIAN", ...evs.flatMap((e) => ["BEGIN:VEVENT", `UID:aula-${e.id}-${limpio(e.dia)}@enlacelaboralrd.com`, `DTSTAMP:${sello}`, `DTSTART:${utc(e.dia, e.ini)}`, `DTEND:${utc(e.dia, e.fin)}`, `SUMMARY:${ics(e.t)}`, `DESCRIPTION:${ics(e.d ?? "")}`, ...(e.avisos ?? ["-P1D", "-PT1H"]).flatMap((a) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${ics(e.t)}`, `TRIGGER:${a}`, "END:VALARM"]), "END:VEVENT"]), "END:VCALENDAR", ""].join("\r\n");
}
export const enGoogle = (e) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: e.t, dates: `${limpio(e.dia)}T${limpio(e.ini)}00/${limpio(e.dia)}T${limpio(e.fin)}00`, ctz: "America/Santo_Domingo", details: e.d ?? "" })}`;
