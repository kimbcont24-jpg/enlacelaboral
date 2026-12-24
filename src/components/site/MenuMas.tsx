import { useEffect, useRef } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";

import { DEL_MENU, GRUPOS_MAS, RUTAS_MAS, SECCIONES_ENLACE } from "@/lib/menu-sitio";
import { cn } from "@/lib/utils";

/**
 * «Más» en computadora (rediseño 19 dic 2026).
 * Antes: una sola columna de 22 enlaces de texto (las secciones nuevas se perdían en «Busca»).
 * Ahora: un panel en tres bloques, igual de ordenado que el menú del celular:
 *  1. Secciones Enlace (sector y nivel) como tarjetas con su color e ícono, arriba porque son lo nuevo.
 *  2. Busca · Calcula · Aprende en tres columnas con íconos.
 *  3. Franja amarilla del Banco de Talento.
 * Arriba del todo, Empresas · Ferias · Alianzas, que antes iban sueltas en el menú (24 dic 2026).
 * Se cierra al elegir, al hacer clic fuera, con Escape o al cambiar de página.
 */
export function MenuMas() {
  const ref = useRef<HTMLDetailsElement>(null);
  const { pathname } = useLocation();
  const activo = RUTAS_MAS.some((r) => pathname.startsWith(r));
  const cerrar = () => ref.current?.removeAttribute("open");

  useEffect(() => {
    const fuera = (e: PointerEvent) => { if (ref.current?.open && !ref.current.contains(e.target as Node)) cerrar(); };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape" && ref.current?.open) { cerrar(); ref.current.querySelector("summary")?.focus(); }
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", tecla); };
  }, []);
  useEffect(() => { cerrar(); }, [pathname]);

  return (
    <details ref={ref} className="group relative">
      <summary className={cn("flex cursor-pointer list-none items-center gap-1 rounded-full px-2.5 py-2 transition-colors hover:bg-secondary hover:text-primary group-open:bg-secondary group-open:text-primary [&::-webkit-details-marker]:hidden", activo && "bg-secondary text-primary")}>
        Más <span aria-hidden="true" className="size-1.5 rounded-full bg-[#ff5c8a]" /><ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>

      <div className="menu-mas absolute right-0 top-full z-50 mt-2 w-[min(44rem,calc(100vw-2rem))] max-h-[calc(100dvh-7.5rem)] origin-top-right overflow-y-auto overflow-x-hidden overscroll-contain rounded-3xl border border-border bg-surface shadow-[0_24px_60px_-20px_rgb(7_26_61/.35)]">
        {/* Lo que antes iba suelto en el menú */}
        <ul className="grid grid-cols-3 gap-1 border-b border-border px-3 py-2.5">
          {DEL_MENU.map((o) => (
            <li key={o.to}>
              <Link to={o.to} onClick={cerrar} className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-[14px] font-bold text-foreground transition-colors hover:bg-secondary hover:text-primary" activeProps={{ className: "bg-secondary text-primary" }}>
                <o.icono className="size-[18px] shrink-0 text-primary" aria-hidden="true" /> {o.label}
              </Link>
            </li>
          ))}
        </ul>

        {/* 1. Secciones Enlace */}
        <div className="bg-gradient-to-b from-[#f3f7ff] to-surface px-5 pb-4 pt-4">
          <div className="mb-2.5 flex items-baseline justify-between">
            <p className="text-[11px] font-extrabold uppercase tracking-[.14em] text-[#0a2f5c]">{SECCIONES_ENLACE.titulo}</p>
            <p className="text-[12px] font-medium text-muted-foreground">{SECCIONES_ENLACE.linea}</p>
          </div>
          <ul className="grid grid-cols-3 gap-2">
            {SECCIONES_ENLACE.opciones.map((o) => (
              <li key={o.to}>
                <Link to={o.to} onClick={cerrar}
                  className="group/s flex h-full items-center gap-2.5 rounded-2xl border border-border bg-surface p-2.5 transition-all hover:-translate-y-0.5 hover:border-transparent hover:shadow-[0_10px_24px_-14px_rgb(7_26_61/.45)]"
                  activeProps={{ className: "!border-primary/40 ring-2 ring-primary/15" }}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl transition-transform group-hover/s:scale-105" style={{ background: o.fondo, color: o.color }}>
                    <o.icono className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">Enlace</span>
                    <span className="block truncate text-[14px] font-extrabold text-foreground">{o.corto}</span>
                    <span className="block truncate text-[11.5px] font-medium text-muted-foreground">{o.linea}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* 2. Busca · Calcula · Aprende */}
        <div className="grid grid-cols-3 gap-1 border-t border-border px-3 py-3">
          {GRUPOS_MAS.map((g) => (
            <div key={g.id} className="min-w-0">
              <p className="flex items-center gap-2 px-2 pb-1.5 pt-1 text-[11px] font-extrabold uppercase tracking-[.14em]" style={{ color: g.color }}>
                <span className="grid size-6 place-items-center rounded-lg" style={{ background: g.fondo }}><g.icono className="size-3.5" aria-hidden="true" /></span>
                {g.titulo}
              </p>
              <ul>
                {g.opciones.map((o) => (
                  <li key={o.to}>
                    <Link to={o.to} onClick={cerrar}
                      className="flex items-center gap-2.5 rounded-xl px-2 py-[7px] text-[13.5px] font-semibold text-foreground transition-colors hover:bg-secondary hover:text-primary"
                      activeProps={{ className: "bg-secondary text-primary" }}>
                      <o.icono className="size-4 shrink-0 opacity-80" style={{ color: g.color }} aria-hidden="true" />
                      <span className="min-w-0 truncate">{o.label}</span>
                      {o.nuevo && <span className="ml-auto shrink-0 rounded-full bg-[#ffd84d] px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase leading-none text-[#071a3d]">Nuevo</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* 3. Banco de Talento */}
        <Link to="/banco-de-talento" onClick={cerrar}
          className="group/b flex items-center gap-3 border-t border-[#f2c200]/60 bg-[#fff6cc] px-5 py-3 transition-colors hover:bg-[#ffef9e]">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#ffd84d] text-[#071a3d]"><Sparkles className="size-[18px]" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="flex items-center gap-2 text-[14px] font-extrabold text-[#071a3d]">Banco de Talento <span className="rounded-full bg-[#071a3d] px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase leading-none text-[#ffd84d]">Nuevo</span></span>
            <span className="block text-[12.5px] text-[#071a3d]/75">Inscríbete una vez y te recomendamos a empresas que buscan tu perfil.</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-[#071a3d] transition-transform group-hover/b:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    </details>
  );
}
