/**
 * Cabina del panel de empresas (Inicio): en 10 segundos la empresa sabe cómo va su reclutamiento,
 * qué tan atractiva se ve para los candidatos (Índice de atracción) y qué hacer para mejorar.
 * Todo se calcula con sus propios datos: vacantes, candidatos, vistas y perfil.
 */
import { useMemo } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarDays, Check, Copy, Gauge, Lightbulb, Minus, Plus, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";

import { usePanel, type Seccion } from "@/components/panel/contexto";
import { esClara } from "@/lib/claridad";
import { marcaDe, pasosPerfil, porcentajePerfil } from "@/lib/motivar-empresas";
import { estadoVacante, horasRespuesta, textoHoras } from "@/lib/panel";
import { SITIO } from "@/lib/vacantes";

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
        <path d={arco(ini, fin)} fill="none" stroke="rgb(255 255 255 / 0.14)" strokeWidth={13} strokeLinecap="round" />
        <path d={arco(ini, Math.max(ini + 0.01, ini + (fin - ini) * (valor / 100)))} fill="none" stroke={color} strokeWidth={13} strokeLinecap="round" className="mando-arco" />
      </svg>
      <div className="absolute inset-x-0 top-[44px] text-center">
        <p className="font-display text-[2.6rem] font-extrabold leading-none tabular-nums">{valor}</p>
        <p className="mt-1 text-[10px] font-bold uppercase tracking-widest" style={{ color }}>{banda}</p>
      </div>
    </div>
  );
}

function Chispa({ datos }: { datos: number[] }) {
  const max = Math.max(1, ...datos), w = 100, h = 26;
  const pts = datos.map((d, i) => `${(i / Math.max(1, datos.length - 1)) * w},${h - 2 - (d / max) * (h - 4)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-6 w-full" aria-hidden="true">
      <polyline points={`0,${h} ${pts} ${w},${h}`} fill="rgb(142 197 255 / 0.15)" stroke="none" />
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
    const vistas = Object.values(p.vistas).reduce((s, v) => s + v.total, 0);
    const vistasSerie = Array.from({ length: 30 }, (_, i) => { const d = new Date(ahora - (29 - i) * DIA).toISOString().slice(0, 10); return Object.values(p.vistas).reduce((s, v) => s + (v.porDia[d] ?? 0), 0); });
    const contratados = p.candidatos.filter((c) => c.etapa === "contratado" && c.etapa_at && new Date(c.etapa_at).getTime() > ahora - 30 * DIA).length;
    const entrevista = p.candidatos.filter((c) => c.etapa === "entrevista").length;
    const h = horasRespuesta(p.candidatos);
    return { ult: ult.length, ant: ant.length, serie, vistas, vistasSerie, conv: vistas >= 10 ? Math.round((ult.length / vistas) * 100) : null, contratados, entrevista, h };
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
    { t: "Candidatos", v: n0(k.ult), sub: `últimos 30 días · antes ${n0(k.ant)}`, delta: <Delta ahora={k.ult} antes={k.ant} />, serie: k.serie, ir: "candidatos" as Seccion },
    { t: "Vieron tus vacantes", v: n0(k.vistas), sub: k.conv !== null ? `${k.conv} de cada 100 aplicaron` : "últimos 30 días", serie: k.vistasSerie, ir: "vacantes" as Seccion },
    { t: "Respondes en", v: k.h === null ? "—" : textoHoras(k.h), sub: k.h === null ? "aún sin respuestas" : k.h <= 24 ? "¡Excelente ritmo!" : "Meta: menos de 24 h", ir: "candidatos" as Seccion },
    { t: "En entrevista", v: n0(k.entrevista), sub: `${k.contratados} contratado${k.contratados === 1 ? "" : "s"} en 30 días`, ir: "agenda" as Seccion },
  ];

  return (
    <section className="hero-dark rounded-3xl p-5 sm:p-7" aria-label="Resumen de tu reclutamiento">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white/70">{saludo()}{nombre ? `, ${nombre}` : ""} · {hoy.toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1 text-balance font-display text-2xl font-extrabold tracking-tight sm:text-[1.9rem]">{titular}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/70">
            <span>{activas} vacante{activas === 1 ? "" : "s"} activa{activas === 1 ? "" : "s"}</span>
            <span aria-hidden="true">·</span>
            {p.empresa.verificada ? <span className="inline-flex items-center gap-1 font-semibold text-[#a6f0c8]"><ShieldCheck className="size-4" />Empresa verificada</span> : <span className="inline-flex items-center gap-1 text-[#ffe08a]"><ShieldCheck className="size-4" />Verificación en proceso</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {nuevos > 0 && onRapida && <button type="button" onClick={onRapida} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-[#0a2f5c] shadow-sm hover:bg-white/90"><Zap className="size-4" />Revisar {nuevos === 1 ? "al nuevo" : `${nuevos} nuevos`}</button>}
          <button type="button" onClick={() => p.ir("publicar")} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-bold ring-1 ring-white/15 hover:bg-white/20"><Plus className="size-4" />Publicar</button>
          <button type="button" onClick={() => p.ir("agenda")} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-bold ring-1 ring-white/15 hover:bg-white/20"><CalendarDays className="size-4" />Agenda</button>
          {p.empresa.verificada && <button type="button" onClick={() => void copiar()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-bold ring-1 ring-white/15 hover:bg-white/20" title={urlPerfil}><Copy className="size-4" />Mi página</button>}
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <div className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
          <p className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-white/70"><Gauge className="size-4" aria-hidden="true" />Índice de atracción</p>
          <Medidor valor={indice} />
          <ul className="mt-1 space-y-1.5">
            {factores.map((f) => (
              <li key={f.id}>
                <button type="button" onClick={() => p.ir(f.ir)} className="group w-full text-left" title={f.detalle}>
                  <span className="flex justify-between text-[11px] text-white/80 group-hover:text-white"><span>{f.nombre}</span><span className="tabular-nums">{Math.round(f.valor * 100)}</span></span>
                  <span className="mt-0.5 block h-1 rounded-full bg-white/10"><span className="mando-barra block h-1 rounded-full" style={{ width: `${f.valor * 100}%`, background: f.valor >= 0.75 ? "#5fd49a" : f.valor >= 0.5 ? "#8ec5ff" : "#ffc93c" }} /></span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[10.5px] leading-snug text-white/50">Mide qué tan atractiva se ve tu empresa para los candidatos en Enlace Laboral.</p>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {kpis.map((x) => (
              <button key={x.t} type="button" onClick={() => p.ir(x.ir)} className="rounded-2xl bg-white/[0.06] p-3.5 text-left ring-1 ring-white/10 transition hover:bg-white/[0.12]">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-white/65">{x.t}</p>
                <p className="mt-1 flex flex-wrap items-baseline gap-2"><span className="font-display text-[1.7rem] font-extrabold leading-tight tabular-nums">{x.v}</span>{x.delta}</p>
                <p className="text-[11px] text-white/55">{x.sub}</p>
                {x.serie && <div className="mt-1.5"><Chispa datos={x.serie} /></div>}
              </button>
            ))}
          </div>
          {mejoras.length > 0 ? (
            <div className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#ffe08a]"><Lightbulb className="size-3.5" aria-hidden="true" />Para subir tu índice</p>
              <ul className="mt-2 grid gap-2 md:grid-cols-2">
                {mejoras.map((m) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => p.ir(m.ir)} className="flex w-full items-start gap-2.5 rounded-xl p-2 text-left hover:bg-white/5">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#ffc93c]/20 text-[11px] font-extrabold text-[#ffe08a]">+{Math.round((1 - m.valor) * m.peso)}</span>
                      <span className="min-w-0 text-sm"><span className="block font-bold">{m.nombre}</span><span className="block text-white/70">{m.consejo}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="flex items-center gap-2 rounded-2xl bg-[#5fd49a]/15 p-4 text-sm font-semibold text-[#a6f0c8] ring-1 ring-[#5fd49a]/25"><Sparkles className="size-4" />Tu empresa cumple con lo que más valoran los candidatos. ¡Sigue así! <Check className="size-4" /></p>
          )}
        </div>
      </div>
    </section>
  );
}
