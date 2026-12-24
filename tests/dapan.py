"""Kiểm đáp án độc lập: đọc phép tính đang hiện trên màn hình, tự tính bằng Python rồi so với đáp án của app và với câu app đọc lên.
Chạy: python tests/dapan.py [moi]"""
import asyncio, math, re, sys
from playwright.async_api import async_playwright
from kit import FAST, TOLD, serve
W = dict(zip("không một hai ba bốn năm sáu bảy tám chín mười".split(), range(11)))
def number(t):  # "mười lăm" -> 15
    p = t.lower().split()
    if p == ["một", "trăm"]: return 100
    if len(p) > 1 and p[1] == "mươi": return W[p[0]] * 10 + (0 if len(p) == 2 else {"mốt": 1, "tư": 4, "lăm": 5}.get(p[2], W.get(p[2])))
    return 10 + {"lăm": 5}.get(p[1], W.get(p[1])) if len(p) == 2 else W[p[0]]
def spoken(s):  # "Mười hai cộng ba bằng mấy?" -> 15, "Bốn cộng mấy bằng bảy?" -> 3
    m = re.fullmatch(r"(.+?) (cộng|trừ) (.+?)(?: (cộng|trừ) (.+?))? bằng (.+?)\?", s)
    if not m: return None
    a, o, b, o2, c, r = m.groups(); f = lambda x, o, y: x + y if o == "cộng" else x - y
    if "mấy" in (a.lower(), b): return number(r) - number(b if a.lower() == "mấy" else a)
    v = f(number(a), o, number(b)); return f(v, o2, number(c)) if o2 else v
def solve(t, n):  # "7 – ? = 3" với ? = n có đúng không
    l, r = t.replace("–", "-").replace("?", f"({n})").split("="); return eval(l) == eval(r)
def hear(ask):  # câu liền, hoặc câu ghép "Ba mươi." "cộng năm bằng mấy?"
    one = [v for v in map(spoken, ask) if v is not None]
    return one or [v for v in [spoken(" ".join(ask).replace(".", ""))] if v is not None]
from itertools import combinations
def shapes(paths, kind):  # đếm tam giác, hình vuông trong hình vẽ chỉ từ các nét, không dùng số có sẵn của app
    segs = {tuple(sorted((a, b))) for p in paths for a, b in zip(p, p[1:] + p[:1])}; pts = sorted({x for e in segs for x in e})
    cross = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    for (a, b), (c, d) in combinations(sorted(segs), 2):  # thêm giao điểm của hai nét
        k = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0])
        if abs(k) < 1e-9: continue
        t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / k; u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / k
        if -.001 <= t <= 1.001 and -.001 <= u <= 1.001: pts.append((round(a[0] + t * (b[0] - a[0]), 2), round(a[1] + t * (b[1] - a[1]), 2)))
    uniq = []; [uniq.append(q) for q in pts if not any(math.dist(q, x) < .6 for x in uniq)]; pts = uniq
    def drawn(a, b):  # cả đoạn a–b đều có nét
        for i in range(21):
            q = (a[0] + (b[0] - a[0]) * i / 20, a[1] + (b[1] - a[1]) * i / 20)
            if not any(abs(cross(c, d, q)) / math.dist(c, d) < .7 and math.dist(c, q) + math.dist(q, d) < math.dist(c, d) + .7 for c, d in segs): return False
        return True
    ok = {frozenset((a, b)) for a, b in combinations(pts, 2) if drawn(a, b)}; line = lambda *l: all(frozenset(x) in ok for x in l); big = lambda a, b, c: abs(cross(a, b, c)) > 20
    if kind == "triangle": return sum(big(a, b, c) and line((a, b), (b, c), (a, c)) for a, b, c in combinations(pts, 3))
    n = 0
    for four in combinations(pts, 4):
        for a, b, c, d in ((four[0], *x) for x in ((four[1], four[2], four[3]), (four[1], four[3], four[2]), (four[2], four[1], four[3]))):
            e = [math.dist(a, b), math.dist(b, c), math.dist(c, d), math.dist(d, a)]
            if min(e) > 5 and max(e) - min(e) < .5 and abs(math.dist(a, c) - math.dist(b, d)) < .5 and line((a, b), (b, c), (c, d), (d, a)): n += 1
    return n
NEW = "tens next truth clock days figure veg arrows shop fishing where weigh looks odd rank dots".split()
DAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"]
def extra(act, a, d):  # các dạng của bộ phiếu thứ hai: đọc màn hình rồi tự tính. Trả về lỗi hoặc None
    ask, x = " ".join(d["ask"]).lower(), d["more"]; f = lambda t: eval(t.replace("–", "-"))
    if act == "tens":
        n = 10 * x["bunch"] + x["loose"] if x["bunch"] or x["loose"] else x["big"] if x["big"] is not None else int(d["line"].split()[0])
        return None if a == (n // 10 * 10 if "=" in d["line"] else n // 10) and d["q"]["n"] == n else "sai chục"
    if act == "next": v = [None if t == "?" else int(t) for t in x["cars"]]; return None if a == (v[1] - 1 if v[1] is not None else v[0] + 1) and (v[1] is not None) == ("liền trước" in ask) else "sai liền trước, liền sau"
    if act == "truth": l, r = x["claim"].split("="); return None if a == ("Đúng" if f(l) == int(r) else "Sai") and f(l) >= 0 else "sai đúng/sai"
    if act == "clock":
        if x["hands"]: h, m = x["hands"]; v = round(((h - m / 12) % 360) / 30, 2) or 12; t = (v if v >= .9 else 12) + (.5 if abs(m - 180) < 1 else 0); return None if a == t else f"kim chỉ {t}"
        h, m = x["digital"].split(":"); w = number(re.search(r"chỉ (.+?) giờ", ask).group(1)); return None if a == int(h) + (.5 if m == "30" else 0) and w == int(h) and ("rưỡi" in ask) == (m == "30") else "sai giờ"
    if act == "days": t = DAYS.index(x["today"]); k = 1 if "ngày mai" in ask else -1 if "hôm qua" in ask else 2 if "ngày kia" in ask else -2 if "hôm kia" in ask else 99; w = "thứ hai,thứ ba,thứ tư,thứ năm,thứ sáu,thứ bảy,chủ nhật".split(",")[t]; return None if a == (t + k) % 7 and w in ask else "sai ngày"
    if act == "figure":
        kind = {"tam giác": "triangle", "hình vuông": "square", "chữ nhật": "rect", "hình tròn": "circle"}[next(k for k in ("tam giác", "hình vuông", "chữ nhật", "hình tròn") if k in ask)]
        paths = [[tuple(map(float, q.split(","))) for q in p.strip("Mz").split("L")] for p in x["paths"]]
        if d["q"].get("art"): side = lambda p: abs(math.dist(p[0], p[1]) - math.dist(p[1], p[2])) < .1; n = x["circles"] if kind == "circle" else sum(len(p) == 3 for p in paths) if kind == "triangle" else sum(len(p) == 4 and side(p) == (kind == "square") for p in paths)
        else: n = shapes(paths, kind)
        return None if a == n else f"đếm ra {n}"
    if act == "veg":
        val = {}
        for l, r, t in x["vrows"]:
            if l == r: val[l] = t / 2
            elif l.isdigit() or r.isdigit(): val[r if l.isdigit() else l] = t - int(l if l.isdigit() else r)
            else: val[r] = t - val[l]
        return None if [val[i] for i in d["q"]["id"]] == d["q"]["n"] and a == d["q"]["n"][0] else "sai rau củ"
    if act == "arrows":
        v = int(x["start"]); out = [v := f(f"{v}{o}") for o in x["arr"]]; return None if a == out[0] and out == [f(f"{o[0]}{o[1]}{o[2]}") for o in d["q"]["ops"]] and min(out) >= 0 else "sai mũi tên"
    if act == "shop":
        if x["cash"]: return None if a == x["price"] == number(re.search(r"giá (.+?) nghìn", ask).group(1)) and any(sum(c) == a for k in range(1, 6) for c in combinations(x["cash"], k)) else "không trả đủ được"
        n = [number(w) for w in re.findall(r"(?:có|hết) (.+?) nghìn", ask)]; return None if n[1] == x["price"] and a == n[0] - n[1] >= 0 else "sai tiền còn lại"
    if act == "fishing": n = number(re.search(r"(?:lớn|bé) hơn (.+?) nhé", ask).group(1)); less = "bé hơn" in ask; return None if sorted(x["fish"]) == sorted([v, (v < n) if less else (v > n)] for v, _ in x["fish"]) and sum(g for _, g in x["fish"]) >= 2 and all(v != n for v, _ in x["fish"]) else "sai cá"
    if act == "where": k = next(k for k, t in (("on", "trên bàn"), ("under", "gầm bàn"), ("in", "trong hộp"), ("out", "ngoài hộp"), ("front", "trước ngôi nhà"), ("behind", "sau ngôi nhà"), ("left", "trái cái cây"), ("right", "phải cái cây")) if t in ask); return None if [i for i, c in enumerate(x["place"]) if f"r-{k}" in c.split()] == [a] else "sai chỗ"
    if act == "weigh":
        if d["q"].get("three"): h = [(l, r) if s == "left" else (r, l) for l, r, s in x["saws"]]; heavy = {i for i, _ in h}; light = {j for _, j in h}; w = heavy - light if "nặng nhất" in ask else light - heavy; return None if {"f-" + a} == w else "sai cân"
        big = d["q"]["a"][1] > d["q"]["b"][1]; return None if a == (0 if big == ("nặng hơn" in ask) else 1) else "sai cân"
    if act == "looks": return None if a in x["tiles"] and len(set(x["tiles"])) == len(x["tiles"]) >= 3 else "sai hình"
    if act == "odd": g = x["cards"]; return None if len(g) == 4 and len(set(g)) == (2 if g[0] in "triangle square circle star diamond heart".split() and d["q"]["list"][0].get("kind") else 4) and d["q"]["list"][a].get("odd") else "sai khác loại"
    if act == "rank":
        n = next((i for i, w in enumerate("nhất hai ba tư năm sáu bảy".split(), 1) if f"thứ {w}?" in ask), None); t = re.search(r"tầng (.+?)\?", ask)
        return None if a == (x["mark"] if "khoanh tròn" in ask else number(t.group(1)) if t else n) and d["q"]["n"] == x["row"] else "sai thứ mấy"
    if act == "dots": v = x["dots"]; return None if a == v[0] == min(v) and v == sorted(v) and len({q - p for p, q in zip(v, v[1:])}) == 1 and x["near"] > 11.5 else f"chấm sai hoặc quá gần ({x['near']})"
MORE = """(S, c) => { const all = (s, f) => [...S.querySelectorAll(s)].map(f), T = e => e.textContent, src = e => e.querySelector('img').src.split('/').pop().split('.')[0], one = s => S.querySelector(s), ang = p => { const m = p.getAttribute('d').match(/L([\\d.-]+) ([\\d.-]+)/); return (Math.atan2(m[1] - 50, 50 - m[2]) * 180 / Math.PI + 360) % 360; }, hands = all('.bigclock svg > path', ang);
 const dots = all('.dot2', e => [parseFloat(e.style.left), parseFloat(e.style.top)]); let near = 99; dots.forEach((p, i) => dots.forEach((q, j) => { if (i < j) near = Math.min(near, Math.hypot(p[0] - q[0], p[1] - q[1])); }));
 return { bunch: all('.tenscene > .rods .bunch', T).length, loose: all('.tenscene > .rods .loose rect', T).length, big: one('.bignum') && +T(one('.bignum')), cars: all('.cars:first-child .num', T), claim: one('.claim') && T(one('.claim')), hands: hands.length ? [hands[1], hands[0]] : null, digital: one('.digital') && T(one('.digital')), today: one('.day.today b') && T(one('.day.today b')), paths: all('.figure path:not(.lit)', e => e.getAttribute('d')), circles: all('.figure circle:not(.lit)', T).length,
  vrows: all('.vrow', r => { const k = [...r.children], v = e => e.matches('.vg') ? src(e) : T(e); return [v(k[0]), v(k[2]), +T(k[4])]; }), start: one('.first2') && T(one('.first2')), arr: all('.arr', T), price: one('.price') && +T(one('.price .num')), cash: [...c.foot.querySelectorAll('.cash')].map(e => +e.dataset.v), fish: all('.fishy', e => [+T(e), e.dataset.v === 'yes']), place: all('.place', e => e.className), saws: all('.saw', w => { const i = [...w.querySelectorAll('img')].map(m => m.src.split('/').pop().split('.')[0]); return [i[0], i[1], w.className.includes('left') ? 'left' : 'right']; }),
  tiles: [...c.foot.querySelectorAll('.tile')].map(e => e.dataset.v), cards: all('.oddcard', e => e.getAttribute('aria-label')), row: all('.inline', T).length, mark: all('.inline', e => e.matches('.mark')).indexOf(true) + 1, dots: all('.dot2', e => +e.dataset.v), near }; }"""
PART = NEW if "moi" in sys.argv else "calc fill trio house expr match minmax order column story".split()  # moi: chỉ các dạng của bộ phiếu thứ hai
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
                      return { ans: c.answer, ask: (c.prompt || []).map(i => LINES[i]).filter(Boolean), line: S.querySelector('.line') && t(S.querySelector('.line.now') || S.querySelector('.line')), lines: [...S.querySelectorAll('.line')].map(t), roof: S.querySelector('.roof') && +S.querySelector('.roof').textContent, sums: [...S.querySelectorAll('.sum, .tag')].map(t), list: [...S.querySelectorAll('.ringed')].map(e => +e.dataset.v), foot: [...c.foot.querySelectorAll('.card6')].map(e => +e.dataset.v), col: S.querySelector('.column') && [...S.querySelectorAll('.column > *')].map(e => e.textContent), q, more: (MORE)(S, c) }; }""".replace("MORE", MORE))
                    seen[act] = seen.get(act, 0) + 1; a, why = d["ans"], None
                    said = hear(d["ask"])
                    if said and act != "expr" and said[-1] != a: why = f"đọc ra {said[-1]}"
                    if act in ("calc", "fill", "trio") and not solve(d["line"] if "?" in d["line"].split("=")[1] or act == "fill" else d["line"], a): why = "đề trên màn hình khác đáp án"
                    if act in NEW: why = why or extra(act, a, d)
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
        async def battle():  # Siêu Bô: mọi kiểu phép tính của mọi quái vật và các con số trên khiên
            pg = await b.new_page(); await pg.goto(url)
            for d in await pg.evaluate("""() => Hero.LV.flatMap((lv, k) => [...lv.w.map(x => [x, 3]), ...lv.b.map(x => [x, 4])].flatMap(([x, o]) => Array.from({ length: 40 }, () => { const q = Hero.question(x, o); return { k, n: q.n, list: q.list, text: q.board.map(e => e.classList.contains('half2') ? [...e.children].map(i => i.textContent).join(' ') : e.textContent), ask: q.say.map(i => LINES[i]) }; })))"""):
                seen["trận"] = seen.get("trận", 0) + 1; t, n, why = d["text"], d["n"], None; f = lambda s: eval(s.replace("–", "-"))
                if n in ("<", ">", "="): l, r = f(t[0]), f(t[2]); why = None if n == (">" if l > r else "<" if l < r else "=") and min(l, r) >= 0 else "sai dấu"
                elif "ở giữa" not in d["ask"][0] and not (solve(" ".join(t), n) if "=" in t else f(" ".join(t)) == n): why = "đề khác đáp án"
                elif "ở giữa" in d["ask"][0]: why = None if int(t[0]) + 1 == n == int(t[2]) - 1 else "sai số ở giữa"
                elif hear(d["ask"]) != [n]: why = "đọc khác đáp án"
                if d["list"].count(n) != 1 or len(set(d["list"])) != len(d["list"]) or len(d["list"]) < 3 or n not in ("<", ">", "=") and not 0 <= n <= 99: why = "các số để chọn sai"
                if why: bad.append(f"quái vật {d['k'] + 1}: {why} | {d}"[:420])
            for d in await pg.evaluate("() => Hero.LV.flatMap((lv, k) => Array.from({ length: 60 }, () => ({ k, ...Hero.shieldSum(lv.s) })))"):
                seen["khiên"] = seen.get("khiên", 0) + 1; v = d["list"]; ways = [(x, y) for i, x in enumerate(v) for y in v[i + 1:] if x + y == d["n"]]
                if len(ways) != 1 or sum(d["pair"]) != d["n"] or len(set(v)) != len(v) or min(v) < 1 or len(v) < 3 or d["say"][0] != f"shield{d['n']}": bad.append(f"khiên {d}")
        for r in await asyncio.gather(*([battle()] if "moi" not in sys.argv else []), *[one(a) for a in PART], return_exceptions=True):
            if isinstance(r, Exception): bad.append("dừng: " + str(r)[:300])
    print(seen, "Không có lỗi" if not bad else f"{len(bad)} lỗi"); print("\n".join(bad[:12]))
asyncio.run(main())
