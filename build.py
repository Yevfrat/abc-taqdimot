"""Build one offline HTML file from src/ and vendor/. Run: py -I -X utf8 build.py"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
OUT = ROOT / "ABC-prezentatsiya.html"


def read(rel):
    return (SRC / rel).resolve().read_text(encoding="utf-8")


def inline_script(match):
    code = read(match.group(1))
    if "</script" in code.lower():
        raise SystemExit(f"'</script' inside {match.group(1)} would break the page")
    return "<script>\n" + code + "\n</script>"


def build(html, out):
    html = html.replace('<link rel="stylesheet" href="style.css">', "<style>\n" + read("style.css") + "</style>")
    html = re.sub(r'<script src="(?!https:)([^"]+)"></script>', inline_script, html)
    out.parent.mkdir(exist_ok=True)
    out.write_text(html, encoding="utf-8", newline="\n")
    print(f"{out.relative_to(ROOT)}: {out.stat().st_size / 1024:.0f} KB")


source = read("index.html")
build(source, OUT)
build(source, ROOT / "index.html")  # the same file, served by GitHub Pages

# The hosted copy loads three.js from a CDN instead of carrying it inside.
ABOUT = (
    '<meta name="claude:search" content="Интерактивная презентация на русском о методе ABC '
    "(Activity-Based Costing, учет затрат по видам деятельности) и накладных расходах. "
    "Слайды с 3D-сценами, графиком, упражнениями и игрой для трех команд. "
    'Темный современный дизайн, листается стрелками.">'
)
web = source.replace("</title>", "</title>\n" + ABOUT).replace(
    'src="../vendor/three/three.min.js"', 'src="https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js"'
)
build(web, ROOT / "web" / "index.html")
