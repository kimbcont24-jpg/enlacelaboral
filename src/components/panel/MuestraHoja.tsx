import { Check, MessageCircle, Minus, ThumbsUp, X } from "lucide-react";

/** Así llega una persona al panel. Es un dibujo con nombres de ejemplo, no datos: se usa donde se invita a probarlo. */
export function MuestraHoja({ className = "" }: { className?: string }) {
  return (
    <div role="img" aria-label="Ejemplo de cómo llega una persona al panel: su nombre, lo que pides y su CV menciona, y los botones para decidir y escribirle por WhatsApp" className={`relative mx-auto w-full max-w-[27rem] text-foreground ${className}`}>
      <div className="pnl-pila" data-n="3">
        <div className="rounded-[1.25rem] border border-border bg-surface p-5 shadow-[0_30px_60px_-28px_rgb(0_0_0/0.6)] sm:p-6">
          <div className="flex items-center gap-3.5">
            <span className="grid size-13 shrink-0 place-items-center rounded-full bg-[#e9e3fb] text-lg font-extrabold text-[#0a2f5c]">YP</span>
            <div className="min-w-0"><p className="text-xl font-extrabold leading-tight tracking-tight sm:text-2xl">Yokasta P.</p><p className="mt-0.5 text-sm text-muted-foreground">Aplicó a <span className="font-semibold text-foreground">Vendedor de tienda</span></p></div>
          </div>
          <p className="mt-4 text-[15px] font-extrabold">Lo que pides y su CV menciona</p>
          <ul className="mt-2 space-y-1 text-[15px]">
            {["Bachiller", "Servicio al cliente", "Manejo de Excel"].map((t) => <li key={t} className="flex items-center gap-2"><Check className="size-4 text-success" strokeWidth={3} /> {t}</li>)}
            <li className="flex items-center gap-2 text-muted-foreground"><Minus className="size-4" /> Licencia de conducir</li>
          </ul>
          <div className="mt-5 grid grid-cols-[1fr_1.25fr] gap-2 text-[15px] font-bold">
            <span className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#14213a]/20"><X className="size-4" /> No esta vez</span>
            <span className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#1d6ff2] text-white"><ThumbsUp className="size-4" /> Me interesa</span>
          </div>
        </div>
      </div>
      <div className="relative z-10 -mt-3.5 ml-auto w-fit max-w-[17.5rem] rounded-2xl bg-white p-2.5 shadow-[0_20px_40px_-18px_rgb(0_0_0/0.55)] sm:translate-x-5">
        <p className="rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2 text-sm leading-snug text-[#111b21]">Hola Yokasta, nos gustó tu perfil. ¿Puedes venir mañana a una entrevista?</p>
        <p className="mt-1.5 flex items-center gap-1.5 px-1 text-[13px] font-semibold text-[#556275]"><MessageCircle className="size-3.5 text-[#15803d]" /> Mensaje listo para WhatsApp</p>
      </div>
    </div>
  );
}
