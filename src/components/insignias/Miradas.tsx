import { useState } from "react";
import { BadgeCheck, Loader2 } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";

import { Medalla } from "@/components/insignias/Sello";
import { DETALLE, NOTA_TXT, areasEnOrden, marcasDe, notaArea, type PuntosArea } from "@/lib/insignias-areas";
import { NIVEL_SENTIDO, NIVEL_TXT, infoPrueba, type PruebaInsignia } from "@/lib/insignias-datos";
import { buscarPorSerie } from "@/lib/insignias.functions";

/** Resultado por área: 4 marcas por área, las mismas del borde de la insignia, y qué hacer con eso. */
export function AreasResultado({ prueba, areas, consejos = true }: { prueba: PruebaInsignia; areas: PuntosArea[]; consejos?: boolean }) {
  return (
    <ul className="ins-area-filas">
      {areasEnOrden(prueba, areas).map(({ info, r }) => {
        const nota = notaArea(r);
        const lleno = (r.maximo ? r.puntos / r.maximo : 0) * 4;
        return (
          <li key={info.id} className="ins-area-fila">
            <b>{info.nombre}</b>
            <em>{NOTA_TXT[nota]}</em>
            <span className="ins-tramos" role="img" aria-label={`${r.puntos} de ${r.maximo} puntos`}>{[0, 1, 2, 3].map((k) => <i key={k} style={{ "--v": Math.max(0, Math.min(1, lleno - k)) } as React.CSSProperties} />)}</span>
            {consejos && <p>{nota === "fuerte" ? info.fuerte : info.practicar}</p>}
          </li>
        );
      })}
    </ul>
  );
}

const EJ: PruebaInsignia = "organizacion";
const EJ_AREAS: PuntosArea[] = [{ area: "prioridades", puntos: 8, maximo: 8 }, { area: "tiempo", puntos: 4, maximo: 8 }, { area: "agenda", puntos: 6, maximo: 8 }, { area: "imprevistos", puntos: 7, maximo: 8 }];

/** Para la empresa que tiene un CV impreso: la serie y el primer nombre llevan a la página de verificación. */
export function Comprobar() {
  const ir = useNavigate();
  const [serie, setSerie] = useState("");
  const [nombre, setNombre] = useState("");
  const [estado, setEstado] = useState<"" | "buscando" | "nada" | "error">("");
  async function buscar(e: React.FormEvent) {
    e.preventDefault();
    setEstado("buscando");
    try {
      const ref = await buscarPorSerie(serie, nombre);
      if (ref) void ir({ to: "/insignias/$ref", params: { ref } });
      else setEstado("nada");
    } catch { setEstado("error"); }
  }
  return (
    <form className="ins-comprobar" onSubmit={buscar}>
      <div>
        <h3>¿Tienes un CV con una insignia?</h3>
        <p>Escribe la serie y el primer nombre que salen en el CV.</p>
      </div>
      <label>Serie<input required value={serie} onChange={(e) => { setSerie(e.target.value.toUpperCase()); setEstado(""); }} placeholder="EL-3F9C2A" maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label>
      <label>Primer nombre<input required minLength={2} value={nombre} onChange={(e) => { setNombre(e.target.value); setEstado(""); }} maxLength={40} autoComplete="off" /></label>
      <button type="submit" className="ins-btn ins-btn-tinta" disabled={estado === "buscando"}>{estado === "buscando" ? <Loader2 className="size-5 animate-spin" aria-label="Comprobando" /> : "Comprobar"}</button>
      <p role="status" className="ins-comprobar-nota">{estado === "nada" ? "No hay ninguna insignia con esa serie y ese nombre. Revisa que estén escritos igual que en el CV." : estado === "error" ? "No se pudo comprobar ahora. Intenta de nuevo en un momento." : ""}</p>
    </form>
  );
}

/** Dos miradas del mismo resultado: la tarjeta se voltea entre lo que ve la persona y lo que ve la empresa. */
export function Miradas() {
  const [cara, setCara] = useState<"tu" | "empresa">("tu");
  const info = infoPrueba(EJ)!;
  const det = DETALLE[EJ];
  return (
    <section className="ins-miradas ins-seccion" aria-labelledby="t-miradas">
      <div className="ins-caja ins-miradas-red">
        <div>
          <h2 id="t-miradas" className="ins-t ins-t2">Tu resultado completo es para ti</h2>
          <p className="ins-bajada">
            {cara === "tu"
              ? "Al terminar ves cómo te fue en cada área y qué practicar antes de una entrevista. Eso lo ganas siempre, con insignia o sin ella."
              : "La empresa abre el enlace y encuentra tu nivel, la fecha y lo que mira la prueba. No ve tus respuestas ni en cuál área te fue peor."}
          </p>
          <div className="ins-doble" role="group" aria-label="Cambiar de vista">
            <button type="button" aria-pressed={cara === "tu"} onClick={() => setCara("tu")}>Lo que ves tú</button>
            <button type="button" aria-pressed={cara === "empresa"} onClick={() => setCara("empresa")}>Lo que ve la empresa</button>
          </div>
        </div>
        <div className="ins-vuelta" data-cara={cara} style={{ "--c": info.color, "--ct": info.tinta } as React.CSSProperties}>
          <div className="ins-vuelta-hoja">
            <div className="ins-cara ins-cara-a" aria-hidden={cara !== "tu"}>
              <div className="ins-cara-cab">
                <Medalla prueba={EJ} nivel="solido" marcas={marcasDe(EJ, EJ_AREAS)} size={96} />
                <div><b>{info.nombre}</b><p>25 de 32 puntos, nivel Sólido. Te faltaron 3 para Destacado.</p></div>
              </div>
              <AreasResultado prueba={EJ} areas={EJ_AREAS} />
              <p style={{ margin: "20px 0 0", fontSize: 14.5, color: "var(--gris)" }}>Ejemplo de resultado.</p>
            </div>
            <div className="ins-cara ins-cara-b" aria-hidden={cara !== "empresa"}>
              <div className="ins-cara-cab">
                <Medalla prueba={EJ} nivel="solido" size={96} />
                <div><b>{info.nombre}</b><p>Nivel {NIVEL_TXT.solido}. {NIVEL_SENTIDO.solido}.</p></div>
              </div>
              <p style={{ display: "flex", gap: 8, alignItems: "center", margin: "20px 0 0", fontWeight: 700, color: "#14733f" }}><BadgeCheck className="size-5 shrink-0" aria-hidden="true" /> Está en los registros de Enlace Laboral</p>
              <p style={{ margin: "18px 0 0", fontWeight: 800 }}>Lo que mira la prueba:</p>
              <ul style={{ margin: "6px 0 0", paddingLeft: 20, listStyle: "disc" }}>{det.areas.map((a) => <li key={a.id} style={{ marginTop: 4 }}>{a.mira}</li>)}</ul>
              <p style={{ margin: "18px 0 0", fontWeight: 800 }}>Para confirmarlo en la entrevista:</p>
              <ul style={{ margin: "6px 0 0", paddingLeft: 20, listStyle: "disc" }}>{det.entrevista.map((x) => <li key={x} style={{ marginTop: 4 }}>{x}</li>)}</ul>
              <p style={{ margin: "20px 0 0", fontSize: 14.5, color: "var(--gris)" }}>Ejemplo de verificación.</p>
            </div>
          </div>
        </div>
      </div>
      <div className="ins-caja"><Comprobar /></div>
    </section>
  );
}
