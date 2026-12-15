# Vacantes destacadas para Instagram (Kim, 14 dic 2026): el flyer ORIGINAL de la empresa dentro del marco de Enlace.
# Uso: IDS="id1,id2,..." python3 scripts/destacadas.py
# Sale: carga/ig/dest-portada-<id1>.jpg, carga/ig/dest-<id>.jpg (1080x1350, feed) y carga/ig/story-<id>.jpg (1080x1920, historias).
import json, os, re, sys, textwrap, urllib.request, urllib.parse, io, datetime
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps

NAVY, AZUL, SOL, CIELO, BLANCO = (10, 47, 92), (29, 111, 242), (255, 200, 61), (142, 193, 255), (255, 255, 255)
os.makedirs("carga/ig", exist_ok=True)

def fuente(peso, tam):
    ttf = f"/tmp/figtree-{peso}.ttf"
    if not os.path.exists(ttf):
        from fontTools.ttLib import TTFont
        f = TTFont(f"public/og/figtree-{peso}.woff"); f.flavor = None; f.save(ttf)
    return ImageFont.truetype(ttf, tam)

env = {}
if os.path.exists(".env"):
    for l in open(".env", encoding="utf8"):
        if "=" in l:
            k, v = l.split("=", 1); env[k.strip()] = v.strip().strip('"')
ids = [x.strip() for x in os.environ.get("IDS", "").split(",") if re.fullmatch(r"[0-9a-fA-F-]{36}", x.strip())][:9]
if not ids:
    print("sin ids"); sys.exit(0)

url = f"{env['SUPABASE_URL']}/rest/v1/vacantes?select=id,titulo,provincia,etiquetas&id=in.({','.join(ids)})"
req = urllib.request.Request(url, headers={"apikey": env["SUPABASE_PUBLISHABLE_KEY"], "authorization": f"Bearer {env['SUPABASE_PUBLISHABLE_KEY']}"})
filas = {f["id"]: f for f in json.load(urllib.request.urlopen(req))}

def meta(f, k):
    for e in f.get("etiquetas") or []:
        if e.startswith(f"m:{k}:"): return e[len(k) + 3:]
    return ""

def flyer(f):
    u = meta(f, "imagen")
    if not u: return None
    m = re.search(r"/flyers/([^/?#]+)$", u)
    if m and os.path.exists(f"public/flyers/{m.group(1)}"):
        return Image.open(f"public/flyers/{m.group(1)}").convert("RGB")
    try:
        return Image.open(io.BytesIO(urllib.request.urlopen(u, timeout=20).read())).convert("RGB")
    except Exception as e:
        print("no pude bajar", u, e); return None

def correo(t):
    m = re.search(r"[\w.+-]+@[\w-]+(\.[\w-]+)+", t or "")
    return m.group(0) if m else ""

def redondeo(img, r):
    m = Image.new("L", img.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, *img.size), r, fill=255)
    out = Image.new("RGBA", img.size); out.paste(img, (0, 0), m); return out

def tarjeta(lienzo, img, caja, r=28):
    x0, y0, x1, y1 = caja
    im = ImageOps.contain(img, (x1 - x0 - 24, y1 - y0 - 24), Image.LANCZOS)
    w, h = im.size[0] + 24, im.size[1] + 24
    x, y = x0 + (x1 - x0 - w) // 2, y0 + (y1 - y0 - h) // 2
    sombra = Image.new("RGBA", lienzo.size, (0, 0, 0, 0))
    ImageDraw.Draw(sombra).rounded_rectangle((x + 6, y + 14, x + w + 6, y + h + 14), r, fill=(0, 0, 0, 110))
    lienzo.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(18)))
    marco = Image.new("RGB", (w, h), BLANCO); marco.paste(im, (12, 12))
    lienzo.alpha_composite(redondeo(marco, r), (x, y))
    return y + h

LOGO = Image.open("public/email/logo-blanco-440.png").convert("RGBA")

def base(alto):
    c = Image.new("RGBA", (1080, alto), NAVY + (255,))
    d = ImageDraw.Draw(c)
    d.ellipse((620, -260, 1380, 420), fill=(20, 64, 120, 255))       # brillo suave arriba a la derecha
    d.ellipse((-300, alto - 260, 420, alto + 380), fill=(14, 55, 104, 255))
    lg = ImageOps.contain(LOGO, (300, 90)); c.alpha_composite(lg, (64, 58))
    return c, d

def chip(d, xy, texto, fs=34, bg=SOL, tinta=NAVY):
    f = fuente(800, fs); w = d.textlength(texto, font=f)
    x, y = xy; d.rounded_rectangle((x, y, x + w + 56, y + fs + 30), 999, fill=bg)
    d.text((x + 28, y + 12), texto, font=f, fill=tinta); return x + w + 56

def centrado(d, y, texto, f, color):
    d.text(((1080 - d.textlength(texto, font=f)) / 2, y), texto, font=f, fill=color)

def pieza(f, img, alto):
    c, d = base(alto)
    x1 = 1080 - 64; f34 = fuente(800, 34); w = d.textlength("VACANTE DESTACADA", font=f34) + 56
    chip(d, (x1 - w, 70), "VACANTE DESTACADA", 34)
    titulo = f["titulo"]; emp = meta(f, "empresa"); prov = re.sub(r"^La Altagracia \((.+)\)$", r"\1", f.get("provincia") or "")
    pie = 380 if alto == 1350 else 520
    fondo_flyer = tarjeta(c, img, (60, 190, 1020, alto - pie))
    y = fondo_flyer + 34
    ft = fuente(800, 52 if len(titulo) < 34 else 44)
    for linea in textwrap.wrap(titulo, 30 if len(titulo) < 34 else 36)[:2]:
        centrado(d, y, linea, ft, BLANCO); y += ft.size + 8
    sub = " · ".join(x for x in (emp, prov) if x)
    if sub: centrado(d, y + 4, sub[:60], fuente(600, 32), CIELO); y += 52
    mail = correo(meta(f, "aplicar"))
    if mail:
        t = f"Aplica: {mail}"; fs = fuente(800, 34 if len(t) < 44 else 28); w = d.textlength(t, font=fs)
        d.rounded_rectangle(((1080 - w) / 2 - 30, y + 14, (1080 + w) / 2 + 30, y + 14 + fs.size + 28), 999, fill=SOL)
        centrado(d, y + 26, t, fs, NAVY); y += fs.size + 50
    if alto == 1920:
        centrado(d, alto - 230, "Más vacantes con salario en", fuente(600, 38), CIELO)
        centrado(d, alto - 180, "enlacelaboralrd.com", fuente(800, 56), BLANCO)
        centrado(d, alto - 100, "Ninguna empresa seria cobra por contratarte", fuente(600, 28), (200, 215, 235))
    else:
        centrado(d, alto - 64, "enlacelaboralrd.com  ·  Aplica gratis", fuente(600, 30), (200, 215, 235))
    return c.convert("RGB")

def portada(items):
    c, d = base(1350)
    chip(d, (64, 200), "FLYERS OFICIALES", 34)
    d.text((64, 290), "Vacantes", font=fuente(800, 132), fill=BLANCO)
    d.text((64, 430), "destacadas", font=fuente(800, 132), fill=SOL)
    hoy = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) - datetime.timedelta(hours=4)
    dias = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
    meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
    d.text((68, 590), f"{dias[hoy.weekday()].capitalize()} {hoy.day} de {meses[hoy.month - 1]} · empresas que contratan", font=fuente(600, 34), fill=CIELO)
    n = len(items); tw = 300 if n >= 3 else 380
    xs = [64 + i * (tw + 24) for i in range(min(3, n))]
    for i, (f, img) in enumerate(items[:3]):
        th = ImageOps.fit(img, (tw, int(tw * 1.25)), Image.LANCZOS, centering=(0.5, 0.3))
        m = Image.new("RGB", (tw + 16, int(tw * 1.25) + 16), BLANCO); m.paste(th, (8, 8))
        rot = redondeo(m, 22).rotate([4, -3, 5][i], expand=True, resample=Image.BICUBIC)
        c.alpha_composite(rot, (xs[i] - 6, 690 + [10, 40, 0][i]))
    d.rounded_rectangle((64, 1170, 1016, 1270), 999, fill=SOL)
    t = "Desliza y aplica directo a la empresa"; f40 = fuente(800, 40); w = d.textlength(t, font=f40) + 70
    x = (1080 - w) / 2; d.text((x, 1194), t, font=f40, fill=NAVY)
    ax = x + w - 44; d.line((ax, 1220, ax + 40, 1220), fill=NAVY, width=7); d.polygon([(ax + 46, 1220), (ax + 28, 1204), (ax + 28, 1236)], fill=NAVY)
    return c.convert("RGB")

listos = []
for i in ids:
    f = filas.get(i)
    if not f: print("no existe", i); continue
    img = flyer(f)
    if img is None: print("sin flyer", i); continue
    pieza(f, img, 1350).save(f"carga/ig/dest-{i}.jpg", "JPEG", quality=90)
    pieza(f, img, 1920).save(f"carga/ig/story-{i}.jpg", "JPEG", quality=90)
    listos.append((f, img)); print("ok", i, f["titulo"])
if listos:
    portada(listos).save(f"carga/ig/dest-portada-{listos[0][0]['id']}.jpg", "JPEG", quality=90)
    print("portada", listos[0][0]["id"])
