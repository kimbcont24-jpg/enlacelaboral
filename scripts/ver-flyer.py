#!/usr/bin/env python3
"""Saca el flyer de un borrador a un .jpg. Uso: ver-flyer.py <resultado guardado de la consulta> <salida.jpg>
Consulta: select 'IMG['||imagen||']FIN' x from public.borradores_flyers where borrador_id='<id>'  (con _save_result_to_file)"""
import base64, re, sys
m = re.search(r"IMG\[([A-Za-z0-9+/=\\n\s]+?)\]FIN", open(sys.argv[1], encoding="utf-8").read())
if not m: sys.exit("Ese borrador no tiene copia del flyer")
d = base64.b64decode(re.sub(r"\\+n|\s", "", m[1]))
open(sys.argv[2], "wb").write(d); print("listo", len(d), "bytes", "JPEG" if d[:2] == b"\xff\xd8" else "(no es JPEG)")
