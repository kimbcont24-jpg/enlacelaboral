import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";

import { FormConseguiEmpleo } from "@/components/site/ConseguiEmpleo";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";

export const Route = createFileRoute("/consegui-empleo")({
  head: () => ({
    meta: [
      { title: "¿Conseguiste empleo? Cuéntanos | Enlace Laboral" },
      ...metaImagen(imagenPagina("consegui-empleo"), "¿Conseguiste empleo?"), { name: "description", content: "Si conseguiste empleo por una vacante de Enlace Laboral, cuéntanos en 10 segundos. Nos ayuda a traer más vacantes de empresas que sí contratan." },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/consegui-empleo" }],
  }),
  component: Pagina,
});

function Pagina() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <header className="hero-dark px-4 pb-10 pt-10 sm:px-6 md:pt-14">
        <div className="relative mx-auto max-w-2xl">
          <p className="text-sm font-bold text-[#ffd84d]">Tu logro también es nuestro</p>
          <h1 className="mt-1 font-display text-[2rem] font-extrabold leading-tight tracking-tight md:text-[2.6rem]">¿Conseguiste empleo?</h1>
          <p className="mt-3 text-white/85">Cuéntanos en 10 segundos. Así sabemos qué empresas sí contratan y traemos más vacantes como la tuya.</p>
        </div>
      </header>
      <main className="px-4 pb-20 pt-8 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-3xl border border-border bg-surface p-5 sm:p-7">
            <FormConseguiEmpleo momento="boton" />
          </div>
          <p className="mt-6 text-sm text-muted-foreground">¿Todavía estás buscando? <Link to="/vacantes" className="font-bold text-[#1557c4] underline">Mira las vacantes de hoy</Link> o revisa <Link to="/guardadas" search={{ ver: "postulaciones" }} className="font-bold text-[#1557c4] underline">tus aplicaciones</Link>.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
