import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Building2, Calculator, FileText, Laptop, Lightbulb, MessageCircle, Mic, Search, ShieldCheck, Sparkles, UserRound, X } from "lucide-react";

import { useTotalVacantes, CANAL_WHATSAPP } from "@/lib/vacantes";
import { LOGO_BROCHE, LOGO_CABEZA, LOGO_CUERPO, LOGO_MALETIN, LOGO_VIEWBOX } from "@/components/site/logo-paths";

/** Páginas donde el robot no aparece (zonas de trabajo). */
const SIN_ROBOT = /^\/(admin|panel|auth|baja|renovar|centro-talento)/;

const fila = "nexa-item flex items-center gap-3 rounded-2xl bg-secondary px-3.5 py-2.5 text-sm font-bold text-foreground transition hover:bg-[#dbe6f6] hover:text-primary";
const icono = "size-[18px] shrink-0 text-cta";

/**
 * Estados de ánimo de Nexa. Todo se dibuja con SVG y CSS (transform y opacidad):
 * no hay imágenes, ni librerías, ni lienzo, así que no pesa ni gasta batería.
 */
type Modo = "normal" | "feliz" | "sorpresa" | "pensando" | "celebra" | "dormido" | "voltereta";

/** Puntos de una estrella de 5 picos, para los ojos de celebración. */
function estrella(cx: number, cy: number, r = 7.5, ri = 3.2) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const d = i % 2 ? ri : r;
    return `${(cx + Math.cos(a) * d).toFixed(1)},${(cy + Math.sin(a) * d).toFixed(1)}`;
  }).join(" ");
}
const ESTRELLA_I = estrella(48, 53);
const ESTRELLA_D = estrella(72, 53);

/** Mensaje de la burbuja según la página: se siente acompañado, no un anuncio genérico. */
function mensajeDePagina(ruta: string): string {
  if (ruta === "/") return "¿Buscas empleo o quieres publicar una vacante? Te ayudo.";
  if (ruta.startsWith("/vacantes")) return "¿Te ayudo a encontrar algo cerca de ti o desde casa?";
  if (ruta.startsWith("/cv")) return "Un CV claro abre puertas. Aquí estoy si te trabas.";
  if (ruta.startsWith("/herramientas")) return "Conocer tus números te da seguridad. ¿Te llevo a otra herramienta?";
  if (ruta.startsWith("/salarios")) return "Saber cuánto se paga te da fuerza para negociar.";
  if (ruta.startsWith("/empresas")) return "¿Vas a publicar una vacante? Es rápido y gratis.";
  if (ruta.startsWith("/blog") || ruta.startsWith("/recursos")) return "¿Buscas consejos para tu búsqueda? Tengo atajos para ti.";
  if (ruta.startsWith("/descubrir")) return "Desliza con calma: guarda las que te hagan ilusión.";
  if (ruta.startsWith("/jornadas")) return "Las ferias son una gran oportunidad. ¿Te ayudo con algo más?";
  return "¿Te ayudo a encontrar lo que buscas?";
}

function saludoDeHora(): string {
  const h = new Date().getHours();
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

const COLORES_CONFETI = ["#ffd84d", "#1d6ff2", "#8ec1ff", "#7ee2a8", "#ff9ccf", "#ffffff"];

/** Nexa: el robot de Enlace Laboral. Dibujo propio, con el logo en el pecho. */
function DibujoRobot({ ojos }: { ojos: React.Ref<SVGGElement> }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true" focusable="false" className="robot-dibujo block h-auto w-full overflow-visible">
      <defs>
        <linearGradient id={`rc-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a97ff" /><stop offset="1" stopColor="#1d6ff2" /></linearGradient>
        <linearGradient id={`rb-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d6ff2" /><stop offset="1" stopColor="#155fd4" /></linearGradient>
        <linearGradient id={`rv-${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset=".5" stopColor="#ffffff" stopOpacity=".55" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
        <clipPath id={`rp-${id}`}><rect x="28" y="33" width="64" height="44" rx="17" /></clipPath>
      </defs>
      <ellipse className="robot-sombra" cx="60" cy="145" rx="27" ry="4.5" fill="#0a2f5c" opacity="0.22" />
      <g className="robot-salto">
        <g className="robot-flota">
          {/* antena: emite una señal cuando Nexa habla */}
          <line x1="60" y1="26" x2="60" y2="11" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" />
          <line x1="60" y1="26" x2="60" y2="11" stroke="#0a2f5c" strokeWidth="3.6" strokeLinecap="round" />
          <circle className="robot-senal" cx="60" cy="8" r="6.5" fill="none" stroke="#ffd84d" strokeWidth="2" />
          <circle className="robot-antena" cx="60" cy="8" r="6.5" fill="#ffd84d" stroke="#ffffff" strokeWidth="2.5" />
          {/* brazo izquierdo: se levanta al celebrar */}
          <g className="robot-brazo-i"><rect x="20" y="96" width="12" height="28" rx="6" fill={`url(#rb-${id})`} stroke="#ffffff" strokeWidth="2.5" /></g>
          {/* brazo derecho: saluda */}
          <g className="robot-brazo"><rect x="88" y="96" width="12" height="28" rx="6" fill={`url(#rb-${id})`} stroke="#ffffff" strokeWidth="2.5" /></g>
          {/* cuerpo con el logo: la persona y el maletín se enlazan cuando se abre la ayuda */}
          <rect x="32" y="90" width="56" height="42" rx="17" fill={`url(#rb-${id})`} stroke="#ffffff" strokeWidth="2.5" />
          <rect x="42" y="98" width="36" height="26" rx="9" fill="#0a2f5c" />
          <svg x="47" y="102" width="26" height="20.5" viewBox={LOGO_VIEWBOX} overflow="visible">
            <g className="nexa-persona"><path fill="#ffffff" d={LOGO_CABEZA} /><path fill="#ffffff" d={LOGO_CUERPO} /></g>
            <g className="nexa-maletin"><path fill="#8ec1ff" d={LOGO_MALETIN} /></g>
            <path className="nexa-broche" fill="#8ec1ff" d={LOGO_BROCHE} />
          </svg>
          <circle className="nexa-pecho-luz" cx="60" cy="111" r="9" fill="none" stroke="#8ec1ff" strokeWidth="2" />
          {/* orejas */}
          <rect x="10" y="44" width="14" height="24" rx="7" fill="#0a2f5c" stroke="#ffffff" strokeWidth="2.5" />
          <rect x="96" y="44" width="14" height="24" rx="7" fill="#0a2f5c" stroke="#ffffff" strokeWidth="2.5" />
          {/* cabeza */}
          <rect x="19" y="24" width="82" height="62" rx="25" fill={`url(#rc-${id})`} stroke="#ffffff" strokeWidth="2.5" />
          <rect x="28" y="33" width="64" height="44" rx="17" fill="#0a2f5c" />
          {/* brillo de vidrio que cruza la pantalla de la cara de vez en cuando */}
          <g clipPath={`url(#rp-${id})`}><rect className="robot-reflejo" x="10" y="30" width="18" height="52" fill={`url(#rv-${id})`} /></g>
          <g className="robot-mirada">
            <g ref={ojos} className="robot-ojos">
              <g className="nexa-cara cara-normal">
                <rect className="robot-ojo" x="42" y="44" width="12" height="17" rx="6" fill="#8ec1ff" />
                <rect className="robot-ojo" x="66" y="44" width="12" height="17" rx="6" fill="#8ec1ff" />
                <path d="M52 67 Q60 73 68 67" fill="none" stroke="#8ec1ff" strokeWidth="3" strokeLinecap="round" />
              </g>
              <g className="nexa-cara cara-feliz" fill="none" stroke="#8ec1ff" strokeWidth="3.6" strokeLinecap="round">
                <path d="M42 56 Q48 46 54 56" /><path d="M66 56 Q72 46 78 56" />
                <path d="M50 64 Q60 75 70 64" strokeWidth="3" />
              </g>
              <g className="nexa-cara cara-sorpresa" fill="#8ec1ff">
                <circle cx="48" cy="52" r="7" /><circle cx="72" cy="52" r="7" />
                <circle cx="49.5" cy="50" r="2.2" fill="#ffffff" /><circle cx="73.5" cy="50" r="2.2" fill="#ffffff" />
                <ellipse cx="60" cy="69" rx="3.4" ry="4" />
              </g>
              <g className="nexa-cara cara-estrella">
                <polygon points={ESTRELLA_I} fill="#ffd84d" /><polygon points={ESTRELLA_D} fill="#ffd84d" />
                <path d="M49 64 Q60 77 71 64 Z" fill="#8ec1ff" />
              </g>
              <g className="nexa-cara cara-dormido" fill="none" stroke="#8ec1ff" strokeWidth="3" strokeLinecap="round">
                <path d="M42 55 Q48 59 54 55" /><path d="M66 55 Q72 59 78 55" />
                <path d="M56 68 H64" />
              </g>
            </g>
          </g>
          {/* Z de dormido */}
          <g className="robot-zzz" fill="#ffffff" fontWeight="900" fontFamily="Figtree, system-ui, sans-serif">
            <text className="zz zz1" x="96" y="26" fontSize="13">z</text>
            <text className="zz zz2" x="104" y="16" fontSize="10">z</text>
          </g>
        </g>
      </g>
    </svg>
  );
}

export function RobotNexa() {
  const navigate = useNavigate();
  const ruta = useRouterState({ select: (s) => s.location.pathname });
  // Solo el número (consulta liviana): antes Nexa bajaba todas las vacantes en cada página, incluso en el panel.
  const total = useTotalVacantes() ?? 0;
  const [visible, setVisible] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [burbuja, setBurbuja] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const ojos = useRef<SVGGElement>(null);
  const boton = useRef<HTMLButtonElement>(null);

  // Ánimo: un estado pasajero (sorpresa, celebra, voltereta) gana sobre los de fondo.
  const [pasajero, setPasajero] = useState<Modo | null>(null);
  const [feliz, setFeliz] = useState(false);
  const [pensando, setPensando] = useState(false);
  const [dormido, setDormido] = useState(false);
  const dormidoRef = useRef(false);
  const [enlaza, setEnlaza] = useState(0);
  const [confeti, setConfeti] = useState<{ x: number; y: number; n: number } | null>(null);
  const tPasajero = useRef<number | undefined>(undefined);
  const tBurbuja = useRef<number | undefined>(undefined);
  const toques = useRef<number[]>([]);

  const sentir = useCallback((m: Modo, ms: number) => {
    window.clearTimeout(tPasajero.current);
    setPasajero(m);
    tPasajero.current = window.setTimeout(() => setPasajero(null), ms);
  }, []);

  const decir = useCallback((msg: string, ms = 7400) => {
    window.clearTimeout(tBurbuja.current);
    setBurbuja(msg);
    tBurbuja.current = window.setTimeout(() => setBurbuja(null), ms);
  }, []);

  useEffect(() => () => { window.clearTimeout(tPasajero.current); window.clearTimeout(tBurbuja.current); }, []);

  const modo: Modo = pasajero ?? (abierto && pensando ? "pensando" : dormido && !abierto ? "dormido" : feliz ? "feliz" : "normal");

  // Llega después de la entrada del logo (si la hay) y se deja ver con calma.
  useEffect(() => {
    const html = document.documentElement;
    let t = 0;
    const mostrar = (ms: number) => { t = window.setTimeout(() => setVisible(true), ms); };
    if (html.getAttribute("data-entrada") === "1") {
      const mo = new MutationObserver(() => { if (!html.hasAttribute("data-entrada")) { mo.disconnect(); mostrar(500); } });
      mo.observe(html, { attributes: true, attributeFilter: ["data-entrada"] });
      return () => { mo.disconnect(); window.clearTimeout(t); };
    }
    mostrar(1200);
    return () => window.clearTimeout(t);
  }, []);

  // Saludo en burbuja: una sola vez por sesión, con un mensaje que depende de la página.
  // En la portada espera a que la persona pase el hero: antes tapaba los puntos de confianza en el celular.
  const enPortada = ruta === "/";
  useEffect(() => {
    // En /empresas no saluda: el globo tapaba «Sube tu flyer» en el celular.
    if (!visible || ruta === "/empresas") return;
    let ya = false;
    try { ya = sessionStorage.getItem("el_nexa_saludo") === "1"; } catch { /* sin almacenamiento */ }
    if (ya) return;
    let a = 0;
    const saludar = (espera: number) => {
      a = window.setTimeout(() => {
        decir(mensajeDePagina(ruta));
        sentir("feliz", 1400);
        try { sessionStorage.setItem("el_nexa_saludo", "1"); } catch { /* nada */ }
      }, espera);
    };
    if (!enPortada) { saludar(1600); return () => window.clearTimeout(a); }
    const pasoHero = () => window.scrollY > Math.max(700, window.innerHeight * 0.95);
    const alMover = () => { if (pasoHero()) { window.removeEventListener("scroll", alMover); saludar(900); } };
    if (pasoHero()) saludar(900); else window.addEventListener("scroll", alMover, { passive: true });
    return () => { window.removeEventListener("scroll", alMover); window.clearTimeout(a); };
    // Solo al aparecer: cambiar de página no repite el saludo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, enPortada]);

  // Los ojos siguen el cursor (o el último toque). Si el cursor pasa por un botón de «Aplicar», Nexa se alegra.
  useEffect(() => {
    if (!visible || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const mover = (e: PointerEvent) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const b = boton.current?.getBoundingClientRect();
        const o = ojos.current;
        if (!b || !o) return;
        const dx = e.clientX - (b.left + b.width / 2);
        const dy = e.clientY - (b.top + b.height * 0.35);
        const d = Math.max(1, Math.hypot(dx, dy));
        const f = Math.min(1, d / 220);
        o.style.transform = `translate(${(dx / d) * 4 * f}px, ${(dy / d) * 3 * f}px)`;
        const t = e.target as Element | null;
        setFeliz(!!t?.closest?.(".btn-aplicar, .robot"));
      });
    };
    window.addEventListener("pointermove", mover, { passive: true });
    return () => { window.removeEventListener("pointermove", mover); if (frame) window.cancelAnimationFrame(frame); };
  }, [visible]);

  // Si nadie toca nada por un rato, Nexa se queda dormido. Cualquier gesto lo despierta.
  useEffect(() => {
    if (!visible) return;
    let t = 0;
    let ultimo = 0;
    const despertar = () => {
      const ahora = Date.now();
      if (ahora - ultimo < 800) return;
      ultimo = ahora;
      if (dormidoRef.current) { dormidoRef.current = false; setDormido(false); sentir("sorpresa", 700); }
      window.clearTimeout(t);
      t = window.setTimeout(() => { dormidoRef.current = true; setDormido(true); }, 45000);
    };
    despertar();
    const ev = ["pointermove", "pointerdown", "keydown", "scroll", "touchstart"] as const;
    ev.forEach((n) => window.addEventListener(n, despertar, { passive: true }));
    return () => { window.clearTimeout(t); ev.forEach((n) => window.removeEventListener(n, despertar)); };
  }, [visible, sentir]);

  useEffect(() => {
    if (!abierto) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setAbierto(false); setPensando(false); boton.current?.focus(); } };
    window.addEventListener("keydown", esc);
    // Mientras Nexa está abierto, la página de atrás no se mueve (antes, al deslizar, el panel se perdía detrás del menú).
    const raiz = document.documentElement;
    const antes = raiz.style.overflow;
    raiz.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", esc); raiz.style.overflow = antes; };
  }, [abierto]);

  // Otros lugares del sitio pueden abrir a Nexa (por ejemplo, el botón «Hablar con Nexa»).
  useEffect(() => {
    const abrir = () => { setVisible(true); setBurbuja(null); setAbierto(true); setEnlaza((n) => n + 1); sentir("sorpresa", 900); };
    window.addEventListener("abrir-nexa", abrir);
    return () => window.removeEventListener("abrir-nexa", abrir);
  }, [sentir]);

  // Al aplicar a una vacante: confeti y una palabra de ánimo. Refuerza el paso que se acaba de dar.
  useEffect(() => {
    const celebrar = () => {
      const b = boton.current?.getBoundingClientRect();
      const x = b && b.width ? b.left + b.width / 2 : window.innerWidth / 2;
      const y = b && b.width ? b.top + b.height * 0.3 : window.innerHeight * 0.45;
      setConfeti({ x, y, n: Date.now() });
      window.setTimeout(() => setConfeti(null), 1900);
      sentir("celebra", 2600);
      decir("¡Eso! Cada aplicación te acerca a tu próximo empleo.", 6500);
    };
    window.addEventListener("nexa:celebrar", celebrar);
    return () => window.removeEventListener("nexa:celebrar", celebrar);
  }, [sentir, decir]);

  // Mientras la persona baja leyendo (celular y computadora), Nexa se aparta para no tapar las tarjetas; vuelve al subir o al parar.
  const [apartado, setApartado] = useState(false);
  useEffect(() => {
    let ultimo = window.scrollY;
    let quieto: number | undefined;
    const alMover = () => {
      const y = window.scrollY;
      setApartado(y > 160 && y > ultimo + 2);
      ultimo = y;
      window.clearTimeout(quieto);
      quieto = window.setTimeout(() => setApartado(false), 1200);
    };
    window.addEventListener("scroll", alMover, { passive: true });
    return () => { window.removeEventListener("scroll", alMover); window.clearTimeout(quieto); };
  }, []);

  if (!visible || SIN_ROBOT.test(ruta)) return null;

  // En celular, la página de una vacante ya tiene una barra fija con "Aplicar": el robot se oculta para no tapar contenido.
  const enVacante = /^\/(vacantes|empresa)\/[^/]+/.test(ruta);
  const cerrar = () => { setAbierto(false); setPensando(false); };
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    const q = texto.trim();
    if (!q) return;
    cerrar();
    setTexto("");
    void navigate({ to: "/vacantes", search: { q } });
  };

  const alTocar = () => {
    setBurbuja(null);
    // Tres toques seguidos: voltereta (un pequeño secreto para quien juega con Nexa).
    const ahora = Date.now();
    toques.current = [...toques.current.filter((t) => ahora - t < 900), ahora];
    if (toques.current.length >= 3) {
      toques.current = [];
      sentir("voltereta", 1100);
      decir("¡Jeje, me haces cosquillas!", 2600);
      return;
    }
    if (abierto) { cerrar(); return; }
    setAbierto(true);
    setEnlaza((n) => n + 1);
    sentir("sorpresa", 900);
  };

  const items: { el: React.ReactNode }[] = [
    { el: <Link to="/vacantes" search={{ experiencia: "Sin experiencia" }} onClick={cerrar} className={fila}><UserRound className={icono} aria-hidden="true" /> Encontrar mi primer empleo</Link> },
    { el: <Link to="/vacantes" search={{ modalidad: "Remoto" }} onClick={cerrar} className={fila}><Laptop className={icono} aria-hidden="true" /> Trabajar desde casa</Link> },
    { el: <Link to="/descubrir" onClick={cerrar} className={fila}><Search className={icono} aria-hidden="true" /> Descubrir empleos deslizando</Link> },
    { el: <Link to="/cv" onClick={cerrar} className={fila}><FileText className={icono} aria-hidden="true" /> Crear mi CV gratis</Link> },
    { el: <Link to="/entrevista" onClick={cerrar} className={fila}><Mic className={icono} aria-hidden="true" /> Prepararme para una entrevista</Link> },
    { el: <Link to="/herramientas/salario-neto" onClick={cerrar} className={fila}><Calculator className={icono} aria-hidden="true" /> Calcular cuánto me llega de sueldo</Link> },
    { el: <Link to="/empresas" onClick={cerrar} className={fila}><Building2 className={icono} aria-hidden="true" /> Publicar una vacante</Link> },
    { el: <Link to="/recursos" onClick={cerrar} className={fila}><Lightbulb className={icono} aria-hidden="true" /> Consejos para mi búsqueda</Link> },
    { el: <a href={CANAL_WHATSAPP} target="_blank" rel="noopener noreferrer" onClick={cerrar} className={`${fila} !bg-[#e9f8ef] hover:!bg-[#d9f1e2]`}><MessageCircle className="size-[18px] shrink-0 text-[#1fa855]" aria-hidden="true" /> Recibir vacantes por WhatsApp</a> },
  ];

  return (
    <>
      {/* Fondo que enfoca la atención en Nexa; tocarlo cierra el panel. */}
      {abierto && <div aria-hidden="true" onClick={cerrar} className="robot-velo no-print fixed inset-0 z-[65] bg-[#061a36]/45 backdrop-blur-[3px]" />}
      <div className={`nexa-flota no-print print:hidden fixed right-3 ${abierto ? "z-[70]" : "z-40"} flex flex-col items-end gap-2 transition-[transform,opacity] duration-300 sm:right-5 ${enVacante ? "hidden lg:flex lg:bottom-6" : "bottom-4 sm:bottom-6"} ${apartado && !abierto ? "pointer-events-none translate-x-[140%] opacity-0" : ""}`}>
        {abierto && (
          <div role="dialog" aria-label="Nexa, tu guía en Enlace Laboral" className="robot-panel flex max-h-[min(40rem,calc(100dvh-7.5rem))] w-[min(22rem,calc(100vw-1.5rem))] sm:max-h-[min(40rem,calc(100dvh-9rem))] flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_24px_60px_-20px_rgb(10_47_92/0.55)]">
            <div className="nexa-cabecera hero-dark relative flex shrink-0 items-center gap-3 overflow-hidden px-4 py-4">
              <span aria-hidden="true" className="robot-panel-brillo pointer-events-none absolute -right-10 -top-12 size-36 rounded-full bg-[#8ec1ff]/30 blur-2xl" />
              <span aria-hidden="true" className="relative grid size-11 shrink-0 place-items-center rounded-2xl bg-white/12 ring-1 ring-white/25">
                <svg viewBox="0 0 64 48" className="h-7 w-auto"><rect x="2" y="2" width="60" height="44" rx="16" fill="#0a2f5c" stroke="#8ec1ff" strokeWidth="3" /><rect className="robot-ojo" x="18" y="13" width="9" height="13" rx="4.5" fill="#8ec1ff" /><rect className="robot-ojo" x="37" y="13" width="9" height="13" rx="4.5" fill="#8ec1ff" /><path d="M25 33 Q32 38 39 33" fill="none" stroke="#8ec1ff" strokeWidth="3" strokeLinecap="round" /></svg>
                <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-[#3ddc84] ring-2 ring-[#0a2f5c]" />
              </span>
              <div className="relative min-w-0 flex-1">
                <p className="text-[15px] font-extrabold leading-tight">{saludoDeHora()}, soy Nexa</p>
                <p className="mt-0.5 text-[13px] leading-snug text-white/80">Te llevo directo a lo que necesitas.{total > 0 ? ` Hay ${total.toLocaleString("es-DO")} ${total === 1 ? "vacante activa" : "vacantes activas"} ahora.` : ""}</p>
              </div>
              <button type="button" onClick={cerrar} aria-label="Cerrar ayuda" className="relative grid size-9 shrink-0 place-items-center rounded-full bg-white/12 transition hover:rotate-90 hover:bg-white/25"><X className="size-4" /></button>
            </div>
            <div className="space-y-2 overflow-y-auto overscroll-contain p-3.5">
              <form onSubmit={buscar} className="nexa-item flex items-center gap-2 rounded-2xl border border-border bg-background py-1 pl-3.5 pr-1 focus-within:border-cta focus-within:ring-2 focus-within:ring-cta/30" style={{ "--i": 0 } as CSSProperties}>
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <input value={texto} onChange={(e) => setTexto(e.target.value)} onFocus={() => setPensando(true)} onBlur={() => setPensando(false)} placeholder="¿Qué puesto buscas?" aria-label="Puesto que buscas" className="h-10 w-full min-w-0 bg-transparent text-sm outline-none" />
                <button type="submit" className="btn-aplicar h-10 shrink-0 rounded-xl px-4 text-sm">Buscar</button>
              </form>
              <p className="nexa-item px-1 pt-1 text-xs font-bold text-muted-foreground" style={{ "--i": 1 } as CSSProperties}>¿Qué quieres hacer?</p>
              {items.map((it, i) => <div key={i} className="contents" style={{ "--i": i + 2 } as CSSProperties}>{it.el}</div>)}
              <p className="nexa-item flex items-start gap-2 rounded-2xl bg-[#fff8dc] px-3 py-2.5 text-xs leading-snug text-[#5c4700]" style={{ "--i": items.length + 2 } as CSSProperties}><ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> Ninguna empresa seria te cobra por entrevistarte o contratarte.</p>
              <p className="nexa-item flex items-center gap-2 px-1 pb-0.5 text-xs text-muted-foreground" style={{ "--i": items.length + 3 } as CSSProperties}><Sparkles className="size-3.5 shrink-0" aria-hidden="true" /> Próximamente: chat con IA para mejorar tu CV y practicar entrevistas.</p>
            </div>
          </div>
        )}
        {!abierto && burbuja && (
          <button key={burbuja} type="button" onClick={() => { setBurbuja(null); setAbierto(true); setEnlaza((n) => n + 1); sentir("sorpresa", 900); }} className="robot-burbuja relative mr-1 max-w-[15rem] rounded-2xl rounded-br-md bg-surface px-4 py-3 text-left text-sm font-bold leading-snug text-foreground shadow-[0_14px_34px_-14px_rgb(10_47_92/0.5)] ring-1 ring-border">
            {burbuja.split(" ").map((p, i) => <span key={i}><span className="nexa-palabra" style={{ "--i": i } as CSSProperties}>{p}</span> </span>)}
          </button>
        )}
        <div className="relative">
          {/* Haz de luz de la llegada: se dibuja una sola vez y desaparece. */}
          <span aria-hidden="true" className="nexa-haz pointer-events-none absolute inset-x-1 -top-24 bottom-0 rounded-full" />
          <span aria-hidden="true" className="nexa-aura pointer-events-none absolute inset-0 rounded-full" />
          <button
            ref={boton}
            type="button"
            onClick={alTocar}
            aria-label={abierto ? "Cerrar ayuda de Nexa" : "Abrir ayuda de Nexa"}
            aria-expanded={abierto}
            data-modo={modo}
            data-habla={burbuja ? "1" : undefined}
            data-enlaza={enlaza % 2 ? "a" : enlaza ? "b" : undefined}
            className={`robot relative ${abierto ? "robot-abierto" : ""} w-14 cursor-pointer rounded-full outline-offset-4 sm:w-[4.5rem] xl:w-[5.25rem]`}
          >
            <DibujoRobot ojos={ojos} />
          </button>
        </div>
      </div>
      {confeti && (
        <div key={confeti.n} aria-hidden="true" className="nexa-confeti pointer-events-none fixed z-[110]" style={{ left: confeti.x, top: confeti.y }}>
          {Array.from({ length: 18 }, (_, i) => {
            const a = (Math.PI * 2 * i) / 18 + (i % 3) * 0.2;
            const d = 70 + ((i * 37) % 60);
            return (
              <span
                key={i}
                style={{ "--x": `${Math.cos(a) * d}px`, "--y": `${Math.sin(a) * d - 40}px`, "--r": `${(i * 77) % 360}deg`, "--d": `${(i % 5) * 40}ms`, background: COLORES_CONFETI[i % COLORES_CONFETI.length], borderRadius: i % 3 === 0 ? "9999px" : "2px" } as CSSProperties}
              />
            );
          })}
        </div>
      )}
    </>
  );
}
