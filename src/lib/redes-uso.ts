import { leerMetricas } from "@/lib/espacios-marcas";
import { CANAL_TELEGRAM, CANAL_WHATSAPP, INSTAGRAM, LINKEDIN } from "@/lib/vacantes";

/**
 * Toques en las redes de Enlace (22 dic 2026): cuántas visitas tocan Instagram, WhatsApp, LinkedIn o Telegram, y desde qué lugar del sitio.
 * Solo números: no se guarda quién fue. Cada visita suma una vez por red y por lugar.
 *
 * Un solo oyente sirve para todo el sitio: reconoce la red por la dirección del enlace, así que un botón nuevo se cuenta solo.
 * El lugar sale de `data-lugar` si lo hay (pantalla de «¡Enviada!», ventanita flotante, Nexa); si no, del pie o de la página.
 *
 * Usa el contador que ya existe (`registrar_anuncio`), con la marca `red-instagram`, `red-whatsapp`… Espacios de marcas las deja fuera (`MARCAS_REDES`).
 */
export type RedId = "instagram" | "whatsapp" | "linkedin" | "telegram";
const DIRECCIONES: Record<RedId, string> = { instagram: INSTAGRAM, whatsapp: CANAL_WHATSAPP, linkedin: LINKEDIN, telegram: CANAL_TELEGRAM };
const NO_CONTAR = "enlace-no-contar"; // el equipo donde se abre el panel de administración (lib/cv-uso)

const LUGARES: Record<string, string> = {
  pie: "Pie de página", portada: "Portada", listado: "Listado de vacantes", ficha: "Ficha de la vacante", aplicar: "Después de aplicar", aviso: "Ventanita flotante", nexa: "Nexa",
  blog: "Blog", empleos: "Páginas de empleos", jornadas: "Ferias de empleo", herramientas: "Calculadoras y herramientas", contacto: "Contacto", "tu-vacante": "Página del reclutador",
};
export const nombreLugar = (id: string) => LUGARES[id] ?? id.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

const limpia = (u: string) => u.split(/[?#]/)[0]!.replace(/\/+$/, "").replace("://www.", "://");
const RED_DE = new Map(Object.entries(DIRECCIONES).map(([id, u]) => [limpia(u), id as RedId]));

function lugarDe(a: Element): string {
  const marcado = a.closest<HTMLElement>("[data-lugar]")?.dataset["lugar"];
  if (marcado) return marcado;
  if (a.closest("footer.pie")) return "pie";
  const [uno, dos] = location.pathname.split("/").filter(Boolean);
  if (!uno) return "portada";
  if (uno === "vacantes") return dos ? "ficha" : "listado";
  return uno.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || "otra";
}

/** Se llama una vez al cargar el sitio. */
export function contarRedes() {
  if (!/(^|\.)enlacelaboralrd\.com$/.test(location.hostname)) return; // ni pruebas ni copias
  const env = import.meta.env; // una sola vez: al compilar, cada lectura copia la lista completa
  const alTocar = (e: MouseEvent) => {
    if (e.type === "auxclick" && e.button !== 1) return; // el botón del medio abre otra pestaña; el derecho no es un toque
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
    const red = a && RED_DE.get(limpia(a.href));
    if (!a || !red) return;
    const lugar = lugarDe(a), k = `enlace-red-${red}-${lugar}`;
    try { if (localStorage.getItem(NO_CONTAR) || sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* sin almacenamiento */ }
    // `keepalive`: en el celular se abre la app de la red y el navegador queda atrás; así el número sale igual.
    void fetch(`${env["VITE_SUPABASE_URL"]}/rest/v1/rpc/registrar_anuncio`, {
      method: "POST", keepalive: true,
      headers: { apikey: String(env["VITE_SUPABASE_PUBLISHABLE_KEY"]), "Content-Type": "application/json" },
      body: JSON.stringify({ p_marca: `red-${red}`, p_espacio: lugar, p_tipo: "clic" }),
    }).catch(() => undefined);
  };
  document.addEventListener("click", alTocar, { capture: true, passive: true });
  document.addEventListener("auxclick", alTocar, { capture: true, passive: true });
  return () => { document.removeEventListener("click", alTocar, true); document.removeEventListener("auxclick", alTocar, true); };
}

export type Toque = { dia: string; red: RedId; lugar: string; n: number };

/** Para el panel (solo administradoras). */
export async function toquesRedes(dias: number): Promise<Toque[]> {
  return (await leerMetricas(dias, "redes")).map((f) => ({ dia: f.dia, red: f.marca.slice(4) as RedId, lugar: f.espacio, n: f.clics }));
}
