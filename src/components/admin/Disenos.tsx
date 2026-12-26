import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, ExternalLink, Loader2, Search, X } from "lucide-react";
import { toast } from "sonner";

import { campo, rotulo, Tarjeta } from "@/components/admin/comun";
import { EtiquetasEmpresa, MotorEmpresas, ParaLaEmpresa } from "@/components/admin/MotorPromocion";
import { Mensaje } from "@/components/admin/Mensaje";
import { fraseDeHoy } from "@/lib/frases-compartir";
import { boton, Editor, pastilla } from "@/components/admin/CompartirGrupos";
import { buscarPiezas, CLASES, claveEmpresa, empresasConDiseno, FAMILIAS, MODELOS_EMPRESA, notasPublicadas, todasLasPiezas, unir, type Clase, type Empresa, type Familia, type Nota, type Pieza } from "@/lib/disenos-panel";
import { CANALES, disenosDe, DISENOS, esAnterior, type Canal, type Diseno } from "@/lib/grupos-enlace";
import { leerMetricas, type FilaMetrica } from "@/lib/espacios-marcas";
import { historiaDe, type Historia } from "@/lib/grupos-panel";
import { useVacantes } from "@/lib/vacantes";

const n = (x: number) => x.toLocaleString("es-DO");
const canales = Object.keys(CANALES) as Canal[];
const DE_GRUPO = new Set<Familia>(["provincia", "oficio", "area", "oportunidad", "combinacion"]);
/** Cuántas se dibujan de una vez. En «Todo», una fila o dos de cada clase. */
const TANDA = 24, MUESTRA = 8;

async function copiar(texto: string, listo: string) {
  try { await navigator.clipboard.writeText(texto); toast.success(listo); return true; } catch { toast.error("No se pudo copiar. Ábrelo y copia el enlace a mano."); return false; }
}

/** Admin → Crecer → Todos los diseños: cada imagen de Enlace en pequeño, con su enlace. */
export function Disenos() {
  const { jobs, cargando, error } = useVacantes();
  const [empresas, setEmpresas] = useState<Empresa[] | null>(null);
  const [clasificadas, setClasificadas] = useState(true);
  const [filas, setFilas] = useState<FilaMetrica[]>([]);
  const [clase, setClase] = useState<Clase | "todas">("todas");
  const [notas, setNotas] = useState<Nota[]>([]);
  const [familia, setFamilia] = useState<Familia | "todo">("todo");
  const [modelo, setModelo] = useState(0); // 0 = todos
  const [canal, setCanal] = useState<Canal>("wa");
  const [texto, setTexto] = useState("");
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [abierta, setAbierta] = useState<Pieza | null>(null);
  const q = useDeferredValue(texto.trim());

  useEffect(() => {
    if (cargando || error) return;
    let vivo = true;
    empresasConDiseno(jobs).then((e) => { if (vivo) { setEmpresas(e.lista); setClasificadas(e.clasificadas); } }, () => undefined);
    return () => { vivo = false; };
  }, [jobs, cargando, error]);
  const leerHistoria = () => leerMetricas(90, "canales").then(setFilas, () => undefined);
  useEffect(() => { void leerHistoria(); }, []);
  const historia = useMemo(() => historiaDe(filas), [filas]);
  useEffect(() => { notasPublicadas().then(setNotas, () => undefined); }, []);

  const lista = useMemo(() => empresas ?? unir(jobs), [empresas, jobs]);
  const piezas = useMemo(() => (jobs.length ? todasLasPiezas(jobs, lista, notas) : []), [jobs, lista, notas]);
  const encontradas = useMemo(() => (empresa ? piezas.filter((p) => p.empresas?.includes(empresa.slug)) : buscarPiezas(piezas, q)), [piezas, q, empresa]);
  const porFamilia = useMemo(() => {
    const m = new Map<Familia, Pieza[]>(FAMILIAS.map(([id]) => [id, []]));
    const es = familia === "empresas" && clase !== "todas" ? CLASES.find((x) => x.id === clase)!.es : null;
    // El modelo elegido vale para la clase que se está viendo: el 2 de los grupos no es el 2 de las empresas.
    for (const p of encontradas) if ((!modelo || !p.modelo || (p.familia === "empresas") !== (familia === "empresas") || p.modelo === modelo) && (!es || !p.emp || es(p.emp))) m.get(p.familia)!.push(p);
    return m;
  }, [encontradas, modelo, familia, clase]);

  if (error) return <p className="text-muted-foreground">No se pudieron leer las vacantes. Recarga la página.</p>;
  if (cargando || !piezas.length) return <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>;

  const buscando = !!q || !!empresa;
  const total = [...porFamilia.values()].reduce((s, l) => s + l.length, 0);
  const visibles = FAMILIAS.filter(([id]) => (familia === "todo" || familia === id) && porFamilia.get(id)!.length > 0);
  const sugeridas = q && !empresa ? (porFamilia.get("empresas") ?? []).slice(0, 8) : [];
  const modelos = familia === "todo" ? DISENOS.map((d) => ({ n: d.n as number, nombre: d.n === 9 ? "Ciudades" : d.nombre })) : DE_GRUPO.has(familia) ? disenosDe(familia, familia === "area" ? "salud" : "") : familia === "empresas" ? MODELOS_EMPRESA : [];
  const elegirFamilia = (f: Familia | "todo") => { setFamilia(f); setModelo(f === "empresas" ? 1 : 0); setClase("todas"); };
  const abrirEmpresa = (e: Empresa) => setAbierta(piezas.find((p) => p.emp?.slug === e.slug && p.modelo === (e.aliada ? 3 : 1)) ?? piezas.find((p) => p.emp?.slug === e.slug) ?? null);

  return (
    <div className="space-y-5">
      <Tarjeta titulo="Todos los diseños" ayuda={`${n(total)} ${buscando ? "encontrados" : "imágenes en pequeño"}. «Copiar con frase» lleva un mensaje listo con su enlace, y cambia cada día. Toca la imagen para elegir otra frase.`}>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem]">
          <label><span className={rotulo}>Empresa, puesto, provincia o página</span>
            <span className="relative block"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input type="search" value={empresa ? empresa.nombre : texto} onChange={(e) => { setEmpresa(null); setTexto(e.target.value); }} placeholder="Escribe el nombre de la empresa" className={`${campo} pl-9`} /></span>
          </label>
          <label><span className={rotulo}>Los enlaces son para</span>
            <select value={canal} onChange={(e) => setCanal(e.target.value as Canal)} className={campo}>{canales.map((c) => <option key={c} value={c}>{CANALES[c]}</option>)}</select>
          </label>
        </div>
        {sugeridas.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Ver una sola empresa">
            <span className="text-sm text-muted-foreground">Todo lo de:</span>
            {sugeridas.map((p) => <button key={p.id} type="button" onClick={() => { const e = lista.find((x) => x.slug === p.empresas![0])!; setEmpresa(e); elegirFamilia("todo"); }} className={pastilla(false)}>{p.nombre}</button>)}
          </div>
        )}
        {empresa && <p className="mt-3 flex flex-wrap items-center gap-2 text-sm"><span>Solo lo de <b>{empresa.nombre}</b></span><button type="button" onClick={() => { setEmpresa(null); setTexto(""); }} className="inline-flex min-h-9 items-center gap-1 font-bold text-primary"><X className="size-4" aria-hidden="true" /> Quitar</button></p>}
        <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Clase de diseño">
          <button type="button" aria-pressed={familia === "todo"} onClick={() => elegirFamilia("todo")} className={pastilla(familia === "todo")}>Todo</button>
          {FAMILIAS.filter(([id]) => familia === id || porFamilia.get(id)!.length > 0).map(([id, t]) => <button key={id} type="button" aria-pressed={familia === id} onClick={() => elegirFamilia(id)} className={pastilla(familia === id)}>{t} ({n(porFamilia.get(id)!.length)})</button>)}
        </div>
        {modelos.length > 0 && encontradas.some((p) => (familia === "empresas" ? p.emp : p.grupo)) && (
          <label className="mt-4 block max-w-xs"><span className={rotulo}>{familia === "empresas" ? "Diseño" : "Modelo de los grupos"}</span>
            <select value={modelo} onChange={(e) => setModelo(Number(e.target.value))} className={campo}><option value={0}>Todos los modelos</option>{modelos.map((d) => <option key={d.n} value={d.n}>{d.nombre}{familia !== "empresas" && esAnterior(d.n as Diseno) ? " (anterior)" : ""}</option>)}</select>
          </label>
        )}
      </Tarjeta>

      {familia === "empresas" && !buscando && <MotorEmpresas lista={lista} clasificadas={clasificadas} cargando={!empresas} clase={clase} elegir={(c) => { setClase(c); setModelo(c === "aliadas" ? 3 : 1); }} canal={canal} historia={historia} piezas={piezas} abrir={abrirEmpresa} alMarcar={() => void leerHistoria()} />}

      {visibles.map(([id, t]) => <Seccion key={`${id}-${familia}-${clase}-${modelo}-${empresa?.slug ?? q}`} titulo={id === "empresas" && familia === "empresas" && clase !== "todas" ? CLASES.find((x) => x.id === clase)!.nombre : t} historia={historia} piezas={porFamilia.get(id)!} inicio={familia === "todo" ? MUESTRA : TANDA} canal={canal} conTodos={buscando} abrir={setAbierta} />)}
      {!visibles.length && <p className="py-10 text-center text-muted-foreground">{familia === "todo" ? "No hay diseños con ese nombre. Prueba con una sola palabra." : "Aquí no hay nada con ese nombre. Toca «Todo» para buscar en las demás clases."}</p>}

      {abierta && <EnGrande key={abierta.id} p={abierta} canal={canal} otras={abierta.emp ? piezas.filter((x) => x.emp?.slug === abierta.emp!.slug) : []} cambiar={setAbierta} historia={historia} alMarcar={() => void leerHistoria()} cerrar={() => setAbierta(null)} />}
    </div>
  );
}

function Seccion({ historia, titulo, piezas, inicio, canal, conTodos, abrir }: { historia: Map<string, Historia>; titulo: string; piezas: Pieza[]; inicio: number; canal: Canal; conTodos: boolean; abrir: (p: Pieza) => void }) {
  const [ver, setVer] = useState(inicio);
  const publicas = piezas.filter((p) => !p.oculta);
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-extrabold">{titulo} <span className="font-semibold text-muted-foreground">({n(piezas.length)})</span></h2>
        {conTodos && publicas.length > 1 && <button type="button" onClick={() => void copiar(publicas.map((p) => `${p.nombre}\n${p.enlace(canal)}`).join("\n\n"), `${n(publicas.length)} enlaces copiados.`)} className={`${boton} border border-border hover:border-primary`}><Copy className="size-4" aria-hidden="true" /> Copiar los {n(publicas.length)} enlaces</button>}
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{piezas.slice(0, ver).map((p) => <Mini key={p.id} p={p} trajo={p.emp ? historia.get(claveEmpresa(p.emp.slug))?.llegaron ?? 0 : 0} canal={canal} abrir={abrir} />)}</ul>
      {ver < piezas.length && <button type="button" onClick={() => setVer((x) => x + TANDA)} className={`${boton} mt-4 border border-border hover:border-primary`}>Ver más ({n(piezas.length - ver)})</button>}
    </section>
  );
}

function Mini({ p, trajo, canal, abrir }: { p: Pieza; trajo: number; canal: Canal; abrir: (p: Pieza) => void }) {
  const [copiado, setCopiado] = useState(false);
  const alta = p.familia === "instagram", estado = p.familia === "estados", enlace = p.enlace(canal);
  return (
    <li className="flex min-w-0 flex-col rounded-xl border border-border bg-surface p-2">
      <button type="button" onClick={() => abrir(p)} className="group block w-full flex-1 text-left">
        <img src={p.mini} width={alta || estado ? 270 : 480} height={estado ? 480 : alta ? 338 : 252} alt="" loading="lazy" decoding="async" className={`${estado ? "aspect-[9/16]" : alta ? "aspect-[4/5]" : "aspect-[480/252]"} w-full rounded-lg bg-muted object-cover`} />
        <span className="mt-2 line-clamp-2 text-sm font-bold leading-tight group-hover:text-primary">{p.nombre}</span>
        <span className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{p.detalle}</span>
        {p.emp && <EtiquetasEmpresa e={p.emp} trajo={trajo} />}
      </button>
      {p.oculta ? <p className="mt-2 text-xs font-semibold text-[#6b4a00]">No lo compartas aún</p> : (
        <><button type="button" onClick={() => void copiar(fraseDeHoy(p.frases(canal, enlace), p.id).texto, "Mensaje copiado. Pégalo y comparte.")} className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-2 text-sm font-bold text-white"><Copy className="size-4 shrink-0" aria-hidden="true" /> Copiar con frase</button>
        <div className="mt-1 flex items-center gap-1 border-t border-border pt-1.5">
          <a href={enlace} target="_blank" rel="noopener" title={enlace} className="min-w-0 flex-1 truncate text-xs text-primary hover:underline">{enlace.replace("https://", "")}</a>
          <button type="button" aria-label={`Copiar el enlace de ${p.nombre}`} onClick={() => void copiar(enlace, "Enlace copiado.").then((ok) => { if (ok) { setCopiado(true); setTimeout(() => setCopiado(false), 2000); } })} className="grid size-9 shrink-0 place-items-center rounded-lg text-primary hover:bg-muted">{copiado ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}</button>
        </div></>
      )}
    </li>
  );
}

function EnGrande({ p, canal, otras, cambiar, historia, alMarcar, cerrar }: { p: Pieza; otras: Pieza[]; cambiar: (p: Pieza) => void; historia: Map<string, Historia>; alMarcar: () => void; canal: Canal; cerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const enlace = p.enlace(canal), alta = p.familia === "instagram", estado = p.familia === "estados";
  return (
    <dialog ref={ref} onClose={cerrar} onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }} aria-label={p.nombre} className="m-auto max-h-[calc(100dvh-2rem)] w-[min(46rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl bg-surface p-0 text-foreground backdrop:bg-black/60">
      <div className="sticky top-0 z-10 flex justify-end bg-surface px-3 pt-3"><button type="button" onClick={() => ref.current?.close()} className={`${boton} border border-border hover:border-primary`}><X className="size-4" aria-hidden="true" /> Cerrar</button></div>
      <div className="p-3">
        {p.grupo ? <Editor f={p.grupo.f} inicial={p.grupo.d} canalInicial={canal} /> : (
          <Tarjeta titulo={p.nombre} ayuda={p.detalle}>
            <img src={p.grande} width={alta || estado ? 1080 : 1200} height={estado ? 1920 : alta ? 1350 : 630} alt={`Diseño de ${p.nombre}`} className={`${estado ? "mx-auto aspect-[9/16] max-w-xs" : alta ? "mx-auto aspect-[4/5] max-w-sm" : "aspect-[1200/630]"} w-full rounded-xl border border-border bg-muted`} />
            {otras.length > 1 && <div className="mt-3 grid max-w-md grid-cols-3 gap-2" role="group" aria-label="Diseños de la empresa">{otras.map((x) => <button key={x.id} type="button" aria-pressed={x.id === p.id} onClick={() => cambiar(x)} className={`rounded-lg border-2 p-0.5 text-xs font-semibold ${x.id === p.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:border-border"}`}><img src={x.mini} width={480} height={252} alt="" className="aspect-[480/252] w-full rounded-md bg-muted" /><span className="mt-1 block">{MODELOS_EMPRESA.find((d) => d.n === x.modelo)?.nombre}</span></button>)}</div>}
            {p.oculta ? <p className="mt-4 rounded-xl bg-[#fff6db] p-3 text-sm font-semibold text-[#6b4a00]">Esta página todavía no está publicada. No compartas su enlace.</p> : null}
            {estado && <p className="mt-3 rounded-xl bg-muted p-3 text-sm">Descarga la imagen y súbela a tu estado. El enlace no se puede tocar dentro de una foto: pégalo en el texto del estado.</p>}
            <Mensaje id={p.id} frases={p.oculta ? null : p.frases} canal={canal} enlace={enlace}>
              <a href={p.grande} download={`enlace-${p.id}.png`} className={`${boton} border border-border hover:border-primary`}><Download className="size-4" aria-hidden="true" /> Imagen</a>
              {!p.oculta && <a href={enlace.split("?")[0]} target="_blank" rel="noopener" className={`${boton} border border-border hover:border-primary`}>Abrir la página <ExternalLink className="size-4" aria-hidden="true" /></a>}
            </Mensaje>
            {p.emp && <ParaLaEmpresa e={p.emp} canal={canal} h={historia.get(claveEmpresa(p.emp.slug))} alMarcar={alMarcar} />}
          </Tarjeta>
        )}
      </div>
    </dialog>
  );
}
