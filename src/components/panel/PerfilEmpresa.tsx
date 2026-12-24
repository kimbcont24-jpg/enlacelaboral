import { useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, Camera, Check, Code2, Copy, Download, ExternalLink, ImagePlus, Loader2, Plus, QrCode, Smartphone, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnPrimario, btnTexto, campoLista, campoPanel, Dialogo, hoja, rotulo } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { VistaPagina } from "@/components/panel/VistaPagina";
import { descargarInsignia, htmlSello, SelloEmpresa } from "@/components/empresa/Sello";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { supabase } from "@/integrations/supabase/client";
import { almacen } from "@/integrations/supabase/extras";
import { provincias } from "@/lib/data";
import { slug as slugDe } from "@/lib/empleos";
import { senalesEmpresa, useEmpresaPublica } from "@/lib/empresa-publica";
import { BENEFICIOS_SUGERIDOS, faltaParaSello, marcaDe, pasosPerfil, puntajeClaridad, selloDe, useAudiencia, type Marca } from "@/lib/motivar-empresas";
import { estadoVacante } from "@/lib/panel";
import { SITIO, useVacantes } from "@/lib/vacantes";

const SECTORES = ["Comercio", "Manufactura", "Turismo y hotelería", "Servicios", "Tecnología", "Salud", "Educación", "Construcción", "Logística y transporte", "Finanzas", "Zona franca", "Agropecuario", "Otro"];
const area = `${campoPanel} !h-auto min-h-28 py-3 leading-relaxed [field-sizing:content]`;

/** Achica la foto en el navegador para que suba rápido con datos del celular. */
async function achicar(file: File, max: number, tipo = "image/jpeg"): Promise<Blob> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return await new Promise<Blob>((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error("foto"))), tipo, 0.85));
}

/**
 * La página pública de la empresa. A la izquierda se escribe y a la derecha se ve en un celular, tal como la abre un candidato:
 * lo que falta sale como un hueco que se toca para llenarlo. Un solo formulario y un solo botón de guardar.
 */
export function PerfilEmpresa() {
  const p = usePanel();
  const e = p.empresa;
  const deEmpresa = () => ({ nombre: e.nombre, sector: e.sector ?? "", provincia: e.provincia ?? "", contacto_nombre: e.contacto_nombre ?? "", contacto_email: e.contacto_email ?? "", contacto_telefono: e.contacto_telefono ?? "", sitio_web: e.sitio_web ?? "", descripcion: e.descripcion ?? "" });
  const [f, setF] = useState(deEmpresa);
  const [m, setM] = useState<Marca>(() => marcaDe(e.marca));
  const [guardando, setGuardando] = useState(false);
  const [subiendo, setSubiendo] = useState<"logo" | "foto" | "portada" | null>(null);
  const [otro, setOtro] = useState("");
  const [valor, setValor] = useState("");
  /** Parte de la página que se está escribiendo: el celular de al lado baja hasta ella. */
  const [parte, setParte] = useState("");
  const [previa, setPrevia] = useState(false);
  const entradas = { logo: useRef<HTMLInputElement>(null), portada: useRef<HTMLInputElement>(null), foto: useRef<HTMLInputElement>(null) };
  const pon = (k: keyof typeof f) => (x: { target: { value: string } }) => setF((y) => ({ ...y, [k]: x.target.value }));
  const cambiado = JSON.stringify(f) !== JSON.stringify(deEmpresa()) || JSON.stringify(m) !== JSON.stringify(marcaDe(e.marca));
  useEffect(() => {
    if (!cambiado) return;
    const aviso = (x: BeforeUnloadEvent) => x.preventDefault();
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [cambiado]);

  const pasos = pasosPerfil({ descripcion: f.descripcion, sector: f.sector || null, provincia: f.provincia || null, sitio_web: f.sitio_web || null, contacto_telefono: f.contacto_telefono || null }, m, 1).filter((x) => x.id !== "clara");
  const hechos = pasos.filter((x) => x.ok).length;

  const subir = async (file: File, que: "logo" | "foto" | "portada") => {
    if (p.demo) return void toast("Con tu cuenta, aquí subes tu logo y las fotos de tu equipo.");
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return void toast.error("Sube una foto JPG, PNG o WEBP.");
    if (que === "foto" && (m.fotos?.length ?? 0) >= 6) return void toast.error("Máximo 6 fotos. Quita una para subir otra.");
    setSubiendo(que);
    try {
      const blob = que === "logo" ? await achicar(file, 320, "image/webp") : await achicar(file, que === "portada" ? 2000 : 1600);
      const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
      const ruta = `${e.id}/${que}-${Date.now()}.${ext}`;
      const { error } = await (await almacen()).from("empresas").upload(ruta, blob, { contentType: blob.type, cacheControl: "31536000" });
      if (error) throw error;
      const url = (await almacen()).from("empresas").getPublicUrl(ruta).data.publicUrl;
      setM((x) => (que === "foto" ? { ...x, fotos: [...(x.fotos ?? []), url] } : { ...x, [que]: url }));
    } catch { toast.error("No se pudo subir la foto. Prueba con otra o revisa tu internet."); } finally { setSubiendo(null); }
  };

  const guardar = async (ev?: React.FormEvent) => {
    ev?.preventDefault();
    if (f.nombre.trim().length < 2) return void toast.error("Escribe el nombre de la empresa.");
    setGuardando(true);
    const limpia = marcaDe(m);
    const datos = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || null])) as Record<string, string | null>;
    if (e.verificada) delete datos["nombre"]; else datos["nombre"] = f.nombre.trim();
    const { error } = await supabase.from("empresas").update({ ...datos, marca: limpia } as never).eq("id", e.id);
    setGuardando(false);
    if (error) return void toast.error("No se pudo guardar. Revisa tu internet e intenta otra vez.");
    p.setEmpresa({ ...e, ...(datos as object), marca: limpia } as typeof e);
    setM(limpia);
    toast.success("Guardado. Tu página ya muestra los cambios.");
  };

  /** Desde la lista de lo que falta, directo al sitio donde se completa. */
  const irA = (id: string) => {
    if (id === "logo") return entradas.logo.current?.click();
    if (id === "fotos") return entradas.foto.current?.click();
    const x = document.getElementById(`e-${id}`);
    x?.scrollIntoView({ block: "center", behavior: "smooth" });
    x?.querySelector<HTMLElement>("input,select,textarea,button")?.focus({ preventScroll: true });
  };
  const abiertas = p.vacantes.filter((v) => estadoVacante(v).id === "activa" && !v.confidencial);
  const vista = (clase: string) => <VistaPagina d={f} m={m} verificada={e.verificada} abiertas={abiertas} parte={parte} onTocar={(id) => { setPrevia(false); window.setTimeout(() => irA(id), 30); }} className={clase} />;
  const mirar = (id: string) => ({ onFocusCapture: () => setParte(id) });
  const faltan = pasos.filter((x) => !x.ok);
  const beneficio = (b: string) => setM((x) => { const bs = x.beneficios ?? []; return { ...x, beneficios: bs.includes(b) ? bs.filter((y) => y !== b) : bs.length >= 12 ? bs : [...bs, b] }; });
  const url = `${SITIO}/empresa/${e.perfil_slug ?? e.id}`;
  const girando = <Loader2 className="size-5 animate-spin" aria-hidden="true" />;

  return (
    <>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_19.5rem] xl:gap-12">
        <form onSubmit={(x) => void guardar(x)} className="min-w-0 space-y-5">
          <section aria-label="Qué le falta a tu página" className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="w-full sm:w-44"><p className="font-extrabold">{faltan.length ? `Tu página: ${hechos} de ${pasos.length}` : "Tu página está completa"}</p><div className="mt-1.5 flex gap-1" role="img" aria-label={`${hechos} de ${pasos.length} partes listas`}>{pasos.map((x, i) => <span key={x.id} className={`h-2 flex-1 rounded-full ${i < hechos ? "bg-success" : "bg-[#14213a]/12"}`} />)}</div></div>
            {faltan.length > 0 && <div className="flex min-w-0 basis-full flex-wrap gap-2 sm:flex-1 sm:basis-0"><span className="sr-only">Te falta:</span>{faltan.map((x) => <button key={x.id} type="button" onClick={() => irA(x.id)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-dashed border-[#8f7fe0] bg-[#f6f3ff] px-3.5 text-[15px] font-semibold text-[#4b3aa8] hover:bg-[#ece7fd]"><Plus className="size-4" aria-hidden="true" /> {x.t}</button>)}</div>}
          </section>

          <section className={hoja} aria-label="Quiénes son">
            <div className="relative">
              <div className={`${m.portada ? "aspect-[3.6/1]" : "h-24"} w-full overflow-hidden rounded-t-2xl bg-[#0a2f5c]`}>{m.portada && <img src={m.portada} alt="Tu portada" className="size-full object-cover" />}</div>
              <div className="absolute right-3 top-3 flex gap-2">
                {m.portada && <button type="button" onClick={() => setM((x) => ({ ...x, portada: undefined }))} aria-label="Quitar la portada" className="grid size-11 place-items-center rounded-xl bg-black/55 text-white hover:bg-black/70"><Trash2 className="size-5" /></button>}
                <button type="button" disabled={!!subiendo} onClick={() => entradas.portada.current?.click()} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-[15px] font-bold text-white ${m.portada ? "bg-black/55 hover:bg-black/70" : "bg-white/15 hover:bg-white/25"}`}>{subiendo === "portada" ? girando : <ImagePlus className="size-5" aria-hidden="true" />} {m.portada ? "Cambiar portada" : "Poner una foto de portada"}</button>
              </div>
            </div>
            <div className="flex flex-wrap items-end gap-x-4 gap-y-3 px-5 sm:px-7">
              <div className="relative -mt-10 shrink-0 rounded-3xl bg-surface p-1.5">{m.logo ? <img src={m.logo} alt="Tu logo" className="size-20 rounded-2xl border border-border bg-white object-contain p-1" /> : <EmpresaAvatar nombre={f.nombre || e.nombre} className="size-20 text-3xl" />}</div>
              <div className="flex flex-wrap items-center gap-2 pb-1.5">
                <button type="button" disabled={!!subiendo} onClick={() => entradas.logo.current?.click()} className={btnLinea}>{subiendo === "logo" ? girando : <Camera className="size-5" aria-hidden="true" />} {m.logo ? "Cambiar logo" : "Subir logo"}</button>
                {m.logo && <button type="button" onClick={() => setM((x) => ({ ...x, logo: undefined }))} className="min-h-11 px-2 text-[15px] font-semibold text-muted-foreground hover:text-destructive">Quitar</button>}
              </div>
            </div>
            {(["logo", "portada", "foto"] as const).map((k) => <input key={k} ref={entradas[k]} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(x) => { const a = x.target.files?.[0]; x.target.value = ""; if (a) void subir(a, k); }} />)}
            <div className="space-y-4 px-5 pb-7 pt-5 sm:px-7">
              <label className="block"><span className={rotulo}>Nombre comercial {e.verificada && <BadgeCheck className="mb-0.5 inline size-5 text-success" aria-label="Verificada" />}</span><input value={f.nombre} onChange={pon("nombre")} maxLength={120} disabled={e.verificada} className={`${campoPanel} disabled:bg-muted disabled:text-muted-foreground`} />{e.verificada && <span className="mt-1 block text-sm text-muted-foreground">Está verificado con tu RNC. Para cambiarlo, escríbenos a info@enlacelaboralrd.com.</span>}</label>
              <div id="e-datos" {...mirar("datos")} className="grid gap-4 sm:grid-cols-2">
                <label className="block"><span className={rotulo}>Sector</span><select value={f.sector} onChange={pon("sector")} className={campoLista}><option value="">Elige uno</option>{[...new Set([...(f.sector && !SECTORES.includes(f.sector) ? [f.sector] : []), ...SECTORES])].map((s) => <option key={s}>{s}</option>)}</select></label>
                <label className="block"><span className={rotulo}>Provincia</span><select value={f.provincia} onChange={pon("provincia")} className={campoLista}><option value="">Elige una</option>{provincias.filter((x) => x !== "Toda República Dominicana").map((s) => <option key={s}>{s}</option>)}</select></label>
              </div>
              <label id="e-desc" {...mirar("desc")} className="block"><span className={rotulo}>A qué se dedican</span><textarea value={f.descripcion} onChange={pon("descripcion")} rows={3} maxLength={1500} placeholder="Qué hacen, cuántas personas son y por qué es bueno trabajar ahí." className={area} /></label>
              <label id="e-web" className="block"><span className={rotulo}>Página web o Instagram</span><input value={f.sitio_web} onChange={pon("sitio_web")} maxLength={200} placeholder="https://" className={campoPanel} /></label>
            </div>
          </section>

          <section className={`${hoja} space-y-6 p-5 sm:p-7`} aria-labelledby="t-porque">
            <div><h2 id="t-porque" className="text-xl font-extrabold">Por qué trabajar con ustedes</h2><p className="mt-1 text-[15px] text-muted-foreground">Es lo que una persona quiere saber antes de aplicar.</p></div>
            <div id="e-beneficios" {...mirar("beneficios")}>
              <p className={rotulo}>Beneficios además de los de ley</p>
              <div className="flex flex-wrap gap-2">{[...new Set([...BENEFICIOS_SUGERIDOS, ...(m.beneficios ?? [])])].map((b) => { const si = (m.beneficios ?? []).includes(b); return <button key={b} type="button" aria-pressed={si} onClick={() => { setParte("beneficios"); beneficio(b); }} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-[15px] font-semibold ${si ? "border-success bg-success text-white" : "border-[#14213a]/20 hover:border-success"}`}>{si && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}{b}</button>; })}</div>
              <Agregar valor={otro} onValor={setOtro} placeholder="Otro beneficio" onAgregar={(t) => { if (!(m.beneficios ?? []).includes(t)) beneficio(t); }} max={60} />
            </div>
            <label id="e-cultura" {...mirar("cultura")} className="block"><span className={rotulo}>Cómo es trabajar aquí</span><textarea value={m.cultura ?? ""} onChange={(x) => setM((y) => ({ ...y, cultura: x.target.value }))} rows={3} maxLength={900} placeholder="El ambiente, cómo se trata a la gente y cómo se crece. Ej.: «Somos un equipo de 25. Los supervisores empezaron como cajeros»." className={area} /></label>
            <label id="e-dia" {...mirar("dia")} className="block"><span className={rotulo}>Un día normal</span><textarea value={m.dia ?? ""} onChange={(x) => setM((y) => ({ ...y, dia: x.target.value }))} rows={3} maxLength={900} placeholder="Ej.: «Entras a las 8, revisamos el plan del día en 10 minutos y almorzamos en el comedor a la 1»." className={area} /></label>
            <div {...mirar("valores")}>
              <p className={rotulo}>Sus valores <span className="font-normal text-muted-foreground">(hasta 5)</span></p>
              {(m.valores ?? []).length > 0 && <div className="flex flex-wrap gap-2">{m.valores!.map((v) => <span key={v} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-secondary pl-3.5 pr-1 text-[15px] font-semibold">{v}<button type="button" onClick={() => setM((x) => ({ ...x, valores: (x.valores ?? []).filter((y) => y !== v) }))} aria-label={`Quitar ${v}`} className="grid size-8 place-items-center rounded-full hover:bg-[#14213a]/10"><X className="size-4" /></button></span>)}</div>}
              {(m.valores?.length ?? 0) < 5 && <Agregar valor={valor} onValor={setValor} placeholder="Ej.: Trato familiar" onAgregar={(t) => setM((y) => ((y.valores ?? []).includes(t) ? y : { ...y, valores: [...(y.valores ?? []), t] }))} max={40} />}
            </div>
            <div {...mirar("fotos")}>
              <p className={rotulo}>Fotos del equipo o del lugar <span className="font-normal text-muted-foreground">(hasta 6)</span></p>
              <p className="text-[15px] text-muted-foreground">Fotos reales, con permiso de quienes salen.</p>
              <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {(m.fotos ?? []).map((x) => <div key={x} className="relative overflow-hidden rounded-xl bg-muted"><img src={x} alt="" className="aspect-square size-full object-cover" /><button type="button" onClick={() => setM((y) => ({ ...y, fotos: (y.fotos ?? []).filter((z) => z !== x) }))} aria-label="Quitar foto" className="absolute right-1 top-1 grid size-9 place-items-center rounded-full bg-black/60 text-white"><X className="size-4" /></button></div>)}
                {(m.fotos?.length ?? 0) < 6 && <button type="button" disabled={!!subiendo} onClick={() => entradas.foto.current?.click()} className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-[#14213a]/20 text-[15px] font-semibold text-muted-foreground hover:border-[#1d6ff2] hover:text-[#1557c4]"><span className="flex flex-col items-center gap-1">{subiendo === "foto" ? girando : <ImagePlus className="size-6" aria-hidden="true" />} Agregar</span></button>}
              </div>
            </div>
          </section>

          <section className={`${hoja} space-y-4 p-5 sm:p-7`} aria-labelledby="t-contacto">
            <div><h2 id="t-contacto" className="text-xl font-extrabold">Contacto con Enlace</h2><p className="mt-1 text-[15px] text-muted-foreground">No se publica. Lo usamos para verificar tu empresa y avisarte.</p></div>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block"><span className={rotulo}>Persona de contacto</span><input value={f.contacto_nombre} onChange={pon("contacto_nombre")} maxLength={120} className={campoPanel} /></label>
              <label className="block"><span className={rotulo}>Teléfono o WhatsApp</span><input value={f.contacto_telefono} onChange={pon("contacto_telefono")} inputMode="tel" maxLength={30} className={campoPanel} /></label>
              <label className="block"><span className={rotulo}>Correo</span><input type="email" value={f.contacto_email} onChange={pon("contacto_email")} maxLength={160} className={campoPanel} /></label>
            </div>
          </section>

          <div className={`sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-3 shadow-[0_18px_40px_-18px_rgb(7_26_51/0.5)] lg:bottom-4 ${cambiado ? "" : "lg:hidden"}`}>
            <p className="text-[15px] text-muted-foreground max-lg:hidden">Tienes cambios sin guardar.</p>
            <button type="button" onClick={() => setPrevia(true)} className={`${btnTexto} lg:hidden`}><Smartphone className="size-5" aria-hidden="true" /> Ver cómo queda</button>
            <button type="submit" disabled={guardando || !cambiado} className={`${btnPrimario} shrink-0 whitespace-nowrap`}>{guardando ? "Guardando…" : cambiado ? "Guardar cambios" : "Guardado"}</button>
          </div>
        </form>

        {/* Computadora: el celular al lado, a la vista mientras se escribe. */}
        <aside aria-label="Así ven tu página los candidatos" className="sticky top-20 max-lg:hidden">
          <div className="mb-2 flex items-center justify-between gap-3"><p className="text-[15px] font-extrabold">Así la ven</p><a href={p.demo ? "/empresas-claras" : `/empresa/${e.perfil_slug ?? e.id}`} target="_blank" rel="noopener noreferrer" className={`${btnTexto} !min-h-9`}>Abrir mi página <ExternalLink className="size-4" aria-hidden="true" /></a></div>
          {vista("h-[min(42rem,calc(100dvh-9.5rem))]")}
        </aside>
      </div>

      <section aria-label="Úsala donde quieras" className="mt-10">
        <h2 className="text-xl font-extrabold">Que la encuentren</h2>
        <div className="mt-3 grid items-start gap-5 lg:grid-cols-2"><Enlace url={url} nombre={e.nombre} /><LoQueVen url={url} /></div>
      </section>
      {previa && <Dialogo titulo="Así ven tu página" onCerrar={() => setPrevia(false)} ancho="max-w-md">{vista("h-[66dvh]")}</Dialogo>}
    </>
  );
}

function Agregar({ valor, onValor, onAgregar, placeholder, max }: { valor: string; onValor: (v: string) => void; onAgregar: (t: string) => void; placeholder: string; max: number }) {
  const listo = () => { const t = valor.trim().slice(0, max); if (t.length < 3) return; onAgregar(t); onValor(""); };
  return (
    <div className="mt-2.5 flex max-w-sm gap-2">
      <input value={valor} onChange={(x) => onValor(x.target.value)} onKeyDown={(x) => { if (x.key === "Enter") { x.preventDefault(); listo(); } }} maxLength={max} placeholder={placeholder} aria-label={placeholder} className={`${campoPanel} !h-11`} />
      <button type="button" onClick={listo} className={`${btnLinea} shrink-0`}><Plus className="size-5" aria-hidden="true" /> Agregar</button>
    </div>
  );
}

const copiar = async (t: string, que: string) => { try { await navigator.clipboard.writeText(t); toast.success(`${que} copiado`); } catch { toast.error("No se pudo copiar"); } };

/** Un solo enlace que siempre lleva a sus vacantes abiertas: para la web, el Instagram o el letrero. */
function Enlace({ url, nombre }: { url: string; nombre: string }) {
  const boton = `<a href="${url}" target="_blank" rel="noopener" style="display:inline-block;background:#1d6ff2;color:#fff;font:700 15px system-ui,sans-serif;padding:12px 22px;border-radius:12px;text-decoration:none">Trabaja con nosotros</a>`;
  const qr = async () => {
    const QR = (await import("qrcode")).default;
    const a = document.createElement("a");
    a.href = await QR.toDataURL(url, { margin: 2, width: 1024, color: { dark: "#0a2f5c", light: "#ffffff" } });
    a.download = `qr-empleos-${nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
    a.click();
  };
  return (
    <section aria-label="Trabaja con nosotros" className={`${hoja} p-5`}>
      <h2 className="font-extrabold">Tu enlace «Trabaja con nosotros»</h2>
      <p className="mt-1.5 text-[15px] text-muted-foreground">Ponlo en tu web, tu Instagram o tu letrero. Siempre muestra tus vacantes abiertas.</p>
      <button type="button" onClick={() => void copiar(url, "Enlace")} className={`${btnLinea} mt-3 w-full`}><Copy className="size-5" aria-hidden="true" /> Copiar enlace</button>
      <div className="mt-1 flex flex-wrap gap-x-5">
        <button type="button" onClick={() => void qr()} className={btnTexto}><QrCode className="size-4" aria-hidden="true" /> Código QR</button>
        <button type="button" onClick={() => void copiar(boton, "Botón")} className={btnTexto}><Code2 className="size-4" aria-hidden="true" /> Botón para tu web</button>
      </div>
    </section>
  );
}

/** Lo que dicen los datos de la empresa ante los candidatos: seguidores, qué tan rápido responde y el sello de claridad. */
function LoQueVen({ url }: { url: string }) {
  const p = usePanel();
  const e = p.empresa;
  const slug = e.perfil_slug ?? slugDe(e.nombre);
  const { data: aud } = useAudiencia(slug);
  const { data: pub } = useEmpresaPublica({ empresa: e.id });
  const { jobs } = useVacantes();
  const suyas = useMemo(() => jobs.filter((j) => j.empresa !== "Empresa no indicada" && slugDe(j.empresa) === slug), [jobs, slug]);
  const puntaje = puntajeClaridad(suyas);
  const sello = suyas.length ? selloDe(puntaje, suyas.length) : null;
  const falta = faltaParaSello(puntaje, suyas.length);
  const senales = pub ? senalesEmpresa(pub) : [];
  const siguen = aud?.seguidores ?? 0;
  return (
    <section aria-label="Tu reputación" className={`${hoja} p-5 text-[15px]`}>
      <h2 className="font-extrabold">Lo que ven los candidatos</h2>
      <ul className="mt-2 space-y-2">
        {siguen > 0 && <li>{siguen === 1 ? "1 persona sigue" : `${siguen.toLocaleString("es-DO")} personas siguen`} a tu empresa y {siguen === 1 ? "espera" : "esperan"} tu próxima vacante.</li>}
        {senales.map((t) => <li key={t} className="flex items-start gap-2"><Check className="mt-0.5 size-5 shrink-0 text-success" strokeWidth={3} aria-hidden="true" />{t}</li>)}
        {pub && !senales.length && <li className="text-muted-foreground">{pub.responde_pct != null && pub.responde_pct > 0 ? `Hoy respondes al ${pub.responde_pct}% de quienes aplican. ` : ""}Cuando respondas a la mitad o más, tus vacantes lo dicen y aplica más gente.</li>}
      </ul>
      {sello ? (
        <div className="mt-4 border-t border-border pt-4">
          <SelloEmpresa s={sello} tam="grande" />
          <p className="mt-2 text-muted-foreground">Tus vacantes lo dicen todo. Preséntalo donde te vean.</p>
          <div className="mt-1 flex flex-wrap gap-x-5">
            <button type="button" onClick={() => void descargarInsignia(sello, e.nombre, puntaje)} className={btnTexto}><Download className="size-4" aria-hidden="true" /> Para tus redes</button>
            <button type="button" onClick={() => void copiar(htmlSello(sello, url), "Sello")} className={btnTexto}><Copy className="size-4" aria-hidden="true" /> Para tu firma de correo</button>
          </div>
        </div>
      ) : falta && suyas.length > 0 && <p className="mt-3 border-t border-border pt-3 text-muted-foreground">{falta.puntaje > 0 ? `Te faltan ${falta.puntaje} puntos de claridad` : `Te falta${falta.vacantes === 1 ? "" : "n"} ${falta.vacantes} vacante${falta.vacantes === 1 ? "" : "s"}`} para el sello {falta.t}. Lo que más suma es publicar el sueldo.</p>}
    </section>
  );
}
