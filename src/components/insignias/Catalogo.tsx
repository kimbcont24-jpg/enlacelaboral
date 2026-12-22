import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { Medalla } from "@/components/insignias/Sello";
import { leerCV } from "@/lib/cv";
import { DETALLE } from "@/lib/insignias-areas";
import { NIVEL_TXT, estaVigente, pruebasParaPuesto, type Insignia, type Pendiente, type PruebaInsignia } from "@/lib/insignias";

type Demanda = { total: number; pruebas: Partial<Record<PruebaInsignia, number>> };
const miles = (n: number) => n.toLocaleString("en-US");

/** Cuántas vacantes abiertas mencionan cada habilidad. Si no llega el dato, no se muestra nada. */
function useDemanda() {
  const [d, setD] = useState<Demanda | null>(null);
  useEffect(() => {
    let vivo = true;
    fetch("/api/insignias-demanda").then((r) => (r.ok ? r.json() : null)).then((x: Demanda | null) => { if (vivo && x && typeof x.total === "number" && x.total > 0 && x.pruebas) setD(x); }).catch(() => undefined);
    return () => { vivo = false; };
  }, []);
  return d;
}

/** Las pruebas en filas. Al escribir el trabajo que busca, las que más le sirven suben a la vista. */
export function Catalogo({ disponibles, ganadas, pendientes, onElegir }: { disponibles: PruebaInsignia[]; ganadas: Insignia[]; pendientes: Pendiente[]; onElegir: (p: PruebaInsignia) => void }) {
  const [puesto, setPuesto] = useState("");
  const demanda = useDemanda();
  useEffect(() => { setPuesto(leerCV()?.puesto ?? ""); }, []);
  const { orden, recomendadas } = useMemo(() => pruebasParaPuesto(puesto), [puesto]);
  const filas = orden.filter((p) => disponibles.includes(p.id));
  const clave = filas.map((p) => p.id).join();

  // Cada fila se desliza desde donde estaba hasta su lugar nuevo.
  const lista = useRef<HTMLUListElement>(null);
  const antes = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const ahora = new Map<string, number>();
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-quieto");
    lista.current?.querySelectorAll<HTMLElement>("[data-id]").forEach((el) => {
      const y = el.offsetTop;
      const previo = antes.current.get(el.dataset.id!);
      ahora.set(el.dataset.id!, y);
      if (!quieto && previo !== undefined && previo !== y) el.animate([{ transform: `translateY(${previo - y}px)` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(.2,.7,.2,1)" });
    });
    antes.current = ahora;
  }, [clave]);

  const aviso = puesto.trim().length < 3 ? "Escríbelo y te mostramos primero las que más piden para ese puesto."
    : recomendadas.length ? `Para ese puesto conviene empezar por ${filas.find((f) => f.id === recomendadas[0])?.nombre ?? "la primera"}.`
    : "No tenemos una prueba específica para ese puesto. Atención al detalle y Organización sirven en casi cualquiera.";

  return (
    <section id="pruebas" className="ins-seccion ins-caja" style={{ scrollMarginTop: 20 }} aria-labelledby="t-pruebas">
      <div className="ins-cat-cab">
        <div>
          <h2 id="t-pruebas" className="ins-t ins-t2">Escoge qué quieres demostrar</h2>
          <p className="ins-bajada">Cada prueba tiene su propia insignia. Puedes hacer una hoy y dejar las otras para cuando te hagan falta.</p>
        </div>
        <div className="ins-buscar">
          <label htmlFor="ins-puesto">¿Qué trabajo buscas?</label>
          <input id="ins-puesto" value={puesto} maxLength={60} onChange={(e) => setPuesto(e.target.value)} placeholder="Cajera, recepcionista, almacén" autoComplete="organization-title" enterKeyHint="search" />
        </div>
      </div>
      <p aria-live="polite" style={{ margin: "14px 0 0", color: "var(--gris)" }}>{aviso}</p>
      <ul ref={lista} className="ins-filas">
        {filas.map((p) => {
          const g = ganadas.find((x) => x.prueba === p.id);
          const pen = pendientes.find((x) => x.prueba === p.id);
          const n = demanda?.pruebas[p.id];
          return (
            <li key={p.id} data-id={p.id} data-pide={recomendadas.includes(p.id)} className="ins-fila" style={{ "--c": p.color, "--ct": p.tinta } as React.CSSProperties}>
              <button type="button" onClick={() => onElegir(p.id)}>
                <Medalla prueba={p.id} nivel={g && estaVigente(g.fecha) ? g.nivel : null} size={92} />
                <span>
                  <span className="ins-fila-n">{p.nombre}</span>
                  <span className="ins-fila-h" style={{ display: "block" }}>{DETALLE[p.id].haces}</span>
                </span>
                <span className="ins-fila-d">
                  {g ? <b>{estaVigente(g.fecha) ? `La tienes en nivel ${NIVEL_TXT[g.nivel]}` : "Tu insignia venció"}</b> : n ? <><b>{miles(n)} {n === 1 ? "vacante" : "vacantes"}</b> <span className="ins-largo">de las {miles(demanda!.total)} abiertas hoy</span> {n === 1 ? "la menciona" : "la mencionan"}</> : <>Unos {p.minutos} minutos</>}
                </span>
                <span className="ins-fila-ir">{pen ? "Continuar" : g ? "Repetir" : "Ver la prueba"}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
