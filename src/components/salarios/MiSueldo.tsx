import { Link } from "@tanstack/react-router";
import { ArrowRight, Calculator, Check, Copy, HeartHandshake, MessageCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Compartir } from "@/components/salarios/Piezas";
import { salarioNeto } from "@/lib/calculos";
import { areas } from "@/lib/data";
import { MIN_RANGO, confiable, filtrar, pesos, posicion, resumir, type Observacion } from "@/lib/radar-salarial";
import { medirSalarios } from "@/lib/salario-aportes";

const RAPIDOS = [20_000, 25_000, 30_000, 40_000, 60_000];
const campo = "h-12 w-full rounded-xl border border-[#0a2f5c]/15 bg-white px-3 text-base font-semibold text-[#14213a] outline-none focus:ring-4 focus:ring-[#ffd84d]";

/**
 * «¿Cómo está mi sueldo?»: el centro de /salarios. Todo se calcula en el teléfono; el monto no sale de ahí.
 * Compara contra el grupo más parecido que tenga datos suficientes y de varias empresas: puesto → área → todas.
 */
export function MiSueldo({ obs, salario, onSalario, area, onArea, onAportar }: { obs: Observacion[]; salario: number; onSalario: (n: number) => void; area: string; onArea: (a: string) => void; onAportar: (puesto: string) => void }) {
  const [txt, setTxt] = useState("");
  const [puesto, setPuesto] = useState("");
  const cambiar = (v: string) => { const n = Math.min(2_000_000, Number(v.replace(/\D/g, "")) || 0); setTxt(n ? n.toLocaleString("en-US") : ""); onSalario(n); };

  const grupo = useMemo(() => {
    const todas = filtrar(obs, {});
    const q = puesto.trim();
    const dePuesto = q.length > 2 ? filtrar(todas, { q, todas: true }) : [];
    if (confiable(dePuesto, MIN_RANGO, 3, 0.67)) return { obs: dePuesto, de: `vacantes de «${q}»`, amplio: false, falto: false };
    const deArea = area ? todas.filter((o) => o.area === area) : [];
    if (confiable(deArea)) return { obs: deArea, de: `vacantes de ${area}`, amplio: false, falto: q.length > 2 };
    return { obs: todas, de: "vacantes publicadas", amplio: true, falto: q.length > 2 || !!area };
  }, [obs, puesto, area]);
  const r = useMemo(() => resumir(grupo.obs), [grupo]);
  const listo = salario >= 8_000 && !!r && r.n >= MIN_RANGO;
  const de10 = listo ? posicion(salario, r) : 0;
  const mejores = useMemo(() => (listo ? grupo.obs.filter((o) => o.abierta && o.salarioMin > salario) : []), [grupo, salario, listo]);
  const neto = listo ? salarioNeto(salario) : null;

  useEffect(() => { if (!listo) return; const t = setTimeout(() => medirSalarios("sueldo_comparar"), 2500); return () => clearTimeout(t); }, [listo]);

  return (
    <section id="mi-sueldo" aria-labelledby="mi-sueldo-t" className="scroll-mt-24 overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-soft)]">
      <div className="grid lg:grid-cols-[1fr_1.35fr]">
        <div className="bg-[#eaf2ff] p-6 text-[#0a2f5c] md:p-8">
          <h2 id="mi-sueldo-t" className="text-3xl font-extrabold tracking-tight md:text-4xl">¿Cómo está mi sueldo?</h2>
          <p className="mt-2 text-[#0a2f5c]/80">Compáralo con lo que ofrecen las vacantes. Se calcula en tu equipo: no guardamos el monto.</p>
          <label className="mt-6 block text-sm font-bold">Sueldo mensual, antes de descuentos
            <span className="mt-1.5 flex h-16 items-center gap-2 rounded-2xl border border-[#0a2f5c]/15 bg-white px-4 text-[#14213a] focus-within:ring-4 focus-within:ring-[#ffd84d]">
              <span className="text-lg font-extrabold text-[#556275]">RD$</span>
              <input inputMode="numeric" autoComplete="off" value={txt} onChange={(e) => cambiar(e.target.value)} placeholder="35,000" className="h-full w-full min-w-0 bg-transparent text-3xl font-extrabold tabular-nums outline-none placeholder:text-[#556275]/50" />
            </span>
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {RAPIDOS.map((n) => <button key={n} type="button" onClick={() => cambiar(String(n))} className="min-h-9 rounded-full bg-white px-3 text-sm font-bold tabular-nums ring-1 ring-[#0a2f5c]/15 hover:bg-[#ffd84d]">{n.toLocaleString("en-US")}</button>)}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <label className="block text-sm font-bold">Área
              <select value={area} onChange={(e) => onArea(e.target.value)} className={`mt-1.5 ${campo}`}><option value="">Todas las áreas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select>
            </label>
            <label className="block text-sm font-bold">Puesto (opcional)
              <input value={puesto} onChange={(e) => setPuesto(e.target.value)} maxLength={60} autoComplete="off" placeholder="Auxiliar de contabilidad" className={`mt-1.5 ${campo} placeholder:font-normal placeholder:text-[#556275]`} />
            </label>
          </div>
        </div>

        {!listo ? (
          <div className="grid place-items-center p-8 text-center">
            <div className="max-w-sm">
              <Diez llenos={6} apagado />
              <p className="mt-6 text-lg font-bold">Escribe tu sueldo y mira dónde queda entre 10 vacantes.</p>
              <p className="mt-1 text-muted-foreground">También sirve para una oferta que te hicieron.</p>
            </div>
          </div>
        ) : (
          <div className="p-6 md:p-8" aria-live="polite">
            <Diez llenos={de10} />
            <p className="mt-5 text-balance text-2xl font-extrabold leading-tight md:text-3xl">
              {de10 === 0 ? <>Casi todas las {grupo.de} ofrecen más.</> : de10 === 10 ? <>Está entre los sueldos más altos de las {grupo.de}.</> : <>Está por encima de <mark className="whitespace-nowrap rounded-lg bg-[#ffd84d] px-2 text-[#0a2f5c]">{de10} de cada 10</mark> {grupo.de}.</>}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{r.n} vacantes, sueldo típico {pesos(r.mediana)}.{grupo.falto && " De tu selección todavía hay pocos datos de empresas distintas, por eso usamos un grupo más amplio."}</p>

            <dl className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#e9f8f0] p-4 text-[#0b5c33]"><dt className="text-sm font-bold">Te llega al mes</dt><dd className="mt-1 text-xl font-extrabold tabular-nums sm:text-2xl">{pesos(neto!.neto)}</dd><dd className="text-sm">{pesos(neto!.neto / 2)} por quincena</dd></div>
              <div className="rounded-2xl bg-[#eaf2ff] p-4 text-[#0a2f5c]"><dt className="text-sm font-bold">Abiertas que ofrecen más</dt><dd className="mt-1 text-xl font-extrabold tabular-nums sm:text-2xl">{mejores.length}</dd><dd className="text-sm">de {grupo.obs.filter((o) => o.abierta).length} abiertas con sueldo</dd></div>
            </dl>

            <Paso de10={de10} salario={salario} p25={r.p25} p75={r.p75} de={grupo.amplio ? "" : `${r.n} ${grupo.de}`} mejores={mejores} />

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-border pt-5 text-sm font-bold">
              <button type="button" onClick={() => onAportar(puesto.trim())} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-4 text-white hover:bg-[#123f78]"><HeartHandshake className="size-4" aria-hidden="true" /> Aportarlo de forma anónima</button>
              <Link to="/herramientas/salario-neto" search={{ bruto: salario }} className="inline-flex min-h-11 items-center gap-1.5 text-[#1557c4] hover:underline"><Calculator className="size-4" aria-hidden="true" /> Ver los descuentos</Link>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Es una orientación con montos publicados. No cuenta tus beneficios, horario ni estabilidad, y no mide lo que vales.</p>
          </div>
        )}
      </div>
      {listo && de10 >= 5 && <Compartir de10={de10} etiqueta={grupo.de} />}
    </section>
  );
}

/** Diez vacantes, una por figura: las amarillas ofrecen menos que el sueldo escrito. */
function Diez({ llenos, apagado }: { llenos: number; apagado?: boolean }) {
  return (
    <div role="img" aria-label={apagado ? "Ejemplo de comparación" : `${llenos} de 10 vacantes ofrecen menos`} className={apagado ? "opacity-40" : ""}>
      <div className="grid grid-cols-10 gap-1 sm:gap-2" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <svg key={i} viewBox="0 0 40 44" className={`w-full transition-all duration-500 motion-reduce:transition-none ${i < llenos ? "text-[#ffc61a]" : "text-[#cfdcee]"}`} style={{ transitionDelay: `${i * 60}ms`, transform: i < llenos ? "translateY(-4px)" : "none" }}>
            <path d="M14 13V9a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v4" fill="none" stroke="currentColor" strokeWidth={4} />
            <rect x={2} y={12} width={36} height={27} rx={7} fill="currentColor" />
            <rect x={16} y={22} width={8} height={7} rx={2} fill="#0a2f5c" fillOpacity={i < llenos ? 0.85 : 0.25} />
          </svg>
        ))}
      </div>
      {!apagado && <p className="mt-2 flex justify-between text-sm text-muted-foreground" aria-hidden="true"><span>{llenos > 0 ? "Ofrecen menos" : ""}</span><span>{llenos < 10 ? "Ofrecen más" : ""}</span></p>}
    </div>
  );
}

/** Qué hacer con el resultado. Nunca juzga: propone un paso y da la frase lista para copiar. */
function Paso({ de10, salario, p25, p75, de, mejores }: { de10: number; salario: number; p25: number; p75: number; /** Con qué se comparó; vacío si fue contra todas, y entonces la frase no da cifras. */ de: string; mejores: Observacion[] }) {
  const [copiado, setCopiado] = useState(false);
  const alto = de10 >= 8;
  const titulo = alto ? "Mira el paquete completo" : de10 >= 5 ? "Usa el dato en tu próxima conversación" : "Hay espacio para conversarlo";
  const frase = alto
    ? "Antes de decidir quisiera ver el paquete completo: beneficios, horario, estabilidad y oportunidades de crecer. ¿Me lo pueden enviar por escrito?"
    : !de ? "Me gustaría conversar sobre mi sueldo a partir de mis funciones y resultados de este año. ¿Qué día podemos verlo?"
    : `Revisé ${de} en República Dominicana y la mitad ofrece entre ${pesos(p25)} y ${pesos(p75)}. Por mis funciones y resultados, me gustaría conversar sobre mi sueldo. ¿Qué día podemos verlo?`;
  const copiar = async () => { try { await navigator.clipboard.writeText(frase); setCopiado(true); setTimeout(() => setCopiado(false), 2500); } catch { /* el texto queda a la vista */ } };
  // El próximo paso realista: las que ofrecen algo más, no las más altas de todas.
  const muestra = [...mejores].sort((a, b) => a.salarioMin - b.salarioMin).filter((o) => o.salarioMin >= salario * 1.05).slice(0, 3);
  return (
    <div className="mt-6 grid gap-5 xl:grid-cols-2">
      <div>
        <h3 className="flex items-center gap-2 font-extrabold"><MessageCircle className="size-5 text-[#1d6ff2]" aria-hidden="true" /> {titulo}</h3>
        <blockquote className="mt-2 rounded-2xl rounded-tl-sm bg-muted p-4 text-[15px] leading-relaxed">{frase}</blockquote>
        <div className="mt-2 flex flex-wrap gap-x-5 text-sm font-bold text-[#1557c4]">
          <button type="button" onClick={() => void copiar()} className="inline-flex min-h-10 items-center gap-1.5 hover:underline">{copiado ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}{copiado ? "Copiado" : "Copiar"}</button>
          <Link to="/entrevista" className="inline-flex min-h-10 items-center gap-1.5 hover:underline">Más frases para negociar</Link>
        </div>
      </div>
      {muestra.length > 0 && (
        <div>
          <h3 className="font-extrabold">Abiertas y ofrecen más</h3>
          <ul className="mt-2 divide-y divide-border rounded-2xl border border-border">
            {muestra.map((o) => (
              <li key={o.id}><Link to="/vacantes/$id" params={{ id: o.id }} className="group flex items-center justify-between gap-3 px-4 py-3"><span className="min-w-0"><span className="line-clamp-2 font-semibold leading-snug group-hover:text-[#1557c4] group-hover:underline">{o.titulo}</span><span className="text-sm text-muted-foreground"><b className="tabular-nums text-success">{pesos(o.salarioMin)}</b> en {o.provincia}</span></span><ArrowRight className="size-4 shrink-0 text-[#1d6ff2]" aria-hidden="true" /></Link></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
