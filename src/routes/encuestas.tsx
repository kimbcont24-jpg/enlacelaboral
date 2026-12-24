import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ArrowRight, Building2, Factory } from "lucide-react";

import { EncuestaJuego } from "@/components/site/EncuestaJuego";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { iniciarFx } from "@/lib/fx-pagina";

export const Route = createFileRoute("/encuestas")({
  head: () => ({
    meta: [
      { title: "Pregunta de la semana: ¿qué piensan los candidatos en RD? | Enlace Laboral" },
      ...metaImagen(imagenPagina("encuestas"), "¿Pensamos igual?"), { name: "description", content: "Preguntas de 10 segundos sobre el empleo en República Dominicana: la empresa donde sueñas trabajar, la mejor entrevista de tu vida y más. Anónimas. Responde y mira qué dicen los demás." },
      { property: "og:title", content: "¿Pensamos igual? Pregunta de la semana · Enlace Laboral" },
      { property: "og:description", content: "Responde en 10 segundos y mira qué contestaron otros candidatos en RD." },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/encuestas" }],
  }),
  component: Pagina,
});

const NO_PEDIMOS = ["Tu nombre", "Tu correo", "Tu teléfono"];

function Pagina() {
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);

  return (
    <div ref={raiz} className="min-h-screen bg-background text-foreground">
      <Header />
      <main>
        <EncuestaJuego />

        <section aria-labelledby="t-mas" className="px-4 pt-14 sm:px-6 md:pt-20">
          <div className="mx-auto max-w-6xl">
            <h2 id="t-mas" className="font-display text-3xl font-extrabold tracking-tight text-[#0a2f5c] md:text-4xl">Sigue jugando</h2>
            <div data-fx-seen className="fx-cards mt-6 grid gap-5 md:grid-cols-2">
              <div className="fx-flip">
                <Link to="/duelo" className="fx-tilt group flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-[#061a36] text-white">
                  <span aria-hidden="true" className="relative flex h-44 items-center justify-center gap-4 overflow-hidden bg-[linear-gradient(105deg,#1d6ff2_50%,#ffd84d_50.2%)]">
                    <span className="enc-lado enc-lado-a grid size-24 place-items-center rounded-3xl bg-white text-[#1557c4]"><Building2 className="size-11" /></span>
                    <span className="grid size-14 place-items-center rounded-full bg-[#061a36] font-display text-lg font-extrabold text-white">VS</span>
                    <span className="enc-lado enc-lado-b grid size-24 place-items-center rounded-3xl bg-white text-[#8a6100]"><Factory className="size-11" /></span>
                  </span>
                  <span className="flex flex-1 items-end justify-between gap-4 p-6">
                    <span><span className="block font-display text-2xl font-extrabold">Duelo de empresas</span><span className="mt-1 block text-white/85">Dos empresas, un toque: ¿dónde prefieres trabajar?</span></span>
                    <ArrowRight className="size-6 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </Link>
              </div>
              <div className="fx-flip" style={{ animationDelay: "110ms" }}>
                <Link to="/empresas-sonadas" className="fx-tilt group flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-[#ffd84d] text-[#061a36]">
                  <span aria-hidden="true" data-scrub className="enc-podio flex h-44 items-end justify-center gap-2 px-8 font-display text-3xl font-extrabold text-white">
                    <span className="grid h-24 w-24 place-items-center rounded-t-2xl bg-[#1d6ff2]" style={{ "--i": 1 } as React.CSSProperties}>2</span>
                    <span className="grid h-36 w-24 place-items-center rounded-t-2xl bg-[#061a36]" style={{ "--i": 2 } as React.CSSProperties}>1</span>
                    <span className="grid h-16 w-24 place-items-center rounded-t-2xl bg-[#0f7a43]" style={{ "--i": 0 } as React.CSSProperties}>3</span>
                  </span>
                  <span className="flex flex-1 items-end justify-between gap-4 bg-[#fff6c7] p-6">
                    <span><span className="block font-display text-2xl font-extrabold">Empresas donde RD sueña trabajar</span><span className="mt-1 block">El ranking que arman los candidatos con sus votos.</span></span>
                    <ArrowRight className="size-6 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="t-anonimo" className="px-4 py-14 sm:px-6 md:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-6 md:grid-cols-2 md:gap-14">
            <div>
              <h2 id="t-anonimo" className="font-display text-3xl font-extrabold tracking-tight text-[#0a2f5c] md:text-4xl">Es anónimo de verdad</h2>
              <p className="mt-3 max-w-md text-muted-foreground">Solo pedimos nombres de empresas, nunca de personas. Los resultados reflejan a quienes usan Enlace Laboral. <Link to="/privacidad" className="font-bold text-[#1557c4] underline">Privacidad</Link></p>
            </div>
            <div>
              <p className="font-bold text-[#0a2f5c]">Esto no te lo pedimos:</p>
              <ul data-scrub="steps" className="fx-strike mt-2 font-display text-3xl font-extrabold text-[#0a2f5c] sm:text-4xl" style={{ "--n": NO_PEDIMOS.length, "--tachado": "#1d6ff2" } as React.CSSProperties}>
                {NO_PEDIMOS.map((t, i) => <li key={t} className="py-1" style={{ "--i": i } as React.CSSProperties}><span className="ent-viejo">{t}</span></li>)}
              </ul>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
