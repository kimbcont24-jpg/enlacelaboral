import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft, BadgeCheck, Bell, Briefcase, Bus, CalendarClock, CalendarDays, Check, ChevronRight, CircleDollarSign, Clock, Copy, ExternalLink, Gift, GraduationCap, Handshake, Info, Layers, Link2, Mail, MapPin, MessageCircle, MessagesSquare, Monitor, Search, ShieldCheck, Sparkles, Target, TrendingUp, UserSearch, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";

import { CalificacionCorta } from "@/components/empresa/CalificacionCorta";
import { InsigniaVacante } from "@/components/insignias/InsigniaVacante";
import { AdminAcciones } from "@/components/site/AdminAcciones";
import { AlertaForm } from "@/components/site/AlertaForm";
import { useApply } from "@/components/site/apply-context";
import { CanalWhatsApp } from "@/components/site/CanalWhatsApp";
import { CercaDeTi } from "@/components/site/CercaDeTi";
import { CompartirBoton } from "@/components/site/CompartirBoton";
import { leerContacto, tieneContactoDirecto } from "@/components/site/ContactoDirecto";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { EscucharVacante } from "@/components/site/EscucharVacante";
import { EspacioMarca } from "@/components/site/EspacioMarca";
import { InclusionBloque } from "@/components/site/InclusionPills";
import { InvitaBanco } from "@/components/site/InvitaBanco";
import { BotonGuardar, ChipLinkedIn, SelloReclutador } from "@/components/site/JobCard";
import { BotonReportar, ReportarVacante } from "@/components/site/ReportarVacante";
import { ChipEstado } from "@/components/site/SelloEstado";
import { SigueInstagram } from "@/components/site/SigueInstagram";
import { VacanteTarjeta } from "@/components/site/VacanteTarjeta";
import { comoAplicar, YaCubierta } from "@/components/vacante/piezas";
import { leerTokenBanco } from "@/lib/banco";
import { cierreDe, claridad, diasRestantes, esNueva, nivelDe, venceTexto, verificacion, yaVencio } from "@/lib/claridad";
import { esSectorPublico, esVacantePublica } from "@/lib/colecciones";
import { cvCompleto, EVENTO_CV, leerCV, type CV } from "@/lib/cv";
import type { Dia } from "@/lib/dia-a-dia";
import { clienteSinNombre } from "@/lib/directorio-empresas";
import { COLOR_APOYO, COLOR_FONDO, SECCIONES, type DisenoVacante, type SeccionDiseno, type TipoSeccion } from "@/lib/diseno-vacante";
import { medirPaso, viaDeEnlace } from "@/lib/embudo";
import { slug } from "@/lib/empleos";
import { revisarVacante } from "@/lib/inclusion";
import { correoAplicacion } from "@/lib/mensajes";
import { abrirNexa } from "@/lib/nexa-contexto";
import { useParecidas } from "@/lib/parecidas";
import { accionYResto, empresaOculta, esParticular, nombreEmpresa, parrafos, presentar, tipoBeneficio, type TipoBeneficio } from "@/lib/presentar";
import { MIN_RANGO, pesos, useReferenciaSalario } from "@/lib/radar-salarial";
import { useAhora } from "@/lib/reloj";
import { deLaEmpresa, type Vacante } from "@/lib/vacantes";

/**
 * La página de una vacante pintada con el diseño que Kim arma en Admin → Apariencia → Página de la vacante.
 * La misma pieza sirve para los visitantes y para la vista del panel: lo que se ve allá es lo que sale aquí.
 * El diseño decide secciones, orden y estilo. Los datos salen de la vacante; si no trae uno, esa sección no sale.
 * Lo que protege a la persona (vacante cerrada, aviso de discriminación, fuente y reportar) sale siempre.
 */
export type Editor = { sel: string | null; probar: boolean; alTocar: (id: string) => void; alCambiarLista: (faltan: string[]) => void };

const ICONO_BENEFICIO: Record<TipoBeneficio, LucideIcon> = { dinero: CircleDollarSign, ley: ShieldCheck, bono: Gift, formacion: GraduationCap, crecimiento: TrendingUp, transporte: Bus, comida: UtensilsCrossed, horario: Clock, otro: Sparkles };

/** «Horario: lunes a viernes 8:30 a. m. a 5:30 p. m.; sábado libre» → [["Lunes a viernes", "8:30 a. m. a 5:30 p. m."], ["Sábado libre", ""]] */
export function leerHorario(notas: string[]): { filas: [string, string][]; resto: string[] } {
  const es = (n: string) => /^(?:el\s+)?horarios?\b/i.test(n.trim());
  const may = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const filas = notas.filter(es).flatMap((n) => {
    const t = n.trim().replace(/^(?:el\s+)?horarios?(?:\s+de\s+trabajo)?\s*(?:es|:)?\s*/i, "").replace(/([^.]\S)\.$/, (x, a: string) => (/m$/i.test(a) ? x : a));
    return t.split(/;\s*/).filter(Boolean).map((p): [string, string] => {
      const m = p.trim().match(/^((?:de\s+)?(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?|feriados)[^\d:,]*?)\s*[,:]?\s*(?:de\s+)?(\d.*)$/i);
      return m ? [may(m[1]!.replace(/^de\s+/i, "").replace(/\s+de$/i, "").trim()), m[2]!.trim()] : [may(p.trim()), ""];
    });
  });
  return { filas, resto: notas.filter((n) => !es(n)) };
}

/** Buscador corto de la barra de arriba: quien ve que esta no es para él busca otra sin volver atrás. */
function BuscaOtra() {
  const navegar = useNavigate();
  const [q, setQ] = useState("");
  return (
    <form role="search" className="dv-busca" onSubmit={(e) => { e.preventDefault(); const t = q.trim(); void navegar({ to: "/vacantes", search: t ? { q: t } : {} }); }}>
      <Search className="size-4 shrink-0" aria-hidden="true" />
      <input type="search" name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca otro puesto o empresa" aria-label="Busca otro puesto o empresa" autoComplete="off" />
      <button type="submit">Buscar</button>
    </form>
  );
}

function Franja({ Icono, titulo, texto, children, azul = false, className = "" }: { Icono: LucideIcon; titulo: ReactNode; texto?: ReactNode; children?: ReactNode; azul?: boolean; className?: string }) {
  return (
    <div className={`dv-fr ${azul ? "dv-nv" : ""} ${className}`}>
      <Icono className="dv-fri" aria-hidden="true" />
      <div><h2 className="dv-frt">{titulo}</h2>{texto && <p>{texto}</p>}</div>
      {children}
    </div>
  );
}

/** El contacto de la empresa, con un solo botón grande. Si hay más de una vía, las otras quedan debajo. */
function Aplicar({ job, dv, nota, cerrada }: { job: Vacante; dv: number; nota: string; cerrada: boolean }) {
  const aplicar = useApply();
  const ahora = useAhora();
  const c = leerContacto(job.aplicar);
  const [cv, setCv] = useState<CV | null>(null);
  const [copiado, setCopiado] = useState("");
  useEffect(() => {
    const cargar = () => setCv(leerCV());
    cargar();
    window.addEventListener(EVENTO_CV, cargar);
    return () => window.removeEventListener(EVENTO_CV, cargar);
  }, []);
  const conCv = cvCompleto(cv);
  const { asunto, cuerpo } = correoAplicacion(job, conCv ? cv : null, { asuntoPedido: c.asunto || undefined, ahora });
  const copiar = async (que: string, texto: string) => { try { await navigator.clipboard.writeText(texto); setCopiado(que); setTimeout(() => setCopiado(""), 2200); } catch { /* sin portapapeles */ } };
  const salir = (via: string) => () => medirPaso("aplicar_salida", { via, lugar: "ficha" });

  if (cerrada) return (
    <div><p className="dv-frt">Vacante cerrada</p><p className="dv-sub">Ya no recibe candidatos.</p>
      <Link to="/vacantes" search={{ area: job.area }} className="dv-btn dv-p dv-g mt-3">Ver vacantes parecidas</Link></div>
  );

  type Via = { k: string; href: string; I: LucideIcon; boton: string; rotulo: string; valor: string; via: string };
  const vias: Via[] = [
    ...c.correos.map((m) => ({ k: m, href: `mailto:${m}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`, I: Mail, boton: "Aplicar por correo", rotulo: "Envía tu CV a", valor: m, via: "correo" })),
    ...c.telefonos.map((t) => { const d = t.replace(/\D/g, ""); return { k: t, href: `https://wa.me/${d.length === 10 ? `1${d}` : d}?text=${encodeURIComponent(`Hola, vi la vacante «${job.titulo}» en Enlace Laboral y me gustaría aplicar.`)}`, I: MessageCircle, boton: "Escribir por WhatsApp", rotulo: "Teléfono o WhatsApp", valor: t, via: "whatsapp" }; }),
    ...(c.url ? [{ k: c.url, href: c.url, I: Link2, boton: c.url === job.fuenteUrl ? "Aplicar en la publicación original" : "Aplicar en el sitio de la empresa", rotulo: "", valor: "", via: viaDeEnlace(c.url) }] : []),
  ];
  if (!vias.length && job.fuenteUrl) vias.push({ k: "f", href: job.fuenteUrl, I: ExternalLink, boton: "Ver la publicación original", rotulo: "", valor: "", via: viaDeEnlace(job.fuenteUrl) });
  const boton = dv === 2 ? "dv-oscuro" : "dv-p";
  if (!vias.length) return (
    <div><button type="button" onClick={() => aplicar(job)} className={`dv-btn dv-g ${boton}`}>Aplicar a esta vacante</button>
      <p className="dv-sub mt-3">{comoAplicar(job).texto}</p></div>
  );
  const fuera = (v: Via) => (v.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {});
  return (
    <div id="aplicar-directo" className="grid gap-3.5">
      {vias.map((v, i) => (
        <div key={v.k} className="grid gap-3">
          <a href={v.href} {...fuera(v)} onClick={salir(v.via)} className={`dv-btn ${i === 0 ? `dv-g ${boton}` : ""}`}><v.I className="size-5" aria-hidden="true" /> {v.boton}</a>
          {v.valor && (
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0"><span className="dv-lab">{v.rotulo}</span><p className={`dv-mail select-all ${v.valor.length > 24 ? "text-[0.95em]" : ""}`}>{v.valor.split("@").map((t, j) => (j ? <span key={j}><wbr />@{t}</span> : t))}</p></div>
              <button type="button" onClick={() => { medirPaso("aplicar_copiar", { via: v.via, lugar: "ficha" }); void copiar(v.k, v.valor); }} aria-label={copiado === v.k ? "Copiado" : `Copiar ${v.via === "correo" ? "correo" : "número"}`} className="dv-copia">{copiado === v.k ? <Check className="size-4" /> : <Copy className="size-4" />}</button>
            </div>
          )}
        </div>
      ))}
      {c.correos.length > 0 && (
        <div className="dv-sub">
          <p>{nota} {!conCv && <Link to="/cv" className="dv-lk">Haz tu CV gratis</Link>}</p>
          <details className="mt-2"><summary className="dv-lk cursor-pointer">Ver el correo</summary>
            <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-white p-3 font-sans text-[0.85em] leading-relaxed text-foreground">{`Asunto: ${asunto}\n\n${cuerpo}`}</pre>
            <button type="button" onClick={() => void copiar("m", `Asunto: ${asunto}\n\n${cuerpo}`)} className="dv-lk mt-1">{copiado === "m" ? "Copiado" : "Copiar el mensaje"}</button>
          </details>
        </div>
      )}
      <button type="button" onClick={() => aplicar(job)} className="dv-lk text-left text-[0.93em]">O envía tus datos desde aquí</button>
    </div>
  );
}

function Sueldo({ job, texto }: { job: Vacante; texto: string }) {
  const ref = useReferenciaSalario(job);
  const con = job.salarioMin > 0;
  return (
    <div>
      <span className="dv-lab">Sueldo mensual</span>
      <p className={`dv-sal ${con ? "dv-verde" : ""}`}>{con ? job.salario : texto || "No lo dice la vacante"}</p>
      <p className="dv-sub">
        {con ? "Al mes. " : texto ? "Así lo indica la empresa. " : "Pregúntalo en la entrevista. "}
        {!con && !texto && ref && <>Como referencia, en vacantes parecidas de Enlace: {ref.resumen.n >= MIN_RANGO ? `${pesos(ref.resumen.p25)} a ${pesos(ref.resumen.p75)}` : `alrededor de ${pesos(ref.resumen.mediana)}`}. No es de esta empresa. </>}
        {con ? <Link to="/herramientas/salario-neto" search={{ bruto: job.salarioMin }} className="dv-lk">Cuánto te llega</Link> : <Link to="/salarios" search={{ q: job.titulo }} className="dv-lk">Mira cuánto se paga</Link>}
      </p>
    </div>
  );
}

function BandaBanco({ area, azul, h, s, b }: { area: string; azul: boolean; h: string; s: string; b: string }) {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => setToken(leerTokenBanco()), []);
  // Quien ya está inscrito ve lo suyo (o nada), igual que en el resto del sitio.
  if (token) return <InvitaBanco origen="vacante" variante="ficha" area={area} />;
  return <Franja Icono={Users} titulo={h} texto={s} azul={azul}><a href="/banco-de-talento?o=vacante-ficha" className={`dv-btn ${azul ? "dv-y" : ""}`}>{b}</a></Franja>;
}

export function VistaVacante({ job, dia, diseno, editor }: { job: Vacante; dia: Dia | null; diseno: DisenoVacante; editor?: Editor }) {
  const ahora = useAhora();
  const aplicar = useApply();
  const { g } = diseno;
  const p = useMemo(() => presentar(job), [job]);
  const textos = useMemo(() => parrafos(p.resumen).map((t) => (t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t)), [p]);
  const { filas: horario, resto: notas } = useMemo(() => leerHorario(p.notas), [p]);
  const exclusiones = revisarVacante(job);
  // Esta pieza se baja aparte y React la conecta un instante después que el resto. Lo que depende de datos que
  // el encabezado ya pudo traer (si eres admin, marcas, parecidas) espera a estar conectada: si no, React rehace la página.
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  const { parecidas: traidas } = useParecidas(job);
  const parecidas = montado ? traidas : [];
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [nexaAbierta, setNexaAbierta] = useState(false);
  const c = claridad(job);
  const cerrada = job.estado !== "publicada";
  const vencio = !cerrada && yaVencio(job, ahora);
  const sinEmpresa = empresaOculta(job.empresa);
  const slugPerfil = job.recluta && clienteSinNombre(job.empresa) ? slug(job.recluta) : slug(job.empresa);
  const sinPerfil = sinEmpresa || (!!job.reclutador && clienteSinNombre(job.empresa));
  const particular = !!job.particular || esParticular(job.empresa);
  const empresa = particular ? "Hogar particular" : nombreEmpresa(job.empresa);
  const directo = tieneContactoDirecto(job);
  const { texto: textoAplicar } = comoAplicar(job);
  const irAplicar = () => (directo ? document.getElementById("dv-apl")?.scrollIntoView({ behavior: "smooth", block: window.innerWidth < 1024 ? "start" : "center" }) : aplicar(job));
  const lugar = job.modalidad === "Remoto" ? "Desde casa" : job.modalidad;
  // La empresa ya contó qué se hace: Nexa sale corta para no repetir ni alargar la página.
  const explica = p.funciones.length > 2 || p.lista.length > 3 || textos.join(" ").length > 350;

  const hay = (t: TipoSeccion) => diseno.s.some((o) => o.t === t);
  const cuerpo = [...textos];
  const notasRes = hay("hor") ? notas : p.notas;
  const lugaresRes = hay("don") ? [] : p.lugares;
  /** Secciones para las que esta vacante no trae datos. */
  const falta = (t: TipoSeccion): boolean => ({
    res: !cuerpo.length && !p.lista.length && !notasRes.length && !lugaresRes.length,
    har: !p.funciones.length, dia: !dia, pid: !p.imprescindibles.length && !p.cualidades.length && !p.suman.length,
    ofr: !p.ofrece.length, hor: !horario.length, don: !p.lugares.length, fly: !job.imagen, emp: sinPerfil, par: !parecidas.length,
  } as Partial<Record<TipoSeccion, boolean>>)[t] ?? false;

  const faltan = diseno.s.filter((o) => falta(o.t) || ((o.t === "avi" || o.t === "tex") && !o.x["h"] && !o.x["d"])).map((o) => o.id);
  const claveFaltan = faltan.join();
  useEffect(() => { editor?.alCambiarLista(claveFaltan ? claveFaltan.split(",") : []); }, [claveFaltan]); // eslint-disable-line react-hooks/exhaustive-deps

  // Barra de abajo (celular): sale cuando el botón grande ya no se ve.
  const aplRef = useRef<HTMLDivElement>(null);
  const [barra, setBarra] = useState(false);
  useEffect(() => {
    const el = aplRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const o = new IntersectionObserver(([e]) => setBarra(!e!.isIntersecting), { threshold: 0 });
    o.observe(el);
    return () => o.disconnect();
  }, [job.id, diseno]);

  const alternar = (r: string) => setMarcados((s) => { const x = new Set(s); if (x.has(r)) x.delete(r); else x.add(r); return x; });
  const oir = (titulo: string, items: string[]) => (items.length ? [`${titulo}: ${items.map((x) => x.replace(/[.;]\s*$/, "")).join(". ")}.`] : []);
  const paraOir = [`${job.titulo}.`, sinEmpresa ? "" : `Empresa: ${empresa}.`, `En ${job.provincia}. ${lugar}. ${job.tipo}.`,
    job.salarioMin > 0 ? `Sueldo: ${job.salario.replace(" - ", " a ")} al mes.` : p.salarioTexto ? `Sueldo: ${p.salarioTexto}.` : "El sueldo no está publicado.",
    ...textos, ...p.lista, ...p.notas, ...oir("Funciones", p.funciones), ...oir("Lo que piden", [...p.imprescindibles, ...p.cualidades]), ...oir("Suma si tienes", p.suman), ...oir("Ofrecen", p.ofrece),
    cerrada ? "Esta vacante ya se cerró." : `Cómo aplicar: ${textoAplicar}`, "Recuerda: aplicar es gratis. Nadie debe cobrarte por un empleo."];

  const pinta: Record<TipoSeccion, (o: SeccionDiseno, tx: (k: string) => string) => ReactNode> = {
    cab: (o) => {
      const oscuro = o.v === 1 || o.v === 3;
      const suave = oscuro ? "text-white/80" : "text-muted-foreground";
      const ruta = (
          <nav aria-label="Ruta" className={`dv-ruta ${suave}`}>
            <Link to="/vacantes" className="inline-flex items-center gap-1.5 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" /> Vacantes</Link><ChevronRight className="size-3.5 opacity-60" aria-hidden="true" />
            <Link to="/vacantes" search={{ area: job.area }} className="hover:underline">{job.area}</Link>
          </nav>
      );
      return (
        <div className={`dv-cab dv-c${o.v} ${oscuro ? "" : "dv-claro"}`}>
          {/* Encabezado blanco: sin esta barra se fundía con el menú, que también es blanco. */}
          {o.v === 2 && <div className="dv-barra"><div className="dv-ancho">{ruta}<BuscaOtra /></div></div>}
          <div className="dv-ancho">
          {o.v !== 2 && ruta}
          <div className="dv-cabi">
            <div className="dv-em">
              <EmpresaAvatar nombre={job.empresa} claro={oscuro} className={o.v === 3 ? "size-20 text-4xl sm:size-24 sm:text-5xl" : "size-14 text-2xl sm:size-[4.5rem] sm:text-3xl"} />
              <div className="min-w-0">
                {o.v === 2 && <h1 className="dv-tit">{job.titulo}</h1>}
                <p className="dv-emn">{sinPerfil ? empresa : <Link to="/empresa/$id" params={{ id: slugPerfil }} className="underline-offset-4 hover:underline">{empresa}</Link>}</p>
                {montado && !sinPerfil && <CalificacionCorta slug={slugPerfil} claro={oscuro} />}
                <p className={`dv-pub ${suave}`}>{p.gestor && p.gestor !== job.empresa ? `Gestionada por ${p.gestor} · ` : ""}{o.v === 2 && esNueva(job, ahora) && <b className="dv-nueva">Nueva · </b>}{deLaEmpresa(job) ? "Publicada" : "Compartida por Enlace"} {job.publicado}</p>
              </div>
            </div>
            <div className={`dv-quien ${suave}`}>
              {esVacantePublica(job) && <p><Link to="/empleos/$slug" params={{ slug: "sector-publico" }}><ChipEstado oscuro={oscuro} texto="Vacante pública" /></Link> Institución del Estado dominicano</p>}
              {job.recluta && <p><Link to="/consultoras" className="inline-flex items-center gap-1 rounded-full bg-[#d9c8ff] px-2.5 py-0.5 text-xs font-extrabold text-[#2a1a4f]"><UserSearch className="size-3.5" aria-hidden="true" /> Consultora de reclutamiento</Link> {slug(job.recluta) !== slug(job.empresa) && <>Recluta <Link to="/empresa/$id" params={{ id: slug(job.recluta) }} className="font-bold underline underline-offset-4">{job.recluta}</Link>. </>}{sinEmpresa && "Recluta para un cliente suyo: pregúntale qué empresa es antes de la entrevista."}</p>}
              {job.reclutador && <p><SelloReclutador oscuro={oscuro} /> Es de una persona que recluta por su cuenta. La compartió en su perfil profesional de LinkedIn. {job.fuenteUrl && <a href={job.fuenteUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-bold underline underline-offset-2">Ver su perfil</a>}</p>}
              {particular && <p><Link to="/directo" className="inline-flex items-center gap-1 rounded-full bg-[#ffd84d] px-2 py-0.5 text-xs font-extrabold text-[#0a2f5c]"><Handshake className="size-3.5" aria-hidden="true" /> Enlace Directo</Link> Es de una familia o persona, no de una empresa. Confirmamos su contacto antes de publicarla y reservamos su nombre y dirección por privacidad.</p>}
              {sinEmpresa && !particular && !job.recluta && !job.reclutador && <p><span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${oscuro ? "bg-[#7ee2a8]/15 text-[#7ee2a8]" : "bg-success/10 text-success"}`}><BadgeCheck className="size-3.5" aria-hidden="true" /> Empresa real verificada por Enlace</span> {[job.confidencial?.sector, job.confidencial?.tamano].filter(Boolean).join(" · ")} Antes de publicar, validamos que es una empresa real. Solo reservamos su nombre por privacidad.</p>}
            </div>
            {cerrada && <div role="status" className="dv-alerta"><b>Esta vacante ya se cerró.</b> Ya no se reciben candidatos para este puesto. <Link to="/vacantes" search={{ area: job.area }} className="font-bold underline">Ver vacantes abiertas de {job.area}</Link></div>}
            {vencio && <div role="status" className="dv-alerta"><b>Esta vacante ya cumplió 30 días publicada.</b> Puede que la empresa ya no esté recibiendo candidatos. Si te interesa, aplica igual, pero <Link to="/vacantes" search={{ area: job.area }} className="font-bold underline">mira también las nuevas</Link>.</div>}
            {o.v !== 2 && <h1 className="dv-tit">{job.titulo}</h1>}
            {!hay("res") && cuerpo[0] && <p className="dv-des">{cuerpo[0]}</p>}
            {/* En el celular el sueldo va aquí, a la vista; en la computadora ya se ve al lado, en la tarjeta de aplicar. */}
            {job.salarioMin > 0 && <p className="dv-cel dv-pago"><b>{job.salario}</b> al mes · <Link to="/herramientas/salario-neto" search={{ bruto: job.salarioMin }} className={oscuro ? "font-bold underline underline-offset-4" : "dv-lk"}>Cuánto te llega</Link></p>}
            <ul className="dv-fx">
              {([[MapPin, job.provincia], [Monitor, lugar], [Briefcase, job.tipo], ...(job.experiencia && job.experiencia !== "No indica" ? [[GraduationCap, job.experiencia === "Sin experiencia" ? "Sin experiencia" : `${job.experiencia} de experiencia`]] : [])] as [LucideIcon, string][]).map(([I, t]) => <li key={t}><I className="size-[1.15em]" aria-hidden="true" />{t}</li>)}
              {o.v !== 2 && esNueva(job, ahora) && <li><span className="rounded-full bg-[#1d6ff2] px-2.5 py-0.5 text-xs font-extrabold text-white">Nueva</span></li>}
              {job.destacada && <li><span className="rounded-full bg-[#ffd84d] px-2.5 py-0.5 text-xs font-extrabold text-[#3d2f00]">Destacada</span></li>}
              <li className="empty:hidden"><ChipLinkedIn job={job} /></li>
            </ul>
            <div className="dv-ac">
              <button type="button" onClick={() => abrirNexa()} className={`dv-btn dv-chico ${o.v === 2 ? "" : "dv-y"}`}><MessageCircle className="size-4" aria-hidden="true" /> Pregúntale a Nexa</button>
              <EscucharVacante partes={paraOir} /><CercaDeTi job={job} />
            </div>
          </div>
        </div></div>
      );
    },
    dat: (o) => {
      const v = verificacion(job, ahora);
      const datos: [LucideIcon, string, string, boolean?][] = [[Layers, "Área", job.area], [TrendingUp, "Nivel", nivelDe(job)], [CalendarDays, "Publicada", new Date(job.creado).toLocaleDateString("es-DO", { day: "numeric", month: "short", year: "numeric" }).replace(".", "")], [CalendarClock, "Cierre", venceTexto(job, ahora), diasRestantes(job, ahora) <= 5]];
      return (
        <div>
          <dl className={`dv-d4 ${["dv-dl dv-bx", "dv-dc", "dv-dk"][o.v]}`}>{datos.map(([I, k, t, urge]) => <div key={k}>{o.v > 0 && <I aria-hidden="true" />}<dt>{k}</dt><dd className={urge ? "text-destructive" : ""}>{t}</dd></div>)}</dl>
          {!cerrada && <p className="dv-ver"><span title={v.quien} className={v.fresca ? "text-success" : "text-[#7a5600]"}><BadgeCheck className="size-4" aria-hidden="true" /> {v.texto}</span> <span>{cierreDe(job).deLaEmpresa ? "Fecha límite indicada por la empresa." : "La empresa no indicó fecha límite."}</span>{!v.fresca && <span className="w-full">Hace más de una semana que no se comprueba. Antes de ir en persona, confirma con la empresa que sigue abierta.</span>}</p>}
        </div>
      );
    },
    res: (o, tx) => (
      <div className={o.v ? "" : "dv-bx"}>
        {!o.v && <h2 className="dv-h">{tx("h")}</h2>}
        {cuerpo.map((t, i) => <p key={i} className={o.v && i === 0 ? "dv-lede" : "dv-par"}>{t}</p>)}
        {p.lista.length > 0 && <ul className="dv-li dv-pts">{p.lista.map((t) => <li key={t}><span>{t}</span></li>)}</ul>}
        {(notasRes.length > 0 || lugaresRes.length > 0) && <div className="dv-nota"><p className="flex items-center gap-2 font-extrabold"><Info className="size-4" aria-hidden="true" /> Ten en cuenta</p>{[...lugaresRes, ...notasRes].map((t) => <p key={t}>{t}</p>)}</div>}
      </div>
    ),
    har: (o, tx) => (
      <div className="dv-bx"><h2 className="dv-h">{tx("h")}</h2>
        <ul className={o.v === 1 ? "dv-lt" : `dv-li ${o.v === 0 ? "dv-pts" : ""}`}>{p.funciones.map((f, i) => { const [a, r] = accionYResto(f); return <li key={f}>{o.v === 2 && <span className="dv-dot" aria-hidden="true">{i + 1}</span>}{o.v === 1 && <Target aria-hidden="true" />}<span>{a && <b>{a}</b>}{r}</span></li>; })}</ul></div>
    ),
    dia: (o, tx) => {
      if (!dia) return null;
      const corta = o.v === 2 || (o.v === 3 && explica);
      const nexa = (w: number) => <img src="/nexa.svg" alt="" width={w} height={Math.round(w * 1.25)} className="shrink-0" loading="lazy" />;
      const cuenta = dia.deArea ? "La vacante no dice exactamente qué harías. Nexa te cuenta cómo suele ser el trabajo en esta área." : "Nexa te cuenta lo que se suele hacer en este puesto, en general.";
      if (corta && !nexaAbierta) return <div className="dv-fr">{nexa(56)}<div><h2 className="dv-frt">{tx("h")}</h2><p>{dia.frase}</p></div><button type="button" onClick={() => setNexaAbierta(true)} aria-expanded="false" className="dv-btn">{tx("b")}</button></div>;
      return (
        <div className="dv-bx">
          {o.v === 1
            ? <div className="flex items-center gap-4 sm:gap-5">{nexa(68)}<div className="dv-globo"><h2 className="dv-h">{tx("h")}</h2><p className="mt-1">{dia.frase}</p></div></div>
            : <><div className="flex items-start justify-between gap-4"><div><h2 className="dv-h">{tx("h")}</h2><p className="dv-sub"><b>{dia.nombre}.</b> {cuenta}</p></div>{nexa(68)}</div><p className="dv-nq">{dia.frase}</p></>}
          <ol className={o.v === 1 ? "dv-li dv-mom" : "dv-nl"}>{dia.pasos.map(([m, q]) => <li key={m}><b>{m}</b><p>{q}</p></li>)}</ol>
          <dl className="dv-nd"><div><dt>Va contigo si</dt><dd>{dia.gusta.charAt(0).toUpperCase() + dia.gusta.slice(1)}</dd></div><div><dt>Lo que más pesa</dt><dd>{dia.pesa}</dd></div><div><dt>Pregunta en la entrevista</dt><dd>{dia.pregunta}</dd></div></dl>
          <p className="dv-pie">Es una guía de Enlace Laboral{dia.cno ? `, con apoyo de la Clasificación Nacional de Ocupaciones (grupo ${dia.cno})` : ""}. No la escribió la empresa y puede cambiar en cada lugar.</p>
          <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => abrirNexa()} className="dv-btn dv-chico"><MessageCircle className="size-4" aria-hidden="true" /> Pregúntale a Nexa</button>{corta && <button type="button" onClick={() => setNexaAbierta(false)} aria-expanded="true" className="dv-btn dv-chico">Ver menos</button>}</div>
        </div>
      );
    },
    pid: (o, tx) => {
      const total = p.imprescindibles.length;
      const n = p.imprescindibles.filter((r) => marcados.has(r)).length;
      return (
        <div className="dv-bx"><h2 className="dv-h">{tx("h")}</h2>
          {total > 0 && <><p className="dv-sub">{tx("s")}</p>
            <ul className={`dv-li ${o.v ? "dv-big" : ""}`}>{p.imprescindibles.map((r) => { const si = marcados.has(r); return <li key={r} className={si ? "dv-ok" : ""}><button type="button" role="checkbox" aria-checked={si} onClick={() => alternar(r)}><span className="dv-ck" aria-hidden="true">{si && <Check className="size-4" strokeWidth={3.2} />}</span><span>{r}</span></button></li>; })}</ul>
            {n > 0 && <p aria-live="polite" className="dv-avance"><b>Cumples {n} de {total}.</b> {n === total ? "Aplica hoy mismo." : n / total >= 0.6 ? "Aplica: casi nadie cumple el 100 % y las empresas lo saben." : "Si el puesto te interesa, aplica igual y explica cómo compensas lo que falta."} <Link to="/cv" className="dv-lk">Prepara tu CV gratis</Link></p>}</>}
          {p.cualidades.length > 0 && <><h3 className="dv-h3">Cualidades que buscan</h3><ul className="dv-ai">{p.cualidades.map((x) => <li key={x}>{x}</li>)}</ul></>}
          {p.suman.length > 0 && <><h3 className="dv-h3">Suman puntos <span className="font-normal">(no son obligatorios)</span></h3><ul className="dv-ai">{p.suman.map((x) => <li key={x}>{x}</li>)}</ul></>}
          {/* La versión ancha pone texto y botón en una fila: en el celular el texto quedaba con una letra por línea. */}
          {montado && !cerrada && <><InsigniaVacante job={job} directo={directo} className="mt-4 md:!hidden" /><InsigniaVacante job={job} directo={directo} lugar="texto" className="mt-4 max-md:!hidden" /></>}
        </div>
      );
    },
    ofr: (o, tx) => (
      <div className="dv-bx"><h2 className="dv-h">{tx("h")}</h2>
        {o.v ? <ul className="dv-ai">{p.ofrece.map((b) => <li key={b}>{b}</li>)}</ul>
          : <ul className="dv-li">{p.ofrece.map((b) => { const I = ICONO_BENEFICIO[tipoBeneficio(b)]; return <li key={b}><span className="dv-dot" aria-hidden="true"><I className="size-4" /></span><span>{b}</span></li>; })}</ul>}</div>
    ),
    hor: (o, tx) => <div className={`dv-bx ${o.v ? "dv-apoyo" : ""}`}><h2 className="dv-h dv-h-ch">{tx("h")}</h2><dl className="dv-ho">{horario.map(([d, t]) => <div key={d + t}><dt className={t ? "" : "dv-solo"}>{d}</dt>{t && <dd>{t}</dd>}</div>)}</dl></div>,
    don: (o, tx) => {
      const fijo = /\s*\(\s*(?:indispensable|imprescindible|obligatorio)\s*\)/i;
      const dir = p.lugares.map((l) => l.replace(/^(?:ubicaci[oó]n|direcci[oó]n|lugar)\s*:\s*/i, "").replace(/\.$/, "")).find((l) => /\b(?:calle|c\.|av\.?|ave\.?|avenida|carretera|autopista|plaza|km|esq|ensanche|urb|sector|residencial|parque)\b|#\s*\d/i.test(l) && !/^(?:residir|vivir|preferible)/i.test(l));
      const mapa = dir && !particular ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${dir}, ${job.provincia}, República Dominicana`)}` : "";
      return (
        <div className={o.v ? "dv-bx dv-apoyo" : "dv-bx"}><h2 className="dv-h dv-h-ch">{tx("h")}</h2>
          <div className="dv-don"><MapPin aria-hidden="true" /><div><b>{job.provincia}</b>{p.lugares.map((l) => <p key={l}>{l.replace(/^ubicaci[oó]n\s*:\s*/i, "").replace(fijo, "")} {fijo.test(l) && <span className="rounded-md bg-[#ffe98a] px-2 py-0.5 text-sm font-bold text-[#4a3600]">Indispensable</span>}</p>)}</div></div>
          {mapa && <a href={mapa} target="_blank" rel="noopener noreferrer" className="dv-btn dv-chico mt-3">Ver en Google Maps</a>}</div>
      );
    },
    fly: (o, tx) => job.imagen ? (
      <div className="dv-bx">{o.v
        ? <><h2 className="dv-h">{tx("h")}</h2><p className="dv-sub">{tx("s")}</p><a href={job.imagen} target="_blank" rel="noopener noreferrer" aria-label="Abrir la imagen original en tamaño completo"><img src={job.imagen} alt={`Publicación original de la vacante ${job.titulo}`} loading="lazy" className="dv-fg" /></a></>
        : <div className="dv-fp"><a href={job.imagen} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true"><img src={job.imagen} alt="" loading="lazy" /></a><div><h2 className="dv-h">{tx("h")}</h2><p className="dv-sub">{tx("s")}</p><a href={job.imagen} target="_blank" rel="noopener noreferrer" className="dv-btn dv-chico mt-3">{tx("b")}</a></div></div>}</div>
    ) : null,
    pas: (o, tx) => {
      const pasos: [string, ReactNode][] = [["Revisa lo que piden", "Marca los requisitos que cumples."], ["Ten tu CV listo", <>Si no lo tienes, <Link to="/cv" className="dv-lk">créalo gratis</Link> en 5 minutos.</>], ["Aplica", <>{textoAplicar} {!cerrada && <button type="button" onClick={irAplicar} className="dv-lk">{directo ? "Ver el contacto" : "Aplicar ahora"}</button>}</>]];
      return (
        <div className={o.v === 1 ? "" : "dv-bx"}><h2 className="dv-h">{tx("h")}</h2><p className="dv-sub">{tx("s")}</p>
          <ol className={["dv-pl", "dv-pc", "dv-li"][o.v]}>{pasos.map(([t, d], i) => <li key={t}><span className="dv-dot" aria-hidden="true">{i + 1}</span><div><b>{t}</b><p className="dv-sub">{d}</p></div></li>)}</ol></div>
      );
    },
    apl: (o, tx) => {
      const a = <Aplicar job={job} dv={o.v} nota={tx("n")} cerrada={cerrada} />;
      const enCab = job.salarioMin > 0 ? "dv-pc-solo" : "";
      const s = <div className={enCab}><Sueldo job={job} texto={p.salarioTexto} /></div>;
      return (
        <div ref={aplRef} id="dv-apl" className={`dv-bx dv-ap ${o.v === 2 ? "dv-ayb" : ""}`}>
          {o.v === 1 ? <>{s}<hr className={enCab} />{a}</> : <>{a}<hr className={enCab} />{s}</>}
          {!cerrada && <Link to="/entrevista" search={{ q: job.titulo, empresa: job.empresa, v: job.id }} className="dv-lk text-[0.93em]">Prepara la entrevista</Link>}
          {!cerrada && <YaCubierta id={job.id} />}
        </div>
      );
    },
    gua: (o) => <div className={o.v ? "" : "dv-bx"}><div className="flex gap-2"><div className="flex-1 [&_button]:bg-white"><BotonGuardar id={job.id} grande /></div><CompartirBoton job={job} className="h-11 flex-1 bg-white" /></div><BotonReportar className="mt-2 w-full bg-white" /></div>,
    seg: (o, tx) => o.v !== 1 ? <Franja Icono={ShieldCheck} titulo={tx("h")} texto={<>{tx("s")} <Link to="/seguridad" className="font-bold underline underline-offset-2">Cómo evitar estafas</Link></>} azul={o.v === 2} /> : (
      <div className="dv-bx"><h2 className="dv-h">Antes de aplicar</h2><ul className="dv-li dv-pts">
        <li><span>Una empresa seria no te cobra para contratarte. Si te piden dinero, no sigas y repórtalo.</span></li>
        <li><span>{deLaEmpresa(job) ? "" : "Enlace Laboral comparte esta vacante para que llegue a más personas. "}Los detalles finales los confirma {particular ? "quien te contrata" : "la empresa"}.</span></li></ul></div>
    ),
    com: (o) => (
      <div className="dv-bx"><h2 className="dv-h dv-h-ch">{c.puntos} de {c.total} datos claros</h2>
        <div className="dv-bar" aria-hidden="true">{Array.from({ length: c.total }, (_, i) => <i key={i} className={i < c.puntos ? "" : "dv-no"} />)}</div>
        {o.v === 1 && <ul className="mb-2 grid gap-1.5">{c.tiene.map((x) => <li key={x} className="flex items-center gap-2"><Check className="size-4 shrink-0 text-success" aria-hidden="true" />{x}</li>)}</ul>}
        <p className="dv-sub">{c.falta.length ? `Falta: ${c.falta.join(", ").toLowerCase()}.` : "Trae los 6 datos que necesitas para decidir."} Mide la información, no a la empresa.</p></div>
    ),
    emp: (o, tx) => <div className={`dv-fr ${o.v ? "" : "dv-bx"}`}><EmpresaAvatar nombre={job.empresa} className="size-14 text-2xl" /><div><h2 className="dv-frt">{empresa}</h2><p>{tx("s")}</p></div><Link to="/empresa/$id" params={{ id: slugPerfil }} className="dv-btn">{tx("b")}</Link></div>,
    par: (o, tx) => o.v ? <div><h2 className="dv-h">{tx("h")}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{parecidas.map((j) => <VacanteTarjeta key={j.id} job={j} />)}</div></div> : (
      <div className="dv-bx"><h2 className="dv-h">{tx("h")}</h2><ul className="dv-jb">{parecidas.map((j) => <li key={j.id}><Link to="/vacantes/$id" params={{ id: j.id }}><EmpresaAvatar nombre={j.empresa} className="size-11 text-xl" /><span className="min-w-0 flex-1"><b>{j.titulo}</b><span className="dv-lab">{nombreEmpresa(j.empresa)} · {j.provincia}{j.salarioMin > 0 ? ` · ${j.salario}` : ""}</span></span><span className="dv-lk">Ver</span></Link></li>)}</ul></div>
    ),
    ale: (o, tx) => esSectorPublico(job)
      ? <Franja Icono={Bell} titulo="Que la próxima plaza no te agarre tarde" texto="Te escribimos el mismo día que salga una plaza pública." azul={o.v === 1}><Link to="/empleos/$slug" params={{ slug: "sector-publico" }} hash="alerta-estado" className={`dv-btn ${o.v === 1 ? "dv-y" : ""}`}>Activar alerta</Link></Franja>
      : <div className={`dv-bx ${["dv-apoyo", "dv-nv", ""][o.v]}`}><h2 className="dv-h">{tx("h")}</h2><p className="dv-sub mb-4">{tx("s")}</p><AlertaForm key={job.id} areaInicial={job.area} provinciaInicial={job.provincia} compacta /></div>,
    ban: (o, tx) => <BandaBanco area={job.area} azul={o.v === 1} h={tx("h")} s={tx("s")} b={tx("b")} />,
    ali: (o) => montado && <EspacioMarca espacio="ficha" area={job.area} forma={(["fila", "franja", "destacada"] as const)[o.v]} />,
    red: () => <div className="grid gap-2"><CanalWhatsApp variante="boton" /><SigueInstagram variante="boton" /></div>,
    nex: (o, tx) => <Franja Icono={MessagesSquare} titulo={tx("h")} texto={tx("s")} azul={o.v === 1}><button type="button" onClick={() => abrirNexa()} className={`dv-btn ${o.v === 1 ? "dv-y" : "dv-p"}`}>{tx("b")}</button></Franja>,
    avi: (o, tx) => tx("h") ? <Franja Icono={Bell} titulo={tx("h")} azul={o.v === 1} className={o.v === 0 ? "dv-amarilla" : ""} /> : null,
    tex: (o, tx) => tx("h") || tx("d") ? <div className={o.v ? "" : "dv-bx"}>{tx("h") && <h2 className="dv-h">{tx("h")}</h2>}{tx("d") && <p className="dv-par whitespace-pre-line">{tx("d")}</p>}</div> : null,
  };

  const uno = (o: SeccionDiseno) => {
    const f = SECCIONES[o.t];
    const tx = (k: string) => o.x[k]?.trim() || f.textos?.[k]?.[1] || "";
    const vacia = faltan.includes(o.id);
    if (vacia && (!editor || editor.probar)) return null;
    const Caja = o.t === "cab" ? "header" : "section";
    return (
      <Caja key={o.id} data-dv={o.id} className={`dv-s dv-t-${o.t} ${editor && !editor.probar ? "dv-edita" : ""} ${editor?.sel === o.id ? "dv-sel" : ""}`}>
        {vacia ? <div className="dv-falta"><b>{f.nombre}</b> {o.t === "avi" || o.t === "tex" ? "está vacío: escribe el texto en el panel." : "no sale aquí: esta vacante no trae ese dato."}</div> : pinta[o.t](o, tx)}
      </Caja>
    );
  };
  const lado = diseno.s.filter((o) => o.c === "l");
  // Encabezado blanco en computadora: la tarjeta de aplicar sube hasta el nombre de la empresa (ver .dv-alto).
  const alto = lado[0]?.t === "apl" && diseno.s.some((o) => o.t === "cab" && o.v === 2);
  const vars = { "--dv-as": COLOR_APOYO[g.ac], "--dv-r": `${g.es}px`, "--dv-g": `${g.ai}px`, "--dv-tx": g.tx, "--dv-bd": g.bo === "linea" ? "1px solid var(--border)" : "0", "--dv-sh": g.bo === "sombra" ? "0 6px 24px rgb(10 47 92 / .11)" : "none", background: COLOR_FONDO[g.fo] } as CSSProperties;

  return (
    <>
      <div className={`dv ${alto ? "dv-alto" : ""}`} style={vars}
        // En el panel, tocar elige la sección en vez de abrir enlaces o enviar formularios.
        onClickCapture={editor && !editor.probar ? (e) => { const id = (e.target as HTMLElement).closest<HTMLElement>("[data-dv]")?.dataset["dv"]; e.preventDefault(); e.stopPropagation(); if (id) editor.alTocar(id); } : undefined}
        onSubmitCapture={editor ? (e) => { e.preventDefault(); e.stopPropagation(); } : undefined}>
        {diseno.s.filter((o) => o.t === "cab").map(uno)}
        <div className={`dv-ancho dv-cols ${lado.length ? "" : "dv-una"}`}>
          <div className="dv-cm">
            {montado && !editor && <div className="dv-admin empty:hidden"><AdminAcciones job={job} volverAlListado /></div>}
            {exclusiones.length > 0 && <div role="note" className="dv-excl"><b>Este aviso pide algo que no está permitido.</b> Menciona {exclusiones.map((x) => `«${x.frase}»`).join(", ")}. En Enlace Laboral está prohibido pedir edad, sexo, foto, estado civil o rasgos físicos, y ya le pedimos corregirlo. Si cumples con lo que pide el trabajo, aplica igual.</div>}
            {diseno.s.filter((o) => o.c === "m" && o.t !== "cab").map(uno)}
            <div className="empty:hidden"><InclusionBloque categorias={job.categorias} /></div>
            <div className="dv-fuente">
              {(particular || job.recluta || job.reclutador || sinEmpresa) && <p className="mb-2">{particular ? "Es de un hogar particular. Antes de ir, pide el nombre de quien te contrata y la dirección exacta, acuerden por escrito el pago, el horario y los días libres, y avísale a alguien de confianza a dónde vas." : job.recluta || job.reclutador ? "Pregunta para qué empresa es el puesto antes de la entrevista. El reclutamiento lo paga la empresa: si te piden dinero a ti, no sigas y repórtalo." : "Es confidencial: la empresa prefiere no mostrar su nombre todavía. Enlace validó que es real; no es una recomendación. Pregunta el nombre cuando te contacten."}</p>}
              <p>Fuente: <b>{job.fuente}</b>{job.fuenteUrl && <> · <a href={job.fuenteUrl} target="_blank" rel="noopener noreferrer" className="dv-lk">{/linkedin\.com\/in\//i.test(job.fuenteUrl) ? "ver su perfil" : "ver publicación original"}</a></>}. {deLaEmpresa(job) ? "" : "Enlace comparte esta vacante para que llegue a más personas. "}Los detalles finales los confirma {particular ? "quien te contrata" : "la empresa"}.</p>
              <p className="mt-1">¿Esta vacante es tuya o de tu empresa? <Link to="/contacto" search={{ tipo: "retiro", v: job.id }} className="dv-lk">Pide corregirla o retirarla</Link> y quitamos tus datos en menos de 48 horas.</p>
              <ReportarVacante id={job.id} />
            </div>
          </div>
          {lado.length > 0 && <aside className={`dv-cs ${lado[0]!.t === "apl" ? "dv-sube" : ""}`}>{lado.map(uno)}</aside>}
        </div>
      </div>
      {g.st === "si" && (
        <div aria-hidden={!barra} className={`fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-300 lg:hidden ${barra ? "translate-y-0" : "pointer-events-none translate-y-full"}`}>
          <div className="mx-auto flex max-w-xl items-center gap-2.5">
            <div className="min-w-0 flex-1">{job.salarioMin > 0 && <p className="truncate text-sm font-extrabold text-success">{job.salario}</p>}<p className="truncate text-sm font-semibold text-muted-foreground">{job.titulo}</p></div>
            <div className="[&_button]:size-12"><BotonGuardar id={job.id} /></div>
            {cerrada ? <Link to="/vacantes" search={{ area: job.area }} tabIndex={barra ? 0 : -1} className="btn-aplicar flex h-12 shrink-0 items-center rounded-xl px-5 text-base">Ver parecidas</Link>
              : <button type="button" tabIndex={barra ? 0 : -1} onClick={irAplicar} className="btn-aplicar h-12 shrink-0 rounded-xl px-6 text-base">Aplicar</button>}
          </div>
        </div>
      )}
    </>
  );
}
