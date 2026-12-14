import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ImageDown, Loader2 } from "lucide-react";

import { Medalla } from "@/components/insignias/Sello";
import { LogoMarca } from "@/components/site/Logo";
import { leerCV } from "@/lib/cv";
import { cssFuentesCanal, cargarFuentesCanal } from "@/lib/fuentes-canal";
import { NIVEL_SENTIDO, NIVEL_TXT, infoPrueba, serieInsignia, type Insignia } from "@/lib/insignias-datos";

/**
 * Imagen de la insignia para el estado de WhatsApp, historias de Instagram y LinkedIn (1080 × 1920).
 * Se dibuja fuera de la pantalla solo al tocar el botón y se comparte (celular) o se descarga.
 */
const W = 1080, H = 1920;
const F = { fontFamily: '"FC Figtree", Figtree, system-ui, sans-serif' };

function Pieza({ i, nombre }: { i: Insignia; nombre: string }) {
  const info = infoPrueba(i.prueba)!;
  const oro = i.nivel === "destacado";
  return (
    <div style={{ ...F, width: W, height: H, position: "relative", overflow: "hidden", background: "#06004b", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", padding: "110px 90px 90px", boxSizing: "border-box" }}>
      <div style={{ position: "absolute", left: -260, top: -220, width: 900, height: 900, borderRadius: 9999, background: `radial-gradient(circle, ${info.color}cc, transparent 65%)` }} />
      <div style={{ position: "absolute", right: -320, bottom: -260, width: 1000, height: 1000, borderRadius: 9999, background: "radial-gradient(circle, #5B39F999, transparent 65%)" }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,.13) 2px, transparent 2.4px)", backgroundSize: "44px 44px" }} />
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 18, background: "rgba(255,255,255,.1)", borderRadius: 999, padding: "14px 34px 14px 16px" }}>
        <span style={{ display: "grid", placeItems: "center", width: 64, height: 64, borderRadius: 18, background: "#fff" }}><LogoMarca className="h-[46px] w-auto" /></span>
        <span style={{ fontSize: 36, fontWeight: 800 }}>Enlace Laboral</span>
      </div>
      <p style={{ position: "relative", marginTop: 70, fontSize: 40, fontWeight: 800, letterSpacing: 8, textTransform: "uppercase", color: "#f9c400" }}>{nombre ? `${nombre} ganó` : "Gané mi insignia"}</p>
      <div style={{ position: "relative", marginTop: 40 }}><Medalla prueba={i.prueba} nivel={i.nivel} size={560} /></div>
      <p style={{ position: "relative", marginTop: 40, fontSize: 34, fontWeight: 800, letterSpacing: 6, textTransform: "uppercase", color: "rgba(255,255,255,.65)" }}>{info.nombre}</p>
      <h1 style={{ position: "relative", margin: "10px 0 0", fontSize: 104, lineHeight: 1.02, fontWeight: 800, textAlign: "center", letterSpacing: -2 }}>{info.sello}</h1>
      <p style={{ position: "relative", marginTop: 26, fontSize: 46, lineHeight: 1.25, fontStyle: "italic", fontFamily: '"FC Serif", Georgia, serif', textAlign: "center", color: "rgba(255,255,255,.9)" }}>«{info.lema}»</p>
      <p style={{ position: "relative", marginTop: 40, fontSize: 31, fontWeight: 700, whiteSpace: "nowrap", background: oro ? "#f9c400" : "#dfe3ec", color: "#06004b", borderRadius: 999, padding: "16px 40px" }}>
        {oro ? "Oro" : "Plata"} · {NIVEL_TXT[i.nivel]} · {NIVEL_SENTIDO[i.nivel].toLowerCase()}
      </p>
      <div style={{ position: "relative", marginTop: "auto", width: "100%", textAlign: "center", borderTop: "2px solid rgba(255,255,255,.15)", paddingTop: 40 }}>
        <p style={{ fontSize: 34, fontWeight: 700, color: "rgba(255,255,255,.8)" }}>Habilidad verificada · Serie {serieInsignia(i.ref)}</p>
        <p style={{ marginTop: 14, fontSize: 40, fontWeight: 800 }}>Haz la tuya gratis en <span style={{ color: "#f9c400" }}>enlacelaboralrd.com/insignias</span></p>
      </div>
    </div>
  );
}

export function BotonImagenInsignia({ i, oscuro = false, className = "" }: { i: Insignia; oscuro?: boolean; className?: string }) {
  const [pintar, setPintar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const nodo = useRef<HTMLDivElement>(null);
  const nombre = (typeof window !== "undefined" ? leerCV()?.nombre ?? "" : "").trim().split(/\s+/)[0] ?? "";

  async function crear() {
    setOcupado(true);
    setPintar(true);
    try {
      await cargarFuentesCanal();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const el = nodo.current;
      if (!el) throw new Error();
      const { toBlob } = await import("html-to-image");
      const fontEmbedCSS = await cssFuentesCanal().catch(() => undefined);
      const opts = { pixelRatio: 1, width: W, height: H, fontEmbedCSS, cacheBust: false };
      await toBlob(el, opts).catch(() => null); // primera pasada (Safari)
      const blob = await toBlob(el, opts);
      if (!blob) throw new Error();
      const archivo = new File([blob], `insignia-${i.prueba}-${serieInsignia(i.ref)}.png`, { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [archivo] })) {
        await nav.share({ files: [archivo], text: `Gané mi insignia «${infoPrueba(i.prueba)?.sello}» en Enlace Laboral. Haz la tuya gratis: https://enlacelaboralrd.com/insignias` }).catch(() => undefined);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = archivo.name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
    } catch {
      /* si falla, no pasa nada: siguen el WhatsApp y LinkedIn */
    } finally {
      setOcupado(false);
      setPintar(false);
    }
  }

  return (
    <>
      <button type="button" onClick={crear} disabled={ocupado}
        className={`${className || (oscuro ? "inline-flex h-12 items-center justify-center gap-2 rounded-full border-[1.5px] border-white/60 text-sm font-bold hover:bg-white/10" : "inline-flex items-center gap-1 text-xs font-bold text-[#06004b] hover:underline")} disabled:opacity-60`}>
        {ocupado ? <Loader2 className="size-4 animate-spin" /> : <ImageDown className={oscuro ? "size-5" : "size-3.5"} />} {oscuro ? "Imagen para mi estado" : "Imagen"}
      </button>
      {pintar && typeof document !== "undefined" && createPortal(
        <div aria-hidden="true" style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }}>
          <div ref={nodo}><Pieza i={i} nombre={nombre} /></div>
        </div>,
        document.body,
      )}
    </>
  );
}
