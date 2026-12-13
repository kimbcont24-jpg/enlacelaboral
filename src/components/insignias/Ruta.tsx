import { useEffect, useState, type CSSProperties } from "react";
import { ArrowRight, BookOpen, Lock, Microscope, Sparkles } from "lucide-react";

import { LogoMarca } from "@/components/site/EspacioMarca";
import { Medalla } from "@/components/insignias/Sello";
import { enPrueba, enlaceCon, registrar, useConfigMarcas, vigente, type ConfigMarcas, type Marca } from "@/lib/espacios-marcas";
import { NIVEL_TXT, infoPrueba, type Nivel, type PruebaInsignia } from "@/lib/insignias-datos";

/**
 * La ruta de crecimiento: la insignia es el primer escalón.
 *   1. Demuéstralo  → insignia de Enlace (gratis, plata u oro).
 *   2. Fortalécelo  → capacitación (CENTALIA).
 *   3. Certifícalo  → evaluación profesional completa (Perfila).
 * Las marcas salen solo si están encendidas en Admin → Control → «Espacios de marcas»
 * (interruptor general, la marca y el espacio «Ruta de las insignias»). Si no, el escalón
 * dice «Muy pronto» sin nombrar ninguna marca. Con la vista previa de la administradora, se ven igual.
 */

type Css = CSSProperties & Record<`--${string}`, string | number>;
const plano = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function buscar(config: ConfigMarcas, nombre: string): Marca | null {
  return config.marcas.find((m) => m.id === nombre || plano(m.nombre).includes(nombre)) ?? null;
}

/** Perfila y CENTALIA, solo si se pueden mostrar aquí. */
export function useMarcasRuta() {
  const { config } = useConfigMarcas();
  const [prueba, setPrueba] = useState(false);
  useEffect(() => { setPrueba(enPrueba()); }, []);
  const ver = (m: Marca | null) => (m && config.espacios.insignias !== false && ((config.activo && vigente(m)) || prueba) ? m : null);
  return { centalia: ver(buscar(config, "centalia")), perfila: ver(buscar(config, "perfila")), etiqueta: config.etiqueta };
}

/** Cuenta una vista por visita (no cuenta en la vista previa de la administradora). */
function useVistaMarca(m: Marca | null) {
  useEffect(() => { if (m) registrar(m.id, "insignias", "vista"); }, [m]);
}

function BotonMarca({ m, texto, oscuro = false }: { m: Marca; texto?: string; oscuro?: boolean }) {
  const rel = m.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer";
  return (
    <a href={enlaceCon(m, "insignias")} target="_blank" rel={rel} onClick={() => registrar(m.id, "insignias", "clic")}
      className={`fx-btn inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-extrabold ${oscuro ? "bg-white text-[#06004b]" : "text-white"}`}
      style={oscuro ? undefined : { backgroundColor: m.color }}>
      {texto ?? m.boton} <ArrowRight className="size-4" />
    </a>
  );
}

function MuyPronto({ oscuro = false }: { oscuro?: boolean }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${oscuro ? "bg-white/10 text-white/80" : "bg-[#06004b]/[0.06] text-[#4b4680]"}`}><Lock className="size-3.5" /> Muy pronto</span>;
}

/** Sección de /insignias: el camino se dibuja al bajar y cada escalón se enciende en orden. */
export function RutaTalento() {
  const { centalia, perfila, etiqueta } = useMarcasRuta();
  useVistaMarca(centalia);
  useVistaMarca(perfila);
  const estaciones = [
    {
      n: "Demuéstralo", c: "#5B39F9", arte: <Medalla prueba="servicio_cliente" nivel="destacado" size={92} />,
      titulo: "Tu insignia de Enlace", texto: "Una prueba corta y gratis. Ganas plata u oro, y va en tu CV, en tus aplicaciones y en tu LinkedIn.",
      pie: <a href="#pruebas" className="fx-btn inline-flex h-11 items-center gap-2 rounded-full bg-[#f9c400] px-5 text-sm font-extrabold text-[#06004b]">Empezar aquí <ArrowRight className="size-4" /></a>,
      marca: null as Marca | null,
    },
    {
      n: "Fortalécelo", c: "#12a5a0", arte: <span className="ins-estacion-icono" style={{ background: centalia?.color ?? "#12a5a0" }}><BookOpen className="size-10" /></span>,
      titulo: centalia ? `Capacítate con ${centalia.nombre}` : "Cursos para subir de nivel",
      texto: centalia ? `${centalia.frase}. Ideal para pasar de plata a oro.` : "Cursos cortos y prácticos para reforzar lo que mide cada insignia y pasar de plata a oro.",
      pie: centalia ? <BotonMarca m={centalia} /> : <MuyPronto />,
      marca: centalia,
    },
    {
      n: "Certifícalo", c: "#d99a00", arte: <span className="ins-estacion-icono" style={{ background: perfila?.color ?? "#06004b" }}><Microscope className="size-10" /></span>,
      titulo: perfila ? `Evaluación completa con ${perfila.nombre}` : "Evaluación profesional completa",
      texto: "Más habilidades, pruebas psicométricas y un informe de tus fortalezas, para cuando una empresa quiere conocerte a fondo.",
      pie: perfila ? <BotonMarca m={perfila} texto="Conocer Perfila" /> : <MuyPronto />,
      marca: perfila,
    },
  ];
  return (
    <section aria-labelledby="t-ruta" className="ins-ruta relative overflow-x-clip">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="fx-reveal mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-1.5 text-sm font-extrabold uppercase tracking-[0.16em] text-[#5B39F9]"><Sparkles className="size-4" /> Tu ruta de crecimiento</p>
          <h2 id="t-ruta" className="mt-2 text-[34px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[48px]">La insignia es solo el comienzo</h2>
          <p className="mt-3 text-[17px] leading-relaxed text-[#4b4680]">Primero demuestras lo que sabes. Después lo fortaleces. Y cuando estés listo, lo certificas a fondo. Cada escalón te acerca a un mejor empleo.</p>
        </div>
        <div data-scrub="steps" className="relative mt-14" style={{ "--n": 3 } as Css}>
          <svg aria-hidden="true" viewBox="0 0 1000 140" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-6 hidden h-36 w-full md:block">
            <defs>
              <linearGradient id="ins-camino" x1="0" x2="1"><stop offset="0" stopColor="#5B39F9" /><stop offset=".5" stopColor="#12a5a0" /><stop offset="1" stopColor="#f9c400" /></linearGradient>
            </defs>
            <path d="M120,70 C 300,-10 360,150 500,70 S 720,-10 880,70" fill="none" stroke="#06004b" strokeOpacity=".1" strokeWidth="4" strokeDasharray="2 12" strokeLinecap="round" />
            <path className="ins-camino" d="M120,70 C 300,-10 360,150 500,70 S 720,-10 880,70" fill="none" stroke="url(#ins-camino)" strokeWidth="5" strokeLinecap="round" pathLength={1000} />
          </svg>
          <ol className="relative grid gap-6 md:grid-cols-3">
            {estaciones.map((e, i) => (
              <li key={e.n} className="ins-estacion relative flex flex-col items-center rounded-[1.75rem] bg-white p-6 text-center shadow-[0_30px_60px_-36px_rgb(6_0_75/0.5)] ring-1 ring-[#ece9f7]" style={{ "--i": i, "--c": e.c } as Css}>
                <span className="ins-estacion-arte grid h-28 place-items-center">{e.arte}</span>
                <p className="mt-3 text-xs font-extrabold uppercase tracking-[0.16em]" style={{ color: e.c === "#d99a00" ? "#a86f00" : e.c }}>Escalón {i + 1} · {e.n}</p>
                {e.marca && <span className="mt-2 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#4b4680]"><LogoMarca marca={e.marca} className="h-7 min-w-7 rounded-lg text-[11px]" /> {etiqueta}</span>}
                <h3 className="mt-2 text-xl font-extrabold leading-tight">{e.titulo}</h3>
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-[#4b4680]">{e.texto}</p>
                <div className="mt-5">{e.pie}</div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/**
 * Después de la prueba: el siguiente escalón (pantalla oscura del resultado).
 * Ganó en plata → subir a oro; siempre → capacitación del tema; ganó → evaluación completa.
 * No la logró → la capacitación es la ayuda del momento.
 */
export function SiguienteEscalon({ prueba, nivel }: { prueba: PruebaInsignia; nivel: Nivel | null }) {
  const { centalia, perfila } = useMarcasRuta();
  useVistaMarca(centalia);
  useVistaMarca(nivel ? perfila : null);
  const info = infoPrueba(prueba);
  if (!centalia && !(nivel && perfila)) return null;
  return (
    <div className="mt-4 rounded-2xl bg-white/[0.08] p-4 text-left ring-1 ring-white/10">
      <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#f9c400]">{nivel ? "Tu siguiente escalón" : "Prepárate para la próxima"}</p>
      {centalia && (
        <div className="mt-3 flex items-start gap-3">
          <LogoMarca marca={centalia} oscuro className="h-9 min-w-9 text-xs" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold leading-snug text-white">{nivel === "solido" ? "De plata a oro: " : nivel ? "Sigue creciendo: " : ""}{info ? `aprende ${info.fortalecer}` : centalia.frase}.</p>
            <a href={enlaceCon(centalia, "insignias")} target="_blank" rel="noopener noreferrer" onClick={() => registrar(centalia.id, "insignias", "clic")} className="mt-1 inline-flex items-center gap-1 text-sm font-extrabold text-[#f9c400] hover:underline">{centalia.boton} en {centalia.nombre} <ArrowRight className="size-4" /></a>
          </div>
        </div>
      )}
      {nivel && perfila && (
        <div className="mt-3 flex items-start gap-3 border-t border-white/10 pt-3">
          <LogoMarca marca={perfila} oscuro className="h-9 min-w-9 text-xs" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold leading-snug text-white">Nivel {NIVEL_TXT[nivel]} logrado. El próximo paso es una evaluación completa con informe de tus fortalezas.</p>
            <a href={enlaceCon(perfila, "insignias")} target="_blank" rel="noopener noreferrer" onClick={() => registrar(perfila.id, "insignias", "clic")} className="mt-1 inline-flex items-center gap-1 text-sm font-extrabold text-[#f9c400] hover:underline">Conocer {perfila.nombre} <ArrowRight className="size-4" /></a>
          </div>
        </div>
      )}
    </div>
  );
}

/** Para la empresa que verifica una insignia: si quiere medir más, Perfila. */
export function PerfilaParaEmpresas({ compacto = false }: { compacto?: boolean }) {
  const { perfila, etiqueta } = useMarcasRuta();
  useVistaMarca(perfila);
  if (!perfila) return null;
  if (compacto) {
    return (
      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-[#06004b]/[0.04] px-3 py-2 text-xs text-[#4b4680]">
        <span className="font-bold text-[#06004b]">¿Quieres medir más que una habilidad?</span> {perfila.fraseEmpresas}.
        <a href={enlaceCon(perfila, "insignias")} target="_blank" rel="noopener noreferrer" onClick={() => registrar(perfila.id, "insignias", "clic")} className="inline-flex items-center gap-1 font-extrabold text-[#5B39F9] hover:underline">{perfila.boton} en {perfila.nombre} <ArrowRight className="size-3.5" /></a>
      </p>
    );
  }
  return (
    <div className="flex flex-col items-start gap-3 border-t border-[#ece9f7] px-6 py-5 sm:flex-row sm:items-center">
      <LogoMarca marca={perfila} className="h-10 min-w-10 text-xs" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#4b4680]">{etiqueta} · para empresas</p>
        <p className="text-sm font-bold leading-snug">Esta insignia mide una habilidad. {perfila.fraseEmpresas}.</p>
      </div>
      <BotonMarca m={perfila} />
    </div>
  );
}
