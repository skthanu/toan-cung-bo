// Các chặng trên bản đồ, cứ sáu chặng một vùng đất (bé 3–4 tuổi 42 chặng, bé 5–6 tuổi 48 chặng). Thêm chặng thì thêm ở cuối để giữ tiến độ của bé. Mỗi chặng: các kiểu bài [tên, mức], lần lượt chia đều cho các câu hỏi.
// Từ chặng 4 trở đi, câu cuối luôn là một bài đã học trước đó, ưu tiên phần bé hay sai.
(function (root) {
  root.LANDS = [
    { name: "Đồng lúa", say: "land1", props: ["rice", "sunflower", "f-hen", "tree", "mushroom", "tulip2"] },
    { name: "Vườn quả", say: "land2", props: ["apple", "grape", "tree", "berry", "butterfly", "mango"] },
    { name: "Xóm hình", say: "land3", props: ["house", "car", "castle", "balloon", "ui-gift", "train"] },
    { name: "Bến sông", say: "land4", props: ["boat", "duck", "f-frog", "fish", "f-turtle", "rainbow"] },
    { name: "Núi mây", say: "land5", props: ["mountain", "cloud", "moon", "planet", "rocket", "f-unicorn"] },
    { name: "Biển xanh", props: ["fish", "f-octopus", "boat", "f-whale", "f-penguin", "rainbow"] },
    { name: "Phố chợ", props: ["ui-gift", "teddy", "tomato", "icecream", "kite", "bus"] },
    { name: "Vũ trụ", props: ["rocket", "planet", "star", "moon", "f-dino", "f-dragon"] },
  ];
  root.STATIONS = [
    [["count", { max: 3 }], ["feed", { max: 3 }]],
    [["trace", { of: [1, 2, 3] }], ["pop", { max: 4 }]],
    [["count", { min: 2, max: 5 }], ["feed", { min: 2, max: 5 }]],
    [["trace", { of: [3, 4, 5] }], ["pop", { max: 5 }]],
    [["compare", { max: 5, gap: 2 }], ["box", { max: 3 }], ["looks", { of: ["circle", "triangle", "rect"], k: 3 }]],
    [["bridge", { max: 5 }], ["count", { min: 3, max: 5 }], ["feed", { min: 3, max: 5 }]],

    [["count", { min: 4, max: 8 }], ["feed", { min: 4, max: 7 }]],
    [["trace", { of: [6, 7, 8] }], ["pop", { min: 4, max: 8 }], ["where", { of: ["table", "box"], k: 2 }]],
    [["trace", { of: [9, 10, 0] }], ["count", { min: 6, max: 10 }]],
    [["compare", { max: 8, gap: 1 }], ["feed", { min: 6, max: 9 }]],
    [["bridge", { min: 3, max: 10 }], ["pop", { min: 5, max: 9, dots: true }], ["dots", { max: 7 }]],
    [["box", { max: 5 }], ["compare", { max: 10, gap: 2, nums: true }]],

    [["shapes", { of: ["circle", "square", "triangle"] }], ["build", { n: 2 }], ["odd", {}]],
    [["size", { of: ["big", "small", "long", "short"], n: 4 }], ["pattern", { of: ["AB"] }], ["weigh", { gap: 5 }]],
    [["shapes", { of: ["circle", "square", "triangle", "rect", "star"] }], ["pattern", { of: ["AB", "AAB"] }]],
    [["build", { n: 3 }], ["size", { of: ["up"], n: 4 }]],
    [["shapes", { of: ["circle", "square", "triangle", "rect", "oval", "star", "heart", "diamond"] }], ["bridge", { max: 10, back: true }], ["where", { of: ["table", "box", "house"], k: 4 }]],
    [["pattern", { of: ["AAB", "ABB", "ABC"] }], ["size", { of: ["up", "down"], n: 5 }], ["rank", { n: 5 }]],

    [["add", { max: 5 }], ["jump", { k: 2 }]],
    [["ten", { to: 5 }], ["add", { max: 5 }]],
    [["sub", { max: 5 }], ["box", { min: 3, max: 6 }], ["dots", { max: 10 }]],
    [["jump", { k: 3, back: true }], ["sub", { max: 6 }]],
    [["add", { max: 10 }], ["ten", { to: 10, min: 6 }]],
    [["add", { max: 10 }], ["sub", { max: 10 }], ["ten", { to: 10 }]],

    [["teens", { min: 11, max: 14 }], ["sign", { max: 5 }]],
    [["bridge", { min: 8, max: 20 }], ["teens", { min: 11, max: 17 }]],
    [["sign", { max: 10, same: true }], ["compare", { max: 10, gap: 1, nums: true }], ["weigh", { gap: 3 }]],
    [["teens", { min: 13, max: 20 }], ["pop", { min: 10, max: 20 }]],
    [["add", { max: 10, bare: true }], ["sub", { max: 10, bare: true }]],
    [["add", { max: 10, bare: true }], ["jump", { k: 4, back: true }], ["sub", { max: 10 }], ["teens", { min: 11, max: 20 }]],

    [["dots", { max: 10 }], ["where", { of: ["table", "box", "house"], k: 4 }]],
    [["looks", { of: ["circle", "square", "triangle", "rect", "star", "heart"], k: 4 }], ["odd", {}]],
    [["rank", { n: 5, floor: true }], ["count", { min: 6, max: 10 }]],
    [["weigh", { gap: 3 }], ["add", { max: 10 }]],
    [["where", { of: ["house", "tree", "box"], k: 4 }], ["figure", { art: true }]],
    [["odd", { hard: true }], ["dots", { max: 10 }], ["sub", { max: 10 }]],

    [["rank", { n: 7, ask: true }], ["teens", { min: 11, max: 20 }]],
    [["looks", { of: ["circle", "square", "triangle", "rect", "oval", "star", "heart", "diamond"], k: 4 }], ["figure", { art: true }]],
    [["odd", { shapes: true }], ["pattern", { of: ["AAB", "ABB", "ABC"] }]],
    [["weigh", { three: true }], ["size", { of: ["up", "down"], n: 5 }]],
    [["dots", { max: 20 }], ["bridge", { min: 8, max: 20 }]],
    [["where", { of: ["house", "tree", "box"], k: 4 }], ["rank", { n: 7, ask: true }], ["odd", { hard: true }], ["weigh", { three: true }], ["dots", { max: 20 }]],
  ];
  // Cấp "Vào lớp 1", đi theo trình tự phiếu bài tập của bé: gộp và cộng, tách và trừ, so sánh và hai dấu, cộng đến 20, trừ đến 20.
  // Tuổi của mỗi bé (lưu ở hồ sơ: age 3 hoặc 5) quyết định bé chơi bộ bài nào
  root.AGES = [
    { age: 3, name: "3–4 tuổi", pic: "chick", note: "Đếm, viết số, nhận hình, so nhiều ít, nặng nhẹ, vị trí, nối số, thêm bớt bằng hình." },
    { age: 5, name: "5–6 tuổi", pic: "pencil", note: "Cộng trừ bằng số, tính dọc, so sánh phép tính, tách số, toán đố, số đến 100, đồng hồ, ngày trong tuần, đi chợ." },
  ];
  root.STATIONS1 = [
    [["write", { max: 7 }], ["calc", { op: "+", max: 7 }], ["where", { of: ["house", "tree", "box"], k: 4 }]],
    [["bond", { max: 8, pics: true, all: true }], ["match", { op: "+", max: 8 }], ["looks", { of: ["circle", "square", "triangle", "rect", "oval", "star", "heart", "diamond"], k: 4 }]],
    [["mixed", { k: 3, max: 6, sum: 14 }], ["chain", { max: 10 }]],
    [["calc", { op: "+", max: 10, zero: true }], ["bond", { max: 9, pics: true, all: true, split: true }], ["box", { min: 4, max: 8 }]],
    [["fill", { max: 7 }], ["house", { max: 7, min: 5 }], ["truth", { op: "+", max: 7 }], ["odd", { hard: true }]],
    [["calc", { op: "+", max: 10, min: 6, zero: true }], ["minmax", { max: 12, k: 5 }], ["order", { max: 10, k: 5 }]],

    [["write", { max: 10, sub: true, sign: true }], ["calc", { op: "-", max: 7 }], ["rank", { n: 7, ask: true }]],
    [["story", { op: "p" }], ["calc", { op: "-", max: 9, zero: true }], ["clock", {}]],
    [["match", { op: "+-", max: 10 }], ["chain", { max: 20 }]],
    [["calc", { op: "-", max: 10, min: 6, zero: true }], ["bond", { max: 10 }], ["arrows", { k: 3, max: 10 }], ["jump", { k: 4, back: true }]],
    [["fill", { max: 10, left: true }], ["house", { max: 10, min: 6 }], ["veg", { k: 1 }]],
    [["calc", { op: "+-", max: 10, min: 5, zero: true }], ["story", { op: "m" }], ["pattern", { of: ["ABAC", "AABB", "ABC"], mid: true }]],

    [["sign", { max: 20, same: true }], ["expr", { op: "+", max: 9 }], ["build", { n: 3 }]],
    [["trio", { of: [1] }], ["pattern", { of: ["ABCB", "ABAC", "AABB"], mid: true }], ["figure", { cuts: ["two", "slash", "row", "inner"] }]],
    [["expr", { op: "+-", max: 10 }], ["order", { max: 20, k: 6, down: true }]],
    [["trio", { of: [1, 2] }], ["measure", { max: 8 }], ["fishing", { of: [10, 12, 15], max: 20, n: 7 }]],
    [["expr", { op: "+", max: 9, two: true }], ["minmax", { max: 20, k: 6 }], ["bridge", { min: 1, max: 20, by: 2 }]],
    [["trio", { of: [2] }], ["match", { op: "+-", max: 10 }], ["size", { of: ["tall", "low"], n: 5 }]],

    [["calc", { op: "+", max: 10, teen: true, ten: 1 }], ["chain", { max: 20, back: true }], ["tens", { max: 29 }]],
    [["column", { op: "+" }], ["expr", { op: "+-", max: 10, two: true }], ["days", { of: ["tomo", "yest"], near: true }]],
    [["calc", { op: "+", max: 10, teen: true }], ["measure", { max: 12, read: true }]],
    [["fill", { max: 10, left: true, sub: true }], ["column", { op: "+" }], ["shop", { max: 10, min: 4, notes: [1, 1, 2, 2, 5] }]],
    [["house", { max: 10, min: 7, left: true }], ["calc", { op: "+", max: 10, min: 7, carry: true }]],
    [["expr", { op: "+-", max: 10, two: true, teen: true }], ["column", { op: "+" }], ["story", { op: "pm" }]],

    [["calc", { op: "-", max: 10, teen: true }], ["column", { op: "-" }], ["next", { max: 20 }]],
    [["column", { op: "-", big: true }], ["trio", { of: [3] }], ["odd", { shapes: true }]],
    [["fill", { max: 10, left: true, sub: true }], ["mixed", { k: 4, max: 9, sum: 26 }]],
    [["order", { max: 20, k: 6, down: true }], ["minmax", { max: 20, k: 6 }], ["measure", { max: 12, read: true }]],
    [["match", { op: "+-", max: 10, teen: true, mix: true }], ["column", { op: "-", big: true }], ["trio", { of: [2, 3] }]],
    [["calc", { op: "+-", max: 10, teen: true, mix: true, carry: true }], ["expr", { op: "+-", max: 10, two: true, teen: true }], ["story", { op: "pm" }], ["column", { op: "+-" }], ["trio", { of: [2, 3] }]],

    [["tens", { max: 29 }], ["fishing", { of: [10, 12, 15], max: 20, n: 7 }]],
    [["next", { max: 20 }], ["dots", { max: 20 }]],
    [["tens", { max: 59 }], ["calc", { op: "+-", max: 10, teen: true, mix: true, carry: true }], ["weigh", { three: true }]],
    [["next", { max: 50 }], ["chain", { max: 100, by: 10 }]],
    [["calc", { op: "+-", two: 1 }], ["truth", { op: "+-", max: 10, teen: true, mix: true }]],
    [["fishing", { of: [30, 40, 50], max: 99, n: 8 }], ["tens", { max: 59 }], ["trio", { of: [3] }]],

    [["clock", { find: true }], ["days", { of: ["tomo", "yest"] }]],
    [["shop", { max: 10, change: true, notes: [1, 1, 2, 2, 5] }], ["veg", { k: 2 }]],
    [["clock", { half: true }], ["shop", { max: 10, change: true, notes: [1, 1, 2, 2, 5] }], ["arrows", { k: 4, max: 10 }]],
    [["days", { of: ["tomo", "yest", "after", "before"] }], ["figure", { cuts: ["three", "grid", "inner", "tent", "four"] }]],
    [["veg", { k: 3 }], ["column", { op: "+-", two: 3 }]],
    [["shop", { max: 20, min: 8, notes: [1, 2, 2, 5, 10], change: true }], ["clock", { half: true, find: true }], ["arrows", { k: 4, max: 20 }]],

    [["tens", { max: 99, num: true }], ["minmax", { max: 99, k: 6 }]],
    [["calc", { op: "+-", two: 2 }], ["order", { max: 99, k: 6, down: true }]],
    [["column", { op: "+-", two: 3 }], ["next", { max: 100 }], ["chain", { max: 100, by: 1 }]],
    [["calc", { op: "+-", two: 3 }], ["figure", { cuts: ["three", "cross", "grid", "tent", "four"] }]],
    [["chain", { max: 100, by: 5 }], ["truth", { op: "+-", two: 2 }], ["dots", { max: 14, from: true }]],
    [["calc", { op: "+-", two: 3 }], ["column", { op: "+-", two: 3 }], ["veg", { k: 3 }], ["shop", { max: 20, min: 8, notes: [1, 2, 2, 5, 10], change: true }], ["fishing", { of: [40, 50, 60, 70], max: 99, n: 8 }]],
  ];
  root.FRIENDS = ["dog", "rabbit", "pig", "hen", "turtle", "frog", "sheep", "hedgehog", "fox", "panda", "monkey", "penguin", "elephant", "koala", "tiger", "giraffe", "lion", "owl", "zebra", "octopus", "whale", "dino", "unicorn", "dragon"];
})(window);
