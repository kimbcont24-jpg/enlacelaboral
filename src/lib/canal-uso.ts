/**
 * Llegadas por los enlaces de «Compartir por grupos» (22 dic 2026): cuánta gente trajo cada grupo y desde dónde (?c=wa2).
 * Las empresas se guardan una por una como `e-<slug>` (24 dic 2026).
 * Solo números, una vez por visita y por página. Usa el contador que ya existe (`registrar_anuncio`) con la marca `canal-wa`, `canal-fb`…
 * Este archivo va en todas las páginas: por eso no importa nada.
 */
const NO_CONTAR = "enlace-no-contar"; // el equipo donde se abre el panel de administración (lib/cv-uso)

export function contarLlegada() {
  if (!/(^|\.)enlacelaboralrd\.com$/.test(location.hostname)) return; // ni pruebas ni copias
  const p = new URLSearchParams(location.search);
  const canal = p.get("c")?.match(/^(wa|es|gr|fb|li|tg)(?:[1-9]\d?)?$/)?.[1];
  if (!canal) return;
  const [uno, dos] = location.pathname.split("/").filter(Boolean);
  const espacio = (uno === "empleos" && dos ? dos : uno === "empresa" && dos ? `e-${dos}` : uno ?? "portada").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
  const k = `enlace-canal-${canal}-${espacio}`;
  try { if (localStorage.getItem(NO_CONTAR) || sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* sin almacenamiento */ }
  const env = import.meta.env;
  void fetch(`${env["VITE_SUPABASE_URL"]}/rest/v1/rpc/registrar_anuncio`, {
    method: "POST", keepalive: true,
    headers: { apikey: String(env["VITE_SUPABASE_PUBLISHABLE_KEY"]), "Content-Type": "application/json" },
    body: JSON.stringify({ p_marca: `canal-${canal}`, p_espacio: espacio, p_tipo: "vista" }),
  }).catch(() => undefined);
}
