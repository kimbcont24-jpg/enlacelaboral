import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Clock3, Globe2, Instagram, MapPin, MessageCircle, Receipt, Sparkles } from "lucide-react";
import type { CSSProperties } from "react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { categoria, contar, enlaceWhatsApp, nombreSector, rd, registroCorto, sello, type Proveedor } from "@/lib/vitrina";

/** Anillo del Índice de confianza (0–100). */
export function AnilloIndice({ valor, size = 64, grosor = 7 }: { valor: number; size?: number; grosor?: number }) {
  const r = (size - grosor) / 2;
  const c = 2 * Math.PI * r;
  const color = "#2f6bff";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Índice de confianza ${valor} de 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e3e6f3" strokeWidth={grosor} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={grosor} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - valor / 100)} style={{ transition: "stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1)" }} />
      </svg>
      <span className={`absolute inset-0 grid place-items-center font-display font-extrabold text-[#0a1045]`} style={{ fontSize: size * 0.3 }}>{valor}</span>
    </div>
  );
}

export function ChipSello({ id }: { id: string }) {
  const s = sello(id);
  if (!s) return null;
  return (
    <span title={s.que} className="inline-flex items-center gap-1 rounded-full bg-[#e9edfb] px-2 py-0.5 text-[11px] font-bold text-[#0a1045]">
      <span className="size-1.5 rounded-full" style={{ background: s.color }} /> {s.nombre}
    </span>
  );
}

export function Inicial({ nombre, color, size = 52 }: { nombre: string; color: string; size?: number }) {
  const letras = nombre.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
  return (
    <span className="grid shrink-0 place-items-center rounded-2xl font-display font-extrabold text-white"
      style={{ width: size, height: size, fontSize: size * 0.36, background: color }}>{letras}</span>
  );
}

/** Ficha de un proveedor tal como la ve una empresa. */
export function TarjetaProveedor({ p, vista, demo = false }: { p: Proveedor; vista?: string; demo?: boolean }) {
  const cat = categoria(p.categoria);
  const sellos = [...p.sellos.filter((s) => s !== "pro"), ...(p.plan === "pro" ? ["pro"] : [])];
  const cuerpo = (
    <>
      {p.plan === "pro" && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[1.6rem] ring-2 ring-[#ffb72b]" />}
      <div className="flex items-start gap-3">
        <Inicial nombre={p.nombre_comercial} color={cat.color} />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: cat.color }}>{cat.corto}{p.ejemplo ? " · Ejemplo" : ""}</p>
          <p className="truncate font-display text-lg font-extrabold leading-tight">{p.nombre_comercial}</p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#5b6283]"><MapPin className="size-3" /> {p.provincia}{p.cubre_todo_pais ? " · todo el país" : ""}</p>
        </div>
        <AnilloIndice valor={p.indice} size={52} grosor={6} />
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-[#0a1045]/85">{p.servicios}</p>
      {((p.sectores ?? []).length > 0 || (p.registros_ok ?? []).length > 0) && (
        <p className="mt-2 text-xs text-[#5b6283]">{[(p.registros_ok ?? []).length > 0 && `Registro revisado: ${p.registros_ok!.map(registroCorto).join(", ")}`, (p.sectores ?? []).length > 0 && p.sectores!.slice(0, 2).map(nombreSector).join(", ")].filter(Boolean).join(" · ")}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-1.5">{sellos.slice(0, 4).map((s) => <ChipSello key={s} id={s} />)}</div>
      <div className="mt-4 flex items-end justify-between gap-3 border-t border-[#e3e6f3] pt-3">
        <div>
          {p.desde_precio != null ? (
            <><p className="text-[11px] uppercase tracking-wide text-[#5b6283]">Desde</p><p className="font-display text-xl font-extrabold text-[#0a1045]">{rd(p.desde_precio)}</p><p className="text-[11px] text-[#5b6283]">{p.unidad_precio}</p></>
          ) : <p className="text-sm text-[#5b6283]">Precio a cotizar</p>}
        </div>
        {p.tiempo_respuesta && <p className="inline-flex items-center gap-1 text-xs text-[#5b6283]"><Clock3 className="size-3.5" /> Responde {p.tiempo_respuesta.toLowerCase()}</p>}
      </div>
    </>
  );
  const clase = "vt-tarjeta group relative block rounded-[1.6rem] border border-[#e3e6f3] bg-white p-4 text-[#0a1045] shadow-sm transition hover:-translate-y-1 hover:border-[#2f6bff]/40 hover:shadow-lg";
  if (demo || p.ejemplo) return <div className={clase}>{cuerpo}</div>;
  return <Link to="/emprende/$slug" params={{ slug: p.slug }} search={vista === "1" ? { vista } : {}} className={clase}>{cuerpo}</Link>;
}

/** Botones de contacto de la ficha (el WhatsApp cuenta un «contacto», sin guardar quién). */
export function Contactos({ p }: { p: Proveedor }) {
  const ig = p.instagram ? `https://instagram.com/${p.instagram.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "")}` : null;
  const web = p.web ? (p.web.startsWith("http") ? p.web : `https://${p.web}`) : null;
  return (
    <div className="flex flex-wrap gap-2">
      {p.whatsapp && (
        <a href={enlaceWhatsApp(p)} target="_blank" rel="noopener noreferrer" onClick={() => contar(p.slug, "contacto")}
          className="fx-btn pb-btn inline-flex h-12 items-center gap-2 rounded-2xl bg-[#ffb72b] px-5 font-extrabold text-[#0a1045]"><MessageCircle className="size-4" /> Pedir cotización por WhatsApp</a>
      )}
      {ig && <a href={ig} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-12 items-center gap-2 rounded-2xl border border-[#e3e6f3] px-4 font-semibold text-[#0a1045] hover:bg-[#e9edfb]"><Instagram className="size-4" /> Ver su trabajo</a>}
      {web && <a href={web} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-12 items-center gap-2 rounded-2xl border border-[#e3e6f3] px-4 font-semibold text-[#0a1045] hover:bg-[#e9edfb]"><Globe2 className="size-4" /> Página web</a>}
    </div>
  );
}

export function FilaConfianza({ p }: { p: Pick<Proveedor, "emite_factura" | "sellos"> }) {
  const items = [
    { I: BadgeCheck, t: "Identidad verificada", ok: p.sellos.includes("verificado") },
    { I: Receipt, t: p.sellos.includes("factura") ? "Factura con comprobante (revisado)" : "Dice que emite factura", ok: p.emite_factura || p.sellos.includes("factura") },
    { I: Sparkles, t: "Recomendado por empresas", ok: p.sellos.includes("recomendado") },
  ];
  return (
    <ul className="grid gap-2 sm:grid-cols-3">
      {items.map((x) => (
        <li key={x.t} className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-sm ${x.ok ? "border-[#2f6bff]/30 bg-[#2f6bff]/[0.06] text-[#0a1045]" : "border-[#e3e6f3] text-[#5b6283]"}`}>
          <x.I className={`size-4 ${x.ok ? "text-[#2f6bff]" : ""}`} /> {x.t}
        </li>
      ))}
    </ul>
  );
}

/** Lo que ve el público mientras la vitrina está oculta. */
export function MuyProntoVitrina() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="relative overflow-hidden bg-[#0a1045] px-4 py-24 text-center text-white sm:px-6">
        <span aria-hidden className="pointer-events-none absolute -left-24 top-0 size-[380px] rounded-full bg-[#2f6bff]/25 blur-[110px]" />
        <div className="relative mx-auto max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-[#ffb72b] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#0a1045]"><Sparkles className="size-3.5" /> Muy pronto</p>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight md:text-4xl">Estamos preparando algo nuevo</h1>
          <p className="mt-3 text-white/80">Mientras tanto, mira las vacantes de hoy.</p>
          <div className="mt-7 flex justify-center"><Link to="/vacantes" className="btn-aplicar inline-flex h-12 items-center gap-2 rounded-2xl px-6">Ver vacantes <ArrowRight className="size-4" /></Link></div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

/** Etiqueta de sección (como las de Enlace Turismo, Tech…). */
export function EtiquetaVitrina({ texto, style, oscura = false }: { texto: string; style?: CSSProperties; oscura?: boolean }) {
  return <p style={style} className={`fx-up inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold ${oscura ? "bg-white/10 text-white" : "bg-[#e9edfb] text-[#2f6bff]"}`}><Sparkles className={`size-3.5 ${oscura ? "text-[#ffb72b]" : ""}`} /> {texto}</p>;
}

