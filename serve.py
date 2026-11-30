#!/usr/bin/env python3
"""Local server for the Origin Films Framer site mirror."""

from __future__ import annotations

import http.server
import mimetypes
import os
import socketserver
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent
INDEX = ROOT / "originfilms.lk" / "index.html"
PORT = 5500

# Absolute CDN hosts mirrored as folders under ROOT
HOST_REWRITES = (
    "https://framerusercontent.com/",
    "http://framerusercontent.com/",
    "https://fonts.gstatic.com/",
    "http://fonts.gstatic.com/",
    "https://fonts.googleapis.com/",
    "http://fonts.googleapis.com/",
    "https://framer.com/",
    "http://framer.com/",
    "https://app.framerstatic.com/",
    "http://app.framerstatic.com/",
    "https://events.framer.com/",
    "http://events.framer.com/",
    "https://s2.googleusercontent.com/",
    "http://s2.googleusercontent.com/",
    "https://www.google.com/",
    "http://www.google.com/",
    "https://www.useblackbox.io/",
    "http://www.useblackbox.io/",
)

# Client-side Framer routes -> serve index.html
SPA_ROUTES = {
    "/",
    "/home",
    "/showcase",
    "/contact",
    "/services",
    "/about",
    "/career",
    "/privacy-policy",
    "/404",
    "/portfolio-dark-home",
}

mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("application/json", ".json")


def rewrite_html(content: str) -> str:
    for host in HOST_REWRITES:
        local = "/" + host.split("://", 1)[1]
        content = content.replace(host, local)
    return content


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = urllib.parse.unquote(parsed.path)

        if path in SPA_ROUTES or path == "/index.html":
            self._serve_index()
            return

        # Normalize trailing slash directory requests
        candidate = ROOT / path.lstrip("/")
        if candidate.is_dir():
            index_candidate = candidate / "index.html"
            if index_candidate.is_file():
                self.path = path.rstrip("/") + "/index.html"
                return super().do_GET()

        if candidate.is_file():
            return super().do_GET()

        # Unknown path: SPA fallback so Framer router can resolve it
        if not Path(path).suffix:
            self._serve_index()
            return

        self.send_error(404, "File not found")

    def _serve_index(self):
        raw = INDEX.read_text(encoding="utf-8")
        body = rewrite_html(raw).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        # Allow ES modules and media without CORS friction while studying
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

    def log_message(self, fmt, *args):
        print(f"[{self.log_date_time_string()}] {args[0]}")


class ReusableTCPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    os.chdir(ROOT)
    with ReusableTCPServer(("127.0.0.1", PORT), Handler) as httpd:
        print(f"Origin Films local server")
        print(f"Open: http://127.0.0.1:{PORT}/")
        print(f"Serving: {ROOT}")
        print("Press Ctrl+C to stop")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")


if __name__ == "__main__":
    main()
