import { useEffect, type RefObject } from "react";

/**
 * Video de fondo que no pesa hasta que hace falta. Lo usan el cierre del inicio y «Enlace animado» (/empleo-para-todos).
 *
 * - iPhone y Android solo reproducen solos los videos silenciados (atributo «muted» real) y con playsInline. React no escribe
 *   «muted» en el HTML, por eso se pone a mano antes de cargar.
 * - El video se pide después de que la página terminó de cargar y solo cuando la sección se acerca a la pantalla
 *   (la mayoría no llega al final). En celular, la versión liviana (960 px). Se pausa fuera de la vista.
 * - Con datos limitados, conexión lenta (2G/3G) o «reducir movimiento» no se baja el video: se queda la foto fija (27 KB).
 * - La foto también puede esperar: si viene en `data-poster`, se pide al acercarse.
 */
export function useVideoFondo(refVideo: RefObject<HTMLVideoElement | null>, video: string | undefined) {
  useEffect(() => {
    const v = refVideo.current;
    if (!v || !video) return;
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    const quieto = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-quieto");
    const chico = window.matchMedia?.("(max-width: 900px)").matches;
    const red = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const soloFoto = quieto || !!red?.saveData || /(^|-)(2g|3g)$/.test(red?.effectiveType ?? "");
    const foto = () => { const p = v.dataset["poster"]; if (p && !v.poster) v.poster = p; };
    const fuente = chico ? video.replace(/-1280\.mp4$/, "-960.mp4") : video;
    let pedido = false;
    let cargada = document.readyState === "complete";
    let cerca = false;
    let aLaVista = false;
    const reproducir = () => { if (aLaVista) void v.play().catch(() => undefined); };
    const pedir = () => { if (pedido) return; pedido = true; if (v.getAttribute("src") !== fuente) { v.src = fuente; v.load(); } };
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const intentar = () => { if (!soloFoto && cargada && cerca && !pedido) (ric ? ric(pedir, { timeout: 1200 }) : window.setTimeout(pedir, 300)); };
    const alCargar = () => { cargada = true; intentar(); };
    const llega = () => { cerca = true; foto(); intentar(); };
    if (!cargada) window.addEventListener("load", alCargar, { once: true });
    if (!soloFoto) v.addEventListener("canplay", reproducir);
    const soltar = () => { v.removeEventListener("canplay", reproducir); window.removeEventListener("load", alCargar); };
    if (typeof IntersectionObserver === "undefined") { aLaVista = true; llega(); return soltar; }
    const o = new IntersectionObserver(([en]) => { if (!en) return; aLaVista = en.isIntersecting; if (!pedido) return; if (aLaVista) reproducir(); else v.pause(); }, { rootMargin: "200px 0px" });
    // Avisa con tiempo (1.5 pantallas antes) para que el video ya esté listo al llegar.
    const oCerca = new IntersectionObserver(([en]) => { if (en?.isIntersecting) { llega(); oCerca.disconnect(); } }, { rootMargin: "150% 0px" });
    if (!soloFoto) o.observe(v);
    oCerca.observe(v);
    return () => { o.disconnect(); oCerca.disconnect(); soltar(); };
  }, [refVideo, video]);
}
