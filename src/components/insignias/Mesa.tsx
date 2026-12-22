import { useId, useRef, useState } from "react";

import { Material } from "@/components/insignias/Material";
import { Disco, Medalla } from "@/components/insignias/Sello";
import { MUESTRAS } from "@/lib/insignias-muestras";
import { PRUEBAS, SITUACIONES, infoPrueba, type PruebaInsignia } from "@/lib/insignias-datos";

/**
 * La portada: una situación de práctica por habilidad. Si la persona acierta se enciende 1 de las 16 marcas de la
 * insignia, y así entiende de una vez de qué está hecha. No se guarda nada.
 */
export function Mesa({ disponibles, onHacer, onAcierto }: { disponibles: PruebaInsignia[]; onHacer: (p: PruebaInsignia) => void; onAcierto: (n: number) => void }) {
  const [actual, setActual] = useState<PruebaInsignia>("servicio_cliente");
  const [elegidas, setElegidas] = useState<Partial<Record<PruebaInsignia, number>>>({});
  const id = useId();
  const pestanas = useRef<HTMLDivElement>(null);
  const lista = PRUEBAS.filter((p) => disponibles.includes(p.id));
  const m = MUESTRAS[actual];
  const info = infoPrueba(actual)!;
  const elegida = elegidas[actual];
  const respondida = elegida !== undefined;
  const acerto = elegida === m.bien;
  const siguiente = lista[(lista.findIndex((p) => p.id === actual) + 1) % lista.length] ?? info;

  function responder(k: number) {
    const nuevas = { ...elegidas, [actual]: k };
    setElegidas(nuevas);
    onAcierto(Object.entries(nuevas).filter(([p, v]) => MUESTRAS[p as PruebaInsignia].bien === v).length);
  }
  function teclas(e: React.KeyboardEvent) {
    const paso = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!paso) return;
    e.preventDefault();
    const i = (lista.findIndex((p) => p.id === actual) + paso + lista.length) % lista.length;
    setActual(lista[i]!.id);
    pestanas.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[i]?.focus();
  }

  return (
    <div className="ins-mesa" data-nexa-no style={{ "--c": info.color, "--ct": info.tinta } as React.CSSProperties}>
      <div ref={pestanas} role="tablist" aria-label="Prueba una situación de cada habilidad" className="ins-fichas" onKeyDown={teclas}>
        {lista.map((p) => (
          <button key={p.id} type="button" role="tab" id={`${id}-${p.id}`} aria-selected={p.id === actual} aria-controls={`${id}-panel`} tabIndex={p.id === actual ? 0 : -1}
            aria-label={p.nombre} title={p.nombre} onClick={() => setActual(p.id)} style={{ "--c": p.color } as React.CSSProperties}><Disco prueba={p.id} /></button>
        ))}
      </div>
      <div className="ins-mesa-cuerpo" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${actual}`}>
        <div className="ins-mesa-cab">
          <p>
            <b>{info.nombre}</b>
            <span>{!respondida ? "Situación de práctica, no cuenta para nada" : acerto ? `Así se enciende cada marca. En la prueba son ${SITUACIONES}.` : "En la prueba, esta marca se queda apagada."}</span>
          </p>
          <Medalla key={`${actual}${respondida}`} prueba={actual} marcas={acerto ? 1 : 0} size={76} />
        </div>
        <div key={actual}><Material c={m.contexto} /></div>
        <h2>{m.enunciado}</h2>
        <ul className="ins-opciones">
          {m.opciones.map((o, k) => (
            <li key={o}>
              <button type="button" className="ins-op" disabled={respondida} onClick={() => responder(k)}
                data-e={!respondida ? undefined : k === m.bien ? "bien" : k === elegida ? "mal" : "otra"}>
                <span>{o}{respondida && k === m.bien && <span className="sr-only"> (la mejor respuesta)</span>}</span>
              </button>
            </li>
          ))}
        </ul>
        <div aria-live="polite">
          {respondida && (
            <div className="ins-porque">
              <p><b>{acerto ? "Bien resuelto." : "Esta vez no."}</b> {m.porque}</p>
              <div>
                <button type="button" className="ins-btn ins-btn-chico" onClick={() => onHacer(actual)}>Hacer la prueba</button>
                <button type="button" className="ins-enlace" onClick={() => setActual(siguiente.id)}>Probar una de {siguiente.corto}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
