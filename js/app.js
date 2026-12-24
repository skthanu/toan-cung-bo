// Nối các màn: chào, bản đồ, bài học, kết quả, trứng nở, phòng trò chơi, trại.
(function (root) {
  const { h, pic, wait, int, pick, range, shuffle, fit, Store } = root.Core;
  const { talk, fx, stop, unlock } = root.Sound;
  const { calf, icon } = root.Bo;
  const { Acts, LANDS } = root;
  // Hai cấp, số chặng xem trong levels.js và tiến độ riêng: state.track là 0 với bé 3–4 tuổi, 1 với bé 5–6 tuổi
  const plan = () => state.track ? root.STATIONS1 : root.STATIONS, passed = () => state.track ? state.stations1 : state.stations;
  const box = document.getElementById("app");
  let kid = Store.kids.list.find(k => k.id === Store.kids.last) || Store.kids.list[0], state, cur = null, back = null, started = false;

  const load = () => { state = Store.load(kid.id); state.track = kid.age === 3 ? 0 : 1; };
  load();

  const app = {
    get state() { return state; }, get kid() { return kid; }, get cur() { return cur; }, get passed() { return passed(); },
    save() { Store.save(kid.id, state); },
    settings() { root.Sound.setMusic(state.settings.music); root.Sound.setSlow(state.settings.slow); },
    music: (on, kind) => root.Sound.music(on, kind),
    wipe(id) { kid = Store.kids.list.find(k => k.id === id); Store.kids.last = id; Store.saveKids(); load(); app.settings(); },
    // Gán tuổi cho một bé; tiến độ của cả hai bộ bài đều giữ nguyên
    setAge(k, age) { k.age = age; Store.saveKids(); if (k === kid) { state.track = age === 3 ? 0 : 1; app.save(); } },
    use(id) { app.save(); kid = Store.kids.list.find(k => k.id === id) || Store.kids.list[0]; Store.kids.last = kid.id; Store.saveKids(); load(); app.settings(); },
  };

  // Đổi màn. Trả về c, "cuộc chơi" hiện tại; c.alive thành false khi bé rời màn này.
  app.screen = (el, onBack = app.map) => {
    if (cur) cur.alive = false;
    stop(); back = onBack;
    const c = cur = { root: el, alive: true, prompt: [], help: null,
      ask(...ids) { c.prompt = ids; if (c.alive) talk(...ids); },
      async teach(key, steps, then) { if (c.alive) await root.Guide.first(app, c, key, steps, () => { if (then) then(); }); } };
    box.replaceChildren(el);
    scrollTo(0, 0);
    return c;
  };
  app.back = () => { fx("tap"); (back || app.map)(); };
  app.backBtn = () => h("button.round.back", { "aria-label": "Quay lại", onclick: app.back }, icon("back"));
  app.hearBtn = () => h("button.round.hear", { "aria-label": "Nghe lại", onclick: () => { fx("tap"); if (cur && cur.prompt.length && !cur.teaching) talk(...cur.prompt); } }, icon("speaker"));
  app.helpBtn = () => h("button.round.help", { "aria-label": "Chỉ cách chơi", onclick: () => { fx("tap"); if (cur && cur.help) cur.help(); } }, "?");
  history.replaceState(1, ""); history.pushState(2, "");
  addEventListener("popstate", () => { history.pushState(2, ""); if (started) app.back(); }); // nút Back của Android

  /* ---------- Chào ---------- */
  app.welcome = () => {
    const many = Store.kids.list.length > 1;
    const go = id => { unlock(); fx("star"); if (id) app.use(id); app.settings(); started = true; app.music(true); app.map(true); };
    app.screen(h("main.hello", {},
      h("div.title", {}, h("div.sums", { "aria-hidden": "true" }, [1, 2, 3].map(n => h("b.num", {}, String(n)))), h("h1", {}, "Toán cùng Bô")),
      calf(),
      many ? h("div.who", {}, Store.kids.list.map(k => h("button.kid", { "aria-label": k.name, onclick: () => go(k.id) }, pic(k.pic), h("b", {}, k.name)))) : h("button.go.big", { "aria-label": "Vào chơi", onclick: () => go() }, icon("next"))), app.welcome);
  };

  // Bé chưa có tuổi thì hỏi bố mẹ một lần, trước khi vào bản đồ
  app.askAge = hello => app.screen(h("main.askage", {}, h("h1", {}, `${kid.name} mấy tuổi?`), h("p", {}, "Bố mẹ chọn giúp bé, để Bô đưa bài vừa sức."),
    h("div.ages", {}, root.AGES.map(a => h("button.age", { onclick: () => { fx("star"); app.setAge(kid, a.age); app.map(hello); } }, pic(a.pic), h("b", {}, a.name), h("span", {}, a.note)))),
    h("small", {}, "Đổi lại lúc nào cũng được trong góc Bố mẹ.")), app.welcome);

  /* ---------- Học rồi mới chơi ---------- */
  // Bài thật sự hiện ra ở chặng i (chặng có quái vật chỉ khởi động ba câu đầu)
  const shown = i => { const s = plan()[i]; return state.track && root.Hero.bossAt(i) >= 0 ? s.slice(0, 3) : s; };
  const distinct = list => list.filter((p, i) => list.findIndex(x => JSON.stringify(x) === JSON.stringify(p)) === i);
  const taught = (act, ok) => distinct(plan().flatMap((_, i) => ok(i) ? shown(i).filter(x => x[0] === act).map(x => x[1]) : []));
  // Các mức của một dạng mà bé đã học ở những chặng đã qua; chưa học thì rỗng
  app.lessons = act => { const k = state.skill[act]; return k && k.last.length ? taught(act, i => i in passed()) : []; };
  app.ready = act => state.settings.open || app.lessons(act).length > 0;
  app.taughtAt = act => plan().findIndex((_, i) => shown(i).some(x => x[0] === act));
  app.reached = i => open(i);
  const rooms = () => root.ROOMS[state.track], allGames = () => rooms().flatMap(r => r[1]);
  const face = id => Acts[id].icon ? Acts[id].icon() : pic(Acts[id].pic);
  // Chạm vào trò còn khóa: nói chặng nào mở; chặng đó tới được rồi thì dẫn bé đi học luôn
  app.locked = async (i, line = "gamelock") => { fx("wrong"); const c = cur, go = open(i); if (await talk(line + (i + 1), ...(go ? [100, "learnfirst"] : [])) && go && c.alive) app.station(i); };
  // Chơi xong một chặng thì trò nào vừa mở
  const gifts = was => allGames().filter(id => app.ready(id) && !was.includes(id)), nowOpen = () => allGames().filter(app.ready);

  /* ---------- Bản đồ ---------- */
  const nextStation = () => { return plan().findIndex((_, k) => !(k in passed())); };
  const open = i => state.settings.open || i in passed() || i === nextStation();
  const starTray = (n = state.stars % 10) => h("span.startray", { "aria-hidden": "true" }, range(1, 10).map(i => h("i" + (i <= n ? ".on" : ""))));
  app.starTray = starTray;

  app.map = async hello => {
    if (!kid.age) return app.askAge(hello);
    if (Store.tired(state)) return app.sleep();
    const N = plan().length, K = N / 6, lands6 = LANDS.slice(0, K), W = innerWidth, u = Math.max(104, Math.min(150, Math.min(W, innerHeight) * .27)), head = u * 1.25, H = (head + 6 * u) * K + u * 1.1, amp = Math.min(W * .27, 230), at = nextStation(), here = at < 0 ? N - 1 : at;
    const pos = i => ({ x: W / 2 + amp * Math.sin(i * 1.12 + .4), y: Math.floor(i / 6) * (head + 6 * u) + head + (i % 6 + .45) * u });
    const lands = lands6.map((l, k) => h(`section.land.l${k + 1}`, { style: { top: k * (head + 6 * u) + "px", height: head + 6 * u + (k === K - 1 ? u * 1.1 : 0) + "px" } },
      l.props.map((p, j) => { const i = k * 6 + j, q = pos(i), left = q.x > W / 2, x = left ? int(4, 14) : int(78, 88); return h("span.prop", { style: { left: x + "%", top: q.y - k * (head + 6 * u) + "px" } }, pic(p)); })));
    const pts = range(0, N - 1).map(pos), d = pts.map((p, i) => { if (!i) return `M${p.x} ${p.y}`; const o = pts[i - 1], m = (o.y + p.y) / 2; return `C${o.x} ${m} ${p.x} ${m} ${p.x} ${p.y}`; }).join("");
    const road = h("div.road", { html: `<svg width="${W}" height="${H}"><path d="${d}" class="r1"/><path d="${d}" class="r2"/></svg>` });
    const stones = pts.map((p, i) => {
      const got = passed()[i], ok = open(i);
      return h("button.stop" + (i in passed() ? ".passed" : "") + (i === at ? ".now" : "") + (ok ? "" : ".shut"), { "aria-label": `Chặng ${i + 1}` + (ok ? "" : ", chưa tới"), style: { left: p.x + "px", top: p.y + "px" }, onclick: () => {
        if (!ok) { fx("wrong"); talk("locked"); sc.scrollTo({ top: pts[here].y - innerHeight * .45, behavior: "smooth" }); return; }
        fx("tap"); app.station(i);
      } }, h("b.num", {}, String(i + 1)), got ? h("span.got3", { "aria-hidden": "true" }, range(1, 3).map(s => h("i" + (s <= got ? ".on" : "")))) : null);
    });
    // Bé 5–6 tuổi: cứ ba chặng có một quái vật đứng chắn đường
    const foes = state.track ? pts.map((p, i) => { const m = root.Hero.bossAt(i); return m < 0 ? null : h("span.mapfoe" + (i in passed() ? ".tame" : open(i) ? ".near" : ""), { style: { left: p.x + (p.x > W / 2 ? -.62 : .62) * u + "px", top: p.y + "px" } }, root.Monsters.monster(m, i in passed() ? ".good" : "")); }) : [];
    const signs = lands6.map((l, k) => h("h2.sign", { style: { top: k * (head + 6 * u) + "px" } }, l.name));
    const bo = h("div.walker.mapbo", { style: { left: pts[here].x + "px", top: pts[here].y + "px" } }, calf());
    const sc = h("div.scroll", {}, h("div.world", { style: { height: H + "px", "--u": u + "px" } }, lands, road, signs, foes, stones, bo));
    const pend = Math.floor(state.stars / 10) > state.friends.length;
    const go = h("button.go", { "aria-label": at < 0 ? "Ôn tập" : `Đi chặng ${at + 1}`, onclick: () => { fx("star"); at < 0 ? app.review() : app.station(at); } }, icon("next"));
    const c = app.screen(h("main.map", {}, sc,
      h("header.maptop", {}, h("button.me", { "aria-label": "Đổi bé hoặc vào góc bố mẹ", onclick: () => { fx("tap"); root.Parents.gate(app); } }, pic(kid.pic), h("span", {}, "Bố mẹ")), h("button.trayBtn", { "aria-label": `${state.stars % 10} ngôi sao, đủ 10 thì trứng nở`, onclick: () => { fx("tap"); const n = 10 - state.stars % 10; pend ? app.hatch() : talk("togo" + Math.min(9, n)); } }, starTray(pend ? 10 : undefined), pic("egg"))),
      h("nav.dock", {}, h("button.dockbtn", { onclick: () => { fx("tap"); app.games(); } }, pic("ui-games"), h("b", {}, "Trò chơi")), go, h("button.dockbtn", { onclick: () => { fx("tap"); app.farm(); } }, pic("ui-farm"), h("b", {}, "Trại"), pend ? h("i.badge", {}, "1") : null))), app.map);
    sc.scrollTop = pts[here].y - innerHeight * .45;
    if (hello === true) c.ask("hello"); else c.prompt = ["map"];
    if (hello === true && !state.told.map) { await wait(1900); await c.teach("map", () => [{ vi: "g-go", el: go, act: () => go.click() }]); }
  };
  let turnT; addEventListener("resize", () => { clearTimeout(turnT); turnT = setTimeout(() => { if (cur && cur.root.matches(".map") && !cur.teaching) app.map(); }, 250); });

  /* ---------- Một lượt chơi gồm nhiều câu hỏi ---------- */
  // plan: [[kiểu, mức], …]. onEnd(số sao, số câu đúng ngay)
  async function run(list, tone, onEnd, onBack) {
    const stage = h("section.stage"), foot = h("footer.foot"), marks = list.map(() => h("i")), rider = h("span.rider", {}, calf());
    const ruler = h("div.ruler", { "aria-hidden": "true", style: { "--n": list.length } }, marks, rider);
    const c = app.screen(h("main.play." + tone, {}, h("header.top", {}, app.backBtn(), ruler, app.hearBtn(), app.helpBtn()), stage, foot), onBack);
    app.music(false);
    Object.assign(c, { stage, foot });
    const used = new Set(); let good = 0;
    for (let i = 0; i < list.length; i++) {
      const [act, p] = list[i], A = Acts[act];
      let q; for (let t = 0; t < 12; t++) { q = A.make(p); if (!used.has(act + q.key)) break; }
      used.add(act + q.key);
      stage.className = "stage a-" + act; stage.replaceChildren(); foot.className = "foot"; foot.replaceChildren(); foot.style.cssText = "";
      ruler.style.setProperty("--at", i);
      c.act = act; c.q = q; c.round = i; c.help = null;
      const r = await A.play(c, q);
      if (!c.alive) return;
      if (act !== "trace") Store.note(state, act, r.ok); else Store.note(state, act, true);
      if (r.ok) good++;
      app.save();
      marks[i].className = "on"; ruler.style.setProperty("--at", i + 1);
      foot.classList.add("over");
      const cheer = r.quiet && !r.ok ? null : pick(["yes1", "yes2", "yes3", "yes4", "yes5"]);
      if (r.quiet) { await talk(cheer, 100); if (c.alive && r.after) await r.after(); if (c.alive) await talk(...r.say); }
      else await Promise.all([talk(cheer, 120, ...r.say), r.after && r.after()]);
      if (!c.alive) return;
      await wait(420);
      if (!c.alive) return;
    }
    const miss = list.length - good;
    onEnd(miss <= 1 ? 3 : good >= list.length / 2 ? 2 : 1, good);
  }

  // Câu ôn: ưu tiên kiểu bài bé hay sai trong những chặng đã qua.
  function reviewItem(before) {
    const past = plan().slice(0, before).flat();
    const weight = ([a]) => { const s = Store.score(state, a); return (s == null ? .7 : s) + Math.random() * .5; };
    return past.map(x => [x, weight(x)]).sort((a, b) => a[1] - b[1])[0][0];
  }
  app.station = i => {
    const spec = plan()[i], n = state.track ? Math.max(i < 3 ? 5 : 4, spec.length) : i < 3 ? 6 : 5, // cấp lớp 1 mỗi câu có nhiều ô phải điền nên ít câu hơn
      list = range(0, n - 1).map(k => spec[Math.floor(k * spec.length / n)]);
    if (i >= 3) list.push(reviewItem(i));
    const foe = state.track ? root.Hero.bossAt(i) : -1, was = nowOpen();
    if (foe >= 0) { // khởi động ba câu rồi đánh quái vật
      const go = () => app.station(i), nx = i + 1 < plan().length ? () => app.station(i + 1) : app.map;
      run(spec.length > 2 ? spec.slice(0, 3) : [spec[0], spec[1], spec[0]], "l" + (Math.floor(i / 6) + 1), warm => root.Hero.fight(app, foe, { home: app.map, done: (won, more) => {
        const stars = Math.max(1, Math.round((warm + won) / 2)); passed()[i] = Math.max(passed()[i] || 0, stars);
        app.result({ stars, ...more, gift: gifts(was), again: go, next: nx }); } }));
      return;
    }
    run(list, "l" + (Math.floor(i / 6) + 1), stars => {
      passed()[i] = Math.max(passed()[i] || 0, stars);
      app.result({ stars, gift: gifts(was), again: () => app.station(i), next: i + 1 < plan().length ? () => app.station(i + 1) : app.map });
    }, app.map);
  };
  app.review = () => run(range(1, 6).map(() => reviewItem(plan().length)), "l" + int(1, 5), stars => app.result({ stars, again: app.review, next: null }), app.map);
  // Trò chơi chỉ ra những mức bé đã học. Lần đầu vào mức học gần nhất, được 3 sao thì lên, khó quá thì lùi.
  // Bố mẹ bật "Mở hết" thì dùng đủ các mức có sẵn của dạng bài.
  const levels = act => state.settings.open ? Acts[act].lv : app.lessons(act), level = act => { const n = levels(act).length, k = state.skill[act]; return Math.min(k && k.at !== undefined ? k.at : state.settings.open ? 0 : n - 1, n - 1); };
  app.play = act => {
    if (!app.ready(act)) return app.locked(app.taughtAt(act));
    const lv = levels(act), at = level(act), k = state.skill[act] = state.skill[act] || { last: [] };
    k.at = at;
    run(range(1, 5).map(() => [act, lv[at]]), "l" + (Object.keys(Acts).indexOf(act) % 5 + 1), stars => {
      k.at = Math.max(0, Math.min(lv.length - 1, at + (stars === 3 ? 1 : stars === 1 ? -1 : 0)));
      app.result({ stars, again: () => app.play(act), next: null, home: app.games });
    }, app.games);
  };

  /* ---------- Kết quả: sao rơi vào khay mười ô, đầy khay thì có trứng ---------- */
  function confetti(el) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    range(1, 26).forEach(i => { const e = h(`i.bit.c${i % 5}`, { style: { left: int(4, 96) + "%", "--d": Math.random() * .7 + "s", "--x": int(-60, 60) + "px" } }); el.append(e); setTimeout(() => e.remove(), 3600); });
  }
  app.result = async ({ stars, say, note, gift = [], again, next, home = app.map }) => {
    const before = state.stars % 10, crossed = before + stars >= 10;
    state.stars += stars; app.save(); app.music(true);
    const tray = starTray(before), cells = [...tray.children];
    const late = Store.tired(state), pend = Math.floor(state.stars / 10) > state.friends.length;
    const more = pend ? app.hatch : late ? app.sleep : next || again;
    const btns = h("div.ends", {}, h("button.round.mid", { "aria-label": "Về", onclick: () => { fx("tap"); home(); } }, icon("back")), h("button.go", { "aria-label": pend ? "Mở trứng" : "Đi tiếp", onclick: () => { fx("star"); more(); } }, pend ? pic("egg") : icon("next")), next && !pend && !late ? h("button.round.mid.redo", { "aria-label": "Chơi lại", onclick: () => { fx("tap"); again(); } }, icon("again")) : null);
    const c = app.screen(h("main.result", {}, h("div.three", {}, range(1, 3).map(i => h("span.star" + (i <= stars ? ".on" : ""), {}, pic("star")))), calf("happy"), note ? h("p", {}, note) : null, gift.length ? h("div.gifts", {}, h("b", {}, "Mở trò mới!"), gift.slice(0, 3).map(id => h("button.card.gift", { onclick: () => { fx("star"); app.play(id); } }, h("span.face", {}, face(id)), h("b", {}, Acts[id].name)))) : null, h("div.traybox", {}, tray, pic("egg")), btns), home);
    c.stars = stars;
    fx("star"); confetti(c.root);
    c.prompt = [...(say || ["stars" + stars]), ...(gift.length ? [150, "newgame"] : [])];
    const said = talk(300, ...c.prompt);
    for (let i = 0; i < stars && before + i < 10; i++) { await wait(420); if (!c.alive) return; cells[before + i].classList.add("on", "new"); fx("count", before + i + 1); }
    if (crossed) { tray.classList.add("full"); }
    if (await said && c.alive && pend) c.ask("egg"); else if (c.alive && !pend && !say && !gift.length) talk(250, "togo" + (10 - state.stars % 10 > 9 ? 9 : 10 - state.stars % 10));
  };

  /* ---------- Trứng nở ---------- */
  app.hatch = async () => {
    const F = root.FRIENDS, id = F.find(f => !state.friends.includes(f)) || pick(F);
    let taps = 0;
    const crack = h("span.crack", { html: '<svg viewBox="0 0 100 100"><path d="M50 8l-7 15 11 9-9 12"/><path d="M45 44l14 8-10 12 12 9"/><path d="M12 56l13-6 9 11 11-6M88 52l-13 5-8-8-8 3"/></svg>' });
    const egg = h("button.bigegg", { "aria-label": "Chạm cho trứng nở" }, pic("egg"), crack), c = app.screen(h("main.hatch", {}, egg), app.map);
    c.ask("hatch");
    let hit = 0;
    const knock = async () => {
      if (Date.now() - hit < 220) return; hit = Date.now();
      taps++; fx("crack"); egg.dataset.taps = taps; egg.classList.remove("rock"); void egg.offsetWidth; egg.classList.add("rock");
      if (taps !== 3) return;
      state.friends.push(id); app.save();
      egg.disabled = true; await wait(350); if (!c.alive) return;
      egg.remove(); confetti(c.root); fx("star");
      const go = h("button.go", { "aria-label": "Về trại", onclick: () => { fx("star"); app.farm(); } }, icon("next"));
      c.root.append(h("div.newborn", {}, pic("f-" + id)), h("p.name", {}, root.LINES["f-" + id].replace("!", "")), go);
      c.ask("newfriend", 200, "f-" + id);
    };
    root.Core.tap(egg, knock);
  };

  /* ---------- Trại ---------- */
  app.farm = () => {
    const n = state.friends.length, pend = Math.floor(state.stars / 10) > n;
    const pals = state.friends.map((f, i) => { const e = h("button.pal", { "aria-label": root.LINES["f-" + f].replace("!", ""), style: { "--y": (i * 37 % 23) - 11 + "%", "--w": -(i * 7 % 30) / 10 + "s" }, onclick: () => { e.classList.remove("hop"); void e.offsetWidth; e.classList.add("hop"); fx("hop"); talk("f-" + f); } }, pic("f-" + f)); return e; });
    const field = h("div.field", {}, pals);
    const c = app.screen(h("main.farm", {}, h("header.top", {}, app.backBtn(), h("h1", {}, "Trại của Bô"), n ? h("button.countall", { onclick: () => all() }, h("b.num", {}, "1 2 3")) : null, app.hearBtn()),
      h("div.hills", { "aria-hidden": "true" }, pic("tree"), pic("ui-farm"), pic("pine")), field,
      h("div.farmfoot", {}, h("div.farmbo", {}, calf()), h("div.traybox", {}, starTray(pend ? 10 : undefined), pic("egg")), pend ? h("button.go", { "aria-label": "Mở trứng", onclick: () => app.hatch() }, pic("egg")) : null)), app.map);
    if (n) fit(field, n, { max: 170, gap: 12 });
    async function all() {
      fx("tap"); pals.forEach(e => { delete e.dataset.n; });
      if (!await talk("farmcount")) return;
      for (let i = 0; i < n; i++) { if (!c.alive) return; pals[i].dataset.n = i + 1; pals[i].classList.remove("hop"); void pals[i].offsetWidth; pals[i].classList.add("hop"); fx("count", i + 1); if (!await talk("n" + (i + 1))) return; }
      if (n <= 24) talk("friends" + n);
    }
    c.ask(...(n ? ["farm"] : ["farmempty"]));
  };

  /* ---------- Phòng trò chơi ---------- */
  app.games = () => {
    const lock = i => h("span.lock2", {}, icon("lock"), h("b", {}, "Chặng " + (i + 1)));
    const card = (id, name, icn, ok, at, go, dots) => h("button.card.g-" + id + (ok ? "" : ".off"), { "aria-label": ok ? name : `${name}, mở ở chặng ${at + 1}`, "data-act": id, onclick: () => { if (!ok) return app.locked(at); fx("star"); go(); } }, h("span.face", {}, icn), h("b", {}, name), ok ? dots : lock(at));
    // Chấm: đang ở mức mấy trên tổng số mức bản đồ sẽ dạy, nhiều quá thì gộp còn sáu chấm
    const dots = id => { const all = state.settings.open ? Acts[id].lv.length : taught(id, () => true).length, n = Math.min(6, all), on = Math.ceil((level(id) + 1) / all * n), k = state.skill[id]; return [k && (k.at !== undefined || k.lv !== undefined) ? null : h("i.fresh", {}, "Mới"), h("span.lv", { "aria-label": `Mức ${level(id) + 1} trên ${all}` }, range(1, n).map(i => h("i" + (i <= on ? ".on" : ""))))]; };
    const game = id => card(id, Acts[id].name, face(id), app.ready(id), app.taughtAt(id), () => app.play(id), app.ready(id) ? dots(id) : null);
    const shut = allGames().filter(id => !app.ready(id)).sort((a, b) => app.taughtAt(a) - app.taughtAt(b)), some = shut.length < allGames().length, soon = shut.slice(0, 6);
    const heroOk = root.Hero.reached(app, 0), skyAt = root.Sky.opensAt(state), skyOk = state.settings.open || skyAt in passed();
    const c = app.screen(h("main.games", {}, h("header.top", {}, app.backBtn(), h("h1", {}, "Trò chơi"), app.hearBtn()), h("div.cards", {},
      state.track ? h("button.card.g-hero" + (heroOk ? "" : ".off"), { onclick: () => { if (!heroOk) return app.locked(2, "foelock"); fx("star"); root.Hero.menu(app); } }, h("div.dots"), root.Monsters.hero(), h("b", {}, "Siêu Bô đánh quái vật"), heroOk ? root.Monsters.monster(Math.min(root.Monsters.M.length - 1, Object.keys(state.monsters).length)) : lock(2)) : null,
      card("sky", "Nhảy mây", calf(), skyOk, skyAt, () => root.Sky.play(app)),
      rooms().flatMap(([title, ids]) => { const on = ids.filter(app.ready); return on.length ? [h("h2.room", {}, title), on.map(game)].flat() : []; }),
      soon.length ? [h("h2.room", {}, "Học thêm để mở"), ...soon.map(game), shut.length > soon.length ? h("p.room.rest", {}, `Còn ${shut.length - soon.length} trò nữa mở dần khi bé đi tiếp trên bản đồ.`) : null] : null)), app.map);
    app.music(true); c.ask(some || skyOk ? "games" : "nogames");
  };

  /* ---------- Hết giờ ---------- */
  app.sleep = () => {
    app.music(false);
    const c = app.screen(h("main.night", {}, pic("moon"), calf("sleep"), h("p", {}, "Hôm nay bé chơi đủ rồi. Mai chơi tiếp nhé!"), h("button.plain", { onclick: () => root.Parents.gate(app) }, "Bố mẹ cho chơi thêm")), app.sleep);
    c.ask("sleep");
  };

  setInterval(() => { if (started && !document.hidden && cur && !cur.root.matches(".night, .parents, .gate")) { Store.addSeconds(state, 5); app.save(); } }, 5000);
  addEventListener("pagehide", () => app.save());
  document.addEventListener("contextmenu", e => e.preventDefault());
  document.addEventListener("dblclick", e => e.preventDefault());

  root.App = app;
  app.welcome();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => { /* không sao, chỉ là chưa chơi được khi mất mạng */ });
})(window);
