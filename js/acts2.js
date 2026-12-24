// Các dạng bài thêm theo bộ phiếu thứ hai: số đến 100, thời gian, tiền, đếm hình, vị trí, nặng nhẹ, khác loại, nối số thành hình.
// Cùng khuôn với acts.js: make(p), play(c, q), lv.
(function (root) {
  const { h, pic, wait, int, pick, range, shuffle, tap, fit } = root.Core;
  const { talk, fx } = root.Sound;
  const { icon } = root.Bo;
  const { num, shape, near, COLORS, choose, shakeIt, sum, value, picture, sticks, entry, blank, askOf, several } = root.ActKit;
  const A = root.Acts, minus = "–", sign = t => h("i", {}, t), svg = (box, body) => `<svg viewBox="${box}">${body}</svg>`;

  // Bé chạm thẳng vào hình trên màn hình. cards: [[mã, thẻ]]; trả về đúng ngay lần đầu hay không.
  function tapOne(c, cards, answer, wrong) {
    c.foot.className = "foot thin"; c.foot.replaceChildren();
    let miss = 0, over = false, finish; const end = new Promise(r => { finish = r; });
    for (const [v, el] of cards) { el.classList.add("pickme"); el.dataset.v = v; tap(el, async () => {
      if (over || !c.alive || el.classList.contains("dim")) return;
      if (v === answer) { over = true; c.answer = undefined; fx("right"); el.classList.add("chosen"); return finish(miss === 0); }
      miss++; fx("wrong"); shakeIt(el); el.classList.add("dim");
      if (miss > 1) cards.find(x => x[0] === answer)[1].classList.add("hint");
      if (await talk(pick(["no1", "no2"]), 100) && !over) { if (wrong) wrong(); else talk(...c.prompt); }
    }); }
    c.answer = answer; return end;
  }
  const wide = () => innerWidth > innerHeight ? { cols: 4 } : {}; // máy nằm ngang: bốn thẻ một hàng
  const clear = c => { const b = c.stage.querySelector(".beads"); if (b) b.remove(); };

  /* ---------- Ở đâu nhỉ: trên, dưới, trong, ngoài, trước, sau, trái, phải ---------- */
  const PALS = ["dog", "rabbit", "pig", "hen", "sheep", "frog", "fox", "tiger", "panda", "koala", "monkey", "penguin", "lion", "owl"];
  const PLACE = { table: ["on", "under"], box: ["in", "out"], house: ["front", "behind"], tree: ["left", "right"] };
  A.where = {
    name: "Ở đâu nhỉ?", pic: "house", tip: "Giấu con gấu bông rồi hỏi: gấu ở trên ghế, dưới ghế hay sau ghế?",
    lv: [{ of: ["table", "box"], k: 2 }, { of: ["table", "box", "house"], k: 4 }, { of: ["house", "tree", "box"], k: 4 }],
    make: p => { const sets = shuffle(p.of).slice(0, p.k / 2), all = shuffle(sets.flatMap(s => PLACE[s].map(r => [s, r]))), pals = shuffle(PALS).slice(0, p.k); return { list: all.map(([s, r], i) => ({ s, r, pal: pals[i] })), at: int(0, p.k - 1), key: all.join() }; },
    async play(c, q) {
      const a = q.list[q.at], set = { table: () => h("span.set", { html: svg("0 0 100 100", '<path d="M18 60v38M82 60v38" stroke="#8a4f1d" stroke-width="9"/><rect x="4" y="48" width="92" height="13" rx="4" fill="#c9803c"/>') }), box: () => h("span.set", { html: svg("0 0 100 100", '<path d="M8 50L0 30h32l8 20zM92 50l8-20H68l-8 20z" fill="#e0b070"/><rect x="8" y="48" width="84" height="50" rx="4" fill="#c98f45"/><rect x="42" y="48" width="16" height="50" fill="#e9c78f"/>') }), house: () => h("span.set", {}, pic("house")), tree: () => h("span.set", {}, pic("tree")) };
      const cards = q.list.map((x, i) => [i, h(`button.place.on-${x.s}.r-${x.r}`, { "aria-label": x.r }, h("span.pal2", {}, pic("f-" + x.pal)), set[x.s]())]);
      const box = h("div.items.places", {}, cards.map(x => x[1])); c.stage.append(box); fit(box, cards.length, { max: 230, gap: 18, ...wide() });
      const over = tapOne(c, cards, q.at), say = "where-" + a.r;
      await c.teach("where", () => [{ vi: say, el: cards[q.at][1], act: () => cards[q.at][1].click() }]);
      c.ask(say); return { ok: await over, say: ["f-" + a.pal, 80, "at-" + a.r] };
    },
  };

  /* ---------- Bập bênh: nặng hơn, nhẹ hơn ---------- */
  const HEAVY = [["feather", 0], ["balloon", 0], ["butterfly", 0], ["chick", 1], ["apple", 1], ["f-hedgehog", 1], ["f-rabbit", 2], ["cat", 3], ["f-dog", 4], ["f-pig", 6], ["f-lion", 7], ["bike", 5], ["car", 8], ["f-elephant", 9], ["f-whale", 11], ["bus", 10]];
  const seesaw = (l, r, tilt) => h("div.saw" + (tilt ? tilt > 0 ? ".left" : ".right" : ""), {}, h("div.plank2", {}, l, r), h("span.pivot"));
  A.weigh = {
    name: "Bập bênh", pic: "f-elephant", tip: "Mỗi tay cầm một món đồ trong bếp, hỏi bé món nào nặng hơn.",
    lv: [{ gap: 5 }, { gap: 3 }, { three: true }],
    make: p => {
      if (p.three) { const ids = shuffle(PALS).slice(0, 3); return { three: true, ids, big: Math.random() < .6, key: ids.join() }; }
      let a, b; do { a = pick(HEAVY); b = pick(HEAVY); } while (Math.abs(a[1] - b[1]) < p.gap); return { a, b, big: Math.random() < .6, key: a[0] + b[0] };
    },
    async play(c, q) {
      if (q.three) { // A nặng hơn B, B nặng hơn C
        const [x, y, z] = q.ids, seat = id => h("span.seat", {}, pic("f-" + id)), flip = Math.random() < .5;
        c.stage.append(h("div.saws", {}, seesaw(seat(x), seat(y), 1), flip ? seesaw(seat(z), seat(y), -1) : seesaw(seat(y), seat(z), 1)));
        const good = q.big ? x : z, say = q.big ? "heaviest" : "lightest", over = choose(c, shuffle(q.ids), good, { show: id => pic("f-" + id), cls: ".sh", wrong: () => talk("sawtip") });
        await c.teach("weigh", () => [{ vi: "sawtip", el: c.stage.querySelector(".saw") }, { vi: "g-pick", el: c.foot }]);
        c.ask(say); return { ok: await over, say: ["f-" + good] };
      }
      const seat = ([id]) => h("button.seat", { "aria-label": id }, pic(id)), l = seat(q.a), r = seat(q.b), saw = seesaw(l, r, 0), more = q.a[1] > q.b[1] ? 0 : 1, good = q.big ? more : 1 - more, say = q.big ? "heavyask" : "lightask";
      c.stage.append(h("div.saws", {}, saw));
      const over = tapOne(c, [[0, l], [1, r]], good);
      await c.teach("weigh", () => [{ vi: say, el: [l, r][good], act: () => [l, r][good].click() }]);
      c.ask(say); const ok = await over; saw.classList.add(more ? "right" : "left"); fx("hop");
      return { ok, say: [], after: () => wait(900) };
    },
  };

  /* ---------- Đồ vật giống hình gì ---------- */
  const LOOKS = { circle: ["ball", "cookie", "orange", "moon"], square: ["window", "ui-gift"], rect: ["door", "phone", "book"], triangle: ["pizza", "setsquare"], oval: ["egg"], star: ["star"], heart: ["heart"], diamond: ["kite"] };
  A.looks = {
    name: "Giống hình gì?", pic: "ball", tip: "Đi quanh nhà tìm đồ hình tròn, hình vuông, hình chữ nhật.",
    lv: [{ of: ["circle", "triangle", "rect"], k: 3 }, { of: ["circle", "square", "triangle", "rect", "star", "heart"], k: 3 }, { of: Object.keys(LOOKS), k: 4 }],
    make: p => { const kind = pick(p.of), id = pick(LOOKS[kind]), rest = shuffle(p.of.filter(x => x !== kind && !(kind === "rect" && x === "square") && !(kind === "square" && x === "rect") && !(kind === "oval" && x === "circle") && !(kind === "circle" && x === "oval"))); return { kind, id, list: shuffle([kind, ...rest.slice(0, p.k - 1)]), key: id }; },
    async play(c, q) {
      const thing = h("div.bigthing", {}, pic(q.id)); c.stage.append(thing);
      const over = choose(c, q.list, q.kind, { show: k => shape(k, COLORS[q.list.indexOf(k) % 4]), cls: ".sh" });
      await c.teach("looks", () => [{ vi: "looks", el: thing }, { vi: "g-pick", el: c.foot }]);
      c.ask("looks"); const ok = await over; thing.append(h("span.trace2", {}, shape(q.kind, "none"))); thing.classList.add("seen");
      return { ok, say: ["shape-" + q.kind] };
    },
  };

  /* ---------- Bạn nào khác loại ---------- */
  const KINDS = { pets: ["f-dog", "cat", "f-rabbit", "f-pig", "f-sheep", "f-tiger", "f-panda", "f-elephant", "f-monkey", "f-fox"], birds: ["duck", "chick", "f-hen", "f-owl", "f-penguin"], sea: ["fish", "f-octopus", "f-whale"], fruit: ["apple", "banana", "mango", "berry", "orange", "grape"], veg: ["carrot", "corn", "eggplant", "broccoli"], cars: ["car", "bus", "bike", "train"], fly: ["heli", "rocket", "balloon"], plant: ["flower", "sunflower", "tulip2", "tree", "pine"], sky: ["moon", "sun", "cloud", "star", "planet"] };
  const FAR = [["pets", "cars"], ["pets", "fruit"], ["fruit", "cars"], ["birds", "veg"], ["veg", "pets"], ["sky", "fruit"], ["plant", "cars"], ["sky", "pets"], ["cars", "plant"]], CLOSE = [["fruit", "birds"], ["birds", "sea"], ["sea", "pets"], ["cars", "fly"], ["pets", "sea"], ["plant", "sky"], ["fruit", "plant"], ["pets", "fly"]];
  A.odd = {
    name: "Khác loại", pic: "f-fox", tip: "Bày ba cái thìa và một cái cốc, hỏi bé cái nào khác, vì sao.",
    lv: [{}, { hard: true }, { shapes: true }],
    make: p => {
      if (p.shapes) { const [a, b] = shuffle(["triangle", "square", "circle", "star", "diamond", "heart"]), dye = shuffle(COLORS); return { list: shuffle([0, 1, 2, 3]).map(i => ({ odd: !i, kind: i ? a : b, col: dye[i % 4], z: [.75, 1, .6, .85][i], turn: i * 25 })), key: a + b }; }
      const [a, b] = pick(p.hard ? CLOSE : FAR), same = shuffle(KINDS[a]).slice(0, 3), one = pick(KINDS[b]); return { list: shuffle([...same.map(id => ({ id })), { id: one, odd: true }]), key: same + one };
    },
    async play(c, q) {
      const cards = q.list.map((x, i) => [i, h("button.oddcard", { "aria-label": x.id || x.kind }, x.id ? pic(x.id) : h("span.tilt", { style: { "--z": x.z, "--r": (x.kind === "square" || x.kind === "diamond" ? x.turn / 3 : x.turn) + "deg" } }, shape(x.kind, x.col)))]), at = q.list.findIndex(x => x.odd);
      const box = h("div.items", {}, cards.map(x => x[1])); c.stage.append(box); fit(box, 4, { max: 190, gap: 18, ...wide() });
      const over = tapOne(c, cards, at);
      await c.teach("odd", () => [{ vi: "odd", el: cards[at][1], act: () => cards[at][1].click() }]);
      c.ask("odd"); return { ok: await over, say: [] };
    },
  };

  /* ---------- Xếp hàng: thứ mấy, tầng mấy ---------- */
  A.rank = {
    name: "Thứ mấy?", pic: "f-penguin", tip: "Lúc xếp hàng thanh toán, hỏi bé nhà mình đứng thứ mấy.",
    lv: [{ n: 5 }, { n: 5, floor: true }, { n: 7, ask: true }],
    make: p => { const floor = !!p.floor && Math.random() < .7, ask = !!p.ask && Math.random() < .6; return { n: p.n, at: int(1, p.n), floor, ask, pals: shuffle(PALS).slice(0, p.n), key: "" }; },
    async play(c, q) {
      const cards = q.pals.map((id, i) => [i + 1, h(q.ask ? "span.inline" : "button.inline", { "aria-label": "bạn thứ " + (i + 1) }, pic("f-" + id), q.floor ? h("b.num", {}, String(i + 1)) : null)]);
      const row = q.floor ? h("div.flats", {}, cards.map(x => x[1]).reverse()) : h("div.queue", {}, h("span.flag", { html: svg("0 0 60 100", '<path d="M10 4v94" stroke="#24135c" stroke-width="7" stroke-linecap="round"/><path d="M13 8l42 16-42 18z" fill="#f0533f"/>') }), cards.map(x => x[1]));
      c.stage.append(row);
      if (q.ask) {
        cards[q.at - 1][1].classList.add("mark"); const over = choose(c, near(q.at, 4, 1, q.n), q.at, { wrong: async () => { for (const [i, e] of cards) { if (i > q.at) break; e.dataset.n = i; if (!await talk("n" + i)) return; } } });
        await c.teach("rank", () => [{ vi: "rankq", el: cards[q.at - 1][1] }, { vi: "g-pick", el: c.foot }]);
        c.ask("rankq"); return { ok: await over, say: ["rankis" + q.at] };
      }
      const tip = q.floor ? "floorhint" : "rankhint", say = (q.floor ? "floor" : "rank") + q.at, el = cards[q.at - 1][1], over = tapOne(c, cards, q.at, async () => { talk(tip, 100, say); });
      await c.teach("rank", () => [{ vi: tip, el: row }, { vi: say, el, act: () => el.click() }]);
      c.ask(say); const ok = await over; cards.forEach(([i, e]) => { if (i <= q.at && !q.floor) e.dataset.n = i; });
      return { ok, say: ["f-" + q.pals[q.at - 1]] };
    },
  };

  /* ---------- Nối số thành hình ---------- */
  const star10 = range(0, 9).map(i => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 21 : 46; return [50 + Math.cos(a) * r, 52 + Math.sin(a) * r]; });
  const DRAW = { kite: [[50, 5], [86, 38], [50, 94], [14, 38]], pizza: [[50, 94], [8, 22], [50, 8], [92, 22]], house: [[50, 6], [94, 44], [94, 94], [6, 94], [6, 44]], boat: [[50, 6], [82, 52], [95, 64], [76, 92], [24, 92], [5, 64], [50, 62]], fish: [[6, 50], [30, 24], [58, 22], [74, 42], [94, 22], [94, 78], [74, 58], [58, 78], [30, 76]], rocket: [[50, 5], [70, 28], [68, 62], [88, 90], [62, 80], [38, 80], [12, 90], [32, 62], [30, 28]], pine: [[50, 5], [80, 36], [64, 38], [92, 70], [60, 70], [60, 94], [40, 94], [40, 70], [8, 70], [36, 38], [20, 36]], heart: [[50, 28], [64, 10], [84, 12], [94, 34], [80, 62], [50, 92], [20, 62], [6, 34], [16, 12], [36, 10]], car: [[5, 76], [8, 50], [28, 46], [40, 20], [70, 20], [82, 46], [95, 52], [95, 76]], star: star10, castle: [[8, 92], [8, 18], [26, 18], [26, 42], [40, 42], [40, 10], [60, 10], [60, 42], [74, 42], [74, 18], [92, 18], [92, 92]] };
  const GOOD = { kite: "kite", pizza: "pizza", house: "house", boat: "boat", fish: "fish", rocket: "rocket", pine: "pine", heart: "heart", car: "car", star: "star", castle: "castle" };
  A.dots = {
    name: "Nối số", pic: "ui-dots", icon: () => h("span.dotsicon", { html: svg("0 0 100 100", `<path d="M${star10.map(p => p.map(Math.round)).join("L")}z" fill="none" stroke="#f0533f" stroke-width="5" stroke-dasharray="9 8"/>${star10.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#24135c"/>`).join("")}`) }), tip: "Chấm các số lên giấy thành hình ngôi nhà, cho bé nối bằng bút màu.",
    lv: [{ max: 7 }, { max: 10 }, { max: 20 }, { max: 14, from: true }, { max: 12, by: 10 }],
    make: p => {
      const what = pick(Object.keys(DRAW).filter(k => DRAW[k].length <= Math.min(p.max, p.by ? 10 : 99))), pts = DRAW[what].map(x => [...x]);
      for (;;) { // thêm chấm vào giữa cạnh dài nhất cho đủ số
        let at = 0, long = 0; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > long) { long = d; at = i; } });
        if (pts.length >= (p.by ? 10 : p.max) || long < 29) break;
        const a = pts[at], b = pts[(at + 1) % pts.length]; pts.splice(at + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      }
      const from = p.from ? int(11, 40) : p.by || 1; return { what, pts, from, by: p.by || 1, key: what };
    },
    async play(c, q) {
      const n = q.pts.length, val = i => q.from + i * q.by; let at = 0, miss = 0, here = 0, finish; const end = new Promise(r => { finish = r; });
      const board = h("div.dotboard", {}, h("div.ink", { html: svg("0 0 100 100", '<path class="fillin"/><path class="wire2"/>') }), h("span.reveal", {}, pic(GOOD[q.what])));
      const line = () => board.querySelector(".wire2").setAttribute("d", "M" + q.pts.slice(0, at).map(p => p.join(" ")).join("L") + (at === n ? "z" : ""));
      const dot = q.pts.map(([x, y], i) => { const e = h("button.dot2", { "aria-label": String(val(i)), "data-v": val(i), style: { left: x + "%", top: y + "%" } }, num(val(i))); return tap(e, () => press(i)); });
      function press(i) {
        if (at >= n || !c.alive || i < at) return;
        if (i !== at) { miss++; fx("wrong"); shakeIt(dot[i]); if (++here > 1) dot[at].classList.add("hint"); return; }
        here = 0; dot[at].classList.remove("hint"); dot[at].classList.add("done2"); at++; line(); fx("count", at % 12 + 1); c.answer = at < n ? val(at) : undefined;
        if (at === n) finish(); else talk("n" + val(i));
      }
      board.append(...dot); c.stage.append(board); c.foot.className = "foot thin"; c.foot.replaceChildren(); c.answer = val(0);
      await c.teach("dots", () => [{ vi: "dots", el: dot[0], act: () => press(0) }, { vi: "dotnext", el: dot[1], act: () => press(1) }]);
      if (at < n) c.ask(q.by > 1 ? "dots10" : "dots"); await end;
      const f = board.querySelector(".fillin"); f.setAttribute("d", "M" + q.pts.map(p => p.join(" ")).join("L") + "z"); board.classList.add("full");
      return { ok: miss < 2, say: ["dotsok"], after: () => wait(1500) };
    },
  };

  /* ---------- Đếm hình: trong tranh ghép, và trong hình có nét chia ---------- */
  // Mỗi mảnh: [loại, các đỉnh] hoặc ["circle", x, y, r]
  const box4 = (x, y, w, t = w) => [[x, y], [x + w, y], [x + w, y + t], [x, y + t]], tri = (x, y, w, t) => [[x + w / 2, y], [x + w, y + t], [x, y + t]];
  const S = (x, y, w) => ["square", box4(x, y, w)], R = (x, y, w, t) => ["rect", box4(x, y, w, t)], T = (x, y, w, t) => ["triangle", tri(x, y, w, t)], O = (x, y, r) => ["circle", x, y, r];
  const ART = {
    robot: [T(40, 0, 20, 12), S(33, 12, 34), O(42, 26, 5), O(58, 26, 5), R(24, 50, 52, 28), R(6, 50, 12, 28), R(82, 50, 12, 28), O(50, 64, 8), S(28, 82, 16), S(56, 82, 16)],
    rocket: [T(33, 0, 34, 24), S(33, 27, 34), O(50, 44, 9), R(33, 64, 34, 20), T(8, 62, 22, 24), T(70, 62, 22, 24), T(41, 86, 18, 13)],
    house: [T(6, 4, 88, 34), O(50, 26, 6), S(24, 50, 16), S(62, 50, 16), R(12, 41, 76, 6), R(43, 62, 15, 34), S(24, 74, 16), S(62, 74, 16)],
    train: [O(24, 10, 5), O(12, 5, 4), R(18, 20, 10, 18), R(6, 42, 46, 28), S(56, 22, 38), S(66, 30, 16), O(18, 82, 9), O(42, 82, 9), O(76, 82, 9), T(0, 74, 9, 16)],
    castle: [T(4, 6, 26, 24), T(70, 6, 26, 24), T(36, 18, 28, 22), R(6, 34, 22, 60), R(72, 34, 22, 60), S(35, 44, 30), R(43, 78, 14, 18), O(50, 59, 6)],
  };
  const P = { apex: [50, 8], bl: [6, 90], br: [94, 90] };
  const CUT = {
    two: { triangle: [[P.apex, P.bl, [50, 90]], [P.apex, [50, 90], P.br], [P.apex, P.bl, P.br]] },
    three: { triangle: [[P.apex, P.bl, [35, 90]], [P.apex, [35, 90], [65, 90]], [P.apex, [65, 90], P.br], [P.apex, P.bl, [65, 90]], [P.apex, [35, 90], P.br], [P.apex, P.bl, P.br]] },
    slash: { triangle: [[[12, 12], [88, 12], [88, 88]], [[12, 12], [88, 88], [12, 88]]], square: [box4(12, 12, 76)] },
    cross: { triangle: [[[12, 12], [88, 12], [50, 50]], [[88, 12], [88, 88], [50, 50]], [[88, 88], [12, 88], [50, 50]], [[12, 88], [12, 12], [50, 50]], [[12, 12], [88, 12], [88, 88]], [[88, 12], [88, 88], [12, 88]], [[88, 88], [12, 88], [12, 12]], [[12, 88], [12, 12], [88, 12]]], square: [box4(12, 12, 76)] },
    grid: { square: [box4(12, 12, 38), box4(50, 12, 38), box4(12, 50, 38), box4(50, 50, 38), box4(12, 12, 76)] },
    inner: { triangle: [[[12, 12], [50, 12], [12, 50]], [[50, 12], [88, 12], [88, 50]], [[88, 50], [88, 88], [50, 88]], [[12, 50], [50, 88], [12, 88]]], square: [box4(12, 12, 76), [[50, 12], [88, 50], [50, 88], [12, 50]]] },
    row: { square: [box4(5, 35, 30), box4(35, 35, 30), box4(65, 35, 30)] },
    tent: { triangle: [[[4, 27], [50, 27], [4, 73]], [[50, 27], [4, 73], [50, 73]], [[50, 27], [50, 73], [96, 73]], [[50, 27], [96, 27], [96, 73]], [[50, 27], [4, 73], [96, 73]]], square: [box4(4, 27, 46), box4(50, 27, 46)] },
    four: { triangle: [[P.apex, [28, 49], [72, 49]], [[28, 49], P.bl, [50, 90]], [[72, 49], [50, 90], P.br], [[28, 49], [72, 49], [50, 90]], [P.apex, P.bl, P.br]] },
  };
  const DYE = { square: "#2f7de1", rect: "#ffb52e", triangle: "#f0533f", circle: "#5fb233" };
  const draw = (m, extra) => m[0] === "circle" ? `<circle cx="${m[1]}" cy="${m[2]}" r="${m[3]}" ${extra}/>` : `<path d="M${m[1].join("L")}z" ${extra}/>`;
  A.figure = {
    name: "Đếm hình", pic: "ui-figure", icon: () => h("span.dotsicon", { html: svg("0 0 100 100", CUT.two.triangle.map(p => draw(["t", p], 'fill="none" stroke="#24135c" stroke-width="6" stroke-linejoin="round"')).join("")) }), tip: "Gấp tờ giấy vuông theo đường chéo rồi mở ra, cùng bé đếm xem có mấy hình tam giác.",
    lv: [{ art: true }, { cuts: ["two", "slash", "row", "inner"] }, { cuts: ["two", "three", "slash", "grid", "inner", "tent", "four"] }, { cuts: ["three", "cross", "grid", "tent", "four"] }],
    make: p => {
      if (p.art) { const id = pick(Object.keys(ART)), kind = pick([...new Set(ART[id].map(m => m[0]))]), list = ART[id].filter(m => m[0] === kind); return { art: id, kind, list, n: list.length, key: id + kind }; }
      const id = pick(p.cuts), kind = pick(Object.keys(CUT[id])), list = CUT[id][kind].map(x => [kind, x]); return { cut: id, kind, list, n: list.length, key: id + kind };
    },
    async play(c, q) {
      const body = q.art ? ART[q.art].map(m => draw(m, `fill="${DYE[m[0]]}" stroke="#24135c" stroke-width="1.500" stroke-linejoin="round"`)).join("") : Object.entries(CUT[q.cut]).flatMap(([k, l]) => l.map(x => draw([k, x], 'fill="none" stroke="#24135c" stroke-width="2.500" stroke-linejoin="round"'))).join("");
      const paper = h("div.figure", { html: svg("-3 -3 106 106", body + q.list.map(m => draw(m, `class="lit" fill="${q.art ? "#fff" : DYE[q.kind]}"`)).join("")) }), lit = [...paper.querySelectorAll(".lit")];
      c.stage.append(paper);
      const show = async () => { for (let i = 0; i < lit.length; i++) { if (!c.alive) return; lit.forEach((e, k) => e.classList.toggle("on", k === i)); fx("count", i + 1); if (!await talk("n" + (i + 1), 120)) break; } lit.forEach(e => e.classList.remove("on")); };
      const over = choose(c, near(q.n, 4, 1, Math.max(5, q.n + 2)), q.n, { wrong: show });
      await c.teach("figure", () => [{ vi: "fig-" + q.kind, el: paper }, { vi: "g-pick", el: c.foot }]);
      c.ask("fig-" + q.kind); return { ok: await over, quiet: true, say: [], after: show };
    },
  };

  /* ---------- Chục và đơn vị ---------- */
  A.tens = {
    name: "Chục và đơn vị", pic: "ui-tens", icon: () => h("b.num.word", {}, "35"), tip: "Bó 10 que tăm thành một bó. Xếp 3 bó và 5 que, hỏi bé có bao nhiêu que.",
    lv: [{ max: 29 }, { max: 59 }, { max: 99, num: true }, { max: 99, split: true }],
    make: p => { const t = int(1, Math.floor(p.max / 10)), u = int(p.max > 60 ? 0 : 1, 9), mode = p.split && Math.random() < .6 ? "split" : p.num && Math.random() < .6 ? "num" : "pic"; return { t, u, n: t * 10 + u, mode, key: t + "/" + u }; },
    async play(c, q) {
      const a = blank(), b = blank(), r = blank(), unit = t => h("span.unit", {}, t), tu = [{ el: a, n: q.t, ask: ["tensq"] }, { el: b, n: q.u, ask: ["unitsq"] }];
      const rows = q.mode === "split" ? [h("div.line", {}, num(q.n), sign("="), a, sign("+"), b)] : [h("div.line.tu", {}, a, unit("chục"), b, unit("đơn vị")), q.mode === "pic" ? h("div.line", {}, r) : null];
      c.stage.append(h("div.scene.tenscene", {}, q.mode === "pic" ? sticks(q.n) : q.mode === "num" ? h("div.bignum", {}, num(q.n)) : null, h("div.lines", {}, rows)));
      const slots = q.mode === "split" ? [{ el: a, n: q.t * 10, ask: ["splittens"] }, { el: b, n: q.u, ask: ["unitsq"] }] : q.mode === "pic" ? [...tu, { el: r, n: q.n, ask: ["stickq"] }] : tu;
      const over = entry(c, slots, { help: () => { if (!c.stage.querySelector(".rods")) c.stage.querySelector(".scene").prepend(sticks(q.n)); } });
      await c.teach("tens", () => [{ vi: "tens", el: c.stage.querySelector(".rods, .bignum, .line") }, { vi: "g-key", el: c.foot }]);
      c.ask(...slots[0].ask); return { ok: await over === 0, say: ["n" + q.n] };
    },
  };

  /* ---------- Số liền trước, liền sau, ở giữa ---------- */
  A.next = {
    name: "Liền trước, liền sau", pic: "train", tip: "Nhìn số nhà bên đường, hỏi bé số liền sau là số mấy.",
    lv: [{ max: 20 }, { max: 50 }, { max: 100 }],
    make: p => { const list = shuffle(["around", "between"]).map(k => [k, int(p.max > 20 ? 11 : 2, p.max - 1)]); if (Math.random() < .4 && p.max > 20) list[0][1] = 10 * int(2, p.max / 10 - 1) - int(0, 1); return { list, key: list.join() }; },
    async play(c, q) {
      const slots = [], x = (n, ask) => { const el = blank(); slots.push({ el, n, ask: [ask] }); return el; };
      const cars = q.list.map(([k, n]) => h("div.line.cars", {}, h("span.loco", {}, pic("train")), (k === "around" ? [x(n - 1, "beforeq"), num(n), x(n + 1, "afterq")] : [num(n - 1), x(n, "betweenq"), num(n + 1)]).map(e => h("span.wagon2", {}, e))));
      c.stage.append(h("div.lines", {}, cars));
      const over = entry(c, slots);
      await c.teach("next", () => [{ vi: slots[0].ask[0], el: cars[0] }, { vi: "g-key", el: c.foot }]);
      c.ask(...slots[0].ask); return { ok: await over === 0, say: [] };
    },
  };

  /* ---------- Đúng hay sai ---------- */
  A.truth = {
    name: "Đúng hay sai?", pic: "ui-truth", icon: () => h("span.truthicon", {}, icon("check"), icon("close")), tip: "Bố mẹ cố tình tính sai, để bé bắt lỗi.",
    lv: [{ op: "+-", max: 10, zero: true }, { op: "+-", max: 10, teen: true, mix: true }, { op: "+-", two: 2 }],
    make: p => { const s = sum(p), n = value(s), good = Math.random() < .5, said = good ? n : Math.max(0, n + pick(n > 20 ? [1, -1, 10, -10] : [1, -1, 2])); return { s, said: said === n && !good ? n + 1 : said, good, key: s.join() }; },
    async play(c, q) {
      const n = value(q.s), res = num(q.said), line = h("div.claim", {}, num(q.s[0]), sign(q.s[1]), num(q.s[2]), sign("="), res);
      c.stage.append(h("div.scene.truths", {}, line, root.Monsters.monster(5)));
      const over = choose(c, ["Đúng", "Sai"], q.good ? "Đúng" : "Sai", { show: v => h("span.tf", {}, icon(v === "Đúng" ? "check" : "close"), h("b", {}, v)), cls: ".truth", wrong: () => { clear(c); line.after(picture(q.s)); return talk(...askOf(q.s)); } });
      await c.teach("truth", () => [{ vi: "truth", el: line }, { vi: "g-tf", el: c.foot }]);
      c.ask("truth"); const ok = await over;
      c.stage.querySelector(".mon").classList.add(q.good ? "good" : "hurt"); if (!q.good) { res.classList.add("fixed"); res.textContent = n; }
      return { ok, say: [q.good ? "isright" : "iswrong", 100, "n" + n] };
    },
  };

  /* ---------- Đồng hồ ---------- */
  const at = (deg, r) => [50 + Math.sin(deg * Math.PI / 180) * r, 50 - Math.cos(deg * Math.PI / 180) * r].map(x => x.toFixed(1)).join(" ");
  const clock = (hr, half) => h("span.clock", { html: svg("0 0 100 100", `<circle cx="50" cy="50" r="47" fill="#fff" stroke="#24135c" stroke-width="5"/>${range(1, 12).map(i => `<text x="${at(i * 30, 36).split(" ")[0]}" y="${+at(i * 30, 36).split(" ")[1] + 4.500}">${i}</text>`).join("")}<path d="M50 50L${at(half ? 180 : 0, 30)}" stroke="#2f7de1" stroke-width="4" stroke-linecap="round"/><path d="M50 50L${at(hr * 30 + (half ? 15 : 0), 20)}" stroke="#f0533f" stroke-width="6.500" stroke-linecap="round"/><circle cx="50" cy="50" r="4.500" fill="#24135c"/>`) });
  A.clock = {
    name: "Đồng hồ", pic: "ui-clock", icon: () => clock(3), tip: "Đúng giờ ăn, giờ ngủ, nhờ bé nhìn kim ngắn rồi đọc giờ.",
    lv: [{}, { find: true }, { half: true }, { half: true, find: true }],
    make: p => { const list = [], find = !!p.find && Math.random() < .6; while (list.length < 3) { const x = int(1, 12) + (p.half && Math.random() < .6 ? .5 : 0); if (!list.includes(x)) list.push(x); } if (p.half && list[0] % 1 && Math.random() < .5) { const y = list[0] - .5; if (!list.includes(y)) list[1] = y; } return { v: list[0], list: shuffle(list), find, key: find + "/" + list[0] }; },
    async play(c, q) {
      const id = v => Math.floor(v) + (v % 1 ? "h" : ""), text = v => `${Math.floor(v)}:${v % 1 ? "30" : "00"}`, face = v => clock(Math.floor(v), v % 1);
      const sight = q.find ? h("div.digital", {}, h("b.num", {}, text(q.v))) : h("div.bigclock", {}, face(q.v)); c.stage.append(sight);
      const over = choose(c, q.list, q.v, { show: v => q.find ? face(v) : h("b.num.time", {}, text(v)), cls: q.find ? ".sh.clk" : "", wrong: () => talk("clocktip") });
      const say = q.find ? "clockfind" + id(q.v) : "clockq";
      await c.teach("clock", () => [{ vi: "clocktip", el: sight }, { vi: "g-pick", el: c.foot }]);
      c.ask(say); return { ok: await over, say: ["clock" + id(q.v)] };
    },
  };

  /* ---------- Hôm qua, hôm nay, ngày mai ---------- */
  const DAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"], MOVE = { yest: -1, tomo: 1, after: 2, before: -2 };
  A.days = {
    name: "Ngày trong tuần", pic: "ui-days", icon: () => h("span.dayicon", {}, h("i"), h("b.num", {}, "T2")), tip: "Mỗi sáng hỏi bé: hôm nay thứ mấy, ngày mai thứ mấy?",
    lv: [{ of: ["tomo", "yest"], near: true }, { of: ["tomo", "yest"] }, { of: ["tomo", "yest", "after", "before"] }],
    make: p => { const k = pick(p.of), d = p.near ? int(1, 5) : int(0, 6); return { k, d, n: (d + MOVE[k] + 7) % 7, key: k + d }; },
    async play(c, q) {
      const cells = DAYS.map((t, i) => h("span.day" + (i === q.d ? ".today" : "") + (i === 6 ? ".sun2" : ""), {}, h("b", {}, t), i === q.d ? h("small", {}, "Hôm nay") : null)), week = h("div.weekdays", {}, cells); c.stage.append(week);
      const step = Math.sign(MOVE[q.k]), list = shuffle([q.n, ...shuffle(range(0, 6).filter(i => i !== q.n && i !== q.d)).slice(0, 2), q.d].filter((x, i, l) => l.indexOf(x) === i));
      const walk = async () => { for (let i = 1; i <= Math.abs(MOVE[q.k]); i++) { const e = cells[(q.d + step * i + 7) % 7]; e.classList.add("walk"); fx("hop"); await wait(500); } };
      const over = choose(c, list, q.n, { show: i => h("b.dayname", {}, DAYS[i]), wrong: walk });
      await c.teach("days", () => [{ vi: "today" + q.d, el: () => cells[q.d] }, { vi: q.k, el: c.foot }]);
      c.ask("today" + q.d, 100, q.k); const ok = await over; cells[q.n].classList.add("walk"); return { ok, say: ["day" + q.n] };
    },
  };

  /* ---------- Rau củ bí mật: mỗi hình là một số ---------- */
  A.veg = {
    name: "Rau củ bí mật", pic: "eggplant", tip: "Úp cốc lên mấy viên kẹo: cốc cộng 3 bằng 8, đố bé trong cốc có mấy viên.",
    lv: [{ k: 1 }, { k: 2 }, { k: 3 }],
    make: p => {
      const id = shuffle(["carrot", "corn", "tomato", "eggplant", "broccoli", "apple", "orange"]).slice(0, p.k), n = [int(1, p.k > 1 ? 5 : 7)]; while (n.length < p.k) { const v = int(1, 7); if (!n.includes(v)) n.push(v); }
      const rows = p.k === 1 ? [[0, "+", { v: int(1, 10 - n[0]) }]] : [[0, "+", 0], [0, "+", 1], [1, "+", 2]].slice(0, p.k);
      return { id, n, rows, key: id + "/" + n };
    },
    async play(c, q) {
      const x = q.id.map(blank), val = t => typeof t === "object" ? t.v : q.n[t], cell = t => typeof t === "object" ? num(t.v) : h("span.vg", { "data-k": t }, pic(q.id[t]));
      const rows = q.rows.map(r => h("div.vrow", {}, cell(r[0]), sign("+"), cell(r[2]), sign("="), num(val(r[0]) + val(r[2])))), asks = h("div.lines.across", {}, q.id.map((id, i) => h("div.line", {}, pic(id), sign("="), x[i])));
      c.stage.append(h("div.scene.vegs", {}, h("div.board2", {}, rows), asks));
      const mark = i => rows.forEach((r, k) => r.classList.toggle("now", k === i)); mark(0);
      const over = entry(c, q.id.map((_, i) => ({ el: x[i], n: q.n[i], ask: [i ? "vegnext" : q.rows[0][0] === q.rows[0][2] ? "vegtwin" : "vegq"] })), { help: i => { const r = q.rows[i]; clear(c); if (r[0] !== r[2]) rows[i].after(picture(i ? [q.n[i - 1], "+", q.n[i]] : [val(r[2]), "+", q.n[0]], true)); else rows[i].after(picture([q.n[0], "+", q.n[0]])); },
        onRight: i => { clear(c); mark(i + 1); c.stage.querySelectorAll(`.vg[data-k="${i}"]`).forEach(e => { e.dataset.n = q.n[i]; }); } });
      await c.teach("veg", () => [{ vi: "veg", el: rows[0] }, { vi: "g-key", el: c.foot }]);
      c.ask("veg"); return { ok: await over === 0, say: [] };
    },
  };

  /* ---------- Đường mũi tên: 5 →+3→ □ →–4→ □ ---------- */
  A.arrows = {
    name: "Đường mũi tên", pic: "rocket", tip: "Vẽ các ô nối bằng mũi tên, bé tính từng chặng tới đích.",
    lv: [{ k: 3, max: 10 }, { k: 4, max: 10 }, { k: 4, max: 20 }],
    make: p => {
      for (;;) { const s = [p.max > 10 ? int(11, 16) : int(1, 7)], ops = []; let v = s[0];
        for (let i = 0; i < p.k; i++) { const plus = Math.random() < .5, b = int(1, 5), w = plus ? v + b : v - b; if (w < 1 || w > p.max || (p.max > 10 && Math.floor((w - 1) / 10) !== Math.floor((v - 1) / 10)) || (v > 10 && !plus && w < 10)) break; ops.push([v, plus ? "+" : minus, b]); s.push(v = w); }
        if (ops.length === p.k) return { ops, start: s[0], key: ops.join("|") }; }
    },
    async play(c, q) {
      const x = q.ops.map(blank), path = h("div.path", {}, h("span.stop2.first2", {}, pic("rocket"), num(q.start)), q.ops.map((o, i) => h("span.leg", {}, h("span.arr", {}, h("b", {}, o[1] + o[2])), h("span.stop2" + (i === q.ops.length - 1 ? ".goal2" : ""), {}, x[i]))));
      c.stage.append(h("div.lines.pathbox", {}, path));
      const over = entry(c, q.ops.map((s, i) => ({ el: x[i], n: value(s), ask: askOf(s) })), { help: i => { clear(c); path.after(picture(q.ops[i])); }, onRight: () => clear(c) });
      await c.teach("arrows", () => [{ vi: "arrows", el: path }, { vi: "g-key", el: c.foot }]);
      c.ask(...askOf(q.ops[0])); return { ok: await over === 0, say: [] };
    },
  };

  /* ---------- Đi chợ: trả đủ tiền, tính tiền còn lại ---------- */
  const GOODS = ["teddy", "ball", "kite", "icecream", "book", "balloon", "banana", "corn", "cookie", "car", "heli", "tomato"], note = v => [h("b.num", {}, String(v)), h("small", {}, "nghìn")];
  A.shop = {
    name: "Đi chợ", pic: "icecream", tip: "Cho bé cầm tiền lẻ, tự trả tiền một món nhỏ ở cửa hàng.",
    lv: [{ max: 5, notes: [1, 1, 1, 2, 2] }, { max: 10, min: 4, notes: [1, 1, 2, 2, 5] }, { max: 10, change: true, notes: [1, 1, 2, 2, 5] }, { max: 20, min: 8, notes: [1, 2, 2, 5, 10], change: true }],
    make: p => { const id = pick(GOODS); if (p.change && Math.random() < .5) { const a = pick([5, 10, 10]), b = int(1, a - 1); return { id, change: [a, minus, b], key: a + "-" + b }; } const n = int(p.min || 1, p.max); return { id, n, notes: shuffle(p.notes), key: "" + n }; },
    async play(c, q) {
      const price = q.change ? q.change[2] : q.n, stall = h("div.stall", {}, h("div.awning"), h("span.ware", {}, pic(q.id)), h("div.price", {}, note(price)));
      if (q.change) {
        const x = blank(), [a, , b] = q.change; c.stage.append(h("div.scene.market", {}, stall, h("div.eq.wide", {}, num(a), sign(minus), num(b), sign("="), x, h("span.unit", {}, "nghìn"))));
        const over = entry(c, [{ el: x, n: a - b }], { help: () => { clear(c); c.stage.querySelector(".scene").append(picture(q.change)); } }), say = `change-${a}-${b}`;
        await c.teach("shop", () => [{ vi: say, el: stall }, { vi: "g-key", el: c.foot }]);
        c.ask(say); return { ok: await over === 0, say: [`sub-${a}-${b}`] };
      }
      const hand = h("div.hand2", {}, h("span", {}, "Bé trả"), h("b.num", {}, "0"), h("span", {}, "nghìn")); let got = 0, first = true, over = false;
      const cash = q.notes.map(v => { const e = h("button.cash.v" + v, { "aria-label": v + " nghìn", "data-v": v }, note(v)); return tap(e, () => { if (over) return; got += e.classList.toggle("paid") ? v : -v; hand.children[1].textContent = got; ok.classList.toggle("ready", got > 0); fx("tap"); talk("n" + got); }); });
      const ok = h("button.done", { "aria-label": "Trả tiền" }, icon("check")); c.stage.append(h("div.scene.market", {}, stall, hand)); c.foot.className = "foot purse"; c.foot.replaceChildren(...cash, ok);
      await c.teach("shop", () => [{ vi: "pay" + q.n, el: stall }, { vi: "g-cash", el: cash[0] }, { vi: "g-done", el: ok }]);
      c.answer = q.n; c.ask("pay" + q.n);
      await new Promise(end => tap(ok, async () => { if (over || !c.alive || !got) return; if (got === q.n) { over = true; return end(); } first = false; fx("wrong"); shakeIt(hand); await talk(got < q.n ? "payless" : "paymore", 100, "pay" + q.n); }));
      c.answer = undefined; fx("right"); stall.classList.add("sold"); return { ok: first, say: ["paid"] };
    },
  };

  /* ---------- Mèo câu cá: bắt hết số lớn hơn hoặc bé hơn ---------- */
  A.fishing = {
    name: "Mèo câu cá", pic: "fish", tip: "Rút các lá bài, bé nhặt hết những lá có số lớn hơn 5.",
    lv: [{ of: [5, 8, 10], max: 15, n: 6 }, { of: [10, 12, 15], max: 20, n: 7 }, { of: [30, 40, 50, 60, 70], max: 99, n: 8 }],
    make: p => { const n = pick(p.of), less = Math.random() < .5, k = int(3, p.n - 2), yes = shuffle(less ? range(Math.max(0, n - (p.max > 20 ? 28 : 12)), n - 1) : range(n + 1, Math.min(p.max, n + 28))).slice(0, k), no = shuffle(less ? range(n + 1, Math.min(p.max, n + 28)) : range(Math.max(0, n - 28), n - 1)).slice(0, p.n - yes.length); return { n, less, list: shuffle([...yes, ...no]), key: n + "/" + less }; },
    async play(c, q) {
      const good = v => q.less ? v < q.n : v > q.n; let left = q.list.filter(good).length, miss = 0, finish; const end = new Promise(r => { finish = r; }), say = (q.less ? "fishlt" : "fishgt") + q.n;
      const got = h("span.catch", {}), bank = h("div.bank", {}, pic("cat"), h("div.wantfish", {}, sign(q.less ? "<" : ">"), num(q.n)), got);
      const fishes = q.list.map((v, i) => { const e = h("button.fishy", { "aria-label": String(v), "data-v": good(v) ? "yes" : "no", style: { "--w": -(i * .37) + "s" } }, h("span.fishimg", {}, pic("fish")), num(v)); return tap(e, () => {
        if (e.classList.contains("caught") || !c.alive) return;
        if (!good(v)) { miss++; fx("wrong"); shakeIt(e); return void talk("n" + v, 100, say); }
        e.classList.add("caught"); fx("hop"); got.append(pic("fish")); if (!--left) return finish(); talk("n" + v); }); });
      const sea = h("div.items.sea2", {}, fishes); c.stage.append(h("div.scene.pond2", {}, bank, sea)); fit(sea, q.list.length, { max: 150, gap: 10 });
      c.foot.className = "foot thin"; c.foot.replaceChildren(); const one = () => fishes.find(e => e.dataset.v === "yes" && !e.classList.contains("caught"));
      await c.teach("fishing", () => [{ vi: say, el: bank }, { vi: "g-tap", el: one, act: () => one().click() }]);
      c.answer = "yes"; if (left) { c.ask(say); await end; } c.answer = undefined; fx("right"); return { ok: miss === 0, say: ["fishok"] };
    },
  };

  root.ActKit.tapOne = tapOne;
  // Phòng trò chơi của từng tuổi, xếp theo nhóm
  root.ROOMS = [
    [["Đếm và viết số", ["count", "feed", "trace", "pop", "dots", "box", "bridge", "teens", "rank"]], ["So sánh", ["compare", "size", "weigh", "sign"]], ["Hình và vị trí", ["shapes", "looks", "figure", "build", "pattern", "odd", "where"]], ["Thêm và bớt", ["add", "sub", "ten", "jump"]]],
    [["Làm tính", ["calc", "match", "fill", "house", "bond", "trio", "column", "arrows", "veg", "truth", "write", "story"]], ["Số lớn và so sánh", ["tens", "next", "fishing", "dots", "chain", "order", "minmax", "expr", "sign", "bridge"]], ["Giờ, ngày và tiền", ["clock", "days", "shop", "measure"]], ["Hình và suy luận", ["figure", "pattern", "odd", "weigh", "rank", "mixed", "looks", "where", "build", "size", "jump", "box"]]],
  ];
  root.NEW_ACTS.push("arrows", "veg", "truth", "tens", "next", "fishing", "clock", "days", "shop");
})(window);
