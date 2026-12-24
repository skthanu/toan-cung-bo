// Mười lăm kiểu bài toán. Mỗi kiểu có:
//   make(p)     soạn một câu hỏi theo mức p, trả về q (q.key để khỏi hỏi trùng)
//   play(c, q)  dựng cảnh, chờ bé làm xong, trả về { ok: đúng ngay lần đầu, say: câu đọc sau khi đúng, after: hình động khi đúng }
//   lv          các mức khó khi chơi tự do
// c: { stage, foot, alive, ask(…câu) hỏi và nhớ để nút loa đọc lại, teach(bước) chỉ cách chơi lần đầu }
(function (root) {
  const { h, pic, wait, int, pick, range, shuffle, tap, fit, fly } = root.Core;
  const { talk, fx } = root.Sound;
  const { calf, icon } = root.Bo;
  const A = {};

  /* ---------- Mảnh dùng chung ---------- */
  const COUNT = ["duck", "chick", "fish", "cat", "bug", "butterfly", "apple", "flower", "star", "car", "balloon"];
  const num = n => h("b.num", {}, String(n));
  // k lựa chọn gần với n, nằm trong lo…hi
  function near(n, k, lo, hi) {
    const rest = range(lo, hi).filter(x => x !== n).map(x => [x, Math.abs(x - n) + Math.random() * 1.8]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    return shuffle([n, ...rest.slice(0, k - 1)]);
  }
  const shakeIt = e => { e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake"); setTimeout(() => e.classList.remove("shake"), 500); };
  // "Tám lớn hơn năm": đến 10 có câu đọc liền, ngoài ra ghép từng tiếng
  const relate = (x, y) => x && y && x <= 10 && y <= 10 ? [x > y ? `big-${x}-${y}` : x < y ? `small-${x}-${y}` : "same" + x] : ["n" + x, x > y ? "gt" : x < y ? "lt" : "eq", "n" + y];
  const oops = () => pick(["no1", "no2"]);

  // Các ô trả lời ở chân màn hình. wrong(): việc giúp bé sau khi chọn sai, thường là cùng đếm lại.
  function choose(c, list, answer, { show = num, wrong, cls = "" } = {}) {
    return new Promise(done => {
      let miss = 0, over = false;
      const tiles = list.map((v, i) => tap(h(`button.tile.t${i}${cls}`, { "aria-label": String(v), "data-v": v }, show(v)), async () => {
        if (over || !c.alive) return;
        const el = tiles[i];
        if (v === answer) {
          over = true; fx("right"); el.classList.add("good"); tiles.forEach(t => { t.disabled = true; });
          return done(miss === 0);
        }
        miss++; el.disabled = true; el.classList.add("no"); fx("wrong");
        if (!await talk(oops()) || over || !c.alive) return;
        if (wrong) await wrong();
        if (!over && miss > 1) tiles[list.indexOf(answer)].classList.add("hint");
      }));
      c.foot.className = "foot tiles n" + list.length;
      c.foot.replaceChildren(...tiles);
      c.answer = answer;
    });
  }

  // Một nhóm đồ vật; chạm vào là đếm thành tiếng, hiện số thứ tự.
  function group(id, n, cls = "") {
    const g = { list: range(1, n).map(() => h("button.thing", { "aria-label": "đếm" }, pic(id))), at: 0 };
    g.box = h("div.items" + cls, {}, g.list);
    g.mark = el => { g.at++; el.dataset.n = g.at; el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); fx("count", g.at); };
    g.clear = () => { g.at = 0; g.list.forEach(e => { delete e.dataset.n; }); };
    g.list.forEach(e => tap(e, () => {
      if (e.dataset.n) { if (g.at < g.list.length) return; g.clear(); }
      g.mark(e); talk("n" + g.at);
    }));
    // Bô đếm mẫu từ đầu; ngừng ngay nếu bé làm việc khác.
    g.demo = async (intro = "together") => {
      g.clear();
      if (intro && !await talk(intro)) return false;
      for (const e of g.list) { if (!e.isConnected) return false; g.mark(e); if (!await talk("n" + g.at)) return false; }
      return true;
    };
    return g;
  }
  const equation = (a, op, b, res = "?") => h("div.eq", {}, num(a), h("i", {}, op), num(b), h("i", {}, "="), h("b.num.res", {}, String(res)));
  const solve = (eq, n) => { const r = eq.querySelector(".res"); r.textContent = n; r.classList.add("got"); };
  // n chấm xếp hàng năm, để bé quen nhóm 5
  const dots = n => h("span.dots", {}, range(1, n).map(() => h("i")));

  // Bô đứng trên một dãy ô và nhảy từ ô này sang ô kia.
  function walker(track, cells, at) {
    const bo = h("div.walker", {}, calf());
    track.append(bo);
    const x = i => { const e = cells[i], t = track.getBoundingClientRect(), r = e ? e.getBoundingClientRect() : cells[0].getBoundingClientRect(); return r.left - t.left + r.width / 2 - (e ? 0 : r.width * .95); };
    const put = () => { if (bo.isConnected) bo.style.left = x(at) + "px"; };
    put(); requestAnimationFrame(put);
    if (root.ResizeObserver) new ResizeObserver(put).observe(track);
    return { bo, get at() { return at; }, async hop(to, ms = 420) {
      const from = x(at); at = to; put(); fx("hop");
      const d = from - x(at);
      if (bo.animate) bo.animate([{ transform: `translate(${d}px, 0)` }, { transform: `translate(${d / 2}px, -45%)` }, { transform: "none" }], { duration: ms, easing: "ease-in-out" });
      await wait(ms);
    }, put(to) { at = to; put(); } };
  }

  /* ---------- Hình khối ---------- */
  const COLORS = ["#2f7de1", "#f0533f", "#17a673", "#f5a400", "#8a4fd3", "#ec5fa0"];
  const FORM = {
    square: '<path d="M0 0h100v100H0z"/>', triangle: '<path d="M50 0l50 100H0z"/>', circle: '<ellipse cx="50" cy="50" rx="50" ry="50"/>',
    star: '<path d="M50 0l15 34 35 4-26 25 7 37-31-18-31 18 7-37L0 38l35-4z"/>', heart: '<path d="M50 100C10 66 0 48 0 28 0 10 13 0 26 0c11 0 19 6 24 16C55 6 63 0 74 0c13 0 26 10 26 28 0 20-10 38-50 72z"/>', diamond: '<path d="M50 0l50 50-50 50L0 50z"/>',
  };
  FORM.rect = FORM.square; FORM.oval = FORM.circle;
  const BOX = { rect: [4, 24, 92, 52], oval: [4, 20, 92, 60], diamond: [16, 4, 68, 92], square: [9, 9, 82, 82] }; // tỉ lệ khi đứng riêng
  const piece = (kind, x, y, w, t, attr = "", turn = 0) => `<g ${turn ? `transform="rotate(${turn} ${x + w / 2} ${y + t / 2})"` : ""}><svg x="${x}" y="${y}" width="${w}" height="${t}" viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible" ${attr}>${FORM[kind]}</svg></g>`;
  const shape = (kind, color, turn = 0) => h("span.shape", { html: `<svg viewBox="0 0 100 100">${piece(kind, ...(BOX[kind] || [6, 6, 88, 88]), `fill="${color}"`, turn)}</svg>` });

  /* ---------- 1. Đếm ---------- */
  A.count = {
    name: "Đếm đồ vật", pic: "duck", tip: "Nhờ bé đếm bậc cầu thang, hoặc đếm số đũa khi dọn cơm.",
    lv: [{ max: 3 }, { max: 5 }, { min: 3, max: 7 }, { min: 5, max: 10 }],
    make: p => { const n = int(p.min || 1, p.max), id = pick(COUNT); return { n, id, max: p.max, key: "" + n }; },
    async play(c, q) {
      const g = group(q.id, q.n);
      c.stage.append(g.box); fit(g.box, q.n, { max: 140, gap: 16 });
      const pickNum = choose(c, near(q.n, Math.min(4, Math.max(3, q.max - 2)), 1, Math.max(4, q.max + 1)), q.n, { wrong: () => g.demo() });
      await c.teach("count", () => [...g.list.slice(0, 3).map((e, i) => ({ vi: "g-count", say: i ? ["n" + i] : null, el: e, act: () => g.mark(e) })), { vi: "g-num", el: c.foot }], () => g.clear());
      c.ask("ask-" + q.id);
      return { ok: await pickNum, say: [`have-${q.id}-${q.n}`], after: () => { g.list.forEach((e, i) => { e.dataset.n = i + 1; }); g.box.classList.add("cheer"); } };
    },
  };

  /* ---------- 2. Cho Bô ăn: lấy ra đúng số lượng ---------- */
  A.feed = {
    name: "Cho Bô ăn", pic: "carrot", tip: "Nhờ bé lấy đúng 4 cái thìa, 3 quả cam. Tự lấy ra khó hơn đếm và nhớ lâu hơn.",
    lv: [{ max: 3 }, { max: 5 }, { min: 4, max: 7 }, { min: 6, max: 10 }],
    make: p => { const n = int(p.min || 1, p.max); return { n, id: pick(["apple", "banana", "mango", "berry", "carrot", "cookie"]), key: "" + n }; },
    async play(c, q) {
      const total = q.n + int(2, 3), plate = h("div.plate"), basket = h("div.basket"), bo = h("div.eater", {}, calf());
      const done = h("button.done", { "aria-label": "Xong" }, icon("check"));
      c.stage.append(h("div.table", {}, h("div.order", {}, bo, h("div.wish", {}, num(q.n), pic(q.id))), plate));
      c.foot.className = "foot feed"; c.foot.replaceChildren(basket, done);
      fit(plate, total, { max: 84, gap: 6 }); fit(basket, total, { max: 92, gap: 8 });
      let over = false, first = true;
      const move = e => {
        if (over) return;
        const eat = e.parentNode === basket;
        fly(e, () => (eat ? plate : basket).append(e));
        const n = plate.children.length;
        if (eat) { fx("count", n); talk("n" + n); } else fx("tap");
        done.classList.toggle("ready", n > 0);
      };
      range(1, total).forEach(() => { const e = h("button.food", { "aria-label": "lấy" }, pic(q.id)); tap(e, () => move(e)); basket.append(e); });
      await c.teach("feed", () => [{ vi: "g-feed", el: () => basket.firstChild, act: () => move(basket.firstChild) }, { vi: "g-done", el: done }]);
      c.ask(`feed-${q.id}-${q.n}`); c.answer = q.n;
      await new Promise(ok => tap(done, async () => {
        const n = plate.children.length;
        if (over || !c.alive) return;
        if (n === q.n) { over = true; return ok(); }
        first = false; fx("wrong"); done.classList.add("shake"); setTimeout(() => done.classList.remove("shake"), 500);
        plate.classList.add("slots"); plate.style.setProperty("--n", q.n);
        await talk("n" + n, 100, n < q.n ? "more" : "less");
      }));
      fx("right"); done.disabled = true; bo.replaceChildren(calf("happy"));
      return { ok: first, say: ["yum"], after: async () => { for (const e of [...plate.children]) { fly(e, () => { e.style.visibility = "visible"; bo.append(e); e.className = "food bite"; }, 260); fx("pop"); await wait(170); e.remove(); } } };
    },
  };

  /* ---------- 3. Tập viết số ---------- */
  const PEN = { // đường đi giữa nét, khung 100 × 140, theo thứ tự viết ở trường
    0: ["M50 12C24 12 16 45 16 70s8 58 34 58 34-33 34-58S76 12 50 12"], 1: ["M24 46L58 14V128"], 2: ["M20 42C22 18 40 11 54 12c24 2 30 26 18 46C60 78 34 100 18 127h68"],
    3: ["M22 28C32 8 74 8 74 38c0 18-14 26-32 26 22 0 40 8 38 34-2 34-50 38-62 10"], 4: ["M58 12L15 92h72", "M65 56v74"], 5: ["M34 14l-8 48c18-14 56-10 54 28-2 42-50 46-62 20", "M34 14h44"],
    6: ["M72 14C40 22 18 58 18 92c0 24 16 36 32 36 18 0 32-14 32-34S68 62 52 62C36 62 22 74 18 92"], 7: ["M18 14h64L42 128", "M34 72h42"], 8: ["M73 34C66 6 26 8 26 38c0 28 54 30 54 62 0 34-60 34-60 0 0-32 54-34 54-62 0-2 0-3-1-4"],
    9: ["M82 46C82 26 66 12 50 12S18 26 18 46s14 32 32 32 32-14 32-32c2 40-12 74-48 82"],
  };
  const SVGNS = "http://www.w3.org/2000/svg";
  A.trace = {
    name: "Viết số", pic: "pencil", tip: "Cho bé viết số bằng ngón tay lên khay gạo hoặc cát.",
    lv: [{ of: [1, 2, 3] }, { of: [3, 4, 5, 0] }, { of: [5, 6, 7, 8] }, { of: [6, 8, 9, 10] }],
    make: p => { const n = pick(p.of); return { n, key: "" + n }; },
    async play(c, q) {
      const chars = String(q.n).split(""), wide = chars.length * 100 - (chars.length > 1 ? 14 : 0);
      const svg = document.createElementNS(SVGNS, "svg"); svg.setAttribute("viewBox", `-8 -4 ${wide + 16} 148`); svg.setAttribute("class", "pen");
      const el = (tag, o, to = svg) => { const e = document.createElementNS(SVGNS, tag); for (const k in o) e.setAttribute(k, o[k]); to.append(e); return e; };
      const strokes = chars.flatMap((ch, i) => PEN[ch].map(d => ({ d, x: i * 86 })));
      for (const cls of ["road", "mid"]) strokes.forEach(s => el("path", { d: s.d, class: cls, transform: `translate(${s.x} 0)` }));
      const pts = [];
      strokes.forEach((s, k) => {
        s.el = el("path", { d: s.d, class: "ink", transform: `translate(${s.x} 0)` });
        s.len = s.el.getTotalLength(); s.el.style.strokeDasharray = `0 ${s.len + 40}`;
        const n = Math.round(s.len / 3); for (let i = 0; i <= n; i++) { const p = s.el.getPointAtLength(s.len * i / n); pts.push({ x: p.x + s.x, y: p.y, k, at: s.len * i / n }); }
      });
      const dot = el("circle", { r: 9, class: "nib" });
      let i = 0, last = null, finish;
      const over = new Promise(r => { finish = r; });
      const draw = () => {
        const p = pts[Math.min(i, pts.length - 1)];
        dot.setAttribute("cx", p.x); dot.setAttribute("cy", p.y);
        strokes.forEach((s, k) => { s.el.style.strokeDasharray = `${k < p.k || i >= pts.length ? s.len + 1 : k > p.k ? 0 : p.at} ${s.len + 40}`; s.el.style.opacity = k > p.k || (k === p.k && p.at === 0) ? 0 : 1; });
      };
      const at = e => { const m = svg.getScreenCTM().inverse(); return new DOMPoint(e.clientX, e.clientY).matrixTransform(m); };
      // Ngón tay đi tới đâu, mực đi theo tới đó. Chỉ nhìn trước một đoạn ngắn để không nhảy cóc ở chỗ nét giao nhau; nhấc tay hay viết liền đều được.
      const step = p => { for (let go = true; go && i < pts.length;) { go = false; for (let j = Math.min(i + 5, pts.length - 1); j >= i; j--) if (pts[j].k === pts[i].k && Math.hypot(pts[j].x - p.x, pts[j].y - p.y) < 19) { i = j + 1; go = i < pts.length && pts[i].k === pts[j].k; break; } } };
      const move = e => {
        if (!last || i >= pts.length) return;
        e.preventDefault();
        const p = at(e), d = Math.hypot(p.x - last.x, p.y - last.y), n = Math.max(1, Math.ceil(d / 4));
        for (let t = 1; t <= n; t++) step({ x: last.x + (p.x - last.x) * t / n, y: last.y + (p.y - last.y) * t / n });
        last = p; draw();
        if (i >= pts.length) { dot.remove(); finish(); }
      };
      svg.addEventListener("pointerdown", e => { e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (x) { /* máy cũ */ } last = at(e); move(e); });
      svg.addEventListener("pointermove", move);
      for (const n of ["pointerup", "pointercancel"]) svg.addEventListener(n, () => { last = null; });
      draw();
      c.stage.append(h("div.slate", {}, svg));
      c.foot.className = "foot tracks"; c.foot.replaceChildren(q.n ? dots(q.n) : h("span.dots"));
      c.pen = { pts, svg };
      const show = t => { const p = pts[Math.min(pts.length - 1, Math.floor(t / 3.4 * pts.length))], s = new DOMPoint(p.x, p.y).matrixTransform(svg.getScreenCTM()); return [s.x, s.y]; };
      await c.teach("trace", () => [{ vi: "g-trace", el: svg, track: show }]);
      c.ask("trace" + q.n);
      await over; fx("right"); svg.classList.add("got");
      return { ok: true, say: ["num" + q.n] };
    },
  };

  /* ---------- 4. Bong bóng số: nhận mặt số ---------- */
  A.pop = {
    name: "Bong bóng số", pic: "balloon", tip: "Đố bé tìm số 5 trên biển số xe, tờ lịch, thang máy.",
    lv: [{ max: 5 }, { max: 9 }, { max: 9, dots: true }, { min: 10, max: 20 }],
    make: p => { const n = int(p.min || 1, p.max); return { n, lo: p.min || 0, max: p.max, dots: p.dots, key: "" + n }; },
    async play(c, q) {
      const want = int(3, 4), rest = range(q.lo, Math.max(q.max, 5)).filter(x => x !== q.n && (x || !q.dots)), all = shuffle([...Array(want).fill(q.n), ...range(1, 8 - want).map(() => pick(rest))]);
      let left = want, first = true, finish;
      const over = new Promise(r => { finish = r; });
      const sky = h("div.items.bubbles", {}, all.map((v, i) => {
        const e = h(`button.bubble.b${i % 5}`, { "aria-label": String(v), "data-v": v, style: { "--t": 2.6 + Math.random() * 2 + "s", "--w": -Math.random() * 3 + "s" } }, h("span", {}, q.dots && i % 2 ? dots(v) : num(v)));
        return tap(e, () => {
          if (!left || e.classList.contains("gone")) return;
          if (v !== q.n) { first = false; fx("wrong"); e.classList.add("shake"); setTimeout(() => e.classList.remove("shake"), 500); talk("num" + v, 150, "pop" + q.n); return; }
          e.classList.add("gone"); fx("pop"); left--;
          if (left) talk("n" + q.n); else finish();
        });
      }));
      c.foot.className = "foot tracks"; c.foot.replaceChildren(h("div.wanted", {}, num(q.n)));
      c.stage.append(sky); fit(sky, 8, { max: 150, gap: 18 });
      await c.teach("pop", () => [{ vi: "g-pop", say: ["pop" + q.n, 200, "g-pop"], el: () => sky.querySelector(`[data-v="${q.n}"]`), act: () => { sky.querySelector(`[data-v="${q.n}"]`).click(); } }]);
      c.answer = q.n;
      if (left) c.ask("pop" + q.n);
      await over; fx("right");
      return { ok: first, say: ["num" + q.n] };
    },
  };

  /* ---------- 5. So sánh ---------- */
  A.compare = {
    name: "Nhiều hơn, ít hơn", pic: "chick", tip: "Chia hai đĩa nho, hỏi bé đĩa nào nhiều hơn, rồi cùng đếm lại.",
    lv: [{ max: 5, gap: 2 }, { max: 7, gap: 1 }, { max: 10, gap: 2, nums: true }, { max: 10, gap: 1, nums: true }],
    make: p => { let a, b; do { a = int(1, p.max); b = int(1, p.max); } while (a === b || Math.abs(a - b) < p.gap); return { a, b, nums: p.nums, less: Math.random() < .4, key: a + "/" + b }; },
    async play(c, q) {
      const ids = shuffle(COUNT).slice(0, 2), gs = [q.a, q.b].map((n, i) => q.nums ? null : group(ids[i], n)), target = (q.a > q.b) !== q.less ? 0 : 1, big = Math.max(q.a, q.b), small = Math.min(q.a, q.b);
      let first = true, over = false, finish;
      const wait4 = new Promise(r => { finish = r; });
      const label = i => h("b.num.tag", {}, String([q.a, q.b][i]));
      const sides = [0, 1].map(i => { const s = h(`button.side.s${i}`, { "aria-label": String([q.a, q.b][i]) }, q.nums ? num([q.a, q.b][i]) : gs[i].box); return tap(s, () => go(i)); });
      if (!q.nums) gs.forEach(g => g.list.forEach(e => { const d = h("span.thing", {}, e.firstChild); e.replaceWith(d); }));
      async function go(i) {
        if (over || !c.alive) return;
        if (i === target) { over = true; fx("right"); sides[i].classList.add("good"); if (!q.nums) sides.forEach((s, k) => s.append(label(k))); return finish(); }
        first = false; fx("wrong"); sides[i].classList.add("shake"); setTimeout(() => sides[i].classList.remove("shake"), 500);
        if (!await talk(oops()) || over) return;
        for (const k of [0, 1]) { // đếm từng bên rồi hỏi lại
          sides[k].classList.add("look"); if (!q.nums && !sides[k].querySelector(".tag")) sides[k].append(label(k));
          const heard = await talk("n" + [q.a, q.b][k], 250); sides[k].classList.remove("look"); if (!heard) return;
        }
        talk(question);
      }
      const question = q.nums ? (q.less ? "smallask" : "bigask") : q.less ? "lessask" : "moreask";
      c.stage.append(h("div.sides" + (q.nums ? "" : ".heaps"), {}, sides));
      if (!q.nums) gs.forEach(g => fit(g.box, big, { max: 96, gap: 8 }));
      c.foot.className = "foot tracks"; c.foot.replaceChildren(h("div.scale", {}, ...(q.less ? ["l", "s"] : ["s", "l"]).map((x, i) => h(`i.bar-${x}${i ? ".hot" : ""}`))));
      await c.teach("compare", () => [{ vi: "g-side", say: [question, 200, "g-side"], el: sides[target], act: () => {} }]);
      c.answer = target; c.ask(question);
      await wait4;
      return { ok: first, say: [q.nums ? (q.less ? `small-${small}-${big}` : `big-${big}-${small}`) : q.less ? `less-${small}-${big}` : `more-${big}-${small}`] };
    },
  };

  /* ---------- 6. Cá sấu: dấu lớn, bé, bằng ---------- */
  const croc = v => h("span.croc", { html: v === "=" ? '<svg viewBox="0 0 100 100"><path d="M14 36h72M14 66h72" stroke="#fff" stroke-width="16" stroke-linecap="round"/></svg>'
    : `<svg viewBox="0 0 100 100"><g ${v === "<" ? 'transform="matrix(-1 0 0 1 100 0)"' : ""}><path d="M12 14L84 50 12 86" fill="none" stroke="#0d6b49" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 14L84 50 12 86" fill="none" stroke="#35c98d" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 27l4 11 7-6 4 11 7-6 4 10 7-6M18 73l4-11 7 6 4-11 7 6 4-10 7 6" fill="#fff"/><circle cx="58" cy="24" r="9" fill="#fff"/><circle cx="56" cy="24" r="4.5" fill="#24135c"/></g></svg>` });
  A.sign = {
    name: "Cá sấu ăn số", pic: "croc", tip: "Lấy hai bàn tay làm miệng cá sấu, há về phía đĩa nhiều bánh hơn.",
    lv: [{ max: 5 }, { max: 10 }, { max: 10, same: true }, { max: 20, same: true }],
    make: p => { const a = int(p.max > 10 ? 5 : 1, p.max); let b = p.max > 10 ? Math.max(0, Math.min(20, a + int(-4, 4))) : int(1, p.max); while (a === b) b = int(1, p.max); if (p.same && Math.random() < .3) b = a; return { a, b, same: p.same, key: a + "/" + b }; },
    async play(c, q) {
      const ans = q.a > q.b ? ">" : q.a < q.b ? "<" : "=", gap = h("span.gap", {}, "?"), big = Math.max(q.a, q.b) > 10, row = h("div.versus", {}, h("div", {}, num(q.a), !big && dots(q.a)), gap, h("div", {}, num(q.b), !big && dots(q.b)));
      c.stage.append(row);
      const over = choose(c, q.same ? [">", "=", "<"] : [">", "<"], ans, { show: croc, cls: ".sig" });
      await c.teach("sign", () => [{ vi: "sign", el: row }, { vi: "g-pick", el: c.foot }]);
      c.ask("sign2");
      const ok = await over; gap.replaceChildren(croc(ans)); gap.classList.add("got");
      return { ok, say: relate(q.a, q.b) };
    },
  };

  /* ---------- 7. Cầu số: thứ tự các số ---------- */
  A.bridge = {
    name: "Cầu số", pic: "boat", tip: "Vừa đi vừa đếm bước chân, thỉnh thoảng dừng lại hỏi số tiếp theo.",
    lv: [{ max: 5 }, { max: 10 }, { max: 10, back: true }, { min: 8, max: 20 }, { min: 1, max: 20, by: 2, back: true }],
    make: p => { const by = p.by || 1, s = int(p.min || 1, p.max - 4 * by), hole = int(by, 4), back = !!p.back && by === 1 && Math.random() < .7; return { s, hole, back, by, max: p.max, key: s + "/" + hole + back }; },
    async play(c, q) {
      const by = q.by || 1, list = range(0, 4).map(i => q.s + i * by), nums = q.back ? list.reverse() : list, n = nums[q.hole];
      const planks = nums.map((v, i) => h("div.plank" + (i === q.hole ? ".hole" : ""), {}, i === q.hole ? h("b.num", {}, "?") : num(v))), deck = h("div.deck", {}, planks);
      c.stage.classList.add("river"); c.stage.append(deck);
      const w = walker(deck, planks, -1);
      const over = choose(c, near(n, by > 1 ? 4 : 3, Math.max(1, q.s - 2), q.s + 4 * by + 2), n, { wrong: async () => {
        for (let i = 0; i < q.hole; i++) { planks[i].classList.add("look"); const heard = await talk("n" + nums[i]); planks[i].classList.remove("look"); if (!heard) return; } } });
      await c.teach("bridge", () => [{ vi: "bridge", el: planks[q.hole] }, { vi: "g-num", say: ["g-pick"], el: c.foot }]);
      c.ask(by > 1 ? "by2" : q.back ? "bridgeback" : "bridge");
      const ok = await over;
      planks[q.hole].classList.remove("hole"); planks[q.hole].classList.add("got"); planks[q.hole].replaceChildren(num(n));
      return { ok, say: [], quiet: true, after: async () => { for (let i = 0; i < 5 && c.alive; i++) { await w.hop(i, 340); await talk("n" + nums[i]); } w.bo.replaceChildren(calf("happy")); } };
    },
  };

  /* ---------- 8. Tìm hình ---------- */
  const TILT = { square: 0, rect: 0, diamond: 0, circle: 0, oval: 35, triangle: 25, star: 20, heart: 15 };
  A.shapes = {
    name: "Tìm hình", pic: "ui-shapes", icon: () => h("span.trio", {}, ["circle", "triangle", "square"].map((k, i) => shape(k, COLORS[i]))), tip: "Cùng bé tìm hình tròn, hình vuông, hình chữ nhật quanh nhà.",
    lv: [{ of: ["circle", "square", "triangle"] }, { of: ["circle", "square", "triangle", "rect", "star"] }, { of: ["circle", "square", "triangle", "rect", "oval", "star", "heart", "diamond"] }],
    make: p => { const k = pick(p.of); return { k, of: p.of, key: k }; },
    async play(c, q) {
      const want = int(3, 4), all = shuffle([...Array(want).fill(q.k), ...range(1, 9 - want).map(() => pick(q.of.filter(x => x !== q.k)))]);
      let left = want, first = true, finish;
      const over = new Promise(r => { finish = r; });
      const box = h("div.items.forms", {}, all.map(k => {
        const e = h("button.form", { "aria-label": root.LINES["shape-" + k], "data-v": k, style: { "--k": .72 + Math.random() * .28 } }, shape(k, pick(COLORS), int(-TILT[k], TILT[k])));
        return tap(e, () => {
          if (!left || e.classList.contains("found")) return;
          if (k !== q.k) { first = false; fx("wrong"); e.classList.add("shake"); setTimeout(() => e.classList.remove("shake"), 500); talk("shape-" + k, 150, "find-" + q.k); return; }
          e.classList.add("found"); left--; fx("count", want - left); if (left) talk("n" + (want - left)); else finish();
        });
      }));
      c.foot.className = "foot tracks"; c.foot.replaceChildren(h("div.wanted", {}, shape(q.k, "#5b2bb8")));
      c.stage.append(box); fit(box, 9, { max: 150, gap: 14 });
      const one = () => box.querySelector(`[data-v="${q.k}"]`);
      await c.teach("shapes", () => [{ vi: "g-tap", say: ["find-" + q.k, 200, "g-tap"], el: one, act: () => one().click() }]);
      c.answer = q.k;
      if (left) c.ask("find-" + q.k);
      await over; fx("right");
      return { ok: first, say: ["shape-" + q.k] };
    },
  };

  /* ---------- 9. Ghép hình ---------- */
  const ART = { // [hình, x, y, rộng, cao, màu, xoay]
    house: [["square", 50, 92, 100, 92, "#f5a400"], ["triangle", 34, 28, 132, 64, "#f0533f"], ["rect", 88, 130, 28, 54, "#8a4fd3"], ["circle", 60, 106, 22, 22, "#8fd8ff"]],
    rocket: [["rect", 72, 62, 56, 88, "#2f7de1"], ["triangle", 72, 14, 56, 48, "#f0533f"], ["circle", 85, 78, 30, 30, "#ffe08a"], ["diamond", 82, 150, 36, 42, "#f5a400"]],
    fish: [["oval", 24, 62, 124, 80, "#2f7de1"], ["triangle", 134, 70, 62, 62, "#f5a400", -90], ["circle", 46, 84, 18, 18, "#fff"], ["star", 86, 86, 32, 32, "#ffe08a"]],
    boat: [["rect", 30, 138, 140, 34, "#f0533f"], ["triangle", 56, 34, 88, 96, "#ffcf4a"], ["circle", 146, 16, 40, 40, "#f5a400"], ["heart", 86, 92, 28, 26, "#ec5fa0"]],
    car: [["rect", 14, 92, 172, 54, "#ec5fa0"], ["square", 62, 46, 72, 46, "#8fd8ff"], ["circle", 34, 124, 44, 44, "#24135c"], ["circle", 122, 124, 44, 44, "#24135c"]],
    tree: [["rect", 88, 150, 24, 36, "#a4652f"], ["triangle", 34, 84, 132, 66, "#17a673"], ["triangle", 52, 36, 96, 60, "#2fc58c"], ["star", 82, 6, 36, 36, "#f5a400"]],
  };
  A.build = {
    name: "Ghép hình", pic: "house", tip: "Cắt giấy màu thành các hình rồi ghép thành ngôi nhà, con cá.",
    lv: [{ n: 2 }, { n: 3 }],
    make: p => { const art = pick(Object.keys(ART)); return { art, n: p.n, key: art }; },
    async play(c, q) {
      const parts = ART[q.art], board = h("div.art");
      let ok = 0;
      const paint = at => { board.innerHTML = `<svg viewBox="0 0 200 200">${parts.map(([k, x, y, w, t, col, r], i) => i < at ? piece(k, x, y, w, t, `fill="${col}"`, r) : "").join("")}${parts.map(([k, x, y, w, t, , r], i) => i === at ? piece(k, x, y, w, t, 'class="need"', r) : i > at && at < parts.length ? piece(k, x, y, w, t, 'class="later"', r) : "").join("")}</svg>`; };
      c.stage.append(board);
      for (let i = 0; i < parts.length && c.alive; i++) {
        const k = parts[i][0]; paint(i);
        const opts = shuffle([k, ...shuffle(["circle", "square", "triangle", "rect", "star", "heart", "oval", "diamond"].filter(x => x !== k && !(/rect|square/.test(k) && /rect|square/.test(x)) && !(/circle|oval/.test(k) && /circle|oval/.test(x)))).slice(0, q.n)]);
        const over = choose(c, opts, k, { show: x => shape(x, "#fff") });
        if (!i) { await c.teach("build", () => [{ vi: "build", el: board }, { vi: "g-pick", el: c.foot }]); }
        c.ask("build");
        if (await over) ok++;
        paint(i + 1);
        if (i < parts.length - 1) await talk("shape-" + k, 120);
      }
      board.classList.add("cheer");
      return { ok: ok >= parts.length - 1, say: ["built-" + q.art] };
    },
  };

  /* ---------- 10. Đoàn tàu quy luật ---------- */
  A.pattern = {
    name: "Đoàn tàu", pic: "train", tip: "Xếp thìa, đũa, thìa, đũa rồi hỏi bé cái tiếp theo là gì.",
    lv: [{ of: ["AB"] }, { of: ["AB", "AAB"] }, { of: ["AAB", "ABB", "ABC"] }, { of: ["AB", "ABC", "AAB"], mid: true }, { of: ["ABAC", "AABB", "ABCB", "ABC"], mid: true }],
    make: p => {
      const u = pick(p.of), look = p.mid ? pick(["pic", "form", "color"]) : "pic", n = u.length > 3 ? 7 : 6;
      const forms = shuffle(["circle", "square", "triangle", "star", "heart", "oval", "diamond"]), dye = shuffle(COLORS);
      const ids = look === "pic" ? shuffle(["apple", "banana", "berry", "duck", "fish", "cat", "flower", "star", "car", "balloon"]).slice(0, 3) : [0, 1, 2].map(i => `s:${look === "form" ? forms[i] : forms[0]}:${dye[i]}`);
      return { u, ids, n, hole: p.mid ? int(2, n - 1) : n - 1, key: u + ids[0] };
    },
    async play(c, q) {
      const n = q.n || 6, hole = q.hole == null ? n - 1 : q.hole, seq = range(0, n - 1).map(i => q.ids["ABC".indexOf(q.u[i % q.u.length])]), last = seq[hole];
      const draw = id => id.startsWith("s:") ? shape(id.split(":")[1], id.split(":")[2]) : pic(id), line = hole === n - 1 ? "train" : "hole";
      const cars = seq.map((id, i) => h("div.wagon" + (i === hole ? ".hole" : ""), {}, i === hole ? h("b.num", {}, "?") : draw(id))), train = h("div.train", {}, h("div.loco", {}, pic("train")), cars);
      c.stage.append(h("div.rail", {}, train));
      const opts = shuffle(q.ids.slice(0, 3));
      const over = choose(c, opts, last, { show: draw, cls: ".sh", wrong: async () => { for (const w of cars) { w.classList.add("look"); fx("tap"); await wait(330); w.classList.remove("look"); } } });
      await c.teach("pattern", () => [{ vi: line, el: train }, { vi: "g-pick", el: c.foot }]);
      c.ask(line);
      const ok = await over;
      cars[hole].classList.remove("hole"); cars[hole].replaceChildren(draw(last));
      return { ok, quiet: true, say: ["trainok"], after: async () => { await wait(500); fx("chug"); train.classList.add("leave"); await wait(1300); } };
    },
  };

  /* ---------- 11. To, bé, dài, ngắn ---------- */
  A.size = {
    name: "To và bé", pic: "f-elephant", tip: "Cho bé xếp giày cả nhà từ bé đến to.",
    lv: [{ of: ["big", "small"], n: 3 }, { of: ["big", "small", "long", "short"], n: 4 }, { of: ["up", "down", "long", "short"], n: 4 }, { of: ["up", "down"], n: 5 }, { of: ["tall", "low"], n: 5 }],
    make: p => { const m = pick(p.of); return { m, n: p.n, id: pick(["f-elephant", "cat", "f-turtle", "f-panda", "f-hedgehog", "f-pig"]), key: m }; },
    async play(c, q) {
      const line = q.m === "long" || q.m === "short", tree = q.m === "tall" || q.m === "low", order = q.m === "up" || q.m === "down";
      const ranks = shuffle(range(1, q.n)), ask = { big: "biggest", small: "smallest", long: "longest", short: "shortest", up: "sizeup", down: "sizedown", tall: "tallest", low: "lowest" }[q.m];
      const seq = order ? (q.m === "up" ? range(1, q.n) : range(1, q.n).reverse()) : [/big|long|tall/.test(q.m) ? q.n : 1];
      let at = 0, first = true, finish;
      const over = new Promise(r => { finish = r; });
      const els = ranks.map((r, i) => {
        const k = .34 + .66 * (r - 1) / (q.n - 1);
        const e = line ? h(`button.stick.k${i}`, { "aria-label": "bút chì", "data-v": r, style: { "--k": k } }, h("i"), h("i"), h("i")) : tree ? h("button.stalk", { "aria-label": "cái cây", "data-v": r, style: { "--k": .42 + .58 * (r - 1) / (q.n - 1) } }, pic("sunflower"), h("i")) : h("button.beast", { "aria-label": "con vật", "data-v": r, style: { "--k": k } }, pic(q.id));
        return tap(e, async () => {
          if (at >= seq.length || e.dataset.n) return;
          if (r !== seq[at]) { first = false; fx("wrong"); e.classList.add("shake"); setTimeout(() => e.classList.remove("shake"), 500); if (await talk(oops()) && at < seq.length) talk(ask); return; }
          at++; fx("count", at); e.classList.add("good"); if (order) e.dataset.n = at;
          if (at >= seq.length) finish(); else talk("n" + at);
        });
      });
      const box = h(line ? "div.sticks" : tree ? "div.stalks" : "div.beasts", {}, els);
      c.stage.append(box); if (!line && !tree) fit(box, q.n, { max: 260, gap: 12 });
      c.foot.className = "foot tracks"; c.foot.replaceChildren(h("div.scale", {}, ...(/big|long|up|tall/.test(q.m) ? ["s", "l"] : ["l", "s"]).map((x, i) => h(`i.bar-${x}${i || order ? ".hot" : ""}`))));
      const one = () => els[ranks.indexOf(seq[at])];
      await c.teach("size", () => [{ vi: ask, el: one, act: () => one().click() }]);
      c.answer = seq;
      if (at < seq.length) c.ask(ask);
      await over; fx("right");
      return { ok: first, say: [] };
    },
  };

  /* ---------- 12. Thêm vào ---------- */
  A.add = {
    name: "Thêm vào", pic: "flower", tip: "Bé có 2 cái kẹo, mẹ cho thêm 1 cái: hỏi bé có tất cả mấy cái.",
    lv: [{ max: 4 }, { max: 6 }, { max: 10 }, { max: 10, bare: true }],
    make: p => { const t = int(2, p.max), a = int(1, t - 1); return { a, b: t - a, bare: p.bare, id: pick(["duck", "chick", "flower", "car"]), key: a + "+" + (t - a) }; },
    async play(c, q) {
      const n = q.a + q.b, g = group(q.id, n, ".join"), eq = equation(q.a, "+", q.b);
      const parts = [g.list.slice(0, q.a), g.list.slice(q.a)].map((l, i) => h("div.part.p" + i, {}, l));
      g.box.replaceChildren(...parts);
      c.stage.append(h("div.scene" + (q.bare ? ".bare" : ""), {}, g.box, eq));
      const pickNum = choose(c, near(n, 3, 1, Math.max(5, Math.min(10, n + 2))), n, { wrong: () => { g.box.parentNode.classList.remove("bare"); return g.demo(); } });
      parts.forEach(p => fit(p, Math.max(q.a, q.b), { max: 110, gap: 6 }));
      const story = async first => {
        if (q.bare) return c.ask(`addq-${q.a}-${q.b}`);
        if (first) parts[1].classList.add("off");
        c.prompt = [`have-${q.id}-${q.a}`, 150, `plus-${q.id}-${q.b}`, 150, "all-" + q.id];
        if (!await talk(`have-${q.id}-${q.a}`, 150)) return parts[1].classList.remove("off");
        parts[1].classList.remove("off");
        if (await talk(`plus-${q.id}-${q.b}`, 200)) await talk("all-" + q.id);
      };
      await c.teach("add", () => [{ vi: "all-" + q.id, say: [`have-${q.id}-${q.a}`, 100, `plus-${q.id}-${q.b}`, 100, "all-" + q.id], el: g.box }, { vi: "g-num", el: c.foot }]);
      story(true);
      const ok = await pickNum; solve(eq, n);
      return { ok, say: [`add-${q.a}-${q.b}`], after: () => { parts[1].classList.remove("off"); g.box.classList.add("cheer"); } };
    },
  };

  /* ---------- 13. Bớt đi ---------- */
  A.sub = {
    name: "Bớt đi", pic: "butterfly", tip: "Đĩa có 5 quả nho, bé ăn 2 quả: hỏi còn mấy quả.",
    lv: [{ max: 4 }, { max: 6 }, { max: 10 }, { max: 10, bare: true }],
    make: p => { const a = int(2, p.max), b = int(1, Math.min(a - 1, 5)); return { a, b, bare: p.bare, id: pick(["balloon", "butterfly", "fish"]), key: a + "-" + b }; },
    async play(c, q) {
      const n = q.a - q.b, g = group(q.id, q.a), eq = equation(q.a, "–", q.b), gone = g.list.slice(n);
      c.stage.append(h("div.scene" + (q.bare ? ".bare" : ""), {}, g.box, eq)); fit(g.box, q.a, { max: 120, gap: 10 });
      const leave = () => { gone.forEach(e => { e.classList.add("left"); e.disabled = true; }); g.list = g.list.slice(0, n); };
      const pickNum = choose(c, near(n, 3, 0, Math.max(4, Math.min(10, q.a))), n, { wrong: () => { g.box.parentNode.classList.remove("bare"); return g.demo(); } });
      if (q.bare) leave();
      const say = [`have-${q.id}-${q.a}`, 150, `away-${q.id}-${q.b}`, 200, "left-" + q.id];
      await c.teach("sub", () => [{ vi: "have-" + q.id + "-" + q.a, el: g.box }, { vi: `away-${q.id}-${q.b}`, el: g.box }, { vi: "g-num", say: ["left-" + q.id, 100, "g-num"], el: c.foot }]);
      (async () => {
        if (q.bare) return c.ask(`subq-${q.a}-${q.b}`);
        c.prompt = say;
        const heard = await talk(`have-${q.id}-${q.a}`, 200);
        leave(); fx("away");
        if (heard && await talk(`away-${q.id}-${q.b}`, 250)) await talk("left-" + q.id);
      })();
      const ok = await pickNum; solve(eq, n);
      return { ok, say: [`sub-${q.a}-${q.b}`], after: () => g.box.classList.add("cheer") };
    },
  };

  /* ---------- 14. Khay trứng: tách, gộp cho đủ 5, đủ 10; và các số từ 11 đến 20 ---------- */
  const tray = (size, full) => { const cells = range(1, size).map(i => h("button.cell", { "aria-label": "ô trứng" }, i <= full ? pic("egg") : null)); return { cells, box: h("div.tray", {}, cells) }; };
  A.ten = {
    name: "Khay trứng", pic: "egg", tip: "Giơ 7 ngón tay rồi hỏi bé cần mấy ngón nữa cho đủ mười.",
    lv: [{ to: 5 }, { to: 10, min: 6 }, { to: 10 }],
    make: p => { const k = int(p.min || 1, p.to - 1); return { to: p.to, k, key: p.to + "/" + k }; },
    async play(c, q) {
      const t = tray(q.to, q.k), eq = equation(q.k, "+", "?", q.to), n = q.to - q.k, empty = t.cells.slice(q.k);
      eq.children[2].className = "num res"; eq.children[4].className = "num";
      c.stage.append(h("div.scene", {}, h("div.trays", {}, t.box), eq)); fit(t.box, q.to, { max: 110, gap: 8, cols: 5 });
      let at = 0;
      const mark = e => { at++; e.dataset.n = at; fx("count", at); };
      const clear = () => { at = 0; empty.forEach(e => { delete e.dataset.n; }); };
      empty.forEach(e => tap(e, () => { if (e.dataset.n) { if (at < n) return; clear(); } mark(e); talk("n" + at); }));
      const pickNum = choose(c, near(n, 3, 1, q.to - 1), n, { wrong: async () => { clear(); if (!await talk("together")) return; for (const e of empty) { mark(e); if (!await talk("n" + at)) return; } } });
      await c.teach("ten", () => [{ vi: "ten" + q.to, el: empty[0], act: () => mark(empty[0]) }, { vi: "g-num", el: c.foot }], clear);
      c.ask("ten" + q.to);
      const ok = await pickNum; solve(eq, n);
      return { ok, say: [`make${q.to}-${q.k}`], after: async () => { for (const e of empty) { delete e.dataset.n; e.replaceChildren(pic("egg")); fx("pop"); await wait(130); } } };
    },
  };
  A.teens = {
    name: "Hai khay trứng", pic: "ui-nest", tip: "Xếp que tính thành bó mười, rồi thêm que lẻ: mười thêm ba là mười ba.",
    lv: [{ min: 11, max: 13 }, { min: 11, max: 16 }, { min: 11, max: 20 }],
    make: p => { const n = int(p.min, p.max); return { n, key: "" + n }; },
    async play(c, q) {
      const a = tray(10, 10), b = tray(10, q.n - 10), eggs = [...a.cells, ...b.cells.slice(0, q.n - 10)];
      const box = h("div.trays.two", {}, a.box, b.box); c.stage.append(box);
      [a, b].forEach(t => fit(t.box, 10, { max: 84, gap: 6, cols: 5 }));
      let at = 0;
      const mark = e => { at++; e.dataset.n = at; fx("count", at); }, clear = () => { at = 0; eggs.forEach(e => { delete e.dataset.n; }); };
      eggs.forEach(e => tap(e, () => { if (e.dataset.n) { if (at < q.n) return; clear(); } mark(e); talk("n" + at); }));
      const pickNum = choose(c, near(q.n, 3, 10, 20), q.n, { wrong: async () => {
        clear(); a.cells.forEach(e => { at++; e.dataset.n = at; }); a.box.classList.add("look");
        const heard = await talk("n10"); a.box.classList.remove("look"); if (!heard) return;
        for (const e of eggs.slice(10)) { mark(e); if (!await talk("n" + at)) return; } } });
      await c.teach("teens", () => [{ vi: "have-egg-10", el: a.box }, { vi: "ask-egg", el: b.box }, { vi: "g-num", el: c.foot }]);
      c.ask("ask-egg");
      return { ok: await pickNum, say: ["teen" + (q.n - 10)], after: () => box.classList.add("cheer") };
    },
  };

  /* ---------- 15. Hộp bí mật: nhìn nhanh biết ngay mấy ---------- */
  A.box = {
    name: "Hộp bí mật", pic: "ui-crate", tip: "Xòe nhanh mấy ngón tay rồi giấu đi, đố bé đoán số.",
    lv: [{ max: 3 }, { max: 5 }, { min: 3, max: 6 }],
    make: p => { const n = int(p.min || 1, p.max); return { n, max: p.max, key: "" + n }; },
    async play(c, q) {
      const g = h("div.items", {}, range(1, q.n).map(() => h("span.thing", {}, pic("bug")))), crate = h("button.crate", { "aria-label": "Mở hộp xem lại" }, g, h("span.lid", {}, h("b.num", {}, "?")));
      c.stage.append(crate); fit(g, Math.max(3, q.n), { max: 120, gap: 14 });
      let n = 0;
      const peek = async ms => { const mine = ++n; crate.classList.add("open"); fx("hop"); await wait(ms); if (mine === n && !crate.dataset.stay) { crate.classList.remove("open"); fx("tap"); } };
      tap(crate, () => { if (!crate.dataset.stay) peek(1800); });
      const pickNum = choose(c, near(q.n, 3, 1, Math.max(4, q.max + 1)), q.n, { wrong: () => peek(2600) });
      await c.teach("box", () => [{ vi: "g-box", el: crate, act: () => peek(1800) }, { vi: "g-num", say: ["boxask"], el: c.foot }]);
      c.prompt = ["boxask"];
      (async () => { if (await talk("box") && c.alive) { peek(1900); await wait(1300); if (!crate.dataset.stay && c.alive) talk("boxask"); } })();
      const ok = await pickNum; crate.dataset.stay = 1; crate.classList.add("open");
      return { ok, say: ["have-bug-" + q.n] };
    },
  };

  /* ---------- 16. Tia số: nhảy tới, nhảy lùi ---------- */
  A.jump = {
    name: "Nhảy đá", pic: "f-frog", tip: "Vẽ các ô số bằng phấn, cho bé nhảy tới 2 ô, nhảy lùi 1 ô.",
    lv: [{ k: 2 }, { k: 3 }, { k: 3, back: true }, { k: 4, back: true }],
    make: p => { const back = !!p.back && Math.random() < .55, k = int(1, p.k), s = back ? int(k + 1, 10) : int(1, 10 - k); return { s, k, back, key: s + (back ? "-" : "+") + k }; },
    async play(c, q) {
      const to = q.back ? q.s - q.k : q.s + q.k, lo = Math.max(1, Math.min(5, Math.min(q.s, to) - int(0, 1))), nums = range(lo, lo + 5), dir = q.back ? -1 : 1;
      let first = true, over = false, finish, busy = false;
      const done = new Promise(r => { finish = r; });
      const stones = nums.map(v => tap(h("button.stone" + (v === q.s ? ".here" : ""), { "aria-label": String(v), "data-v": v }, num(v)), () => go(v))), deck = h("div.deck.stones", {}, stones);
      c.stage.classList.add("river"); c.stage.append(deck);
      const w = walker(deck, stones, q.s - lo);
      const run = async () => { const early = over; for (let i = 1; i <= q.k; i++) { if (!c.alive || over !== early) return; await w.hop(q.s - lo + dir * i); if (over === early) await talk("n" + i); } };
      async function go(v) {
        if (over || !c.alive || v === q.s) return;
        if (v === to) { over = true; fx("right"); stones[v - lo].classList.add("good"); return finish(); }
        if (busy) return;
        first = false; fx("wrong"); busy = true; stones[v - lo].classList.add("shake"); setTimeout(() => stones[v - lo].classList.remove("shake"), 500);
        await talk("together"); await run(); if (over) return; await wait(500); if (over || !c.alive) return; w.put(q.s - lo); busy = false; talk("jump");
      }
      c.foot.className = "foot tracks"; c.foot.replaceChildren(h("div.steps" + (q.back ? ".rev" : ""), {}, range(1, q.k).map(() => icon(q.back ? "back" : "next"))));
      const say = ["at" + q.s, 120, (q.back ? "back" : "fwd") + q.k, 120, "jump"];
      await c.teach("jump", () => [{ vi: "at" + q.s, el: stones[q.s - lo] }, { vi: (q.back ? "back" : "fwd") + q.k, el: c.foot }, { vi: "g-tap", say: ["jump"], el: deck }]);
      c.answer = to; c.ask(...say);
      await done;
      return { ok: first, quiet: true, say: [`${q.back ? "sub" : "add"}-${q.s}-${q.k}`], after: async () => { w.put(q.s - lo); await run(); w.bo.replaceChildren(calf("happy")); } };
    },
  };

  root.Acts = A;
  root.ActKit = { num, dots, near, shape, equation, COLORS, choose, croc, relate, shakeIt };
})(window);
