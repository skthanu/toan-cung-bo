"""Bé máy chơi thử: mọi chặng của cả hai cấp, mọi trò ở mọi mức, trả lời đúng lẫn sai, nhảy mây, trứng nở, chỉ cách chơi lần đầu.
Chạy: python tests/play.py chang|tro|khac|chi|bo|khoa [webkit] [cap0]     (webkit: nhân của Safari trên iPad, iPhone)
Các phần độc lập, mở vài cửa sổ chạy cùng lúc cho nhanh. Phần chang, tro và chi chia tư được: tro 1/2/3/4, chi 1/2/3/4. cap0: chặng của cấp Làm quen."""
import asyncio, sys, time
from playwright.async_api import async_playwright
from kit import BOT, FAST, ROOT, SIZES, TOLD, serve

bad, said = [], set(); TRACK = 0 if "cap0" in sys.argv else 1; DONE = "stations1" if TRACK else "stations"
def part_of(acts):
    k = next((int(a) for a in sys.argv if a in "1234" and len(a) == 1), 0); return acts[k - 1::4] if k else acts
async def boot(b, url, size, extra=None, told=True):
    cx = await b.new_context(viewport=dict(width=size[0], height=size[1]), has_touch=True, service_workers="block")
    pg = await cx.new_page(); pg.tag = ""; pg.set_default_timeout(9000)
    pg.on("pageerror", lambda e: bad.append(f"{pg.tag}: lỗi {e} {(e.stack or '')[:300]}")); pg.on("crash", lambda *_: bad.append(f"{pg.tag}: trang sập"))
    pg.on("response", lambda r: r.status >= 400 and bad.append(f"{pg.tag}: thiếu file {r.url}"))
    await pg.add_init_script(FAST); await pg.goto(url)
    if told: await pg.evaluate(TOLD, extra or {}); await pg.reload()
    await pg.evaluate("document.querySelector('.go.big').click()"); return pg

async def finish(pg, tag, wrong=False, limit=15):
    """Chơi tới màn kết quả."""
    pg.tag = tag; end = time.time() + limit
    while time.time() < end:
        if await pg.evaluate("!!document.querySelector('main.result')"):
            said.update(await pg.evaluate("SAID.splice(0)")); return await pg.evaluate("App.cur.stars")
        if await pg.evaluate("!!(App.cur.q && App.cur.stage)"): await pg.evaluate(BOT, wrong)
        await pg.wait_for_timeout(25)
    bad.append(f"{tag}: kẹt ở câu {await pg.evaluate('App.cur.round')} ({await pg.evaluate('App.cur.act')}) {await pg.evaluate('JSON.stringify(App.cur.q)')}")

async def stations(b, url, k, n):
    pg = await boot(b, url, list(SIZES.values())[k % 5], {"track": TRACK, "settings": {"limit": 0, "music": False, "slow": False, "open": True}})
    for i in part_of(list(range(await pg.evaluate("(App.state.track ? STATIONS1 : STATIONS).length"))))[k::n]:
        await pg.evaluate(f"App.station({i})"); s = await finish(pg, f"chặng {i + 1}", limit=25)
        if s is not None and s != 3: bad.append(f"chặng {i + 1}: đúng hết mà được {s} sao")
        if not await pg.evaluate(f"{i} in App.state.{DONE}"): bad.append(f"chặng {i + 1}: không lưu")

async def games(b, url, k, n):
    pg = await boot(b, url, list(SIZES.values())[(k + 2) % 5])
    acts = await pg.evaluate("Object.keys(Acts)")
    acts = part_of(acts)
    acts = [a for a in acts if a in sys.argv] or acts  # hoặc chỉ đúng vài trò: tro sign bridge
    for a in acts[k::n]:
        for lv in range(await pg.evaluate(f"Acts['{a}'].lv.length")):
            await pg.evaluate(f"App.state.skill['{a}'] = {{ at: {lv}, last: [] }}; App.play('{a}')"); wrong = lv % 2 == 1
            s = await finish(pg, f"{a} mức {lv + 1}" + (" sai trước" if wrong else ""), wrong)
            if wrong and a != "trace" and s == 3 and a not in ("build", "dots"): bad.append(f"{a}: sai mọi câu mà vẫn 3 sao")

async def heroes(b, url, k, n):
    """Siêu Bô: đánh đủ mọi quái vật, một lượt đúng hết, một lượt sai mỗi câu một lần."""
    pg = await boot(b, url, list(SIZES.values())[(k + 1) % 5])
    for m in range(k, await pg.evaluate("Monsters.M.length"), n):
        for wrong in (False, True):
            await pg.evaluate(f"void Hero.fight(App, {m})"); s = await finish(pg, f"quái vật {m + 1}" + (" sai trước" if wrong else ""), wrong, 25)
            if s is not None and (s != 3 if not wrong else s > 2): bad.append(f"quái vật {m + 1}: {'sai nhiều' if wrong else 'đúng hết'} mà được {s} sao")
        if not await pg.evaluate(f"{m} in App.state.monsters"): bad.append(f"quái vật {m + 1}: không lưu")

async def locks(b, url):
    """Học rồi mới chơi: đi từ chặng 1 tới hết bản đồ như bé thật, sau mỗi chặng soát trò nào mở và mở tới mức nào."""
    pg = await boot(b, url, SIZES["ipad-doc"], {"track": TRACK, "settings": {"limit": 0, "music": False, "slow": False, "open": False}}); plan = "STATIONS1" if TRACK else "STATIONS"
    state = """() => { App.games(); return { open: ROOMS[App.state.track].flatMap(r => r[1]).filter(App.ready), cards: [...document.querySelectorAll('.card[data-act]:not(.off):not(.g-sky)')].map(e => e.dataset.act), sky: !document.querySelector('.g-sky.off'), hero: [...Array(Monsters.M.length).keys()].filter(k => Hero.reached(App, k)) }; }"""
    spec = await pg.evaluate(f"{plan}"); rooms = await pg.evaluate("ROOMS[App.state.track].flatMap(r => r[1])"); boss = lambda i: TRACK and i % 3 == 2; known = {}; before = set()
    d = await pg.evaluate(state)
    if d["open"] or d["cards"] or d["sky"] or d["hero"]: bad.append(f"khóa: chưa học gì mà đã mở {d}")
    await pg.click(".card.off[data-act]:not(.g-sky)"); await pg.wait_for_selector("main.play", timeout=4000)  # chạm trò khóa ở chặng 1 thì vào học luôn
    if not await pg.evaluate("App.cur.root.matches('.play.l1')"): bad.append("khóa: chạm trò khóa không dẫn tới chặng 1")
    for i in range(len(spec)):
        await pg.evaluate(f"App.station({i})"); await finish(pg, f"khóa, chặng {i + 1}", limit=25); gift = await pg.evaluate("[...document.querySelectorAll('.gift > b')].map(e => e.textContent)")
        for a, p in (spec[i][:3] if boss(i) else spec[i]): known.setdefault(a, []).append(p)
        d = await pg.evaluate(state); want = {a for a in rooms if a in known}; new = want - before; before = want
        if set(d["open"]) != want or set(d["cards"]) != want: bad.append(f"khóa, sau chặng {i + 1}: mở {sorted(set(d['open']) ^ want)} không khớp bài đã học")
        if len(gift) != min(3, len(new)): bad.append(f"khóa, chặng {i + 1}: thưởng {gift}, đáng lẽ {sorted(new)}")
        if d["sky"] != (i >= (0 if TRACK else 10)): bad.append(f"khóa, sau chặng {i + 1}: Nhảy mây {d['sky']}")
        if TRACK and d["hero"] != [k for k in range(16) if 3 * k + 2 <= i + 1]: bad.append(f"khóa, sau chặng {i + 1}: quái vật {d['hero']}")
        for a in want:
            if any(p not in known[a] for p in await pg.evaluate("a => App.lessons(a)", a)): bad.append(f"khóa: {a} có mức chưa học sau chặng {i + 1}")
        if d["sky"]:  # mây không được hỏi số lớn hơn bài đã học
            top = 100 if any(p.get("two") for p in known.get("calc", [])) else 20 if (TRACK and any(p.get("teen") or p.get("carry") for p in known["calc"])) or (not TRACK and i >= 25) else 10
            m = await pg.evaluate("() => Math.max(...Array.from({ length: 400 }, (_, t) => Sky.ask(t % 45, App.state).n))")
            if m > top: bad.append(f"khóa, sau chặng {i + 1}: Nhảy mây hỏi tới {m}")
        for a in sorted(new):  # vào trò vừa mở, đúng mức vừa học
            await pg.evaluate("a => App.play(a)", a); await pg.wait_for_function("App.cur.q && App.cur.stage")
            if await pg.evaluate("App.cur.act") != a: bad.append(f"khóa: không vào được trò {a}")
        said.update(await pg.evaluate("SAID.splice(0)"))
    if set(rooms) != before: bad.append(f"khóa: đi hết bản đồ mà còn khóa {set(rooms) - before}")

async def rest(b, url):
    # nhảy mây tới 25 rồi sai ba lần; trứng nở; trại
    pg = await boot(b, url, SIZES["ipad-doc"], {"stars": 8, "track": TRACK, DONE: {str(i): 3 for i in range(24)}}); pg.tag = "nhảy mây"
    await pg.evaluate("void Sky.play(App)")
    for i in range(25):
        await pg.wait_for_function(f"document.querySelector('.sky-score').textContent === '{i}' && App.cur.answer && [...document.querySelectorAll('.cloud[data-v]:not(:disabled)')].length === 3", timeout=6000)
        await pg.evaluate("document.querySelector(`.cloud[data-v=\"${App.cur.answer}\"]:not(:disabled)`).click()")
    await pg.wait_for_function("document.querySelector('.sky-score').textContent === '25' && App.cur.answer && [...document.querySelectorAll('.cloud[data-v]:not(:disabled)')].length === 3")
    await pg.evaluate("(async () => { for (let r = 0; r < 3; r++) { const e = [...document.querySelectorAll('.cloud[data-v]:not(:disabled)')].find(e => +e.dataset.v !== App.cur.answer); if (e) e.click(); if (r === 1) { document.querySelector(`.cloud[data-v=\"${App.cur.answer}\"]:not(:disabled)`).click(); await new Promise(r => setTimeout(r, 16000)); } } })()")
    await pg.wait_for_selector("main.result", timeout=9000)
    if await pg.evaluate("App.state.best") != 26: bad.append("nhảy mây: kỷ lục sai " + str(await pg.evaluate("App.state.best")))
    pg.tag = "trứng"; await pg.click(".ends .go", force=True)
    for _ in range(3): await pg.locator(".bigegg").dispatch_event("pointerdown"); await pg.wait_for_timeout(260)
    await pg.wait_for_selector(".newborn"); await pg.click(".hatch .go"); await pg.wait_for_selector(".pal")
    await pg.click(".countall"); await pg.wait_for_timeout(400)
    if await pg.evaluate("App.state.friends.length") != 1: bad.append("trứng: chưa có bạn mới")
    said.update(await pg.evaluate("SAID.splice(0)"))
    # hết giờ, cổng bố mẹ, thêm bé, xóa bé
    pg.tag = "bố mẹ"; await pg.evaluate("App.state.settings.limit = 10; Core.Store.addSeconds(App.state, 700); App.map()"); await pg.click(".night .plain")
    a, b2 = [int(x) for x in (await pg.locator(".gate .eq .num").all_inner_texts())[:2]]
    for d in str(a * b2): await pg.click(f".keys button[aria-label='{d}']")
    await pg.wait_for_selector(".sheet"); await pg.click("text=Thêm bé")
    # hai bé hai tuổi: gán tuổi từng bé, mỗi bé vào đúng bộ bài của mình
    for name, age in (("Bé 2", "3"), ("Bống", "5")): await pg.select_option(f"select[aria-label='Tuổi của {name}']", age)
    if await pg.evaluate("App.state.track") != 0: bad.append("tuổi: bé 3–4 tuổi không vào bài cũ")
    await pg.locator(".person:has(input[value='Bống']) >> text=Chọn").last.click()
    if await pg.evaluate("App.state.track + '/' + Object.keys(App.passed).length") != f"1/{24 if TRACK else 0}": bad.append("tuổi: bé 5–6 tuổi sai bài hoặc mất tiến độ")
    await pg.locator(".person:has(input[value='Bé 2']) >> text=Chọn").last.click()
    if await pg.evaluate("App.state.stars + App.kid.id") != 2: bad.append("bố mẹ: bé mới không trống")
    await pg.click(".warn"); await pg.click(".warn")
    if await pg.evaluate("App.kid.id + '/' + Core.Store.kids.list.length + '/' + App.state.friends.length") != "1/1/1": bad.append("bố mẹ: xóa bé sai")
    await pg.click("text=Cho chơi thêm"); await pg.wait_for_selector("main.map")

async def guides(b, url):
    """Lần đầu vào mỗi trò: chạm đúng chỗ bàn tay chỉ cho tới khi hết hướng dẫn, rồi chơi tiếp bình thường."""
    pg = await boot(b, url, SIZES["iphone"], told=False); pg.tag = "chỉ cách chơi"
    await pg.click(".age:has-text('5–6 tuổi')")  # lần đầu mở app thì hỏi tuổi
    await pg.wait_for_selector(".coach"); await pg.wait_for_timeout(150)
    async def follow(name, stop):
        end = time.time() + 12
        while time.time() < end:
            if await pg.evaluate(stop): return
            r = await pg.evaluate("(() => { const e = document.querySelector('.coach-hole'), w = document.querySelector('.coach-words'); if (!e) return null; const r = e.getBoundingClientRect(), t = w.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, t.top < 0 || t.bottom > innerHeight || !w.textContent] })()")
            if r:
                if r[2]: bad.append(f"chỉ {name}: lời dặn trống hoặc ra ngoài màn hình")
                await pg.mouse.click(r[0], r[1])
            await pg.wait_for_timeout(70)
        bad.append(f"chỉ {name}: không xong")
    await follow("bản đồ", "!!document.querySelector('.play')")
    acts = part_of(await pg.evaluate("Object.keys(Acts)")); await pg.evaluate("App.state.settings.open = true")
    for a in acts:
        await pg.evaluate(f"App.play('{a}')"); await follow(a, f"!!App.state.told['{a}'] && !App.cur.teaching")
        if await finish(pg, "sau khi chỉ " + a) is None: return
    await pg.evaluate("void Hero.fight(App, 1)"); await follow("Siêu Bô", "!!App.state.told.hero"); await finish(pg, "Siêu Bô sau khi chỉ", limit=8); bad[:] = [x for x in bad if "Siêu Bô sau khi chỉ: kẹt" not in x]
    await pg.evaluate("void Sky.play(App)"); await follow("nhảy mây", "!!App.state.told.sky")

async def main():
    t = time.time(); url = serve(); kind = "webkit" if "webkit" in sys.argv else "chrome"
    async with async_playwright() as p:
        b = await (p.webkit.launch() if kind == "webkit" else p.chromium.launch(channel="chrome"))
        part = next((a for a in sys.argv[1:] if a in ("chang", "tro", "khac", "chi", "bo", "khoa")), "chang")
        jobs = {"chang": lambda: [stations(b, url, k, 3) for k in range(3)], "tro": lambda: [games(b, url, k, 3) for k in range(3)], "khac": lambda: [rest(b, url)], "khoa": lambda: [locks(b, url)], "bo": lambda: [heroes(b, url, k, 4) for k in range(4)], "chi": lambda: [guides(b, url)]}[part]()
        for r in await asyncio.gather(*jobs, return_exceptions=True):
            if isinstance(r, Exception): bad.append("bài thử dừng giữa chừng: " + str(r)[:400])
    lost = [s for s in said if not (ROOT / "audio" / f"{s}.mp3").exists()]
    if lost: bad.append("câu chưa có tiếng: " + ", ".join(lost))
    print(part, kind, len(said), "câu đã đọc,", round(time.time() - t), "giây.", "Không có lỗi" if not bad else f"{len(bad)} lỗi:"); print("\n".join(dict.fromkeys(bad)))
    sys.exit(bool(bad))
asyncio.run(main())
