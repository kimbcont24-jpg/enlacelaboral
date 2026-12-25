import { PromoInsignias } from "@/components/insignias/Promo";
import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { palabras, relevancia } from "@/lib/buscar";
import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Expand, Layers, Mic, Wand2, Send, Upload, AlertTriangle, ArrowDown, ArrowUp, Briefcase, Check, CheckCircle2, ChevronLeft, ChevronRight, Copy, Download, Eye, FileText, GraduationCap, Lightbulb, ListChecks, MessageCircle, Palette, Pencil, Plus, Search, Sparkles, Target, Trash2, User, Wrench, X } from "lucide-react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { GuardarNube } from "@/components/site/GuardarNube";
import { COLORES, disenoDe, FUENTES, letrasDe, PLANTILLAS, type Color, type Fuente, type Plantilla } from "@/lib/cv-disenos";
import { CambioRapido, Coleccion, ModalGaleria, PuntosColor, Sugeridos, TOTAL_DISENOS } from "@/components/cv/Galeria";
import { contarCV } from "@/lib/cv-uso";
import { guardarArchivo, Listo, type PDFListo } from "@/components/cv/Listo";
import { EnviarCV } from "@/components/cv/EnviarCV";
import { ALTO_A4, HojaPagina, useAjuste, type Ajuste } from "@/components/cv/Pagina";
import { Anillo, CV_MUESTRA, MasQueUnPDF, nivelCV, OjoReclutadora, PasosCV, PortadaCV, type EstiloCV } from "@/components/cv/Estudio";
import { AntesDeBajar } from "@/components/cv/AntesDeBajar";
import { AvisoHuecos, Huecos } from "@/components/cv/Huecos";
import { PrimeraMirada } from "@/components/cv/PrimeraMirada";
import { contarHuecos, unirCortadas } from "@/lib/cv-huecos";
import { mejorarLogro, perfilDesdeDatos } from "@/lib/cv-redactar";
import { useVersiones } from "@/lib/cv-versiones";
import { Importar } from "@/components/cv/Importar";
import { useApply } from "@/components/site/apply-context";
import { DisenoPlus, VolverAPlus } from "@/components/plus/EnMiCV";
import { anotarDiseno, textoDisenos, useDisenosPlus } from "@/lib/plus";
import { descargarImagen, descargarWord, nombreArchivo } from "@/lib/cv-archivos";

type Estilo = EstiloCV;
import { cvVacio, lineasLogros, textoCV, useCV, type CV, type Curso, type Educacion, type Experiencia } from "@/lib/cv";
import { carta, IDIOMAS, NIVELES, revisar, rolDe, ROLES, VERBOS, type Aviso, type Rol } from "@/lib/cv-ayuda";
import { coincidencia } from "@/lib/panel";
import { useVacantes, type Vacante } from "@/lib/vacantes";

const EnVivo = lazy(() => import("@/components/entrevista/EnVivo"));

export const Route = createFileRoute("/cv")({
  validateSearch: (s: Record<string, unknown>): { h?: "entrevista" | "comparar" | "importar" } => (s["h"] === "entrevista" || s["h"] === "comparar" || s["h"] === "importar" ? { h: s["h"] } : {}),
  head: () => ({
    meta: [
      { title: "Crea tu CV gratis, profesional y en minutos | Enlace Laboral" },
      { name: "description", content: `Haz tu currículum gratis con ejemplos para tu puesto, revisor en vivo, ${textoDisenos()} y carta de presentación. PDF de un toque, sin cuenta y sin marca de agua.` },
      { property: "og:title", content: "Crea tu CV gratis | Enlace Laboral" },
      { property: "og:description", content: `Ejemplos para tu puesto, revisor en vivo, ${textoDisenos()} y carta de presentación. Gratis y sin marca de agua.` },
      ...metaImagen(imagenPagina("cv"), "Crea tu CV gratis. Llénalo en minutos y descárgalo en PDF."),
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/cv" }],
  }),
  component: CrearCV,
});

const PASOS = [
  { id: "datos", t: "Tus datos", I: User, sub: "Lo primero que ve quien recluta: quién eres y cómo llamarte.", ojo: "Quien recluta revisa muchos CV al día. Si arriba ve claro tu nombre, el puesto que buscas y cómo llamarte, sigue leyendo." },
  { id: "perfil", t: "Perfil", I: Sparkles, sub: "Tu titular: en 2 o 3 líneas, qué sabes hacer y qué buscas.", ojo: "El perfil funciona como un titular. Lo concreto se recuerda; «responsable y proactivo» lo dice todo el mundo y no deja huella." },
  { id: "experiencia", t: "Experiencia", I: Briefcase, sub: "Dónde has trabajado y, sobre todo, qué lograste ahí.", ojo: "Un logro con número se cree más que una lista de funciones. «Atendí 60 clientes al día» dice más que «atención al cliente»." },
  { id: "formacion", t: "Formación", I: GraduationCap, sub: "Estudios, cursos y certificaciones que te respaldan.", ojo: "Los cursos cortos muestran que sigues aprendiendo. Si estás empezando, pueden pesar tanto como la experiencia." },
  { id: "habilidades", t: "Habilidades", I: Wrench, sub: "Lo que sabes hacer, con las palabras que usan las vacantes.", ojo: "Usa las mismas palabras de la vacante cuando de verdad las domines: así te encuentran los filtros y también las personas." },
  { id: "otros", t: "Otros datos", I: ListChecks, sub: "Detalles que resuelven dudas antes de la entrevista.", ojo: "Decir tu disponibilidad responde una pregunta antes de que te la hagan. Menos dudas, más llamadas." },
  { id: "diseno", t: "Diseño", I: Palette, sub: "Elige cómo se ve. Lo que escribiste no cambia.", ojo: "Un diseño limpio transmite orden. Mantenlo sobrio: que lo que resalte sea tu experiencia, no los adornos." },
] as const;
type Paso = (typeof PASOS)[number]["id"];

const campo = "h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3.5 text-[15px] outline-none transition-colors focus:border-[#1d6ff2] focus:bg-surface focus:ring-2 focus:ring-[#1d6ff2]/15";
const area = "w-full min-w-0 rounded-xl border border-border bg-background px-3.5 py-2.5 text-[15px] leading-relaxed outline-none transition-colors focus:border-[#1d6ff2] focus:bg-surface focus:ring-2 focus:ring-[#1d6ff2]/15";
const etiqueta = "mb-1.5 block text-sm font-bold";
const chip = "inline-flex items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 text-[13px] font-semibold transition-colors hover:border-[#1d6ff2] hover:text-[#1557c4]";
const K_ESTILO = "enlace-cv-plantilla";

const ESTILO_INICIAL: Estilo = { plantilla: "clasico", color: "marino", fuente: "s" };
/** `diseño:color:letra:1`. El último dato dice si la persona eligió el color. Lo guardado antes del 21 dic no lo trae: si no era el azul marino de siempre, lo eligió. */
function leerEstilo(): Estilo {
  try {
    const [p, c, f, m] = (localStorage.getItem(K_ESTILO) ?? "").split(":");
    if (!PLANTILLAS.some((x) => x.id === p)) return ESTILO_INICIAL;
    const propio = m === "1" || (m === undefined && c !== "marino");
    return { plantilla: p as Plantilla, color: COLORES.some((x) => x.id === c) ? (c as Color) : (disenoDe(p!).color as Color), fuente: FUENTES.some((x) => x.id === f) ? (f as Fuente) : "s", propio };
  } catch { return ESTILO_INICIAL; }
}

function CrearCV() {
  const { cv, setCV, cargado } = useCV();
  const { versiones, cambiar, crear, renombrar, borrar } = useVersiones(cv, setCV, cargado);
  const [menuVersiones, setMenuVersiones] = useState(false);
  const [menuHerr, setMenuHerr] = useState(false);
  const [ampliar, setAmpliar] = useState(false);
  const busqueda = Route.useSearch();
  const [paso, setPaso] = useState<Paso>("datos");
  const [vistaMovil, setVistaMovil] = useState<"editar" | "ver">("editar");
  const [estilo, setEstilo] = useState<Estilo>(ESTILO_INICIAL);
  const [herramienta, setHerramienta] = useState<"comparar" | "carta" | "importar" | "entrevista" | null>(null);
  useEffect(() => { if (busqueda.h) setHerramienta(busqueda.h); }, [busqueda.h]);
  const [menuBajar, setMenuBajar] = useState(false);
  const [galeria, setGaleria] = useState(false);
  const cerrarGaleria = useCallback(() => setGaleria(false), []);
  const [bajando, setBajando] = useState(false);
  const [listo, setListo] = useState<PDFListo | null>(null);
  const cerrarListo = useCallback(() => setListo((l) => { if (l) window.setTimeout(() => URL.revokeObjectURL(l.url), 60000); return null; }), []);
  const aplicar = useApply();
  const [imprimir, setImprimir] = useState<"cv" | "carta">("cv");
  const { cerrado } = useDisenosPlus(), [avisoDiseno, setAvisoDiseno] = useState(false);
  const [llenando, setLlenando] = useState(false);
  const [mirada, setMirada] = useState(false);
  /** Descarga en espera mientras se muestra la última revisión. */
  const [pendiente, setPendiente] = useState<"pdf" | "word" | "imagen" | null>(null);
  const cerrarHuecos = useCallback(() => setLlenando(false), []), cerrarMirada = useCallback(() => setMirada(false), []), cerrarPendiente = useCallback(() => setPendiente(null), []);
  const [textoCarta, setTextoCarta] = useState("");
  const [cartaPara, setCartaPara] = useState({ puesto: "", empresa: "" });
  const [rolElegido, setRolElegido] = useState<string>("");
  useEffect(() => { const e = leerEstilo(); setEstilo(e); anotarDiseno(e.plantilla); }, []);
  const guardarEstilo = (e: Estilo) => {
    setEstilo(e);
    anotarDiseno(e.plantilla);
    try { localStorage.setItem(K_ESTILO, `${e.plantilla}:${e.color}:${e.fuente}:${e.propio ? 1 : 0}`); } catch { /* sin almacenamiento */ }
    window.dispatchEvent(new Event("enlace-cv-cambio"));
  };

  const { ajuste, medidor } = useAjuste(cv, estilo);
  const [montado, setMontado] = useState(false);
  useEffect(() => { setMontado(true); }, []);

  const rol: Rol | null = ROLES.find((r) => r.id === rolElegido) ?? rolDe(cv);
  const revision = useMemo(() => revisar(cv), [cv]);
  const faltan = useMemo(() => contarHuecos(cv), [cv]);
  const errores = revision.avisos.filter((a) => a.tipo === "error");
  // Conteo anónimo: solo el paso, nunca lo que se escribe.
  useEffect(() => { contarCV("entro"); }, []);
  const empezado = cargado && cv.nombre.trim().length > 2, terminado = empezado && revision.puntos >= 85;
  useEffect(() => { if (empezado) contarCV("empezo"); }, [empezado]);
  useEffect(() => { if (terminado) contarCV("listo"); }, [terminado]);
  const hecho: Record<Paso, boolean> = {
    datos: !!cv.nombre.trim() && !!(cv.telefono.trim() || cv.correo.trim()) && !!cv.puesto.trim(),
    perfil: cv.resumen.trim().length > 40,
    experiencia: cv.experiencia.some((e) => e.puesto.trim() && lineasLogros(e.logros).length > 0),
    formacion: cv.educacion.some((e) => e.titulo.trim()),
    habilidades: cv.habilidades.split(",").filter((h) => h.trim()).length >= 4,
    otros: !!(cv.idiomas.trim() || cv.disponibilidad.trim() || cv.licencia.trim()),
    diseno: true,
  };
  const i = PASOS.findIndex((p) => p.id === paso);
  const IconoPaso = PASOS[i]!.I;
  const listos = PASOS.filter((p) => p.id !== "diseno" && hecho[p.id]).length;
  const faltante = PASOS.find((p) => p.id !== "diseno" && !hecho[p.id]);
  const irAlEstudio = () => {
    const vacio = !cv.nombre.trim();
    setPaso(vacio ? "datos" : faltante?.id ?? paso);
    setVistaMovil("editar");
    document.getElementById("estudio")?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (vacio) window.setTimeout(() => document.getElementById("cv-nombre")?.focus({ preventScroll: true }), 650);
  };
  const irAlPaso = (id: string) => { setPaso(id as Paso); setVistaMovil("editar"); document.getElementById("estudio")?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const arreglar = (a: Aviso) => {
    setPendiente(null);
    if (a.accion === "huecos") return setLlenando(true);
    if (a.accion === "importar") return setHerramienta("importar");
    if (a.accion === "unir") { setCV(unirCortadas(cv)); return void toast.success("Listo: unimos las palabras cortadas."); }
    irAlPaso(a.seccion);
  };
  const abrirCarta = () => { setCartaPara({ puesto: "", empresa: "" }); setTextoCarta(carta(cv, "", "")); setHerramienta("carta"); };

  const imprimirHoja = (que: "cv" | "carta") => {
    setImprimir(que);
    // El título de la pestaña es el nombre que el navegador propone para el PDF.
    const previo = document.title;
    const nombre = cv.nombre.trim();
    document.title = que === "cv" ? `CV ${nombre}` : `Carta de presentación${nombre ? ` ${nombre}` : ""}`;
    const volver = () => { document.title = previo; window.removeEventListener("afterprint", volver); };
    window.addEventListener("afterprint", volver);
    if (que === "cv") contarCV("imprimir", estilo.plantilla);
    requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
  };
  /** Hace el PDF a partir de la copia fuera de pantalla. */
  const hacerPDF = async (que: "cv" | "carta") => {
    setImprimir(que);
    await new Promise((ok) => window.setTimeout(ok, 60)); // deja que React pinte la hoja pedida
    const nodo = document.querySelector<HTMLElement>("#cv-imprimible .cv-hoja, #cv-imprimible .cv-carta");
    if (!nodo) throw new Error("sin hoja");
    const { crearPDF } = await import("@/lib/cv-pdf");
    const nombre = cv.nombre.trim();
    return crearPDF(nodo, { titulo: que === "cv" ? `CV ${nombre}` : `Carta de presentación ${nombre}`.trim(), autor: nombre, asunto: cv.puesto.trim(), claves: que === "cv" ? cv.habilidades.split(",").map((h) => h.trim()).filter(Boolean) : [], pie: que === "cv" ? nombre : undefined });
  };
  const descargar = async (que: "cv" | "carta" = "cv", igual = false) => {
    if (que === "cv" && !cv.nombre.trim()) return void toast.error("Escribe al menos tu nombre.");
    if (bajando) return;
    if (que === "cv" && cerrado(estilo.plantilla)) return setAvisoDiseno(true);
    if (que === "cv" && errores.length && !igual) return setPendiente("pdf");
    setBajando(true);
    try {
      const blob = await hacerPDF(que);
      const archivo = new File([blob], que === "cv" ? nombreArchivo(cv, "pdf") : nombreArchivo(cv, "pdf").replace(/^CV-/, "Carta-"), { type: "application/pdf" });
      const url = URL.createObjectURL(archivo);
      guardarArchivo(url, archivo.name);
      if (que === "cv") contarCV("pdf", estilo.plantilla); else contarCV("carta");
      if (que === "carta") setHerramienta(null);
      setListo({ url, archivo, carta: que === "carta", paginas: que === "cv" ? ajuste.paginas : 1 });
    } catch {
      toast.message("Abrimos la ventana de impresión: elige «Guardar como PDF».");
      imprimirHoja(que);
    } finally { setBajando(false); }
  };
  const copiar = async () => { try { await navigator.clipboard.writeText(textoCV(cv)); toast.success("CV copiado como texto."); } catch { toast.error("No se pudo copiar."); } };
  const bajarWord = async (igual = false) => {
    if (!cv.nombre.trim()) return void toast.error("Escribe al menos tu nombre.");
    if (cerrado(estilo.plantilla)) return setAvisoDiseno(true);
    if (errores.length && !igual) return setPendiente("word");
    try { await descargarWord(cv, estilo); contarCV("word", estilo.plantilla); toast.success("CV en Word descargado."); } catch { toast.error("No se pudo crear el Word. Intenta otra vez."); }
  };
  const bajarImagen = async (igual = false) => {
    if (!cv.nombre.trim()) return void toast.error("Escribe al menos tu nombre.");
    if (bajando) return;
    if (cerrado(estilo.plantilla)) return setAvisoDiseno(true);
    if (errores.length && !igual) return setPendiente("imagen");
    setBajando(true);
    try { await descargarImagen(await hacerPDF("cv"), cv); contarCV("imagen", estilo.plantilla); toast.success("Imagen descargada. Ya la puedes mandar por WhatsApp."); } catch { toast.error("No se pudo crear la imagen. Prueba con el PDF."); } finally { setBajando(false); }
  };
  const limpiar = () => { if (confirm("¿Borrar todo lo escrito en el CV?")) { setCV(cvVacio); setPaso("datos"); } };

  return (
    <div className="min-h-screen bg-background text-foreground" data-imprimir={imprimir}>
      <div className="no-print"><Header /></div>

      <PortadaCV cv={cv} cargado={cargado} estilo={estilo} puntos={revision.puntos} faltan={faltan} paginas={ajuste.paginas} onCompletar={() => setLlenando(true)} siguiente={faltante?.t ?? null} onEmpezar={irAlEstudio} onImportar={() => setHerramienta("importar")} onDescargar={() => void descargar()} onDisenos={() => setGaleria(true)} bajando={bajando} />

      <div className="mx-auto max-w-[90rem] px-4 pb-20 sm:px-6">
        {/* Barra del estudio: versiones, avance, acciones y pasos */}
        <div id="estudio" className="no-print relative z-20 -mt-14 scroll-mt-24 rounded-3xl border border-border bg-surface p-4 shadow-[var(--shadow-lift)] sm:p-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-3">
              {versiones && (
                <div className="relative">
                  <button type="button" onClick={() => setMenuVersiones((x) => !x)} aria-expanded={menuVersiones} className="inline-flex h-8 max-w-[14rem] items-center gap-1.5 rounded-full border border-border bg-background px-3 text-sm font-semibold hover:border-[#1d6ff2]"><Layers className="size-3.5 shrink-0 text-[#1557c4]" /><span className="truncate">{versiones.lista.find((x) => x.id === versiones.activo)?.nombre}</span>{versiones.lista.length > 1 && <span className="rounded-full bg-[#1d6ff2] px-1.5 text-[10px] font-bold text-white">{versiones.lista.length}</span>}<ChevronRight className="size-3.5 rotate-90" /></button>
                  {menuVersiones && (
                    <>
                      <button type="button" aria-hidden="true" tabIndex={-1} onClick={() => setMenuVersiones(false)} className="fixed inset-0 z-30 cursor-default" />
                      <div className="absolute left-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
                        <p className="border-b border-border px-4 py-2.5 text-xs text-muted-foreground">Ten un CV distinto para cada tipo de trabajo. El que eliges es el que se envía al aplicar.</p>
                        <ul className="max-h-72 overflow-y-auto py-1">
                          {versiones.lista.map((x) => (
                            <li key={x.id} className={`flex items-center gap-2 px-3 py-1.5 ${x.id === versiones.activo ? "bg-secondary/70" : ""}`}>
                              <button type="button" onClick={() => { cambiar(x.id); setMenuVersiones(false); }} className="min-w-0 flex-1 rounded-lg px-1 py-1 text-left"><span className="flex items-center gap-1.5 text-sm font-bold">{x.id === versiones.activo && <Check className="size-3.5 text-[#1557c4]" />}<span className="truncate">{x.nombre}</span></span><span className="block truncate text-xs text-muted-foreground">{x.cv.puesto || "Sin puesto"} · editado {new Date(x.editado).toLocaleDateString("es-DO", { day: "numeric", month: "short" })}</span></button>
                              <button type="button" onClick={() => { const n = prompt("Nombre de este CV", x.nombre); if (n) renombrar(x.id, n); }} aria-label={`Renombrar ${x.nombre}`} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><Pencil className="size-3.5" /></button>
                              {versiones.lista.length > 1 && <button type="button" onClick={() => { if (confirm(`¿Borrar «${x.nombre}»? No se puede deshacer.`)) borrar(x.id); }} aria-label={`Borrar ${x.nombre}`} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="size-3.5" /></button>}
                            </li>
                          ))}
                        </ul>
                        {versiones.lista.length < 8 && (
                          <div className="grid grid-cols-2 gap-2 border-t border-border p-3">
                            <button type="button" onClick={() => { const n = prompt("Nombre del nuevo CV (ej.: Para ventas)", `${cv.puesto || "Mi CV"} (copia)`); if (n !== null) { crear(n, "copia"); setMenuVersiones(false); toast.success("Copia creada. Ajusta lo que necesites para ese tipo de trabajo."); } }} className="h-10 rounded-xl bg-[#0a2f5c] text-sm font-bold text-white">Duplicar este</button>
                            <button type="button" onClick={() => { const n = prompt("Nombre del nuevo CV (ej.: Para call center)", "Nuevo CV"); if (n !== null) { crear(n, "vacio"); setMenuVersiones(false); setPaso("perfil"); } }} className="h-10 rounded-xl border border-border text-sm font-bold">Nuevo</button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
              <div className="min-w-[12rem] flex-1 basis-full sm:max-w-sm sm:basis-auto">
                <p className="flex items-baseline justify-between gap-2 text-[13px] font-extrabold"><span>{listos} de {PASOS.length - 1} pasos listos</span><span className="font-semibold text-muted-foreground">{nivelCV(revision.puntos).t}</span></p>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={PASOS.length - 1} aria-valuenow={listos} aria-label="Avance del CV"><div className="h-full rounded-full bg-gradient-to-r from-[#1d6ff2] to-[#0f7a43] transition-[width] duration-700" style={{ width: `${Math.max(4, (listos / (PASOS.length - 1)) * 100)}%` }} /></div>
                {faltante && faltante.id !== paso && <button type="button" onClick={() => { setPaso(faltante.id); setVistaMovil("editar"); }} className="mt-1.5 text-[13px] font-bold text-[#1557c4] hover:underline">Siguiente: {faltante.t.toLowerCase()} (2 min) →</button>}
              </div>
            </div>
            <div className="relative flex w-full gap-2 sm:w-auto sm:flex-wrap max-sm:[&>*]:flex-1">
            <button type="button" onClick={() => setHerramienta("importar")} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border px-2 sm:px-3.5 text-sm font-semibold hover:border-[#1d6ff2] hover:text-[#1557c4]"><Upload className="size-4 max-sm:hidden" /> <span className="hidden sm:inline">Importar mi CV</span><span className="sm:hidden">Importar</span></button>
            <div className="sm:relative">
              <button type="button" onClick={() => setMenuHerr((x) => !x)} aria-expanded={menuHerr} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border px-2 sm:px-3.5 text-sm font-semibold hover:border-[#1d6ff2] hover:text-[#1557c4]"><Sparkles className="size-4 max-sm:hidden" /> Herramientas</button>
              {menuHerr && (
                <>
                  <button type="button" aria-hidden="true" tabIndex={-1} onClick={() => setMenuHerr(false)} className="fixed inset-0 z-30 cursor-default" />
                  <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-border bg-surface py-1.5 shadow-xl" role="menu">
                    {[
                      { I: Target, t: "Comparar con una vacante", d: "Qué requisitos tienes y cuáles te faltan", f: () => setHerramienta("comparar") },
                      { I: FileText, t: "Carta de presentación", d: "Lista para cada vacante, con tus datos", f: abrirCarta },
                      { I: Mic, t: "Practicar entrevista", d: "Preguntas para tu puesto, con consejos", f: () => setHerramienta("entrevista") },
                      { I: Copy, t: "Copiar como texto", d: "Para pegarlo en un formulario o correo", f: () => void copiar() },
                      { I: MessageCircle, t: "Enviar por WhatsApp", d: "Manda tu CV en texto a un contacto", f: () => window.open(`https://wa.me/?text=${encodeURIComponent(textoCV(cv))}`, "_blank", "noopener") },
                    ].map(({ I, t, d, f }) => <button key={t} type="button" role="menuitem" onClick={() => { setMenuHerr(false); f(); }} className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-secondary"><I className="mt-0.5 size-4 shrink-0 text-[#1557c4]" /><span><span className="block text-sm font-bold">{t}</span><span className="block text-xs text-muted-foreground">{d}</span></span></button>)}
                  </div>
                </>
              )}
            </div>
            <div className="sm:relative">
              <button type="button" onClick={() => setMenuBajar((x) => !x)} aria-expanded={menuBajar} className="btn-aplicar inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-2 text-sm sm:px-4"><Download className="size-4 max-sm:hidden" /> {bajando ? "Preparando…" : "Descargar"}</button>
              {menuBajar && (
                <>
                  <button type="button" aria-hidden="true" tabIndex={-1} onClick={() => setMenuBajar(false)} className="fixed inset-0 z-30 cursor-default" />
                  <div className="absolute right-0 z-40 mt-2 w-72 overflow-hidden rounded-2xl border border-border bg-surface py-1.5 shadow-xl" role="menu">
                    {[
                      { t: "PDF", d: "Para enviar por correo o imprimir", f: () => void descargar() },
                      { t: "Word (.docx)", d: "Para editarlo en Word o Google Docs", f: () => void bajarWord() },
                      { t: "Imagen (.png)", d: "Para mandarlo por WhatsApp o redes", f: () => void bajarImagen() },
                    ].map((x) => <button key={x.t} type="button" role="menuitem" onClick={() => { setMenuBajar(false); x.f(); }} className="block w-full px-4 py-2.5 text-left hover:bg-secondary"><span className="block text-sm font-bold">{x.t}</span><span className="block text-xs text-muted-foreground">{x.d}</span></button>)}
                  </div>
                </>
              )}
            </div>
            </div>
          </div>
          <div className="mt-4 border-t border-border pt-4">
            <PasosCV pasos={PASOS} actual={paso} hecho={hecho} onIr={(id) => { setPaso(id); setVistaMovil("editar"); }} />
          </div>
        </div>

        <AvisoHuecos n={faltan} onAbrir={() => setLlenando(true)} className="mt-4" />
        <VolverAPlus cv={cv} />
        {avisoDiseno && <DisenoPlus diseno={disenoDe(estilo.plantilla).t} onCerrar={() => setAvisoDiseno(false)} onGratis={() => { guardarEstilo({ ...estilo, plantilla: "clasico", color: estilo.propio ? estilo.color : (disenoDe("clasico").color as Color) }); setAvisoDiseno(false); toast.success("Cambiamos tu CV al diseño Clásico. Lo que escribiste sigue igual."); }} />}

        <div className="no-print mt-4 flex rounded-xl border border-border bg-surface p-1 lg:hidden">
          {(["editar", "ver"] as const).map((v) => <button key={v} type="button" onClick={() => setVistaMovil(v)} className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-bold ${vistaMovil === v ? "bg-[#0a2f5c] text-white" : ""}`}>{v === "editar" ? <><Pencil className="size-4" /> Editar</> : <><Eye className="size-4" /> Ver mi CV</>}</button>)}
        </div>

        <div id="cv-zona" className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] xl:grid-cols-[16.5rem_minmax(0,1fr)_minmax(0,1.05fr)]">
          {/* Revisor + consejo del paso (computadora grande) */}
          <aside className="no-print hidden xl:block">
            <div className="sticky top-24 space-y-4">
              <Revisor r={revision} onArreglar={arreglar} />
              <OjoReclutadora texto={PASOS[i]!.ojo} />
            </div>
          </aside>

          {/* Editor */}
          <main lang="es" spellCheck className={`no-print min-w-0 ${vistaMovil === "ver" ? "hidden lg:block" : ""}`}>
            <div className="mb-4 xl:hidden"><Revisor r={revision} onArreglar={arreglar} compacto /></div>
            <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-soft)]">
              <div className="h-1 bg-muted" aria-hidden="true"><div className="h-full rounded-r-full bg-[#1d6ff2] transition-[width] duration-500" style={{ width: `${((i + 1) / PASOS.length) * 100}%` }} /></div>
              <div className="p-5 sm:p-7">
                <div className="mb-6 flex items-start gap-4">
                  <span className="cve-paso-aqui grid size-12 shrink-0 place-items-center rounded-2xl text-white"><IconoPaso className="size-6" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#1557c4]">Paso {i + 1} de {PASOS.length}</p>
                    <h2 className="font-display text-xl font-extrabold tracking-tight">{PASOS[i]!.t}</h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">{PASOS[i]!.sub}</p>
                  </div>
                </div>
                <div key={paso} className="vista-entra">
              {paso === "datos" && cargado && !cv.nombre.trim() && !cv.resumen.trim() && (
                <div className="mb-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border-2 border-[#1d6ff2] bg-[#1d6ff2]/[0.04] p-4"><p className="font-extrabold">Empezar de cero</p><p className="mt-1 text-sm text-muted-foreground">Te guiamos paso a paso, con ejemplos para tu puesto.</p></div>
                  <button type="button" onClick={() => setHerramienta("importar")} className="rounded-2xl border border-border p-4 text-left hover:border-[#1d6ff2]"><p className="flex items-center gap-2 font-extrabold"><Upload className="size-4" /> Ya tengo un CV</p><p className="mt-1 text-sm text-muted-foreground">Súbelo en PDF o Word y lo pasamos aquí para mejorarlo.</p></button>
                </div>
              )}
              {paso === "datos" && <PasoDatos cv={cv} setCV={setCV} />}
              {paso === "perfil" && <PasoPerfil cv={cv} setCV={setCV} rol={rol} rolElegido={rolElegido} setRol={setRolElegido} />}
              {paso === "experiencia" && <PasoExperiencia cv={cv} setCV={setCV} rol={rol} />}
              {paso === "formacion" && <PasoFormacion cv={cv} setCV={setCV} />}
              {paso === "habilidades" && <PasoHabilidades cv={cv} setCV={setCV} rol={rol} />}
              {paso === "otros" && <PasoOtros cv={cv} setCV={setCV} />}
              {paso === "diseno" && <PasoDiseno cv={cv} estilo={estilo} onEstilo={guardarEstilo} onCV={setCV} onVerTodos={() => setGaleria(true)} />}
                </div>
                <OjoReclutadora texto={PASOS[i]!.ojo} className="mt-6 xl:hidden" />
              <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-5">
                <button type="button" disabled={i === 0} onClick={() => setPaso(PASOS[i - 1]!.id)} className="inline-flex h-11 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:text-foreground disabled:invisible"><ChevronLeft className="size-4" /> Anterior</button>
                {i < PASOS.length - 1
                  ? <button type="button" onClick={() => setPaso(PASOS[i + 1]!.id)} className="inline-flex h-11 items-center gap-1 rounded-xl bg-[#0a2f5c] px-5 text-sm font-bold text-white">Siguiente: {PASOS[i + 1]!.t} <ChevronRight className="size-4" /></button>
                  : <span className="flex gap-2"><button type="button" onClick={() => void descargar()} className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-bold"><Download className="size-4" /> PDF</button><a href="#enviar-cv" className="btn-aplicar inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm"><Send className="size-4" /> Enviar a vacantes</a></span>}
              </div>
              </div>
            </div>
            <GuardarNube className="mt-4" />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <p>Tu CV se guarda solo en este equipo mientras escribes.</p>
              <button type="button" onClick={limpiar} className="font-semibold hover:text-destructive">Empezar de cero</button>
            </div>
          </main>

          {/* Vista previa sobre la mesa */}
          <div id="cv-vista" className={`min-w-0 ${vistaMovil === "editar" ? "hidden lg:block" : ""}`}>
            <div className="lg:sticky lg:top-24">
              <div className="cve-mesa rounded-3xl p-3 sm:p-4">
                <CambioRapido estilo={estilo} onEstilo={guardarEstilo} onVerTodos={() => setGaleria(true)} />
                <Vista cv={cv} estilo={estilo} ajuste={ajuste} onAmpliar={() => setAmpliar(true)} onMirada={cv.nombre.trim() ? () => setMirada(true) : undefined} />
                <div className="no-print mt-3 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => void descargar()} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-3 text-sm font-extrabold text-[#0a2f5c] transition-transform hover:-translate-y-0.5"><Download className="size-4" /> {bajando ? "Preparando…" : "Descargar PDF"}</button>
                  <a href="#enviar-cv" className="btn-aplicar inline-flex h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm"><Send className="size-4" /> Enviar a vacantes</a>
                </div>
              </div>
            </div>
          </div>
        </div>
        <Coleccion cv={cv} muestra={CV_MUESTRA} estilo={estilo} onElegir={(e) => { guardarEstilo(e); if (cv.nombre.trim()) setVistaMovil("ver"); document.getElementById("estudio")?.scrollIntoView({ behavior: "smooth", block: "start" }); toast.success(`Listo: diseño ${disenoDe(e.plantilla).t}.`); }} />
        <MasQueUnPDF onComparar={() => setHerramienta("comparar")} onCarta={abrirCarta} onEntrevista={() => setHerramienta("entrevista")} />
        <AvisoHuecos n={faltan} onAbrir={() => setLlenando(true)} className="mt-12" />
        <EnviarCV cv={cv} />
      </div>

      {herramienta === "comparar" && <Comparar cv={cv} setCV={setCV} onAplicar={(v) => { setHerramienta(null); aplicar(v); }} onCopia={versiones && versiones.lista.length < 8 ? (v) => { crear(`Para ${v.titulo}`.slice(0, 40), "copia"); toast.success("Copia creada. Tu CV original queda igual."); } : undefined} onCerrar={() => setHerramienta(null)} onCarta={(v) => { const empresa = v.empresa === "Empresa no indicada" ? "" : v.empresa; setCartaPara({ puesto: v.titulo, empresa }); setTextoCarta(carta(cv, v.titulo, empresa)); setHerramienta("carta"); }} />}
      {llenando && <Huecos cv={cv} setCV={setCV} onCerrar={cerrarHuecos} />}
      {mirada && <PrimeraMirada cv={cv} errores={errores.map((a) => a.texto)} onCerrar={cerrarMirada} onIr={(p) => { cerrarMirada(); irAlPaso(p); }}><Vista cv={cv} estilo={estilo} ajuste={ajuste} soloHoja /></PrimeraMirada>}
      {pendiente && <AntesDeBajar avisos={errores} onArreglar={arreglar} onCerrar={cerrarPendiente} onSeguir={() => { const q = pendiente; setPendiente(null); if (q === "pdf") void descargar("cv", true); else if (q === "word") void bajarWord(true); else void bajarImagen(true); }} />}
      {herramienta === "entrevista" && <Suspense fallback={null}><EnVivo rol={rol} onCerrar={() => setHerramienta(null)} /></Suspense>}
      {ampliar && (
        <div className="no-print fixed inset-0 z-[70] overflow-y-auto bg-[#0a1a33]/80 p-4 sm:p-8" role="dialog" aria-modal="true" aria-label="Tu CV en grande" onClick={() => setAmpliar(false)}>
          <div className="mx-auto max-w-[820px]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between text-white"><p className="font-bold">Así lo verá la empresa</p><button type="button" onClick={() => setAmpliar(false)} className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-bold hover:bg-white/20"><X className="size-4" /> Cerrar</button></div>
            <Vista cv={cv} estilo={estilo} ajuste={ajuste} />
          </div>
        </div>
      )}
      {herramienta === "importar" && <Importar actual={cv} onUsar={(nuevo) => { setCV(nuevo); setPaso("datos"); setHerramienta(null); toast.success("Listo. Revisa cada paso: lo que no reconocimos, agrégalo a mano."); }} onCerrar={() => setHerramienta(null)} />}
      {herramienta === "carta" && <Carta inicial={cartaPara} texto={textoCarta} setTexto={setTextoCarta} cv={cv} onCerrar={() => setHerramienta(null)} onDescargar={() => void descargar("carta")} />}
      {galeria && <ModalGaleria cv={cv} muestra={CV_MUESTRA} estilo={estilo} onEstilo={guardarEstilo} onCerrar={cerrarGaleria} />}
      {listo && <Listo pdf={listo} onCerrar={cerrarListo} onImprimir={() => { const q = listo.carta ? "carta" : "cv"; cerrarListo(); imprimirHoja(q); }} onEnviar={() => { cerrarListo(); document.getElementById("enviar-cv")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} />}
      {montado && <BarraMovil viendo={vistaMovil === "ver"} bajando={bajando} onVer={() => { setVistaMovil((v) => (v === "ver" ? "editar" : "ver")); document.getElementById("cv-zona")?.scrollIntoView({ block: "start" }); }} onDisenos={() => setGaleria(true)} onDescargar={() => void descargar()} />}
      {medidor}
      {montado && createPortal(
        <div id="cv-imprimible" aria-hidden="true">
          {imprimir === "cv" ? <HojaPagina cv={cv} estilo={estilo} ajuste={ajuste} /> : <div className="cv-carta" style={{ fontFamily: letrasDe(estilo.plantilla, estilo.fuente).cuerpo.css }}>{textoCarta}</div>}
        </div>,
        document.body,
      )}

      <div className="no-print"><Footer /></div>
      <style>{`
        @media print {
          /* Sin márgenes: así el navegador no agrega fecha, título, enlace ni número de página. */
          @page { size: A4; margin: 0; }
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
          body > *:not(#cv-imprimible) { display: none !important; }
          #cv-imprimible { display: block !important; position: static !important; visibility: visible !important; }
        }
      `}</style>
    </div>
  );
}

/* ───────── Vista previa a escala, con aviso de una página ───────── */

const ANCHO = 794; // A4 a 96 ppp
function Vista({ cv, estilo, ajuste, onAmpliar, onMirada, soloHoja = false }: { cv: CV; estilo: Estilo; ajuste: Ajuste; onAmpliar?: () => void; onMirada?: () => void; soloHoja?: boolean }) {
  const marco = useRef<HTMLDivElement>(null);
  const hoja = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  const [alto, setAlto] = useState(1123);
  useLayoutEffect(() => {
    const m = marco.current, h = hoja.current;
    if (!m || !h) return;
    const medir = () => { setEscala(Math.min(1, m.clientWidth / ANCHO)); setAlto(h.offsetHeight); };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(m); ro.observe(h);
    return () => ro.disconnect();
  }, []);
  const paginas = ajuste.paginas;
  return (
    <div>
      {!soloHoja && <div className="no-print mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="flex flex-wrap items-center gap-2"><span className="font-extrabold text-white">Así queda</span>{onAmpliar && <button type="button" onClick={onAmpliar} className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs font-bold text-white hover:bg-white/20"><Expand className="size-3.5" /> Ampliar</button>}{onMirada && <button type="button" onClick={onMirada} className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#ffd84d] px-2.5 text-xs font-extrabold text-[#0a2f5c] hover:brightness-105"><Eye className="size-3.5" /> Prueba de 7 segundos</button>}</span>
        {paginas === 2 && cv.experiencia.filter((e) => e.puesto.trim()).length >= 4 ? <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f6eb] px-2.5 py-1 text-xs font-bold text-success"><CheckCircle2 className="size-3.5" /> 2 páginas, bien para tu trayectoria</span>
          : paginas > 1 ? <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff1cc] px-2.5 py-1 text-xs font-bold text-[#7a4a00]"><AlertTriangle className="size-3.5" /> Ocupa {paginas} páginas{estilo.plantilla !== "compacto" && ": prueba «Compacto»"}</span>
          : <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f6eb] px-2.5 py-1 text-xs font-bold text-success"><CheckCircle2 className="size-3.5" /> Cabe en una página</span>}
      </div>}
      <div ref={marco} className="relative w-full" style={{ height: alto * escala }}>
        <div ref={hoja} className="absolute left-0 top-0 origin-top-left" style={{ width: ANCHO, transform: `scale(${escala})` }}>
          <HojaPagina cv={cv} estilo={estilo} ajuste={ajuste} />
        </div>
        {Array.from({ length: paginas - 1 }, (_, k) => <div key={k} aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-2.5 -translate-y-1/2 bg-[#143a6b]" style={{ top: ALTO_A4 * (k + 1) * escala }} />)}
      </div>
    </div>
  );
}

/* ───────── Barra fija del celular ───────── */

function BarraMovil({ viendo, bajando, onVer, onDisenos, onDescargar }: { viendo: boolean; bajando: boolean; onVer: () => void; onDisenos: () => void; onDescargar: () => void }) {
  const [aqui, setAqui] = useState(false);
  useEffect(() => {
    const z = document.getElementById("cv-zona");
    if (!z) return;
    const io = new IntersectionObserver((es) => setAqui(!!es[es.length - 1]?.isIntersecting), { rootMargin: "-35% 0px -20% 0px" });
    io.observe(z);
    return () => io.disconnect();
  }, []);
  useEffect(() => { document.body.toggleAttribute("data-barra-cv", aqui); return () => document.body.removeAttribute("data-barra-cv"); }, [aqui]);
  if (!aqui) return null;
  const b = "flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-extrabold";
  return (
    <div className="cv-barra no-print fixed inset-x-0 bottom-0 z-50 flex gap-2 border-t border-border bg-surface px-3 pb-[max(.625rem,env(safe-area-inset-bottom))] pt-2.5 lg:hidden">
      <button type="button" onClick={onVer} className={`${b} bg-[#0a2f5c] text-white`}>{viendo ? <><Pencil className="size-4" /> Editar</> : <><Eye className="size-4" /> Ver mi CV</>}</button>
      <button type="button" onClick={onDisenos} className={`${b} border border-border`}><Palette className="size-4" /> Diseños</button>
      <button type="button" onClick={onDescargar} disabled={bajando} className={`${b} btn-aplicar`}><Download className="size-4" /> {bajando ? "Un momento" : "PDF"}</button>
    </div>
  );
}

/* ───────── Revisor ───────── */

const ORDEN_AVISO = { error: 0, mejora: 1, bien: 2 } as const;
function Revisor({ r, onArreglar, compacto = false }: { r: ReturnType<typeof revisar>; onArreglar: (a: Aviso) => void; compacto?: boolean }) {
  const [abierto, setAbierto] = useState(!compacto);
  const pendientes = r.avisos.filter((a) => a.tipo !== "bien");
  const nivel = nivelCV(r.puntos);
  return (
    <section className="overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-soft)]" aria-label="Revisor del CV">
      <button type="button" onClick={() => setAbierto((x) => !x)} className="flex w-full items-center gap-3.5 p-4 text-left" aria-expanded={abierto}>
        <Anillo puntos={r.puntos} color={nivel.color} lado={compacto ? 52 : 60} />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-extrabold uppercase tracking-[0.08em] text-muted-foreground">Revisor del CV</span>
          <span className="block text-[15px] font-extrabold leading-tight" style={{ color: nivel.color }}>{nivel.t}</span>
          <span className="block text-xs text-muted-foreground">{pendientes.length ? `${pendientes.length} ${pendientes.length === 1 ? "cosa por mejorar" : "cosas por mejorar"}` : "¡Todo se ve bien!"}</span>
        </span>
        <ChevronRight className={`size-4 shrink-0 text-muted-foreground transition-transform ${abierto ? "rotate-90" : ""}`} />
      </button>
      {abierto && (
        <ul className="space-y-0.5 border-t border-border p-2.5">
          {[...r.avisos].sort((a, b) => ORDEN_AVISO[a.tipo] - ORDEN_AVISO[b.tipo]).slice(0, 8).map((a, j) => (
            <li key={j}><button type="button" onClick={() => onArreglar(a)} className="flex w-full items-start gap-2 rounded-xl p-2 text-left text-[13px] leading-snug hover:bg-secondary">
              {a.tipo === "error" ? <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-destructive" /> : a.tipo === "mejora" ? <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-[#9a5b00]" /> : <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />}
              <span>{a.texto}</span>
            </button></li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ───────── Pasos ───────── */

type P = { cv: CV; setCV: (cv: CV) => void };

function PasoDatos({ cv, setCV }: P) {
  const set = (k: keyof CV) => (e: React.ChangeEvent<HTMLInputElement>) => setCV({ ...cv, [k]: e.target.value });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="sm:col-span-2"><span className={etiqueta}>Nombre completo</span><input id="cv-nombre" value={cv.nombre} onChange={set("nombre")} className={campo} placeholder="Ej.: María Pérez" autoComplete="name" /></label>
      <label className="sm:col-span-2"><span className={etiqueta}>Puesto que buscas</span><input value={cv.puesto} onChange={set("puesto")} className={campo} placeholder="Ej.: Asistente administrativa" list="puestos-sugeridos" /><span className="mt-1 block text-xs text-muted-foreground">Con esto te damos ejemplos para tu perfil, tus logros y tus habilidades.</span></label>
      <datalist id="puestos-sugeridos">{["Cajera", "Servicio al cliente", "Agente de call center", "Auxiliar de almacén", "Asistente administrativa", "Recepcionista", "Vendedor", "Chofer", "Mesero", "Auxiliar contable", "Operaria de producción", "Soporte técnico"].map((x) => <option key={x} value={x} />)}</datalist>
      <label><span className={etiqueta}>WhatsApp / teléfono</span><input value={cv.telefono} onChange={set("telefono")} className={campo} placeholder="809-000-0000" inputMode="tel" autoComplete="tel" /></label>
      <label><span className={etiqueta}>Correo</span><input value={cv.correo} onChange={set("correo")} className={campo} placeholder="nombre.apellido@gmail.com" inputMode="email" autoComplete="email" /></label>
      <label><span className={etiqueta}>Ciudad o provincia</span><input value={cv.ciudad} onChange={set("ciudad")} className={campo} placeholder="Ej.: Santiago" /></label>
      <label><span className={etiqueta}>LinkedIn <span className="font-normal text-muted-foreground">(opcional)</span></span><input value={cv.linkedin} onChange={set("linkedin")} className={campo} placeholder="linkedin.com/in/tu-nombre" /></label>
      <p className="flex items-start gap-2 rounded-xl bg-secondary/60 p-3 text-[13px] text-muted-foreground sm:col-span-2"><Lightbulb className="mt-0.5 size-4 shrink-0 text-[#1557c4]" /> No pongas foto, cédula, edad, estado civil ni religión. No hacen falta y así te evalúan por lo que sabes hacer.</p>
    </div>
  );
}

function SelectorRol({ rol, rolElegido, setRol }: { rol: Rol | null; rolElegido: string; setRol: (v: string) => void }) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold text-muted-foreground">Ejemplos para:</span>
      <select value={rolElegido || rol?.id || ""} onChange={(e) => setRol(e.target.value)} className="h-9 rounded-lg border border-border bg-surface px-2 text-sm font-semibold">
        {!rol && <option value="">Elige tu área</option>}
        {ROLES.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
      </select>
    </label>
  );
}

function PasoPerfil({ cv, setCV, rol, rolElegido, setRol }: P & { rol: Rol | null; rolElegido: string; setRol: (v: string) => void }) {
  const n = cv.resumen.trim().length;
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="cv-resumen" className={etiqueta}>Sobre ti, en 2 o 3 líneas</label>
        <textarea id="cv-resumen" value={cv.resumen} onChange={(e) => setCV({ ...cv, resumen: e.target.value })} rows={5} className={area} placeholder="Qué sabes hacer, cuánta experiencia tienes y qué buscas." />
        <p className={`mt-1 text-right text-xs ${n > 450 ? "font-bold text-[#8a5200]" : "text-muted-foreground"}`}>{n} caracteres {n > 450 ? "· muy largo" : n >= 120 ? "· buen largo" : ""}</p>
      </div>
      {(cv.experiencia.some((e) => e.puesto.trim()) || cv.puesto.trim()) && (
        <div className="rounded-2xl border border-[#1d6ff2]/25 bg-[#1d6ff2]/[0.04] p-4">
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#1557c4]"><Wand2 className="size-4" /> Escrito con tus propios datos</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Lo armamos con tu puesto, tus años de experiencia, tus empresas, tus habilidades y tus logros. Revísalo y ajústalo.</p>
          <ul className="mt-3 space-y-2">
            {perfilDesdeDatos(cv).map((r) => (
              <li key={r} className="rounded-xl border border-border bg-surface p-3 text-[14px] leading-relaxed">
                <Corchetes texto={r} />
                <button type="button" onClick={() => { setCV({ ...cv, resumen: r }); toast.success("Perfil puesto. Puedes editarlo arriba."); }} className="mt-2 block text-sm font-bold text-[#1557c4] hover:underline">Usar este</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="rounded-2xl bg-background p-4">
        <SelectorRol rol={rol} rolElegido={rolElegido} setRol={setRol} />
        {rol ? (
          <ul className="mt-3 space-y-2">
            {rol.resumenes.map((r) => (
              <li key={r} className="rounded-xl border border-border bg-surface p-3 text-[14px] leading-relaxed">
                <Corchetes texto={r} />
                <button type="button" onClick={() => { setCV({ ...cv, resumen: r }); toast.success("Ejemplo puesto. Cambia lo que está entre [corchetes] por tus datos."); }} className="mt-2 block text-sm font-bold text-[#1557c4] hover:underline">Usar este ejemplo</button>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-muted-foreground">Escribe en «Tus datos» el puesto que buscas, o elige tu área, y te mostramos ejemplos.</p>}
      </div>
    </div>
  );
}

/** Botón «Mejorar redacción» de un logro: propone versiones con verbo de acción y pide el número que falta. */
function Mejorar({ texto, onUsar }: { texto: string; onUsar: (t: string) => void }) {
  const [abierto, setAbierto] = useState(false);
  const ops = abierto ? mejorarLogro(texto) : [];
  return (
    <div className="mt-1">
      <button type="button" onClick={() => setAbierto((x) => !x)} className="inline-flex items-center gap-1 text-xs font-bold text-[#1557c4] hover:underline"><Wand2 className="size-3.5" /> {abierto ? "Ocultar ideas" : "Mejorar redacción"}</button>
      {abierto && (ops.length ? (
        <ul className="mt-1.5 space-y-1.5 rounded-xl border border-[#1d6ff2]/25 bg-surface p-2">
          {ops.map((o) => <li key={o.texto}><button type="button" onClick={() => { onUsar(o.texto); setAbierto(false); }} className="w-full rounded-lg p-2 text-left text-[13px] hover:bg-secondary"><span className="block"><Corchetes texto={o.texto} /></span><span className="mt-0.5 block text-[11px] font-semibold text-muted-foreground">{o.razon}</span></button></li>)}
        </ul>
      ) : <p className="mt-1 text-xs text-success">Este logro ya está bien escrito.</p>)}
    </div>
  );
}

function Corchetes({ texto }: { texto: string }) {
  return <>{texto.split(/(\[[^\]]+\])/).map((p, i) => p.startsWith("[") ? <mark key={i} className="rounded bg-[#ffd84d]/50 px-0.5 text-inherit">{p}</mark> : <span key={i}>{p}</span>)}</>;
}

function PasoExperiencia({ cv, setCV, rol }: P & { rol: Rol | null }) {
  const [abierta, setAbierta] = useState(0);
  const setExp = (j: number, cambios: Partial<Experiencia>) => setCV({ ...cv, experiencia: cv.experiencia.map((x, k) => (k === j ? { ...x, ...cambios } : x)) });
  const mover = (j: number, d: -1 | 1) => { const l = [...cv.experiencia]; const t = l[j + d]; if (!t) return; l[j + d] = l[j]!; l[j] = t; setCV({ ...cv, experiencia: l }); setAbierta(j + d); };
  const agregar = () => { setCV({ ...cv, experiencia: [...cv.experiencia, { puesto: "", empresa: "", desde: "", hasta: "", logros: "" }] }); setAbierta(cv.experiencia.length); };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">La más reciente primero. ¿Primer empleo? Pon pasantías, voluntariado o trabajos informales: cuentan.</p>
      {cv.experiencia.map((e, j) => {
        const logros = e.logros ? e.logros.split("\n") : [""];
        const setLogro = (k: number, v: string) => setExp(j, { logros: logros.map((x, m) => (m === k ? v : x)).join("\n") });
        return (
          <div key={j} className={`rounded-2xl border ${abierta === j ? "border-[#1d6ff2]/40 bg-background" : "border-border"}`}>
            <div className="flex items-center gap-2 p-3">
              <button type="button" onClick={() => setAbierta(abierta === j ? -1 : j)} className="min-w-0 flex-1 text-left">
                <span className="block truncate font-bold">{e.puesto || `Experiencia ${j + 1}`}</span>
                <span className="block truncate text-xs text-muted-foreground">{[e.empresa, [e.desde, e.hasta || (e.desde ? "actualidad" : "")].filter(Boolean).join(" – ")].filter(Boolean).join(" · ") || "Toca para llenar"}</span>
              </button>
              <button type="button" disabled={j === 0} onClick={() => mover(j, -1)} aria-label="Subir" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted disabled:opacity-30"><ArrowUp className="size-4" /></button>
              <button type="button" disabled={j === cv.experiencia.length - 1} onClick={() => mover(j, 1)} aria-label="Bajar" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted disabled:opacity-30"><ArrowDown className="size-4" /></button>
              {cv.experiencia.length > 1 && <button type="button" onClick={() => { if (confirm("¿Quitar esta experiencia?")) setCV({ ...cv, experiencia: cv.experiencia.filter((_, k) => k !== j) }); }} aria-label="Quitar" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="size-4" /></button>}
            </div>
            {abierta === j && (
              <div className="space-y-4 border-t border-border p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label><span className={etiqueta}>Puesto</span><input value={e.puesto} onChange={(ev) => setExp(j, { puesto: ev.target.value })} className={campo} placeholder="Ej.: Cajera" /></label>
                  <label><span className={etiqueta}>Empresa</span><input value={e.empresa} onChange={(ev) => setExp(j, { empresa: ev.target.value })} className={campo} placeholder="Ej.: Supermercado Bravo" /></label>
                  <label><span className={etiqueta}>Desde</span><input value={e.desde} onChange={(ev) => setExp(j, { desde: ev.target.value })} className={campo} placeholder="Ej.: Mar. 2022" /></label>
                  <label><span className={etiqueta}>Hasta</span><input value={e.hasta} onChange={(ev) => setExp(j, { hasta: ev.target.value })} className={campo} placeholder="Vacío si trabajas aquí" /></label>
                </div>
                <div>
                  <p className={etiqueta}>Qué lograste <span className="font-normal text-muted-foreground">(una idea por línea)</span></p>
                  <ul className="space-y-2">
                    {logros.map((l, k) => (
                      <li key={k} className="flex items-start gap-2">
                        <span aria-hidden="true" className="mt-4 size-1.5 shrink-0 rounded-full bg-[#1d6ff2]" />
                        <div className="min-w-0 flex-1">
                          <textarea value={l} onChange={(ev) => setLogro(k, ev.target.value.replace(/\n/g, " "))} rows={2} className={`${area} text-[14px]`} placeholder="Ej.: Atendía 60 clientes al día y bajé las quejas a la mitad." />
                          {l.trim().length > 6 && <Mejorar texto={l} onUsar={(t) => setLogro(k, t)} />}
                        </div>
                        {logros.length > 1 && <button type="button" onClick={() => setExp(j, { logros: logros.filter((_, m) => m !== k).join("\n") })} aria-label="Quitar logro" className="mt-2 grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:text-destructive"><X className="size-4" /></button>}
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => setExp(j, { logros: [...logros, ""].join("\n") })} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-[#1557c4]"><Plus className="size-4" /> Otro logro</button>
                  <div className="mt-3">
                    <p className="text-xs font-semibold text-muted-foreground">Empieza con un verbo:</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">{VERBOS.slice(0, 10).map((v) => <button key={v} type="button" onClick={() => { const ult = logros.length - 1; const vacio = !logros[ult]!.trim(); setExp(j, { logros: (vacio ? logros.map((x, m) => (m === ult ? `${v} ` : x)) : [...logros, `${v} `]).join("\n") }); }} className="rounded-md bg-secondary px-2 py-1 text-xs font-semibold text-primary hover:bg-[#1d6ff2]/15">{v}</button>)}</div>
                  </div>
                  {rol && (
                    <div className="mt-4 rounded-xl bg-[#ffd84d]/15 p-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-[#6b5000]"><Lightbulb className="size-3.5" /> Ideas de logros para {rol.nombre.toLowerCase()}. Cambia los [corchetes] por tus números reales.</p>
                      <ul className="mt-2 space-y-1.5">{rol.logros.map((x) => <li key={x}><button type="button" onClick={() => { const limpio = logros.filter((y) => y.trim()); setExp(j, { logros: [...limpio, x].join("\n") }); }} className="flex w-full items-start gap-2 rounded-lg p-1.5 text-left text-[13px] hover:bg-white"><Plus className="mt-0.5 size-3.5 shrink-0 text-[#1557c4]" /><span><Corchetes texto={x} /></span></button></li>)}</ul>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
      <button type="button" onClick={agregar} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border py-3 text-sm font-bold text-[#1557c4] hover:border-[#1d6ff2]"><Plus className="size-4" /> Agregar otra experiencia</button>
    </div>
  );
}

function ListaSimple<T extends Educacion | Curso>({ items, onCambio, nuevo, campos, agregarTexto }: { items: T[]; onCambio: (l: T[]) => void; nuevo: T; campos: { k: keyof T; ph: string; ancho?: string }[]; agregarTexto: string }) {
  return (
    <div className="space-y-2">
      {items.map((it, j) => (
        <div key={j} className="flex items-start gap-2">
          <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1.3fr_1fr_6rem]">
            {campos.map((c) => <input key={String(c.k)} value={String(it[c.k] ?? "")} onChange={(e) => onCambio(items.map((x, m) => (m === j ? { ...x, [c.k]: e.target.value } : x)))} className={campo} placeholder={c.ph} />)}
          </div>
          <button type="button" onClick={() => onCambio(items.filter((_, m) => m !== j))} aria-label="Quitar" className="mt-1.5 grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
        </div>
      ))}
      <button type="button" onClick={() => onCambio([...items, { ...nuevo }])} className="inline-flex items-center gap-1 text-sm font-bold text-[#1557c4]"><Plus className="size-4" /> {agregarTexto}</button>
    </div>
  );
}

function PasoFormacion({ cv, setCV }: P) {
  return (
    <div className="space-y-6">
      <div>
        <p className={etiqueta}>Estudios</p>
        <ListaSimple items={cv.educacion} onCambio={(l) => setCV({ ...cv, educacion: l })} nuevo={{ titulo: "", centro: "", anio: "" }} agregarTexto="Agregar estudio" campos={[{ k: "titulo", ph: "Título (ej.: Bachiller, Lic. en Contabilidad)" }, { k: "centro", ph: "Centro (ej.: UASD, PUCMM)" }, { k: "anio", ph: "Año" }]} />
      </div>
      <div>
        <p className={etiqueta}>Cursos y certificaciones</p>
        <p className="-mt-1 mb-2 text-xs text-muted-foreground">INFOTEP, diplomados, cursos en línea… Suman mucho, sobre todo si estás empezando.</p>
        <ListaSimple items={cv.cursos} onCambio={(l) => setCV({ ...cv, cursos: l })} nuevo={{ nombre: "", centro: "", anio: "" }} agregarTexto="Agregar curso" campos={[{ k: "nombre", ph: "Curso (ej.: Excel intermedio)" }, { k: "centro", ph: "Centro (ej.: INFOTEP)" }, { k: "anio", ph: "Año" }]} />
      </div>
    </div>
  );
}

function PasoHabilidades({ cv, setCV, rol }: P & { rol: Rol | null }) {
  const [nueva, setNueva] = useState("");
  const [idioma, setIdioma] = useState("Inglés");
  const [nivel, setNivel] = useState("Básico");
  const hab = cv.habilidades.split(",").map((h) => h.trim()).filter(Boolean);
  const idiomas = cv.idiomas.split(",").map((h) => h.trim()).filter(Boolean);
  const setHab = (l: string[]) => setCV({ ...cv, habilidades: [...new Set(l)].join(", ") });
  const agregar = (h: string) => { const t = h.trim(); if (t && !hab.some((x) => x.toLowerCase() === t.toLowerCase())) setHab([...hab, t]); };
  return (
    <div className="space-y-6">
      <div>
        <p className={etiqueta}>Tus habilidades <span className="font-normal text-muted-foreground">({hab.length}; lo ideal es de 6 a 12)</span></p>
        <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-xl border border-border bg-background p-2">
          {hab.map((h) => <span key={h} className="inline-flex items-center gap-1 rounded-full bg-[#0a2f5c] py-1 pl-3 pr-1.5 text-[13px] font-semibold text-white">{h}<button type="button" onClick={() => setHab(hab.filter((x) => x !== h))} aria-label={`Quitar ${h}`} className="grid size-5 place-items-center rounded-full hover:bg-white/20"><X className="size-3" /></button></span>)}
          <input value={nueva} onChange={(e) => setNueva(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); agregar(nueva); setNueva(""); } }} onBlur={() => { if (nueva.trim()) { agregar(nueva); setNueva(""); } }} placeholder={hab.length ? "Escribe otra y pulsa Enter" : "Escribe una habilidad y pulsa Enter"} className="h-8 min-w-[10rem] flex-1 bg-transparent px-2 text-[14px] outline-none" />
        </div>
        {rol && (
          <div className="mt-3">
            <p className="text-xs font-semibold text-muted-foreground">Comunes en {rol.nombre.toLowerCase()} (toca las que sabes hacer):</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{rol.habilidades.filter((h) => !hab.some((x) => x.toLowerCase() === h.toLowerCase())).map((h) => <button key={h} type="button" onClick={() => agregar(h)} className={chip}><Plus className="size-3" />{h}</button>)}</div>
          </div>
        )}
      </div>
      <PromoInsignias />
      <div>
        <p className={etiqueta}>Idiomas</p>
        <div className="flex flex-wrap gap-1.5">{idiomas.map((x) => <span key={x} className="inline-flex items-center gap-1 rounded-full bg-secondary py-1 pl-3 pr-1.5 text-[13px] font-semibold text-primary">{x}<button type="button" onClick={() => setCV({ ...cv, idiomas: idiomas.filter((y) => y !== x).join(", ") })} aria-label={`Quitar ${x}`} className="grid size-5 place-items-center rounded-full hover:bg-white"><X className="size-3" /></button></span>)}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <select value={idioma} onChange={(e) => setIdioma(e.target.value)} className="h-10 rounded-xl border border-border bg-surface px-3 text-sm">{IDIOMAS.map((x) => <option key={x}>{x}</option>)}</select>
          <select value={nivel} onChange={(e) => setNivel(e.target.value)} className="h-10 rounded-xl border border-border bg-surface px-3 text-sm">{NIVELES.map((x) => <option key={x}>{x}</option>)}</select>
          <button type="button" onClick={() => { const v = `${idioma} (${nivel.toLowerCase()})`; const sin = idiomas.filter((y) => !y.startsWith(idioma)); setCV({ ...cv, idiomas: [...sin, v].join(", ") }); }} className="inline-flex h-10 items-center gap-1 rounded-xl bg-[#0a2f5c] px-4 text-sm font-bold text-white"><Plus className="size-4" /> Agregar</button>
        </div>
      </div>
    </div>
  );
}

function PasoOtros({ cv, setCV }: P) {
  const disp = ["Inmediata", "Turnos rotativos", "Fines de semana", "Medio tiempo", "Viajar", "Trabajo remoto"];
  return (
    <div className="space-y-5">
      <label className="block"><span className={etiqueta}>Licencia de conducir</span>
        <select value={cv.licencia} onChange={(e) => setCV({ ...cv, licencia: e.target.value })} className={campo}>
          <option value="">No poner</option>
          {["Categoría 1 (motor)", "Categoría 2", "Categoría 3", "Categoría 4", "Categoría 2 y motor"].map((x) => <option key={x}>{x}</option>)}
        </select>
      </label>
      <div>
        <label htmlFor="cv-disp" className={etiqueta}>Disponibilidad</label>
        <input id="cv-disp" value={cv.disponibilidad} onChange={(e) => setCV({ ...cv, disponibilidad: e.target.value })} className={campo} placeholder="Ej.: Inmediata, turnos rotativos" />
        <div className="mt-2 flex flex-wrap gap-1.5">{disp.map((d) => <button key={d} type="button" onClick={() => { const l = cv.disponibilidad.split(",").map((x) => x.trim()).filter(Boolean); setCV({ ...cv, disponibilidad: (l.includes(d) ? l.filter((x) => x !== d) : [...l, d]).join(", ") }); }} aria-pressed={cv.disponibilidad.includes(d)} className={`${chip} ${cv.disponibilidad.includes(d) ? "border-[#1d6ff2] bg-[#1d6ff2]/10 text-[#1557c4]" : ""}`}>{cv.disponibilidad.includes(d) && <Check className="size-3" />}{d}</button>)}</div>
      </div>
      <label className="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5">
        <span><span className="block text-sm font-bold">«Referencias disponibles a solicitud»</span><span className="text-xs text-muted-foreground">No pongas teléfonos de referencias en el CV: dalos cuando te los pidan.</span></span>
        <input type="checkbox" checked={cv.referencias} onChange={(e) => setCV({ ...cv, referencias: e.target.checked })} className="size-5 shrink-0" />
      </label>
    </div>
  );
}

function PasoDiseno({ cv, estilo, onEstilo, onCV, onVerTodos }: { cv: CV; estilo: Estilo; onEstilo: (e: Estilo) => void; onCV: (cv: CV) => void; onVerTodos: () => void }) {
  const boton = (activo: boolean) => `h-11 rounded-lg px-4 text-sm font-semibold ${activo ? "bg-[#0a2f5c] text-white" : "text-muted-foreground hover:text-foreground"}`;
  const d = disenoDe(estilo.plantilla);
  return (
    <div className="space-y-7">
      <div>
        <Sugeridos cv={cv} muestra={CV_MUESTRA} estilo={estilo} onElegir={onEstilo} />
        <button type="button" onClick={onVerTodos} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0a2f5c] px-5 text-sm font-bold text-white"><Palette className="size-4" /> Ver los {TOTAL_DISENOS} diseños</button>
      </div>
      <div>
        <p className={etiqueta}>Color</p>
        <PuntosColor estilo={estilo} onEstilo={onEstilo} claro />
      </div>
      <div>
        <p className={etiqueta}>Letra</p>
        <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-background p-1">
          {FUENTES.map((f) => <button key={f.id} type="button" onClick={() => onEstilo({ ...estilo, fuente: f.id })} aria-pressed={estilo.fuente === f.id} className={boton(estilo.fuente === f.id)} style={{ fontFamily: letrasDe(estilo.plantilla, f.id).cuerpo.css }}>{f.t}</button>)}
        </div>
      </div>
      {!["primero"].includes(estilo.plantilla) && (
        <div>
          <p className={etiqueta}>Orden de las secciones</p>
          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-background p-1">
            {([[false, "Experiencia primero"], [true, "Estudios primero"]] as const).map(([v, t]) => <button key={t} type="button" onClick={() => onCV({ ...cv, formacionPrimero: v })} aria-pressed={!!cv.formacionPrimero === v} className={boton(!!cv.formacionPrimero === v)}>{t}</button>)}
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">Si estás empezando o eres estudiante, pon tus estudios primero.</p>
        </div>
      )}
      <p className="flex items-start gap-2 rounded-xl bg-secondary/60 p-3 text-[13px] text-muted-foreground"><Lightbulb className="mt-0.5 size-4 shrink-0 text-[#1557c4]" /> {d.col === 1 ? `«${d.t}» va en una columna: es lo más seguro para subirlo a portales y páginas de empresas.` : `«${d.t}» va en dos columnas: úsalo para enviarlo directo a una persona. Para subirlo a un portal, elige uno de una columna.`}</p>
    </div>
  );
}

/* ───────── Herramientas ───────── */

function Modal({ titulo, onCerrar, children, ancho = "max-w-2xl" }: { titulo: string; onCerrar: () => void; children: React.ReactNode; ancho?: string }) {
  useEffect(() => { const t = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); }; document.addEventListener("keydown", t); return () => document.removeEventListener("keydown", t); }, [onCerrar]);
  return (
    <div className="no-print fixed inset-0 z-[70] grid place-items-end sm:place-items-center" role="dialog" aria-modal="true" aria-label={titulo}>
      <button type="button" tabIndex={-1} aria-label="Cerrar" onClick={onCerrar} className="absolute inset-0 bg-[#0a1a33]/50" />
      <div className={`relative flex max-h-[92vh] w-full ${ancho} flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl`}>
        <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4"><h2 className="font-display text-lg font-extrabold">{titulo}</h2><button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid size-9 place-items-center rounded-lg hover:bg-muted"><X className="size-5" /></button></header>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

function Comparar({ cv, setCV, onCerrar, onCarta, onAplicar, onCopia }: P & { onCopia?: (v: Vacante) => void; onCerrar: () => void; onCarta: (v: Vacante) => void; onAplicar: (v: Vacante) => void }) {
  const { jobs } = useVacantes();
  const [q, setQ] = useState(cv.puesto);
  const [elegida, setElegida] = useState<Vacante | null>(null);
  const [copiada, setCopiada] = useState("");
  const lista = jobs.filter((j) => j.requisitos.length > 0 && (!q.trim() || relevancia(j, palabras(q)) >= 2)).slice(0, 12);
  const texto = textoCV(cv);
  const k = elegida ? coincidencia(texto, elegida.requisitos) : null;
  const hab = cv.habilidades.split(",").map((h) => h.trim()).filter(Boolean);
  return (
    <Modal titulo="Compara tu CV con una vacante" onCerrar={onCerrar}>
      {!elegida ? (
        <>
          <p className="text-sm text-muted-foreground">Elige una vacante y te decimos qué requisitos ya aparecen en tu CV y cuáles faltan.</p>
          <label className="relative mt-3 block"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca por puesto o empresa" className={`${campo} pl-9`} /></label>
          <ul className="mt-3 divide-y divide-border rounded-2xl border border-border">
            {lista.map((j) => <li key={j.id}><button type="button" onClick={() => setElegida(j)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-secondary/50"><span className="min-w-0"><span className="block truncate font-bold">{j.titulo}</span><span className="block truncate text-xs text-muted-foreground">{j.empresa} · {j.provincia}</span></span><ChevronRight className="size-4 shrink-0 text-muted-foreground" /></button></li>)}
            {!lista.length && <li className="p-4 text-sm text-muted-foreground">No encontramos vacantes con esa búsqueda.</li>}
          </ul>
        </>
      ) : (
        <>
          <button type="button" onClick={() => setElegida(null)} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" /> Elegir otra</button>
          <h3 className="text-lg font-extrabold">{elegida.titulo}</h3>
          <p className="text-sm text-muted-foreground">{elegida.empresa}</p>
          {onCopia && copiada !== elegida.id && <button type="button" onClick={() => { onCopia(elegida); setCopiada(elegida.id); }} className="mt-3 flex w-full items-center gap-3 rounded-xl border border-border p-3 text-left hover:border-[#1d6ff2]"><Layers className="size-5 shrink-0 text-[#1557c4]" /><span><span className="block text-sm font-bold">Hacer una copia de mi CV para esta vacante</span><span className="block text-xs text-muted-foreground">La ajustas sin tocar tu CV original.</span></span></button>}
          {!k ? <p className="mt-4 rounded-xl bg-secondary/60 p-4 text-sm">Completa más tu CV (perfil, experiencia y habilidades) para poder compararlo.</p> : (
            <>
              <div className="mt-4 flex items-center gap-4 rounded-2xl bg-background p-4">
                <span className="font-display text-4xl font-extrabold tabular-nums" style={{ color: k.ok.length / k.total >= 0.7 ? "#0f7a43" : k.ok.length / k.total >= 0.4 ? "#1d6ff2" : "#c27803" }}>{Math.round((k.ok.length / k.total) * 100)}%</span>
                <span className="text-sm"><b>{k.ok.length} de {k.total} requisitos</b> aparecen en tu CV.<br /><span className="text-muted-foreground">Es una guía por palabras, no una decisión.</span></span>
              </div>
              {k.ok.length > 0 && <><p className="mt-4 text-sm font-extrabold">Ya los tienes</p><ul className="mt-2 space-y-1.5">{k.ok.map((r) => <li key={r} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-success" />{r}</li>)}</ul></>}
              {k.falta.length > 0 && (
                <>
                  <p className="mt-4 text-sm font-extrabold">No aparecen en tu CV</p>
                  <p className="text-xs text-muted-foreground">Si de verdad lo sabes hacer, agrégalo. Si no, no lo pongas: te lo pueden preguntar en la entrevista.</p>
                  <ul className="mt-2 space-y-1.5">{k.falta.map((r) => {
                    const corto = r.length <= 40 ? r : "";
                    const ya = corto && hab.some((h) => h.toLowerCase() === corto.toLowerCase());
                    return <li key={r} className="flex items-start justify-between gap-3 rounded-lg p-1.5 text-sm hover:bg-secondary/40"><span className="flex items-start gap-2"><span className="mt-1.5 size-2 shrink-0 rounded-full border border-current text-muted-foreground" />{r}</span>{corto && !ya && <button type="button" onClick={() => { setCV({ ...cv, habilidades: [...hab, corto].join(", ") }); toast.success("Agregado a tus habilidades"); }} className="shrink-0 text-xs font-bold text-[#1557c4] hover:underline">Lo sé hacer</button>}</li>;
                  })}</ul>
                </>
              )}
            </>
          )}
          <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-4">
            <button type="button" onClick={() => onAplicar(elegida)} className="btn-aplicar inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm"><Send className="size-4" /> Aplicar con mi CV</button>
            <button type="button" onClick={() => onCarta(elegida)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-4 text-sm font-bold text-white"><FileText className="size-4" /> Hacer carta para esta vacante</button>
            <Link to="/vacantes/$id" params={{ id: elegida.id }} className="inline-flex h-11 items-center rounded-xl border border-border px-4 text-sm font-bold hover:border-[#1d6ff2]">Ver la vacante</Link>
          </div>
        </>
      )}
    </Modal>
  );
}

function Carta({ inicial, texto, setTexto, cv, onCerrar, onDescargar }: { inicial: { puesto: string; empresa: string }; texto: string; setTexto: (t: string) => void; cv: CV; onCerrar: () => void; onDescargar: () => void }) {
  const [puesto, setPuesto] = useState(inicial.puesto);
  const [empresa, setEmpresa] = useState(inicial.empresa);
  return (
    <Modal titulo="Carta de presentación" onCerrar={onCerrar}>
      <p className="text-sm text-muted-foreground">La armamos con los datos de tu CV. Revísala y cámbiala a tu gusto antes de enviarla.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input value={puesto} onChange={(e) => setPuesto(e.target.value)} placeholder="Puesto al que aplicas" className={campo} />
        <input value={empresa} onChange={(e) => setEmpresa(e.target.value)} placeholder="Empresa" className={campo} />
        <button type="button" onClick={() => setTexto(carta(cv, puesto, empresa))} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#0a2f5c] px-4 text-sm font-bold text-white"><Sparkles className="size-4" /> Armar</button>
      </div>
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={16} className={`${area} mt-3 text-[14px]`} aria-label="Texto de la carta" />
      {/\[[^\]]+\]/.test(texto) && <p className="mt-2 text-xs font-semibold text-[#8a5200]">Cambia lo que está entre [corchetes] antes de enviarla.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => { void navigator.clipboard.writeText(texto).then(() => toast.success("Carta copiada")).catch(() => toast.error("No se pudo copiar")); }} className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-bold hover:border-[#1d6ff2]"><Copy className="size-4" /> Copiar</button>
        <button type="button" onClick={onDescargar} className="btn-aplicar inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm"><Download className="size-4" /> Descargar PDF</button>
      </div>
    </Modal>
  );
}
