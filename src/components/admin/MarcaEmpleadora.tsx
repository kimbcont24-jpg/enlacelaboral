import { useCallback, useEffect, useMemo, useState } from "react";
import { BadgeCheck, CheckCircle2, Circle, CircleDot, Copy, ExternalLink, Loader2, Megaphone, Rocket, Sparkles, Target } from "lucide-react";
import { toast } from "sonner";

import { Tarjeta, haceDesde } from "@/components/admin/comun";
import { PostMarca, urlEmpresa } from "@/components/admin/PostMarca";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { supabase } from "@/integrations/supabase/client";
import { META_MARCA, mensajeInvitar, mensajeMarca, nivelMarca, piezasMarca, puntajeMarca } from "@/lib/marca-empleadora";
import { marcaDe } from "@/lib/motivar-empresas";

type Emp = { id: string; nombre: string; verificada: boolean; perfil_slug: string | null; descripcion: string | null; sector: string | null; provincia: string | null; contacto_nombre: string | null; contacto_email: string | null; contacto_telefono: string | null; created_at: string; marca: unknown };
type Seg = { empresa_id: string; primera_at: string; actualizada_at: string; cambios: number; puntaje: number; completa_at: string | null; desde_antes: boolean; propia: boolean };

export const CLAVE_MARCA_VISTO = "admin-marca-visto";
const fecha = (f: string) => new Date(f).toLocaleDateString("es-DO", { day: "numeric", month: "short", year: "numeric" });
const copiar = async (t: string, que: string) => { try { await navigator.clipboard.writeText(t); toast.success(`${que} copiado.`); } catch { toast.error("No se pudo copiar."); } };

/**
 * Rastreo de marca empleadora: qué empresas cuentan por qué trabajar con ellas (logo, fotos, beneficios,
 * valores, cultura, día normal), cuánto completaron y desde cuándo. Meta: 10 con marca completa para lanzar el programa.
 */
export function MarcaEmpleadora({ onVisto }: { onVisto?: () => void }) {
  const [emps, setEmps] = useState<Emp[]>([]);
  const [seg, setSeg] = useState<Seg[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState<"todas" | "completa" | "camino" | "empezo">("todas");
  const [verSin, setVerSin] = useState(false);
  const [post, setPost] = useState<string | null>(null);
  const [visto] = useState<string | null>(() => { try { return localStorage.getItem(CLAVE_MARCA_VISTO); } catch { return null; } });

  const cargar = useCallback(async () => {
    const [{ data: e }, { data: s, error }] = await Promise.all([
      supabase.from("empresas").select("id,nombre,verificada,perfil_slug,descripcion,sector,provincia,contacto_nombre,contacto_email,contacto_telefono,created_at,marca").order("created_at", { ascending: false }).limit(1000),
      supabase.rpc("marca_empleadora_admin" as never),
    ]);
    if (error) toast.error("No se pudo leer el rastreo de marca empleadora.");
    setEmps((e ?? []) as unknown as Emp[]);
    setSeg((s ?? []) as unknown as Seg[]);
    setCargando(false);
    try { localStorage.setItem(CLAVE_MARCA_VISTO, new Date().toISOString()); } catch { /* nada */ }
    onVisto?.();
  }, [onVisto]);
  useEffect(() => { void cargar(); }, [cargar]);

  const filas = useMemo(() => {
    const porId = new Map(emps.map((x) => [x.id, x]));
    return seg.map((s) => {
      const e = porId.get(s.empresa_id);
      if (!e) return null;
      const piezas = piezasMarca(e.marca, e.descripcion);
      const puntaje = puntajeMarca(piezas);
      return { s, e, piezas, puntaje, nivel: nivelMarca(puntaje), nuevo: !!visto && s.actualizada_at > visto && !s.propia };
    }).filter((x): x is NonNullable<typeof x> => !!x && x.puntaje > 0)
      .sort((a, b) => Number(a.s.propia) - Number(b.s.propia) || b.puntaje - a.puntaje || b.s.actualizada_at.localeCompare(a.s.actualizada_at));
  }, [emps, seg, visto]);

  const cuentan = filas.filter((f) => !f.s.propia);
  const completas = cuentan.filter((f) => f.nivel.id === "completa");
  const camino = cuentan.filter((f) => f.nivel.id === "camino");
  const empezo = cuentan.filter((f) => f.nivel.id === "empezo");
  const conMarca = new Set(filas.map((f) => f.e.id));
  const sinMarca = emps.filter((e) => !conMarca.has(e.id) && !seg.find((s) => s.empresa_id === e.id)?.propia && !/^enlace rd$/i.test(e.nombre));
  const pct = Math.min(100, Math.round((completas.length / META_MARCA) * 100));
  const lista = filtro === "todas" ? filas : filas.filter((f) => f.nivel.id === filtro);

  if (cargando) return <div className="flex justify-center py-10"><Loader2 className="size-5 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-5">
      {/* Meta */}
      <section className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-[#0a2f5c] to-[#1557c4] p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-[#ffd257]"><Target className="size-4" /> Meta para lanzar el programa de marca empleadora</p>
            <p className="mt-2 font-display text-4xl font-bold tabular-nums">{completas.length} <span className="text-2xl text-white/70">de {META_MARCA}</span></p>
            <p className="mt-1 text-sm text-white/85">empresas con marca completa ({`70+ puntos`}: logo, fotos, beneficios, valores y cómo es trabajar ahí).</p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-sm">
            <Mini n={completas.length} t="Completas" />
            <Mini n={camino.length} t="En camino" />
            <Mini n={empezo.length} t="Empezaron" />
          </div>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={completas.length} aria-valuemin={0} aria-valuemax={META_MARCA} aria-label="Avance hacia la meta">
          <div className="h-full rounded-full bg-[#ffd257] transition-all duration-700" style={{ width: `${Math.max(pct, 3)}%` }} />
        </div>
        <p className="mt-3 text-sm text-white/90">
          {completas.length >= META_MARCA
            ? <span className="inline-flex items-center gap-1.5 font-bold text-[#ffd257]"><Rocket className="size-4" /> ¡Meta lograda! Ya hay suficientes empresas para lanzar el programa.</span>
            : <>Faltan <b>{META_MARCA - completas.length}</b>. {camino.length > 0 ? <>Las {camino.length} «en camino» son las más cerca: un empujoncito y suman.</> : "Invita a las empresas con cuenta a completar su página."}</>}
        </p>
      </section>

      <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted-foreground">
        Se llena solo: cada vez que una empresa guarda su marca en «Mi empresa», queda la fecha, el puntaje y cuándo llegó a marca completa. Las empresas no ven ni pueden cambiar este registro. Tus proyectos propios salen al final y no cuentan para la meta. Con «Post para WhatsApp» armas imágenes y texto para el canal y el estado (de las empresas «completas» y «en camino»). Nada se publica ni se envía solo.
      </p>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar">
        {([["todas", `Todas (${filas.length})`], ["completa", `Completas (${completas.length})`], ["camino", `En camino (${camino.length})`], ["empezo", `Empezaron (${empezo.length})`]] as const).map(([id, t]) => (
          <button key={id} type="button" onClick={() => setFiltro(id)} aria-pressed={filtro === id} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${filtro === id ? "bg-[#0a2f5c] text-white" : "border border-border hover:bg-secondary"}`}>{t}</button>
        ))}
      </div>

      {lista.length === 0 && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Ninguna empresa en este grupo todavía.</p>}

      {lista.map(({ s, e, piezas, puntaje, nivel, nuevo }, i) => {
        const m = marcaDe(e.marca);
        const url = urlEmpresa(e);
        return (
          <Tarjeta key={e.id} className={nuevo ? "border-2 border-[#f5a700]" : s.propia ? "opacity-80" : ""}>
            <div className="flex flex-wrap items-start gap-4">
              {m.logo ? <img src={m.logo} alt="" className="size-14 shrink-0 rounded-xl border border-border bg-white object-contain p-0.5" /> : <EmpresaAvatar nombre={e.nombre} className="size-14 text-xl" />}
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-1.5 font-extrabold">
                  {!s.propia && filtro === "todas" && <span className="text-muted-foreground">#{i + 1}</span>}
                  {e.nombre}
                  {e.verificada && <BadgeCheck className="size-4 text-success" aria-label="Verificada" />}
                  <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ color: nivel.color, background: nivel.fondo }}>{nivel.t}</span>
                  {s.propia && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold">Proyecto propio · no cuenta</span>}
                  {nuevo && <span className="inline-flex items-center gap-1 rounded-full bg-[#fff4d6] px-2 py-0.5 text-[11px] font-bold text-[#7a5600]"><Sparkles className="size-3" /> Mejoró desde tu última visita</span>}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {[e.sector, e.provincia].filter(Boolean).join(" · ") || "Sector sin indicar"} · {s.desde_antes ? "La llenó antes del 29 nov 2026" : `Empezó el ${fecha(s.primera_at)}`} · última mejora {haceDesde(s.actualizada_at)}{s.cambios > 1 ? ` · ${s.cambios} cambios` : ""}{s.completa_at ? ` · completa desde ${fecha(s.completa_at)}` : ""}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-2 w-40 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${puntaje}%`, background: nivel.color }} /></div>
                  <span className="text-sm font-extrabold tabular-nums">{puntaje}/100</span>
                </div>
                <ul className="mt-2.5 flex flex-wrap gap-1.5">
                  {piezas.map((p) => (
                    <li key={p.id} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${p.ok ? "bg-success/10 text-success" : p.parcial ? "bg-[#fff4d6] text-[#7a5600]" : "border border-dashed border-border text-muted-foreground"}`}>
                      {p.ok ? <CheckCircle2 className="size-3.5" /> : p.parcial ? <CircleDot className="size-3.5" /> : <Circle className="size-3.5" />}{p.t}
                    </li>
                  ))}
                </ul>
                {((m.fotos?.length ?? 0) > 0 || (m.beneficios?.length ?? 0) > 0 || m.cultura) && (
                  <details className="mt-3 rounded-xl bg-muted/50 p-3 text-sm">
                    <summary className="cursor-pointer font-bold">Ver lo que publicó</summary>
                    {(m.fotos?.length ?? 0) > 0 && <div className="mt-2 flex gap-2 overflow-x-auto">{m.fotos!.map((f) => <a key={f} href={f} target="_blank" rel="noopener noreferrer"><img src={f} alt="" loading="lazy" className="size-20 shrink-0 rounded-lg object-cover" /></a>)}</div>}
                    {(m.beneficios?.length ?? 0) > 0 && <p className="mt-2"><b>Beneficios:</b> {m.beneficios!.join(" · ")}</p>}
                    {(m.valores?.length ?? 0) > 0 && <p className="mt-1"><b>Valores:</b> {m.valores!.join(" · ")}</p>}
                    {m.cultura && <p className="mt-1"><b>Cómo es trabajar aquí:</b> {m.cultura}</p>}
                    {m.dia && <p className="mt-1"><b>Un día normal:</b> {m.dia}</p>}
                  </details>
                )}
                <p className="mt-2 text-xs text-muted-foreground">{[e.contacto_nombre, e.contacto_email, e.contacto_telefono].filter(Boolean).join(" · ") || "Sin datos de contacto"}</p>
              </div>
              <div className="flex shrink-0 flex-col gap-2">
                <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-bold hover:bg-secondary"><ExternalLink className="size-4" /> Ver su página</a>
                {(nivel.id !== "empezo" || s.propia) && <button type="button" onClick={() => setPost(post === e.id ? null : e.id)} aria-expanded={post === e.id} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#25d366] px-3 text-sm font-bold text-[#073b1f]"><Megaphone className="size-4" /> Post para WhatsApp</button>}
                {!s.propia && <button type="button" onClick={() => void copiar(mensajeMarca(e.nombre, piezas, url), nivel.id === "completa" ? "Mensaje de felicitación" : "Mensaje para completar")} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0a2f5c] px-3 text-sm font-bold text-white"><Copy className="size-4" /> {nivel.id === "completa" ? "Copiar felicitación" : "Copiar «te falta poco»"}</button>}
              </div>
            </div>
            {post === e.id && <PostMarca e={e} onCerrar={() => setPost(null)} />}
          </Tarjeta>
        );
      })}

      {/* Empresas con cuenta sin marca */}
      <Tarjeta titulo={`Empresas con cuenta sin marca todavía (${sinMarca.length})`} ayuda="Son las candidatas para invitar. Copia el mensaje y envíalo por WhatsApp o LinkedIn.">
        {sinMarca.length === 0 ? <p className="text-sm text-muted-foreground">Todas las empresas con cuenta ya empezaron.</p> : (
          <>
            <button type="button" onClick={() => setVerSin((v) => !v)} className="text-sm font-bold text-primary underline">{verSin ? "Ocultar lista" : "Ver lista"}</button>
            {verSin && (
              <ul className="mt-3 divide-y divide-border">
                {sinMarca.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <span className="min-w-0"><b>{e.nombre}</b>{e.verificada && <BadgeCheck className="ml-1 inline size-3.5 text-success" />}<span className="block text-xs text-muted-foreground">{[e.contacto_nombre, e.contacto_email, e.contacto_telefono].filter(Boolean).join(" · ") || "Sin contacto"} · registrada {haceDesde(e.created_at)}</span></span>
                    <button type="button" onClick={() => void copiar(mensajeInvitar(e.nombre), "Invitación")} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-bold hover:bg-secondary"><Copy className="size-3.5" /> Copiar invitación</button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Tarjeta>
    </div>
  );
}

function Mini({ n, t }: { n: number; t: string }) {
  return <div className="rounded-xl bg-white/10 px-3 py-2"><p className="font-display text-2xl font-bold tabular-nums">{n}</p><p className="text-[11px] font-semibold text-white/80">{t}</p></div>;
}
