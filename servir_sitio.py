# -*- coding: utf-8 -*-
"""Servidor estático local para probar el sitio de Ramce's (solo 127.0.0.1)."""
import functools, http.server, os
RAIZ = os.path.join(os.path.expanduser("~"), "OneDrive", "Documentos", "GitHub", "joyería ramces")
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".glb": "model/gltf-binary", ".webp": "image/webp", ".mjs": "text/javascript", ".js": "text/javascript"}
print("sirviendo", RAIZ, os.path.isdir(RAIZ), flush=True)
http.server.ThreadingHTTPServer(("127.0.0.1", 8765), functools.partial(H, directory=RAIZ)).serve_forever()
