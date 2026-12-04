/**
 * Flyers «de impacto» para el canal de WhatsApp, Instagram y estados.
 * Siete modelos, cada uno con una sola idea fuerte (el titular gigante, el sello, el boleto, el mosaico,
 * la noche, la provincia y la cinta). Se dibujan a tamaño real (1080 px de ancho) y el PNG sale del mismo nodo.
 * El texto se ajusta solo: las líneas grandes llenan el ancho y, si algo no cabe, todo se achica parejo.
 */
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, type ReactNode } from "react";

import { LOGO_BROCHE, LOGO_CABEZA, LOGO_CUERPO, LOGO_MALETIN, LOGO_VIEWBOX } from "@/components/site/logo-paths";

export type ModeloCanal = "titular" | "sello" | "boleto" | "mosaico" | "noche" | "provincia" | "cinta";
export const MODELOS_CANAL: { id: ModeloCanal; nombre: string; idea: string; muestra: [string, string] }[] = [
  { id: "titular", nombre: "Titular", idea: "El puesto en letras gigantes", muestra: ["#0a2f5c", "#ffd84d"] },
  { id: "sello", nombre: "Sello", idea: "Amarillo con sello de vacante", muestra: ["#ffd84d", "#0b1f3f"] },
  { id: "boleto", nombre: "Boleto", idea: "Un pase a tu próximo empleo", muestra: ["#1d6ff2", "#ffffff"] },
  { id: "mosaico", nombre: "Mosaico", idea: "Bloques de color, todo a la vista", muestra: ["#eef2f9", "#1d6ff2"] },
  { id: "noche", nombre: "Noche", idea: "Oscuro con luces, se ve premium", muestra: ["#06142b", "#3d8bff"] },
  { id: "provincia", nombre: "Provincia", idea: "El lugar en grande", muestra: ["#ffffff", "#1d6ff2"] },
  { id: "cinta", nombre: "Cinta", idea: "Cintas de «vacante abierta»", muestra: ["#061226", "#ffd84d"] },
];

export type FormatoCanal = { id: "historia" | "cuadrado" | "post"; w: number; h: number };
export const FORMATOS_CANAL: (FormatoCanal & { nombre: string; uso: string })[] = [
  { id: "historia", w: 1080, h: 1920, nombre: "Estado 9:16", uso: "Estado y canal de WhatsApp, historias" },
  { id: "post", w: 1080, h: 1350, nombre: "Vertical 4:5", uso: "Canal, Instagram y LinkedIn" },
  { id: "cuadrado", w: 1080, h: 1080, nombre: "Cuadrado", uso: "Grupos y Facebook" },
];

export type DatosCanal = {
  cabecera: string;
  empresa: string;
  logo: string | null;
  puesto: string;
  cantidad: string;
  lugar: string;
  modalidad: string;
  tipo: string;
  experiencia: string;
  salario: string; // «RD$35,000» o «RD$35,000 – 40,000»; vacío si no dice
  requisitos: string[];
  qr: string | null;
  sitio: string; // texto corto bajo el QR
};

// ---------- Ayudas ----------
/** «Duarte (San Francisco)» → «San Francisco»; «Distrito Nacional» se queda igual. */
export function lugarCorto(p: string): string {
  const m = /\(([^)]+)\)/.exec(p);
  return (m?.[1] ?? p).trim();
}
/** Parte el puesto en líneas parejas para los titulares gigantes. */
function partir(t: string, max: number): string[] {
  const palabras = t.trim().split(/\s+/).filter(Boolean);
  if (!palabras.length) return ["Vacante"];
  for (let tope = max; tope < 60; tope += 2) {
    const lineas: string[] = [];
    for (const p of palabras) {
      const ult = lineas[lineas.length - 1];
      if (ult !== undefined && (ult + " " + p).length <= tope) lineas[lineas.length - 1] = `${ult} ${p}`;
      else lineas.push(p);
    }
    // Palabras sueltas cortas («de», «y») no se quedan solas al final de una línea.
    for (let i = 0; i < lineas.length - 1; i++) {
      const ws = lineas[i]!.split(" ");
      const ultima = ws[ws.length - 1]!;
      if (ws.length > 1 && /^(de|del|y|e|o|en|la|el|para|a)$/i.test(ultima)) { lineas[i] = ws.slice(0, -1).join(" "); lineas[i + 1] = `${ultima} ${lineas[i + 1]}`; }
    }
    if (lineas.length <= 4) return lineas;
  }
  return [t];
}
const datosFila = (d: DatosCanal) => [
  d.lugar && { i: "pin" as const, t: d.lugar },
  d.modalidad && { i: "casa" as const, t: d.modalidad },
  d.tipo && { i: "reloj" as const, t: d.tipo },
  d.experiencia && !/no indica/i.test(d.experiencia) && { i: "estrella" as const, t: /sin experiencia/i.test(d.experiencia) ? "Sin experiencia" : `Experiencia: ${d.experiencia}` },
].filter((x): x is Exclude<typeof x, false | ""> => !!x) as { i: Icono; t: string }[];

type Icono = "pin" | "casa" | "reloj" | "estrella" | "check" | "flecha";
function Ico({ i, c = "currentColor" }: { i: Icono; c?: string }) {
  const p = { fill: "none", stroke: c, strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className="fc-ico" aria-hidden="true">
      {i === "pin" && <><path {...p} d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" /><circle {...p} cx="12" cy="9.5" r="2.6" /></>}
      {i === "casa" && <><path {...p} d="M3.5 10.5 12 4l8.5 6.5" /><path {...p} d="M5.5 9v10.5h13V9" /><path {...p} d="M10 19.5v-5h4v5" /></>}
      {i === "reloj" && <><circle {...p} cx="12" cy="12" r="8.5" /><path {...p} d="M12 7.5V12l3 2" /></>}
      {i === "estrella" && <path {...p} d="m12 3.8 2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.5l-5 2.7 1-5.6-4.1-3.9 5.6-.7Z" />}
      {i === "check" && <path {...p} strokeWidth={3.2} d="m5 12.5 4.5 4.5L19 7.5" />}
      {i === "flecha" && <path {...p} d="M5 12h14m-6-6 6 6-6 6" />}
    </svg>
  );
}

function Marca({ claro = false }: { claro?: boolean }) {
  return (
    <span className="fc-marca">
      <svg viewBox={LOGO_VIEWBOX} aria-hidden="true">
        <path d={LOGO_CABEZA} fill={claro ? "#ffffff" : "#0a2f5c"} />
        <path d={LOGO_CUERPO} fill={claro ? "#ffffff" : "#0a2f5c"} />
        <path d={LOGO_MALETIN} fill={claro ? "#8fc0ff" : "#1d6ff2"} />
        <path d={LOGO_BROCHE} fill={claro ? "#8fc0ff" : "#1d6ff2"} />
      </svg>
      <span>Enlace Laboral</span>
    </span>
  );
}

function QR({ d, texto = "Escanea y aplica gratis" }: { d: DatosCanal; texto?: string }) {
  return (
    <div className="fc-qr">
      <div className="fc-qr-img">{d.qr ? <img src={d.qr} alt="" /> : null}</div>
      <div className="fc-qr-txt">
        <b>{texto}</b>
        <span>{d.sitio}</span>
      </div>
    </div>
  );
}

const Gratis = () => <p className="fc-gratis">Aplicar es gratis. Nunca pagues por un empleo.</p>;

/** Una línea que llena el ancho de su caja (hasta un tamaño máximo). */
const Linea = ({ max, children, className = "" }: { max: number; children: ReactNode; className?: string }) => <span data-ancho={max} className={`fc-linea ${className}`}>{children}</span>;

function Requisitos({ d, n }: { d: DatosCanal; n: number }) {
  const r = d.requisitos.slice(0, n);
  if (!r.length) return null;
  return <ul className="fc-req">{r.map((x, i) => <li key={i} className={i >= 2 ? "fc-opc" : ""}><span className="fc-req-ico"><Ico i="check" /></span><span>{x}</span></li>)}</ul>;
}

function Datos({ d, clase = "" }: { d: DatosCanal; clase?: string }) {
  return <div className={`fc-datos ${clase}`}>{datosFila(d).map((x) => <span key={x.t} className="fc-dato"><Ico i={x.i} />{x.t}</span>)}</div>;
}

const salarioPartes = (s: string) => {
  const limpio = s.replace(/\s+/g, " ").trim();
  return limpio || "";
};

// ---------- Los siete modelos ----------
function Titular({ d }: { d: DatosCanal }) {
  const lineas = partir(d.puesto.toUpperCase(), 11);
  const sal = salarioPartes(d.salario);
  return (
    <>
      <svg className="t-agua" viewBox={LOGO_VIEWBOX} aria-hidden="true"><path d={LOGO_MALETIN} fill="#ffffff" /><path d={LOGO_BROCHE} fill="#ffffff" /></svg>
      <div className="fc-in">
        <div className="fc-top"><Marca claro /><span className="t-cab">{d.cabecera}</span></div>
        <div className="t-tit">
          {lineas.map((l, i) => <Linea key={i} max={300}>{l}</Linea>)}
          <span className="t-barra" />
        </div>
        {(d.empresa || d.cantidad) && <p className="t-emp">{[d.empresa, d.cantidad].filter(Boolean).join(" · ")}</p>}
        <Datos d={d} clase="t-datos" />
        <div className="t-sal">
          {sal ? <><Linea max={150} className="t-sal-n">{sal}</Linea><span className="t-sal-l">salario mensual</span></> : <><Linea max={130} className="t-sal-n">APLICA HOY</Linea><span className="t-sal-l">rápido y sin costo</span></>}
        </div>
        <Requisitos d={d} n={3} />
        <div className="fc-pie"><QR d={d} /><Gratis /></div>
      </div>
    </>
  );
}

function Sello({ d }: { d: DatosCanal }) {
  const sal = salarioPartes(d.salario);
  const anillo = "VACANTE ABIERTA ✦ APLICA GRATIS ✦ ENLACE LABORAL ✦ ";
  return (
    <div className="fc-in">
      <div className="fc-top"><Marca />{d.logo ? <img className="fc-logo" src={d.logo} alt="" /> : <span className="s-cab">{d.cabecera}</span>}</div>
      <div className="s-sello">
        <svg viewBox="0 0 400 400" aria-hidden="true">
          <defs><path id="fc-circ" d="M200,200 m-158,0 a158,158 0 1,1 316,0 a158,158 0 1,1 -316,0" /></defs>
          <circle cx="200" cy="200" r="196" fill="#0b1f3f" />
          <circle cx="200" cy="200" r="184" fill="none" stroke="#ffd84d" strokeWidth="3" />
          <circle cx="200" cy="200" r="128" fill="none" stroke="#ffd84d" strokeWidth="3" />
          <text fill="#ffd84d" style={{ font: '400 34px "FC Anton"', letterSpacing: "4.2px" }}><textPath href="#fc-circ">{anillo}</textPath></text>
        </svg>
        <div className="s-centro">
          {sal ? <><span className="s-c-l">Desde</span><Linea max={96} className="s-c-n">{sal.split(/\s*[–-]\s*/)[0]}</Linea><span className="s-c-l">al mes</span></> : <><Linea max={84} className="s-c-n">¡APLICA</Linea><Linea max={84} className="s-c-n">HOY!</Linea></>}
        </div>
      </div>
      <div className="s-cuerpo">
        <p className="s-pre">{d.cabecera}</p>
        <h1 className="s-tit" data-caja>{d.puesto}</h1>
        {(d.empresa || d.cantidad) && <p className="s-emp">{[d.empresa && `en ${d.empresa}`, d.cantidad].filter(Boolean).join(" · ")}</p>}
        <Datos d={d} clase="s-datos" />
        <Requisitos d={d} n={3} />
      </div>
      <div className="fc-pie"><QR d={d} /><Gratis /></div>
    </div>
  );
}

function Boleto({ d }: { d: DatosCanal }) {
  const sal = salarioPartes(d.salario);
  const campos = [
    { l: "Lugar", v: d.lugar },
    { l: "Jornada", v: [d.tipo, d.modalidad].filter(Boolean).join(", ") },
    { l: "Salario", v: sal || "Se conversa" },
  ].filter((c) => c.v);
  return (
    <>
      <span className="b-luz b-luz1" /><span className="b-luz b-luz2" />
      <div className="fc-in">
        <div className="fc-top"><Marca claro /><span className="b-cab">{d.cabecera}</span></div>
        <p className="b-frase">Tu próximo empleo empieza con este pase</p>
        <div className="b-boleto" data-caja="alto">
          <div className="b-arriba">
            <div className="b-fila"><span className="b-admite">Pase de entrada · 1 persona</span>{d.logo && <img className="fc-logo" src={d.logo} alt="" />}</div>
            <h1 className="b-tit" data-caja>{d.puesto}</h1>
            {(d.empresa || d.cantidad) && <p className="b-emp">{[d.empresa, d.cantidad].filter(Boolean).join(" · ")}</p>}
            <div className="b-campos">{campos.map((c) => <div key={c.l}><span>{c.l}</span><b>{c.v}</b></div>)}</div>
            <Requisitos d={d} n={3} />
          </div>
          <div className="b-corte"><span className="b-muesca b-izq" /><span className="b-linea" /><span className="b-muesca b-der" /></div>
          <div className="b-talon"><QR d={d} texto="Escanea y aplica gratis" /></div>
        </div>
        <Gratis />
      </div>
    </>
  );
}

function Mosaico({ d }: { d: DatosCanal }) {
  const sal = salarioPartes(d.salario);
  return (
    <div className="fc-in">
      <div className="fc-top"><Marca />{d.logo ? <img className="fc-logo" src={d.logo} alt="" /> : <span className="m-cab">{d.cabecera}</span>}</div>
      <div className="m-grid" data-caja="alto">
        <div className="m-t m-tit" data-caja="alto">
          <span className="m-punto">{d.logo ? d.cabecera : "Vacante abierta"}</span>
          <h1 data-caja>{d.puesto}</h1>
          {(d.empresa || d.cantidad) && <p>{[d.empresa, d.cantidad].filter(Boolean).join(" · ")}</p>}
        </div>
        <div className="m-fila">
          <div className="m-t m-sal">{sal ? <><span>Salario</span><Linea max={110} className="m-sal-n">{sal}</Linea><span>al mes</span></> : <><span>Aplica</span><Linea max={110} className="m-sal-n">GRATIS</Linea><span>sin intermediarios</span></>}</div>
          <div className="m-t m-lugar"><Ico i="pin" /><b>{lugarCorto(d.lugar || "República Dominicana")}</b>{d.modalidad && <span>{d.modalidad}</span>}</div>
        </div>
        {d.requisitos.length > 0 && <div className="m-t m-req"><span className="m-sub">Lo que piden</span><Requisitos d={d} n={3} /></div>}
        <div className="m-t m-qr"><QR d={d} texto="Escanea y aplica gratis" /></div>
        <div className="m-pie">{d.tipo && <b>{d.tipo}</b>}<Gratis /></div>
      </div>
    </div>
  );
}

function Noche({ d }: { d: DatosCanal }) {
  const sal = salarioPartes(d.salario);
  return (
    <>
      <svg className="n-aros" viewBox="0 0 1080 1080" aria-hidden="true">{[180, 300, 420, 540, 660].map((r) => <circle key={r} cx="980" cy="120" r={r} fill="none" stroke="rgba(143,192,255,.14)" strokeWidth="2" />)}</svg>
      <div className="fc-in">
        <div className="fc-top"><Marca claro />{d.logo && <img className="fc-logo n-logo" src={d.logo} alt="" />}</div>
        <div className="n-centro">
          <p className="n-cab"><span className="n-punto" />{d.cabecera}</p>
          <h1 className="n-tit" data-caja>{d.puesto}</h1>
          {(d.empresa || d.cantidad) && <p className="n-emp">{[d.empresa, d.cantidad].filter(Boolean).join(" · ")}</p>}
          {sal && <p className="n-sal"><Linea max={120}>{sal}</Linea><span>al mes</span></p>}
        </div>
        <div className="n-vidrio">
          <Datos d={d} clase="n-datos" />
          <Requisitos d={d} n={3} />
        </div>
        <div className="fc-pie"><QR d={d} /><Gratis /></div>
      </div>
    </>
  );
}

function Provincia({ d }: { d: DatosCanal }) {
  const lugar = lugarCorto(d.lugar || "República Dominicana").toUpperCase();
  const sal = salarioPartes(d.salario);
  return (
    <div className="fc-in">
      <div className="fc-top"><Marca />{d.logo ? <img className="fc-logo" src={d.logo} alt="" /> : <span className="p-cab">{d.cabecera}</span>}</div>
      <div className="p-lugar">
        <span className="p-en">Empleo en</span>
        <Linea max={330} className="p-l p-l1">{lugar}</Linea>
        <Linea max={330} className="p-l p-l2">{lugar}</Linea>
        <Linea max={330} className="p-l p-l3">{lugar}</Linea>
      </div>
      <div className="p-cuerpo">
        <h1 className="p-tit" data-caja>{d.puesto}</h1>
        {(d.empresa || d.cantidad) && <p className="p-emp">{[d.empresa, d.cantidad].filter(Boolean).join(" · ")}</p>}
        <div className="p-fila">
          {sal && <span className="p-sal">{sal} <small>al mes</small></span>}
          {[d.modalidad, d.tipo].filter(Boolean).map((x) => <span key={x} className="p-chip">{x}</span>)}
        </div>
        <Requisitos d={d} n={3} />
      </div>
      <div className="p-banda"><QR d={d} /><div className="p-banda-der"><Marca claro /><Gratis /></div></div>
    </div>
  );
}

function Cinta({ d }: { d: DatosCanal }) {
  const sal = salarioPartes(d.salario);
  const texto = Array.from({ length: 8 }, () => "VACANTE ABIERTA ✦ ").join("");
  return (
    <div className="fc-in">
      <div className="fc-top"><Marca claro />{d.logo ? <img className="fc-logo n-logo" src={d.logo} alt="" /> : <span className="c-cab">{d.cabecera}</span>}</div>
      <div className="c-espacio c-esp1"><div className="c-cinta c-c1"><span>{texto}</span></div><div className="c-cinta c-c2"><span>{texto}</span></div></div>
      <div className="c-cuerpo">
        <h1 className="c-tit" data-caja>{d.puesto}</h1>
        {(d.empresa || d.cantidad) && <p className="c-emp">{[d.empresa, d.cantidad].filter(Boolean).join(" · ")}</p>}
        <Datos d={d} clase="c-datos" />
        {sal && <p className="c-sal"><Linea max={120}>{sal}</Linea><span>salario mensual</span></p>}
        <Requisitos d={d} n={3} />
      </div>
      <div className="fc-pie"><QR d={d} /><Gratis /></div>
    </div>
  );
}

const MODELOS: Record<ModeloCanal, (p: { d: DatosCanal }) => ReactNode> = { titular: Titular, sello: Sello, boleto: Boleto, mosaico: Mosaico, noche: Noche, provincia: Provincia, cinta: Cinta };

// ---------- Ajuste del texto ----------
const KMAX: Record<FormatoCanal["id"], number> = { historia: 1.2, post: 1, cuadrado: 0.86 };

function encajar(raiz: HTMLElement, formato: FormatoCanal["id"]) {
  const interior = raiz.querySelector<HTMLElement>(".fc-in");
  if (!interior) return;
  const lineas = [...raiz.querySelectorAll<HTMLElement>("[data-ancho]")];
  const cajas = [...raiz.querySelectorAll<HTMLElement>("[data-caja]")];
  const poner = (k: number) => {
    raiz.style.setProperty("--k", k.toFixed(4));
    for (const el of lineas) {
      el.style.fontSize = "100px";
      const padre = el.parentElement;
      const cs = padre ? getComputedStyle(padre) : null;
      const caja = padre && cs ? padre.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) : 0;
      const ancho = el.offsetWidth || 1;
      el.style.fontSize = `${Math.min(Number(el.dataset.ancho) * k, (100 * caja) / ancho * 0.995).toFixed(2)}px`;
    }
  };
  const sobra = () => interior.scrollHeight > interior.clientHeight + 1 || cajas.some((c) => (c.dataset.caja === "alto" ? c.scrollHeight > c.clientHeight + 10 : c.scrollWidth > c.clientWidth + 1));
  let hi = KMAX[formato];
  poner(hi);
  if (!sobra()) return;
  let lo = 0.4;
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2;
    poner(mid);
    if (sobra()) hi = mid; else lo = mid;
  }
  poner(lo);
}

export type FlyerCanalRef = { nodo: HTMLDivElement | null; ajustar: () => void };

export const FlyerCanal = forwardRef<FlyerCanalRef, { d: DatosCanal; modelo: ModeloCanal; formato: FormatoCanal; listo?: number }>(function FlyerCanal({ d, modelo, formato, listo = 0 }, ref) {
  const raiz = useRef<HTMLDivElement>(null);
  const ajustar = () => { if (raiz.current) encajar(raiz.current, formato.id); };
  useImperativeHandle(ref, () => ({ get nodo() { return raiz.current; }, ajustar }));
  const huella = JSON.stringify([d.puesto, d.empresa, d.cantidad, d.cabecera, d.salario, d.lugar, d.requisitos, !!d.logo, !!d.qr, modelo, formato.id, listo]);
  useLayoutEffect(() => {
    ajustar();
    const imgs = [...(raiz.current?.querySelectorAll("img") ?? [])].filter((i) => !i.complete);
    imgs.forEach((i) => i.addEventListener("load", ajustar, { once: true }));
    return () => imgs.forEach((i) => i.removeEventListener("load", ajustar));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [huella]);
  const Modelo = MODELOS[modelo];
  return (
    <div ref={raiz} className={`fc fc-${modelo} fc-f-${formato.id}`} style={{ width: formato.w, height: formato.h }}>
      <style>{CSS}</style>
      <Modelo d={d} />
    </div>
  );
});

// ---------- Estilos ----------
// Todo en px a tamaño real; los textos se multiplican por --k (lo pone el ajuste).
const CSS = `
.fc{--k:1;position:relative;overflow:hidden;box-sizing:border-box;font-family:"FC Figtree",system-ui,sans-serif;font-weight:500;color:var(--ink);background:var(--bg);-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision}
.fc *,.fc *::before,.fc *::after{box-sizing:border-box;margin:0;padding:0}
.fc img{display:block}
.fc-in{position:relative;z-index:2;height:100%;display:flex;flex-direction:column;padding:calc(76px * var(--pad,1)) calc(80px * var(--pad,1));gap:calc(34px * var(--k))}
.fc-in>*{flex-shrink:0}
.fc-f-cuadrado{--pad:.78}.fc-f-post{--pad:.9}
.fc-f-cuadrado .fc-opc{display:none}
.fc-linea{display:block;width:max-content;white-space:nowrap;line-height:.9}
.fc-ico{width:1em;height:1em;flex:none}
.fc-top{display:flex;align-items:center;justify-content:space-between;gap:24px;flex:none}
.fc-marca{display:inline-flex;align-items:center;gap:14px;font:800 32px/1 "FC Figtree";letter-spacing:-.01em;color:var(--marca,var(--ink))}
.fc-marca svg{height:46px;width:auto}
.fc-logo{max-height:96px;max-width:300px;object-fit:contain;border-radius:14px;background:#fff;padding:10px}
.fc-pie{margin-top:auto;display:flex;flex-direction:column;gap:calc(18px * var(--k));flex:none}
.fc-qr{display:flex;align-items:center;gap:calc(30px * var(--k));background:#fff;color:#0a2f5c;border-radius:calc(30px * var(--k));padding:calc(22px * var(--k))}
.fc-qr-img{width:calc(200px * var(--k));height:calc(200px * var(--k));flex:none}
.fc-qr-img img{width:100%;height:100%}
.fc-qr-txt{display:flex;flex-direction:column;gap:calc(8px * var(--k))}
.fc-qr-txt b{font:800 calc(44px * var(--k))/1.05 "FC Bricolage";letter-spacing:-.02em}
.fc-qr-txt span{font:700 calc(30px * var(--k))/1.2 "FC Figtree";color:#1d6ff2}
.fc-gratis{font:600 calc(25px * var(--k))/1.3 "FC Figtree";opacity:.82}
.fc-req{list-style:none;display:flex;flex-direction:column;gap:calc(14px * var(--k))}
.fc-req li{display:flex;align-items:flex-start;gap:calc(18px * var(--k));font:600 calc(34px * var(--k))/1.22 "FC Figtree"}
.fc-req-ico{display:grid;place-items:center;flex:none;width:calc(44px * var(--k));height:calc(44px * var(--k));border-radius:calc(12px * var(--k));font-size:calc(28px * var(--k));background:var(--chk-bg);color:var(--chk)}
.fc-datos{display:flex;flex-wrap:wrap;gap:calc(14px * var(--k))}
.fc-dato{display:inline-flex;align-items:center;gap:calc(12px * var(--k));font:700 calc(32px * var(--k))/1 "FC Figtree";padding:calc(16px * var(--k)) calc(24px * var(--k));border-radius:999px}
.fc-dato .fc-ico{font-size:calc(34px * var(--k))}

/* 1 · Titular */
.fc-titular{--bg:#0a2f5c;--ink:#fff;--chk-bg:#ffd84d;--chk:#0a2f5c}
.t-agua{position:absolute;right:-180px;bottom:120px;width:900px;opacity:.06;z-index:1}
.t-cab{font:800 calc(30px * var(--k))/1 "FC Figtree";background:#ffd84d;color:#0a2f5c;padding:calc(16px * var(--k)) calc(26px * var(--k));border-radius:999px;transform:rotate(2deg)}
.t-tit{font-family:"FC Anton";color:#fff;display:flex;flex-direction:column;gap:calc(4px * var(--k));margin-top:calc(10px * var(--k))}
.t-tit .fc-linea{line-height:.92;letter-spacing:.005em}
.t-barra{display:block;width:180px;height:calc(18px * var(--k));background:#ffd84d;margin-top:calc(18px * var(--k))}
.t-emp{font:800 calc(48px * var(--k))/1.1 "FC Bricolage";color:#ffd84d;letter-spacing:-.02em}
.t-datos .fc-dato{border:3px solid rgba(255,255,255,.55);color:#fff}
.t-sal{align-self:flex-start;max-width:100%;background:#ffd84d;color:#0a2f5c;padding:calc(26px * var(--k)) calc(40px * var(--k)) calc(22px * var(--k));transform:rotate(-2deg);box-shadow:14px 14px 0 #1d6ff2;display:flex;flex-direction:column;gap:calc(6px * var(--k))}
.t-sal-n{font-family:"FC Anton";letter-spacing:.01em}
.t-sal-l{font:800 calc(28px * var(--k))/1 "FC Figtree";margin-top:calc(10px * var(--k))}
.fc-titular .fc-req li{color:#fff}

/* 2 · Sello */
.fc-sello{--bg:#ffd84d;--ink:#0b1f3f;--chk-bg:#0b1f3f;--chk:#ffd84d;background-image:radial-gradient(rgba(11,31,63,.11) 2.4px,transparent 2.6px);background-size:26px 26px}
.s-cab{font:800 calc(30px * var(--k))/1 "FC Figtree";border:3px solid #0b1f3f;padding:calc(14px * var(--k)) calc(24px * var(--k));border-radius:999px}
.s-sello{position:relative;align-self:flex-end;width:calc(430px * var(--k));height:calc(430px * var(--k));flex:none;transform:rotate(-9deg);margin:calc(-6px * var(--k)) calc(-10px * var(--k)) calc(-90px * var(--k)) 0;filter:drop-shadow(10px 12px 0 rgba(11,31,63,.18))}
.s-sello svg{width:100%;height:100%}
.s-centro{position:absolute;inset:30%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#ffd84d;text-align:center;gap:calc(4px * var(--k))}
.s-c-n{font-family:"FC Anton";line-height:1}
.s-c-l{font:800 calc(24px * var(--k))/1 "FC Figtree";color:#fff}
.s-cuerpo{display:flex;flex-direction:column;gap:calc(26px * var(--k))}
.s-pre{font:800 calc(32px * var(--k))/1 "FC Figtree";background:#0b1f3f;color:#ffd84d;align-self:flex-start;padding:calc(12px * var(--k)) calc(20px * var(--k))}
.s-tit{font:800 calc(118px * var(--k))/.95 "FC Bricolage";letter-spacing:-.045em}
.s-emp{font:700 calc(42px * var(--k))/1.15 "FC Figtree";text-decoration:underline;text-decoration-thickness:5px;text-underline-offset:10px;text-decoration-color:#1d6ff2}
.s-datos .fc-dato{background:#fff8d6;border:3px solid #0b1f3f}
.fc-sello .fc-qr{border:5px solid #0b1f3f;box-shadow:12px 12px 0 #0b1f3f}

/* 3 · Boleto */
.fc-boleto{--bg:#1d6ff2;--ink:#fff;--chk-bg:#e6efff;--chk:#1d6ff2}
.b-luz{position:absolute;border-radius:50%;z-index:1}
.b-luz1{width:900px;height:900px;right:-420px;top:-300px;background:radial-gradient(circle,rgba(255,255,255,.22),rgba(255,255,255,0) 65%)}
.b-luz2{width:800px;height:800px;left:-380px;bottom:-260px;background:radial-gradient(circle,rgba(10,47,92,.55),rgba(10,47,92,0) 65%)}
.b-cab{font:800 calc(30px * var(--k))/1 "FC Figtree";background:#ffd84d;color:#0a2f5c;padding:calc(14px * var(--k)) calc(24px * var(--k));border-radius:999px}
.b-frase{font:400 calc(92px * var(--k))/1 "FC Serif";font-style:italic;letter-spacing:-.01em}
.b-boleto{flex-shrink:1 !important;background:#fff;color:#0a2f5c;border-radius:calc(44px * var(--k));box-shadow:0 40px 80px -30px rgba(4,20,48,.7);display:flex;flex-direction:column;flex:1 1 auto;min-height:0}
.b-arriba{padding:calc(48px * var(--k)) calc(52px * var(--k)) calc(36px * var(--k));display:flex;flex-direction:column;gap:calc(24px * var(--k));flex:1 1 auto;justify-content:center}
.b-fila{display:flex;justify-content:space-between;align-items:center;gap:20px}
.b-admite{font:700 calc(26px * var(--k))/1 "FC Figtree";color:#5a6b86;letter-spacing:.02em}
.b-tit{font:800 calc(100px * var(--k))/.97 "FC Bricolage";letter-spacing:-.04em}
.b-emp{font:700 calc(40px * var(--k))/1.15 "FC Figtree";color:#1d6ff2}
.b-campos{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:calc(16px * var(--k));border-top:3px solid #e3e9f3;border-bottom:3px solid #e3e9f3;padding:calc(22px * var(--k)) 0}
.b-campos div{display:flex;flex-direction:column;gap:calc(8px * var(--k))}
.b-campos span{font:600 calc(24px * var(--k))/1 "FC Figtree";color:#5a6b86}
.b-campos b{font:800 calc(34px * var(--k))/1.12 "FC Bricolage";letter-spacing:-.015em}
.fc-boleto .fc-req li{color:#0a2f5c}
.b-corte{position:relative;height:calc(56px * var(--k));display:flex;align-items:center}
.b-muesca{position:absolute;top:50%;width:calc(64px * var(--k));height:calc(64px * var(--k));border-radius:50%;background:#1d6ff2;transform:translateY(-50%)}
.b-izq{left:calc(-32px * var(--k))}.b-der{right:calc(-32px * var(--k))}
.b-linea{flex:1;margin:0 calc(48px * var(--k));border-top:5px dashed #c5d2e6}
.b-talon{padding:calc(14px * var(--k)) calc(36px * var(--k)) calc(36px * var(--k))}
.b-talon .fc-qr{padding:0}
.fc-boleto .fc-gratis{text-align:center;flex:none}

/* 4 · Mosaico */
.fc-mosaico{--bg:#eef2f9;--ink:#0a2f5c;--chk-bg:#1d6ff2;--chk:#fff}
.m-cab{font:800 calc(30px * var(--k))/1 "FC Figtree";background:#0a2f5c;color:#fff;padding:calc(14px * var(--k)) calc(24px * var(--k));border-radius:999px}
.m-grid{flex-shrink:1 !important;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:calc(22px * var(--k))}
.m-fila{display:flex;gap:calc(22px * var(--k))}
.m-t{border-radius:calc(36px * var(--k));padding:calc(40px * var(--k));display:flex;flex-direction:column;gap:calc(14px * var(--k));min-width:0}
.m-tit{background:#0a2f5c;color:#fff;border-radius:calc(60px * var(--k));padding:calc(56px * var(--k));flex:1 1 auto;justify-content:flex-start;position:relative;overflow:hidden}
.m-tit>:first-child{margin-top:auto}
.m-tit::after{content:"";position:absolute;right:-190px;top:-190px;width:420px;height:420px;border-radius:50%;border:56px solid #1d6ff2;opacity:.9}
.m-punto{position:relative;z-index:1;display:inline-flex;align-items:center;gap:14px;font:800 calc(28px * var(--k))/1 "FC Figtree";color:#ffd84d}
.m-punto::before{content:"";width:18px;height:18px;border-radius:50%;background:#ffd84d}
.m-tit h1{position:relative;z-index:1;font:800 calc(108px * var(--k))/.95 "FC Bricolage";letter-spacing:-.045em}
.m-tit p{position:relative;z-index:1;font:700 calc(40px * var(--k))/1.15 "FC Figtree";color:#8fc0ff}
.m-sal{background:#ffd84d;flex:1.35}
.m-sal span{font:800 calc(26px * var(--k))/1 "FC Figtree"}
.m-sal-n{font-family:"FC Anton";line-height:1}
.m-lugar{background:#1d6ff2;color:#fff;flex:1;justify-content:flex-end}
.m-lugar .fc-ico{font-size:calc(52px * var(--k))}
.m-lugar b{font:800 calc(46px * var(--k))/1.02 "FC Bricolage";letter-spacing:-.02em}
.m-lugar span{font:700 calc(28px * var(--k))/1 "FC Figtree";opacity:.85}
.m-req{background:#fff}
.m-sub{font:800 calc(26px * var(--k))/1 "FC Figtree";color:#1d6ff2}
.m-qr{background:#0a2f5c;padding:calc(20px * var(--k));flex:none}
.m-qr .fc-qr{border-radius:calc(26px * var(--k))}
.m-pie{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:0 calc(10px * var(--k));flex:none}
.m-pie b{font:800 calc(32px * var(--k))/1 "FC Bricolage";background:#ffd84d;padding:calc(12px * var(--k)) calc(22px * var(--k));border-radius:999px}

/* 5 · Noche */
.fc-noche{--bg:#06142b;--ink:#fff;--chk-bg:rgba(255,216,77,.16);--chk:#ffd84d;background:radial-gradient(circle at 88% 8%,rgba(29,111,242,.75),rgba(29,111,242,0) 42%),radial-gradient(circle at 0% 62%,rgba(255,216,77,.26),rgba(255,216,77,0) 38%),radial-gradient(circle at 70% 105%,rgba(29,111,242,.45),rgba(29,111,242,0) 45%),#06142b}
.n-aros{position:absolute;inset:0;width:100%;height:auto;z-index:1}
.n-logo{background:rgba(255,255,255,.95)}
.n-centro{flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;gap:calc(26px * var(--k))}
.n-cab{display:inline-flex;align-items:center;gap:16px;font:700 calc(32px * var(--k))/1 "FC Figtree";color:#ffe58a}
.n-punto{width:20px;height:20px;border-radius:50%;background:#ffd84d;box-shadow:0 0 0 8px rgba(255,216,77,.2),0 0 30px 6px rgba(255,216,77,.7)}
.n-tit{font:800 calc(124px * var(--k))/.94 "FC Bricolage";letter-spacing:-.045em;text-shadow:0 0 60px rgba(61,139,255,.65)}
.n-emp{font:600 calc(42px * var(--k))/1.15 "FC Figtree";color:#a9c9ff}
.n-sal{display:flex;flex-direction:column;gap:6px;color:#ffd84d;font-family:"FC Bricolage";font-weight:800;letter-spacing:-.03em}
.n-sal span{font:700 calc(28px * var(--k))/1 "FC Figtree";color:#ffe58a}
.n-vidrio{background:linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,.04));border:2px solid rgba(255,255,255,.2);border-radius:calc(40px * var(--k));padding:calc(36px * var(--k));display:flex;flex-direction:column;gap:calc(26px * var(--k));flex:none}
.n-datos .fc-dato{background:rgba(255,255,255,.1);color:#fff}
.fc-noche .fc-qr{box-shadow:0 0 0 6px rgba(61,139,255,.35),0 0 60px rgba(61,139,255,.55)}

/* 6 · Provincia */
.fc-provincia{--bg:#fff;--ink:#0a2f5c;--chk-bg:#e6efff;--chk:#1d6ff2}
.p-cab{font:800 calc(30px * var(--k))/1 "FC Figtree";background:#e6efff;color:#1d6ff2;padding:calc(14px * var(--k)) calc(24px * var(--k));border-radius:999px}
.p-lugar{display:flex;flex-direction:column;flex:none}
.p-en{font:400 calc(64px * var(--k))/1 "FC Serif";font-style:italic;color:#1d6ff2;margin-bottom:calc(10px * var(--k))}
.p-l{font-family:"FC Anton";line-height:.9;letter-spacing:.01em}
.p-l1,.p-l2{color:transparent;-webkit-text-stroke:3px #1d6ff2}
.p-l1{opacity:.3}.p-l2{opacity:.6}
.p-l3{color:#1d6ff2}
.fc-f-cuadrado .p-l1{display:none}
.p-cuerpo{display:flex;flex-direction:column;gap:calc(24px * var(--k));flex:1 1 auto;justify-content:center}
.p-tit{font:800 calc(104px * var(--k))/.96 "FC Bricolage";letter-spacing:-.045em}
.p-emp{font:700 calc(40px * var(--k))/1.15 "FC Figtree";color:#1d6ff2}
.p-fila{display:flex;flex-wrap:wrap;gap:calc(14px * var(--k))}
.p-sal{font:800 calc(40px * var(--k))/1 "FC Bricolage";background:#ffd84d;color:#0a2f5c;padding:calc(18px * var(--k)) calc(28px * var(--k));border-radius:999px}
.p-sal small{font:700 calc(26px * var(--k)) "FC Figtree"}
.p-chip{font:700 calc(30px * var(--k))/1 "FC Figtree";border:3px solid #0a2f5c;padding:calc(18px * var(--k)) calc(26px * var(--k));border-radius:999px}
.p-banda{margin:0 calc(-80px * var(--pad,1)) calc(-76px * var(--pad,1));padding:calc(40px * var(--k)) calc(80px * var(--pad,1)) calc(56px * var(--k));background:#0a2f5c;display:flex;align-items:center;gap:calc(34px * var(--k));flex:none}
.p-banda .fc-qr{flex:1.5}
.p-banda-der{flex:1;display:flex;flex-direction:column;gap:calc(18px * var(--k));color:#fff}
.p-banda .fc-marca{--marca:#fff;font-size:calc(30px * var(--k))}

/* 7 · Cinta */
.fc-cinta{--bg:#061226;--ink:#fff;--chk-bg:#ffd84d;--chk:#061226}
.c-cab{font:800 calc(30px * var(--k))/1 "FC Figtree";border:3px solid #ffd84d;color:#ffd84d;padding:calc(14px * var(--k)) calc(24px * var(--k));border-radius:999px}
.c-espacio{position:relative;height:calc(250px * var(--k));flex:none;margin:0 calc(-80px * var(--pad,1))}
.c-cinta{position:absolute;left:-15%;width:130%;height:calc(96px * var(--k));display:flex;align-items:center;overflow:hidden;white-space:nowrap;font:400 calc(54px * var(--k))/1 "FC Anton";letter-spacing:.04em}
.c-c1{top:calc(44px * var(--k));background:#ffd84d;color:#061226;transform:rotate(-7deg);box-shadow:0 18px 30px rgba(0,0,0,.4)}
.c-c2{top:calc(118px * var(--k));background:#1d6ff2;color:#fff;transform:rotate(5deg)}
.c-cuerpo{flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;gap:calc(28px * var(--k))}
.c-tit{font:800 calc(122px * var(--k))/.94 "FC Bricolage";letter-spacing:-.045em}
.c-emp{font:800 calc(44px * var(--k))/1.12 "FC Bricolage";color:#ffd84d;letter-spacing:-.02em}
.c-datos .fc-dato{background:rgba(255,255,255,.1);color:#fff}
.c-sal{align-self:flex-start;max-width:100%;border:5px solid #ffd84d;color:#ffd84d;padding:calc(20px * var(--k)) calc(32px * var(--k));display:flex;flex-direction:column;gap:8px;font-family:"FC Anton"}
.c-sal span{font:800 calc(26px * var(--k))/1 "FC Figtree";color:#fff}
.fc-cinta .fc-req li{color:#fff}
`;
