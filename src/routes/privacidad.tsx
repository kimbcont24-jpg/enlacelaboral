import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { BadgeCheck, EyeOff, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Bloque, LEGAL_ACTUALIZADO, PaginaLegal } from "@/components/site/Legal";
import { supabase } from "@/integrations/supabase/client";
import { ADSENSE_CONECTADO } from "@/lib/anuncios";
import { verPlus } from "@/lib/plus-flag";
import { AnunciosGoogle } from "@/components/site/AnunciosGoogle";

export const Route = createFileRoute("/privacidad")({
  head: () => ({ meta: [{ title: "Política de privacidad | Enlace Laboral" }, ...metaImagen(imagenPagina("legal"), "Las reglas, en palabras claras"), { name: "description", content: "Qué datos guardamos, para qué, quién los ve y cómo pedir que los corrijamos o borremos. Según la Ley 172-13 de República Dominicana." }], links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/privacidad" }] }),
  component: Privacidad,
});

function Privacidad() {
  const conPlus = verPlus(useLocation({ select: (l) => l.searchStr }));
  return (
    <PaginaLegal actual="/privacidad" etiqueta="Tus datos son tuyos" titulo="Política de privacidad"
      intro={<p>Actualizada el {LEGAL_ACTUALIZADO}. En palabras sencillas y según la Ley 172-13 sobre Protección de Datos de Carácter Personal.</p>}
      resumen={[
        { I: EyeOff, t: "No vendemos tus datos", d: ADSENSE_CONECTADO ? "Ni los alquilamos. Los anuncios de Google nunca reciben tu CV ni tu aplicación." : "Ni los alquilamos. Tampoco usamos publicidad ni rastreadores." },
        { I: BadgeCheck, t: "Solo los ve la empresa a la que aplicas", d: "Las demás empresas no ven tu aplicación." },
        { I: Trash2, t: "Puedes pedir que los borremos", d: "Cuando quieras, con el formulario al final de esta página." },
      ]}
      indice={[["que", "Qué datos guardamos"], ["para", "Para qué los usamos"], ["quien", "Quién los ve"], ["donde", "Dónde y por cuánto tiempo"], ["banco", "Banco de Talento"], ["sueldos", "Sueldos aportados"], ...(conPlus ? [["plus", "Enlace Plus"] as [string, string]] : []), ["ia", "Sistemas automáticos e IA"], ["fuentes", "Vacantes de otras fuentes"], ...(ADSENSE_CONECTADO ? [["anuncios", "Anuncios de Google"] as [string, string]] : []), ["derechos", "Tus derechos"], ["seguridad", "Si algo sale mal"], ["empresas", "Reglas para empresas"], ["pedir", "Ver, corregir o borrar"]]}>

          <Bloque id="que" titulo="Qué datos guardamos">
            <p><strong>Si buscas empleo y aplicas sin cuenta:</strong> tu nombre, tu WhatsApp o correo, el mensaje que escribas, las respuestas a las preguntas de la empresa y, si tú lo eliges, tu CV en texto.</p>
            <p><strong>Si creas tu cuenta (opcional):</strong> tu correo, tu CV, las vacantes que guardas y el seguimiento de tus aplicaciones, para que no los pierdas si cambias de teléfono. Si activas «Banco de talento», las empresas registradas pueden ver tu perfil e invitarte. Puedes apagarlo cuando quieras.</p>
            <p><strong>Sin cuenta, tu CV se queda en tu teléfono.</strong> No lo subimos a ningún lado hasta que aplicas o lo guardas en tu cuenta.</p>
            <p><strong>Si haces una prueba de insignia:</strong> tu nombre, tu correo, tus respuestas, tu resultado, el tiempo que tardaste y las veces que saliste de la pantalla.</p>
            <p><strong>Si eres empresa:</strong> el nombre de la empresa, el RNC o la cédula, el nombre, correo y teléfono de contacto, y las vacantes que publicas.</p>
            <p><strong>Datos de uso:</strong> contamos cuántas veces se ve cada vacante, sin guardar quién la vio. En el creador de CV contamos cuántas visitas, descargas y diseños se usan cada día. No guardamos quién fue ni lo que escribes en tu CV. También contamos cuántas veces se tocan los botones de nuestras redes sociales, sin guardar quién los tocó. En la práctica de entrevista contamos cuánta gente la usa y para qué área. Tus respuestas, tus historias, la fecha de tu entrevista y tu grabación se quedan en tu equipo. Si respondes hablando, tu navegador usa su propio servicio (de Google, Apple o Microsoft) para pasar tu voz a texto. {ADSENSE_CONECTADO ? <>En algunas páginas mostramos anuncios de Google, que usan cookies propias (ver <a href="#anuncios" className="font-semibold text-primary underline">Anuncios de Google</a> y <Link to="/cookies" className="font-semibold text-primary underline">cookies</Link>).</> : <>No usamos publicidad ni rastreadores de terceros (ver <Link to="/cookies" className="font-semibold text-primary underline">cookies</Link>).</>}</p>
            <p>No pedimos ni guardamos foto, edad, sexo, estado civil, religión ni información de salud. Si tienes una discapacidad, no estás obligado a decirlo.</p>
          </Bloque>

          <Bloque id="para" titulo="Para qué los usamos">
            <p>Solo para conectar a personas que buscan empleo con empresas que contratan: enviar tu aplicación a la empresa, que la empresa pueda contactarte, mostrarte tu seguimiento y avisarte de vacantes si lo pides.</p>
            <p>Revisamos a las empresas (su RNC o cédula) para proteger a los candidatos de estafas. <strong>Ninguna empresa puede cobrarte por aplicar o por un empleo.</strong> Si alguien te pide dinero, avísanos.</p>
            <p>Si te inscribes en el <a href="#banco" className="font-semibold text-primary underline">Banco de Talento</a>, también para recomendar tu perfil a empresas verificadas (ver abajo).</p>
            <p>No vendemos ni alquilamos tus datos a nadie.</p>
          </Bloque>

          <Bloque id="quien" titulo="Quién los ve">
            <p><strong>La empresa a la que aplicas</strong> ve tu nombre, tu contacto, tu mensaje, tus respuestas y tu CV si lo incluiste. Solo esa empresa, no las demás.</p>
            <p><strong>Quien abra el enlace de tu insignia,</strong> o la busque con su serie y tu primer nombre, ve tu primer nombre, la prueba, el nivel y la fecha. Tus respuestas y tu resultado por área no se le muestran a ninguna empresa.</p>
            <p><strong>El equipo de Enlace Laboral</strong> puede verlos para dar soporte y evitar abusos.</p>
            <p><strong>Empresas verificadas, si estás en el Banco de Talento:</strong> ven tu perfil sin tu contacto. Tu contacto solo va a la empresa cuya oportunidad aceptes.</p>
            <p><strong>Proveedores que nos dan el servicio:</strong> la base de datos y el alojamiento de la página, que pueden estar fuera de República Dominicana. Ellos guardan la información, pero no la usan para nada propio.</p>
            <p>Si aplicas por WhatsApp o por correo directo a la empresa, ese mensaje va de ti a la empresa y Enlace Laboral no lo guarda.</p>
          </Bloque>

          <Bloque id="donde" titulo="Dónde se guardan y por cuánto tiempo">
            <p>En servidores seguros de proveedores de nube, con conexión cifrada. Cada empresa solo puede ver las aplicaciones de sus propias vacantes.</p>
            <p>No guardamos nada «por si acaso». Estos son los plazos, y el sistema los cumple solo cada mes:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li><strong>Aplicaciones a vacantes:</strong> 12 meses. Después borramos tu nombre, tu contacto, tu mensaje y tus respuestas. Solo queda una cuenta sin nombre para las estadísticas.</li>
              <li><strong>Inscripciones a jornadas de empleo:</strong> 12 meses.</li>
              <li><strong>Alertas de empleo que diste de baja:</strong> 6 meses.</li>
              <li><strong>Copias de respaldo de aplicaciones:</strong> 90 días.</li>
              <li><strong>Códigos de acceso enviados por correo:</strong> 30 días.</li>
              <li><strong>Solicitudes y mensajes ya atendidos:</strong> 24 meses.</li>
              <li><strong>Tu cuenta y tu CV:</strong> mientras tengas la cuenta. La puedes borrar tú mismo cuando quieras.</li>
              <li><strong>Prueba de tu permiso</strong> (fecha, formulario y versión del texto que aceptaste): 5 años, para poder demostrar que nos diste permiso. Si pides que borremos tus datos, esta prueba se marca como retirada y se le quita tu contacto.</li>
            </ul>
            <p>Puedes pedir que borremos tus datos antes de esos plazos, en cualquier momento.</p>
          </Bloque>

          <Bloque id="banco" titulo="Banco de Talento">
            <p><strong>Qué es:</strong> un registro voluntario, con o sin cuenta, para que Enlace Laboral recomiende tu perfil a empresas verificadas que buscan personal. Algunas de esas empresas usan servicios de pago de Enlace Laboral (por ejemplo, para recibir perfiles recomendados). <strong>Para ti es gratis siempre.</strong></p>
            <p><strong>Qué guardamos:</strong> tu nombre, tu WhatsApp o correo, el puesto y área que buscas, tu provincia y lo que tú decidas agregar (experiencia, estudios, habilidades, disponibilidad, LinkedIn). También la fecha y el texto del permiso que aceptaste.</p>
            <p><strong>Qué ve la empresa:</strong> tu primer nombre con la inicial del apellido y tu perfil profesional. <strong>No ve tu teléfono ni tu correo.</strong> Cuando una empresa pide tu perfil, te mostramos la oportunidad (empresa, puesto y salario si lo hay) en tu enlace privado y te avisamos por WhatsApp o correo. Solo si respondes que sí le llega tu contacto a esa empresa. Si no respondes en 10 días, la solicitud se cierra sin compartir nada.</p>
            <p><strong>Talento Listo:</strong> cuando una empresa verificada nos pide candidatos para un puesto, te escribimos por WhatsApp (o correo) con un enlace privado para que respondas «Me interesa» o «Ahora no». Si dices que sí, esa empresa recibe tu nombre, tu perfil y tu contacto, solo para ese proceso de selección. Cada 30 días te preguntamos si sigues buscando, para no recomendarte si ya no buscas. Las empresas que piden una terna nos dan su nombre, RNC y contacto, que usamos solo para verificarlas y entregarles la terna.</p>
            <p><strong>Cuánto tiempo:</strong> mientras sigas inscrito. Si pasan 12 meses sin que renueves tu interés, pausamos tu inscripción para no recomendarte si ya no buscas.</p>
            <p><strong>Cómo salir:</strong> con el enlace privado que te damos al inscribirte (o en <Link to="/banco-de-talento" className="font-semibold text-primary underline">la página del Banco de Talento</Link> desde el mismo teléfono o con tu cuenta) puedes pausar o borrar tus datos al instante. También puedes pedirlo con el formulario de abajo.</p>
          </Bloque>

          <Bloque id="sueldos" titulo="Sueldos aportados y lista de empresas">
            <p><strong>«¿Cómo está mi sueldo?»</strong> se calcula en tu equipo. No recibimos ni guardamos el monto que escribes ahí.</p>
            <p><strong>«Aporta tu sueldo»</strong> es voluntario. Guardamos el sueldo redondeado, el área, el mes y, si quieres, tu puesto, provincia y experiencia. No pedimos tu nombre, tu contacto ni tu empresa. Para contar un solo aporte por navegador usamos un código cifrado que no dice quién eres.</p>
            <p>Usamos los aportes para calcular cifras por área, en la página y en informes para empresas. Un área muestra su cifra solo con 10 aportes o más, y nunca mostramos aportes uno por uno. Los borramos a los 18 meses. Puedes borrar el tuyo antes en <Link to="/salarios" hash="aporta" className="font-semibold text-primary underline">la página de salarios</Link>, desde el mismo navegador.</p>
            <p><strong>Empresas en la lista del informe salarial:</strong> guardamos la empresa, tu nombre, tu correo y el puesto que quieres comparar, solo para avisarte de ese informe. Los borramos a los 24 meses o cuando lo pidas.</p>
          </Bloque>

          {conPlus && (
          <Bloque id="plus" titulo="Enlace Plus">
            <p><strong>Qué guardamos:</strong> si haces un pedido, tu nombre, correo, WhatsApp, el CV que nos envías, lo que buscas (puestos, provincias, salario mínimo y empresas que quieres evitar), las vacantes que te elegimos y en qué va cada una.</p>
            <p><strong>Para qué:</strong> solo para elegir tus vacantes, escribir tus mensajes y atender tu pedido. <strong>No le enviamos tu CV a ninguna empresa.</strong> Lo envías tú.</p>
            <p><strong>Tu pago:</strong> no guardamos números de tarjeta. Si pagas con PayPal, el cobro lo procesa PayPal con sus propias reglas. De una transferencia solo guardamos el número de referencia.</p>
            <p><strong>Cuánto tiempo:</strong> si no llegas a pagar, borramos tus datos a los 30 días. Si tu plan terminó, al año. Puedes borrarlo todo tú en cualquier momento desde «Ajustes» en tu página. Del pago queda el código, el monto y la fecha, sin tu nombre.</p>
          </Bloque>
          )}

          <Bloque id="ia" titulo="Sistemas automáticos e inteligencia artificial">
            <p>Usamos sistemas automáticos para ordenar vacantes, sugerir vacantes que encajan contigo y, en el Banco de Talento, calcular qué perfiles encajan mejor con el puesto que pide una empresa. Algunas herramientas del sitio usan inteligencia artificial.</p>
            <p><strong>Un sistema nunca decide por ti ni por la empresa:</strong></p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Ninguna empresa recibe tu contacto sin tu «sí».</li>
              <li>Una persona del equipo revisa cada lista de candidatos antes de entregarla.</li>
              <li>La decisión de contratar la toma la empresa, no un sistema.</li>
              <li>No usamos edad, sexo, foto, estado civil, religión ni salud para ordenar perfiles.</li>
            </ul>
            <p>Si crees que un sistema te clasificó mal o te dejó fuera, <strong>pide que una persona revise tu caso</strong> con el formulario de abajo («Que una persona revise mi caso»).</p>
          </Bloque>

          <Bloque id="fuentes" titulo="Vacantes de otras fuentes y contactos de empresas">
            <p>Para que encuentres más oportunidades, republicamos vacantes que las empresas o sus reclutadores ya hicieron públicas (por ejemplo, en sus redes o en su página). Mostramos solo lo necesario para aplicar: el puesto, los requisitos y el contacto que la propia empresa publicó para recibir candidatos.</p>
            <p>También podemos escribirle a ese contacto de trabajo para invitar a la empresa a publicar directo en Enlace Laboral. Si no quieres recibir esos mensajes, respóndenos o usa el formulario y no te volvemos a escribir.</p>
            <p><strong>Si la vacante o el contacto son tuyos</strong> y quieres corregirlos o quitarlos, en cada vacante hay un enlace «Pide corregirla o retirarla», o usa el <Link to="/contacto" search={{ tipo: "retiro" }} className="font-semibold text-primary underline">formulario de contacto</Link>. Lo hacemos en menos de 48 horas y no te volvemos a escribir.</p>
          </Bloque>

          {ADSENSE_CONECTADO && (
            <Bloque id="anuncios" titulo="Anuncios de Google">
              <AnunciosGoogle />
            </Bloque>
          )}

          <Bloque id="derechos" titulo="Tus derechos">
            <p>Según la Ley 172-13 puedes: <strong>saber</strong> qué datos tenemos sobre ti, <strong>corregirlos</strong> si están mal, pedir que los <strong>borremos</strong>, <strong>retirar tu permiso</strong> cuando quieras y pedir que <strong>una persona revise</strong> lo que haya hecho un sistema automático. Respondemos en un máximo de 10 días laborables.</p>
            <p>Guardamos la fecha, el formulario y la versión del texto que aceptaste cada vez que nos das permiso. Si lo retiras, dejamos de usar tus datos para eso desde ese momento.</p>
            <p>Si tienes cuenta, puedes editar tu CV, apagar «Banco de talento» o <strong>borrar tu cuenta y tus datos</strong> tú mismo (Opciones → «Borrar mi cuenta y mis datos») en <Link to="/guardadas" className="font-semibold text-primary underline">Mi búsqueda</Link>.</p>
          </Bloque>

          <Bloque id="seguridad" titulo="Si algo sale mal">
            <p>Protegemos la información con acceso limitado: cada empresa solo ve lo suyo y solo el equipo de Enlace Laboral puede ver el resto, para dar soporte.</p>
            <p>Si alguna vez hay un problema de seguridad que afecte tus datos, lo revisamos de inmediato, lo cerramos y <strong>te avisamos en un máximo de 72 horas</strong> desde que lo sepamos, con lo que pasó y lo que puedes hacer.</p>
          </Bloque>

          <Bloque id="empresas" titulo="Reglas para empresas">
            <p>Para publicar hay que dar un RNC o una cédula reales. Revisamos cada empresa antes de verificarla.</p>
            <p>Está prohibido: pedir dinero a los candidatos; publicar ofertas falsas; pedir edad, sexo, foto, estado civil, religión o «buena presencia» (Código de Trabajo, Principio VII); y usar los datos de los candidatos para algo distinto a su proceso de selección.</p>
            <p>Si una empresa incumple, quitamos sus vacantes y su cuenta.</p>
          </Bloque>

          <Bloque id="pedir" titulo="Pedir ver, corregir o borrar tus datos">
            <SolicitudDatos />
          </Bloque>
    </PaginaLegal>
  );
}

function SolicitudDatos() {
  const [f, setF] = useState({ tipo: "borrar", nombre: "", contacto: "", detalle: "" });
  const [estado, setEstado] = useState<"listo" | "enviando" | "hecho">("listo");
  const caja = "mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-3 outline-none focus:border-primary";
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.nombre.trim().length < 2 || f.contacto.trim().length < 5) return void toast.error("Escribe tu nombre y el correo o WhatsApp que usaste.");
    setEstado("enviando");
    const { error } = await supabase.from("solicitudes_datos").insert({ tipo: f.tipo, nombre: f.nombre.trim(), contacto: f.contacto.trim(), detalle: f.detalle.trim() || null });
    if (error) { setEstado("listo"); return void toast.error("No se pudo enviar. Intenta otra vez."); }
    setEstado("hecho");
  };
  if (estado === "hecho") return <p className="rounded-2xl bg-success/10 p-4 font-semibold text-success">Recibido. Te contactamos al correo o WhatsApp que escribiste.</p>;
  return (
    <form onSubmit={(e) => void enviar(e)} className="space-y-3 rounded-2xl border border-border bg-surface p-5">
      <label className="block text-sm font-bold">Qué necesitas
        <select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })} className={caja}>
          <option value="ver">Saber qué datos tienen sobre mí</option>
          <option value="corregir">Corregir mis datos</option>
          <option value="borrar">Borrar mis datos</option>
          <option value="retirar_permiso">Retirar mi permiso (dejar de recibir mensajes o recomendaciones)</option>
          <option value="revision_humana">Que una persona revise mi caso (algo que hizo un sistema automático)</option>
          <option value="otra">Otra consulta</option>
        </select>
      </label>
      <label className="block text-sm font-bold">Tu nombre<input required maxLength={150} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} className={caja} /></label>
      <label className="block text-sm font-bold">Correo o WhatsApp que usaste en Enlace Laboral<input required maxLength={200} value={f.contacto} onChange={(e) => setF({ ...f, contacto: e.target.value })} className={caja} /></label>
      <label className="block text-sm font-bold">Detalles <span className="font-normal text-muted-foreground">(opcional)</span><textarea rows={3} maxLength={2000} value={f.detalle} onChange={(e) => setF({ ...f, detalle: e.target.value })} className={caja} /></label>
      <button type="submit" disabled={estado === "enviando"} className="btn-aplicar inline-flex h-12 items-center gap-2 rounded-xl px-6">{estado === "enviando" && <Loader2 className="size-4 animate-spin" />} Enviar solicitud</button>
    </form>
  );
}
