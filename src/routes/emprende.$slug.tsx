import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BadgeCheck, Briefcase, Clock3, Loader2, MapPin, Receipt, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { AnilloIndice, ChipSello, Contactos, FilaConfianza, Inicial, MuyProntoVitrina } from "@/components/vitrina/Comunes";
import { NOMBRE_VITRINA, VITRINA_ACTIVA, categoria, contar, indiceDe, nombreRegistro, nombreSector, opinionesDe, proveedoresPublicos, rd, type Opinion, type Proveedor } from "@/lib/vitrina";

export const Route = createFileRoute("/emprende/$slug")({
  validateSearch: (s: Record<string, unknown>): { vista?: string } => ({ vista: s["vista"] != null ? String(s["vista"]) : undefined }),
  loader: async ({ params }) => {
    if (!VITRINA_ACTIVA) return { p: undefined as Proveedor | null | undefined };
    return { p: (await proveedoresPublicos()).find((y) => y.slug === params.slug) ?? null };
  },
  head: ({ loaderData, params }) => {
    const p = loaderData?.p;
    if (!VITRINA_ACTIVA || !p) return { meta: [{ title: `${NOMBRE_VITRINA} | Enlace Laboral` }, { name: "robots", content: "noindex, nofollow" }] };
    const title = `${p.nombre_comercial}: ${categoria(p.categoria).nombre} en ${p.provincia} | ${NOMBRE_VITRINA}`;
    const description = `${p.servicios}. ${p.cubre_todo_pais ? "Llega a todo el país. " : ""}Pide cotización por WhatsApp.`.slice(0, 160);
    return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }], links: [{ rel: "canonical", href: `https://enlacelaboralrd.com/emprende/${params.slug}` }] };
  },
  component: Ficha,
});

function Ficha() {
  const { slug } = Route.useParams();
  const { vista } = Route.useSearch();
  const visible = VITRINA_ACTIVA || vista === "1";
  const [p, setP] = useState<Proveedor | null | undefined>(Route.useLoaderData().p);
  const [ops, setOps] = useState<Opinion[]>([]);

  useEffect(() => {
    if (!visible) return;
    void opinionesDe(slug).then(setOps);
    void proveedoresPublicos().then((l) => {
      const x = l.find((y) => y.slug === slug) ?? null;
      setP(x);
      if (x) { contar(x.slug, "vista"); document.title = `${x.nombre_comercial} · ${categoria(x.categoria).corto} | ${NOMBRE_VITRINA}`; }
    });
  }, [slug, visible]);

  if (!visible) return <MuyProntoVitrina />;
  const volver = <Link to="/emprende" search={vista === "1" ? { vista } : {}} className="inline-flex items-center gap-1 text-sm font-bold text-[#5b6283] hover:text-[#0a1045]"><ArrowLeft className="size-4" /> Volver a Enlace Emprende</Link>;
  return (
    <div className="min-h-screen bg-white text-[#0a1045]">
      <Header />
      <main className="relative overflow-hidden px-4 pb-20 pt-10 sm:px-6">
        <div className="relative mx-auto max-w-4xl">
          {volver}
          {p === undefined && <div className="grid place-items-center py-24"><Loader2 className="size-6 animate-spin text-[#5b6283]" /></div>}
          {p === null && (
            <div className="py-20 text-center">
              <p className="font-display text-2xl font-extrabold">Este emprendedor no está publicado</p>
              <p className="mt-2 text-[#5b6283]">Puede que todavía no lo hayamos verificado.</p>
            </div>
          )}
          {p && <Detalle p={p} ops={ops} />}
        </div>
      </main>
      <div className="bg-background"><Footer /></div>
    </div>
  );
}

async function compartir(p: Proveedor) {
  const url = `https://enlacelaboralrd.com/emprende/${p.slug}${VITRINA_ACTIVA ? "" : "?vista=1"}`;
  try {
    if (navigator.share) await navigator.share({ title: p.nombre_comercial, text: p.servicios, url });
    else { await navigator.clipboard.writeText(url); toast.success("Enlace copiado"); }
  } catch { /* la persona cerró el menú de compartir */ }
}

function Detalle({ p, ops }: { p: Proveedor; ops: Opinion[] }) {
  const cat = categoria(p.categoria);
  const ind = indiceDe(p);
  const enlaces = (p.portafolio ?? "").split(/\s+/).filter((x) => /^https?:\/\//.test(x)).slice(0, 6);
  return (
    <>
      <section className="mt-6 rounded-[2rem] border border-[#e3e6f3] bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-start gap-5">
          <Inicial nombre={p.nombre_comercial} color={cat.color} size={76} />
          <div className="order-3 w-full min-w-0 sm:order-none sm:w-auto sm:flex-1">
            <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: cat.color }}>{cat.nombre}</p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">{p.nombre_comercial}</h1>
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-[#5b6283]"><MapPin className="size-4" /> {p.provincia}{p.cubre_todo_pais ? " · llega a todo el país" : ""}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{[...p.sellos.filter((s) => s !== "pro"), ...(p.plan === "pro" ? ["pro"] : [])].map((s) => <ChipSello key={s} id={s} />)}</div>
          </div>
          <div className="ml-auto text-center"><AnilloIndice valor={p.indice} size={96} grosor={9} /><p className="mt-1 text-xs font-bold text-[#5b6283]">Índice de confianza</p></div>
        </div>
        <p className="mt-6 text-lg text-[#0a1045]/85">{p.servicios}</p>
        {p.descripcion && <p className="mt-3 text-[#5b6283]">{p.descripcion}</p>}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Dato titulo="Desde" valor={p.desde_precio != null ? rd(p.desde_precio) : "A cotizar"} nota={p.unidad_precio ?? undefined} />
          <Dato titulo="Responde" valor={p.tiempo_respuesta ?? "—"} I={Clock3} />
          <Dato titulo="Factura" valor={p.sellos.includes("factura") ? "Con comprobante" : p.emite_factura ? "Dice que sí" : "No indica"} I={Receipt} />
        </div>
        {p.clientes && <p className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#f4f5fb] px-4 py-2.5 text-sm"><Briefcase className="size-4 text-[#2f6bff]" /> Ha trabajado con: {p.clientes}</p>}
        {(p.sectores ?? []).length > 0 && <p className="mt-4 text-sm text-[#0a1045]/85"><b className="text-[#0a1045]">Experiencia en:</b> {p.sectores!.map(nombreSector).join(", ")}</p>}
        {(p.registros ?? []).length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-bold">Registros oficiales</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {p.registros!.map((r) => {
                const ok = (p.registros_ok ?? []).includes(r);
                return <li key={r} className="flex items-start gap-2"><BadgeCheck className={`mt-0.5 size-4 shrink-0 ${ok ? "text-[#2f6bff]" : "text-[#5b6283]"}`} /><span>{nombreRegistro(r)} · <span className={ok ? "font-bold text-[#2f6bff]" : "text-[#5b6283]"}>{ok ? "revisado por Enlace" : "declarado por el proveedor, sin revisar"}</span></span></li>;
              })}
            </ul>
          </div>
        )}
        <div className="mt-6"><Contactos p={p} /></div>
        <button type="button" onClick={() => void compartir(p)} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#2f6bff]"><Share2 className="size-4" /> Compartir esta ficha</button>
      </section>

      <section className="mt-6 rounded-[2rem] border border-[#e3e6f3] bg-white p-6 md:p-8">
        <p className="font-display text-xl font-extrabold">Por qué puedes confiar</p>
        <div className="mt-4"><FilaConfianza p={p} /></div>
        <ul className="mt-5 space-y-2">
          {ind.partes.map((x) => (
            <li key={x.t}>
              <div className="flex justify-between text-sm"><span className="text-[#0a1045]/85">{x.t}</span><span className="font-bold">{x.v}/{x.max}</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#e9edfb]"><div className="h-full rounded-full bg-[#2f6bff]" style={{ width: `${(x.v / x.max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
        {ops.length > 0 && (
          <div className="mt-6">
            <p className="font-bold">Lo que dicen las empresas</p>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">{ops.map((o, i) => (
              <li key={i} className="rounded-2xl bg-[#f4f5fb] p-4 text-sm"><p className="font-bold">{o.recomienda ? "Lo recomienda" : "No lo recomienda"}</p>{o.comentario && <p className="mt-1">{o.comentario}</p>}<p className="mt-2 text-xs text-[#5b6283]">{o.empresa ?? "Empresa que hizo un pedido en Enlace"} · {new Date(`${o.fecha}T12:00:00`).toLocaleDateString("es-DO", { month: "long", year: "numeric" })}</p></li>
            ))}</ul>
          </div>
        )}
        {enlaces.length > 0 && (
          <div className="mt-6">
            <p className="text-sm font-bold text-[#0a1045]/85">Trabajos</p>
            <ul className="mt-2 flex flex-wrap gap-2">{enlaces.map((u) => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex rounded-full bg-[#e9edfb] px-3 py-1 text-xs font-bold hover:bg-[#e9edfb]">{u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)}</a></li>)}</ul>
          </div>
        )}
        <p className="mt-6 text-xs text-[#5b6283]">Enlace verifica la identidad y revisa la factura y los registros marcados como revisados, pero la vigencia puede cambiar: confírmala con la institución. Además, el acuerdo es entre tu empresa y el proveedor. Pide siempre cotización por escrito.</p>
      </section>
    </>
  );
}

function Dato({ titulo, valor, nota, I }: { titulo: string; valor: string; nota?: string; I?: typeof Clock3 }) {
  return (
    <div className="rounded-2xl border border-[#e3e6f3] bg-white p-4">
      <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#5b6283]">{I && <I className="size-3.5" />} {titulo}</p>
      <p className="mt-1 font-display text-xl font-extrabold text-[#0a1045]">{valor}</p>
      {nota && <p className="text-xs text-[#5b6283]">{nota}</p>}
    </div>
  );
}
