import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, CalendarClock, Check, FileText, Mail, Mic, Plus, Search, Sparkles, UserCheck } from "lucide-react";

import "./plus.css";
import { FotoAgente } from "@/components/site/FotoAgente";
import { Pedido } from "@/components/plus/Pedido";
import { Anillo, Cuenta, cvDeEjemplo, empresaVisible, Ficha, useAlVer } from "@/components/plus/Piezas";
import { useMiPerfil } from "@/lib/afinidad";
import { AGENTES, asignarAgente } from "@/lib/agentes";
import { useMiProvincia } from "@/lib/cercania";
import { areaPorTitulo } from "@/lib/clasificacion";
import type { CV } from "@/lib/cv";
import { provincias } from "@/lib/data";
import { cvAlcanza, MINIMO_PARA_VENDER, rd, useInfoPlus, type IdPlan, type InfoPlus } from "@/lib/plus";
import { DISENOS_PLUS } from "@/lib/plus-flag";
import { adaptarCV, PREFS_VACIAS, seleccionar, type Elegida } from "@/lib/plus-motor";
import { kitRecomendacion, mensajesPara, preguntasPara } from "@/lib/plus-textos";
import { useVacantes } from "@/lib/vacantes";

const EJEMPLOS = ["Auxiliar contable", "Chofer", "Servicio al cliente", "Analista de Recursos Humanos", "Soporte técnico"];

export function PaginaPlus({ plan, pedido, pago, cupon }: { plan?: IdPlan; pedido?: string; pago?: string; cupon?: string }) {
  const info = useInfoPlus(), { jobs, cargando } = useVacantes(), mio = useMiPerfil(), [prov, setProv] = useMiProvincia();
  const [puesto, setPuesto] = useState(""), [escrito, setEscrito] = useState("");
  const [abierto, setAbierto] = useState<{ plan: IdPlan; codigo?: string; cupon?: string } | null>(null);
  const cerrar = useCallback(() => setAbierto(null), []);
  useEffect(() => { if (pedido) setAbierto({ plan: plan ?? "mes", codigo: pedido }); else if (plan || cupon) setAbierto({ plan: plan ?? "mes", cupon }); }, [plan, pedido, cupon]);
  const suyo = cvAlcanza(mio);
  // Mientras no escriba nada: su propio CV o, si no tiene, un puesto de ejemplo.
  const buscado = puesto || (suyo ? mio.puesto : EJEMPLOS[0]!), usaSuyo = suyo && (!puesto || puesto.trim().toLowerCase() === mio.puesto.trim().toLowerCase());
  const cv: CV = useMemo(() => (usaSuyo ? mio! : cvDeEjemplo(buscado)), [usaSuyo, mio, buscado]);
  const r = useMemo(() => (jobs.length ? seleccionar(cv, { ...PREFS_VACIAS, puestos: [buscado], provincias: prov ? [prov] : [] }, jobs, { max: 3 }) : null), [cv, buscado, prov, jobs]);
  useEffect(() => { const t = window.setTimeout(() => { if (escrito.trim().length >= 3) setPuesto(escrito.trim()); else if (!escrito.trim()) setPuesto(""); }, 350); return () => window.clearTimeout(t); }, [escrito]);
  const comprar = (p: IdPlan) => setAbierto({ plan: p });
  const desde = Math.min(...info.planes.map((p) => p.precio));

  return (
    <div className="pl">
      <section className="pl-portada">
        <div className="mx-auto grid max-w-[84rem] items-center gap-10 px-4 pb-16 pt-12 sm:px-6 md:pb-24 md:pt-16 lg:grid-cols-[1.08fr_1fr] lg:gap-6">
          <div className="min-w-0">
            <h1 className="font-display text-[2.35rem] font-extrabold leading-[1.08] sm:text-5xl lg:text-[3.5rem]">Nosotros buscamos. <span className="text-[#ffd84d]">Tú aplicas.</span></h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">Cada semana recibes {info.por_entrega} vacantes reales que encajan con tu CV, con el mensaje para la empresa ya escrito y tu CV ordenado para ese puesto.</p>
            <form className="pl-buscador mt-7 max-w-xl" onSubmit={(e) => { e.preventDefault(); if (escrito.trim().length >= 3) setPuesto(escrito.trim()); }}>
              <label className="relative block"><span className="sr-only">¿Qué puesto buscas?</span><Search className="absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-[#5b2fc7]" aria-hidden="true" /><input value={escrito} onChange={(e) => setEscrito(e.target.value)} placeholder="¿Qué puesto buscas?" maxLength={60} className="pl-campo pl-campo-busca" style={{ paddingLeft: "2.75rem" }} /></label>
              <label className="block"><span className="sr-only">Tu provincia</span><select value={prov} onChange={(e) => setProv(e.target.value)} className="pl-campo"><option value="">Todo el país</option>{provincias.slice(1).map((p) => <option key={p}>{p}</option>)}</select></label>
            </form>
            <div className="mt-3 flex max-w-xl flex-wrap gap-2" role="group" aria-label="Puestos de ejemplo">{EJEMPLOS.map((e, i) => <button key={e} type="button" className={`pl-ejemplo ${i > 2 ? "max-sm:hidden" : ""}`} aria-pressed={buscado === e} onClick={() => { setEscrito(e); setPuesto(e); }}>{e}</button>)}</div>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3"><button type="button" onClick={() => comprar("mes")} className="pl-btn text-[1.05rem]">Quiero mi selección <ArrowRight className="size-5" aria-hidden="true" /></button><p className="text-sm leading-snug text-white/80">Desde {rd(desde)}, un solo pago.<br />Aplicar en Enlace sigue siendo gratis.</p></div>
          </div>
          <div className="min-w-0" aria-live="polite">
            <p className="mb-5 text-base leading-snug text-white/85 lg:ml-auto lg:w-[30.5rem]">{r ? r.total ? <><strong className="mr-1 align-[-0.06em] font-display text-4xl text-[#ffd84d]"><Cuenta n={r.total} /></strong> {r.total === 1 ? "vacante de hoy encaja" : "vacantes de hoy encajan"} con «{buscado}»{prov ? ` en ${prov} y cerca` : ""}. {usaSuyo ? "Usamos tu CV guardado." : ""}</> : <>Hoy no hay vacantes que encajen con «{buscado}»{prov ? ` cerca de ${prov}` : ""}. Prueba con otro nombre del puesto.</> : cargando ? "Revisando las vacantes de hoy…" : "No pudimos cargar las vacantes. Recarga la página."}</p>
            <div className="pl-mesa" key={`${buscado}|${prov}|${r ? 1 : 0}`}>{r ? r.elegidas.map((x, i) => <Ficha key={x.job.id} x={x} style={{ "--i": i } as CSSProperties} />) : cargando && [0, 1, 2].map((i) => <div key={i} className="pl-hueso lg:mb-3" />)}</div>
          </div>
        </div>
      </section>

      {r?.elegidas[0] && <Llega x={r.elegidas[0]} cv={cv} ejemplo={!usaSuyo} />}
      <Equipo puesto={buscado} />
      <KitMuestra cv={cv} ejemplo={!usaSuyo} />
      <Planes info={info} onElegir={comprar} />
      <NoHace />
      <Preguntas info={info} />
      <Regalo />

      <section className="bg-[#ffd84d] text-[#1c1140]">
        <div className="mx-auto flex max-w-[76rem] flex-wrap items-center justify-between gap-6 px-4 py-14 sm:px-6"><h2 className="max-w-2xl font-display text-3xl font-extrabold leading-tight md:text-4xl">Tu primera selección llega minutos después de pagar</h2><button type="button" onClick={() => comprar("mes")} className="pl-btn pl-btn-m text-[1.05rem]">Empezar ahora <ArrowRight className="size-5" aria-hidden="true" /></button></div>
      </section>
      {abierto && <Pedido info={info} jobs={jobs} inicial={abierto} pago={pago} onCerrar={cerrar} />}
    </div>
  );
}

/** Una vacante de verdad con todo lo que la acompaña. Las pestañas avanzan solas hasta que la persona toca una. */
function Llega({ x, cv, ejemplo }: { x: Elegida; cv: CV; ejemplo: boolean }) {
  const { ref, visto, clase } = useAlVer<HTMLElement>();
  const [t, setT] = useState(0), [solo, setSolo] = useState(true);
  const m = useMemo(() => mensajesPara(x, cv), [x, cv]), ad = useMemo(() => adaptarCV(cv, x), [x, cv]), pre = useMemo(() => preguntasPara(x, cv), [x, cv]);
  const tabs = [{ I: UserCheck, t: "Por qué te la elegimos" }, { I: Mail, t: "El mensaje para enviarla" }, { I: FileText, t: "Tu CV para ese puesto" }, { I: Mic, t: "Lo que te van a preguntar" }, { I: CalendarClock, t: "Qué hacer después" }];
  return (
    <section ref={ref} className={`pl-claro bg-[#f6f2ff] ${clase}`}>
      <div className="mx-auto max-w-[76rem] px-4 py-16 sm:px-6 md:py-24">
        <h2 className="max-w-3xl font-display text-3xl font-extrabold leading-tight md:text-[2.6rem]">Te llega la vacante y todo lo que vas a decir</h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#443a66]">Esta vacante está publicada hoy en Enlace. {ejemplo ? "La persona es inventada, para que veas cómo queda." : "El resto sale de tu propio CV."}</p>
        <div className="mt-9 grid gap-5 lg:grid-cols-[19rem_1fr]">
          <div className="grid content-start gap-1.5" role="tablist" aria-label="Lo que recibes con cada vacante">
            {tabs.map((o, i) => <button key={o.t} type="button" role="tab" aria-selected={t === i} aria-controls="pl-llega" onClick={() => { setT(i); setSolo(false); }} className="pl-pestana"><o.I className="size-5 shrink-0 text-[#5b2fc7]" aria-hidden="true" /> {o.t}{t === i && solo && visto && <span className="pl-avance" onAnimationEnd={() => setT((n) => (n + 1) % tabs.length)} aria-hidden="true" />}</button>)}
          </div>
          <div className="pl-hoja min-h-[25rem] overflow-hidden p-5 sm:p-8" id="pl-llega" role="tabpanel">
            <div className="flex items-start gap-4 border-b border-[#ece5ff] pb-5"><Anillo pct={x.pct} px={60} /><div className="min-w-0"><p className="text-xl font-extrabold leading-snug">{x.job.titulo}</p><p className="text-[#625a7d]">{empresaVisible(x.job)} · {x.job.provincia}</p></div></div>
            <div key={t} className="pl-cambia pt-5">
              {t === 0 && <div className="grid gap-6 md:grid-cols-2"><Puntos l={x.porque} /><div>{x.faltan.length + x.confirma.length > 0 ? <><p className="font-extrabold">Antes de enviar</p><ul className="mt-2 space-y-2 text-[15px] leading-relaxed text-[#443a66]">{x.faltan.slice(0, 2).map((f) => <li key={f}>Piden «{f}» y tu CV no lo dice. Si lo tienes, agrégalo.</li>)}{x.confirma.slice(0, 2).map((f) => <li key={f}>Confirma que puedes con esto: «{f}».</li>)}</ul></> : <p className="text-[15px] leading-relaxed text-[#443a66]">No vimos nada que te falte en lo que pide el aviso.</p>}</div></div>}
              {t === 1 && <><p className="mb-3 text-sm text-[#625a7d]">Asunto: <strong className="text-[#1c1140]">{m.asunto}</strong></p><p className="pl-carta">{m.correo}</p></>}
              {t === 2 && <><p className="font-extrabold">Es el mismo CV, en otro orden</p><Puntos l={ad.cambios.length ? ad.cambios : ["Tu CV ya está en el orden que conviene para este puesto."]} /><p className="mt-5 text-[15px] leading-relaxed text-[#443a66]">Lo abres en Mi CV, le cambias lo que quieras y lo descargas en PDF. No agregamos nada que no hayas escrito.</p><p className="mt-4 flex flex-wrap gap-2">{ad.cv.habilidades.split(",").slice(0, 6).map((h, i) => <span key={h} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${i < 2 ? "bg-[#5b2fc7] text-white" : "bg-[#f1ecff]"}`}>{h.trim()}</span>)}</p></>}
              {t === 3 && <ul className="divide-y divide-[#ece5ff]">{pre.slice(0, 4).map((q) => <li key={q.id} className="py-3 first:pt-0"><p className="font-extrabold">{q.p}</p><p className="mt-1 text-[15px] leading-relaxed text-[#443a66]">{q.tuya ?? q.como}</p></li>)}</ul>}
              {t === 4 && <ol className="grid gap-5 sm:grid-cols-3">{[["Hoy", "La envías y la marcas como enviada. Toma unos cinco minutos."], ["En 5 días hábiles", "Te recordamos dar seguimiento, con el mensaje escrito."], ["Si te llaman", "Tienes la guía de esa entrevista y el mensaje de gracias para después."]].map(([a, b]) => <li key={a} className="border-t-4 border-[#5b2fc7] pt-3"><p className="font-extrabold">{a}</p><p className="mt-1 text-[15px] leading-relaxed text-[#443a66]">{b}</p></li>)}</ol>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
const Puntos = ({ l }: { l: string[] }) => <ul className="mt-1 space-y-2.5">{l.map((t) => <li key={t} className="flex gap-2.5 text-[15.5px] leading-relaxed"><Check className="mt-1 size-4 shrink-0 text-[#5b2fc7]" aria-hidden="true" /> <span>{t}</span></li>)}</ul>;

function Equipo({ puesto }: { puesto: string }) {
  const { ref, clase } = useAlVer<HTMLDivElement>();
  const mio = asignarAgente(areaPorTitulo(puesto), "profesional");
  return (
    <section className="bg-[#1c1140] text-white">
      <div className="mx-auto max-w-[76rem] px-4 py-16 sm:px-6 md:py-24">
        <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[1fr_1.1fr] lg:items-end"><h2 className="font-display text-3xl font-extrabold leading-tight md:text-[2.6rem]">Tu equipo de reclutadores virtuales</h2><p className="text-lg leading-relaxed text-white/80">Miran lo mismo que se mira en Gestión Humana cuando llega un CV, como el puesto, los años de experiencia, los requisitos y la zona. Son asistentes virtuales de Enlace y no deciden por la empresa.</p></div>
        <div ref={ref} className={`pl-equipo mt-12 ${clase}`}>{AGENTES.map((a, i) => <div key={a.id} className={`pl-agente ${a.id === mio.id ? "es-tuyo" : ""} ${i === 4 ? "max-sm:col-span-2" : ""}`} style={{ "--i": i } as CSSProperties}><FotoAgente ag={a} px={84} /><p className="mt-3 text-lg font-extrabold">{a.nombre}</p><p className={`text-sm leading-snug ${a.id === mio.id ? "text-[#443a66]" : "text-white/75"}`}>{a.sector}</p>{a.id === mio.id && <p className="mt-2 inline-block rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold text-[#1c1140]">Para «{puesto}»</p>}</div>)}</div>
      </div>
    </section>
  );
}

function KitMuestra({ cv, ejemplo }: { cv: CV; ejemplo: boolean }) {
  const { ref, clase } = useAlVer<HTMLDivElement>("0px 0px -25% 0px");
  const k = useMemo(() => kitRecomendacion(cv), [cv]);
  const hojas = [{ t: "Hoja de referencias", x: k.hoja, dx: "-34%", g: "-8deg" }, { t: "Mensaje para tu exjefe", x: k.pedirCarta, dx: "34%", g: "8deg" }, { t: "Borrador de la carta", x: k.carta, dx: "0%", g: "0deg" }];
  return (
    <section className="pl-claro bg-white">
      <div className="mx-auto grid max-w-[76rem] items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1fr_1.15fr]">
        <div><h2 className="font-display text-3xl font-extrabold leading-tight md:text-[2.6rem]">El kit de recomendación</h2><p className="mt-4 text-lg leading-relaxed text-[#443a66]">Casi todo el mundo deja la carta y las referencias para el día que se las piden. Aquí las tienes listas desde el principio.</p>
          <ul className="mt-6 space-y-3 text-[16px] leading-relaxed">{["El mensaje para pedirle la carta a tu jefe anterior, sin dar vueltas.", "Un borrador para que esa persona lo corrija y lo firme.", "Tu hoja de referencias y el aviso para quien va a recibir la llamada.", "Tu titular y tu «Acerca de» de LinkedIn.", "Lo que más piden las vacantes de tu perfil y todavía no dice tu CV."].map((t) => <li key={t} className="flex gap-3"><Check className="mt-1 size-5 shrink-0 text-[#5b2fc7]" aria-hidden="true" /> {t}</li>)}</ul>
        </div>
        <div><div ref={ref} className={`pl-abanico ${clase}`}>{hojas.map((h) => <div key={h.t} className="pl-papel" style={{ "--x": h.dx, "--g": h.g } as CSSProperties}><p className="mb-2 text-sm font-extrabold text-[#5b2fc7]">{h.t}</p><p className="whitespace-pre-wrap">{h.x}</p></div>)}</div>{ejemplo && <p className="mt-4 text-center text-sm text-[#625a7d]">Ejemplo con una persona inventada.</p>}</div>
      </div>
    </section>
  );
}

const DETALLE: Record<IdPlan, { para: string; trae: (i: InfoPlus) => string[] }> = {
  kit: { para: "Para darle un empujón a tu búsqueda", trae: (i) => [`${i.por_entrega} vacantes elegidas para ti`, "Los mensajes de cada una: enviar, dar seguimiento y agradecer", "Tu CV ordenado para cada puesto", "Kit de recomendación y textos de LinkedIn", "Guía de entrevista por vacante", "Los 15 diseños de CV por 30 días"] },
  mes: { para: "Para buscar en serio", trae: (i) => ["Todo lo del kit", `${i.por_entrega} vacantes nuevas cada semana`, "Aviso cuando toca dar seguimiento", "Plan de cuatro semanas, paso a paso", "Cambias de puesto o de provincia cuando quieras"] },
  trimestre: { para: "Para buscar sin prisa", trae: () => ["Todo lo de Plus 30 días", "Pagas dos meses y recibes tres", "Lo pausas y no pierdes tus días"] },
};

function Planes({ info, onElegir }: { info: InfoPlus; onElegir: (p: IdPlan) => void }) {
  const { ref, clase } = useAlVer<HTMLDivElement>();
  const mes = info.planes.find((p) => p.id === "mes"), tri = info.planes.find((p) => p.id === "trimestre"), dosPorTres = !!mes && !!tri && tri.precio <= mes.precio * 2 + 5;
  return (
    <section id="planes" className="pl-claro scroll-mt-20 bg-[#f6f2ff]">
      <div className="mx-auto max-w-[82rem] px-4 py-16 sm:px-6 md:py-24">
        <h2 className="max-w-3xl font-display text-3xl font-extrabold leading-tight md:text-[2.6rem]">Pagas una vez y no se renueva solo</h2>
        <div ref={ref} className={`pl-planes pl-sube mt-10 ${clase}`}>
          <article className="pl-plan" style={{ "--i": 3 } as CSSProperties}><h3 className="text-lg font-extrabold">Gratis, siempre</h3><p className="mt-1 text-sm text-[#625a7d]">Para buscar por tu cuenta</p><p className="mt-4 font-display text-4xl font-extrabold">RD$0</p>
            <ul className="mt-5 flex-1 space-y-2.5 text-[15px] leading-snug">{["Ver y aplicar a todas las vacantes", "Alertas por correo", `Mi CV con ${15 - DISENOS_PLUS.length} diseños, en PDF y sin marca de agua`, "Un mensaje corto para cada vacante", "Seguimiento de tus aplicaciones"].map((t) => <li key={t} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-[#625a7d]" aria-hidden="true" /> {t}</li>)}</ul><a href="/vacantes" className="pl-btn-claro mt-6">Ver vacantes</a></article>
          {info.planes.map((p, i) => { const fuerte = p.id === "mes", d = DETALLE[p.id], trae = d.trae(info).filter((t) => dosPorTres || !/Pagas dos meses/.test(t)); return (
            <article key={p.id} className={`pl-plan ${fuerte ? "es-fuerte" : ""}`} style={{ "--i": [1, 0, 2][i] ?? i } as CSSProperties}><h3 className="flex flex-wrap items-center justify-between gap-2 text-lg font-extrabold">{p.nombre}{fuerte && <span className="rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold text-[#1c1140]">El que recomendamos</span>}</h3><p className={`mt-1 text-sm ${fuerte ? "text-white/75" : "text-[#625a7d]"}`}>{d.para}</p><p className="mt-4 font-display text-4xl font-extrabold">{rd(p.precio)}</p><p className={`text-sm ${fuerte ? "text-white/75" : "text-[#625a7d]"}`}>{p.id === "trimestre" ? `Sale a ${rd(p.precio / 3)} al mes` : p.id === "mes" ? "30 días" : "Una sola selección"}</p>
              <ul className="mt-5 flex-1 space-y-2.5 text-[15px] leading-snug">{trae.map((t) => <li key={t} className="flex gap-2.5"><Check className={`mt-0.5 size-4 shrink-0 ${fuerte ? "text-[#ffd84d]" : "text-[#5b2fc7]"}`} aria-hidden="true" /> {t}</li>)}</ul><button type="button" onClick={() => onElegir(p.id)} className={`mt-6 ${fuerte ? "pl-btn" : "pl-btn pl-btn-m"}`}>Elegir este</button></article>); })}
        </div>
        <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-[#443a66]">Antes de pagar te decimos cuántas vacantes hay hoy para ti. Si son menos de {MINIMO_PARA_VENDER}, no te vendemos el plan. Y tienes {info.garantia} días hábiles para pedir tu dinero de vuelta.</p>
      </div>
    </section>
  );
}

function NoHace() {
  const { ref, clase } = useAlVer<HTMLUListElement>();
  const l = [["Comprarte una entrevista", "Las empresas no saben quién paga, y nadie sale primero por pagar."], ["Mandar tu CV sin que te enteres", "Lo envías tú, desde tu correo o tu WhatsApp."], ["Cobrarte otra vez", "No guardamos tu tarjeta. Cuando termina, termina."], ["Asegurarte un empleo", "Nadie serio te lo puede prometer. Te ayudamos a aplicar mejor y a no perder tiempo buscando."]];
  return (
    <section className="pl-claro bg-white"><div className="mx-auto max-w-[76rem] px-4 py-16 sm:px-6 md:py-24"><h2 className="font-display text-3xl font-extrabold leading-tight md:text-[2.6rem]">Lo que este plan no hace</h2>
      <ul ref={ref} className={`mt-9 divide-y divide-[#e4dcfa] ${clase}`}>{l.map(([a, b], i) => <li key={a} className="grid gap-x-10 gap-y-1.5 py-5 md:grid-cols-2 md:items-baseline"><p className="pl-tacha text-xl font-extrabold md:text-2xl" style={{ "--i": i } as CSSProperties}><span>{a}</span></p><p className="text-[16px] leading-relaxed text-[#443a66]">{b}</p></li>)}</ul></div></section>
  );
}

function Preguntas({ info }: { info: InfoPlus }) {
  const q: [string, string][] = [
    ["¿Tengo que pagar para aplicar a una vacante?", "No. Aplicar, crear tu CV y recibir alertas es gratis y así se queda. Si una empresa te pide dinero para contratarte, repórtala, porque eso no se hace."],
    ["¿Quién elige las vacantes?", "Un equipo de asistentes virtuales con reglas claras. Comparan tu CV con lo que pide cada aviso y te dicen por qué la eligieron, para que tú decidas si la envías."],
    ["¿Y si para mi puesto hay pocas vacantes?", `Lo sabes antes de pagar. Con menos de ${MINIMO_PARA_VENDER} no te vendemos el plan y te dejamos una alerta gratis para cuando aparezcan.`],
    ["¿Cómo se paga?", `Por transferencia, con un código que pones en el concepto. ${info.provisional ? `Cuando nos das el número de referencia entras de una vez, mientras confirmamos el pago.` : "Se activa cuando confirmamos el pago."} También con PayPal cuando el botón esté disponible.`],
    ["¿Puedo arrepentirme?", `Sí. Tienes ${info.garantia} días hábiles desde el pago y lo pides desde tu página, sin explicar por qué.`],
    ["¿Quién ve mi CV?", "Nadie más que tú y el sistema que elige las vacantes. No se lo pasamos a ninguna empresa. Puedes borrar todo desde tu página cuando quieras."],
    ["¿Qué pasa cuando se termina?", "Dejas de recibir selecciones y ya. Lo que descargaste es tuyo, y tu página queda abierta para que consultes tus mensajes."],
  ];
  return <section className="pl-claro bg-white"><div className="mx-auto grid max-w-[76rem] gap-x-14 gap-y-6 px-4 pb-20 sm:px-6 lg:grid-cols-[.7fr_1fr]"><h2 className="font-display text-3xl font-extrabold leading-tight md:text-[2.4rem]">Preguntas</h2><div>{q.map(([a, b]) => <details key={a} className="pl-faq"><summary>{a}<Plus className="size-5" aria-hidden="true" /></summary><p className="max-w-[62ch] pb-5 text-[16px] leading-relaxed text-[#443a66]">{b}</p></details>)}</div></div></section>;
}

/** Quien paga puede ser la empresa: un código por grupo para quienes salen, estudian o empiezan. */
function Regalo() {
  const { ref, clase } = useAlVer<HTMLUListElement>();
  return (
    <section className="pl-claro bg-[#e9e1ff]"><div className="mx-auto grid max-w-[76rem] items-center gap-x-14 gap-y-8 px-4 py-16 sm:px-6 md:py-20 lg:grid-cols-[1.05fr_1fr]">
      <div><h2 className="font-display text-3xl font-extrabold leading-tight md:text-[2.4rem]">Regálaselo a tu gente</h2><p className="mt-4 max-w-xl text-lg leading-relaxed text-[#443a66]">Una desvinculación se vive mejor cuando la empresa ayuda con lo que sigue. Te damos un código para tu grupo y cada persona lo activa por su cuenta, sin pagar.</p><a href="/contacto?tipo=empresa" className="pl-btn pl-btn-m mt-7">Pedir un código para un grupo</a></div>
      <ul ref={ref} className={`grid gap-3 ${clase}`}>{[["Empresas que desvinculan", "La persona sale con ayuda concreta para encontrar lo próximo. Tú ves cuántas lo usaron, nunca quiénes ni a dónde aplican."], ["Universidades e institutos", "Para egresados que buscan su primer empleo y no saben qué escribirle a una empresa."], ["Familia y amistades", "También puedes regalar uno solo. Escríbenos y te lo enviamos."]].map(([a, b]) => <li key={a} className="rounded-3xl bg-white p-5 sm:p-6"><p className="text-lg font-extrabold">{a}</p><p className="mt-1 text-[15.5px] leading-relaxed text-[#443a66]">{b}</p></li>)}</ul>
    </div></section>
  );
}

/** Lo que ve el público mientras el interruptor está apagado. */
export function MuyProntoPlus() {
  return <div className="pl"><section className="pl-portada"><div className="mx-auto max-w-2xl px-4 py-28 text-center sm:px-6"><Sparkles className="mx-auto size-9 text-[#ffd84d]" aria-hidden="true" /><h1 className="mt-5 font-display text-4xl font-extrabold leading-tight">Estamos preparando algo para tu búsqueda</h1><p className="mt-4 text-lg text-white/85">Todavía no está listo. Mientras tanto, las vacantes de hoy están aquí y aplicar es gratis.</p><a href="/vacantes" className="pl-btn mt-8">Ver vacantes <ArrowRight className="size-5" aria-hidden="true" /></a></div></section></div>;
}
