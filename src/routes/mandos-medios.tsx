import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { PaginaLiderazgo, type BusquedaL, type FilaL } from "@/components/site/PaginaLiderazgo";
import { areaDe } from "@/lib/clasificacion";
import { escalonDe } from "@/lib/liderazgo";
import { imagenLanding, metaImagen } from "@/lib/og-meta";
import { publicadasCompartidas, SITIO, type Vacante } from "@/lib/vacantes";

/** Enlace Mandos Medios (19 dic 2026): supervisión, coordinación y gerencia media. Reglas en src/lib/liderazgo.ts. */
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const TITULO = "Empleos de mandos medios en República Dominicana: supervisores, coordinadores y gerentes | Enlace Mandos Medios";
const DESC = "Vacantes de supervisión, coordinación y gerencia media en República Dominicana. Filtra por escalón, área y provincia, prepara tu entrevista de liderazgo y activa alertas gratis.";

export const Route = createFileRoute("/mandos-medios")({
  validateSearch: (s: Record<string, unknown>): BusquedaL => {
    const e = str(s["escalon"], 20);
    return { escalon: e === "gerencia" || e === "supervision" ? e : undefined, area: str(s["area"], 60), provincia: str(s["provincia"], 40), empresa: str(s["empresa"], 100) };
  },
  loader: async ({ context }) => {
    const todas = await publicadasCompartidas(context.queryClient).catch(() => [] as Vacante[]);
    const filas: FilaL[] = [];
    for (const v of todas) { const esc = escalonDe(v); if (esc) filas.push({ ...v, esc, area: areaDe(v.titulo, v.area) }); }
    return { filas };
  },
  head: () => ({
    meta: [
      { title: TITULO }, { name: "description", content: DESC },
      { property: "og:title", content: "Enlace Mandos Medios · Supervisores, coordinadores y gerentes en RD" }, { property: "og:description", content: DESC },
      ...metaImagen(imagenLanding("supervision-y-coordinacion"), "Empleos de mandos medios en República Dominicana"),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/mandos-medios` }],
  }),
  component: MandosMedios,
});

function MandosMedios() {
  const { filas } = Route.useLoaderData();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/mandos-medios" });
  return <PaginaLiderazgo seccion="mandos" filas={filas} s={s} filtrar={(c) => void navigate({ search: (p) => ({ ...p, ...c }), replace: true, resetScroll: false })} />;
}
