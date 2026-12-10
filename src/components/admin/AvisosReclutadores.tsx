import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight, BadgeCheck, Building2, Check, CheckCircle2, ChevronDown, Copy, ExternalLink, Eye, Flame, Heart, Link2, Loader2,
  MessageCircle, MousePointerClick, RefreshCw, Repeat2, Send, Sparkles, Target, Trash2, UserPlus, Users, Zap,
} from "lucide-react";
import { toast } from "sonner";

import { Tarjeta } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";
import {
  LINKEDIN_PAGINA, META_DIARIA, destino, enlacePagina, esEmpresa, logros, nombreDe, textos, versionInicial,
  type Aviso, type CanalAviso,
} from "@/lib/avisos-reclutadores";
import { cn } from "@/lib/utils";

/**
 * Avisos a reclutadores (9 dic 2026). Cada vacante cargada desde una publicación de LinkedIn crea sola un aviso
 * para quien la publicó (RPC `avisos_lista`, se generan cada 20 min con `privado.avisos_generar`).
 * Kim envía cada aviso con UN toque: copia el texto y abre LinkedIn en el lugar justo; luego marca «Listo».
 * LinkedIn prohíbe que un robot comente o escriba, por eso el clic final es humano.
 * El reclutador llega a /tu-vacante/<codigo>: sigue la página, publica gratis o reclama su empresa.
 */

const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;

type Filtro = "pendientes" | "avisados" | "seguimiento" | "logros" | "descartados" | "todos";
const CANALES: { k: CanalAviso; t: string; I: typeof MessageCircle; ayuda: string }[] = [
  { k: "comentario", t: "Comentario", I: MessageCircle, ayuda: "Público, en su publicación. Comenta como la página Enlace Laboral RD." },
  { k: "mensaje", t: "Mensaje privado", I: Send, ayuda: "Desde tu cuenta personal, si ya están conectados. Lleva su enlace propio." },
  { k: "conexion", t: "Nota de conexión", I: UserPlus, ayuda: "Si no están conectados: «Conectar» → «Añadir nota» (máx. 200 caracteres)." },
  { k: "seguimiento", t: "Seguimiento", I: Repeat2, ayuda: "A los 4 días o más: cuántas visitas lleva y la invitación a publicar directo." },
];
const hoyRD = () => new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);
const diaRD = (f: string | null) => (f ? new Date(new Date(f).getTime() - 4 * 3600e3).toISOString().slice(0, 10) : "");
const hace = (f: string | null) => {
  if (!f) return "";
  const d = Math.floor((Date.now() - new Date(f).getTime()) / 864e5);
  return d <= 0 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`;
};
const toca = (a: Aviso) => {
  const l = logros(a);
  return a.estado !== "pendiente" && a.estado !== "descartado" && !l.cuenta && !l.publico && !a.seguimiento && !!a.avisado && Date.now() - new Date(a.avisado).getTime() > 4 * 864e5;
};

export function AvisosReclutadores() {
  const [lista, setLista] = useState<Aviso[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>("pendientes");
  const [rapido, setRapido] = useState(false);
  const [guia, setGuia] = useState(() => { try { return !localStorage.getItem("avisos-guia-vista"); } catch { return true; } });

  const cargar = useCallback(async () => {
    setCargando(true);
    const { data, error } = await rpc("avisos_lista", { p_dias: 21 });
    setCargando(false);
    if (error) { toast.error("No se pudieron cargar los avisos: " + error.message); return; }
    setLista((data as Aviso[]) ?? []);
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  const actualizar = (id: string, cambio: Partial<Aviso>) => setLista((l) => l?.map((a) => (a.id === id ? { ...a, ...cambio } : a)) ?? l);

  const marcar = async (a: Aviso, args: { estado?: Aviso["estado"]; canal?: string; siguio?: boolean; notas?: string; post?: string; seguimiento?: boolean }) => {
    const { error } = await rpc("aviso_marcar", {
      p_id: a.id, p_estado: args.estado ?? null, p_canal: args.canal ?? null, p_siguio: args.siguio ?? null,
      p_notas: args.notas ?? null, p_post: args.post ?? null, p_seguimiento: !!args.seguimiento,
    });
    if (error) { toast.error("No se guardó: " + error.message); return false; }
    actualizar(a.id, {
      ...(args.estado ? { estado: args.estado } : {}),
      ...(args.estado && args.estado !== "descartado" && !a.avisado ? { avisado: new Date().toISOString() } : {}),
      ...(args.canal && !a.canales.includes(args.canal) ? { canales: [...a.canales, args.canal] } : {}),
      ...(args.siguio != null ? { siguio: args.siguio } : {}),
      ...(args.notas != null ? { notas: args.notas || null } : {}),
      ...(args.post != null ? { post: args.post || null } : {}),
      ...(args.seguimiento ? { seguimiento: new Date().toISOString() } : {}),
    });
    return true;
  };

  const c = useMemo(() => {
    const l = lista ?? [];
    const hoy = hoyRD();
    const avisados = l.filter((a) => a.avisado);
    const lg = avisados.map(logros);
    return {
      pendientes: l.filter((a) => a.estado === "pendiente").length,
      hoy: l.filter((a) => diaRD(a.avisado) === hoy).length + l.filter((a) => diaRD(a.seguimiento) === hoy).length,
      seguimiento: l.filter(toca).length,
      avisados: avisados.length,
      vio: lg.filter((x) => x.vio).length,
      toco: lg.filter((x) => x.toco || x.siguio).length,
      cuenta: lg.filter((x) => x.cuenta).length,
      publico: lg.filter((x) => x.publico).length,
      reclamo: lg.filter((x) => x.reclamo).length,
      logros: l.filter((a) => { const x = logros(a); return x.cuenta || x.publico || x.siguio || x.toco; }).length,
      descartados: l.filter((a) => a.estado === "descartado").length,
    };
  }, [lista]);

  const visibles = useMemo(() => {
    const l = lista ?? [];
    switch (filtro) {
      case "pendientes": return l.filter((a) => a.estado === "pendiente");
      case "avisados": return l.filter((a) => a.estado === "comentado" || a.estado === "mensaje");
      case "seguimiento": return l.filter(toca);
      case "logros": return l.filter((a) => { const x = logros(a); return x.cuenta || x.publico || x.siguio || x.toco; });
      case "descartados": return l.filter((a) => a.estado === "descartado");
      default: return l;
    }
  }, [lista, filtro]);

  if (!lista) return <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-primary" /></div>;

  const pct = Math.min(100, Math.round((c.hoy / META_DIARIA) * 100));
  const cola = (lista ?? []).filter((a) => a.estado === "pendiente" || toca(a));

  return (
    <div className="space-y-5">
      {/* Cabina */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a2f5c] via-[#0f3f7a] to-[#1d6ff2] p-5 text-white sm:p-7">
        <div aria-hidden="true" className="absolute -right-10 -top-16 size-56 rounded-full bg-[#ffd84d]/20 blur-3xl" />
        <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"><Sparkles className="size-3.5 text-[#ffd84d]" /> Se llenan solos cada 20 minutos</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
              {c.pendientes > 0 ? <>Hoy tienes <span className="text-[#ffd84d]">{c.pendientes}</span> {c.pendientes === 1 ? "reclutador" : "reclutadores"} por avisar</> : "¡Al día! No hay avisos pendientes"}
              {c.seguimiento > 0 && <span className="block text-base font-semibold text-white/80">y {c.seguimiento} {c.seguimiento === 1 ? "seguimiento listo" : "seguimientos listos"} para enviar</span>}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-white/80">Un toque copia el texto y abre LinkedIn en el lugar justo. Pegas, envías y marcas «Listo». Cada aviso lleva su enlace propio, así sabemos quién vio, siguió, publicó o reclamó.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => setRapido(true)} disabled={!cola.length} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c] shadow-lg transition hover:scale-[1.02] disabled:opacity-50">
                <Zap className="size-5" /> Modo rápido {cola.length > 0 && `· ${cola.length}`}
              </button>
              <button type="button" onClick={() => void cargar()} className="inline-flex h-12 items-center gap-2 rounded-full border border-white/30 px-5 text-sm font-bold hover:bg-white/10">
                {cargando ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Actualizar
              </button>
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur lg:w-64">
            <p className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-white/75"><span>Meta de hoy</span><Flame className="size-4 text-[#ffd84d]" /></p>
            <p className="mt-1 font-display text-4xl font-extrabold tabular-nums">{c.hoy}<span className="text-lg text-white/60"> / {META_DIARIA}</span></p>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#ffd84d] transition-all" style={{ width: `${pct}%` }} /></div>
            <p className="mt-2 text-xs text-white/75">{c.hoy >= 20 ? "Para por hoy: LinkedIn limita a quien comenta mucho seguido." : c.hoy >= META_DIARIA ? "¡Meta cumplida! 🎉" : "15 al día es un ritmo seguro para LinkedIn."}</p>
          </div>
        </div>
      </section>

      {/* Embudo */}
      <Tarjeta titulo="Lo que van logrando tus avisos" ayuda="Últimas 3 semanas. «Siguieron» cuenta los que tocaron seguir desde su página y los que marcaste a mano.">
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { I: Send, n: c.avisados, t: "Avisados" },
            { I: Eye, n: c.vio, t: "Vieron su enlace" },
            { I: Heart, n: c.toco, t: "Siguieron o tocaron publicar/reclamar" },
            { I: Users, n: c.cuenta, t: "Crearon cuenta" },
            { I: Target, n: c.publico, t: "Publicaron directo" },
            { I: BadgeCheck, n: c.reclamo, t: "Reclamaron su empresa" },
          ].map(({ I, n, t }, i) => (
            <div key={t} className={cn("rounded-2xl border border-border p-3", i >= 3 && n > 0 && "border-success/40 bg-success/5")}>
              <I className="size-4 text-primary" />
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">{n}</p>
              <p className="text-xs leading-tight text-muted-foreground">{t}</p>
              {i > 0 && c.avisados > 0 && <p className="mt-1 text-[11px] font-bold text-primary">{Math.round((n / c.avisados) * 100)}%</p>}
            </div>
          ))}
        </div>
      </Tarjeta>

      {/* Guía corta */}
      <section className="rounded-2xl border border-[#ffd84d] bg-[#fff8e1] p-4 text-sm">
        <button type="button" onClick={() => { setGuia((g) => !g); try { localStorage.setItem("avisos-guia-vista", "1"); } catch { /* */ } }} className="flex w-full items-center justify-between gap-2 text-left font-extrabold text-[#7a5600]">
          <span>Cómo avisar sin romper las reglas de LinkedIn (30 segundos)</span><ChevronDown className={cn("size-4 transition", guia && "rotate-180")} />
        </button>
        {guia && (
          <ol className="mt-3 grid gap-2 text-[#5c4100] sm:grid-cols-2">
            <li><b>1. Comenta como la página.</b> En la caja de comentarios toca tu foto y elige «Enlace Laboral RD». Así sale la marca y no tú.</li>
            <li><b>2. Un toque y pegas.</b> El botón azul copia el texto y abre LinkedIn. En el comentario: mantener presionado (o Ctrl V) → Publicar.</li>
            <li><b>3. Marca «Listo».</b> Así no repites y el sistema empieza a medir si vio, siguió, publicó o reclamó.</li>
            <li><b>4. Máximo ~15 al día y con texto variado.</b> Cada aviso trae otra versión; usa «Otra versión» si quieres. Nada de robots: LinkedIn los castiga.</li>
          </ol>
        )}
      </section>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        {([
          ["pendientes", `Por avisar · ${c.pendientes}`], ["seguimiento", `Seguimiento · ${c.seguimiento}`], ["avisados", "Avisados"],
          ["logros", `Logros · ${c.logros}`], ["descartados", `Descartados · ${c.descartados}`], ["todos", "Todos"],
        ] as [Filtro, string][]).map(([k, t]) => (
          <button key={k} type="button" onClick={() => setFiltro(k)} className={cn("rounded-full border px-4 py-2 text-sm font-bold", filtro === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:bg-secondary")}>{t}</button>
        ))}
      </div>

      {visibles.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">Nada por aquí. Los avisos aparecen solos cuando se cargan vacantes de publicaciones de LinkedIn.</p>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {visibles.map((a) => <TarjetaAviso key={a.id} a={a} marcar={marcar} />)}
        </div>
      )}

      {rapido && <ModoRapido cola={cola} marcar={marcar} onCerrar={() => setRapido(false)} hechosHoy={c.hoy} />}
    </div>
  );
}

type Marcar = (a: Aviso, args: { estado?: Aviso["estado"]; canal?: string; siguio?: boolean; notas?: string; post?: string; seguimiento?: boolean }) => Promise<boolean>;

function canalInicial(a: Aviso): CanalAviso {
  return toca(a) ? "seguimiento" : "comentario";
}

/** El corazón: elegir canal, ver el texto, un toque para copiar y abrir LinkedIn, y «Listo». */
function Enviador({ a, marcar, onHecho, grande }: { a: Aviso; marcar: Marcar; onHecho?: () => void; grande?: boolean }) {
  const [canal, setCanal] = useState<CanalAviso>(() => canalInicial(a));
  const [ver, setVer] = useState(() => versionInicial(a));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const opciones = useMemo(() => textos(a, canal), [a.codigo, a.post, canal]);
  const [texto, setTexto] = useState(() => opciones[ver % opciones.length]!);
  const [abierto, setAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  useEffect(() => { setTexto(opciones[ver % opciones.length]!); setAbierto(false); }, [opciones, ver]);

  const copiarYAbrir = async () => {
    try { await navigator.clipboard.writeText(texto); toast.success("Texto copiado. Pégalo en LinkedIn 👇"); }
    catch { toast.message("Copia el texto a mano (tu navegador no dejó copiarlo)"); }
    window.open(destino(a, canal), "_blank", "noopener");
    setAbierto(true);
  };
  const listo = async () => {
    setGuardando(true);
    const ok = canal === "seguimiento"
      ? await marcar(a, { canal, seguimiento: true })
      : await marcar(a, { estado: canal === "comentario" ? (a.estado === "mensaje" ? "mensaje" : "comentado") : "mensaje", canal });
    setGuardando(false);
    if (ok) { toast.success(`¡Listo! ${nombreDe(a)} quedó avisado`); onHecho?.(); }
  };
  const info = CANALES.find((x) => x.k === canal)!;

  return (
    <div>
      <div className="flex flex-wrap gap-1.5" role="tablist">
        {CANALES.map(({ k, t, I }) => (
          <button key={k} type="button" role="tab" aria-selected={canal === k} onClick={() => setCanal(k)}
            className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold", canal === k ? "border-[#1d6ff2] bg-[#1d6ff2] text-white" : "border-border bg-background hover:bg-secondary", a.canales.includes(k) && canal !== k && "border-success/50 text-success")}>
            <I className="size-3.5" />{t}{a.canales.includes(k) && <Check className="size-3" />}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{info.ayuda}</p>
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={grande ? 6 : 4}
        className="mt-2 w-full resize-y rounded-xl border border-input bg-background p-3 text-sm leading-relaxed outline-none focus:border-primary" />
      <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
        <button type="button" onClick={() => setVer((v) => v + 1)} className="inline-flex items-center gap-1 font-bold text-primary hover:underline"><RefreshCw className="size-3" /> Otra versión</button>
        <span className={cn(canal === "conexion" && texto.length > 200 && "font-bold text-destructive")}>{texto.length}{canal === "conexion" && " / 200"} caracteres</span>
      </div>
      <div className={cn("mt-3 grid gap-2", abierto ? "sm:grid-cols-[1fr_auto]" : "")}>
        <button type="button" onClick={() => void copiarYAbrir()} className={cn("inline-flex items-center justify-center gap-2 rounded-full bg-[#1d6ff2] px-5 font-extrabold text-white shadow-sm transition hover:bg-[#1557c4]", grande ? "h-14 text-base" : "h-12")}>
          <Copy className="size-4" /> {abierto ? "Copiar y abrir otra vez" : "Copiar y abrir LinkedIn"} <ExternalLink className="size-4 opacity-80" />
        </button>
        {abierto && (
          <button type="button" onClick={() => void listo()} disabled={guardando} className={cn("inline-flex animate-in fade-in zoom-in-95 items-center justify-center gap-2 rounded-full bg-success px-6 font-extrabold text-white shadow-sm", grande ? "h-14 text-base" : "h-12")}>
            {guardando ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-5" />} Listo, ya lo envié
          </button>
        )}
      </div>
    </div>
  );
}

function Chips({ a }: { a: Aviso }) {
  const l = logros(a);
  const items = [
    a.avisado && { t: `Avisado ${hace(a.avisado)}`, c: "bg-[#1d6ff2]/10 text-[#1557c4]", I: Send },
    l.vio && { t: `Vio su enlace${(a.ev.vista ?? 0) + (a.ev.vacante ?? 0) > 1 ? ` · ${(a.ev.vista ?? 0) + (a.ev.vacante ?? 0)}` : ""}`, c: "bg-[#fff4d6] text-[#7a5600]", I: Eye },
    l.siguio && { t: "Siguió la página", c: "bg-success/10 text-success", I: Heart },
    (a.ev.publicar ?? 0) > 0 && !l.publico && { t: "Tocó «Publicar»", c: "bg-success/10 text-success", I: MousePointerClick },
    (a.ev.reclamar ?? 0) > 0 && !l.reclamo && { t: "Tocó «Reclamar»", c: "bg-success/10 text-success", I: MousePointerClick },
    l.cuenta && { t: "Creó cuenta", c: "bg-success text-white", I: Users },
    l.publico && { t: "Publicó directo", c: "bg-success text-white", I: Target },
    l.reclamo && { t: "Perfil reclamado", c: "bg-success text-white", I: BadgeCheck },
    a.cuenta && !a.cuenta.nueva && { t: a.cuenta.ver ? "Ya era empresa verificada" : "Ya tenía cuenta", c: "bg-muted text-muted-foreground", I: Building2 },
    (a.ev.retirar ?? 0) > 0 && { t: "Pidió retirar", c: "bg-destructive/10 text-destructive", I: Trash2 },
  ].filter(Boolean) as { t: string; c: string; I: typeof Send }[];
  if (!items.length) return null;
  return <div className="mt-2 flex flex-wrap gap-1.5">{items.map(({ t, c, I }) => <span key={t} className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold", c)}><I className="size-3" />{t}</span>)}</div>;
}

function Cabecera({ a }: { a: Aviso }) {
  const empresaPersona = esEmpresa(a);
  const iniciales = a.autor.replace(/^(lic|licda|ing|dra?)\.?\s+/i, "").split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  return (
    <div className="flex items-start gap-3">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-full font-extrabold text-white", empresaPersona ? "rounded-xl bg-[#0a2f5c]" : "bg-gradient-to-br from-[#1d6ff2] to-[#0a2f5c]")}>{iniciales || "?"}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-extrabold leading-tight">{a.autor}</p>
        <p className="truncate text-xs text-muted-foreground">{a.empresa && !/confidencial/i.test(a.empresa) ? a.empresa : "Empresa confidencial"} · publicada {hace(a.creado)}</p>
      </div>
      {a.url && <a href={a.url} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full border border-border p-2 text-muted-foreground hover:text-primary" aria-label={`Perfil de ${a.autor} en LinkedIn`}><ExternalLink className="size-4" /></a>}
    </div>
  );
}

function Vacantes({ a }: { a: Aviso }) {
  return (
    <ul className="mt-3 space-y-1">
      {a.vacantes.map((v) => (
        <li key={v.id} className="flex items-center justify-between gap-2 rounded-xl bg-secondary/60 px-3 py-2 text-sm">
          <a href={`/vacantes/${v.id}`} target="_blank" rel="noopener noreferrer" className={cn("min-w-0 truncate font-semibold hover:underline", v.e !== "publicada" && "text-muted-foreground line-through")}>{v.t}</a>
          <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-muted-foreground">
            <span className="inline-flex items-center gap-0.5"><Eye className="size-3" />{v.vi}</span>
            <span className="inline-flex items-center gap-0.5"><Send className="size-3" />{v.ap}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function TarjetaAviso({ a, marcar }: { a: Aviso; marcar: Marcar }) {
  const [mas, setMas] = useState(false);
  const [post, setPost] = useState(a.post ?? "");
  const [notas, setNotas] = useState(a.notas ?? "");
  const hecho = a.estado !== "pendiente";
  return (
    <article className={cn("rounded-2xl border bg-surface p-4 sm:p-5", a.estado === "pendiente" ? "border-[#1d6ff2]/30" : "border-border", a.estado === "descartado" && "opacity-60")}>
      <Cabecera a={a} />
      <Vacantes a={a} />
      <Chips a={a} />
      {a.estado !== "descartado" && (!hecho || toca(a) || mas) ? (
        <div className="mt-4 border-t border-border pt-4"><Enviador a={a} marcar={marcar} /></div>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs">
        {hecho && !toca(a) && a.estado !== "descartado" && <button type="button" onClick={() => setMas((m) => !m)} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 font-bold hover:bg-secondary"><MessageCircle className="size-3.5" />{mas ? "Ocultar textos" : "Enviar otro mensaje"}</button>}
        <button type="button" onClick={() => void marcar(a, { siguio: !a.siguio })} className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-bold", a.siguio ? "border-success bg-success/10 text-success" : "border-border hover:bg-secondary")}><Heart className="size-3.5" />{a.siguio ? "Sigue la página" : "¿Ya sigue la página?"}</button>
        <a href={enlacePagina(a)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 font-bold hover:bg-secondary"><Link2 className="size-3.5" />Su página</a>
        <button type="button" onClick={() => setMas((m) => !m)} className="inline-flex items-center gap-1 rounded-full px-2 py-1.5 font-bold text-muted-foreground hover:text-foreground"><ChevronDown className={cn("size-3.5 transition", mas && "rotate-180")} />Más</button>
        {a.estado === "descartado"
          ? <button type="button" onClick={() => void marcar(a, { estado: "pendiente" })} className="ml-auto font-bold text-primary hover:underline">Volver a pendientes</button>
          : <button type="button" onClick={() => void marcar(a, { estado: "descartado" })} className="ml-auto inline-flex items-center gap-1 font-bold text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" />Descartar</button>}
      </div>
      {mas && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="text-xs font-semibold text-muted-foreground">Enlace exacto de la publicación (opcional)
            <input value={post} onChange={(e) => setPost(e.target.value)} onBlur={() => post !== (a.post ?? "") && void marcar(a, { post })} placeholder="https://www.linkedin.com/posts/…" className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-normal text-foreground outline-none focus:border-primary" />
          </label>
          <label className="text-xs font-semibold text-muted-foreground">Nota para ti
            <input value={notas} onChange={(e) => setNotas(e.target.value)} onBlur={() => notas !== (a.notas ?? "") && void marcar(a, { notas })} placeholder="Ej.: respondió, quiere publicar el lunes" className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-normal text-foreground outline-none focus:border-primary" />
          </label>
        </div>
      )}
    </article>
  );
}

/** Uno a la vez, en grande: copiar → pegar → listo → el siguiente. */
function ModoRapido({ cola, marcar, onCerrar, hechosHoy }: { cola: Aviso[]; marcar: Marcar; onCerrar: () => void; hechosHoy: number }) {
  const [ids] = useState(() => cola.map((a) => a.id));
  const [i, setI] = useState(0);
  const [hechos, setHechos] = useState(0);
  const a = cola.find((x) => x.id === ids[i]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [onCerrar]);
  const siguiente = () => setI((n) => n + 1);
  const total = hechosHoy + hechos;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Modo rápido de avisos">
      <div className="max-h-[95vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-background p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 text-sm font-extrabold"><Zap className="size-4 text-[#e6a800]" /> Modo rápido · {Math.min(i + 1, ids.length)} de {ids.length}</p>
          <button type="button" onClick={onCerrar} className="rounded-full border border-border px-3 py-1 text-sm font-bold hover:bg-secondary">Cerrar</button>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-[#1d6ff2] transition-all" style={{ width: `${(Math.min(i, ids.length) / Math.max(ids.length, 1)) * 100}%` }} /></div>
        {total >= 20 && <p className="mt-3 rounded-xl bg-[#fff4d6] p-3 text-sm font-semibold text-[#7a5600]">Ya van {total} hoy. Mejor sigue mañana: LinkedIn limita a quien comenta mucho seguido.</p>}
        {a ? (
          <div className="mt-4">
            <Cabecera a={a} />
            <Vacantes a={a} />
            <div className="mt-4"><Enviador key={a.id} a={a} marcar={marcar} grande onHecho={() => { setHechos((h) => h + 1); siguiente(); }} /></div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <button type="button" onClick={() => { void marcar(a, { estado: "descartado" }); siguiente(); }} className="font-bold text-muted-foreground hover:text-destructive">Descartar</button>
              <button type="button" onClick={siguiente} className="inline-flex items-center gap-1 font-bold text-primary hover:underline">Saltar <ArrowRight className="size-4" /></button>
            </div>
          </div>
        ) : (
          <div className="py-10 text-center">
            <p className="text-5xl">🎉</p>
            <p className="mt-3 font-display text-2xl font-extrabold">¡Terminaste! {hechos} {hechos === 1 ? "aviso enviado" : "avisos enviados"}</p>
            <p className="mt-1 text-sm text-muted-foreground">Cada reclutador avisado es una puerta abierta para que publique directo en Enlace.</p>
            <a href={LINKEDIN_PAGINA} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">Ver la página de Enlace en LinkedIn <ExternalLink className="size-4" /></a>
            <div className="mt-5"><button type="button" onClick={onCerrar} className="h-12 rounded-full bg-[#1d6ff2] px-8 font-extrabold text-white">Cerrar</button></div>
          </div>
        )}
      </div>
    </div>
  );
}
