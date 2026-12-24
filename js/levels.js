// Ba mươi chặng trên bản đồ, chia năm vùng. Mỗi chặng: các kiểu bài [tên, mức], lần lượt chia đều cho các câu hỏi.
// Từ chặng 4 trở đi, câu cuối luôn là một bài đã học trước đó, ưu tiên phần bé hay sai.
(function (root) {
  root.LANDS = [
    { name: "Đồng lúa", say: "land1", props: ["rice", "sunflower", "f-hen", "tree", "mushroom", "tulip2"] },
    { name: "Vườn quả", say: "land2", props: ["apple", "grape", "tree", "berry", "butterfly", "mango"] },
    { name: "Xóm hình", say: "land3", props: ["house", "car", "castle", "balloon", "ui-gift", "train"] },
    { name: "Bến sông", say: "land4", props: ["boat", "duck", "f-frog", "fish", "f-turtle", "rainbow"] },
    { name: "Núi mây", say: "land5", props: ["mountain", "cloud", "moon", "planet", "rocket", "f-unicorn"] },
  ];
  root.STATIONS = [
    [["count", { max: 3 }], ["feed", { max: 3 }]],
    [["trace", { of: [1, 2, 3] }], ["pop", { max: 4 }]],
    [["count", { min: 2, max: 5 }], ["feed", { min: 2, max: 5 }]],
    [["trace", { of: [3, 4, 5] }], ["pop", { max: 5 }]],
    [["compare", { max: 5, gap: 2 }], ["box", { max: 3 }]],
    [["bridge", { max: 5 }], ["count", { min: 3, max: 5 }], ["feed", { min: 3, max: 5 }]],

    [["count", { min: 4, max: 8 }], ["feed", { min: 4, max: 7 }]],
    [["trace", { of: [6, 7, 8] }], ["pop", { min: 4, max: 8 }]],
    [["trace", { of: [9, 10, 0] }], ["count", { min: 6, max: 10 }]],
    [["compare", { max: 8, gap: 1 }], ["feed", { min: 6, max: 9 }]],
    [["bridge", { min: 3, max: 10 }], ["pop", { min: 5, max: 9, dots: true }]],
    [["box", { max: 5 }], ["compare", { max: 10, gap: 2, nums: true }]],

    [["shapes", { of: ["circle", "square", "triangle"] }], ["build", { n: 2 }]],
    [["size", { of: ["big", "small", "long", "short"], n: 4 }], ["pattern", { of: ["AB"] }]],
    [["shapes", { of: ["circle", "square", "triangle", "rect", "star"] }], ["pattern", { of: ["AB", "AAB"] }]],
    [["build", { n: 3 }], ["size", { of: ["up"], n: 4 }]],
    [["shapes", { of: ["circle", "square", "triangle", "rect", "oval", "star", "heart", "diamond"] }], ["bridge", { max: 10, back: true }]],
    [["pattern", { of: ["AAB", "ABB", "ABC"] }], ["size", { of: ["up", "down"], n: 5 }]],

    [["add", { max: 5 }], ["jump", { k: 2 }]],
    [["ten", { to: 5 }], ["add", { max: 5 }]],
    [["sub", { max: 5 }], ["box", { min: 3, max: 6 }]],
    [["jump", { k: 3, back: true }], ["sub", { max: 6 }]],
    [["add", { max: 10 }], ["ten", { to: 10, min: 6 }]],
    [["add", { max: 10 }], ["sub", { max: 10 }], ["ten", { to: 10 }]],

    [["teens", { min: 11, max: 14 }], ["sign", { max: 5 }]],
    [["bridge", { min: 8, max: 20 }], ["teens", { min: 11, max: 17 }]],
    [["sign", { max: 10, same: true }], ["compare", { max: 10, gap: 1, nums: true }]],
    [["teens", { min: 13, max: 20 }], ["pop", { min: 10, max: 20 }]],
    [["add", { max: 10, bare: true }], ["sub", { max: 10, bare: true }]],
    [["add", { max: 10, bare: true }], ["jump", { k: 4, back: true }], ["sub", { max: 10 }], ["teens", { min: 11, max: 20 }]],
  ];
  root.FRIENDS = ["dog", "rabbit", "pig", "hen", "turtle", "frog", "sheep", "hedgehog", "fox", "panda", "monkey", "penguin", "elephant", "koala", "tiger", "giraffe", "lion", "owl", "zebra", "octopus", "whale", "dino", "unicorn", "dragon"];
})(window);
