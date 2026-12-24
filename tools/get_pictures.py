"""Tải hình Fluent Emoji 3D (Microsoft, giấy phép MIT) thành img/<mã>.webp. Chỉ tải hình còn thiếu.
Thêm hình: ghi một dòng vào PICS rồi chạy  python tools/get_pictures.py     (cần: pip install pillow)
Tên hình xem tại https://github.com/microsoft/fluentui-emoji/tree/main/assets
"""
import io, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
BASE = "https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/"
PICS = {
    # đồ để đếm, để ăn
    "duck": "Duck", "chick": "Front-facing baby chick", "fish": "Tropical fish", "cat": "Cat face", "bug": "Lady beetle", "butterfly": "Butterfly",
    "apple": "Red apple", "banana": "Banana", "mango": "Mango", "berry": "Strawberry", "carrot": "Carrot", "cookie": "Cookie",
    "flower": "Tulip", "star": "Star", "car": "Automobile", "balloon": "Balloon", "egg": "Egg", "mouse": "Mouse face", "snail": "Snail",
    # bạn trong trại
    "f-dog": "Dog", "f-rabbit": "Rabbit", "f-pig": "Pig", "f-hen": "Rooster", "f-sheep": "Ewe", "f-turtle": "Turtle", "f-frog": "Frog", "f-hedgehog": "Hedgehog",
    "f-fox": "Fox", "f-tiger": "Tiger", "f-panda": "Panda", "f-koala": "Koala", "f-monkey": "Monkey", "f-elephant": "Elephant", "f-giraffe": "Giraffe", "f-lion": "Lion",
    "f-zebra": "Zebra", "f-penguin": "Penguin", "f-owl": "Owl", "f-octopus": "Octopus", "f-whale": "Spouting whale", "f-dino": "Sauropod", "f-unicorn": "Unicorn", "f-dragon": "Dragon",
    # nút và cảnh
    "ui-games": "Video game", "ui-farm": "House with garden", "ui-crate": "Package", "ui-gift": "Wrapped gift", "ui-nest": "Nest with eggs",
    "tree": "Deciduous tree", "pine": "Evergreen tree", "sunflower": "Sunflower", "tulip2": "Hibiscus", "boat": "Sailboat", "mountain": "Snow-capped mountain", "rainbow": "Rainbow", "house": "House",
    "castle": "Castle", "mushroom": "Mushroom", "rocket": "Rocket", "sun": "Sun", "moon": "Full moon", "planet": "Ringed planet", "cloud": "Cloud", "grape": "Grapes", "rice": "Sheaf of rice", "train": "Locomotive", "croc": "Crocodile", "pencil": "Pencil",
    # đồ vật quanh bé: giống hình gì, khác loại, đi chợ
    "ball": "Basketball", "door": "Door", "phone": "Mobile phone", "pizza": "Pizza", "setsquare": "Triangular ruler", "heart": "Red heart", "kite": "Kite", "corn": "Ear of corn", "tomato": "Tomato", "eggplant": "Eggplant",
    "bus": "Bus", "bike": "Bicycle", "heli": "Helicopter", "book": "Closed book", "teddy": "Teddy bear", "icecream": "Ice cream", "orange": "Tangerine", "broccoli": "Broccoli", "window": "Window", "feather": "Feather",
}

def get(item):
    key, name = item
    out = ROOT / "img" / f"{key}.webp"
    if out.exists(): return
    url = BASE + urllib.parse.quote(f"{name}/3D/{name.lower().replace(' ', '_')}_3d.png")
    try:
        with urllib.request.urlopen(url, timeout=30) as r: im = Image.open(io.BytesIO(r.read())).convert("RGBA")
    except Exception as e: return f"{key}: {name} -> {e}"
    im = im.crop(im.getbbox())  # bỏ viền trống để hình to đúng cỡ
    s = max(im.size); sq = Image.new("RGBA", (s, s)); sq.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
    sq.resize((224, 224), Image.LANCZOS).save(out, quality=86, method=6)

with ThreadPoolExecutor(12) as ex: bad = [b for b in ex.map(get, PICS.items()) if b]
print("Xong", len(PICS) - len(bad), "hình"); print("\n".join(bad))
