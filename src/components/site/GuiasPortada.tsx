import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import type React from "react";
import { ArrowRight, ArrowUpRight, BadgeCheck, Briefcase, FileText, HandCoins, MessagesSquare, Send, Sprout } from "lucide-react";

import { Capitulo } from "@/components/site/Capitulo";
import { consejosPortada } from "@/lib/guias";

// Cada tema de guía con su ícono y su color: las tarjetas se escanean de un vistazo.
const TEMA_GUIA: Record<string, { I: typeof FileText; c: string }> = {
  CV: { I: FileText, c: "#1d6ff2" },
  Aplicar: { I: Send, c: "#0ea5b7" },
  Entrevista: { I: MessagesSquare, c: "#7c5cf0" },
  Oferta: { I: HandCoins, c: "#0f7a43" },
  "Primer empleo": { I: Sprout, c: "#e08a00" },
  Salida: { I: Briefcase, c: "#64748b" },
};

/**
 * Sección «Guías» de la portada (catálogo de efectos de Kim, 7 dic 2026). Mismo alto que antes.
 * - Fondo: luces suaves que se mueven + rejilla de puntos.
 * - Título: la palabra «búsqueda» se subraya a mano al entrar.
 * - Cita: aro de luz que gira alrededor de la foto y las palabras se encienden una a una.
 * - Tarjetas: se voltean al entrar, se inclinan con el cursor, foco de luz del color del tema,
 *   número grande de fondo y flecha que gira.
 * Sin JavaScript o con movimiento reducido todo se ve completo y quieto.
 */
export function GuiasPortada({ n, cita, firma }: { n: number; cita: string; firma: string }) {
  const raiz = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const marcas = [...el.querySelectorAll<HTMLElement>("[data-gp-ver]")];
    el.classList.add("gp-anim");
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-seen"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -10% 0px", threshold: 0.15 });
    marcas.forEach((m) => io.observe(m));
    return () => io.disconnect();
  }, []);

  const mover = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    const c = e.currentTarget, r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    c.style.setProperty("--ry", `${((x - 0.5) * 9).toFixed(2)}deg`);
    c.style.setProperty("--rx", `${((0.5 - y) * 9).toFixed(2)}deg`);
    c.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    c.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
  };
  const soltar = (e: React.PointerEvent<HTMLAnchorElement>) => {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  };

  const palabras = cita.split(/\s+/).filter(Boolean);

  return (
    <section ref={raiz} className="gp cv-auto relative isolate overflow-hidden bg-surface pt-14 pb-[3.25rem] sm:pt-16 sm:pb-[3.75rem]">
      {/* Luces de fondo y rejilla de puntos (decoración) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="gp-puntos absolute inset-0" />
        <div className="fx-blob absolute -left-24 top-6 size-[26rem] rounded-full bg-[#1d6ff2]/[0.13] blur-[90px]" />
        <div className="fx-blob absolute -right-20 bottom-0 size-[24rem] rounded-full bg-[#7c5cf0]/[0.12] blur-[90px] [animation-delay:-6s]" />
        <div className="fx-blob absolute left-1/2 top-1/3 size-[18rem] rounded-full bg-[#e08a00]/[0.08] blur-[90px] [animation-delay:-11s]" />
      </div>

      <div className="mx-auto max-w-[75rem] px-4 sm:px-6">
        <div className="flex items-end justify-between gap-3">
          <div data-gp-ver>
            <Capitulo n={n}>Guías</Capitulo>
            <h2 className="titulo-seccion mt-3">
              Consejos para tu{" "}
              <span className="relative inline-block whitespace-nowrap">
                búsqueda
                <svg aria-hidden="true" viewBox="0 0 300 18" preserveAspectRatio="none" className="gp-subrayado absolute -bottom-1.5 left-0 h-[0.32em] w-full overflow-visible">
                  <path d="M3 13C60 5 140 2 297 8" fill="none" stroke="url(#gp-grad)" strokeWidth="6" strokeLinecap="round" />
                  <defs><linearGradient id="gp-grad" x1="0" x2="1"><stop offset="0" stopColor="#1d6ff2" /><stop offset=".55" stopColor="#7c5cf0" /><stop offset="1" stopColor="#e08a00" /></linearGradient></defs>
                </svg>
              </span>
            </h2>
          </div>
          <Link to="/recursos" className="gp-vertodos group inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-bold text-primary">
            Ver todos <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        <figure data-gp-ver className="gp-cita relative mt-4 flex items-center gap-3 overflow-hidden rounded-2xl px-4 py-3">
          <span className="gp-aro relative shrink-0 rounded-full">
            {/* Una cara real junto al consejo le da más credibilidad que un ícono de comillas. */}
            <img src="/img/kimberly-contreras.jpg" alt="" width={44} height={44} loading="lazy" decoding="async" className="relative size-11 rounded-full object-cover ring-2 ring-white" />
            <BadgeCheck aria-hidden="true" className="absolute -bottom-1 -right-1 size-[18px] rounded-full bg-white fill-[#1d6ff2] text-white" />
          </span>
          <div className="relative min-w-0">
            <blockquote className="gp-palabras text-sm leading-relaxed">
              {palabras.map((p, i) => <span key={i} style={{ "--i": i } as React.CSSProperties}>{p} </span>)}
            </blockquote>
            <figcaption className="mt-1 text-xs text-muted-foreground">{firma}</figcaption>
          </div>
          <span aria-hidden="true" className="gp-comilla pointer-events-none absolute -top-6 right-3 select-none font-serif text-[7rem] leading-none">”</span>
        </figure>
      </div>

      <div className="gp-carril mx-auto mt-2 max-w-[75rem] snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 pt-2 pb-3 sm:scroll-px-6 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
        <div data-gp-ver className="gp-tarjetas grid auto-cols-[78%] grid-flow-col gap-3 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-2 lg:grid-cols-4">
          {consejosPortada.map((c, i) => {
            const tema = TEMA_GUIA[c.categoria] ?? TEMA_GUIA.CV!;
            const I = tema.I;
            return (
              <Link key={c.id} to="/recursos" hash={c.id} onPointerMove={mover} onPointerLeave={soltar}
                style={{ "--tema": tema.c, animationDelay: `${120 + i * 110}ms` } as React.CSSProperties}
                className="gp-tarjeta group relative flex snap-start flex-col overflow-hidden rounded-2xl bg-background p-4 pt-5">
                <span aria-hidden="true" className="gp-barra absolute inset-x-0 top-0 h-1" />
                <span aria-hidden="true" className="gp-num pointer-events-none absolute -bottom-5 right-2 select-none font-[family-name:var(--font-display)] text-[5.5rem] font-extrabold leading-none">{String(i + 1).padStart(2, "0")}</span>
                <span aria-hidden="true" className="gp-flecha absolute right-3 top-4 grid size-7 place-items-center rounded-full"><ArrowUpRight className="size-4" /></span>
                <span className="relative flex items-center gap-2 pr-8 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  <span className="gp-ico grid size-7 place-items-center rounded-lg"><I className="size-4" aria-hidden="true" /></span>
                  {c.categoria} · {c.minutos} min
                </span>
                <h3 className="relative mt-1.5 text-[15px] font-bold leading-snug transition-colors duration-300 group-hover:text-[var(--tema)]">{c.titulo}</h3>
                <p className="relative mt-1.5 line-clamp-2 text-sm text-muted-foreground">{c.resumen}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
