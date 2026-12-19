import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { PaginaLiderazgo, type BusquedaL, type FilaL } from "@/components/site/PaginaLiderazgo";
import { areaDe } from "@/lib/clasificacion";
import { esDirectivo } from "@/lib/liderazgo";
import { imagenLanding, metaImagen } from "@/lib/og-meta";
import { publicadasCompartidas, SITIO, type Vacante } from "@/lib/vacantes";

/** Enlace Directivos (19 dic 2026): direcciones, vicepresidencias y gerencias generales. Reglas en src/lib/liderazgo.ts. */
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const TITULO = "Empleos directivos en República Dominicana: directores, gerentes generales y VP | Enlace Directivos";
const DESC = "Posiciones de alta dirección en República Dominicana: directores, vicepresidentes y gerentes generales, también búsquedas confidenciales con empresa verificada. Alertas gratis.";

export const Route = createFileRoute("/directivos")({
  validateSearch: (s: Record<string, unknown>): BusquedaL => ({ area: str(s["area"], 60), provincia: str(s["provincia"], 40), empresa: str(s["empresa"], 100) }),
  loader: async ({ context }) => {
    const todas = await publicadasCompartidas(context.queryClient).catch(() => [] as Vacante[]);
    return { filas: todas.filter(esDirectivo).map((v) => ({ ...v, area: areaDe(v.titulo, v.area) })) as FilaL[] };
  },
  head: () => ({
    meta: [
      { title: TITULO }, { name: "description", content: DESC },
      { property: "og:title", content: "Enlace Directivos · Posiciones de alta dirección en RD" }, { property: "og:description", content: DESC },
      ...metaImagen(imagenLanding("directivos"), "Empleos directivos en República Dominicana"),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/directivos` }],
  }),
  component: Directivos,
});

function Directivos() {
  const { filas } = Route.useLoaderData();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/directivos" });
  return <PaginaLiderazgo seccion="directivos" filas={filas} s={s} filtrar={(c) => void navigate({ search: (p) => ({ ...p, ...c }), replace: true, resetScroll: false })} />;
}
