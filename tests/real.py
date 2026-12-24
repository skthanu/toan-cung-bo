"""Thử như thật: tiếng thật, nhịp thật, chạm bằng ngón tay, kể cả chạm nhanh và viết số liền tay; rồi tắt mạng và mở lại.
Chạy: python tests/real.py [webkit]"""
import asyncio, sys, time
from playwright.async_api import async_playwright
from kit import SIZES, TOLD, serve
bad = []
def ok(x, name):
    print(("được " if x else "HỎNG ") + name)
    if not x: bad.append(name)

async def main():
    url = serve(); web = "webkit" in sys.argv
    async with async_playwright() as p:
        b = await (p.webkit.launch() if web else p.chromium.launch(channel="chrome", args=["--mute-audio"]))
        cx = await b.new_context(viewport=dict(width=SIZES["ipad-ngang"][0], height=SIZES["ipad-ngang"][1]), has_touch=True); pg = await cx.new_page(); pg.set_default_timeout(12000)
        pg.on("pageerror", lambda e: bad.append("lỗi " + str(e)))
        await pg.add_init_script("window.LOG = []; const P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { const id = this.src.split('/').pop(), t = performance.now(); this.addEventListener('ended', () => LOG.push([id, Math.round(performance.now() - t)]), { once: true }); return P.call(this); };")
        await pg.goto(url); await pg.evaluate(TOLD, {}); await pg.reload()
        async def touch(sel):
            r = await pg.locator(sel).first.bounding_box(); await pg.touchscreen.tap(r["x"] + r["width"] / 2, r["y"] + r["height"] / 2)
        await touch(".go.big"); await pg.wait_for_selector(".map"); await pg.wait_for_timeout(300)
        async def play(act, q):
            await pg.evaluate(f"(() => {{ const A = Acts['{act}'], m = A.make; A.make = () => ({q}); App.play('{act}'); A.make = m; }})()"); await pg.wait_for_timeout(250)
        # đếm: chạm nhanh ba con vịt, rồi chọn số ngay khi Bô còn đang nói
        await play("count", "{ n: 3, id: 'duck', max: 5, key: 1 }")
        for i in (1, 2, 3): await touch(f".thing:nth-child({i})"); await pg.wait_for_timeout(120)
        ok(await pg.evaluate("[...document.querySelectorAll('.thing')].map(e => e.dataset.n).join()") == "1,2,3", "chạm nhanh vẫn đếm đủ 1, 2, 3")
        t = time.time(); await touch(".tile[data-v='3']"); await pg.wait_for_function("App.cur.round === 1"); gap = time.time() - t
        ok(gap < 6.5, f"chọn đúng xong sang câu mới sau {gap:.1f} giây")
        # cho ăn bằng ngón tay
        await play("feed", "{ n: 3, id: 'apple', key: 1 }")
        for _ in range(3): await touch(".basket .food"); await pg.wait_for_timeout(420)
        await touch(".done"); await pg.wait_for_function("App.cur.round === 1"); ok(True, "cho Bô ăn 3 quả táo")
        # viết số 4, 5, 8 liền tay không nhấc, đi theo đường bé hay đi: hơi lệch nét
        for n in (4, 5, 8):
            await play("trace", f"{{ n: {n}, key: 1 }}"); pts = await pg.evaluate("(() => { const { pts, svg } = App.cur.pen, m = svg.getScreenCTM(); return pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1).map(p => { const s = new DOMPoint(p.x, p.y).matrixTransform(m); return [s.x, s.y]; }); })()")
            await pg.mouse.move(*pts[0]); await pg.mouse.down()
            for i, (x, y) in enumerate(pts): await pg.mouse.move(x + (i % 5 - 2) * 5, y + (i % 7 - 3) * 4)
            await pg.mouse.move(*pts[-1]); await pg.mouse.up()
            try: await pg.wait_for_function("App.cur.round === 1", timeout=6000); ok(True, f"viết số {n} liền tay")
            except Exception: ok(False, f"viết số {n} liền tay")
        # vẽ bậy thì không được tính
        await play("trace", "{ n: 8, key: 1 }"); r = await pg.locator(".pen").bounding_box(); await pg.mouse.move(r["x"] + 5, r["y"] + 5); await pg.mouse.down(); await pg.mouse.move(r["x"] + r["width"], r["y"] + r["height"], steps=12); await pg.mouse.up(); await pg.wait_for_timeout(400)
        ok(await pg.evaluate("App.cur.round === 0 && !document.querySelector('.pen.got')"), "vạch một đường chéo thì chưa xong số 8")
        log = await pg.evaluate("LOG"); slow = [x for x in log if x[1] > 7500]
        ok(len(log) > 8 and not slow, f"{len(log)} câu có tiếng thật đọc trọn, không câu nào bị treo {slow}")
        # mất mạng
        if not web:
            await pg.wait_for_function("navigator.serviceWorker.controller && caches.keys().then(async k => (await (await caches.open(k[0])).keys()).length > 990)", timeout=30000)
            await pg.reload(); await cx.set_offline(True); await pg.reload(); await touch(".go.big"); await pg.wait_for_selector(".map"); await play("count", "{ n: 2, id: 'cat', max: 3, key: 1 }"); await pg.wait_for_timeout(1800)
            ok(await pg.evaluate("[...document.images].every(i => i.naturalWidth) && LOG.length > 0"), "tắt mạng vẫn mở được, có hình và tiếng")
    print("Không có lỗi" if not bad else bad); sys.exit(bool(bad))
asyncio.run(main())
