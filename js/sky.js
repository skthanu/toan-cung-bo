// Nhảy mây: đếm lên trời, càng cao câu hỏi càng khó. Ba quả bóng bay là ba lần được sai. Không tính giờ.
(function (root) {
  const { h, pic, wait, int, pick, range, shuffle, tap } = root.Core;
  const { talk, fx } = root.Sound;
  const { calf } = root.Bo;
  const { num, near, sum, value, askOf } = root.ActKit;
  const COLS = [18, 50, 82], ROW = 42, PERCH = 82;
  const PASS = { 4: "sun", 9: "rainbow", 14: "butterfly", 19: "moon", 24: "planet", 29: "rocket", 34: "f-whale", 39: "f-unicorn", 44: "f-dragon" };

  // Nhảy mây mở sau chặng dạy đếm tiếp tới 10 (bé 3–4 tuổi) hoặc chặng cộng đầu tiên (bé 5–6 tuổi)
  const opensAt = st => st.track ? 0 : 10;
  // Mười mây đầu là đếm 1 đến 10; sau đó trộn các kiểu. Chỉ hỏi những gì bé đã học trên bản đồ.
  function ask(at, st) {
    if (st.track) { // cấp lớp 1: tính ngay từ mây đầu tiên
      const all = st.settings.open, tells = all ? root.Acts.calc.lv : root.App.lessons("calc"), p = tells.length ? tells[Math.min(tells.length - 1, at >> 2)] : { op: "+", max: 7 };
      if (at > 5 && (all || root.App.ready("fill")) && Math.random() < .3) { const t = int(5, all || 10 in st.stations1 ? 10 : 7), a = int(1, t - 1); return { n: t - a, board: [num(a), h("i", {}, "+"), num("?"), h("i", {}, "="), num(t)], say: [`fill-${a}-${t}`], hi: 10 }; }
      const s = sum(p);
      return { n: value(s), board: [num(s[0]), h("i", {}, s[1]), num(s[2])], say: askOf(s), hi: Math.max(s[0], value(s)) > 20 ? 99 : s[0] > 10 || value(s) > 10 ? 20 : 10 };
    }
    if (at < 10) return { n: at + 1, board: at ? [...range(Math.max(1, at - 1), at).map(num), num("?")] : [num("?")], say: at < 3 ? ["skynext"] : [], hi: 10 };
    const has = i => st.settings.open || i in st.stations, kinds = ["next", "stars"];
    if (has(18)) kinds.push("add", "add");
    if (has(20)) kinds.push("sub", "sub");
    const k = pick(kinds);
    if (k === "next") { const a = int(1, at < 18 || !has(25) ? 8 : 17); return { n: a + 2, board: [num(a), num(a + 1), num("?")], say: ["skynext"], hi: 20 }; }
    if (k === "stars") { const n = int(3, 9); return { n, board: [h("span.few", {}, range(1, n).map(() => pic("star")))], say: ["ask-star"], hi: 10 }; }
    const t = int(3, at < 20 ? 6 : 10), a = int(1, t - 1);
    return k === "add" ? { n: t, board: [num(a), h("i", {}, "+"), num(t - a)], say: [`addq-${a}-${t - a}`], hi: 10 } : { n: t - a, board: [num(t), h("i", {}, "–"), num(a)], say: [`subq-${t}-${a}`], hi: 10 };
  }

  async function play(app) {
    const st = app.state, board = h("div.sky-board"), lives = h("div.lives", {}, range(1, 3).map(() => pic("balloon"))), score = h("b.sky-score", {}, "0"), air = h("div.air"), bo = h("div.walker.jumper", { style: { left: "50%", top: PERCH + "%" } }, calf());
    let perch = h("span.cloud", { style: { left: "50%", top: PERCH + "%" } });
    air.append(perch, bo);
    const c = app.screen(h("main.sky", {}, h("header.top", {}, app.backBtn(), board, app.hearBtn(), app.helpBtn()), h("div.sky-side", {}, lives, score), air));
    let at = 0, left = 3;
    app.music(true);
    while (c.alive && left > 0) {
      const q = ask(at, st);
      board.replaceChildren(...q.board); board.classList.remove("in"); void board.offsetWidth; board.classList.add("in");
      const clouds = near(q.n, 3, 1, q.hi).map((v, i) => h(`button.cloud`, { "aria-label": String(v), "data-v": v, style: { left: COLS[i] + "%", top: "-16%" } }, num(v)));
      air.append(...clouds); void air.offsetWidth;
      clouds.forEach(e => { e.style.top = ROW + "%"; });
      const right = clouds.find(e => +e.dataset.v === q.n);
      if (PASS[at]) { const p = h("span.passing", { style: { left: pick([22, 76]) + "%" } }, pic(PASS[at])); air.prepend(p); p.addEventListener("animationend", () => p.remove()); }
      let finish; const over = new Promise(r => { finish = r; });
      let done = false;
      const go = e => {
        if (done || !c.alive) return;
        if (e === right) { done = true; c.answer = null; return finish(true); }
        e.disabled = true; e.classList.add("poof"); fx("wrong");
        const b = lives.children[--left]; if (b) b.classList.add("lost");
        if (left <= 0) { done = true; right.classList.add("hint"); return finish(false); }
        talk("skyoops");
      };
      clouds.forEach(e => tap(e, () => go(e)));
      if (!at) await c.teach("sky", () => [{ vi: "sky", el: right, act: () => go(right) }]);
      if (!done) c.ask(...(at ? q.say : ["sky"]));
      c.prompt = q.say.length ? q.say : ["skynext"]; c.answer = q.n;
      if (!await over || !c.alive) break;
      at++; score.textContent = at; fx("hop");
      bo.style.left = right.style.left; bo.style.top = ROW + "%"; bo.classList.add("up");
      if ((!st.track && at <= 10) || !q.say.length) talk("n" + q.n);
      await wait(430);
      fx("right"); bo.classList.remove("up");
      c.root.style.setProperty("--h", Math.min(1, at / 40)); c.root.dataset.sky = at < 10 ? 0 : at < 20 ? 1 : at < 30 ? 2 : 3;
      const old = perch; old.style.top = "125%"; clouds.forEach(e => { if (e !== right) e.style.top = "125%"; });
      right.style.top = bo.style.top = PERCH + "%"; right.disabled = true; perch = right;
      setTimeout(() => { old.remove(); clouds.forEach(e => { if (e !== right) e.remove(); }); }, 700);
      await wait(520);
    }
    if (!c.alive) return;
    await wait(700);
    const best = at > st.best; if (best) st.best = at;
    app.save();
    app.result({ stars: at >= 12 ? 3 : at >= 5 ? 2 : 1, say: [best ? "skybest" : "skyend"], note: `Bô nhảy được ${at} đám mây. Cao nhất: ${st.best}.`, again: () => play(app), next: null });
  }
  root.Sky = { opensAt, ask, play };
})(window);
