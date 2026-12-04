import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, ClipboardCopy, Download, Loader2, Share2, Wand2, X } from "lucide-react";

import { Flyer, type FlyerRef } from "@/components/flyers/Flyer";
import { supabase } from "@/integrations/supabase/client";
import {
  cssFuentes, DISENO_INICIAL, FORMATOS, FUENTES, GOOGLE_FONTS, imagenDeUrl, JORNADAS, MODALIDADES, PLANTILLAS, prepararDesdeVacante, slug,
  type Datos, type Diseno, type FormatoId, type PlantillaId,
} from "@/lib/flyers";
import { compromisosDe } from "@/lib/inclusion";
import { marcaDe } from "@/lib/motivar-empresas";
import { rowToVacante, SELECT, SITIO, type Vacante, type VacanteRow } from "@/lib/vacantes";

/**
 * Flyer rápido de una vacante, desde el panel de admin.
 * Pensado para el canal de WhatsApp: formato de estado (9:16) o cuadrado, el QR lleva a la vacante en Enlace
 * y el texto para el canal ya trae el enlace. Todo se arma en el navegador: no se guarda nada.
 */

const ESTILOS: { id: PlantillaId; nombre: string }[] = [
  { id: "enlace", nombre: "Enlace" },
  { id: "bloque", nombre: "Bloque" },
  { id: "lateral", nombre: "Franja" },
  { id: "industrial", nombre: "Industrial" },
  { id: "suave", nombre: "Cercana" },
  { id: "ticket", nombre: "Boleto" },
  { id: "minimal", nombre: "Mínima" },
  { id: "afiche", nombre: "Afiche" },
];
const TAMANOS: { id: FormatoId; nombre: string; uso: string }[] = [
  { id: "historia", nombre: "Estado (9:16)", uso: "Estado y canal de WhatsApp" },
  { id: "cuadrado", nombre: "Cuadrado", uso: "Canal, grupos y Facebook" },
  { id: "post", nombre: "Vertical 4:5", uso: "Instagram y LinkedIn" },
];

const correoDe = (t: string) => /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(t)?.[0] ?? "";
const telDe = (t: string) => /(?:\+?1[\s.-]?)?\(?8[024]9\)?[\s.-]?\d{3}[\s.-]?\d{4}/.exec(t)?.[0] ?? "";

/** El estilo que mejor le va según el área de la vacante. */
function estiloPara(v: Vacante): PlantillaId {
  const t = `${v.area} ${v.titulo}`.toLowerCase();
  if (/manufactur|almac|log[ií]stic|construcc|operari|mec[aá]nic|t[eé]cnic|chofer|mensajer/.test(t)) return "industrial";
  if (/salud|enfermer|m[eé]dic|educa|docent|maestr/.test(t)) return "suave";
  if (/restaurant|cocin|camarer|bar|tienda|cajer|ventas|vendedor/.test(t)) return "ticket";
  return "enlace";
}

function datosDe(v: Vacante, extra: { tel?: string; beneficios?: string[] }): Datos {
  const correo = correoDe(v.aplicar);
  const tel = telDe(v.aplicar) || extra.tel || "";
  return {
    cabecera: "Estamos contratando",
    empresa: v.empresa === "Empresa no indicada" ? "" : v.empresa,
    logo: null,
    foto: null,
    puesto: v.titulo,
    cantidad: "",
    ubicacion: v.provincia,
    modalidad: MODALIDADES.includes(v.modalidad) ? v.modalidad : "",
    jornada: JORNADAS.includes(v.tipo) ? v.tipo : "",
    horario: "",
    salMin: v.salarioMin > 0 ? String(v.salarioMin) : "",
    salMax: v.salarioMax && v.salarioMax > v.salarioMin ? String(v.salarioMax) : "",
    periodo: "al mes",
    beneficios: (extra.beneficios ?? []).slice(0, 4),
    requisitos: v.requisitos.map((r) => r.trim()).filter(Boolean).slice(0, 5),
    funciones: [],
    compromisos: compromisosDe(v.categorias).map((c) => c.id),
    correo,
    whatsapp: tel,
    // El QR y el enlace llevan a la vacante en Enlace: así aplican por la página y se cuenta la visita.
    enlace: `${SITIO}/vacantes/${v.id}?utm_source=whatsapp&utm_medium=canal`,
    extraAplicar: "",
    fechaLimite: "",
  };
}

/** Texto para pegar en el canal de WhatsApp junto con la imagen. */
export function textoCanal(v: Vacante): string {
  const sal = v.salarioMin > 0 ? `RD$${v.salarioMin.toLocaleString("en-US")}${v.salarioMax && v.salarioMax > v.salarioMin ? ` – RD$${v.salarioMax.toLocaleString("en-US")}` : ""}` : "";
  const empresa = v.empresa && v.empresa !== "Empresa no indicada" ? v.empresa : "";
  return [
    `💼 *${v.titulo}*${empresa ? ` · ${empresa}` : ""}`,
    `📍 ${[v.provincia, v.modalidad, v.tipo].filter(Boolean).join(" · ")}`,
    sal ? `💰 ${sal}` : null,
    v.requisitos.length ? `✅ ${v.requisitos.slice(0, 3).join("; ")}` : null,
    "",
    `👉 Mira los detalles y aplica gratis aquí: ${SITIO}/vacantes/${v.id}?utm_source=whatsapp&utm_medium=canal`,
    "",
    "Aplicar es gratis. Nunca pagues por un empleo.",
    "Enlace Laboral RD · enlacelaboralrd.com",
  ].filter((l): l is string => l !== null).join("\n").replace(/\n{3,}/g, "\n\n");
}

/** Vista a escala: el flyer se dibuja a tamaño real y se achica para que quepa. */
function Escala({ ancho, alto, children }: { ancho: number; alto: number; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.25);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(Math.min(el.clientWidth / ancho, 560 / alto)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ancho, alto]);
  return (
    <div ref={caja} className="flex w-full justify-center">
      <div className="relative overflow-hidden rounded-xl shadow-lg" style={{ width: ancho * k, height: alto * k }}>
        <div style={{ width: ancho, height: alto, transform: `scale(${k})`, transformOrigin: "top left", position: "absolute", left: 0, top: 0 }}>{children}</div>
      </div>
    </div>
  );
}

export function FlyerVacante({ vacanteId, onCerrar }: { vacanteId: string; onCerrar: () => void }) {
  const navegar = useNavigate();
  const flyer = useRef<FlyerRef>(null);
  const [v, setV] = useState<Vacante | null>(null);
  const [d, setD] = useState<Datos | null>(null);
  const [error, setError] = useState("");
  const [dis, setDis] = useState<Diseno>({ ...DISENO_INICIAL, plantilla: "enlace", formato: "historia", paleta: "marino", fuente: "moderna" });
  const [qr, setQr] = useState<string | null>(null);
  const [fl, setFl] = useState(0);
  const [ocupado, setOcupado] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | undefined>();

  // Cargar la vacante y, si la empresa tiene cuenta, su logo y beneficios.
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
      if (fila.empresa_id) {
        const { data: emp } = await supabase.from("empresas").select("nombre,marca,owner_id").eq("id", fila.empresa_id).maybeSingle();
        const e2 = emp as { nombre: string; marca: unknown; owner_id: string } | null;
        // Solo si la vacante es de esa empresa (no de la cuenta de Enlace).
        if (e2 && e2.owner_id === fila.owner_id && e2.nombre !== "Enlace RD") marca = marcaDe(e2.marca);
      }
      if (!vivo) return;
      setV(vac);
      setD(datosDe(vac, { tel, beneficios: marca.beneficios }));
      setLogoUrl(marca.logo);
      setDis((x) => {
        const p = estiloPara(vac);
        const pl = PLANTILLAS.find((y) => y.id === p)!;
        return { ...x, plantilla: p, paleta: p === "enlace" ? "marino" : pl.paleta, fuente: pl.fuente };
      });
      if (marca.logo) {
        const logo = await imagenDeUrl(marca.logo, 900);
        if (vivo && logo) setD((x) => (x ? { ...x, logo } : x));
      }
    })();
    return () => { vivo = false; };
  }, [vacanteId]);

  // Fuentes del flyer (las mismas del generador público).
  useEffect(() => {
    if (!document.querySelector(`link[href="${GOOGLE_FONTS}"]`)) {
      const l = document.createElement("link");
      l.rel = "stylesheet";
      l.href = GOOGLE_FONTS;
      document.head.appendChild(l);
    }
    const sube = () => setFl((n) => n + 1);
    void document.fonts?.ready.then(sube);
    document.fonts?.addEventListener?.("loadingdone", sube);
    return () => document.fonts?.removeEventListener?.("loadingdone", sube);
  }, []);
  const fuente = FUENTES.find((x) => x.id === dis.fuente) ?? FUENTES[0];
  useEffect(() => {
    void Promise.all([document.fonts?.load(`${fuente.peso} 60px "${fuente.titulo}"`), document.fonts?.load(`600 30px "${fuente.texto}"`), document.fonts?.load(`800 30px "${fuente.texto}"`)])
      .then(() => setFl((n) => n + 1)).catch(() => {});
    void cssFuentes(fuente).catch(() => {});
  }, [fuente]);

  // Código QR hacia la vacante.
  const destino = d?.enlace ?? "";
  useEffect(() => {
    let vivo = true;
    if (!destino) return;
    void import("qrcode").then(({ default: QR }) => QR.toDataURL(destino, { margin: 0, width: 520, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } }))
      .then((u) => { if (vivo) setQr(u); }).catch(() => setQr(null));
    return () => { vivo = false; };
  }, [destino]);

  // Cerrar con Escape y no mover la página de atrás.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    document.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", tecla); document.body.style.overflow = ""; };
  }, [onCerrar]);

  const formato = FORMATOS.find((x) => x.id === dis.formato) ?? FORMATOS[0];
  const nombre = useMemo(() => `flyer-${slug(`${v?.titulo ?? "vacante"} ${v?.empresa ?? ""}`)}-${formato.id}.png`, [v, formato.id]);

  const generar = async (): Promise<string | null> => {
    const nodo = flyer.current?.nodo;
    if (!nodo) return null;
    const { toPng } = await import("html-to-image");
    const fontEmbedCSS = await cssFuentes(fuente).catch(() => undefined);
    const opts = { pixelRatio: formato.escala, cacheBust: false, width: formato.w, height: formato.h, fontEmbedCSS, style: { transform: "none" } };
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
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: textoCanal(v) });
      else setAviso("Este navegador no permite compartir directo. Usa «Descargar».");
    } catch { /* la persona canceló */ }
    setOcupado("");
  };

  const copiar = async () => {
    if (!v) return;
    try { await navigator.clipboard.writeText(textoCanal(v)); setCopiado(true); setTimeout(() => setCopiado(false), 2200); }
    catch { setAviso("No se pudo copiar. Selecciona el texto y cópialo a mano."); }
  };

  // Abrir el generador completo con todo ya lleno (más diseños, colores, foto, horario…).
  const avanzado = () => {
    if (!v || !d) return;
    prepararDesdeVacante({ vacante: v.titulo, logoUrl, datos: { ...d, logo: null, foto: null } });
    onCerrar();
    void navegar({ to: "/herramientas/generador-flyers" });
  };

  const [movil, setMovil] = useState(false);
  useEffect(() => { setMovil("share" in navigator && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)); }, []);

  const chip = (on: boolean) => `inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm font-semibold transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary"}`;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onCerrar}>
      <div role="dialog" aria-modal="true" aria-label="Flyer para WhatsApp" className="max-h-[95dvh] w-full max-w-4xl overflow-y-auto rounded-t-3xl bg-surface p-5 sm:rounded-3xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-lg font-extrabold">Flyer para el canal de WhatsApp</p>
            <p className="text-sm text-muted-foreground">{v ? `${v.titulo}${v.empresa && v.empresa !== "Empresa no indicada" ? ` · ${v.empresa}` : ""} · ${v.provincia}` : "Cargando la vacante…"}</p>
          </div>
          <button type="button" onClick={onCerrar} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted" aria-label="Cerrar"><X className="size-5" /></button>
        </div>

        {error && <p className="mt-6 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}
        {!error && (!d || !v) && <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-primary" /></div>}

        {d && v && (
          <div className="mt-5 grid gap-6 md:grid-cols-[1fr_1.1fr]">
            <div className="rounded-2xl bg-muted/40 p-3">
              <Escala ancho={formato.w} alto={formato.h}>
                <Flyer ref={flyer} d={d} dis={dis} qr={qr} fuentesListas={fl} />
              </Escala>
              <p className="mt-2 text-center text-xs text-muted-foreground">El código QR lleva a la vacante en Enlace Laboral.</p>
            </div>

            <div className="space-y-5">
              <div>
                <p className="text-sm font-bold">Tamaño</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TAMANOS.map((t) => <button key={t.id} type="button" onClick={() => setDis((x) => ({ ...x, formato: t.id }))} className={chip(dis.formato === t.id)} title={t.uso}>{t.nombre}</button>)}
                </div>
              </div>
              <div>
                <p className="text-sm font-bold">Diseño</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ESTILOS.map((e) => {
                    const pl = PLANTILLAS.find((y) => y.id === e.id)!;
                    return <button key={e.id} type="button" onClick={() => setDis((x) => ({ ...x, plantilla: e.id, paleta: e.id === "enlace" ? "marino" : pl.paleta, fuente: pl.fuente }))} className={chip(dis.plantilla === e.id)}>{e.nombre}</button>;
                  })}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-bold">Encabezado
                  <select value={d.cabecera} onChange={(e) => setD({ ...d, cabecera: e.target.value })} className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm font-normal">
                    {["Estamos contratando", "Vacante disponible", "Oportunidad de empleo", "Te estamos buscando", "Únete a nuestro equipo", "Buscamos talento"].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label className="text-sm font-bold">Posiciones (opcional)
                  <input value={d.cantidad} onChange={(e) => setD({ ...d, cantidad: e.target.value })} maxLength={30} placeholder="Ej.: 3 posiciones" className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm font-normal" />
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
                <pre className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap font-sans text-sm text-muted-foreground">{textoCanal(v)}</pre>
              </div>

              <button type="button" onClick={avanzado} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><Wand2 className="size-4" /> Más opciones (colores, foto, horario, beneficios) en el generador completo</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
