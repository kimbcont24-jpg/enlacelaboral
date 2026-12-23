import { createFileRoute, Link } from "@tanstack/react-router";
import { Accessibility, ArrowRight, BarChart3, BookOpen, Calculator, FileSearch, FileText, Handshake, Link2, Mail, PencilRuler, Scale, ShieldAlert, Sparkles, UserX, Users, Wallet, type LucideIcon } from "lucide-react";

import { Bloque, PaginaLegal } from "@/components/site/Legal";
import { CORREO_INFO } from "@/lib/vacantes";

const DESC = "Qué es Enlace Laboral, de dónde salen las vacantes, cómo las revisamos y cómo escribirnos. Plataforma dominicana de empleo, gratis para quien busca trabajo.";

export const Route = createFileRoute("/nosotros")({
  head: () => ({ meta: [{ title: "Quiénes somos | Enlace Laboral" }, { name: "description", content: DESC }, { property: "og:title", content: "Quiénes somos | Enlace Laboral" }, { property: "og:description", content: DESC }], links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/nosotros" }] }),
  component: Nosotros,
});

type Tarjeta = { I: LucideIcon; t: string; d: string };

const PASOS: Tarjeta[] = [
  { I: FileSearch, t: "Anotamos de dónde salió", d: "Unas las envía la empresa. Otras las tomamos de anuncios que la empresa o su reclutador ya hizo públicos. La fuente sale en cada vacante." },
  { I: PencilRuler, t: "Ordenamos la información", d: "Puesto, lugar, requisitos, horario y cómo aplicar. Si el anuncio no trae el salario, lo decimos." },
  { I: ShieldAlert, t: "Buscamos señales de estafa", d: "Cobros al candidato, ganancias exageradas, anuncios sin un contacto claro." },
  { I: UserX, t: "Quitamos lo que discrimina", d: "No publicamos requisitos de edad, sexo, foto o «buena presencia»." },
];

const CREEMOS: Tarjeta[] = [
  { I: Scale, t: "Claridad", d: "Vacantes con la información completa y, cuando se puede, con salario." },
  { I: Accessibility, t: "Empleo para todas las personas", d: "Primer empleo, personas con discapacidad, cualquier edad." },
  { I: Handshake, t: "Confianza", d: "Cero cobros a candidatos y tus datos protegidos." },
  { I: Sparkles, t: "Herramientas útiles", d: "CV gratis, alertas, ferias de empleo y un panel para las empresas." },
];

const PROPIO = [
  { to: "/blog", I: BookOpen, t: "Blog Entre líneas", d: "Reclutamiento, entrevistas y derechos laborales." },
  { to: "/salarios", I: Wallet, t: "Radar de salarios", d: "Cuánto ofrecen las vacantes en cada puesto." },
  { to: "/observatorio", I: BarChart3, t: "Observatorio Laboral", d: "Lo que muestran las vacantes publicadas en Enlace." },
  { to: "/herramientas", I: Calculator, t: "Calculadoras", d: "Salario neto, regalía y liquidación." },
  { to: "/recursos", I: FileText, t: "Consejos", d: "Tu CV y tu entrevista, paso a paso." },
] as const;

const enlace = "font-semibold text-primary underline underline-offset-4";

function Nosotros() {
  return (
    <PaginaLegal actual="/nosotros" etiqueta="Hecho en República Dominicana" titulo="Somos el enlace entre el talento y las oportunidades" intro={<p>Enlace Laboral nace de la experiencia en reclutamiento en República Dominicana, para que buscar y ofrecer empleo sea más fácil y más claro.</p>}
      resumen={[
        { I: Users, t: "Para quien busca empleo", d: "Aplica gratis, sin cuenta y desde el celular." },
        { I: Link2, t: "Para empresas", d: "Publica gratis y maneja a tus candidatos en un solo lugar." },
        { I: Handshake, t: "Para aliados", d: "Universidades, INFOTEP, fundaciones e instituciones." },
      ]}
      indice={[["que", "Qué hacemos"], ["revisamos", "Cómo revisamos las vacantes"], ["contenido", "Lo que hacemos nosotros"], ["creemos", "En qué creemos"], ["gratis", "Cómo se mantiene gratis"], ["escribenos", "Escríbenos"]]}>
      <Bloque id="que" titulo="Qué hacemos">
        <p>Reunimos en un solo lugar vacantes de empresas e instituciones de todo el país y las mostramos fáciles de entender. Quien busca empleo aplica en minutos. Las empresas reciben a sus candidatos en un panel donde los ordenan y les responden.</p>
        <p>Nos llamamos Enlace porque eso queremos ser: el punto donde se encuentran quien busca su primer empleo y la empresa dispuesta a enseñarle, la universidad y las pasantías, las fundaciones y las empresas inclusivas.</p>
      </Bloque>

      <Bloque id="revisamos" titulo="Cómo revisamos las vacantes">
        <p>Esto es lo que hacemos con una vacante antes de que la veas.</p>
        <ol className="grid gap-3 sm:grid-cols-2">
          {PASOS.map((p, i) => (
            <li key={p.t} className="relative overflow-hidden rounded-2xl border border-border bg-[#f5f8fd] p-5">
              <span aria-hidden="true" className="absolute right-2 -top-2 font-display text-[5.5rem] font-extrabold leading-none text-[#1d6ff2]/[0.09]">{i + 1}</span>
              <span className="grid size-11 place-items-center rounded-xl bg-[#0a2f5c] text-[#ffd84d]"><p.I className="size-5" aria-hidden="true" /></span>
              <p className="mt-4 font-extrabold leading-snug text-[#0a2f5c]">{p.t}</p>
              <p className="mt-1.5 text-[0.95rem] leading-relaxed text-muted-foreground">{p.d}</p>
            </li>
          ))}
        </ol>
        <div className="rounded-2xl border-l-4 border-[#ffd84d] bg-[#fffbea] p-5">
          <p><strong className="text-[#0a2f5c]">Algo se nos puede escapar.</strong> Si ves una oferta sospechosa, <Link to="/contacto" search={{ tipo: "denuncia" }} className={enlace}>repórtala</Link>. Si la vacante es tuya y quieres corregirla o retirarla, <Link to="/contacto" search={{ tipo: "retiro" }} className={enlace}>pídelo aquí</Link> y lo hacemos en menos de 48 horas.</p>
        </div>
      </Bloque>

      <Bloque id="contenido" titulo="Lo que hacemos nosotros">
        <p>Además de vacantes, escribimos guías y sacamos datos pensados para República Dominicana.</p>
        <ul className="grid gap-3 sm:grid-cols-2 [&>li]:!mt-0">
          {PROPIO.map((c) => (
            <li key={c.to} className="first:sm:col-span-2">
              <Link to={c.to} className="group flex h-full items-center gap-4 rounded-2xl border border-border p-4 transition hover:-translate-y-0.5 hover:border-primary hover:shadow-[0_18px_36px_-26px_rgb(10_47_92/0.6)] motion-reduce:transform-none">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#1d6ff2]/10 text-[#1557c4]"><c.I className="size-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><span className="block font-extrabold text-[#0a2f5c]">{c.t}</span><span className="block text-sm text-muted-foreground">{c.d}</span></span>
                <ArrowRight className="size-4 shrink-0 text-[#1557c4] transition group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Bloque>

      <Bloque id="creemos" titulo="En qué creemos">
        <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {CREEMOS.map((c) => <li key={c.t} className="flex gap-3"><c.I className="mt-0.5 size-5 shrink-0 text-[#1557c4]" aria-hidden="true" /><div><p className="font-extrabold">{c.t}</p><p className="mt-0.5 text-sm text-muted-foreground">{c.d}</p></div></li>)}
        </ul>
      </Bloque>

      <Bloque id="gratis" titulo="Cómo se mantiene gratis">
        <p>Buscar empleo y aplicar no cuesta nada, y no vendemos tus datos. Para cubrir los gastos, algunas páginas pueden mostrar publicidad, siempre con la etiqueta «Publicidad». No sale en la ficha de una vacante ni en el formulario para aplicar. Los detalles están en <Link to="/privacidad" hash="anuncios" className={enlace}>Privacidad</Link>.</p>
      </Bloque>

      <Bloque id="escribenos" titulo="Escríbenos">
        <div className="rounded-2xl bg-[#0a2f5c] p-6 text-white sm:p-7">
          <p className="text-lg font-extrabold">¿Tienes una duda, una corrección o una propuesta?</p>
          <a href={`mailto:${CORREO_INFO}`} className="mt-2 inline-flex min-h-11 items-center gap-2 break-all font-bold text-[#ffd84d] underline underline-offset-4"><Mail className="size-5 shrink-0" aria-hidden="true" /> {CORREO_INFO}</a>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/vacantes" className="inline-flex h-11 items-center rounded-xl bg-white px-5 text-sm font-bold text-[#0a2f5c] hover:bg-[#e8eef6]">Ver vacantes</Link>
            <Link to="/empresas" className="inline-flex h-11 items-center rounded-xl px-5 text-sm font-bold ring-1 ring-white/35 hover:bg-white/10">Publicar una vacante</Link>
            <Link to="/alianzas" className="inline-flex h-11 items-center rounded-xl px-5 text-sm font-bold ring-1 ring-white/35 hover:bg-white/10">Ser aliado</Link>
          </div>
        </div>
      </Bloque>
    </PaginaLegal>
  );
}
