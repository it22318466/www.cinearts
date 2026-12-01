#!/usr/bin/env python3
"""Local server for the Origin Films Framer site mirror."""

from __future__ import annotations

import http.server
import mimetypes
import os
import socketserver
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
INDEX = ROOT / "originfilms.lk" / "index.html"
PORT = 5500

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

# Path -> Framer routeId for correct SPA hydration
ROUTE_IDS = {
    "/": "llD24uoPy",
    "/home": "VYAdG3_Xm",
    "/showcase": "XiVjiiCYR",
    "/contact": "KDtxaRgl5",
    "/services": "SubI5NfBy",
    "/about": "iEia3oFwu",
    "/career": "i8kYoyku8",
    "/privacy-policy": "l0j3rKbnl",
    "/404": "cQ6Vb7aXD",
    "/portfolio-dark-home": "JJEYPj2o3",
}

SPA_ROUTES = set(ROUTE_IDS.keys())

# CDN hosts we can fall back to when a mirrored file is missing
CDN_PREFIXES = (
    "framerusercontent.com/",
    "fonts.gstatic.com/",
    "fonts.googleapis.com/",
    "app.framerstatic.com/",
    "events.framer.com/",
)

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


def with_route_hydrate(html: str, path: str) -> str:
    """For non-landing routes, disable SSR hydrate so Framer renders from the URL."""
    if path in ("/", ""):
        return html
    # Force client render for /home and other routes (SSR HTML is landing-only).
    import re

    html = re.sub(
        r'\s*data-framer-hydrate-v2="[^"]*"',
        "",
        html,
        count=1,
    )
    return html


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = urllib.parse.unquote(parsed.path)

        if path in SPA_ROUTES or path == "/index.html":
            self._serve_index("/" if path == "/index.html" else path)
            return

        candidate = ROOT / path.lstrip("/")
        if candidate.is_dir():
            index_candidate = candidate / "index.html"
            if index_candidate.is_file():
                self.path = path.rstrip("/") + "/index.html"
                return super().do_GET()

        if candidate.is_file():
            return self._serve_file_with_range(candidate)

        # Proxy missing mirrored CDN assets from the live host
        rel = path.lstrip("/")
        if any(rel.startswith(prefix) for prefix in CDN_PREFIXES):
            if self._proxy_cdn(rel):
                return

        if not Path(path).suffix:
            self._serve_index(path if path in SPA_ROUTES else "/")
            return

        self.send_error(404, "File not found")

    def _serve_index(self, route_path: str = "/"):
        raw = INDEX.read_text(encoding="utf-8")
        html = rewrite_html(raw)
        html = with_route_hydrate(html, route_path)
        body = html.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def _serve_file_with_range(self, file_path: Path):
        length = file_path.stat().st_size
        content_type = mimetypes.guess_type(str(file_path))[0] or "application/octet-stream"
        range_header = self.headers.get("Range")

        if range_header and range_header.startswith("bytes="):
            try:
                unit, rng = range_header.split("=", 1)
                start_s, end_s = rng.split("-", 1)
                start = int(start_s) if start_s else 0
                end = int(end_s) if end_s else length - 1
                end = min(end, length - 1)
                if start > end or start >= length:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{length}")
                    self.send_header("Access-Control-Allow-Origin", "*")
                    self.end_headers()
                    return
                size = end - start + 1
                self.send_response(206)
                self.send_header("Content-Type", content_type)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Range", f"bytes {start}-{end}/{length}")
                self.send_header("Content-Length", str(size))
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                with file_path.open("rb") as f:
                    f.seek(start)
                    remaining = size
                    while remaining > 0:
                        chunk = f.read(min(65536, remaining))
                        if not chunk:
                            break
                        self.wfile.write(chunk)
                        remaining -= len(chunk)
                return
            except Exception:
                pass

        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(length))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        with file_path.open("rb") as f:
            while True:
                chunk = f.read(65536)
                if not chunk:
                    break
                self.wfile.write(chunk)

    def _proxy_cdn(self, rel: str) -> bool:
        url = "https://" + rel
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "originfilms-local-mirror"})
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = resp.read()
                content_type = resp.headers.get("Content-Type") or (
                    mimetypes.guess_type(rel)[0] or "application/octet-stream"
                )
                self.send_response(200)
                self.send_header("Content-Type", content_type)
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Cache-Control", "public, max-age=3600")
                self.end_headers()
                self.wfile.write(data)
                # Cache locally for next time
                try:
                    dest = ROOT / rel
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_bytes(data)
                except Exception:
                    pass
                return True
        except Exception as exc:
            print(f"[proxy miss] {url} -> {exc}")
            return False

    def log_message(self, fmt, *args):
        print(f"[{self.log_date_time_string()}] {args[0]}")


class ReusableTCPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    os.chdir(ROOT)
    with ReusableTCPServer(("127.0.0.1", PORT), Handler) as httpd:
        print("Origin Films local server")
        print(f"Open: http://127.0.0.1:{PORT}/")
        print(f"Serving: {ROOT}")
        print("Press Ctrl+C to stop")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")


if __name__ == "__main__":
    main()
