/** Ficha lateral: todo sobre una vacante, una empresa o un candidato, sin salir de donde estás. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BadgeCheck, Copy, ExternalLink, Loader2, Mail, MessageCircle, Pause, Pencil, Play, RefreshCw, Star, X } from "lucide-react";
import { toast } from "sonner";

import { haceDesde } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";
import { mensajeCandidatos, pedirFicha, recordar, whatsapp, type FichaEmpresaDatos, type FichaPersonaDatos, type FichaVacanteDatos, type RefFicha } from "@/lib/panel-admin";
import { cn } from "@/lib/utils";

const n0 = (n: number) => n.toLocaleString("es-DO");
const btn = "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 text-sm font-semibold hover:border-primary hover:text-primary disabled:opacity-50";
const ETAPA: Record<string, string> = { nuevo: "Sin revisar", revision: "Revisando", entrevista: "Entrevista", contratado: "Contratado", descartado: "Descartado" };
const ESTADO: Record<string, [string, string]> = { publicada: ["Publicada", "bg-success/10 text-success"], pausada: ["Pausada", "bg-muted text-muted-foreground"], cerrada: ["Cerrada", "bg-muted text-muted-foreground"], revision: ["Por aprobar", "bg-[#fff4d6] text-[#7a5600]"], rechazada: ["Rechazada", "bg-destructive/10 text-destructive"] };
const copiar = async (t: string) => { try { await navigator.clipboard.writeText(t); toast.success("Copiado."); } catch { toast.error("No se pudo copiar."); } };

export function Estado({ e, creado }: { e: string; creado?: string }) {
  const vencida = e === "publicada" && creado && Date.now() - new Date(creado).getTime() > 30 * 864e5;
  const [t, c] = vencida ? ["Vencida", "bg-muted text-muted-foreground"] : ESTADO[e] ?? [e, "bg-muted"];
  return <span className={cn("inline-block shrink-0 rounded-full px-2 py-0.5 text-xs font-bold", c)}>{t}</span>;
}
function Cifras({ d }: { d: [string, number | string, string?][] }) {
  return <dl className="grid grid-cols-3 gap-4 border-y border-border py-4">{d.map(([t, v, x]) => <div key={t}><dd className="text-2xl font-extrabold tabular-nums">{typeof v === "number" ? n0(v) : v}</dd><dt className="text-xs text-muted-foreground">{t}{x && <span className="block font-semibold text-foreground">{x}</span>}</dt></div>)}</dl>;
}
function Grupo({ t, children }: { t: string; children: ReactNode }) { return <section><h3 className="mb-1 text-sm font-extrabold">{t}</h3>{children}</section>; }
const fila = "flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left text-sm hover:bg-muted";

function DeVacante({ v, ver, onEditar, recargar }: { v: FichaVacanteDatos; ver: (f: RefFicha) => void; onEditar: (id: string) => void; recargar: () => Promise<void> }) {
  const [ocupado, setOcupado] = useState(false);
  const cambiar = async (c: Record<string, unknown>, ok: string, pide?: string) => {
    if (pide && !confirm(pide)) return;
    setOcupado(true);
    const { error } = await supabase.from("vacantes").update(c).eq("id", v.id);
    setOcupado(false);
    if (error) return void toast.error("No se pudo cambiar. Intenta otra vez.");
    toast.success(ok);
    await recargar();
  };
  const max = Math.max(1, ...v.serie), quedan = Math.ceil((new Date(v.creado).getTime() + 30 * 864e5 - Date.now()) / 864e5);
  const conversion = v.vistas ? Math.round((v.total_apps / v.vistas) * 1000) / 10 : 0;
  const ahora = () => new Date().toISOString();
  return (
    <>
      <div>
        <Estado e={v.estado} creado={v.creado} />
        <h2 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight">{v.titulo}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{v.empresa && v.slug && !/confidencial|no indicada/i.test(v.empresa) ? <button type="button" onClick={() => ver({ tipo: "empresa", ref: v.slug })} className="font-bold text-primary hover:underline">{v.empresa}</button> : v.empresa} {[v.provincia, v.area].filter(Boolean).map((x) => `· ${x}`).join(" ")}</p>
        <p className="mt-1 text-sm">{v.salario_min ? <strong className="text-success">RD${n0(v.salario_min)}{v.salario_max ? ` a RD$${n0(v.salario_max)}` : ""}</strong> : "Sin salario a la vista"} · publicada {haceDesde(v.creado)}{v.estado === "publicada" && quedan > 0 ? ` · le quedan ${quedan} días` : ""}</p>
        {v.fuente && <p className="mt-1 text-sm text-muted-foreground">Fuente: {v.fuente}</p>}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <button type="button" onClick={() => onEditar(v.id)} className={cn(btn, "border-primary bg-primary text-primary-foreground hover:text-primary-foreground")}><Pencil className="size-4" aria-hidden="true" />Editar</button>
        {v.estado === "publicada"
          ? <button type="button" disabled={ocupado} onClick={() => void cambiar({ estado: "pausada" }, "Pausada: ya no se ve en la página.")} className={btn}><Pause className="size-4" aria-hidden="true" />Pausar</button>
          : <button type="button" disabled={ocupado} onClick={() => void cambiar({ estado: "publicada" }, "Vacante publicada.", `¿Publicar «${v.titulo}»?`)} className={btn}><Play className="size-4" aria-hidden="true" />{v.estado === "revision" ? "Aprobar" : "Publicar"}</button>}
        <button type="button" disabled={ocupado} onClick={() => void cambiar({ created_at: ahora(), estado: "publicada" }, "Renovada por 30 días.", "¿Confirmaste que sigue abierta? Queda como nueva por 30 días.")} className={btn}><RefreshCw className="size-4" aria-hidden="true" />Renovar</button>
        <button type="button" disabled={ocupado} onClick={() => void cambiar({ destacada: !v.destacada, destacada_hasta: null }, v.destacada ? "Ya no está destacada." : "Destacada por 15 días.")} className={btn}><Star className={cn("size-4", v.destacada && "fill-current")} aria-hidden="true" />{v.destacada ? "Quitar destacado" : "Destacar"}</button>
        <button type="button" disabled={ocupado} onClick={() => void cambiar({ verificada_at: ahora() }, "Marcada como verificada hoy.")} className={btn}><BadgeCheck className="size-4" aria-hidden="true" />Sigue abierta</button>
        <a href={`/vacantes/${v.id}`} target="_blank" rel="noopener noreferrer" className={btn}><ExternalLink className="size-4" aria-hidden="true" />Ver en el sitio</a>
      </div>
      <Cifras d={[["vistas", v.vistas, v.vistas_7 ? `+${n0(v.vistas_7)} en 7 días` : undefined], ["aplicaciones", v.total_apps], ["de quienes la ven aplican", `${conversion.toLocaleString("es-DO")}%`]]} />
      <Grupo t="Vistas de los últimos 14 días"><div className="flex h-16 items-end gap-1" role="img" aria-label={`Vistas por día: ${v.serie.join(", ")}`}>{v.serie.map((n, i) => <span key={i} title={`${n} vistas`} className={cn("flex-1 rounded-t", n ? "bg-primary" : "bg-muted")} style={{ height: `${Math.max(4, (n / max) * 100)}%` }} />)}</div></Grupo>
      {v.reportes > 0 && <p className="rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive">Tiene {v.reportes} {v.reportes === 1 ? "reporte" : "reportes"} sin revisar.</p>}
      <Grupo t={v.total_apps ? "Quiénes aplicaron" : "Aplicaciones"}>{v.aplicaciones.length ? <ul>{v.aplicaciones.map((a, i) => <li key={i}><button type="button" onClick={() => ver({ tipo: "persona", ref: a.contacto })} className={fila}><span className="min-w-0"><strong className="block truncate">{a.nombre}</strong><span className="text-xs text-muted-foreground">{haceDesde(a.creado)}</span></span><span className="shrink-0 text-xs font-semibold">{ETAPA[a.etapa] ?? a.etapa}</span></button></li>)}</ul> : <p className="text-sm text-muted-foreground">{v.vistas >= 40 ? "La han visto bastante y nadie ha aplicado por Enlace. Revisa si el salario o la forma de aplicar están claros." : "Nadie ha aplicado por Enlace todavía. Quien aplica por correo no aparece aquí."}</p>}</Grupo>
    </>
  );
}

function DeEmpresa({ e, ver }: { e: FichaEmpresaDatos; ver: (f: RefFicha) => void }) {
  const c = e.cuenta, texto = c && e.sin_revisar ? mensajeCandidatos({ contacto: c.contacto, nombre: e.nombre, n: e.sin_revisar }) : "";
  const wa = whatsapp(c?.telefono, texto), correo = c?.correo ?? null;
  return (
    <>
      <div>
        <span className={cn("inline-block rounded-full px-2 py-0.5 text-xs font-bold", c?.verificada ? "bg-success/10 text-success" : c ? "bg-[#fff4d6] text-[#7a5600]" : "bg-muted text-muted-foreground")}>{c?.verificada ? "Cuenta verificada" : c ? "Cuenta sin verificar" : "Sin cuenta en Enlace"}</span>
        <h2 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight">{e.nombre}</h2>
        {c && <p className="mt-1 text-sm text-muted-foreground">{[c.contacto, c.correo, c.telefono].filter(Boolean).join(" · ")}<span className="block">Entró por última vez {haceDesde(c.ingreso)}</span></p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={cn(btn, "border-[#15803d] text-[#15803d]")}><MessageCircle className="size-4" aria-hidden="true" />WhatsApp</a>}
        {correo && <a href={`mailto:${correo}?subject=${encodeURIComponent("Enlace Laboral RD")}${texto ? `&body=${encodeURIComponent(texto)}` : ""}`} className={btn}><Mail className="size-4" aria-hidden="true" />Correo</a>}
        {texto && <button type="button" onClick={() => void copiar(texto)} className={btn}><Copy className="size-4" aria-hidden="true" />Copiar recordatorio</button>}
        <a href={`/empresa/${e.slug}`} target="_blank" rel="noopener noreferrer" className={btn}><ExternalLink className="size-4" aria-hidden="true" />Ver su página</a>
      </div>
      <Cifras d={[["vacantes activas", e.activas, `${n0(e.total)} en total`], ["vistas", e.vistas, e.vistas_30 ? `+${n0(e.vistas_30)} en 30 días` : undefined], ["aplicaciones", e.aplicaciones, e.sin_revisar ? `${n0(e.sin_revisar)} sin revisar` : undefined]]} />
      <p className="text-sm">{e.activas ? <>Muestra el salario en <strong>{e.con_salario} de {e.activas}</strong> vacantes activas. </> : "No tiene vacantes activas. "}{e.seguidores > 0 && <><strong>{n0(e.seguidores)}</strong> {e.seguidores === 1 ? "persona la sigue" : "personas la siguen"}.</>}</p>
      {e.correos.length > 0 && <Grupo t="Correos que salen en sus vacantes"><ul className="text-sm">{e.correos.slice(0, 5).map((x) => <li key={x}><button type="button" onClick={() => void copiar(x)} className="inline-flex items-center gap-1.5 break-all py-1 text-left hover:text-primary">{x}<Copy className="size-3.5 shrink-0" aria-label="Copiar" /></button></li>)}</ul></Grupo>}
      <Grupo t="Sus vacantes más recientes">{e.vacantes.length ? <ul>{e.vacantes.map((v) => <li key={v.id}><button type="button" onClick={() => ver({ tipo: "vacante", ref: v.id })} className={fila}><span className="min-w-0"><strong className="block truncate">{v.titulo}</strong><span className="text-xs text-muted-foreground">{n0(v.vistas)} vistas · {n0(v.aplicaciones)} aplicaciones · {haceDesde(v.creado)}</span></span><Estado e={v.estado} creado={v.creado} /></button></li>)}</ul> : <p className="text-sm text-muted-foreground">Todavía no tiene vacantes en Enlace.</p>}</Grupo>
    </>
  );
}

function DePersona({ p, ver }: { p: FichaPersonaDatos; ver: (f: RefFicha) => void }) {
  const esCorreo = p.contacto.includes("@"), wa = whatsapp(p.banco?.whatsapp ?? (esCorreo ? null : p.contacto));
  return (
    <>
      <div>
        {p.banco && <span className="inline-block rounded-full bg-success/10 px-2 py-0.5 text-xs font-bold text-success">En el Banco de Talento</span>}
        <h2 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight">{p.nombre}</h2>
        <p className="mt-1 break-all text-sm text-muted-foreground">{p.contacto}</p>
        {p.banco && <p className="mt-1 text-sm">{[p.banco.puesto, p.banco.area, p.banco.provincia, p.banco.nivel, p.banco.experiencia].filter(Boolean).join(" · ")}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={cn(btn, "border-[#15803d] text-[#15803d]")}><MessageCircle className="size-4" aria-hidden="true" />WhatsApp</a>}
        {esCorreo && <a href={`mailto:${p.contacto}`} className={btn}><Mail className="size-4" aria-hidden="true" />Correo</a>}
        <button type="button" onClick={() => void copiar(p.contacto)} className={btn}><Copy className="size-4" aria-hidden="true" />Copiar contacto</button>
      </div>
      <Grupo t={`Aplicaciones en Enlace (${p.aplicaciones.length})`}>{p.aplicaciones.length ? <ul>{p.aplicaciones.map((a, i) => <li key={i}><button type="button" onClick={() => ver({ tipo: "vacante", ref: a.vacante_id })} className={fila}><span className="min-w-0"><strong className="block truncate">{a.titulo}</strong><span className="text-xs text-muted-foreground">{[a.empresa, haceDesde(a.creado)].filter(Boolean).join(" · ")}</span></span><span className="shrink-0 text-xs font-semibold">{ETAPA[a.etapa] ?? a.etapa}</span></button></li>)}</ul> : <p className="text-sm text-muted-foreground">Aún no ha aplicado por Enlace.</p>}</Grupo>
    </>
  );
}

export function Ficha({ pila, onVer, onAtras, onCerrar, onEditar }: { pila: RefFicha[]; onVer: (f: RefFicha) => void; onAtras: () => void; onCerrar: () => void; onEditar: (id: string) => void }) {
  const f = pila[pila.length - 1];
  const qc = useQueryClient();
  const caja = useRef<HTMLDivElement>(null);
  const abierta = !!f;
  const q = useQuery({ queryKey: ["panel_ficha", f?.tipo, f?.ref], queryFn: () => pedirFicha<FichaVacanteDatos | FichaEmpresaDatos | FichaPersonaDatos>(f!), enabled: abierta, staleTime: 30_000 });
  const d = q.data;

  useEffect(() => {
    if (!abierta) return;
    const antes = document.activeElement as HTMLElement | null;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onCerrar(); return; }
      if (e.key !== "Tab" || !caja.current) return;
      const l = [...caja.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]")];
      const a = l[0], z = l[l.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === caja.current)) { e.preventDefault(); z?.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a?.focus(); }
    };
    document.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    caja.current?.focus();
    return () => { document.removeEventListener("keydown", tecla); document.body.style.overflow = ""; antes?.focus?.(); };
  }, [abierta, onCerrar]);
  useEffect(() => { caja.current?.scrollTo({ top: 0 }); }, [f]);
  useEffect(() => { if (f && d) recordar({ ...f, titulo: "titulo" in d ? d.titulo : d.nombre }); }, [f, d]);

  if (!f) return null;
  const recargar = async () => { await Promise.all([q.refetch(), qc.invalidateQueries({ queryKey: ["panel_jornada"] }), qc.invalidateQueries({ queryKey: ["panel_buscar"] }), qc.invalidateQueries({ queryKey: ["vacantes"] })]); };
  const nombre = { vacante: "Vacante", empresa: "Empresa", persona: "Candidato" }[f.tipo];
  return (
    <div className="adm-velo fixed inset-0 z-[90] flex justify-end bg-[#07213f]/40" onClick={onCerrar}>
      <div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Ficha de ${nombre.toLowerCase()}`} className="adm-ficha h-full w-full max-w-lg overflow-y-auto bg-surface pb-[env(safe-area-inset-bottom)] shadow-2xl outline-none" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b border-border bg-surface px-4">
          {pila.length > 1 && <button type="button" onClick={onAtras} className="grid size-10 place-items-center rounded-xl hover:bg-muted" aria-label="Volver a la ficha anterior"><ArrowLeft className="size-5" /></button>}
          <p className="text-sm font-bold">{nombre}</p>
          <button type="button" onClick={onCerrar} className="ml-auto grid size-10 place-items-center rounded-xl hover:bg-muted" aria-label="Cerrar ficha"><X className="size-5" /></button>
        </div>
        <div className="space-y-6 p-5 sm:p-6">
          {q.isLoading && <Loader2 className="mx-auto my-20 size-6 animate-spin text-primary" aria-label="Cargando" />}
          {q.isError && <p className="text-sm">No pude abrir esta ficha. <button type="button" className="font-bold underline" onClick={() => void q.refetch()}>Intentar de nuevo</button></p>}
          {!q.isLoading && !q.isError && !d && <p className="py-16 text-center text-sm text-muted-foreground">No encontré información de {nombre === "Candidato" ? "este candidato" : `esta ${nombre.toLowerCase()}`}. Puede que se haya borrado.</p>}
          {d && f.tipo === "vacante" && <DeVacante v={d as FichaVacanteDatos} ver={onVer} onEditar={onEditar} recargar={recargar} />}
          {d && f.tipo === "empresa" && <DeEmpresa e={d as FichaEmpresaDatos} ver={onVer} />}
          {d && f.tipo === "persona" && <DePersona p={d as FichaPersonaDatos} ver={onVer} />}
        </div>
      </div>
    </div>
  );
}
