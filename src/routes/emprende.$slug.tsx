import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BadgeCheck, Briefcase, Clock3, Loader2, MapPin, Receipt } from "lucide-react";
import { useEffect, useState } from "react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { AnilloIndice, ChipSello, Contactos, FilaConfianza, Inicial, MuyProntoVitrina } from "@/components/vitrina/Comunes";
import { NOMBRE_VITRINA, VITRINA_ACTIVA, categoria, contar, indiceDe, nombreRegistro, nombreSector, proveedoresPublicos, rd, type Proveedor } from "@/lib/vitrina";

export const Route = createFileRoute("/emprende/$slug")({
  validateSearch: (s: Record<string, unknown>): { vista?: string } => ({ vista: s["vista"] != null ? String(s["vista"]) : undefined }),
  head: () => ({ meta: [{ title: `${NOMBRE_VITRINA} | Enlace Laboral` }, ...(VITRINA_ACTIVA ? [] : [{ name: "robots", content: "noindex, nofollow" }])] }),
  component: Ficha,
});

function Ficha() {
  const { slug } = Route.useParams();
  const { vista } = Route.useSearch();
  const visible = VITRINA_ACTIVA || vista === "1";
  const [p, setP] = useState<Proveedor | null | undefined>(undefined);

  useEffect(() => {
    if (!visible) return;
    void proveedoresPublicos().then((l) => {
      const x = l.find((y) => y.slug === slug) ?? null;
      setP(x);
      if (x) { contar(x.slug, "vista"); document.title = `${x.nombre_comercial} · ${categoria(x.categoria).corto} | ${NOMBRE_VITRINA}`; }
    });
  }, [slug, visible]);

  if (!visible) return <MuyProntoVitrina />;
  const volver = <Link to="/emprende" search={vista === "1" ? { vista } : {}} className="inline-flex items-center gap-1 text-sm font-bold text-white/70 hover:text-white"><ArrowLeft className="size-4" /> Volver a Enlace Emprende</Link>;
  return (
    <div className="min-h-screen bg-[#0a1045] text-white">
      <Header />
      <main className="relative overflow-hidden px-4 pb-20 pt-10 sm:px-6">
        <span aria-hidden className="pointer-events-none absolute -left-32 top-0 size-[420px] rounded-full bg-[#3d4fd6]/40 blur-[120px]" />
        <div className="relative mx-auto max-w-4xl">
          {volver}
          {p === undefined && <div className="grid place-items-center py-24"><Loader2 className="size-6 animate-spin text-white/60" /></div>}
          {p === null && (
            <div className="py-20 text-center">
              <p className="font-display text-2xl font-extrabold">Este emprendedor no está publicado</p>
              <p className="mt-2 text-white/70">Puede que todavía no lo hayamos verificado.</p>
            </div>
          )}
          {p && <Detalle p={p} />}
        </div>
      </main>
      <div className="bg-background"><Footer /></div>
    </div>
  );
}

function Detalle({ p }: { p: Proveedor }) {
  const cat = categoria(p.categoria);
  const ind = indiceDe(p);
  const enlaces = (p.portafolio ?? "").split(/\s+/).filter((x) => /^https?:\/\//.test(x)).slice(0, 6);
  return (
    <>
      <section className="mt-6 rounded-[2rem] border border-white/12 bg-white/[0.05] p-6 md:p-8">
        <div className="flex flex-wrap items-start gap-5">
          <Inicial nombre={p.nombre_comercial} color={cat.color} size={76} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: cat.color }}>{cat.nombre}</p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">{p.nombre_comercial}</h1>
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-white/70"><MapPin className="size-4" /> {p.provincia}{p.cubre_todo_pais ? " · llega a todo el país" : ""}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{[...p.sellos.filter((s) => s !== "pro"), ...(p.plan === "pro" ? ["pro"] : [])].map((s) => <ChipSello key={s} id={s} />)}</div>
          </div>
          <div className="text-center"><AnilloIndice valor={p.indice} size={96} grosor={9} /><p className="mt-1 text-xs font-bold text-white/70">Índice de confianza</p></div>
        </div>
        <p className="mt-6 text-lg text-white/90">{p.servicios}</p>
        {p.descripcion && <p className="mt-3 text-white/75">{p.descripcion}</p>}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Dato titulo="Desde" valor={p.desde_precio != null ? rd(p.desde_precio) : "A cotizar"} nota={p.unidad_precio ?? undefined} />
          <Dato titulo="Responde" valor={p.tiempo_respuesta ?? "—"} I={Clock3} />
          <Dato titulo="Factura" valor={p.sellos.includes("factura") ? "Con comprobante" : p.emite_factura ? "Dice que sí" : "No indica"} I={Receipt} />
        </div>
        {p.clientes && <p className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-white/[0.06] px-4 py-2.5 text-sm"><Briefcase className="size-4 text-[#ffb72b]" /> Ha trabajado con: {p.clientes}</p>}
        {(p.sectores ?? []).length > 0 && <p className="mt-4 text-sm text-white/80"><b className="text-white">Experiencia en:</b> {p.sectores!.map(nombreSector).join(", ")}</p>}
        {(p.registros ?? []).length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-bold">Registros oficiales</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {p.registros!.map((r) => {
                const ok = (p.registros_ok ?? []).includes(r);
                return <li key={r} className="flex items-start gap-2"><BadgeCheck className={`mt-0.5 size-4 shrink-0 ${ok ? "text-[#7ee2a8]" : "text-white/35"}`} /><span>{nombreRegistro(r)} · <span className={ok ? "font-bold text-[#7ee2a8]" : "text-white/60"}>{ok ? "revisado por Enlace" : "declarado por el proveedor, sin revisar"}</span></span></li>;
              })}
            </ul>
          </div>
        )}
        <div className="mt-6"><Contactos p={p} /></div>
      </section>

      <section className="mt-6 rounded-[2rem] border border-white/12 bg-white/[0.04] p-6 md:p-8">
        <p className="font-display text-xl font-extrabold">Por qué puedes confiar</p>
        <div className="mt-4"><FilaConfianza p={p} /></div>
        <ul className="mt-5 space-y-2">
          {ind.partes.map((x) => (
            <li key={x.t}>
              <div className="flex justify-between text-sm"><span className="text-white/80">{x.t}</span><span className="font-bold">{x.v}/{x.max}</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#ffb72b] to-[#ff3d7f]" style={{ width: `${(x.v / x.max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
        {enlaces.length > 0 && (
          <div className="mt-6">
            <p className="text-sm font-bold text-white/80">Trabajos</p>
            <ul className="mt-2 flex flex-wrap gap-2">{enlaces.map((u) => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-bold hover:bg-white/15">{u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)}</a></li>)}</ul>
          </div>
        )}
        <p className="mt-6 text-xs text-white/50">Enlace verifica la identidad y revisa la factura y los registros marcados como revisados, pero la vigencia puede cambiar: confírmala con la institución. Además, el acuerdo es entre tu empresa y el proveedor. Pide siempre cotización por escrito.</p>
      </section>
    </>
  );
}

function Dato({ titulo, valor, nota, I }: { titulo: string; valor: string; nota?: string; I?: typeof Clock3 }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-white/55">{I && <I className="size-3.5" />} {titulo}</p>
      <p className="mt-1 font-display text-xl font-extrabold text-[#ffb72b]">{valor}</p>
      {nota && <p className="text-xs text-white/55">{nota}</p>}
    </div>
  );
}
