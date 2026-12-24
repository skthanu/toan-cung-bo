// Lưu cả ứng dụng vào máy để bé chơi được khi mất mạng. Hai dòng dưới do tools/pack.py ghi, đừng sửa tay.
const CACHE = "toanbo-21c6946b";
const FILES = ["./", "index.html", "manifest.webmanifest", "css/style.css", "fonts/andika-bold.woff2", "fonts/andika.woff2", "fonts/grandstander.woff2", "img/apple.webp", "img/ball.webp", "img/balloon.webp", "img/banana.webp", "img/berry.webp", "img/bike.webp", "img/boat.webp", "img/book.webp", "img/broccoli.webp", "img/bug.webp", "img/bus.webp", "img/butterfly.webp", "img/car.webp", "img/carrot.webp", "img/castle.webp", "img/cat.webp", "img/chick.webp", "img/cloud.webp", "img/cookie.webp", "img/corn.webp", "img/croc.webp", "img/door.webp", "img/duck.webp", "img/egg.webp", "img/eggplant.webp", "img/f-dino.webp", "img/f-dog.webp", "img/f-dragon.webp", "img/f-elephant.webp", "img/f-fox.webp", "img/f-frog.webp", "img/f-giraffe.webp", "img/f-hedgehog.webp", "img/f-hen.webp", "img/f-koala.webp", "img/f-lion.webp", "img/f-monkey.webp", "img/f-octopus.webp", "img/f-owl.webp", "img/f-panda.webp", "img/f-penguin.webp", "img/f-pig.webp", "img/f-rabbit.webp", "img/f-sheep.webp", "img/f-tiger.webp", "img/f-turtle.webp", "img/f-unicorn.webp", "img/f-whale.webp", "img/f-zebra.webp", "img/feather.webp", "img/fish.webp", "img/flower.webp", "img/grape.webp", "img/heart.webp", "img/heli.webp", "img/house.webp", "img/icecream.webp", "img/icon-180.png", "img/icon-192.png", "img/icon-512.png", "img/kite.webp", "img/mango.webp", "img/moon.webp", "img/mountain.webp", "img/mouse.webp", "img/mushroom.webp", "img/orange.webp", "img/pencil.webp", "img/phone.webp", "img/pine.webp", "img/pizza.webp", "img/planet.webp", "img/rainbow.webp", "img/rice.webp", "img/rocket.webp", "img/setsquare.webp", "img/snail.webp", "img/star.webp", "img/sun.webp", "img/sunflower.webp", "img/teddy.webp", "img/tomato.webp", "img/train.webp", "img/tree.webp", "img/tulip2.webp", "img/ui-crate.webp", "img/ui-farm.webp", "img/ui-games.webp", "img/ui-gift.webp", "img/ui-nest.webp", "img/ui-point.webp", "img/window.webp", "js/acts.js", "js/acts1.js", "js/acts2.js", "js/app.js", "js/bo.js", "js/core.js", "js/guide.js", "js/hero.js", "js/levels.js", "js/lines.js", "js/monsters.js", "js/parents.js", "js/sky.js", "js/sound.js"];

// Tiếng được tải gộp trong audio/pack.json (base64) rồi bung ra từng file. Không tải lẻ từng mp3,
// vì trình tải như IDM sẽ chặn lại, bật hàng trăm hộp tải và trả về file rỗng.
async function unpackAudio(cache) {
  const res = await fetch("audio/pack.json", { cache: "no-cache" });
  if (res.status !== 200) throw new Error("Không tải được audio/pack.json");
  for (const [name, b64] of Object.entries(await res.json())) {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    await cache.put(`audio/${name}.mp3`, new Response(bytes, { headers: { "Content-Type": "audio/mpeg", "Content-Length": String(bytes.length) } }));
  }
}

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))), unpackAudio(c)])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("toanbo-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Safari xin tiếng theo từng khúc (Range), nên phải tự cắt từ bản đã lưu.
async function part(res, range) {
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d+)-(\d*)/.exec(range);
  const from = m ? +m[1] : 0, to = m && m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(from, to + 1), {
    status: 206,
    headers: {
      "Content-Type": res.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": `bytes ${from}-${to}/${buf.byteLength}`,
      "Content-Length": String(to - from + 1), "Accept-Ranges": "bytes",
    },
  });
}

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(url.pathname, { ignoreSearch: true });
    const range = req.headers.get("range");
    if (hit && range) return part(hit, range);
    if (/\.(mp3|webp|woff2|png)$/.test(url.pathname)) return hit || fetch(req);
    // Mã nguồn: ưu tiên bản mới, mất mạng thì dùng bản đã lưu.
    try {
      const fresh = await fetch(req, { cache: "no-cache" });
      if (fresh.ok) cache.put(url.pathname, fresh.clone());
      return fresh;
    } catch (err) {
      if (hit) return hit;
      throw err;
    }
  })());
});
