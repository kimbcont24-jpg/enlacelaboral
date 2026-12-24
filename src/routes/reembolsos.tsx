import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, redirect, Link, useLocation } from "@tanstack/react-router";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { verPlus } from "@/lib/plus-flag";
import { BadgeDollarSign, CalendarX2, Undo2 } from "lucide-react";

import { Bloque, LEGAL_ACTUALIZADO, PaginaLegal } from "@/components/site/Legal";

export const Route = createFileRoute("/reembolsos")({
  // Mientras no se cobre nada, quien entre aquí va al inicio. Con Enlace Plus activo se ve solo su parte.
  beforeLoad: ({ location }) => {
    if (!PAGOS_ACTIVOS && !verPlus(location.searchStr)) throw redirect({ to: "/" });
  },
  head: () => ({ meta: [{ title: "Pagos y reembolsos | Enlace Laboral" }, ...metaImagen(imagenPagina("legal"), "Las reglas, en palabras claras"), { name: "description", content: "Cuándo pagas por los servicios de Enlace Laboral y cuándo te devolvemos tu dinero. Sin cobros automáticos." }], links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/reembolsos" }] }),
  component: Reembolsos,
});

function Reembolsos() {
  const conPlus = verPlus(useLocation({ select: (l) => l.searchStr }));
  return (
    <PaginaLegal actual="/reembolsos" etiqueta="Sin letra pequeña" titulo="Pagos y reembolsos" intro={<p>Actualizado el {LEGAL_ACTUALIZADO}. Buscar empleo y publicar vacantes es gratis. Esto aplica solo a los servicios opcionales que se pagan.</p>}
      resumen={[
        { I: BadgeDollarSign, t: "Sabes el precio antes", d: "Te lo confirmamos por escrito antes de que pagues." },
        { I: CalendarX2, t: "Nada se cobra solo", d: "Sin cobros automáticos ni renovaciones escondidas." },
        { I: Undo2, t: "Si no cumplimos, te devolvemos", d: "Si no entregamos lo que pagaste, recuperas tu dinero." },
      ]}
      indice={[...(conPlus ? [["plus", "Enlace Plus"] as [string, string]] : []), ...(PAGOS_ACTIVOS ? [["como", "Cómo se paga"], ["empresas", "Servicios para empresas"], ["impulso", "Impulso Laboral (candidatos)"]] as [string, string][] : []), ["pedir", "Cómo pedir un reembolso"], ["derechos", "Tus derechos"]]}>
      {conPlus && (
      <Bloque id="plus" titulo="Enlace Plus">
        <p>Haces tu pedido en la página, ves el precio total antes de pagar y pagas una sola vez, por transferencia o con PayPal cuando el botón esté disponible. No guardamos tu tarjeta y el plan no se renueva solo.</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong>Te arrepentiste:</strong> tienes siete días hábiles desde el pago. Lo pides en «Ajustes», dentro de tu página, sin explicar por qué, y te devolvemos el total. Al devolverlo se quitan los días de ese pago.</li>
          <li><strong>No te sirvió por un fallo nuestro:</strong> si tu selección no llegó o tu página no abrió, te devolvemos el dinero aunque haya pasado ese plazo.</li>
          <li><strong>Consigues empleo antes:</strong> puedes pausar tu plan y usar los días que te queden cuando los necesites.</li>
        </ul>
      </Bloque>
      )}
      {PAGOS_ACTIVOS && <>
      <Bloque id="como" titulo="Cómo se paga">
        <p>Primero nos pides el servicio en la página. Te escribimos con el precio, lo que incluye y los datos para pagar por transferencia. Lo activamos cuando confirmamos el pago. No guardamos números de tarjeta.</p>
      </Bloque>
      <Bloque id="empresas" titulo="Servicios para empresas">
        <ul className="list-disc pl-5">
          <li><strong>Plan Empresa:</strong> puedes probarlo gratis 14 días antes de pagar. Se paga por mes y dura el tiempo pagado; no se renueva solo. Si pagaste y no lo activamos, te devolvemos todo.</li>
          <li><strong>Destacar una vacante:</strong> pagas solo cuando la destacamos. Si no la activamos, te devolvemos el pago.</li>
          <li><strong>Reclutamiento asistido:</strong> pagas solo si contratas a una de las personas que te presentamos.</li>
        </ul>
        <p>Los precios están en <Link to="/empresas" className="font-semibold text-primary underline">Empresas</Link>.</p>
      </Bloque>
      <Bloque id="impulso" titulo="Impulso Laboral (candidatos)">
        <p>Es un servicio opcional en el que te hacemos el CV, la carta y el perfil de LinkedIn. <strong>Nunca es un requisito para aplicar.</strong> Entregamos en menos de 24 horas desde que confirmamos tu pago. Si no llegamos a tiempo, te devolvemos tu dinero. Detalles en <Link to="/impulso" className="font-semibold text-primary underline">Impulso</Link>.</p>
      </Bloque>
      </>}
      <Bloque id="pedir" titulo="Cómo pedir un reembolso">
        {conPlus && <p>Si es de Enlace Plus, pídelo en «Ajustes», dentro de <a href="/plus/mi-plan" className="font-semibold text-primary underline">tu página</a>. Es lo más rápido.</p>}
        <p>Escríbenos en <Link to="/contacto" search={{ tipo: PAGOS_ACTIVOS ? "empresa" : "contacto" }} className="font-semibold text-primary underline">Contacto</Link> con tu nombre, el servicio y la fecha del pago. Te respondemos y, si corresponde, hacemos la devolución por transferencia a la misma cuenta desde donde pagaste.</p>
      </Bloque>
      <Bloque id="derechos" titulo="Tus derechos">
        <p>Esta política no quita ningún derecho que te da la Ley 358-05 de Protección de los Derechos del Consumidor o Usuario. Si no quedas conforme con nuestra respuesta, puedes acudir a Pro Consumidor.</p>
      </Bloque>
    </PaginaLegal>
  );
}
