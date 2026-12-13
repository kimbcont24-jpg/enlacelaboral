import { useEffect, useRef, useState } from "react";
import { ArrowRight, Info, Megaphone, X } from "lucide-react";

import { useControles, type MensajeAviso } from "@/lib/controles";

const ROTAR_MS = 5500;

/** Barra de aviso que se enciende desde Admin → Control. Varios mensajes rotan solos. */
export function AvisoGlobal() {
  const { aviso } = useControles();
  const firma = aviso.mensajes.map((m) => m.texto).join("|");
  const [cerrado, setCerrado] = useState(false);
  useEffect(() => {
    try { setCerrado(sessionStorage.getItem("aviso-cerrado") === firma); } catch { /* sin almacenamiento */ }
  }, [firma]);
  if (!aviso.visible || cerrado) return null;
  return (
    <BarraAviso
      mensajes={aviso.mensajes}
      tipo={aviso.tipo}
      onCerrar={() => { try { sessionStorage.setItem("aviso-cerrado", firma); } catch { /* nada */ } setCerrado(true); }}
    />
  );
}

/** La barra en sí. También la usa la vista previa del panel. */
export function BarraAviso({ mensajes, tipo, onCerrar, vistaPrevia = false }: { mensajes: MensajeAviso[]; tipo: "info" | "alerta"; onCerrar?: () => void; vistaPrevia?: boolean }) {
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const total = mensajes.length;
  const actual = Math.min(i, Math.max(total - 1, 0));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (total < 2 || pausa) return;
    const t = window.setInterval(() => { if (document.visibilityState === "visible") setI((n) => (n + 1) % total); }, ROTAR_MS);
    return () => window.clearInterval(t);
  }, [total, pausa]);

  if (!total) return null;
  const alerta = tipo === "alerta";
  const Icono = alerta ? Megaphone : Info;

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Aviso"
      aria-roledescription="anuncios"
      className={`aviso-barra ${alerta ? "aviso-amarillo" : "aviso-azul"} ${vistaPrevia ? "" : "aviso-entra"}`}
      onMouseEnter={() => setPausa(true)}
      onMouseLeave={() => setPausa(false)}
      onFocus={() => setPausa(true)}
      onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget as Node)) setPausa(false); }}
    >
      <span className="aviso-brillo" aria-hidden="true" />
      <span className="aviso-chispa aviso-chispa-1" aria-hidden="true" />
      <span className="aviso-chispa aviso-chispa-2" aria-hidden="true" />
      <span className="aviso-chispa aviso-chispa-3" aria-hidden="true" />

      <div className="relative mx-auto flex max-w-7xl items-center gap-2.5 px-3 py-1 sm:gap-3 sm:px-6 sm:py-1.5">
        <span className="aviso-icono" aria-hidden="true"><Icono className="size-3.5" strokeWidth={2.5} /></span>

        <div className="aviso-pila min-w-0 flex-1" aria-live={pausa ? "polite" : "off"}>
          {mensajes.map((m, n) => {
            const activo = n === actual;
            const externo = /^https?:\/\//i.test(m.enlace);
            return (
              <div key={n} className={`aviso-msg ${activo ? "aviso-msg-activo" : ""}`} aria-hidden={!activo}>
                <p className="flex w-full min-w-0 items-center gap-2 text-left text-[11.5px] font-semibold leading-[1.25] sm:w-auto sm:justify-center sm:text-center sm:text-sm sm:leading-snug">
                  {/* Celular: barra compacta; el texto sale completo y el enlace va pegado al final del texto. Computadora: botón aparte. */}
                  <span className="aviso-texto min-w-0 flex-1 sm:flex-initial">
                    {m.etiqueta && <span className="aviso-etiqueta mr-1.5 hidden align-[1px] sm:inline-flex">{m.etiqueta}</span>}
                    {m.texto}
                    {m.enlace && (
                      <a
                        href={m.enlace}
                        tabIndex={activo ? 0 : -1}
                        className="aviso-enlace-cel sm:hidden"
                        {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        onClick={vistaPrevia ? (e) => e.preventDefault() : undefined}
                      >
                        {m.boton || "Ver más"} →
                      </a>
                    )}
                  </span>
                  {m.enlace && (
                    <a
                      href={m.enlace}
                      tabIndex={activo ? 0 : -1}
                      className="aviso-boton hidden sm:inline-flex"
                      {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      onClick={vistaPrevia ? (e) => e.preventDefault() : undefined}
                    >
                      {m.boton || "Ver más"}
                      <ArrowRight className="aviso-flecha size-3.5" strokeWidth={2.75} aria-hidden="true" />
                    </a>
                  )}
                </p>
              </div>
            );
          })}
        </div>

        {total > 1 && (
          <div className="hidden shrink-0 items-center gap-1 sm:flex" role="tablist" aria-label="Elegir anuncio">
            {mensajes.map((_, n) => (
              <button
                key={n}
                type="button"
                role="tab"
                aria-selected={n === actual}
                aria-label={`Anuncio ${n + 1} de ${total}`}
                onClick={() => setI(n)}
                className={`aviso-punto ${n === actual ? "aviso-punto-activo" : ""}`}
              >
                {n === actual && !pausa && <span className="aviso-punto-carga" style={{ animationDuration: `${ROTAR_MS}ms` }} key={`${actual}`} />}
              </button>
            ))}
          </div>
        )}

        {onCerrar && (
          <button type="button" onClick={onCerrar} className="aviso-cerrar" aria-label="Cerrar aviso">
            <X className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
