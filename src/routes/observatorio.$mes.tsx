import { createFileRoute, notFound } from "@tanstack/react-router";

import { VistaObservatorio } from "@/components/observatorio/VistaObservatorio";
import { headObservatorio } from "@/lib/observatorio-head";
import { esMesValido, fetchObservatorio } from "@/lib/observatorio";
import { SITIO } from "@/lib/vacantes";

export const Route = createFileRoute("/observatorio/$mes")({
  loader: async ({ params }) => {
    if (!esMesValido(params.mes)) throw notFound();
    // En el servidor se pide a la copia guardada en la CDN del propio sitio; en el navegador, a la misma ruta.
    const datos = await fetchObservatorio(params.mes, typeof window === "undefined" ? SITIO : "").catch(() => null);
    return { mes: params.mes, datos };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Observatorio Laboral | Enlace Laboral" }, { name: "robots", content: "noindex" }] };
    const { titulo, desc, imagen } = headObservatorio(loaderData.mes, loaderData.datos);
    return {
      meta: [{ title: titulo }, { name: "description", content: desc }, { property: "og:title", content: titulo }, { property: "og:description", content: desc }, { property: "og:image", content: imagen }, { property: "og:image:width", content: "1200" }, { property: "og:image:height", content: "630" }, { name: "twitter:card", content: "summary_large_image" }, { name: "twitter:image", content: imagen }],
      links: [{ rel: "canonical", href: `${SITIO}/observatorio/${loaderData.mes}` }],
      scripts: [{ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "Dataset", name: titulo.replace(" | Enlace Laboral", ""), description: desc, url: `${SITIO}/observatorio/${loaderData.mes}`, creator: { "@type": "Organization", name: "Enlace Laboral RD", url: SITIO }, spatialCoverage: "República Dominicana", temporalCoverage: loaderData.mes, isAccessibleForFree: true, license: "https://creativecommons.org/licenses/by/4.0/" }).replace(/</g, "\\u003c") }],
    };
  },
  component: Pagina,
});

function Pagina() {
  const { mes, datos } = Route.useLoaderData();
  return <VistaObservatorio key={mes} mes={mes} inicial={datos} />;
}
