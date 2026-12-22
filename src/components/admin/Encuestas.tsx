import { useCallback, useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Loader2, Pencil, Plus, Power, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

import { Kpi, Tarjeta, campo, rotulo } from "@/components/admin/comun";
import { borrarEncuesta, cambiarActiva, encuestasAdmin, guardarEncuesta, moderarNombre, pct, pesos, type EncuestaAdmin, type TipoEncuesta } from "@/lib/encuestas";
import { PERSONAS_MINIMO } from "@/lib/duelo";

/** Cuántos nombres de empresa esperan revisión (para el aviso del menú). */

type Borrador = { id?: string; pregunta: string; ayuda: string; tipo: TipoEncuesta; opciones: string; activa: boolean; orden: number };
const vacio: Borrador = { pregunta: "", ayuda: "", tipo: "opciones", opciones: "", activa: false, orden: 50 };

/**
 * Encuestas a candidatos («Pregunta de la semana»): qué preguntas están abiertas, sus resultados
 * y los nombres de empresa nuevos que hay que revisar antes de que cuenten.
 */
export function Encuestas({ onCambio }: { onCambio?: () => void }) {
  const [lista, setLista] = useState<EncuestaAdmin[] | null>(null);
  const [editar, setEditar] = useState<Borrador | null>(null);

  const cargar = useCallback(async () => {
    try { setLista(await encuestasAdmin()); } catch { toast.error("No se pudieron leer las encuestas."); setLista([]); }
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  if (!lista) return <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>;

  const total = lista.reduce((s, e) => s + e.resultado.total, 0);
  const semana = lista.reduce((s, e) => s + e.semana, 0);
  const pendientes = lista.reduce((s, e) => s + e.pendientes.length, 0);
  const activas = lista.filter((e) => e.activa).length;

  const alternar = async (e: EncuestaAdmin) => {
    if (!(await cambiarActiva(e.id, !e.activa))) return void toast.error("No se pudo cambiar.");
    toast.success(e.activa ? "Pregunta cerrada. Ya no sale en la página." : "Pregunta abierta. Ya sale en la página.");
    void cargar();
  };
  const borrar = async (e: EncuestaAdmin) => {
    if (!confirm(`¿Borrar «${e.pregunta}» y sus ${e.resultado.total} respuestas? No se puede deshacer. Si solo quieres quitarla de la página, mejor ciérrala.`)) return;
    if (!(await borrarEncuesta(e.id))) return void toast.error("No se pudo borrar.");
    toast.success("Borrada."); void cargar();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Encuestas a candidatos</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">La «Pregunta de la semana» sale en la portada, después de aplicar y en <a href="/encuestas" target="_blank" rel="noreferrer" className="font-semibold text-primary underline">/encuestas</a>. Son anónimas. Los nombres de empresa que no conocemos esperan tu revisión antes de contar.</p>
        </div>
        <button type="button" onClick={() => setEditar({ ...vacio })} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white"><Plus className="size-4" /> Nueva pregunta</button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi titulo="Respuestas" valor={total.toLocaleString("es-DO")} nota="todas las preguntas" />
        <Kpi titulo="Esta semana" valor={semana.toLocaleString("es-DO")} tono={semana > 0 ? "bien" : "normal"} />
        <Kpi titulo="Abiertas" valor={activas} nota={`de ${lista.length} preguntas`} />
        <Kpi titulo="Nombres por revisar" valor={pendientes} tono={pendientes ? "ojo" : "normal"} />
      </div>

      <DueloAdmin />

      {editar && <Formulario b={editar} onCerrar={() => setEditar(null)} onGuardado={() => { setEditar(null); void cargar(); }} />}

      {lista.map((e) => (
        <Tarjeta key={e.id} className={e.activa ? "" : "opacity-80"}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wide">
                <span className={e.activa ? "rounded-full bg-success/15 px-2 py-0.5 text-success" : "rounded-full bg-muted px-2 py-0.5 text-muted-foreground"}>{e.activa ? "Abierta" : "Cerrada"}</span>
                <span className="text-muted-foreground">{e.tipo === "empresa" ? "Nombre de empresa" : e.tipo === "salario" ? "Sueldo esperado" : "Opciones"} · orden {e.orden}</span>
              </p>
              <h2 className="mt-1.5 text-lg font-extrabold">{e.pregunta}</h2>
              {e.ayuda && <p className="text-sm text-muted-foreground">{e.ayuda}</p>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => void alternar(e)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold hover:border-primary"><Power className="size-4" /> {e.activa ? "Cerrar" : "Abrir"}</button>
              <button type="button" onClick={() => setEditar({ id: e.id, pregunta: e.pregunta, ayuda: e.ayuda ?? "", tipo: e.tipo, opciones: e.opciones.join("\n"), activa: e.activa, orden: e.orden })} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold hover:border-primary"><Pencil className="size-4" /> Editar</button>
              <button type="button" onClick={() => void borrar(e)} aria-label="Borrar" className="inline-flex h-9 items-center rounded-lg border border-border px-2.5 text-destructive hover:border-destructive"><Trash2 className="size-4" /></button>
            </div>
          </div>

          <Resultado e={e} />
          {e.pendientes.length > 0 && <Pendientes e={e} onListo={() => { void cargar(); onCambio?.(); }} />}
        </Tarjeta>
      ))}
    </div>
  );
}

function Resultado({ e }: { e: EncuestaAdmin }) {
  const r = e.resultado;
  const listo = r.total >= e.minimo;
  if (e.tipo === "salario") return <ResultadoSalario e={e} />;
  const copiar = () => {
    const filas = r.items.map((i, k) => `${e.tipo === "empresa" ? `${k + 1}. ` : ""}${i.t}: ${pct(i.n, r.total)} %`).join("\n");
    void navigator.clipboard.writeText(`${e.pregunta}\n\n${filas}\n\nSegún ${r.total} candidatos de Enlace Laboral RD. Responde tú también: enlacelaboralrd.com/encuestas`)
      .then(() => toast.success("Copiado. Listo para Instagram o LinkedIn."));
  };
  return (
    <div className="mt-4">
      {r.items.length === 0 ? <p className="text-sm text-muted-foreground">Sin respuestas todavía.</p> : (
        <ul className="grid gap-1.5">
          {r.items.map((i) => (
            <li key={i.t} className="relative overflow-hidden rounded-lg bg-muted/60">
              <span className="absolute inset-y-0 left-0 bg-primary/15" style={{ width: `${pct(i.n, r.total)}%` }} />
              <span className="relative flex justify-between gap-3 px-3 py-1.5 text-sm"><span className="truncate font-semibold">{i.t}</span><span className="shrink-0 tabular-nums">{i.n} · <strong>{pct(i.n, r.total)} %</strong></span></span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <span className={listo ? "font-semibold text-success" : "font-semibold text-[#9a6b00]"}>
          {r.total} respuestas · {e.semana} esta semana · {listo ? "ya se puede publicar" : `faltan ${e.minimo - r.total} para publicar (mínimo ${e.minimo})`}
        </span>
        {r.items.length > 0 && <button type="button" onClick={copiar} className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline"><Copy className="size-3.5" /> Copiar resultados</button>}
      </div>
    </div>
  );
}

function ResultadoSalario({ e }: { e: EncuestaAdmin }) {
  const r = e.resultado;
  const listo = r.total >= e.minimo;
  return (
    <div className="mt-4">
      <p className="text-sm">Sueldo típico esperado (todas las áreas): <strong>{r.mediana && r.total >= 3 ? pesos(r.mediana) : "—"}</strong></p>
      {r.items.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Sin respuestas todavía.</p> : (
        <div className="mt-3 overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className={rotulo}><th className="py-1.5 text-left">Área</th><th className="text-right">Respuestas</th><th className="text-right">Esperan</th><th className="text-right">Ofrecen las vacantes</th></tr></thead>
          <tbody>{r.items.map((i) => (
            <tr key={i.t} className="border-t border-border"><td className="py-1.5 font-semibold">{i.t}</td><td className="text-right tabular-nums">{i.n}</td><td className="text-right tabular-nums">{i.mediana ? pesos(i.mediana) : "—"}</td><td className="text-right tabular-nums">{i.ofrecido ? pesos(i.ofrecido) : "—"}</td></tr>
          ))}</tbody>
        </table></div>
      )}
      {e.puestos && e.puestos.length > 0 && (
        <details className="mt-3 text-sm"><summary className="cursor-pointer font-bold text-primary">Por puesto ({e.puestos.length}) · dato para el Observatorio Pro y el radar</summary>
          <ul className="mt-2 grid gap-1 sm:grid-cols-2">{e.puestos.map((p) => <li key={p.t} className="flex justify-between gap-2 rounded-lg bg-muted/60 px-3 py-1"><span className="truncate">{p.t}</span><span className="shrink-0 tabular-nums">{p.n} · {pesos(p.mediana)}</span></li>)}</ul>
        </details>
      )}
      <p className={`mt-3 text-sm font-semibold ${listo ? "text-success" : "text-[#9a6b00]"}`}>{r.total} respuestas · {e.semana} esta semana · {listo ? "ya sale en el radar salarial y en el Observatorio" : `faltan ${e.minimo - r.total} para mostrarlo en el radar y el Observatorio (mínimo ${e.minimo})`}</p>
    </div>
  );
}

function Pendientes({ e, onListo }: { e: EncuestaAdmin; onListo: () => void }) {
  const [nombres, setNombres] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState<string | null>(null);
  const decidir = async (clave: string, t: string, aprobar: boolean) => {
    setOcupado(clave);
    const ok = await moderarNombre(e.id, clave, aprobar, aprobar ? (nombres[clave] ?? t) : undefined);
    setOcupado(null);
    if (!ok) return void toast.error("No se pudo guardar.");
    toast.success(aprobar ? "Aprobado. Ya cuenta, y la próxima vez que lo escriban contará solo." : "Rechazado. No cuenta.");
    onListo();
  };
  return (
    <div className="mt-5 rounded-xl border border-[#f0d36a] bg-[#fff8d6] p-4">
      <p className={rotulo}>Nombres nuevos por revisar ({e.pendientes.length})</p>
      <p className="mt-1 text-xs text-[#5c4a00]">Corrige cómo se escribe si hace falta y aprueba. Rechaza nombres de personas, insultos o cosas que no son empresas.</p>
      <ul className="mt-3 grid gap-2">
        {e.pendientes.map((p) => (
          <li key={p.clave} className="flex flex-wrap items-center gap-2">
            <input value={nombres[p.clave] ?? p.t} onChange={(ev) => setNombres((n) => ({ ...n, [p.clave]: ev.target.value }))} maxLength={80} className={`${campo} !mt-0 min-w-0 flex-1 bg-white`} />
            <span className="text-xs text-muted-foreground">{p.n} {p.n === 1 ? "vez" : "veces"}</span>
            <a href={`https://www.google.com/search?q=${encodeURIComponent(`${p.t} República Dominicana`)}`} target="_blank" rel="noreferrer" aria-label="Buscar en Google" className="text-muted-foreground hover:text-primary"><ExternalLink className="size-4" /></a>
            <button type="button" disabled={ocupado === p.clave} onClick={() => void decidir(p.clave, p.t, true)} className="inline-flex h-9 items-center gap-1 rounded-lg bg-success px-3 text-sm font-bold text-white disabled:opacity-50"><Check className="size-4" /> Aprobar</button>
            <button type="button" disabled={ocupado === p.clave} onClick={() => void decidir(p.clave, p.t, false)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-white px-3 text-sm font-bold text-destructive disabled:opacity-50"><X className="size-4" /> Rechazar</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Formulario({ b, onCerrar, onGuardado }: { b: Borrador; onCerrar: () => void; onGuardado: () => void }) {
  const [f, setF] = useState<Borrador>(b);
  const [guardando, setGuardando] = useState(false);
  const opciones = f.opciones.split("\n").map((o) => o.trim()).filter(Boolean);
  const valido = f.pregunta.trim().length >= 5 && (f.tipo !== "opciones" || (opciones.length >= 2 && opciones.length <= 8));
  const guardar = async () => {
    setGuardando(true);
    const ok = await guardarEncuesta({ id: f.id, pregunta: f.pregunta, ayuda: f.ayuda || null, tipo: f.tipo, opciones, activa: f.activa, orden: f.orden });
    setGuardando(false);
    if (!ok) return void toast.error("No se pudo guardar.");
    toast.success("Guardada."); onGuardado();
  };
  return (
    <Tarjeta titulo={f.id ? "Editar pregunta" : "Nueva pregunta"} ayuda="Corta y fácil: que se conteste en 10 segundos. Nunca pidas nombres de personas ni datos de contacto." className="border-primary">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="md:col-span-2"><span className={rotulo}>Pregunta</span><input value={f.pregunta} onChange={(e) => setF({ ...f, pregunta: e.target.value })} maxLength={160} className={campo} placeholder="¿…?" /></label>
        <label className="md:col-span-2"><span className={rotulo}>Ayuda (opcional)</span><input value={f.ayuda} onChange={(e) => setF({ ...f, ayuda: e.target.value })} maxLength={160} className={campo} placeholder="Ej.: Solo el nombre de la empresa." /></label>
        <label><span className={rotulo}>Tipo de respuesta</span>
          <select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as Borrador["tipo"] })} className={campo}>
            <option value="opciones">Escoger entre opciones</option>
            <option value="empresa">Escribir un nombre de empresa</option>
            <option value="salario">Sueldo esperado (área, puesto y monto)</option>
          </select>
        </label>
        <label><span className={rotulo}>Orden (menor sale primero)</span><input type="number" value={f.orden} onChange={(e) => setF({ ...f, orden: Number(e.target.value) || 0 })} className={campo} /></label>
        {f.tipo === "opciones" && (
          <label className="md:col-span-2"><span className={rotulo}>Opciones (una por línea, de 2 a 8)</span>
            <textarea value={f.opciones} onChange={(e) => setF({ ...f, opciones: e.target.value })} rows={5} className={campo} />
            {f.id && <span className="mt-1 block text-xs text-[#9a6b00]">Ojo: si cambias el texto de una opción, las respuestas viejas a esa opción dejan de contarse.</span>}
          </label>
        )}
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.activa} onChange={(e) => setF({ ...f, activa: e.target.checked })} className="size-4" /> Abierta (sale en la página)</label>
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" disabled={!valido || guardando} onClick={() => void guardar()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white disabled:opacity-50">{guardando && <Loader2 className="size-4 animate-spin" />} Guardar</button>
        <button type="button" onClick={onCerrar} className="h-10 rounded-xl border border-border px-4 text-sm font-semibold">Cancelar</button>
      </div>
    </Tarjeta>
  );
}

/* ───────── Duelo de empresas (16 dic 2026) ───────── */
type DueloAdminDatos = { votos: number; personas: number; semana: number; empresas: { id: number; nombre: string; sector: string; activa: boolean; puntos: number; duelos: number; victorias: number }[] };

export function DueloAdmin() {
  const [d, setD] = useState<DueloAdminDatos | null>(null);
  const [nuevo, setNuevo] = useState({ nombre: "", sector: "Comercio" });
  const [todas, setTodas] = useState(false);
  const cargar = useCallback(async () => {
    const { data, error } = await supabase.rpc("duelo_admin" as never);
    if (error) return void toast.error("No se pudo leer el Duelo.");
    setD(data as unknown as DueloAdminDatos);
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);
  if (!d) return null;

  const alternar = async (id: number, activa: boolean) => {
    const { error } = await supabase.from("duelo_empresas" as never).update({ activa } as never).eq("id", id);
    if (error) return void toast.error("No se pudo cambiar.");
    void cargar();
  };
  const agregar = async () => {
    const nombre = nuevo.nombre.trim();
    if (nombre.length < 2) return;
    const { error } = await supabase.from("duelo_empresas" as never).insert({ nombre, sector: nuevo.sector } as never);
    if (error) return void toast.error(error.code === "23505" ? "Esa empresa ya está en el Duelo." : "No se pudo agregar.");
    toast.success("Agregada al Duelo."); setNuevo({ ...nuevo, nombre: "" }); void cargar();
  };
  const lista = todas ? d.empresas : d.empresas.slice(0, 12);

  return (
    <Tarjeta titulo="⚡ Duelo de empresas" ayuda="Dos empresas, la gente toca en cuál prefiere trabajar. El ranking se publica solo en /duelo al llegar a 100 duelos de 8 personas.">
      <div className="grid grid-cols-3 gap-3">
        <Kpi titulo="Duelos" valor={d.votos.toLocaleString("es-DO")} tono={d.votos >= 100 ? "bien" : "normal"} nota={d.votos < 100 ? `faltan ${100 - d.votos} para el ranking` : d.personas < PERSONAS_MINIMO ? "ya alcanzan para el ranking" : "ranking publicado"} />
        <Kpi titulo="Personas" valor={d.personas} nota={d.personas < PERSONAS_MINIMO ? `faltan ${PERSONAS_MINIMO - d.personas} para el ranking` : undefined} />
        <Kpi titulo="Esta semana" valor={d.semana} />
      </div>
      <div className="mt-4 overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className={rotulo}><th className="py-1.5 text-left">#</th><th className="text-left">Empresa</th><th className="text-left">Sector</th><th className="text-right">Puntos</th><th className="text-right">Gana</th><th className="text-right">Duelos</th><th className="text-right">En juego</th></tr></thead>
        <tbody>{lista.map((e, i) => (
          <tr key={e.id} className={`border-t border-border ${e.activa ? "" : "opacity-50"}`}>
            <td className="py-1.5 tabular-nums">{i + 1}</td><td className="font-semibold">{e.nombre}</td><td className="text-muted-foreground">{e.sector}</td>
            <td className="text-right tabular-nums">{e.puntos}</td><td className="text-right tabular-nums">{e.duelos ? `${Math.round((100 * e.victorias) / e.duelos)} %` : "—"}</td><td className="text-right tabular-nums">{e.duelos}</td>
            <td className="text-right"><input type="checkbox" checked={e.activa} onChange={(ev) => void alternar(e.id, ev.target.checked)} aria-label={`${e.nombre} en juego`} className="size-4" /></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" onClick={() => setTodas(!todas)} className="mt-2 text-sm font-bold text-primary hover:underline">{todas ? "Ver menos" : `Ver las ${d.empresas.length}`}</button>
      <div className="mt-4 flex flex-wrap items-end gap-2">
        <label className="min-w-[14rem] flex-1"><span className={rotulo}>Agregar empresa al Duelo</span><input value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} maxLength={60} placeholder="Nombre corto y conocido" className={campo} /></label>
        <label><span className={rotulo}>Sector</span><select value={nuevo.sector} onChange={(e) => setNuevo({ ...nuevo, sector: e.target.value })} className={campo}>
          {["Banca", "Seguros", "Telecom", "Consumo", "Comercio", "Turismo", "Energía y minería", "Industria", "Servicios", "Salud", "Estado", "Tecnología", "Logística", "Restaurantes"].map((s) => <option key={s}>{s}</option>)}
        </select></label>
        <button type="button" onClick={() => void agregar()} className="h-10 rounded-xl bg-primary px-4 text-sm font-bold text-white">Agregar</button>
      </div>
    </Tarjeta>
  );
}
