import { useNavigate } from "@tanstack/react-router";
import { useState, type ComponentType } from "react";
import { Copy, ExternalLink, Megaphone, Pause, Pencil, Play, QrCode, RefreshCw, Share2, Star, Users, XCircle } from "lucide-react";
import { toast } from "sonner";

import type { Opcion } from "@/components/panel/comun";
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

export type Principal = { t: string; I?: ComponentType<{ className?: string }>; f: () => void; fuerte: boolean };

/**
 * Lo que se sabe de una vacante y lo que se puede hacer con ella ahora mismo.
 * Lo usan la carpeta, la fila de la lista y la página de la vacante, para que en las tres se ofrezca lo mismo.
 */
export function useVacante(v: Vacante) {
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
  const abrir = () => p.ir("vacantes", { vacante: v.id, etapa: "" });
  const resolver = () => {
    if (s?.tipo === "renovar") void p.accionVacante(v, "renovar");
    else if (s?.tipo === "cerrar") void p.accionVacante(v, "cerrar");
    else if (s?.tipo === "sueldo") p.editarVacante(v, { campo: "sueldo" });
    else if (s?.tipo === "fecha") p.editarVacante(v, { campo: "p-desc" });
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
  const principal: Principal = esperan > 0 ? { t: `Revisar ${esperan === 1 ? "candidato" : "candidatos"}`, f: ver, fuerte: true }
    : e.id === "vencida" && s?.tipo === "renovar" ? { t: "Renovar", I: RefreshCw, f: resolver, fuerte: true }
    : suyos.length > 0 ? { t: "Ver candidatos", f: ver, fuerte: false }
    : activa ? { t: "Compartir", I: Share2, f: () => p.compartir(v), fuerte: false }
    : e.id === "pausada" || e.id === "cerrada" ? { t: "Publicar otra vez", f: () => void p.accionVacante(v, "reactivar"), fuerte: false }
    : { t: "Editar", I: Pencil, f: () => p.editarVacante(v), fuerte: false };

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
  /** Cómo está, en tres o cuatro palabras. */
  const situacion = activa ? (dias === 1 ? "Se ve hasta mañana" : `Se ve ${dias} días más`) : e.id === "vencida" ? "Ya no se ve" : e.label;
  return { e, activa, suyos, esperan, vistas, dias, s, resolver, ver, abrir, principal, grupos, cambiando, situacion };
}

/** Lo que pasa cuando está en revisión o no se publicó. Con las demás no hay nada que explicar. */
export function NotaEstado({ v, className = "" }: { v: Vacante; className?: string }) {
  const p = usePanel();
  const e = estadoVacante(v).id;
  if (e === "revision") return <p className={`text-[15px] text-muted-foreground ${className}`}>{v.confidencial ? "Estamos confirmando la empresa. Sale publicada al terminar." : `La estamos revisando${p.empresa.verificada ? "" : " mientras verificamos tu empresa"}. Sale publicada en cuanto la aprobemos.`}</p>;
  if (e === "rechazada") return <p className={`text-[15px] text-muted-foreground ${className}`}>No cumple las reglas de Enlace Laboral. Si crees que es un error, escríbenos a <a href="mailto:info@enlacelaboralrd.com" className="font-bold text-[#1557c4] underline-offset-4 hover:underline">info@enlacelaboralrd.com</a>.</p>;
  return null;
}
