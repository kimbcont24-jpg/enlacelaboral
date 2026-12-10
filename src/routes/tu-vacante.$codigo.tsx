import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, Building2, CheckCircle2, Eye, Heart, Inbox, Linkedin, Loader2, MapPin, Send, ShieldCheck, Sparkles, Users } from "lucide-react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { supabase } from "@/integrations/supabase/client";
import { LINKEDIN_PAGINA } from "@/lib/avisos-reclutadores";
import { slug as slugDe } from "@/lib/empleos";
import { guardarReclamo } from "@/lib/motivar-empresas";

/**
 * /tu-vacante/<codigo> (9 dic 2026): a donde llega el reclutador que avisamos por LinkedIn.
 * Ve su vacante publicada y sus visitas, y tres caminos: seguir la página, publicar gratis directo, reclamar su empresa.
 * Cada toque queda medido (`aviso_evento`) para el panel «Avisos a reclutadores».
 */

type Datos = { nombre: string; empresa: string | null; vacantes: { id: string; t: string; p: string | null; abierta: boolean; vi: number }[] };
const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;

export const Route = createFileRoute("/tu-vacante/$codigo")({
  head: () => ({
    meta: [
      { title: "Tu vacante ya está en Enlace Laboral" },
      { name: "description", content: "Compartimos tu vacante en Enlace Laboral RD para que llegue a más talento. Publica tus próximas vacantes gratis." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Pagina,
});

function Pagina() {
  const { codigo } = Route.useParams();
  const [d, setD] = useState<Datos | null | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    void rpc("aviso_landing", { p_codigo: codigo }).then(({ data }) => { if (vivo) setD((data as Datos) ?? null); });
    return () => { vivo = false; };
  }, [codigo]);
  const evento = (tipo: string) => { void rpc("aviso_evento", { p_codigo: codigo, p_tipo: tipo }); };

  if (d === undefined) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="size-6 animate-spin text-primary" /></div>;

  const vistas = d?.vacantes.reduce((s, v) => s + v.vi, 0) ?? 0;
  const empresa = d?.empresa ?? null;
  const reclamar = () => { if (empresa) guardarReclamo(slugDe(empresa), empresa); evento("reclamar"); };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <header className="hero-dark px-4 pb-12 pt-10 sm:px-6 md:pt-14">
        <div className="relative mx-auto max-w-3xl">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-[#ffd84d]"><Sparkles className="size-3.5" /> Para quienes reclutan en RD</p>
          <h1 className="mt-3 font-display text-[2rem] font-extrabold leading-tight tracking-tight md:text-[2.7rem]">
            {d ? <>¡Hola, {d.nombre}! Tu vacante ya está llegando a más talento</> : "Publica tus vacantes gratis en Enlace Laboral"}
          </h1>
          <p className="mt-3 max-w-2xl text-white/85">
            {d ? "La compartimos gratis en Enlace Laboral, la plataforma de empleo dominicana con información clara: salario, lugar y cómo aplicar a la vista." : "Conectamos a empresas con talento real en República Dominicana, sin costo para publicar."}
          </p>
          {d && vistas > 0 && (
            <p className="mt-5 inline-flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
              <Eye className="size-6 text-[#ffd84d]" />
              <span><b className="font-display text-3xl tabular-nums">{vistas.toLocaleString("es-DO")}</b> <span className="text-white/85">{vistas === 1 ? "persona la ha visto" : "personas la han visto"} en Enlace</span></span>
            </p>
          )}
        </div>
      </header>

      <main className="px-4 pb-20 sm:px-6">
        <div className="relative z-10 mx-auto -mt-6 max-w-3xl space-y-5">
          {d && d.vacantes.length > 0 && (
            <section className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-6">
              <h2 className="font-display text-lg font-bold">{d.vacantes.length === 1 ? "Tu vacante en Enlace" : "Tus vacantes en Enlace"}</h2>
              <ul className="mt-3 space-y-2">
                {d.vacantes.map((v) => (
                  <li key={v.id}>
                    <Link to="/vacantes/$id" params={{ id: v.id }} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background p-3 hover:border-primary">
                      <span className="min-w-0">
                        <span className="block truncate font-bold">{v.t}</span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">{v.p && <><MapPin className="size-3" />{v.p} · </>}{v.abierta ? "Publicada" : "Cerrada"}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1 text-sm font-bold tabular-nums text-[#1557c4]"><Eye className="size-4" />{v.vi}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="grid gap-3 md:grid-cols-3">
            <a href={LINKEDIN_PAGINA} target="_blank" rel="noopener noreferrer" onClick={() => evento("seguir")}
              className="group flex flex-col rounded-3xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-[#0a66c2] hover:shadow-md">
              <span className="grid size-11 place-items-center rounded-2xl bg-[#0a66c2] text-white"><Linkedin className="size-5" /></span>
              <h3 className="mt-3 font-display text-lg font-bold leading-tight">Síguenos en LinkedIn</h3>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">Salarios del mercado, tendencias de empleo en RD y las vacantes que compartimos cada día.</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-extrabold text-[#0a66c2]">Seguir la página <ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
            </a>
            <Link to="/auth" search={{ modo: "registro", ...(empresa ? { empresa } : {}) }} onClick={() => evento("publicar")}
              className="group flex flex-col rounded-3xl border-2 border-[#1d6ff2] bg-gradient-to-br from-[#eef4ff] to-white p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="grid size-11 place-items-center rounded-2xl bg-[#1d6ff2] text-white"><Send className="size-5" /></span>
              <h3 className="mt-3 font-display text-lg font-bold leading-tight">Publica gratis, directo</h3>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">Recibe a quien aplica en tu propio panel, con filtros y un tablero para tu proceso. Sin costo.</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-extrabold text-[#1557c4]">Crear cuenta gratis <ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
            </Link>
            {empresa ? (
              <Link to="/empresa/$id" params={{ id: slugDe(empresa) }} onClick={reclamar}
                className="group flex flex-col rounded-3xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-[#0f7a43] hover:shadow-md">
                <span className="grid size-11 place-items-center rounded-2xl bg-[#0f7a43] text-white"><BadgeCheck className="size-5" /></span>
                <h3 className="mt-3 font-display text-lg font-bold leading-tight">Reclama el perfil de {empresa}</h3>
                <p className="mt-1 flex-1 text-sm text-muted-foreground">Pon el logo, las fotos y los beneficios, y responde las opiniones. Es gratis para Gestión Humana.</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-extrabold text-[#0f7a43]">Ver y reclamar el perfil <ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
              </Link>
            ) : (
              <Link to="/empresas" onClick={() => evento("reclamar")}
                className="group flex flex-col rounded-3xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-[#0f7a43] hover:shadow-md">
                <span className="grid size-11 place-items-center rounded-2xl bg-[#0f7a43] text-white"><Building2 className="size-5" /></span>
                <h3 className="mt-3 font-display text-lg font-bold leading-tight">Muestra tu marca empleadora</h3>
                <p className="mt-1 flex-1 text-sm text-muted-foreground">Las empresas con perfil completo reciben candidatos que ya saben a dónde llegan.</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-extrabold text-[#0f7a43]">Ver cómo funciona <ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
              </Link>
            )}
          </section>

          <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold">¿Por qué publicar en Enlace?</h2>
            <ul className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <li className="flex gap-2"><Inbox className="mt-0.5 size-4 shrink-0 text-[#1d6ff2]" /> Las aplicaciones llegan ordenadas a tu panel, no perdidas entre correos.</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#1d6ff2]" /> Preguntas de filtro: ves primero a quien cumple lo que buscas.</li>
              <li className="flex gap-2"><Users className="mt-0.5 size-4 shrink-0 text-[#1d6ff2]" /> Tus vacantes salen también en nuestras redes y canales.</li>
              <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#1d6ff2]" /> Sello de empresa verificada: más confianza, más candidatos.</li>
            </ul>
          </section>

          <p className="flex items-start gap-2 rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">
            <Heart className="mt-0.5 size-4 shrink-0 text-[#1d6ff2]" />
            <span>Compartimos vacantes públicas para que más personas encuentren empleo. Si prefieres que retiremos la tuya, <Link to="/contacto" onClick={() => evento("retirar")} className="font-bold text-[#1557c4] underline">escríbenos aquí</Link> y la quitamos.</span>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
