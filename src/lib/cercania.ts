// «¿Te queda cerca?»: la persona dice una vez en qué provincia vive y cada vacante le dice si le queda cerca.
// Se calcula con el centro de cada provincia (sin servicios de mapas). Es orientativo: se dice así en pantalla.
// Psicología: el transporte decide si alguien acepta un empleo o lo deja al mes; verlo antes evita frustración.
import { useEffect, useState } from "react";

import { provincias } from "@/lib/data";
import { CENTRO_PROVINCIA } from "@/lib/jornadas";
import type { Vacante } from "@/lib/vacantes";

const CLAVE = "enlace-mi-provincia";
const EVENTO = "enlace-mi-provincia-cambio";

export type Cercania = { nivel: "casa" | "misma" | "cerca" | "media" | "lejos"; texto: string; color: string };

function km([a, b]: [number, number], [c, d]: [number, number]) {
  const r = Math.PI / 180;
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(x));
}

export function cercania(job: Pick<Vacante, "provincia" | "modalidad">, mia: string): Cercania | null {
  if (!mia) return null;
  if (job.modalidad === "Remoto" || job.provincia === "Remoto desde RD") return { nivel: "casa", texto: "Desde casa: te sirve desde donde estés", color: "#0f7a43" };
  if (job.provincia === mia) return { nivel: "misma", texto: "En tu provincia", color: "#0f7a43" };
  const a = CENTRO_PROVINCIA[mia], b = CENTRO_PROVINCIA[job.provincia];
  if (!a || !b) return null;
  const d = km(a, b);
  if (d <= 35) return { nivel: "cerca", texto: "Te queda cerca", color: "#0f7a43" };
  if (d <= 85) return { nivel: "media", texto: `Queda a unos ${Math.round(d / 5) * 5} km de tu provincia`, color: "#b26b00" };
  return { nivel: "lejos", texto: `Te queda lejos (unos ${Math.round(d / 10) * 10} km)`, color: "#b42318" };
}

const leer = () => { try { return localStorage.getItem(CLAVE) ?? ""; } catch { return ""; } };

export function useMiProvincia(): [string, (p: string) => void] {
  const [mia, setMia] = useState("");
  useEffect(() => {
    setMia(leer());
    const sync = () => setMia(leer());
    window.addEventListener(EVENTO, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVENTO, sync); window.removeEventListener("storage", sync); };
  }, []);
  const guardar = (p: string) => {
    try { if (p) localStorage.setItem(CLAVE, p); else localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
    window.dispatchEvent(new Event(EVENTO));
  };
  return [mia, guardar];
}

/** Provincias donde alguien puede vivir (sin «Toda RD» ni «Remoto»). */
export const PROVINCIAS_VIVIR = provincias.filter((p) => p in CENTRO_PROVINCIA);
