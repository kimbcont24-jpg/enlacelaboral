import { ArrowUpRight, BadgeCheck, Building2, FileSearch, ShieldCheck, Terminal } from "lucide-react";
import type { CSSProperties } from "react";

import { LogoMarca, useDia, usePrueba, useVista } from "@/components/site/EspacioMarca";
import {
  anuncioRecluta, candidatas, claveDe, claveEmpresas, destinoDe, elegirUna, enlaceLinea, registrar, useConfigMarcas,
  type Destino, type Marca,
} from "@/lib/espacios-marcas";

/**
 * Enlace Tech (/tech): la marca aliada que tenga una línea para «Tecnología» (hoy Neuro STEM Talent).
 * Sale en tres lugares de la página, uno por pantalla como máximo:
 *  1. Bloque grande después de «¿Buscas devs…? Publica gratis aquí» → le habla a quien recluta tech.
 *  2. Tarjeta dentro de las vacantes (después de la 5.ª y de la 17.ª) → ganchos rotativos para reclutadores.
 *  3. Una línea en el paso «Demuéstralo» de la ruta → puerta para quien trabaja en tech.
 * Se enciende y se apaga en Admin → Control → Espacios de marcas → «Secciones por sector».
 * Vistas y clics: espacio `sector`, clave `marca--tech` (y `--emp` para los clics de reclutadores).
 * Regla de NST: no se menciona IA. Kim no aparece como persona.
 */

const AREA = "Tecnología";
const NST = "neuro-stem-talent";
const FICHA_NST = "https://www.neurostemtalent.com/evidencia/ejemplo";

type Aliado = { marca: Marca; linea: Destino; etiqueta: string; rel: string; nst: boolean };

function useAliadoTech(): Aliado | null {
  const { config } = useConfigMarcas();
  const prueba = usePrueba();
  const lista = candidatas(config, "sector", AREA, prueba).filter((m) => m.publico !== "candidatos" && !!destinoDe(m, AREA)?.fraseEmpresas);
  const marca = elegirUna(lista, 0, AREA);
  const linea = marca ? destinoDe(marca, AREA) : null;
  if (!marca || !linea) return null;
  return { marca, linea, etiqueta: config.etiqueta, rel: marca.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer", nst: marca.id === NST };
}

const estilo = (m: Marca) => ({ "--mc": m.color, "--mc2": m.color2 }) as CSSProperties;

/* ---------- 1. Bloque para quien recluta tech ---------- */

export function AliadoTechBloque({ vacantes }: { vacantes: number }) {
  const a = useAliadoTech();
  const clave = a ? claveDe(a.marca, a.linea) : null;
  const ref = useVista(clave, "sector");
  if (!a || !clave) return null;
  const { marca, linea, etiqueta, rel, nst } = a;
  const ficha = marca.ganchos.find((g) => g.id === "ficha")?.url ?? (nst ? FICHA_NST : "");
  const hrefFicha = ficha ? `${ficha}${ficha.includes("?") ? "&" : "?"}utm_source=enlacelaboral&utm_medium=sector&utm_campaign=${marca.id}&utm_content=tech-ficha` : "";
  const puntos = nst
    ? [
        { I: Terminal, t: "Prueba práctica de su especialidad", d: "Código, caso de datos, incidente o ticket: cada perfil se prueba a su manera." },
        { I: ShieldCheck, t: "Identidad y autoría verificadas", d: "Nada de respuestas leídas ni portafolios ajenos. Referencias confirmadas." },
        { I: FileSearch, t: "Ficha de Evidencia, no una pila de CV", d: "Una página por finalista: qué sabe hacer, cómo se comprobó y qué vigilar." },
      ]
    : [];

  return (
    <section ref={ref as React.Ref<HTMLElement>} id="aliado-tech" aria-labelledby="ali-t" style={estilo(marca)} className="relative scroll-mt-24 overflow-hidden rounded-[40px] border-2 border-[#070b14] bg-[#0b1120] text-white shadow-[8px_8px_0_#22d3ee]">
      <div aria-hidden="true" className="te-rejilla pointer-events-none absolute inset-0" />
      <div className="relative grid gap-10 px-5 py-12 sm:px-8 md:px-12 md:py-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:items-center">
        <div className="min-w-0">
          <div className="fx-reveal flex flex-wrap items-center gap-3">
            <span className="rounded-md border-2 border-[#070b14] bg-[#22d3ee] px-2.5 py-0.5 font-mono text-[11px] font-extrabold uppercase tracking-widest text-[#070b14]">{etiqueta}</span>
            <span className="rounded-lg bg-white px-2.5 py-1.5"><LogoMarca marca={marca} className="h-7 max-w-[10rem]" /></span>
          </div>
          <p className="fx-reveal mt-6 font-mono text-sm font-bold text-[#22d3ee]">// hoy {vacantes} vacantes tech compiten por el mismo talento</p>
          <h2 id="ali-t" className="fx-reveal mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">
            {nst ? "¿No tienes tiempo de filtrar CV? Recibe finalistas tech ya evaluados." : linea.fraseEmpresas}
          </h2>
          <p className="fx-reveal mt-5 max-w-2xl text-lg leading-relaxed text-white/80">
            {nst
              ? <>Publicar en Enlace Tech es gratis. Si además necesitas que alguien busque, pruebe y verifique por ti, <b className="text-white">{marca.nombre}</b> lo hace: entrevista por competencias, prueba técnica y <b className="text-white">garantía de reemplazo de 90 días</b> en cada contratación de TI.</>
              : marca.fraseEmpresas}
          </p>
          {puntos.length > 0 && (
            <ul className="mt-7 grid gap-3 sm:grid-cols-3">
              {puntos.map(({ I, t, d }, i) => (
                <li key={t} className="fx-reveal rounded-2xl border border-white/10 bg-white/[0.04] p-4" style={{ "--fx-d": `${i * 90}ms` } as CSSProperties}>
                  <I className="size-5 text-[#22d3ee]" aria-hidden="true" />
                  <p className="mt-2 font-bold leading-snug">{t}</p>
                  <p className="mt-1 text-sm leading-snug text-white/65">{d}</p>
                </li>
              ))}
            </ul>
          )}
          <div className="fx-reveal mt-8 flex flex-wrap gap-3">
            <a href={enlaceLinea(marca, linea, "sector", "empresas")} target="_blank" rel={rel} onClick={() => registrar(claveEmpresas(clave), "sector", "clic")}
              className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl border-2 border-[#070b14] bg-[#22d3ee] px-6 font-extrabold text-[#070b14] shadow-[5px_5px_0_#39ff88]">
              <Building2 className="size-4" aria-hidden="true" /> {linea.botonEmpresas || marca.boton} <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
            {hrefFicha && (
              <a href={hrefFicha} target="_blank" rel={rel} onClick={() => registrar(`${marca.id}--g-ficha`.slice(0, 40), "sector", "clic")}
                className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20">
                <FileSearch className="size-4" aria-hidden="true" /> Mira una ficha de ejemplo
              </a>
            )}
          </div>
        </div>

        {/* Terminal: cómo llega un finalista */}
        <div className="fx-reveal fx-right relative mx-auto w-full max-w-md" aria-label={`Cómo evalúa ${marca.nombre} a un finalista de tecnología`}>
          <div className="overflow-hidden rounded-2xl border-2 border-[#22d3ee] bg-[#0f1626] font-mono text-[13px] shadow-[5px_5px_0_#22d3ee] sm:text-sm">
            <div className="flex items-center gap-2 border-b border-white/10 bg-[#070b14] px-4 py-2.5">
              <span className="size-3 rounded-full bg-[#ff4fd8]" /><span className="size-3 rounded-full bg-[#ffd23f]" /><span className="size-3 rounded-full bg-[#39ff88]" />
              <span className="ml-3 text-xs text-white/50">{nst ? "nst@talento: ~/finalistas" : `${marca.id}: ~/finalistas`}</span>
            </div>
            <ol className="space-y-1.5 p-4 sm:p-5">
              {(nst
                ? [
                    { cmd: "nst evaluar --perfil=backend --nivel=semi-senior" },
                    { out: "✔ prueba práctica revisada por criterio", c: "#39ff88" },
                    { out: "✔ entrevista por competencias", c: "#39ff88" },
                    { out: "✔ identidad y referencias verificadas", c: "#39ff88" },
                    { out: "→ Ficha de Evidencia lista", c: "#22d3ee" },
                    { out: "→ garantía de reemplazo: 90 días", c: "#ffd23f" },
                  ]
                : [{ cmd: "talento --tech" }, { out: `→ ${linea.fraseEmpresas}`, c: "#22d3ee" }]
              ).map((l, i) => (
                <li key={i}>{"cmd" in l ? <span><span className="text-[#ff4fd8]">❯</span> <span className="text-white">{l.cmd}</span></span> : <span style={{ color: l.c }}>{l.out}</span>}</li>
              ))}
              <li className="text-white"><span className="text-[#ff4fd8]">❯</span> <span className="te-cursor inline-block h-4 w-2 translate-y-0.5 bg-[#22d3ee]" /></li>
            </ol>
          </div>
          {nst && (
            <ul aria-label="Perfiles que evalúa" className="mt-5 flex flex-wrap gap-1.5 font-mono text-[11px]">
              {["Desarrollo", "Data", "Infraestructura", "Ciberseguridad", "QA", "Producto", "Soporte", "Automatización"].map((f) => (
                <li key={f} className="rounded-md border border-white/15 bg-white/[0.05] px-2 py-1 text-white/75">{f}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Segunda puerta: quien trabaja en tecnología */}
      {linea.frase && (
        <a href={enlaceLinea(marca, linea, "sector", "candidatos")} target="_blank" rel={rel} onClick={() => registrar(clave, "sector", "clic")}
          className="group relative flex flex-wrap items-center gap-x-4 gap-y-2 border-t-2 border-[#070b14] bg-[#39ff88] px-5 py-4 text-[#070b14] sm:px-8 md:px-12">
          <BadgeCheck className="size-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 basis-64 font-semibold leading-snug"><b>¿Trabajas en tecnología?</b> {nst ? "Entra al banco de talento tech: demuestras lo que sabes con una prueba práctica y quedas a la vista de las empresas que contratan." : linea.frase}</span>
          <span className="inline-flex shrink-0 items-center gap-1 font-mono font-extrabold group-hover:underline">{linea.boton || marca.boton} <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" /></span>
        </a>
      )}
    </section>
  );
}

/* ---------- 2. Tarjeta dentro de las vacantes ---------- */

export function AliadoTechTarjeta({ turno }: { turno: number }) {
  const a = useAliadoTech();
  const dia = useDia();
  // Turnos impares: ganchos rotativos (ficha, garantía, volumen…). El bloque grande ya muestra la línea tech.
  const r = a ? anuncioRecluta(a.marca, "sector", AREA, turno * 2 + 1, dia + 1) : null;
  const ref = useVista(r ? r.clave : null, "sector");
  if (!a || !r) return null;
  const { marca, etiqueta, rel } = a;
  return (
    <aside ref={ref as React.Ref<HTMLElement>} aria-label={`${etiqueta}: ${marca.nombre}`} style={estilo(marca)} className="group flex h-full flex-col overflow-hidden rounded-2xl border-2 border-[#070b14] bg-[#0b1120] text-white shadow-[5px_5px_0_#22d3ee]">
      <span className="flex items-center gap-2 bg-[#070b14] px-4 py-2 font-mono text-xs text-white/70"><span className="size-2.5 rounded-full bg-[#22d3ee]" />aliado.reclutamiento <span className="ml-auto rounded bg-[#22d3ee] px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-[#070b14]">{etiqueta}</span></span>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 font-mono text-xs font-extrabold uppercase tracking-wider text-[#22d3ee]"><Building2 className="size-3.5" aria-hidden="true" />¿Reclutas tech?</p>
          <span className="rounded-md bg-white px-1.5 py-1"><LogoMarca marca={marca} className="h-5 max-w-[7rem]" /></span>
        </div>
        <p className="mt-2.5 text-balance font-extrabold leading-snug">{r.frase}</p>
        <a href={r.href} target="_blank" rel={rel} onClick={() => registrar(r.claveClic, "sector", "clic")} className="mt-4 inline-flex h-11 w-fit items-center gap-1.5 rounded-xl bg-[#22d3ee] px-4 text-sm font-extrabold text-[#070b14] transition hover:gap-2.5">{r.boton} <ArrowUpRight className="size-4" aria-hidden="true" /></a>
        {r.candidatos && (
          <a href={r.candidatos.href} target="_blank" rel={rel} onClick={() => registrar(r.candidatos!.clave, "sector", "clic")} className="mt-auto block border-t border-white/15 pt-3 text-[13px] leading-snug text-white/70 hover:text-white">
            <span className="font-bold text-white">¿Trabajas en tech?</span> Entra al banco de talento evaluado. <span className="whitespace-nowrap font-bold text-[#39ff88]">{r.candidatos.boton} →</span>
          </a>
        )}
      </div>
    </aside>
  );
}

/* ---------- 3. Línea en el paso «Demuéstralo» ---------- */

export function AliadoTechRuta() {
  const a = useAliadoTech();
  const clave = a ? claveDe(a.marca, a.linea) : null;
  const ref = useVista(clave ? `${clave}-ruta`.slice(0, 40) : null, "sector");
  if (!a || !clave || !a.linea.frase) return null;
  const { marca, linea, rel } = a;
  return (
    <a ref={ref as React.Ref<HTMLAnchorElement>} href={enlaceLinea(marca, linea, "sector", "candidatos")} target="_blank" rel={rel} onClick={() => registrar(`${clave}-ruta`.slice(0, 40), "sector", "clic")}
      className="mt-3 block rounded-xl border border-dashed border-[#a78bfa] bg-[#f5f3ff] p-3 text-[13px] leading-snug text-[#4b5578] hover:border-solid">
      <span className="font-bold text-[#070b14]">¿Quieres ir más lejos?</span> En el banco de talento tech de {marca.nombre} te evalúan con una prueba práctica. <span className="font-bold text-[#7c3aed]">{linea.boton || "Conocer"} ↗</span>
    </a>
  );
}
