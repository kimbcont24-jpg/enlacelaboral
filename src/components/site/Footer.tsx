import { Link, useRouterState } from "@tanstack/react-router";
import { InvitaBanco } from "@/components/site/InvitaBanco";
import { TALENTO_LISTO_ACTIVO } from "@/lib/talento-listo-flag";
import { VITRINA_ACTIVA } from "@/lib/vitrina-flag";

import { Logo, LogoMarca } from "@/components/site/Logo";
import { landingsArea, landingsProvincia } from "@/lib/empleos";
import { CanalWhatsApp } from "@/components/site/CanalWhatsApp";
import { SigueInstagram } from "@/components/site/SigueInstagram";
import { RedesIconos } from "@/components/site/Redes";
import { InstalarApp } from "@/components/site/InstalarApp";
import { CORREO_EMPRESAS, CORREO_INFO } from "@/lib/vacantes";
import { PAGINAS_LEGALES } from "@/lib/legal";
import { FranjaMarcas } from "@/components/site/EspacioMarca";

/** Páginas donde la banda del Banco de Talento no va (ya lo tienen o no es para candidatos). */
const SIN_BANDA = [/^\/$/, /^\/banco-de-talento/, /^\/admin/, /^\/panel/, /^\/auth/, /^\/empresas(\/|$)/, /^\/talento-listo/, /^\/terna/, /^\/emprende/];

export function Footer() {
  const ruta = useRouterState({ select: (s) => s.location.pathname });
  const banda = !SIN_BANDA.some((r) => r.test(ruta));
  const origen = `pie-${ruta.split("/")[1] || "inicio"}`.slice(0, 40);
  return (
    <>
    {banda && <div className="bg-background pb-10 pt-4"><InvitaBanco origen={origen} grande /></div>}
    <footer className="relative overflow-hidden bg-[#07213f] px-4 pb-28 pt-14 sm:pb-10 text-white sm:px-6">
      <LogoMarca invertido className="pointer-events-none absolute -bottom-16 -right-24 h-60 w-auto opacity-[0.05] sm:h-72" />
      <FranjaMarcas />
      <div className="relative mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 md:gap-10 md:grid-cols-3 lg:grid-cols-[1.25fr_0.85fr_0.95fr_1.1fr_1.1fr]">
        <div className="col-span-2 md:col-span-3 lg:col-span-1">
          <Logo invertido tamano="text-[26px]" />
          <p className="mt-4 max-w-xs text-sm text-white/70">Reunimos vacantes de empresas, portales e instituciones de República Dominicana. Aplicar siempre es gratis.</p>
          <div className="mt-4 max-w-xs"><CanalWhatsApp variante="boton" /><SigueInstagram variante="boton" className="mt-2" /></div>
          <div className="mt-5">
            <p className="text-sm font-bold text-white">Síguenos</p>
            <div className="mt-2"><RedesIconos /></div>
            <InstalarApp variante="oscuro" className="mt-4" />
          </div>
          <div className="mt-5 text-sm">
            <p className="font-bold text-white">Escríbenos</p>
            <a href={`mailto:${CORREO_INFO}`} className="mt-1 block break-all py-1 text-white/75 hover:text-white">{CORREO_INFO}</a>
            <a href={`mailto:${CORREO_EMPRESAS}`} className="block break-all py-1 text-white/75 hover:text-white">{CORREO_EMPRESAS} <span className="text-white/50">· para empresas</span></a>
            <Link to="/contacto" className="mt-1 inline-block py-1 font-semibold text-[#ffd84d] underline">Contacto y ayuda</Link>
          </div>
          <p className="mt-4 max-w-xs rounded-xl bg-white/8 p-3 text-sm text-white/85"><strong>Cuídate:</strong> ninguna empresa seria te cobra por entrevistarte o contratarte. <Link to="/seguridad" className="font-semibold inline-block py-1.5 sm:py-0 text-[#ffd84d] underline">Cómo evitar estafas</Link></p>
        </div>
        <nav aria-label="Empleos por provincia">
          <p className="text-sm font-bold text-white">Empleos por provincia</p>
          <ul className="mt-2 space-y-0.5 text-sm text-white/65 md:mt-3 md:space-y-2">
            {landingsProvincia.slice(0, 7).map((l) => <li key={l.slug}><Link to="/empleos/$slug" params={{ slug: l.slug }} className="block py-1.5 hover:text-white md:inline md:py-0">{l.nombre.replace(/\s*\(.*?\)/, "")}</Link></li>)}
          </ul>
        </nav>
        <nav aria-label="Empleos por área">
          <p className="text-sm font-bold text-white">Empleos por área</p>
          <ul className="mt-2 space-y-0.5 text-sm text-white/65 md:mt-3 md:space-y-2">
            {landingsArea.slice(0, 7).map((l) => <li key={l.slug}><Link to="/empleos/$slug" params={{ slug: l.slug }} className="block py-1.5 hover:text-white md:inline md:py-0">{l.nombre}</Link></li>)}
          </ul>
        </nav>
        <nav aria-label="Enlace Laboral" className="col-span-2 md:col-span-1">
          <p className="text-sm font-bold text-white">Enlace Laboral</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-0.5 text-sm text-white/65 md:mt-3 md:block md:space-y-2">
            <li><Link to="/vacantes" className="block py-1.5 hover:text-white md:inline md:py-0">Todas las vacantes</Link></li>
            <li><Link to="/empresas-contratando" className="block py-1.5 hover:text-white md:inline md:py-0">Empresas contratando</Link></li>
            <li><Link to="/empresas-claras" className="block py-1.5 hover:text-white md:inline md:py-0">Ranking: empresas con vacantes claras</Link></li>
            <li><Link to="/vacantes" search={{ experiencia: "Sin experiencia" }} className="block py-1.5 hover:text-white md:inline md:py-0">Primer empleo</Link></li>
            <li><Link to="/vacantes" search={{ modalidad: "Remoto" }} className="block py-1.5 hover:text-white md:inline md:py-0">Trabajo desde casa</Link></li>
            <li><Link to="/guardadas" className="block py-1.5 hover:text-white md:inline md:py-0">Mi búsqueda</Link></li>
            <li><a href="/banco-de-talento?o=pie" className="block py-1.5 font-semibold text-[#ffd84d] hover:text-white md:inline md:py-0">Banco de Talento</a></li>
            <li><Link to="/encuestas" className="block py-1.5 hover:text-white md:inline md:py-0">Pregunta de la semana</Link></li>
            <li><Link to="/duelo" className="block py-1.5 hover:text-white md:inline md:py-0">Duelo de empresas</Link></li>
            <li><Link to="/empresas-sonadas" className="block py-1.5 hover:text-white md:inline md:py-0">Empresas donde RD sueña trabajar</Link></li>
            <li><Link to="/consegui-empleo" className="block py-1.5 font-semibold text-[#ffd84d] hover:text-white md:inline md:py-0">¿Conseguiste empleo? Cuéntanos</Link></li>
            <li><Link to="/empleo-para-todos" className="block py-1.5 hover:text-white md:inline md:py-0">Empleo para todas las personas</Link></li>
            <li><Link to="/jornadas" className="block py-1.5 hover:text-white md:inline md:py-0">Ferias de empleo</Link></li>
            <li><Link to="/alianzas" className="block py-1.5 hover:text-white md:inline md:py-0">Alianzas: universidades y fundaciones</Link></li>
            <li><Link to="/empresas" className="block py-1.5 hover:text-white md:inline md:py-0">Publicar una vacante</Link></li>
            {TALENTO_LISTO_ACTIVO && <li><a href="/talento-listo?o=pie" className="block py-1.5 font-semibold text-[#ffd84d] hover:text-white md:inline md:py-0">Talento Listo: candidatos en 72 h</a></li>}
            <li><Link to="/blog" className="block py-1.5 hover:text-white md:inline md:py-0">Blog «Entre líneas»</Link></li>
            <li><Link to="/turismo" className="block py-1.5 hover:text-white md:inline md:py-0">Empleos en turismo</Link></li>
            <li><Link to="/industria" className="block py-1.5 hover:text-white md:inline md:py-0">Empleos en zonas francas</Link></li>
            <li><Link to="/primer-empleo" className="block py-1.5 hover:text-white md:inline md:py-0">Primer empleo y pasantías</Link></li>
            <li><Link to="/directo" className="block py-1.5 hover:text-white md:inline md:py-0">Trabajos con familias (Enlace Directo)</Link></li>
            {VITRINA_ACTIVA && <li><Link to="/emprende" className="block py-1.5 hover:text-white md:inline md:py-0">Proveedores para empresas (Enlace Emprende)</Link></li>}
            <li><Link to="/salud" className="block py-1.5 hover:text-white md:inline md:py-0">Empleos en salud</Link></li>
            <li><Link to="/bilingue" className="block py-1.5 hover:text-white md:inline md:py-0">Empleos bilingües</Link></li>
            <li><Link to="/tech" className="block py-1.5 hover:text-white md:inline md:py-0">Empleos de tecnología</Link></li>
            <li><Link to="/remoto" className="block py-1.5 hover:text-white md:inline md:py-0">Empleos desde casa</Link></li>
            <li><Link to="/mandos-medios" className="block py-1.5 hover:text-white md:inline md:py-0">Empleos de supervisión y gerencia</Link></li>
            <li><Link to="/directivos" className="block py-1.5 hover:text-white md:inline md:py-0">Empleos directivos</Link></li>
            <li><Link to="/consultoras" className="block py-1.5 hover:text-white md:inline md:py-0">Consultoras de reclutamiento</Link></li>
            <li><Link to="/entrevista" className="block py-1.5 hover:text-white md:inline md:py-0">Prepárate para tu entrevista</Link></li>
            <li><Link to="/recursos" className="block py-1.5 hover:text-white md:inline md:py-0">Consejos y guías</Link></li>
          </ul>
        </nav>
        {/* Herramientas en su propia columna (antes todo iba en una sola de 22 enlaces y se veía como una escalera). */}
        <nav aria-label="Herramientas gratis" className="col-span-2 md:col-span-1">
          <p className="text-sm font-bold text-white">Herramientas gratis</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-0.5 text-sm text-white/65 md:mt-3 md:block md:space-y-2">
            <li><Link to="/salarios" className="block py-1.5 hover:text-white md:inline md:py-0">Radar salarial: cuánto pagan los puestos</Link></li>
            <li><Link to="/pulso" className="block py-1.5 hover:text-white md:inline md:py-0">El Pulso del empleo: lo que se mueve hoy</Link></li>
            <li><Link to="/observatorio" className="block py-1.5 hover:text-white md:inline md:py-0">Observatorio Laboral: el empleo mes a mes</Link></li>
            <li><Link to="/herramientas/regalia-pascual" className="block py-1.5 hover:text-white md:inline md:py-0">Calculadora de regalía pascual</Link></li>
            <li><Link to="/herramientas/salario-neto" className="block py-1.5 hover:text-white md:inline md:py-0">Calculadora de salario neto</Link></li>
            <li><Link to="/herramientas/liquidacion" className="block py-1.5 hover:text-white md:inline md:py-0">Calculadora de liquidación</Link></li>
            <li><Link to="/herramientas/comparar-ofertas" className="block py-1.5 hover:text-white md:inline md:py-0">Comparador de ofertas</Link></li>
            <li><Link to="/herramientas/brujula" className="block py-1.5 hover:text-white md:inline md:py-0">Brújula del primer empleo</Link></li>
            <li><Link to="/insignias" className="block py-1.5 hover:text-white md:inline md:py-0">Insignias de habilidades</Link></li>
            <li><Link to="/herramientas/verificar-oferta" className="block py-1.5 hover:text-white md:inline md:py-0">Verificador de estafas</Link></li>
            <li><Link to="/herramientas/generador-flyers" className="block py-1.5 hover:text-white md:inline md:py-0">Generador de flyers de vacantes</Link></li>
          </ul>
        </nav>
      </div>
      <p className="relative mx-auto mt-10 flex max-w-7xl pl-12 sm:pl-14 sm:pr-24 flex-wrap justify-between gap-2 border-t border-white/10 pt-6 text-xs text-white/50"><span>© 2026 Enlace Laboral. Hecho en República Dominicana.</span><span className="flex flex-wrap gap-x-4 gap-y-1"><Link to="/legal" className="font-semibold inline-block py-1.5 sm:py-0 text-white/80 hover:text-white">Confianza y legal</Link>{PAGINAS_LEGALES.map((p) => <Link key={p.to} to={p.to} className="font-semibold inline-block py-1.5 sm:py-0 hover:text-white">{p.t}</Link>)}</span></p>
    </footer>
    </>
  );
}
