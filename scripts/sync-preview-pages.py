#!/usr/bin/env python3
"""Copy draft pages into preview/<token>/ with noindex and base href for assets."""

from __future__ import annotations

import json
import shutil
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONFIG = ROOT / "preview" / "pages.json"
NEEDLE = '<meta charset="utf-8" />'
NOINDEX = '    <meta name="robots" content="noindex,nofollow">\n'
# Assets/partials resolve from the site root; page-to-page links resolve inside
# the token folder via SITE_PROJECT_LINK_PREFIX, so drafts never touch the root.
BASE_TAG = '    <base href="../../">\n'

# Support page copied into the token folder so portfolio "soon" links resolve there.
SUPPORT_PAGES = ["soon.html"]


def inject_head(text: str) -> str:
    if NEEDLE not in text:
        raise ValueError("Expected charset meta in HTML head")

    insert = ""
    if 'name="robots"' not in text:
        insert += NOINDEX
    if "<base href" not in text:
        insert += BASE_TAG
    if not insert:
        return text

    return text.replace(NEEDLE, NEEDLE + "\n" + insert, 1)


def inject_link_prefix(text: str, token: str) -> str:
    """Make JS-rendered project cards link into the token folder."""
    snippet = (
        f'<script>window.SITE_PROJECT_LINK_PREFIX="preview/{token}/";</script>\n'
        '    <script src="js/projects-render.js">'
    )
    target = '<script src="js/projects-render.js">'
    if target in text and "SITE_PROJECT_LINK_PREFIX" not in text:
        return text.replace(target, snippet, 1)
    return text


# The home page as it will be once the drafts go live. Cards are matched by
# page slug (the production build rewrites yandex.html to /yandex); a card's
# href may point into the token folder. Kept here, not in js/projects-data.js,
# so the public site does not carry the secret token.
HOME_PATCH = {
    "yandex": {
        "href": "{token}/yandex-next.html",
        "titleRu": "245 проектов для Яндекса",
        "titleEn": "245 projects for Yandex",
        "coverImages": "|".join(
            f"images/projects-cover/yandex-next-cover-{i}.avif" for i in range(1, 7)
        ),
    },
}


def inject_home_preview(text: str, token: str) -> str:
    patch = json.loads(json.dumps(HOME_PATCH).replace("{token}", f"preview/{token}"))
    script = (
        "<script>(function () {\n"
        f"      var P = {json.dumps(patch, ensure_ascii=False)};\n"
        "      (window.SiteProjectsData.index || []).forEach(function (p) {\n"
        "        var h = (p.href || '').replace(/^\\//, '').replace(/\\.html$/, '');\n"
        "        if (P[h]) Object.keys(P[h]).forEach(function (k) { p[k] = P[h][k]; });\n"
        "      });\n"
        "    })();</script>\n"
        '    <script src="js/projects-render.js">'
    )
    target = '<script src="js/projects-render.js">'
    if target not in text:
        raise ValueError("Expected projects-render.js on the home page")
    return text.replace(target, script, 1)


def build_hub_html(pages: list[dict], token: str) -> str:
    items = "\n".join(
        f'        <li><a href="preview/{token}/{pathlib.Path(p["file"]).name}">{p["titleRu"]}</a>'
        f' <span lang="en">/ {p["titleEn"]}</span></li>'
        for p in pages
    )
    return f"""<!DOCTYPE html>
<html lang="ru">

  <head>
    <meta charset="utf-8" />
{NOINDEX}{BASE_TAG}    <title>Превью — Flowerdog</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="stylesheet" href="css/fds.css" />
    <style>
      .preview-hub__list {{
        margin: 1.5em 0 0;
        padding: 0;
        list-style: none;
      }}
      .preview-hub__list li {{
        margin: 0.75em 0;
      }}
      .preview-hub__list a {{
        text-decoration: underline;
        text-underline-offset: 0.15em;
      }}
      .preview-hub__list span {{
        opacity: 0.5;
        font-size: 0.9em;
      }}
      .preview-hub__note {{
        opacity: 0.5;
        font-size: 0.85em;
        margin-top: 2em;
      }}
    </style>
  </head>

  <body class="ids">
    <main>
      <div class="fds-wrap S">
        <div class="fds-space XL"></div>
        <h1>Черновики</h1>
        <p>Страницы для просмотра до публикации на сайте.</p>
        <ul class="preview-hub__list">
        <li><a href="preview/{token}/home.html">Главная с 245 проектами для Яндекса</a> <span lang="en">/ Home with 245 Yandex projects</span></li>
{items}
        </ul>
        <p class="preview-hub__note">Не делитесь этой ссылкой публично — доступ только по секретному URL.</p>
        <div class="fds-space XL"></div>
      </div>
    </main>
  </body>

</html>
"""


def main() -> int:
    config = json.loads(CONFIG.read_text(encoding="utf-8"))
    token = config["token"]
    pages: list[dict] = config["pages"]

    if not token:
        print("preview/pages.json: token is required", file=sys.stderr)
        return 1

    out_dir = ROOT / "preview" / token
    if not pages:
        # No drafts: the secret link goes away entirely.
        if out_dir.is_dir():
            shutil.rmtree(out_dir)
            print(f"  removed {out_dir.relative_to(ROOT)}")
        print("No draft pages in preview/pages.json.")
        return 0
    out_dir.mkdir(parents=True, exist_ok=True)

    for page in pages:
        src = ROOT / page["file"]
        if not src.is_file():
            print(f"Missing source file: {src}", file=sys.stderr)
            return 1
        html = inject_head(src.read_text(encoding="utf-8"))
        if src.name == "portfolio.html":
            html = inject_link_prefix(html, token)
        dst = out_dir / src.name
        dst.write_text(html, encoding="utf-8")
        print(f"  {dst.relative_to(ROOT)}")

    for support in SUPPORT_PAGES:
        src = ROOT / support
        if not src.is_file():
            continue
        dst = out_dir / src.name
        dst.write_text(inject_head(src.read_text(encoding="utf-8")), encoding="utf-8")
        print(f"  {dst.relative_to(ROOT)}")

    home = ROOT / "index.html"
    if home.is_file():
        dst = out_dir / "home.html"
        dst.write_text(inject_home_preview(inject_head(home.read_text(encoding="utf-8")), token), encoding="utf-8")
        print(f"  {dst.relative_to(ROOT)}")

    hub = out_dir / "index.html"
    hub.write_text(build_hub_html(pages, token), encoding="utf-8")
    print(f"  {hub.relative_to(ROOT)}")
    print(f"\nPreview URL path: /preview/{token}/")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
