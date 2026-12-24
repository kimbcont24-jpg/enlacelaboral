/**
 * Objetos 3D de los flyers. Son propios (modelados para Enlace), uno por oficio.
 * Cada archivo trae dos mitades: a la izquierda el objeto, a la derecha la máscara de la parte que toma
 * el color de la empresa. Se pintan aquí, en el navegador.
 */
export const OBJETOS = [
  { id: "maletin", nombre: "Maletín", re: /gerent|director|ejecutiv|abogad|legal|oficina|jefe|supervisor|coordinador/ },
  { id: "audifonos", nombre: "Audífonos", re: /servicio al cliente|call ?center|contact center|telef|representante|soporte|atenci[oó]n al/ },
  { id: "caja", nombre: "Cajas", re: /almac[eé]n|inventario|despach|empac|log[ií]stic|bodega|picking|estibador/ },
  { id: "camion", nombre: "Camión", re: /chofer|conductor|mensajer|repartidor|delivery|transport|distribuci/ },
  { id: "casco", nombre: "Casco", re: /construcc|obra|ingenier[oa] civil|industrial|electric|alba[ñn]il|soldad|montacarg|arquitect|alto riesgo/ },
  { id: "engranaje", nombre: "Engranajes", re: /mec[aá]nic|mantenimiento|operari|producci[oó]n|manufactur|m[aá]quina|t[eé]cnic|zona franca|planta/ },
  { id: "chef", nombre: "Gorro de chef", re: /chef|cociner|cocina|reposter|panader|pastele|steward/ },
  { id: "campana", nombre: "Servicio", re: /camarer|meser|banquet|restaurant|capit[aá]n|anfitri|a&b|alimentos/ },
  { id: "vaso", nombre: "Café", re: /barista|caf[eé]|bartender|barman|cafeter/ },
  { id: "timbre", nombre: "Recepción", re: /recepci|hotel|hu[eé]sped|front desk|concierge|reserva|turis/ },
  { id: "bolsa", nombre: "Tienda", re: /tienda|cajer|dependiente|vendedor|ventas|asesor|promotor|supermercado|retail/ },
  { id: "megafono", nombre: "Megáfono", re: /market|mercadeo|publicidad|redes|comunicaci|community|social media|contenido|dise[ñn]/ },
  { id: "laptop", nombre: "Laptop", re: /program|desarroll|sistemas|software|datos|data|tecnolog|inform[aá]tic|analista|digitador|asistente|auxiliar administrativ|secretari|remoto/ },
  { id: "calculadora", nombre: "Calculadora", re: /contab|contador|finanz|cobro|n[oó]mina|auditor|tesorer|impuesto|cr[eé]dito|banc|factura/ },
  { id: "estetoscopio", nombre: "Estetoscopio", re: /m[eé]dic|enfermer|salud|cl[ií]nic|hospital|farmac|bioanal|odont|laboratorio/ },
  { id: "corazon", nombre: "Corazón", re: /cuidad|psic[oó]log|gesti[oó]n humana|recursos humanos|talento|trabajo social|niñer|terapeut|bienestar/ },
  { id: "birrete", nombre: "Birrete", re: /maestr|docente|profesor|educa|pasant|estudiant|trainee|tutor|colegio|capacitaci/ },
  { id: "escudo", nombre: "Escudo", re: /seguridad|vigilan|guardi|prevenci[oó]n|cumplimiento|riesgo/ },
  { id: "rociador", nombre: "Limpieza", re: /limpieza|conserj|housekeep|ama de llaves|mayordom|lavander|higien/ },
  { id: "silla", nombre: "Silla", re: /^$/ },
] as const;
export type ObjetoId = (typeof OBJETOS)[number]["id"];

/** El objeto que mejor cuenta el puesto. Los oficios concretos ganan a los cargos («Gerente de tienda» → tienda). */
export function objetoPara(puesto: string): ObjetoId {
  const t = puesto.toLowerCase();
  return OBJETOS.slice(1).find((o) => o.re.test(t))?.id ?? "maletin";
}

export const urlObjeto = (id: ObjetoId) => `/img/objetos/${id}.webp`;

const imagenes = new Map<string, Promise<HTMLImageElement>>();
function cargar(src: string): Promise<HTMLImageElement> {
  const ya = imagenes.get(src);
  if (ya) return ya;
  const p = new Promise<HTMLImageElement>((ok, mal) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => { imagenes.delete(src); mal(new Error("imagen")); };
    i.src = src;
  });
  imagenes.set(src, p);
  return p;
}
const lienzo = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })!] as const;
};
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];

/** Pinta la parte de marca del objeto, sin perder luces ni sombras. */
async function pintar(id: ObjetoId, color: string): Promise<HTMLCanvasElement> {
  const img = await cargar(urlObjeto(id));
  const l = img.naturalHeight;
  const [c, x] = lienzo(l, l);
  x.drawImage(img, l, 0, l, l, 0, 0, l, l);
  const m = x.getImageData(0, 0, l, l).data;
  x.clearRect(0, 0, l, l);
  x.drawImage(img, 0, 0, l, l, 0, 0, l, l);
  const im = x.getImageData(0, 0, l, l);
  const d = im.data;
  // Un color casi negro perdería el volumen: se levanta un poco.
  const col = rgb(color).map((v) => Math.max(v, 26) * 1.2);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const k = m[i] / 255;
    if (k < 0.02) continue;
    for (let j = 0; j < 3; j++) {
      const v = d[i + j] / 255;
      const brillo = Math.max(0, Math.min(1, (v - 0.8) / 0.2)) * 0.7;
      let t = Math.min(255, v * col[j]);
      t += (255 - t) * brillo;
      d[i + j] = d[i + j] * (1 - k) + t * k;
    }
  }
  x.putImageData(im, 0, 0);
  return c;
}

const hechos = new Map<string, Promise<string>>();
const recordar = (clave: string, f: () => Promise<string>) => {
  const ya = hechos.get(clave);
  if (ya) return ya;
  if (hechos.size > 90) hechos.delete(hechos.keys().next().value!);
  const p = f();
  p.catch(() => hechos.delete(clave));
  hechos.set(clave, p);
  return p;
};
const salida = (c: HTMLCanvasElement) => c.toDataURL("image/png");

export const objetoPintado = (id: ObjetoId, color: string) => recordar(`o:${id}:${color}`, async () => salida(await pintar(id, color)));

/**
 * Serigrafía: convierte el objeto o la foto en puntos de tinta de un solo color (fondo transparente).
 * Con foto, `cubrir` llena todo el cuadro.
 */
export const enPuntos = (origen: { objeto: ObjetoId } | { foto: string }, tinta: string, ancho: number, alto: number) => {
  const clave = "objeto" in origen ? origen.objeto : `${origen.foto.length}:${origen.foto.slice(-40)}`;
  return recordar(`p:${clave}:${tinta}:${ancho}x${alto}`, async () => {
    const [f, fx] = lienzo(ancho, alto);
    fx.fillStyle = "#fff";
    fx.fillRect(0, 0, ancho, alto);
    const img: CanvasImageSource & { width: number; height: number } = "objeto" in origen ? await pintar(origen.objeto, "#8a8a8a") : await cargar(origen.foto);
    const k = "objeto" in origen ? Math.min(ancho / img.width, alto / img.height) : Math.max(ancho / img.width, alto / img.height);
    fx.drawImage(img, (ancho - img.width * k) / 2, (alto - img.height * k) / 2, img.width * k, img.height * k);
    const px = fx.getImageData(0, 0, ancho, alto).data;
    const [c, x] = lienzo(ancho, alto);
    x.fillStyle = tinta;
    const paso = 11;
    const r = Math.SQRT1_2;
    const n = Math.ceil((ancho + alto) / paso);
    x.beginPath();
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      const cx = (i - j) * paso * r + ancho / 2;
      const cy = (i + j) * paso * r + alto / 2;
      if (cx < 0 || cy < 0 || cx >= ancho || cy >= alto) continue;
      const p = ((cy | 0) * ancho + (cx | 0)) * 4;
      const lum = (px[p] * 0.3 + px[p + 1] * 0.59 + px[p + 2] * 0.11) / 255;
      const oscuro = Math.max(0, Math.min(1, (0.97 - lum) * 1.18));
      if (oscuro < 0.03) continue;
      const radio = paso * 0.74 * Math.sqrt(oscuro);
      x.moveTo(cx + radio, cy);
      x.arc(cx, cy, radio, 0, 7);
    }
    x.fill();
    return salida(c);
  });
};
