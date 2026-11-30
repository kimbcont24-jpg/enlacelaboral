import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Download, Loader2, Share2, X } from "lucide-react";
import { toast } from "sonner";

import { slug as slugDe } from "@/lib/empleos";
import { marcaDe } from "@/lib/motivar-empresas";
import { CANAL_WHATSAPP, SITIO, useVacantes } from "@/lib/vacantes";
import { FORMATOS_MARCA, crearPiezasMarca, textoCanalMarca, textoEstadoMarca, type DatosMarca, type PiezaMarca } from "@/lib/piezas-marca";

export type EmpPost = { id: string; nombre: string; verificada: boolean; perfil_slug: string | null; sector: string | null; provincia: string | null; marca: unknown };

/** Enlace público de la empresa en Enlace (el mismo que comparte Kim: /empresa/<slug>). */
export const urlEmpresa = (e: { nombre: string; perfil_slug: string | null }) => `${SITIO}/empresa/${e.perfil_slug ?? slugDe(e.nombre)}`;

const copiar = async (t: string, que: string) => { try { await navigator.clipboard.writeText(t); toast.success(`${que} copiado.`); } catch { toast.error("No se pudo copiar."); } };
function descargar(p: PiezaMarca) { const a = document.createElement("a"); a.href = p.url; a.download = p.nombre; document.body.appendChild(a); a.click(); a.remove(); }

/**
 * Post de marca empleadora para el estado y el canal de WhatsApp: 2–3 imágenes con logo, fotos, beneficios,
 * cultura y vacantes reales, un QR a su página y el texto listo. Nada se publica solo.
 */
export function PostMarca({ e, onCerrar }: { e: EmpPost; onCerrar: () => void }) {
  const { jobs, cargando: cargandoVac } = useVacantes();
  const [fmt, setFmt] = useState(FORMATOS_MARCA[0]!);
  const [piezas, setPiezas] = useState<PiezaMarca[]>([]);
  const [armando, setArmando] = useState(true);
  const previas = useRef<PiezaMarca[]>([]);

  const datos = useMemo<DatosMarca>(() => {
    const m = marcaDe(e.marca);
    const s = e.perfil_slug ?? slugDe(e.nombre);
    const vac = jobs.filter((j) => j.empresa !== "Empresa no indicada" && slugDe(j.empresa) === s)
      .sort((a, b) => Number(b.salarioMin > 0) - Number(a.salarioMin > 0));
    return {
      nombre: e.nombre, sector: e.sector, provincia: e.provincia, url: urlEmpresa(e), verificada: e.verificada,
      logo: m.logo, fotos: m.fotos ?? [], beneficios: m.beneficios ?? [], valores: m.valores ?? [], cultura: m.cultura, dia: m.dia,
      vacantes: vac.map((v) => ({ titulo: v.titulo, salario: v.salario, conSalario: v.salarioMin > 0, provincia: v.provincia.replace(/\s*\(.*?\)\s*/g, "") })),
    };
  }, [e, jobs]);

  useEffect(() => {
    if (cargandoVac) return;
    let vivo = true;
    setArmando(true);
    void crearPiezasMarca(fmt, datos).then((ps) => {
      if (!vivo) return void ps.forEach((p) => URL.revokeObjectURL(p.url));
      previas.current.forEach((p) => URL.revokeObjectURL(p.url));
      previas.current = ps;
      setPiezas(ps);
      setArmando(false);
    }).catch(() => { if (vivo) { setArmando(false); toast.error("No se pudieron crear las imágenes."); } });
    return () => { vivo = false; };
  }, [fmt, datos, cargandoVac]);
  useEffect(() => () => previas.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const textoCanal = textoCanalMarca(datos);
  const textoEstado = textoEstadoMarca(datos);

  const compartir = async (solo?: PiezaMarca) => {
    const lista = solo ? [solo] : piezas;
    const archivos = lista.map((p) => new File([p.blob], p.nombre, { type: "image/png" }));
    try {
      if (navigator.canShare?.({ files: archivos })) {
        void navigator.clipboard?.writeText(fmt.id === "estado" ? textoEstado : textoCanal).catch(() => undefined);
        await navigator.share({ files: archivos, text: fmt.id === "estado" ? textoEstado : textoCanal });
      } else toast.message("Desde la computadora: descarga las imágenes y copia el texto. En el celular, «Compartir» abre WhatsApp directo.");
    } catch { /* cerró el menú */ }
  };

  return (
    <div className="mt-4 rounded-2xl border-2 border-[#25d366]/50 bg-[#f3fbf6] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-extrabold">Post de marca empleadora para WhatsApp</p>
          <p className="text-xs text-muted-foreground">Usa solo lo que la empresa publicó y sus vacantes de hoy ({datos.vacantes.length}). El QR lleva a su página en Enlace, donde la siguen y aplican.</p>
        </div>
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid size-9 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Formato">
        {FORMATOS_MARCA.map((f) => (
          <button key={f.id} type="button" onClick={() => setFmt(f)} aria-pressed={fmt.id === f.id} title={f.ayuda} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${fmt.id === f.id ? "bg-[#0a2f5c] text-white" : "border border-border bg-white hover:bg-secondary"}`}>{f.nombre}</button>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{fmt.ayuda}</p>

      <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
        {armando || cargandoVac ? (
          <div className="flex h-60 w-full items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-5 animate-spin" /> Armando las imágenes…</div>
        ) : piezas.map((p, i) => (
          <figure key={p.url} className="shrink-0">
            <img src={p.url} alt={`Imagen ${i + 1}`} className={`${fmt.id === "estado" ? "h-80" : "h-64"} rounded-xl border border-border bg-white shadow-sm`} />
            <figcaption className="mt-1.5 flex gap-1.5">
              <button type="button" onClick={() => descargar(p)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-white px-2.5 text-xs font-bold"><Download className="size-3.5" /> Bajar</button>
              <button type="button" onClick={() => void compartir(p)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-white px-2.5 text-xs font-bold"><Share2 className="size-3.5" /> Compartir</button>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => void compartir()} disabled={armando || !piezas.length} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#25d366] px-4 text-sm font-bold text-[#073b1f] disabled:opacity-50"><Share2 className="size-4" /> Compartir todo (celular)</button>
        <button type="button" onClick={() => piezas.forEach((p, i) => setTimeout(() => descargar(p), i * 350))} disabled={armando || !piezas.length} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold disabled:opacity-50"><Download className="size-4" /> Descargar las {piezas.length}</button>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-white p-3">
          <div className="flex items-center justify-between gap-2"><p className="text-sm font-bold">Texto para el canal</p><button type="button" onClick={() => void copiar(textoCanal, "Texto del canal")} className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0a2f5c] px-2.5 text-xs font-bold text-white"><Copy className="size-3.5" /> Copiar</button></div>
          <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap font-sans text-xs text-muted-foreground">{textoCanal}</pre>
        </div>
        <div className="rounded-xl border border-border bg-white p-3">
          <div className="flex items-center justify-between gap-2"><p className="text-sm font-bold">Texto corto para el estado</p><button type="button" onClick={() => void copiar(textoEstado, "Texto del estado")} className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0a2f5c] px-2.5 text-xs font-bold text-white"><Copy className="size-3.5" /> Copiar</button></div>
          <p className="mt-2 whitespace-pre-wrap text-xs text-muted-foreground">{textoEstado}</p>
          <p className="mt-3 text-[11px] text-muted-foreground">Consejo: publica primero en el <a href={CANAL_WHATSAPP} target="_blank" rel="noopener noreferrer" className="font-semibold underline">canal</a> y luego comparte ese mensaje en tu estado; así la gente llega al canal y lo sigue. Avísale a la empresa para que lo comparta también: duplica el alcance.</p>
        </div>
      </div>
    </div>
  );
}
