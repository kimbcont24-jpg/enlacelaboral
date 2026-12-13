import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, ClipboardCopy, Download, Loader2, Share2, Wand2, X } from "lucide-react";

import { FlyerCanal, FORMATOS_CANAL, MODELOS_CANAL, type DatosCanal, type FlyerCanalRef, type FormatoCanal, type ModeloCanal } from "@/components/flyers/FlyerCanal";
import { supabase } from "@/integrations/supabase/client";
import { imagenDeUrl, JORNADAS, MODALIDADES, prepararDesdeVacante, slug, type Datos } from "@/lib/flyers";
import { cargarFuentesCanal, cssFuentesCanal } from "@/lib/fuentes-canal";
import { compromisosDe } from "@/lib/inclusion";
import { marcaDe } from "@/lib/motivar-empresas";
import { rowToVacante, SELECT, SITIO, type Vacante, type VacanteRow } from "@/lib/vacantes";

/**
 * Flyer de impacto de una vacante, desde el panel de admin.
 * Siete modelos (ver FlyerCanal), tres tamaños, QR a la vacante en Enlace y texto listo para el canal.
 * Todo se arma en el navegador: no se guarda nada.
 */

const correoDe = (t: string) => /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(t)?.[0] ?? "";
const telDe = (t: string) => /(?:\+?1[\s.-]?)?\(?8[024]9\)?[\s.-]?\d{3}[\s.-]?\d{4}/.exec(t)?.[0] ?? "";
const enlaceDe = (id: string) => `${SITIO}/vacantes/${id}?utm_source=whatsapp&utm_medium=canal`;
const miles = (n: number) => n.toLocaleString("en-US");

/** El modelo que mejor le va según el área de la vacante (se puede cambiar). */
function modeloPara(v: Vacante): ModeloCanal {
  const t = `${v.area} ${v.titulo}`.toLowerCase();
  if (/gerent|director|jefe|coordinador|analista|financ|banc|contab/.test(t)) return "noche";
  if (/manufactur|almac|log[ií]stic|construcc|operari|mec[aá]nic|t[eé]cnic|chofer|mensajer|seguridad/.test(t)) return "cinta";
  if (/restaurant|cocin|camarer|bar|tienda|cajer|ventas|vendedor|promotor/.test(t)) return "sello";
  if (/pasant|estudiant|trainee/.test(t)) return "boleto";
  return "titular";
}

function datosDe(v: Vacante): DatosCanal {
  return {
    cabecera: "Estamos contratando",
    empresa: v.empresa === "Empresa no indicada" ? "" : v.empresa,
    logo: null,
    puesto: v.titulo,
    cantidad: "",
    lugar: v.provincia,
    modalidad: v.modalidad,
    tipo: v.tipo,
    experiencia: v.experiencia,
    salario: v.salarioMin > 0 ? `RD$${miles(v.salarioMin)}${v.salarioMax && v.salarioMax > v.salarioMin ? ` – ${miles(v.salarioMax)}` : ""}` : "",
    requisitos: v.requisitos.map((r) => r.trim()).filter(Boolean).slice(0, 3),
    qr: null,
    sitio: "enlacelaboralrd.com",
  };
}

/** Texto para pegar en el canal de WhatsApp junto con la imagen. */
export function textoCanal(v: Vacante, d?: Pick<DatosCanal, "puesto" | "cantidad">): string {
  const sal = v.salarioMin > 0 ? `RD$${miles(v.salarioMin)}${v.salarioMax && v.salarioMax > v.salarioMin ? ` – RD$${miles(v.salarioMax)}` : ""}` : null;
  const empresa = v.empresa && v.empresa !== "Empresa no indicada" ? v.empresa : "";
  return [
    `💼 *${d?.puesto || v.titulo}*${empresa ? ` · ${empresa}` : ""}${d?.cantidad ? ` (${d.cantidad})` : ""}`,
    `📍 ${[v.provincia, v.modalidad, v.tipo].filter(Boolean).join(" · ")}`,
    sal ? `💰 ${sal} al mes` : null,
    v.requisitos.length ? `✅ ${v.requisitos.slice(0, 3).join("; ")}` : null,
    "",
    `👉 Mira los detalles y aplica gratis aquí: ${enlaceDe(v.id)}`,
    "",
    "Aplicar es gratis. Nunca pagues por un empleo.",
    "Enlace Laboral RD · enlacelaboralrd.com",
  ].filter((l): l is string => l !== null).join("\n").replace(/\n{3,}/g, "\n\n");
}

/** Vista a escala: el flyer se dibuja a tamaño real y se achica para que quepa. */
function Escala({ ancho, alto, maxAlto, children, className = "" }: { ancho: number; alto: number; maxAlto: number; children: ReactNode; className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.2);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(Math.min(el.clientWidth / ancho, maxAlto / alto)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ancho, alto, maxAlto]);
  return (
    <div ref={caja} className="flex w-full justify-center">
      <div className={`relative overflow-hidden ${className}`} style={{ width: ancho * k, height: alto * k }}>
        <div style={{ width: ancho, height: alto, transform: `scale(${k})`, transformOrigin: "top left", position: "absolute", left: 0, top: 0 }}>{children}</div>
      </div>
    </div>
  );
}

const Miniatura = memo(function Miniatura({ d, modelo, formato, listo }: { d: DatosCanal; modelo: ModeloCanal; formato: FormatoCanal; listo: number }) {
  return <Escala ancho={formato.w} alto={formato.h} maxAlto={formato.id === "historia" ? 190 : 150} className="rounded-lg"><FlyerCanal d={d} modelo={modelo} formato={formato} listo={listo} /></Escala>;
});

export function FlyerVacante({ vacanteId, onCerrar }: { vacanteId: string; onCerrar: () => void }) {
  const navegar = useNavigate();
  const flyer = useRef<FlyerCanalRef>(null);
  const [v, setV] = useState<Vacante | null>(null);
  const [d, setD] = useState<DatosCanal | null>(null);
  const [error, setError] = useState("");
  const [modelo, setModelo] = useState<ModeloCanal>("titular");
  const [formatoId, setFormatoId] = useState<FormatoCanal["id"]>("historia");
  const [listo, setListo] = useState(0);
  const [ocupado, setOcupado] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [extra, setExtra] = useState<{ logoUrl?: string; beneficios: string[]; tel: string }>({ beneficios: [], tel: "" });

  // Letras del flyer (vienen con el sitio).
  useEffect(() => { void cargarFuentesCanal().then(() => setListo((n) => n + 1)); void cssFuentesCanal().catch(() => {}); }, []);

  // Cargar la vacante y, si la empresa tiene cuenta, su logo.
  useEffect(() => {
    let vivo = true;
    void (async () => {
      const { data, error: e } = await supabase.from("vacantes").select(`${SELECT},empresa_id,owner_id`).eq("id", vacanteId).maybeSingle();
      if (!vivo) return;
      if (e || !data) { setError("No se pudo abrir esta vacante."); return; }
      const fila = data as unknown as VacanteRow & { empresa_id: string | null; owner_id: string | null };
      const vac = rowToVacante(fila);
      const tel = (fila.etiquetas ?? []).find((t) => t.startsWith("m:telefono:"))?.slice(11) ?? "";
      let marca = marcaDe(null);
      // Confidencial: nunca el logo ni la marca de la empresa en el flyer.
      if (fila.empresa_id && !vac.confidencial) {
        const { data: emp } = await supabase.from("empresas").select("nombre,marca,owner_id").eq("id", fila.empresa_id).maybeSingle();
        const e2 = emp as { nombre: string; marca: unknown; owner_id: string } | null;
        // Solo si la vacante es de esa empresa (no de la cuenta de Enlace).
        if (e2 && e2.owner_id === fila.owner_id && e2.nombre !== "Enlace RD") marca = marcaDe(e2.marca);
      }
      if (!vivo) return;
      setV(vac);
      setD(datosDe(vac));
      setModelo(modeloPara(vac));
      setExtra({ logoUrl: marca.logo, beneficios: marca.beneficios ?? [], tel });
      const [qr, logo] = await Promise.all([
        import("qrcode").then(({ default: QR }) => QR.toDataURL(enlaceDe(vac.id), { margin: 0, width: 560, errorCorrectionLevel: "M", color: { dark: "#0a2f5c", light: "#ffffff" } })).catch(() => null),
        marca.logo ? imagenDeUrl(marca.logo, 700) : Promise.resolve(null),
      ]);
      if (vivo) setD((x) => (x ? { ...x, qr, logo } : x));
    })();
    return () => { vivo = false; };
  }, [vacanteId]);

  // Cerrar con Escape y no mover la página de atrás.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    document.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", tecla); document.body.style.overflow = ""; };
  }, [onCerrar]);

  const formato = FORMATOS_CANAL.find((f) => f.id === formatoId) ?? FORMATOS_CANAL[0]!;
  const nombre = useMemo(() => `flyer-${slug(`${v?.titulo ?? "vacante"} ${v?.empresa ?? ""}`)}-${modelo}-${formato.id}.png`, [v, modelo, formato.id]);
  // Las miniaturas se actualizan con calma para no trabar mientras se escribe.
  const [dLento, setDLento] = useState<DatosCanal | null>(null);
  useEffect(() => { const t = setTimeout(() => setDLento(d), 500); return () => clearTimeout(t); }, [d]);

  const generar = async (): Promise<string | null> => {
    const nodo = flyer.current?.nodo;
    if (!nodo) return null;
    flyer.current?.ajustar();
    const { toPng } = await import("html-to-image");
    const fontEmbedCSS = await cssFuentesCanal().catch(() => undefined);
    const opts = { pixelRatio: 1, cacheBust: false, width: formato.w, height: formato.h, fontEmbedCSS, style: { transform: "none" } };
    await toPng(nodo, opts).catch(() => null); // Safari necesita una primera pasada para cargar las imágenes
    return toPng(nodo, opts);
  };

  const descargar = async () => {
    setOcupado("png");
    setAviso("");
    try {
      const url = await generar();
      if (!url) throw new Error();
      const a = document.createElement("a");
      a.href = url;
      a.download = nombre;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setAviso("Listo: el flyer se descargó. Súbelo al canal y pega el texto.");
    } catch { setAviso("No se pudo crear la imagen. Intenta de nuevo o prueba otro navegador."); }
    setOcupado("");
  };

  const compartir = async () => {
    if (!v) return;
    setOcupado("compartir");
    try {
      const url = await generar();
      if (!url) throw new Error();
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], nombre, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: textoCanal(v, d ?? undefined) });
      else setAviso("Este navegador no permite compartir directo. Usa «Descargar».");
    } catch { /* la persona canceló */ }
    setOcupado("");
  };

  const copiar = async () => {
    if (!v) return;
    try { await navigator.clipboard.writeText(textoCanal(v, d ?? undefined)); setCopiado(true); setTimeout(() => setCopiado(false), 2200); }
    catch { setAviso("No se pudo copiar. Selecciona el texto y cópialo a mano."); }
  };

  // Abrir el generador clásico con todo ya lleno (más plantillas, colores, foto, horario…).
  const avanzado = () => {
    if (!v || !d) return;
    const datos: Partial<Datos> = {
      empresa: d.empresa, puesto: d.puesto, cantidad: d.cantidad, cabecera: d.cabecera, ubicacion: v.provincia,
      modalidad: MODALIDADES.includes(v.modalidad) ? v.modalidad : "", jornada: JORNADAS.includes(v.tipo) ? v.tipo : "",
      salMin: v.salarioMin > 0 ? String(v.salarioMin) : "", salMax: v.salarioMax && v.salarioMax > v.salarioMin ? String(v.salarioMax) : "", periodo: "al mes",
      requisitos: d.requisitos, beneficios: extra.beneficios.slice(0, 4), compromisos: compromisosDe(v.categorias).map((c) => c.id),
      correo: correoDe(v.aplicar), whatsapp: telDe(v.aplicar) || extra.tel, enlace: enlaceDe(v.id),
    };
    prepararDesdeVacante({ vacante: v.titulo, logoUrl: extra.logoUrl, datos });
    onCerrar();
    void navegar({ to: "/herramientas/generador-flyers" });
  };

  const [movil, setMovil] = useState(false);
  useEffect(() => { setMovil("share" in navigator && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)); }, []);

  const chip = (on: boolean) => `inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm font-semibold transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary"}`;
  const campoCls = "mt-1 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm font-normal outline-none focus:border-primary";
  const listos = !!(d && v && listo);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 sm:items-center sm:p-4" onClick={onCerrar}>
      <div role="dialog" aria-modal="true" aria-label="Flyer de la vacante" className="max-h-[96dvh] w-full max-w-6xl overflow-y-auto rounded-t-3xl bg-surface p-5 sm:rounded-3xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-lg font-extrabold">Flyer de la vacante</p>
            <p className="text-sm text-muted-foreground">{v ? `${v.titulo}${v.empresa && v.empresa !== "Empresa no indicada" ? ` · ${v.empresa}` : ""} · ${v.provincia}` : "Cargando la vacante…"}</p>
          </div>
          <button type="button" onClick={onCerrar} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted" aria-label="Cerrar"><X className="size-5" /></button>
        </div>

        {error && <p className="mt-6 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}
        {!error && !listos && <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-primary" /></div>}

        {listos && d && v && (
          <>
            {/* Galería de modelos con la vacante real */}
            <div className="-mx-1 mt-5 flex gap-3 overflow-x-auto px-1 pb-2" role="radiogroup" aria-label="Modelo del flyer">
              {MODELOS_CANAL.map((m) => (
                <button key={m.id} type="button" role="radio" aria-checked={modelo === m.id} onClick={() => setModelo(m.id)}
                  className={`group shrink-0 rounded-2xl border-2 p-2 text-left transition ${modelo === m.id ? "border-primary bg-primary/5 shadow-md" : "border-transparent hover:border-border"}`} style={{ width: formato.id === "historia" ? 128 : 160 }}>
                  {dLento ? <Miniatura d={dLento} modelo={m.id} formato={formato} listo={listo} /> : <div className="aspect-[9/16] rounded-lg bg-muted" />}
                  <p className="mt-2 flex items-center gap-1.5 text-sm font-bold">{modelo === m.id && <Check className="size-3.5 text-primary" />}{m.nombre}</p>
                  <p className="text-[11px] leading-tight text-muted-foreground">{m.idea}</p>
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
              <div className="rounded-3xl bg-[repeating-conic-gradient(#eef1f6_0%_25%,#f7f8fb_0%_50%)] bg-[length:28px_28px] p-4">
                <Escala ancho={formato.w} alto={formato.h} maxAlto={620} className="rounded-2xl shadow-[0_30px_60px_-20px_rgba(10,47,92,.45)]">
                  <FlyerCanal ref={flyer} d={d} modelo={modelo} formato={formato} listo={listo} />
                </Escala>
                <p className="mt-3 text-center text-xs text-muted-foreground">El código QR lleva a esta vacante en Enlace Laboral.</p>
              </div>

              <div className="space-y-5">
                <div>
                  <p className="text-sm font-bold">Tamaño</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {FORMATOS_CANAL.map((f) => <button key={f.id} type="button" onClick={() => setFormatoId(f.id)} className={chip(formatoId === f.id)} title={f.uso}>{f.nombre}</button>)}
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">{formato.uso}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-bold sm:col-span-2">Puesto en el flyer
                    <input value={d.puesto} onChange={(e) => setD({ ...d, puesto: e.target.value })} maxLength={80} className={campoCls} />
                  </label>
                  <label className="text-sm font-bold">Encabezado
                    <select value={d.cabecera} onChange={(e) => setD({ ...d, cabecera: e.target.value })} className={campoCls}>
                      {["Estamos contratando", "Vacante disponible", "Oportunidad de empleo", "Te estamos buscando", "Únete al equipo", "Nueva vacante"].map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-bold">Posiciones (opcional)
                    <input value={d.cantidad} onChange={(e) => setD({ ...d, cantidad: e.target.value })} maxLength={30} placeholder="Ej.: 3 posiciones" className={campoCls} />
                  </label>
                </div>
                {!d.empresa && <p className="rounded-xl bg-[#fdf3d7] p-3 text-xs font-semibold text-[#8a5a00]">Esta vacante no dice la empresa: el flyer sale sin nombre de empresa.</p>}

                <div className="grid gap-2 sm:grid-cols-2">
                  <button type="button" onClick={() => void descargar()} disabled={!!ocupado} className="btn-aplicar inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-bold disabled:opacity-50">
                    {ocupado === "png" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} {ocupado === "png" ? "Creando…" : "Descargar flyer"}
                  </button>
                  {movil ? (
                    <button type="button" onClick={() => void compartir()} disabled={!!ocupado} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#128c43] px-5 font-bold text-white disabled:opacity-50">
                      {ocupado === "compartir" ? <Loader2 className="size-4 animate-spin" /> : <Share2 className="size-4" />} Compartir a WhatsApp
                    </button>
                  ) : (
                    <button type="button" onClick={() => void copiar()} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#128c43] px-5 font-bold text-[#128c43] hover:bg-[#128c43]/10">
                      {copiado ? <Check className="size-4" /> : <ClipboardCopy className="size-4" />} {copiado ? "Texto copiado" : "Copiar texto del canal"}
                    </button>
                  )}
                </div>
                {aviso && <p className="text-sm font-semibold text-success" role="status">{aviso}</p>}

                <div className="rounded-2xl border border-border bg-background p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold">Texto para el canal</p>
                    <button type="button" onClick={() => void copiar()} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{copiado ? <Check className="size-4" /> : <ClipboardCopy className="size-4" />}{copiado ? "Copiado" : "Copiar"}</button>
                  </div>
                  <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap font-sans text-sm text-muted-foreground">{textoCanal(v, d)}</pre>
                </div>

                <button type="button" onClick={avanzado} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><Wand2 className="size-4" /> Usar el generador clásico (12 plantillas, colores, foto y horario)</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
