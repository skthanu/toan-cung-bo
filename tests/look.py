"""Chụp từng màn ở năm cỡ máy và đo: nút tràn khỏi màn hình, nút quá bé, hình không hiện, nút che nhau.
Chạy: python tests/look.py <thư mục lưu ảnh> [webkit] [cỡ máy …]    rồi mở ảnh ra xem tận mắt."""
import asyncio, sys
from pathlib import Path
from playwright.async_api import async_playwright
from kit import SIZES, TOLD, serve

ARGS = sys.argv[1:]; OUT = Path(ARGS[0]); OUT.mkdir(parents=True, exist_ok=True)
PICK = [a for a in ARGS[1:] if a in SIZES] or list(SIZES)
Q = lambda act, q: f"(() => {{ const A = Acts['{act}'], m = A.make; A.make = () => ({q}); App.play('{act}'); A.make = m; }})()"
SCREENS = {
    "chao": "App.welcome()", "bando": "App.map()", "trochoi": "App.games()", "trai": "App.farm()", "ketqua": "App.result({ stars: 3, again() {}, next() {} })", "trung": "App.hatch()", "cong": "Parents.gate(App)", "bome": "Parents.open(App)", "nghi": "App.sleep()",
    "dem": Q("count", "{ n: 10, id: 'duck', max: 10, key: 1 }"), "choan": Q("feed", "{ n: 7, id: 'banana', key: 1 }"), "viet": Q("trace", "{ n: 5, key: 1 }"), "viet10": Q("trace", "{ n: 10, key: 1 }"), "bongbong": Q("pop", "{ n: 7, lo: 0, max: 9, dots: true, key: 1 }"),
    "sosanh": Q("compare", "{ a: 8, b: 5, key: 1 }"), "sosanhso": Q("compare", "{ a: 10, b: 7, nums: true, key: 1 }"), "casau": Q("sign", "{ a: 9, b: 4, same: true, key: 1 }"), "cau": Q("bridge", "{ s: 14, hole: 2, max: 20, key: 1 }"), "hinh": Q("shapes", "{ k: 'rect', of: ['circle','square','triangle','rect','oval','star','heart','diamond'], key: 1 }"),
    "ghep": Q("build", "{ art: 'fish', n: 3, key: 1 }"), "tau": Q("pattern", "{ u: 'ABC', ids: ['apple','duck','star'], key: 1 }"), "to": Q("size", "{ m: 'up', n: 5, id: 'f-elephant', key: 1 }"), "dai": Q("size", "{ m: 'long', n: 4, id: 'cat', key: 1 }"), "them": Q("add", "{ a: 6, b: 4, id: 'chick', key: 1 }"), "congso": Q("add", "{ a: 6, b: 4, bare: true, id: 'chick', key: 1 }"),
    "bot": Q("sub", "{ a: 9, b: 4, id: 'balloon', key: 1 }"), "khay": Q("ten", "{ to: 10, k: 6, key: 1 }"), "haikhay": Q("teens", "{ n: 17, key: 1 }"), "hop": Q("box", "{ n: 6, max: 6, key: 1 }"), "nhay": Q("jump", "{ s: 7, k: 3, back: true, key: 1 }"), "may": "void Sky.play(App)",
}
MEASURE = """() => { const out = [], W = innerWidth, H = innerHeight, list = [...document.querySelectorAll('button, .eq, .plank, .wagon, .wish, .walker, .top h1, .sky-board')].filter(e => { const r = e.getBoundingClientRect(); return r.width && !e.closest('.scroll, .cards, .sheet, [hidden]'); });
 for (const e of list) { const r = e.getBoundingClientRect(), n = e.className + '/' + (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 14);
  if (r.left < -3 || r.right > W + 3 || r.top < -3 || r.bottom > H + 3) out.push('tràn: ' + n + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
  if (e.matches('button') && Math.min(r.width, r.height) < 38) out.push('bé quá: ' + n + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  if (e.matches('.round, .go, .done') && Math.abs(r.width - r.height) > 3) out.push('méo: ' + n); }
 for (const i of document.querySelectorAll('img')) { if (!i.offsetParent) continue; const r = i.getBoundingClientRect(); if (!i.naturalWidth || r.width < 12 || r.height < 12) out.push('hình mất: ' + i.src.split('/').pop() + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); else if (Math.abs(r.width / r.height - 1) > .06 && !i.closest('.pal, .stick, .wagon, .bubble, .thing, .beast, .star, .bigegg')) out.push('hình méo: ' + i.src.split('/').pop()); }
 const st = document.querySelector('.stage'), ft = document.querySelector('.foot'); if (st && ft) for (const e of st.querySelectorAll('button, .eq, .plate, .pen, .art svg')) { if (!e.getBoundingClientRect().width) continue; const a = e.getBoundingClientRect(), s = st.getBoundingClientRect(); if (a.bottom > s.bottom + 4 || a.top < s.top - 4 || a.right > s.right + 4) out.push('lấn ra ngoài khung: ' + (e.className.baseVal || e.className)); }
 const b = [...document.querySelectorAll('.stage button, .foot button')].filter(e => !e.closest('.bubbles')); for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const p = b[i].getBoundingClientRect(), q = b[j].getBoundingClientRect(), x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 6 && y > 6 && !b[i].contains(b[j])) out.push('che nhau: ' + b[i].className + ' + ' + b[j].className); }
 if (document.documentElement.scrollWidth > W + 1) out.push('cuộn ngang'); return [...new Set(out)]; }"""

async def main():
    url = serve(); kind = "webkit" if "webkit" in ARGS else "chrome"; total = 0
    async with async_playwright() as p:
        b = await (p.webkit.launch() if kind == "webkit" else p.chromium.launch(channel="chrome"))
        async def one(size):
            nonlocal total
            pg = await b.new_page(viewport=dict(width=SIZES[size][0], height=SIZES[size][1])); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.add_init_script("HTMLMediaElement.prototype.play = function () { setTimeout(() => this.onended && this.onended(), 350); return Promise.resolve(); }")
            await pg.goto(url); await pg.evaluate(TOLD, {"stars": 187, "friends": "dog rabbit pig hen turtle frog sheep hedgehog fox panda monkey penguin elephant koala tiger giraffe lion owl".split(), "stations": {str(i): 1 + i % 3 for i in range(9)}, "skill": {"count": {"lv": 2, "last": [1] * 9}, "feed": {"lv": 1, "last": [1, 0, 1, 1, 0, 1]}, "compare": {"lv": 0, "last": [0, 0, 1, 0, 1]}}})
            await pg.reload(); await pg.evaluate("document.querySelector('.go.big').click()")
            for name, js in SCREENS.items():
                await pg.evaluate(js); await pg.wait_for_timeout(1750 if name in ("ketqua", "them", "bot", "may") else 700)
                for m in await pg.evaluate(MEASURE): total += 1; print(size, name, m)
                await pg.screenshot(path=str(OUT / f"{size}-{name}.png"))
            for e in errs: total += 1; print(size, "lỗi", e)
        await asyncio.gather(*[one(s) for s in PICK])
    print(kind, "xong,", total, "chỗ cần xem")
asyncio.run(main())
