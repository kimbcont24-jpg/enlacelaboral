import { Link } from "@tanstack/react-router";

import { FondoNoche, VacantesEnMapa } from "@/components/site/PaisEncendido";
import { SearchBar } from "@/components/site/SearchBar";
import { textosPorDefecto, useContenido } from "@/lib/contenido";
import type { Vacante } from "@/lib/vacantes";

type Props = {
  puesto: string; provincia: string; onPuesto: (v: string) => void; onProvincia: (v: string) => void; onBuscar: () => void;
  /** La persona tocó el buscador: buen momento para ir trayendo la lista de vacantes. */
  onEmpezar: () => void;
  /** Las calcula el servidor (lib/paquete-portada): primero las fijadas en Admin → Control, luego aliadas con buen salario, luego las de siempre. */
  tarjetas: Vacante[];
};

export function Hero({ puesto, provincia, onPuesto, onProvincia, onBuscar, onEmpezar, tarjetas }: Props) {
  const t = useContenido();
  // Textos de versiones anteriores guardados en el panel: se reemplazan por los nuevos.
  const viejo = (v: string) => v.startsWith("Encuentra tu próximo empleo") || v.startsWith("Conectamos talento con oportunidades reales") || v.startsWith("Tu enlace con el empleo");
  const titulo = viejo(t.hero_titulo) ? textosPorDefecto.hero_titulo : t.hero_titulo;
  const deSiempre = viejo(t.hero_subtitulo) || t.hero_subtitulo.startsWith("Reunimos vacantes") || t.hero_subtitulo.startsWith("Vacantes reales de empresas e instituciones") || t.hero_subtitulo === textosPorDefecto.hero_subtitulo;
  const subtitulo = deSiempre ? textosPorDefecto.hero_subtitulo : t.hero_subtitulo;
  const corte = subtitulo.indexOf(". ") + 1;
  const [frase, resto] = corte ? [subtitulo.slice(0, corte), subtitulo.slice(corte + 1)] : [subtitulo, ""];
  const chip = "rounded-full bg-white/12 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-white/25";

  return (
    <header className="hero-dark noche px-4 pt-6 sm:px-6 sm:pt-10 md:pt-12">
      <FondoNoche />
      <VacantesEnMapa tarjetas={tarjetas} />
      <div className="pointer-events-none relative mx-auto max-w-6xl">
        <div className="pointer-events-auto min-w-0 lg:max-w-[40rem]">
        <h1 className="ini-titular entra">{titulo}</h1>
        <p className="entra mt-2.5 max-w-xl text-white/85 [animation-delay:80ms] sm:mt-4 sm:text-lg">
          {/* La primera frase va en su propia línea y destacada. */}
          <strong className="block font-bold text-white">{frase}</strong>{resto}
        </p>

        <div onFocus={onEmpezar} className="ini-busca entra mt-5 [animation-delay:160ms] sm:mt-7 [&_button]:rounded-full md:[&_form]:rounded-full md:[&_form]:pl-5 [&_form]:rounded-[1.75rem] [&_form]:border-transparent [&_form]:text-foreground [&_form]:shadow-[0_20px_50px_-20px_rgba(0,0,0,.6)]">
          <SearchBar puesto={puesto} provincia={provincia} onPuesto={onPuesto} onProvincia={onProvincia} onSubmit={onBuscar} ctaLabel="Buscar" />
        </div>

        <div className="-mx-4 mt-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:mt-5 md:flex-wrap md:overflow-visible md:px-0 lg:w-max [&::-webkit-scrollbar]:hidden [&>a]:shrink-0 [&>a]:whitespace-nowrap">
          <span className="mr-1 hidden text-sm text-white/75 xl:inline">Búsquedas rápidas:</span>
          <Link to="/vacantes" search={{ q: "Servicio al cliente" }} className={chip}>Servicio al cliente</Link>
          <Link to="/remoto" className={chip}>Desde casa</Link>
          <Link to="/vacantes" search={{ experiencia: "Sin experiencia" }} className={chip}>Primer empleo</Link>
          <Link to="/descubrir" className="-order-2 rounded-full bg-[#ffd84d] px-3.5 py-1.5 md:order-none text-sm font-extrabold text-[#3d2f00] hover:bg-[#ffe27a]">Descubrir deslizando</Link>
        </div>

        </div>
      </div>
    </header>
  );
}
