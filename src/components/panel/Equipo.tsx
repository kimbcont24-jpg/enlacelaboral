import { useCallback, useEffect, useState } from "react";
import { Copy, Loader2, MessageCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { btnPrimario, campoPanel, Esqueleto, hoja, Persona, rotulo, Subtitulo } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { supabase } from "@/integrations/supabase/client";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { correoConError, esCorreo, planActivo, primerNombre } from "@/lib/panel";
import { SITIO } from "@/lib/vacantes";

type Miembro = { id: string; email: string; nombre: string | null; estado: string; created_at: string; soy_yo: boolean };

/** El dueño invita a su gente. Todos ven los mismos candidatos, vacantes y entrevistas, cada quien con su propia clave. */
export function Equipo() {
  const p = usePanel();
  const pro = planActivo(p.empresa);
  const limite = pro ? 10 : 1;
  const [lista, setLista] = useState<Miembro[] | null>(null);
  const [correo, setCorreo] = useState("");
  const [nombre, setNombre] = useState("");
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(async () => { const { data } = await supabase.rpc("equipo_lista"); setLista((data ?? []) as Miembro[]); }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  const enlace = (m: Pick<Miembro, "email">) => `${SITIO}/auth?modo=equipo&correo=${encodeURIComponent(m.email)}&empresa=${encodeURIComponent(p.empresa.nombre)}`;
  const mensaje = (m: Pick<Miembro, "email" | "nombre">) => `Hola${m.nombre ? ` ${primerNombre(m.nombre)}` : ""}, te agregué al panel de ${p.empresa.nombre} en Enlace Laboral para manejar juntos los candidatos. Entra aquí con tu correo ${m.email} y crea tu contraseña: ${enlace(m)}`;
  const arreglo = correoConError(correo);

  const invitar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!esCorreo(correo)) return void toast.error("Escribe un correo válido.");
    const m = { email: correo.trim().toLowerCase(), nombre: nombre.trim() || null };
    // Se abre antes de guardar para que el navegador no lo bloquee.
    const w = p.demo ? null : window.open("", "_blank");
    setEnviando(true);
    const { error } = await supabase.rpc("equipo_invitar", { p_email: m.email, p_nombre: m.nombre });
    setEnviando(false);
    if (error) {
      w?.close();
      return void toast.error(/limite_equipo/.test(error.message) ? (pro ? "Llegaste al máximo de 10 personas." : PAGOS_ACTIVOS ? "En Gratis puedes agregar 1 persona. Con el Plan Empresa, hasta 10." : "Por ahora puedes agregar 1 persona de tu equipo.") : /eres_tu/.test(error.message) ? "Ese es tu propio correo." : /duplicate|unique/.test(error.message) ? "Ya invitaste ese correo." : "No se pudo invitar. Intenta otra vez.");
    }
    setCorreo(""); setNombre("");
    toast.success("Listo. Envíale el enlace para que entre.");
    const url = `https://wa.me/?text=${encodeURIComponent(mensaje(m))}`;
    if (w) { w.opener = null; w.location.href = url; }
    await cargar();
  };

  const quitar = async (m: Miembro) => {
    if (!window.confirm(m.soy_yo ? "¿Salir del equipo de esta empresa?" : `¿Quitar a ${m.nombre || m.email} del equipo?`)) return;
    const { error } = await supabase.rpc("equipo_quitar", { p_id: m.id });
    if (error) return void toast.error("No se pudo quitar. Intenta otra vez.");
    if (m.soy_yo) { window.location.href = "/"; return; }
    toast.success("Ya no está en el equipo.");
    void cargar();
  };

  return (
    <div className="max-w-3xl">
      <Subtitulo titulo="Equipo" sub="Todos ven los mismos candidatos, vacantes y entrevistas. Cada quien entra con su correo, y el historial dice quién hizo cada cambio." />
      {lista === null ? <Esqueleto filas={2} /> : (
        <ul className={`${hoja} divide-y divide-border`}>
          <li className="flex items-center gap-4 p-4 sm:px-5">
            <Persona nombre={p.empresa.contacto_nombre || p.empresa.nombre} />
            <div className="min-w-0 flex-1"><p className="truncate font-bold">{p.empresa.contacto_nombre || "Titular de la cuenta"}{p.yo.dueno && <span className="font-normal text-muted-foreground"> (tú)</span>}</p><p className="truncate text-[15px] text-muted-foreground">{p.yo.dueno ? p.yo.correo : p.empresa.contacto_email}</p></div>
            <span className="text-[15px] font-semibold text-muted-foreground">Titular</span>
          </li>
          {lista.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:px-5">
              <Persona nombre={m.nombre || m.email} />
              <div className="min-w-0 flex-1"><p className="truncate font-bold">{m.nombre || m.email.split("@")[0]}{m.soy_yo && <span className="font-normal text-muted-foreground"> (tú)</span>}</p><p className="truncate text-[15px] text-muted-foreground">{m.email}</p>{m.estado === "pendiente" && correoConError(m.email) && <p className="mt-0.5 text-[15px] font-semibold text-destructive">Este correo parece tener un error (¿{correoConError(m.email)}?). Quítalo e invita el correcto.</p>}</div>
              {m.estado === "activo" ? <span className="text-[15px] font-semibold text-success">Activo</span> : (
                <span className="flex items-center">
                  <span className="mr-1 text-[15px] font-semibold text-[#8a5200]">Falta que entre</span>
                  {p.yo.dueno && <>
                    <a href={`https://wa.me/?text=${encodeURIComponent(mensaje(m))}`} target="_blank" rel="noopener noreferrer" aria-label={`Enviarle el enlace a ${m.nombre || m.email} por WhatsApp`} title="Enviar por WhatsApp" className="grid size-11 place-items-center rounded-xl text-[#15803d] hover:bg-[#15803d]/10"><MessageCircle className="size-5" /></a>
                    <button type="button" onClick={() => { void navigator.clipboard.writeText(enlace(m)).then(() => toast.success("Enlace copiado")); }} aria-label="Copiar el enlace para entrar" title="Copiar enlace" className="grid size-11 place-items-center rounded-xl text-muted-foreground hover:bg-muted"><Copy className="size-5" /></button>
                  </>}
                </span>
              )}
              {(p.yo.dueno || m.soy_yo) && <button type="button" onClick={() => void quitar(m)} aria-label={m.soy_yo ? "Salir del equipo" : `Quitar a ${m.nombre || m.email}`} title={m.soy_yo ? "Salir del equipo" : "Quitar"} className="grid size-11 place-items-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="size-5" /></button>}
            </li>
          ))}
        </ul>
      )}
      {!p.yo.dueno ? <p className="mt-4 text-[15px] text-muted-foreground">Eres parte del equipo de {p.empresa.nombre}. Solo el dueño de la cuenta agrega o quita personas.</p>
        : (lista?.length ?? 0) < limite ? (
          <form onSubmit={(e) => void invitar(e)} className={`${hoja} mt-4 p-5`}>
            <h3 className="font-extrabold">Agregar a alguien</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <label className="block"><span className={rotulo}>Nombre</span><input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} className={campoPanel} /></label>
              <label className="block"><span className={rotulo}>Correo</span><input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} maxLength={160} required className={campoPanel} /></label>
              <button type="submit" disabled={enviando} className={`${btnPrimario} min-h-12`}>{enviando && <Loader2 className="size-5 animate-spin" />} Invitar por WhatsApp</button>
            </div>
            {arreglo && <p className="mt-2 text-[15px]">¿Quisiste decir <button type="button" onClick={() => setCorreo(arreglo)} className="font-bold text-[#1557c4] underline underline-offset-4">{arreglo}</button>?</p>}
            <p className="mt-2 text-[15px] text-muted-foreground">Abrimos WhatsApp con el enlace para que entre. Crea su contraseña con ese correo y ya está dentro.</p>
          </form>
        ) : <p className="mt-4 text-[15px] text-muted-foreground">{pro ? "Llegaste a las 10 personas de tu plan." : PAGOS_ACTIVOS ? <>En Gratis puedes agregar 1 persona. <button type="button" onClick={() => p.ir("planes")} className="font-bold text-[#1557c4] hover:underline">Con el Plan Empresa, hasta 10</button>.</> : "Por ahora puedes agregar 1 persona de tu equipo. Para cambiarla, quita a la actual."}</p>}
    </div>
  );
}
