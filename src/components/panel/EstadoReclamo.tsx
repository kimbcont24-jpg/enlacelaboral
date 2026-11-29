import { BadgeCheck, Clock, ExternalLink, XCircle } from "lucide-react";

import { usePanel } from "@/components/panel/contexto";

/** Estado de la solicitud «Reclamar mi empresa»: la empresa siempre sabe en qué va (28 nov 2026). */
export function EstadoReclamo() {
  const p = usePanel();
  const r = p.solicitudes.find((s) => s.tipo === "reclamo");
  if (!r) return null;
  const [slug, nombre] = (r.detalle ?? "").split(" · ");
  const perfil = nombre?.trim() || slug || "tu empresa";
  if (r.estado === "pagada") {
    return (
      <p className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-success/30 bg-success/8 p-4 text-sm">
        <BadgeCheck className="size-5 shrink-0 text-success" aria-hidden="true" />
        <span className="min-w-0 flex-1"><b>El perfil de {perfil} ya está unido a tu cuenta.</b> Lo que pongas en «Mi empresa» sale en tu página pública y puedes responder las opiniones.</span>
        {slug && <a href={`/empresa/${slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[#1557c4]">Ver mi perfil <ExternalLink className="size-3.5" /></a>}
      </p>
    );
  }
  if (r.estado === "descartada") {
    return (
      <p className="mb-5 flex items-start gap-2 rounded-2xl border border-border bg-surface p-4 text-sm">
        <XCircle className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span>No pudimos confirmar que esta cuenta representa a <b>{perfil}</b>, así que el perfil no se unió. Si trabajas ahí, escríbenos desde tu correo de la empresa a <a href="mailto:info@enlacelaboralrd.com" className="font-bold text-[#1557c4]">info@enlacelaboralrd.com</a> y lo revisamos.</span>
      </p>
    );
  }
  return (
    <p className="mb-5 flex items-start gap-2 rounded-2xl border border-[#c27803]/30 bg-[#c27803]/8 p-4 text-sm">
      <Clock className="mt-0.5 size-5 shrink-0 text-[#8a5200]" aria-hidden="true" />
      <span><b>Estamos revisando tu solicitud para el perfil de {perfil}.</b> Confirmamos tu RNC y que trabajas en la empresa (a veces te escribimos para pedir un dato). Mientras tanto puedes publicar vacantes con normalidad.</span>
    </p>
  );
}
