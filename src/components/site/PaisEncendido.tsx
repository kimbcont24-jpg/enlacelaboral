import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";

import { useApply } from "@/components/site/apply-context";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { nombreEmpresa } from "@/lib/presentar";
import type { Vacante } from "@/lib/vacantes";

/**
 * El país encendido: República Dominicana de noche, vista desde arriba, detrás del buscador (24 dic 2026).
 * Las luces son decorativas: no cuentan vacantes. El mapa sale de Natural Earth (dominio público).
 * Todo se mide en un lienzo de 2400 × 560 centrado en la página, así el punto de cada ciudad cae siempre en su sitio.
 */
type Punto = readonly [x: number, y: number];
const SD: Punto = [1514, 318];
const CIUDADES: Record<string, Punto> = {
  "Santo Domingo": [1526, 316], "Distrito Nacional": [1510, 320], Santiago: [1385, 195], "La Vega": [1409, 223], Duarte: [1458, 213], "San Pedro de Macorís": [1631, 323],
  "La Romana": [1695, 327], "La Altagracia": [1738, 300], "Punta Cana": [1796, 303], "Puerto Plata": [1388, 158], "San Cristóbal": [1481, 329], Peravia: [1438, 349], Azua: [1365, 324],
  "San Juan": [1280, 274], Barahona: [1289, 360], "Monseñor Nouel": [1428, 257], Espaillat: [1413, 202], Valverde: [1321, 184], "Monte Cristi": [1236, 151], Dajabón: [1218, 184],
  "María Trinidad Sánchez": [1525, 204], Samaná: [1614, 224], "Sánchez Ramírez": [1474, 243], "Hato Mayor": [1635, 281], "El Seibo": [1674, 280], "Monte Plata": [1540, 274], Bahoruco: [1236, 320],
  Independencia: [1156, 318], Pedernales: [1159, 386], "Elías Piña": [1198, 265], "Santiago Rodríguez": [1276, 193], "San José de Ocoa": [1407, 310], "Hermanas Mirabal": [1436, 204],
};
const puntoDe = (p: string): Punto => CIUDADES[p] ?? CIUDADES[Object.keys(CIUDADES).find((c) => p.startsWith(c)) ?? ""] ?? SD;

const arco = (a: Punto, b: Punto) => `M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${Math.round((a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.42)} ${b[0]} ${b[1]}`;
const ARCOS = ["Santiago", "Puerto Plata", "Punta Cana", "San Juan", "Barahona", "Monte Cristi", "Samaná", "La Romana"].map((c) => ({ c, b: CIUDADES[c]!, d: arco(SD, CIUDADES[c]!) }));
const SD_M: Punto = [518, 238];
const ARCOS_M = ([[461, 176], [640, 230], [416, 216], [397, 155]] as Punto[]).map((b) => ({ b, d: arco(SD_M, b) }));

export function FondoNoche() {
  return (
    <div aria-hidden="true" className="noche-fondo">
      <picture>
        <source media="(min-width: 1024px)" srcSet="/img/portada/rd-noche.webp" />
        <source media="(max-width: 480px)" srcSet="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" />
        <img src="/img/portada/rd-noche-movil.webp" alt="" fetchPriority="high" decoding="async" className="noche-img" />
      </picture>
      <div className="noche-velo" />
      <svg viewBox="0 0 1000 380" className="noche-arcos-m">
        {ARCOS_M.map((a) => <g key={a.d}><path d={a.d} className="noche-ruta" /><circle cx={a.b[0]} cy={a.b[1]} r="2.5" fill="#fff" /></g>)}
      </svg>
    </div>
  );
}

/** Las vacantes de la portada, cada una saliendo de su provincia. Solo en pantallas grandes. */
export function VacantesEnMapa({ tarjetas }: { tarjetas: Vacante[] }) {
  const [n, setN] = useState(0);
  const [quieta, setQuieta] = useState(false);
  const aplicar = useApply();
  useEffect(() => {
    if (quieta || tarjetas.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => { if (!document.hidden) setN((v) => (v + 1) % tarjetas.length); }, 6000);
    return () => window.clearInterval(t);
  }, [quieta, tarjetas.length, n]);
  const j = tarjetas[n % Math.max(1, tarjetas.length)];
  const p = j ? puntoDe(j.provincia) : SD;
  return (
    <div className="noche-mapa">
      <svg aria-hidden="true" viewBox="0 0 2400 560" className="absolute inset-0 size-full">
        {ARCOS.map((a, i) => <g key={a.c}><path d={a.d} className="noche-ruta" /><path d={a.d} pathLength={100} className="noche-chispa" style={{ animationDelay: `${i * -0.7}s` }} /><circle cx={a.b[0]} cy={a.b[1]} r="3.5" fill="#fff" /></g>)}
        {j && <g key={j.id} className="noche-pin"><path d={`M${p[0]} ${p[1]}C${p[0]} ${p[1] + 40} 1530 ${Math.min(p[1] + 60, 330)} 1530 366`} fill="none" stroke="#ffd84d" strokeWidth="2.5" /><circle cx={p[0]} cy={p[1]} r="7.5" fill="#ffd84d" stroke="#0a2342" strokeWidth="2.5" /></g>}
      </svg>
      {j && <span aria-hidden="true" className="noche-late" style={{ left: p[0] - 17, top: p[1] - 17 }} />}
      {j && (
        <div role="group" aria-label="Vacantes destacadas" className="noche-tarjeta" onMouseEnter={() => setQuieta(true)} onMouseLeave={() => setQuieta(false)} onFocus={() => setQuieta(true)} onBlur={() => setQuieta(false)}>
          <div key={j.id} className="entra">
            <div className="flex items-center gap-2.5">
              <EmpresaAvatar nombre={j.empresa} className="size-10 text-base" />
              <div className="min-w-0">
                <Link to="/vacantes/$id" params={{ id: j.id }} className="line-clamp-2 text-[15px] font-extrabold leading-tight hover:text-primary">{j.titulo}</Link>
                <p className="truncate text-[13px] text-muted-foreground">{nombreEmpresa(j.empresa)}</p>
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                {j.salarioMin > 0 && <p className="font-display text-lg font-extrabold leading-tight tracking-tight text-success">{j.salario.split(" - ")[0]}</p>}
                <p className="truncate text-[13px] text-muted-foreground">{j.salarioMin > 0 ? "al mes · " : ""}{j.provincia}</p>
              </div>
              <button onClick={() => aplicar(j)} className="btn-aplicar h-10 shrink-0 rounded-full px-5 text-sm">Aplicar</button>
            </div>
          </div>
        </div>
      )}
      {tarjetas.length > 1 && (
        <div className="noche-puntos">
          {tarjetas.map((x, i) => <button key={x.id} type="button" aria-label={`Ver vacante: ${x.titulo}`} aria-current={i === n} onClick={() => setN(i)}><span /></button>)}
        </div>
      )}
    </div>
  );
}
