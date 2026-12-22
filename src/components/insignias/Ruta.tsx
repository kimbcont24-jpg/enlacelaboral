import { useEffect, useId, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";

import { LogoMarca } from "@/components/site/EspacioMarca";
import { MarcaPerfila, Medalla } from "@/components/insignias/Sello";
import { enPrueba, enlaceCon, registrar, useConfigMarcas, vigente, type ConfigMarcas, type Marca } from "@/lib/espacios-marcas";
import { DETALLE } from "@/lib/insignias-areas";
import type { Nivel, PruebaInsignia } from "@/lib/insignias-datos";

/**
 * El puente de la insignia a la evaluación completa.
 * La insignia mira una habilidad; el resto de la persona (personalidad, razonamiento, integridad…) es una evaluación.
 * Perfila y CENTALIA salen con nombre solo si están encendidas en Admin → Control → «Espacios de marcas»
 * (interruptor general, la marca y el espacio «Ruta de las insignias»). Mientras tanto se explica la idea sin nombrar
 * ninguna marca y sin prometer fechas. Con la vista previa de la administradora se ven como si estuvieran encendidas.
 */
type Css = CSSProperties & Record<`--${string}`, string | number>;
const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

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

function EnlaceMarca({ m, className, children }: { m: Marca; className: string; children: React.ReactNode }) {
  return <a href={enlaceCon(m, "insignias")} target="_blank" rel={m.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer"} onClick={() => registrar(m.id, "insignias", "clic")} className={className}>{children}</a>;
}

/** El logo que se subió en el panel; si Perfila todavía no tiene uno, su símbolo dibujado. */
const Logo = ({ m, size, oscuro = false }: { m: Marca; size: number; oscuro?: boolean }) =>
  !m.logo && plano(m.nombre).includes("perfila") ? <MarcaPerfila size={size} /> : <LogoMarca marca={m} oscuro={oscuro} className="h-11 min-w-11 text-sm" />;

/* ───────── La figura: una persona vista por seis lados, y la insignia es uno ───────── */
const LADOS = ["Una habilidad", "Personalidad", "Razonamiento", "Integridad", "Manejo de presión", "Trabajo en equipo"];
const P = (r: number, g: number) => { const t = (g * Math.PI) / 180; return `${(220 + r * Math.cos(t)).toFixed(2)},${(220 + r * Math.sin(t)).toFixed(2)}`; };

function Persona() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <div data-scrub className="ins-persona" style={{ position: "relative" }}>
      <svg viewBox="0 0 440 440" role="img" aria-label={`Una insignia mira una habilidad. Una evaluación completa mira también ${LADOS.slice(1).join(", ").toLowerCase()}.`} style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}>
        {LADOS.map((l, i) => {
          const c = -90 + i * 60, a = c - 28.2, b = c + 28.2, abajo = Math.sin((c * Math.PI) / 180) > 0.1;
          return (
            <g key={l} style={{ "--i": i } as Css}>
              <path d={`M${P(186, a)}A186,186 0 0 1 ${P(186, b)}`} fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth="56" />
              <path className={i ? "arco" : ""} pathLength={1} d={`M${P(186, a)}A186,186 0 0 1 ${P(186, b)}`} fill="none" stroke={i ? "#5B39F9" : "#f9c400"} strokeWidth="56" />
              <path id={`${uid}${i}`} d={abajo ? `M${P(192, b)}A192,192 0 0 0 ${P(192, a)}` : `M${P(180, a)}A180,180 0 0 1 ${P(180, b)}`} fill="none" />
              <text className={i ? "rotulo" : ""} fontSize="17" fontWeight="800" textAnchor="middle" fill={i ? "#fff" : "#06004b"}><textPath href={`#${uid}${i}`} startOffset="50%">{l}</textPath></text>
            </g>
          );
        })}
      </svg>
      <div className="ins-persona-centro">
        <Medalla prueba="servicio_cliente" nivel="destacado" size={180} oscuro />
        <span>Tu insignia mira un lado</span>
      </div>
    </div>
  );
}

/** Sección de /insignias: de la insignia a la evaluación completa. */
export function Puente() {
  const { centalia, perfila, etiqueta } = useMarcasRuta();
  useVistaMarca(centalia);
  useVistaMarca(perfila);
  return (
    <section className="ins-puente ins-oscuro ins-seccion" aria-labelledby="t-puente">
      <div className="ins-caja ins-puente-red">
        <div>
          <h2 id="t-puente" className="ins-t ins-t2">Una insignia cuenta una parte de ti</h2>
          <p className="ins-bajada">Dice cómo resolviste situaciones de una habilidad. Para conocer a alguien completo hacen falta otras cosas, como su personalidad, la forma en que razona o lo que hace cuando hay presión.</p>
          {perfila ? (
            <div style={{ marginTop: 28 }}>
              <p style={{ display: "flex", alignItems: "center", gap: 14, margin: 0 }}><Logo m={perfila} size={46} oscuro /><span style={{ lineHeight: 1.2 }}><b className="ins-t" style={{ display: "block", fontSize: 27 }}>{perfila.nombre}</b><span style={{ fontSize: 15, color: "#dcd6ff" }}>{etiqueta}</span></span></p>
              <p style={{ margin: "14px 0 0", maxWidth: "52ch" }}>De eso se encarga <b>{perfila.nombre}</b>. La empresa pide la evaluación, la persona la responde desde su celular y sale un informe con guía para la entrevista.</p>
              <EnlaceMarca m={perfila} className="ins-btn mt-5">Conocer {perfila.nombre} <ArrowUpRight className="size-5" /></EnlaceMarca>
            </div>
          ) : (
            <p className="ins-bajada">Eso lo mira una evaluación completa, y la pide la empresa cuando ya te está considerando. La insignia es un buen primer paso: llegas sabiendo cómo son las pruebas y con algo que mostrar.</p>
          )}
          {centalia && (
            <p style={{ margin: "26px 0 0", paddingTop: 20, borderTop: "1px solid rgb(255 255 255 / .22)", maxWidth: "52ch" }}>
              ¿Prefieres practicar antes de repetir una prueba? <EnlaceMarca m={centalia} className="ins-enlace">{centalia.boton} en {centalia.nombre}</EnlaceMarca>
            </p>
          )}
        </div>
        <Persona />
      </div>
    </section>
  );
}

/** Al final de la prueba: practicar lo que faltó y, si ganó, la evaluación completa. Solo si las marcas están encendidas. */
export function SiguientePaso({ prueba, nivel }: { prueba: PruebaInsignia; nivel: Nivel | null }) {
  const { centalia, perfila } = useMarcasRuta();
  useVistaMarca(centalia);
  useVistaMarca(nivel ? perfila : null);
  if (!centalia && !(nivel && perfila)) return null;
  return (
    <section className="pru-bloque" aria-label="Para seguir">
      <h2>Para seguir</h2>
      {centalia && (
        <div className="pru-marca">
          <Logo m={centalia} size={42} />
          <p>Practica {DETALLE[prueba].fortalecer}. <EnlaceMarca m={centalia} className="ins-enlace">{centalia.boton} en {centalia.nombre}</EnlaceMarca></p>
        </div>
      )}
      {nivel && perfila && (
        <div className="pru-marca">
          <Logo m={perfila} size={42} />
          <p>Esta insignia mira una habilidad. Una evaluación completa mira también personalidad y razonamiento. <EnlaceMarca m={perfila} className="ins-enlace">Conocer {perfila.nombre}</EnlaceMarca></p>
        </div>
      )}
    </section>
  );
}

/** Para la empresa que verifica una insignia: si quiere mirar más que una habilidad, Perfila. */
export function PerfilaParaEmpresas({ compacto = false }: { compacto?: boolean }) {
  const { perfila, etiqueta } = useMarcasRuta();
  useVistaMarca(perfila);
  if (!perfila) return null;
  if (compacto) {
    return (
      <p className="mt-3 rounded-xl bg-[#06004b]/[0.04] px-3 py-2 text-xs text-[#4b4680]">
        <span className="font-bold text-[#06004b]">Una insignia mira una habilidad.</span> {perfila.fraseEmpresas}.{" "}
        <EnlaceMarca m={perfila} className="font-extrabold text-[#5B39F9] hover:underline">{perfila.boton} en {perfila.nombre}</EnlaceMarca>
      </p>
    );
  }
  return (
    <aside className="ver-perfila" aria-label={perfila.nombre}>
      <Logo m={perfila} size={50} oscuro />
      <div>
        <h2>¿Necesitas conocer más que una habilidad?</h2>
        <p>{perfila.fraseEmpresas}. <span style={{ opacity: 0.75 }}>{etiqueta}.</span></p>
      </div>
      <EnlaceMarca m={perfila} className="ins-btn ins-btn-chico">{perfila.boton}</EnlaceMarca>
    </aside>
  );
}
