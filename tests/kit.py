"""Phần chung cho các bài kiểm thử: mở app trong trình duyệt, tua nhanh, và "bé máy" tự chơi."""
import http.server, socketserver, sys, threading
from functools import partial
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
SIZES = {"iphone": (390, 844), "iphone-nho": (360, 640), "iphone-ngang": (844, 390), "ipad-doc": (820, 1180), "ipad-ngang": (1180, 820)}

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

class Server(socketserver.ThreadingTCPServer):
    request_queue_size = 256; daemon_threads = True  # nhiều trang mở cùng lúc
    def handle_error(self, *a): pass  # trang đóng giữa chừng là chuyện thường

def serve():
    s = Server(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{s.server_address[1]}/index.html"

# Tua nhanh: mọi khoảng chờ ngắn đi 12 lần, tiếng "đọc xong" sau vài mili giây; ghi lại mọi câu đã đọc để biết câu nào thiếu file.
FAST = """(() => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / 12, ...a); window.SAID = [];
 HTMLMediaElement.prototype.play = function () { SAID.push(this.src.split('/').pop().replace('.mp3', '')); st(() => this.onended && this.onended(), 6); return Promise.resolve(); }; })();"""
# Đã biết hết cách chơi
TOLD = """(extra) => { App.save = () => {}; const told = { map: 1, sky: 1 }; for (const k in Acts) told[k] = 1; localStorage['toanbo-1'] = JSON.stringify({ ...Core.Store.fresh(), told, settings: { limit: 0, music: true, slow: false, open: false }, ...extra }); localStorage['toanbo-kids'] = JSON.stringify({ list: [{ id: 1, name: 'Bống', pic: 'cat' }], last: 1 }); }"""
# Bé máy: trả lời câu đang hiện trên màn hình. wrong: cố ý sai một lần trước đã.
BOT = """async (wrong) => { const c = App.cur; if (!c.stage || !c.stage.isConnected || !c.q) return; const S = c.stage, F = c.foot, q = c.q, nap = ms => new Promise(r => setTimeout(r, ms)), all = (e, s) => [...e.querySelectorAll(s)];
 const round = c.round, act = c.act; if (S.dataset.bot === String(round)) return; S.dataset.bot = round;
 const same = () => c.alive && c.round === round;
 const t0 = Date.now(); while (same() && c.answer === undefined && act !== 'trace' && Date.now() - t0 < 3000) await nap(20);
 if (act === 'feed') { if (wrong) { all(F, '.food')[0].click(); F.querySelector('.done').click(); await nap(300); } while (same() && S.querySelectorAll('.plate .food').length < q.n) { F.querySelector('.food').click(); await nap(30); } F.querySelector('.done').click(); return; }
 if (act === 'trace') { while (!c.pen || !c.pen.svg.isConnected) await nap(20); const { pts, svg } = c.pen, m = svg.getScreenCTM(); const ev = (t, p) => { const s = new DOMPoint(p.x, p.y).matrixTransform(m); svg.dispatchEvent(new PointerEvent(t, { clientX: s.x, clientY: s.y, pointerId: 1, bubbles: true })); }; ev('pointerdown', pts[0]); for (let i = 0; i < pts.length; i += 4) ev('pointermove', pts[i]); ev('pointermove', pts[pts.length - 1]); ev('pointerup', pts[pts.length - 1]); return; }
 if (act === 'pop' || act === 'shapes') { const items = all(S, '.items > button'); if (wrong) { items.find(e => e.dataset.v !== String(c.answer)).click(); await nap(200); } for (const e of items) if (e.dataset.v === String(c.answer)) { e.click(); await nap(30); } return; }
 if (act === 'compare') { const s = all(S, '.side'); if (wrong) { s[1 - c.answer].click(); await nap(900); } s[c.answer].click(); return; }
 if (act === 'size') { if (wrong) { all(S, 'button').find(e => +e.dataset.v !== c.answer[0]).click(); await nap(200); } for (const r of c.answer) { all(S, 'button').find(e => +e.dataset.v === r).click(); await nap(30); } return; }
 if (act === 'jump') { if (wrong) { all(S, '.stone').find(e => +e.dataset.v !== c.answer && +e.dataset.v !== q.s).click(); await nap(2500); } S.querySelector(`[data-v="${c.answer}"]`).click(); return; }
 const n = act === 'build' ? 4 : 1; for (let i = 0; i < n && same(); i++) { let t; const t1 = Date.now(); while (same() && !(t = all(F, '.tile:not(:disabled)').find(e => e.dataset.v === String(c.answer) && !e.dataset.used)) && Date.now() - t1 < 4000) await nap(20); if (!t) return;
  if (wrong && !i) { all(F, '.tile').find(e => e !== t).click(); await nap(400); } t.dataset.used = 1; t.click(); await nap(60); } }"""
