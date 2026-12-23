import { createFileRoute } from "@tanstack/react-router";

import { MiPlan } from "@/components/plus/MiPlan";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";

/** La página privada de quien tiene Enlace Plus. Se entra con el enlace personal del correo; el código va después de «#» para que no quede en registros. */
export const Route = createFileRoute("/plus/mi-plan")({
  validateSearch: (s: Record<string, unknown>): { ver?: string } => ({ ver: /^[a-z0-9-]{3,40}$/i.test(String(s["ver"] ?? "")) ? String(s["ver"]) : undefined }),
  head: () => ({ meta: [{ title: "Mi plan | Enlace Plus" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Pagina,
});

function Pagina() {
  const { ver } = Route.useSearch();
  return <div className="min-h-screen bg-background"><Header /><main><MiPlan ver={ver} /></main><Footer /></div>;
}
