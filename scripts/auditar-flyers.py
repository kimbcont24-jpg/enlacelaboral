#!/usr/bin/env python3
"""Auditoría de contactos (21 dic 2026): compara el correo y el teléfono publicados con lo que dice el flyer.

Lee cada flyer nuevo de public/flyers con el mismo lector del sitio (public/ocr/v6, PP-OCRv6), relee seis veces
los contactos y avisa cuando no coinciden con carga/flyers/*.json. No cambia nada: solo informa.

  pip install --break-system-packages onnxruntime opencv-python-headless numpy
  python3 scripts/auditar-flyers.py --base <resultado de sql/auditoria-base.sql> --marcar   # lo que está publicado (uso normal)
  python3 scripts/auditar-flyers.py            # solo los que faltan por revisar (escribe recortes en /tmp/auditoria)
  python3 scripts/auditar-flyers.py --marcar   # lo mismo y los anota como revisados en carga/auditoria-flyers.json
"""
import glob, json, os, re, sys, unicodedata
from collections import Counter
import cv2, numpy as np, onnxruntime as ort

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V6, REG, SAL = f"{R}/public/ocr/v6", f"{R}/carga/auditoria-flyers.json", "/tmp/auditoria"
det, rec = ort.InferenceSession(f"{V6}/det.onnx"), ort.InferenceSession(f"{V6}/rec.onnx")
LETRAS = [""] + open(f"{V6}/letras.txt", encoding="utf-8").read().split("\n") + [" "]
OK = np.array([i == 0 or all(ord(c) < 0x250 or c in "–—‘’“”•…€™●" for c in s) for i, s in enumerate(LETRAS)])
CORREO = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
TEL = re.compile(r"\(?8[024]9\)?[\s.-]*\d{3}[\s.-]*\d{4}")


def cajas(img, lado=1280):
    h, w = img.shape[:2]; k = lado / max(h, w)
    H, W = max(32, round(h * k / 32) * 32), max(32, round(w * k / 32) * 32)
    x = cv2.resize(img, (W, H), interpolation=cv2.INTER_CUBIC if k > 1 else cv2.INTER_AREA).astype(np.float32) / 255
    x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None].astype(np.float32)
    p = det.run(None, {det.get_inputs()[0].name: x})[0][0, 0]
    n, lab, st, _ = cv2.connectedComponentsWithStats((p > 0.3).astype(np.uint8), connectivity=8)
    for i in range(1, n):
        X, Y, A, B, area = st[i]
        if area < 12 or min(A, B) < 3 or p[Y:Y + B, X:X + A][lab[Y:Y + B, X:X + A] == i].mean() < 0.5: continue
        d = area * 1.6 / (2 * (A + B))
        yield max(0, (X - d) * w / W), max(0, (Y - d) * h / H), min(w, (X + A + d) * w / W), min(h, (Y + B + d) * h / H)


def leer(r, estira=1.0):
    if r.size == 0: return "", 0.0
    a = max(16, min(3200, int(np.ceil(48 * estira * r.shape[1] / r.shape[0]))))
    z = cv2.resize(r, (a, 48), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 127.5 - 1
    q = np.where(OK, rec.run(None, {rec.get_inputs()[0].name: z.transpose(2, 0, 1)[None]})[0][0], 0)
    ix, pv = q.argmax(1), q.max(1)
    t = [(LETRAS[ix[i]], pv[i]) for i in range(len(ix)) if ix[i] and (i == 0 or ix[i] != ix[i - 1])]
    return "".join(c for c, _ in t).strip(), float(np.mean([p for _, p in t])) if t else 0.0


def limpio(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")
    s = re.sub(r"\s*@\s*", "@", s); s = re.sub(r"@(gmaii|gmai1|gmall|gmal|gmial|gmaill)\.com", "@gmail.com", s)
    return re.sub(r"(?<![\w.])rhh@", "rrhh@", re.sub(r"\.com\.(de|d0|d|dc)\b", ".com.do", s))


correos = lambda t: [m.rstrip(".") for m in CORREO.findall(limpio(t))]
tels = lambda t: [re.sub(r"\D", "", m) for m in TEL.findall(t)]
# l/i/1 y 0/o se ven iguales en muchas letras: no son diferencia
igual = lambda s: s.replace("1", "l").replace("i", "l").replace("0", "o").replace("rn", "m")


def contactos(img):
    H, W = img.shape[:2]; em, te = {}, {}
    for c in cajas(img):
        x0, y0, x1, y1 = c; h = y1 - y0
        corte = lambda dy=0, dx=0: img[int(max(0, y0 - dy * h)):int(min(H, y1 + dy * h)) + 1, int(max(0, x0 - dx * h)):int(min(W, x1 + dx * h)) + 1]
        t, p = leer(corte())
        if not re.search(r"@|\.(com|do|net|org|gob|edu)\b|8[024o]9.{0,3}\d{3}", t, re.I): continue
        votos_c, votos_t = Counter(), Counter()
        for s, q in [(t, p)] + [leer(corte(a, b), e) for a, b, e in ((.08, .25, 1), (-.06, .1, 1), (.04, .15, 1.2), (.04, .15, .88), (.14, .3, 1.1))]:
            for e in correos(s): votos_c[e] += q ** 4
            for d in tels(s): votos_t[d] += q ** 4
        if votos_c: em[votos_c.most_common(1)[0][0]] = c
        if votos_t: te[votos_t.most_common(1)[0][0]] = c
    return em, te


def main():
    reg = json.load(open(REG)) if os.path.exists(REG) else {"revisados": []}
    vistos, filas = set(reg["revisados"]), {}
    for f in sorted(glob.glob(f"{R}/carga/flyers/*.json")):
        try: d = json.load(open(f, encoding="utf-8"))
        except ValueError: print("JSON dañado:", f); continue
        for r in d if isinstance(d, list) else []:
            m = re.search(r"/flyers/([^/?]+)$", (r.get("imagen") or "") if isinstance(r, dict) else "")
            if m and m[1] not in vistos and os.path.exists(f"{R}/public/flyers/{m[1]}"): filas.setdefault(m[1], []).append((os.path.basename(f), r))
    if "--base" in sys.argv:  # lo publicado de verdad: resultado guardado de sql/auditoria-base.sql (manda sobre los JSON)
        crudo = open(sys.argv[sys.argv.index("--base") + 1], encoding="utf-8").read()
        try: crudo = json.loads(crudo)["result"]
        except (ValueError, KeyError, TypeError): pass
        filas, dec = {}, json.JSONDecoder()
        lista = dec.raw_decode(crudo[re.search(r'\[\s*\{\s*"json_agg"', crudo).start():])[0][0]["json_agg"] or []
        for r in lista:
            a = r["img"].split("/flyers/")[-1].split("?")[0]
            if a in vistos and "--todo" not in sys.argv: continue
            if not os.path.exists(f"{R}/public/flyers/{a}"): print("Falta el archivo:", a); continue
            ap = " ".join([r.get("ap") or "", r.get("tel") or ""] + [str(c) for c in r.get("correos") or []])
            filas.setdefault(a, []).append((r["id"][:8], {"aplicar": ap, "empresa": r.get("emp")}))
    os.makedirs(SAL, exist_ok=True); malas = 0
    for a, rs in filas.items():
        img = cv2.imread(f"{R}/public/flyers/{a}")
        if img is None: print("No abre:", a); continue
        em, te = contactos(img)
        ap = " ".join(r.get("aplicar") or "" for _, r in rs); pc, pt = correos(ap), tels(ap)
        dif = []
        if em and pc and not {igual(x) for x in em} & {igual(x) for x in pc}: dif.append(f"correo publicado {pc} · en el flyer {list(em)}")
        if em and not pc and not pt: dif.append(f"sin contacto publicado · en el flyer {list(em)}")
        if te and pt and not set(te) & set(pt): dif.append(f"teléfono publicado {pt} · en el flyer {list(te)}")
        if dif:
            malas += 1; cs = list(em.values()) + list(te.values())
            tiras = [cv2.resize(img[int(y0):int(y1) + 1, int(x0):int(x1) + 1], (1000, max(20, int(1000 * (y1 - y0) / max(1, x1 - x0))))) for x0, y0, x1, y1 in cs]
            cv2.imwrite(f"{SAL}/{a}.png", np.vstack(tiras))
            print(f"✋ {a} · {rs[0][1].get('empresa')} · {rs[0][0]}\n   " + "\n   ".join(dif) + f"\n   recorte: {SAL}/{a}.png")
    print(f"Revisados {len(filas)} flyers nuevos · {malas} con diferencias")
    if "--marcar" in sys.argv:
        reg["revisados"] = sorted(vistos | set(filas)); json.dump(reg, open(REG, "w"), ensure_ascii=False, indent=0)


main()
