/**
 * Cabina del panel de empresas (Inicio): en 10 segundos la empresa sabe cómo va su reclutamiento,
 * qué tan atractiva se ve para los candidatos (Índice de atracción) y qué hacer para mejorar.
 * Todo se calcula con sus propios datos: vacantes, candidatos, vistas y perfil.
 */
import { useEffect, useMemo } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarCheck2, CalendarDays, Check, ChevronRight, Copy, Eye, Flag, Lightbulb, Minus, Plus, ShieldCheck, Sparkles, Timer, Users, Zap } from "lucide-react";
import { toast } from "sonner";

import { usePanel, type Seccion } from "@/components/panel/contexto";
import { esClara } from "@/lib/claridad";
import { marcaDe, pasosPerfil, porcentajePerfil } from "@/lib/motivar-empresas";
import { estadoVacante, horasRespuesta, textoHoras } from "@/lib/panel";
import { SITIO } from "@/lib/vacantes";
import { hitoVistas, sumarVistas } from "@/lib/vistas";

const DIA = 864e5;
const n0 = (n: number) => Math.round(n).toLocaleString("es-DO");
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const saludo = () => { const h = new Date().getHours(); return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"; };

type Factor = { id: string; nombre: string; peso: number; valor: number; detalle: string; consejo: string; ir: Seccion };

function Medidor({ valor }: { valor: number }) {
  const r = 62, cx = 80, cy = 80, ini = Math.PI * 0.8, fin = Math.PI * 2.2;
  const punto = (t: number) => [cx + r * Math.cos(t), cy + r * Math.sin(t)] as const;
  const arco = (a: number, b: number) => { const [x1, y1] = punto(a), [x2, y2] = punto(b); return `M ${x1} ${y1} A ${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${x2} ${y2}`; };
  const color = valor >= 75 ? "#5fd49a" : valor >= 50 ? "#8ec5ff" : "#ffc93c";
  const banda = valor >= 75 ? "Muy atractiva" : valor >= 50 ? "Atractiva" : "Puede mejorar";
  return (
    <div className="relative mx-auto w-[160px]">
      <svg viewBox="0 0 160 142" className="w-full" role="img" aria-label={`Índice de atracción ${valor} de 100: ${banda}`}>
        <defs><linearGradient id="medidor-g" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stopColor={color} stopOpacity={0.55} /><stop offset="100%" stopColor={color} /></linearGradient></defs>
        <path d={arco(ini, fin)} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth={12} strokeLinecap="round" />
        <path d={arco(ini, Math.max(ini + 0.01, ini + (fin - ini) * (valor / 100)))} fill="none" stroke="url(#medidor-g)" strokeWidth={12} strokeLinecap="round" className="mando-arco" style={{ filter: `drop-shadow(0 0 8px ${color}66)` }} />
      </svg>
      <div className="absolute inset-x-0 top-[44px] text-center">
        <p className="font-display text-[2.7rem] font-extrabold leading-none tabular-nums">{valor}<span className="ml-0.5 text-sm font-bold text-white/45">/100</span></p>
        <p className="mt-1.5 text-[12px] font-bold" style={{ color }}>{banda}</p>
      </div>
    </div>
  );
}

function Chispa({ datos }: { datos: number[] }) {
  const max = Math.max(1, ...datos), w = 100, h = 26;
  const pts = datos.map((d, i) => `${(i / Math.max(1, datos.length - 1)) * w},${h - 2 - (d / max) * (h - 4)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-8 w-full" aria-hidden="true">
      <defs><linearGradient id="chispa-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8ec5ff" stopOpacity={0.35} /><stop offset="100%" stopColor="#8ec5ff" stopOpacity={0} /></linearGradient></defs>
      <polyline points={`0,${h} ${pts} ${w},${h}`} fill="url(#chispa-g)" stroke="none" />
      <polyline points={pts} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" stroke="#8ec5ff" />
    </svg>
  );
}

function Delta({ ahora, antes }: { ahora: number; antes: number }) {
  if (!ahora && !antes) return null;
  const v = antes ? Math.round(((ahora - antes) / antes) * 100) : 100;
  const tono = !antes ? "sube" : Math.abs(v) < 3 ? "igual" : v > 0 ? "sube" : "baja";
  const I = tono === "sube" ? ArrowUpRight : tono === "baja" ? ArrowDownRight : Minus;
  const c = tono === "baja" ? "bg-[#ffc93c]/20 text-[#ffe08a]" : tono === "igual" ? "bg-white/10 text-white/80" : "bg-[#5fd49a]/20 text-[#a6f0c8]";
  return <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${c}`} title="Comparado con los 30 días anteriores"><I className="size-3" aria-hidden="true" />{!antes ? "nuevo" : tono === "igual" ? "estable" : `${v > 0 ? "+" : ""}${v}%`}</span>;
}

export function useIndiceAtraccion() {
  const p = usePanel();
  return useMemo(() => {
    // Cuentan también las que están en revisión: la empresa ya hizo su parte (salario, datos) aunque falte aprobarlas.
    const activas = p.vacantes.filter((v) => ["activa", "revision"].includes(estadoVacante(v).id));
    const vencidas = p.vacantes.filter((v) => estadoVacante(v).id === "vencida").length;
    const conSalario = activas.filter((v) => v.salarioMin > 0).length;
    const h = horasRespuesta(p.candidatos);
    const perfil = porcentajePerfil(pasosPerfil(p.empresa, marcaDe(p.empresa.marca), p.vacantes.filter((v) => esClara(v)).length));
    const resp = h === null ? (p.candidatos.length ? 0.3 : 0.6) : h <= 24 ? 1 : h <= 48 ? 0.8 : h <= 72 ? 0.6 : h <= 168 ? 0.35 : 0.15;
    const factores: Factor[] = [
      { id: "salario", nombre: "Salario visible", peso: 30, valor: activas.length ? conSalario / activas.length : 0, detalle: activas.length ? `${conSalario} de ${activas.length} vacantes lo muestran` : "Aún no tienes vacantes", consejo: activas.length ? "Pon el salario o un rango en tus vacantes: quita la mayor duda del candidato y atrae a quien de verdad encaja." : "Publica tu primera vacante con salario visible: es lo primero que mira un candidato.", ir: activas.length ? "vacantes" : "publicar" },
      { id: "respuesta", nombre: "Rapidez al responder", peso: 25, valor: resp, detalle: h === null ? (p.candidatos.length ? "Aún no has respondido a nadie" : "Sin candidatos todavía") : `Respondes en ${textoHoras(h)}`, consejo: "Responde a los nuevos en menos de 24 horas, aunque sea para decir que no: la gente recuerda a las empresas que contestan.", ir: "candidatos" },
      { id: "perfil", nombre: "Página de empresa", peso: 20, valor: perfil / 100, detalle: `Completa al ${perfil}%`, consejo: "Sube tu logo, tus beneficios y cómo es trabajar con ustedes: un candidato aplica más cuando sabe a dónde va.", ir: "empresa" },
      { id: "frescura", nombre: "Vacantes al día", peso: 15, valor: activas.length ? clamp(1 - vencidas / Math.max(1, activas.length + vencidas)) : 0, detalle: activas.length ? (vencidas ? `${vencidas} vencida${vencidas === 1 ? "" : "s"} sin renovar` : "Todas vigentes") : "Sin vacantes activas", consejo: vencidas ? "Renueva o cierra las vacantes vencidas: una oferta vieja da la impresión de que nadie la atiende." : "Mantén al menos una vacante activa para seguir recibiendo candidatos.", ir: "vacantes" },
      { id: "verificada", nombre: "Empresa verificada", peso: 10, valor: p.empresa.verificada ? 1 : 0.4, detalle: p.empresa.verificada ? "Tienes el sello" : "La estamos verificando", consejo: "Completa sector, provincia y teléfono en «Mi empresa»: así te verificamos más rápido.", ir: "empresa" },
    ];
    const indice = Math.round((factores.reduce((s, f) => s + f.valor * f.peso, 0) / factores.reduce((s, f) => s + f.peso, 0)) * 100);
    const mejoras = [...factores].filter((f) => f.valor < 0.95).sort((a, b) => (1 - b.valor) * b.peso - (1 - a.valor) * a.peso).slice(0, 2);
    return { indice, factores, mejoras };
  }, [p.vacantes, p.candidatos, p.empresa]);
}

export function Cabina({ onRapida }: { onRapida?: () => void }) {
  const p = usePanel();
  const { indice, factores, mejoras } = useIndiceAtraccion();
  const ahora = Date.now();

  const k = useMemo(() => {
    const en = (ini: number, fin: number) => p.candidatos.filter((c) => { const t = new Date(c.created_at).getTime(); return t >= ini && t < fin; });
    const ult = en(ahora - 30 * DIA, ahora + DIA), ant = en(ahora - 60 * DIA, ahora - 30 * DIA);
    const serie = Array.from({ length: 30 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); const ini = d.getTime() - (29 - i) * DIA; return en(ini, ini + DIA).length; });
    const tv = sumarVistas(p.vistas);
    const vistas = tv.mes;
    const vistasSerie = Array.from({ length: 30 }, (_, i) => { const d = new Date(ahora - (29 - i) * DIA).toISOString().slice(0, 10); return Object.values(p.vistas).reduce((s, v) => s + (v.porDia[d] ?? 0), 0); });
    const contratados = p.candidatos.filter((c) => c.etapa === "contratado" && c.etapa_at && new Date(c.etapa_at).getTime() > ahora - 30 * DIA).length;
    const entrevista = p.candidatos.filter((c) => c.etapa === "entrevista").length;
    const h = horasRespuesta(p.candidatos);
    return { ult: ult.length, ant: ant.length, serie, vistas, tv, vistasSerie, conv: vistas >= 10 ? Math.round((ult.length / vistas) * 100) : null, contratados, entrevista, h };
  }, [p.candidatos, p.vistas, ahora]);

  const nuevos = p.candidatos.filter((c) => c.etapa === "nuevo").length;
  const hoy = new Date();
  const citasHoy = p.candidatos.filter((c) => c.etapa === "entrevista" && c.entrevista_at && new Date(c.entrevista_at).toDateString() === hoy.toDateString()).length;
  const activas = p.vacantes.filter((v) => estadoVacante(v).id === "activa").length;
  const nombre = (p.empresa.contacto_nombre ?? "").trim().split(/\s+/)[0];
  const titular = nuevos || citasHoy
    ? `Tienes ${[nuevos ? `${nuevos} ${nuevos === 1 ? "candidato nuevo" : "candidatos nuevos"}` : "", citasHoy ? `${citasHoy} ${citasHoy === 1 ? "entrevista" : "entrevistas"} hoy` : ""].filter(Boolean).join(" y ")}.`
    : activas ? "Todo al día. Tus vacantes siguen trabajando por ti." : "Publica una vacante y empieza a recibir talento hoy.";
  const urlPerfil = `${SITIO}/empresa/${p.empresa.perfil_slug ?? p.empresa.id}`;
  const copiar = async () => { try { await navigator.clipboard.writeText(urlPerfil); toast.success("Enlace de tu página copiado. Compártelo en tus redes."); } catch { toast.error("No se pudo copiar."); } };

  const kpis = [
    { t: "Candidatos", I: Users, v: n0(k.ult), sub: `últimos 30 días · antes ${n0(k.ant)}`, delta: <Delta ahora={k.ult} antes={k.ant} />, serie: k.serie, ir: "candidatos" as Seccion },
    { t: "Vieron tus vacantes", I: Eye, v: n0(k.tv.siempre), delta: k.tv.mes > 0 ? <span className="inline-flex items-center gap-0.5 rounded-full bg-[#5fd49a]/20 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-[#a6f0c8]" title="Vistas de los últimos 30 días"><ArrowUpRight className="size-3" aria-hidden="true" />+{n0(k.tv.mes)} este mes</span> : undefined, sub: k.conv !== null ? `en total · este mes aplicó el ${k.conv}%` : "en total, desde que llegaste", serie: k.vistasSerie, ir: "vacantes" as Seccion },
    { t: "Respondes en", I: Timer, v: k.h === null ? "—" : textoHoras(k.h), sub: k.h === null ? "aún sin respuestas" : k.h <= 24 ? "¡Excelente ritmo!" : "Meta: menos de 24 h", ir: "candidatos" as Seccion },
    { t: "En entrevista", I: CalendarCheck2, v: n0(k.entrevista), sub: `${k.contratados} contratado${k.contratados === 1 ? "" : "s"} en 30 días`, ir: "agenda" as Seccion },
  ];

  const fecha = hoy.toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long" });
  return (
    <section className="pnl-cabina rounded-[1.75rem] p-5 sm:p-8" aria-label="Resumen de tu reclutamiento">
      <svg className="pointer-events-none absolute right-0 top-0 -z-[1] hidden h-[15rem] w-[26rem] md:block" viewBox="0 0 416 240" aria-hidden="true">
        <path className="pnl-fig pnl-fig-1" d="M416 0 V150 A150 150 0 0 1 266 0 Z" fill="#ffc93c" fillOpacity=".16" />
        <circle className="pnl-fig pnl-fig-2" cx="250" cy="150" r="44" fill="none" stroke="#a98bff" strokeOpacity=".45" strokeWidth="10" />
        <rect className="pnl-fig pnl-fig-3" x="356" y="176" width="26" height="26" rx="7" fill="#ff6fae" fillOpacity=".55" transform="rotate(18 369 189)" />
        <circle cx="322" cy="54" r="5" fill="#fff" fillOpacity=".55" />
        <path d="M178 46 l10 10 m0 -10 l-10 10" stroke="#8ec1ff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-3 py-1 text-[12.5px] font-semibold text-white/80 ring-1 ring-white/10">
            <span className="size-1.5 rounded-full bg-[#5fd49a] shadow-[0_0_8px_#5fd49a]" aria-hidden="true" />
            {saludo()}{nombre ? `, ${nombre}` : ""}<span className="hidden text-white/40 sm:inline" aria-hidden="true">|</span><span className="hidden first-letter:uppercase sm:inline">{fecha}</span>
          </p>
          <h1 className="mt-3 text-balance font-display text-[1.7rem] font-extrabold leading-[1.1] tracking-tight sm:text-[2.35rem]">{titular}</h1>
          <p className="mt-2.5 flex flex-wrap items-center gap-2 text-sm text-white/75">
            <span className="rounded-lg bg-white/[0.07] px-2.5 py-1 font-semibold tabular-nums">{n0(activas)} vacante{activas === 1 ? "" : "s"} activa{activas === 1 ? "" : "s"}</span>
            {p.empresa.verificada ? <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#5fd49a]/15 px-2.5 py-1 font-semibold text-[#a6f0c8]"><ShieldCheck className="size-4" aria-hidden="true" />Empresa verificada</span> : <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#ffc93c]/15 px-2.5 py-1 font-semibold text-[#ffe08a]"><ShieldCheck className="size-4" aria-hidden="true" />Verificación en proceso</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {nuevos > 0 && onRapida && <button type="button" onClick={onRapida} className="pnl-foco inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#0a2f5c] shadow-[0_10px_30px_-12px_rgb(255_255_255/0.6)] transition hover:-translate-y-px"><Zap className="size-4 text-[#1d6ff2]" aria-hidden="true" />Revisar {nuevos === 1 ? "al nuevo" : `${nuevos} nuevos`}</button>}
          <button type="button" onClick={() => p.ir("publicar")} className="pnl-foco pnl-vidrio inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold hover:bg-white/15"><Plus className="size-4" aria-hidden="true" />Publicar</button>
          <button type="button" onClick={() => p.ir("agenda")} className="pnl-foco pnl-vidrio inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold hover:bg-white/15"><CalendarDays className="size-4" aria-hidden="true" />Agenda</button>
          {p.empresa.verificada && <button type="button" onClick={() => void copiar()} className="pnl-foco pnl-vidrio inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold hover:bg-white/15" title={urlPerfil}><Copy className="size-4" aria-hidden="true" />Copiar mi página</button>}
        </div>
      </div>

      <div className="mt-7 grid items-start gap-4 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
        <div className="pnl-vidrio rounded-2xl p-4">
          <p className="text-center text-[13px] font-bold text-white/85">Índice de atracción</p>
          <Medidor valor={indice} />
          <ul className="mt-1 space-y-2">
            {factores.map((f) => (
              <li key={f.id}>
                <button type="button" onClick={() => p.ir(f.ir)} className="pnl-foco group w-full rounded-md text-left" title={f.detalle}>
                  <span className="flex justify-between text-[12px] text-white/75 group-hover:text-white"><span>{f.nombre}</span><span className="font-semibold tabular-nums">{Math.round(f.valor * 100)}</span></span>
                  <span className="mt-1 block h-1.5 rounded-full bg-white/10"><span className="mando-barra block h-1.5 rounded-full" style={{ width: `${Math.max(2, f.valor * 100)}%`, background: f.valor >= 0.75 ? "#5fd49a" : f.valor >= 0.5 ? "#8ec5ff" : "#ffc93c" }} /></span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11.5px] leading-snug text-white/50">Mide qué tan atractiva se ve tu empresa para los candidatos en Enlace Laboral.</p>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {kpis.map((x) => (
              <button key={x.t} type="button" onClick={() => p.ir(x.ir)} className="pnl-foco pnl-vidrio group flex flex-col rounded-2xl p-4 text-left transition hover:bg-white/[0.14]">
                <span className="flex items-center justify-between"><span className="grid size-8 place-items-center rounded-lg bg-white/10 text-[#8ec5ff]"><x.I className="size-4" aria-hidden="true" /></span><ChevronRight className="size-4 text-white/30 transition group-hover:translate-x-0.5 group-hover:text-white/70" aria-hidden="true" /></span>
                <span className="mt-3 text-[12.5px] font-semibold text-white/70">{x.t}</span>
                <span className="mt-0.5 flex flex-wrap items-baseline gap-2"><span className="font-display text-[1.85rem] font-extrabold leading-tight tabular-nums">{x.v}</span>{x.delta}</span>
                <span className="text-[11.5px] text-white/55">{x.sub}</span>
                {x.serie && <span className="mt-auto block pt-2"><Chispa datos={x.serie} /></span>}
              </button>
            ))}
          </div>
          <HitoVistas siempre={k.tv.siempre} mes={k.tv.mes} antes={k.tv.antes} semana={k.tv.semana} clave={p.empresa.id} onIr={() => p.ir("vacantes")} />
          {mejoras.length > 0 ? (
            <div className="pnl-vidrio rounded-2xl p-4">
              <p className="flex items-center gap-2 text-[13px] font-bold text-[#ffe08a]"><Lightbulb className="size-4" aria-hidden="true" />Para subir tu índice</p>
              <ul className="mt-2.5 grid gap-2 md:grid-cols-2">
                {mejoras.map((m) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => p.ir(m.ir)} className="pnl-foco flex h-full w-full items-start gap-3 rounded-xl bg-black/10 p-3 text-left transition hover:bg-black/20">
                      <span className="grid h-7 min-w-9 shrink-0 place-items-center rounded-lg bg-[#ffc93c]/20 px-1.5 text-[12px] font-extrabold tabular-nums text-[#ffe08a]">+{Math.round((1 - m.valor) * m.peso)}</span>
                      <span className="min-w-0 text-sm"><span className="block font-bold">{m.nombre}</span><span className="mt-0.5 block leading-snug text-white/70">{m.consejo}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="flex items-center gap-2 rounded-2xl bg-[#5fd49a]/15 p-4 text-sm font-semibold text-[#a6f0c8] ring-1 ring-[#5fd49a]/25"><Sparkles className="size-4" aria-hidden="true" />Tu empresa cumple con lo que más valoran los candidatos. ¡Sigue así! <Check className="size-4" aria-hidden="true" /></p>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Meta de vistas. Usa a favor tres ideas de psicología:
 * - Progreso que no se pierde: el total acumulado nunca baja (no hay sensación de «empezar de cero» cada mes).
 * - Meta próxima: «te faltan 37 para 500» motiva más que un número suelto (efecto gradiente de meta).
 * - Logro reconocido: al pasar un hito se celebra una vez, y el impulso del mes se muestra en verde.
 * Si el mes va más lento, se dice en positivo y con una acción concreta, nunca como castigo.
 */
function HitoVistas({ siempre, mes, antes, semana, clave, onIr }: { siempre: number; mes: number; antes: number; semana: number; clave: string; onIr: () => void }) {
  const h = hitoVistas(siempre);
  useEffect(() => {
    if (h.anterior < 25) return;
    const k = `enlace-hito-vistas-${clave}`;
    try {
      const ya = Number(localStorage.getItem(k) ?? 0);
      if (ya >= h.anterior) return;
      localStorage.setItem(k, String(h.anterior));
      if (ya > 0) toast.success(`¡Tus vacantes pasaron las ${n0(h.anterior)} vistas en Enlace!`, { description: "Cada vista es una persona que conoció tu empresa." });
    } catch { /* sin almacenamiento */ }
  }, [h.anterior, clave]);
  if (!siempre) return null;
  const lento = antes >= 30 && mes < antes * 0.7;
  return (
    <div className="pnl-vidrio rounded-2xl p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="flex min-w-0 items-start gap-2.5 text-sm">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#5fd49a]/20 text-[#a6f0c8]"><Flag className="size-4" aria-hidden="true" /></span>
          <span className="min-w-0"><span className="block font-bold"><span className="tabular-nums">{n0(siempre)}</span> {siempre === 1 ? "persona ha visto" : "personas han visto"} tus vacantes desde que llegaste a Enlace</span>
          <span className="mt-0.5 block text-white/70">Te {h.falta === 1 ? "falta 1" : `faltan ${n0(h.falta)}`} para llegar a <b className="text-white">{n0(h.siguiente)}</b>.{semana > 0 ? ` Esta semana te vieron ${n0(semana)} ${semana === 1 ? "persona" : "personas"}.` : ""}</span></span>
        </p>
        {mes > 0 && <span className="rounded-full bg-[#5fd49a]/15 px-2.5 py-1 text-[12px] font-bold tabular-nums text-[#a6f0c8] ring-1 ring-[#5fd49a]/25">+{n0(mes)} este mes</span>}
      </div>
      <span className="mt-3 block h-2 rounded-full bg-white/10" role="progressbar" aria-valuemin={h.anterior} aria-valuemax={h.siguiente} aria-valuenow={siempre} aria-label={`Meta de ${n0(h.siguiente)} vistas`}><span className="mando-barra block h-2 rounded-full bg-gradient-to-r from-[#5fd49a] to-[#8ec5ff]" style={{ width: `${Math.max(3, h.pct)}%` }} /></span>
      {lento && <button type="button" onClick={onIr} className="pnl-foco mt-3 w-full rounded-xl bg-black/10 p-3 text-left text-[13px] leading-snug text-white/80 transition hover:bg-black/20"><b className="text-[#ffe08a]">Este mes tus vacantes van más despacio.</b> Publicar el salario, renovar una vacante o destacarla suele traer más miradas otra vez.</button>}
    </div>
  );
}
