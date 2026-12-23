"""Offline preflight for a static game folder. No network or platform access."""
import argparse
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile, ZIP_DEFLATED

ALLOWED = set(".html .css .js .mjs .json .png .webp .jpg .jpeg .gif .svg .ico .woff .woff2 .ttf .ogg .mp3 .wav .mp4 .wasm .glb".split())


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name in {"src", "href", "poster"} and value:
                self.refs.append(value)


def check(root):
    if not (root / "index.html").is_file():
        raise ValueError("Missing index.html")
    files = []
    for path in sorted(root.rglob("*")):
        rel = path.relative_to(root)
        if (path.is_symlink() or path.resolve() != path or
                any(s.startswith(".") or s == "node_modules" for s in rel.parts)):
            raise ValueError(f"Unexpected path: {rel}")
        if path.is_dir():
            continue
        if not path.is_file() or path.suffix.lower() not in ALLOWED:
            raise ValueError(f"Unexpected file: {rel}")
        files.append(path)
    names = {p.relative_to(root).as_posix() for p in files}
    for path in files:
        if path.suffix.lower() not in {".html", ".css", ".svg"}:
            continue
        text = path.read_text(encoding="utf-8-sig")
        page = Page()
        page.feed(text)
        refs = page.refs + re.findall(r"""url\(\s*["']?([^"')\s]+)""", text, re.I)
        for ref in refs:
            if ref.startswith(("#", "data:")):
                continue
            url = urlsplit(ref)
            local = unquote(url.path)
            target = (path.parent / local).resolve()
            if (url.scheme or url.netloc or local.startswith(("/", "\\")) or
                    not target.is_relative_to(root) or
                    target.relative_to(root).as_posix() not in names):
                raise ValueError(f"{path.name}: invalid offline reference {ref}")
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--zip", type=Path)
    args = parser.parse_args()
    root = args.folder.resolve()
    try:
        files = check(root)
        if args.zip:
            if args.zip.resolve().is_relative_to(root):
                raise ValueError("Place the ZIP outside the game folder")
            args.zip.parent.mkdir(parents=True, exist_ok=True)
            with ZipFile(args.zip, "x", ZIP_DEFLATED) as archive:
                for path in files:
                    archive.write(path, path.relative_to(root).as_posix())
        print(f"Local check OK: {len(files)} files, {sum(p.stat().st_size for p in files)} bytes")
    except (OSError, ValueError) as err:
        parser.error(str(err))


if __name__ == "__main__":
    main()
