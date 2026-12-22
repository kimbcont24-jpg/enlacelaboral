import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, Briefcase, Check, CheckCircle2, ChevronLeft, ChevronRight, GraduationCap, Image as Imagen, Inbox, Loader2, Lock, Mail, MapPin, MessageCircle, Monitor, Pencil, Phone, Send, Trash2, User, Wallet } from "lucide-react";
import { toast } from "sonner";

import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { haceDesde } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";
import { senalesRiesgo } from "@/lib/antiestafa";
import { desdeBorradorRow, fichaDe, provinciasDe, revisionDe, type BorradorRow } from "@/lib/borradores";
import { guardarFicha, nombreEnTexto, porVerificar, resumenFicha } from "@/lib/confidencial";
import type { Borrador } from "@/lib/extraer";
import { COMPROMISOS } from "@/lib/inclusion";
import { parrafos, presentar } from "@/lib/presentar";
import { avisarPublicada, filaDesde, miEmpresa } from "@/lib/publicar";
import { lineasFaltantes, textoOriginal } from "@/lib/textoEmpresa";
import { SELECT, rowToVacante, type VacanteRow } from "@/lib/vacantes";

/** Con quién hay que hablar para resolver el borrador. */
type Persona = { nombre: string; telefono: string };
type Item = { r: BorradorRow; b: Borrador; riesgos: string[]; faltan: string[]; duda: string; tipo: "lista" | "confirmar" | "completar"; persona: Persona | null; lugares: string[] };
type Grupo = { clave: string; tipo: Item["tipo"]; titulo: string; persona: Persona | null; items: Item[] };

const soloDigitos = (t: string) => t.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
const telBonito = (t: string) => t.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1-$2-$3");
const dinero = (v: string) => `RD$${Number(v).toLocaleString("es-DO")}`;
const sueldoDe = (b: Borrador) => (Number(b.salarioMin) > 0 ? `${dinero(b.salarioMin)}${Number(b.salarioMax) > Number(b.salarioMin) ? ` a ${dinero(b.salarioMax)}` : ""}` : "");

function analizar(r: BorradorRow): Item {
  const b = desdeBorradorRow(r);
  const ficha = fichaDe(r);
  const rev = revisionDe(r);
  const riesgos = senalesRiesgo(`${r.texto} ${b.descripcion}`, !!(b.aplicar.trim() || r.contacto_email || r.contacto_telefono));
  const faltan = [!b.titulo.trim() && "el puesto", !b.empresa.trim() && "la empresa", !b.aplicar.trim() && "cómo aplicar"].filter(Boolean) as string[];
  const esDuda = rev?.estado === "duda";
  const duda = esDuda ? rev.motivo || "Revísala tú antes de publicar." : "";
  const enNota = /\b(8[024]9)[-.\s]?(\d{3})[-.\s]?(\d{4})\b/.exec(duda);
  const telefono = enNota ? enNota.slice(1).join("") : soloDigitos(ficha?.telefono || r.contacto_telefono || "");
  const nombre = /\bcon\s+([A-ZÁÉÍÓÚÑ][\p{L}]+(?:\s+[A-ZÁÉÍÓÚÑ][\p{L}]+)?)\s*\(/u.exec(duda)?.[1] || ficha?.responsable || r.contacto_nombre?.trim() || "";
  // Las confidenciales nunca cuentan como listas: Kim revisa la ficha una por una.
  const tipo = esDuda || ficha ? "confirmar" : faltan.length || riesgos.length ? "completar" : "lista";
  return { r, b, riesgos, faltan, duda, tipo, persona: telefono.length === 10 || nombre ? { nombre, telefono: telefono.length === 10 ? telefono : "" } : null, lugares: [b.provincia, ...provinciasDe(r).filter((p) => p !== b.provincia)].filter(Boolean) };
}

/** Listas primero; luego las que esperan una confirmación, juntas por persona; al final las incompletas. */
function agrupar(items: Item[]): Grupo[] {
  const out: Grupo[] = [];
  const listas = items.filter((i) => i.tipo === "lista");
  if (listas.length) out.push({ clave: "listas", tipo: "lista", titulo: "Listas para publicar", persona: null, items: listas });
  for (const i of items.filter((x) => x.tipo === "confirmar")) {
    const clave = `c-${i.persona?.telefono || i.r.contacto_email?.toLowerCase() || i.persona?.nombre || "sin"}`;
    const g = out.find((x) => x.clave === clave);
    if (g) g.items.push(i);
    else out.push({ clave, tipo: "confirmar", titulo: i.persona?.nombre ? `Confirmar con ${i.persona.nombre}` : "Por confirmar", persona: i.persona, items: [i] });
  }
  const resto = items.filter((i) => i.tipo === "completar");
  if (resto.length) out.push({ clave: "completar", tipo: "completar", titulo: "Les falta algo", persona: null, items: resto });
  return out;
}

function enlaceWhatsApp(g: Grupo): string {
  const varias = g.items.length > 1;
  const texto = [
    `Hola${g.persona?.nombre ? `, ${g.persona.nombre.split(" ")[0]}` : ""}. Le escribimos de Enlace Laboral (enlacelaboralrd.com).`,
    `Recibimos ${varias ? "estas vacantes" : "esta vacante"} y queremos ${varias ? "publicarlas" : "publicarla"}:\n${g.items.map((i) => `• ${i.b.titulo || "Vacante"}`).join("\n")}`,
    `Antes de publicar, confirmamos los datos con quien envía. ¿Nos dice qué empresa contrata${g.items.some((i) => /horario|requisito/i.test(i.duda)) ? " y nos confirma el horario y los requisitos" : ""}? Si la vacante es confidencial, el nombre no sale en la página.`,
  ].join("\n\n");
  return `https://wa.me/1${g.persona!.telefono}?text=${encodeURIComponent(texto)}`;
}

/* ---------- Ventana de confirmación (en lugar del aviso gris del navegador) ---------- */
type Opcion = { valor: string; texto: string; principal?: boolean };
type Pregunta = { titulo: string; cuerpo?: ReactNode; opciones: Opcion[] };

function usePregunta() {
  const [p, setP] = useState<(Pregunta & { fin: (v: string | null) => void }) | null>(null);
  const preguntar = useCallback((q: Pregunta) => new Promise<string | null>((fin) => setP({ ...q, fin })), []);
  const cerrar = (v: string | null) => { p?.fin(v); setP(null); };
  const ventana = p && (
    <div className="fixed inset-0 z-[80] grid place-items-end bg-[#0a1f3d]/55 p-3 backdrop-blur-sm sm:place-items-center" onClick={() => cerrar(null)}>
      <div key={p.titulo} role="alertdialog" aria-modal="true" aria-label={p.titulo} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === "Escape") cerrar(null); }} className="entra max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-surface p-6 shadow-2xl">
        <h2 className="text-xl font-extrabold leading-tight">{p.titulo}</h2>
        {p.cuerpo && <div className="mt-3 text-[15px] leading-relaxed text-foreground/85">{p.cuerpo}</div>}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <button type="button" autoFocus onClick={() => cerrar(null)} className="h-11 rounded-xl px-4 text-sm font-bold text-muted-foreground hover:bg-muted">Todavía no</button>
          {p.opciones.map((o) => <button key={o.valor} type="button" onClick={() => cerrar(o.valor)} className={`h-11 rounded-xl px-5 text-sm font-bold ${o.principal ? "btn-aplicar" : "border border-border hover:border-primary"}`}>{o.texto}</button>)}
        </div>
      </div>
    </div>
  );
  return { preguntar, ventana };
}
const Lista = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5">{items.map((x) => <li key={x} className="[overflow-wrap:anywhere]">{x}</li>)}</ul>;

export function Borradores({ uid, onRevisar, onCambio }: { uid: string; onRevisar: (r: BorradorRow) => void; onCambio: () => void }) {
  const qc = useQueryClient();
  const [filas, setFilas] = useState<BorradorRow[] | null>(null);
  const [fallo, setFallo] = useState(false);
  const [conFlyer, setConFlyer] = useState<Set<string>>(new Set());
  const [selId, setSelId] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false); // celular: detalle a pantalla completa
  const [ocupado, setOcupado] = useState<string | null>(null);
  const { preguntar, ventana } = usePregunta();
  const detalleRef = useRef<HTMLDivElement>(null);

  const cargar = useCallback(async () => {
    const { data, error } = await supabase.from("borradores").select("*").eq("estado", "pendiente").order("created_at", { ascending: false }).limit(200);
    setFallo(!!error);
    if (error) { toast.error("No se pudieron cargar los borradores."); setFilas((x) => x ?? []); return; }
    const nuevas = (data as unknown as BorradorRow[] | null) ?? [];
    setFilas(nuevas);
    if (!nuevas.length) return;
    // Solo se pregunta cuáles tienen copia del flyer; la imagen se trae al abrirla.
    const { data: f } = await supabase.from("borradores_flyers" as never).select("borrador_id").in("borrador_id", nuevas.map((x) => x.id));
    setConFlyer(new Set(((f as unknown as { borrador_id: string }[] | null) ?? []).map((x) => x.borrador_id)));
  }, []);
  useEffect(() => void cargar(), [cargar]);

  const grupos = useMemo(() => agrupar((filas ?? []).map(analizar)), [filas]);
  const orden = useMemo(() => grupos.flatMap((g) => g.items), [grupos]);
  const pos = Math.max(0, orden.findIndex((i) => i.r.id === selId));
  const actual = orden[pos];
  const grupoActual = grupos.find((g) => actual && g.items.includes(actual));

  const elegir = useCallback((id: string) => {
    setSelId(id);
    const el = detalleRef.current;
    if (!el) return;
    el.scrollTop = 0;
    if (window.matchMedia("(min-width: 1024px)").matches && el.getBoundingClientRect().top < 80) el.scrollIntoView({ block: "start" });
  }, []);
  const mover = useCallback((d: number) => { const s = orden[pos + d]; if (s) elegir(s.r.id); }, [orden, pos, elegir]);

  // Flechas ← → para pasar de una a otra sin el mouse.
  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="alertdialog"],[role="dialog"]')) return;
      if ((e.target as HTMLElement).closest?.("input,textarea,select,[contenteditable],[role=tablist]")) return;
      if (e.key === "ArrowRight") mover(1);
      if (e.key === "ArrowLeft") mover(-1);
    };
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, [mover]);

  /** Quita de la lista lo resuelto y deja abierta la que sigue. */
  const quitar = (ids: string[]) => {
    const quedan = orden.filter((i) => !ids.includes(i.r.id));
    const siguiente = orden.slice(pos).find((i) => !ids.includes(i.r.id)) ?? quedan[quedan.length - 1];
    setFilas((x) => (x ?? []).filter((r) => !ids.includes(r.id)));
    if (siguiente) elegir(siguiente.r.id); else setAbierto(false);
    onCambio();
  };

  /** Publica un borrador. Devuelve el id de la vacante, o el motivo por el que no salió. */
  const publicarUno = async ({ r }: Item, verificada = false): Promise<{ id: string; n: number } | { error: string }> => {
    const b = desdeBorradorRow(r);
    const ficha = fichaDe(r);
    if (ficha && b.confidencial) b.confidencial.verificada = verificada;
    if (!b.titulo.trim()) return { error: "No tiene puesto. Toca «Editar» y complétalo." };
    // Candado: si algo de lo que escribió la empresa no va en la vacante, no se publica.
    if (r.origen === "empresa") {
      const faltan = lineasFaltantes(textoOriginal(r.texto), `${b.descripcion}\n${b.requisitos}`);
      if (faltan.length) return { error: `No se publicó: faltarían ${faltan.length} líneas de lo que escribió la empresa («${faltan[0]}»). Toca «Editar».` };
    }
    if (!b.fuente.trim()) b.fuente = r.origen === "empresa" ? "Publicada por la empresa" : "Correo recibido";
    try {
      const empresaId = await miEmpresa(uid);
      const lugares = [b.provincia, ...provinciasDe(r).filter((p) => p !== b.provincia)];
      let id = "";
      for (const provincia of lugares) {
        const { data: nueva, error } = await supabase.from("vacantes").insert({ ...filaDesde(b), provincia, empresa_id: empresaId, owner_id: uid, estado: "publicada" }).select(SELECT).single();
        if (error) throw error;
        if (!nueva) continue;
        const vid = (nueva as unknown as { id: string }).id;
        id ||= vid;
        if (ficha) { const { error: eF } = await guardarFicha(vid, ficha); if (eF) toast.error("Ojo: la vacante salió, pero no se guardó la ficha confidencial."); }
        avisarPublicada(rowToVacante(nueva as unknown as VacanteRow));
      }
      const { error: eB } = await supabase.from("borradores").update({ estado: "publicado" }).eq("id", r.id);
      if (eB) toast.error("Ojo: la vacante salió, pero el borrador sigue pendiente. No la publiques otra vez; descártalo.");
      return { id, n: lugares.length };
    } catch (err) {
      return { error: `No se pudo publicar: ${(err as { message?: string } | null)?.message || "error"}` };
    }
  };

  const publicar = async (i: Item) => {
    const { r, b } = i;
    const ficha = fichaDe(r);
    let verificada = false;
    const avisos = i.riesgos.filter((x) => !x.startsWith("No trae forma"));
    if (avisos.length && !(await preguntar({ titulo: "Esta vacante tiene señales de riesgo", cuerpo: <><Lista items={avisos} /><p className="mt-3">Puedes corregirla con «Editar» antes de publicarla.</p></>, opciones: [{ valor: "si", texto: "Publicar de todos modos" }] }))) return;
    if (ficha) {
      const revela = nombreEnTexto(`${b.titulo}\n${b.descripcion}\n${b.requisitos}`, [ficha.empresa_real, ficha.consultora]);
      if (revela.length) return void toast.error(`El texto dice «${revela.join("», «")}» y la vacante es confidencial. Toca «Editar» y quítalo.`);
      const personal = porVerificar(ficha);
      const v = await preguntar({
        titulo: `¿Confirmaste que «${ficha.empresa_real}» es real?`,
        cuerpo: <><p>Es confidencial{personal ? " y usa un correo personal: solo sale si ya hablaste con quien la envió" : ""}.</p><div className="mt-3 rounded-2xl bg-secondary p-4 text-sm"><Lista items={resumenFicha(ficha)} /></div></>,
        // Con correo personal no hay opción sin verificar.
        opciones: [...(personal ? [] : [{ valor: "sin", texto: "Publicar sin el sello" }]), { valor: "si", texto: "Sí, publicar verificada", principal: true }],
      });
      if (!v) return;
      verificada = v === "si";
    } else if (i.duda && !(await preguntar({ titulo: "¿Ya resolviste la duda?", cuerpo: <p>{i.duda}</p>, opciones: [{ valor: "si", texto: "Sí, publicarla", principal: true }] }))) return;
    setOcupado(r.id);
    const res = await publicarUno(i, verificada);
    setOcupado(null);
    if ("error" in res) return void toast.error(res.error);
    void qc.invalidateQueries({ queryKey: ["vacantes"] });
    toast.success(res.n > 1 ? `Publicada en ${res.n} provincias: ${b.titulo}` : `Publicada: ${b.titulo}`, { duration: 8000, action: { label: "Ver en la página", onClick: () => window.open(`/vacantes/${res.id}`, "_blank") } });
    quitar([r.id]);
  };

  const publicarVarias = async (g: Grupo) => {
    const van = g.items.filter((i) => !fichaDe(i.r) && !i.riesgos.length && !i.faltan.length);
    if (!van.length) return;
    const ok = await preguntar({
      titulo: g.tipo === "lista" ? `Publicar ${van.length} ${van.length === 1 ? "vacante" : "vacantes"}` : `¿Ya confirmaste con ${g.persona?.nombre || "la persona"}?`,
      cuerpo: <><p className="mb-2">{van.length === 1 ? "Saldrá esta:" : `Saldrán estas ${van.length}:`}</p><Lista items={van.map((i) => `${i.b.titulo} · ${i.lugares.join(", ")}`)} /></>,
      opciones: [{ valor: "si", texto: g.tipo === "lista" ? "Publicar" : "Sí, publicar", principal: true }],
    });
    if (!ok) return;
    setOcupado(g.clave);
    const hechas: string[] = [];
    let error = "";
    for (const i of van) { const res = await publicarUno(i); if ("error" in res) error ||= `${i.b.titulo}: ${res.error}`; else hechas.push(i.r.id); }
    setOcupado(null);
    void qc.invalidateQueries({ queryKey: ["vacantes"] });
    if (hechas.length) { toast.success(hechas.length === 1 ? "1 vacante publicada." : `${hechas.length} vacantes publicadas.`); quitar(hechas); }
    if (error) toast.error(error);
  };

  // Descartar no pregunta: se puede deshacer.
  const descartar = async (i: Item) => {
    setOcupado(i.r.id);
    const { error } = await supabase.from("borradores").update({ estado: "descartado" }).eq("id", i.r.id);
    setOcupado(null);
    if (error) return void toast.error("No se pudo descartar.");
    quitar([i.r.id]);
    toast(`Descartada: ${i.b.titulo || "vacante sin título"}`, {
      duration: 10000,
      action: { label: "Deshacer", onClick: () => void (async () => {
        const { error: e } = await supabase.from("borradores").update({ estado: "pendiente" }).eq("id", i.r.id);
        if (e) return void toast.error("No se pudo recuperar.");
        await cargar(); setSelId(i.r.id); onCambio();
      })() },
    });
  };

  if (!filas) return <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-primary" /></div>;
  if (!actual) return (
    <div className="rounded-3xl border border-border bg-surface px-6 py-16 text-center">
      <span className={`mx-auto grid size-16 place-items-center rounded-full ${fallo ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success"}`}>{fallo ? <AlertTriangle className="size-8" /> : <Check className="size-8" strokeWidth={3} />}</span>
      <p className="mt-4 text-2xl font-extrabold">{fallo ? "No se pudieron cargar" : "Todo al día"}</p>
      <p className="mx-auto mt-1 max-w-md text-muted-foreground">{fallo ? "Revisa tu conexión y prueba otra vez." : "No hay borradores. Aquí llegan las vacantes que envían las empresas y las que entran a tu correo."}</p>
      {fallo && <button type="button" onClick={() => void cargar()} className="btn-aplicar mt-5 h-11 rounded-xl px-5 text-sm">Reintentar</button>}
      {ventana}
    </div>
  );

  const porConfirmar = grupos.filter((g) => g.tipo === "confirmar");
  const nConfirmar = porConfirmar.reduce((n, g) => n + g.items.length, 0);
  const trabajando = ocupado !== null;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[21rem_minmax(0,1fr)]">
      {/* ---------- Bandeja ---------- */}
      <nav aria-label="Borradores" className="space-y-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:pb-20 lg:pr-1">
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><Inbox className="size-4 shrink-0" aria-hidden="true" /><span><b className="text-foreground">{orden.length} por revisar</b>{nConfirmar > 0 && ` · ${nConfirmar} se ${nConfirmar === 1 ? "resuelve" : "resuelven"} con ${porConfirmar.length} ${porConfirmar.length === 1 ? "contacto" : "contactos"}`}</span></p>
        {grupos.map((g) => (
          <section key={g.clave} aria-label={g.titulo}>
            <div className="flex items-center justify-between gap-2 px-1">
              <h2 className="flex min-w-0 items-center gap-2 text-sm font-extrabold"><span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${g.tipo === "lista" ? "bg-success" : g.tipo === "confirmar" ? "bg-[#ffc928]" : "bg-destructive"}`} /><span className="truncate">{g.titulo}</span></h2>
              <span className="text-xs font-bold tabular-nums text-muted-foreground">{g.items.length}</span>
            </div>
            <ul className="mt-2 space-y-1.5">
              {g.items.map((i) => {
                const on = i === actual;
                return (
                  <li key={i.r.id}>
                    <button type="button" aria-current={on ? "true" : undefined} onClick={() => { elegir(i.r.id); setAbierto(true); }} className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${on ? "border-[#1d6ff2] bg-surface lg:bg-[#eaf2ff]" : "border-border bg-surface hover:border-[#1d6ff2]/50"}`}>
                      <EmpresaAvatar nombre={/confidencial/i.test(i.b.empresa) ? "" : i.b.empresa} className="size-10 text-base" />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-[15px] font-bold leading-snug">{i.b.titulo || "Sin puesto"}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">{i.b.empresa || "Empresa sin indicar"} · {haceDesde(i.r.created_at)}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
            {(g.items.length > 1 || g.tipo === "confirmar") && (
              <div className="mt-2 flex flex-wrap gap-2 px-1">
                {g.tipo === "confirmar" && g.persona?.telefono && <a href={enlaceWhatsApp(g)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#e3f7ea] px-3 text-xs font-bold text-[#0b6b38] hover:brightness-95"><MessageCircle className="size-4" aria-hidden="true" /> Escribirle</a>}
                {g.tipo !== "completar" && g.items.length > 1 && g.items.some((i) => !fichaDe(i.r) && !i.riesgos.length && !i.faltan.length) && <button type="button" disabled={trabajando} onClick={() => void publicarVarias(g)} className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#1557c4] hover:bg-[#eaf2ff] disabled:opacity-50">{ocupado === g.clave ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" aria-hidden="true" />} {g.tipo === "lista" ? "Publicar todas" : "Ya confirmé, publicarlas"}</button>}
              </div>
            )}
          </section>
        ))}
      </nav>

      {/* ---------- Detalle ---------- */}
      <div ref={detalleRef} className={`${abierto ? "fixed inset-0 z-[65] overflow-y-auto bg-background" : "hidden"} scroll-mt-24 lg:static lg:z-auto lg:block lg:overflow-visible lg:bg-transparent`}>
        <div className="sticky top-0 z-20 flex h-14 items-center gap-1 border-b border-border bg-surface px-2 lg:static lg:mb-3 lg:h-auto lg:border-0 lg:bg-transparent lg:px-0">
          <button type="button" onClick={() => setAbierto(false)} className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-bold lg:hidden"><ArrowLeft className="size-4" aria-hidden="true" /> Borradores</button>
          <span className="ml-auto text-sm font-semibold tabular-nums text-muted-foreground">{pos + 1} de {orden.length}</span>
          <button type="button" aria-label="Anterior" title="Anterior (←)" disabled={pos === 0} onClick={() => mover(-1)} className="grid size-11 place-items-center rounded-xl hover:bg-muted disabled:opacity-30"><ChevronLeft className="size-5" /></button>
          <button type="button" aria-label="Siguiente" title="Siguiente (→)" disabled={pos >= orden.length - 1} onClick={() => mover(1)} className="grid size-11 place-items-center rounded-xl hover:bg-muted disabled:opacity-30"><ChevronRight className="size-5" /></button>
        </div>
        <Detalle key={actual.r.id} i={actual} grupo={grupoActual!} conFlyer={conFlyer.has(actual.r.id)} />
        <div className="sticky bottom-0 z-20 flex items-center gap-2 border-t border-border bg-surface/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:bottom-4 lg:mt-4 lg:rounded-2xl lg:border lg:pb-3 lg:shadow-[0_18px_40px_-18px_rgb(10_47_92/0.45)]">
          <button type="button" disabled={trabajando} onClick={() => void descartar(actual)} className="inline-flex h-12 items-center gap-2 rounded-xl px-3 text-sm font-bold text-muted-foreground hover:bg-destructive/5 hover:text-destructive disabled:opacity-50 sm:px-4"><Trash2 className="size-4" aria-hidden="true" /> <span className="max-sm:sr-only">Descartar</span></button>
          <button type="button" disabled={trabajando} onClick={() => onRevisar(actual.r)} className="ml-auto inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-bold hover:border-primary disabled:opacity-50"><Pencil className="size-4" aria-hidden="true" /> Editar</button>
          <button type="button" disabled={trabajando || !actual.b.titulo.trim()} onClick={() => void publicar(actual)} className="btn-aplicar inline-flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-[15px] disabled:opacity-50 sm:px-8">{ocupado === actual.r.id ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" aria-hidden="true" />} {actual.tipo === "confirmar" ? "Ya confirmé, publicar" : "Publicar"}</button>
        </div>
      </div>
      {ventana}
    </div>
  );
}

/* ---------- La vacante, con el mismo orden que ve el candidato ---------- */
type Vista = "vista" | "texto" | "flyer";

function Detalle({ i, grupo, conFlyer }: { i: Item; grupo: Grupo; conFlyer: boolean }) {
  const { r, b, riesgos, faltan, duda, persona, lugares } = i;
  const [vista, setVista] = useState<Vista>("vista");
  const p = useMemo(() => presentar({ descripcion: b.descripcion, requisitos: b.requisitos.split("\n").filter((x) => x.trim()), salarioMin: Number(b.salarioMin) || 0 }), [b]);
  const ficha = fichaDe(r);
  const texto = [b.descripcion, b.requisitos].filter((x) => x.trim()).join("\n\n");
  const lineas = texto.split("\n").filter((l) => l.trim()).length;
  const sueldo = sueldoDe(b) || p.salarioTexto;
  const compromisos = COMPROMISOS.filter((c) => (b.compromisos ?? []).includes(c.id));
  const pideExperiencia = compromisos.some((c) => c.id === "primer-empleo") && /^(?!.*(?:sin|no\s+(?:requiere|necesita|hace\s+falta|se\s+requiere))\b).*\bexperiencia\b/im.test(textoOriginal(r.texto));
  const pestanas: [Vista, string][] = [["vista", "Como la verán"], ["texto", "Texto completo"], ...(conFlyer ? [["flyer", "Flyer original"] as [Vista, string]] : [])];
  const chips = [
    { I: MapPin, t: lugares.join(", ") },
    { I: Monitor, t: b.modalidad },
    { I: Briefcase, t: b.tipo },
    { I: GraduationCap, t: b.experiencia && b.experiencia !== "No indica" ? `Experiencia: ${b.experiencia}` : "" },
  ].filter((c) => c.t);

  return (
    <article className="bg-surface lg:rounded-3xl lg:border lg:border-border">
      <header className="hero-dark px-5 py-6 sm:px-8 sm:py-8 lg:rounded-t-[calc(1.5rem-1px)]">
        <div className="flex items-center gap-3.5">
          <EmpresaAvatar nombre={/confidencial/i.test(b.empresa) ? "" : b.empresa} claro className="size-14 text-2xl" />
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold">{b.empresa || "Empresa sin indicar"}</p>
            <p className="text-sm text-white/75">{r.origen === "empresa" ? "Enviada desde el formulario" : "Llegó por correo"} {haceDesde(r.created_at)}</p>
          </div>
        </div>
        <h2 className="mt-5 text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.02em] text-balance sm:text-4xl">{b.titulo || "Falta el puesto"}</h2>
        <ul className="mt-5 flex flex-wrap gap-2">
          {chips.map(({ I, t }) => <li key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-sm font-semibold ring-1 ring-white/20"><I className="size-4 shrink-0 text-[#8ec1ff]" aria-hidden="true" />{t}</li>)}
        </ul>
      </header>

      <div className="space-y-6 p-5 sm:p-8">
        {/* Qué hace falta, en una sola caja */}
        {i.tipo === "lista" ? (
          <p className="flex items-center gap-3 rounded-2xl bg-success/[0.08] p-4 font-bold text-[#0b6b38]"><CheckCircle2 className="size-6 shrink-0" aria-hidden="true" /> {r.origen === "empresa" ? `Lista para publicar. Sale completa, con las ${lineas} líneas que recibimos.` : "Lista para publicar."}</p>
        ) : (
          <div role="note" className="rounded-2xl bg-[#fff6da] p-4 text-[#4a3700] sm:p-5">
            <p className="flex items-center gap-2 text-lg font-extrabold"><AlertTriangle className="size-5 shrink-0" aria-hidden="true" /> {i.tipo === "confirmar" ? "Antes de publicar, confirma" : "Antes de publicar, corrige"}</p>
            {duda && <p className="mt-1.5 leading-relaxed">{duda}</p>}
            {(faltan.length > 0 || riesgos.length > 0) && <div className="mt-2"><Lista items={[...(faltan.length ? [`Falta ${faltan.join(", ")}.`] : []), ...riesgos]} /></div>}
            {i.tipo === "confirmar" && persona?.telefono && (
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={enlaceWhatsApp(grupo)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0b7a40] px-4 text-sm font-bold text-white hover:brightness-110"><MessageCircle className="size-4" aria-hidden="true" /> Escribir por WhatsApp{grupo.items.length > 1 ? ` por las ${grupo.items.length}` : ""}</a>
                <a href={`tel:+1${persona.telefono}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-[#4a3700] hover:brightness-95"><Phone className="size-4" aria-hidden="true" /> {telBonito(persona.telefono)}</a>
              </div>
            )}
          </div>
        )}

        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <Dato I={Wallet} t="Sueldo" v={sueldo || "No lo publicaron"} tenue={!sueldo} />
          <Dato I={Mail} t="Los CV llegan a" v={b.aplicar || "No indicado"} tenue={!b.aplicar} />
          <Dato I={Briefcase} t="Área" v={b.area} />
          <Dato I={User} t="La envió" v={[r.contacto_nombre, r.contacto_telefono && telBonito(soloDigitos(r.contacto_telefono)), r.contacto_email].filter(Boolean).join(" · ") || "Sin datos"} />
        </dl>
        {lugares.length > 1 && <p className="text-sm font-semibold">Saldrá una vacante en cada provincia ({lugares.length}).</p>}

        {r.origen === "empresa" && (
          <section aria-label="Lo que marcó la empresa">
            <h3 className="text-sm text-muted-foreground">Lo que marcó la empresa</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {compromisos.map((c) => <li key={c.id} title={c.t} className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f0ff] px-3.5 py-2 text-sm font-semibold text-[#0f3f8c]"><Check className="size-3.5" strokeWidth={3} aria-hidden="true" />{c.corto}</li>)}
              <li className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold ${b.redes ? "bg-[#e8f0ff] text-[#0f3f8c]" : "bg-muted text-muted-foreground"}`}>{b.redes ? <><Check className="size-3.5" strokeWidth={3} aria-hidden="true" />Se puede compartir en redes</> : "No autoriza compartirla en redes"}</li>
            </ul>
            {!compromisos.length && <p className="mt-2 text-sm text-muted-foreground">No marcó casillas de inclusión.</p>}
            {pideExperiencia && <p className="mt-2 text-sm font-semibold text-amber-800">Ojo: marcó «Primer empleo», pero el texto habla de experiencia. Si no cuadra, quítalo en «Editar».</p>}
          </section>
        )}

        {ficha && (
          <details className="rounded-2xl bg-secondary p-4 text-sm">
            <summary className="flex cursor-pointer items-center gap-2 font-bold"><Lock className="size-4" aria-hidden="true" /> Ficha confidencial (no se publica)</summary>
            <div className="mt-3"><Lista items={resumenFicha(ficha)} /></div>
          </details>
        )}

        <div role="tablist" aria-label="Forma de ver la vacante" className="flex gap-1 overflow-x-auto border-b border-border">
          {pestanas.map(([id, t]) => <button key={id} type="button" role="tab" aria-selected={vista === id} onClick={() => setVista(id)} className={`-mb-px h-11 shrink-0 border-b-[3px] px-3 text-sm font-bold ${vista === id ? "border-[#1d6ff2] text-[#1557c4]" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{t}</button>)}
        </div>

        {vista === "vista" && (
          <div className="max-w-[70ch] space-y-7">
            {(p.resumen.length > 0 || p.lista.length > 0) && <div className="space-y-3 text-[1.0625rem] leading-relaxed">{parrafos(p.resumen).map((t, n) => <p key={n} className="[overflow-wrap:anywhere]">{t}</p>)}{p.lista.length > 0 && <Puntos items={p.lista} />}</div>}
            <Bloque t="Lo que harás" items={p.funciones} />
            <Bloque t="Lo que piden" items={[...p.imprescindibles, ...p.cualidades]} />
            <Bloque t="Suman puntos" items={p.suman} />
            <Bloque t="Lo que ofrecen" items={p.ofrece} />
            <Bloque t="Dónde es el trabajo" items={p.lugares} />
            <Bloque t="Ten en cuenta" items={p.notas} />
            {!texto && <p className="text-muted-foreground">No trae descripción. Toca «Editar» para agregarla.</p>}
          </div>
        )}
        {vista === "texto" && <p className="max-w-[70ch] whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]">{texto || "No trae texto."}</p>}
        {vista === "flyer" && <Flyer id={r.id} />}
      </div>
    </article>
  );
}

function Dato({ I, t, v, tenue = false }: { I: typeof Mail; t: string; v: string; tenue?: boolean }) {
  return (
    <div className="flex items-start gap-3">
      <I className="mt-0.5 size-5 shrink-0 text-[#1d6ff2]" aria-hidden="true" />
      <div className="min-w-0"><dt className="text-sm text-muted-foreground">{t}</dt><dd className={`font-bold leading-snug [overflow-wrap:anywhere] ${tenue ? "text-muted-foreground" : ""}`}>{v}</dd></div>
    </div>
  );
}

const Puntos = ({ items }: { items: string[] }) => <ul className="space-y-2">{items.map((x, n) => <li key={n} className="flex gap-3 text-[1.0625rem] leading-snug"><span aria-hidden="true" className="mt-[0.5em] size-1.5 shrink-0 rounded-full bg-[#1d6ff2]" /><span className="min-w-0 [overflow-wrap:anywhere]">{x}</span></li>)}</ul>;
const Bloque = ({ t, items }: { t: string; items: string[] }) => (items.length ? <section><h3 className="mb-2.5 text-lg font-extrabold">{t}</h3><Puntos items={items} /></section> : null);

/** El flyer que subió la empresa, para compararlo con lo leído. Se trae solo al abrirlo. */
function Flyer({ id }: { id: string }) {
  const [src, setSrc] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    void supabase.from("borradores_flyers" as never).select("imagen").eq("borrador_id", id).maybeSingle().then(({ data }) => {
      const img = (data as unknown as { imagen?: string } | null)?.imagen;
      if (vivo) setSrc(img ? `data:image/jpeg;base64,${img}` : null);
    });
    return () => { vivo = false; };
  }, [id]);
  if (src) return <img src={src} alt="Flyer que envió la empresa" className="w-full max-w-2xl rounded-2xl border border-border" />;
  return <p className="flex items-center gap-2 text-muted-foreground">{src === undefined ? <><Loader2 className="size-4 animate-spin" /> Abriendo…</> : <><Imagen className="size-4" /> No se pudo abrir el flyer.</>}</p>;
}
