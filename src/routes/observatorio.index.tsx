import { createFileRoute } from "@tanstack/react-router";

import { VistaObservatorio } from "@/components/observatorio/VistaObservatorio";
import { headObservatorio } from "@/lib/observatorio-head";
import { fetchObservatorio, mesPortada } from "@/lib/observatorio";
import { SITIO } from "@/lib/vacantes";

/** /observatorio → el mes más reciente con el mes completo anterior a mano (ver mesPortada en lib/observatorio). */
export const Route = createFileRoute("/observatorio/")({
  loader: async () => {
    const mes = mesPortada();
    const datos = await fetchObservatorio(mes, typeof window === "undefined" ? SITIO : "").catch(() => null);
    return { mes, datos };
  },
  head: ({ loaderData }) => {
    const { titulo, desc, imagen } = headObservatorio(loaderData?.mes ?? mesPortada(), loaderData?.datos);
    return {
      meta: [{ title: titulo.replace(/ · .*? \|/, " |") }, { name: "description", content: desc }, { property: "og:title", content: "Observatorio Laboral RD · Enlace Laboral" }, { property: "og:description", content: desc }, { property: "og:image", content: imagen }, { property: "og:image:width", content: "1200" }, { property: "og:image:height", content: "630" }, { name: "twitter:card", content: "summary_large_image" }, { name: "twitter:image", content: imagen }],
      links: [{ rel: "canonical", href: `${SITIO}/observatorio` }],
    };
  },
  component: Pagina,
});

function Pagina() {
  const { mes, datos } = Route.useLoaderData();
  return <VistaObservatorio mes={mes} inicial={datos} />;
}
