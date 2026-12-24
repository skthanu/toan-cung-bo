"""Kiểm đáp án độc lập: đọc phép tính đang hiện trên màn hình, tự tính bằng Python rồi so với đáp án của app và với câu app đọc lên.
Chạy: python tests/dapan.py"""
import asyncio, re
from playwright.async_api import async_playwright
from kit import FAST, TOLD, serve
W = dict(zip("không một hai ba bốn năm sáu bảy tám chín mười".split(), range(11)))
def number(t):  # "mười lăm" -> 15
    p = t.lower().split()
    if p == ["hai", "mươi"]: return 20
    return 10 + {"lăm": 5}.get(p[1], W.get(p[1])) if len(p) == 2 else W[p[0]]
def spoken(s):  # "Mười hai cộng ba bằng mấy?" -> 15, "Bốn cộng mấy bằng bảy?" -> 3
    m = re.fullmatch(r"(.+?) (cộng|trừ) (.+?)(?: (cộng|trừ) (.+?))? bằng (.+?)\?", s)
    if not m: return None
    a, o, b, o2, c, r = m.groups(); f = lambda x, o, y: x + y if o == "cộng" else x - y
    if "mấy" in (a.lower(), b): return number(r) - number(b if a.lower() == "mấy" else a)
    v = f(number(a), o, number(b)); return f(v, o2, number(c)) if o2 else v
def solve(t, n):  # "7 – ? = 3" với ? = n có đúng không
    l, r = t.replace("–", "-").replace("?", f"({n})").split("="); return eval(l) == eval(r)
bad, seen = [], {}
async def main():
    url = serve()
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome")
        async def one(act):
            pg = await b.new_page(viewport=dict(width=390, height=844)); await pg.add_init_script(FAST); await pg.goto(url); await pg.evaluate(TOLD, {}); await pg.reload(); await pg.evaluate("document.querySelector('.go.big').click()")
            for lv in range(await pg.evaluate(f"Acts.{act}.lv.length")):
                for _ in range(25):
                    await pg.evaluate(f"App.state.skill.{act} = {{ lv: {lv}, last: [] }}; App.play('{act}')")
                    await pg.wait_for_function("App.cur.answer !== undefined && App.cur.stage.childElementCount")
                    d = await pg.evaluate("""() => { const c = App.cur, S = c.stage, q = c.q, t = e => [...e.querySelectorAll('.num, i')].map(x => x.textContent).join(' ');
                      return { ans: c.answer, ask: (c.prompt || []).map(i => LINES[i]).filter(Boolean), line: S.querySelector('.line') && t(S.querySelector('.line.now') || S.querySelector('.line')), lines: [...S.querySelectorAll('.line')].map(t), roof: S.querySelector('.roof') && +S.querySelector('.roof').textContent, sums: [...S.querySelectorAll('.sum, .tag')].map(t), list: [...S.querySelectorAll('.ringed')].map(e => +e.dataset.v), foot: [...c.foot.querySelectorAll('.card6')].map(e => +e.dataset.v), col: S.querySelector('.column') && [...S.querySelectorAll('.column > *')].map(e => e.textContent), q }; }""")
                    seen[act] = seen.get(act, 0) + 1; a, why = d["ans"], None
                    said = [v for v in map(spoken, d["ask"]) if v is not None]
                    if said and act != "expr" and said[-1] != a: why = f"đọc ra {said[-1]}"
                    if act in ("calc", "fill", "trio") and not solve(d["line"] if "?" in d["line"].split("=")[1] or act == "fill" else d["line"], a): why = "đề trên màn hình khác đáp án"
                    if act == "house" and eval(d["line"].replace("?", str(a))) != d["roof"]: why = "khác số trên mái"
                    if act == "expr":
                        l, r = [eval(s.replace("–", "-")) for s in d["sums"]]
                        if a != (">" if l > r else "<" if l < r else "=") or min(l, r) < 0: why = "sai dấu"
                    if act == "match":
                        v = [eval(s.replace("–", "-")) for s in d["sums"]]
                        if a != v[0] or len(set(v)) < 4: why = "sai kết quả nối"
                    if act == "minmax" and a != (max if "lớn nhất" in " ".join(d["ask"]) else min)(d["list"]): why = "sai số lớn nhất, nhỏ nhất"
                    if act == "order" and a != sorted(d["foot"], reverse="lớn đến bé" in " ".join(d["ask"])): why = "sai thứ tự"
                    if act == "column":
                        x, o, y = d["q"]["s"]; k = d["col"]; r = x + y if o == "+" else x - y
                        if int(k[1] + k[2]) != x or int((k[4] or "0") + k[5]) != y or a != r % 10 or x % 10 + (y % 10) * (1 if o == "+" else -1) not in range(10): why = "tính dọc sai hoặc có nhớ"
                    if act in ("story",):
                        n = [int(z) for z in re.findall(r"\d+", await pg.inner_text(".telling"))]
                        if n != [d["q"]["a"], d["q"]["b"]] or ("Hỏi còn" in d["ask"][0]) and not d["q"]["sub"]: why = "đề bài khác số"
                    if why: bad.append(f"{act} mức {lv + 1}: {why} | {d}"[:420])
        async def battle():  # Siêu Bô: mọi kiểu phép tính của 12 quái vật và các con số trên khiên
            pg = await b.new_page(); await pg.goto(url)
            for d in await pg.evaluate("""() => Hero.LV.flatMap((lv, k) => [...lv.w.map(x => [x, 3]), ...lv.b.map(x => [x, 4])].flatMap(([x, o]) => Array.from({ length: 40 }, () => { const q = Hero.question(x, o); return { k, n: q.n, list: q.list, text: q.board.map(e => e.classList.contains('half2') ? [...e.children].map(i => i.textContent).join(' ') : e.textContent), ask: q.say.map(i => LINES[i]) }; })))"""):
                seen["trận"] = seen.get("trận", 0) + 1; t, n, why = d["text"], d["n"], None; f = lambda s: eval(s.replace("–", "-"))
                if n in ("<", ">", "="): l, r = f(t[0]), f(t[2]); why = None if n == (">" if l > r else "<" if l < r else "=") and min(l, r) >= 0 else "sai dấu"
                elif not (solve(" ".join(t), n) if "=" in t else f(" ".join(t)) == n): why = "đề khác đáp án"
                elif [v for v in map(spoken, d["ask"]) if v is not None] != [n]: why = "đọc khác đáp án"
                if d["list"].count(n) != 1 or len(set(d["list"])) != len(d["list"]) or len(d["list"]) < 3 or n not in ("<", ">", "=") and not 0 <= n <= 20: why = "các số để chọn sai"
                if why: bad.append(f"quái vật {d['k'] + 1}: {why} | {d}"[:420])
            for d in await pg.evaluate("() => Hero.LV.flatMap((lv, k) => Array.from({ length: 60 }, () => ({ k, ...Hero.shieldSum(lv.s) })))"):
                seen["khiên"] = seen.get("khiên", 0) + 1; v = d["list"]; ways = [(x, y) for i, x in enumerate(v) for y in v[i + 1:] if x + y == d["n"]]
                if len(ways) != 1 or sum(d["pair"]) != d["n"] or len(set(v)) != len(v) or min(v) < 1 or len(v) < 3 or d["say"][0] != f"shield{d['n']}": bad.append(f"khiên {d}")
        for r in await asyncio.gather(battle(), *[one(a) for a in "calc fill trio house expr match minmax order column story".split()], return_exceptions=True):
            if isinstance(r, Exception): bad.append("dừng: " + str(r)[:300])
    print(seen, "Không có lỗi" if not bad else f"{len(bad)} lỗi"); print("\n".join(bad[:12]))
asyncio.run(main())
