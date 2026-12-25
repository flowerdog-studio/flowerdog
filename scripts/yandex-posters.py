#!/usr/bin/env python3
"""Stills for the Yandex videos, shown until a video plays.

"videos" in scripts/yandex-next.json says which second of each video to take.
Writes yandex-<name>-poster.avif next to the video and puts the size and the
"silent" mark (no sound, so no sound button) back into the JSON. Run it after
adding or replacing a video, then scripts/build-yandex-next.py. Needs ffmpeg.

    python3 scripts/yandex-posters.py [name ...]     default: those without a still
"""
import json, pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONFIG = ROOT / "scripts" / "yandex-next.json"
MEDIA = ROOT / "images" / "projects" / "yandex"


def run(*cmd):
    return subprocess.run([str(c) for c in cmd], check=True, capture_output=True, text=True)


def make(name, info):
    video, still = MEDIA / f"yandex-{name}.mp4", MEDIA / f"yandex-{name}-poster.avif"
    w, h = map(int, run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                        "stream=width,height", "-of", "csv=p=0:s=x", video).stdout.strip().split("x"))
    sound = run("ffmpeg", "-nostdin", "-hide_banner", "-i", video, "-vn", "-af", "volumedetect",
                "-f", "null", "-").stderr if has_audio(video) else ""
    level = re.search(r"max_volume: (-?[\d.]+) dB", sound)
    out = {"poster": info["poster"], "size": [w, h]}
    if not level or float(level.group(1)) < -80:
        out["silent"] = True
    width = 1440 if name.endswith("-big") else 800
    with tempfile.TemporaryDirectory() as tmp:
        png = pathlib.Path(tmp) / "still.png"
        run("ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", info["poster"], "-i", video,
            "-frames:v", "1", "-vf", f"scale='min({width},iw)':-2", png)
        run("ffmpeg", "-nostdin", "-v", "error", "-y", "-i", png, "-c:v", "libsvtav1", "-crf", "32",
            "-preset", "6", "-pix_fmt", "yuv420p", "-frames:v", "1", still)
    return out


def has_audio(video):
    return bool(run("ffprobe", "-v", "error", "-select_streams", "a", "-show_entries",
                    "stream=index", "-of", "csv=p=0", video).stdout.strip())


cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
names = sys.argv[1:] or [n for n in cfg["videos"] if not (MEDIA / f"yandex-{n}-poster.avif").exists()]
for name in names:
    cfg["videos"][name] = make(name, cfg["videos"][name])
    print(name, cfg["videos"][name])
text = CONFIG.read_text(encoding="utf-8")
body = ",\n".join(f"  {json.dumps(n)}: {json.dumps(v)}" for n, v in cfg["videos"].items())
text = re.sub(r'"videos": \{.*?\n \}', lambda m: f'"videos": {{\n{body}\n }}', text, flags=re.S)
assert json.loads(text) == cfg
CONFIG.write_text(text, encoding="utf-8")
