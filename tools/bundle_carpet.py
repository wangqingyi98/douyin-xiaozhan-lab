"""Bundle the game into one offline HTML file. Run from the repository root."""
from pathlib import Path
from base64 import b64encode
import argparse

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
args = parser.parse_args()
base = Path("games/carpet-wash")
html = (base / "index.html").read_text(encoding="utf-8")
script = (base / "wash.js").read_text(encoding="utf-8")
assets = []
for path in sorted(base.glob("*.webp")):
    data = b64encode(path.read_bytes()).decode()
    assets.append(f"{path.stem}:'data:image/webp;base64,{data}'")
needle = "image.src=name+'.webp'"
if needle not in script or len(assets) != 4:
    raise ValueError("Unexpected texture loader or asset count")
script = "const bundled={" + ",".join(assets) + "};\n" + script.replace(needle,"image.src=bundled[name]")
with args.output.open("x",encoding="utf-8") as f:
    f.write(html.replace('<script src="wash.js"></script>',"<script>"+script+"</script>"))
