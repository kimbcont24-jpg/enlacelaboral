/** Lista negra: de quién nunca se publica nada. La base la aplica a todos los robots. */
import { useState } from "react";
import { Ban, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Interruptor, campo, haceDesde } from "@/components/admin/comun";
import { mensajeError, rpc, useNegra, type Negra } from "@/lib/centro-robots";
import { cn } from "@/lib/utils";

type Vista = { n: number; ejemplos: { id: string; titulo: string; empresa: string | null }[] };
const partes = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export function ListaNegra() {
  const { data, isError, refetch } = useNegra();
  const [nombre, setNombre] = useState(""); const [alias, setAlias] = useState(""); const [motivo, setMotivo] = useState("");
  const [todo, setTodo] = useState(false); const [vista, setVista] = useState<Vista | null>(null); const [ocupado, setOcupado] = useState(false);
  if (isError) return <p className="rounded-2xl border border-border p-6 text-sm">No se pudo abrir la lista. <button type="button" onClick={() => void refetch()} className="font-bold text-primary hover:underline">Intentar otra vez</button></p>;
  if (!data) return <div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" aria-label="Cargando" /></div>;
  const con = async (f: () => Promise<unknown>, bien?: string) => { setOcupado(true); try { await f(); await refetch(); if (bien) toast.success(bien); return true; } catch (e) { toast.error(mensajeError(e, "No se pudo guardar.")); return false; } finally { setOcupado(false); } };
  const args = { p_nombre: nombre.trim(), p_alias: partes(alias), p_donde: todo ? "todo" : "fuente" };
  const revisar = () => con(async () => setVista(await rpc<Vista>("lista_negra_vista", args)));
  const agregar = async () => { if (await con(() => rpc("lista_negra_guardar", { p_id: null, ...args, p_motivo: motivo, p_activo: true }), `${nombre.trim()} queda bloqueado para todos los robots.`)) { setNombre(""); setAlias(""); setMotivo(""); setTodo(false); setVista(null); } };
  const guardar = (n: Negra, activo: boolean) => con(() => rpc("lista_negra_guardar", { p_id: n.id, p_nombre: n.nombre, p_alias: n.alias, p_donde: n.donde, p_motivo: n.motivo, p_activo: activo }), activo ? "Bloqueo encendido" : "Bloqueo apagado");
  const quitar = (n: Negra) => { if (confirm(`¿Quitar a ${n.nombre} de la lista? Los robots podrán volver a subir lo suyo.`)) void con(() => rpc("lista_negra_quitar", { p_id: n.id }), `${n.nombre} salió de la lista.`); };
  const bajar = (n: Negra) => { if (confirm(`¿Pausar ${n.publicadas === 1 ? "la vacante publicada" : `las ${n.publicadas} vacantes publicadas`} de ${n.nombre}? Dejarán de verse en la página.`)) void con(() => rpc("lista_negra_bajar", { p_id: n.id }), "Pausadas: ya no se ven en la página."); };
  return (
    <div className="space-y-6">
      <form className="rounded-2xl border border-border bg-surface p-5" onSubmit={(e) => { e.preventDefault(); void (vista ? agregar() : revisar()); }}>
        <h2 className="text-base font-extrabold">Bloquear a alguien</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-semibold">Persona, página o empresa<input required minLength={4} maxLength={80} value={nombre} onChange={(e) => { setNombre(e.target.value); setVista(null); }} className={campo} /></label>
          <label className="text-sm font-semibold">Otras formas de escribirlo <span className="font-normal text-muted-foreground">(con comas)</span><input value={alias} onChange={(e) => { setAlias(e.target.value); setVista(null); }} placeholder="usuario, página.com" className={campo} /></label>
          <label className="text-sm font-semibold">Motivo <span className="font-normal text-muted-foreground">(opcional)</span><input value={motivo} maxLength={160} onChange={(e) => setMotivo(e.target.value)} className={campo} /></label>
        </div>
        <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 size-4" checked={todo} onChange={(e) => { setTodo(e.target.checked); setVista(null); }} /><span>Buscarlo también dentro del texto de la vacante. Normalmente solo se mira la empresa, la fuente y el contacto.</span></label>
        {vista && <div className={cn("mt-4 rounded-xl p-4 text-sm", vista.n > 10 ? "bg-destructive/10" : "bg-muted")} aria-live="polite">
          <p className="font-bold">{vista.n ? `Hoy hay ${vista.n} ${vista.n === 1 ? "vacante publicada" : "vacantes publicadas"} que coinciden` : "Ninguna vacante publicada coincide"}</p>
          {vista.n > 0 && <><ul className="mt-1">{vista.ejemplos.map((x) => <li key={x.id}>{x.titulo}{x.empresa ? `, ${x.empresa}` : ""}</li>)}</ul><p className="mt-1 text-muted-foreground">No se bajan solas: después de bloquear podrás pausarlas desde la lista.</p></>}
        </div>}
        <button type="submit" disabled={ocupado || nombre.trim().length < 4} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 text-sm font-bold text-white disabled:opacity-50">{vista ? <Ban className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}{vista ? "Bloquear" : "Ver a quién afecta"}</button>
      </form>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
        <li className="px-5 py-4 text-sm"><strong>SISALRIL</strong> <span className="text-muted-foreground">Bloqueada siempre, con su propio candado. No se puede quitar desde aquí.</span></li>
        {data.map((n) => (
          <li key={n.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
            <div className="min-w-0 flex-1 basis-60"><p className="font-bold">{n.nombre}</p><p className="text-sm text-muted-foreground">{[n.motivo, n.alias.length ? `también: ${n.alias.join(", ")}` : "", n.bloqueadas ? `${n.bloqueadas} detenidas, la última ${haceDesde(n.ultima_at)}` : ""].filter(Boolean).join(" · ")}</p></div>
            {n.publicadas > 0 && <button type="button" disabled={ocupado} onClick={() => bajar(n)} className="min-h-10 rounded-xl border border-destructive/40 px-3 text-sm font-bold text-destructive">Pausar {n.publicadas} {n.publicadas === 1 ? "publicada" : "publicadas"}</button>}
            <Interruptor activo={n.activo} etiqueta={`Bloquear a ${n.nombre}`} deshabilitado={ocupado} onCambio={(v) => void guardar(n, v)} />
            <button type="button" disabled={ocupado} onClick={() => quitar(n)} aria-label={`Quitar a ${n.nombre}`} className="grid size-10 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="size-4" aria-hidden="true" /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}
