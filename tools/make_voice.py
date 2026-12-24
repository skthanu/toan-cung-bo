"""Soạn mọi câu Bô nói, ghi ra js/lines.js và tạo tiếng audio/<mã>.mp3 bằng Piper (giọng VAIS-1000, CC BY 4.0).

Cần:  pip install piper-tts   và ffmpeg
Tải vi_VN-vais1000-medium.onnx và .onnx.json tại https://huggingface.co/rhasspy/piper-voices
Chạy: python tools/make_voice.py <file .onnx>     (chỉ tạo câu còn thiếu hoặc đã đổi lời; 3 luồng cùng lúc)
      python tools/make_voice.py                  (chỉ ghi lại js/lines.js và đóng gói)
"""
import base64, hashlib, json, re, subprocess, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
UNIT = "không một hai ba bốn năm sáu bảy tám chín mười".split()

def num(n):
    if n <= 10: return UNIT[n]
    t, u = divmod(n, 10)
    tens = "mười" if t == 1 else UNIT[t] + " mươi"
    if u == 0: return tens
    return tens + " " + ("lăm" if u == 5 else "mốt" if u == 1 and t > 1 else "tư" if u == 4 and t > 1 else UNIT[u])

THINGS = {"duck": "con vịt", "chick": "con gà con", "fish": "con cá", "cat": "con mèo", "bug": "con bọ rùa", "butterfly": "con bướm",
          "apple": "quả táo", "flower": "bông hoa", "star": "ngôi sao", "car": "chiếc ô tô", "balloon": "quả bóng bay", "egg": "quả trứng"}
FOODS = {"apple": "quả táo", "banana": "quả chuối", "mango": "quả xoài", "berry": "quả dâu", "carrot": "củ cà rốt", "cookie": "cái bánh quy"}
SHAPES = {"circle": "hình tròn", "square": "hình vuông", "triangle": "hình tam giác", "rect": "hình chữ nhật", "oval": "hình bầu dục", "star": "hình ngôi sao", "heart": "hình trái tim", "diamond": "hình thoi"}
FRIENDS = {"dog": "Con chó", "rabbit": "Con thỏ", "pig": "Con lợn", "hen": "Con gà trống", "sheep": "Con cừu", "turtle": "Con rùa", "frog": "Con ếch", "hedgehog": "Con nhím",
           "fox": "Con cáo", "tiger": "Con hổ", "panda": "Con gấu trúc", "koala": "Con gấu túi", "monkey": "Con khỉ", "elephant": "Con voi", "giraffe": "Con hươu cao cổ", "lion": "Con sư tử",
           "zebra": "Con ngựa vằn", "penguin": "Con chim cánh cụt", "owl": "Con cú mèo", "octopus": "Con bạch tuộc", "whale": "Con cá voi", "dino": "Con khủng long", "unicorn": "Con kỳ lân", "dragon": "Con rồng"}

L = {
    "hello": "Chào bé! Cùng Bô học toán nào!", "who": "Hôm nay bạn nào chơi?", "map": "Bấm nút đỏ để đi cùng Bô nhé!",
    "yes1": "Đúng rồi!", "yes2": "Giỏi quá!", "yes3": "Tuyệt vời!", "yes4": "Chính xác!", "yes5": "Bé giỏi lắm!",
    "no1": "Chưa đúng rồi. Bé thử lại nhé.", "no2": "Bé nhìn kỹ lại nhé.", "together": "Mình cùng đếm nhé.",
    "stars1": "Xong rồi! Bé được một ngôi sao!", "stars2": "Giỏi quá! Bé được hai ngôi sao!", "stars3": "Tuyệt vời! Bé được ba ngôi sao!",
    "egg": "Đủ mười ngôi sao rồi! Bé có một quả trứng!", "hatch": "Chạm vào quả trứng để trứng nở nhé!", "newfriend": "A! Trại mình có bạn mới!",
    "farm": "Đây là trại của Bô!", "farmempty": "Trại chưa có bạn nào. Bé kiếm đủ mười ngôi sao thì trứng sẽ nở nhé!", "farmcount": "Trại có mấy bạn? Mình cùng đếm nhé!",
    "games": "Bé thích chơi trò nào?", "locked": "Chỗ này chưa tới. Bé đi từng hòn đá nhé!",
    "sleep": "Hôm nay bé học đủ rồi. Bô buồn ngủ quá. Mai mình chơi tiếp nhé!",
    "land1": "Đồng lúa. Đếm từ một đến năm!", "land2": "Vườn quả. Đếm đến mười!", "land3": "Xóm hình. Hình khối và quy luật!", "land4": "Bến sông. Thêm vào và bớt đi!", "land5": "Núi mây. Đếm đến hai mươi!",
    "more": "Chưa đủ đâu. Bé lấy thêm nhé.", "less": "Nhiều quá rồi. Bé bớt ra nhé.", "yum": "Ngon quá! Cảm ơn bé!",
    "moreask": "Bên nào nhiều hơn?", "lessask": "Bên nào ít hơn?", "bigask": "Số nào lớn hơn?", "smallask": "Số nào bé hơn?",
    "sign": "Cá sấu thích ăn số lớn hơn. Miệng cá sấu há về bên nào?", "sign2": "Cá sấu há miệng về bên nào?",
    "bridge": "Cây cầu bị thiếu. Số nào còn thiếu nhỉ?", "bridgeback": "Mình đếm ngược nhé. Số nào còn thiếu?",
    "build": "Chỗ này cần hình nào?", "built-house": "Thành ngôi nhà rồi!", "built-rocket": "Thành tên lửa rồi!", "built-fish": "Thành con cá rồi!", "built-boat": "Thành chiếc thuyền rồi!", "built-car": "Thành ô tô rồi!", "built-tree": "Thành cây thông rồi!",
    "train": "Toa tàu tiếp theo chở gì nhỉ?", "trainok": "Đúng rồi! Tàu chạy thôi!",
    "biggest": "Con nào to nhất?", "smallest": "Con nào bé nhất?", "longest": "Bút chì nào dài nhất?", "shortest": "Bút chì nào ngắn nhất?", "sizeup": "Bé chạm lần lượt, từ bé đến to nhé.", "sizedown": "Bé chạm lần lượt, từ to đến bé nhé.",
    "ten10": "Thêm mấy quả trứng nữa thì đủ mười?", "ten5": "Thêm mấy quả trứng nữa thì đủ năm?",
    "box": "Nhìn nhanh nhé!", "boxask": "Trong hộp có mấy con bọ rùa?", "jump": "Bô nhảy tới số mấy?",
    "sky": "Bô nhảy lên mây nào! Bé chạm vào đám mây có số đúng nhé!", "skynext": "Số tiếp theo là số mấy?", "skyend": "Bô nhảy cao quá! Chơi nữa nhé?", "skybest": "Kỷ lục mới! Bô chưa bao giờ nhảy cao thế!", "skyoops": "Ối! Chạm vào đám mây khác nhé!",
    "g-count": "Chạm vào từng con để đếm nhé.", "g-num": "Đếm xong thì chạm vào số đúng.", "g-feed": "Chạm vào đây để lấy cho Bô.", "g-done": "Đủ rồi thì bấm nút xanh nhé.", "g-trace": "Đặt ngón tay vào chấm đỏ, rồi đi theo nét chữ nhé.",
    "g-side": "Chạm vào bên bé chọn nhé.", "g-tap": "Chạm vào đây nhé.", "g-pop": "Chạm vào bong bóng để bong bóng nổ nhé.", "g-box": "Muốn xem lại thì chạm vào hộp nhé.", "g-pick": "Chạm vào ô bé chọn ở đây nhé.", "g-slot": "Chạm vào ô trống để thêm trứng nhé.", "g-go": "Bấm nút đỏ này để bắt đầu nhé.",
}
W = {n: num(n) for n in range(100)}; W[100] = "một trăm"
cap = lambda s: s[0].upper() + s[1:]
for n in range(101): L[f"n{n}"] = cap(W[n]) + "."
for n in range(21): L[f"num{n}"] = f"Số {W[n]}."; L[f"pop{n}"] = f"Tìm bong bóng số {W[n]} nhé!"
for n in range(11): L[f"trace{n}"] = f"Cùng viết số {W[n]} nào!"
for n in range(1, 25): L[f"friends{n}"] = f"Trại có {W[n]} bạn!"
for n in range(1, 10): L[f"togo{n}"] = f"Còn {W[n]} ngôi sao nữa là có trứng nhé!"
for k, v in THINGS.items():
    L[f"ask-{k}"] = f"Có mấy {v}?"
    for n in range(1, 21 if k == "egg" else 11): L[f"have-{k}-{n}"] = f"Có {W[n]} {v}."
for k in ("duck", "chick", "flower", "car"):
    L[f"all-{k}"] = f"Tất cả có mấy {THINGS[k]}?"
    for n in range(1, 10): L[f"plus-{k}-{n}"] = f"Thêm {W[n]} {THINGS[k]} nữa."
for k, go in (("balloon", "Bay mất"), ("butterfly", "Bay đi"), ("fish", "Bơi đi")):
    L[f"left-{k}"] = f"Còn lại mấy {THINGS[k]}?"
    for n in range(1, 10): L[f"away-{k}-{n}"] = f"{go} {W[n]} {THINGS[k]}."
for k, v in FOODS.items():
    for n in range(1, 11): L[f"feed-{k}-{n}"] = f"Bé cho Bô {W[n]} {v} nhé!"
for k, v in SHAPES.items(): L[f"shape-{k}"] = cap(v) + "."; L[f"find-{k}"] = f"Bé tìm hết các {v} nhé!"
for k, v in FRIENDS.items(): L[f"f-{k}"] = v + "!"
for a in range(1, 11):
    for b in range(1, 11):
        if a > b:
            L[f"more-{a}-{b}"] = f"{cap(W[a])} nhiều hơn {W[b]}."; L[f"less-{b}-{a}"] = f"{cap(W[b])} ít hơn {W[a]}."
            L[f"big-{a}-{b}"] = f"{cap(W[a])} lớn hơn {W[b]}."; L[f"small-{b}-{a}"] = f"{cap(W[b])} bé hơn {W[a]}."
        if a + b <= 10: L[f"add-{a}-{b}"] = f"{cap(W[a])} cộng {W[b]} bằng {W[a + b]}."; L[f"addq-{a}-{b}"] = f"{cap(W[a])} cộng {W[b]} bằng mấy?"
        if b < a: L[f"sub-{a}-{b}"] = f"{cap(W[a])} trừ {W[b]} bằng {W[a - b]}."; L[f"subq-{a}-{b}"] = f"{cap(W[a])} trừ {W[b]} bằng mấy?"
    L[f"same{a}"] = f"{cap(W[a])} bằng {W[a]}."
    L[f"at{a}"] = f"Bô đang đứng ở số {W[a]}."
    L[f"teen{a}"] = f"Mười thêm {W[a]} là {W[10 + a]}."
for k in range(1, 6): L[f"fwd{k}"] = f"Nhảy tới {W[k]} bước."; L[f"back{k}"] = f"Nhảy lùi {W[k]} bước."
for t in (5, 10):
    for k in range(1, t): L[f"make{t}-{k}"] = f"{cap(W[k])} thêm {W[t - k]} là {W[t]}."

# ----- Cấp "Vào lớp 1", soạn theo phiếu bài tập của bé -----
L.update({
    "g-key": "Bấm số ở đây, rồi bấm nút xanh nhé.", "fillnum": "Điền số vào ô trống nhé.", "write": "Bé nhìn hình rồi điền phép tính nhé!", "bond": "Tách số. Bé điền số vào ô trống nhé!",
    "max": "Khoanh vào số lớn nhất nhé!", "min": "Khoanh vào số nhỏ nhất nhé!", "asc": "Xếp các số từ bé đến lớn nhé!", "desc": "Xếp các số từ lớn đến bé nhé!",
    "ascno": "Trong các số còn lại, số nào bé nhất?", "descno": "Trong các số còn lại, số nào lớn nhất?", "expr": "Bé tính từng bên trước, rồi chọn dấu lớn hơn, bé hơn hay bằng nhé!", "expr2": "Điền dấu nào vào giữa nhỉ?",
    "gt": "lớn hơn", "lt": "bé hơn", "eq": "bằng", "coladd": "Tính dọc nhé. Cộng hàng đơn vị trước.", "colsub": "Tính dọc nhé. Trừ hàng đơn vị trước.", "coldown": "Bây giờ hạ hàng chục xuống nhé.",
    "tallest": "Cây nào cao nhất?", "lowest": "Cây nào thấp nhất?", "lenask": "Đoạn thẳng này dài mấy xăng ti mét?", "g-draw": "Chạm vào thước để kéo đoạn thẳng tới số bé muốn nhé.", "by2": "Đếm cách hai. Số nào còn thiếu?", "hole": "Toa tàu còn trống chở gì nhỉ?",
    "calc": "Mình cùng làm tính nhé!",
})
for a in range(0, 21):
    for b in range(0, 11):
        if a + b <= 20 and a < 20: L[f"addq-{a}-{b}"] = f"{cap(W[a])} cộng {W[b]} bằng mấy?"
        if b <= a and (a <= 10 or a - b >= 10): L[f"subq-{a}-{b}"] = f"{cap(W[a])} trừ {W[b]} bằng mấy?"
        if a + b <= 10: L[f"fill-{a}-{a + b}"] = f"{cap(W[a])} cộng mấy bằng {W[a + b]}?"; L[f"fillr-{a}-{a + b}"] = f"Mấy cộng {W[a]} bằng {W[a + b]}?"
for n in range(2, 11):
    for a in range(1, n): L[f"bond-{n}-{a}"] = f"{cap(W[n])} gồm {W[a]} và {W[n - a]}."
for n in range(1, 13): L[f"draw{n}"] = f"Bé vẽ đoạn thẳng dài {W[n]} xăng ti mét nhé!"; L[f"len{n}"] = f"Đoạn thẳng dài {W[n]} xăng ti mét."

# Trừ số có hai chữ số, không nhớ: 19 - 10, 14 - 11, 12 - 12
for a in range(11, 21):
    for b in range(11, a + 1):
        if a % 10 >= b % 10 or a == b: L[f"subq-{a}-{b}"] = f"{cap(W[a])} trừ {W[b]} bằng mấy?"
# Hai dấu trong một phép tính: 4 + 1 - 3, 15 - 1 - 10. App lấy đề từ chính danh sách này (trio-<mức>-...).
import random
_r = random.Random(7)
def trios(level, want, make):
    got = 0
    while got < want:
        a, s, b, t, c = make(); m = a + b if s == "p" else a - b; r = m + c if t == "p" else m - c
        top = 10 if level < 3 else 20; key = f"trio-{level}-{a}{s}{b}{t}{c}"
        if not (0 <= m <= top and 0 <= r <= top) or key in L: continue
        if level == 3 and (a % 10 < b % 10 or (a - b) % 10 < c % 10): continue
        d = {"p": "cộng", "m": "trừ"}; L[key] = f"{cap(W[a])} {d[s]} {W[b]} {d[t]} {W[c]} bằng mấy?"; got += 1
trios(1, 26, lambda: (_r.randint(1, 5), "p", _r.randint(1, 4), "m", _r.randint(1, 4)))
trios(2, 40, lambda: (_r.randint(4, 10), *_r.choice([("m", _r.randint(0, 6), "p"), ("p", _r.randint(1, 5), "m"), ("m", _r.randint(1, 5), "m")]), _r.randint(0, 5)))
trios(3, 24, lambda: (_r.randint(11, 19), "m", _r.randint(0, 5), "m", _r.choice([10, 10, _r.randint(0, 5)])))
# Toán có lời văn. Số thứ nhất rồi mới tới số thứ hai.
STORY = {
    "p-duck": "Dưới ao có {a} con vịt, có thêm {b} con nữa bơi tới. Hỏi có tất cả mấy con vịt?", "p-chick": "Đàn gà có {a} chú gà con, rồi nở thêm {b} chú nữa. Hỏi đàn gà có tất cả mấy chú gà con?",
    "p-car": "Bãi xe có {a} ô tô, có thêm {b} ô tô nữa chạy vào. Hỏi bãi xe có tất cả mấy ô tô?", "p-flower": "Mẹ hái {a} bông hoa, bé hái {b} bông hoa. Hỏi hai mẹ con hái được mấy bông hoa?",
    "m-balloon": "Bé có {a} quả bóng, bị bay mất {b} quả. Hỏi bé còn lại mấy quả bóng?", "m-cookie": "Trên đĩa có {a} cái bánh, bé ăn {b} cái. Hỏi còn lại mấy cái bánh?",
    "m-butterfly": "Trên cành có {a} con bướm, rồi {b} con bay đi. Hỏi còn lại mấy con bướm?", "m-fish": "Trong bể có {a} con cá, bố vớt ra {b} con. Hỏi trong bể còn mấy con cá?",
}
PAIRS = [(3, 2), (4, 3), (5, 3), (2, 6), (6, 3), (4, 5), (7, 3)]
for i, (k, t) in enumerate(STORY.items()):
    for j, (x, y) in enumerate(PAIRS):
        if (i + j) % 7 == 6: continue  # mỗi truyện 6 đề
        a, b = (x, y) if k[0] == "p" else (x + y, y if j % 2 else x)
        L[f"story-{k}-{a}-{b}"] = t.format(a=W[a], b=W[b])
L.update({
    "match": "Bé tính rồi nối với kết quả đúng nhé!", "matchtap": "Chạm vào một bạn, rồi chạm vào số đúng nhé.", "matchno": "Bé tính lại phép tính này nhé.",
    "house": "Ngôi nhà số. Bé điền số để mỗi tầng cộng lại bằng số trên mái nhà nhé!", "trio": "Có hai dấu. Bé tính từ trái sang phải nhé!", "mixed": "Đếm từng loại rồi điền số nhé! Chạm vào hình để đánh dấu.", "chain": "Điền số còn thiếu vào dãy số nhé!",
    "story": "Bé nghe đề rồi viết phép tính nhé!", "g-sign": "Chọn dấu cộng hay dấu trừ nhé?", "split": "Tách ra làm hai phần. Bé điền số nhé!",
})

# ----- Siêu Bô đánh quái vật -----
MON = ["Nhầy Nhụa", "Mắt Bự", "Lông Xù", "Răng Cưa", "Ba Mắt", "Rô Bốt Rỉ", "Đá Tảng", "Mây Đen", "Cua Kẹp", "Lửa Hồng", "Bóng Đêm", "Vua Ăn Số", "Tích Tắc", "Nấm Lùn", "Xương Rồng Gai", "Rồng Nuốt Số"]
for i, m in enumerate(MON): L[f"m{i}"] = f"Quái vật {m} xuất hiện!"
for n in range(4, 20): L[f"shield{n}"] = f"Chọn hai số cộng lại bằng {W[n]} để phá khiên nhé!"
L.update({
    "hero": "Nguy rồi! Quái vật ăn mất các con số rồi! Siêu Bô ơi!", "heroes": "Siêu Bô sẵn sàng! Bé chọn quái vật nào?", 
    "wave": "Bé tính rồi chạm vào bạn mang số đúng để bắn nhé!", "hurry": "Ôi, chúng tới gần rồi!", "blocked": "Quái vật chặn được rồi! Bé tính lại nhé.", "boss": "Quái vật trùm tới rồi! Mỗi phép tính đúng là một cú đấm!", "g-orb": "Chạm vào quả cầu có số đúng nhé.",
    "g-shield": "Chạm hai quả cầu cộng lại bằng số trên khiên.", "shieldno": "Hai số đó cộng lại chưa bằng số trên khiên.", "super": "Siêu chiêu! Bấm thật nhanh mười lần nào!", "tamed": "Quái vật ngoan rồi! Các con số về nhà rồi!",
    "herowin": "Thành phố được cứu rồi! Siêu Bô và bé giỏi quá!", "pow-bolt": "Siêu Bô có sức mạnh mới, đó là tia sét!", "pow-fire": "Siêu Bô có sức mạnh mới, đó là lửa mặt trời!", "pow-rainbow": "Siêu Bô có sức mạnh mới, đó là cầu vồng!",
})

# ----- Bộ phiếu thứ hai: số đến 100, giờ, ngày, tiền, vị trí, nặng nhẹ, đếm hình -----
WHERE = {"on": "trên bàn", "under": "dưới gầm bàn", "in": "trong hộp", "out": "ngoài hộp", "front": "phía trước ngôi nhà", "behind": "phía sau ngôi nhà", "left": "bên trái cái cây", "right": "bên phải cái cây"}
for k, v in WHERE.items(): L[f"where-{k}"] = f"Bạn nào ở {v}?"; L[f"at-{k}"] = f"Ở {v}."
TH = ["", "nhất", "hai", "ba", "tư", "năm", "sáu", "bảy"]
for n in range(1, 8): L[f"rank{n}"] = f"Bạn nào đứng thứ {TH[n]}?"; L[f"rankis{n}"] = f"Bạn ấy đứng thứ {TH[n]}."
for n in range(1, 6): L[f"floor{n}"] = f"Bạn nào ở tầng {W[n]}?"
for k, v in {"triangle": "hình tam giác", "square": "hình vuông", "rect": "hình chữ nhật", "circle": "hình tròn"}.items(): L[f"fig-{k}"] = f"Trong tranh có mấy {v}?"
for n in range(1, 13):
    for h, t in (("", ""), ("h", " rưỡi")): L[f"clock{n}{h}"] = f"{cap(W[n])} giờ{t}."; L[f"clockfind{n}{h}"] = f"Đồng hồ nào chỉ {W[n]} giờ{t}?"
DAY = ["thứ hai", "thứ ba", "thứ tư", "thứ năm", "thứ sáu", "thứ bảy", "chủ nhật"]
for n in range(1, 90): L[f"plus{n}"] = f"cộng {W[n]} bằng mấy?"; L[f"minus{n}"] = f"trừ {W[n]} bằng mấy?"  # đọc sau số đầu: "Ba mươi lăm." "cộng hai mươi tư bằng mấy?"
for i, d in enumerate(DAY): L[f"today{i}"] = f"Hôm nay là {d}."; L[f"day{i}"] = cap(d) + "!"
for n in range(1, 21): L[f"pay{n}"] = f"Món này giá {W[n]} nghìn. Bé trả tiền nhé!"
for a in (5, 10):
    for b in range(1, a): L[f"change-{a}-{b}"] = f"Bé có {W[a]} nghìn, mua món này hết {W[b]} nghìn. Hỏi bé còn mấy nghìn?"
for n in (5, 8, 10, 12, 15, 30, 40, 50, 60, 70): L[f"fishgt{n}"] = f"Bắt hết những con cá có số lớn hơn {W[n]} nhé!"; L[f"fishlt{n}"] = f"Bắt hết những con cá có số bé hơn {W[n]} nhé!"
L.update({
    "heavyask": "Bên nào nặng hơn?", "lightask": "Bên nào nhẹ hơn?", "heaviest": "Bạn nào nặng nhất?", "lightest": "Bạn nào nhẹ nhất?", "sawtip": "Bên nào chìm xuống là bên đó nặng hơn.",
    "looks": "Đồ vật này giống hình nào?", "odd": "Hình nào không cùng nhóm với các hình còn lại?", "rankq": "Bạn được khoanh tròn đứng thứ mấy?", "rankhint": "Mình đếm từ lá cờ đỏ nhé.", "floorhint": "Tầng một ở dưới cùng. Mình đếm từ dưới lên nhé.",
    "dots": "Chạm lần lượt các số từ bé đến lớn để nối thành hình nhé!", "dotnext": "Rồi tới số tiếp theo.", "dots10": "Đếm cách mười rồi nối các số nhé!", "dotsok": "Ra hình rồi! Đẹp quá!",
    "tens": "Mỗi bó có mười que. Bé đếm số bó, rồi đếm số que lẻ nhé!", "tensq": "Có mấy chục?", "unitsq": "Có mấy đơn vị?", "stickq": "Vậy có tất cả bao nhiêu que tính?", "splittens": "Số này gồm bao nhiêu, cộng với mấy?",
    "beforeq": "Số liền trước là số nào?", "afterq": "Số liền sau là số nào?", "betweenq": "Số nào ở giữa hai số này?",
    "truth": "Quái vật tính thế này đúng hay sai?", "g-tf": "Đúng thì bấm nút có dấu tích, sai thì bấm nút có dấu nhân nhé.", "isright": "Phép tính này đúng rồi. Kết quả là", "iswrong": "Quái vật tính sai rồi. Kết quả phải là",
    "clockq": "Mấy giờ rồi nhỉ?", "clocktip": "Kim ngắn chỉ giờ. Kim dài chỉ số mười hai là giờ đúng, chỉ số sáu là giờ rưỡi.",
    "tomo": "Vậy ngày mai là thứ mấy?", "yest": "Vậy hôm qua là thứ mấy?", "after": "Vậy ngày kia là thứ mấy?", "before": "Vậy hôm kia là thứ mấy?",
    "veg": "Mỗi loại rau củ giấu một con số. Bé tìm số đó nhé!", "vegq": "Hình này là số mấy?", "vegtwin": "Hai hình giống nhau thì cùng một số. Đó là số mấy?", "vegnext": "Biết số kia rồi. Vậy hình này là số mấy?",
    "arrows": "Đi theo mũi tên, tính từng chặng tới đích nhé!", "payless": "Chưa đủ tiền rồi. Bé đưa thêm nhé.", "paymore": "Nhiều tiền quá. Bé lấy bớt lại nhé.", "paid": "Đủ tiền rồi! Cảm ơn bé!", "g-cash": "Chạm vào tờ tiền để trả, chạm lần nữa để lấy lại nhé.",
    "fishok": "Bắt hết rồi! Mèo no bụng rồi!",
})

# ----- Học rồi mới chơi -----
for n in range(1, 49): L[f"gamelock{n}"] = f"Trò này còn khóa. Bé học xong chặng {W[n]} thì trò mở nhé!"
for n in range(3, 49, 3): L[f"foelock{n}"] = f"Quái vật này đang đợi ở chặng {W[n]} trên bản đồ."
L.update({"learnfirst": "Mình đi học luôn nhé!", "newgame": "Bé mở được trò chơi mới rồi!", "nogames": "Bé học chặng đầu tiên để mở trò chơi nhé!"})

(ROOT / "js/lines.js").write_text("// Máy tạo ra từ tools/make_voice.py, đừng sửa tay. Mã câu: lời Bô nói.\nwindow.LINES = " + json.dumps(L, ensure_ascii=False, indent=0).replace("xăng ti mét", "xăng-ti-mét") + ";\n", "utf-8")
OUT = ROOT / "audio"
SLOW = lambda i: bool(re.match(r"(f-|shape-|(gt|lt|eq)$|n\d+$|num)", i))  # câu chỉ một, hai tiếng: đọc chậm hơn cho rõ
sig = lambda i: hashlib.md5((L[i] + (" chậm" if SLOW(i) else "")).encode()).hexdigest()[:8]
STAMP = ROOT / "tools/voice-made.json"  # lời của lần tạo trước, để biết câu nào đã đổi
made = json.loads(STAMP.read_text("utf-8")) if STAMP.exists() else {}


def work(model, ids):
    import numpy as np, onnxruntime as ort
    from piper import PiperVoice, SynthesisConfig
    voice = PiperVoice.load(model)
    for i in ids:
        cfg = SynthesisConfig(length_scale=1.38 if SLOW(i) else 1.12, noise_scale=.5, noise_w_scale=.333)
        bits = list(voice.synthesize(L[i], cfg)); sr = bits[0].sample_rate
        x = np.concatenate([np.concatenate([c.audio_float_array, np.zeros(int(.2 * sr), np.float32)]) for c in bits])
        loud = np.where(np.abs(x) > .01)[0]
        x = x[max(0, loud[0] - int(.03 * sr)):loud[-1] + int(.1 * sr)]
        f = int(.02 * sr); rms = np.sqrt(np.mean(x[:len(x) // f * f].reshape(-1, f) ** 2, axis=1))
        x = x * min(.13 / np.sqrt(np.mean(rms[rms > rms.max() * .15] ** 2)), .95 / np.abs(x).max())  # các câu to đều nhau
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-b:a", "40k", str(OUT / f"{i}.mp3")], input=x.astype("<f4").tobytes(), check=True)


if __name__ == "__main__":
    if len(sys.argv) > 2: work(sys.argv[1], json.loads(sys.stdin.read())); sys.exit()
    todo = [i for i in L if made.get(i) != sig(i) or not (OUT / f"{i}.mp3").exists()]
    print(len(L), "câu, cần tạo", len(todo) if len(sys.argv) > 1 else f"{len(todo)} (chưa đưa file giọng nên bỏ qua)")
    if len(sys.argv) > 1 and todo:
        ps = []
        for k in range(3):
            p = subprocess.Popen([sys.executable, __file__, sys.argv[1], "part"], stdin=subprocess.PIPE); p.stdin.write(json.dumps(todo[k::3]).encode()); p.stdin.close(); ps.append(p)
        if any([p.wait() for p in ps]): sys.exit("Có luồng bị lỗi, chạy lại để làm tiếp")
        STAMP.write_text(json.dumps({i: sig(i) for i in L}, indent=0), "utf-8")
    for f in OUT.glob("*.mp3"):
        if f.stem not in L: f.unlink()
    pack = {i: base64.b64encode((OUT / f"{i}.mp3").read_bytes()).decode() for i in L if (OUT / f"{i}.mp3").exists()}
    (OUT / "pack.json").write_text(json.dumps(pack), "utf-8")
    print("Gói tiếng:", len(pack), "câu,", round((OUT / "pack.json").stat().st_size / 1e6, 1), "MB")
