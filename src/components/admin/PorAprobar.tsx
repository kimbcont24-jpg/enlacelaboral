/** Vacantes por aprobar: lo que el supervisor detuvo (o lo que envió una empresa sin verificar) y espera la decisión de Kim. */
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Building2, CheckCircle2, ChevronDown, ExternalLink, Loader2, MapPin, Pencil, Search, ShieldAlert, ShieldCheck, ThumbsDown } from "lucide-react";
import { toast } from "sonner";

import { campo, haceDesde } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

type Motivo = { c: string; n: "grave" | "duda"; t: string };
type Fila = {
  id: string; titulo: string; empresa: string | null; provincia: string; area: string; creado: string; detenida: string; salario_min: number; salario_max: number | null;
  descripcion: string; requisitos: string[]; via: string | null; fuente: string | null; fuente_url: string | null; aplicar: string | null; imagen: string | null;
  motivos: Motivo[]; estaba_publicada: boolean;
};
type Accion = "aprobar" | "descartar" | "devolver";

/** Mismo criterio que la base: todo menos el Gran Santo Domingo y lo remoto. */
const delInterior = (p: string) => !/^(distrito nacional|santo domingo|remoto)/i.test(p);
const FILTROS = [
  { id: "todas", t: "Todas", si: () => true },
  { id: "grave", t: "Graves", si: (f: Fila) => f.motivos.some((m) => m.n === "grave") },
  { id: "interior", t: "Del interior", si: (f: Fila) => delInterior(f.provincia) },
  { id: "empresa", t: "Enviadas por empresas", si: (f: Fila) => f.via === "cuenta" || f.via === "formulario" },
] as const;
const pesos = (n: number) => `RD$${n.toLocaleString("es-DO")}`;
const esWeb = (u: string | null): u is string => !!u && /^https?:\/\//i.test(u);
const boton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition disabled:opacity-50";

async function decidir(ids: string[], accion: Accion) {
  const { data, error } = await supabase.rpc("supervisor_decidir" as never, { p_ids: ids, p_accion: accion } as never);
  if (error) throw error;
  return data as unknown as number;
}

export function PorAprobar({ onEditar, onCambio }: { onEditar: (id: string) => void; onCambio: () => void }) {
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]["id"]>("todas");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const { data, isError, refetch } = useQuery({
    queryKey: ["supervisor_lista"], staleTime: 10_000,
    queryFn: async () => {
      const { data: d, error } = await supabase.rpc("supervisor_lista" as never);
      if (error) throw error;
      return d as unknown as Fila[];
    },
  });

  const lista = useMemo(() => {
    const f = FILTROS.find((x) => x.id === filtro)!;
    const t = q.trim().toLowerCase();
    const peso = (x: Fila) => (x.motivos.some((m) => m.n === "grave") ? 0 : 1);
    return (data ?? []).filter((x) => f.si(x) && (!t || `${x.titulo} ${x.empresa ?? ""} ${x.provincia} ${x.fuente ?? ""}`.toLowerCase().includes(t))).sort((a, b) => peso(a) - peso(b));
  }, [data, filtro, q]);

  const refrescar = async () => {
    await refetch();
    await qc.invalidateQueries({ queryKey: ["vacantes"] });
    onCambio();
  };
  const hacer = async (ids: string[], accion: "aprobar" | "descartar") => {
    if (!ids.length) return;
    if (ids.length > 1 && !confirm(accion === "aprobar" ? `¿Publicar ${ids.length} vacantes? Ya las miraste una por una.` : `¿Descartar ${ids.length} vacantes? No saldrán en la página.`)) return;
    setOcupado(true);
    try {
      const n = await decidir(ids, accion);
      setSel((s) => s.filter((i) => !ids.includes(i)));
      const texto = accion === "aprobar" ? (n === 1 ? "Aprobada: ya está en la página." : `${n} vacantes aprobadas: ya están en la página.`) : n === 1 ? "Descartada: no saldrá en la página." : `${n} vacantes descartadas.`;
      toast.success(texto, { duration: 8000, action: { label: "Deshacer", onClick: () => void decidir(ids, "devolver").then(refrescar).catch(() => toast.error("No se pudo deshacer.")) } });
      await refrescar();
    } catch { toast.error("No se pudo guardar la decisión. Intenta otra vez."); } finally { setOcupado(false); }
  };

  if (isError) return <p className="rounded-2xl border border-border p-6 text-sm">No se pudo abrir la lista. <button type="button" onClick={() => void refetch()} className="font-bold text-primary hover:underline">Intentar otra vez</button></p>;
  if (!data) return <div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" aria-label="Cargando" /></div>;
  if (!data.length) return (
    <div className="rounded-2xl border border-dashed border-border p-10 text-center">
      <ShieldCheck className="mx-auto size-10 text-success" aria-hidden="true" />
      <p className="mt-3 text-lg font-extrabold">Nada por aprobar</p>
      <p className="mt-1 text-sm text-muted-foreground">Cuando el supervisor detenga una vacante, la verás aquí con el motivo.</p>
    </div>
  );

  const todasSel = lista.length > 0 && lista.every((f) => sel.includes(f.id));
  return (
    <div className="space-y-4">
      <p className="max-w-3xl text-sm text-muted-foreground">Estas vacantes no se ven en la página. Salen solo si tú las apruebas; si las descartas, ningún robot las vuelve a subir.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar">
        {FILTROS.map((f) => {
          const n = data.filter(f.si).length;
          return <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)} className={cn("min-h-10 rounded-full px-4 text-sm font-semibold", filtro === f.id ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70")}>{f.t} <span className="tabular-nums opacity-80">{n}</span></button>;
        })}
      </div>
      <label className="relative block"><span className="sr-only">Buscar</span><Search className="pointer-events-none absolute left-3 top-1/2 mt-0.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por puesto, empresa, provincia o fuente" className={cn(campo, "pl-9")} /></label>
      <div className="sticky top-16 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-3">
        <label className="flex min-h-10 items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-5" checked={todasSel} onChange={(e) => setSel(e.target.checked ? lista.map((f) => f.id) : [])} />{sel.length ? `${sel.length} elegidas` : `Elegir las ${lista.length}`}</label>
        {sel.length > 0 && <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" disabled={ocupado} onClick={() => void hacer(sel, "aprobar")} className={cn(boton, "bg-[#15803d] text-white hover:bg-[#116b33]")}><CheckCircle2 className="size-4" aria-hidden="true" />Aprobar elegidas</button>
          <button type="button" disabled={ocupado} onClick={() => void hacer(sel, "descartar")} className={cn(boton, "border border-border hover:border-destructive hover:text-destructive")}><ThumbsDown className="size-4" aria-hidden="true" />Descartar elegidas</button>
        </div>}
      </div>
      {!lista.length && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No hay vacantes con ese filtro.</p>}
      <ul className="space-y-3">
        {lista.map((f) => <Tarjeta key={f.id} f={f} elegida={sel.includes(f.id)} ocupado={ocupado} onElegir={() => setSel((s) => (s.includes(f.id) ? s.filter((i) => i !== f.id) : [...s, f.id]))} onHacer={(a) => void hacer([f.id], a)} onEditar={() => onEditar(f.id)} />)}
      </ul>
    </div>
  );
}

function Tarjeta({ f, elegida, ocupado, onElegir, onHacer, onEditar }: { f: Fila; elegida: boolean; ocupado: boolean; onElegir: () => void; onHacer: (a: "aprobar" | "descartar") => void; onEditar: () => void }) {
  const [ver, setVer] = useState(false);
  const sueldo = f.salario_min > 0 ? `${pesos(f.salario_min)}${f.salario_max ? ` a ${pesos(f.salario_max)}` : ""}` : null;
  const motivos: Motivo[] = f.motivos.length ? f.motivos : [{ c: "empresa", n: "duda", t: "La envió una empresa que todavía no está verificada" }];
  return (
    <li className={cn("rounded-2xl border bg-surface p-4 sm:p-5", elegida ? "border-primary" : "border-border")}>
      <div className="flex items-start gap-3">
        <input type="checkbox" className="mt-1 size-5 shrink-0" checked={elegida} onChange={onElegir} aria-label={`Elegir ${f.titulo}`} />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold leading-snug">{f.titulo}</h2>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Building2 className="size-4" aria-hidden="true" />{f.empresa ?? "Sin empresa"}</span>
            <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" aria-hidden="true" />{f.provincia}</span>
            {sueldo && <span className="font-semibold text-foreground">{sueldo}</span>}
          </p>
          <ul className="mt-3 space-y-1.5">
            {motivos.map((m, i) => (
              <li key={i} className={cn("flex items-start gap-2 rounded-xl px-3 py-2 text-sm", m.n === "grave" ? "bg-destructive/10 text-destructive" : "bg-[#fff4d6] text-[#6b4a00]")}>
                {m.n === "grave" ? <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-label="Grave" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-label="Duda" />}<span className="min-w-0 break-words">{m.t}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <div className="min-w-0"><dt className="inline font-semibold">Fuente: </dt><dd className="inline break-words">{f.fuente ?? "no indicada"}</dd></div>
            <div className="min-w-0"><dt className="inline font-semibold">Para aplicar: </dt><dd className="inline break-words">{f.aplicar ?? "no lo dice"}</dd></div>
          </dl>
          <p className="mt-1 text-xs text-muted-foreground">Detenida {haceDesde(f.detenida)}{f.estaba_publicada ? " · estaba en la página" : " · nunca salió"}</p>
          {ver && (
            <div className="mt-3 grid gap-4 border-t border-border pt-3 md:grid-cols-[1fr_auto]">
              <div className="min-w-0 text-sm">
                <p className="whitespace-pre-line break-words">{f.descripcion}</p>
                {f.requisitos.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5">{f.requisitos.map((r, i) => <li key={i}>{r}</li>)}</ul>}
              </div>
              {f.imagen && <a href={f.imagen} target="_blank" rel="noopener noreferrer" className="block"><img src={f.imagen} alt={`Flyer de ${f.titulo}`} loading="lazy" className="max-h-80 w-auto rounded-xl border border-border" /></a>}
            </div>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={ocupado} onClick={() => onHacer("aprobar")} className={cn(boton, "flex-1 bg-[#15803d] text-white hover:bg-[#116b33] sm:flex-none")}><CheckCircle2 className="size-4" aria-hidden="true" />Aprobar</button>
        <button type="button" disabled={ocupado} onClick={() => onHacer("descartar")} className={cn(boton, "flex-1 border border-border hover:border-destructive hover:text-destructive sm:flex-none")}><ThumbsDown className="size-4" aria-hidden="true" />Descartar</button>
        <button type="button" onClick={onEditar} className={cn(boton, "border border-border hover:border-primary hover:text-primary")}><Pencil className="size-4" aria-hidden="true" />Editar</button>
        {esWeb(f.fuente_url) && <a href={f.fuente_url} target="_blank" rel="noopener noreferrer" className={cn(boton, "border border-border hover:border-primary hover:text-primary")}><ExternalLink className="size-4" aria-hidden="true" />Ver aviso original</a>}
        <button type="button" onClick={() => setVer(!ver)} aria-expanded={ver} className={cn(boton, "text-primary hover:bg-muted")}>{ver ? "Ocultar detalle" : f.imagen ? "Ver detalle y flyer" : "Ver detalle"}<ChevronDown className={cn("size-4 transition", ver && "rotate-180")} aria-hidden="true" /></button>
      </div>
    </li>
  );
}
