import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Building2, Crown, Loader2, MessageCircle, ShieldCheck, Sparkles, Trophy, Users } from "lucide-react";

import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { PreguntaSemana } from "@/components/site/PreguntaSemana";
import { cargarRanking, pct, type Ranking } from "@/lib/encuestas";
import { SITIO } from "@/lib/vacantes";

/**
 * «Empresas donde RD sueña trabajar»: ranking que se activa solo cuando la pregunta llega a su mínimo
 * de respuestas (y al menos 5 empresas distintas). Antes de eso no se muestra ningún nombre:
 * solo cuántos votos van y la invitación a votar. Mismo esquema para «Mejor experiencia de entrevista».
 */

const AÑO = new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0);
const MEDALLA = ["#f5a700", "#9aa6b8", "#c9763a"] as const;

export const Route = createFileRoute("/empresas-sonadas")({
  head: () => {
    const title = `Empresas donde RD sueña trabajar ${AÑO} · Ranking de candidatos | Enlace Laboral`;
    const desc = "El ranking de las empresas dominicanas donde más candidatos sueñan trabajar, y dónde vivieron la mejor entrevista. Votado por candidatos reales de Enlace Laboral. Anónimo.";
    return { meta: [{ title }, ...metaImagen(imagenPagina("empresas-sonadas"), "¿Dónde sueña trabajar RD?"), { name: "description", content: desc }, { property: "og:title", content: `¿Dónde sueña trabajar RD? · Ranking ${AÑO}` }, { property: "og:description", content: desc }], links: [{ rel: "canonical", href: `${SITIO}/empresas-sonadas` }] };
  },
  component: Pagina,
});

function Pagina() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <header className="hero-dark px-4 pb-12 pt-10 sm:px-6 md:pt-14">
        <div className="relative mx-auto max-w-4xl">
          <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#ffd84d]"><Trophy className="size-4" aria-hidden="true" /> Ranking {AÑO} · votado por candidatos</p>
          <h1 className="mt-1 font-display text-[2rem] font-extrabold leading-tight tracking-tight md:text-[2.8rem]">Empresas donde RD sueña trabajar</h1>
          <p className="mt-3 max-w-2xl text-white/85">No lo decide una revista ni la empresa: lo deciden las personas que buscan empleo en Enlace Laboral. Cada quien vota una vez y de forma anónima.</p>
        </div>
      </header>
      <main className="px-4 pb-20 pt-8 sm:px-6">
        <div className="mx-auto grid max-w-4xl gap-10">
          <Bloque slug="empresa-sonada" titulo="¿En qué empresa sueñan trabajar?" Icono={Crown} />
          <Bloque slug="mejor-entrevista" titulo="Mejor experiencia de entrevista" Icono={Sparkles} sub="Empresas donde los candidatos vivieron la mejor entrevista de su vida." />

          <Link to="/duelo" className="group flex flex-wrap items-center gap-4 rounded-3xl bg-[#061a36] p-6 text-white transition hover:-translate-y-0.5 sm:p-8">
            <span aria-hidden="true" className="grid size-16 place-items-center rounded-2xl bg-[linear-gradient(105deg,#1d6ff2_50%,#ffd84d_50.2%)]"><span className="grid size-9 place-items-center rounded-full bg-[#061a36] font-display text-xs font-extrabold">VS</span></span>
            <span className="min-w-0 flex-1"><span className="block font-display text-2xl font-extrabold">Duelo de empresas</span><span className="text-white/75">Dos empresas, un toque. Juega 10 duelos y mira si el país piensa igual que tú.</span></span>
            <span className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#0a2f5c] group-hover:bg-[#ffd84d]">Jugar <ArrowRight className="size-4" aria-hidden="true" /></span>
          </Link>

          <section className="rounded-3xl bg-[#0a2f5c] p-6 text-white sm:p-8">
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#ffd84d]"><Building2 className="size-4" aria-hidden="true" /> ¿Trabajas en una de estas empresas?</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold">Ser elegida por los candidatos es tu mejor carta de presentación</h2>
            <p className="mt-2 text-white/80">Crea la cuenta de tu empresa gratis, completa tu marca empleadora y publica tus vacantes donde la gente ya te está buscando.</p>
            <Link to="/empresas" className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 text-sm font-extrabold text-[#0a2f5c] transition hover:-translate-y-0.5">Publicar como empresa <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </section>

          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#0f7a43]" aria-hidden="true" />
            <span>Cómo se arma: cada persona vota una sola vez por pregunta, sin dar su nombre. Los nombres de empresa se revisan antes de contar. El ranking aparece cuando hay suficientes votos para que sea justo. Refleja a quienes usan Enlace Laboral, no a todo el país. <Link to="/encuestas" className="font-bold text-[#1557c4] underline">Más preguntas</Link></span>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Bloque({ slug, titulo, sub, Icono }: { slug: string; titulo: string; sub?: string; Icono: typeof Crown }) {
  const [r, setR] = useState<Ranking | null | undefined>(undefined);
  const cargar = useCallback(() => { void cargarRanking(slug).then(setR); }, [slug]);
  useEffect(() => { cargar(); }, [cargar]);

  if (r === undefined) return <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>;
  if (r === null) return null;

  const compartir = `https://wa.me/?text=${encodeURIComponent(`${titulo} · Ranking ${AÑO} votado por candidatos dominicanos: ${SITIO}/empresas-sonadas`)}`;

  return (
    <section aria-labelledby={`t-${slug}`}>
      <h2 id={`t-${slug}`} className="flex items-center gap-2 font-display text-2xl font-extrabold text-[#0a2f5c] sm:text-[1.7rem]"><Icono className="size-6 text-[#f5a700]" aria-hidden="true" /> {titulo}</h2>
      {sub && <p className="mt-1 text-muted-foreground">{sub}</p>}

      {r.listo ? (
        <>
          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {r.items.slice(0, 3).map((i, k) => (
              <li key={i.t} className={`relative flex flex-col items-center rounded-3xl bg-white p-5 text-center shadow-[0_20px_40px_-28px_rgba(10,47,92,.6)] ring-1 ring-[#d6e4fa] ${k === 0 ? "sm:-mt-3 sm:pb-7" : ""}`}>
                <span className="grid size-9 place-items-center rounded-full font-display text-sm font-extrabold text-white" style={{ background: MEDALLA[k] }}>{k + 1}</span>
                <EmpresaAvatar nombre={i.t} className="mt-3 size-14 text-2xl" />
                <p className="mt-2 font-extrabold leading-tight text-[#0a2f5c]">{i.t}</p>
                <p className="mt-1 text-sm font-semibold text-muted-foreground">{pct(i.n, r.total)} % de los votos</p>
              </li>
            ))}
          </ol>
          {r.items.length > 3 && (
            <ol start={4} className="mt-4 grid gap-1.5">
              {r.items.slice(3).map((i, k) => (
                <li key={i.t} className="relative overflow-hidden rounded-xl bg-[#f2f6fc]">
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-[#d4e3fb]" style={{ width: `${Math.max(2, (i.n / r.items[0]!.n) * 100)}%` }} />
                  <span className="relative flex justify-between gap-3 px-4 py-2.5 text-sm"><span className="truncate font-semibold text-[#0a2f5c]"><span className="mr-2 text-muted-foreground">{k + 4}.</span>{i.t}</span><span className="shrink-0 font-extrabold tabular-nums text-[#0a2f5c]">{pct(i.n, r.total)} %</span></span>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Users className="size-4" aria-hidden="true" /> {r.total.toLocaleString("es-DO")} votos · {r.empresas.toLocaleString("es-DO")} empresas mencionadas</span>
            <a href={compartir} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-bold text-[#0f7a43] hover:underline"><MessageCircle className="size-4" aria-hidden="true" /> Compartir el ranking</a>
          </div>
          {r.activa && <PreguntaSemana slug={slug} onRespondida={cargar} className="mt-6" />}
        </>
      ) : (
        <div className="mt-5 grid gap-5 md:grid-cols-[1fr_1.3fr] md:items-start">
          <div className="rounded-3xl border-2 border-dashed border-[#bcd3f7] bg-[#f6f9ff] p-6">
            <p className="font-display text-lg font-extrabold text-[#0a2f5c]">El ranking se está armando</p>
            <p className="mt-1 text-sm text-muted-foreground">Lo mostramos cuando haya {r.minimo} votos y al menos 5 empresas distintas, para que sea justo.</p>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#dbe6f7]" role="progressbar" aria-valuemin={0} aria-valuemax={r.minimo} aria-valuenow={Math.min(r.total, r.minimo)} aria-label="Votos reunidos">
              <div className="h-full rounded-full bg-[#ffd84d] transition-[width] duration-700" style={{ width: `${Math.min(100, (r.total / r.minimo) * 100)}%` }} />
            </div>
            <p className="mt-2 text-sm font-bold text-[#0a2f5c]">Van {r.total} de {r.minimo} votos</p>
            <a href={compartir} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#0f7a43] hover:underline"><MessageCircle className="size-4" aria-hidden="true" /> Invita a alguien a votar</a>
          </div>
          {r.activa && <PreguntaSemana slug={slug} onRespondida={cargar} />}
        </div>
      )}
    </section>
  );
}
