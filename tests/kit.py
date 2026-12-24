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
TOLD = """(extra) => { App.save = () => {}; const told = { map: 1, sky: 1, lenread: 1, hero: 1, heroboss: 1, heroshield: 1 }; for (const k in Acts) told[k] = 1; localStorage['toanbo-1'] = JSON.stringify({ ...Core.Store.fresh(), told, settings: { limit: 0, music: true, slow: false, open: false }, ...extra }); localStorage['toanbo-kids'] = JSON.stringify({ list: [{ id: 1, name: 'Bống', pic: 'cat', age: extra.track === 0 ? 3 : 5 }], last: 1 }); }"""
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
 if (act === 'hero') { const A = c.answer, by = (e, v) => all(e, 'button').find(b => b.dataset.v === String(v) && !b.closest('.ghost')); if (A === undefined) { S.dataset.bot = ''; return; }
  if (A === 'super') { for (let i = 0; i < 10; i++) { F.querySelector('.superbtn').click(); await nap(5); } return; }
  if (Array.isArray(A)) { if (wrong) { const no = q.list.find(v => !A.includes(v)); by(F, no).click(); by(F, A[0]).click(); await nap(60); } by(F, A[0]).click(); by(F, A[1]).click(); return; }
  const box = F.childElementCount ? F : S; if (wrong) { all(box, 'button').find(b => b.dataset.v !== String(A)).click(); await nap(60); } by(box, A).click(); return; }
 if (act === 'match') { if (wrong) { all(S, '.goal').find(e => +e.dataset.v !== c.answer).click(); await nap(200); } while (same() && c.answer !== undefined) { S.querySelector(`.goal[data-v="${c.answer}"]`).click(); await nap(30); } return; }
 if (act === 'minmax') { if (wrong) { all(S, '.ringed').find(e => +e.dataset.v !== c.answer).click(); await nap(200); } S.querySelector(`.ringed[data-v="${c.answer}"]`).click(); return; }
 if (act === 'order') { if (wrong) { F.querySelector(`[data-v="${c.answer[1]}"]`).click(); await nap(200); } for (const v of c.answer) { F.querySelector(`[data-v="${v}"]`).click(); await nap(30); } return; }
 if (act === 'measure' && !q.read) { const svg = S.querySelector('svg'), go = v => { const r = svg.getBoundingClientRect(), t = svg.querySelector(`.rn[data-v="${v}"]`).getBoundingClientRect(), o = { clientX: t.left + t.width / 2, clientY: r.top + r.height / 2, pointerId: 1, bubbles: true }; svg.dispatchEvent(new PointerEvent('pointerdown', o)); svg.dispatchEvent(new PointerEvent('pointerup', o)); }; if (wrong) { go(q.n === 12 ? 1 : q.n + 1); F.querySelector('.done').click(); await nap(400); } go(q.n); F.querySelector('.done').click(); return; }
 if (act === 'dots') { if (wrong) { all(S, '.dot2:not(.done2)').find(e => e.dataset.v !== String(c.answer)).click(); await nap(100); } while (same() && c.answer !== undefined) { S.querySelector(`.dot2[data-v="${c.answer}"]`).click(); await nap(10); } return; }
 if (act === 'fishing') { if (wrong) { S.querySelector('.fishy[data-v="no"]').click(); await nap(200); } for (const e of all(S, '.fishy[data-v="yes"]')) { e.click(); await nap(20); } return; }
 if (act === 'shop' && F.classList.contains('purse')) { const cash = all(F, '.cash'), done = F.querySelector('.done'), v = cash.map(e => +e.dataset.v), sum = m => v.reduce((t, x, i) => t + (m >> i & 1 ? x : 0), 0); if (wrong) { const m = [1, 2, 4, 8, 16].find(m => sum(m) !== c.answer), i = Math.log2(m); cash[i].click(); done.click(); await nap(300); cash[i].click(); await nap(30); } let m = 1; while (sum(m) !== c.answer) m++; cash.forEach((e, i) => { if (m >> i & 1) e.click(); }); done.click(); return; }
 const picks = all(S, '.pickme'); if (picks.length) { if (wrong) { picks.find(e => e.dataset.v !== String(c.answer)).click(); await nap(300); } const e = picks.find(e => e.dataset.v === String(c.answer)); if (e) e.click(); return; }
 if (F.classList.contains('pad')) { // bàn phím số: gõ lần lượt từng ô
  const press = k => all(F, '.key').find(e => e.dataset.k === k).click(), enter = () => { const e = F.querySelector('.enter'); if (e) e.click(); };
  if (wrong) { const n = c.answer; if (typeof n === 'string') press(n === '+' ? '–' : '+'); else { press(n === 3 ? '4' : '3'); enter(); } await nap(300); }
  while (same() && c.slot !== undefined) { const s = c.slot; if (typeof c.answer === 'string') press(c.answer); else { for (const d of String(c.answer)) press(d); enter(); } await nap(20); if (c.slot === s) await nap(150); } return; }
 if (act === 'jump') { if (wrong) { all(S, '.stone').find(e => +e.dataset.v !== c.answer && +e.dataset.v !== q.s).click(); await nap(2500); } S.querySelector(`[data-v="${c.answer}"]`).click(); return; }
 const n = act === 'build' ? 4 : 1; for (let i = 0; i < n && same(); i++) { let t; const t1 = Date.now(); while (same() && !(t = all(F, '.tile:not(:disabled)').find(e => e.dataset.v === String(c.answer) && !e.dataset.used)) && Date.now() - t1 < 4000) await nap(20); if (!t) return;
  if (wrong && !i) { all(F, '.tile').find(e => e !== t).click(); await nap(400); } t.dataset.used = 1; t.click(); await nap(60); } }"""
