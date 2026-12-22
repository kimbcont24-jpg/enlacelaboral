import type { ReactNode } from "react";
import { Mail, MapPin, Phone } from "lucide-react";

/**
 * El material de trabajo de cada situación: un chat, una llamada, una hoja de cálculo, un recibo, dos documentos…
 * Llega de la base como datos (nunca como HTML) y aquí se dibuja. Todo es texto de verdad: se puede leer con lector
 * de pantalla y agrandar.
 */
type Celda = string | number;
export type Contexto =
  | { t: "chat"; n: string; m: ["c" | "y" | "s", string][] }
  | { t: "llamada"; p: string; x: string }
  | { t: "escena"; l: string; x: string }
  | { t: "hoja"; n: string; c: Celda[]; f: Celda[][]; b?: [string, string]; r?: string[] }
  | { t: "correo"; de: string; as: string; x: string }
  | { t: "recibo"; n: string; f: [string, string][]; p: [string, string] }
  | { t: "tabla"; n: string; c: string[]; f: string[][] }
  | { t: "comparar"; a: { n: string; f: [string, string][] }; b: { n: string; f: [string, string][] } }
  | { t: "agenda"; n: string; f: [string, string][] }
  | { t: "lista"; n: string; f: string[]; orden?: boolean }
  | { t: "aviso"; n: string; x: string };

const LETRAS = "ABCDEFGH";
const inicial = (t: string) => (t.replace(/^(Sra?\.|Lic\.|Un |Una )\s*/i, "").trim()[0] ?? "•").toUpperCase();

export function Material({ c }: { c: Contexto }): ReactNode {
  switch (c.t) {
    case "chat":
      return (
        <figure className="mat mat-chat" aria-label={`Chat: ${c.n}`}>
          <figcaption><span className="mat-inicial" aria-hidden="true">{inicial(c.n)}</span>{c.n}</figcaption>
          <div className="mat-chat-hilo">
            {c.m.map(([quien, x], i) => quien === "s"
              ? <p key={i} className="mat-nota">{x}</p>
              : <p key={i} className={quien === "y" ? "mat-globo mat-globo-yo" : "mat-globo"}><span className="sr-only">{quien === "y" ? "Tú: " : "Dice: "}</span>{x}</p>)}
          </div>
        </figure>
      );
    case "llamada":
      return (
        <figure className="mat mat-llamada">
          <figcaption><Phone aria-hidden="true" /> En la línea: {c.p}</figcaption>
          <div className="mat-onda" aria-hidden="true">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ height: `${20 + Math.abs(Math.sin(i * 1.7) * 52 + Math.cos(i * 0.6) * 28)}%`, animationDelay: `${(i % 9) * -0.13}s` }} />)}</div>
          <blockquote>«{c.x}»</blockquote>
        </figure>
      );
    case "escena":
      return (
        <figure className="mat mat-escena">
          <figcaption><MapPin aria-hidden="true" /> {c.l}</figcaption>
          <p>{c.x}</p>
        </figure>
      );
    case "hoja": {
      const marcada = new Set([...(c.r ?? []), ...(c.b ? [c.b[0]] : [])]);
      const esNum = (v: Celda) => typeof v === "number" || /^[\d.,]+( ?%)?$/.test(v);
      const filas = [c.c, ...c.f];
      return (
        <figure className="mat mat-hoja">
          <figcaption>{c.n}</figcaption>
          {c.b && <p className="mat-barra"><b>{c.b[0]}</b><i aria-hidden="true">fx</i><span>{c.b[1] || " "}</span></p>}
          <div className="mat-desliza" tabIndex={0} role="region" aria-label={`Hoja ${c.n}`}>
            <table>
              <thead><tr><th aria-hidden="true" />{c.c.map((_, k) => <th key={k} scope="col">{LETRAS[k]}</th>)}</tr></thead>
              <tbody>
                {filas.map((f, i) => (
                  <tr key={i} className={i === 0 ? "mat-hoja-titulos" : undefined}>
                    <th scope="row">{i + 1}</th>
                    {f.map((v, k) => <td key={k} className={`${esNum(v) ? "mat-num" : ""}${marcada.has(`${LETRAS[k]}${i + 1}`) ? " mat-celda" : ""}${/^#/.test(String(v)) ? " mat-error" : ""}`}>{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </figure>
      );
    }
    case "correo":
      return (
        <figure className="mat mat-correo">
          <figcaption><Mail aria-hidden="true" /><span><b>{c.as}</b><small>De: {c.de}</small></span></figcaption>
          <p>{c.x}</p>
        </figure>
      );
    case "recibo":
      return (
        <figure className="mat mat-recibo">
          <figcaption>{c.n}</figcaption>
          <dl>
            {c.f.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}
            <div className="mat-recibo-total"><dt>{c.p[0]}</dt><dd>{c.p[1]}</dd></div>
          </dl>
        </figure>
      );
    case "tabla":
      return (
        <figure className="mat mat-tabla">
          <figcaption>{c.n}</figcaption>
          <div className="mat-desliza" tabIndex={0} role="region" aria-label={c.n}>
            <table>
              <thead><tr>{c.c.map((h, k) => <th key={k} scope="col">{h}</th>)}</tr></thead>
              <tbody>{c.f.map((f, i) => <tr key={i}>{f.map((v, k) => <td key={k} className={k && /^[\d.,]+$/.test(v) ? "mat-num" : undefined}>{v}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </figure>
      );
    case "comparar":
      return (
        <div className="mat-comparar">
          {[c.a, c.b].map((d, i) => (
            <figure key={i} className="mat mat-papel">
              <figcaption>{d.n}</figcaption>
              <dl>{d.f.map(([k, v], j) => <div key={j}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </figure>
          ))}
        </div>
      );
    case "agenda":
      return (
        <figure className="mat mat-agenda">
          <figcaption>{c.n}</figcaption>
          <ol>{c.f.map(([h, x], i) => <li key={i} className={x === "Libre" ? "mat-libre" : undefined}><time>{h}</time><span>{x}</span></li>)}</ol>
        </figure>
      );
    case "lista": {
      const L = c.orden ? "ol" : "ul";
      return (
        <figure className={`mat mat-lista${c.orden ? " mat-lista-orden" : ""}`}>
          <figcaption>{c.n}</figcaption>
          <L>{c.f.map((x, i) => <li key={i}>{x}</li>)}</L>
        </figure>
      );
    }
    case "aviso":
      return (
        <figure className="mat mat-aviso">
          <figcaption>{c.n}</figcaption>
          <p>{c.x}</p>
        </figure>
      );
    default:
      return null;
  }
}
