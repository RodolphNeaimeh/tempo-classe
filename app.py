"""Serve one local classroom. Run with python app.py [path/to/course.pdf]."""
import argparse
import json
import re
import threading
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pymupdf

from classroom import Classroom
from lesson import SAMPLE

ROOT = Path(__file__).resolve().parent
FILES = {"/manrope.woff2": ("manrope.woff2", "font/woff2"),
         "/": ("index.html", "text/html"), "/eleve": ("index.html", "text/html"),
         "/app.js": ("app.js", "text/javascript"), "/style.css": ("style.css", "text/css")}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, content, mime="application/json", status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(content)

    def do_GET(self):
        if self.path in FILES:
            name, mime = FILES[self.path]
            return self.reply((ROOT / "static" / name).read_bytes(), mime + "; charset=utf-8" if mime.startswith("text/") else mime)
        match = re.fullmatch(r"/slide/(\d{1,4})", self.path)
        if match and self.server.pdf and 1 <= int(match[1]) <= self.server.room.pages:
            try:
                with self.server.lock:
                    image = self.server.render(int(match[1]))
                return self.reply(image, "image/png")
            except Exception:
                return self.send_error(422)
        self.send_error(404)

    def do_POST(self):
        if self.path != "/api" or self.headers.get("Content-Type") != "application/json":
            return self.send_error(400)
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= 4096:
                raise ValueError
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict):
                raise ValueError
            student = data.get("id")
            if not isinstance(student, str) or not re.fullmatch("[a-f0-9]{32}", student):
                raise ValueError
            teacher = data.get("teacher") is True
            if teacher and self.client_address[0] != "127.0.0.1":
                return self.reply(json.dumps({"error": "Ouvrez la vue professeur sur localhost."}).encode(), status=403)
            room = self.server.room
            with self.server.lock:
                if "action" in data:
                    room.change(teacher, student, data)
                state = room.snapshot(teacher, student)
                if room.sample:
                    state["slide"] = SAMPLE[room.page - 1][:3]
                payload = json.dumps(state).encode()
        except (ValueError, RecursionError) as exc:
            message = str(exc) if type(exc) is ValueError and str(exc).startswith(("La ", "Action", "Vérifiez")) else "Requête invalide."
            return self.reply(json.dumps({"error": message}).encode(), status=400)
        self.reply(payload)


class Server(ThreadingHTTPServer):
    request_queue_size = 64

    def __init__(self, address, path=None):
        self.lock = threading.Lock()
        self.pdf = pymupdf.open(path) if path else None
        if self.pdf is not None and (not self.pdf.is_pdf or self.pdf.needs_pass or not 1 <= len(self.pdf) <= 9999):
            raise ValueError("Choisissez un PDF non protégé de 1 à 9999 pages.")
        self.room = Classroom(len(self.pdf) if self.pdf else len(SAMPLE), self.pdf is None)
        super().__init__(address, Handler)

    @lru_cache(maxsize=6)
    def render(self, number):
        page = self.pdf[number - 1]
        scale = 2300 / max(page.rect.width, page.rect.height)
        return page.get_pixmap(matrix=pymupdf.Matrix(scale, scale)).tobytes("png")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("pdf", nargs="?", type=Path)
    parser.add_argument("--lan", action="store_true")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    server = Server(("0.0.0.0" if args.lan else "127.0.0.1", args.port), args.pdf)
    print(f"Tempo | http://127.0.0.1:{server.server_port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()