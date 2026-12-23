import { createFileRoute } from "@tanstack/react-router";

import { MuyProntoPlus, PaginaPlus } from "@/components/plus/PaginaPlus";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import type { IdPlan } from "@/lib/plus";
import { PLUS_ACTIVO } from "@/lib/plus-flag";

const PLANES = new Set(["kit", "mes", "trimestre"]);

/** Enlace Plus (22 dic 2026): plan opcional para candidatos. Con el interruptor apagado se ve «Muy pronto»; completa con ?vista=1. */
export const Route = createFileRoute("/plus/")({
  validateSearch: (s: Record<string, unknown>): { vista?: string; plan?: IdPlan; pedido?: string; pago?: string; codigo?: string } => ({
    vista: s["vista"] != null ? String(s["vista"]) : undefined,
    plan: PLANES.has(String(s["plan"])) ? (String(s["plan"]) as IdPlan) : undefined,
    pedido: /^EP-[2-9A-Z]{5}$/i.test(String(s["pedido"] ?? "")) ? String(s["pedido"]).toUpperCase() : undefined,
    codigo: /^[A-Z0-9][A-Z0-9-]{3,23}$/i.test(String(s["codigo"] ?? "")) ? String(s["codigo"]).toUpperCase() : undefined,
    pago: s["pago"] === "cancelado" || s["pago"] === "revisar" ? s["pago"] : undefined,
  }),
  head: () => (PLUS_ACTIVO
    ? { meta: [{ title: "Enlace Plus: vacantes elegidas para tu CV | Enlace Laboral" }, { name: "description", content: "Cada semana, vacantes reales de República Dominicana que encajan con tu CV, con el mensaje para la empresa ya escrito. Un solo pago. Aplicar sigue siendo gratis." }], links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/plus" }] }
    : { meta: [{ title: "Muy pronto | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Plus,
});

function Plus() {
  const { vista, plan, pedido, pago, codigo } = Route.useSearch();
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>{PLUS_ACTIVO || vista === "1" || pedido || codigo ? <PaginaPlus plan={plan} pedido={pedido} pago={pago} cupon={codigo} /> : <MuyProntoPlus />}</main>
      <Footer />
    </div>
  );
}
