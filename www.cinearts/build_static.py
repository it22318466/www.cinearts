#!/usr/bin/env python3
"""Build a static Firebase copy of the existing localhost mirror."""

from __future__ import annotations

import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_HTML = ROOT / "originfilms.lk" / "index.html"
PUBLIC = ROOT / "firebase-preview" / "public"

HOSTS = (
    "framerusercontent.com",
    "fonts.gstatic.com",
    "fonts.googleapis.com",
    "framer.com",
    "app.framerstatic.com",
    "events.framer.com",
    "s2.googleusercontent.com",
    "www.google.com",
    "www.useblackbox.io",
)

ROUTES = (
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
)

ASSET_DIRS = (
    "app.framerstatic.com",
    "cinearts_assets",
    "events.framer.com",
    "fonts.googleapis.com",
    "fonts.gstatic.com",
    "framer.com",
    "framerusercontent.com",
    "s2.googleusercontent.com",
    "www.google.com",
    "www.useblackbox.io",
)

APACHE_RULES = """Options -MultiViews
DirectoryIndex index.html
RewriteEngine On

# Serve existing media and mirrored asset files directly.
RewriteCond %{REQUEST_FILENAME} -f [OR]
RewriteCond %{REQUEST_FILENAME} -d
RewriteRule ^ - [L]

# Match the route-specific HTML generated above (for example /about -> about.html).
RewriteCond %{REQUEST_FILENAME}.html -f
RewriteRule ^(.+?)/?$ $1.html [L]

# Match the localhost server's fallback for unknown extensionless routes.
RewriteCond %{REQUEST_URI} !\\.[^/]+$
RewriteRule ^ index.html [L]

AddType application/javascript .mjs
AddType application/json .json
AddType font/woff2 .woff2
AddType video/mp4 .mp4
"""


def rewrite_html(content: str) -> str:
    for host in HOSTS:
        content = content.replace(f"https://{host}/", f"/{host}/")
        content = content.replace(f"http://{host}/", f"/{host}/")
    return content


def route_html(content: str, route: str) -> str:
    if route == "/":
        return content
    return re.sub(r'\s*data-framer-hydrate-v2="[^"]*"', "", content, count=1)


def main() -> None:
    if not SOURCE_HTML.is_file():
        raise SystemExit(f"Source page not found: {SOURCE_HTML}")

    PUBLIC.mkdir(parents=True, exist_ok=True)
    raw_html = rewrite_html(SOURCE_HTML.read_text(encoding="utf-8"))

    for name in ASSET_DIRS:
        source = ROOT / name
        destination = PUBLIC / name
        if source.is_dir():
            shutil.copytree(source, destination, dirs_exist_ok=True)

    for route in ROUTES:
        filename = "index.html" if route == "/" else f"{route.lstrip('/')}.html"
        (PUBLIC / filename).write_text(route_html(raw_html, route), encoding="utf-8")

    (PUBLIC / ".htaccess").write_text(APACHE_RULES, encoding="utf-8")

    print(f"Built Firebase site in {PUBLIC}")
    print(f"Generated {len(ROUTES)} route pages and copied mirrored asset folders.")


if __name__ == "__main__":
    main()
