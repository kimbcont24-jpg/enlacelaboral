import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight, BadgeCheck, FileCheck2, Building2, CalendarHeart, Check, ChevronDown, Clock3, HeartHandshake, Megaphone, Receipt, Search, Sparkles, Store, X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { AnilloIndice, ChipSello, EtiquetaVitrina, MuyProntoVitrina, TarjetaProveedor } from "@/components/vitrina/Comunes";
import { provincias } from "@/lib/data";
import { iniciarFx } from "@/lib/fx-pagina";
import {
  CATEGORIAS, EJEMPLOS, MESES, NOMBRE_VITRINA, PEDIDOS_MUESTRA, REGISTROS, SECTORES, SELLOS, VITRINA_ACTIVA, categoria, indiceDe, proveedoresPublicos, proximosMomentos,
  type Proveedor,
} from "@/lib/vitrina";

export const Route = createFileRoute("/emprende/")({
  validateSearch: (s: Record<string, unknown>): { vista?: string; c?: string } => ({
    vista: s["vista"] != null ? String(s["vista"]) : undefined,
    c: typeof s["c"] === "string" ? (s["c"] as string).slice(0, 30) : undefined,
  }),
  head: () => (VITRINA_ACTIVA
    ? {
      meta: [
        { title: `${NOMBRE_VITRINA}: independientes y microempresas que le resuelven a tu empresa | Enlace Laboral` },
        { name: "description", content: "Bizcochos, uniformes, fotos, talleres, diseño, catering y más: proveedores verificados de República Dominicana para empresas. Pide cotización gratis o crea tu perfil si eres emprendedor." },
      ],
      links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/emprende" }],
    }
    : { meta: [{ title: "Muy pronto | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Vitrina,
});

const ROTAN = ["el bizcocho del cumpleaños", "los polos bordados", "el taller del viernes", "las fotos del equipo", "la fiesta de Navidad", "el almuerzo de la reunión", "las canastas de fin de año"];

const PREGUNTAS = [
  { q: "¿Qué es Enlace Emprende?", a: "El lugar donde las empresas de República Dominicana encuentran independientes y microempresas confiables para lo que necesitan: celebraciones, comida, uniformes, fotos, talleres, diseño, mantenimiento y más. Es parte de Enlace Laboral, la misma plataforma donde esas empresas publican sus vacantes." },
  { q: "¿En qué se diferencia de un directorio de oficios?", a: "Aquí el cliente es la empresa. Por eso cada proveedor tiene un Índice de confianza, sellos que se ganan (identidad verificada, factura con comprobante, recomendado por empresas) y las empresas pueden publicar lo que necesitan para recibir cotizaciones, como si fuera una vacante." },
  { q: "¿Cuánto cuesta para las empresas?", a: "Nada. Buscar proveedores y pedir cotizaciones es gratis para las empresas." },
  { q: "¿Y para los independientes?", a: "Tener tu perfil es gratis. Con Emprende Pro apareces primero en tu categoría, sales en las redes de Enlace y ves cuántas empresas miraron tu ficha. Los primeros 100 proveedores son Proveedores Fundadores: tienen su sello para siempre y precio especial." },
  { q: "¿Necesito RNC para inscribirme?", a: "No. Te inscribes con tu cédula (no se publica). Si emites factura con comprobante fiscal, márcalo: muchas empresas solo pueden pagarle a quien factura, y ese sello te pone por delante. Si todavía no facturas, te explicamos cómo formalizarte." },
  { q: "¿Quién pone los sellos?", a: "El equipo de Enlace. Nadie los compra: la identidad se verifica, la factura se revisa y la recomendación la dan empresas que ya contrataron al proveedor. Por eso valen." },
  { q: "¿Qué pasa con mis datos?", a: "Publicamos solo lo que es para empresas: tu nombre comercial, servicios, provincia, precios de referencia, redes y WhatsApp. Tu cédula o RNC nunca se publica (Ley 172-13). Puedes ocultar o borrar tu ficha cuando quieras." },
];

function Vitrina() {
  const { vista, c } = Route.useSearch();
  const visible = VITRINA_ACTIVA || vista === "1";
  const raiz = useRef<HTMLDivElement>(null);
  const [reales, setReales] = useState<Proveedor[] | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState(c ?? "");
  const [prov, setProv] = useState("");
  const [sector, setSector] = useState("");
  const [registro, setRegistro] = useState("");
  const [filtros, setFiltros] = useState<Set<string>>(new Set());
  const [rota, setRota] = useState(0);

  useEffect(() => (visible && raiz.current ? iniciarFx(raiz.current) : undefined), [visible]);
  useEffect(() => { if (visible) void proveedoresPublicos().then(setReales); }, [visible]);
  useEffect(() => {
    if (!visible) return;
    const t = window.setInterval(() => setRota((k) => (k + 1) % ROTAN.length), 2200);
    return () => window.clearInterval(t);
  }, [visible]);

  const base = reales && reales.length > 0 ? reales : EJEMPLOS;
  const sonEjemplos = !reales || reales.length === 0;
  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    return base.filter((p) =>
      (!cat || p.categoria === cat)
      && (!prov || p.provincia === prov || p.cubre_todo_pais)
      && (!sector || (p.sectores ?? []).includes(sector))
      && (!registro || (filtros.has("registro") ? p.registros_ok ?? [] : p.registros ?? []).includes(registro))
      && (!filtros.has("registro") || (p.registros_ok ?? []).length > 0)
      && (!filtros.has("factura") || p.emite_factura || p.sellos.includes("factura"))
      && (!filtros.has("impacto") || p.inclusivo || p.sellos.includes("inclusivo"))
      && (!filtros.has("responde") || p.sellos.includes("responde"))
      && (!t || `${p.nombre_comercial} ${p.servicios} ${p.descripcion ?? ""} ${categoria(p.categoria).nombre}`.toLowerCase().includes(t)));
  }, [base, q, cat, prov, sector, registro, filtros]);
  const momentos = proximosMomentos();
  const muestra = indiceDe(EJEMPLOS[3]!);

  if (!visible) return <MuyProntoVitrina />;
  const alternar = (f: string) => setFiltros((s) => { const n = new Set(s); if (n.has(f)) n.delete(f); else n.add(f); return n; });

  return (
    <div ref={raiz} className="min-h-screen overflow-x-clip bg-[#0a1045] text-white">
      <div data-fx-progreso aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left scale-x-0 bg-gradient-to-r from-[#ffb72b] via-[#ff3d7f] to-[#ff3d7f]" />
      <Header />
      {!VITRINA_ACTIVA && <p className="bg-[#ff3d7f] px-4 py-2 text-center text-xs font-extrabold text-[#0a1045]">Vista previa privada · esta sección está oculta al público hasta que la lances</p>}

      {/* ── Portada ─────────────────────────────────────────────────────── */}
      <header data-fx-depth className="relative overflow-hidden px-4 pb-16 pt-10 sm:px-6 md:pb-24 md:pt-16">
        <span aria-hidden className="fx-blob pointer-events-none absolute -left-32 top-0 size-[460px] rounded-full bg-[#3d4fd6]/45 blur-[120px]" />
        {/* Confeti de PeopleBox */}
        {[["8%", "18%", "#ffb72b", 10], ["22%", "82%", "#ff3d7f", 8], ["70%", "6%", "#5aa2ff", 7], ["85%", "48%", "#ffb72b", 6], ["55%", "92%", "#7ee2a8", 9], ["12%", "60%", "#ff3d7f", 5]].map(([t, l, c, s], i) => (
          <span key={i} aria-hidden className="pb-confeti pointer-events-none absolute rounded-full" style={{ top: t as string, left: l as string, width: s as number, height: s as number, background: c as string, animationDelay: `${i * -1.3}s` }} />
        ))}
        <span aria-hidden className="fx-blob pointer-events-none absolute -right-24 bottom-0 size-[380px] rounded-full bg-[#ff3d7f]/25 blur-[120px]" style={{ animationDelay: "-6s" }} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <EtiquetaVitrina texto={`${NOMBRE_VITRINA} · Independientes para empresas`} />
            <h1 style={{ animationDelay: ".1s" }} className="fx-up mt-5 font-display text-[2.25rem] font-extrabold leading-[1.05] tracking-tight md:text-[3.4rem]">
              Tu empresa necesita quien le resuelva{" "}
              <span key={rota} className="vt-rota block bg-gradient-to-r from-[#ffb72b] via-[#ff8a3d] to-[#ff3d7f] bg-clip-text text-transparent">{ROTAN[rota]}.</span>
            </h1>
            <p style={{ animationDelay: ".25s" }} className="fx-up mt-5 max-w-xl text-lg text-white/80">
              Independientes y microempresas de toda República Dominicana, con <b className="text-white">Índice de confianza</b>, sellos que se ganan y precios a la vista. Tú dices qué necesitas; ellos te cotizan.
            </p>
            <div style={{ animationDelay: ".4s" }} className="fx-up mt-8 flex flex-wrap gap-3">
              <Link to="/emprende/pedir" search={vista === "1" ? { vista } : {}} className="fx-btn pb-btn inline-flex h-12 items-center gap-2 rounded-2xl bg-[#ffb72b] px-6 font-extrabold text-[#0a1045]"><Building2 className="size-4" /> Soy empresa: pedir cotización</Link>
              <Link to="/emprende/unete" search={vista === "1" ? { vista } : {}} className="fx-btn inline-flex h-12 items-center gap-2 rounded-2xl border border-white/30 px-5 font-bold text-white hover:bg-white/10"><Store className="size-4" /> Soy independiente: crear mi perfil</Link>
            </div>
            <ul style={{ animationDelay: ".55s" }} className="fx-up mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/75">
              <li className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#ff3d7f]" /> Gratis para empresas</li>
              <li className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#ff3d7f]" /> Proveedores verificados</li>
              <li className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#ff3d7f]" /> Filtra por quien emite factura</li>
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
            <div className="fx-depth-back absolute -inset-8 rounded-[3rem] bg-[#3d4fd6]/30 blur-3xl" />
            <div className="vt-pila relative">
              {[EJEMPLOS[3]!, EJEMPLOS[0]!, EJEMPLOS[1]!].map((p, i) => (
                <div key={p.slug} className="vt-pila-item rounded-[1.6rem] bg-[#141b5c] shadow-2xl shadow-black/40" style={{ "--k": i } as CSSProperties}><TarjetaProveedor p={p} demo /></div>
              ))}
            </div>
            {[
              { t: "Factura con comprobante", I: Receipt, cl: "-left-6 -top-5 md:-left-14" },
              { t: "Responde el mismo día", I: Clock3, cl: "-right-4 top-1/2 md:-right-14" },
              { t: "Identidad verificada", I: BadgeCheck, cl: "-left-4 -bottom-4 md:-left-10" },
            ].map((x, k) => (
              <span key={x.t} className={`fx-depth-front bt-chip absolute z-20 hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-[#0a1045] shadow-xl sm:inline-flex ${x.cl}`} style={{ "--k": k } as CSSProperties}>
                <x.I className="size-3.5 text-[#3d4fd6]" /> {x.t}
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* ── Dos puertas ─────────────────────────────────────────────────── */}
      <section className="px-4 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-2">
          <Link to="/emprende/pedir" search={vista === "1" ? { vista } : {}} className="fx-reveal group relative overflow-hidden rounded-[2rem] bg-[#ffb72b] p-7 text-[#0a1045] transition hover:-translate-y-1">
            <Building2 className="size-8" />
            <p className="mt-4 font-display text-2xl font-extrabold">¿Eres empresa?</p>
            <p className="mt-2 max-w-md">Cuéntanos qué necesitas, cuántos y para cuándo. Te conectamos con hasta 3 proveedores que encajan. Gratis.</p>
            <span className="mt-5 inline-flex items-center gap-1 font-extrabold">Pedir cotización <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
          </Link>
          <Link to="/emprende/unete" search={vista === "1" ? { vista } : {}} className="fx-reveal group relative overflow-hidden rounded-[2rem] border border-white/15 bg-white/[0.06] p-7 transition hover:-translate-y-1 hover:border-[#ff3d7f]/60" style={{ transitionDelay: ".08s" }}>
            <Store className="size-8 text-[#ff3d7f]" />
            <p className="mt-4 font-display text-2xl font-extrabold">¿Eres independiente o microempresa?</p>
            <p className="mt-2 max-w-md text-white/80">No contratas a nadie, pero tienes lo que las empresas necesitan. Crea tu perfil gratis y que te encuentren quienes compran.</p>
            <span className="mt-5 inline-flex items-center gap-1 font-extrabold text-[#ff3d7f]">Crear mi perfil <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
          </Link>
        </div>
      </section>

      {/* ── Lo que viene en tu empresa (calendario de Gestión Humana) ──────── */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="fx-reveal inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#ff3d7f]"><CalendarHeart className="size-4" /> El calendario de Gestión Humana</p>
          <h2 className="fx-reveal mt-2 max-w-2xl font-display text-3xl font-extrabold tracking-tight md:text-4xl">Lo que viene en tu empresa. Cotiza antes de que se agote.</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {momentos.map((m, i) => (
              <div key={m.momento} className="fx-reveal relative overflow-hidden rounded-[1.75rem] border border-white/12 bg-gradient-to-br from-white/[0.09] to-white/[0.02] p-6" style={{ transitionDelay: `${i * 0.08}s` }}>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#ffb72b]">{i === 0 ? "Este mes" : `En ${MESES[(new Date().getMonth() + i) % 12]}`}</p>
                <p className="mt-2 font-display text-xl font-extrabold">{m.momento}</p>
                <p className="mt-1 text-sm text-white/75">{m.idea}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {m.cats.map((id) => {
                    const k = categoria(id);
                    return (
                      <Link key={id} to="/emprende/pedir" search={{ ...(vista === "1" ? { vista } : {}), c: id, o: m.momento }}
                        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold hover:bg-white/10" style={{ borderColor: `${k.color}66`, color: k.color }}>
                        {k.corto} <ArrowRight className="size-3" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Los emprendedores ──────────────────────────────────────────────────── */}
      <section id="vitrina" className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-wider text-[#ffb72b]">Los emprendedores</p>
              <h2 className="fx-reveal mt-2 font-display text-3xl font-extrabold tracking-tight md:text-4xl">Encuentra a quien le resuelve a tu empresa</h2>
            </div>
            {sonEjemplos && <p className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/80">Ejemplos para que veas cómo se verá</p>}
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-[1fr_220px]">
            <label className="flex h-12 items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-4 focus-within:border-[#ffb72b]">
              <Search className="size-4 text-white/60" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Bizcochos, polos bordados, fotógrafo, taller de liderazgo…" className="w-full bg-transparent text-sm outline-none placeholder:text-white/45" />
              {q && <button type="button" onClick={() => setQ("")} aria-label="Borrar búsqueda"><X className="size-4 text-white/60" /></button>}
            </label>
            <select value={prov} onChange={(e) => setProv(e.target.value)} className="h-12 rounded-2xl border border-white/15 bg-[#141b5c] px-3 text-sm text-white outline-none">
              <option value="">Todo el país</option>
              {provincias.slice(1).map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <div className="vt-scroll mt-4 flex gap-2 overflow-x-auto pb-2">
            <button type="button" onClick={() => setCat("")} className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${!cat ? "bg-white text-[#0a1045]" : "bg-white/10 text-white hover:bg-white/15"}`}>Todo</button>
            {CATEGORIAS.map((k) => (
              <button key={k.id} type="button" onClick={() => setCat(cat === k.id ? "" : k.id)}
                className="shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition"
                style={cat === k.id ? { background: k.color, color: "#0a1045", borderColor: k.color } : { borderColor: `${k.color}55`, color: k.color }}>{k.corto}</button>
            ))}
          </div>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
            <select aria-label="Sector donde tiene experiencia" value={sector} onChange={(e) => setSector(e.target.value)} className="h-11 w-full min-w-0 rounded-2xl border border-white/15 bg-[#141b5c] px-3 text-sm text-white outline-none">
              <option value="">Experiencia en cualquier sector</option>
              {SECTORES.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
            </select>
            <select aria-label="Registro oficial" value={registro} onChange={(e) => setRegistro(e.target.value)} className="h-11 w-full min-w-0 rounded-2xl border border-white/15 bg-[#141b5c] px-3 text-sm text-white outline-none">
              <option value="">Con o sin registro oficial</option>
              {REGISTROS.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
            </select>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {[["registro", "Registro revisado por Enlace", FileCheck2], ["factura", "Emite factura con comprobante", Receipt], ["impacto", "Compra con impacto", HeartHandshake], ["responde", "Responde rápido", Clock3]].map(([id, t, I]) => {
              const Icono = I as typeof Receipt;
              const on = filtros.has(id as string);
              return (
                <button key={id as string} type="button" onClick={() => alternar(id as string)} aria-pressed={on}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${on ? "bg-[#ff3d7f] text-[#0a1045]" : "bg-white/[0.07] text-white/80 hover:bg-white/15"}`}>
                  <Icono className="size-3.5" /> {t as string}
                </button>
              );
            })}
          </div>

          {lista.length > 0 ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {lista.map((p, i) => <div key={p.slug} className="fx-reveal" style={{ transitionDelay: `${(i % 3) * 0.06}s` }}><TarjetaProveedor p={p} vista={vista} /></div>)}
            </div>
          ) : (
            <div className="mt-6 rounded-[1.75rem] border border-dashed border-white/20 p-10 text-center">
              <p className="font-display text-xl font-extrabold">Todavía no hay proveedores con esos filtros</p>
              <p className="mt-1 text-white/70">Publica lo que necesitas y te buscamos quien te lo resuelva.</p>
              <Link to="/emprende/pedir" search={{ ...(vista === "1" ? { vista } : {}), ...(cat ? { c: cat } : {}) }} className="mt-5 inline-flex h-11 items-center gap-2 rounded-2xl bg-[#ffb72b] px-5 font-extrabold text-[#0a1045]">Pedir cotización <ArrowRight className="size-4" /></Link>
            </div>
          )}
        </div>
      </section>

      {/* ── Índice de confianza ─────────────────────────────────────────── */}
      <section className="bg-[#fff7e6] px-4 py-20 text-[#0a1045] sm:px-6">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div className="fx-reveal mx-auto flex flex-col items-center">
            <AnilloIndice valor={muestra.total} size={220} grosor={16} claro />
            <p className="mt-4 font-display text-xl font-extrabold">Índice de confianza</p>
            <p className="text-sm text-[#0a1045]/65">Ejemplo: {EJEMPLOS[3]!.nombre_comercial}</p>
          </div>
          <div>
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-wider text-[#3d4fd6]">Psicología de la confianza</p>
            <h2 className="fx-reveal mt-2 font-display text-3xl font-extrabold tracking-tight md:text-4xl">Contratar a alguien que no conoces da miedo. Por eso lo medimos.</h2>
            <p className="fx-reveal mt-3 text-[#0a1045]/75">Cada proveedor tiene un número del 0 al 100 que resume lo que una empresa necesita saber antes de escribirle. No se compra: se gana.</p>
            <ul className="mt-6 space-y-3">
              {muestra.partes.map((x, i) => (
                <li key={x.t} className="fx-reveal" style={{ transitionDelay: `${i * 0.05}s` }}>
                  <div className="flex justify-between text-sm font-bold"><span>{x.t}</span><span>{x.v}/{x.max}</span></div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[#0a1045]/10"><div className="h-full rounded-full bg-gradient-to-r from-[#3d4fd6] to-[#ff3d7f]" style={{ width: `${(x.v / x.max) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── Sellos ──────────────────────────────────────────────────────── */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="fx-reveal text-sm font-extrabold uppercase tracking-wider text-[#ff3d7f]">Sellos que se ganan</p>
          <h2 className="fx-reveal mt-2 max-w-2xl font-display text-3xl font-extrabold tracking-tight md:text-4xl">Cada sello responde una duda de la empresa.</h2>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SELLOS.filter((s) => s.id !== "pro").map((s, i) => (
              <div key={s.id} className="fx-reveal rounded-[1.5rem] border border-white/12 bg-white/[0.05] p-5" style={{ transitionDelay: `${i * 0.05}s` }}>
                <span className="grid size-10 place-items-center rounded-xl" style={{ background: `${s.color}22`, color: s.color }}><BadgeCheck className="size-5" /></span>
                <p className="mt-3 font-display text-lg font-extrabold">{s.nombre}</p>
                <p className="mt-1 text-sm text-white/70">{s.que}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pizarra de pedidos ──────────────────────────────────────────── */}
      <section className="relative overflow-hidden px-4 py-20 sm:px-6">
        <span aria-hidden className="pointer-events-none absolute right-0 top-10 size-[420px] rounded-full bg-[#ff3d7f]/10 blur-[120px]" />
        <div className="relative mx-auto max-w-6xl">
          <p className="fx-reveal inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#ffb72b]"><Megaphone className="size-4" /> Pizarra de pedidos</p>
          <h2 className="fx-reveal mt-2 max-w-3xl font-display text-3xl font-extrabold tracking-tight md:text-4xl">Las empresas publican lo que necesitan. Tú cotizas.</h2>
          <p className="fx-reveal mt-3 max-w-2xl text-white/75">Como una vacante, pero al revés: la empresa dice qué busca, cuánto y para cuándo, y los proveedores de esa categoría reciben el pedido.</p>
          <div className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {PEDIDOS_MUESTRA.map((x, i) => {
              const k = categoria(x.cat);
              return (
                <div key={x.t} className="fx-reveal rounded-[1.5rem] border border-white/12 bg-[#141b5c] p-5" style={{ transitionDelay: `${i * 0.05}s` }}>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: k.color }}>{k.corto} · {x.sector}</p>
                  <p className="mt-2 font-bold">{x.t}</p>
                  <p className="mt-2 text-xs text-white/60">{x.lugar} · {x.cuando}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-white/50">Pedidos de ejemplo. Los reales muestran el sector, nunca los datos de la empresa sin su permiso.</p>
        </div>
      </section>

      {/* ── Para independientes: planes ─────────────────────────────────── */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="fx-reveal text-sm font-extrabold uppercase tracking-wider text-[#ff3d7f]">Para independientes y microempresas</p>
          <h2 className="fx-reveal mt-2 max-w-3xl font-display text-3xl font-extrabold tracking-tight md:text-4xl">No contratas a nadie, pero le resuelves a las empresas. Aquí te encuentran.</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <Plan nombre="Perfil" precio="Gratis" lista={["Tu ficha con servicios, precios y fotos", "Índice de confianza y sellos", "Empresas te escriben por WhatsApp"]} />
            <Plan nombre="Emprende Pro" precio="RD$590 al mes" destacado lista={["Apareces primero en tu categoría", "Recibes los pedidos de tu categoría", "Sales en las redes de Enlace", "Ves cuántas empresas miraron tu ficha"]} />
            <Plan nombre="Proveedor Fundador" precio="Primeros 100" lista={["Sello de Fundador para siempre", "3 meses de Pro sin costo", "Precio especial congelado"]} amarillo />
          </div>
          <div className="mt-8 flex justify-center">
            <Link to="/emprende/unete" search={vista === "1" ? { vista } : {}} className="fx-btn pb-btn inline-flex h-14 items-center gap-2 rounded-2xl bg-[#ffb72b] px-7 text-lg font-extrabold text-[#0a1045]">Crear mi perfil gratis <ArrowRight className="size-5" /></Link>
          </div>
        </div>
      </section>

      {/* ── Preguntas ───────────────────────────────────────────────────── */}
      <section className="px-4 pb-24 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight">Preguntas frecuentes</h2>
          <div className="mt-6 space-y-2">
            {PREGUNTAS.map((p) => (
              <details key={p.q} className="group rounded-2xl border border-white/12 bg-white/[0.04] p-4 open:bg-white/[0.07]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold">{p.q}<ChevronDown className="size-4 shrink-0 transition group-open:rotate-180" /></summary>
                <p className="mt-2 text-white/75">{p.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-2">{SELLOS.slice(0, 4).map((s) => <ChipSello key={s.id} id={s.id} />)}</div>
          <p className="mt-6 text-center text-sm text-white/60"><Sparkles className="mr-1 inline size-3.5" />Enlace conecta talento con oportunidades. También el talento que trabaja por su cuenta.</p>
        </div>
      </section>
      <div className="bg-background"><Footer /></div>
    </div>
  );
}

function Plan({ nombre, precio, lista, destacado = false, amarillo = false }: { nombre: string; precio: string; lista: string[]; destacado?: boolean; amarillo?: boolean }) {
  return (
    <div className={`fx-reveal relative rounded-[1.75rem] p-6 ${destacado ? "bg-[#ffb72b] text-[#0a1045]" : amarillo ? "border-2 border-[#ff3d7f]/70 bg-[#ff3d7f]/[0.07]" : "border border-white/12 bg-white/[0.05]"}`}>
      {destacado && <span className="absolute -top-3 right-5 rounded-full bg-[#0a1045] px-3 py-1 text-[11px] font-extrabold uppercase text-[#ff3d7f]">El que más vende</span>}
      <p className="font-display text-xl font-extrabold">{nombre}</p>
      <p className={`mt-1 font-display text-3xl font-extrabold ${amarillo ? "text-[#ff3d7f]" : ""}`}>{precio}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {lista.map((x) => <li key={x} className="flex gap-2"><Check className={`mt-0.5 size-4 shrink-0 ${destacado ? "" : "text-[#ff3d7f]"}`} /> {x}</li>)}
      </ul>
    </div>
  );
}

