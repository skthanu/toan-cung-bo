// Chỉ cách chơi: lần đầu vào một trò thì màn hình tối lại, sáng một chỗ, bàn tay chỉ vào, vừa đọc vừa hiện chữ.
// Bước có "act" thì bé phải tự chạm đúng chỗ mới đi tiếp, để bé học bằng tay. Nút "?" ở đầu trò chơi chỉ lại từ đầu.
(function (root) {
  const { h, pic, wait } = root.Core;
  const { talk, fx } = root.Sound;
  const TEXT = root.LINES;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // Mỗi bước: { vi: mã lời dặn, say: [...] nếu đọc thêm câu khác, el: phần tử, khung hoặc hàm trả về chúng,
  //   act: việc sẽ làm khi bé chạm đúng, track: giây => [x, y] nếu bàn tay phải rê }
  async function coach(ctx, steps) {
    const hole = h("i.coach-hole"), hand = h("span.coach-hand", {}, pic("ui-point")), words = h("p.coach-words"), layer = h("div.coach", { role: "status" }, hole, hand, words);
    let step = null, done = () => {}, ready = false, began = 0, placed = "", box = null, tapped = 0;
    const spot = s => { const v = typeof s.el === "function" ? s.el() : s.el; return !v ? null : v.getBoundingClientRect ? (v.isConnected ? v.getBoundingClientRect() : null) : v; };

    function place(r) {
      const x = clamp(r.left - 6, 4, innerWidth - 40), y = clamp(r.top - 6, 4, innerHeight - 40), right = clamp(r.right + 6, x + 36, innerWidth - 4), bottom = clamp(r.bottom + 6, y + 36, innerHeight - 4);
      const low = (y + bottom) / 2 > innerHeight / 2, tall = words.offsetHeight, reach = step.track ? 14 : hand.offsetHeight + 16;
      box = { left: x, top: y, right, bottom };
      for (const [k, v] of Object.entries({ left: x, top: y, width: right - x, height: bottom - y })) hole.style[k] = v + "px";
      hand.classList.toggle("down", low && !step.track);
      if (!step.track) { hand.style.left = clamp((x + right) / 2, 45, innerWidth - 45) + "px"; hand.style.top = (low ? y - 8 : bottom + 8) + "px"; }
      words.style.top = clamp(low ? y - reach - tall : bottom + reach, 8, innerHeight - tall - 8) + "px";
    }
    function frame(now) {
      if (!layer.isConnected) return;
      if (!ctx.alive) return done();
      if (step) {
        const r = spot(step);
        if (!r) done(); // chỗ cần chỉ không còn nữa
        else {
          const key = [r.left, r.top, r.right, r.bottom, words.offsetHeight, innerWidth, innerHeight].map(Math.round).join();
          if (key !== placed) { placed = key; place(r); }
          if (step.track) { began = began || now; const [x, y] = step.track((now - began) / 1000); hand.style.left = x + "px"; hand.style.top = y + "px"; }
        }
      }
      requestAnimationFrame(frame);
    }
    // Nghe cả pointerup lẫn click: bé hay miết tay lúc chạm, khi đó trình duyệt không báo click.
    const tap = e => {
      if (e.type === "click" && Date.now() - tapped < 600) return;
      tapped = Date.now();
      if (!ready || !step || !box) return;
      const inside = e.detail === 0 && e.type === "click" || (e.clientX > box.left - 16 && e.clientX < box.right + 16 && e.clientY > box.top - 16 && e.clientY < box.bottom + 16);
      if (step.act && !inside) { fx("tap"); hand.classList.remove("again"); void hand.offsetWidth; hand.classList.add("again"); return; }
      const act = step.act;
      step = null; fx("tap");
      if (act) act();
      done();
    };
    layer.addEventListener("pointerup", tap); layer.addEventListener("click", tap);

    ctx.teaching = true; ctx.root.classList.add("teaching");
    ctx.root.append(layer);
    requestAnimationFrame(frame);
    let last = null;
    for (const s of steps) {
      if (!ctx.alive || !spot(s)) continue;
      const over = new Promise(ok => { done = ok; });
      words.textContent = TEXT[s.vi];
      layer.classList.toggle("act", !!s.act); layer.classList.toggle("free", !!s.track);
      began = 0; placed = ""; ready = false; step = last = s;
      wait(600).then(() => { if (step === s) ready = true; }); // chạm quá sớm là bé còn đang nghịch
      const say = s.say || [s.vi];
      if (s.act) {
        (async () => { for (let i = 0; i < 4 && step === s && ctx.alive; i++) { await talk(200, ...say); await wait(5000); } })();
        await over;
      } else await Promise.race([Promise.all([talk(200, ...say), wait(s.track ? 4200 : 2200)]).then(() => wait(600)), over]);
      step = null;
      if (!ctx.alive) break;
    }
    if (ctx.alive && !(last && last.act)) root.Sound.stop(); // bước cuối do bé làm thì để trò chơi nói tiếp
    await wait(60); // giữ lớp phủ thêm chút để cú chạm không lọt xuống dưới
    ctx.teaching = false; ctx.root.classList.remove("teaching");
    layer.remove();
  }

  // steps: hàm trả về các bước theo tình huống lúc đó. then: việc làm sau khi chỉ xong (thường là hỏi lại câu đang hỏi).
  async function first(app, ctx, key, steps, then) {
    const run = async () => {
      const list = ctx.alive && !ctx.teaching ? steps().filter(Boolean) : [];
      if (!list.length) return false;
      await coach(ctx, list);
      if (ctx.alive && then) then();
      return ctx.alive;
    };
    ctx.help = run;
    if (!app.state.told[key] && await run()) { app.state.told[key] = 1; app.save(); }
  }

  root.Guide = { coach, first };
})(window);
