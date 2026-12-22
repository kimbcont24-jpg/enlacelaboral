import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";

import { Medalla } from "@/components/insignias/Sello";
import { leerCV } from "@/lib/cv";
import { DETALLE } from "@/lib/insignias-areas";
import { MINUTOS_MAX, NIVEL_TXT, SITUACIONES, agregarPendiente, infoPrueba, useInsignias, type PruebaInsignia } from "@/lib/insignias";
import { pedirInsignia } from "@/lib/insignias.functions";

/** Ficha de una prueba: qué trae, las reglas y el formulario para empezar. En el celular sube desde abajo. */
export function Ficha({ prueba, onCerrar }: { prueba: PruebaInsignia | null; onCerrar: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const { ganadas, pendientes } = useInsignias();
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [acepto, setAcepto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  // Los avisos van dentro de la ficha: los del sitio salen detrás de esta ventana y en el celular no se ven.
  const [aviso, setAviso] = useState("");
  const cajaAviso = useRef<HTMLDivElement>(null);

  useEffect(() => { setAviso(""); setEnviando(false); }, [prueba]);
  useEffect(() => { if (aviso) cajaAviso.current?.scrollIntoView({ block: "center" }); }, [aviso]);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (prueba && !d.open) {
      const cv = leerCV();
      setNombre((n) => n || (cv?.nombre ?? ""));
      setCorreo((c) => c || (cv?.correo ?? ""));
      d.showModal();
      // El lector de pantalla empieza por el nombre de la prueba y no por el botón de cerrar.
      d.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
      d.scrollTop = 0;
      document.documentElement.style.overflow = "hidden";
    } else if (!prueba && d.open) d.close();
    return () => { document.documentElement.style.overflow = ""; };
  }, [prueba]);

  const info = prueba ? infoPrueba(prueba) : null;
  const det = prueba ? DETALLE[prueba] : null;
  const ganada = ganadas.find((g) => g.prueba === prueba);
  const pendiente = pendientes.find((p) => p.prueba === prueba);

  async function empezar(e: React.FormEvent) {
    e.preventDefault();
    if (!prueba) return;
    if (!acepto) { setAviso("Marca la casilla de arriba para empezar."); return; }
    setAviso("");
    setEnviando(true);
    try {
      const r = await pedirInsignia({ prueba, nombre, correo });
      agregarPendiente({ ref: r.ref, prueba, url: r.url, pedida: new Date().toISOString() });
      window.location.href = r.url;
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "No se pudo abrir la prueba. Intenta otra vez.");
      setEnviando(false);
    }
  }

  return (
    <dialog ref={dlg} className="ins ins-ficha" aria-label={info ? `Prueba de ${info.nombre}` : "Prueba"} onClose={onCerrar} onClick={(e) => { if (e.target === dlg.current) onCerrar(); }}>
      {info && det && prueba && (
        <div style={{ "--c": info.color, "--ct": info.tinta } as React.CSSProperties}>
          <button type="button" className="ins-ficha-x" onClick={onCerrar} aria-label="Cerrar"><X className="size-5" /></button>
          <div className="ins-ficha-red">
            <div className="ins-ficha-info">
              <span className="ins-trazar"><Medalla prueba={prueba} nivel={ganada?.nivel} size={112} /></span>
              <h2 tabIndex={-1} className="ins-t ins-t3" style={{ marginTop: 14 }}>{info.nombre}</h2>
              <p>{det.haces}</p>
              <ul className="ins-areas">
                {det.areas.map((a) => (
                  <li key={a.id}><span className="ins-cuatro" aria-hidden="true"><i /><i /><i /><i /></span><span><b style={{ color: "var(--tinta)" }}>{a.nombre}</b>{a.mira}</span></li>
                ))}
              </ul>
              <p><b style={{ color: "var(--tinta)" }}>Sirve para:</b> {det.paraQuien}</p>
            </div>
            <div className="ins-ficha-form">
              {pendiente ? (
                <>
                  <h3>Tienes esta prueba empezada</h3>
                  <p style={{ margin: "10px 0 22px" }}>Tus respuestas siguen guardadas. El reloj no se detiene, así que mejor termínala ahora.</p>
                  <a href={pendiente.url} className="ins-btn" style={{ width: "100%" }}>Continuar mi prueba</a>
                </>
              ) : (
                <form onSubmit={empezar}>
                  <h3>{ganada ? "Repite la prueba" : "Antes de empezar"}</h3>
                  <ul>
                    {ganada && <li>Ya tienes el nivel {NIVEL_TXT[ganada.nivel]}. Si esta vez te va mejor, se queda el nivel más alto.</li>}
                    <li>Son {SITUACIONES} situaciones. Unos {info.minutos} minutos, {MINUTOS_MAX} como máximo.</li>
                    <li>El reloj arranca cuando tocas «Empezar». Busca un lugar tranquilo.</li>
                    <li>No salgas de la pantalla: a la cuarta salida ya no puede dar insignia.</li>
                    {det.calculadora && <li>Trae calculadora. No hace falta buscar otra.</li>}
                  </ul>
                  <div className="ins-dos">
                    <label className="ins-campo">Tu nombre<input required minLength={2} maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" /></label>
                    <label className="ins-campo">Tu correo<input required type="email" maxLength={120} value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="email" inputMode="email" /></label>
                  </div>
                  <label className="ins-acepto">
                    <input type="checkbox" checked={acepto} onChange={(e) => { setAcepto(e.target.checked); setAviso(""); }} />
                    <span>Acepto que Enlace Laboral guarde mi nombre, mi correo y mis respuestas para calificar la prueba. Si gano, las empresas ven mi primer nombre, el nivel y la fecha. <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="ins-enlace" style={{ padding: 0 }}>Privacidad</a></span>
                  </label>
                  <div ref={cajaAviso} role="alert">{aviso && <p className="ins-aviso">{aviso}</p>}</div>
                  <button type="submit" className="ins-btn" style={{ width: "100%", marginTop: 20 }} disabled={enviando}>{enviando ? <><Loader2 className="size-5 animate-spin" /> Abriendo la prueba</> : "Empezar la prueba"}</button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
