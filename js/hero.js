// Siêu Bô: quái vật ăn mất các con số, bé làm tính để Siêu Bô ra đòn.
// Một trận gồm ba đoạn: lính bay tới (bắn bạn mang số đúng), đánh trùm (chọn quả cầu, phá khiên bằng hai số), siêu chiêu (bấm thật nhanh).
// Không có thua: hết khiên thì Bô nạp lại, chỉ bớt sao.
(function (root) {
  const { h, pic, wait, int, pick, range, shuffle, tap } = root.Core;
  const { talk, fx } = root.Sound;
  const { num, near, sum, value, picture, askOf } = root.ActKit;
  const { M, monster, mini, hero, city } = root.Monsters;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const minus = "–", sign = t => h("i", {}, t);

  // Kiểu tính của từng quái vật, khó dần. w: lính bay tới, b: lúc đánh trùm, s: khiên (số lớn nhất)
  const plus = max => ({ op: "+", max }), less = max => ({ op: "-", max }), both = (max, o = {}) => ({ op: "+-", max, ...o });
  const LV = [
    { w: [plus(6)], b: [plus(8)], s: 6 },
    { w: [plus(9)], b: [plus(10), "fill7"], s: 8 },
    { w: [less(8)], b: [less(10), both(9)], s: 10 },
    { w: [both(10)], b: [both(10), "fill10"], s: 10 },
    { w: [both(10)], b: ["expr", both(10), "fill10"], s: 10 },
    { w: [both(10)], b: ["trio1", "fillr", both(10)], s: 10 },
    { w: [{ op: "+", teen: true, ten: 2 }], b: [{ op: "+", teen: true }, "trio2"], s: 15 },
    { w: [{ op: "+", teen: true }], b: [{ op: "+", teen: true }, "fillr", "expr"], s: 17 },
    { w: [{ op: "-", teen: true }], b: [{ op: "-", teen: true }, "trio2"], s: 18 },
    { w: [{ op: "+-", teen: true }], b: ["trio3", { op: "+-", teen: true }, "expr"], s: 19 },
    { w: [{ op: "+", max: 10, min: 7, carry: true }], b: ["trio2", { op: "+-", teen: true }, "fillr"], s: 19 },
    { w: [{ op: "+-", max: 10, min: 7, teen: true, mix: true, carry: true }], b: ["trio3", "expr", { op: "+-", teen: true }, "trio2"], s: 19 },
    { w: [{ op: "+", two: 1 }], b: [{ op: "+", two: 1 }, "next"], s: 19 },
    { w: [{ op: "+-", two: 1 }], b: [{ op: "-", two: 1 }, "next", "trio3"], s: 19 },
    { w: [{ op: "+-", two: 2 }], b: [{ op: "+-", two: 2 }, "next", "expr"], s: 19 },
    { w: [{ op: "+-", two: 3 }], b: [{ op: "+-", two: 3 }, "next", "trio3", { op: "+-", two: 2 }], s: 19 },
  ];
  const POWER = [{ at: 0, id: "star", name: "Tia sao" }, { at: 2, id: "bolt", name: "Tia sét" }, { at: 5, id: "fire", name: "Lửa mặt trời" }, { at: 8, id: "rainbow", name: "Cầu vồng" }];
  const count = st => Object.keys(st.monsters).length;
  const power = n => [...POWER].reverse().find(p => n >= p.at);

  function question(kind, opts) {
    const some = (n, hi) => n > 20 ? shuffle([n, ...shuffle([n - 10, n + 10, n - 1, n + 1].filter(v => v > 9 && v < 100)).slice(0, opts - 1)]) : near(n, opts, 0, Math.max(hi, n > 10 ? 20 : 10));
    if (kind === "next") { const n = Math.random() < .4 ? 10 * int(2, 9) : int(21, 98); return { n, list: some(n, 99), board: [num(n - 1), num("?"), num(n + 1)], say: ["betweenq"], key: "next" + n }; }
    if (kind === "expr") {
      let l, r; do { l = sum(both(10)); r = sum(both(10)); } while (Math.abs(value(l) - value(r)) > 3 || l.join() === r.join());
      const x = value(l), y = value(r), side = s => h("span.half2", {}, num(s[0]), sign(s[1]), num(s[2]));
      return { n: x > y ? ">" : x < y ? "<" : "=", list: [">", "=", "<"], board: [side(l), num("?"), side(r)], say: ["expr2"], key: l + "/" + r };
    }
    if (typeof kind === "string" && kind.startsWith("trio")) {
      const id = pick(Object.keys(root.LINES).filter(k => k.startsWith("trio-" + kind[4]))), m = id.slice(7).match(/(\d+)([pm])(\d+)([pm])(\d+)/), o = s => s === "p" ? "+" : minus, n = value([value([+m[1], o(m[2]), +m[3]]), o(m[4]), +m[5]]);
      return { n, list: some(n, 10), board: [num(m[1]), sign(o(m[2])), num(m[3]), sign(o(m[4])), num(m[5])], say: [id], key: id };
    }
    if (typeof kind === "string") {
      const t = int(4, kind === "fill7" ? 7 : 10), a = int(1, t - 1), left = kind === "fillr" && Math.random() < .7;
      return { n: t - a, list: some(t - a, 10), board: left ? [num("?"), sign("+"), num(a), sign("="), num(t)] : [num(a), sign("+"), num("?"), sign("="), num(t)], say: [`${left ? "fillr" : "fill"}-${a}-${t}`], hint: [a, "+", t - a], key: kind + a + t };
    }
    let s; do s = sum(kind); while (!s[2]); // 10 + 0 thì dễ quá
    const n = value(s);
    return { n, list: some(n, 10), board: [num(s[0]), sign(s[1]), num(s[2])], say: askOf(s), hint: s, key: s.join() };
  }
  // Khiên: chọn hai quả cầu cộng lại bằng số trên khiên
  function shieldSum(top) {
    const n = top > 10 ? int(12, top) : int(Math.max(4, top - 3), top), a = top > 10 ? 10 : int(1, Math.ceil(n / 2) - 1), b = n - a, list = [a, b];
    for (const v of shuffle(range(1, top > 10 ? 10 : n - 1))) if (list.length < 5 && !list.includes(v) && !list.some(x => x + v === n)) list.push(v);
    return { n, pair: [a, b], list: shuffle(list), say: ["shield" + n] };
  }

  async function fight(app, k, { done, home = () => menu(app) } = {}) {
    const st = app.state, lv = LV[k], pw = power(count(st));
    const arena = h("section.arena"), foot = h("footer.orbs"), quest = h("div.quest"), gauge = h("div.gauge"), bo = h("div.bo", {}, hero()), shield = h("div.guard", { "aria-hidden": "true" }, range(1, 5).map(() => h("i")));
    const c = app.screen(h(`main.hero.t${k % 5}.pw-${pw.id}`, {}, h("div.dots"), city(), h("header.top", {}, app.backBtn(), gauge, app.hearBtn(), app.helpBtn()), h("div.questbox", {}, quest), arena, foot), home);
    Object.assign(c, { stage: arena, foot, act: "hero", round: -1, q: null });
    arena.append(bo, shield);
    let lost = 0, combo = 0, seen = new Set();
    const slow = st.settings.slow ? 1.5 : 1;

    /* Hiệu ứng */
    const mid = e => { const r = e.getBoundingClientRect(), a = arena.getBoundingClientRect(); return [r.left + r.width / 2 - a.left, r.top + r.height / 2 - a.top]; };
    const shake = big => { if (calm) return; arena.animate([{ transform: "none" }, { transform: `translate(${big ? 14 : 7}px,-5px)` }, { transform: `translate(${big ? -12 : -6}px,6px)` }, { transform: `translate(${big ? 8 : 3}px,-3px)` }, { transform: "none" }], { duration: big ? 520 : 260 }); };
    const gone = (e, ms) => setTimeout(() => e.remove(), ms);
    function burst(x, y, word, big) {
      const b = h("div.pow" + (big ? ".big" : ""), { style: { left: x + "px", top: y + "px", "--r": int(-12, 12) + "deg" } }, h("b", {}, word)); arena.append(b); gone(b, 900);
      if (!calm) range(1, big ? 16 : 9).forEach(i => { const a = i / (big ? 16 : 9) * 6.283, d = big ? 190 : 105, s = h("i.spark.k" + i % 4, { style: { left: x + "px", top: y + "px" } }); arena.append(s); s.animate([{ transform: "translate(0,0) scale(1.2)" }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(200deg) scale(.2)` }], { duration: 620, easing: "cubic-bezier(.1,.7,.3,1)" }); gone(s, 600); });
    }
    function beam(to, big) {
      const [x1, y1] = mid(bo), [x2, y2] = mid(to), b = h("div.beam" + (big ? ".big" : ""), { style: { left: x1 + "px", top: y1 + "px", width: Math.hypot(x2 - x1, y2 - y1) + "px", "--a": Math.atan2(y2 - y1, x2 - x1) + "rad" } });
      arena.append(b); gone(b, big ? 1100 : 420); fx(big ? "mega" : "zap");
      bo.classList.remove("punch"); void bo.offsetWidth; bo.classList.add("punch");
      return [x2, y2];
    }
    // Bị chặn đòn: mất một nấc khiên; hết khiên thì nạp lại, không thua
    function bonk() {
      lost++; combo = 0; fx("bonk"); bo.classList.remove("ouch"); void bo.offsetWidth; bo.classList.add("ouch");
      const on = shield.querySelectorAll("i:not(.off)"); if (on.length) on[on.length - 1].classList.add("off");
      if (on.length <= 1) setTimeout(() => shield.querySelectorAll("i").forEach(i => i.classList.remove("off")), 900);
    }
    const show = q => { quest.replaceChildren(...q.board); quest.classList.remove("in", "help"); void quest.offsetWidth; quest.classList.add("in"); };
    const hint = q => { if (q.hint && !quest.querySelector(".beads")) { quest.classList.add("help"); quest.append(picture(q.hint, q.board.some(e => e.textContent === "?"))); } };
    const fresh = (kinds, i, opts) => { let q; for (let t = 0; t < 15; t++) { q = question(kinds[i % kinds.length], opts); if (!seen.has(q.key)) break; } seen.add(q.key); return q; };
    const WORD = ["BỤP!", "BỐP!", "CHÍU!", "RẦM!", "SIÊU!"];

    /* Mở màn */
    app.music(true, "battle");
    gauge.replaceChildren(h("b.gname", {}, M[k].name));
    const card = h("div.entrance", {}, h("div.stripe"), monster(k), h("b", {}, M[k].name)); c.root.append(card);
    c.prompt = ["wave"]; fx("roar");
    await Promise.all([talk(250, k || count(st) ? null : "hero", "m" + k), wait(1900)]); if (!c.alive) return;
    card.classList.add("out"); await wait(350); card.remove(); if (!c.alive) return;

    /* Đoạn 1: lính bay tới */
    const W = 5, dots = range(1, W).map(() => h("i")); gauge.replaceChildren(h("div.wavebar", {}, dots));
    c.root.classList.add("wave");
    for (let i = 0; i < W; i++) {
      const q = fresh(lv.w, i, 3); c.q = q; c.round++; c.answer = undefined; show(q);
      const foes = q.list.map((v, j) => h("button.foe", { "aria-label": String(v), "data-v": v, style: { left: [19, 50, 81][j] + "%", "--w": j * -.4 + "s" } }, mini(k), num(v))), right = foes.find(e => +e.dataset.v === q.n);
      arena.append(...foes); void arena.offsetWidth;
      let over = false, timer, finish, near2 = 0; const end = new Promise(r => { finish = r; });
      const march = () => { const T = 17 * slow; foes.forEach(e => { e.style.transition = `top ${T}s linear`; e.style.top = "56%"; }); clearTimeout(timer); timer = setTimeout(reach, T * 1000); };
      const reach = () => { if (over || !c.alive) return; bonk(); foes.forEach(e => { e.style.transition = "top .7s"; e.style.top = "4%"; }); right.classList.add("hint"); talk("hurry", 100, ...q.say); if (++near2 < 2) timer = setTimeout(march, 900); }; // bé bỏ máy đó thì lính đứng chờ, không nói mãi
      const shoot = e => {
        if (over || !c.alive || e.classList.contains("no")) return;
        if (e === right) { over = true; clearTimeout(timer); c.answer = undefined; combo++; const [x, y] = beam(e); setTimeout(() => { burst(x, y, WORD[Math.min(4, combo - 1)]); shake(); fx("boom"); e.classList.add("dead"); foes.forEach(f => f !== e && f.classList.add("flee")); }, 130); return finish(); }
        e.classList.add("no"); beam(e); bonk(); hint(q); talk("blocked", 100, ...q.say);
      };
      foes.forEach(e => tap(e, () => shoot(e)));
      if (!i) await c.teach("hero", () => [{ vi: "wave", el: right, act: () => shoot(right) }]);
      if (!over) { march(); c.answer = q.n; if (i || st.told.hero !== 1) c.ask(...q.say); else c.ask("wave", 100, ...q.say); c.prompt = q.say; }
      await end; dots[i].classList.add("on"); await wait(620); foes.forEach(e => e.remove());
      if (!c.alive) return;
    }
    c.root.classList.remove("wave");

    /* Đoạn 2: đánh trùm */
    const boss = h("div.boss", {}, monster(k)), body = boss.firstChild, HP = 6, bar = range(1, HP).map(() => h("i"));
    quest.replaceChildren(); quest.classList.remove("in"); arena.append(boss); gauge.replaceChildren(h("div.hpbar", { role: "img", "aria-label": "Sức của quái vật" }, bar)); fx("roar"); shake(true);
    await Promise.all([talk("boss"), wait(900)]); if (!c.alive) return;
    const hurt = big => { body.classList.add("hurt"); setTimeout(() => body.classList.remove("hurt"), 620); boss.classList.remove("knock"); void boss.offsetWidth; boss.classList.add("knock"); shake(big); fx("boom"); const n = bar.filter(b => !b.classList.contains("off")).length; bar[n - 1].classList.add("off"); };
    const spit = () => { const [x1, y1] = mid(boss), [x2, y2] = mid(bo), g = h("i.goo", { style: { left: x1 + "px", top: y1 + "px", background: M[k].c } }); arena.append(g); body.classList.add("laugh"); setTimeout(() => body.classList.remove("laugh"), 900); if (!calm) g.animate([{ transform: "translate(-50%,-50%) scale(.5)" }, { transform: `translate(${(x2 - x1) / 2}px,${(y2 - y1) / 2 - 70}px) scale(1.2)` }, { transform: `translate(${x2 - x1}px,${y2 - y1}px) scale(1)` }], { duration: 380 }); gone(g, 370); setTimeout(bonk, 360); };
    const orbs = list => list.map((v, j) => h("button.orb" + (typeof v === "string" ? ".sgn" : ""), { "aria-label": String(v), "data-v": v, style: { "--w": j * -.5 + "s" } }, num(v)));
    const fly = (e, to) => { const [x, y] = mid(e), [tx, ty] = mid(to), g = e.cloneNode(true); g.className = "orb ghost"; g.style.left = x + "px"; g.style.top = y + "px"; arena.append(g); g.animate([{ transform: "translate(-50%,-50%)" }, { transform: `translate(calc(-50% + ${tx - x}px),calc(-50% + ${ty - y}px)) scale(.4)` }], { duration: 260, easing: "ease-in" }); gone(g, 250); };

    for (let i = 0; i < HP - 1; i++) {
      c.round++; let finish; const end = new Promise(r => { finish = r; }); let over = false;
      if (i === 1 || i === 3) { // khiên
        const q = shieldSum(lv.s); c.q = q; c.answer = undefined; const wall = h("div.wall", {}, num(q.n)); boss.append(wall); fx("power");
        quest.replaceChildren(num("?"), sign("+"), num("?"), sign("="), num(q.n)); quest.classList.remove("help");
        const list = orbs(q.list); foot.replaceChildren(...list); let held = null;
        const press = e => {
          if (over || !c.alive) return;
          const slot = quest.querySelectorAll(".num");
          if (held === e) { held = null; e.classList.remove("held"); slot[0].textContent = "?"; return fx("tap"); }
          if (!held) { held = e; e.classList.add("held"); slot[0].textContent = e.dataset.v; fx("tap"); return talk("n" + e.dataset.v); }
          const a = +held.dataset.v, b = +e.dataset.v, was = held; held = null; was.classList.remove("held");
          if (a + b === q.n) { over = true; c.answer = undefined; slot[1].textContent = b; fly(was, boss); fly(e, boss); was.classList.add("spent"); e.classList.add("spent"); return finish(); }
          slot[0].textContent = "?"; spit(); talk("blocked", 100, "shieldno"); list.find(o => +o.dataset.v === q.pair[0]).classList.toggle("hint", lost > 1);
        };
        list.forEach(e => tap(e, () => press(e)));
        await c.teach("heroshield", () => [{ vi: "shield" + q.n, el: wall }, { vi: "g-shield", el: foot }]);
        c.answer = q.pair; c.ask(...q.say);
        await end; if (!c.alive) return; await wait(230);
        const [x, y] = mid(boss); wall.classList.add("crack"); burst(x, y, "RẮC!"); fx("crack"); gone(wall, 400); combo++; await wait(300);
        beam(boss); await wait(130); hurt(true); await wait(620); continue;
      }
      const q = fresh(lv.b, i, 4); c.q = q; c.answer = undefined; show(q);
      const list = orbs(q.list), right = list.find(e => e.dataset.v === String(q.n)); foot.replaceChildren(...list); let bad = 0;
      const press = e => {
        if (over || !c.alive || e.classList.contains("spent")) return;
        if (e === right) { over = true; c.answer = undefined; const mark = [...quest.querySelectorAll(":scope > .num")].find(x => x.textContent === "?"); if (mark) mark.textContent = q.n; fly(e, bo); e.classList.add("spent"); return finish(); }
        e.classList.add("spent"); bad++; spit(); hint(q); if (bad > 1) right.classList.add("hint"); talk("blocked", 100, ...q.say);
      };
      list.forEach(e => tap(e, () => press(e)));
      if (!i) await c.teach("heroboss", () => [{ vi: "boss", el: boss }, { vi: "g-orb", el: right, act: () => press(right) }]);
      if (!over) { c.answer = q.n; c.ask(...q.say); }
      await end; if (!c.alive) return; combo++; await wait(230); if (!c.alive) return;
      const [x, y] = beam(boss); await wait(130); burst(x, y, WORD[Math.min(4, combo - 1)]); hurt(combo > 3); await wait(700);
      if (!c.alive) return;
    }

    /* Đoạn 3: siêu chiêu */
    c.round++; c.q = { super: true }; const need = 10; let taps = 0, fin; const full = new Promise(r => { fin = r; });
    quest.replaceChildren(h("b.num.supertext", {}, "SIÊU CHIÊU")); quest.classList.remove("help");
    const btn = h("button.superbtn", { "aria-label": "Siêu chiêu, bấm thật nhanh" }, h("span.fill"), h("b.num", {}, "0")); foot.replaceChildren(btn); body.classList.add("dizzy"); fx("power");
    tap(btn, () => { if (taps >= need || !c.alive) return; taps++; btn.style.setProperty("--f", taps / need); btn.lastChild.textContent = taps; bo.style.setProperty("--pow", taps / need); bo.classList.add("charge"); fx("count", taps); if (taps === need) { c.answer = undefined; fin(); } });
    c.answer = "super"; c.ask("super");
    await full; if (!c.alive) return; root.Sound.stop(); btn.classList.add("gone");
    const [x, y] = beam(boss, true); c.root.classList.add("flash"); await wait(480); bar.forEach(b => b.classList.add("off")); burst(x, y, "BÙÙÙM!", true); shake(true); fx("boom"); body.classList.remove("dizzy"); body.classList.add("hurt"); boss.classList.add("spin");
    if (!calm) range(0, 9).forEach(d => { const n = h("b.num.freed", { style: { left: x + "px", top: y + "px" } }, String(d)); arena.append(n); n.animate([{ transform: "translate(-50%,-50%) scale(.3)" }, { transform: `translate(${(d - 4.5) * 34}px,${-90 - d * 23 % 90}px) rotate(${int(-40, 40)}deg) scale(1.2)`, opacity: 1, offset: .55 }, { transform: `translate(${(d - 4.5) * 62}px,-420px) scale(.8)`, opacity: 0 }], { duration: 1900, easing: "cubic-bezier(.2,.7,.4,1)" }); gone(n, 1900); });
    await wait(1000); if (!c.alive) return;
    body.className = "mon good"; boss.classList.remove("spin", "knock"); boss.classList.add("friend"); bo.classList.remove("charge"); bo.firstChild.classList.add("happy"); quest.replaceChildren(h("span.saved", {}, M[k].name + " ngoan rồi!")); foot.replaceChildren(); fx("star");
    await Promise.all([talk("tamed"), wait(1700)]); if (!c.alive) return;

    const stars = lost <= 1 ? 3 : lost <= 4 ? 2 : 1, before = power(count(st)), isNew = !(k in st.monsters);
    st.monsters[k] = Math.max(st.monsters[k] || 0, stars); app.save();
    const now = power(count(st)), up = now !== before;
    if (done) return done(stars, up ? { say: ["pow-" + now.id], note: `Siêu Bô có sức mạnh mới: ${now.name}!` } : { say: ["herowin"], note: isNew ? `Đã kết bạn với ${M[k].name}: ${count(st)} trên ${M.length} quái vật.` : "" });
    const nx = k + 1 < M.length && reached(app, k + 1) ? () => fight(app, k + 1) : null;
    app.result({ stars, say: up ? ["pow-" + now.id] : ["herowin"], note: up ? `Siêu Bô có sức mạnh mới: ${now.name}!` : isNew ? `Đã kết bạn với ${count(st)} trên ${M.length} quái vật.` : "", again: () => fight(app, k), next: nx, home: () => menu(app) });
  }

  // Quái vật thứ k đứng ở chặng 3k + 3; bé đi tới đó mới gặp, vì đánh nó cần các bài đã học trước đó
  const reached = (app, k) => k in app.state.monsters || app.reached(3 * k + 2);

  /* Sổ quái vật */
  function menu(app) {
    const st = app.state, n = count(st), next = range(0, M.length - 1).find(k => !(k in st.monsters)), pw = power(n), up = POWER.find(p => p.at > n);
    const cards = M.map((m, k) => { const got = st.monsters[k], ok = reached(app, k);
      return h("button.foecard" + (got ? ".got" : ok ? ".ready" : ".lock"), { "aria-label": ok ? m.name : "Quái vật chưa gặp", style: { "--c": m.c }, onclick: () => { if (!ok) return app.locked(3 * k + 2, "foelock"); fx("star"); fight(app, k); } }, monster(k, got ? ".good" : ""), h("b", {}, ok ? m.name : "Chặng " + (3 * k + 3)), got ? h("span.got3", {}, range(1, 3).map(s => h("i" + (s <= got ? ".on" : "")))) : null); });
    const c = app.screen(h("main.heroes.pw-" + pw.id, {}, h("header.top", {}, app.backBtn(), h("h1", {}, "Siêu Bô"), app.hearBtn()), h("div.herolist", {},
      h("div.herohead", {}, h("div.dots"), hero(), h("div", {}, h("b", {}, pw.name), h("span", {}, up ? `Kết bạn thêm ${up.at - n} quái vật để có ${up.name}.` : next === undefined ? "Cả thành phố đã bình yên!" : "Sức mạnh cao nhất!"))), h("div.foegrid", {}, cards))), app.games);
    app.music(true); c.ask("heroes");
  }
  root.Hero = { LV, question, shieldSum, fight, menu, reached, bossAt: i => i % 3 === 2 ? (i - 2) / 3 : -1 };
})(window);
