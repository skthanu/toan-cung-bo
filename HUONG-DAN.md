# Toán cùng Bô

Webapp cho bé 5 tuổi bắt đầu học toán, chơi trên điện thoại và iPad. Bé chưa cần biết chữ: câu nào cũng có giọng đọc tiếng Việt. Bạn dẫn đường là nghé Bô của app Bi Bô.

## Mở lên chơi

- Trên máy tính: bấm đúp `index.html`.
- Trên điện thoại, iPad: đưa cả thư mục lên một nơi chứa web có https, mở bằng Safari hoặc Chrome, rồi chọn "Thêm vào màn hình chính". Mở một lần có mạng là lần sau chơi được cả khi mất mạng.

## Trong app có gì

- **Bản đồ**: 30 hòn đá đánh số, chia năm vùng. Nút đỏ luôn dẫn tới chặng tiếp theo. Mỗi chặng 6 câu, khoảng 2 đến 4 phút.

| Vùng | Bé học |
|---|---|
| Đồng lúa (1–6) | Đếm, lấy đúng số lượng, viết số và nhận mặt số đến 5, nhiều hơn và ít hơn |
| Vườn quả (7–12) | Các số đến 10, thứ tự số, nhìn nhanh biết mấy |
| Xóm hình (13–18) | Hình khối, ghép hình, quy luật, to bé, dài ngắn, đếm ngược |
| Bến sông (19–24) | Thêm vào, bớt đi, tách số, cho đủ 5 và đủ 10 |
| Núi mây (25–30) | Các số 11 đến 20, dấu lớn, bé, bằng, phép tính chỉ có số |

- **Câu ôn**: từ chặng 4, câu cuối là một bài đã học, ưu tiên phần bé hay sai. Đi hết 30 chặng thì nút đỏ thành ôn tập trộn.
- **Khi bé sai**: không trừ điểm, Bô cùng bé đếm lại rồi cho chọn tiếp. Sai hai lần thì ô đúng sáng lên.
- **Trò chơi**: 16 trò chơi riêng, tự lên mức khi được 3 sao, tự lùi khi còn khó. Thêm trò **Nhảy mây**: đếm lên trời, càng cao càng khó, có kỷ lục.
- **Trại của Bô**: đủ 10 ngôi sao (một khay hai hàng năm) thì trứng nở ra một con vật. Có 24 con; bấm nút 1 2 3 để đếm cả trại.
- **Bố mẹ** (góc trên bên trái, phải bấm đúng một phép nhân): bé vững phần nào, gợi ý chơi ở nhà, số phút mỗi ngày, giới hạn giờ (mặc định 20 phút), nhạc, Bô nói chậm, mở hết các chặng, hồ sơ riêng tối đa 6 bé.

Mọi thứ bé làm chỉ lưu trong máy đang dùng, không gửi đi đâu.

## Các file

| Chỗ | Để làm gì |
|---|---|
| `js/levels.js` | 30 chặng, thứ tự con vật trong trại |
| `js/acts.js` | 16 kiểu bài; `lv` là các mức khó, `tip` là gợi ý cho bố mẹ |
| `js/sky.js` | Nhảy mây |
| `js/app.js`, `js/parents.js` | Các màn hình, góc bố mẹ |
| `js/core.js`, `js/sound.js`, `js/guide.js`, `js/bo.js` | Dữ liệu được lưu, tiếng, bàn tay chỉ lần đầu, nghé Bô |
| `js/lines.js`, `audio/` | Lời Bô nói, do `tools/make_voice.py` tạo |

## Sửa và đưa bản mới lên

1. Đổi hoặc thêm lời: sửa `tools/make_voice.py` rồi chạy `python tools/make_voice.py <file giọng .onnx>`. Thêm hình: `tools/get_pictures.py`.
2. Kiểm thử (cần `pip install playwright`): `python tests/play.py chang`, `tro`, `khac`, `chi`; `python tests/look.py <thư mục ảnh>` rồi mở ảnh ra xem; `python tests/real.py`. Thêm chữ `webkit` để thử bằng nhân Safari.
3. Chạy `python tools/pack.py` để máy của bé biết có bản mới.

## Nguồn

Hình: Fluent Emoji 3D, Microsoft (MIT). Giọng: Piper, VAIS-1000 (CC BY 4.0). Phông chữ: Grandstander và Andika (SIL OFL). Nghé Bô vẽ riêng.
