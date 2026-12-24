// Góc bố mẹ: xem bé vững phần nào, giờ chơi, cài đặt, hồ sơ từng bé.
(function (root) {
  const { h, pic, int, range, Store } = root.Core;
  const { fx } = root.Sound;
  const FACES = ["cat", "f-dog", "f-rabbit", "f-panda", "f-fox", "f-lion", "f-koala", "f-frog", "f-unicorn", "f-dino", "car", "rocket"];

  // Cổng: phép nhân, trẻ 5 tuổi chưa làm được.
  function gate(app) {
    const a = int(6, 9), b = int(6, 9), out = h("b.num", {}, "?");
    let typed = "";
    const key = v => { fx("tap"); typed = v === "x" ? "" : (typed + v).slice(-2); out.textContent = typed || "?"; if (+typed === a * b) open(app); else if (typed.length === 2) setTimeout(() => { typed = ""; out.textContent = "?"; }, 350); };
    const from = Store.tired(app.state) ? app.sleep : app.map;
    app.screen(h("main.gate", {}, h("header.top", {}, app.backBtn(), h("h1", {}, "Dành cho bố mẹ")), h("p", {}, "Bấm kết quả phép nhân để vào."), h("div.eq", {}, h("b.num", {}, String(a)), h("i", {}, "×"), h("b.num", {}, String(b)), h("i", {}, "="), out), h("div.keys", {}, [1, 2, 3, 4, 5, 6, 7, 8, 9, "x", 0].map(k => h("button", { "aria-label": k === "x" ? "Xóa" : String(k), onclick: () => key(k) }, k === "x" ? "Xóa" : String(k))))), from);
  }

  function open(app) {
    const st = app.state, S = st.settings, day = Store.today(), min = Math.round((st.days[day] || 0) / 60);
    const redraw = () => { const y = document.querySelector(".parents .sheet").scrollTop; open(app); document.querySelector(".parents .sheet").scrollTop = y; };
    const toggle = (key, name, note) => h("label.row", {}, h("span", {}, h("b", {}, name), h("small", {}, note)), h("input", { type: "checkbox", checked: S[key], onchange: e => { S[key] = e.target.checked; app.save(); app.settings(); } }));
    const skills = Object.entries(root.Acts).filter(([id]) => id !== "trace" && st.skill[id] && st.skill[id].last.length).map(([id, A]) => ({ A, s: Store.score(st, id), n: st.skill[id].last.length })).sort((a, b) => a.s - b.s);
    const word = x => x.n < 4 ? "Mới làm quen" : x.s >= .85 ? "Đã vững" : x.s >= .6 ? "Đang tiến bộ" : "Cần chơi thêm";
    const weak = skills.find(x => x.n >= 4 && x.s < .85) || skills[0];
    const last = range(0, 6).map(i => Math.round((st.days[day - 6 + i] || 0) / 60)), top = Math.max(10, ...last), names = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    const kids = Store.kids.list, me = app.kid;
    let sure = false;
    app.screen(h("main.parents", {}, h("header.top", {}, app.backBtn(), h("h1", {}, "Góc bố mẹ")), h("div.sheet", {},
      h("section", {}, h("h2", {}, `Tiến bộ của ${me.name}`),
        h("p", {}, `Cấp ${st.track ? "Vào lớp 1" : "Làm quen"}: đã qua ${Object.keys(app.passed).length} trên 30 chặng, được ${st.stars} ngôi sao, nuôi ${st.friends.length} bạn trong trại.`),
        weak ? h("p.tip", {}, h("b", {}, `Thử ở nhà (${weak.A.name.toLowerCase()}): `), weak.A.tip) : h("p", {}, "Bé chơi xong chặng đầu tiên thì kết quả sẽ hiện ở đây."),
        skills.map(x => h("div.skill", {}, h("span", {}, x.A.name), h("i.bar", {}, h("i", { style: { width: Math.round(x.s * 100) + "%" } })), h("em", {}, word(x)))),
        skills.length ? h("small", {}, "Tính theo 20 câu gần nhất của mỗi phần, chỉ kể lần chạm đầu tiên.") : null),
      h("section", {}, h("h2", {}, "Cấp độ"), h("p", {}, "Mỗi cấp có 30 chặng và nhớ riêng bé đã đi tới đâu, đổi qua lại lúc nào cũng được."),
        [["Vào lớp 1", "Cộng trừ trong 10, dạng 12 + 3, điền số, so sánh phép tính, tách số, xếp số đến 20, đo đoạn thẳng.", 1], ["Làm quen", "Đếm, viết số, nhận hình, thêm bớt bằng hình.", 0]].map(([name, note, v]) => h("label.row", {}, h("span", {}, h("b", {}, name), h("small", {}, note)), h("input", { type: "radio", name: "track", checked: st.track === v, onchange: () => { st.track = v; app.save(); redraw(); } })))),
      h("section", {}, h("h2", {}, "Giờ chơi"),
        h("div.week", { role: "img", "aria-label": "Số phút chơi 7 ngày qua: " + last.join(", ") }, last.map((m, i) => { const w = new Date(); w.setDate(w.getDate() - 6 + i); return h("div", {}, h("b", {}, m ? String(m) : ""), h("i", { style: { height: Math.round(m / top * 100) + "%" } }), h("span", {}, i === 6 ? "Nay" : names[w.getDay()])); })),
        h("div.row", {}, h("span", {}, h("b", {}, "Mỗi ngày chơi tối đa"), h("small", {}, `Hôm nay đã chơi ${min} phút.`)), h("select", { "aria-label": "Mỗi ngày chơi tối đa", onchange: e => { S.limit = +e.target.value; app.save(); redraw(); } }, [10, 15, 20, 30, 45, 0].map(m => h("option", { value: m, selected: S.limit === m }, m ? m + " phút" : "Không giới hạn")))),
        S.limit ? h("button.plain", { onclick: () => { Store.more(st, 10); app.save(); fx("star"); app.map(); } }, "Cho chơi thêm 10 phút") : null),
      h("section", {}, h("h2", {}, "Cài đặt"),
        toggle("music", "Nhạc nền", "Tự nhỏ lại khi Bô nói."), toggle("slow", "Bô nói chậm", "Cho bé mới làm quen."), toggle("open", "Mở hết các chặng", "Dùng khi bé đã biết phần đầu, muốn vào thẳng phần sau.")),
      h("section", {}, h("h2", {}, "Hồ sơ các bé"), h("p", {}, "Mỗi bé có bản đồ, sao và trại riêng. Có từ hai bé thì lúc mở app sẽ hỏi bé nào chơi."),
        kids.map(k => h("div.row.person" + (k === me ? ".on" : ""), {}, h("button.facebtn", { "aria-label": "Đổi hình của " + k.name, onclick: () => { k.pic = FACES[(FACES.indexOf(k.pic) + 1) % FACES.length]; Store.saveKids(); redraw(); } }, pic(k.pic)),
          h("input", { type: "text", maxlength: 14, value: k.name, "aria-label": "Tên bé", onchange: e => { k.name = e.target.value.trim() || "Bé"; Store.saveKids(); redraw(); } }), k === me ? h("em", {}, "Đang chơi") : h("button.plain", { onclick: () => { app.use(k.id); redraw(); } }, "Chọn"))),
        kids.length < 6 ? h("button.plain", { onclick: () => { const id = Math.max(...kids.map(k => k.id)) + 1; kids.push({ id, name: "Bé " + (kids.length + 1), pic: FACES.find(f => !kids.some(k => k.pic === f)) || "cat" }); app.use(id); redraw(); } }, "Thêm bé") : null,
        h("button.plain.warn", { onclick: e => {
          if (!sure) { sure = true; e.target.textContent = `Bấm lần nữa để xóa hết của ${me.name}`; return; }
          Store.drop(me.id);
          if (kids.length > 1) { kids.splice(kids.indexOf(me), 1); Store.saveKids(); }
          const keep = me.id; app.wipe(kids.length && kids.includes(me) ? keep : kids[0].id); redraw();
        } }, kids.length > 1 ? `Xóa hồ sơ ${me.name}` : "Chơi lại từ đầu")),
      h("section.about", {}, h("p", {}, "Mọi thứ lưu trong máy này, không gửi đi đâu. Hình: Fluent Emoji của Microsoft (MIT). Giọng: Piper VAIS-1000 (CC BY 4.0). Chữ: Grandstander, Andika (OFL)."))
    )), app.map);
  }
  root.Parents = { gate, open };
})(window);
