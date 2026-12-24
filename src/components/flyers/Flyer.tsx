/**
 * Los flyers de vacantes: doce plantillas y cada una es una idea (un carnet con espacio para tu nombre,
 * un tablero de salidas, un letrero pintado…). Las usan el generador público, el panel de empresas y el admin.
 * Se dibujan con HTML y CSS a tamaño real (1080 px de ancho) y el PNG sale del mismo nodo con html-to-image.
 * Todo se ajusta solo: --k achica parejo hasta que quepa y las líneas gigantes llenan el ancho.
 */
import { forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { LOGO_BROCHE, LOGO_CABEZA, LOGO_CUERPO, LOGO_MALETIN, LOGO_VIEWBOX } from "@/components/site/logo-paths";
import {
  contraste, enlaceBonito, fechaBonita, FORMATOS, limpiar, mezclar, paletaDe, salarioTexto, textoSobre, whatsappBonito,
  type Datos, type Diseno, type FormatoId, type PlantillaId,
} from "@/lib/flyers";
import { cargarFuentes } from "@/lib/flyers-fuentes";
import { enPuntos, objetoPara, objetoPintado, type ObjetoId } from "@/lib/flyers-objetos";
import { COMPROMISOS } from "@/lib/inclusion";

type Color = { a: string; ona: string; a2: string; a3: string; pop: string; c: string; onc: string; papel: string; tinta: string; sobrePapel: string };
type Ctx = {
  d: Datos; m: Diseno["mostrar"]; col: Color; qr: string | null; puesto: string; empresa: string; logo: string | null; foto: string | null;
  sal: string; salCorto: string; periodo: string; lugar: string; req: string[]; fun: string[]; ben: string[]; comp: string[];
  objeto: ObjetoId | null; formato: FormatoId; completo: boolean; conMarca: boolean; uid: string;
};

// ---------- Ayudas ----------
/** Parte el puesto en líneas parejas para los titulares gigantes. */
export function partir(t: string, max: number, lineasMax = 4): string[] {
  const palabras = t.trim().split(/\s+/).filter(Boolean);
  if (!palabras.length) return ["Tu puesto"];
  for (let tope = max; tope < 90; tope += 2) {
    const l: string[] = [];
    for (const p of palabras) {
      const u = l[l.length - 1];
      if (u !== undefined && `${u} ${p}`.length <= tope) l[l.length - 1] = `${u} ${p}`;
      else l.push(p);
    }
    // «de», «y», «al» no se quedan solas al final de una línea.
    for (let i = 0; i < l.length - 1; i++) {
      const w = l[i].split(" ");
      if (w.length > 1 && /^(de|del|y|e|o|en|la|el|para|a|al|con)$/i.test(w[w.length - 1])) { l[i + 1] = `${w.pop()} ${l[i + 1]}`; l[i] = w.join(" "); }
    }
    // Una línea que solo dice «de» se une a la siguiente.
    for (let i = l.length - 2; i >= 0; i--) if (l[i].length <= 3) l.splice(i, 2, `${l[i]} ${l[i + 1]}`);
    if (l.length <= lineasMax) return l;
  }
  return [t];
}
/** Titular gigante: mientras menos líneas, más grande. */
const Tit = ({ t, corte, lineas = 3, max }: { t: string; corte: number; lineas?: number; max: [number, number, number] }) => {
  const l = partir(t, corte, lineas);
  return <>{l.map((x, i) => <L key={i} max={max[Math.min(l.length, 3) - 1] * (l.length > 3 ? 0.8 : 1)}>{x}</L>)}</>;
};
/** «Duarte (San Francisco)» → «San Francisco». */
export const lugarCorto = (p: string) => (/\(([^)]+)\)/.exec(p)?.[1] ?? p).trim();
/** Blanco siempre que se lea bien; si no, la tinta oscura. */
const encima = (fondo: string, tinta: string) => (contraste("#ffffff", fondo) >= 3.3 ? "#ffffff" : tinta);
const separa = (a: string, b: string) => contraste(a, b);

/** Una línea que llena el ancho de su caja, hasta un tamaño máximo. */
const L = ({ max, children, className = "" }: { max: number; children: ReactNode; className?: string }) => <span data-ancho={max} className={`fx-l ${className}`}>{children}</span>;

type Icono = "pin" | "reloj" | "maleta" | "gente" | "dia" | "check" | "correo" | "chat" | "web" | "mas";
const TRAZOS: Record<Icono, ReactNode> = {
  pin: <><path d="M12 21.5s-7.5-6.4-7.5-12a7.5 7.5 0 0 1 15 0c0 5.600-7.500 12-7.500 12Z" /><circle cx="12" cy="9.500" r="2.600" /></>,
  reloj: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.300 2" /></>,
  maleta: <><rect x="3" y="7.500" width="18" height="12.500" rx="2.500" /><path d="M8.500 7.500V5.500a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2M3 13h18" /></>,
  gente: <><circle cx="9" cy="8" r="3.500" /><path d="M2.500 20c0-3.800 2.900-6 6.500-6s6.500 2.200 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.600c2.200.8 3.500 2.700 3.500 5.400" /></>,
  dia: <><rect x="3.500" y="5" width="17" height="15.500" rx="2.500" /><path d="M3.500 10h17M8 2.800v4M16 2.800v4" /></>,
  check: <path d="m4.500 12.500 5 5L20 7" />,
  correo: <><rect x="2.500" y="5" width="19" height="14.500" rx="2.500" /><path d="m3.500 7 8.500 6.500L20.500 7" /></>,
  chat: <path d="M12 3.500a8.500 8.500 0 0 0-7.300 12.900L3.500 20.500l4.200-1.200A8.500 8.500 0 1 0 12 3.500Z" />,
  web: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.500 2.500 3.800 5.600 3.800 9s-1.300 6.500-3.800 9c-2.500-2.500-3.800-5.600-3.800-9S9.500 5.500 12 3Z" /></>,
  mas: <path d="M12 4.500v15M4.500 12h15" />,
};
const Ico = ({ i }: { i: Icono }) => <svg viewBox="0 0 24 24" className="fx-ico" fill="none" stroke="currentColor" strokeWidth={i === "check" ? 3.6 : 2.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{TRAZOS[i]}</svg>;

const datosDe = (c: Ctx, sinLugar = false) => [
  !sinLugar && c.lugar ? { i: "pin" as const, t: c.lugar } : null,
  c.d.modalidad || c.d.jornada ? { i: "maleta" as const, t: [c.d.modalidad, c.d.jornada].filter(Boolean).join(", ") } : null,
  c.d.horario.trim() ? { i: "reloj" as const, t: c.d.horario.trim() } : null,
  c.d.cantidad.trim() ? { i: "gente" as const, t: c.d.cantidad.trim() } : null,
].filter(Boolean) as { i: Icono; t: string }[];

// ---------- Piezas comunes ----------
function MarcaEnlace({ claro }: { claro: boolean }) {
  const [x, y] = claro ? ["#ffffff", "#8fc0ff"] : ["#0a2f5c", "#1d6ff2"];
  return (
    <span className="fx-enlace" style={{ color: x }}>
      <svg viewBox={LOGO_VIEWBOX} aria-hidden="true"><path d={LOGO_CABEZA} fill={x} /><path d={LOGO_CUERPO} fill={x} /><path d={LOGO_MALETIN} fill={y} /><path d={LOGO_BROCHE} fill={y} /></svg>
      <span>Enlace Laboral</span>
    </span>
  );
}
/** Quién firma: el logo o el nombre de la empresa. En los flyers de Enlace firma Enlace. */
function Firma({ c, fondo }: { c: Ctx; fondo: string }) {
  if (c.conMarca) return <span className="fx-firmas"><MarcaEnlace claro={textoSobre(fondo) === "#ffffff"} />{c.logo && <img src={c.logo} alt="" className="fx-logo" />}</span>;
  if (c.logo) return <img src={c.logo} alt="" className="fx-logo" />;
  return c.empresa ? <span className="fx-emp">{c.empresa}</span> : <span />;
}
const Arriba = ({ c, fondo, children }: { c: Ctx; fondo: string; children?: ReactNode }) => <div className="fx-arriba"><Firma c={c} fondo={fondo} />{children ?? <span className="fx-cab">{c.d.cabecera}</span>}</div>;
/** El nombre de la empresa, cuando arriba va el logo o firma Enlace. */
const nombreEmpresa = (c: Ctx) => (c.conMarca ? c.empresa : "");

function Objeto({ c, color, className = "", id, alto = 300 }: { c: Ctx; color: string; className?: string; id?: ObjetoId; alto?: number }) {
  const o = id ?? c.objeto;
  const src = useImagen(o ? () => objetoPintado(o, color) : null, `${o}:${color}`);
  return <div className={`fx-vis ${className}`} style={{ minHeight: `calc(${alto}px * var(--k))` }}>{src && <img src={src} alt="" />}</div>;
}
function useImagen(f: (() => Promise<string>) | null, clave: string): string | null {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    if (!f) { setSrc(null); return; }
    f().then((u) => { if (vivo) setSrc(u); }).catch(() => { if (vivo) setSrc(null); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);
  return src;
}

const Datos_ = ({ c, sinLugar, cls = "" }: { c: Ctx; sinLugar?: boolean; cls?: string }) => {
  const l = datosDe(c, sinLugar);
  return l.length ? <div className={`fx-datos ${cls}`}>{l.map((x) => <span key={x.t}><Ico i={x.i} />{x.t}</span>)}</div> : null;
};
const Lista = ({ t, l, i = "check" }: { t?: string; l: string[]; i?: Icono }) => (l.length ? <div className="fx-lista">{t && <b className="fx-sub">{t}</b>}<ul>{l.map((x, n) => <li key={n}><i><Ico i={i} /></i><span>{x}</span></li>)}</ul></div> : null);
/** Requisitos, funciones, beneficios y compromisos: el mismo orden en todas, cada plantilla los viste a su manera. */
function Detalle({ c, sinBen = false, cls = "" }: { c: Ctx; sinBen?: boolean; cls?: string }) {
  const ben = sinBen ? [] : c.ben;
  if (!c.req.length && !c.fun.length && !ben.length && !c.comp.length) return null;
  const doble = c.req.length > 0 && (ben.length > 0 || c.fun.length > 0);
  return (
    <div className={`fx-det ${doble ? "fx-doble" : ""} ${cls}`}>
      <Lista t="Lo que pedimos" l={c.req} />
      <Lista t="Lo que harás" l={c.fun} />
      <Lista t="Lo que ofrecemos" l={ben} i="mas" />
      {c.comp.length > 0 && <div className="fx-comp">{c.comp.map((x) => <span key={x}>{x}</span>)}</div>}
    </div>
  );
}
function Aplica({ c, titulo = "Escanea y aplica", cls = "" }: { c: Ctx; titulo?: string; cls?: string }) {
  const { d } = c;
  const conQr = c.m.qr && c.qr;
  const l = [
    d.correo.trim() && { i: "correo" as const, t: d.correo.trim() },
    d.whatsapp.replace(/\D/g, "").length >= 10 && { i: "chat" as const, t: whatsappBonito(d.whatsapp) },
    d.enlace.trim() && { i: "web" as const, t: enlaceBonito(d.enlace) },
    d.extraAplicar.trim() && { i: "pin" as const, t: d.extraAplicar.trim() },
    d.fechaLimite && { i: "dia" as const, t: `Hasta el ${fechaBonita(d.fechaLimite)}` },
  ].filter(Boolean) as { i: Icono; t: string }[];
  if (!l.length && !conQr) return null;
  return (
    <div className={`fx-ap ${cls}`}>
      {conQr && <img src={c.qr!} alt="" className="fx-qr" />}
      <div className="fx-ap-t"><b>{conQr ? titulo : "Aplica aquí"}</b>{l.map((x) => <span key={x.t}><Ico i={x.i} />{x.t}</span>)}</div>
    </div>
  );
}
const Pie = ({ c }: { c: Ctx }) => (c.m.antiestafa || (c.m.marca && !c.conMarca) ? (
  <div className="fx-pie">{c.m.antiestafa && <span>Aplicar es gratis. Nunca pagues por un empleo.</span>}{c.m.marca && !c.conMarca && <span>Hecho en <b>enlacelaboralrd.com</b></span>}</div>
) : null);

// ---------- Las doce ideas ----------
const T: Record<PlantillaId, (c: Ctx) => ReactNode> = {
  // El objeto del oficio sale del papel, por encima del titular.
  protagonista: (c) => (
    <>
      <div className="pr-sol" />
      <div className="fx-in">
        <Arriba c={c} fondo={c.col.a} />
        <h1 className="pr-tit"><Tit t={c.puesto.toUpperCase()} corte={11} max={[440, 350, 300]} /></h1>
        <div className="pr-medio">
          <Objeto c={c} color={c.col.pop === c.col.c ? c.col.c : c.col.papel} alto={380} />
          <div className="pr-lado">
            {nombreEmpresa(c) && <span className="fx-emp2">{nombreEmpresa(c)}</span>}
            {c.sal && <div className="pr-sal"><L max={96}>{c.salCorto}</L><span>{c.periodo}</span></div>}
            <Datos_ c={c} />
          </div>
        </div>
        <div className="pr-hoja"><Detalle c={c} /><Aplica c={c} /></div>
        <Pie c={c} />
      </div>
    </>
  ),

  // Un carnet de la empresa con el espacio de tu nombre en blanco.
  carnet: (c) => (
    <>
      <div className="ca-trama">{Array.from({ length: 7 }, (_, i) => <span key={i}>{Array.from({ length: 5 }, () => c.d.cabecera).join("   ")}</span>)}</div>
      <div className="ca-cinta" />
      <div className="fx-in">
        <div className="ca-carnet">
          <div className="ca-gancho" />
          <div className="ca-cara">
            <div className="ca-cab"><Firma c={c} fondo={c.col.a} /><span>{c.d.cabecera}</span></div>
            <div className="ca-cuerpo">
              <div className="ca-foto"><svg viewBox="0 0 100 120" aria-hidden="true"><circle cx="50" cy="44" r="21" /><path d="M12 120c0-26 16-42 38-42s38 16 38 42Z" /></svg><em>Aquí vas tú</em></div>
              <div className="ca-dat">
                <small>Nombre</small><div className="ca-nom"><L max={92}>Tu nombre aquí</L></div>
                <small>Puesto</small><h1>{c.puesto}</h1>
                {nombreEmpresa(c) && <p>{nombreEmpresa(c)}</p>}
              </div>
            </div>
            <div className="ca-tabla">
              {c.sal && <div className="ca-sal"><small>Salario</small><b>{c.salCorto} <small style={{ display: "inline" }}>{c.periodo}</small></b></div>}
              {c.lugar && <div><small>Lugar</small><b>{c.lugar}</b></div>}
              {(c.d.jornada || c.d.modalidad) && <div><small>Jornada</small><b>{[c.d.jornada, c.d.modalidad].filter(Boolean).join(", ")}</b></div>}
              {c.d.horario.trim() && <div><small>Horario</small><b>{c.d.horario}</b></div>}
              {c.d.cantidad.trim() && <div><small>Disponibles</small><b>{c.d.cantidad}</b></div>}
            </div>
          </div>
        </div>
        <div className="ca-abajo"><Detalle c={c} /><Aplica c={c} titulo="Escanea y reclámalo" /></div>
        <Pie c={c} />
      </div>
    </>
  ),

  // Tablero de aeropuerto con las letras que giran.
  tablero: (c) => {
    const lineas = partir(c.puesto.toUpperCase(), 11, 4);
    const n = Math.max(9, ...lineas.map((l) => l.length));
    const filas = [
      c.lugar && { t: "Destino", v: c.lugar },
      c.sal && { t: "Salario", v: c.salCorto, r: true },
      (c.d.horario || c.d.jornada || c.d.modalidad) && { t: "Horario", v: c.d.jornada || c.d.horario || c.d.modalidad },
      c.d.cantidad && { t: "Cupos", v: c.d.cantidad },
      { t: "Estado", v: "Abordando", r: true },
    ].filter(Boolean) as { t: string; v: string; r?: boolean }[];
    return (
      <div className="fx-in">
        <Arriba c={c} fondo={c.col.tinta}><span className="ta-puerta"><small>Puerta</small><b>1</b></span></Arriba>
        <div className="ta-cab"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2.500 19.500h19v2h-19zM22 9.600c-.3-1-1.300-1.500-2.300-1.200l-5.200 1.400L7.800 3.500l-2 .5 4 7-5 1.300-2-1.500-1.400.4 2.600 4.500L20.600 12c1-.3 1.600-1.400 1.400-2.400Z" /></svg><div className="ta-cab-t"><L max={92}>Próxima salida: tu nuevo empleo</L></div></div>
        <h1 className="ta-panel" style={{ "--n": n } as CSSProperties} aria-label={c.puesto}>
          {lineas.map((l, i) => <span key={i} className="ta-fila">{l.padEnd(n).split("").map((x, j) => <i key={j}><b>{x === " " ? "\u00a0" : x}</b></i>)}</span>)}
        </h1>
        {nombreEmpresa(c) && <p className="fx-emp2">{nombreEmpresa(c)}</p>}
        <div className="ta-tabla">{filas.map((f) => <div key={f.t} className={f.r ? "ta-r" : ""}><small>{f.t}</small><span className="ta-v"><L max={74}>{f.v}</L></span></div>)}</div>
        <Detalle c={c} />
        <Aplica c={c} titulo="Escanea y aborda" />
        <Pie c={c} />
      </div>
    );
  },

  // El puesto vacío, solo, bajo una luz de escenario.
  silla: (c) => (
    <>
      <div className="si-luz" /><div className="si-piso" />
      <div className="fx-in">
        <Arriba c={c} fondo={c.col.tinta} />
        <h2 className="si-frase"><L max={190}>Falta alguien</L><L max={190}>aquí.</L></h2>
        <Objeto c={c} color={separa(c.col.a, c.col.tinta) >= 1.9 ? c.col.a : c.col.pop} className="si-obj" alto={430} />
        <div className="si-pie">
          <h1>{c.puesto}</h1>
          {nombreEmpresa(c) && <p className="fx-emp2">{nombreEmpresa(c)}</p>}
          {c.sal && <p className="si-sal">{c.salCorto} <small>{c.periodo}</small></p>}
          <Datos_ c={c} />
        </div>
        <Detalle c={c} />
        <Aplica c={c} titulo="¿Eres tú? Escanea" />
        <Pie c={c} />
      </div>
    </>
  ),

  // Letrero pintado a mano, con sombra gruesa y rayos.
  rotulo: (c) => (
    <>
      <div className="ro-rayos" /><div className="ro-marco" />
      <div className="fx-in">
        <Arriba c={c} fondo={c.col.a}><span /></Arriba>
        <div className="ro-lazo"><span>{c.d.cabecera}</span></div>
        <h1 className="ro-tit"><Tit t={c.puesto} corte={11} max={[330, 280, 250]} /></h1>
        {nombreEmpresa(c) && <p className="ro-emp">{nombreEmpresa(c)}</p>}
        <div className="ro-medio">
          <Objeto c={c} color={c.col.c} alto={300} />
          {c.sal && <div className="ro-sal"><div><L max={70}>{c.salCorto.split(/\s*–\s*/)[0]}</L>{/–/.test(c.salCorto) && <><small>hasta</small><L max={70}>{`RD$${c.salCorto.split(/\s*–\s*/)[1]}`}</L></>}<small>{c.periodo}</small></div></div>}
        </div>
        <div className="ro-tabla"><Datos_ c={c} /><Detalle c={c} /><Aplica c={c} titulo="¡Escanea y aplica!" /></div>
        <Pie c={c} />
      </div>
    </>
  ),

  // La conversación del grupo familiar donde siempre cae la vacante.
  chat: (c) => (
    <div className="fx-in">
      <div className="ch-barra"><span className="ch-av">{["F", "T", "P"].map((x) => <i key={x}>{x}</i>)}</span><div><b>La familia</b><small>Tía, primo, mami y 14 más</small></div><Firma c={c} fondo={c.col.tinta} /></div>
      <div className="ch-hilo">
        <div className="ch-m ch-otro"><small>Tía</small>¿Y ya conseguiste trabajo?</div>
        <div className="ch-m ch-yo">Todavía, tía. Sigo buscando.</div>
        <div className="ch-m ch-otro ch-carta">
          <small>Primo</small><span className="ch-t">Mira esta. Es para ti.</span>
          <div className="ch-tar">
            <div className="ch-img"><Objeto c={c} color={c.col.pop === c.col.c ? c.col.c : c.col.papel} alto={270} /></div>
            <div className="ch-tx"><span className="ch-cab">{c.d.cabecera}</span><h1>{c.puesto}</h1>{(nombreEmpresa(c) || (c.logo && c.empresa)) && <p className="fx-emp2">{c.empresa}</p>}{c.sal && <p className="ch-sal"><L max={70}>{c.salCorto}</L><small>{c.periodo}</small></p>}<Datos_ c={c} /></div>
            <Detalle c={c} />
          </div>
        </div>
        <div className="ch-m ch-yo ch-fin">¡Aplicando ahora mismo!<Ico i="check" /></div>
      </div>
      <Aplica c={c} titulo="Aplica o reenvíalo" />
      <Pie c={c} />
    </div>
  ),

  // Mosaico criollo: el piso de las casas de aquí, en los colores de la empresa.
  baldosa: (c) => (
    <>
      <Mosaico c={c} />
      <div className="fx-in">
        <div className="ba-placa">
          <Objeto c={c} color={c.col.sobrePapel} className="ba-obj" alto={250} />
          <span className="ba-cab">{c.d.cabecera}</span>
          <h1 className="ba-tit"><Tit t={c.puesto} corte={13} max={[250, 180, 150]} /></h1>
          <Firma c={c} fondo={c.col.papel} />
          {nombreEmpresa(c) && <span className="fx-emp2">{nombreEmpresa(c)}</span>}
          {c.sal && <div className="ba-sal">{c.salCorto} <small>{c.periodo}</small></div>}
          <Datos_ c={c} />
          <Detalle c={c} />
          <Aplica c={c} />
          <Pie c={c} />
        </div>
      </div>
    </>
  ),

  // Un volante de pago con tu puesto: los beneficios son líneas y el total es el salario.
  volante: (c) => (
    <>
      <div className="vo-bola" />
      <div className="fx-in">
        <Arriba c={c} fondo={c.col.a} />
        <div className="vo-frase"><L max={170}>Tu próximo volante</L></div>
        <div className="vo-ranura" />
        <div className="vo-papel">
          <h1>{c.puesto}</h1>
          {nombreEmpresa(c) && <p className="fx-emp2">{nombreEmpresa(c)}</p>}
          <div className="vo-lin">
            {c.lugar && <div><span>Lugar</span><u /><b>{c.lugar}</b></div>}
            {(c.d.jornada || c.d.modalidad) && <div><span>Jornada</span><u /><b>{[c.d.jornada, c.d.modalidad].filter(Boolean).join(", ")}</b></div>}
            {c.d.horario.trim() && <div><span>Horario</span><u /><b>{c.d.horario}</b></div>}
            {c.d.cantidad.trim() && <div><span>Disponibles</span><u /><b>{c.d.cantidad}</b></div>}
          </div>
          {c.ben.length > 0 && <div className="vo-lin vo-ben">{c.ben.map((b) => <div key={b}><span>{b}</span><u /><b>Incluido</b></div>)}</div>}
          <div className="vo-total"><span>{c.sal ? `Total ${c.periodo}` : "Salario"}</span><div><L max={150}>{c.sal ? c.salCorto : "Se conversa"}</L></div></div>
          <Detalle c={c} sinBen />
          <Aplica c={c} titulo="Escanea y cóbralo" />
        </div>
        <Pie c={c} />
      </div>
    </>
  ),

  // Serigrafía a dos tintas: puntos gruesos y letras encimadas.
  cartel: (c) => <Cartel c={c} />,

  // La vacante en la portada de una revista.
  portada: (c) => (
    <>
      <div className="po-fondo">{c.foto ? <img src={c.foto} alt="" /> : <div className="po-halo" />}</div>
      {c.foto && <div className="po-velo" />}
      <div className="fx-in">
        <div className="po-mast"><L max={300}>{(c.empresa && c.empresa.length <= 16 ? c.empresa : "Vacante").toUpperCase()}</L></div>
        <div className="po-ed"><span>{c.d.cabecera}</span>{c.lugar && <span>Edición {lugarCorto(c.lugar)}</span>}{c.empresa.length > 16 && <span>{c.empresa}</span>}</div>
        <div className="po-centro">
          {!c.foto ? <Objeto c={c} color={c.col.pop === c.col.c ? c.col.c : c.col.papel} alto={430} /> : <div className="po-hueco" />}
          {c.ben.length > 0 && <div className="po-lat">{c.ben.map((b, i) => <p key={b} className={i % 2 ? "po-alt" : ""}>{b}</p>)}</div>}
        </div>
        <h1 className="po-tit"><Tit t={c.puesto} corte={15} max={[300, 210, 170]} /></h1>
        <div className="po-fila">{c.sal && <span className="po-sal">{c.salCorto} <small>{c.periodo}</small></span>}<Datos_ c={c} sinLugar={!!c.lugar && lugarCorto(c.lugar) === c.lugar} /></div>
        <Detalle c={c} sinBen />
        <div className="po-base"><Aplica c={c} />{(c.logo || c.conMarca) && <Firma c={c} fondo={c.foto ? "#000000" : c.col.a} />}</div>
        <Pie c={c} />
      </div>
    </>
  ),

  // Letrero de neón en la pared de ladrillo.
  neon: (c) => (
    <>
      <div className="ne-pared" /><div className="ne-brillo" />
      <div className="fx-in">
        <Arriba c={c} fondo="#000000"><span /></Arriba>
        <div className="ne-letrero"><i /><div className="ne-cab">{partir(c.d.cabecera, 11, 2).map((l, i) => <L key={i} max={190}>{l}</L>)}</div></div>
        <Objeto c={c} color={c.col.a} className="ne-obj" alto={330} />
        <h1 className="ne-tit">{c.puesto}</h1>
        {nombreEmpresa(c) && <p className="fx-emp2">{nombreEmpresa(c)}</p>}
        {c.sal && <div className="ne-sal"><L max={104}>{c.salCorto}</L><small>{c.periodo}</small></div>}
        <Datos_ c={c} />
        <Detalle c={c} />
        <Aplica c={c} />
        <Pie c={c} />
      </div>
    </>
  ),

  // El rompecabezas del equipo, con la pieza que falta.
  pieza: (c) => (
    <>
      <Rompecabezas c={c} />
      <div className="fx-in">
        <Arriba c={c} fondo={c.col.a} />
        <div className="pi-zona">
          <div className="pi-pieza">
            <svg viewBox="0 0 700 620" preserveAspectRatio="none" aria-hidden="true"><path d={PIEZA} /></svg>
            <div className="pi-txt"><span>La pieza que falta</span><h1><Tit t={c.puesto} corte={11} lineas={4} max={[190, 140, 104]} /></h1></div>
          </div>
        </div>
        <div className="pi-hoja">
          {nombreEmpresa(c) && <p className="fx-emp2">{nombreEmpresa(c)}</p>}
          {c.sal && <div className="pi-sal"><L max={120}>{c.salCorto}</L><small>{c.periodo}</small></div>}
          <Datos_ c={c} /><Detalle c={c} /><Aplica c={c} titulo="Encaja aquí" />
        </div>
        <Pie c={c} />
      </div>
    </>
  ),
};

// Pieza de rompecabezas: pestaña arriba y a la derecha, hueco abajo y a la izquierda.
const PIEZA = "M70 100 H285 C300 100 305 88 296 76 C270 40 300 4 350 4 C400 4 430 40 404 76 C395 88 400 100 415 100 H600 V275 C600 290 612 295 624 286 C660 262 696 290 696 340 C696 390 660 418 624 394 C612 385 600 390 600 405 V600 H415 C400 600 395 588 404 576 C430 540 400 504 350 504 C300 504 270 540 296 576 C305 588 300 600 285 600 H70 V405 C70 390 82 385 94 394 C130 418 166 390 166 340 C166 290 130 262 94 286 C82 295 70 290 70 275 Z";

function Rompecabezas({ c }: { c: Ctx }) {
  const id = `rz${c.uid}`;
  return (
    <svg className="pi-fondo" aria-hidden="true">
      <defs>
        <pattern id={id} width="360" height="360" patternUnits="userSpaceOnUse" patternTransform="translate(-60 -20)">
          <rect width="180" height="180" fill={c.col.a} /><rect x="180" y="180" width="180" height="180" fill={c.col.a} /><rect x="180" width="180" height="180" fill={c.col.a2} /><rect y="180" width="180" height="180" fill={c.col.a2} />
          {[[180, 90, c.col.a], [360, 90, c.col.a2], [0, 90, c.col.a2], [180, 270, c.col.a2], [360, 270, c.col.a], [0, 270, c.col.a]].map(([x, y, f], i) => <g key={i} fill={f as string} stroke={c.col.a3} strokeWidth="4"><path d={`M${x} ${+y - 16}c10 0 14 7 24 2 22-12 38 0 38 14s-16 26-38 14c-10-5-14 2-24 2`} /></g>)}
          {[[90, 180, c.col.a], [270, 180, c.col.a2], [90, 360, c.col.a2], [270, 360, c.col.a], [90, 0, c.col.a2], [270, 0, c.col.a]].map(([x, y, f], i) => <g key={i} fill={f as string} stroke={c.col.a3} strokeWidth="4"><path d={`M${+x - 16} ${y}c0 10 7 14 2 24-12 22 0 38 14 38s26-16 14-38c-5-10 2-14 2-24`} /></g>)}
          <path d="M180 0v72M180 108v144M180 288v72M0 0v72M0 108v144M0 288v72M0 180h72M108 180h144M288 180h72M0 0h72M108 0h144M288 0h72" stroke={c.col.a3} strokeWidth="4" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

function Mosaico({ c }: { c: Ctx }) {
  const id = `mo${c.uid}`;
  const { a, c: x, papel: p, tinta: t } = c.col;
  const petalo = "M90 90C60 66 60 34 90 8c30 26 30 58 0 82Z";
  return (
    <svg className="ba-piso" aria-hidden="true">
      <defs>
        <pattern id={id} width="180" height="180" patternUnits="userSpaceOnUse">
          <rect width="180" height="180" fill={a} />
          {[[0, 0], [180, 0], [0, 180], [180, 180]].map(([u, v], i) => <g key={i}><circle cx={u} cy={v} r="66" fill={t} /><circle cx={u} cy={v} r="54" fill={p} /><circle cx={u} cy={v} r="38" fill={x} /><circle cx={u} cy={v} r="16" fill={p} /></g>)}
          <g fill={p}>{[0, 90, 180, 270].map((g) => <path key={g} d={petalo} transform={`rotate(${g} 90 90)`} />)}</g>
          <g fill={x}>{[45, 135, 225, 315].map((g) => <path key={g} d="M90 90C76 74 76 56 90 40c14 16 14 34 0 50Z" transform={`rotate(${g} 90 90)`} />)}</g>
          <circle cx="90" cy="90" r="13" fill={t} />
          <path d="M0 0H180V180H0Z" fill="none" stroke={t} strokeOpacity=".28" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

function Cartel({ c }: { c: Ctx }) {
  const alto = c.formato === "historia" ? 1040 : c.formato === "cuadrado" ? 620 : 800;
  const origen = c.foto ? { foto: c.foto } : c.objeto ? { objeto: c.objeto } : null;
  const clave = `${c.foto ? c.foto.length + c.foto.slice(-30) : c.objeto}:${alto}`;
  // Tinta de los puntos y mancha de color: la mancha siempre clara, para que el titular se lea encima.
  const t1 = c.col.sobrePapel;
  const t2 = [c.col.c, c.col.a].find((x) => x !== t1 && separa(x, c.col.tinta) >= 4.5 && separa(x, t1) >= 1.8) ?? mezclar(c.col.a, "#ffffff", 0.62);
  const uno = useImagen(origen ? () => enPuntos(origen, t1, 1080, alto) : null, `${clave}:${t1}`);
  return (
    <>
      <div className={`cr-img ${c.foto ? "cr-foto" : ""}`} style={{ height: alto }}><span style={{ background: t2 }} />{uno && <img src={uno} alt="" />}</div>
      <div className="fx-in">
        <Arriba c={c} fondo={c.col.papel} />
        <div className="cr-aire" />
        <h1 className="cr-tit"><Tit t={c.puesto.toUpperCase()} corte={11} lineas={4} max={[330, 260, 220]} /></h1>
        {nombreEmpresa(c) && <p className="fx-emp2">{nombreEmpresa(c)}</p>}
        <div className="cr-franja">{c.sal && <b>{c.salCorto} <small>{c.periodo}</small></b>}<Datos_ c={c} /></div>
        <Detalle c={c} />
        <Aplica c={c} />
        <Pie c={c} />
      </div>
    </>
  );
}

// ---------- Ajuste ----------
const KMAX: Record<FormatoId, number> = { historia: 1.3, ig: 1.08, post: 1.02, carta: 1.04, cuadrado: 0.92 };

function encajar(raiz: HTMLElement, formato: FormatoId) {
  const dentro = raiz.querySelector<HTMLElement>(".fx-in");
  if (!dentro) return;
  const lineas = [...raiz.querySelectorAll<HTMLElement>("[data-ancho]")];
  // Títulos en párrafo: si una palabra larga no cabe, también cuenta como que sobra.
  const cajas = [...raiz.querySelectorAll<HTMLElement>("h1")];
  const poner = (k: number) => {
    raiz.style.setProperty("--k", k.toFixed(4));
    for (const el of lineas) {
      const padre = el.parentElement!;
      const cs = getComputedStyle(padre);
      const caja = padre.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      el.style.fontSize = "100px";
      const ancho = el.offsetWidth || 1;
      el.style.fontSize = `${Math.min(Number(el.dataset.ancho) * k, ((100 * caja) / ancho) * 0.985).toFixed(2)}px`;
    }
  };
  // scrollHeight no cuenta el margen de abajo: se mide contra el último bloque.
  const abajo = dentro.clientHeight - parseFloat(getComputedStyle(dentro).paddingBottom);
  const ultimo = dentro.lastElementChild as HTMLElement | null;
  const sobra = () => (!!ultimo && ultimo.offsetTop + ultimo.offsetHeight > abajo + 1) || dentro.scrollHeight > dentro.clientHeight + 1 || cajas.some((x) => x.scrollWidth > x.clientWidth + 2);
  let hi = KMAX[formato];
  poner(hi);
  if (!sobra()) return;
  let lo = 0.3;
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2;
    poner(mid);
    if (sobra()) hi = mid; else lo = mid;
  }
  poner(lo);
}

export type FlyerRef = { nodo: HTMLDivElement | null; ajustar: () => void };

/** Un flyer a tamaño real. El que lo muestra decide la escala con un contenedor. `deEnlace`: firma Enlace Laboral. */
export const Flyer = forwardRef<FlyerRef, { d: Datos; dis: Diseno; qr: string | null; deEnlace?: boolean }>(function Flyer({ d, dis, qr, deEnlace = false }, ref) {
  const raiz = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [letras, setLetras] = useState(false);
  useEffect(() => { let v = true; void cargarFuentes().then(() => { if (v) setLetras(true); }); return () => { v = false; }; }, []);
  const formato = FORMATOS.find((x) => x.id === dis.formato) ?? FORMATOS[0];
  const p = paletaDe(dis);
  const m = dis.mostrar;
  const completo = dis.detalle === "completo";
  const ona = encima(p.a, p.tinta);
  const col: Color = {
    a: p.a, ona, c: p.c, papel: p.papel, tinta: p.tinta,
    onc: encima(p.c, p.tinta),
    a2: mezclar(p.a, ona === "#ffffff" ? "#ffffff" : p.tinta, 0.1),
    a3: mezclar(p.a, "#000000", 0.28),
    pop: contraste(p.c, p.a) >= 2.6 ? p.c : ona,
    sobrePapel: [p.a, p.c, p.tinta].find((x) => contraste(x, p.papel) >= 3.4) ?? p.tinta,
  };
  const sal = salarioTexto(d);
  // «8:00 a. m.» no se parte en dos líneas.
  const horario = d.horario.trim().replace(/\s+([ap])\.?\s*m\.?(?=\s|$|,)/gi, "\u00a0$1.\u00a0m.");
  const c: Ctx = {
    d: { ...d, horario }, m, col, qr, uid, completo, sal,
    puesto: d.puesto.trim() || "Nombre del puesto",
    empresa: d.empresa.trim(),
    logo: m.logo ? d.logo : null,
    foto: m.foto ? d.foto : null,
    salCorto: sal.replace(new RegExp(`\\s*${d.periodo}$`), ""),
    periodo: d.periodo,
    lugar: d.ubicacion.trim(),
    req: limpiar(d.requisitos).slice(0, completo ? 8 : 3),
    fun: m.funciones && completo ? limpiar(d.funciones) : [],
    ben: m.beneficios ? limpiar(d.beneficios).slice(0, completo ? 10 : 3) : [],
    comp: m.compromisos ? COMPROMISOS.filter((x) => d.compromisos.includes(x.id)).map((x) => x.t).slice(0, completo ? 5 : 2) : [],
    objeto: dis.objeto === "ninguno" ? null : dis.objeto !== "auto" ? dis.objeto : dis.plantilla === "silla" ? "silla" : objetoPara(d.puesto),
    formato: formato.id, conMarca: deEnlace,
  };
  const popT = contraste(p.c, p.tinta) >= 3 ? p.c : contraste(p.a, p.tinta) >= 3 ? p.a : p.papel;
  const estilo = {
    width: formato.w, height: formato.h,
    "--a": col.a, "--ona": col.ona, "--a2": col.a2, "--a3": col.a3, "--c": col.c, "--onc": col.onc, "--pop": col.pop, "--onpop": encima(col.pop, p.tinta),
    "--papel": col.papel, "--tinta": col.tinta, "--sp": col.sobrePapel, "--popt": popT, "--onpopt": encima(popT, p.tinta),
    "--neon": mezclar(p.c, "#ffffff", contraste(p.c, "#000000") < 5 ? 0.45 : 0.1), "--neon2": mezclar(p.a, "#ffffff", contraste(p.a, "#000000") < 5 ? 0.45 : 0.1),
  } as CSSProperties;

  const ajustar = () => { if (raiz.current) encajar(raiz.current, formato.id); };
  useImperativeHandle(ref, () => ({ get nodo() { return raiz.current; }, ajustar }));
  const huella = JSON.stringify([{ ...d, logo: d.logo?.length, foto: d.foto?.length }, dis, !!qr, letras, deEnlace]);
  useLayoutEffect(() => {
    ajustar();
    const imgs = [...(raiz.current?.querySelectorAll<HTMLImageElement>("img.fx-logo") ?? [])].filter((i) => !i.complete);
    imgs.forEach((i) => i.addEventListener("load", ajustar, { once: true }));
    return () => imgs.forEach((i) => i.removeEventListener("load", ajustar));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [huella]);
  const Idea = T[dis.plantilla] ?? T.protagonista;
  return <div ref={raiz} className={`fx fx-t-${dis.plantilla} fx-f-${formato.id} ${completo ? "fx-todo" : ""}`} style={estilo}><style>{CSS}</style><Plantilla key={dis.plantilla} f={Idea} c={c} /></div>;
});
const Plantilla = ({ f, c }: { f: (c: Ctx) => ReactNode; c: Ctx }) => <>{f(c)}</>;

// ---------- Estilos ----------
// [34] significa 34 px que se achican con --k; lo demás son px fijos.
const CSS = `
.fx{--k:1;--px:72px;--py:64px;position:relative;overflow:hidden;box-sizing:border-box;background:var(--a);color:var(--ona);font-family:"FL Archivo",system-ui,sans-serif;font-weight:500;font-stretch:100%;line-height:1.2;word-spacing:.05em;-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision;-webkit-text-size-adjust:none;text-size-adjust:none}
.fx *,.fx *::before,.fx *::after{box-sizing:border-box;margin:0;padding:0}
.fx img{display:block;max-width:none}
.fx em{font-style:normal}
.fx-f-historia{--py:120px}.fx-f-cuadrado{--px:60px;--py:48px}
.fx-in{position:relative;height:100%;display:flex;flex-direction:column;padding:var(--py) var(--px) calc(var(--py)*.72);gap:[26]}
.fx-in>*{flex-shrink:0}
.fx-l{display:block;width:max-content;white-space:nowrap;line-height:.92}
.fx-ico{width:1.08em;height:1.08em;flex:none}
.fx-arriba{display:flex;align-items:center;justify-content:space-between;gap:24px;min-height:[64]}
.fx-logo{height:auto;width:auto;max-height:[104];max-width:320px;object-fit:contain;background:#fff;border-radius:[18];padding:[12] [18]}
.fx-emp{font-weight:800;font-size:[46];line-height:1.05;letter-spacing:-.02em}
.fx-emp2{font-weight:800;font-size:[38];line-height:1.1;letter-spacing:-.02em}
.fx-firmas{display:flex;align-items:center;gap:20px}
.fx-enlace{display:inline-flex;align-items:center;gap:12px;font-weight:800;font-size:[34];letter-spacing:-.025em;white-space:nowrap}
.fx-enlace svg{height:[48];width:auto}
.fx-cab{font-weight:800;font-size:[35];line-height:1;background:var(--pop);color:var(--onpop);padding:[16] [26];border-radius:99px;white-space:nowrap}
.fx-vis{position:relative;flex:1 1 0;min-width:0}
.fx-vis img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.fx-datos{display:flex;flex-wrap:wrap;gap:[12] [30];font-weight:650;font-size:[38];line-height:1.14}
.fx-datos span{display:inline-flex;align-items:flex-start;gap:[12]}
.fx-det{display:grid;gap:[20] [34];font-size:[35];line-height:1.14}
.fx-doble{grid-template-columns:minmax(0,1.12fr) minmax(0,1fr)}
.fx-sub{display:block;font-weight:800;font-size:[33];margin-bottom:[12];opacity:.95}
.fx-lista ul{list-style:none;display:flex;flex-direction:column;gap:[10]}
.fx-lista li{display:flex;gap:[14];align-items:flex-start;font-weight:560}
.fx-lista i{flex:none;display:grid;place-items:center;width:[40];height:[40];border-radius:[11];background:var(--ck,var(--pop));color:var(--onck,var(--onpop));font-size:[26]}
.fx-comp{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:[10]}
.fx-comp span{font-weight:750;font-size:[30];line-height:1.1;border:[3] solid currentColor;padding:[9] [18];border-radius:99px}
.fx-ap{display:flex;align-items:center;gap:[28];background:#fff;color:#10151f;border-radius:[26];padding:[20]}
.fx-qr{width:[196];height:[196];flex:none}
.fx-ap-t{display:flex;flex-direction:column;gap:[8];min-width:0;font-weight:650;font-size:[35];line-height:1.1;flex:1}
.fx-ap-t>b{font-weight:850;font-size:[52];line-height:1;letter-spacing:-.035em;margin-bottom:[6]}
.fx-ap-t span{display:flex;gap:[12];align-items:center;overflow-wrap:anywhere}
.fx-pie{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px 24px;font-weight:600;font-size:min([26],23px);line-height:1.2}
.fx-pie b{font-weight:800}

/* Protagonista */
.pr-sol{position:absolute;width:1240px;height:1240px;left:-330px;top:24%;border-radius:50%;background:radial-gradient(circle,var(--a2) 0 58%,transparent 58.200%),radial-gradient(circle,color-mix(in srgb,var(--a2) 55%,var(--a)) 0 70%,transparent 70%)}
.pr-tit{font:400 100px/1 "FL Anton";display:flex;flex-direction:column;gap:[8];position:relative}
.pr-tit .fx-l{line-height:1.02;letter-spacing:-.003em}
.pr-medio{flex:1 0 auto;display:grid;grid-template-columns:minmax(0,1.18fr) minmax(0,1fr);gap:[24];align-items:center;min-height:[380]}
.pr-medio .fx-vis{align-self:stretch;height:100%}
.pr-medio .fx-vis img{inset:-30% -8% -14% -22%;width:130%;height:144%;filter:drop-shadow(0 46px 34px rgba(0,0,0,.36));transform:rotate(-5deg)}
.pr-lado{display:flex;flex-direction:column;gap:[24];min-width:0}
.pr-sal{background:var(--pop);color:var(--onpop);padding:[22] [26] [20];border-radius:[22];transform:rotate(2deg)}
.pr-sal .fx-l{font-family:"FL Anton";line-height:1.05}.pr-sal span:last-child{font-weight:750;font-size:[28]}
.pr-lado .fx-datos{flex-direction:column;flex-wrap:nowrap}
.pr-hoja{background:var(--papel);color:var(--tinta);border-radius:[40];padding:[36] [38] [32];display:flex;flex-direction:column;gap:[28];--ck:var(--sp);--onck:var(--papel)}
.pr-hoja .fx-ap{background:none;padding:0;color:inherit}
.pr-hoja .fx-det+.fx-ap{border-top:3px dashed color-mix(in srgb,var(--tinta) 25%,transparent);border-radius:0;padding-top:[28]}
.pr-hoja .fx-qr{mix-blend-mode:multiply}

/* Carnet */
.ca-trama{position:absolute;inset:-6% -30%;display:flex;flex-direction:column;justify-content:space-around;transform:rotate(-8deg);color:var(--a2);font:400 170px/1 "FL Anton";white-space:pre;text-transform:uppercase}
.ca-trama span:nth-child(even){margin-left:-300px}
.ca-cinta{position:absolute;left:50%;top:-40px;width:104px;height:calc(var(--py) + 74px);margin-left:-52px;background:var(--tinta);box-shadow:0 10px 22px rgba(0,0,0,.3)}
.fx-t-carnet .fx-in{padding-top:calc(var(--py) + 20px)}
.ca-carnet{position:relative;flex:1 0 auto;display:flex;flex-direction:column;transform:rotate(-2.400deg);filter:drop-shadow(0 40px 38px rgba(0,0,0,.36))}
.ca-gancho{position:absolute;left:50%;top:-40px;margin-left:-46px;width:92px;height:96px;border-radius:22px;background:linear-gradient(100deg,#8b939e,#f4f6f8 38%,#9aa2ad 62%,#dfe3e8);z-index:2;box-shadow:0 6px 10px rgba(0,0,0,.3)}
.ca-gancho::after{content:"";position:absolute;left:16px;right:16px;bottom:14px;height:16px;border-radius:9px;background:var(--tinta)}
.ca-cara{flex:1 0 auto;display:flex;flex-direction:column;background:var(--papel);color:var(--tinta);border-radius:[44];overflow:hidden}
.ca-cab{background:var(--c);color:var(--onc);display:flex;justify-content:space-between;align-items:flex-end;gap:20px;padding:86px [44] [26];font-weight:750;font-size:[28]}
.ca-cab .fx-enlace{color:var(--onc)!important}
.ca-cuerpo{flex:1 0 auto;display:grid;grid-template-columns:[280] minmax(0,1fr);gap:[38];padding:[38] [44] [30];align-items:center}
.ca-foto{position:relative;align-self:stretch;min-height:[330];max-height:[420];border-radius:[26];background:linear-gradient(180deg,color-mix(in srgb,var(--a) 28%,#fff),color-mix(in srgb,var(--a) 60%,#fff));overflow:hidden;border:[6] solid #fff;box-shadow:0 0 0 [3] color-mix(in srgb,var(--tinta) 22%,transparent)}
.ca-foto svg{position:absolute;left:0;bottom:0;width:100%;fill:var(--tinta);opacity:.9}
.ca-foto em{position:absolute;left:0;right:0;bottom:[16];text-align:center;color:#fff;font:400 [44]/1 "FL Brocha"}
.ca-dat{min-width:0}.ca-carnet small{display:block;font-weight:650;font-size:[30];opacity:.75;line-height:1.1}
.ca-nom{font-family:"FL Brocha";color:var(--sp);border-bottom:[4] solid var(--tinta);margin:0 0 [22];padding-bottom:[4]}
.ca-nom .fx-l{line-height:1.02;transform:rotate(-1.500deg)}
.ca-dat h1{font-weight:850;font-stretch:88%;font-size:[74];line-height:.96;letter-spacing:-.035em;margin-top:[6]}
.ca-dat p{margin-top:[14];color:var(--sp)}
.ca-tabla{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:[18] [34];border-top:[3] solid color-mix(in srgb,var(--tinta) 18%,transparent);margin:0 [44];padding:[26] 0 [36]}
.ca-tabla b{font-weight:800;font-size:[38];line-height:1.1;letter-spacing:-.02em}
.ca-sal b{color:var(--sp);font-size:[40]}
.ca-abajo{display:flex;flex-direction:column;gap:[26];padding-top:[22]}

/* Tablero */
.fx-t-tablero{background:radial-gradient(120% 70% at 50% 0,color-mix(in srgb,var(--tinta) 78%,#fff),var(--tinta) 62%);color:#fff;--ck:var(--popt);--onck:var(--onpopt)}
.ta-puerta{display:flex;align-items:center;gap:[14];background:var(--popt);color:var(--onpopt);border-radius:[16];padding:[10] [20]}
.ta-puerta small{font-weight:750;font-size:[26]}.ta-puerta b{font:400 [54]/1 "FL Anton"}
.ta-cab{display:flex;align-items:center;gap:[20];color:var(--popt);font-weight:800;letter-spacing:-.03em}
.ta-cab svg{width:[74];height:[74];flex:none}.ta-cab-t{flex:1;min-width:0}.ta-cab .fx-l{line-height:1.1}
.ta-panel{flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;gap:[14];background:#07090d;border-radius:[26];padding:[26];box-shadow:inset 0 0 0 3px rgba(255,255,255,.1),0 30px 60px rgba(0,0,0,.45)}
.ta-fila{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:7px;flex:1 1 auto;min-height:[120];max-height:[240]}
.ta-fila i{position:relative;overflow:hidden;font-style:normal;border-radius:9px;background:linear-gradient(180deg,#30353d 0 49.300%,#0b0d11 49.300% 50.700%,#23272e 50.700%);display:grid;place-items:center;container-type:size}
.ta-fila b{font:400 min(82cqh,150cqw)/1 "FL Anton";color:#fdfaf0}
.ta-fila i::after{content:"";position:absolute;left:0;right:0;top:50%;height:4px;margin-top:-2px;background:#07090d}
.ta-tabla{display:flex;flex-direction:column}
.ta-tabla>div{display:grid;grid-template-columns:[190] minmax(0,1fr);align-items:center;gap:20px;padding:[9] 0;border-bottom:2px solid rgba(255,255,255,.18)}
.ta-tabla small{font-weight:650;font-size:[34];opacity:.8}
.ta-v{min-width:0;font:400 40px/1 "FL Anton";letter-spacing:.02em}.ta-v .fx-l{line-height:1.12}.ta-r .ta-v{color:var(--popt)}
.fx-t-tablero .fx-emp2{color:#fff}

/* Falta alguien */
.fx-t-silla{background:var(--tinta);color:#fff;--ck:var(--popt);--onck:var(--onpopt)}
.si-luz{position:absolute;left:0;right:0;top:-6%;height:74%;background:linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,.1) 72%,rgba(255,255,255,.03));clip-path:polygon(44% 0,56% 0,96% 100%,4% 100%)}
.si-piso{position:absolute;left:-10%;right:-10%;top:44%;height:44%;background:radial-gradient(50% 42% at 50% 42%,color-mix(in srgb,var(--a) 58%,var(--tinta)),color-mix(in srgb,var(--a) 34%,transparent) 52%,transparent 100%)}
.fx-t-silla .fx-cab{background:var(--popt);color:var(--onpopt)}
.si-frase{font:400 100px/1 "FL Serif";display:flex;flex-direction:column;align-items:center}
.si-frase .fx-l{line-height:.96;letter-spacing:-.02em}
.si-obj img{inset:0 0 -4% 0;height:104%;filter:drop-shadow(0 30px 24px rgba(0,0,0,.55))}
.si-pie{display:flex;flex-direction:column;align-items:center;text-align:center;gap:[16]}
.si-pie h1{font-weight:850;font-stretch:90%;font-size:[88];line-height:.95;letter-spacing:-.04em;text-wrap:balance}
.si-sal{font-weight:850;font-size:[58];line-height:1;color:var(--popt);letter-spacing:-.03em}.si-sal small{font-size:[30];letter-spacing:0;font-weight:700}
.si-pie .fx-datos{justify-content:center}

/* Rótulo */
.ro-rayos{position:absolute;inset:0;background:repeating-conic-gradient(from 0deg at 50% 44%,var(--a) 0 7.500deg,var(--a2) 7.500deg 15deg)}
.ro-marco{position:absolute;inset:26px;border:8px solid var(--tinta);border-radius:34px;box-shadow:inset 0 0 0 8px var(--papel),inset 0 0 0 14px var(--tinta)}
.fx-t-rotulo .fx-in{padding-top:calc(var(--py) + 8px);padding-bottom:62px;gap:[20]}
.fx-f-historia.fx-t-rotulo .fx-in{padding-top:110px}
.fx-t-rotulo .fx-arriba{justify-content:center;min-height:0}
.ro-lazo{align-self:center;position:relative;background:var(--c);color:var(--onc);font:400 [52]/1 "FL Letrero";padding:[18] [56] [20];transform:rotate(-3deg);box-shadow:0 [10] 0 var(--tinta)}
.ro-lazo::before,.ro-lazo::after{content:"";position:absolute;top:[14];width:[52];height:100%;background:color-mix(in srgb,var(--c) 72%,#000);z-index:-1}
.ro-lazo::before{left:[-34];clip-path:polygon(0 0,100% 0,100% 100%,0 100%,38% 50%)}.ro-lazo::after{right:[-34];clip-path:polygon(0 0,100% 0,62% 50%,100% 100%,0 100%)}
.ro-tit{display:flex;flex-direction:column;align-items:center;font:400 100px/1 "FL Letrero";color:var(--papel);padding:[8] 14px 0}
.ro-tit .fx-l{line-height:1.02;-webkit-text-stroke:.055em var(--tinta);paint-order:stroke fill;text-shadow:.012em .02em 0 var(--tinta),.024em .04em 0 var(--tinta),.036em .06em 0 var(--tinta),.048em .08em 0 var(--tinta),.06em .1em 0 var(--tinta)}
.ro-emp{align-self:center;font-weight:800;font-size:[40];background:var(--tinta);color:var(--papel);padding:[8] [26];border-radius:99px}
.ro-medio{flex:1 1 0;position:relative;display:flex;min-height:[300]}
.ro-medio .fx-vis img{inset:-10% 0 -6% 0;height:116%;filter:drop-shadow(0 26px 14px rgba(0,0,0,.35))}
.ro-sal{position:relative;align-self:center;flex:none;width:[340];height:[340];margin:[-20] 0;display:grid;place-items:center;transform:rotate(9deg)}
.ro-sal::before{content:"";position:absolute;inset:0;background:var(--tinta);clip-path:polygon(50% 0,59% 12%,71% 4%,75% 18%,90% 15%,88% 30%,100% 36%,91% 48%,100% 61%,87% 67%,89% 83%,74% 82%,69% 96%,57% 88%,48% 100%,40% 88%,27% 95%,24% 81%,9% 82%,12% 67%,0 60%,9% 48%,1% 35%,13% 29%,11% 14%,26% 17%,31% 3%,42% 12%)}
.ro-sal>div{position:relative;width:62%;display:flex;flex-direction:column;align-items:center;color:var(--papel);font:400 40px/1 "FL Anton";gap:[4]}.ro-sal small{font:700 [25]/1.1 "FL Archivo"}
.ro-tabla{background:var(--papel);color:var(--tinta);border:6px solid var(--tinta);border-radius:[30];padding:[28] [30];display:flex;flex-direction:column;gap:[24];--ck:var(--sp);--onck:var(--papel)}
.ro-tabla .fx-datos{font-weight:800;font-size:[36]}.ro-tabla .fx-ap{background:none;padding:0;color:inherit}.ro-tabla .fx-qr{mix-blend-mode:multiply}
.fx-t-rotulo .fx-pie{font-size:min([24],21px);justify-content:center;font-weight:750;padding:0 14px}

/* El grupo */
.fx-t-chat{background:color-mix(in srgb,var(--a) 16%,var(--papel));color:var(--tinta)}
.fx-t-chat .fx-in{padding-top:0;padding-left:44px;padding-right:44px;gap:[22]}
.ch-barra{display:flex;align-items:center;gap:[22];margin:0 -44px;padding:calc(var(--py)*.72) 44px [26];background:var(--tinta);color:#fff}
.ch-barra>div{flex:1;min-width:0}.ch-barra b{display:block;font-weight:850;font-size:[44];line-height:1;letter-spacing:-.03em}.ch-barra small{font-weight:550;font-size:[26];opacity:.85}
.ch-av{display:flex}.ch-av i{width:[78];height:[78];border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:850;font-size:[36];background:var(--a);color:var(--ona);border:4px solid var(--tinta)}.ch-av i+i{margin-left:[-34];background:var(--c);color:var(--onc)}.ch-av i+i+i{background:var(--papel);color:var(--tinta)}
.ch-hilo{flex:1 1 auto;display:flex;flex-direction:column;gap:[18];justify-content:center}
.ch-m{max-width:82%;padding:[18] [28] [20];border-radius:[32];font-weight:600;font-size:[38];line-height:1.14;box-shadow:0 4px 0 color-mix(in srgb,var(--tinta) 12%,transparent)}
.ch-m>small{display:block;font-weight:800;font-size:[27];color:var(--sp);margin-bottom:[4]}
.ch-otro{align-self:flex-start;background:#fff;border-bottom-left-radius:[8]}
.ch-yo{align-self:flex-end;background:var(--a);color:var(--ona);border-bottom-right-radius:[8]}
.ch-fin{display:flex;gap:[14];align-items:center}
.ch-carta{max-width:none;width:94%;flex:1 1 auto;display:flex;flex-direction:column;padding:[18]}
.ch-carta>small,.ch-t{padding:0 [10]}
.ch-tar{margin-top:[14];flex:1 1 auto;display:flex;flex-direction:column;background:var(--papel);border-radius:[24];overflow:hidden}
.ch-img{flex:1 0 auto;min-height:[290];display:flex;background:radial-gradient(circle at 50% 40%,var(--a2),var(--a) 70%)}
.ch-img .fx-vis{margin:[10]}.ch-img img{filter:drop-shadow(0 22px 16px rgba(0,0,0,.32))}
.ch-tx{padding:[26] [28] [24];display:flex;flex-direction:column;gap:[14]}
.ch-cab{font-weight:750;font-size:[28];color:var(--sp)}
.ch-tx h1{font-weight:850;font-stretch:88%;font-size:[70];line-height:.96;letter-spacing:-.04em}
.ch-sal{display:flex;align-items:baseline;gap:[12];font-weight:850;letter-spacing:-.03em;color:var(--sp)}.ch-sal small{font-size:[28];letter-spacing:0;font-weight:700}
.ch-tar .fx-det{padding:0 [28] [26];--ck:var(--sp);--onck:var(--papel)}

/* Baldosa */
.ba-piso{position:absolute;inset:0;width:100%;height:100%}
.fx-t-baldosa .fx-in{--m:104px;padding:var(--m)}
.fx-f-cuadrado.fx-t-baldosa .fx-in{--m:62px}.fx-f-historia.fx-t-baldosa .fx-in{padding:180px 90px}
.ba-placa{flex:1 0 auto;display:flex;flex-direction:column;align-items:center;text-align:center;gap:[20];background:var(--papel);color:var(--tinta);border:10px solid var(--tinta);outline:10px solid var(--papel);padding:[24] [48] [30];box-shadow:0 30px 60px rgba(0,0,0,.4);--ck:var(--sp);--onck:var(--papel)}
.ba-placa>*{flex-shrink:0}
.ba-placa .ba-obj{align-self:stretch;flex:1 1 0}.ba-obj img{inset:-42% 0 0 0;height:142%;filter:drop-shadow(0 24px 16px rgba(0,0,0,.3))}
.ba-cab{font:italic 400 [46]/1 "FL Serif";color:var(--sp)}
.ba-tit{align-self:stretch;display:flex;flex-direction:column;align-items:center;font:400 100px/1 "FL Serif"}.ba-tit .fx-l{line-height:.98;letter-spacing:-.022em}
.ba-placa .fx-logo{border:2px solid color-mix(in srgb,var(--tinta) 14%,transparent)}
.ba-sal{font-weight:850;font-size:[52];line-height:1;letter-spacing:-.03em;background:var(--c);color:var(--onc);padding:[16] [30]}.ba-sal small{font-size:[28];letter-spacing:0;font-weight:700}
.ba-placa .fx-datos{justify-content:center}.ba-placa .fx-det{align-self:stretch;text-align:left}.ba-placa .fx-det:not(.fx-doble){justify-content:center}.ba-placa .fx-comp{justify-content:center}
.ba-placa .fx-ap{align-self:stretch;text-align:left;background:none;border-top:4px solid var(--tinta);border-radius:0;padding:[24] 0 0;color:inherit}.ba-placa .fx-qr{mix-blend-mode:multiply}
.ba-placa .fx-pie{justify-content:center;font-size:[24]}

/* Volante */
.vo-bola{position:absolute;width:980px;height:980px;border-radius:50%;right:-420px;top:-300px;background:var(--a2)}
.vo-frase{font-weight:900;font-stretch:78%;letter-spacing:-.045em}.vo-frase .fx-l{line-height:1}
.vo-ranura{height:[34];border-radius:99px;background:linear-gradient(180deg,#05070b,#2a2f38);margin:0 -10px [-43];box-shadow:0 3px 0 rgba(255,255,255,.35)}
.vo-papel{position:relative;flex:1 0 auto;display:flex;flex-direction:column;gap:[22];margin:0 [30];background:linear-gradient(180deg,rgba(0,0,0,.28),transparent 46px),#fffefa;color:#14161c;padding:[60] [46] [64];filter:drop-shadow(0 30px 26px rgba(0,0,0,.3));--ck:var(--sp);--onck:#fff;clip-path:polygon(0 0,100% 0,100% calc(100% - 22px),97.500% 100%,95% calc(100% - 22px),92.500% 100%,90% calc(100% - 22px),87.500% 100%,85% calc(100% - 22px),82.500% 100%,80% calc(100% - 22px),77.500% 100%,75% calc(100% - 22px),72.500% 100%,70% calc(100% - 22px),67.500% 100%,65% calc(100% - 22px),62.500% 100%,60% calc(100% - 22px),57.500% 100%,55% calc(100% - 22px),52.500% 100%,50% calc(100% - 22px),47.500% 100%,45% calc(100% - 22px),42.500% 100%,40% calc(100% - 22px),37.500% 100%,35% calc(100% - 22px),32.500% 100%,30% calc(100% - 22px),27.500% 100%,25% calc(100% - 22px),22.500% 100%,20% calc(100% - 22px),17.500% 100%,15% calc(100% - 22px),12.500% 100%,10% calc(100% - 22px),7.500% 100%,5% calc(100% - 22px),2.500% 100%,0 calc(100% - 22px))}
.vo-papel h1{font-weight:850;font-stretch:88%;font-size:[84];line-height:.96;letter-spacing:-.04em;text-wrap:balance}
.vo-papel .fx-emp2{color:var(--sp)}
.vo-lin{display:flex;flex-direction:column;gap:[13];font-size:[37];line-height:1.12}
.vo-lin>div{display:flex;align-items:flex-end;gap:[12]}.vo-lin span{font-weight:550}.vo-lin b{font-weight:800;text-align:right;max-width:66%}.vo-lin u{flex:1;min-width:20px;border-bottom:4px dotted #a9abb3;margin-bottom:.28em;text-decoration:none}
.vo-ben{border-top:4px dashed #c9cad0;padding-top:[22]}.vo-ben b{color:var(--sp)}
.vo-total{background:var(--c);color:var(--onc);margin:0 [-18];padding:[20] [28] [18];border-radius:[16];display:grid;gap:[2]}.vo-total>span{font-weight:750;font-size:[30]}.vo-total>div{font:400 100px/1 "FL Anton"}.vo-total .fx-l{line-height:1.08}
.vo-papel .fx-ap{background:none;padding:[24] 0 0;border-top:4px dashed #c9cad0;border-radius:0;margin-top:auto}

/* Cartel */
.fx-t-cartel{background:var(--papel);color:var(--tinta);--ck:var(--sp);--onck:var(--papel)}
.cr-img{position:absolute;left:0;top:calc(var(--py)*.5);width:100%}
.fx-f-historia .cr-img{top:200px}
.cr-img span{position:absolute;left:50%;top:50%;width:min(92%,1000px);aspect-ratio:1;max-height:112%;transform:translate(-46%,-50%);border-radius:50%}
.cr-foto::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 18%,color-mix(in srgb,var(--papel) 88%,transparent) 62%,var(--papel) 84%)}
.cr-img img{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply}
.fx-t-cartel .fx-cab{background:var(--tinta);color:var(--papel)}
.cr-aire{flex:1 1 0;min-height:[360]}
.cr-tit{display:flex;flex-direction:column;font-weight:900;font-stretch:125%;letter-spacing:-.055em;color:var(--tinta)}.cr-tit .fx-l{line-height:.86}
.cr-franja{display:flex;flex-wrap:wrap;align-items:center;gap:[16] [34];background:var(--tinta);color:var(--papel);margin:0 calc(var(--px)*-1);padding:[24] var(--px);box-shadow:0 60px 0 var(--papel),0 120px 0 var(--papel),0 180px 0 var(--papel),0 240px 0 var(--papel),0 300px 0 var(--papel)}
.cr-franja b{font:400 [70]/1 "FL Anton";color:var(--popt)}.cr-franja small{font:700 [28]/1 "FL Archivo"}
.fx-t-cartel .fx-ap{background:none;padding:0;color:inherit}.fx-t-cartel .fx-qr{mix-blend-mode:multiply}

/* Portada */
.po-fondo{position:absolute;inset:0}.po-fondo img{width:100%;height:100%;object-fit:cover}
.po-halo{width:100%;height:100%;background:radial-gradient(60% 40% at 50% 44%,color-mix(in srgb,var(--a) 55%,#fff),transparent 100%),linear-gradient(180deg,var(--a2),var(--a) 50%,var(--a3))}
.po-velo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.62),rgba(0,0,0,.4) 26%,rgba(0,0,0,.24) 36%,rgba(0,0,0,.66) 52%,rgba(0,0,0,.88) 72%,rgba(0,0,0,.94))}
.fx-t-portada .fx-in{padding-top:calc(var(--py)*.7);gap:[18]}
.fx-t-portada:has(.po-velo){color:#fff;--pop:var(--popt)!important;--onpop:var(--onpopt)!important;--ck:var(--popt);--onck:var(--onpopt)}
.po-mast{font:400 100px/1 "FL Serif";text-align:center}.po-mast .fx-l{line-height:.9;letter-spacing:-.035em;margin:0 auto}
.po-ed{position:relative;z-index:2;display:flex;justify-content:space-between;gap:20px;font-weight:700;font-size:[29];border-top:3px solid currentColor;padding-top:[12]}
.po-centro{flex:1 1 0;display:flex;position:relative;min-height:[430]}
.po-centro .fx-vis img{inset:-17% 0 -5% 0;height:122%;filter:drop-shadow(0 50px 36px rgba(0,0,0,.42))}
.po-hueco{flex:1}
.po-lat{position:absolute;right:0;top:[20];width:[270];display:flex;flex-direction:column;gap:[24];text-align:right}
.po-lat p{font:400 [44]/1 "FL Serif"}.po-alt{font-family:"FL Archivo"!important;font-weight:800!important;font-size:[34]!important;color:var(--pop);letter-spacing:-.02em}
.po-lat+*{}.po-centro:has(.po-lat) .fx-vis{margin-right:[150]}
.po-tit{font:400 100px/1 "FL Serif"}.po-tit .fx-l{line-height:.95;letter-spacing:-.025em}
.po-fila{display:flex;flex-wrap:wrap;align-items:center;gap:[14] [30]}
.po-sal{font-weight:850;font-size:[50];line-height:1;letter-spacing:-.03em;background:var(--pop);color:var(--onpop);padding:[14] [22]}.po-sal small{font-size:[28];letter-spacing:0;font-weight:700}
.po-base{display:flex;align-items:flex-end;justify-content:space-between;gap:24px}.po-base .fx-ap{border-radius:0;padding-right:[34]}

/* Neón */
.fx-t-neon{background:#0b0810;color:#fff;--ck:var(--neon);--onck:#0b0810}
.ne-pared{position:absolute;inset:0;background-color:#17111d;background-image:linear-gradient(#09060d 7px,transparent 7px),linear-gradient(90deg,#09060d 7px,transparent 7px),linear-gradient(#09060d 7px,transparent 7px),linear-gradient(90deg,#09060d 7px,transparent 7px);background-size:148px 112px,148px 112px,148px 112px,148px 112px;background-position:0 0,0 0,74px 56px,74px 56px;opacity:0}
.ne-pared{opacity:1;background-image:linear-gradient(180deg,#0a070e 6px,transparent 6px),linear-gradient(90deg,#0a070e 6px,transparent 6px),linear-gradient(90deg,transparent 74px,#0a070e 74px 80px,transparent 80px);background-size:148px 56px,148px 112px,148px 112px;background-position:0 0,0 0,0 56px}
.ne-brillo{position:absolute;inset:0;background:radial-gradient(62% 30% at 50% 20%,color-mix(in srgb,var(--neon) 46%,transparent),transparent 100%),radial-gradient(56% 28% at 50% 47%,color-mix(in srgb,var(--neon2) 40%,transparent),transparent 100%),linear-gradient(180deg,transparent 52%,rgba(8,5,12,.94) 78%)}
.ne-letrero{position:relative;padding:[40] [50] [44]}
.ne-letrero>i{position:absolute;inset:0;border:9px solid #fff;border-radius:[60];box-shadow:0 0 14px var(--neon2),0 0 44px var(--neon2),inset 0 0 14px var(--neon2),inset 0 0 44px var(--neon2);border-color:color-mix(in srgb,var(--neon2) 35%,#fff)}
.ne-cab{display:flex;flex-direction:column;align-items:center;font:400 100px/1 "FL Neon";color:#fff}
.ne-cab .fx-l{line-height:1.08;text-shadow:0 0 .05em #fff,0 0 .12em var(--neon),0 0 .28em var(--neon),0 0 .6em var(--neon)}
.ne-obj img{inset:-7% 0 0;height:107%;filter:drop-shadow(0 0 40px var(--neon2)) drop-shadow(0 24px 18px rgba(0,0,0,.6))}
.ne-tit{font-weight:850;font-stretch:88%;font-size:[92];line-height:.95;letter-spacing:-.04em;text-align:center;text-wrap:balance}
.fx-t-neon .fx-emp2{text-align:center}
.ne-sal{display:flex;flex-direction:column;align-items:center;font-family:"FL Neon";color:#fff}.ne-sal .fx-l{line-height:1.05;text-shadow:0 0 .06em var(--neon),0 0 .3em var(--neon),0 0 .6em var(--neon)}.ne-sal small{font:700 [30]/1.1 "FL Archivo"}
.fx-t-neon .fx-datos{justify-content:center}

/* La pieza */
.pi-fondo{position:absolute;inset:0;width:100%;height:100%}
.pi-zona{flex:1 1 0;position:relative;z-index:2;min-height:[470];margin:0 -20px}
.pi-pieza{position:absolute;left:3%;right:3%;top:-3%;bottom:-9%;transform:rotate(-5deg);filter:drop-shadow(0 46px 30px rgba(0,0,0,.46)) drop-shadow(0 8px 0 rgba(0,0,0,.24))}
.pi-pieza svg{position:absolute;inset:0;width:100%;height:100%;fill:var(--pop)}
.pi-txt{position:absolute;left:25%;right:15.500%;top:19%;bottom:20%;display:flex;flex-direction:column;justify-content:center;gap:[14];color:var(--onpop)}
.pi-txt>span{font-weight:750;font-size:[30];line-height:1}
.pi-txt h1{font-weight:900;font-stretch:86%;letter-spacing:-.04em;display:flex;flex-direction:column}
.pi-txt .fx-l{line-height:.96}
.pi-hoja{position:relative;background:var(--tinta);color:#fff;border-radius:[36];padding:[34] [36];display:flex;flex-direction:column;gap:[24];--ck:var(--popt);--onck:var(--onpopt)}
.pi-sal{display:flex;flex-direction:column;font:400 100px/1 "FL Anton";color:var(--popt)}.pi-sal .fx-l{line-height:1.05}.pi-sal small{font:700 [28]/1.5 "FL Archivo";flex:none;color:#fff}
.fx-t-pieza .fx-pie{background:var(--tinta);color:#fff;padding:[10] [22];border-radius:99px}
`.replace(/(?<![\w-])\[(-?\d+(?:\.\d+)?)\]/g, "calc($1px*var(--k))");
