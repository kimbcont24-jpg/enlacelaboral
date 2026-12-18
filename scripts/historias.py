#!/usr/bin/env python3
"""Arma una historia de Instagram (1080x1920) con el flyer COMPLETO, sin recortes.

Uso: python3 scripts/historias.py <flyer.jpg|png> <salida.jpg>

- El flyer entero va centrado dentro de la zona segura (250 px libres arriba y abajo,
  ancho máximo 1000 px). Nunca se recorta ni se tapa.
- Fondo: el mismo flyer ampliado, desenfocado y oscurecido un 35 %.
- Abajo, una línea discreta: «Más vacantes en enlacelaboralrd.com · @enlacelaboralrd».
- Al final verifica que la salida mida exactamente 1080x1920; si no, falla.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

W, H = 1080, 1920
SEGURA = 250          # px libres arriba y abajo
ANCHO_MAX = 1000
PIE = "Más vacantes en enlacelaboralrd.com · @enlacelaboralrd"


def fuente(tam: int) -> ImageFont.ImageFont:
    raiz = Path(__file__).resolve().parent.parent
    candidatas = list(raiz.glob("node_modules/@fontsource/figtree/files/*600*normal*.ttf"))
    candidatas += list(raiz.glob("public/**/Figtree*.ttf"))
    candidatas += [Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")]
    for c in candidatas:
        try:
            return ImageFont.truetype(str(c), tam)
        except OSError:
            continue
    return ImageFont.load_default()


def armar(origen: str, salida: str) -> None:
    flyer = Image.open(origen).convert("RGB")

    # Fondo: flyer ampliado para cubrir todo, desenfocado y oscurecido 35 %.
    esc = max(W / flyer.width, H / flyer.height)
    fondo = flyer.resize((round(flyer.width * esc) + 2, round(flyer.height * esc) + 2), Image.LANCZOS)
    x0, y0 = (fondo.width - W) // 2, (fondo.height - H) // 2
    fondo = fondo.crop((x0, y0, x0 + W, y0 + H)).filter(ImageFilter.GaussianBlur(40))
    fondo = ImageEnhance.Brightness(fondo).enhance(0.65)

    # Flyer completo: cabe entero en la zona segura, sin recortar.
    caja_w, caja_h = ANCHO_MAX, H - 2 * SEGURA
    k = min(caja_w / flyer.width, caja_h / flyer.height)
    fw, fh = round(flyer.width * k), round(flyer.height * k)
    pieza = flyer.resize((fw, fh), Image.LANCZOS)
    px, py = (W - fw) // 2, SEGURA + (caja_h - fh) // 2

    # Sombra suave para que se despegue del fondo.
    sombra = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sombra).rounded_rectangle((px - 6, py + 4, px + fw + 6, py + fh + 14), 18, fill=(0, 0, 0, 140))
    sombra = sombra.filter(ImageFilter.GaussianBlur(18))
    lienzo = fondo.convert("RGBA")
    lienzo.alpha_composite(sombra)
    lienzo = lienzo.convert("RGB")
    lienzo.paste(pieza, (px, py))

    # Pie discreto dentro de la zona segura inferior.
    d = ImageDraw.Draw(lienzo)
    f = fuente(30)
    tw = d.textlength(PIE, font=f)
    d.text(((W - tw) / 2, H - SEGURA + 95), PIE, font=f, fill=(255, 255, 255))

    Path(salida).parent.mkdir(parents=True, exist_ok=True)
    lienzo.save(salida, "JPEG", quality=90)

    hecho = Image.open(salida)
    if hecho.size != (W, H):
        raise SystemExit(f"ERROR: {salida} mide {hecho.size}, debe ser 1080x1920")
    print(f"OK {salida} · flyer {fw}x{fh} en ({px},{py})")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Uso: python3 scripts/historias.py <flyer> <salida.jpg>")
    armar(sys.argv[1], sys.argv[2])
