import { useSyncExternalStore } from "react";

/**
 * Lo que la persona va armando en /entrevista (25 dic 2026): su cita, sus historias, su rango y lo que ya practicó.
 * Todo vive en su equipo (localStorage). Enlace Laboral no lo recibe.
 */
export type Dicha = { p: string; t: string; ok: boolean };
export type Prep = {
  puesto?: string; empresa?: string; dia?: string; hora?: string; lugar?: string;
  /** Lo que pide la vacante, pegado por la persona. */ pide?: string;
  salario?: string; preguntas: string[]; historias: Record<string, string[]>; dichas: Record<string, Dicha>;
};
const K = "enlace-entrevista-prep", VACIA: Prep = { preguntas: [], historias: {}, dichas: {} };
let actual: Prep | null = null;
const oyen = new Set<() => void>();
const esObjeto = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const texto = (x: unknown) => (typeof x === "string" && x ? x : undefined);

function leer(): Prep {
  try {
    const x = JSON.parse(localStorage.getItem(K) ?? "null") as unknown;
    if (!esObjeto(x)) return VACIA;
    return {
      puesto: texto(x.puesto), empresa: texto(x.empresa), dia: texto(x.dia), hora: texto(x.hora), lugar: texto(x.lugar), pide: texto(x.pide), salario: texto(x.salario),
      preguntas: Array.isArray(x.preguntas) ? x.preguntas.filter((p): p is string => typeof p === "string") : [],
      historias: esObjeto(x.historias) ? Object.fromEntries(Object.entries(x.historias).filter((e): e is [string, string[]] => Array.isArray(e[1]) && e[1].every((t) => typeof t === "string"))) : {},
      dichas: esObjeto(x.dichas) ? Object.fromEntries(Object.entries(x.dichas).filter((e): e is [string, Dicha] => esObjeto(e[1]) && typeof e[1].p === "string" && typeof e[1].t === "string")) : {},
    };
  } catch { return VACIA; }
}
export const prepActual = (): Prep => (actual ??= leer());
const avisar = () => oyen.forEach((f) => f());
export function guardarPrep(c: Partial<Prep> | ((p: Prep) => Partial<Prep>)) {
  const p = prepActual();
  actual = { ...p, ...(typeof c === "function" ? c(p) : c) };
  try { localStorage.setItem(K, JSON.stringify(actual)); } catch { /* sin almacenamiento: dura mientras la página esté abierta */ }
  avisar();
}
export function borrarPrep() {
  actual = VACIA;
  try { [K, "enlace-entrevista", "enlace-entrevista-historial", "enlace-entrevista-lista"].forEach((k) => localStorage.removeItem(k)); } catch { /* sin almacenamiento */ }
  avisar();
}
const suscribir = (f: () => void) => {
  const otra = (e: StorageEvent) => { if (e.key === K || e.key === null) { actual = null; f(); } };
  oyen.add(f); window.addEventListener("storage", otra);
  return () => { oyen.delete(f); window.removeEventListener("storage", otra); };
};
export const usePrep = (): Prep => useSyncExternalStore(suscribir, prepActual, () => VACIA);

/** La historia completa, tal como se diría. */
export const contar = (l: string[] | undefined): string => (l ?? []).map((x) => x.trim()).filter(Boolean).map((x) => (/[.!?…]$/.test(x) ? x : `${x}.`)).map((x) => x[0]!.toUpperCase() + x.slice(1)).join(" ");
export const historiaLista = (l: string[] | undefined): boolean => [0, 2, 3].every((i) => (l?.[i] ?? "").trim().length > 3);

/* ---------- La cita ---------- */
/** Días que faltan contando por fecha, no por horas: mañana es 1 aunque falten 10 horas. */
export function diasPara(dia: string, hoy = new Date()): number {
  const [a, m, d] = dia.split("-").map(Number);
  return Math.round((new Date(a!, m! - 1, d!, 12).getTime() - new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 12).getTime()) / 864e5);
}
export const yaPaso = (p: Prep, ahora = new Date()): boolean => {
  if (!p.dia) return false;
  const n = diasPara(p.dia, ahora);
  if (n !== 0 || !p.hora) return n < 0;
  const [h, m] = p.hora.split(":").map(Number);
  return ahora.getHours() * 60 + ahora.getMinutes() > h! * 60 + m! + 60;
};
const limpio = (s: string) => s.replace(/[-:]/g, "");
/** Fin de la cita: una hora después (sin pasar de medianoche). */
const masUna = (h: string) => { const [a, b] = h.split(":"); return Number(a) >= 23 ? "23:59" : `${String(Number(a) + 1).padStart(2, "0")}:${b}`; };
const tituloCita = (p: Prep) => `Entrevista${p.puesto ? `: ${p.puesto}` : ""}${p.empresa ? ` · ${p.empresa}` : ""}`;
const NOTA = "Repasa tu hoja antes de entrar: https://enlacelaboralrd.com/entrevista";
export function enlaceGoogle(p: Prep): string {
  const h = p.hora || "09:00", d = limpio(p.dia!);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: tituloCita(p), dates: `${d}T${limpio(h)}00/${d}T${limpio(masUna(h))}00`, ctz: "America/Santo_Domingo", details: NOTA, location: p.lugar ?? "" })}`;
}
/** Archivo de calendario con dos avisos: el día antes y dos horas antes. */
export function archivoCita(p: Prep): string {
  const e = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1"), h = p.hora || "09:00", d = limpio(p.dia!);
  const aviso = (t: string, x: string) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${e(x)}`, `TRIGGER:${t}`, "END:VALARM"];
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Enlace Laboral//Entrevista//ES", "BEGIN:VEVENT", `UID:entrevista-${d}${limpio(h)}@enlacelaboralrd.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART:${d}T${limpio(h)}00`, `DTEND:${d}T${limpio(masUna(h))}00`, `SUMMARY:${e(tituloCita(p))}`, `DESCRIPTION:${e(NOTA)}`, ...(p.lugar ? [`LOCATION:${e(p.lugar)}`] : []),
    ...aviso("-P1D", "Mañana es tu entrevista. Practica una vez más."), ...aviso("-PT2H", "Tu entrevista es en dos horas."), "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
