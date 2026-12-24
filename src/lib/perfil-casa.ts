import { clienteSinNombre } from "@/lib/directorio-empresas";
import { slug } from "@/lib/empleos";
import { supabase } from "@/integrations/supabase/client";
import { diaRD, esDeLinkedIn, type Vacante } from "@/lib/vacantes";

/** Lo que solo lleva el perfil oficial de Enlace (/empresa/enlace-rd): lo que entró hoy y las empresas aliadas. */
export type DatosCasa = {
  deHoy: boolean;
  nuevas: { id: string; titulo: string; empresa: string; provincia: string; hora: string }[];
  aliadas: { nombre: string; slug: string }[];
};

/** «9:05 a. m.» en hora de RD (UTC-4), armada a mano para que servidor y navegador digan lo mismo. */
function horaRD(iso: string) {
  const d = new Date(new Date(iso).getTime() - 4 * 3600e3);
  const h = d.getUTCHours();
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
}
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fechaRD = (iso: string) => { const [, m, d] = diaRD(iso).split("-"); return `${Number(d)} ${MESES[Number(m) - 1]}`; };

/** Las más nuevas, una por empresa. Fuera: LinkedIn, confidenciales, particulares y clientes sin nombre. */
function nuevasDe(todas: Vacante[]) {
  const hoy = diaRD(new Date());
  const vistas = new Set<string>();
  const sirven = todas
    .filter((v) => !v.confidencial && !v.particular && !v.reclutador && !esDeLinkedIn(v) && v.empresa !== "Empresa no indicada" && !clienteSinNombre(v.empresa))
    .sort((a, b) => b.creado.localeCompare(a.creado))
    .filter((v) => { const k = slug(v.empresa); if (vistas.has(k)) return false; vistas.add(k); return true; });
  const deHoy = sirven.filter((v) => diaRD(v.creado) === hoy);
  const lista = (deHoy.length >= 3 ? deHoy : sirven).slice(0, 6);
  return { deHoy: deHoy.length >= 3, nuevas: lista.map((v) => ({ id: v.id, titulo: v.titulo, empresa: v.empresa, provincia: v.provincia, hora: deHoy.length >= 3 ? horaRD(v.creado) : fechaRD(v.creado) })) };
}

/**
 * Aliadas con cuenta verificada que subieron su propio logo (archivo `<id de la cuenta>/logo-…`).
 * Las que tienen un logo puesto por Enlace no salen aquí hasta que lo autoricen.
 */
async function aliadasConLogo() {
  const { data } = await supabase.rpc("empresas_logos" as never);
  return ((data ?? []) as unknown as { nombre: string; perfil_slug: string | null; logo: string }[])
    .filter((x) => x.perfil_slug !== "enlace-rd" && /\/[0-9a-f-]{36}\/logo-/i.test(x.logo))
    .map((x) => ({ nombre: x.nombre, slug: x.perfil_slug ?? slug(x.nombre) }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
    .slice(0, 12);
}

export async function datosCasa(todas: Vacante[]): Promise<DatosCasa> {
  return { ...nuevasDe(todas), aliadas: await aliadasConLogo().catch(() => []) };
}
