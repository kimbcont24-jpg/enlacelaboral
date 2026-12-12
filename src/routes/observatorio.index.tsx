import { createFileRoute } from "@tanstack/react-router";

import { VistaObservatorio } from "@/components/observatorio/VistaObservatorio";
import { headObservatorio } from "@/lib/observatorio-head";
import { fetchObservatorio, mesesObservatorio } from "@/lib/observatorio";
import { SITIO } from "@/lib/vacantes";

/**
 * /observatorio → el mes más reciente con el mes completo anterior a mano.
 * Del 1 al 7 de cada mes se muestra el mes que acaba de cerrar (el nuevo apenas tiene datos).
 */
function mesPortada(): string {
  const meses = mesesObservatorio();
  const dia = Number(new Date().toLocaleDateString("en-CA", { timeZone: "America/Santo_Domingo" }).slice(8, 10));
  return dia <= 7 && meses[1] ? meses[1] : meses[0]!;
}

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
