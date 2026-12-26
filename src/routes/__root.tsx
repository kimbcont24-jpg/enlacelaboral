import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, HeadContent, Scripts, useRouterState } from "@tanstack/react-router";
import { type ReactNode, useEffect, type CSSProperties } from "react";

import { ApplyProvider } from "@/components/site/apply-context";
import { EntradaLogo, scriptEntrada } from "@/components/site/EntradaLogo";
import { RobotNexa } from "@/components/site/RobotNexa";
import { AvisoSeguimiento } from "@/components/site/AvisoSeguimiento";
import { AvisoInstagram } from "@/components/site/SigueInstagram";
import { iniciarInstalable } from "@/components/site/InstalarApp";
import { Accesibilidad } from "@/components/site/Accesibilidad";
import { Analitica, scriptAnalitica } from "@/components/site/Analitica";
import { Header } from "@/components/site/Header";
import { avisoVivoParaPagina, sembrarAvisoVivo } from "@/lib/aviso-vivo";
import { scriptAviso } from "@/components/site/AvisoGlobal";
import { temaDe } from "@/lib/temas-seccion";
import { Footer } from "@/components/site/Footer";
import { Toaster } from "@/components/ui/sonner";
import { iniciarNube } from "@/lib/nube";
import { estiloApariencia, iniciarApariencia, scriptApariencia } from "@/lib/apariencia";
import { contenidoParaPagina, sembrarContenido } from "@/lib/contenido-sitio";
import { sembrarTotal, totalParaPagina } from "@/lib/vacantes";
import { fijarHoraDePagina, soltarHoraDePagina } from "@/lib/reloj";
import { contarRedes } from "@/lib/redes-uso";
import { contarLlegada } from "@/lib/canal-uso";
import { scriptRescate } from "@/lib/rescate";
import { PantallaError } from "@/components/site/PantallaError";
import { ADSENSE_CLIENT } from "@/lib/anuncios";
import appCss from "../styles.css?url";

/** Quién es el sitio, para que Google muestre «Enlace Laboral RD» como nombre y no lo confunda con otras marcas parecidas. */
const MARCA_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://enlacelaboralrd.com/#organizacion",
      name: "Enlace Laboral RD",
      alternateName: ["Enlace Laboral", "Enlace RD"],
      url: "https://enlacelaboralrd.com/",
      logo: "https://enlacelaboralrd.com/icon-512.png",
      description: "Plataforma dominicana de empleo que conecta a personas que buscan trabajo con empresas de República Dominicana.",
      areaServed: { "@type": "Country", name: "República Dominicana" },
      // Fundadora: solo para Google (no se muestra en la página). Mismo @id, foto y perfiles que su sitio personal,
      // para que Google una Enlace Laboral, Neuro STEM Talent y a Kimberly como una sola red.
      founder: {
        "@type": "Person",
        "@id": "https://kimberlycontreras.vercel.app/#persona",
        name: "Kimberly Mariel Contreras Liriano",
        alternateName: ["Kimberly Contreras", "Kimberly Contreras Liriano"],
        jobTitle: "Psicóloga organizacional",
        url: "https://kimberlycontreras.vercel.app/sobre-kimberly-contreras",
        image: "https://kimberlycontreras.vercel.app/img/kimberly-portrait.jpg",
        sameAs: [
          "https://kimberlycontreras.vercel.app/",
          "https://www.linkedin.com/in/kimberlycontreras",
          "https://www.neurostemtalent.com/nosotros/kimberly-contreras",
        ],
        worksFor: { "@type": "Organization", name: "Neuro STEM Talent", url: "https://www.neurostemtalent.com/" },
      },
      email: "info@enlacelaboralrd.com",
      contactPoint: [
        { "@type": "ContactPoint", contactType: "customer support", email: "info@enlacelaboralrd.com", areaServed: "DO", availableLanguage: "es" },
        { "@type": "ContactPoint", contactType: "sales", email: "info@enlacelaboralrd.com", areaServed: "DO", availableLanguage: "es" },
      ],
      sameAs: ["https://www.linkedin.com/company/enlacelaboralrd", "https://www.facebook.com/109048674048597", "https://www.instagram.com/enlacelaboralrd", "https://t.me/enlacelaboral", "https://whatsapp.com/channel/0029Vb7GW0UKLaHf3idEm62D"],
    },
    {
      "@type": "WebSite",
      "@id": "https://enlacelaboralrd.com/#sitio",
      name: "Enlace Laboral RD",
      alternateName: ["Enlace Laboral", "enlacelaboralrd.com"],
      url: "https://enlacelaboralrd.com/",
      inLanguage: "es-DO",
      publisher: { "@id": "https://enlacelaboralrd.com/#organizacion" },
      potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: "https://enlacelaboralrd.com/vacantes?q={search_term_string}" }, "query-input": "required name=search_term_string" },
    },
  ],
}).replace(/</g, "\\u003c");

function NotFoundComponent() {
  const atajos = [["Ver todas las vacantes", "/vacantes"], ["Empleos desde casa", "/empleos/remoto"], ["Hacer mi CV gratis", "/cv"], ["Publicar una vacante", "/empresas"]] as const;
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <p className="font-display text-6xl font-extrabold tracking-tight text-[#1d6ff2]">Ups</p>
        <h1 className="mt-4 text-balance text-2xl font-extrabold">Esta página o vacante ya no está disponible</h1>
        <p className="mt-2 text-muted-foreground">Puede que la empresa ya llenó el puesto o que el enlace esté incompleto. Hay muchas más esperándote.</p>
        <div className="mt-8 grid w-full gap-2 sm:grid-cols-3">
          {atajos.map(([t, href], i) => <a key={href} href={href} className={i === 0 ? "btn-aplicar grid h-12 place-items-center rounded-xl sm:col-span-3" : "grid h-12 place-items-center rounded-xl border border-border bg-surface font-bold hover:border-primary hover:text-primary"}>{t}</a>)}
        </div>
      </main>
      <Footer />
    </div>
  );
}

// De dónde toma el servidor los mensajes vivos: la copia de la CDN del sitio (en pruebas locales, AVISOS_ORIGEN).
const SITIO_AVISOS = (import.meta.env.SSR && typeof process !== "undefined" && process.env["AVISOS_ORIGEN"]) || "https://enlacelaboralrd.com";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Lo que toda página necesita para pintarse completa desde el primer momento (aviso de arriba, textos y
  // el número de vacantes del menú) viaja dentro de la página. Solo lo arma el servidor, de su copia en memoria;
  // al navegar dentro del sitio no se vuelve a pedir.
  // `hora`: el momento en que se escribió la página (ver lib/reloj: evita que React la reconstruya al abrir una copia guardada).
  loader: async () => {
    const hora = Date.now();
    const [contenido, total, avisoVivo] = await Promise.all([contenidoParaPagina(), totalParaPagina(), avisoVivoParaPagina(SITIO_AVISOS)]);
    return { contenido, total, hora, avisoVivo };
  },
  staleTime: Infinity,
  head: ({ loaderData }) => ({
    styles: estiloApariencia(loaderData?.contenido?.["apariencia"]),
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Enlace Laboral · Empleos en República Dominicana" },
      { name: "description", content: "Vacantes reales de empresas, portales e instituciones de República Dominicana, en un solo lugar. Aplicar es gratis." },
      { name: "theme-color", content: "#0a2f5c" },
      { property: "og:site_name", content: "Enlace Laboral RD" },
      { property: "og:locale", content: "es_DO" },
      { property: "og:type", content: "website" },
      // Deja que Google muestre la imagen grande junto al resultado. Las páginas con noindex ponen la suya y reemplazan esta.
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { property: "og:title", content: "Enlace Laboral · Empleos en República Dominicana" },
      { property: "og:description", content: "Vacantes reales de empresas, portales e instituciones de República Dominicana, en un solo lugar. Aplicar es gratis." },
      { property: "og:image", content: "https://enlacelaboralrd.com/og/paginas/portada.png?v=2" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Enlace Laboral: empleos en todo el país. Vacantes en las 32 provincias de República Dominicana." },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://enlacelaboralrd.com/og/paginas/portada.png?v=2" },
      { name: "google-site-verification", content: "nAeJKgDNM-yYtt0zmC-2lKd0eo_y-u7L07Re10v9NVg" },
      // AdSense: verificación de propiedad del sitio (solo si VITE_ADSENSE_CLIENT existe; ver lib/anuncios).
      ...(ADSENSE_CLIENT ? [{ name: "google-adsense-account", content: ADSENSE_CLIENT }] : []),
    ],
    links: [
      // Abre la conexión con la base de vacantes desde el primer momento, en paralelo con el resto:
      // ahorra varias idas y vueltas en celular (DNS + seguridad) sin cambiar nada visible.
      ...(import.meta.env["VITE_SUPABASE_URL"] ? [{ rel: "preconnect", href: String(import.meta.env["VITE_SUPABASE_URL"]), crossOrigin: "anonymous" as const }] : []),
      { rel: "stylesheet", href: appCss },
      // 19 dic 2026 · Las letras (Figtree y Unbounded) ya no se piden a Google: son los mismos archivos, servidos
      // desde el propio dominio (src/fuentes). Antes había que conectarse a dos servidores más y esperar una hoja
      // de estilos de fuera antes de poder pintar la página. No se precargan a propósito: medido en celular con
      // internet lento, precargarlas le quitaba ancho de banda a lo que pinta primero (hasta 1 s más tarde).
      // 25 dic 2026 · La pestaña lleva el cuadro azul marino (Kim); los correos y la página instalada siguen con
      // icon-*.png en blanco. El «?v=2» hace que el navegador no se quede con el ícono anterior guardado.
      { rel: "icon", href: "/favicon-192.png?v=2", type: "image/png", sizes: "192x192" },
      { rel: "icon", href: "/favicon.svg?v=2", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico?v=2", sizes: "48x48" },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
    scripts: [
      // Vercel Web Analytics: visitas, páginas, origen y dispositivo (sin cookies).
      { children: scriptAnalitica },
      { src: "/_vercel/insights/script.js", defer: true, "data-disable-auto-track": "1" },
      { children: scriptRescate },{ children: scriptApariencia }, { children: scriptEntrada }, { children: scriptAviso }, { type: "application/ld+json", children: MARCA_LD }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: PantallaError,
});

// suppressHydrationWarning: los scripts del encabezado le ponen datos a <html> antes de conectar (p. ej. data-turno en /salud).
function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es-DO" suppressHydrationWarning>
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

/** El navegador ya conectó el marco de la página que mandó el servidor (lo de adentro se conecta enseguida, aparte). */
let conectada = false;

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // Antes de pintar nada: lo que vino con la página queda a mano para el encabezado y la portada.
  const inicio = Route.useLoaderData();
  sembrarContenido(inicio?.contenido);
  sembrarTotal(inicio?.total);
  sembrarAvisoVivo(inicio?.avisoVivo);
  // Mientras la página se arma (servidor) o se conecta (navegador), los tiempos se calculan con la hora en que se escribió
  // (ver lib/reloj). La sueltan los propios componentes al quedar conectados; por si en la página no hay ninguno, a los 10 s.
  if (typeof window === "undefined" || !conectada) fijarHoraDePagina(inicio?.hora);
  useEffect(() => {
    conectada = true;
    const t = window.setTimeout(soltarHoraDePagina, 10_000);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => { (window as unknown as { __enlaceListo?: boolean }).__enlaceListo = true; }, []);
  useEffect(() => iniciarNube(), []);
  useEffect(() => iniciarInstalable(), []);
  useEffect(() => contarRedes(), []);
  useEffect(() => contarLlegada(), []);
  useEffect(() => { void iniciarApariencia(); }, []);
  const ruta = useRouterState({ select: (st) => st.location.pathname });
  const tema = temaDe(ruta);
  return (
    <QueryClientProvider client={queryClient}>
      <ApplyProvider>
        {/* En las secciones «Enlace X» todo lo fijo (menú, logo, avisos, robot, accesibilidad) toma sus colores. */}
        <div className="contents" data-tema={tema?.id} style={tema?.vars as CSSProperties | undefined}>
        <Analitica />
        <EntradaLogo />
        <Outlet />
        <RobotNexa />
        <AvisoSeguimiento />
        <AvisoInstagram />
        <Accesibilidad />
        <Toaster richColors position="top-center" />
        </div>
      </ApplyProvider>
    </QueryClientProvider>
  );
}
