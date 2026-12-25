#!/usr/bin/env python3
"""Build yandex-next.html, the draft of the Yandex page behind the secret link:
yandex.html plus the projects from js/yandex-projects-next.js, with galleries
listed in scripts/yandex-next.json (files in images/projects/yandex/).

A project's key (1, 2, 3...) names its files and texts and never changes. The
number on the page is in "numbers" when it differs: one project can take
several, like №123–132."""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
cfg = json.loads((ROOT / "scripts" / "yandex-next.json").read_text(encoding="utf-8"))
src = (ROOT / "yandex.html").read_text(encoding="utf-8")
LAST = max(int(n) for n in cfg["dates"])

def number(n):
    return cfg["numbers"].get(str(n), str(n))

# The count in the heading is the last number, ranges included.
TOTAL = int(number(LAST).split("–")[-1])

def video_attrs(n, item):
    # The still and the size keep the place until the video loads. No autoplay:
    # js/video-viewport-autoplay.js starts a video when it is on screen.
    name = f"{n}-{item.removesuffix('.mp4')}"
    v = cfg["videos"][name]
    w, h = v["size"]
    return (f'muted loop playsinline preload="none" width="{w}" height="{h}" '
            f'data-poster="images/projects/yandex/yandex-{name}-poster.avif"'
            + (' data-sound-toggle="off"' if v.get("silent") else ""))

def media(n, item):
    # "1-big", "2-half.mp4", "3-third"; a trailing " outline" frames a white picture.
    item, _, extra = item.partition(" ")
    path = f"images/projects/yandex/yandex-{n}-{item}"
    size = {"big": "fds-figure--xl", "half": "fds-figure--l", "third": ""}[item.rsplit("-", 1)[1].split(".")[0]]
    cls = " ".join(c for c in ("fds-figure", size, "fds-figure--outline" if extra == "outline" else "") if c)
    if item.endswith(".mp4"):
        return (f'            <figure class="{cls}">\n              <a href="/{path}" data-pswp-type="video">\n'
                f'                <video {video_attrs(n, item)}>\n'
                f'                  <source src="{path}" type="video/mp4">\n                </video>\n              </a>\n            </figure>')
    path += ".avif"
    return (f'            <figure class="{cls}">\n              <a href="/{path}">\n'
            f'                <img loading="lazy" src="{path}">\n              </a>\n            </figure>')

def gallery(n):
    items = cfg["galleries"].get(str(n))
    if not items:
        return ""
    return "\n                  <fds-gallery>\n" + "\n".join(media(n, i) for i in items) + "\n          </fds-gallery>\n"

# New projects go above the newest one on the public page.
blocks = "".join(
    f'        <p class="fds-meta__date">{cfg["dates"][str(n)]}</p>\n'
    f'        <p><code data-fds-number="{n}">№{number(n)}</code></p>\n{gallery(n)}\n'
    for n in range(LAST, 117, -1))
anchor = '        <p class="fds-meta__date">23.04.2026</p>\n        <p><code data-fds-number>№117</code></p>\n'
assert src.count(anchor) == 1
html = src.replace(anchor, blocks + anchor)

# Galleries for projects already on the page that had none.
for n in cfg["galleries"]:
    if int(n) > 117:
        continue
    tag = f'<p><code data-fds-number>№{n}</code></p>\n'
    assert html.count(tag) == 1, n
    html = html.replace(tag, tag + gallery(n))

# The count in the heading.
html = re.sub(r"\b117 (проектов|projects)", lambda m: f"{TOTAL} {m.group(1)}", html)

# Draft data before the page script.
s = '<script src="js/project-meta-tags.js"></script>'
assert html.count(s) == 1
html = html.replace(s, '<script src="js/yandex-projects-next.js"></script>\n    ' + s)

(ROOT / "yandex-next.html").write_text(html, encoding="utf-8")
print(f"yandex-next.html: {LAST} entries, numbers up to {TOTAL}, {len(cfg['galleries'])} galleries")
