import { useId, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";

import { FranjaMarcas } from "@/components/site/EspacioMarca";
import { InstalarApp } from "@/components/site/InstalarApp";
import { InvitaBanco } from "@/components/site/InvitaBanco";
import { Logo } from "@/components/site/Logo";
import { LinkedInPie, TelegramPie, WhatsAppPie } from "@/components/site/Redes";
import { SigueInstagram } from "@/components/site/SigueInstagram";
import { landingsArea, landingsProvincia, nombreCorto, type Landing } from "@/lib/empleos";
import { PAGINAS_LEGALES } from "@/lib/legal";
import { SECCIONES_ENLACE, type Ruta } from "@/lib/menu-sitio";
import { PLUS_ACTIVO } from "@/lib/plus-flag";
import { TALENTO_LISTO_ACTIVO } from "@/lib/talento-listo-flag";
import { cn } from "@/lib/utils";
import { CORREO_EMPRESAS, CORREO_INFO } from "@/lib/vacantes";

/** Páginas donde la banda del Banco de Talento no va (ya lo tienen o no es para candidatos). */
const SIN_BANDA = [/^\/$/, /^\/banco-de-talento/, /^\/admin/, /^\/panel/, /^\/auth/, /^\/empresas(\/|$)/, /^\/talento-listo/, /^\/terna/, /^\/emprende/];

/** Páginas con una barra fija abajo en celular («Aplicar», descargar el CV…): el pie deja ese espacio libre al final. */
const CON_BARRA = [/^\/(vacantes|empresa)\/[^/]+/, /^\/cv/, /^\/herramientas\/generador-flyers/];

/** Un enlace del pie. `href` es para los que llevan marca de origen (?o=pie). */
type EnlacePie = { t: string; amarillo?: boolean } & ({ to: Ruta; href?: undefined } | { href: string; to?: undefined });

const BUSCA: EnlacePie[] = [
  { to: "/vacantes", t: "Todas las vacantes" },
  { to: "/empresas-contratando", t: "Empresas contratando" },
  { to: "/jornadas", t: "Ferias de empleo" },
  { to: "/empleo-para-todos", t: "Empleo para todas las personas" },
  { to: "/pulso", t: "El Pulso del empleo" },
  { to: "/guardadas", t: "Mi búsqueda" },
  { href: "/banco-de-talento?o=pie", t: "Banco de Talento", amarillo: true },
];

const HERRAMIENTAS: EnlacePie[] = [
  { to: "/cv", t: "Crear mi CV" },
  ...(PLUS_ACTIVO ? [{ href: "/plus?o=pie", t: "Enlace Plus: vacantes para tu CV", amarillo: true }] : []),
  { to: "/salarios", t: "Radar salarial" },
  { to: "/herramientas/regalia-pascual", t: "Calculadora de regalía pascual" },
  { to: "/herramientas/salario-neto", t: "Calculadora de salario neto" },
  { to: "/herramientas/liquidacion", t: "Calculadora de liquidación" },
  { to: "/herramientas/comparar-ofertas", t: "Comparador de ofertas" },
  { to: "/herramientas/brujula", t: "Brújula del primer empleo" },
];

const APRENDE: EnlacePie[] = [
  { to: "/entrevista", t: "Prepárate para tu entrevista" },
  { to: "/recursos", t: "Consejos y guías" },
  { to: "/blog", t: "Blog «Entre líneas»" },
  { to: "/insignias", t: "Insignias de habilidades" },
  { to: "/observatorio", t: "Observatorio Laboral" },
  { to: "/encuestas", t: "Pregunta de la semana" },
  { to: "/consegui-empleo", t: "¿Conseguiste empleo? Cuéntanos", amarillo: true },
];

// Las Secciones Enlace salen de lib/menu-sitio: una sección nueva aparece aquí sola, igual que en los menús.
const seccion = (o: (typeof SECCIONES_ENLACE.opciones)[number]): EnlacePie => ({ to: o.to, t: o.pie ?? o.corto ?? o.label });
const POR_SECTOR = SECCIONES_ENLACE.opciones.filter((o) => !o.pieEmpresas).map(seccion);

const EMPRESAS: EnlacePie[] = [
  { to: "/empresas", t: "Publicar una vacante" },
  { to: "/herramientas/generador-flyers", t: "Generador de flyers" },
  { to: "/empresas-claras", t: "Ranking de vacantes claras" },
  { to: "/empresas-sonadas", t: "Empresas donde RD sueña trabajar" },
  { to: "/duelo", t: "Duelo de empresas" },
  ...SECCIONES_ENLACE.opciones.filter((o) => o.pieEmpresas).map(seccion),
  { to: "/alianzas", t: "Alianzas" },
  ...(TALENTO_LISTO_ACTIVO ? [{ href: "/talento-listo?o=pie", t: "Talento Listo: candidatos en 72 h", amarillo: true }] : []),
];

/** Las mismas columnas para la banda de arriba y la de los enlaces, así todo cae en la misma línea. */
const COLUMNAS = "md:grid-cols-3 md:gap-x-8 lg:grid-cols-4 xl:grid-cols-[repeat(4,1fr)_1.15fr]";
/** Lo mismo para la banda de las redes, pero según el espacio y el tamaño de letra: si la persona agranda la letra, las redes pasan a menos columnas y nada se corta. */
const COLUMNAS_REDES = "@[44rem]:grid-cols-3 @[44rem]:gap-x-8 @[60rem]:grid-cols-4 @[76rem]:grid-cols-[repeat(4,1fr)_1.15fr]";

/** Abajo del todo. «Empleo seguro» y «Contacto» no se repiten: ya están en «Ayuda». */
const LEGALES = PAGINAS_LEGALES.filter((p) => p.to !== "/seguridad" && p.to !== "/contacto");

function Enlace({ e }: { e: EnlacePie }) {
  const clase = cn("pie-enlace", e.amarillo && "pie-amarillo");
  return e.to ? <Link to={e.to} className={clase}>{e.t}</Link> : <a href={e.href} className={clase}>{e.t}</a>;
}

/**
 * Un grupo de enlaces. En computadora está siempre a la vista; en celular se abre al tocar el título.
 * El <details> va vacío a propósito: es solo el interruptor y el CSS abre la lista que le sigue (`.pie-abre` en styles.css).
 * Así funciona antes de que cargue el resto de la página, y los enlaces están siempre en el HTML para que Google los siga.
 */
function Grupo({ titulo, fila = false, children }: { titulo: string; fila?: boolean; children: ReactNode }) {
  const id = useId();
  return (
    <div className={cn("pie-grupo", fila && "pie-fila")}>
      <details className="pie-abre md:hidden">
        <summary aria-controls={id}>{titulo} <ChevronDown className="size-5 shrink-0 text-white/60 transition-transform duration-300" aria-hidden="true" /></summary>
      </details>
      <p id={`${id}t`} className="pie-titulo hidden md:block">{titulo}</p>
      <div className="pie-caja">
        <ul id={id} aria-labelledby={`${id}t`} className={fila ? "pie-lista-fila" : "pie-lista"}>{children}</ul>
      </div>
    </div>
  );
}

const Columna = ({ titulo, enlaces }: { titulo: string; enlaces: EnlacePie[] }) => (
  <Grupo titulo={titulo}>{enlaces.map((e) => <li key={e.t}><Enlace e={e} /></li>)}</Grupo>
);

const Landings = ({ titulo, lista }: { titulo: string; lista: Landing[] }) => (
  <Grupo titulo={titulo} fila>
    {lista.map((l) => <li key={l.slug}><Link to="/empleos/$slug" params={{ slug: l.slug }} className="pie-enlace">{nombreCorto(l.nombre)}</Link></li>)}
  </Grupo>
);

/**
 * Pie de página (rediseño 22 dic 2026).
 * Antes: dos botones de colores, los mismos canales repetidos en círculos y una columna de 31 enlaces; en celular eran casi 3 pantallas.
 * Ahora va por bandas, de lo que más importa a lo que menos:
 *  1. Marca y redes: Instagram en grande con sus colores, WhatsApp y LinkedIn con su logo, y Telegram en texto.
 *  2. Cinco columnas parejas por lo que la persona vino a hacer.
 *  3. El índice de empleos: provincia, área, sector y nivel, en filas.
 *  4. Aliados y lo legal.
 * En celular, 2 y 3 se abren al tocar.
 */
/** `sinBanco`: la página ya trae su propia invitación al Banco de Talento. */
export function Footer({ sinBanco = false }: { sinBanco?: boolean } = {}) {
  const ruta = useRouterState({ select: (s) => s.location.pathname });
  const banda = !sinBanco && !SIN_BANDA.some((r) => r.test(ruta));
  const barra = CON_BARRA.some((r) => r.test(ruta));
  const origen = `pie-${ruta.split("/")[1] || "inicio"}`.slice(0, 40);
  return (
    <>
    {banda && <div className="bg-background pb-10 pt-4"><InvitaBanco origen={origen} grande /></div>}
    <footer className="pie bg-[#07213f] text-white">
      <div className="bg-[#0a2f5c] px-4 sm:px-6">
        <div className="@container mx-auto max-w-7xl"><div className={cn(COLUMNAS_REDES, "grid gap-y-5 pb-5 pt-10 @[44rem]:gap-y-8 @[44rem]:pb-10 @[44rem]:pt-11 @[76rem]:items-center @[76rem]:gap-y-1.5")}>
          <div className="@[44rem]:col-span-full @[60rem]:col-span-3 @[76rem]:col-span-1 @[76rem]:col-start-1 @[76rem]:row-start-1 @[76rem]:self-end">
            <Logo invertido tamano="text-2xl" />
            <p className="pie-suave mt-3 max-w-[26rem] text-sm leading-relaxed">Reunimos vacantes de empresas, portales e instituciones de RD. Aplicar siempre es gratis.</p>
          </div>
          <SigueInstagram variante="pie" className="@[44rem]:col-span-full @[60rem]:col-span-2 @[76rem]:col-start-2 @[76rem]:row-span-2 @[76rem]:row-start-1" />
          <WhatsAppPie className="@[76rem]:col-start-4 @[76rem]:row-span-2 @[76rem]:row-start-1" />
          <LinkedInPie className="@[76rem]:col-start-5 @[76rem]:row-span-2 @[76rem]:row-start-1" />
          <ul className="flex flex-wrap gap-x-6 text-sm @[44rem]:block @[60rem]:col-start-4 @[60rem]:row-start-1 @[60rem]:self-end @[76rem]:col-start-1 @[76rem]:row-start-2 @[76rem]:self-start">
            <li><TelegramPie /></li>
            <li className="empty:hidden"><InstalarApp variante="pie" /></li>
          </ul>
        </div></div>
      </div>

      <div className="px-4 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Enlaces del sitio" className="flex flex-col md:block">
            <div className={cn(COLUMNAS, "contents md:grid md:gap-y-9 md:py-9")}>
              <Columna titulo="Busca empleo" enlaces={BUSCA} />
              <Columna titulo="Herramientas gratis" enlaces={HERRAMIENTAS} />
              <Columna titulo="Aprende y participa" enlaces={APRENDE} />
              <Columna titulo="Empresas" enlaces={EMPRESAS} />
              <div className="order-last py-7 md:order-none md:col-span-2 md:py-0 lg:col-span-full lg:grid lg:grid-cols-2 lg:gap-x-8 xl:col-span-1 xl:block">
                <p className="pie-titulo lg:col-span-full">Ayuda</p>
                <ul className="pie-lista lg:grid-cols-2 lg:gap-x-8 xl:grid-cols-1">
                  <li><Link to="/contacto" className="pie-enlace pie-amarillo">Contacto y ayuda</Link></li>
                  <li><Link to="/herramientas/verificar-oferta" className="pie-enlace">Verificador de estafas</Link></li>
                  {[...new Set([CORREO_INFO, CORREO_EMPRESAS])].map((c) => <li key={c}><a href={`mailto:${c}`} className="pie-enlace">{c.split("@")[0]}@<wbr />{c.split("@")[1]}</a></li>)}
                </ul>
                <p className="pie-suave mt-2 max-w-sm text-sm leading-relaxed md:mt-3"><strong className="text-white">Cuídate:</strong> ninguna empresa seria te cobra por entrevistarte o contratarte. <Link to="/seguridad" className="pie-amarillo whitespace-nowrap py-1.5 underline underline-offset-4">Cómo evitar estafas</Link></p>
              </div>
            </div>
            <div className="contents md:block md:space-y-3 md:border-t md:border-white/12 md:py-7">
              <Landings titulo="Empleos por provincia" lista={landingsProvincia.slice(0, 7)} />
              <Landings titulo="Empleos por área" lista={landingsArea.slice(0, 7)} />
              <Grupo titulo="Empleos por sector y nivel" fila>{POR_SECTOR.map((e) => <li key={e.t}><Enlace e={e} /></li>)}</Grupo>
              <FranjaMarcas />
            </div>
          </nav>

          {/* Al centro: en las esquinas flotan el botón de accesibilidad y Nexa. */}
          <div className={cn("border-t border-white/12 pt-5 text-center text-[.8125rem]", barra ? "pb-28 lg:pb-6" : "pb-9 md:pb-6")}>
            <ul className="flex flex-wrap justify-center gap-x-6">
              <li><Link to="/legal" className="pie-enlace inline-block py-1.5">Confianza y legal</Link></li>
              {LEGALES.map((p) => <li key={p.to}><Link to={p.to} className="pie-enlace inline-block py-1.5">{p.t}</Link></li>)}
            </ul>
            <p className="mt-2 leading-snug text-white/60"><span className="block sm:inline">© 2026 Enlace Laboral.</span> <span className="block sm:inline">Hecho en República Dominicana.</span></p>
          </div>
        </div>
      </div>
    </footer>
    </>
  );
}
