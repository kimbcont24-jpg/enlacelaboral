import { useEffect, useState } from "react";
import { Link, useLocation, type LinkProps } from "@tanstack/react-router";

import { AvisoGlobal } from "@/components/site/AvisoGlobal";
import { Logo } from "@/components/site/Logo";
import { useEsAdmin } from "@/components/site/AdminAcciones";
import { useGuardados } from "@/lib/guardados";
import { ArrowRight, Bookmark, ChevronDown, Menu, Search, Sparkles, X } from "lucide-react";
import { useTotalVacantes } from "@/lib/vacantes";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

// Orden del menú principal (pedido de Kim, 21 nov 2026): Empleos · Publica tu vacante · Mi CV · Empresas · Alianzas · Ferias de empleo.
// «Empresas» es el directorio de empresas contratando; «Publica tu vacante» es la página para reclutadores (/empresas).
const PRINCIPALES: string[] = ["/vacantes", "/empresas", "/cv", "/empresas-contratando", "/alianzas", "/jornadas"];
const nav = [
  { to: "/vacantes", label: "Empleos" },
  { to: "/empresas", label: "Publica tu vacante" },
  { to: "/cv", label: "Mi CV" },
  { to: "/empresas-contratando", label: "Empresas" },
  { to: "/alianzas", label: "Alianzas" },
  { to: "/jornadas", label: "Ferias de empleo", corto: "Ferias" },
  // «Más», en tres grupos para escanear de un vistazo (29 nov 2026): Busca · Calcula · Aprende.
  { to: "/banco-de-talento", label: "Banco de Talento", grupo: "Busca" },
  { to: "/descubrir", label: "Descubrir deslizando", grupo: "Busca" },
  { to: "/explorar", label: "Mapa del empleo", grupo: "Busca" },
  { to: "/empleo-para-todos", label: "Empleo para todos", grupo: "Busca" },
  { to: "/empresas-claras", label: "Empresas que publican claro", grupo: "Busca" },
  { to: "/salarios", label: "Salarios", grupo: "Calcula" },
  { to: "/observatorio", label: "Observatorio", grupo: "Calcula" },
  { to: "/herramientas", label: "Calculadoras y herramientas", grupo: "Calcula" },
  { to: "/entrevista", label: "Prepárate para tu entrevista", grupo: "Aprende" },
  { to: "/recursos", label: "Consejos", grupo: "Aprende" },
  { to: "/blog", label: "Blog", grupo: "Aprende" },
  { to: "/insignias", label: "Insignias", grupo: "Aprende" },
  // { to: "/impulso", label: "Impulso" }, // oculto temporalmente — no cobrar por ahora
] as { to: NonNullable<LinkProps["to"]>; label: string; corto?: string; grupo?: "Busca" | "Calcula" | "Aprende" }[];
const GRUPOS = ["Busca", "Calcula", "Aprende"] as const;

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const admin = useEsAdmin();
  // Empresas con sesión abierta van directo a su panel.
  const [conSesion, setConSesion] = useState(false);
  useEffect(() => {
    // Solo las empresas ven "Mi panel"; un candidato con cuenta sigue viendo el sitio normal.
    const revisar = async (uid: string | undefined) => {
      if (!uid) return setConSesion(false);
      const { data: ses } = await supabase.auth.getSession();
      const tipo = (ses.session?.user.user_metadata as { tipo?: string } | undefined)?.tipo;
      const { data: dueno } = await supabase.rpc("mi_dueno");
      setConSesion(!!dueno || tipo === "empresa" || tipo === "equipo");
    };
    void supabase.auth.getSession().then(({ data }) => revisar(data.session?.user.id));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { void revisar(s?.user.id); });
    return () => data.subscription.unsubscribe();
  }, []);
  const { ids } = useGuardados();
  useEffect(() => {
    // Con margen: al encogerse la barra la página se mueve unos píxeles y, sin margen, entraba y salía sola.
    const onScroll = () => { const y = window.scrollY; setScrolled((antes) => (y > 24 ? true : y < 8 ? false : antes)); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [menu, setMenu] = useState(false);
  const total = useTotalVacantes();
  const { pathname } = useLocation();
  const enVacantes = pathname === "/vacantes" || pathname === "/vacantes/";
  // Celular: la franja de empleos se esconde al bajar y vuelve al subir (no estorba al leer).
  // Va encima de la página (no ocupa alto): si empujara el contenido, el propio movimiento
  // contaba como «subir» o «bajar» y la franja se quedaba parpadeando.
  // En la portada el hero ya trae su buscador: la franja solo aparece después de pasarlo (no dos buscadores seguidos).
  const enPortada = pathname === "/";
  const [franja, setFranja] = useState(!enPortada);
  useEffect(() => {
    let ancla = window.scrollY;
    const onScroll = () => {
      const tope = document.documentElement.scrollHeight - window.innerHeight;
      // Sin contar el rebote del celular al llegar arriba o al final de la página.
      const y = Math.min(Math.max(window.scrollY, 0), Math.max(tope, 0));
      if (enPortada && y < 620) { setFranja(false); ancla = y; return; }
      if (!enPortada && y < 120) { setFranja(true); ancla = y; return; }
      // Hace falta un gesto claro (no un temblor del dedo) para cambiar.
      if (y > ancla + 24) { setFranja(false); ancla = y; }
      else if (y < ancla - 24) { setFranja(true); ancla = y; }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enPortada]);
  useEffect(() => {
    if (!menu) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    const fuera = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest("nav")) setMenu(false); };
    document.addEventListener("keydown", tecla);
    document.addEventListener("pointerdown", fuera);
    return () => { document.removeEventListener("keydown", tecla); document.removeEventListener("pointerdown", fuera); };
  }, [menu]);
  const cuenta = admin ? { to: "/admin" as const, t: "Mi panel" } : conSesion ? { to: "/panel" as const, t: "Mi panel" } : null;

  return (
    <>
    <AvisoGlobal />
    <nav className={cn("sticky top-0 z-50 flex flex-wrap items-center justify-between gap-x-3 border-b px-4 transition-all duration-500 sm:px-6", scrolled || menu ? "border-border/80 bg-surface/90 py-3 shadow-[var(--shadow-soft)] backdrop-blur-md" : "border-transparent bg-surface py-4")}>
      <Logo cabecera />
      <div className="hidden items-center gap-0.5 whitespace-nowrap text-[14px] font-semibold lg:flex 2xl:gap-1 2xl:text-[15px]">
        {nav.filter((item) => PRINCIPALES.includes(item.to)).map((item) => (
          item.to === "/vacantes" ? (
            // «Empleos» es la puerta principal del sitio: destaca sin competir con «Publicar vacante».
            <Link key={item.to} to={item.to} className="mr-1 inline-flex items-center gap-1.5 rounded-full bg-[#1d6ff2]/10 px-3 py-2 font-bold text-[#1557c4] ring-1 ring-[#1d6ff2]/30 transition-all hover:bg-[#1d6ff2]/15 hover:ring-[#1d6ff2]/50 xl:px-4" activeProps={{ className: "!bg-[#1d6ff2] !text-white !ring-[#1d6ff2]" }}>
              <Search className="size-4" aria-hidden="true" /> {item.label}
              {total !== null && total > 0 && <span className="ml-0.5 rounded-full bg-[#1d6ff2] px-2 py-0.5 text-[11px] font-bold tabular-nums leading-none text-white in-data-[status=active]:bg-white in-data-[status=active]:text-[#1557c4]">{total.toLocaleString("es-DO")}</span>}
            </Link>
          ) : (
          // En pantallas medianas (1024–1279 px) «Publica tu vacante» se esconde porque el botón azul de la derecha lleva al mismo lugar.
          <Link key={item.to} to={item.to} className={cn("rounded-full px-2.5 py-2 transition-colors hover:bg-secondary hover:text-primary 2xl:px-3", item.to === "/empresas" && "hidden xl:inline-block")} activeProps={{ className: "bg-secondary text-primary" }}>{"corto" in item && item.corto ? <><span className="xl:hidden">{item.corto}</span><span className="hidden xl:inline">{item.label}</span></> : item.label}</Link>
          )
        ))}
        <details className="group relative">
          <summary className="flex cursor-pointer list-none items-center gap-1 rounded-full px-2.5 py-2 transition-colors hover:bg-secondary hover:text-primary [&::-webkit-details-marker]:hidden">Más <span aria-hidden="true" className="size-1.5 rounded-full bg-[#ff5c8a]" /><ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
          <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-border bg-surface py-1.5 shadow-xl">
            {GRUPOS.map((g, i) => (
              <div key={g} className={i ? "mt-1 border-t border-border pt-1" : ""}>
                <p className="px-4 pb-0.5 pt-2 text-[10px] font-extrabold uppercase tracking-[.14em] text-muted-foreground">{g}</p>
                {nav.filter((item) => item.grupo === g).map((item) => <Link key={item.to} to={item.to} onClick={(e) => (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open")} className="block px-4 py-2 hover:bg-secondary hover:text-primary" activeProps={{ className: "text-primary" }}>{item.label}{item.to === "/banco-de-talento" && <span className="ml-2 rounded-full bg-[#ffd84d] px-1.5 py-0.5 align-[1px] text-[10px] font-extrabold uppercase text-[#071a3d]">Nuevo</span>}</Link>)}
              </div>
            ))}
          </div>
        </details>
        <Link to="/guardadas" aria-label="Mi búsqueda: guardadas y aplicaciones" title="Mi búsqueda" className="relative ml-1 grid size-10 place-items-center rounded-full transition-colors hover:bg-secondary hover:text-primary" activeProps={{ className: "bg-secondary text-primary" }}><Bookmark className="size-[18px]" aria-hidden="true" />{ids.length > 0 && <span className="absolute -right-0.5 -top-0.5 rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">{ids.length}</span>}</Link>
        {cuenta ? (
          <Link to={cuenta.to} className="ml-1 rounded-full bg-foreground px-4 py-2.5 2xl:ml-2 2xl:px-5 text-background hover:bg-primary">{cuenta.t}</Link>
        ) : (
          <Link to="/empresas" className="btn-aplicar ml-1 rounded-full px-4 py-2.5 2xl:ml-2 2xl:px-5">Publicar vacante</Link>
        )}
      </div>
      <div className="flex items-center gap-2 lg:hidden">
        <Link to="/guardadas" aria-label="Vacantes guardadas" className="relative grid size-10 place-items-center rounded-full border border-border"><Bookmark className="size-4" />{ids.length > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">{ids.length}</span>}</Link>
        <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-controls="menu-movil" aria-label={menu ? "Cerrar menú" : "Abrir menú"} className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
          {menu ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {!enVacantes && !menu && (
        <div className="pointer-events-none absolute inset-x-0 top-full overflow-hidden pb-4 lg:hidden" aria-hidden={!franja}>
          <div className={cn("border-b px-4 pb-3 transition-[transform,opacity] duration-300 ease-out sm:px-6", "bg-surface", scrolled ? "border-border/80 shadow-[var(--shadow-soft)]" : "border-transparent", franja ? "pointer-events-auto translate-y-0 opacity-100" : "-translate-y-full opacity-0")}>
          <Link to="/vacantes" tabIndex={franja ? 0 : -1} className="flex h-11 items-center gap-2.5 rounded-xl border border-[#1d6ff2]/30 bg-[#1d6ff2]/[0.07] pl-3.5 pr-1.5 text-[15px] font-semibold text-[#1557c4] active:scale-[0.99]">
            <Search className="size-[18px] shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{total ? <>Ver <strong className="font-extrabold">{total.toLocaleString("es-DO")}</strong> empleos abiertos</> : "Buscar empleos"}</span>
            <span aria-hidden="true" className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[#1d6ff2] px-3 text-sm font-bold text-white">Ver <ArrowRight className="size-3.5" aria-hidden="true" /></span>
          </Link>
          </div>
        </div>
      )}
      {menu && (
        <>
          <div id="menu-movil" className="menu-baja absolute inset-x-0 top-full z-50 border-b border-border bg-surface px-4 pb-5 pt-2 shadow-xl sm:px-6 lg:hidden">
            <Link to="/guardadas" onClick={() => setMenu(false)} className="mb-2 flex items-center gap-3 rounded-xl bg-secondary px-4 py-3 font-bold text-primary"><Bookmark className="size-4" /> Mi búsqueda <span className="ml-auto text-xs font-semibold text-muted-foreground">guardadas y aplicaciones</span></Link>
            <a href="/banco-de-talento?o=menu" onClick={() => setMenu(false)} className="mb-2 flex items-center gap-3 rounded-xl bg-[#ffd84d] px-4 py-3 font-extrabold text-[#071a3d]"><Sparkles className="size-4 shrink-0" aria-hidden="true" /> <span className="whitespace-nowrap">Banco de Talento</span> <span className="ml-auto rounded-full bg-[#071a3d] px-2 py-0.5 text-[11px] font-bold text-[#ffd84d]">Gratis · 1 min</span></a>
            <ul className="grid grid-cols-2 gap-1.5">
              {nav.filter((item) => !item.grupo).map((item) => (
                <li key={item.to}>{item.to === "/vacantes" ? (
                  <Link to={item.to} onClick={() => setMenu(false)} className="flex items-center gap-2 rounded-xl bg-[#1d6ff2]/10 px-4 py-3 text-[15px] font-bold text-[#1557c4] ring-1 ring-[#1d6ff2]/30" activeProps={{ className: "!bg-[#1d6ff2] !text-white" }}><Search className="size-4" aria-hidden="true" /> {item.label}{total ? <span className="ml-auto text-xs font-bold tabular-nums opacity-80">{total.toLocaleString("es-DO")}</span> : null}</Link>
                ) : (
                  <Link to={item.to} onClick={() => setMenu(false)} className="block rounded-xl px-4 py-3 text-[15px] font-semibold hover:bg-secondary" activeProps={{ className: "bg-secondary text-primary" }}>{item.label}</Link>
                )}</li>
              ))}
            </ul>
            {GRUPOS.map((g) => (
              <div key={g} className="mt-3">
                <p className="px-1 text-[10px] font-extrabold uppercase tracking-[.14em] text-muted-foreground">{g}</p>
                <ul className="mt-1 grid grid-cols-2 gap-1">
                  {nav.filter((item) => item.grupo === g).map((item) => <li key={item.to}><Link to={item.to} onClick={() => setMenu(false)} className="block rounded-xl px-4 py-2.5 text-[14px] font-semibold hover:bg-secondary" activeProps={{ className: "bg-secondary text-primary" }}>{item.label}</Link></li>)}
                </ul>
              </div>
            ))}
            <div className="mt-3 grid gap-2">
              {cuenta ? <Link to={cuenta.to} onClick={() => setMenu(false)} className="grid h-12 place-items-center rounded-xl bg-foreground font-bold text-background">{cuenta.t}</Link>
                : <Link to="/empresas" onClick={() => setMenu(false)} className="btn-aplicar grid h-12 place-items-center rounded-xl">Publicar vacante gratis</Link>}
            </div>
          </div>
        </>
      )}
    </nav>
    {/* Hueco para la franja de empleos; en la portada no hace falta porque la franja sale después del hero. */}
    {!enVacantes && !enPortada && <div className="h-14 bg-surface lg:hidden" aria-hidden="true" />}
    </>
  );
}
