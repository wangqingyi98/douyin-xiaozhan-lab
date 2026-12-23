"""Build an offline cappuccino HTML with both original photo assets embedded."""
from base64 import b64encode
from pathlib import Path
import argparse

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
args = parser.parse_args()
base = Path(__file__).resolve().parents[1] / 'games' / 'cappuccino'
html = (base / 'index.html').read_text(encoding='utf8')
script = (base / 'coffee.js').read_text(encoding='utf8')
html = html.replace('<script src="coffee.js"></script>', '<script>' + script + '</script>')
for asset in ('milk.png', 'bar.png'):
    if asset not in html:
        raise ValueError(asset)
    html = html.replace(asset,'data:image/png;base64,' + b64encode((base / asset).read_bytes()).decode())
with args.output.open('x',encoding='utf8') as file:
    file.write(html)
