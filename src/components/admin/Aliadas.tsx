import { useCallback, useEffect, useMemo, useState } from "react";
import { olvidarContenidoSitio } from "@/lib/contenido-sitio";
import { BadgeCheck, Camera, ExternalLink, FileText, Heart, ImageIcon, Inbox, Loader2, Mail, MessageCircle, Plus, Search, Sparkles, Star, UserRound, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Kpi, campo, haceDesde } from "@/components/admin/comun";
import { FlyerVacante } from "@/components/admin/FlyerVacante";
import { supabase } from "@/integrations/supabase/client";
import { todasLasFilas } from "@/lib/paginar";
import { slug as slugDe } from "@/lib/empleos";
import { empresaDe, leerMeta } from "@/lib/vacantes";

/**
 * Empresas que publican en Enlace (antes «Aliadas»).
 * Se llena sola y cada empresa sale identificada por la vía por la que llegó:
 *  🟢 Con cuenta            → se registró y publica desde su panel.
 *  🔵 Formulario sin cuenta → usó «Publica aquí» en /empresas.
 *  🟣 Envió el flyer        → en ese formulario subió el flyer (se marca «Enviada con flyer: sí»).
 *  ⚪ Por correo o WhatsApp → nos mandó la vacante y la cargamos.
 * El seguimiento (gracias, Instagram, agregadas a mano) se guarda en contenido_sitio, clave `aliadas_seguimiento`.
 * Las vacantes que Enlace toma de redes o portales NO salen aquí: solo las que la empresa nos dio.
 */

const ADMIN_EMPRESA = "Enlace RD";
const FORM = ["Publicada por la empresa"];
const ENVIO = ["Texto de la empresa", "Mensaje de WhatsApp de la empresa", "Mensaje de reclutador", "Correo de la empresa a Enlace Laboral", "Correo recibido", "Mensaje de la empresa"];
const CLAVE = "aliadas_seguimiento";
const CONSULTORA = /consult|headhunt|outsourcing|reclutamiento|gesti[oó]n humana|talento humano|talentos|manpower/i;
const PRUEBA = /\(prueba\)|demo/i;

type Via = "cuenta" | "formulario" | "flyer" | "envio" | "mano";
type Vac = { id: string; titulo: string; provincia: string; estado: string; creado: string; destacada: boolean; empresa: string; aplicar: string; via: Via };
type Borr = { empresa: string; estado: string; creado: string; contacto: string; flyer: boolean; duda: boolean };
type Cuenta = { id: string; owner: string; nombre: string; verificada: boolean; contacto: string; creada: string };
type Seg = { gracias?: string; instagram?: string; mano?: boolean };
type Empresa = {
  clave: string; nombre: string; vias: Set<Via>; cuenta: Cuenta | null; vacantes: Vac[]; activas: number;
  primera: string; ultima: string; contacto: string; esperando: number; dudas: number; consultora: boolean; sinNombre: boolean;
};

// supabase-js no pone comillas en los arreglos de .overlaps(): se las ponemos para que espacios y comas no rompan el filtro.
const lit = (t: string) => `"${t.replace(/["\\]/g, "\\$&")}"`;
const fecha = (f: string) => new Date(f).toLocaleDateString("es-DO", { timeZone: "America/Santo_Domingo", day: "numeric", month: "short", year: "numeric" });
const esCorreo = (t: string) => /[^\s@]+@[^\s@]+\.[^\s@]+/.exec(t)?.[0] ?? "";
const esTelefono = (t: string) => {
  const d = t.replace(/\D/g, "");
  const m = /(?:1)?(8[024]9\d{7})/.exec(d);
  return m ? `1${m[1]}` : "";
};

const VIAS: Record<Via, { t: string; cls: string; icono: typeof Star }> = {
  cuenta: { t: "Con cuenta", cls: "bg-success/12 text-success", icono: BadgeCheck },
  formulario: { t: "Formulario sin cuenta", cls: "bg-primary/10 text-primary", icono: FileText },
  flyer: { t: "Envió el flyer", cls: "bg-[#efe7fb] text-[#5b2a9b]", icono: ImageIcon },
  envio: { t: "Por correo o WhatsApp", cls: "bg-muted text-foreground", icono: Mail },
  mano: { t: "Agregada a mano", cls: "bg-muted text-muted-foreground", icono: UserRound },
};
const ORDEN_VIA: Via[] = ["cuenta", "flyer", "formulario", "envio", "mano"];

type Filtro = "todas" | "cuenta" | "sincuenta" | "flyer" | "esperando" | "pendientes";

export function Aliadas() {
  const [vacs, setVacs] = useState<Vac[]>([]);
  const [cuentas, setCuentas] = useState<Cuenta[]>([]);
  const [borr, setBorr] = useState<Borr[]>([]);
  const [seg, setSeg] = useState<Record<string, Seg>>({});
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [buscar, setBuscar] = useState("");
  const [nueva, setNueva] = useState("");
  const [flyer, setFlyer] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    const tags = [...FORM, ...ENVIO].map((f) => lit(`m:fuente:${f}`));
    const sel = "id,titulo,provincia,estado,created_at,destacada,etiquetas,owner_id,empresa_id";
    const [v, { data: e }, { data: b }, { data: s }] = await Promise.all([
      todasLasFilas((a, z) => supabase.from("vacantes").select(sel, { count: "exact" }).overlaps("etiquetas", tags).order("created_at", { ascending: false }).order("id").range(a, z)).catch(() => []),
      supabase.from("empresas").select("id,owner_id,nombre,verificada,contacto_nombre,contacto_email,contacto_telefono,created_at").limit(1000),
      supabase.from("borradores").select("empresa,estado,created_at,contacto_nombre,contacto_email,contacto_telefono,texto,datos").eq("origen", "empresa").order("created_at", { ascending: false }).limit(1000),
      supabase.from("contenido_sitio").select("valor").eq("clave", CLAVE).maybeSingle(),
    ]);
    let s2: Record<string, Seg> = {};
    try { s2 = JSON.parse(s?.valor || "{}") as Record<string, Seg>; } catch { s2 = {}; }

    type Fila = { id: string; titulo: string; provincia: string; estado: string; created_at: string; destacada: boolean | null; etiquetas: string[] | null; owner_id: string | null; empresa_id: string | null };
    const listaCuentas: Cuenta[] = ((e ?? []) as { id: string; owner_id: string; nombre: string; verificada: boolean; contacto_nombre: string | null; contacto_email: string | null; contacto_telefono: string | null; created_at: string }[])
      .filter((x) => x.nombre !== ADMIN_EMPRESA && !PRUEBA.test(x.nombre))
      .map((x) => ({ id: x.id, owner: x.owner_id, nombre: x.nombre.trim(), verificada: x.verificada, contacto: [x.contacto_nombre, x.contacto_email, x.contacto_telefono].filter(Boolean).join(" · "), creada: x.created_at }));

    // Vacantes que las empresas con cuenta publicaron desde su panel.
    let deCuentas: Fila[] = [];
    if (listaCuentas.length) {
      const { data: m } = await supabase.from("vacantes").select(sel).in("empresa_id", listaCuentas.map((c) => c.id)).limit(1000);
      deCuentas = (m ?? []) as Fila[];
    }
    // Las añadidas a mano se buscan por su nombre exacto, con cualquier fuente.
    const aMano = Object.entries(s2).filter(([, x]) => x.mano).map(([k]) => k);
    let extra: Fila[] = [];
    if (aMano.length) {
      const { data: m } = await supabase.from("vacantes").select(sel).overlaps("etiquetas", aMano.map((n) => lit(`m:empresa:${n}`))).limit(500);
      extra = (m ?? []) as Fila[];
    }

    const porOwner = new Map(listaCuentas.map((c) => [c.owner, c]));
    const vistas = new Set<string>();
    const lista: Vac[] = [];
    for (const r of [...deCuentas, ...((v ?? []) as Fila[]), ...extra]) {
      if (vistas.has(r.id)) continue;
      vistas.add(r.id);
      const { meta } = leerMeta(r.etiquetas);
      const cuenta = r.owner_id ? porOwner.get(r.owner_id) : undefined;
      const fuente = meta["fuente"] ?? "";
      const via: Via = cuenta ? "cuenta" : FORM.includes(fuente) ? "formulario" : ENVIO.includes(fuente) ? "envio" : "mano";
      lista.push({ id: r.id, titulo: r.titulo, provincia: r.provincia, estado: r.estado, creado: r.created_at, destacada: !!r.destacada, aplicar: meta["aplicar"] ?? "", empresa: cuenta ? cuenta.nombre : empresaDe(meta["empresa"]), via });
    }

    setVacs(lista);
    setCuentas(listaCuentas);
    setBorr(((b ?? []) as { empresa: string | null; estado: string; created_at: string; contacto_nombre: string | null; contacto_email: string | null; contacto_telefono: string | null; texto: string | null; datos: { revision?: { estado?: string } } | null }[]).map((x) => ({
      empresa: (x.empresa ?? "").trim(), estado: x.estado, creado: x.created_at,
      contacto: [x.contacto_nombre, x.contacto_email, x.contacto_telefono].filter(Boolean).join(" · "),
      flyer: /Enviada con flyer:\s*s[ií]/i.test(x.texto ?? ""),
      duda: x.estado === "pendiente" && x.datos?.revision?.estado === "duda",
    })));
    setSeg(s2);
    setCargando(false);
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  const guardarSeg = async (nuevo: Record<string, Seg>) => {
    setSeg(nuevo);
    const { error } = await supabase.from("contenido_sitio").upsert({ clave: CLAVE, valor: JSON.stringify(nuevo), updated_at: new Date().toISOString() });
    olvidarContenidoSitio();
    if (error) toast.error("No se pudo guardar. Intenta otra vez.");
  };
  const marcar = (nombre: string, campoSeg: "gracias" | "instagram") => {
    const actual = seg[nombre] ?? {};
    void guardarSeg({ ...seg, [nombre]: { ...actual, [campoSeg]: actual[campoSeg] ? undefined : new Date().toISOString() } });
  };

  const empresas = useMemo<Empresa[]>(() => {
    const m = new Map<string, Empresa>();
    const tomar = (nombreCrudo: string, idUnico?: string): Empresa => {
      const sinNombre = empresaDe(nombreCrudo) === "Empresa no indicada";
      const k = sinNombre ? `sin-nombre|${idUnico ?? nombreCrudo}` : slugDe(nombreCrudo);
      let x = m.get(k);
      if (!x) {
        x = { clave: sinNombre ? k : nombreCrudo.trim(), nombre: sinNombre ? "Empresa sin nombre (confidencial)" : nombreCrudo.trim(), vias: new Set(), cuenta: null, vacantes: [], activas: 0, primera: "", ultima: "", contacto: "", esperando: 0, dudas: 0, consultora: CONSULTORA.test(nombreCrudo), sinNombre };
        m.set(k, x);
      }
      return x;
    };
    const fechas = (x: Empresa, f: string) => { if (!x.primera || f < x.primera) x.primera = f; if (!x.ultima || f > x.ultima) x.ultima = f; };

    for (const c of cuentas) {
      const x = tomar(c.nombre);
      x.cuenta = c;
      x.nombre = c.nombre;
      x.clave = c.nombre;
      x.vias.add("cuenta");
      x.contacto = c.contacto || x.contacto;
    }
    for (const v of vacs) {
      const x = tomar(v.empresa, esTelefono(v.aplicar) || esCorreo(v.aplicar) || v.id);
      x.vacantes.push(v);
      x.vias.add(v.via);
      if (v.estado === "publicada") x.activas += 1;
      if (!x.contacto) x.contacto = v.aplicar;
      fechas(x, v.creado);
    }
    for (const b of borr) {
      if (!b.empresa) continue;
      const x = tomar(b.empresa, b.contacto);
      if (b.estado === "descartado" && !x.vacantes.length && !x.cuenta) continue; // descartadas sin nada más: no se muestran
      x.vias.add(b.flyer ? "flyer" : "formulario");
      if (b.estado === "pendiente") { x.esperando += 1; if (b.duda) x.dudas += 1; }
      if (b.contacto && !x.cuenta) x.contacto = x.contacto || b.contacto;
      fechas(x, b.creado);
    }
    for (const [n, s] of Object.entries(seg)) if (s.mano) { const x = tomar(n); if (!x.vias.size) x.vias.add("mano"); }
    // Si nos envió el flyer, ya no hace falta repetir «Formulario sin cuenta».
    for (const x of m.values()) if (x.vias.has("flyer")) x.vias.delete("formulario");

    const peso = (x: Empresa) => Math.min(...[...x.vias].map((v) => ORDEN_VIA.indexOf(v)));
    return [...m.values()].sort((a, b) => (b.esperando > 0 ? 1 : 0) - (a.esperando > 0 ? 1 : 0) || peso(a) - peso(b) || (b.ultima || "").localeCompare(a.ultima || ""));
  }, [vacs, cuentas, borr, seg]);

  const pendiente = (a: Empresa) => !a.sinNombre && a.vacantes.length > 0 && (!seg[a.clave]?.gracias || !seg[a.clave]?.instagram);
  const sinCuenta = (a: Empresa) => !a.cuenta && (a.vias.has("formulario") || a.vias.has("flyer") || a.vias.has("envio"));
  const cumple = (a: Empresa) => {
    if (filtro === "cuenta") return !!a.cuenta;
    if (filtro === "sincuenta") return sinCuenta(a);
    if (filtro === "flyer") return a.vias.has("flyer");
    if (filtro === "esperando") return a.esperando > 0;
    if (filtro === "pendientes") return pendiente(a);
    return true;
  };
  const q = slugDe(buscar);
  const visibles = empresas.filter((a) => cumple(a) && (!q || slugDe(`${a.nombre} ${a.contacto}`).includes(q)));
  const nuevasSemana = empresas.filter((a) => a.primera && Date.now() - new Date(a.primera).getTime() < 7 * 864e5).length;

  const destacar = async (a: Empresa, si: boolean) => {
    const ids = a.vacantes.filter((v) => v.estado === "publicada").map((v) => v.id);
    if (!ids.length) return void toast.error("No tiene vacantes publicadas ahora mismo.");
    const { error } = await supabase.from("vacantes").update({ destacada: si, destacada_hasta: null }).in("id", ids);
    if (error) return void toast.error("No se pudo cambiar");
    toast.success(si ? `${a.nombre}: sus ${ids.length} vacante(s) salen destacadas 15 días (se quitan solas)` : "Destacado quitado");
    await cargar();
  };

  const agregar = () => {
    const n = nueva.trim();
    if (n.length < 2) return;
    setNueva("");
    void guardarSeg({ ...seg, [n]: { ...(seg[n] ?? {}), mano: true } }).then(() => void cargar());
    toast.success(`${n} agregada. Si tiene vacantes con ese nombre exacto, aparecen solas.`);
  };
  const quitarMano = (n: string) => {
    const { [n]: _fuera, ...resto } = seg;
    void guardarSeg(resto).then(() => void cargar());
  };

  const textoGracias = (a: Empresa) => `Hola, equipo de ${a.nombre}. Le escribimos de Enlace Laboral RD para darles las gracias por publicar con nosotros. Su vacante ya está a la vista de miles de personas en República Dominicana y la vamos a compartir en nuestro canal de WhatsApp y en Instagram @enlacelaboralrd. Cuando tengan otra posición abierta, aquí estamos. Equipo de Empleo · enlacelaboralrd.com`;

  if (cargando) return <div className="flex justify-center py-10"><Loader2 className="size-5 animate-spin text-primary" /></div>;

  const n = {
    cuenta: empresas.filter((a) => a.cuenta).length,
    sincuenta: empresas.filter(sinCuenta).length,
    flyer: empresas.filter((a) => a.vias.has("flyer")).length,
    esperando: empresas.filter((a) => a.esperando > 0).length,
    pendientes: empresas.filter(pendiente).length,
  };

  return (
    <div className="space-y-4">
      <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted-foreground">
        Todas las empresas que <b>publican con Enlace</b>, cada una con la vía por la que llegó: <b>con cuenta</b>, por el <b>formulario sin cuenta</b>, <b>enviando el flyer</b> o por correo/WhatsApp. Se llena sola. Aquí no salen las vacantes que Enlace toma de redes o portales. Con el botón <b>Flyer</b> de cada vacante haces la pieza para el canal de WhatsApp.
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Kpi titulo="Con cuenta" valor={n.cuenta} tono="bien" onClick={() => setFiltro("cuenta")} />
        <Kpi titulo="Sin cuenta" valor={n.sincuenta} nota="Formulario, flyer o correo" onClick={() => setFiltro("sincuenta")} />
        <Kpi titulo="Enviaron el flyer" valor={n.flyer} onClick={() => setFiltro("flyer")} />
        <Kpi titulo="Esperando aprobación" valor={n.esperando} tono={n.esperando ? "ojo" : "bien"} onClick={() => setFiltro("esperando")} />
        <Kpi titulo="Por agradecer o publicar" valor={n.pendientes} tono={n.pendientes ? "ojo" : "bien"} nota={nuevasSemana ? `${nuevasSemana} nueva(s) esta semana` : undefined} onClick={() => setFiltro("pendientes")} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar empresas">
          {([["todas", `Todas (${empresas.length})`], ["cuenta", "🟢 Con cuenta"], ["sincuenta", "🔵 Sin cuenta"], ["flyer", "🟣 Enviaron el flyer"], ["esperando", "⏳ Esperando aprobación"], ["pendientes", "Por agradecer"]] as const).map(([id, t]) => (
            <Button key={id} size="sm" variant={filtro === id ? "secondary" : "ghost"} onClick={() => setFiltro(id)} className={filtro === id ? "font-bold" : ""}>{t}</Button>
          ))}
        </div>
        <label className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">Buscar empresa</span>
          <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar empresa o correo" className={`${campo} mt-0 pl-9`} />
        </label>
      </div>

      {visibles.length === 0 && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No hay empresas en este filtro.</p>}

      {visibles.map((a) => {
        const s = seg[a.clave] ?? {};
        const correo = esCorreo(a.contacto);
        const tel = esTelefono(a.contacto);
        const publicadas = a.vacantes.filter((v) => v.estado === "publicada");
        const todasDest = publicadas.length > 0 && publicadas.every((v) => v.destacada);
        const nueva7 = a.primera && Date.now() - new Date(a.primera).getTime() < 7 * 864e5;
        const vias = ORDEN_VIA.filter((v) => a.vias.has(v));
        const conVacantes = [...a.vacantes].sort((x, y) => (x.estado === "publicada" ? 0 : 1) - (y.estado === "publicada" ? 0 : 1) || y.creado.localeCompare(x.creado));
        return (
          <section key={a.clave} className={`rounded-2xl border bg-surface p-5 ${a.cuenta ? "border-2 border-success/40" : a.vias.has("flyer") || a.vias.has("formulario") ? "border-2 border-primary/30" : "border-border"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-lg font-extrabold">{a.nombre}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {vias.map((v) => { const x = VIAS[v]; return <span key={v} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-bold ${x.cls}`}><x.icono className="size-3.5" aria-hidden="true" />{x.t}</span>; })}
                  {a.cuenta && (a.cuenta.verificada
                    ? <span className="inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-0.5 text-[12px] font-bold text-white"><BadgeCheck className="size-3.5" aria-hidden="true" />Verificada</span>
                    : <span className="rounded-full bg-[#fdf3d7] px-2.5 py-0.5 text-[12px] font-bold text-[#8a5a00]">Sin verificar</span>)}
                  {a.esperando > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-[#fdf3d7] px-2.5 py-0.5 text-[12px] font-bold text-[#8a5a00]"><Inbox className="size-3.5" aria-hidden="true" />{a.esperando} esperando{a.dudas ? ` · ${a.dudas} con duda` : ""}</span>}
                  {nueva7 && <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-0.5 text-[12px] font-bold text-destructive"><Sparkles className="size-3.5" aria-hidden="true" />Nueva</span>}
                  {a.consultora && <span className="rounded-full bg-muted px-2.5 py-0.5 text-[12px] font-bold text-muted-foreground">Consultora</span>}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {a.vacantes.length ? `${a.vacantes.length} vacante(s) · ${a.activas} activa(s) · primera ${fecha(a.primera)} · última ${haceDesde(a.ultima)}` : a.cuenta ? `Cuenta creada ${fecha(a.cuenta.creada)} · aún no publica vacantes` : a.esperando ? "Sus vacantes esperan tu aprobación." : "Todavía no encontramos vacantes con este nombre exacto."}
                </p>
                {a.contacto && <p className="mt-0.5 text-sm text-muted-foreground">Contacto: {a.contacto}</p>}
                {a.sinNombre && <p className="mt-2 text-xs font-semibold text-[#9a6b00]">Pregúntale el nombre de la empresa: sin nombre no se puede destacar.</p>}
              </div>
              {a.vias.has("mano") && seg[a.clave]?.mano && <Button size="sm" variant="ghost" onClick={() => quitarMano(a.clave)} aria-label={`Quitar ${a.nombre}`}><X /></Button>}
            </div>

            {conVacantes.length > 0 && (
              <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
                {conVacantes.slice(0, 8).map((v) => (
                  <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
                    <span className="min-w-0">
                      <a href={`/vacantes/${v.id}`} target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-primary hover:underline">{v.titulo}</a>
                      <span className="text-muted-foreground"> · {v.provincia} · {haceDesde(v.creado)}</span>
                      {v.estado !== "publicada" && <span className="ml-1.5 rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">{v.estado === "revision" ? "En revisión" : "Cerrada"}</span>}
                    </span>
                    {v.estado === "publicada" && (
                      <button type="button" onClick={() => setFlyer(v.id)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#128c43] px-3 text-sm font-bold text-white hover:opacity-90"><ImageIcon className="size-4" aria-hidden="true" /> Flyer</button>
                    )}
                  </li>
                ))}
                {conVacantes.length > 8 && <li className="px-3 py-2 text-xs text-muted-foreground">y {conVacantes.length - 8} más</li>}
              </ul>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {a.vacantes.length > 0 && <Button size="sm" variant={s.gracias ? "secondary" : "default"} onClick={() => marcar(a.clave, "gracias")}><Heart /> {s.gracias ? `Gracias dadas · ${fecha(s.gracias)}` : "Ya le di las gracias"}</Button>}
              {a.vacantes.length > 0 && <Button size="sm" variant={s.instagram ? "secondary" : "default"} onClick={() => marcar(a.clave, "instagram")} disabled={a.sinNombre}><Camera /> {s.instagram ? `Salió en redes · ${fecha(s.instagram)}` : "Ya salió en redes"}</Button>}
              {a.activas > 0 && <Button size="sm" variant="outline" onClick={() => void destacar(a, !todasDest)} disabled={a.sinNombre}><Star /> {todasDest ? "Destacada · quitar" : "Destacar sus vacantes"}</Button>}
              {correo && <Button size="sm" variant="outline" asChild><a href={`mailto:${correo}?subject=${encodeURIComponent("Gracias por publicar en Enlace Laboral RD")}&body=${encodeURIComponent(textoGracias(a))}`}><Mail /> Escribirle</a></Button>}
              {tel && <Button size="sm" variant="outline" asChild><a href={`https://wa.me/${tel}?text=${encodeURIComponent(textoGracias(a))}`} target="_blank" rel="noopener noreferrer"><MessageCircle /> WhatsApp</a></Button>}
              {!a.sinNombre && a.vacantes.length > 0 && <Button size="sm" variant="ghost" asChild><a href={`/empresa/${slugDe(a.nombre)}`} target="_blank" rel="noopener noreferrer"><ExternalLink /> Ver su perfil</a></Button>}
            </div>
          </section>
        );
      })}

      <div className="rounded-2xl border border-dashed border-border p-4">
        <p className="text-sm font-bold">Agregar una empresa a mano</p>
        <p className="mt-1 text-xs text-muted-foreground">Para una empresa que te apoya pero cuyas vacantes entraron por otra vía. Escribe el nombre tal como sale en sus vacantes y se juntan solas.</p>
        <div className="mt-2 flex gap-2">
          <input value={nueva} onChange={(e) => setNueva(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") agregar(); }} maxLength={120} placeholder="Nombre de la empresa" className={`${campo} mt-0`} />
          <Button onClick={agregar} disabled={nueva.trim().length < 2}><Plus /> Agregar</Button>
        </div>
      </div>

      {flyer && <FlyerVacante vacanteId={flyer} onCerrar={() => setFlyer(null)} />}
    </div>
  );
}
