import { ArrowUpRight, Mail } from "lucide-react";
import { useRef, useState, type CSSProperties, type Ref } from "react";

import { LogoMarca, TarjetaMarca, usePrueba, useVista } from "@/components/site/EspacioMarca";
import { AREAS_RX, claveDolor, URL_FICHA, URL_MINICURSO, URL_RUTAS } from "@/lib/aliado-gh";
import {
  candidatas, claveDe, conSeguimiento, destinoDe, elegirUna, enlaceLinea, registrar, useConfigMarcas, type Destino, type Marca,
} from "@/lib/espacios-marcas";

/**
 * Enlace Gestión Humana: la marca aliada que tenga una línea para «Recursos Humanos» (hoy Neuro STEM Talent).
 * Sale en tres lugares, uno por pantalla como máximo, y nunca antes de la sexta vacante:
 *  1. Un renglón dentro del expediente: el minicurso gratis, para quien trabaja en el área.
 *  2. La radiografía, después del bingo: para quien ya está en una empresa. Abajo, las rutas para crecer en el área.
 *  3. Una línea junto a «Publicar mi vacante»: para quien prefiere que le busquen a la persona.
 * Se enciende y se apaga en Admin → Control → Espacios de marcas → «Secciones por sector».
 * Regla de NST: no se menciona IA y Kim no aparece como persona. Identidad: skill marca-nst (Poppins, azul neuro, cian y verde).
 */

const AREA = "Recursos Humanos";
const NST = "neuro-stem-talent";
/** «STEM Talent» no se parte en dos renglones. */
const NOMBRE_NST = "Neuro STEM\u00a0Talent";

type Aliado = { marca: Marca; linea: Destino; etiqueta: string; rel: string; nst: boolean };

function useAliadoGH(): Aliado | null {
  const { config } = useConfigMarcas();
  const prueba = usePrueba();
  const marca = elegirUna(candidatas(config, "sector", AREA, prueba).filter((m) => !!destinoDe(m, AREA)), 0, AREA);
  const linea = marca ? destinoDe(marca, AREA) : null;
  if (!marca || !linea) return null;
  return { marca, linea, etiqueta: config.etiqueta, rel: marca.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer", nst: marca.id === NST };
}

/* ---------- 1. Un renglón dentro del expediente ---------- */

export function FilaAliadoGH({ i }: { i: number }) {
  const a = useAliadoGH();
  const clave = !a ? null : a.nst ? `${a.marca.id}--gh-minicurso` : a.linea.frase ? claveDe(a.marca, a.linea) : null;
  const ref = useVista(clave, "sector");
  if (!a || !clave) return null;
  const { marca, linea, etiqueta, rel, nst } = a;
  const href = nst ? conSeguimiento(URL_MINICURSO, marca.id, "sector", "gh-minicurso") : enlaceLinea(marca, linea, "sector", "candidatos");
  return (
    <li ref={ref as Ref<HTMLLIElement>} className="gh-fila gh-fila-aliado" style={{ "--i": i } as CSSProperties}>
      <span className="gh-aliado-ic"><Mail aria-hidden="true" /></span>
      <div className="min-w-0">
        <p className="gh-aliado-t">{nst ? "5 días para entrevistar mejor" : linea.frase}</p>
        <p className="gh-fila-info mt-0.5"><span className="gh-aliado-de"><span className="gh-aliado-tag">{etiqueta}</span> {marca.nombre}</span>{nst && " Minicurso gratis por correo para quien entrevista candidatos. Toma 5 minutos al día."}</p>
      </div>
      <a href={href} target="_blank" rel={rel} onClick={() => registrar(clave, "sector", "clic")} className="gh-aliado-btn">{nst ? "Inscribirme gratis" : linea.boton || marca.boton}</a>
    </li>
  );
}

/* ---------- 2. La radiografía ---------- */

/**
 * La placa: seis pares de costillas, uno por área, y doce costillas, una por pregunta. El borde de cada par queda a la
 * altura de su renglón en la lista (la placa mide lo mismo que la lista). Caja de 340 × 444, con la columna en x = 160.
 */
const CX = 160, PASO = 74;
const n = (v: number) => Math.round(v * 10) / 10;
const PARES = AREAS_RX.map((_, i) => {
  const y = PASO * (i + 0.5), w = [92, 120, 137, 146, 148, 141][i]!, fin = [34, 38, 46, 60, 84, 108][i]!, baja = [46, 58, 66, 68, 62, 48][i]!;
  const p = (dx: number, dy: number) => `${n(CX + dx)} ${n(y + dy)}`;
  // Por detrás sale de la columna; por delante baja hacia el esternón y se apaga. `filo` son los dos bordes de cada tramo.
  const a1 = `${p(11, -47)}C${p(w * 0.36, -62)} ${p(w + 1, -58)} ${p(w + 4, 2)}`, a2 = `${p(w - 4, 3)}C${p(w - 9, -47)} ${p(w * 0.36, -51)} ${p(11, -36)}`;
  const f1 = `${p(w + 4, 2)}C${p(w + 5, 34)} ${p(w * 0.8, baja - 4)} ${p(fin, baja + 5)}`, f2 = `${p(fin, baja - 5)}C${p(w * 0.74, baja - 14)} ${p(w - 4, 28)} ${p(w - 4, 3)}`;
  return { y, borde: CX + w + 12, atras: `M${a1}L${a2}Z`, frente: `M${f1}L${f2}Z`, filoAtras: `M${a1}M${a2}`, filoFrente: `M${f1}M${f2}` };
});
/** La malla neuronal de la marca hace de bronquios. */
const NODOS = [[18, 146], [42, 110], [68, 84], [88, 124], [58, 160], [98, 170], [118, 214], [58, 210], [92, 242], [124, 284], [66, 274], [102, 318], [70, 336]] as const;
const HILOS = [[0, 1], [1, 2], [1, 3], [0, 4], [4, 5], [5, 6], [3, 5], [0, 7], [7, 8], [8, 9], [8, 6], [7, 10], [10, 11], [10, 12], [8, 11]] as const;
const ESPEJO = `matrix(-1 0 0 1 ${CX * 2} 0)`;

function Placa({ sel }: { sel: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 340 444" className="gh-rx-placa">
      <defs>
        <linearGradient id="gh-rx-luz" gradientUnits="userSpaceOnUse" x1={CX} x2={CX + 150} y1="0" y2="0"><stop stopColor="#22C7DB" /><stop offset="1" stopColor="#2ABF8A" /></linearGradient>
        <linearGradient id="gh-rx-luz2"><stop stopColor="#2ABF8A" stopOpacity="0" /><stop offset=".45" stopColor="#2ABF8A" stopOpacity=".5" /><stop offset="1" stopColor="#2ABF8A" /></linearGradient>
        <linearGradient id="gh-rx-hueso"><stop stopColor="#cdeefc" stopOpacity="0" /><stop offset=".45" stopColor="#cdeefc" stopOpacity=".5" /><stop offset="1" stopColor="#cdeefc" /></linearGradient>
        <linearGradient id="gh-rx-hilo" gradientUnits="userSpaceOnUse" x1={CX + 20} y1="90" x2={CX + 110} y2="330"><stop stopColor="#8A35E0" /><stop offset=".35" stopColor="#1791D2" /><stop offset=".62" stopColor="#22C7DB" /><stop offset="1" stopColor="#2ABF8A" /></linearGradient>
        <radialGradient id="gh-rx-torax"><stop stopColor="#a9dcf5" stopOpacity=".24" /><stop offset=".55" stopColor="#7cc0e6" stopOpacity=".11" /><stop offset="1" stopColor="#7cc0e6" stopOpacity="0" /></radialGradient>
        <g id="gh-rx-lado">
          <g fill="none" stroke="url(#gh-rx-hilo)" strokeWidth="1.6" opacity=".55">{HILOS.map(([a, b]) => <path key={`${a}-${b}`} d={`M${CX + NODOS[a][0]} ${NODOS[a][1]}L${CX + NODOS[b][0]} ${NODOS[b][1]}`} />)}</g>
          <g fill="url(#gh-rx-hilo)" opacity=".85">{NODOS.map(([x, y]) => <circle key={`${x}-${y}`} cx={CX + x} cy={y} r="3" />)}</g>
          <g fill="url(#gh-rx-hueso)" fillOpacity=".16">{PARES.map((c) => <path key={c.y} d={c.frente} />)}</g>
          <g fill="#b9e3f7" fillOpacity=".24">{PARES.map((c) => <path key={c.y} d={c.atras} />)}</g>
          <g fill="none" strokeWidth="1.2" strokeOpacity=".62"><g stroke="url(#gh-rx-hueso)">{PARES.map((c) => <path key={c.y} d={c.filoFrente} />)}</g><g stroke="#d6f2fd">{PARES.map((c) => <path key={c.y} d={c.filoAtras} />)}</g></g>
        </g>
      </defs>
      <ellipse cx={CX} cy="222" rx="196" ry="262" fill="url(#gh-rx-torax)" />
      <g stroke="#d6f2fd" strokeOpacity=".5" strokeWidth="1.2" fill="#b9e3f7" fillOpacity=".24">
        {Array.from({ length: 13 }, (_, i) => <rect key={i} x={CX - 12} y={-22 + i * 36.6} width="24" height="28" rx="6" />)}
      </g>
      <g fill="#e2f6ff" fillOpacity=".55">{Array.from({ length: 13 }, (_, i) => <ellipse key={i} cx={CX} cy={-7 + i * 36.6} rx="2.4" ry="6.5" />)}</g>
      <use href="#gh-rx-lado" /><use href="#gh-rx-lado" transform={ESPEJO} />
      {PARES.map((c, i) => {
        const par = <><path d={c.atras} /><path d={c.frente} className="gh-rx-frente" /></>;
        const dos = <>{par}<g transform={ESPEJO}>{par}</g></>;
        return (
          <g key={c.y} data-on={i === sel}>
            <g className="gh-rx-par"><g className="gh-rx-brillo">{dos}</g>{dos}</g>
            <path className="gh-rx-guia" d={`M${c.borde} ${c.y}H340`} /><circle className="gh-rx-punta" cx={c.borde} cy={c.y} r="3.4" />
          </g>
        );
      })}
    </svg>
  );
}

export function RadiografiaGH() {
  const a = useAliadoGH();
  const clave = !a ? null : a.nst ? `${a.marca.id}--gh-radiografia` : claveDe(a.marca, a.linea);
  const ref = useVista(clave, "sector");
  const [sel, setSel] = useState(2);
  const tocadas = useRef(new Set<string>());
  if (!a || !clave) return null;
  const { marca, linea, etiqueta, rel, nst } = a;
  if (!nst) return <section className="gh-rx-marco"><div className="gh-caja"><TarjetaMarca refEl={ref} marca={marca} espacio="sector" etiqueta={etiqueta} variante="destacada" area={AREA} /></div></section>;

  const area = AREAS_RX[sel]!;
  const tocar = (i: number) => {
    setSel(i);
    // Se cuenta una vez por área: así se sabe qué le duele más a la gente de Gestión Humana.
    const id = AREAS_RX[i]!.id;
    if (!tocadas.current.has(id)) { tocadas.current.add(id); registrar(claveDolor(marca.id, id), "sector", "clic"); }
  };

  return (
    <section aria-labelledby="gh-rx-t" className="gh-rx-marco">
      <div className="gh-caja">
        <div data-fx-seen className="gh-rx">
          <div className="gh-rx-rejilla">
            <div className="gh-rx-texto">
              <div className="gh-rx-de"><span className="gh-rx-logo"><LogoMarca marca={marca} className="h-[42px] max-w-none" /></span><span className="gh-rx-aliado">{etiqueta}</span></div>
              <h2 id="gh-rx-t">¿Dónde le duele a tu Gestión Humana?</h2>
              <p>Toca lo que más se repite en tu empresa y mira lo que te pregunta la radiografía de {NOMBRE_NST}.</p>
            </div>
            {/* La vista se cuenta con la placa: el bloque entero no cabe en un celular chiquito. */}
            <div ref={ref as Ref<HTMLDivElement>} className="gh-rx-cuerpo">
              <div className="gh-rx-hueco"><Placa sel={sel} /></div>
              <div role="group" aria-label="Lo que más se repite en tu empresa" className="gh-rx-lista">
                {AREAS_RX.map((x, i) => (
                  <button key={x.id} type="button" aria-pressed={i === sel} onClick={() => tocar(i)} className="gh-rx-duele"><span>{x.duele}</span></button>
                ))}
              </div>
            </div>
            <div className="gh-rx-respuesta">
              <div aria-live="polite" className="gh-rx-capitulo">
                <p className="gh-rx-area"><b>Capítulo {sel + 1} de 6</b> {area.area}</p>
                <p key={area.id} className="gh-rx-pregunta">{area.pregunta}</p>
              </div>
              <a href={enlaceLinea(marca, linea, "sector", "empresas")} target="_blank" rel={rel} onClick={() => registrar(clave, "sector", "clic")} className="gh-rx-btn">{linea.botonEmpresas || marca.boton} <ArrowUpRight aria-hidden="true" /></a>
              <p className="gh-rx-nota">Es gratis. Son 12 preguntas, toma unos 4 minutos e incluye un plan de 90 días. Para ver tu resultado no tienes que registrarte.</p>
            </div>
          </div>
          <p className="gh-rx-rutas"><b>¿Buscas crecer en el área?</b> Neuro Academia tiene rutas por puesto, de auxiliar a generalista.{" "}
            <a href={conSeguimiento(URL_RUTAS, marca.id, "sector", "gh-rutas")} target="_blank" rel={rel} onClick={() => registrar(`${marca.id}--gh-rutas`, "sector", "clic")}>Ver las rutas</a></p>
        </div>
      </div>
    </section>
  );
}

/* ---------- 3. Una línea junto a «Publicar mi vacante» ---------- */

export function FinalistaGH() {
  const a = useAliadoGH();
  const clave = a?.nst ? `${a.marca.id}--gh-finalista` : null;
  const ref = useVista(clave, "sector");
  if (!a || !clave) return null;
  const ficha = a.marca.ganchos.find((g) => g.id === "ficha");
  return (
    <p ref={ref as Ref<HTMLParagraphElement>} className="gh-finalista">
      <span className="gh-aliado-tag">{a.etiqueta}</span> ¿No tienes tiempo de filtrar CV? {NOMBRE_NST} busca y evalúa por ti, y te manda cada finalista en una sola página.{" "}
      <a href={conSeguimiento(ficha?.url ?? URL_FICHA, a.marca.id, "sector", "gh-finalista")} target="_blank" rel={a.rel} onClick={() => registrar(clave, "sector", "clic")}>{ficha?.boton || "Ver ficha de ejemplo"}</a>
    </p>
  );
}
