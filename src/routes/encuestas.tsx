import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck, Trophy, Zap } from "lucide-react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { PreguntaSemana } from "@/components/site/PreguntaSemana";

export const Route = createFileRoute("/encuestas")({
  head: () => ({
    meta: [
      { title: "Pregunta de la semana: ¿qué piensan los candidatos en RD? | Enlace Laboral" },
      { name: "description", content: "Preguntas de 10 segundos sobre el empleo en República Dominicana: la empresa donde sueñas trabajar, la mejor entrevista de tu vida y más. Anónimas. Responde y mira qué dicen los demás." },
      { property: "og:title", content: "¿Pensamos igual? Pregunta de la semana · Enlace Laboral" },
      { property: "og:description", content: "Responde en 10 segundos y mira qué contestaron otros candidatos en RD." },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/encuestas" }],
  }),
  component: Pagina,
});

function Pagina() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <header className="hero-dark px-4 pb-10 pt-10 sm:px-6 md:pt-14">
        <div className="relative mx-auto max-w-3xl">
          <p className="text-sm font-bold text-[#ffd84d]">Pregunta de la semana</p>
          <h1 className="mt-1 font-display text-[2rem] font-extrabold leading-tight tracking-tight md:text-[2.6rem]">¿Pensamos igual?</h1>
          <p className="mt-3 text-white/85">Preguntas cortas sobre el trabajo en RD. Respondes en 10 segundos y al momento ves qué contestaron los demás.</p>
        </div>
      </header>
      <main className="px-4 pb-20 pt-8 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <Link to="/duelo" className="mb-3 flex items-center gap-3 rounded-2xl bg-[#061a36] p-4 font-bold text-white transition hover:-translate-y-0.5">
            <Zap className="size-6 shrink-0 text-[#ffd84d]" aria-hidden="true" />
            <span className="flex-1">Juega el Duelo de empresas: ¿dónde prefieres trabajar?</span>
            <ArrowRight className="size-5" aria-hidden="true" />
          </Link>
          <Link to="/empresas-sonadas" className="mb-6 flex items-center gap-3 rounded-2xl bg-[#fff6c7] p-4 font-bold text-[#0a2f5c] ring-1 ring-[#f0d36a] transition hover:-translate-y-0.5">
            <Trophy className="size-6 shrink-0 text-[#c98a00]" aria-hidden="true" />
            <span className="flex-1">Mira el ranking «Empresas donde RD sueña trabajar»</span>
            <ArrowRight className="size-5" aria-hidden="true" />
          </Link>
          <PreguntaSemana variante="pagina" />
          <p className="mt-8 flex items-start gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#0f7a43]" aria-hidden="true" />
            <span>Son anónimas: no pedimos tu nombre ni tu correo. Solo pedimos nombres de empresas, nunca de personas. Los resultados reflejan a quienes usan Enlace Laboral. <Link to="/privacidad" className="font-bold text-[#1557c4] underline">Privacidad</Link></span>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
