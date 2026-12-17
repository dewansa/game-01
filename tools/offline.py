"""Optional desktop export. Needs Python 3 and esbuild on PATH."""
import base64
import html
from pathlib import Path
import re
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1] if len(sys.argv) > 1 else "PGR-Container-Paper.html")


def inline(match):
    path = root / match.group(1)
    mime = "image/png" if path.suffix == ".png" else "font/woff2"
    data = base64.b64encode(path.read_bytes()).decode()
    return f"url(data:{mime};base64,{data})"


css = re.sub(r"url\(([^#][^)]*)\)", inline, (root / "style.css").read_text())
js = subprocess.check_output(
    ["esbuild", "src/app.js", "--bundle", "--format=iife", "--target=safari16"],
    cwd=root, text=True
)
licenses = [root / "LICENSE", *sorted((root / "fonts").glob("*-LICENSE"))]
credits = "\n".join(f"{p.name}\n{p.read_text()}" for p in licenses)
page = (root / "index.html").read_text()
page = page.replace('<link rel="stylesheet" href="style.css" />', f"<style>{css}</style>")
page = page.replace('<script type="module" src="src/app.js"></script>', f"<script>{js}</script>")
page = page.replace("</body>", f"<pre hidden>{html.escape(credits)}</pre></body>")
out.write_text(page)
print(out.resolve())
