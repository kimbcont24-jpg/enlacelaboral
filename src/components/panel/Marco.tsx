import type { ComponentType, MouseEvent, ReactNode } from "react";
import { Accessibility, BadgeCheck, Bell, BellRing, Briefcase, Building2, ChevronDown, ExternalLink, Home, LogOut, MessageSquareText, MoreHorizontal, Plus, Search, UserSearch, Users, UsersRound } from "lucide-react";

import { btnPrimario, Esqueleto, Menu } from "@/components/panel/comun";
import { PRINCIPAL, usePanel, type Principal, type Seccion } from "@/components/panel/contexto";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { LogoHorizontal } from "@/components/site/Logo";
import { abrirAccesibilidad } from "@/lib/accesibilidad";

const MENU: { id: Principal & Seccion; t: string; I: ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: "inicio", t: "Inicio", I: Home },
  { id: "candidatos", t: "Candidatos", I: Users },
  { id: "vacantes", t: "Vacantes", I: Briefcase },
  { id: "talento", t: "Buscar talento", I: UserSearch },
  { id: "empresa", t: "Mi empresa", I: Building2 },
];

const Espera = ({ n, className = "" }: { n: number; className?: string }) => (n > 0 ? <span className={`min-w-6 rounded-full bg-[#ffd84d] px-1.5 text-center text-[13px] font-extrabold leading-6 tabular-nums text-[#3d2f00] ${className}`}>{n > 99 ? "99+" : n}<span className="sr-only"> por revisar</span></span> : null);

/**
 * El marco del panel: una sola barra azul arriba con cinco secciones (en celular, abajo).
 * `fijo`: la pantalla de Candidatos usa todo el alto y se mueve por dentro, como un correo.
 */
export function Marco({ seccion, porRevisar, fijo, onBuscar, onSalir, children }: { seccion: Seccion; porRevisar: number; fijo: boolean; onBuscar: () => void; onSalir: () => void; children: ReactNode }) {
  const p = usePanel();
  const activa = PRINCIPAL[seccion];
  // Enlaces de verdad: se pueden abrir en otra pestaña; con un clic normal no recargan la página.
  const enlace = (s: Seccion) => ({
    href: p.enlace(s),
    onClick: (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); p.ir(s); },
  });
  const avisosOn = p.avisos === "activo";

  return (
    <div className={`pnl ${p.demo ? "pnl-demo" : ""} min-h-screen bg-background text-foreground print:bg-white ${fijo ? "lg:flex lg:h-dvh lg:flex-col lg:overflow-hidden" : ""}`}>
      {p.demo && <BandaDemo />}

      {/* Computadora */}
      <header className="sticky top-0 z-40 hidden shrink-0 bg-[#0a2f5c] text-white print:!hidden lg:block">
        <div className="mx-auto flex h-16 max-w-[82rem] items-center gap-3 px-6">
          <a {...enlace("inicio")} aria-label="Inicio del panel" className="shrink-0 rounded-lg"><LogoHorizontal invertido className="text-[17px] xl:text-[19px]" /></a>
          <nav aria-label="Panel" className="flex h-full xl:ml-3">
            {MENU.map((m) => {
              const si = activa === m.id;
              return (
                <a key={m.id} {...enlace(m.id)} aria-current={si ? "page" : undefined} className={`relative flex items-center gap-2 whitespace-nowrap px-2.5 text-[15px] font-semibold transition-colors after:absolute after:inset-x-2 xl:px-3.5 xl:after:inset-x-3 after:bottom-0 after:h-1 after:rounded-t-full ${si ? "text-white after:bg-white" : "text-white/75 hover:text-white"}`}>
                  {m.t}{m.id === "candidatos" && <Espera n={porRevisar} />}
                </a>
              );
            })}
          </nav>
          <span className="flex-1" />
          <button type="button" onClick={onBuscar} title="Buscar (Ctrl + K)" aria-label="Buscar candidatos, vacantes o secciones" className="flex h-11 items-center gap-2.5 rounded-xl px-3 text-[15px] text-white/80 transition-colors hover:bg-white/10 hover:text-white xl:w-52 xl:bg-white/10"><Search className="size-5" aria-hidden="true" /><span className="hidden xl:inline">Buscar</span></button>
          <a {...enlace("publicar")} aria-current={activa === "publicar" ? "page" : undefined} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-[15px] font-bold text-[#0a2f5c] transition-colors hover:bg-[#dbe8fd]"><Plus className="size-5" aria-hidden="true" /> <span>Publicar<span className="hidden xl:inline"> vacante</span></span></a>
          <Menu
            etiqueta="Tu cuenta"
            claseBoton="flex h-11 items-center gap-1.5 rounded-xl pl-1 pr-1.5 hover:bg-white/10"
            boton={<><EmpresaAvatar nombre={p.empresa.nombre} claro className="size-9 text-base" /><ChevronDown className="size-4 text-white/80" aria-hidden="true" /></>}
            arriba={<div className="px-3 py-2"><p className="font-extrabold leading-snug">{p.empresa.nombre}</p><p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">{p.empresa.verificada ? <><BadgeCheck className="size-4 text-success" aria-hidden="true" /> Empresa verificada</> : "Verificación en curso"}</p></div>}
            grupos={[
              [{ t: "Mi empresa", I: Building2, f: () => p.ir("empresa") }, { t: "Equipo", I: UsersRound, f: () => p.ir("equipo") }, { t: "Mensajes a candidatos", I: MessageSquareText, f: () => p.ir("mensajes") }],
              [...(p.avisos === "no_soporta" ? [] : [{ t: avisosOn ? "Avisos activos aquí" : "Avisarme cuando alguien aplique", I: avisosOn ? BellRing : Bell, f: () => void p.pedirAvisos() }]), { t: "Accesibilidad", d: "Letra más grande y contraste", I: Accessibility, f: abrirAccesibilidad }, { t: "Ver mi página", d: "Como la ven los candidatos", I: ExternalLink, href: p.demo ? "/empresas-claras" : `/empresa/${p.empresa.perfil_slug ?? p.empresa.id}` }],
              [{ t: p.demo ? "Salir de la demo" : "Salir", I: LogOut, f: onSalir }],
            ]}
          />
        </div>
      </header>

      {/* Celular: arriba, quién eres y el buscador */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-[#0a2f5c] px-4 text-white print:!hidden lg:hidden">
        <EmpresaAvatar nombre={p.empresa.nombre} claro className="size-9 text-base" />
        <p className="min-w-0 flex-1 truncate font-extrabold">{p.empresa.nombre}</p>
        <button type="button" onClick={onBuscar} aria-label="Buscar" className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-white/10"><Search className="size-5" /></button>
      </header>

      <main className={`mx-auto w-full max-w-[82rem] px-4 pb-32 pt-5 print:max-w-none print:p-0 sm:px-6 lg:pt-7 ${fijo ? "lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:pb-5" : "lg:pb-20"}`}>{children}</main>

      {/* Celular: abajo, lo que más se usa */}
      <nav aria-label="Panel" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] print:!hidden lg:hidden">
        {([MENU[0]!, MENU[1]!, { id: "publicar" as const, t: "Publicar", I: Plus }, MENU[2]!, { id: "mas" as const, t: "Más", I: MoreHorizontal }]).map((m) => {
          const si = activa === m.id || (m.id === "mas" && (activa === "talento" || activa === "empresa"));
          const publicar = m.id === "publicar";
          return (
            <a key={m.id} {...enlace(m.id)} aria-current={si ? "page" : undefined} className={`relative flex min-h-16 flex-col items-center justify-end gap-0.5 pb-2 text-[13px] font-semibold leading-tight ${si ? "text-[#1557c4]" : "text-muted-foreground"}`}>
              <span className="grid h-9 place-items-center">{publicar ? <span className="grid size-9 place-items-center rounded-full bg-[#1d6ff2] text-white"><m.I className="size-5" strokeWidth={2.6} /></span> : <m.I className="size-6" strokeWidth={si ? 2.4 : 2} />}</span>
              {m.t}
              {m.id === "candidatos" && <Espera n={porRevisar} className="absolute left-1/2 top-0.5 ml-2 ring-2 ring-surface" />}
            </a>
          );
        })}
      </nav>
    </div>
  );
}

/** Empresa de ejemplo: se dice siempre, y se ofrece crear la propia. */
function BandaDemo() {
  return (
    <div className="shrink-0 bg-[#ffd84d] px-4 py-2 text-[#3d2f00] print:!hidden sm:px-6">
      <div className="mx-auto flex max-w-[79rem] items-center justify-between gap-x-4">
        <p className="text-sm leading-snug sm:text-[15px]"><strong>Empresa de ejemplo.</strong> <span className="hidden sm:inline">Toca todo con confianza: nada se guarda ni se envía.</span><span className="block sm:hidden">Nada se guarda ni se envía.</span></p>
        <a href="/auth?modo=registro" className="inline-flex min-h-10 shrink-0 items-center rounded-lg bg-[#0a2f5c] px-3.5 text-[15px] font-bold text-white hover:bg-[#123f78] sm:px-4">Crear mi cuenta<span className="hidden sm:inline">&nbsp;gratis</span></a>
      </div>
    </div>
  );
}

/** Lo que se ve el instante antes de que lleguen los datos (y si no hay internet). */
export function MarcoCargando({ error, onReintentar }: { error?: boolean; onReintentar?: () => void }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-14 items-center bg-[#0a2f5c] px-4 lg:h-16"><div className="mx-auto w-full max-w-[79rem]"><LogoHorizontal invertido className="text-[19px]" /></div></div>
      <div className="mx-auto max-w-[82rem] px-4 pt-7 sm:px-6">
        {error ? (
          <div className="mx-auto mt-16 max-w-md text-center">
            <h1 className="text-2xl font-extrabold">No pudimos cargar tu panel</h1>
            <p className="mt-2 text-muted-foreground">Tus datos están a salvo. Revisa tu internet y vuelve a intentar.</p>
            <button type="button" onClick={onReintentar} className={`${btnPrimario} mt-5`}>Intentar otra vez</button>
          </div>
        ) : <Esqueleto />}
      </div>
    </div>
  );
}
