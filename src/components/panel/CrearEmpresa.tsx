import { useEffect, useState } from "react";
import { toast } from "sonner";

import { btnPrimario, campoPanel, hoja, rotulo } from "@/components/panel/comun";
import { Consentimiento } from "@/components/site/Consentimiento";
import { LogoHorizontal } from "@/components/site/Logo";
import { supabase } from "@/integrations/supabase/client";
import { leerReclamo } from "@/lib/motivar-empresas";

/** Cuenta que todavía no tiene los datos de su empresa: tres campos y entra. Si ya los escribió al registrarse, se crea sola. */
export function CrearEmpresa({ uid, onListo, onSalir }: { uid: string; onListo: () => void; onSalir: () => void }) {
  const [nombre, setNombre] = useState("");
  const [rnc, setRnc] = useState("");
  const [contacto, setContacto] = useState("");
  const [guardando, setGuardando] = useState(false);

  const crear = async (n: string, r: string, c: string, correo: string | null) => {
    setGuardando(true);
    const { error } = await supabase.from("empresas").insert({ owner_id: uid, nombre: n.trim(), rnc: r, verificada: false, contacto_nombre: c.trim() || null, contacto_email: correo });
    setGuardando(false);
    if (error && /empresas_rnc_u/.test(error.message)) return void toast.error("Ese RNC ya tiene una cuenta en Enlace.", { description: "Pide a la persona que la registró que te agregue en Mi empresa, Equipo. Si no sabes quién es, escríbenos a info@enlacelaboralrd.com.", duration: 12000 });
    // Doble clic, o ya se había creado al entrar: se usa la que existe.
    if (error && !/duplicate|unique/i.test(error.message)) return void toast.error(/rnc_formato/.test(error.message) ? "Revisa el RNC: tiene 9 dígitos (o 11 si es cédula)." : "No se pudo guardar. Intenta otra vez.");
    onListo();
  };

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      const m = (data.user?.user_metadata ?? {}) as { empresa?: string; rnc?: string; nombre?: string };
      const r = (m.rnc ?? "").replace(/\D/g, "");
      setNombre(m.empresa ?? leerReclamo()?.nombre ?? ""); setRnc(r); setContacto(m.nombre ?? "");
      if ((m.empresa ?? "").trim().length >= 2 && (r.length === 9 || r.length === 11)) void crear(m.empresa!, r, m.nombre ?? "", data.user?.email ?? null);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const d = rnc.replace(/\D/g, "");
    if (nombre.trim().length < 2) return void toast.error("Escribe el nombre de tu empresa.");
    if (d.length !== 9 && d.length !== 11) return void toast.error("El RNC tiene 9 dígitos (o 11 si es cédula).");
    if (contacto.trim().length < 3) return void toast.error("Escribe tu nombre.");
    const { data } = await supabase.auth.getUser();
    await crear(nombre, d, contacto, data.user?.email ?? null);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-14 items-center bg-[#0a2f5c] px-4 lg:h-16"><div className="mx-auto w-full max-w-[79rem]"><LogoHorizontal invertido className="text-[19px]" /></div></div>
      <div className="mx-auto max-w-md px-4 py-8 sm:py-14">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Datos de tu empresa</h1>
        <p className="mt-2 text-muted-foreground">Con esto entras a tu panel y publicas gratis.</p>
        <form onSubmit={(e) => void guardar(e)} className={`${hoja} mt-5 space-y-4 p-5 sm:p-6`}>
          <label className="block"><span className={rotulo}>Nombre de la empresa</span><input value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="organization" className={campoPanel} /></label>
          <label className="block"><span className={rotulo}>RNC o cédula</span><input value={rnc} onChange={(e) => setRnc(e.target.value)} inputMode="numeric" className={campoPanel} /></label>
          <label className="block"><span className={rotulo}>Tu nombre</span><input value={contacto} onChange={(e) => setContacto(e.target.value)} autoComplete="name" className={campoPanel} /></label>
          <Consentimiento para="empresa" />
          <button type="submit" disabled={guardando} className={`${btnPrimario} min-h-12 w-full`}>{guardando ? "Guardando…" : "Entrar a mi panel"}</button>
        </form>
        <p className="mt-5 text-center text-[15px] text-muted-foreground">¿Buscas empleo? Este panel es para empresas. <a href="/vacantes" className="font-bold text-[#1557c4] hover:underline">Ver vacantes</a></p>
        <button type="button" onClick={onSalir} className="mx-auto mt-2 block min-h-11 px-4 text-[15px] font-semibold text-muted-foreground hover:underline">Salir</button>
      </div>
    </div>
  );
}
