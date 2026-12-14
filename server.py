#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
ChessTramp · servidor local limpio (solo Python estándar)
- Sirve la carpeta del proyecto en http://127.0.0.1:8777
- Cabeceras necesarias para WebAssembly / Workers
- Abre el navegador automáticamente
"""
import os
import sys
import threading
import time
import webbrowser
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = os.path.dirname(os.path.abspath(__file__))
HOST = "127.0.0.1"
PORT = 8777
URL = f"http://{HOST}:{PORT}/index.html"


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "credentialless")
        self.send_header("Cross-Origin-Resource-Policy", "cross-origin")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


def open_later():
    time.sleep(0.7)
    try:
        webbrowser.open(URL)
    except Exception:
        pass


def main():
    global PORT, URL
    os.chdir(ROOT)
    try:
        server = ThreadingHTTPServer((HOST, PORT), Handler)
    except OSError:
        # Puerto ocupado: intenta 8778 sin abrir otra pestaña duplicada.
        PORT = 8778
        URL = f"http://{HOST}:{PORT}/index.html"
        server = ThreadingHTTPServer((HOST, PORT), Handler)

    print("=" * 58)
    print("  ChessTramp · Laboratorio Táctico & Variantes")
    print("=" * 58)
    print(f"  Servidor: {URL}")
    print("  Motor: Stockfish 19 Lite WASM (local)")
    print("  Cierra esta ventana para detener el servidor.")
    print("=" * 58)

    if "--no-browser" not in sys.argv:
        threading.Thread(target=open_later, daemon=True).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
