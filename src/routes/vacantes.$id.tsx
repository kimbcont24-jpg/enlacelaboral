import { clienteSinNombre } from "@/lib/directorio-empresas";
import { EspacioMarca } from "@/components/site/EspacioMarca";
import { InsigniaVacante } from "@/components/insignias/InsigniaVacante";
import { CalificacionCorta } from "@/components/empresa/CalificacionCorta";
import { viaAplicar } from "@/lib/mensajes";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { VacanteNoDisponible } from "@/components/site/VacanteNoDisponible";
import { MIN_RANGO, pesos, useReferenciaSalario } from "@/lib/radar-salarial";
import { supabase } from "@/integrations/supabase/client";
import { BadgeCheck, Briefcase, Building2, CalendarClock, CalendarDays, Calculator, ArrowLeft, CheckCircle2, ChevronRight, Circle, ExternalLink, FileText, GraduationCap, Image as ImageIcon, Layers, Link2, Mail, MapPin, MessageCircle, Mic, Monitor, Radar, ShieldCheck, Sparkles, TrendingUp, Handshake, UserSearch } from "lucide-react";

import { AdminAcciones } from "@/components/site/AdminAcciones";
import { EscucharVacante } from "@/components/site/EscucharVacante";
import { abrirNexa, contextoNexa } from "@/lib/nexa-contexto";
import { CercaDeTi } from "@/components/site/CercaDeTi";
import { InclusionBloque } from "@/components/site/InclusionPills";
import { useApply } from "@/components/site/apply-context";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { deLaEmpresa, enlaceAplicar, fetchVacante, jobPostingLd, SITIO, type Vacante } from "@/lib/vacantes";
import { useParecidas } from "@/lib/parecidas";
import { claridad } from "@/lib/claridad";
import { slug } from "@/lib/empleos";
import { cierreDe, diasRestantes, esNueva, nivelDe, venceTexto, verificacion, yaVencio } from "@/lib/claridad";
import { BotonGuardar, ChipLinkedIn, ClaridadPill, SelloReclutador } from "@/components/site/JobCard";
import { VacanteTarjeta } from "@/components/site/VacanteTarjeta";
import { senalesEmpresa, useEmpresaPublica } from "@/lib/empresa-publica";
import { sectorVisible } from "@/lib/estetica";
import { AlertaForm } from "@/components/site/AlertaForm";
import { ChipEstado } from "@/components/site/SelloEstado";
import { esSectorPublico, esVacantePublica } from "@/lib/colecciones";
import { CompartirBoton } from "@/components/site/CompartirBoton";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { CanalWhatsApp } from "@/components/site/CanalWhatsApp";
import { InvitaBanco } from "@/components/site/InvitaBanco";
import { SigueInstagram } from "@/components/site/SigueInstagram";
import { BotonReportar, ReportarVacante } from "@/components/site/ReportarVacante";
import { imagenDeVacante } from "@/lib/og-meta";
import { registrarVista } from "@/lib/vistas";
import { ContactoDirecto, tieneContactoDirecto } from "@/components/site/ContactoDirecto";
import { revisarVacante } from "@/lib/inclusion";
import { empresaOculta, esParticular, nombreEmpresa, parrafos, presentar } from "@/lib/presentar";
import { Beneficios, Funciones, Lugares, Notas, PasosAplicar, Requisitos, Seccion, SeccionTitulo, Vigencia } from "@/components/site/VacanteSecciones";
import { useAhora } from "@/lib/reloj";
import { UnDia } from "@/components/site/UnDia";

export const Route = createFileRoute("/vacantes/$id")({
  loader: async ({ params }) => {
    // Lo que suele hacerse en cada oficio. Las guías no viajan con la página: llega solo la de esta vacante. Se piden a la vez para no sumar espera.
    const guias = import("@/lib/dia-a-dia").catch(() => null);
    const job = await fetchVacante(params.id);
    if (!job) throw notFound();
    return { job, dia: (await (await guias)?.diaDe(job).catch(() => null)) ?? null };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Vacante no disponible | Enlace Laboral" }, { name: "robots", content: "noindex" }] };
    const { job } = loaderData;
    const title = `${job.titulo} en ${job.provincia} | Enlace Laboral`;
    const desc = `${job.titulo} · ${job.empresa} · ${job.modalidad} en ${job.provincia}.${job.salario ? " " + job.salario + "." : ""}`;
    const ld = jobPostingLd(job);
    // Las «r-…» son copias de respaldo que solo salen si la base se cae: nunca se indexan (luego desaparecen y dan 404).
    const vencida = Date.now() - new Date(job.creado).getTime() > 30 * 864e5 || job.estado !== "publicada" || job.id.startsWith("r-");
    return {
      meta: [
        { title }, { name: "description", content: desc },
        { property: "og:title", content: title }, { property: "og:description", content: desc }, { property: "og:type", content: "website" },
        { property: "og:url", content: `${SITIO}/vacantes/${job.id}` },
        { property: "og:image", content: imagenDeVacante(job.id) }, { property: "og:image:width", content: "1200" }, { property: "og:image:height", content: "630" }, { property: "og:image:alt", content: `Vacante: ${job.titulo} · ${job.empresa} · ${job.provincia}` },
        { name: "twitter:card", content: "summary_large_image" }, { name: "twitter:image", content: imagenDeVacante(job.id) },
        ...(vencida ? [{ name: "robots", content: "noindex" }] : []),
      ],
      links: [{ rel: "canonical", href: `${SITIO}/vacantes/${job.id}` }],
      scripts: ld && !vencida ? [{ type: "application/ld+json", children: ld }] : [],
    };
  },
  component: Detalle,
  notFoundComponent: () => <VacanteNoDisponible id={Route.useParams().id} />,
});

/** Dice con claridad qué pasa al tocar "Aplicar", según cómo recibe candidatos la empresa. */
function comoAplicar(job: Vacante): { Icono: typeof Mail; texto: string } {
  const e = enlaceAplicar(job.aplicar);
  if (!e) return { Icono: FileText, texto: "Dejas tu nombre y tu contacto en un formulario corto. Puedes incluir tu CV. No necesitas crear cuenta." };
  if (e.href.startsWith("mailto:")) return { Icono: Mail, texto: "Envías tu CV al correo de la empresa." };
  if (e.href.includes("wa.me")) return { Icono: MessageCircle, texto: "Le escribes a la empresa por WhatsApp. Te abrimos el chat." };
  return { Icono: Link2, texto: "Sigues el enlace de la empresa para aplicar en su propio sitio." };
}

/** Cuándo se comprobó que sigue abierta y de dónde sale la fecha de cierre: así nadie aplica a ciegas a una vacante vieja. */
function Confianza({ job }: { job: Vacante }) {
  const v = verificacion(job, useAhora());
  const c = cierreDe(job);
  return (
    <div className="-mt-8 flex flex-wrap gap-2 text-sm" aria-label="Estado de la vacante">
      <span title={v.quien} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold ring-1 ${v.fresca ? "bg-success/10 text-success ring-success/25" : "bg-[#fff8e1] text-[#6b4a00] ring-[#9a6b00]/25"}`}>
        <BadgeCheck className="size-4" aria-hidden="true" /> {v.texto}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 font-semibold text-muted-foreground ring-1 ring-border">
        <CalendarClock className="size-4" aria-hidden="true" /> {c.deLaEmpresa ? "Fecha límite indicada por la empresa" : "La empresa no indicó fecha límite"}
      </span>
      {!v.fresca && <span className="w-full text-xs text-muted-foreground">Hace más de una semana que no se comprueba. Antes de ir en persona, confirma con la empresa que sigue abierta.</span>}
    </div>
  );
}

function Dato({ Icono, etiqueta, valor, alerta = false }: { Icono: typeof Mail; etiqueta: string; valor: string; alerta?: boolean }) {
  return (
    <div className="flex items-start gap-3 p-4 sm:p-5">
      <span aria-hidden="true" className="mt-0.5 hidden size-9 shrink-0 place-items-center rounded-xl sm:grid bg-secondary text-primary"><Icono className="size-[18px]" /></span>
      <div className="min-w-0">
        <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">{etiqueta}</dt>
        <dd className={`mt-1 text-[15px] font-bold leading-snug ${alerta ? "text-destructive" : ""}`}>{valor}</dd>
      </div>
    </div>
  );
}

function Sueldo({ job, texto }: { job: Vacante; texto: string }) {
  const ref = useReferenciaSalario(job);
  if (job.salarioMin <= 0) {
    return (
      <div>
        <p className="font-display text-[1.35rem] font-bold leading-tight tracking-tight text-foreground">{texto || "No lo dice la vacante"}</p>
        <p className="mt-1.5 text-sm leading-snug text-muted-foreground">{texto ? "Así lo indica la empresa." : ref ? "Pregúntalo en la entrevista. Como referencia:" : "Pregúntalo en la entrevista. Antes, mira cuánto se paga por este puesto."}</p>
        {!texto && ref && (
          <div className="mt-3 rounded-xl bg-[#1d6ff2]/[0.06] px-3.5 py-3">
            <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#1557c4]">Referencia de Enlace · no es de esta empresa</p>
            <p className="mt-1 font-display text-lg font-bold tabular-nums text-foreground">{ref.resumen.n >= MIN_RANGO ? `${pesos(ref.resumen.p25)} – ${pesos(ref.resumen.p75)}` : `Alrededor de ${pesos(ref.resumen.mediana)}`}<span className="text-sm font-semibold text-muted-foreground"> al mes</span></p>
            <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{ref.resumen.n >= MIN_RANGO ? "Lo más común" : "Lo del medio"} en {ref.resumen.n} vacantes parecidas con salario publicado en Enlace (últimos 12 meses).{ref.resumen.n < MIN_RANGO ? " Son pocas: tómalo solo como orientación." : ""}</p>
          </div>
        )}
      </div>
    );
  }
  const [min, max] = job.salario.split(" - ");
  return (
    <div>
      <p className="font-display text-[2.35rem] font-bold leading-none tracking-[-0.03em] text-success tabular-nums">{min}</p>
      <p className="mt-2 text-lg font-bold text-success tabular-nums">{max ? `a ${max}` : ""}<span className="text-sm font-semibold text-muted-foreground">{max ? " " : ""}al mes</span></p>
    </div>
  );
}

function Detalle() {
  // La hora con que se calculan los tiempos («hace 3 h», «Nueva»…): la de la página al conectarla; después, la real (ver lib/reloj).
  const ahora = useAhora();
  const { job, dia } = Route.useLoaderData();
  const aplicar = useApply();
  const fecha = new Date(job.creado).toLocaleDateString("es-DO", { day: "numeric", month: "short", year: "numeric" }).replace(".", "");
  const c = claridad(job);
  // Parecidas: primero misma área y misma provincia, luego misma área, luego misma provincia; con palabras del título en común suma.
  // Ya no se baja la lista completa para esto: el servidor manda solo las 4 que se muestran (ver lib/parecidas).
  const { parecidas: similares } = useParecidas(job);
  const { Icono: IconoAplicar, texto: textoAplicar } = comoAplicar(job);
  const directo = tieneContactoDirecto(job);
  const exclusiones = revisarVacante(job);
  const sinEmpresa = empresaOculta(job.empresa);
  // «Empresa ferretera (vía X)» describe al cliente: el perfil que existe es el de la consultora que publica.
  const slugPerfil = job.recluta && clienteSinNombre(job.empresa) ? slug(job.recluta) : slug(job.empresa);
  const sinPerfil = sinEmpresa || (!!job.reclutador && clienteSinNombre(job.empresa));
  const particular = !!job.particular || esParticular(job.empresa);
  const empresa = particular ? "Hogar particular" : nombreEmpresa(job.empresa);
  const urgente = diasRestantes(job, ahora) <= 5;
  const cerrada = job.estado !== "publicada";
  const vencio = !cerrada && yaVencio(job, ahora);
  const p = useMemo(() => presentar(job), [job]);
  const textos = parrafos(p.resumen);
  const primero = textos[0] && textos[0].length <= 240 && !/^para /i.test(textos[0]) ? textos[0] : "";
  const cuerpo = primero ? textos.slice(1) : textos;
  // Un resumen escrito TODO EN MAYÚSCULAS se muestra como oración normal.
  const lede = primero && primero === primero.toUpperCase() ? primero.charAt(0) + primero.slice(1).toLowerCase() : primero;
  const irAplicar = () => (directo ? document.getElementById("aplicar-directo")?.scrollIntoView({ behavior: "smooth", block: "center" }) : aplicar(job));

  // Cuenta una vista por persona y sesión, para que la empresa vea cuánta gente vio su vacante.
  useEffect(() => registrarVista(job.id, job.estado), [job.id, job.estado]);
  // Nexa sabe qué vacante se está viendo, para responder sobre ella.
  useEffect(() => { contextoNexa.vacante = job; contextoNexa.dia = dia; return () => { if (contextoNexa.vacante === job) { contextoNexa.vacante = null; contextoNexa.dia = null; } }; }, [job, dia]);
  // Llegó desde el comentario de «Avisos a reclutadores» (?av=<codigo>): se cuenta el clic.
  useEffect(() => {
    try {
      const av = new URLSearchParams(window.location.search).get("av");
      if (av && /^[a-f0-9]{7}$/.test(av)) void (supabase.rpc as unknown as (f: string, a: Record<string, unknown>) => Promise<unknown>)("aviso_evento", { p_codigo: av, p_tipo: "vacante" });
    } catch { /* sin rastreo */ }
  }, [job.id]);

  // La barra de abajo (celular) aparece solo cuando el botón grande ya no se ve.
  const botonRef = useRef<HTMLDivElement>(null);
  const [barra, setBarra] = useState(false);
  useEffect(() => {
    const el = botonRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const o = new IntersectionObserver(([e]) => setBarra(!e.isIntersecting), { threshold: 0 });
    o.observe(el);
    return () => o.disconnect();
  }, [job.id]);

  // Lo que lee «Escuchar vacante», en el orden en que alguien lo contaría.
  const oir = (titulo: string, items: string[]) => (items.length ? [`${titulo}: ${items.map((x) => x.replace(/[.;]\s*$/, "")).join(". ")}.`] : []);
  const paraOir = [
    `${job.titulo}.`,
    sinEmpresa ? "" : `Empresa: ${empresa}.`,
    `En ${job.provincia}. ${job.modalidad === "Remoto" ? "Desde casa" : job.modalidad}. ${job.tipo}.`,
    job.salarioMin > 0 ? `Sueldo: ${job.salario.replace(" - ", " a ")} al mes.` : p.salarioTexto ? `Sueldo: ${p.salarioTexto}.` : "El sueldo no está publicado.",
    ...textos, ...p.lista,
    ...oir("Funciones", p.funciones),
    ...oir("Lo que piden", [...p.imprescindibles, ...p.cualidades]),
    ...oir("Suma si tienes", p.suman),
    ...oir("Ofrecen", p.ofrece),
    cerrada ? "Esta vacante ya se cerró." : `Cómo aplicar: ${textoAplicar}`,
    "Recuerda: aplicar es gratis. Nadie debe cobrarte por un empleo.",
  ];

  const chips = [
    { I: MapPin, t: job.provincia },
    { I: Monitor, t: job.modalidad === "Remoto" ? "Desde casa" : job.modalidad },
    { I: Briefcase, t: job.tipo },
    ...(job.experiencia && job.experiencia !== "No indica" ? [{ I: GraduationCap, t: job.experiencia === "Sin experiencia" ? "Sin experiencia" : `Experiencia: ${job.experiencia}` }] : []),
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <section className="hero-dark pb-20 pt-6 lg:pb-28 lg:pt-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <nav aria-label="Ruta" className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-white/70">
            <Link to="/vacantes" className="inline-flex items-center gap-1.5 rounded-lg py-1 hover:text-white"><ArrowLeft className="size-4" aria-hidden="true" /> Vacantes</Link>
            <ChevronRight className="size-3.5 opacity-60" aria-hidden="true" />
            <Link to="/vacantes" search={{ area: job.area }} className="py-1 hover:text-white">{job.area}</Link>
          </nav>
          <div className="entra mt-6 lg:max-w-[calc(66.666%-1.5rem)]">
            <div className="flex items-center gap-4 sm:gap-5">
              <EmpresaAvatar nombre={job.empresa} claro className="size-20 text-4xl sm:size-28 sm:text-6xl" />
              <div className="min-w-0">
                <p className="line-clamp-2 text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                  {sinPerfil ? empresa : <Link to="/empresa/$id" params={{ id: slugPerfil }} className="underline-offset-4 hover:underline">{empresa}</Link>}
                </p>
                {!sinPerfil && <CalificacionCorta slug={slugPerfil} />}
                {esVacantePublica(job) && (
                  <div className="mt-1.5 text-sm text-white/80">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1"><Link to="/empleos/$slug" params={{ slug: "sector-publico" }} className="hover:brightness-95"><ChipEstado oscuro texto="Vacante pública" /></Link><span>Institución del Estado dominicano</span></p>
                  </div>
                )}
                {job.recluta && (
                  <div className="mt-1.5 text-sm text-white/80">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <Link to="/consultoras" className="inline-flex items-center gap-1 rounded-full bg-[#d9c8ff] px-2.5 py-0.5 text-xs font-extrabold text-[#2a1a4f] hover:brightness-95"><UserSearch className="size-3.5" aria-hidden="true" /> Consultora de reclutamiento</Link>
                      {slug(job.recluta) !== slug(job.empresa) && <span>Recluta <Link to="/empresa/$id" params={{ id: slug(job.recluta) }} className="font-bold text-white underline underline-offset-4">{job.recluta}</Link></span>}
                    </p>
                    {sinEmpresa && <p className="mt-1 text-xs text-white/70">La consultora recluta para un cliente suyo. Pregúntale qué empresa es antes de la entrevista.</p>}
                  </div>
                )}
                {job.reclutador && (
                  <div className="mt-1.5 text-sm text-white/80">
                    <p><SelloReclutador oscuro /></p>
                    <p className="mt-1 text-xs text-white/70">Es de una persona que recluta por su cuenta. La compartió en su perfil profesional de LinkedIn. {job.fuenteUrl && <a href={job.fuenteUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-bold text-white underline underline-offset-2">Ver su perfil</a>}</p>
                  </div>
                )}
                {particular && (
                  <div className="mt-1 text-sm text-white/80">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <Link to="/directo" className="inline-flex items-center gap-1 rounded-full bg-[#ffd84d] px-2 py-0.5 text-xs font-extrabold text-[#0a2f5c] hover:brightness-95"><Handshake className="size-3.5" aria-hidden="true" /> Enlace Directo</Link>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#7ee2a8]/15 px-2 py-0.5 text-xs font-bold text-[#7ee2a8]" title="Enlace Laboral confirmó el contacto de quien ofrece el trabajo antes de publicar. No es una recomendación."><BadgeCheck className="size-3.5" aria-hidden="true" /> Contacto confirmado por Enlace</span>
                    </p>
                    <p className="mt-1 text-xs text-white/70">Es de una familia o persona, no de una empresa. Confirmamos su contacto antes de publicarla y reservamos su nombre y dirección por privacidad.</p>
                  </div>
                )}
                {sinEmpresa && !particular && !job.recluta && !job.reclutador && (
                  <div className="mt-1 text-sm text-white/80">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {job.confidencial && [job.confidencial.sector, job.confidencial.tamano].filter(Boolean).join(" · ")}
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#7ee2a8]/15 px-2 py-0.5 text-xs font-bold text-[#7ee2a8]" title="Enlace Laboral sabe qué empresa contrata y validó que es real antes de publicar. No es una recomendación de la empresa."><BadgeCheck className="size-3.5" aria-hidden="true" /> Empresa real verificada por Enlace</span>
                    </p>
                    <p className="mt-1 text-xs text-white/70">Antes de publicar, validamos que es una empresa real. Solo reservamos su nombre por privacidad.</p>
                  </div>
                )}
                <p className="mt-0.5 text-sm text-white/70">{p.gestor && p.gestor !== job.empresa ? `Gestionada por ${p.gestor} · ` : ""}{deLaEmpresa(job) ? "Publicada" : "Compartida por Enlace"} {job.publicado}</p>
              </div>
            </div>
            {cerrada && (
              <div role="status" className="mt-5 rounded-2xl border border-white/30 bg-white/10 px-4 py-3 text-sm text-white">
                <p className="font-extrabold">Esta vacante ya se cerró</p>
                <p className="mt-0.5 text-white/80">Ya no se reciben candidatos para este puesto. Te dejamos vacantes abiertas parecidas.</p>
                <Link to="/vacantes" search={{ area: job.area }} className="mt-2 inline-block font-bold text-[#ffd84d] underline-offset-4 hover:underline">Ver vacantes abiertas de {job.area}</Link>
              </div>
            )}
            {vencio && (
              <div role="status" className="mt-5 rounded-2xl border border-[#ffd84d]/50 bg-[#ffd84d]/15 px-4 py-3 text-sm text-white">
                <p className="font-extrabold">Esta vacante ya cumplió 30 días publicada</p>
                <p className="mt-0.5 text-white/80">Puede que la empresa ya no esté recibiendo candidatos. Si te interesa, aplica igual, pero mira también las vacantes nuevas parecidas.</p>
                <Link to="/vacantes" search={{ area: job.area }} className="mt-2 inline-block font-bold text-[#ffd84d] underline-offset-4 hover:underline">Ver vacantes nuevas de {job.area}</Link>
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-1.5">
              <ChipLinkedIn job={job} grande />
              {job.destacada && <span className="rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold text-[#3d2f00]">Destacada</span>}
              {esNueva(job, ahora) && <span className="rounded-full bg-[#5aa0ff] px-3 py-1 text-xs font-extrabold text-[#062048]">Nueva</span>}
              {job.salarioMin > 0 && <span className="rounded-full bg-[#2ecc85]/20 px-3 py-1 text-xs font-bold text-[#a8f0cc] ring-1 ring-[#2ecc85]/40">Salario publicado</span>}
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white ring-1 ring-white/20"><ShieldCheck className="size-3.5" aria-hidden="true" /> Aplicar es gratis</span>
            </div>
            <h1 className="mt-3 text-[2rem] font-extrabold leading-[1.08] tracking-[-0.025em] text-balance sm:text-[2.6rem] lg:text-[3.1rem]">{job.titulo}</h1>
            {lede && <p className="mt-4 max-w-[60ch] text-[1.0625rem] leading-relaxed text-white/80 sm:text-lg">{lede}</p>}
            <ul className="mt-6 flex flex-wrap gap-2">
              {chips.map(({ I, t }) => <li key={t} className="vidrio inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold text-white"><I className="size-4 text-[#8ec1ff]" aria-hidden="true" />{t}</li>)}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => abrirNexa()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#ffd84d] px-4 py-2 text-sm font-extrabold text-[#0a2f5c] transition hover:brightness-95"><MessageCircle className="size-4" aria-hidden="true" /> Pregúntale a Nexa</button>
              <EscucharVacante partes={paraOir} />
              <CercaDeTi job={job} />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 pb-32 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:pb-24">
        <aside className="-mt-12 lg:order-2 lg:col-span-4 lg:-mt-[25rem]">
          <div className="entra lg:sticky lg:top-20">
            <div className="overflow-hidden rounded-[1.75rem] border border-border bg-surface shadow-[0_30px_60px_-30px_rgb(10_47_92/0.5)]">
              <div className="h-1.5 bg-gradient-to-r from-[#ffd84d] via-[#5aa0ff] to-[#1d6ff2]" aria-hidden="true" />
              <div className="p-6 pb-5">
                <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Sueldo mensual</p>
                <Sueldo job={job} texto={p.salarioTexto} />
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                  {job.salarioMin > 0 && <Link to="/herramientas/salario-neto" search={{ bruto: job.salarioMin }} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><Calculator className="size-4" aria-hidden="true" /> Cuánto te llega</Link>}
                  <Link to="/salarios" search={{ q: job.titulo }} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><Radar className="size-4" aria-hidden="true" /> {job.salarioMin > 0 ? "Compara" : "Cuánto se paga"}</Link>
                  {!cerrada && <Link to="/entrevista" search={{ q: job.titulo, empresa: job.empresa, v: job.id }} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><Mic className="size-4" aria-hidden="true" /> Prepara la entrevista</Link>}
                </div>
              </div>
              <div className="relative h-0" aria-hidden="true">
                <div className="absolute inset-x-5 border-t-2 border-dashed border-border" />
                <span className="absolute -left-3 -top-3 size-6 rounded-full border-r border-border bg-background" />
                <span className="absolute -right-3 -top-3 size-6 rounded-full border-l border-border bg-background" />
              </div>
              <div className="p-6 pt-5">
                {cerrada ? (
                  <div ref={botonRef} className="text-center">
                    <p className="font-extrabold">Vacante cerrada</p>
                    <p className="mt-1 text-sm text-muted-foreground">Ya no recibe candidatos.</p>
                    <Link to="/vacantes" search={{ area: job.area }} className="btn-aplicar mt-3 flex h-12 w-full items-center justify-center rounded-2xl text-base">Ver vacantes parecidas</Link>
                  </div>
                ) : directo ? (
                  <>
                    <div ref={botonRef}><ContactoDirecto job={job} /></div>
                    <button onClick={() => aplicar(job)} className="mt-3 w-full rounded-xl py-2 text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                      {{ correo: "O envía tus datos desde aquí, con el formulario de Enlace Laboral", whatsapp: "O te preparamos el mensaje de WhatsApp con tu CV", sitio: "O te preparamos tu CV para pegarlo en su sitio" }[viaAplicar(job).clave as "correo" | "whatsapp" | "sitio"] ?? "O usa el formulario de Enlace Laboral"}
                    </button>
                  </>
                ) : (
                  <>
                    <div ref={botonRef}><button onClick={() => aplicar(job)} className="btn-aplicar h-14 w-full rounded-2xl text-lg">Aplicar a esta vacante</button></div>
                    <p className="mt-3 flex items-start gap-2.5 text-sm leading-snug text-muted-foreground"><IconoAplicar className="mt-0.5 size-[18px] shrink-0 text-primary" aria-hidden="true" /> {textoAplicar}</p>
                  </>
                )}
                {!cerrada && <YaCubierta id={job.id} />}
                <div className="mt-4 flex gap-2">
                  <div className="flex-1"><BotonGuardar id={job.id} grande /></div>
                  <CompartirBoton job={job} className="h-11 flex-1" />
                </div>
                <BotonReportar className="mt-2 w-full" />
                {!cerrada && <InsigniaVacante job={job} directo={directo} className="mt-4 lg:!hidden" />}
                <div className="mt-5 border-t border-border pt-4"><Vigencia job={job} /></div>
              </div>
            </div>
            <div className="mt-4 hidden space-y-2 lg:block"><CanalWhatsApp variante="boton" /><SigueInstagram variante="boton" /></div>
          </div>
        </aside>

        <article className="min-w-0 space-y-12 lg:order-1 lg:col-span-8 lg:pt-12">
          <AdminAcciones job={job} volverAlListado />
          {exclusiones.length > 0 && (
            <div role="note" className="rounded-2xl border border-[#9a6b00]/30 bg-[#fff8e1] p-4 text-sm">
              <p className="font-extrabold text-[#6b4a00]">Este aviso pide algo que no está permitido</p>
              <p className="mt-1">Menciona {exclusiones.map((x) => `«${x.frase}»`).join(", ")}. En Enlace Laboral está prohibido pedir edad, sexo, foto, estado civil o rasgos físicos, y ya le pedimos corregirlo. Si cumples con lo que pide el trabajo, aplica igual.</p>
            </div>
          )}

          <dl className="grid grid-cols-2 overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-soft)] xl:grid-cols-4 [&>div]:border-border max-xl:[&>div:nth-child(-n+2)]:border-b max-xl:[&>div:nth-child(2n)]:border-l xl:[&>div:not(:first-child)]:border-l">
            <Dato Icono={Layers} etiqueta="Área" valor={job.area} />
            <Dato Icono={TrendingUp} etiqueta="Nivel" valor={nivelDe(job)} />
            <Dato Icono={CalendarDays} etiqueta="Publicada" valor={fecha} />
            <Dato Icono={CalendarClock} etiqueta="Cierre" valor={venceTexto(job, ahora)} alerta={urgente} />
          </dl>
          {!cerrada && <Confianza job={job} />}

          {(cuerpo.length > 0 || p.lista.length > 0 || p.notas.length > 0) && (
            <Seccion etiqueta="sec-sobre">
              <SeccionTitulo id="sec-sobre" Icono={Building2} titulo="Sobre el puesto" />
              <div className="mt-5 max-w-[66ch] space-y-4 text-[1.0625rem] leading-[1.7] text-foreground/85 sm:text-[1.125rem]">
                {cuerpo.map((t, i) => <p key={i} className="[overflow-wrap:anywhere]">{t}</p>)}
                {p.lista.length > 0 && <ul className="space-y-2.5">{p.lista.map((x, j) => <li key={j} className="flex gap-3"><span aria-hidden="true" className="mt-[0.68em] size-1.5 shrink-0 rounded-full bg-[#1d6ff2]" /><span className="min-w-0 [overflow-wrap:anywhere]">{x}</span></li>)}</ul>}
              </div>
              {p.notas.length > 0 && <div className="mt-6 max-w-[66ch]"><Notas items={p.notas} /></div>}
            </Seccion>
          )}

          {p.lugares.length > 0 && <Lugares provincia={job.provincia} items={p.lugares} />}
          {p.funciones.length > 0 && <Funciones items={p.funciones} />}
          {dia && <UnDia dia={dia} detallada={p.funciones.length > 2 || p.lista.length > 3} />}
          {(p.imprescindibles.length > 0 || p.cualidades.length > 0 || p.suman.length > 0) && <Requisitos imprescindibles={p.imprescindibles} cualidades={p.cualidades} suman={p.suman} />}
          {!cerrada && <InsigniaVacante job={job} directo={directo} lugar="texto" className="-mt-5 max-lg:!hidden" />}
          {p.ofrece.length > 0 && <Beneficios items={p.ofrece} />}

          <PasosAplicar via={textoAplicar} directo={directo} onAplicar={irAplicar} />

          {job.imagen && (
            <Seccion etiqueta="img-orig">
              <SeccionTitulo id="img-orig" Icono={ImageIcon} titulo="Publicación original" sub="Este es el anuncio original de la vacante. Toca para verlo completo." />
              <a href={job.imagen} target="_blank" rel="noopener noreferrer" className="mt-6 block max-w-md overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-soft)] transition-transform hover:-translate-y-0.5" aria-label="Abrir la imagen original en tamaño completo">
                <img src={job.imagen} alt={`Publicación original de la vacante ${job.titulo}`} loading="lazy" className="w-full object-contain" />
              </a>
            </Seccion>
          )}

          <InclusionBloque categorias={job.categorias} />

          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-3xl bg-secondary/70 p-5 sm:p-6" aria-labelledby="seguro">
              <h2 id="seguro" className="flex items-center gap-2 text-lg font-extrabold"><ShieldCheck className="size-5 text-primary" aria-hidden="true" /> Antes de aplicar</h2>
              <ul className="mt-3 space-y-2 text-sm leading-snug text-foreground/85">
                <li>Una empresa seria no te cobra para contratarte. Si te piden dinero, no sigas y repórtalo.</li>
                {particular ? (
                  <>
                    <li>Es de un hogar particular. Antes de ir, pide por WhatsApp el nombre de quien te contrata y la dirección exacta.</li>
                    <li>Acuerden desde el principio el pago, el horario, los días libres y si es con dormida. Mejor si queda por escrito, aunque sea en un mensaje.</li>
                    <li>A la primera visita, avísale a alguien de confianza a dónde vas y comparte tu ubicación.</li>
                  </>
                ) : job.recluta || job.reclutador ? (
                  <>
                    <li>{job.recluta ? `La gestiona ${job.recluta}, una consultora que recluta para otras empresas.` : "Es de un reclutador independiente. Entra a su perfil en Fuente antes de enviar tus datos."} Pregunta para qué empresa es el puesto antes de la entrevista.</li>
                    <li>El reclutamiento lo paga la empresa. Si te piden dinero a ti, no sigas y repórtalo.</li>
                  </>
                ) : sinEmpresa ? (
                  <li>Esta vacante es confidencial: la empresa prefiere no mostrar su nombre todavía (por ejemplo, porque reemplaza a alguien). Antes de publicarla, Enlace Laboral validó que es una empresa real y verificada; esto no es una recomendación de la empresa. Pregunta el nombre cuando te contacten.</li>
                ) : <li>Confirma el nombre de la empresa y a quién le mandas tus datos.</li>}
                <li>{deLaEmpresa(job) ? "" : "Enlace Laboral comparte esta vacante para que llegue a más personas. "}Los detalles finales los confirma {particular ? "quien te contrata" : "la empresa"}.</li>
              </ul>
              <p className="mt-4 text-sm text-muted-foreground">
                Fuente: <span className="font-semibold text-foreground">{job.fuente}</span>
                {job.fuenteUrl && (<> — <a href={job.fuenteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">{/linkedin\.com\/in\//i.test(job.fuenteUrl) ? "ver su perfil" : "ver publicación original"} <ExternalLink className="size-3.5" aria-hidden="true" /></a></>)}
              </p>
              <ReportarVacante id={job.id} />
              <p className="mt-3 text-xs text-muted-foreground">¿Esta vacante es tuya o de tu empresa? <Link to="/contacto" search={{ tipo: "retiro", v: job.id }} className="font-semibold text-primary underline">Pide corregirla o retirarla</Link> y quitamos tus datos en menos de 48 horas.</p>
            </section>

            <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6" aria-labelledby="claridad-titulo">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="claridad-titulo" className="flex items-center gap-2 text-lg font-extrabold"><Sparkles className="size-5 text-primary" aria-hidden="true" /> Qué tan completa está</h2>
                <ClaridadPill job={job} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{c.puntos} de {c.total}. Mientras más completa, menos sorpresas al aplicar.</p>
              {c.puntos === c.total && (
                <p className="mt-3 rounded-2xl bg-success/10 p-3 text-sm text-foreground">
                  <span className="font-extrabold text-success">Esta vacante tiene el sello «Vacante clara».</span> Trae los 6 datos que necesitas para decidir antes de aplicar. El sello mide la información publicada; no es una opinión sobre la empresa.
                </p>
              )}
              <ul className="mt-4 grid gap-2">
                {c.tiene.map((x) => <li key={x} className="flex items-center gap-2 text-sm"><CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" /> {x}</li>)}
                {c.falta.map((x) => <li key={x} className="flex items-center gap-2 text-sm text-muted-foreground"><Circle className="size-4 shrink-0" aria-hidden="true" /> {x}: no lo indica</li>)}
              </ul>
            </section>
          </div>

          <EspacioMarca espacio="ficha" area={job.area} />

          <div className="space-y-3 lg:hidden"><CanalWhatsApp variante="tarjeta" /><SigueInstagram variante="tarjeta" /></div>

          <SobreEmpresa vacanteId={job.id} />

          <InvitaBanco origen="vacante" variante="ficha" area={job.area} />

          {similares.length > 0 && (
            <section>
              <h2 className="text-[1.3rem] font-extrabold tracking-[-0.01em] sm:text-[1.45rem]">Vacantes parecidas</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">{similares.map((j) => <VacanteTarjeta key={j.id} job={j} />)}</div>
            </section>
          )}
          {esSectorPublico(job) ? (
            <section className="relative overflow-hidden rounded-3xl bg-[#061a35] p-6 text-white sm:p-7">
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-[#c8102e]" />
              <p className="text-xs font-bold uppercase tracking-wider text-white/70">Plazas del Estado</p>
              <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">Que la próxima plaza no te agarre tarde</h2>
              <p className="mt-1.5 text-white/80">Concursa no manda avisos. Activa tu alerta y te escribimos el mismo día que salga una plaza pública.</p>
              <Link to="/empleos/$slug" params={{ slug: "sector-publico" }} hash="alerta-estado" className="mt-4 inline-flex h-11 items-center rounded-xl bg-[#c8102e] px-5 font-bold text-white">Activar alerta del Estado</Link>
            </section>
          ) : <section><AlertaForm areaInicial={job.area} provinciaInicial={job.provincia} /></section>}
        </article>
      </div>

      <div
        aria-hidden={!barra}
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(20_33_58/0.25)] backdrop-blur transition-transform duration-300 lg:hidden ${barra ? "translate-y-0" : "pointer-events-none translate-y-full"}`}
      >
        <div className="mx-auto flex max-w-xl items-center gap-2.5">
          <div className="min-w-0 flex-1">
            {job.salarioMin > 0 && <p className="truncate text-sm font-extrabold text-success">{job.salario}</p>}
            <p className={`truncate ${job.salarioMin > 0 ? "text-xs" : "text-sm font-bold"} text-muted-foreground`}>{job.titulo}</p>
          </div>
          <div className="[&_button]:size-12"><BotonGuardar id={job.id} /></div>
          {cerrada
            ? <Link to="/vacantes" search={{ area: job.area }} tabIndex={barra ? 0 : -1} className="btn-aplicar flex h-12 shrink-0 items-center rounded-xl px-5 text-base">Ver parecidas</Link>
            : <button tabIndex={barra ? 0 : -1} onClick={irAplicar} className="btn-aplicar h-12 shrink-0 rounded-xl px-6 text-base">{directo ? "Cómo aplicar" : "Aplicar"}</button>}
        </div>
      </div>
      <Footer />
    </div>
  );
}

/** Para vacantes publicadas por una empresa con cuenta: quién es y sus otras vacantes. */
function SobreEmpresa({ vacanteId }: { vacanteId: string }) {
  const { data: e } = useEmpresaPublica({ vacante: vacanteId });
  if (!e) return null;
  return (
    <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <EmpresaAvatar nombre={e.nombre} className="size-12 text-xl" />
        <div className="min-w-0 flex-1">
          <h2 className="flex flex-wrap items-center gap-2 text-lg font-extrabold">{e.nombre}{e.verificada && <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-xs font-bold text-success"><BadgeCheck className="size-3.5" /> Verificada</span>}</h2>
          <p className="text-sm text-muted-foreground">{[sectorVisible(e.nombre, e.sector), e.provincia].filter(Boolean).join(" · ") || "Perfil de la empresa"}</p>
        </div>
      </div>
      {senalesEmpresa(e).length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{senalesEmpresa(e).map((t) => <li key={t} className="inline-flex items-center gap-1.5 rounded-full bg-[#1d6ff2]/10 px-3 py-1 text-xs font-bold text-[#1557c4]"><CheckCircle2 className="size-3.5" /> {t}</li>)}</ul>}
      {e.descripcion && <p className="mt-4 line-clamp-4 whitespace-pre-line text-[15px] leading-relaxed text-foreground/85">{e.descripcion}</p>}
      <Link to="/empresa/$id" params={{ id: e.id }} className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#1557c4] hover:underline">{e.activas > 1 ? `Ver sus ${e.activas} vacantes` : "Ver la página de la empresa"}</Link>
    </section>
  );
}

/** Aviso de que ya la cubrieron, con confirmación en dos pasos para evitar toques sin querer. */
function YaCubierta({ id }: { id: string }) {
  const clave = `enlace-cubierta-${id}`;
  const [hecho, setHecho] = useState(false);
  useEffect(() => { try { setHecho(!!localStorage.getItem(clave)); } catch { /* sin almacenamiento */ } }, [clave]);
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  if (hecho) return <p className="mt-3 text-center text-xs font-semibold text-success">Gracias por avisar. Lo revisamos.</p>;
  const avisar = async () => {
    setEnviando(true);
    const { error } = await supabase.rpc("reportar_vacante", { p_id: id, p_motivo: "Ya no está disponible", p_detalle: "Aviso rápido desde la vacante" });
    setEnviando(false);
    if (error) return void toast.error("No se pudo enviar. Intenta otra vez.");
    try { localStorage.setItem(clave, "1"); } catch { /* sin almacenamiento */ }
    setHecho(true);
  };
  if (confirmando) return (
    <div role="dialog" aria-label="Confirmar aviso" className="mt-3 rounded-xl border bg-muted/40 p-3 text-center">
      <p className="text-sm font-semibold text-foreground">¿Te dijeron que ya la cubrieron?</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button type="button" disabled={enviando} onClick={() => void avisar()} className="rounded-full bg-[#0b2d5c] px-4 py-1.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60">{enviando ? "Enviando…" : "Sí, ya la cubrieron"}</button>
        <button type="button" disabled={enviando} onClick={() => setConfirmando(false)} className="rounded-full border bg-background px-4 py-1.5 text-xs font-semibold text-foreground hover:bg-muted">No, me equivoqué</button>
      </div>
    </div>
  );
  return <button type="button" onClick={() => setConfirmando(true)} className="mt-3 w-full text-center text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-60">¿Llamaste y ya la cubrieron? Avísanos</button>;
}
