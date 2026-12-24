import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { ArrowRight, Award, Banknote, Building2, FileText, Gift, House, Info, Languages, MapPin, Megaphone, MessagesSquare, RotateCcw, Send, ShieldAlert, Sprout, X, Zap, type LucideIcon } from "lucide-react";

import { useControles } from "@/lib/controles";
import { avisoVivoInicial, contarAviso, idAviso, mensajeRegreso, mezclarAvisos, partesAviso, pedirAvisoVivo, type IconoAviso, type MensajeBarra } from "@/lib/aviso-vivo";

const ROTAR_MS = 6000;

const ICONOS: Record<IconoAviso, LucideIcon> = { megafono: Megaphone, rayo: Zap, brote: Sprout, dinero: Banknote, casa: House, idioma: Languages, edificio: Building2, mapa: MapPin, cv: FileText, escudo: ShieldAlert, charla: MessagesSquare, medalla: Award, regreso: RotateCcw, regalo: Gift, publicar: Send };

/**
 * Por dónde va la rotación. La barra se monta de nuevo en cada página: antes volvía siempre al mensaje 1 y por eso
 * parecía que «decía lo mismo». Ahora cada página sigue con el que toca.
 */
const TURNO = "enlace-aviso-visto";
let vistos: string[] | null = null;
const leerVistos = (): string[] => { if (vistos) return vistos; try { vistos = JSON.parse(sessionStorage.getItem(TURNO) ?? "[]") as string[]; } catch { vistos = []; } return Array.isArray(vistos) ? vistos : (vistos = []); };
const marcarVisto = (id: string) => { vistos = [...leerVistos().filter((x) => x !== id), id].slice(-20); try { sessionStorage.setItem(TURNO, JSON.stringify(vistos)); } catch { /* sin almacenamiento */ } };
/** El que la persona no ha visto; si ya los vio todos, el que vio hace más tiempo. */
const siguiente = (ms: MensajeBarra[]) => { const v = leerVistos(); let mejor = 0, menor = Infinity; ms.forEach((m, i) => { const p = v.indexOf(idAviso(m)); if (p < menor) { menor = p; mejor = i; } }); return mejor; };

const diaDeHoy = () => new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);
/** El día de la visita anterior (no la de hoy). Se guarda solo en el equipo de la persona. */
let visitaAnterior: string | null | undefined;
function leerVisitaAnterior(): string | null {
  if (visitaAnterior !== undefined) return visitaAnterior;
  try {
    const hoy = diaDeHoy();
    const [actual, previa] = (localStorage.getItem("enlace-ultima-visita") ?? "").split("|");
    visitaAnterior = actual === hoy ? previa || null : actual || null;
    localStorage.setItem("enlace-ultima-visita", `${hoy}|${visitaAnterior ?? ""}`);
  } catch { visitaAnterior = null; }
  return visitaAnterior;
}

/** Huella corta del aviso (FNV-1a). La misma cuenta la hace `scriptAviso` antes de pintar. */
function huella(t: string): string {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

/**
 * Corre antes de pintar. El aviso ahora viene dentro de la página (ya no aparece tarde empujando todo);
 * si la persona lo cerró en esta sesión, se marca aquí para que ni siquiera parpadee.
 */
export const scriptAviso = `(function(){try{var f=sessionStorage.getItem("aviso-cerrado");if(f){var h=2166136261;for(var i=0;i<f.length;i++){h^=f.charCodeAt(i);h=Math.imul(h,16777619)}document.documentElement.setAttribute("data-aviso-cerrado",(h>>>0).toString(36))}}catch(e){}})();`;

/** Barra de arriba. Mezcla los mensajes de Kim (Admin → Control) con los vivos, que cambian solos con las vacantes. */
export function AvisoGlobal() {
  const { aviso } = useControles();
  const ruta = useLocation({ select: (l) => l.pathname });
  const { data: vivo } = useQuery({ queryKey: ["aviso-vivo"], queryFn: pedirAvisoVivo, enabled: aviso.visible && aviso.vivos, staleTime: 5 * 60_000, gcTime: 60 * 60_000, retry: false, initialData: () => avisoVivoInicial() ?? undefined, initialDataUpdatedAt: 0 });
  // Después de montar: lo que solo sabe este equipo (cuándo vino por última vez). Al pasar de página ya se sabe desde el inicio.
  const [anterior, setAnterior] = useState<string | null>(visitaAnterior ?? null);
  useEffect(() => { setAnterior(leerVisitaAnterior()); }, []);

  const deKim = aviso.vencido ? [] : aviso.mensajes;
  const mensajes = useMemo(() => mezclarAvisos(deKim, aviso.vivos ? vivo : null, ruta, vivo ? mensajeRegreso(vivo, anterior) : null), [aviso, vivo, ruta, anterior]);

  // La marca de «cerrado» depende solo de los mensajes de Kim: si cambian los números, no vuelve a salir en esa sesión.
  const firma = deKim.map((m) => m.texto).join("|") || "vivos";
  const h = huella(firma);
  const [cerrado, setCerrado] = useState(false);
  useEffect(() => {
    try { setCerrado(sessionStorage.getItem("aviso-cerrado") === firma); } catch { /* sin almacenamiento */ }
  }, [firma]);
  if (!aviso.visible || cerrado || !mensajes.length) return null;
  return (
    <>
      {/* Si ya lo cerró en esta sesión (lo marca `scriptAviso`), no se muestra ni un instante. */}
      <style>{`html[data-aviso-cerrado="${h}"] [data-aviso="${h}"]{display:none}`}</style>
      <BarraAviso
        mensajes={mensajes}
        tipo={aviso.tipo}
        marca={h}
        onCerrar={() => {
          try { sessionStorage.setItem("aviso-cerrado", firma); document.documentElement.setAttribute("data-aviso-cerrado", h); } catch { /* nada */ }
          setCerrado(true);
        }}
      />
    </>
  );
}

/** La barra en sí. También la usa la vista previa del panel. */
export function BarraAviso({ mensajes, tipo, onCerrar, vistaPrevia = false, marca }: { mensajes: MensajeBarra[]; tipo: "info" | "alerta"; onCerrar?: () => void; vistaPrevia?: boolean; marca?: string }) {
  // Al abrir el sitio empieza en el primero (igual que en el servidor); al pasar de página, en el que toca.
  const [i, setI] = useState(() => (vistaPrevia || !vistos ? 0 : siguiente(mensajes)));
  const [pausa, setPausa] = useState(false);
  const total = mensajes.length;
  const actual = Math.min(i, Math.max(total - 1, 0));
  const ref = useRef<HTMLDivElement>(null);
  const elegido = mensajes[actual];
  const id = elegido ? idAviso(elegido) : "";
  const lista = mensajes.map(idAviso).join("|");

  // Página recién abierta en una visita que ya venía: sigue donde iba. También al llegar mensajes nuevos.
  useEffect(() => { if (!vistaPrevia) setI(siguiente(mensajes)); }, [lista, vistaPrevia]);

  // Cuenta como visto cuando estuvo de verdad en pantalla.
  useEffect(() => {
    if (vistaPrevia || !id) return;
    const t = window.setTimeout(() => { if (document.visibilityState !== "visible") return; marcarVisto(id); if ((ref.current?.getBoundingClientRect().bottom ?? 0) > 0) contarAviso(id, "vista"); }, 1500);
    return () => window.clearTimeout(t);
  }, [id, vistaPrevia]);

  useEffect(() => {
    if (total < 2 || pausa) return;
    const t = window.setInterval(() => { if (document.visibilityState === "visible") setI((n) => (n + 1) % total); }, ROTAR_MS);
    return () => window.clearInterval(t);
  }, [total, pausa, actual]);

  if (!total) return null;
  const alerta = tipo === "alerta";
  const Icono = elegido?.icono ? ICONOS[elegido.icono] : alerta ? Megaphone : Info;
  const alTocar = (m: MensajeBarra) => (e: MouseEvent) => { if (vistaPrevia) e.preventDefault(); else contarAviso(idAviso(m), "clic"); };

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Aviso"
      aria-roledescription="anuncios"
      data-aviso={marca}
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

      <div className="relative mx-auto flex max-w-7xl items-center gap-2.5 px-3 py-1.5 sm:gap-3 sm:px-6">
        <span className="aviso-icono" data-tono={elegido?.tono} aria-hidden="true"><Icono key={id} className="size-3.5" strokeWidth={2.5} /></span>

        <div className="aviso-pila min-w-0 flex-1" aria-live={pausa ? "polite" : "off"}>
          {mensajes.map((m, n) => {
            const activo = n === actual;
            const externo = /^https?:\/\//i.test(m.enlace);
            return (
              <div key={idAviso(m)} data-tono={m.tono} className={`aviso-msg ${activo ? "aviso-msg-activo" : ""}`} aria-hidden={!activo}>
                <p className="flex w-full min-w-0 items-center gap-2 text-left text-[12px] font-semibold leading-[1.35] sm:w-auto sm:justify-center sm:text-center sm:text-sm sm:leading-snug">
                  {/* Celular: barra compacta; el texto sale completo y el enlace va pegado al final del texto. Computadora: botón aparte. */}
                  <span className="aviso-texto min-w-0 flex-1 sm:flex-initial">
                    {m.etiqueta && <span className="aviso-etiqueta mr-1.5 hidden align-[1px] sm:inline-flex">{m.etiqueta}</span>}
                    {partesAviso(m.texto).map((p, k) => (p.fuerte ? <strong key={k} className="aviso-fuerte">{p.t}</strong> : p.t))}
                    {m.enlace && (
                      <a
                        href={m.enlace}
                        tabIndex={activo ? 0 : -1}
                        className="aviso-enlace-cel sm:hidden"
                        {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        onClick={alTocar(m)}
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
                      onClick={alTocar(m)}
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
