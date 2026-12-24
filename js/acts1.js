// Các bài cấp "Vào lớp 1", soạn theo phiếu bài tập bé làm hằng ngày. Bé tự tính rồi bấm số, không chọn đáp án có sẵn.
// Cùng khuôn với acts.js: make(p), play(c, q), lv.
(function (root) {
  const { h, pic, wait, int, pick, range, shuffle, tap, fit } = root.Core;
  const { talk, fx } = root.Sound;
  const { icon } = root.Bo;
  const { num, shape, COLORS, choose, croc, relate, shakeIt } = root.ActKit;
  const A = root.Acts;
  const sign = t => h("i", {}, t), minus = "–";
  const value = ([a, op, b]) => op === "+" ? a + b : op ? a - b : a;

  /* ---------- Bàn phím số ---------- */
  // blanks: [{ el, n, ask: [câu đọc] }], điền lần lượt. help(i): gợi ý bằng hình sau khi sai. Trả về số lần sai.
  function entry(c, blanks, { help, onRight } = {}) {
    return new Promise(done => {
      let at = 0, typed = "", miss = 0, here = 0, over = false;
      const same = b => typeof b.n === "string" ? typed === b.n : +typed === b.n;
      const show = () => { blanks[at].el.textContent = typed || "?"; ok.classList.toggle("ready", !!typed); };
      const type = k => { if (over || !c.alive) return; fx("tap"); typed = k === "x" ? "" : typed.length > 2 ? typed : (typed === "0" ? "" : typed) + k; show(); };
      const keys = [1, 2, 3, 4, 5, "x", 6, 7, 8, 9, 0].map(k => tap(h("button.key" + (k === "x" ? ".wipe" : ""), { "aria-label": k === "x" ? "Xóa" : String(k), "data-k": k }, k === "x" ? icon("wipe") : String(k)), () => type(k)));
      const ok = tap(h("button.key.enter", { "aria-label": "Xong" }, icon("check")), check);
      const signs = ["+", minus].map(k => tap(h("button.key.signkey", { "aria-label": k === "+" ? "cộng" : "trừ", "data-k": k }, k), () => { if (over || !c.alive || typeof blanks[at].n !== "string") return; typed = k; show(); check(); }));
      const lay = () => { const s = typeof blanks[at].n === "string"; if (c.foot.dataset.kind === (s ? "sign" : "num")) return; c.foot.dataset.kind = s ? "sign" : "num"; c.foot.className = "foot pad" + (s ? " two" : ""); c.foot.replaceChildren(...(s ? signs : [...keys, ok])); };
      function focus() {
        here = 0; typed = ""; lay();
        blanks.forEach((b, i) => b.el.classList.toggle("on", i === at));
        const row = blanks[at].el.closest(".line"); if (row) row.parentNode.querySelectorAll(".line").forEach(r => r.classList.toggle("now", r === row));
        c.answer = blanks[at].n; c.slot = at; show();
      }
      async function check() {
        if (over || !c.alive || !typed) return;
        const b = blanks[at], i = at;
        if (same(b)) {
          [...keys, ...signs].forEach(k => k.classList.remove("hint")); b.el.classList.remove("on"); b.el.classList.add("got"); fx("right");
          if (onRight) onRight(i);
          if (++at >= blanks.length) { over = true; c.answer = c.slot = undefined; delete c.foot.dataset.kind; return done(miss); }
          focus();
          const next = blanks[at].ask; if (next) { c.prompt = next; talk(150, ...next); } else if (typeof b.n === "number") talk("n" + b.n);
          return;
        }
        miss++; here++; fx("wrong"); shakeIt(b.el); typed = ""; show();
        if (help) help(i);
        if (here > 1) for (const d of new Set(String(b.n))) [...keys, ...signs].find(k => k.dataset.k === d).classList.add("hint");
        if (await talk(pick(["no1", "no2"]), 150) && !over && at === i) talk(...(b.ask || c.prompt));
      }
      delete c.foot.dataset.kind; focus();
    });
  }
  const blank = () => h("b.num.blank", {}, "?");

  // Que tính: mỗi bó mười que, còn lại là que lẻ
  const stick = (x, i) => `<rect x="${x}" y="4" width="5" height="62" rx="2.500" fill="${COLORS[i % 4]}"/>`;
  const sticks = n => h("div.rods", { "aria-hidden": "true" }, range(1, Math.floor(n / 10)).map(() => h("span.bunch", { html: `<svg viewBox="0 0 64 70">${range(0, 9).map(i => stick(2 + i * 6, i)).join("")}<rect x="0" y="28" width="64" height="11" rx="5" fill="#24135c"/></svg>` })), n % 10 ? h("span.loose", { html: `<svg viewBox="0 0 ${(n % 10) * 13} 70">${range(0, n % 10 - 1).map(i => stick(4 + i * 13, i)).join("")}</svg>`, style: { "--k": n % 10 } }) : null);
  // Hình gợi ý cho phép tính: từng hàng mười chấm. Cộng: chấm đỏ thêm vào; trừ: chấm bị gạch đi.
  function picture([a, op, b], hide) {
    const n = op === "+" ? a + b : a;
    if (n > 20) return h("div.beads.bundles", {}, sticks(a), sign(op), sticks(b));
    return h("div.beads", {}, range(1, n).map(i => h("i" + (op === "+" ? (i > a ? hide ? ".ask" : ".more" : "") : i > a - b ? ".cut" : ""))));
  }
  const helper = (c, sum, hide) => { const old = c.stage.querySelector(".beads"), p = picture(sum, hide); if (old) old.replaceWith(p); else c.stage.querySelector(".lines, .column").after(p); };
  const askOf = ([a, op, b]) => { const id = `${op === "+" ? "addq" : "subq"}-${a}-${b}`; return root.LINES[id] ? [id] : ["n" + a, (op === "+" ? "plus" : "minus") + b]; };

  // Soạn một phép tính theo mức:
  //   op: "+", "-", "+-"; max: tổng (hoặc số bị trừ) lớn nhất; teen: dạng 12 + 3, 15 - 2 không nhớ; carry: 9 + 2, 8 + 3
  function sum(p) {
    const op = p.op === "+-" ? pick(["+", minus]) : p.op === "-" ? minus : "+";
    if (p.two) { // số có hai chữ số, không nhớ: 1 là 30 + 40; 2 là 35 + 2; 3 là 24 + 13
      const k = int(p.min2 || 1, p.two), t = int(2, 9), u = k > 1 ? int(1, 8) : 0, b = k === 2 ? int(1, 9 - u) : 10 * int(1, t - 1) + (k === 3 ? int(0, 9 - u) : 0), a = k === 2 ? 10 * t + u : 10 * (t - Math.floor(b / 10)) + u;
      return op === "+" ? [a, op, b] : [a + b, op, b];
    }
    if (p.big && op === minus) { const a = int(11, 20), b = 10 + int(0, a % 10 || (a === 20 ? 0 : 0)); return [a, op, b]; }
    if (p.teen && (!p.mix || Math.random() < .6)) {
      const t = int(p.ten ? 0 : 1, p.ten || 8), b = op === "+" ? int(p.ten ? 0 : 1, 9 - t) : int(1, t);
      return [10 + t, op, b];
    }
    if (p.carry && Math.random() < .5) { const b = int(2, 3); return [int(11 - b, 9), "+", b]; }
    const zero = p.zero && Math.random() < .15;
    if (op === "+") { const t = int(p.min || 3, p.max), b = zero ? 0 : int(1, t - 1); return shuffle([0, 1])[0] || !zero ? [t - b, "+", b] : [0, "+", t]; }
    const a = int(p.min || 3, p.max); return [a, minus, zero ? pick([0, a]) : int(1, a - 1)];
  }
  // k phép tính khác nhau
  function several(k, make) { const out = [], seen = new Set(); for (let t = 0; out.length < k && t < 60; t++) { const s = make(), id = s.join(); if (!seen.has(id) || t > 50) { seen.add(id); out.push(s); } } return out; }

  /* ---------- Tính ---------- */
  A.calc = {
    name: "Tính nhẩm", pic: "ui-calc", icon: () => h("b.num.word", {}, "5+3"), tip: "Mỗi ngày hỏi miệng 5 phép tính lúc đi đường, khoảng 2 phút là đủ.",
    lv: [{ op: "+", max: 7 }, { op: "+", max: 10, zero: true }, { op: "-", max: 10, zero: true }, { op: "+-", max: 10, zero: true }, { op: "+", max: 10, teen: true, ten: 1 }, { op: "+-", max: 10, teen: true, mix: true, carry: true }, { op: "+-", two: 1 }, { op: "+-", two: 2 }, { op: "+-", two: 3 }],
    make: p => { const list = several(3, () => sum(p)); return { list, key: list.join("|") }; },
    async play(c, q) {
      const boxes = q.list.map(blank);
      c.stage.append(h("div.lines", {}, q.list.map(([a, op, b], i) => h("div.line", {}, num(a), sign(op), num(b), sign("="), boxes[i]))));
      const over = entry(c, q.list.map((s, i) => ({ el: boxes[i], n: value(s), ask: askOf(s) })), { help: i => helper(c, q.list[i]), onRight: () => { const b = c.stage.querySelector(".beads"); if (b) b.remove(); } });
      await c.teach("calc", () => [{ vi: "calc", el: c.stage.querySelector(".line") }, { vi: "g-key", el: c.foot }]);
      c.ask(...askOf(q.list[0]));
      return { ok: await over === 0, say: [] };
    },
  };

  /* ---------- Điền số còn thiếu: 1 + □ = 5, □ + 2 = 6, 7 – □ = 3 ---------- */
  A.fill = {
    name: "Số bị giấu", pic: "ui-fill", icon: () => h("b.num.word", {}, "4+?"), tip: "Giấu mấy viên bi trong tay: có 8 viên, thấy 5, hỏi bé tay mẹ giấu mấy viên.",
    lv: [{ max: 6 }, { max: 10 }, { max: 10, left: true }, { max: 10, left: true, sub: true }],
    make: p => {
      const list = several(3, () => { const t = int(4, p.max), a = int(p.max > 6 ? 0 : 1, t - 1), k = p.sub && Math.random() < .5 ? "sub" : p.left && Math.random() < .5 ? "left" : "right"; return [k, a, t - a, t]; });
      return { list, key: list.join("|") };
    },
    async play(c, q) {
      const boxes = q.list.map(blank);
      const row = ([k, a, b, t], x) => k === "right" ? [num(a), sign("+"), x, sign("="), num(t)] : k === "left" ? [x, sign("+"), num(b), sign("="), num(t)] : [num(t), sign(minus), x, sign("="), num(a)];
      const ask = ([k, a, b, t]) => k === "right" ? [`fill-${a}-${t}`] : k === "left" ? [`fillr-${b}-${t}`] : ["fillnum"];
      const n = ([k, a, b]) => k === "left" ? a : b;
      c.stage.append(h("div.lines", {}, q.list.map((s, i) => h("div.line", {}, row(s, boxes[i])))));
      const over = entry(c, q.list.map((s, i) => ({ el: boxes[i], n: n(s), ask: ask(s) })), {
        help: i => { const [k, a, b, t] = q.list[i]; helper(c, k === "sub" ? [t, minus, b] : k === "left" ? [b, "+", a] : [a, "+", b], true); }, onRight: () => { const b = c.stage.querySelector(".beads"); if (b) b.remove(); } });
      await c.teach("fill", () => [{ vi: "fillnum", el: boxes[0] }, { vi: "g-key", el: c.foot }]);
      c.ask(...ask(q.list[0]));
      return { ok: await over === 0, say: [] };
    },
  };

  /* ---------- Tính dọc: 12 + 3 ---------- */
  A.column = {
    name: "Tính dọc", pic: "ui-col", icon: () => h("span.colicon", {}, h("b.num", {}, "12"), h("b.num", {}, "+3")), tip: "Cho bé đặt tính trên giấy ô ly: hàng đơn vị thẳng nhau, tính từ phải sang trái.",
    lv: [{ op: "+" }, { op: "-" }, { op: "-", big: true }, { op: "+-" }, { op: "+-", two: 3 }],
    make: p => { const s = p.two ? sum({ op: p.op, two: 3, min2: 3 }) : sum({ op: p.op, teen: true, big: p.big && Math.random() < .65 }); return { s, key: s.join("") }; },
    async play(c, q) {
      const [a, op, b] = q.s, r = value(q.s), u = blank(), t = blank(), ta = Math.floor(a / 10), tb = Math.floor(b / 10), tr = Math.floor(r / 10);
      c.stage.append(h("div.column", {}, h("span"), num(ta), num(a % 10), h("i", {}, op), tb ? num(tb) : h("span"), num(b % 10), h("hr"), h("span"), tr ? t : h("span"), u));
      const first = askOf([a % 10, op, b % 10]);
      const over = entry(c, [{ el: u, n: r % 10, ask: first }, tr && { el: t, n: tr, ask: tb ? askOf([ta, op, tb]) : ["coldown"] }].filter(Boolean), { help: i => { if (!i && a % 10) helper(c, [a % 10, op, b % 10]); } });
      t.textContent = "";
      const intro = op === "+" ? "coladd" : "colsub";
      await c.teach("column", () => [{ vi: intro, el: u }, { vi: "g-key", el: c.foot }]);
      c.ask(intro, 100, ...first);
      const miss = await over, beads = c.stage.querySelector(".beads"); if (beads) beads.remove();
      return { ok: miss === 0, say: ["n" + r] };
    },
  };

  /* ---------- Nhìn hình viết phép tính ---------- */
  A.write = {
    name: "Viết phép tính", pic: "apple", tip: "Bày 5 quả cam và 2 quả táo, nhờ bé viết phép tính ra giấy.",
    lv: [{ max: 7 }, { max: 10 }, { max: 10, sub: true, sign: true }],
    make: p => { const t = int(4, p.max), a = int(1, t - 1), sub = !!p.sub && Math.random() < .6; return { a: sub ? t : a, b: sub ? t - a : t - a, sub, sign: !!p.sign, id: pick(["apple", "berry", "cookie", "carrot", "mango", "egg"]), key: t + "/" + a + sub }; },
    async play(c, q) {
      const r = q.sub ? q.a - q.b : q.a + q.b, x = [blank(), blank(), blank()], op = q.sub ? minus : "+", s = blank();
      const heap = (n, cut = 0) => { const g = h("div.part", {}, range(1, n).map(i => h("span.thing" + (i > n - cut ? ".eaten" : ""), {}, pic(q.id)))); return g; };
      const heaps = q.sub ? [heap(q.a, q.b)] : [heap(q.a), heap(q.b)];
      c.stage.append(h("div.scene", {}, h("div.items.join.still", {}, heaps[0], heaps[1] && h("b.and", {}, "và"), heaps[1]), h("div.eq.wide", {}, x[0], q.sign ? s : sign(op), x[1], sign("="), x[2])));
      heaps.forEach(e => fit(e, q.sub ? q.a : Math.max(q.a, q.b), { max: 100, gap: 6 }));
      const count = i => { const g = q.sub ? heaps[0] : heaps[i] || null; const l = g ? [...g.children].filter(e => !q.sub || (i === 0 || (i === 1 ? e.classList.contains("eaten") : !e.classList.contains("eaten")))) : [...c.stage.querySelectorAll(".thing")]; c.stage.querySelectorAll(".thing").forEach(e => { delete e.dataset.n; }); l.forEach((e, k) => { e.dataset.n = k + 1; }); };
      const over = entry(c, q.sign ? [{ el: x[0], n: q.a }, { el: s, n: op, ask: ["g-sign"] }, { el: x[1], n: q.b }, { el: x[2], n: r }] : [q.a, q.b, r].map((n, i) => ({ el: x[i], n })), { help: i => { const k = q.sign ? [0, -1, 1, 2][i] : i; if (k >= 0) count(k); }, onRight: () => c.stage.querySelectorAll(".thing").forEach(e => { delete e.dataset.n; }) });
      await c.teach("write", () => [{ vi: "write", el: c.stage.querySelector(".items") }, { vi: "g-key", el: c.foot }]);
      c.ask("write");
      return { ok: await over === 0, say: [`${q.sub ? "sub" : "add"}-${q.a}-${q.b}`] };
    },
  };

  /* ---------- Tách số ---------- */
  A.bond = {
    name: "Tách số", pic: "ui-bond", icon: () => h("span.bondicon", { html: '<svg viewBox="0 0 100 80"><path d="M25 22L50 60 75 22" stroke="#24135c" stroke-width="5" fill="none"/><circle cx="25" cy="20" r="17" fill="#2f7de1"/><circle cx="75" cy="20" r="17" fill="#f0533f"/><circle cx="50" cy="60" r="19" fill="#f5a400"/></svg>' }), tip: "Lấy 8 hạt đậu, chia ra hai tay, đọc: tám gồm năm và ba. Đổi cách chia rồi đọc lại.",
    lv: [{ max: 7, pics: true, all: true }, { max: 10, pics: true, all: true, split: true }, { max: 10 }],
    make: p => { const n = int(4, p.max), a = int(1, n - 1); return { n, a, b: n - a, pics: p.pics, split: !!p.split, open: p.split ? [2, 0, 1] : p.all ? [0, 1, 2] : [pick([0, 1, 2])], kinds: shuffle(["triangle", "heart", "circle", "star"]).slice(0, 2), key: n + "/" + a }; },
    async play(c, q) {
      const v = [q.a, q.b, q.n], cell = v.map((n, i) => q.open.includes(i) ? blank() : num(n)), dye = [COLORS[3], COLORS[1]];
      const forms = i => i === 2 ? [...forms(0), ...forms(1)] : range(1, v[i]).map(() => shape(q.kinds[i], dye[i]));
      const node = i => h(`div.node.n${i}`, {}, h("div.few", {}, q.pics ? forms(i) : []), h("div.slot", {}, cell[i]));
      const tree = h("div.tree" + (q.pics ? "" : ".bare") + (q.split ? ".split" : ""), {}, h("div.pair", {}, node(0), node(1)), h("div.arms", { html: '<svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M25 0L50 20 75 0" vector-effect="non-scaling-stroke"/></svg>' }), node(2));
      c.stage.append(tree);
      const over = entry(c, q.open.map(i => ({ el: cell[i], n: v[i] })), { help: () => { if (q.pics) return; q.pics = true; tree.classList.remove("bare"); [0, 1, 2].forEach(i => tree.querySelector(`.n${i} .few`).append(...forms(i))); } });
      await c.teach("bond", () => [{ vi: q.split ? "split" : "bond", el: tree }, { vi: "g-key", el: c.foot }]);
      c.ask(q.split ? "split" : "bond");
      return { ok: await over === 0, say: [`bond-${q.n}-${q.a}`] };
    },
  };

  /* ---------- So sánh hai phép tính ---------- */
  A.expr = {
    name: "So sánh phép tính", pic: "croc", tip: "Viết 5 + 3 và 6 lên giấy, nhờ bé tính nhẩm rồi điền dấu.",
    lv: [{ op: "+", max: 9 }, { op: "+-", max: 10 }, { op: "+", max: 9, two: true }, { op: "+-", max: 10, two: true, teen: true }],
    make: p => {
      const one = () => p.teen && Math.random() < .3 ? sum({ op: "+", teen: true }) : sum({ op: p.op, max: p.max, zero: true });
      const l = one(), v = value(l), near = Math.max(0, Math.min(20, v + pick([0, 0, -1, 1, 2, -2])));
      let r = [near];
      if (p.two) for (let t = 0; t < 40; t++) { r = one(); if (r.join() !== l.join() && Math.abs(value(r) - v) <= 3) break; }
      const pair = !p.two && Math.random() < .3 ? [r, l] : [l, r];
      return { pair, key: pair.join("?") };
    },
    async play(c, q) {
      const [x, y] = q.pair.map(value), ans = x > y ? ">" : x < y ? "<" : "=", gap = h("span.gap", {}, "?");
      const side = s => h("div.expr", {}, h("div.sum", {}, num(s[0]), s[1] && sign(s[1]), s[1] && num(s[2])), h("b.num.val", {}, s[1] ? "= " + value(s) : ""));
      c.stage.append(h("div.versus.long", {}, side(q.pair[0]), gap, side(q.pair[1])));
      const over = choose(c, [">", "=", "<"], ans, { show: croc, cls: ".sig", wrong: () => { c.stage.querySelector(".versus").classList.add("open"); talk("n" + x, 200, "n" + y, 200, "expr2"); } });
      await c.teach("expr", () => [{ vi: "expr", el: c.stage.querySelector(".versus") }, { vi: "g-pick", el: c.foot }]);
      c.ask("expr2");
      const ok = await over; gap.replaceChildren(croc(ans)); gap.classList.add("got"); c.stage.querySelector(".versus").classList.add("open");
      return { ok, say: relate(x, y) };
    },
  };

  /* ---------- Khoanh số lớn nhất, nhỏ nhất ---------- */
  A.minmax = {
    name: "Khoanh số", pic: "ui-ring", icon: () => h("span.ringed.found", {}, num(15), loop()), tip: "Xem lịch, hỏi bé trong các ngày 8, 12, 19 thì số nào lớn nhất.",
    lv: [{ max: 12, k: 4 }, { max: 20, k: 5 }, { max: 20, k: 6 }, { max: 99, k: 6 }],
    make: p => { const list = shuffle(range(p.max > 12 ? 3 : 0, p.max)).slice(0, p.k), big = Math.random() < .5; return { list, big, key: list.join() }; },
    async play(c, q) {
      const n = Math[q.big ? "max" : "min"](...q.list), say = q.big ? "max" : "min";
      let first = true, over = false, finish; const end = new Promise(r => { finish = r; });
      const cards = q.list.map((v, i) => { const e = h("button.ringed", { "aria-label": String(v), "data-v": v, style: { "--r": (i % 3 - 1) * 4 + "deg" } }, num(v), loop()); return tap(e, () => {
        if (over) return;
        if (v === n) { over = true; fx("right"); e.classList.add("found"); return finish(); }
        first = false; fx("wrong"); shakeIt(e); e.classList.add("dim"); talk((root.LINES["num" + v] ? "num" : "n") + v, 120, "no2", 100, say); }); });
      const box = h("div.items.rings", {}, cards); c.stage.append(box); fit(box, q.list.length, { max: 150, gap: 18 });
      c.foot.className = "foot tracks"; c.foot.replaceChildren(h("div.scale", {}, ...(q.big ? ["s", "l"] : ["l", "s"]).map((x, i) => h(`i.bar-${x}${i ? ".hot" : ""}`))));
      const right = cards[q.list.indexOf(n)];
      await c.teach("minmax", () => [{ vi: say, el: right, act: () => right.click() }]);
      c.answer = n; if (!over) c.ask(say);
      await end;
      return { ok: first, say: [(root.LINES["num" + n] ? "num" : "n") + n] };
    },
  };
  function loop() { return h("span.loop", { html: '<svg viewBox="0 0 100 100"><path d="M62 9C30 2 6 24 8 52c2 28 28 42 52 38 26-4 36-30 30-50C85 20 66 8 44 12" fill="none" stroke="#f0533f" stroke-width="6" stroke-linecap="round"/></svg>' }); }

  /* ---------- Xếp số theo thứ tự ---------- */
  A.order = {
    name: "Xếp số", pic: "ui-stairs", icon: () => h("span.stairicon", {}, [1, 2, 3, 4].map(() => h("i"))), tip: "Viết 6 số lên giấy nhớ, cho bé xếp từ bé đến lớn rồi ngược lại.",
    lv: [{ max: 10, k: 5 }, { max: 20, k: 5, down: true }, { max: 20, k: 6, down: true }, { max: 99, k: 6, down: true }],
    make: p => { const list = shuffle(range(0, p.max)).slice(0, p.k); return { list, down: !!p.down && Math.random() < .5, key: list.join() }; },
    async play(c, q) {
      const seq = [...q.list].sort((a, b) => q.down ? b - a : a - b), k = seq.length, say = q.down ? "desc" : "asc";
      if (q.list.join() === seq.join()) q.list.reverse();
      let at = 0, miss = 0, finish; const end = new Promise(r => { finish = r; });
      const steps = seq.map((_, i) => h("div.step", { style: { "--up": ((q.down ? k - 1 - i : i) + 1) / k } }, h("b.num", {}, ""), h("i")));
      c.stage.append(h("div.stairs", {}, steps));
      const mark = () => steps.forEach((s, i) => s.classList.toggle("on", i === at)); mark();
      const cards = q.list.map(v => { const e = h("button.key.card6", { "aria-label": String(v), "data-v": v }, String(v)); return tap(e, async () => {
        if (at >= k || e.classList.contains("used")) return;
        if (v !== seq[at]) { miss++; fx("wrong"); shakeIt(e); const was = at; if (miss > 2) cards.find(x => +x.dataset.v === seq[at]).classList.add("hint"); if (await talk(pick(["no1", "no2"])) && at === was) talk(say + "no"); return; }
        e.classList.remove("hint"); e.classList.add("used"); e.disabled = true; steps[at].firstChild.textContent = v; steps[at].classList.add("got"); at++; mark(); fx("count", at);
        if (at === k) finish(); else talk("n" + v); }); });
      c.foot.className = "foot pad six"; c.foot.replaceChildren(...cards);
      const one = () => cards.find(e => +e.dataset.v === seq[at]);
      await c.teach("order", () => [{ vi: say, el: c.stage.querySelector(".stairs") }, { vi: say + "no", el: one, act: () => one().click() }]);
      c.answer = seq; if (at < k) c.ask(say);
      await end; fx("right");
      return { ok: miss === 0, quiet: true, say: [], after: async () => { for (let i = 0; i < k && c.alive; i++) { steps[i].classList.add("hop"); await talk("n" + seq[i]); } } };
    },
  };

  /* ---------- Đo và vẽ đoạn thẳng ---------- */
  A.measure = {
    name: "Thước kẻ", pic: "ui-ruler", icon: () => h("span.rulericon", {}, range(0, 5).map(() => h("i"))), tip: "Đưa bé cây thước thật, nhờ bé đo cục tẩy, cây bút chì dài mấy xăng-ti-mét.",
    lv: [{ max: 8 }, { max: 12 }, { max: 12, read: true }],
    make: p => { const n = int(2, p.max), read = !!p.read && Math.random() < .5; return { n, read, key: n + (read ? "r" : "") }; },
    async play(c, q) {
      const U = 40, W = 13 * U, X = v => 20 + v * U;
      const box = h("div.meter" + (q.read ? ".reading" : ""), { html: `<svg viewBox="0 0 ${W} 190"><rect x="0" y="92" width="${W}" height="78" rx="10" fill="#ffd95e"/><rect x="0" y="162" width="${W}" height="10" rx="5" fill="#d9a21b"/>${range(0, 12).map(v => `<path d="M${X(v)} 92v28${v < 12 ? `M${X(v + .5)} 92v16` : ""}" stroke="#7a5408" stroke-width="3"/><text x="${X(v)}" y="149" class="rn" data-v="${v}">${v}</text>`).join("")}<path class="seg" stroke-width="9" stroke-linecap="round"/><circle class="pa" cx="${X(0)}" cy="62" r="9"/><circle class="pb" cy="62" r="9"/><text x="${X(0)}" y="36" class="pt">A</text><text class="pt tb" y="36">B</text></svg>` });
      const svg = box.firstChild, $ = s => svg.querySelector(s);
      let at = 0;
      const put = v => { at = v; $(".seg").setAttribute("d", `M${X(0)} 62H${X(v)}`); $(".pb").setAttribute("cx", X(v)); $(".tb").setAttribute("x", X(v)); for (const e of [$(".pb"), $(".tb"), $(".seg")]) e.style.display = v ? "" : "none"; };
      c.stage.append(box);
      if (q.read) {
        const x = blank(); box.append(h("div.eq.wide", {}, x, h("span.cm", {}, "cm"))); put(q.n);
        const over = entry(c, [{ el: x, n: q.n, ask: ["lenask"] }], { help: () => svg.classList.add("tip") });
        await c.teach("lenread", () => [{ vi: "lenask", el: svg }, { vi: "g-key", el: c.foot }]);
        c.ask("lenask");
        return { ok: await over === 0, say: ["len" + q.n] };
      }
      put(0);
      const ok = h("button.done", { "aria-label": "Xong" }, icon("check")), want = h("div.wanted.long", {}, num(q.n), h("span.cm", {}, "cm"));
      c.foot.className = "foot tracks"; c.foot.replaceChildren(want, ok);
      let down = false, over = false, first = true;
      const drag = e => { if (!down || over) return; e.preventDefault(); const r = svg.getBoundingClientRect(), v = Math.max(0, Math.min(12, Math.round(((e.clientX - r.left) / r.width * W - 20) / U))); if (v !== at) { put(v); fx("tap"); } ok.classList.toggle("ready", v > 0); };
      box.addEventListener("pointerdown", e => { down = true; try { box.setPointerCapture(e.pointerId); } catch (x) { /* máy cũ */ } drag(e); }); box.addEventListener("pointermove", drag);
      for (const n of ["pointerup", "pointercancel"]) box.addEventListener(n, () => { down = false; });
      await c.teach("measure", () => [{ vi: "g-draw", say: ["draw" + q.n, 150, "g-draw"], el: () => svg.querySelector(`.rn[data-v="${q.n}"]`), act: () => { put(q.n); ok.classList.add("ready"); } }, { vi: "g-done", el: ok }]);
      c.answer = q.n; c.ask("draw" + q.n);
      await new Promise(end => tap(ok, async () => {
        if (over || !c.alive || !at) return;
        if (at === q.n) { over = true; return end(); }
        first = false; fx("wrong"); shakeIt(ok); await talk("len" + at, 150, "draw" + q.n);
      }));
      fx("right"); svg.classList.add("got"); ok.disabled = true;
      return { ok: first, say: ["len" + q.n] };
    },
  };

  /* ---------- Nối phép tính với kết quả ---------- */
  A.match = {
    name: "Nối đúng", pic: "f-monkey", tip: "Viết 4 phép tính và 4 kết quả ra hai cột, cho bé kẻ đường nối.",
    lv: [{ op: "+", max: 8 }, { op: "+-", max: 10 }, { op: "+-", max: 10, teen: true, mix: true }],
    make: p => {
      const list = [], seen = new Set(); while (list.length < 4) { const s = sum({ min: 4, ...p }), v = value(s); if (!seen.has(v)) { seen.add(v); list.push(s); } }
      return { list, res: shuffle([...seen]), who: pick(["monkey", "frog"]), key: list.join("|") };
    },
    async play(c, q) {
      const svg = h("div.wires", { html: '<svg></svg>' }), dye = [COLORS[1], COLORS[3], COLORS[0], COLORS[2]];
      let on = 0, left = 4, miss = 0, finish; const end = new Promise(r => { finish = r; }), done = new Set();
      const tops = q.list.map((s, i) => tap(h("button.mate", { "aria-label": s.join(" "), "data-v": value(s) }, pic("f-" + q.who), h("span.tag", {}, num(s[0]), sign(s[1]), num(s[2]))), () => { if (!done.has(i)) { choosePal(i); talk(...askOf(s)); } }));
      const choosePal = i => { on = i; c.answer = value(q.list[i]); c.prompt = askOf(q.list[i]); tops.forEach((e, k) => e.classList.toggle("on", k === i)); };
      const lows = q.res.map(v => { const e = h("button.goal." + q.who, { "aria-label": String(v), "data-v": v }, q.who === "monkey" && pic("banana"), num(v)); return tap(e, async () => {
        if (!left || e.classList.contains("used") || done.has(on)) return;
        const s = q.list[on];
        if (v !== value(s)) { miss++; fx("wrong"); shakeIt(e); const was = on; if (await talk("matchno") && was === on && left) talk(...askOf(s)); return; }
        fx("right"); done.add(on); e.classList.add("used"); tops[on].classList.add("used"); wire(tops[on], e, dye[on]); left--;
        if (!left) return finish();
        const next = [1, 2, 3].map(k => (on + k) % 4).find(k => !done.has(k)); choosePal(next); talk(150, ...askOf(q.list[next])); }); });
      const wire = (a, b, col) => { const o = svg.getBoundingClientRect(), p = a.getBoundingClientRect(), r = b.getBoundingClientRect(), x1 = p.left + p.width / 2 - o.left, y1 = p.bottom - o.top - 4, x2 = r.left + r.width / 2 - o.left, y2 = r.top - o.top + 6;
        svg.firstChild.insertAdjacentHTML("beforeend", `<path pathLength="1" d="M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}" stroke="${col}"/>`); };
      c.stage.append(h("div.matching", {}, svg, h("div.mates", {}, tops), h("div.goals", {}, lows))); choosePal(0); c.answer = undefined;
      c.foot.className = "foot tracks"; c.foot.replaceChildren(h("span"));
      const goal = () => lows.find(e => +e.dataset.v === value(q.list[on]));
      await c.teach("match", () => [{ vi: "matchtap", el: tops[0], act: () => tops[0].click() }, { vi: "match", el: goal, act: () => goal().click() }]);
      if (left) { choosePal(on); if (done.size) c.ask(...c.prompt); else c.ask("match", 100, ...askOf(q.list[on])); }
      await end; c.answer = undefined;
      return { ok: miss === 0, say: [] };
    },
  };

  /* ---------- Nhà số: mỗi tầng cộng lại bằng số trên mái ---------- */
  A.house = {
    name: "Nhà số", pic: "house", tip: "Vẽ ngôi nhà mái ghi số 8, nhờ bé nghĩ ra mỗi tầng một phép cộng bằng 8.",
    lv: [{ max: 7, min: 5 }, { max: 10, min: 6 }, { max: 10, min: 7, left: true }],
    make: p => { const n = int(p.min || 5, p.max); return { n, list: shuffle(range(p.left ? 0 : 1, n - 1)).slice(0, 4).map((a, i) => [a, n - a, !!p.left && i % 2 === 1]), key: String(n) }; },
    async play(c, q) {
      const x = q.list.map((_, i) => i ? blank() : num(q.list[0][1])), rest = q.list.slice(1);
      const row = ([a, b, left], i) => h("div.line.floor", {}, left && i ? x[i] : num(a), sign("+"), left && i ? num(b) : x[i]);
      const ask = ([a, b, left]) => left ? [`fillr-${b}-${q.n}`] : [`fill-${a}-${q.n}`];
      c.stage.append(h("div.tower", {}, h("div.roof", {}, num(q.n)), h("div.lines", {}, q.list.map(row))));
      const over = entry(c, rest.map((s, i) => ({ el: x[i + 1], n: s[2] ? s[0] : s[1], ask: ask(s) })), { help: i => { const [a, b, left] = rest[i], old = c.stage.querySelector(".beads"), p = picture(left ? [b, "+", a] : [a, "+", b], true); if (old) old.replaceWith(p); else c.stage.append(p); }, onRight: () => { const b = c.stage.querySelector(".beads"); if (b) b.remove(); } });
      await c.teach("house", () => [{ vi: "house", el: c.stage.querySelector(".tower") }, { vi: "g-key", el: c.foot }]);
      c.ask(...ask(rest[0]));
      return { ok: await over === 0, say: [] };
    },
  };

  /* ---------- Hai dấu: 4 + 1 – 3 (đề lấy từ các câu đã có tiếng) ---------- */
  A.trio = {
    name: "Hai dấu", pic: "ui-trio", icon: () => h("b.num.word", {}, "4+1–3"), tip: "Kể thành chuyện: có 4 cái kẹo, mẹ cho thêm 1, bé ăn 3, còn mấy cái?",
    lv: [{ of: [1] }, { of: [1, 2] }, { of: [2] }, { of: [3] }],
    make: p => { const list = shuffle(Object.keys(root.LINES).filter(k => k.startsWith("trio-") && p.of.includes(+k[5]))).slice(0, 2); return { list, key: list.join() }; },
    async play(c, q) {
      const sums = q.list.map(id => { const m = id.slice(7).match(/(\d+)([pm])(\d+)([pm])(\d+)/), o = s => s === "p" ? "+" : minus, a = +m[1], b = +m[3], d = +m[5], mid = value([a, o(m[2]), b]); return { t: [a, o(m[2]), b, o(m[4]), d], mid, n: value([mid, o(m[4]), d]) }; });
      const x = sums.map(blank);
      c.stage.append(h("div.lines", {}, sums.map((s, i) => h("div.line.three", {}, h("span.first", {}, num(s.t[0]), sign(s.t[1]), num(s.t[2]), h("em", {}, s.mid)), sign(s.t[3]), num(s.t[4]), sign("="), x[i]))));
      const over = entry(c, sums.map((s, i) => ({ el: x[i], n: s.n, ask: [q.list[i]] })), { help: i => c.stage.querySelectorAll(".line")[i].classList.add("half") });
      await c.teach("trio", () => [{ vi: "trio", el: c.stage.querySelector(".line") }, { vi: "g-key", el: c.foot }]);
      c.ask(q.list[0]);
      return { ok: await over === 0, say: [] };
    },
  };

  /* ---------- Toán có lời văn ---------- */
  A.story = {
    name: "Toán đố", pic: "duck", tip: "Đố bé bằng chuyện thật trong nhà: có 6 quả trứng, mẹ rán 2 quả, còn mấy quả?",
    lv: [{ op: "p" }, { op: "m" }, { op: "pm" }],
    make: p => { const id = pick(Object.keys(root.LINES).filter(k => k.startsWith("story-") && p.op.includes(k[6]))), [, op, what, a, b] = id.split("-"); return { id, sub: op === "m", what, a: +a, b: +b, key: id }; },
    async play(c, q) {
      const r = q.sub ? q.a - q.b : q.a + q.b, op = q.sub ? minus : "+", x = range(0, 3).map(blank);
      let text = root.LINES[q.id], from = 0; for (const n of [q.a, q.b]) { const w = ` ${root.LINES["n" + n].toLowerCase().replace(/[.!]/g, "")} `, at = text.indexOf(w, from); if (at > 0) { text = text.slice(0, at) + ` ${n} ` + text.slice(at + w.length); from = at; } }
      // Hình: nhóm đang có và nhóm bơi tới, hoặc nhóm bay đi
      const thing = k => h("span.thing" + k, {}, pic(q.what)), box = h("div.items.join.still.tale" + (q.sub ? ".leave" : ".come"), {}, h("div.part.pond", {}, range(1, q.sub ? r : q.a).map(() => thing(""))), h("div.part.move", {}, range(1, q.b).map(() => thing(".goer"))));
      c.stage.append(h("div.scene", {}, h("p.telling", {}, text), box, h("div.eq.wide", {}, x[0], x[1], x[2], sign("="), x[3])));
      box.querySelectorAll(".part").forEach(e => fit(e, Math.max(q.sub ? r : q.a, q.b), { max: 84, gap: 4 }));
      const over = entry(c, [{ el: x[0], n: q.a }, { el: x[1], n: op, ask: ["g-sign"] }, { el: x[2], n: q.b }, { el: x[3], n: r }], { help: i => { if (i === 3) { const l = [...box.querySelectorAll(q.sub ? ".pond .thing" : ".thing")]; l.forEach((e, k) => { e.dataset.n = k + 1; }); } else talk(q.id); } });
      await c.teach("story", () => [{ vi: "story", el: c.stage.querySelector(".telling") }, { vi: "g-key", el: c.foot }]);
      c.ask(q.id);
      return { ok: await over === 0, say: [`${q.sub ? "sub" : "add"}-${q.a}-${q.b}`] };
    },
  };

  /* ---------- Đếm từng loại trong đám lẫn lộn ---------- */
  A.mixed = {
    name: "Đếm lẫn lộn", pic: "berry", tip: "Đổ lẫn thìa, đũa, bát ra bàn, nhờ bé đếm từng loại rồi viết số.",
    lv: [{ k: 3, max: 6, sum: 14 }, { k: 4, max: 7, sum: 20 }, { k: 4, max: 9, sum: 26 }],
    make: p => { let n; do n = range(1, p.k).map(() => int(2, p.max)); while (n.reduce((a, b) => a + b) > p.sum || new Set(n).size < 3); return { n, ids: shuffle(["apple", "berry", "carrot", "cookie", "duck", "fish", "flower", "car", "chick", "butterfly", "mushroom", "snail"]).slice(0, p.k), key: n.join() }; },
    async play(c, q) {
      const x = q.ids.map(blank), all = shuffle(q.ids.flatMap((id, i) => range(1, q.n[i]).map(() => id)));
      const crowd = h("div.items.crowd", {}, all.map(id => tap(h("button.thing", { "aria-label": "đánh dấu", "data-id": id, style: { "--r": int(-16, 16) + "deg" } }, pic(id)), e => { fx("tap"); e.currentTarget.classList.toggle("ticked"); })));
      c.stage.append(h("div.scene", {}, crowd, h("div.tally", {}, q.ids.map((id, i) => h("div", {}, pic(id), x[i]))))); fit(crowd, all.length, { max: 74, gap: 5 });
      const over = entry(c, q.n.map((n, i) => ({ el: x[i], n })), { help: i => { let k = 0; crowd.querySelectorAll(".thing").forEach(e => { e.classList.toggle("faint", e.dataset.id !== q.ids[i]); if (e.dataset.id === q.ids[i]) e.dataset.n = ++k; else delete e.dataset.n; }); },
        onRight: () => crowd.querySelectorAll(".thing").forEach(e => { e.classList.remove("faint", "ticked"); delete e.dataset.n; }) });
      await c.teach("mixed", () => [{ vi: "mixed", el: crowd }, { vi: "g-key", el: c.foot }]);
      c.ask("mixed");
      return { ok: await over === 0, say: [] };
    },
  };

  /* ---------- Dãy số: số liền trước, liền sau ---------- */
  A.chain = {
    name: "Dãy số", pic: "egg", tip: "Hỏi bé: số liền trước số 15 là số nào, số liền sau là số nào?",
    lv: [{ max: 10 }, { max: 20 }, { max: 20, back: true }, { max: 100, by: 10 }, { max: 100, by: 1 }, { max: 100, by: 5 }],
    make: p => {
      if (p.by) { const top = 100 / p.by - 3, list = several(2, () => [int(p.by > 1 ? 1 : 21, top)]).map(([s]) => ({ row: range(s, s + 3).map(v => v * p.by), hide: shuffle([[2, 3], [1, 3], [0, 3], [1, 2]])[0] })); return { list, key: list.map(l => l.row[0]).join() }; }
      const list = range(1, 2).map(i => { const s = int(p.max > 10 ? 7 * (i - 1) + 3 : 5 * (i - 1), p.max > 10 ? 7 * i + 2 : 5 * i - (i > 1 ? 3 : 1)), row = range(s, s + 3), hide = shuffle([[0, 2], [1, 3], [0, 3], [1, 2]])[0]; if (p.back && Math.random() < .6) row.reverse(); return { row, hide }; });
      return { list, key: list.map(l => l.row[0]).join() };
    },
    async play(c, q) {
      const slots = [], rows = q.list.map(l => h("div.line.nests", {}, l.row.map((v, i) => { const e = l.hide.includes(i) ? blank() : num(v); if (l.hide.includes(i)) slots.push({ el: e, n: v }); return h("span.nest", {}, pic("egg"), e); })));
      c.stage.append(h("div.lines", {}, rows));
      const over = entry(c, slots);
      await c.teach("chain", () => [{ vi: "chain", el: rows[0] }, { vi: "g-key", el: c.foot }]);
      c.ask("chain");
      return { ok: await over === 0, say: [] };
    },
  };
  // Thứ tự trong màn trò chơi; OLD: các trò cũ còn hợp với cấp này
  root.NEW_ACTS = ["calc", "match", "bond", "house", "fill", "write", "story", "trio", "expr", "column", "chain", "order", "minmax", "mixed", "measure"];
  root.ActKit.sum = sum; root.ActKit.value = value; root.ActKit.picture = picture;
  Object.assign(root.ActKit, { sticks, entry, blank, askOf, several });
})(window);
