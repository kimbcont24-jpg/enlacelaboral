import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CalendarClock, CalendarPlus, Check, ChevronDown, Copy, FileText, Gift, Link2, MessageCircle, Share2, ShieldCheck, TrendingUp } from "lucide-react";

import { CalculadoraPagina, PieCalculadora, campoCalc, rotuloCalc } from "@/components/site/CalculadoraBase";
import { pesos, TOPE_REGALIA } from "@/lib/calculos";
import { rangosSalario } from "@/lib/data";
import { SITIO } from "@/lib/vacantes";

const ANIO = 2026;
const LIMITE = new Date(ANIO, 11, 20); // 20 de diciembre
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const RUTA = "/herramientas/regalia-pascual";
const URL_PAGINA = `${SITIO}${RUTA}`;
const IMAGEN = `${SITIO}/og/paginas/regalia-pascual.png?v=1`;

const PREGUNTAS: [string, string][] = [
  ["¿Cuándo se paga la regalía pascual?", `A más tardar el 20 de diciembre de ${ANIO}. La empresa puede pagarla antes, nunca después.`],
  ["¿Regalía pascual, doble sueldo y salario de Navidad son lo mismo?", "Sí. Son nombres distintos para el mismo pago; también le dicen salario 13. El Código de Trabajo lo llama salario de Navidad."],
  ["¿Me pueden descontar AFP, SFS o ISR de la regalía?", "No. La regalía que manda la ley no paga ISR ni descuentos de AFP o SFS, y no se puede embargar ni ceder. Esa protección aplica aunque el monto pase de cinco salarios mínimos. Si tu empresa te da un monto adicional por encima de lo que manda la ley, esa parte extra sí puede pagar ISR."],
  ["¿Qué entra en el cálculo?", "Tu salario ordinario de todo el año, dividido entre 12. No entran las horas extra ni la bonificación (la participación en los beneficios de la empresa)."],
  ["Empecé este año o estoy en período de prueba. ¿Me toca?", "Sí. El derecho empieza desde tu primer día de trabajo. Te toca la parte proporcional a los meses y días que trabajaste en el año."],
  ["Renuncié o me despidieron. ¿Me toca?", "Sí. Te toca la parte proporcional al tiempo que trabajaste en el año, sin importar cómo terminó el contrato. El plazo es el mismo: a más tardar el 20 de diciembre."],
  ["¿Tiene un tope?", `Sí. La ley obliga a pagar hasta cinco salarios mínimos (${pesos(TOPE_REGALIA)} si se toma el salario mínimo de las empresas grandes en ${ANIO}). La empresa puede pagar más si así lo acostumbra, lo pactó o lo decide.`],
  ["Trabajo en una casa de familia. ¿Me toca regalía?", "Sí. Las trabajadoras y los trabajadores domésticos también tienen derecho al salario de Navidad."],
  ["Trabajo en el Estado. ¿Me sirve esta calculadora?", "Los servidores públicos también reciben un salario de Navidad (salario 13), pero se rige por las normas de la función pública, no por el Código de Trabajo. Úsala como referencia y confirma con Recursos Humanos de tu institución."],
  ["¿Qué hago si no me la pagan?", "Habla primero con Recursos Humanos, por escrito. Si no se resuelve, puedes acudir a la oficina del Ministerio de Trabajo de tu provincia, que también tiene una calculadora oficial para comparar."],
];

const EJEMPLOS = [20_000, 30_000, 45_000, 60_000];

const PLANES = [
  { id: "deudas", nombre: "Salir de deudas", partes: [60, 25, 15] },
  { id: "equilibrio", nombre: "Equilibrado", partes: [40, 30, 30] },
  { id: "enero", nombre: "Enero tranquilo", partes: [20, 60, 20] },
] as const;
const DESTINOS = [
  { nombre: "Deudas y pendientes", color: "#0a2f5c" },
  { nombre: "Guardar para enero", color: "#15803d" },
  { nombre: "Celebrar y regalar", color: "#f5b400" },
];

const FRECUENCIAS = [
  { id: "mes", nombre: "Al mes", rotulo: "Salario mensual (RD$)", factor: 1, ej: "30,000" },
  { id: "quincena", nombre: "Por quincena", rotulo: "Lo que ganas por quincena (RD$)", factor: 2, ej: "15,000" },
  { id: "semana", nombre: "Por semana", rotulo: "Lo que ganas por semana (RD$)", factor: 52 / 12, ej: "7,000" },
] as const;
type Frecuencia = (typeof FRECUENCIAS)[number]["id"];

const MENSAJE_RRHH = `Buenas tardes. Les escribo para consultar la fecha de pago de la regalía pascual ${ANIO}, que según el Código de Trabajo (arts. 219 y 220) debe pagarse a más tardar el 20 de diciembre. Quedo atento(a) a su respuesta. Gracias.`;

type Search = { salario?: number };

export const Route = createFileRoute("/herramientas/regalia-pascual")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const n = Number(s["salario"]);
    return { salario: Number.isFinite(n) && n > 0 && n < 100_000_000 ? Math.round(n) : undefined };
  },
  head: () => ({
    meta: [
      { title: `Calculadora de regalía pascual ${ANIO} RD: calcula tu doble sueldo | Enlace Laboral` },
      { name: "description", content: `Calcula gratis cuánto te toca de regalía pascual o doble sueldo ${ANIO} en República Dominicana: si empezaste este año, renunciaste, te pagan por quincena o tu salario cambió. Sin registro.` },
      { property: "og:title", content: `¿Cuánto te toca de regalía pascual ${ANIO}?` },
      { property: "og:description", content: "Calcula tu doble sueldo en segundos, gratis y sin registro. Se paga a más tardar el 20 de diciembre." },
      { property: "og:url", content: URL_PAGINA },
      { property: "og:image", content: IMAGEN },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: `Calculadora de regalía pascual ${ANIO} de Enlace Laboral RD: calcula tu doble sueldo gratis.` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: IMAGEN },
    ],
    links: [{ rel: "canonical", href: URL_PAGINA }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: PREGUNTAS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }) },
      { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "WebApplication", name: `Calculadora de regalía pascual ${ANIO}`, url: URL_PAGINA, image: IMAGEN, applicationCategory: "FinanceApplication", operatingSystem: "Web", inLanguage: "es-DO", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "DOP" }, publisher: { "@type": "Organization", name: "Enlace Laboral RD", url: SITIO } }) },
      { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Inicio", item: `${SITIO}/` }, { "@type": "ListItem", position: 2, name: "Herramientas gratis", item: `${SITIO}/herramientas` }, { "@type": "ListItem", position: 3, name: `Regalía pascual ${ANIO}`, item: URL_PAGINA }] }) },
    ],
  }),
  component: Regalia,
});

const num = (t: string) => Number(t.replace(/[^\d.]/g, "")) || 0;
const miles = (t: string) => { const n = num(t); return n ? n.toLocaleString("es-DO") : ""; };
const fecha = (t: string) => { const d = t ? new Date(`${t}T00:00:00`) : null; return d && !Number.isNaN(d.getTime()) ? d : null; };

/** Meses trabajados en el año (con fracción por días) entre dos fechas. */
function mesesTrabajados(inicio: Date | null, fin: Date | null): number {
  const desde = inicio && inicio.getFullYear() === ANIO ? inicio : new Date(ANIO, 0, 1);
  const hasta = fin && fin.getFullYear() === ANIO ? fin : new Date(ANIO, 11, 31);
  if ((inicio && inicio.getFullYear() > ANIO) || (fin && fin.getFullYear() < ANIO) || hasta < desde) return 0;
  let total = 0;
  for (let m = 0; m < 12; m++) {
    const ini = new Date(ANIO, m, 1);
    const ult = new Date(ANIO, m + 1, 0);
    const a = desde > ini ? desde : ini;
    const b = hasta < ult ? hasta : ult;
    if (b >= a) total += (Math.round((b.getTime() - a.getTime()) / 864e5) + 1) / ult.getDate();
  }
  return Math.min(12, total);
}

/** El número sube hasta el valor nuevo en medio segundo (se salta si la persona pidió menos movimiento). */
function useConteo(valor: number) {
  const [v, setV] = useState(valor);
  const actual = useRef(valor);
  useEffect(() => {
    const desde = actual.current;
    const quieto = typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (quieto || desde === valor) { actual.current = valor; setV(valor); return; }
    let raf = 0;
    const t0 = performance.now();
    const paso = (t: number) => {
      const k = Math.min(1, (t - t0) / 500);
      const x = desde + (valor - desde) * (1 - Math.pow(1 - k, 3));
      actual.current = x; setV(x);
      if (k < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [valor]);
  return v;
}

function useCopiar() {
  const [copiado, setCopiado] = useState("");
  const copiar = async (clave: string, texto: string) => {
    try { await navigator.clipboard.writeText(texto); setCopiado(clave); setTimeout(() => setCopiado(""), 2500); } catch { window.prompt("Copia este texto", texto); }
  };
  return { copiado, copiar };
}

const GCAL = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`Último día para recibir la regalía pascual ${ANIO}`)}&dates=${ANIO}1220/${ANIO}1221&details=${encodeURIComponent(`La regalía pascual (doble sueldo) se paga a más tardar hoy, sin descuentos de AFP, SFS ni ISR.\n\nCalcula cuánto te toca: ${URL_PAGINA}`)}`;

function descargarRecordatorio() {
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Enlace Laboral RD//Regalia//ES", "BEGIN:VEVENT", `UID:regalia-${ANIO}@enlacelaboralrd.com`, `DTSTAMP:${ANIO}1101T000000Z`, `DTSTART;VALUE=DATE:${ANIO}1220`, `DTEND;VALUE=DATE:${ANIO}1221`, `SUMMARY:Último día para recibir la regalía pascual ${ANIO}`, `DESCRIPTION:Se paga a más tardar hoy\\, sin descuentos. Calcula cuánto te toca: ${URL_PAGINA}`, `URL:${URL_PAGINA}`, "BEGIN:VALARM", "TRIGGER:-P2D", "ACTION:DISPLAY", "DESCRIPTION:En dos días vence el plazo para pagar la regalía pascual", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  a.download = `regalia-pascual-${ANIO}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function Regalia() {
  const s = Route.useSearch();
  const [modo, setModo] = useState<"igual" | "cambio">("igual");
  const [frec, setFrec] = useState<Frecuencia>("mes");
  const [salTxt, setSalTxt] = useState(s.salario ? s.salario.toLocaleString("es-DO") : "");
  const [empece, setEmpece] = useState(false);
  const [inicio, setInicio] = useState("");
  const [sali, setSali] = useState(false);
  const [salida, setSalida] = useState("");
  const [porMes, setPorMes] = useState<string[]>(Array(12).fill(""));
  const [plan, setPlan] = useState<(typeof PLANES)[number]["id"]>("equilibrio");
  const { copiado, copiar } = useCopiar();

  const hoy = new Date();
  const faltan = Math.ceil((LIMITE.getTime() - new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime()) / 864e5);
  const f = FRECUENCIAS.find((x) => x.id === frec)!;

  const r = useMemo(() => {
    if (modo === "igual") {
      const mensual = num(salTxt) * f.factor;
      const meses = mesesTrabajados(empece ? fecha(inicio) : null, sali ? fecha(salida) : null);
      return { total: mensual * meses, meses, regalia: (mensual * meses) / 12, hay: mensual > 0 && meses > 0, mensual };
    }
    const valores = porMes.map(num);
    const total = valores.reduce((a, b) => a + b, 0);
    return { total, meses: valores.filter((v) => v > 0).length, regalia: total / 12, hay: total > 0, mensual: [...valores].reverse().find((v) => v > 0) ?? 0 };
  }, [modo, salTxt, f.factor, empece, inicio, sali, salida, porMes]);

  const visto = useConteo(r.hay ? r.regalia : 0);
  const mesesTxt = (Math.round(r.meses * 10) / 10).toLocaleString("es-DO");
  const query = modo === "igual" && r.mensual ? `?salario=${Math.round(r.mensual)}` : "";
  const invitacion = `🎁 ¿Ya sabes cuánto te toca de regalía pascual ${ANIO}? Yo calculé la mía en segundos, gratis y sin registrarme. Se paga a más tardar el 20 de diciembre.\n\nCalcula la tuya:\n${URL_PAGINA}`;
  const conMonto = `Según la calculadora de Enlace Laboral, me tocan ${pesos(r.regalia)} de regalía pascual ${ANIO}. Se paga a más tardar el 20 de diciembre, sin descuentos.\n\nCalcula la tuya gratis:\n${URL_PAGINA}`;
  const compartir = async (texto: string) => {
    if (navigator.share) { try { await navigator.share({ text: texto }); return; } catch { return; } }
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
  };
  const llenarTodos = () => { const v = porMes.find((x) => num(x) > 0) ?? salTxt; if (num(v)) setPorMes(Array(12).fill(miles(v))); };
  const partes = PLANES.find((p) => p.id === plan)!.partes;
  const rango = rangosSalario.find((x) => x.min > r.mensual) ?? rangosSalario[rangosSalario.length - 1]!;

  return (
    <CalculadoraPagina titulo="¿Cuánto te toca de" resaltado={`regalía pascual ${ANIO}?`} intro="Calcula tu doble sueldo en segundos, gratis y sin registrarte: si trabajaste todo el año, si empezaste este año, si ya no trabajas ahí, si te pagan por quincena o si tu salario cambió.">
      <div className={`mb-6 flex flex-wrap items-center gap-4 rounded-3xl p-4 sm:p-5 ${faltan >= 0 ? "aviso-barra aviso-amarillo" : "bg-muted text-foreground"}`}>
        {faltan > 0 ? (
          <>
            <span className="rg-dias" aria-hidden="true"><span className="text-3xl font-extrabold tabular-nums">{faltan}</span><span className="mt-1 text-[10px] font-bold uppercase tracking-widest">{faltan === 1 ? "día" : "días"}</span></span>
            <p className="min-w-0 flex-1 basis-56 text-[15px]"><strong className="block font-display text-lg leading-tight text-[#0a2f5c]">{faltan === 1 ? "Falta 1 día" : `Faltan ${faltan} días`} para el 20 de diciembre</strong>Es la fecha límite para que te paguen la regalía. Llega sabiendo cuánto te toca.</p>
            <a href={GCAL} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-4 text-sm font-bold text-white hover:bg-[#08264b]"><CalendarPlus className="size-4" aria-hidden="true" /> Recordármelo</a>
          </>
        ) : (
          <>
            <CalendarClock className="size-6 shrink-0" aria-hidden="true" />
            {faltan === 0 ? <p className="flex-1"><strong className="text-base">Hoy, 20 de diciembre,</strong> es el último día para que te paguen la regalía.</p>
              : <p className="flex-1">La regalía de {ANIO} debió pagarse a más tardar el 20 de diciembre. Si no te la pagaron, <a href="#no-me-pagaron" className="font-bold underline">mira aquí qué hacer</a>.</p>}
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-3xl border border-border bg-surface p-6 lg:col-span-2 lg:self-start" aria-label="Tus datos">
          <div role="group" aria-label="Tu salario este año" className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1 text-sm font-bold">
            {([["igual", "Mismo salario"], ["cambio", "Mi salario cambió"]] as const).map(([id, n]) => (
              <button key={id} type="button" aria-pressed={modo === id} onClick={() => setModo(id)} className={`rounded-lg px-3 py-2 ${modo === id ? "bg-background shadow-sm" : "text-muted-foreground"}`}>{n}</button>
            ))}
          </div>

          {modo === "igual" ? (
            <>
              <div role="group" aria-label="¿Cómo te pagan?" className="mt-5">
                <p className={rotuloCalc}>¿Cómo te pagan?</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {FRECUENCIAS.map((x) => (
                    <button key={x.id} type="button" aria-pressed={frec === x.id} onClick={() => setFrec(x.id)} className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${frec === x.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary"}`}>{x.nombre}</button>
                  ))}
                </div>
              </div>
              <label className="mt-4 block"><span className={rotuloCalc}>{f.rotulo}</span>
                <input className={campoCalc} inputMode="numeric" autoComplete="off" value={salTxt} onChange={(e) => setSalTxt(miles(e.target.value))} placeholder={`Ej. ${f.ej}`} />
              </label>
              <p className="mt-1.5 text-xs text-muted-foreground">{frec !== "mes" && r.mensual > 0 ? <>Equivale a <strong className="text-foreground">{pesos(r.mensual)} al mes</strong>. </> : null}El salario fijo de tu contrato, antes de descuentos y sin horas extra.</p>
              <label className="mt-5 flex items-start gap-2.5 text-sm"><input type="checkbox" checked={empece} onChange={(e) => setEmpece(e.target.checked)} className="mt-0.5 size-4" /> Empecé a trabajar ahí en {ANIO}</label>
              {empece && <label className="mt-2 block"><span className={rotuloCalc}>¿Qué día empezaste?</span><input type="date" min={`${ANIO}-01-01`} max={`${ANIO}-12-31`} className={campoCalc} value={inicio} onChange={(e) => setInicio(e.target.value)} /></label>}
              <label className="mt-4 flex items-start gap-2.5 text-sm"><input type="checkbox" checked={sali} onChange={(e) => setSali(e.target.checked)} className="mt-0.5 size-4" /> Ya no trabajo ahí (renuncié o me despidieron)</label>
              {sali && <label className="mt-2 block"><span className={rotuloCalc}>¿Cuál fue tu último día?</span><input type="date" min={`${ANIO}-01-01`} max={`${ANIO}-12-31`} className={campoCalc} value={salida} onChange={(e) => setSalida(e.target.value)} /></label>}
            </>
          ) : (
            <>
              <p className="mt-5 text-sm text-muted-foreground">Escribe lo que ganaste de salario ordinario cada mes. Deja en blanco los meses que no trabajaste.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {MESES.map((m, i) => (
                  <label key={m} className="block"><span className="text-xs font-semibold text-muted-foreground">{m}</span>
                    <input className="mt-0.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm tabular-nums outline-none focus:border-primary" inputMode="numeric" autoComplete="off" value={porMes[i]} onChange={(e) => setPorMes((p) => p.map((x, j) => (j === i ? miles(e.target.value) : x)))} placeholder="0" aria-label={`Salario de ${m}`} />
                  </label>
                ))}
              </div>
              <button type="button" onClick={llenarTodos} className="mt-3 text-sm font-semibold text-primary hover:underline">Copiar el primer monto en todos los meses</button>
            </>
          )}
          <p className="mt-5 flex items-start gap-2 rounded-xl bg-muted p-3 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> Tu salario no se guarda ni se envía: la cuenta se hace en tu teléfono.</p>
        </section>

        <section className="space-y-4 lg:col-span-3" aria-label="Resultado">
          <p className="sr-only" aria-live="polite">{r.hay ? `Te tocan ${pesos(r.regalia)} de regalía pascual, sin descuentos.` : ""}</p>
          {!r.hay ? (
            <div className="grid min-h-64 place-items-center rounded-3xl border border-dashed border-border p-8 text-center text-muted-foreground">
              <div>
                <Gift className="mx-auto size-9 text-[#c27803]" aria-hidden="true" />
                <p className="mt-3 font-semibold text-foreground">Escribe tu salario para ver cuánto te toca.</p>
                <p className="mt-1 text-sm">O prueba con un ejemplo:</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {EJEMPLOS.map((e) => (
                    <button key={e} type="button" onClick={() => { setModo("igual"); setFrec("mes"); setSalTxt(e.toLocaleString("es-DO")); }} className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-semibold tabular-nums text-foreground hover:border-primary">{pesos(e)}</button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="rg-resultado rounded-3xl p-6 sm:p-7">
                <p className="text-sm font-semibold text-white/80">Te tocan de regalía pascual {ANIO}</p>
                <p className="rg-monto mt-1 tabular-nums" aria-hidden="true">{pesos(visto)}</p>
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-sm font-semibold"><ShieldCheck className="size-4 text-[#7ee2a8]" aria-hidden="true" /> Completo: sin AFP, SFS ni ISR</p>
                <table className="mt-5 w-full text-sm">
                  <tbody className="divide-y divide-white/15">
                    <tr><td className="py-2.5 pr-3 text-white/85">{modo === "igual" ? `Salario ordinario de ${mesesTxt} ${r.meses === 1 ? "mes" : "meses"} trabajados en ${ANIO}` : `Suma de tus salarios de ${ANIO} (${r.meses} ${r.meses === 1 ? "mes" : "meses"})`}</td><td className="py-2.5 text-right tabular-nums">{pesos(r.total)}</td></tr>
                    <tr><td className="py-2.5 pr-3 text-white/85">Dividido entre 12</td><td className="py-2.5 text-right tabular-nums">÷ 12</td></tr>
                    <tr className="font-extrabold"><td className="py-2.5 pr-3">Tu regalía pascual</td><td className="py-2.5 text-right tabular-nums text-[#ffe14d]">{pesos(r.regalia)}</td></tr>
                  </tbody>
                </table>
                {modo === "igual" && r.meses < 12 && <p className="mt-3 rounded-xl bg-white/10 p-3 text-sm">Como no trabajaste todo el año, te toca la parte proporcional. {sali ? "Aunque ya no trabajes ahí, te la deben pagar." : ""}</p>}
                {r.regalia > TOPE_REGALIA && <p className="mt-3 rounded-xl bg-white/10 p-3 text-sm">Ojo: la ley obliga a pagar hasta cinco salarios mínimos ({pesos(TOPE_REGALIA)} con el mínimo de las empresas grandes). Tu empresa puede pagarte el monto completo; confírmalo con Recursos Humanos.</p>}
                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="button" onClick={() => void compartir(invitacion)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1fa855] px-5 text-sm font-bold text-white hover:bg-[#178a45]"><MessageCircle className="size-4" aria-hidden="true" /> Compartir la calculadora</button>
                  <button type="button" onClick={() => void compartir(conMonto)} className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-bold hover:bg-white/10"><Share2 className="size-4" aria-hidden="true" /> Compartir con mi monto</button>
                  <button type="button" onClick={() => void copiar("enlace", `${URL_PAGINA}${query}`)} className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-bold hover:bg-white/10">{copiado === "enlace" ? <Check className="size-4" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />} {copiado === "enlace" ? "Enlace copiado" : "Copiar enlace"}</button>
                </div>
                <p className="mt-2 text-xs text-white/70">«Compartir la calculadora» no muestra tu monto.</p>
              </div>

              <div className="rounded-3xl border border-border bg-surface p-6">
                <h2 className="text-lg font-extrabold">Ponle nombre a tu regalía antes de que llegue</h2>
                <p className="mt-1 text-sm text-muted-foreground">El dinero que llega sin plan se va solo. Decide hoy, con calma, a dónde irá cada peso; así en diciembre no decides con prisa.</p>
                <div role="group" aria-label="Elige un plan" className="mt-4 flex flex-wrap gap-2">
                  {PLANES.map((p) => (
                    <button key={p.id} type="button" aria-pressed={plan === p.id} onClick={() => setPlan(p.id)} className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${plan === p.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary"}`}>{p.nombre}</button>
                  ))}
                </div>
                <ul className="mt-4 space-y-3">
                  {DESTINOS.map((d, i) => (
                    <li key={d.nombre}>
                      <div className="flex items-baseline justify-between gap-3 text-sm"><span className="font-semibold">{d.nombre} <span className="font-normal text-muted-foreground">· {partes[i]} %</span></span><span className="font-extrabold tabular-nums">{pesos((r.regalia * partes[i]!) / 100)}</span></div>
                      <div className="rg-barra mt-1.5" aria-hidden="true"><span style={{ width: `${partes[i]}%`, background: d.color }} /></div>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-muted-foreground">Es una guía para organizarte, no asesoría financiera. Ajústala a tu realidad.</p>
              </div>
            </>
          )}

          <div className="rounded-3xl border border-border bg-surface p-6">
            <p className="flex items-center gap-2 text-sm font-bold text-primary"><TrendingUp className="size-4" aria-hidden="true" /> Piensa en la de {ANIO + 1}</p>
            <h2 className="mt-1 text-lg font-extrabold">Tu regalía crece cuando crece tu salario</h2>
            <p className="mt-1 text-sm text-muted-foreground">La regalía es un espejo de lo que ganaste en el año. Si quieres una más grande en {ANIO + 1}, el momento de moverte es ahora.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {r.hay
                ? <Link to="/vacantes" search={{ salarioMin: String(rango.min) }} className="btn-aplicar inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm">Ver vacantes desde {pesos(rango.min)} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                : <Link to="/vacantes" className="btn-aplicar inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm">Ver vacantes con salario <ArrowRight className="size-4" aria-hidden="true" /></Link>}
              <Link to="/cv" className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-5 py-3 text-sm font-bold hover:border-primary"><FileText className="size-4" aria-hidden="true" /> Preparar mi CV gratis</Link>
            </div>
          </div>
        </section>
      </div>

      <section className="mt-10 rounded-2xl border border-border bg-surface p-5 sm:p-6" aria-labelledby="como-se-calcula">
        <h2 id="como-se-calcula" className="text-xl font-extrabold">Cómo se calcula la regalía pascual</h2>
        <p className="mt-2 max-w-3xl text-muted-foreground">Se suma el salario ordinario que ganaste de enero a diciembre y se divide entre 12. Si trabajaste el año completo con el mismo salario, tu regalía es igual a un mes de salario. Si entraste a mitad de año o saliste antes, te toca la parte proporcional.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[30rem] text-sm">
            <caption className="sr-only">Ejemplos de regalía pascual según el salario mensual y el tiempo trabajado</caption>
            <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground"><th scope="col" className="py-2 pr-3 font-bold">Salario mensual</th><th scope="col" className="py-2 pr-3 text-right font-bold">Todo el año</th><th scope="col" className="py-2 pr-3 text-right font-bold">6 meses</th><th scope="col" className="py-2 text-right font-bold">3 meses</th></tr></thead>
            <tbody className="divide-y divide-border tabular-nums">
              {EJEMPLOS.map((e) => (<tr key={e}><th scope="row" className="py-2.5 pr-3 text-left font-semibold">{pesos(e)}</th><td className="py-2.5 pr-3 text-right font-bold text-success">{pesos(e)}</td><td className="py-2.5 pr-3 text-right">{pesos(e / 2)}</td><td className="py-2.5 text-right">{pesos(e / 4)}</td></tr>))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Ejemplos con el mismo salario durante todo el tiempo trabajado. Arriba puedes calcular tu caso exacto, con días.</p>
      </section>

      <section id="no-me-pagaron" className="mt-8 scroll-mt-24 rounded-2xl border border-border bg-surface p-5 sm:p-6" aria-labelledby="titulo-no-pagaron">
        <h2 id="titulo-no-pagaron" className="text-xl font-extrabold">¿Llegó el 20 de diciembre y no te pagaron?</h2>
        <ol className="mt-3 space-y-3 text-sm">
          <li className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground">1</span><span><strong>Pregunta por escrito.</strong> Un mensaje o correo a Recursos Humanos deja constancia y casi siempre lo resuelve. Puedes usar este:</span></li>
        </ol>
        <div className="mt-3 rounded-xl bg-muted p-4 text-sm sm:ml-10">
          <p className="italic">{MENSAJE_RRHH}</p>
          <button type="button" onClick={() => void copiar("rrhh", MENSAJE_RRHH)} className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-bold hover:border-primary">{copiado === "rrhh" ? <Check className="size-4 text-success" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />} {copiado === "rrhh" ? "Mensaje copiado" : "Copiar mensaje"}</button>
        </div>
        <ol start={2} className="mt-3 space-y-3 text-sm">
          <li className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground">2</span><span><strong>Guarda tus pruebas.</strong> Volantes de pago, contrato, mensajes y el resultado de esta calculadora.</span></li>
          <li className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground">3</span><span><strong>Acude al Ministerio de Trabajo.</strong> Si no hay respuesta, ve a la oficina de tu provincia. La orientación es gratis y tienen una <a href="https://calculo.mt.gob.do/" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">calculadora oficial</a> para comparar.</span></li>
        </ol>
      </section>

      <section className="mt-8 rounded-2xl border border-border bg-surface p-5 sm:p-6" aria-labelledby="preguntas-regalia">
        <h2 id="preguntas-regalia" className="text-xl font-extrabold">Lo que dice la ley</h2>
        <div className="mt-2 divide-y divide-border">
          {PREGUNTAS.map(([q, a]) => (
            <details key={q} className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold">{q}<ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
              <p className="mt-2 text-sm text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
        <p className="mt-3 text-sm">¿Quieres saber cuánto te llega cada mes? Usa la <Link to="/herramientas/salario-neto" className="font-semibold text-primary underline">calculadora de salario neto</Link>. ¿Te fuiste del trabajo? Calcula tu <Link to="/herramientas/liquidacion" className="font-semibold text-primary underline">liquidación</Link>.</p>
      </section>
      <PieCalculadora nota="Cálculo según los artículos 219 a 222 del Código de Trabajo: salario ordinario del año ÷ 12, con tope obligatorio de cinco salarios mínimos (Resolución CNS-01-2025 del Comité Nacional de Salarios). Comisiones e ingresos variables pueden contar o no según cómo los pague tu empresa." />
    </CalculadoraPagina>
  );
}
