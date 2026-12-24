"""Ghi danh sách file và số phiên bản mới vào sw.js, index.html để máy của bé tải bản mới. Chạy trước mỗi lần đưa lên mạng.
Chạy: python tools/pack.py"""
import hashlib, json, re, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
files = sorted(p.relative_to(ROOT).as_posix() for d in ("css", "js", "img", "fonts") for p in (ROOT / d).iterdir() if p.is_file())
page = re.sub(r"\?v=\w+", "?v=0", (ROOT / "index.html").read_text("utf-8"))
sw = re.sub(r'(?<=const CACHE = ")[^"]*', "", (ROOT / "sw.js").read_text("utf-8"))
sum_ = hashlib.md5(page.encode() + sw.encode())
for f in files + ["audio/pack.json", "manifest.webmanifest"]: sum_.update(f.encode() + (ROOT / f).read_bytes())
v = sum_.hexdigest()[:8]
(ROOT / "index.html").write_text(page.replace("?v=0", "?v=" + v), "utf-8", newline="\n")
sw = sw.replace('const CACHE = ""', f'const CACHE = "toanbo-{v}"')
sw = re.sub(r"const FILES = .*?;\n", lambda m: "const FILES = " + json.dumps(["./", "index.html", "manifest.webmanifest"] + files) + ";\n", sw, flags=re.S)
(ROOT / "sw.js").write_text(sw, "utf-8", newline="\n")
print("Bản", v, "gồm", len(files), "file và gói tiếng")
