// Lời Bô nói (file mp3), hiệu ứng và nhạc nền (tạo bằng Web Audio, không cần file).
(function (root) {
  const { wait } = root.Core;
  const voice = new Audio(); // một loa duy nhất: iPhone, iPad mới cho tự phát câu tiếp theo
  let turn = 0, release = null, ctx = null, rate = 1;
  const hush = on => { document.body.classList.toggle("talking", on); duck(on); };

  // Giọng có sẵn trong máy, chỉ dùng khi không mở được file tiếng.
  function speak(text) {
    return new Promise(done => {
      const v = root.speechSynthesis && speechSynthesis.getVoices().find(x => /^vi/i.test(x.lang));
      if (!v || !text) return done();
      const u = new SpeechSynthesisUtterance(text), guard = setTimeout(done, 3000 + text.length * 120);
      u.voice = v; u.lang = "vi-VN"; u.rate = .9;
      u.onend = u.onerror = () => { clearTimeout(guard); done(); };
      speechSynthesis.speak(u);
    });
  }

  function play(id) {
    return new Promise(done => {
      let over = false, guard;
      const end = broken => {
        if (over) return; // câu bị chen ngang còn báo lỗi muộn, không được dọn nhầm của câu mới
        over = true; clearTimeout(guard);
        voice.onended = voice.onerror = null; release = null;
        if (broken === true) speak(root.LINES[id]).then(() => { hush(false); done(); });
        else { hush(false); done(); }
      };
      release = end;
      voice.onended = () => end();
      voice.onerror = () => end(true);
      voice.src = `audio/${id}.mp3`;
      voice.playbackRate = rate;
      guard = setTimeout(end, 8000);
      hush(true);
      voice.play().catch(() => end());
    });
  }
  function stop() {
    turn++;
    voice.pause();
    if (root.speechSynthesis) speechSynthesis.cancel();
    if (release) release();
  }
  // talk("ask-duck", 300, "n4"): nói lần lượt, số là khoảng nghỉ (ms). Trả về false nếu bị câu khác chen ngang.
  async function talk(...parts) {
    stop();
    const mine = turn;
    for (const p of parts.flat()) {
      if (p == null || p === false) continue;
      if (typeof p === "number") await wait(p); else await play(p);
      if (mine !== turn) return false;
    }
    return true;
  }

  function tone(freq, at, len, type = "sine", vol = .16, to) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .02);
  }
  const FX = {
    tap: () => tone(420, 0, .08, "sine", .12, 620),
    right: () => { tone(784, 0, .22, "triangle"); tone(1175, .1, .34, "triangle"); },
    wrong: () => tone(260, 0, .22, "sine", .12, 190),
    pop: () => tone(320, 0, .11, "sine", .22, 1150),
    hop: () => tone(330, 0, .2, "sine", .16, 760),
    away: () => tone(700, 0, .5, "sine", .1, 1500),
    crack: () => { tone(180, 0, .06, "square", .1); tone(120, .05, .08, "square", .08); },
    chug: () => [0, .22, .44, .66].forEach(t => tone(110, t, .12, "square", .07)),
    star: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .4, "triangle", .15)),
    // Nốt cao dần theo số đang đếm, để tai bé cũng nghe thấy số lớn lên.
    count: n => tone(262 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24, 26, 28, 29, 31, 33][(n - 1) % 20] / 12), 0, .3, "triangle", .13),
  };
  // Tiếng của Siêu Bô
  Object.assign(FX, {
    zap: () => { tone(980, 0, .2, "sawtooth", .07, 240); tone(1480, 0, .14, "square", .035, 420); },
    boom: () => { tone(170, 0, .34, "triangle", .3, 42); noise(0, .22, .16, 900); },
    bonk: () => { tone(300, 0, .12, "square", .06, 150); tone(210, .1, .2, "triangle", .14, 110); },
    roar: () => { tone(95, 0, .6, "sawtooth", .1, 58); tone(142, .05, .5, "sawtooth", .06, 80); },
    power: () => [330, 440, 587, 880].forEach((f, i) => tone(f, i * .06, .2, "square", .04)),
    mega: () => { tone(120, 0, .95, "sawtooth", .1, 1400); tone(240, .1, .9, "triangle", .12, 1900); noise(.35, .6, .1, 2400); },
  });
  function noise(at, len, vol, cut) {
    const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = "lowpass"; f.frequency.value = cut; g.gain.value = vol; s.connect(f).connect(g).connect(ctx.destination); s.start(ctx.currentTime + at);
  }
  function fx(name, arg) { if (!ctx) return; if (ctx.state !== "running") ctx.resume(); FX[name](arg); }

  /* Nhạc nền tự soạn, nhỏ lại mỗi khi Bô nói. Mỗi số là một móc đơn (nốt MIDI, 0 là nghỉ), hợp âm đổi mỗi 8 móc. */
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const G = [43, 50, 59], Em = [40, 52, 55], C = [48, 52, 55], D = [50, 57, 62];
  const Em2 = [40, 47, 64], C2 = [36, 43, 64], D2 = [38, 45, 66], B2 = [35, 47, 63];
  // Nhạc đánh quái vật: nhanh, giọng thứ, trầm chạy đều
  const BATTLE = { bpm: 126, drive: true, chords: [Em2, C2, D2, Em2, Em2, C2, D2, B2], lead: [64, 0, 67, 71, 0, 71, 69, 67, 72, 0, 71, 67, 0, 64, 67, 0, 69, 0, 69, 74, 0, 74, 72, 71, 71, 0, 0, 67, 71, 0, 0, 0, 76, 0, 74, 71, 0, 71, 74, 0, 72, 0, 71, 72, 76, 0, 72, 0, 74, 0, 72, 71, 69, 0, 66, 69, 71, 0, 0, 66, 63, 0, 0, 0] };
  const CALM = { bpm: 88, chords: [G, Em, C, D, G, Em, D, G], lead: [71, 0, 74, 0, 76, 0, 74, 0, 71, 0, 69, 67, 69, 0, 0, 0, 67, 0, 69, 0, 71, 0, 74, 0, 69, 0, 0, 0, 0, 0, 62, 0, 71, 0, 74, 0, 79, 0, 76, 0, 74, 0, 71, 69, 71, 0, 0, 0, 69, 0, 71, 0, 69, 0, 64, 0, 67, 0, 0, 0, 0, 0, 0, 0] };
  let TUNE = CALM, band = null, on = false, allowed = true, step = 0, due = 0;
  function duck(d) { if (band) band.gain.setTargetAtTime(d ? .15 : 1, ctx.currentTime, d ? .04 : .35); }
  function pluck(m, t, len, vol, type) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = hz(m);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(band); o.start(t); o.stop(t + len + .02);
  }
  setInterval(() => {
    if (!ctx || !on || !allowed || document.hidden || ctx.state !== "running") return;
    if (!band) { band = ctx.createGain(); band.connect(ctx.destination); }
    if (due < ctx.currentTime) due = ctx.currentTime + .06;
    while (due < ctx.currentTime + .5) {
      const i = step % TUNE.lead.length, c = TUNE.chords[i >> 3], k = i % 8;
      if (TUNE.lead[i]) pluck(TUNE.lead[i], due, .6, .03, "triangle");
      if (TUNE.drive) { if (k % 2 === 0) pluck(c[k === 6 ? 1 : 0] + (k === 4 ? 12 : 0), due, .2, .05, "triangle"); if (k % 4 === 2) pluck(c[2], due, .1, .02, "square"); due += 30 / TUNE.bpm; step++; continue; }
      if (k === 0) pluck(c[0], due, .9, .045, "triangle");
      if (k === 4) pluck(c[1], due, .6, .026, "triangle");
      if (k % 4 === 2) pluck(c[2], due, .3, .016, "sine");
      due += 30 / TUNE.bpm; step++;
    }
  }, 120);

  // Trình duyệt chỉ cho phát tiếng sau khi người dùng chạm; nghe lại sau mỗi lần app bị đưa xuống nền.
  function unlock() {
    const AC = root.AudioContext || root.webkitAudioContext;
    if (navigator.audioSession) try { navigator.audioSession.type = "playback"; } catch (e) { /* máy cũ */ }
    if (!ctx && AC) ctx = new AC();
    if (ctx && ctx.state !== "running") ctx.resume();
  }
  for (const e of ["pointerup", "click"]) document.addEventListener(e, () => { if (ctx) unlock(); }, true);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });

  root.Sound = { talk, stop, fx, unlock, music: (x, kind) => { on = x; const t = kind === "battle" ? BATTLE : CALM; if (t !== TUNE) { TUNE = t; step = 0; } }, setMusic: x => { allowed = x; }, setSlow: x => { rate = x ? .82 : 1; } };
})(window);
