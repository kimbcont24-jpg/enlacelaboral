import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, ExternalLink, Megaphone, MoreHorizontal, Pause, Pencil, Play, QrCode, RefreshCw, Share2, Star, Users, XCircle } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnPrimario, Menu, type Opcion } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { supabase } from "@/integrations/supabase/client";
import { imprimirCartel } from "@/lib/cartel";
import { diasRestantes } from "@/lib/claridad";
import { JORNADAS, MODALIDADES, prepararDesdeVacante } from "@/lib/flyers";
import { compromisosDe } from "@/lib/inclusion";
import { marcaDe } from "@/lib/motivar-empresas";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { estadoVacante, MAX_DESTACADAS, planActivo, sugerenciaDe } from "@/lib/panel";
import { useAhora } from "@/lib/reloj";
import { SITIO, type Vacante } from "@/lib/vacantes";

/** Lleva los datos de la vacante al generador de flyers, con el QR apuntando a ella. */
export function useFlyer() {
  const p = usePanel();
  const navegar = useNavigate();
  return (v: Vacante) => {
    if (p.demo) return void toast("Con tu cuenta, aquí se abre el generador con los datos de tu vacante ya puestos.");
    const marca = marcaDe(p.empresa.marca);
    prepararDesdeVacante({
      vacante: v.titulo, logoUrl: marca.logo, fotoUrl: marca.fotos?.[0],
      datos: {
        empresa: v.confidencial ? "" : p.empresa.nombre, puesto: v.titulo, ubicacion: v.provincia,
        modalidad: MODALIDADES.includes(v.modalidad) ? v.modalidad : "", jornada: JORNADAS.includes(v.tipo) ? v.tipo : "",
        salMin: v.salarioMin > 0 ? String(v.salarioMin) : "", salMax: v.salarioMax && v.salarioMax > v.salarioMin ? String(v.salarioMax) : "", periodo: "al mes",
        requisitos: v.requisitos.map((r) => r.trim()).filter(Boolean).slice(0, 5), beneficios: (marca.beneficios ?? []).slice(0, 4),
        compromisos: compromisosDe(v.categorias).map((c) => c.id), enlace: `${SITIO}/vacantes/${v.id}?utm_source=flyer`,
      },
    });
    void navegar({ to: "/herramientas/generador-flyers" });
  };
}
export const abrirCartel = (v: Vacante, empresa: string) => void imprimirCartel(v, v.confidencial ? "Empresa confidencial" : empresa).then((ok) => { if (!ok) toast.error("Permite las ventanas emergentes para ver el cartel."); });

const Numero = ({ n, t, alerta, titulo }: { n: number; t: string; alerta?: boolean; titulo?: string }) => (
  <div title={titulo} className="min-w-0 text-center @3xl:w-[5.1rem]">
    <dd className="text-[1.35rem] font-extrabold leading-tight tabular-nums">{alerta && n > 0 ? <span className="rounded-lg bg-[#ffd84d] px-2 text-[#3d2f00]">{n.toLocaleString("es-DO")}</span> : n.toLocaleString("es-DO")}</dd>
    <dt className="text-sm text-muted-foreground">{t}</dt>
  </div>
);

/** Una vacante en una línea: cuánta gente la vio, cuánta aplicó, quién espera, y el paso que más le ayuda ahora. */
export function FilaVacante({ v }: { v: Vacante }) {
  const p = usePanel();
  const ahora = useAhora();
  const flyer = useFlyer();
  const [cambiando, setCambiando] = useState(false);
  const e = estadoVacante(v);
  const suyos = p.candidatos.filter((c) => c.vacante_id === v.id);
  const esperan = suyos.filter((c) => c.etapa === "nuevo").length;
  const vistas = p.vistas[v.id]?.siempre ?? 0;
  const dias = diasRestantes(v, ahora);
  const s = sugerenciaDe(v, suyos, vistas, ahora);
  const pro = planActivo(p.empresa);
  const pedida = p.solicitudes.some((x) => x.tipo === "destacar" && x.vacante_id === v.id && (x.estado === "nueva" || x.estado === "contactada"));
  const ver = () => p.ir("candidatos", { vacante: v.id, etapa: esperan ? "nuevo" : "" });
  const resolver = () => {
    if (s?.tipo === "renovar") void p.accionVacante(v, "renovar");
    else if (s?.tipo === "cerrar") void p.accionVacante(v, "cerrar");
    else if (s?.tipo === "sueldo") p.editarVacante(v, { campo: "sueldo" });
    else if (s?.tipo === "fecha") p.editarVacante(v);
    else p.compartir(v);
  };

  // Con el plan, la empresa destaca o quita el destacado al momento (la base limita a 4 a la vez).
  const destacar = async (si: boolean) => {
    if (si && p.vacantes.filter((x) => x.destacada && estadoVacante(x).id === "activa").length >= MAX_DESTACADAS) return void toast.error(`Ya tienes ${MAX_DESTACADAS} destacadas. Quita una para destacar esta.`);
    setCambiando(true);
    const { data, error } = await supabase.from("vacantes").update({ destacada: si }).eq("id", v.id).select("destacada").maybeSingle();
    setCambiando(false);
    if (error || !data || data.destacada !== si) return void toast.error("No se pudo cambiar. Intenta otra vez.");
    toast.success(si ? "Destacada: ya sale primero en el listado." : "Quitamos el destacado.");
    await p.recargar();
  };

  const activa = e.id === "activa";
  const principal = esperan > 0 ? <button type="button" onClick={ver} className={btnPrimario}>Revisar candidatos</button>
    : e.id === "vencida" && s?.tipo === "renovar" ? <button type="button" onClick={resolver} className={btnPrimario}><RefreshCw className="size-5" aria-hidden="true" /> Renovar</button>
    : suyos.length > 0 ? <button type="button" onClick={ver} className={btnLinea}>Ver candidatos</button>
    : activa ? <button type="button" onClick={() => p.compartir(v)} className={btnLinea}><Share2 className="size-5" aria-hidden="true" /> Compartir</button>
    : e.id === "pausada" || e.id === "cerrada" ? <button type="button" onClick={() => void p.accionVacante(v, "reactivar")} className={btnLinea}>Publicar otra vez</button>
    : <button type="button" onClick={() => p.editarVacante(v)} className={btnLinea}><Pencil className="size-5" aria-hidden="true" /> Editar</button>;

  const grupos: Opcion[][] = [
    [
      ...(suyos.length ? [{ t: "Ver sus candidatos", I: Users, f: () => p.ir("candidatos", { vacante: v.id, etapa: "" }) }] : []),
      ...(activa ? [{ t: "Compartir", I: Share2, f: () => p.compartir(v) }, { t: "Ver como la ve un candidato", I: ExternalLink, ...(p.demo ? { f: () => void toast("Con tu cuenta, aquí ves tu vacante como la ve la gente.") } : { href: `/vacantes/${v.id}` }) }] : []),
    ],
    [
      { t: "Editar", I: Pencil, f: () => p.editarVacante(v) },
      { t: "Usar como base para otra", I: Copy, f: () => p.editarVacante(v, { duplicar: true }) },
      ...(activa ? [{ t: "Cartel con QR para tu local", I: QrCode, f: () => abrirCartel(v, p.empresa.nombre) }, { t: "Flyer para tus redes", I: Megaphone, f: () => flyer(v) }] : []),
    ],
    [
      ...(activa && pro ? [{ t: v.destacada ? "Quitar el destacado" : "Destacar", d: v.destacada ? undefined : "Sale primero en el listado", I: Star, f: () => void destacar(!v.destacada) }] : []),
      ...(activa && !pro && PAGOS_ACTIVOS && !v.destacada ? [{ t: pedida ? "Destacado pedido" : "Destacar por 7 días", d: pedida ? "Te escribimos para activarlo" : "Sale primero y la compartimos en nuestros canales", I: Star, f: () => { if (!pedida) void p.pedir("destacar", v.id); } }] : []),
      ...(activa && s?.tipo !== "renovar" ? [{ t: "Renovar por 30 días más", I: RefreshCw, f: () => void p.accionVacante(v, "renovar") }] : []),
      ...(activa ? [{ t: "Pausar", d: "Deja de verse hasta que quieras", I: Pause, f: () => void p.accionVacante(v, "pausar") }] : []),
      ...(e.id === "pausada" || e.id === "cerrada" ? [{ t: "Publicar otra vez", I: Play, f: () => void p.accionVacante(v, "reactivar") }] : []),
      ...(e.id !== "cerrada" && e.id !== "rechazada" ? [{ t: "Cerrar", d: "Ya cubriste el puesto o se canceló", I: XCircle, f: () => void p.accionVacante(v, "cerrar") }] : []),
    ],
  ];

  return (
    <li className={`grid gap-x-5 gap-y-4 p-4 sm:p-5 @3xl:grid-cols-[minmax(0,1fr)_auto_14.75rem] @3xl:items-center ${cambiando ? "opacity-60" : ""}`}>
      <div className="min-w-0">
        <h3 className="text-lg font-extrabold leading-snug"><button type="button" onClick={() => p.ir("candidatos", { vacante: v.id, etapa: "" })} className="text-left hover:text-[#1557c4]">{v.titulo}</button></h3>
        <p className="mt-0.5 text-[15px] text-muted-foreground">{v.provincia}{v.salario ? `, ${v.salario}` : ""}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">
          {activa && s?.tipo === "renovar" ? <span><span className="font-semibold">{s.texto}</span> <button type="button" onClick={resolver} className="font-bold text-[#1557c4] underline-offset-4 hover:underline">{s.accion}</button></span>
            : activa ? <span className="inline-flex items-center gap-2 font-semibold text-success"><span className="size-2 rounded-full bg-success" aria-hidden="true" />{dias === 1 ? "Se ve hasta mañana" : `Se ve ${dias} días más`}</span> : <span className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${e.tono}`}>{e.label}</span>}
          {v.destacada && <span className="inline-flex items-center gap-1 font-semibold text-[#8a6500]"><Star className="size-4 fill-current" aria-hidden="true" /> Destacada</span>}
          {v.confidencial && <span className="font-semibold text-[#0a2f5c]">Confidencial: no se ve tu nombre</span>}
        </p>
        {e.id === "revision" && <p className="mt-1.5 text-[15px] text-muted-foreground">{v.confidencial ? "Estamos confirmando la empresa. Sale publicada al terminar." : `La estamos revisando${p.empresa.verificada ? "" : " mientras verificamos tu empresa"}. Sale publicada en cuanto la aprobemos.`}</p>}
        {e.id === "rechazada" && <p className="mt-1.5 text-[15px] text-muted-foreground">No cumple las reglas de Enlace Laboral. Si crees que es un error, escríbenos a <a href="mailto:info@enlacelaboralrd.com" className="font-bold text-[#1557c4] underline-offset-4 hover:underline">info@enlacelaboralrd.com</a>.</p>}
        {s && !(s.tipo === "renovar" && (activa || !esperan)) && <p className="mt-1.5 text-[15px]">{s.texto} <button type="button" onClick={resolver} className="font-bold text-[#1557c4] underline-offset-4 hover:underline">{s.accion}</button></p>}
        {s?.tipo === "renovar" && e.id === "vencida" && !esperan && <p className="mt-1.5 text-[15px] text-muted-foreground">{s.texto}</p>}
      </div>
      <dl className="grid grid-cols-3 rounded-xl bg-background py-2.5 @3xl:flex @3xl:bg-transparent @3xl:py-0">
        <Numero n={vistas} t="la vieron" titulo="Personas que han abierto la vacante desde que se publicó" />
        <Numero n={suyos.length} t="aplicaron" />
        <Numero n={esperan} t="por revisar" alerta />
      </dl>
      <div className="flex items-center gap-1.5 [&>button]:flex-1">
        {principal}
        <Menu etiqueta={`Más opciones de ${v.titulo}`} grupos={grupos} claseBoton="grid size-11 place-items-center rounded-xl hover:bg-[#14213a]/[0.06]" boton={<MoreHorizontal className="size-6" aria-hidden="true" />} />
      </div>
    </li>
  );
}
