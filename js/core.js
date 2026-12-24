// Mảnh ghép dùng chung: tạo thẻ HTML, ngẫu nhiên, chia ô cho vừa màn hình, và những gì app nhớ về bé.
(function (root) {
  // h("button.tile", { onclick }, con, con…)
  function h(sel, props, ...kids) {
    const [tag, ...cls] = sel.split("."), el = document.createElement(tag || "div");
    if (cls.length) el.className = cls.join(" ");
    if (tag === "button") el.type = "button";
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "style") for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
      else if (k === "html") el.innerHTML = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    el.append(...kids.flat().filter(x => x != null && x !== false));
    return el;
  }
  const pic = (id, cls = "") => h("img" + cls, { src: `img/${id}.webp`, alt: "", draggable: "false" });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = list => list[int(0, list.length - 1)];
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Chạm trong trò chơi: nhận ngay khi ngón tay đặt xuống, vì bé hay miết tay nên trình duyệt không báo click.
  // Click có detail = 0 là bấm bằng bàn phím hoặc trình đọc màn hình.
  function tap(el, fn) {
    el.addEventListener("pointerdown", e => { if (e.button > 0 || el.disabled) return; e.preventDefault(); fn(e); });
    el.addEventListener("click", e => { if (e.detail === 0 && !el.disabled) fn(e); });
    return el;
  }

  // Tìm số cột để n ô vuông to nhất có thể trong khung w × hgt.
  function best(w, hgt, n, gap) {
    let out = { s: 0, even: 0, cols: 1 };
    for (let c = 1; c <= n; c++) {
      const rows = Math.ceil(n / c), s = Math.min((w - gap * (c - 1)) / c, (hgt - gap * (rows - 1)) / rows);
      const even = n % c === 0 && rows <= 3 ? s * 1.3 : s; // hàng đều nhau dễ nhìn ra số lượng hơn
      if (even > out.even + .5) out = { s, even, cols: c };
    }
    return out;
  }
  // Đặt --s (cỡ ô) và --cols cho khung el, tính lại mỗi khi khung đổi cỡ (xoay máy).
  function fit(el, n, { max = 150, gap = 10, cols = 0, count = 0 } = {}) {
    if (Math.min(innerWidth, innerHeight) > 700) max *= 1.45; // iPad: đồ vật to theo màn hình
    const run = () => {
      const st = getComputedStyle(el), w = el.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight), t = el.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom);
      if (w <= 0 || t <= 0) return;
      const rows = cols ? Math.ceil(n / cols) : 0;
      const b = cols ? { cols, s: Math.min((w - gap * (cols - 1)) / cols, (t - gap * (rows - 1)) / rows) } : best(w, t, n, gap);
      el.style.setProperty("--s", Math.floor(clamp(b.s, 12, max)) + "px");
      el.style.setProperty("--cols", b.cols);
      el.style.setProperty("--gap", gap + "px");
    };
    run();
    requestAnimationFrame(run);
    if (root.ResizeObserver) new ResizeObserver(run).observe(el);
    return el;
  }

  // Dời el sang chỗ mới mà mắt thấy nó bay tới.
  function fly(el, place, ms = 380) {
    const a = el.getBoundingClientRect();
    place();
    const b = el.getBoundingClientRect();
    if (el.animate && a.width && b.width) el.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})`, transformOrigin: "0 0" }, { transform: "none", transformOrigin: "0 0" }], { duration: ms, easing: "cubic-bezier(.3,1.3,.6,1)" });
  }

  /* ----- Những gì app nhớ. Nằm trong máy, không gửi đi đâu. ----- */
  const KIDS = "toanbo-kids", kidKey = id => "toanbo-" + id;
  const read = (k, or) => { try { return JSON.parse(localStorage.getItem(k)) || or; } catch (e) { return or; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* chế độ riêng tư: chơi được nhưng không nhớ */ } };
  const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };
  const fresh = () => ({ v: 1, track: 1, stations: {}, stations1: {}, monsters: {}, stars: 0, eggs: 0, friends: [], skill: {}, told: {}, best: 0, days: {}, extra: {}, settings: { limit: 20, music: true, slow: false, open: false } });

  const Store = {
    kids: read(KIDS, { list: [{ id: 1, name: "Bé", pic: "cat" }], last: 1 }),
    saveKids() { write(KIDS, this.kids); },
    load(id) { const s = read(kidKey(id), null), f = fresh(); return s && s.v === 1 ? { ...f, ...s, settings: { ...f.settings, ...s.settings } } : f; },
    save(id, s) { write(kidKey(id), s); },
    drop(id) { try { localStorage.removeItem(kidKey(id)); } catch (e) { /* không sao */ } },
    today, fresh,
    addSeconds(s, n) { const d = today(); s.days[d] = (s.days[d] || 0) + n; for (const m of [s.days, s.extra]) for (const k of Object.keys(m)) if (k < d - 60) delete m[k]; },
    tired(s) { const d = today(); return s.settings.limit > 0 && (s.days[d] || 0) >= (s.settings.limit + (s.extra[d] || 0)) * 60; },
    more(s, min) { const d = today(); s.extra[d] = Math.max(0, Math.ceil((s.days[d] || 0) / 60) - s.settings.limit) + min; },
    // Ghi một câu trả lời: chỉ tính lần chạm đầu tiên, giữ 20 câu gần nhất của mỗi kỹ năng.
    note(s, act, right) { const k = s.skill[act] = s.skill[act] || { lv: 0, last: [] }; k.last.push(right ? 1 : 0); if (k.last.length > 20) k.last.shift(); },
    score(s, act) { const k = s.skill[act]; return k && k.last.length ? k.last.reduce((a, b) => a + b, 0) / k.last.length : null; },
  };

  root.Core = { h, pic, wait, clamp, int, pick, range, shuffle, tap, fit, fly, Store };
})(window);
