import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, CheckSquare, Columns3, Download, List, MoreHorizontal, Search, X } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnPrimario, campoLista, campoPanel, EtapaPill, Estrellas, hoja, Menu, Pestanas, Persona, Titulo, TOPE, useGrande, Vacio } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { Ficha } from "@/components/panel/Ficha";
import { leerAplicacion, quienEs, type Aplicacion } from "@/components/panel/Hoja";
import { insigniaDelPuesto, nombrePrueba, propias, useInsigniasVerificadas } from "@/lib/insignias-panel";
import { NIVEL_TXT } from "@/lib/insignias-datos";
import { nota1 } from "@/lib/evaluacion";
import { claveContacto, cuandoEs, descargarCsv, estadoVacante, ETAPAS, etapaDe, evaluacionDe, horaCorta, motivoDe, type Candidato, type Etapa } from "@/lib/panel";
import { textoRespuesta } from "@/lib/preguntas";
import { useAhora } from "@/lib/reloj";
import { avisoDe, seLoDijo, sinRespuesta } from "@/lib/respuestas";
import { hace } from "@/lib/vacantes";

const Tablero = lazy(() => import("@/components/panel/Tablero").then((m) => ({ default: m.Tablero })));

type Orden = "recientes" | "antiguas" | "coincidencia" | "filtros" | "puntaje" | "insignias";
type Cambiar = (x: { c?: string; e?: Etapa | ""; v?: string }, replace?: boolean) => void;
const VISTA = "panel-candidatos-vista";

/**
 * Candidatos como un correo: la lista a la izquierda y la persona completa a la derecha. Al decidir, pasa sola a la siguiente.
 * La ficha se lee con la rueda normal de la página y la lista se queda al lado, a la vista: funciona igual en una laptop bajita.
 * En celular se ve la lista y, al tocar a alguien, su ficha a pantalla completa. Las entrevistas son una pestaña más, por día.
 */
export function Candidatos({ seleccion, sinPestana, cambiar }: { seleccion?: string; sinPestana: boolean; cambiar: Cambiar }) {
  const p = usePanel();
  const grande = useGrande();
  const ahora = useAhora();
  const { vacante, etapa } = p.filtro;
  const [q, setQ] = useState("");
  const [orden, setOrden] = useState<Orden>("recientes");
  const [soloInsignia, setSoloInsignia] = useState(false);
  const [sel, setSel] = useState<Set<string> | null>(null);
  const [vista, setVista] = useState<"lista" | "tablero">(() => { try { return localStorage.getItem(VISTA) === "tablero" ? "tablero" : "lista"; } catch { return "lista"; } });
  const ponerVista = (v: "lista" | "tablero") => { setVista(v); setSel(null); cambiar({ c: undefined }, true); try { localStorage.setItem(VISTA, v); } catch { /* sin almacenamiento */ } };
  const tablero = vista === "tablero" && grande;
  const insignias = useInsigniasVerificadas(p.candidatos);

  // Al entrar se queda en la pestaña con la que abrió: si termina de revisar, ve «Estás al día» y no salta a otra lista.
  useEffect(() => { if (sinPestana) cambiar({ e: etapa }, true); }, [sinPestana]); // eslint-disable-line react-hooks/exhaustive-deps

  const { candidatos, vacante: porId, vacantes } = p;
  // Se lee cada aplicación una sola vez.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const leidas = useMemo(() => new Map(candidatos.map((c) => [c.id, leerAplicacion(c, porId(c.vacante_id))])), [candidatos, vacantes]);
  const repetidos = useMemo(() => { const n = new Map<string, number>(); for (const c of candidatos) { const k = claveContacto(c.contacto); if (k) n.set(k, (n.get(k) ?? 0) + 1); } return n; }, [candidatos]);

  const conInsignia = candidatos.filter((c) => (!vacante || c.vacante_id === vacante) && propias(insignias.get(c.id)).length > 0).length;
  const base = useMemo(() => {
    const palabras = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return candidatos.filter((c) => (!vacante || c.vacante_id === vacante)
      && (!soloInsignia || propias(insignias.get(c.id)).length > 0)
      && (!palabras.length || ((t) => palabras.every((w) => t.includes(w)))(`${c.nombre} ${c.contacto} ${c.mensaje ?? ""} ${c.nota ?? ""} ${p.puesto(c.vacante_id)}`.toLowerCase())));
  }, [candidatos, vacante, q, soloInsignia, insignias, p]);

  const ordenar = useCallback((xs: Candidato[]) => {
    const peso: Record<Orden, (c: Candidato) => number> = {
      recientes: () => 0, antiguas: () => 0,
      coincidencia: (c) => { const k = leidas.get(c.id)?.k; return k ? k.ok.length / k.total : -1; },
      filtros: (c) => { const f = leidas.get(c.id)?.f; return f ? f.ok / f.total : -1; },
      puntaje: (c) => evaluacionDe(c)?.media ?? c.puntaje ?? 0,
      insignias: (c) => { const l = propias(insignias.get(c.id)); return (insigniaDelPuesto(l, porId(c.vacante_id)) ? 10 : 0) + l.reduce((n, i) => n + (i.nivel === "destacado" ? 2 : 1), 0); },
    };
    const f = peso[orden];
    return [...xs].sort((a, b) => f(b) - f(a) || (orden === "antiguas" ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at)));
  }, [orden, leidas, insignias, porId]);

  const lista = useMemo(() => {
    const xs = base.filter((c) => !etapa || c.etapa === etapa);
    // Entrevistas: primero las que ya pasaron y esperan decisión, luego por fecha, al final las que no tienen día.
    if (etapa === "entrevista") return [...xs].sort((a, b) => (a.entrevista_at ?? "9").localeCompare(b.entrevista_at ?? "9"));
    return ordenar(xs);
  }, [base, etapa, ordenar]);

  const elegido = candidatos.find((c) => c.id === seleccion);
  const actual = elegido ?? (grande ? lista[0] : undefined);

  // La lista mide lo que queda libre de pantalla y crece al bajar; la ficha llega por lo menos hasta el borde de abajo.
  const zona = useRef<HTMLDivElement>(null);
  const hay = candidatos.length > 0;
  useLayoutEffect(() => {
    const el = zona.current;
    if (!el || !grande) return;
    let raf = 0;
    const medir = () => {
      raf = 0;
      const y = el.getBoundingClientRect().top;
      el.style.setProperty("--hueco", `${Math.round(y + window.scrollY + 20)}px`);
      el.style.setProperty("--lista", `${Math.max(220, Math.round(window.innerHeight - Math.max(TOPE, y) - 20))}px`);
    };
    const pedir = () => { if (!raf) raf = requestAnimationFrame(medir); };
    medir();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", pedir); window.removeEventListener("resize", pedir); };
  }, [grande, tablero, hay]);
  // La persona abierta siempre se ve en la lista (al llegar desde otra pantalla o al moverse con el teclado).
  useEffect(() => {
    const li = document.getElementById(`p-${actual?.id}`), ul = li?.parentElement;
    if (!grande || !li || !ul) return;
    const a = li.getBoundingClientRect(), b = ul.getBoundingClientRect();
    if (a.top < b.top) ul.scrollTop -= b.top - a.top; else if (a.bottom > b.bottom) ul.scrollTop += a.bottom - b.bottom;
  }, [actual?.id, grande, tablero]);

  const decidir = useCallback((c: Candidato, e: Etapa) => {
    if (e === "entrevista" && !c.entrevista_at) return p.agendar(c);
    const i = lista.findIndex((x) => x.id === c.id);
    const sigue = etapa ? lista[i + 1] ?? lista[i - 1] : c;
    void p.mover(c, e);
    cambiar({ c: sigue?.id }, true);
  }, [p, lista, etapa, cambiar]);

  // Teclado en computadora: arriba y abajo para moverse; en «Por revisar», izquierda y derecha para decidir.
  const teclas = useRef<(e: KeyboardEvent) => void>(() => undefined);
  teclas.current = (e) => {
    const t = e.target as HTMLElement | null;
    if (!grande || tablero || !actual || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('[aria-modal="true"],[role="menu"]') || (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.closest('[role="tablist"]')))) return;
    const i = lista.findIndex((x) => x.id === actual.id);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (t?.closest("article")) return; // leyendo la ficha: las flechas la desplazan
      const n = lista[i + (e.key === "ArrowDown" ? 1 : -1)];
      if (n) { e.preventDefault(); cambiar({ c: n.id }, true); }
    } else if (actual.etapa === "nuevo" && etapa === "nuevo" && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      e.preventDefault();
      decidir(actual, e.key === "ArrowRight" ? "revision" : "descartado");
    }
  };
  useEffect(() => { const f = (e: KeyboardEvent) => teclas.current(e); window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, []);

  const exportar = (cs: Candidato[]) => {
    descargarCsv(`candidatos-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Nombre", "Contacto", "Vacante", "Paso", "Por qué no siguió", "Calificación", "Resultado de la entrevista", "Impresión en la entrevista", "Insignias", "Aplicó", "Entrevista", "Nota", "Respuestas", "Mensaje y CV"],
      ...cs.map((c) => [c.nombre, c.contacto, p.puesto(c.vacante_id), etapaDe(c.etapa).corto, motivoDe(c) ?? "", c.puntaje ?? "", evaluacionDe(c)?.media ?? "", evaluacionDe(c)?.opinion ?? "", propias(insignias.get(c.id)).map((i) => `${nombrePrueba(i.prueba)} (${NIVEL_TXT[i.nivel]})`).join("; "), new Date(c.created_at).toLocaleDateString("es-DO"), c.entrevista_at ? new Date(c.entrevista_at).toLocaleString("es-DO") : "", c.nota ?? "", (c.respuestas ?? []).map((r) => `${r.texto} ${textoRespuesta(r)}`).join(" | "), c.mensaje ?? ""]),
    ]);
    toast.success(`Descargamos ${cs.length === 1 ? "1 persona" : `${cs.length} personas`}. Ábrelo con Excel.`);
  };
  // Comparar pide de dos a cuatro personas de la misma vacante.
  const elegidas = sel ? candidatos.filter((c) => sel.has(c.id)) : [];
  const sePuedeComparar = elegidas.length > 1 && elegidas.length <= 4 && new Set(elegidas.map((c) => c.vacante_id)).size === 1;
  const moverVarios = (e: Etapa) => { const cs = candidatos.filter((c) => sel?.has(c.id)); setSel(null); void p.moverVarios(cs, e); };

  if (!candidatos.length) {
    const abierta = vacantes.find((v) => estadoVacante(v).id === "activa");
    return (
      <>
        <Titulo titulo="Candidatos" />
        <Vacio titulo="Aquí te llegan las personas que aplican" texto={abierta ? "Cada una llega con su contacto, su CV y lo que le preguntaste. Comparte tu vacante para que aplique más gente." : "Publica una vacante gratis y las personas aplican desde Enlace. Cada una te llega aquí con su contacto y su CV."}>
          {abierta ? <button type="button" onClick={() => p.compartir(abierta)} className={btnPrimario}>Compartir «{abierta.titulo}»</button> : <button type="button" onClick={() => p.ir("publicar")} className={btnPrimario}>Publicar una vacante</button>}
        </Vacio>
      </>
    );
  }

  const cuenta = (e: Etapa) => base.filter((c) => c.etapa === e).length;
  const pestanas = [...ETAPAS.map((e) => ({ id: e.id as Etapa | "", t: e.label as string, n: cuenta(e.id), alerta: e.id === "nuevo" })), { id: "" as const, t: "Todos", n: base.length }];
  const conCandidatos = vacantes.filter((v) => candidatos.some((c) => c.vacante_id === v.id));

  return (
    <>
      <div className="mb-3 grid items-center gap-2.5 sm:grid-cols-2 lg:flex">
        <h1 className="font-display text-[1.45rem] font-extrabold tracking-tight sm:col-span-2 sm:text-[1.6rem] lg:mr-auto">Candidatos</h1>
        {conCandidatos.length > 1 && (
          <select value={vacante} onChange={(e) => cambiar({ v: e.target.value, c: undefined })} aria-label="Vacante" className={`${campoLista} font-semibold lg:!h-11 lg:w-64`}>
            <option value="">Todas las vacantes</option>
            {conCandidatos.map((v) => <option key={v.id} value={v.id}>{v.titulo} ({candidatos.filter((c) => c.vacante_id === v.id).length})</option>)}
          </select>
        )}
        <label className="relative block lg:w-72">
          <span className="sr-only">Buscar por nombre, teléfono o una palabra del CV</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre o palabra del CV" className={`${campoPanel} pl-11 pr-11 lg:!h-11`} />
          {q && <button type="button" onClick={() => setQ("")} aria-label="Borrar la búsqueda" className="absolute right-0 top-0 grid h-full w-11 place-items-center text-muted-foreground"><X className="size-5" /></button>}
        </label>
      </div>

      <div className="flex items-end">
        {tablero ? <div className="flex min-h-12 flex-1 flex-wrap items-center gap-x-5 border-b border-border text-[15px]"><p className="text-muted-foreground">Arrastra a cada persona a su próximo paso.</p><button type="button" onClick={() => ponerVista("lista")} className="min-h-11 font-bold text-[#1557c4] underline-offset-4 hover:underline">Volver a la lista</button></div>
        : <div className="min-w-0 flex-1"><Pestanas etiqueta="En qué paso está cada persona" opciones={pestanas} activa={etapa} onCambio={(e) => { setSel(null); cambiar({ e, c: undefined }); }} /></div>}
        <Menu etiqueta="Ordenar y más opciones" className="hidden shrink-0 border-b border-border pb-0.5 pl-2 sm:block"
          claseBoton="grid size-11 place-items-center rounded-xl hover:bg-[#14213a]/[0.06]"
          boton={<MoreHorizontal className="size-6" aria-hidden="true" />}
          grupos={[
            [{ t: tablero ? "Ver como lista" : "Ver como tablero", d: tablero ? "La persona completa al lado" : "Columnas para arrastrar", I: tablero ? List : Columns3, f: () => ponerVista(tablero ? "lista" : "tablero") }, ...(tablero ? [] : [{ t: "Elegir varias personas", d: "Para compararlas, moverlas o descargarlas", I: CheckSquare, f: () => setSel(new Set()) }])],
            [{ t: "Descargar para Excel", I: Download, f: () => exportar(tablero ? base : lista) }],
          ]} />
      </div>

      {tablero ? (
        <Suspense fallback={null}><Tablero base={ordenar(base)} leidas={leidas} insignias={insignias} /></Suspense>
      ) : (
        <div ref={zona} className="mt-3 lg:grid lg:grid-cols-[minmax(19rem,23.5rem)_minmax(0,1fr)] lg:items-start lg:gap-4">
          <div className="flex flex-col lg:sticky lg:top-20 lg:max-h-(--lista)">
            {sel ? (
              <div className="mb-2 flex shrink-0 flex-wrap items-center gap-x-5 text-[15px]" role="toolbar" aria-label="Acciones para las personas elegidas">
                <label className="flex min-h-10 items-center gap-2.5 font-bold"><input type="checkbox" className="size-5 accent-[#1d6ff2]" checked={lista.length > 0 && lista.every((c) => sel.has(c.id))} onChange={(e) => setSel(new Set(e.target.checked ? lista.map((c) => c.id) : []))} /> {sel.size === 0 ? "Elegir a todas" : sel.size === 1 ? "1 elegida" : `${sel.size} elegidas`}</label>
                <button type="button" onClick={() => setSel(null)} className="ml-auto min-h-10 font-bold text-muted-foreground hover:underline">Cancelar</button>
                {sel.size > 0 && <div className="flex w-full flex-wrap gap-x-5">
                  {etapa !== "revision" && <button type="button" onClick={() => moverVarios("revision")} className="min-h-10 font-bold text-[#1557c4] hover:underline">Me interesan</button>}
                  {etapa !== "descartado" && <button type="button" onClick={() => moverVarios("descartado")} className="min-h-10 font-bold text-destructive hover:underline">Descartar</button>}
                  {etapa === "descartado" && <button type="button" onClick={() => { const xs = elegidas.map((c) => c.id); setSel(null); p.responder(xs, { tipo: "descartado" }); }} className="min-h-10 font-bold text-[#1557c4] hover:underline">{elegidas.length === 1 ? "Responderle" : "Responderles"}</button>}
                  {sePuedeComparar && <button type="button" onClick={() => p.comparar(elegidas.map((c) => c.id))} className="min-h-10 font-bold text-[#1557c4] hover:underline">Comparar</button>}
                  <button type="button" onClick={() => exportar(elegidas)} className="min-h-10 font-bold text-[#1557c4] hover:underline">Descargar</button>
                </div>}
              </div>
            ) : lista.length > 1 && etapa !== "entrevista" && (
              <div className="mb-2 flex min-h-10 flex-wrap items-center justify-between gap-2">
                <label className="flex items-center text-[15px] text-muted-foreground">
                  <span className="sr-only">Ordenar</span>
                  <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} className="-ml-1 min-h-10 max-w-full cursor-pointer rounded-lg bg-transparent pr-1 font-semibold text-foreground/80 outline-none focus-visible:ring-2 focus-visible:ring-[#1d6ff2]">
                    <option value="recientes">Primero las más recientes</option>
                    <option value="antiguas">Primero las que más esperan</option>
                    <option value="coincidencia">Primero las que más cumplen</option>
                    {candidatos.some((c) => c.respuestas?.length) && <option value="filtros">Primero las que responden lo que buscas</option>}
                    <option value="puntaje">Primero las mejor calificadas</option>
                    {conInsignia > 0 && <option value="insignias">Primero las que tienen insignia</option>}
                  </select>
                </label>
                {conInsignia > 0 && <button type="button" aria-pressed={soloInsignia} onClick={() => setSoloInsignia((x) => !x)} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold ${soloInsignia ? "bg-[#5B39F9] text-white" : "bg-[#5B39F9]/10 text-[#3d22c9]"}`}><BadgeCheck className="size-4" aria-hidden="true" /> Con insignia {conInsignia}</button>}
              </div>
            )}

            {etapa === "descartado" && !sel && <NoLoSaben xs={lista.filter((c) => sinRespuesta(c, p.respuestas, ahora))} />}
            {lista.length === 0 ? <SinNadie etapa={etapa} filtrando={!!q || !!vacante || soloInsignia} onLimpiar={() => { setQ(""); setSoloInsignia(false); cambiar({ v: "", c: undefined }); }} cambiar={cambiar} /> : (
              <ul className={`${hoja} divide-y divide-border overflow-hidden lg:min-h-0 lg:overflow-y-auto`}>
                {lista.map((c, i) => {
                  const dia = etapa === "entrevista" ? diaDe(c, ahora) : null;
                  const antes = etapa === "entrevista" && i > 0 ? diaDe(lista[i - 1]!, ahora) : null;
                  return (
                    <li key={c.id} id={`p-${c.id}`}>
                      {dia && dia !== antes && <p className={`px-4 pb-1 pt-3 text-sm font-bold first-letter:uppercase ${dia === PASADAS ? "text-[#5c4600]" : "text-muted-foreground"}`}>{dia}</p>}
                      <Fila c={c} a={leidas.get(c.id)!} activa={grande && c.id === actual?.id} conVacante={!vacante && conCandidatos.length > 1} conEtapa={!etapa} ahora={ahora}
                        insignia={propias(insignias.get(c.id)).length > 0} repetida={(repetidos.get(claveContacto(c.contacto)) ?? 1) > 1}
                        marcada={sel ? sel.has(c.id) : undefined}
                        onClick={() => (sel ? setSel((s) => { const n = new Set(s); if (!n.delete(c.id)) n.add(c.id); return n; }) : cambiar({ c: c.id }, grande))} />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {grande && <div className={`${hoja} overflow-clip`}>{actual ? <Ficha c={actual} lista={lista} onDecidir={decidir} onAbrir={(id) => cambiar({ c: id }, true)} /> : <div className="grid min-h-[calc(100dvh-var(--hueco,15rem))] place-items-center p-8 text-center text-muted-foreground"><p>Elige a una persona de la lista para ver su información.</p></div>}</div>}
        </div>
      )}

      {tablero && elegido && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button type="button" tabIndex={-1} aria-label="Cerrar" onClick={() => cambiar({ c: undefined }, true)} className="absolute inset-0 cursor-default bg-[#071a33]/45" />
          <div className="ficha-entra relative h-full w-full max-w-3xl"><Ficha c={elegido} lista={base.filter((c) => c.etapa === elegido.etapa)} onDecidir={(c, e) => { if (e === "entrevista" && !c.entrevista_at) p.agendar(c); else void p.mover(c, e); }} onAbrir={(id) => cambiar({ c: id }, true)} onCerrar={() => cambiar({ c: undefined }, true)} /></div>
        </div>
      )}
      {!grande && elegido && <div className="pnl-encima vista-entra fixed inset-0 z-50 bg-surface"><Ficha c={elegido} lista={lista} onDecidir={decidir} onAbrir={(id) => cambiar({ c: id }, true)} onCerrar={() => cambiar({ c: undefined }, true)} /></div>}
    </>
  );
}

const PASADAS = "Ya pasaron: decide si siguen";
function diaDe(c: Candidato, ahora: number): string {
  if (!c.entrevista_at) return "Sin fecha todavía";
  if (new Date(c.entrevista_at).getTime() < ahora - 36e5) return PASADAS;
  return cuandoEs(c.entrevista_at, ahora).split(" a las ")[0]!;
}

function Fila({ c, a, activa, conVacante, conEtapa, ahora, insignia, repetida, marcada, onClick }: { c: Candidato; a: Aplicacion; activa: boolean; conVacante: boolean; conEtapa: boolean; ahora: number; insignia: boolean; repetida: boolean; marcada?: boolean; onClick: () => void }) {
  const p = usePanel();
  const noCumple = a.f ? a.f.total - a.f.ok : 0;
  const resultado = evaluacionDe(c), motivo = motivoDe(c);
  const aviso = c.etapa === "descartado" ? avisoDe(c, p.respuestas) : undefined;
  const sabe = c.etapa !== "descartado" ? null : aviso?.estado === "enviada" || seLoDijo(c) ? "Ya lo sabe" : aviso?.estado === "programada" ? "Respuesta por salir" : sinRespuesta(c, p.respuestas, ahora) ? "No lo sabe" : null;
  return (
    <button type="button" onClick={onClick} aria-current={activa ? "true" : undefined} aria-pressed={marcada} className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${activa ? "bg-[#1d6ff2]/[0.09]" : marcada ? "bg-[#1d6ff2]/[0.06]" : "hover:bg-[#14213a]/[0.035]"}`}>
      {marcada === undefined ? <Persona nombre={c.nombre} /> : <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-full border-2 ${marcada ? "border-[#1d6ff2] bg-[#1d6ff2] text-white" : "border-[#14213a]/25"}`}>{marcada && <CheckSquare className="size-5" />}</span>}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-base font-bold">{c.nombre}</span>
          <span className="shrink-0 text-sm text-muted-foreground">{c.etapa === "entrevista" && c.entrevista_at ? horaCorta(c.entrevista_at) : hace(c.created_at, ahora).replace(/^hace /, "")}</span>
        </span>
        <span className={`block truncate text-[15px] ${a.cv ? "text-foreground/85" : "text-muted-foreground"}`}>{quienEs(a)}</span>
        {conVacante && <span className="block truncate text-sm text-muted-foreground">{p.puesto(c.vacante_id)}</span>}
        {(conEtapa || noCumple > 0 || insignia || c.puntaje || repetida || motivo || sabe) && (
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold">
            {conEtapa && <EtapaPill etapa={c.etapa} />}
            {noCumple > 0 && <span className="text-destructive">{noCumple === 1 ? "Una respuesta no es la que buscas" : `${noCumple} respuestas no son las que buscas`}</span>}
            {insignia && <span className="inline-flex items-center gap-1 text-[#3d22c9]"><BadgeCheck className="size-4" aria-hidden="true" /> Insignia</span>}
            {resultado ? <span className="text-[#5b21b6]">{nota1(resultado.media)} de 5 en la entrevista</span> : <Estrellas valor={c.puntaje} />}
            {sabe && <span className={sabe === "No lo sabe" ? "text-[#8a6500]" : "text-muted-foreground"}>{sabe}</span>}
            {motivo && <span className="text-muted-foreground">{motivo}</span>}
            {repetida && <span className="text-muted-foreground">Aplicó a más de una</span>}
          </span>
        )}
      </span>
    </button>
  );
}

/** Descartar no le dice nada a nadie: aquí se ve a cuántas personas les falta la respuesta y se les puede dar de una vez. */
function NoLoSaben({ xs }: { xs: Candidato[] }) {
  const p = usePanel();
  if (!xs.length) return null;
  return (
    <div className="mb-3 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2.5 rounded-2xl bg-[#ffd84d]/25 px-4 py-3">
      <p className="min-w-0 flex-1 basis-40 text-[15px] font-bold leading-snug text-[#3d2f00]">{xs.length === 1 ? "1 persona no sabe que no sigue" : `${xs.length} personas no saben que no siguen`}</p>
      <button type="button" onClick={() => p.responder(xs.map((c) => c.id), { tipo: "descartado" })} className={btnPrimario}>{xs.length === 1 ? "Responderle" : "Responderles"}</button>
    </div>
  );
}

/** Pestaña vacía: dice qué va ahí y ofrece el paso que toca. */
function SinNadie({ etapa, filtrando, onLimpiar, cambiar }: { etapa: Etapa | ""; filtrando: boolean; onLimpiar: () => void; cambiar: Cambiar }) {
  const p = usePanel();
  if (filtrando) return <Vacio titulo="Nadie coincide" texto="Prueba con otra palabra o mira todas las vacantes."><button type="button" onClick={onLimpiar} className={btnLinea}>Quitar los filtros</button></Vacio>;
  const interesan = p.candidatos.filter((c) => c.etapa === "revision").length;
  const abierta = p.vacantes.find((v) => estadoVacante(v).id === "activa");
  if (etapa === "nuevo") {
    return (
      <Vacio titulo="Estás al día" texto={interesan ? `Nadie espera tu respuesta. ${interesan === 1 ? "Tienes 1 persona que te interesa" : `Tienes ${interesan} personas que te interesan`}: el próximo paso es la entrevista.` : "Nadie espera tu respuesta. Cuando alguien aplique, aparece aquí."}>
        {interesan > 0 ? <button type="button" onClick={() => cambiar({ e: "revision", c: undefined })} className={btnPrimario}>Ver a quienes te interesan</button> : abierta && <button type="button" onClick={() => p.compartir(abierta)} className={btnLinea}>Compartir una vacante</button>}
      </Vacio>
    );
  }
  const T: Record<string, [string, string]> = {
    revision: ["Todavía no marcas a nadie", "Cuando toques «Me interesa» en la ficha de una persona, la encuentras aquí."],
    entrevista: ["No hay entrevistas agendadas", "Abre a alguien que te interese y toca «Invitar a entrevista». Eliges día, hora y lugar, y le escribes con la invitación ya lista."],
    contratado: ["Aquí verás a quienes contrates", "Después de la entrevista, toca «Contratar» en su ficha."],
    descartado: ["Nadie por aquí", "Las personas que descartas se guardan aquí, por si una próxima vacante es para ellas."],
  };
  const [t, d] = T[etapa] ?? ["Nadie por aquí", ""];
  return <Vacio titulo={t} texto={d} />;
}
