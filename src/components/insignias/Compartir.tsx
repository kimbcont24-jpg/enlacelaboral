import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ImageDown, Loader2 } from "lucide-react";

import { MARCAS, Medalla } from "@/components/insignias/Sello";
import { LogoMarca } from "@/components/site/Logo";
import { leerCV } from "@/lib/cv";
import { cssFuentesCanal, cargarFuentesCanal } from "@/lib/fuentes-canal";
import { NIVEL_TXT, infoPrueba, serieInsignia, verificarUrl, type Insignia } from "@/lib/insignias-datos";

/**
 * Imagen de la insignia para el estado de WhatsApp, historias de Instagram y LinkedIn (1080 × 1920).
 * Se dibuja fuera de la pantalla solo al tocar el botón y se comparte (celular) o se descarga.
 */
const W = 1080, H = 1920;
const F = { fontFamily: '"FC Figtree", Figtree, system-ui, sans-serif' };
const T = { fontFamily: '"FC Bricolage", "Bricolage Grotesque", Figtree, sans-serif', fontWeight: 800 } as const;

export function PiezaInsignia({ i, nombre }: { i: Insignia; nombre: string }) {
  const info = infoPrueba(i.prueba)!;
  return (
    <div style={{ ...F, width: W, height: H, position: "relative", overflow: "hidden", background: "#06004b", color: "#fff", boxSizing: "border-box", padding: "104px 84px 92px", display: "flex", flexDirection: "column" }}>
      <svg viewBox="0 0 120 120" width={1960} height={1960} style={{ position: "absolute", left: -440, top: -30 }}>
        {MARCAS.map(({ a0, a1 }, k) => { const p = (g: number) => { const t = (g * Math.PI) / 180; return `${60 + 48 * Math.cos(t)},${60 + 48 * Math.sin(t)}`; }; return <path key={k} d={`M${p(a0)}A48,48 0 0 1 ${p(a1)}`} fill="none" stroke="#5B39F9" strokeOpacity=".5" strokeWidth="7" />; })}
      </svg>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 22 }}>
        <span style={{ display: "grid", placeItems: "center", width: 84, height: 84, borderRadius: 24, background: "#fff" }}><LogoMarca className="h-[60px] w-auto" /></span>
        <span style={{ fontSize: 44, fontWeight: 800 }}>Enlace Laboral</span>
      </div>
      <h1 style={{ ...T, position: "relative", margin: "92px 0 0", fontSize: info.nombre.length > 20 ? 116 : 138, lineHeight: 0.96, letterSpacing: "-.045em" }}>{info.nombre}</h1>
      <div style={{ position: "relative", margin: "74px auto 0" }}><Medalla prueba={i.prueba} nivel={i.nivel} size={760} oscuro /></div>
      <p style={{ position: "relative", margin: "auto 0 0", fontSize: 52, lineHeight: 1.24, fontWeight: 700 }}>
        {nombre ? `${nombre} resolvió` : "Resolví"} situaciones de trabajo en una prueba en línea y {nombre ? "ganó" : "gané"} el nivel <span style={{ color: i.nivel === "destacado" ? "#f9c400" : "#dfe5f0" }}>{NIVEL_TXT[i.nivel]}</span>.
      </p>
      <p style={{ position: "relative", margin: "34px 0 0", paddingTop: 34, borderTop: "3px solid rgba(255,255,255,.28)", fontSize: 36, lineHeight: 1.35, color: "#dcd6ff" }}>Serie {serieInsignia(i.ref)}. Haz la tuya gratis en <b style={{ color: "#fff" }}>enlacelaboralrd.com/insignias</b></p>
    </div>
  );
}

export function BotonImagenInsignia({ i, className = "", texto = "Imagen" }: { i: Insignia; className?: string; texto?: string }) {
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
        await nav.share({ files: [archivo], text: `Gané la insignia de ${infoPrueba(i.prueba)?.nombre} en Enlace Laboral, nivel ${NIVEL_TXT[i.nivel]}. Se comprueba aquí: ${verificarUrl(i.ref)}` }).catch(() => undefined);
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
      <button type="button" onClick={crear} disabled={ocupado} aria-busy={ocupado} className={className}>
        {ocupado ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : texto !== "Imagen" && <ImageDown className="size-5" aria-hidden="true" />}{ocupado ? "Creando" : texto}
      </button>
      {pintar && typeof document !== "undefined" && createPortal(
        <div aria-hidden="true" style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }}>
          <div ref={nodo}><PiezaInsignia i={i} nombre={nombre} /></div>
        </div>,
        document.body,
      )}
    </>
  );
}
