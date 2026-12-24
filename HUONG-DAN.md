# Toán cùng Bô

Webapp cho bé 5 tuổi bắt đầu học toán, chơi trên điện thoại và iPad. Bé chưa cần biết chữ: câu nào cũng có giọng đọc tiếng Việt. Bạn dẫn đường là nghé Bô của app Bi Bô.

## Mở lên chơi

- Trên máy tính: bấm đúp `index.html`.
- Trên điện thoại, iPad: đưa cả thư mục lên một nơi chứa web có https, mở bằng Safari hoặc Chrome, rồi chọn "Thêm vào màn hình chính". Mở một lần có mạng là lần sau chơi được cả khi mất mạng.

## Trong app có gì

- **Gán tuổi cho từng bé** ở góc bố mẹ, mục Hồ sơ các bé: 3–4 tuổi hoặc 5–6 tuổi. Lần đầu mở app cũng hỏi. Mỗi tuổi có bản đồ 30 chặng riêng; đổi tuổi thì tiến độ cũ vẫn giữ. Nút đỏ luôn dẫn tới chặng tiếp theo.

**Bài 5–6 tuổi**, soạn theo dạng bài trong phiếu tiền tiểu học. Bé tự tính rồi bấm số, không chọn đáp án có sẵn. Mỗi chặng khoảng 5 câu.

| Vùng | Bé học |
|---|---|
| Đồng lúa (1–6) | Gộp số, cộng trong 10, đếm từng loại trong đám lẫn lộn, dãy số, nối phép tính với kết quả, nhà số, số nhỏ nhất và lớn nhất |
| Vườn quả (7–12) | Trừ trong 10, tách số, viết phép tính theo tranh, toán có lời văn, điền số còn thiếu |
| Xóm hình (13–18) | Điền dấu giữa hai phép tính, hai dấu như 4 + 1 – 3, xếp số đến 20, đo và vẽ đoạn thẳng, quy luật, cao thấp |
| Bến sông (19–24) | Cộng không nhớ đến 20, tính dọc, đếm cách hai |
| Núi mây (25–30) | Trừ không nhớ trong 20, tính dọc 19 – 10, 14 – 11, dãy 15 – 1 – 10, luyện tập chung |

**Bài 3–4 tuổi**, cho bé mới bắt đầu. Mỗi chặng 6 câu.

| Vùng | Bé học |
|---|---|
| Đồng lúa (1–6) | Đếm, lấy đúng số lượng, viết số và nhận mặt số đến 5, nhiều hơn và ít hơn |
| Vườn quả (7–12) | Các số đến 10, thứ tự số, nhìn nhanh biết mấy |
| Xóm hình (13–18) | Hình khối, ghép hình, quy luật, to bé, dài ngắn, đếm ngược |
| Bến sông (19–24) | Thêm vào, bớt đi, tách số, cho đủ 5 và đủ 10 |
| Núi mây (25–30) | Các số 11 đến 20, dấu lớn, bé, bằng, phép tính chỉ có số |

- **Câu ôn**: từ chặng 4, câu cuối là một bài đã học, ưu tiên phần bé hay sai. Đi hết 30 chặng thì nút đỏ thành ôn tập trộn.
- **Khi bé sai**: không trừ điểm, Bô cùng bé đếm lại rồi cho chọn tiếp. Sai hai lần thì ô đúng sáng lên. Ở bài 5–6 tuổi, sai lần đầu hiện hình chấm tròn để bé đếm.
- **Trò chơi**: 24 trò cho bé 5–6 tuổi, 17 trò cho bé 3–4 tuổi, tự lên mức khi được 3 sao, tự lùi khi còn khó. Thêm trò **Nhảy mây**: đếm lên trời (bé 5–6 tuổi thì làm tính), càng cao càng khó, có kỷ lục.
- **Siêu Bô đánh quái vật** (bé 5–6 tuổi): 12 quái vật ăn số, khó dần. Mỗi trận ba đoạn: bắn lính mang số đúng, đánh trùm bằng phép tính và phá khiên bằng hai số cộng lại, rồi bấm nhanh 10 lần để ra siêu chiêu. Không có thua, sai chỉ bớt sao. Quái vật thua thì ngoan và vào sổ; đủ 2, 5, 8 bạn thì có tia sét, lửa, cầu vồng. Trên bản đồ, cứ ba chặng có một quái vật chắn đường (chặng 3, 6, 9 … 30).
- **Trại của Bô**: đủ 10 ngôi sao (một khay hai hàng năm) thì trứng nở ra một con vật. Có 24 con; bấm nút 1 2 3 để đếm cả trại.
- **Bố mẹ** (góc trên bên trái, phải bấm đúng một phép nhân): bé vững phần nào, gợi ý chơi ở nhà, số phút mỗi ngày, giới hạn giờ (mặc định 20 phút), nhạc, Bô nói chậm, mở hết các chặng, hồ sơ riêng tối đa 6 bé.

Mọi thứ bé làm chỉ lưu trong máy đang dùng, không gửi đi đâu.

## Các file

| Chỗ | Để làm gì |
|---|---|
| `js/levels.js` | 30 chặng của mỗi tuổi, thứ tự con vật trong trại |
| `js/acts.js`, `js/acts1.js` | Các kiểu bài (acts1 là bài 5–6 tuổi); `lv` là các mức khó, `tip` là gợi ý cho bố mẹ |
| `js/sky.js` | Nhảy mây |
| `js/hero.js`, `js/monsters.js` | Siêu Bô đánh quái vật (`LV` là phép tính của từng con); hình quái vật, thành phố |
| `js/app.js`, `js/parents.js` | Các màn hình, góc bố mẹ |
| `js/core.js`, `js/sound.js`, `js/guide.js`, `js/bo.js` | Dữ liệu được lưu, tiếng, bàn tay chỉ lần đầu, nghé Bô |
| `js/lines.js`, `audio/` | Lời Bô nói, do `tools/make_voice.py` tạo |

## Sửa và đưa bản mới lên

1. Đổi hoặc thêm lời: sửa `tools/make_voice.py` rồi chạy `python tools/make_voice.py <file giọng .onnx>`. Thêm hình: `tools/get_pictures.py`.
2. Kiểm thử (cần `pip install playwright`): `python tests/play.py chang`, `tro`, `khac`, `chi`, `bo`; `python tests/look.py <thư mục ảnh>` rồi mở ảnh ra xem; `python tests/real.py`; `python tests/dapan.py` đọc đề trên màn hình rồi tự tính lại để soát đáp án. Thêm chữ `webkit` để thử bằng nhân Safari.
3. Chạy `python tools/pack.py` để máy của bé biết có bản mới.

## Nguồn

Hình: Fluent Emoji 3D, Microsoft (MIT). Giọng: Piper, VAIS-1000 (CC BY 4.0). Phông chữ: Grandstander và Andika (SIL OFL). Nghé Bô vẽ riêng.
