/**
 * Buscador rápido (Ctrl/⌘ + K o «/»): ir a cualquier sección o hacer una acción sin buscar en menús.
 * En el admin (con `onVer`) también encuentra vacantes, empresas, candidatos y borradores de toda la base.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, Loader2, Search } from "lucide-react";

import { leerRecientes, useHallazgos, type RefFicha } from "@/lib/panel-admin";
import { cn } from "@/lib/utils";

export type Comando = { id: string; titulo: string; grupo: string; pistas?: string; aviso?: number; detalle?: string; accion: () => void };

const normal = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function Buscador({ abierto, onCerrar, comandos, onVer, onBorradores, ayuda }: { abierto: boolean; onCerrar: () => void; comandos: Comando[]; onVer?: (f: RefFicha) => void; onBorradores?: () => void; /** Qué se puede buscar aquí (el panel de empresas dice lo suyo). */ ayuda?: string }) {
  const [texto, setTexto] = useState("");
  const [sel, setSel] = useState(0);
  const entrada = useRef<HTMLInputElement>(null);

  // Espera a que dejes de escribir para no preguntar por cada letra.
  const [pregunta, setPregunta] = useState("");
  useEffect(() => { const t = setTimeout(() => setPregunta(texto), 220); return () => clearTimeout(t); }, [texto]);
  const hallazgos = useHallazgos(onVer && abierto ? pregunta : "");
  const buscando = !!onVer && texto.trim().length >= 2 && (hallazgos.isFetching || pregunta !== texto);

  const lista = useMemo(() => {
    const q = normal(texto.trim());
    if (!q) {
      const rec = onVer && abierto ? leerRecientes().map((r): Comando => ({ id: `rec-${r.tipo}-${r.ref}`, titulo: r.titulo, grupo: "Lo último que abriste", detalle: { vacante: "Vacante", empresa: "Empresa", persona: "Candidato" }[r.tipo], accion: () => onVer(r) })) : [];
      return [...rec, ...comandos];
    }
    const palabras = q.split(/\s+/);
    const h = onVer && pregunta.trim().length >= 2 ? hallazgos.data : undefined;
    const encontrados: Comando[] = h && onVer ? [
      ...h.empresas.map((e): Comando => ({ id: `e-${e.slug}`, titulo: e.nombre, grupo: "Empresas", detalle: `${e.vacantes} ${e.vacantes === 1 ? "vacante" : "vacantes"} · ${e.verificada ? "verificada" : e.cuenta ? "sin verificar" : "sin cuenta"}`, accion: () => onVer({ tipo: "empresa", ref: e.slug }) })),
      ...h.vacantes.map((v): Comando => ({ id: `v-${v.id}`, titulo: v.titulo, grupo: "Vacantes", detalle: [v.empresa, v.provincia, v.estado !== "publicada" ? (v.estado === "revision" ? "por aprobar" : v.estado) : null].filter(Boolean).join(" · "), accion: () => onVer({ tipo: "vacante", ref: v.id }) })),
      ...h.personas.map((p): Comando => ({ id: `p-${p.ref}`, titulo: p.nombre, grupo: "Candidatos", detalle: `${p.contacto}${p.banco ? " · Banco de Talento" : ""}`, accion: () => onVer({ tipo: "persona", ref: p.ref }) })),
      ...h.borradores.map((b): Comando => ({ id: `b-${b.id}`, titulo: b.titulo ?? "Sin título", grupo: "Borradores", detalle: b.empresa ?? undefined, accion: () => onBorradores?.() })),
    ] : [];
    const secciones = comandos.filter((c) => { const h = normal(`${c.titulo} ${c.grupo} ${c.pistas ?? ""}`); return palabras.every((p) => h.includes(p)); });
    return [...secciones.slice(0, encontrados.length ? 4 : undefined), ...encontrados];
  }, [texto, comandos, onVer, onBorradores, abierto, pregunta, hallazgos.data]);

  useEffect(() => { if (abierto) { setTexto(""); setSel(0); setTimeout(() => entrada.current?.focus(), 10); } }, [abierto]);
  useEffect(() => setSel(0), [texto]);

  if (!abierto) return null;
  const ejecutar = (c?: Comando) => { if (!c) return; onCerrar(); c.accion(); };
  const mover = (n: number) => { setSel(n); setTimeout(() => document.getElementById(`cmd-${lista[n]?.id}`)?.scrollIntoView({ block: "nearest" }), 0); };
  const tecla = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); mover(Math.min(lista.length - 1, sel + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); mover(Math.max(0, sel - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); ejecutar(lista[sel]); }
    else if (e.key === "Escape") onCerrar();
  };
  let grupoAnt = "";

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-primary/40 p-4 pt-[12vh] backdrop-blur-sm" onClick={onCerrar}>
      <div role="dialog" aria-modal="true" aria-label="Buscar en el panel" className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="size-5 text-muted-foreground" aria-hidden="true" />
          <input ref={entrada} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={tecla} placeholder={ayuda ?? (onVer ? "Busca una vacante, empresa, candidato o sección" : "¿Qué quieres hacer? Ej.: borradores, publicar, crm, pausar…")} className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none" role="combobox" aria-expanded="true" aria-controls="buscador-lista" aria-activedescendant={lista[sel] ? `cmd-${lista[sel]!.id}` : undefined} />
          {buscando && <Loader2 className="size-4 animate-spin text-primary" aria-label="Buscando" />}
          <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">Esc</kbd>
        </div>
        <ul id="buscador-lista" role="listbox" className="max-h-[55vh] overflow-y-auto p-2">
          {lista.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">{buscando ? "Buscando…" : hallazgos.isError ? "No pude buscar ahora. Intenta otra vez." : `Nada con «${texto}».`}</li>}
          {lista.map((c, i) => {
            const cabecera = c.grupo !== grupoAnt; grupoAnt = c.grupo;
            return (
              <li key={c.id} role="presentation">
                {cabecera && <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{c.grupo}</p>}
                <button id={`cmd-${c.id}`} role="option" aria-selected={i === sel} type="button" onMouseEnter={() => setSel(i)} onClick={() => ejecutar(c)} className={cn("flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm", i === sel ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                  <span className="min-w-0"><span className="block truncate font-semibold">{c.titulo}</span>{c.detalle && <span className={cn("block truncate text-xs", i === sel ? "opacity-80" : "text-muted-foreground")}>{c.detalle}</span>}</span>
                  <span className="flex items-center gap-2">
                    {!!c.aviso && <span className="grid min-w-5 place-items-center rounded-full bg-destructive px-1.5 text-[11px] font-bold text-white">{c.aviso}</span>}
                    {i === sel && <CornerDownLeft className="size-4 opacity-70" aria-hidden="true" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">↑ ↓ para moverte · Enter para abrir · Ctrl K desde cualquier parte del panel</p>
      </div>
    </div>
  );
}
