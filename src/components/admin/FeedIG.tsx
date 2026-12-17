import { useEffect, useMemo, useState } from "react";
import { Loader2, CheckCircle2, Clock, X, ChevronLeft, ChevronRight } from "lucide-react";

// Vista del feed de Instagram: piezas de contenido publicadas y programadas.
// Lee los archivos del repo (carga/contenido) directo de GitHub: no consume base de datos.
const RAW = "https://raw.githubusercontent.com/kimbcont24-jpg/enlacelaboral/main/carga/contenido";

type Post = { slug: string; dia: string; hora?: string; formato?: string; laminas: unknown[]; caption?: string; semana: string; estado: string };
type Publicada = { slug: string; semana: string; canal: string; fecha: string };

const lunes = (d: Date) => { const x = new Date(d); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x; };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const img = (p: Post, n: number) => `${RAW}/img/${p.semana}/${p.slug}-${n}.jpg`;
const fechaBonita = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString("es-DO", { weekday: "short", day: "numeric", month: "short" });
const horaTxt = (h?: string) => (h === "noche" ? "9:13 p. m." : "12:13 p. m.");

export function FeedIG() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [pub, setPub] = useState<Set<string>>(new Set());
  const [abierta, setAbierta] = useState<Post | null>(null);
  const [lam, setLam] = useState(1);

  useEffect(() => {
    const hoy = lunes(new Date());
    const semanas = [-3, -2, -1, 0, 1].map((k) => { const d = new Date(hoy); d.setDate(d.getDate() + k * 7); return iso(d); });
    const t = `?t=${Date.now()}`;
    void (async () => {
      const [lista, publicadas] = await Promise.all([
        Promise.all(semanas.map(async (s) => {
          try {
            const r = await fetch(`${RAW}/${s}.json${t}`);
            if (!r.ok) return [];
            const d = await r.json();
            return (d.posts ?? []).map((p: Post) => ({ ...p, semana: d.semana ?? s, estado: d.estado ?? "" }));
          } catch { return []; }
        })),
        fetch(`${RAW}/publicadas.json${t}`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      ]);
      setPub(new Set((publicadas as Publicada[]).filter((x) => x.canal === "instagram").map((x) => `${x.semana}/${x.slug}`)));
      setPosts(lista.flat());
    })();
  }, []);

  const ordenados = useMemo(() => (posts ?? []).slice().sort((a, b) => {
    const ka = `${a.dia}${a.hora === "noche" ? "2" : "1"}`, kb = `${b.dia}${b.hora === "noche" ? "2" : "1"}`;
    return kb.localeCompare(ka); // lo más nuevo arriba, como Instagram
  }), [posts]);

  const hoy = iso(new Date());
  const proximas = ordenados.filter((p) => !pub.has(`${p.semana}/${p.slug}`) && p.dia >= hoy).length;
  const hechas = ordenados.filter((p) => pub.has(`${p.semana}/${p.slug}`)).length;

  if (!posts) return <div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="rounded-full bg-primary/10 px-3 py-1 font-semibold text-primary">{proximas} programadas</span>
        <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-700">{hechas} publicadas</span>
        <span className="px-1 py-1 text-muted-foreground">Contenido de @enlacelaboralrd (últimas 3 semanas y la próxima). Los carruseles de vacantes y las historias se arman el mismo día y no salen aquí.</span>
      </div>

      <div className="mx-auto grid max-w-[720px] grid-cols-3 gap-1">
        {ordenados.map((p) => {
          const ya = pub.has(`${p.semana}/${p.slug}`);
          const pausada = p.estado !== "aprobada" && !ya;
          const vencida = !ya && p.dia < hoy;
          return (
            <button key={`${p.semana}/${p.slug}`} onClick={() => { setAbierta(p); setLam(1); }} className="group relative aspect-[4/5] overflow-hidden bg-muted">
              <img src={img(p, 1)} alt={p.slug} loading="lazy" className={`size-full object-cover transition group-hover:scale-105 ${ya ? "" : "opacity-90"}`} />
              <span className={`absolute left-1 top-1 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${ya ? "bg-emerald-600" : vencida ? "bg-zinc-500" : pausada ? "bg-amber-600" : "bg-primary"}`}>
                {ya ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />}
                {ya ? "Publicada" : vencida ? "No salió" : pausada ? "Pausada" : "Próxima"}
              </span>
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-1.5 text-left text-[10px] font-medium text-white">
                {fechaBonita(p.dia)} · {horaTxt(p.hora)}{p.laminas.length > 1 ? ` · ${p.laminas.length} láminas` : ""}
              </span>
            </button>
          );
        })}
      </div>

      {abierta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setAbierta(null)}>
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-background p-3" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold">{abierta.formato} · {fechaBonita(abierta.dia)} · {horaTxt(abierta.hora)}</p>
              <button onClick={() => setAbierta(null)} aria-label="Cerrar"><X className="size-5" /></button>
            </div>
            <div className="relative">
              <img src={img(abierta, lam)} alt="" className="w-full rounded-lg" />
              {abierta.laminas.length > 1 && (<>
                <button disabled={lam <= 1} onClick={() => setLam(lam - 1)} className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1 disabled:opacity-30" aria-label="Anterior"><ChevronLeft className="size-5" /></button>
                <button disabled={lam >= abierta.laminas.length} onClick={() => setLam(lam + 1)} className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1 disabled:opacity-30" aria-label="Siguiente"><ChevronRight className="size-5" /></button>
                <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 text-xs text-white">{lam}/{abierta.laminas.length}</span>
              </>)}
            </div>
            {abierta.caption && <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{abierta.caption}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
