import { createFileRoute, Link } from "@tanstack/react-router";
import { Accessibility, Handshake, Link2, Scale, Sparkles, Users } from "lucide-react";

import { Bloque, PaginaLegal } from "@/components/site/Legal";

export const Route = createFileRoute("/nosotros")({
  head: () => ({
    meta: [
      { title: "Quiénes somos: Enlace Laboral, fundada por Kimberly Contreras | Enlace Laboral" },
      { name: "description", content: "Enlace Laboral es una plataforma dominicana de empleo fundada por Kimberly Contreras, psicóloga organizacional y cofundadora de Neuro STEM Talent. Gratis para candidatos y sin discriminación." },
      { property: "og:title", content: "Quiénes somos | Enlace Laboral, fundada por Kimberly Contreras" },
      { property: "og:image", content: FOTO },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/nosotros" }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(LD) }],
  }),
  component: Nosotros,
});

const FOTO = "https://kimberlycontreras.vercel.app/img/kimberly-portrait.jpg";
const LINKEDIN = "https://www.linkedin.com/in/kimberlycontreras";
const SITIO_KIM = "https://kimberlycontreras.vercel.app/";
const NST = "https://www.neurostemtalent.com/";

/** Página «Acerca de» con la fundadora visible. Usa el mismo @id de persona que __root.tsx y su sitio personal, para que Google las una. */
const LD = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  url: "https://enlacelaboralrd.com/nosotros",
  name: "Quiénes somos | Enlace Laboral",
  about: { "@type": "Organization", name: "Enlace Laboral RD", url: "https://enlacelaboralrd.com" },
  mainEntity: {
    "@type": "Person",
    "@id": "https://kimberlycontreras.vercel.app/#persona",
    name: "Kimberly Mariel Contreras Liriano",
    alternateName: ["Kimberly Contreras", "Kimberly Contreras Liriano"],
    jobTitle: "Psicóloga organizacional",
    image: FOTO,
    url: "https://kimberlycontreras.vercel.app/sobre-kimberly-contreras",
    sameAs: [SITIO_KIM, LINKEDIN, "https://www.neurostemtalent.com/nosotros/kimberly-contreras"],
    worksFor: [{ "@type": "Organization", name: "Neuro STEM Talent", url: NST }],
  },
};

const CREEMOS: { I: typeof Users; t: string; d: string }[] = [
  { I: Scale, t: "Claridad", d: "Vacantes con información completa y, cuando se puede, con salario. Nada de anuncios a medias." },
  { I: Accessibility, t: "Empleo para todas las personas", d: "Primer empleo, personas con discapacidad, cualquier edad. Aquí no se publica nada que discrimine." },
  { I: Handshake, t: "Confianza", d: "Empresas revisadas, cero cobros a candidatos y tus datos protegidos." },
  { I: Sparkles, t: "Herramientas útiles", d: "CV gratis, alertas, jornadas de empleo y un panel sencillo para las empresas." },
];

function Nosotros() {
  return (
    <PaginaLegal actual="/nosotros" etiqueta="Hecho en República Dominicana" titulo="Somos el enlace entre el talento y las oportunidades" intro={<p>Enlace Laboral nace de la experiencia en reclutamiento en República Dominicana, para que buscar y ofrecer empleo sea más fácil, más claro y más justo.</p>}
      resumen={[
        { I: Users, t: "Para quien busca empleo", d: "Aplica gratis, sin cuenta y desde el celular." },
        { I: Link2, t: "Para empresas", d: "Publica gratis y maneja a tus candidatos en un solo lugar." },
        { I: Handshake, t: "Para aliados", d: "Universidades, INFOTEP, fundaciones e instituciones." },
      ]}
      indice={[["que", "Qué hacemos"], ["fundadora", "Quién está detrás"], ["creemos", "En qué creemos"], ["enlace", "Por qué «Enlace»"], ["unete", "Súmate"]]}>
      <Bloque id="que" titulo="Qué hacemos">
        <p>Reunimos vacantes reales de empresas, instituciones y fuentes públicas de todo el país, y las mostramos claras y fáciles de entender. Quien busca empleo aplica en minutos. Las empresas reciben a sus candidatos en un panel donde los ordenan, los entrevistan y les responden.</p>
      </Bloque>
      <Bloque id="fundadora" titulo="Quién está detrás">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <img src={FOTO} alt="Kimberly Contreras, fundadora de Enlace Laboral" width={160} height={160} loading="lazy" className="size-32 shrink-0 rounded-2xl object-cover sm:size-40" />
          <div>
            <p className="text-lg font-extrabold">Kimberly Contreras</p>
            <p className="text-sm font-semibold text-[#1557c4]">Fundadora de Enlace Laboral · Cofundadora de Neuro STEM Talent</p>
            <p className="mt-3">Soy psicóloga organizacional dominicana, con 10 años en gestión humana y reclutamiento en distintos sectores del país. Creé Enlace Laboral porque, desde el lado del reclutamiento, vi cuántas personas se pierden oportunidades por vacantes incompletas, sin salario o difíciles de encontrar. Aquí pongo esa experiencia al servicio de quien busca empleo y de las empresas que contratan.</p>
            <p className="mt-3">También cofundé <a href={NST} target="_blank" rel="noopener" className="font-semibold text-primary underline">Neuro STEM Talent</a>, una consultoría de talento STEM.</p>
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              <a href={LINKEDIN} target="_blank" rel="noopener me" className="inline-flex h-10 items-center rounded-xl border border-border px-4 font-bold hover:border-primary">LinkedIn</a>
              <a href={SITIO_KIM} target="_blank" rel="noopener me" className="inline-flex h-10 items-center rounded-xl border border-border px-4 font-bold hover:border-primary">Mi sitio personal</a>
              <a href={NST} target="_blank" rel="noopener" className="inline-flex h-10 items-center rounded-xl border border-border px-4 font-bold hover:border-primary">Neuro STEM Talent</a>
            </div>
          </div>
        </div>
      </Bloque>
      <Bloque id="creemos" titulo="En qué creemos">
        <ul className="grid gap-3 sm:grid-cols-2">
          {CREEMOS.map((c) => <li key={c.t} className="rounded-2xl border border-border p-4"><c.I className="size-5 text-[#1557c4]" aria-hidden="true" /><p className="mt-2 font-extrabold">{c.t}</p><p className="mt-1 text-sm text-muted-foreground">{c.d}</p></li>)}
        </ul>
      </Bloque>
      <Bloque id="enlace" titulo="Por qué «Enlace»">
        <p>Porque no queremos ser solo una lista de anuncios. Queremos conectar a quien busca su primer empleo con la empresa que está dispuesta a enseñarle, a la universidad con las pasantías, a las fundaciones con empresas inclusivas, y a todos con información clara.</p>
      </Bloque>
      <Bloque id="unete" titulo="Súmate">
        <div className="flex flex-wrap gap-2">
          <Link to="/vacantes" className="btn-aplicar inline-flex h-11 items-center rounded-xl px-5 text-sm">Ver vacantes</Link>
          <Link to="/empresas" className="inline-flex h-11 items-center rounded-xl border border-border px-5 text-sm font-bold hover:border-primary">Publicar una vacante</Link>
          <Link to="/alianzas" className="inline-flex h-11 items-center rounded-xl border border-border px-5 text-sm font-bold hover:border-primary">Ser aliado</Link>
        </div>
      </Bloque>
    </PaginaLegal>
  );
}
