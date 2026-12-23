from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

script = Path("skills/douyin-xiaozhan/scripts/preflight.py").resolve()
with TemporaryDirectory() as tmp:
    root = Path(tmp) / "game"
    root.mkdir()
    entry = root / "index.html"
    archive = root.parent / "game.zip"
    cmd = [sys.executable, str(script), str(root), "--zip", str(archive)]
    for ref in ("missing.js", "https://example.org/file.js", "../private.js"):
        entry.write_text(f'<script src="{ref}"></script>')
        result = subprocess.run(cmd, capture_output=True)
        assert result.returncode and b"invalid offline reference" in result.stderr
        assert not archive.exists()
    entry.write_text('<script src="game.js"></script>')
    (root / "game.js").write_text("void 0")
    subprocess.run(cmd, check=True)
    with ZipFile(archive) as z:
        assert set(z.namelist()) == {"index.html", "game.js"}
        assert z.testzip() is None
    assert subprocess.run(cmd, capture_output=True).returncode
print("Preflight OK")
