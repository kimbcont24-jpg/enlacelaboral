import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";

import { BotonImagenInsignia } from "@/components/insignias/Compartir";
import { AreasResultado } from "@/components/insignias/Miradas";
import { Medalla } from "@/components/insignias/Sello";
import { NIVEL_TXT, estaVigente, infoPrueba, linkedinUrl, vigenteHasta, type Insignia, type Pendiente, type PruebaInsignia, type ResultadoPrivado } from "@/lib/insignias";

const mesAno = (d: Date | null) => d?.toLocaleDateString("es-DO", { month: "long", year: "numeric" }) ?? "";

/** Lo que la persona ya ganó, lo que dejó a medias y su resultado por área (privado). Si no tiene nada, no sale. */
export function Vitrina({ ganadas, pendientes, resultados, nueva, revisando, onRevisar, onElegir }: {
  ganadas: Insignia[]; pendientes: Pendiente[]; resultados: ResultadoPrivado[]; nueva: string | null; revisando: boolean; onRevisar: () => void; onElegir: (p: PruebaInsignia) => void;
}) {
  const [abierto, setAbierto] = useState<PruebaInsignia | null>(null);
  const sinInsignia = resultados.filter((r) => !r.nivel && !ganadas.some((g) => g.prueba === r.prueba) && !pendientes.some((p) => p.prueba === r.prueba));
  if (!ganadas.length && !pendientes.length && !sinInsignia.length) return null;
  const n = ganadas.length;
  const verAreas = (p: PruebaInsignia) => resultados.some((r) => r.prueba === p) && (
    <button type="button" className="ins-enlace" aria-expanded={abierto === p} onClick={() => setAbierto(abierto === p ? null : p)}>{abierto === p ? "Cerrar resultado" : "Mi resultado por área"}</button>
  );
  const resultado = abierto ? resultados.find((r) => r.prueba === abierto) : null;
  const infoAbierta = abierto ? infoPrueba(abierto) : null;

  return (
    <section id="vitrina" className="ins-vitrina ins-caja" aria-labelledby="t-vitrina" style={{ scrollMarginTop: 90 }}>
      <div className="ins-vitrina-caja">
        <h2 id="t-vitrina" className="ins-t ins-t3">{n === 0 ? (pendientes.length ? "Tienes una prueba empezada" : "Tus resultados") : n === 1 ? "Tu primera insignia" : `Tienes ${n} insignias`}</h2>
        {n > 0 && <p style={{ margin: "8px 0 0", color: "var(--gris)" }}>{n === 1 ? "Ya sale" : "Ya salen"} en <Link to="/cv" className="ins-enlace" style={{ padding: 0, color: "var(--tinta)" }}>tu CV</Link> y en las aplicaciones que envías con nuestro formulario. Si aplicas por correo o por WhatsApp, adjunta ese CV.</p>}
        <ul className="ins-vitrina-lista" data-una={n + pendientes.length + sinInsignia.length === 1 || undefined}>
          {ganadas.map((g) => {
            const info = infoPrueba(g.prueba)!;
            const ok = estaVigente(g.fecha);
            return (
              <li key={g.ref} className="ins-mia">
                <span className={nueva === g.ref ? "ins-sello" : undefined}><Medalla prueba={g.prueba} nivel={g.nivel} size={132} apagada={!ok} /></span>
                <div>
                  <b>{info.nombre}</b>
                  <p>Nivel {NIVEL_TXT[g.nivel]}. {ok ? `Vale hasta ${mesAno(vigenteHasta(g.fecha))}.` : "Venció: repite la prueba para renovarla."}</p>
                  <div className="ins-mia-acc">
                    <a href={`/insignias/${g.ref}`} className="ins-enlace">Verificación</a>
                    {ok && <a href={linkedinUrl(g)} target="_blank" rel="noopener noreferrer" className="ins-enlace">LinkedIn</a>}
                    {ok && <BotonImagenInsignia i={g} className="ins-enlace" />}
                    {verAreas(g.prueba)}
                    {!ok && <button type="button" className="ins-enlace" onClick={() => onElegir(g.prueba)}>Renovarla</button>}
                  </div>
                </div>
              </li>
            );
          })}
          {pendientes.map((p) => (
            <li key={p.ref} className="ins-mia">
              <Medalla prueba={p.prueba} size={132} apagada />
              <div>
                <b>{infoPrueba(p.prueba)?.nombre}</b>
                <p>La dejaste a medias y el reloj sigue corriendo.</p>
                <div className="ins-mia-acc">
                  <a href={p.url} className="ins-enlace">Continuar</a>
                  <button type="button" className="ins-enlace" onClick={onRevisar} disabled={revisando}>{revisando ? <Loader2 className="size-4 animate-spin" aria-label="Revisando" /> : "Ya la terminé"}</button>
                </div>
              </div>
            </li>
          ))}
          {sinInsignia.map((r) => (
            <li key={r.ref} className="ins-mia">
              <Medalla prueba={r.prueba} size={132} apagada />
              <div>
                <b>{infoPrueba(r.prueba)?.nombre}</b>
                <p>{r.puntos} de {r.maximo} puntos. Ninguna empresa ve esto.</p>
                <div className="ins-mia-acc">{verAreas(r.prueba)}<button type="button" className="ins-enlace" onClick={() => onElegir(r.prueba)}>Repetirla</button></div>
              </div>
            </li>
          ))}
        </ul>
        {resultado && infoAbierta && (
          <div style={{ "--c": infoAbierta.color, marginTop: 26, paddingTop: 22, borderTop: "2px solid var(--linea)", maxWidth: 720 } as React.CSSProperties}>
            <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{infoAbierta.nombre}: {resultado.puntos} de {resultado.maximo} puntos</h3>
            <AreasResultado prueba={resultado.prueba} areas={resultado.areas} />
            <p style={{ margin: "18px 0 0", fontSize: 15, color: "var(--gris)" }}>Ninguna empresa ve este detalle. Lo puedes volver a mirar en este dispositivo.</p>
          </div>
        )}
      </div>
    </section>
  );
}
