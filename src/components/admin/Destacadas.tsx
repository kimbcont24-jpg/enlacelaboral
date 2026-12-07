import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, ExternalLink, Home, Loader2, Search, Sparkles, Star, X } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { MAX_TARJETAS, esAliada, useGuardarPortada, usePortada } from "@/lib/portada";
import { SELECT, rowToVacante, useVacantes, type Vacante, type VacanteRow } from "@/lib/vacantes";
import { Tarjeta, campo } from "@/components/admin/comun";

/**
 * Admin → Vacantes → Destacadas. Un solo lugar para manejar las vacantes destacadas:
 * ver cuáles están y cuántos días les quedan, alargar, quitar, ponerlas al inicio de la página
 * y destacar otras en dos toques (buscar → elegir días). Al vencer se quitan solas (robot cada hora).
 */

const DIAS = [7, 15, 30] as const;
/** Más de esto y ya «destacada» no destaca: se avisa, pero no se bloquea. */
const RECOMENDADO = 8;

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-DO", { weekday: "short", day: "numeric", month: "short" });
const quedan = (iso?: string) => (iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5)) : 0);
const enDias = (d: number, desde = Date.now()) => new Date(desde + d * 864e5).toISOString();

export function Destacadas() {
  const qc = useQueryClient();
  const { jobs } = useVacantes();
  const { config, aliadasAMano } = usePortada();
  const guardarPortada = useGuardarPortada();
  const [lista, setLista] = useState<Vacante[] | null>(null);
  const [buscar, setBuscar] = useState("");
  const [dias, setDias] = useState<number>(15);
  const [ocupado, setOcupado] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    const { data, error } = await supabase.from("vacantes").select(SELECT).eq("destacada", true).eq("estado", "publicada").order("destacada_hasta", { ascending: true });
    if (error) toast.error("No se pudieron cargar las destacadas.");
    setLista(((data ?? []) as unknown as VacanteRow[]).map(rowToVacante).filter((v) => v.destacada));
  }, []);
  useEffect(() => void cargar(), [cargar]);

  const cambiar = async (v: Vacante, cambios: { destacada: boolean; destacada_hasta: string | null }, aviso: string) => {
    setOcupado(v.id);
    const { error } = await supabase.from("vacantes").update(cambios).eq("id", v.id);
    // Si se quita el destacado, también sale del inicio de la página.
    if (!error && !cambios.destacada && config.fijas.includes(v.id)) await guardarPortada({ ...config, fijas: config.fijas.filter((x) => x !== v.id) });
    setOcupado(null);
    if (error) return void toast.error("No se pudo guardar. Intenta otra vez.");
    toast.success(aviso);
    await cargar();
    await qc.invalidateQueries({ queryKey: ["vacantes"] });
  };

  const destacar = (v: Vacante, d = dias) => cambiar(v, { destacada: true, destacada_hasta: enDias(d) }, `Destacada ${d} días: sale arriba hasta el ${fecha(enDias(d))}.`);
  const alargar = (v: Vacante) => {
    const base = Math.max(Date.now(), v.destacadaHasta ? new Date(v.destacadaHasta).getTime() : 0);
    return cambiar(v, { destacada: true, destacada_hasta: enDias(7, base) }, `7 días más: hasta el ${fecha(enDias(7, base))}.`);
  };
  const quitar = (v: Vacante) => cambiar(v, { destacada: false, destacada_hasta: null }, "Ya no está destacada.");

  const alInicio = async (v: Vacante) => {
    const esta = config.fijas.includes(v.id);
    if (!esta && config.fijas.length >= MAX_TARJETAS) return void toast.error(`El inicio solo tiene ${MAX_TARJETAS} tarjetas. Quita una primero.`);
    setOcupado(v.id);
    const ok = await guardarPortada({ ...config, fijas: esta ? config.fijas.filter((x) => x !== v.id) : [...config.fijas, v.id] });
    setOcupado(null);
    if (ok) toast.success(esta ? "Quitada del inicio de la página." : "Puesta en las tarjetas grandes del inicio."); else toast.error("No se pudo guardar.");
  };

  const ids = useMemo(() => new Set((lista ?? []).map((v) => v.id)), [lista]);
  const q = buscar.trim().toLowerCase();
  const encontradas = q.length < 2 ? [] : jobs.filter((j) => !ids.has(j.id) && `${j.titulo} ${j.empresa} ${j.provincia}`.toLowerCase().includes(q)).slice(0, 10);
  // Sugeridas: de empresas aliadas, con salario y de esta semana, una por empresa.
  const sugeridas = useMemo(() => {
    const vistas = new Set<string>();
    return jobs
      .filter((j) => !ids.has(j.id) && esAliada(j, aliadasAMano) && j.salarioMin > 0 && Date.now() - new Date(j.creado).getTime() < 7 * 864e5)
      .filter((j) => (vistas.has(j.empresa) ? false : (vistas.add(j.empresa), true)))
      .slice(0, 4);
  }, [jobs, ids, aliadasAMano]);

  if (!lista) return <div className="flex justify-center py-10"><Loader2 className="size-5 animate-spin text-primary" /></div>;

  const boton = "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-semibold hover:border-primary hover:text-primary disabled:opacity-50";
  const filaVacante = (v: Vacante, derecha: React.ReactNode) => (
    <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{v.titulo}</p>
        <p className="truncate text-xs text-muted-foreground">{[v.empresa, v.provincia, v.salario].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">{derecha}</div>
    </li>
  );

  return (
    <div className="space-y-5">
      <Tarjeta>
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid size-12 place-items-center rounded-2xl bg-[#ffd84d] text-[#3d2f00]"><Star className="size-6 fill-current" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-extrabold tabular-nums">{lista.length} destacada{lista.length === 1 ? "" : "s"} ahora</p>
            <p className="text-sm text-muted-foreground">Salen primero en /vacantes con borde amarillo. Al llegar su fecha se quitan solas, no tienes que acordarte.</p>
          </div>
        </div>
        {lista.length > RECOMENDADO && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Tienes más de {RECOMENDADO}. Cuando casi todo está destacado, nada destaca: deja solo las que de verdad quieres empujar.</p>}
      </Tarjeta>

      <Tarjeta titulo="Destacar una vacante" ayuda="1) Elige cuántos días. 2) Búscala. 3) Toca «Destacar». Listo.">
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Días destacada">
          <span className="mr-1 text-sm font-semibold">Por:</span>
          {DIAS.map((d) => (
            <button key={d} type="button" role="radio" aria-checked={dias === d} onClick={() => setDias(d)} className={`h-9 rounded-full border px-4 text-sm font-bold ${dias === d ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary"}`}>{d} días</button>
          ))}
          <span className="text-xs text-muted-foreground">hasta el {fecha(enDias(dias))}</span>
        </div>
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 mt-0.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Escribe el puesto o la empresa (ej.: CSP Chiller, cajera)…" className={`${campo} pl-9`} />
        </div>
        {q.length >= 2 && (
          encontradas.length ? (
            <ul className="mt-2 divide-y divide-border">
              {encontradas.map((v) => filaVacante(v, <button type="button" disabled={ocupado !== null} onClick={() => { void destacar(v); setBuscar(""); }} className="btn-aplicar inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-sm">{ocupado === v.id ? <Loader2 className="size-4 animate-spin" /> : <Star className="size-4" />} Destacar</button>))}
            </ul>
          ) : <p className="mt-2 text-sm text-muted-foreground">No encontré vacantes publicadas con «{buscar}».</p>
        )}
        {q.length < 2 && sugeridas.length > 0 && (
          <div className="mt-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Sparkles className="size-3.5" /> Sugeridas: aliadas con salario de esta semana</p>
            <ul className="mt-1 divide-y divide-border">
              {sugeridas.map((v) => filaVacante(v, <button type="button" disabled={ocupado !== null} onClick={() => void destacar(v)} className={boton}><Star className="size-4" /> Destacar {dias} días</button>))}
            </ul>
          </div>
        )}
      </Tarjeta>

      <Tarjeta titulo="Las que están destacadas" ayuda="Ordenadas por la que vence primero. «Al inicio» la pone además en las tarjetas grandes de la portada (máx. 3).">
        {lista.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No hay vacantes destacadas. Búscala arriba y destácala en un toque.</p>
        ) : (
          <ul className="divide-y divide-border">
            {lista.map((v) => {
              const n = quedan(v.destacadaHasta);
              const inicio = config.fijas.includes(v.id);
              return filaVacante(v, <>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${n <= 2 ? "bg-destructive/10 text-destructive" : "bg-[#ffd84d]/40 text-[#3d2f00]"}`} title={v.destacadaHasta ? `Hasta el ${fecha(v.destacadaHasta)}` : ""}>{n <= 0 ? "Vence hoy" : n === 1 ? "Queda 1 día" : `Quedan ${n} días`}</span>
                <button type="button" disabled={ocupado !== null} onClick={() => void alargar(v)} className={boton} title="Sumar 7 días"><CalendarPlus className="size-4" /> +7 días</button>
                <button type="button" disabled={ocupado !== null} onClick={() => void alInicio(v)} className={`${boton} ${inicio ? "border-primary bg-primary/10 text-primary" : ""}`} aria-pressed={inicio}><Home className="size-4" /> {inicio ? "En el inicio" : "Al inicio"}</button>
                <Link to="/vacantes/$id" params={{ id: v.id }} target="_blank" className={boton} aria-label={`Ver ${v.titulo}`}><ExternalLink className="size-4" /></Link>
                <button type="button" disabled={ocupado !== null} onClick={() => void quitar(v)} className={`${boton} hover:border-destructive hover:text-destructive`}>{ocupado === v.id ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />} Quitar</button>
              </>);
            })}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}
