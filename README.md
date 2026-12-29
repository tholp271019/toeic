# Ôn thi TOEIC (PWA)

App học từ vựng bằng flashcard và luyện quiz TOEIC. Chạy hoàn toàn trên trình duyệt, không cần backend, không cần bước build.

## Chạy thử trên máy tính

```
python -m http.server 5173
```

Mở http://localhost:5173. Mở thẳng `index.html` bằng cách nhấp đúp sẽ không chạy, vì trình duyệt chặn module JavaScript từ `file://`.

## Đưa lên GitHub Pages

1. Tạo repo và đẩy toàn bộ thư mục này lên nhánh `main`.
2. Vào **Settings > Pages**, chọn **Deploy from a branch**, nhánh `main`, thư mục `/ (root)`.
3. Mở địa chỉ `https://<tên-tài-khoản>.github.io/<tên-repo>/`.

Trang GitHub Pages là công khai. Nếu dữ liệu lấy từ sách có bản quyền, đừng đưa vào `data/`; hãy nạp file JSON từ máy trong tab **Dữ liệu**.

## Tạo giftcode

Nhấp đúp `Tao-giftcode.bat` (cần Node.js và Git đã đăng nhập GitHub). Trang quản lý mở ở http://127.0.0.1:5190: điền mã, chọn vàng, kim cương, vé quay, món đồ, hạn dùng nếu cần, có nhắc trong app hay không, rồi bấm **Tạo**. Trang tự ghi mã vào `data/giftcodes.json` trên nhánh `main` và báo khi app dùng được, chừng 1 đến 2 phút.

- Trang chỉ chạy trên máy này và dùng Git có sẵn, không lưu khóa hay mật khẩu nào.
- Mỗi lần tạo hoặc xóa là một commit chỉ đổi file đó, không đụng tới các file đang sửa dở. Trước khi đẩy bản mới của app, lấy các commit này về bằng `git pull`.
- Repo công khai nên ai mở file cũng đọc được danh sách mã. Không có máy chủ nên không giới hạn được tổng số lượt nhập của một mã.
- Món tặng kèm huy hiệu và bộ của mốc 990 điểm không có trong danh sách, vì phải tự đạt được.

Số phiên bản hiện cạnh ngày ở trang Học và ở cuối trang Dữ liệu. Đăng bản mới thì tăng cả `VERSION` trong `js/config.js` lẫn `CACHE` trong `sw.js`, bài test sẽ so hai số này.

## Cài trên iPhone

1. Mở địa chỉ trên bằng Safari.
2. Bấm **Chia sẻ > Thêm vào MH chính**.
3. Mở app từ Màn hình chính một lần khi còn mạng, để app lưu giao diện và dữ liệu.

Nên cài trước khi học: Safari và app đã cài giữ dữ liệu riêng. Nếu đã học trong Safari, dùng **Xuất bản sao lưu** rồi **Nhập bản sao lưu** trong app.

### Đổi sang icon mới

App đã cài trên iPhone giữ icon lúc cài, không tự đổi theo bản mới. Muốn có icon mới thì thêm lại app:

1. Trong app cũ, vào **Dữ liệu > Xuất bản sao lưu**, lưu file vào Tệp.
2. Mở địa chỉ app bằng Safari, tải lại trang một lần, rồi **Chia sẻ > Thêm vào MH chính**. Xem trước ở bước này phải hiện icon mới.
3. Trong app mới, vào **Dữ liệu > Nhập bản sao lưu**, chọn file vừa lưu. Bộ nào có file nghe và hình thì nạp lại gói ZIP, vì bản sao lưu không kèm chúng.
4. Kiểm tra tiến độ trong app mới rồi mới xóa app cũ. Giữ file sao lưu và gói ZIP trong Tệp.

## Flashcard

- Chạm vào thẻ để lật. Mặt sau có từ loại, nghĩa và câu ví dụ.
- Kéo sang phải là **Nhớ**, kéo sang trái là **Quên**. Trên máy tính dùng được chuột, phím ← → và phím cách.
- Số ở góc trên là từ hiện tại trên tổng số từ của lượt, ví dụ 3/20. Hết lượt, các từ quên quay lại thành một vòng ôn riêng, đến khi nhớ hết.
- Màn hình thẻ đứng yên, không cuộn lên xuống. Nội dung dài thì chữ tự nhỏ lại cho vừa thẻ.
- **Hoàn tác** đưa thẻ vừa kéo trở lại, cùng với lịch ôn cũ của nó.

## Ôn tập theo đường cong quên

Mỗi từ có một "độ bền" riêng: số ngày để khả năng còn nhớ giảm từ 100% xuống 90%. App hẹn ôn đúng vào lúc đó. Nhớ được thì độ bền tăng, nên khoảng chờ dài dần (thường là 2, 11, rồi 46 ngày); quên thì từ quay lại sau 10 phút và được ôn dày hơn. Ôn khi đã sắp quên thì độ bền tăng nhiều hơn ôn sớm.

Trang **Ôn tập** (từ trang Học hoặc Luyện tập) có danh sách từ sắp quên, số từ phải ôn trong bảy ngày tới, và đường ước tính trí nhớ nếu bỏ ôn.

Công thức và tham số là của [FSRS-6](https://github.com/open-spaced-repetition/py-fsrs), viết lại trong `js/memory.js`. Phần trăm nhớ là ước tính theo tham số chung, không phải đo riêng cho từng người. Thẻ học ở bản cũ (5 hộp) được đổi sang cách tính mới ở lần trả lời kế tiếp.

## Chuỗi ngày, nhiệm vụ và thưởng

- **Chuỗi**: học đủ 10 lượt thì ngày đó được tính. Một lượt là một thẻ, một câu quiz hoặc một bài luyện tập.
- **Khu rừng**: cứ 10 từ mới thì trồng được một cây, cộng dồn qua các ngày. Cứ 5 ngày chuỗi thì mọi cây lớn thêm một mức, đủ 30 ngày là trưởng thành. Đứt chuỗi thì cây chưa trưởng thành ngả vàng và phải góp lại từ đầu mức đang lên; mức đã đạt thì không mất. Thẻ giữ chuỗi, vé nghỉ phép và nối lại chuỗi cũng giữ cho cây. Mục **Giống cây muốn trồng** chọn giống cho cây kế tiếp; cây đã trồng giữ nguyên giống. Rừng tính thẳng từ nhật ký ngày và số từ đã học, trong ví chỉ lưu các lần chọn giống.
- **Nhiệm vụ**: mỗi ngày ba việc, chừng 10 phút: một việc nhớ từ, một việc làm câu hoặc học từ mới, một việc chơi (một dạng luyện tập, một việc ở TOEIC Town, đấu nhanh, đánh boss). Mỗi ngày một bộ khác. Ôn từ tối đa 20, từ mới tối đa 10; phần còn lại vẫn có ở trang Học. Mỗi ngày được đổi miễn phí một nhiệm vụ, muốn đổi thêm thì dùng vé. Mục tiêu từ mới (5 đến 30 từ) chọn ở trang **Thưởng**.
- **Chuỗi nhiệm vụ tuần**: mỗi tuần năm bước làm lần lượt, ví dụ học 2 ngày, đúng 40 câu, đánh 1 trận boss. Mỗi bước được 20 vàng, xong cả năm được rương lớn 80–160 vàng và 8–20 kim cương. Thứ Hai có chuỗi mới.
- **Vàng**: 1 vàng mỗi thẻ, dù Nhớ hay Quên; 2 vàng mỗi câu quiz hoặc bài luyện tập đúng; tối đa 100 vàng một ngày, chưa tính nhiệm vụ. Thứ Bảy hằng tuần mọi con số này gấp đôi. Một từ hay một câu chỉ tính công một lần mỗi ngày.
- **Kim cương** nằm trong rương. Xong cả ba nhiệm vụ trong ngày được một rương 15–40 vàng, 1–3 kim cương và 2 vé quay. Vừa được rương thì màn mở rương tự hiện: rương rơi xuống, rung, bật nắp rồi từng phần thưởng bay ra. Chạm để bỏ qua, hoặc để sau.
- **Rương** có số kim cương ngẫu nhiên, mở ra mới biết: học đủ 5 ngày trong tuần, các mốc chuỗi 3, 7, 14, 30, 60, 100, 200, 365 ngày, xong nhiệm vụ Chủ nhật, và đạt bài kiểm tra cuối tháng.
- **Chủ nhật** có thêm ba nhiệm vụ: học đủ 40 lượt, đúng 20 câu về từ đã học, đúng 10 bài nghe.
- **Bài kiểm tra** mở vào ngày cuối tháng: 35 câu lấy từ sách đã nạp, mỗi part 5 câu. Đoạn nghe chỉ phát một lần, nộp bài mới biết đúng sai, làm dở thì làm tiếp được. Đúng trên 70% thì được rương 50 đến 100 vàng và 5 đến 10 kim cương, mỗi tháng một lần; chưa đạt thì trong ngày được làm đề khác.
- **Giftcode**: nút *Nhập giftcode* ở đầu trang Thưởng. Mỗi mã nhận được một lần trên mỗi máy, cần có mạng lúc nhập. Món đã có thì đổi thành vàng hoặc kim cương. Có mã mới thì nhân vật báo ở trang Học và trong TOEIC Town, bấm *Nhận quà* là nhận luôn. Máy đã nhập mã, mã hết hạn hoặc bị xóa thì không nhắc; bấm *Để sau* thì mai nhắc lại.
- **Cửa hàng** có các quầy:
  - *Ưu đãi hôm nay*: mỗi ngày hai phụ kiện và hai món cho phòng riêng giảm 30%. Danh sách đi vòng, nên món nào rồi cũng tới lượt.
  - *Phần thưởng của bạn*: tự đặt tên và giá cho một món ngoài đời.
  - *Giữ nhịp học*: thẻ giữ chuỗi (giữ tối đa 2, tự dùng khi lỡ ngày), vé đổi nhiệm vụ (giữ tối đa 3), vé nghỉ phép (3 ngày liền, đặt trước tới 14 ngày), nhân đôi vàng (một ngày), nối lại chuỗi (chuỗi từ 3 ngày, đứt trong 2 ngày qua).
  - *Trò chơi và gợi ý*: thử thách 60 giây và ô chữ (mở một lần, chơi ở trang Luyện tập, chỉ dùng từ đã học), gợi ý trong quiz (trả vàng mỗi lần, câu đó không được cộng vàng và không tính vào nhiệm vụ).
  - *Vật phẩm đánh boss*: khiên, kính lúp, kẹo ngủ (mỗi thứ giữ tối đa 5).
  - *Phụ kiện cho nhân vật*: lối vào tiệm phụ kiện ở trang Nhân vật.
  - *Đồ cho phòng riêng*: lối vào phòng ở TOEIC Town, nơi mua và bày đồ. Món nào cũng kèm từ tiếng Anh và phiên âm, chạm vào hình để nghe.
  - *Giống cây*: 10 giống cho khu rừng, ngoài bốn giống có sẵn (sồi, thông, anh đào, phong).
  - Khung thẻ, nền thẻ và giống cây bậc Huyền thoại hiện ở quầy để xem trước, nhưng chỉ có khi quay.
  - *Trang trí*: khung, kiểu chữ và nền cho thẻ từ, hình đeo cạnh chuỗi ngày, pháo giấy khi xong nhiệm vụ, ba giao diện màu.

Kiểu chữ dùng phông có sẵn trong máy, nên trông hơi khác nhau giữa iPhone và máy tính.

Mức thưởng nằm trong `js/config.js`, giá các món nằm trong `js/wares.js`, giá phụ kiện trong `js/gear.js`, giá đồ trang trí trong `js/town-room.js`, ưu đãi mỗi ngày trong `js/deals.js`, luật nằm trong `js/game.js`. Nhật ký ngày và ví có trong bản sao lưu.

App không gửi được thông báo khi đang đóng: việc đó cần máy chủ. Lời nhắc chỉ hiện khi mở app.

## Nhân vật, quay thưởng và nhắc học

- **Nhân vật** của bạn có màu da, sáu kiểu tóc, màu tóc và màu áo chọn sẵn. Nhân vật hiện ở trang Học, trang Thưởng, và đi lại trong TOEIC Town. Mở từ thẻ **Nhân vật của bạn** ở trang Thưởng.
- **Vé quay** có trong mọi loại rương thưởng. Xong ba nhiệm vụ trong ngày: 2 vé. Mỗi tuần: chuỗi nhiệm vụ 5 vé, học đủ 5 ngày 4 vé, boss tuần 4 vé, nhiệm vụ Chủ nhật 3 vé. Boss: 3 vé, boss khó 5, boss ngữ pháp 2. Mốc chuỗi ngày, mốc cấp độ, bài kiểm tra cuối tháng và đủ một bộ thường: 5 vé. Chương truyện ở TOEIC Town 2 vé, chuyện bất ngờ 1 vé. Vé không mua được. Ai cũng được tặng 3 vé để quay thử.
- **Tỉ lệ** hiện ngay trên trang: thường 54%, vật phẩm đánh boss 17%, hiếm 22%, sử thi 6%, huyền thoại 1%. Cứ 10 lần quay liền nhau thì chắc chắn có ít nhất một món hiếm trở lên. Cứ 100 lần thì chắc chắn có một món huyền thoại, bộ đếm hiện ngay dưới nút quay. Không bao giờ ra món đã có; bậc nào hết món mới thì nhận vàng hoặc kim cương.
- **Bộ thường**: 102 món chia thành mười bảy bộ (văn phòng, sân bay, nhà hàng, khách sạn, công trường, phòng khám, Tết, ngân hàng, bưu điện, thư viện, phòng tập, tiệm bánh, nông trại, bãi biển, cắm trại, siêu thị, tòa soạn). Mỗi bộ có ba món thường, hai món hiếm và một bạn đồng hành sử thi. Mỗi món là một từ tiếng Anh có phiên âm và nút nghe. Đủ bộ thì được thêm một rương. Bạn đồng hành đi theo nhân vật trong thị trấn, đồ trang trí thì đặt trong phòng riêng.
- **Phong cách**: 64 món chia thành bảy bộ: 14 kiểu tóc, 10 màu nhuộm, 8 nét mặt, 12 thú cưng (đi theo nhân vật trong TOEIC Town), 8 bong bóng lời thoại cho nhân vật nhắc học, 8 mẫu tường và sàn cho phòng riêng, 4 khung ảnh. Có ở bậc thường, hiếm và sử thi. Tóc, màu nhuộm, tường và sàn quay được thì thêm vào lựa chọn chứ không tự đổi. Đủ một bộ thì được rương như bộ thường.
- **Bộ Sử thi**: 50 món chia thành mười bộ hóa trang (hiệp sĩ, ninja, cướp biển, phù thủy, phi hành gia, Pharaoh, Viking, người máy, ngôi sao ca nhạc, vương quốc băng). Năm món của một bộ nằm ở năm chỗ khác nhau nên mặc được cả bộ cùng lúc. Đủ bộ thì được rương 250–400 vàng, 25–40 kim cương và 7 vé.
- **Huyền thoại**: 25 món chia thành năm bộ (Rồng vàng, Phượng hoàng, Dải ngân hà, Đáy đại dương, Rừng thần tiên). Mỗi bộ có một phụ kiện, một món cho phòng riêng, một khung thẻ, một nền thẻ và một giống cây. Đủ bộ thì được rương lớn 500–800 vàng, 50–80 kim cương và 10 vé. Đủ bộ còn mở hiệu ứng riêng của bộ, xem mục dưới.
- **Tiệm phụ kiện**: 26 món mua bằng vàng hoặc kim cương, không nằm trong lượt quay. Có thêm ba chỗ mang: cầm tay, sau lưng và hào quang. Chạm vào một món để mặc thử, nghe từ tiếng Anh rồi mua; mua xong thì mặc luôn.
- **Phụ kiện thành tích**: 8 món không bán và không quay được, tặng kèm huy hiệu (hạ boss đầu tiên, qua cả 7 màn, thắng chế độ khó, bốn boss tuần, 30 ngày liên tục, 500 từ thuộc, diệt 100 lỗi, thi thử đạt mốc). Huy hiệu đạt từ trước cũng có món.
- **Nhắc học**: nhân vật nói một việc nên làm nhất, chọn từ số liệu của bạn: chuỗi sắp đứt vào buổi tối, từ đến hạn, dạng ngữ pháp sai nhiều, câu trong sổ lỗi sai, từ mới, part yếu, nhiệm vụ. Bấm nút là tới đúng phần đó. Lời nhắc hiện ở trang Học và cuối lượt học (tối đa bốn lần một ngày). Tắt hai lời nhắc thì hôm đó thôi nhắc; tắt hẳn ở trang Nhân vật. App không gửi được thông báo khi đang đóng vì không có máy chủ.

Danh sách món nằm trong `js/gear.js`, tỉ lệ và số vé trong `js/config.js`, thứ tự lời nhắc trong `js/coach.js`.

### Hiệu ứng của đồ Huyền thoại

- Món Huyền thoại nào cũng cử động: rồng con vẫy đuôi, cánh phượng hoàng vỗ, hành tinh quay quanh người, cây tỏa hạt sáng, khung thẻ có ánh sáng lướt qua, nền thẻ trôi chậm, đồ trong phòng phát sáng.
- Đủ năm món của một bộ thì nhân vật có ba hiệu ứng: lấp lánh quanh người, dấu chân khi đi và linh vật bay theo sau. Mỗi bộ một kiểu, ví dụ Phượng hoàng để lại dấu chân lửa, Đáy đại dương có ba chú cá bơi theo. Hiệu ứng hiện ở hình nhân vật, trong phòng riêng và ở TOEIC Town.
- Trang **Trưng bày** (từ Sưu tập, hoặc nút Hiệu ứng ở Tủ đồ) cho xem trước hiệu ứng của cả năm bộ, chọn bộ muốn dùng và bật tắt từng loại.
- Trên thẻ đang học, khung và nền chỉ cử động vài nhịp lúc thẻ vừa hiện rồi nghỉ. Máy bật giảm chuyển động thì mọi thứ đứng yên.

### Sự kiện ngày lễ

- Mười ba dịp trong năm: Tết Dương lịch, Tết Nguyên Đán, Rằm tháng Giêng, Lễ Tình nhân, 8/3, Giỗ Tổ Hùng Vương, 30/4 và 1/5, Quốc tế Thiếu nhi, Quốc khánh, Trung thu, 20/10, 20/11, Giáng sinh. Ngày âm lịch được tính ngay trong app theo giờ Việt Nam, không cần mạng.
- Mỗi dịp kéo dài 3 đến 11 ngày. Mỗi ngày học đủ 10 lượt thì được một rương có 2 vé. Bốn mốc học trao quần áo và phụ kiện của dịp đó; qua cả bốn thì được rương lớn 100–200 vàng, 10–20 kim cương và 8 vé.
- Có 44 món đồ lễ, chỉ nhận được nhờ học trong dịp lễ, không bán và không quay ra. Năm nào cũng có lại. Món đã có thì đổi thành 100 vàng.
- Suốt dịp lễ, TOEIC Town có không khí riêng: pháo hoa, cánh đào, đèn lồng, bóng bay, tuyết. Trang **Lịch sự kiện** mở từ trang Thưởng (và từ trang Học khi sự kiện còn không quá 7 ngày): lịch từng tháng, còn mấy ngày nữa tới, ngày âm lịch và quà của cả năm.
- **TOEIC Town trang trí theo từng dịp**, mỗi ngày lễ một bộ: Tết có cây mai, cây đào, câu đối, đèn lồng, bánh chưng, cây nêu và múa lân; Giáng sinh có tuyết phủ mái nhà, cây thông, ông già Noel, người tuyết; Trung thu có trăng tròn, đèn ông sao, đèn thả trên hồ. Đồ treo trước sự kiện ba ngày và gỡ khi hết sự kiện, riêng Tết Nguyên Đán treo từ hai tuần trước mùng 1 đến hết mùng 10.
- Trong dịp lễ, mọi người ở thị trấn đội mũ theo dịp, chào một câu riêng và mỗi người dạy một từ tiếng Anh kèm phiên âm. Có nhạc nhẹ khi đi dạo, mở hộp thoại thì nhạc im.
- Mở một ngày lễ ở trang **Lịch sự kiện** để xem trước thị trấn, bấm **Dạo thử** để đi trong đó ngay hôm nay. Ba công tắc (đồ trang trí; tuyết, pháo hoa, đèn nhấp nháy; nhạc ngày lễ) nằm cuối trang này và trong túi đồ ở thị trấn.

Danh sách dịp lễ và các mốc nằm trong `js/festivals.js`, số quà ở mục `FEST` trong `js/config.js`.

## Ngữ pháp

Nạp một gói bài ngữ pháp (ZIP) ở trang Dữ liệu thì trang Học có thêm mục **Ngữ pháp**.

- **Danh sách bài** có vòng tiến độ và bài nên học tiếp. Nắm một bài là làm hết các câu và đúng từ 80%.
- **Mỗi bài** gồm tóm tắt, quy tắc kèm công thức, câu ví dụ nghe được, mẹo làm bài, rồi tới bài tập của chính bài đó.
- **Mở bài liên quan khi làm sai**: dưới mỗi câu sai về ngữ pháp có nút mở lý thuyết ngay tại chỗ, không mất lượt đang làm. Nút có ở quiz, trang kết quả, TOEIC Town, và ở trang xem từng câu của sổ lỗi sai. Câu Part 5 và Part 6 của sách khác cũng được dò sang bài cùng chủ đề. Câu hỏi nghĩa của từ thì không có nút.
- **Tháp Ngữ pháp** ở TOEIC Town: mỗi bài một tầng, một boss. Làm đủ 10 câu của bài thì boss ra mặt, đề lấy từ chính bài đó, câu đang sai đứng trước. Hạ lần đầu được rương 10–30 vàng, 1–3 kim cương và 2 vé quay.
- Câu của bài ngữ pháp có mục riêng trong sổ lỗi sai, và không tính vào điểm ước tính, đề thi hay boss Part 5, vì nhiều câu ngắn và dễ hơn đề thật.

App dò chủ đề bằng quy tắc trong `js/grammar.js`, nên có câu mở ra bài gần đúng chứ không đúng hẳn. Luật của tháp nằm trong `js/tower.js`.

## Phát âm

Nạp một gói bài phát âm (ZIP) ở trang Dữ liệu thì việc đầu tiên của màn 1, Chặng 1 mở ra, và trang Học có thêm mục **Phát âm** cho tới khi học xong.

- **Mỗi bài** có thẻ từng âm: phiên âm lớn, khẩu hình, điểm khác với tiếng Việt và các từ ví dụ bấm vào là nghe. Dưới đó là cặp từ dễ lẫn (bấm A, bấm B để so), quy tắc, câu ví dụ, mẹo, rồi tới bài tập.
- **Xong bài này mở bài kế.** Xong là đã trả lời hết các câu. Câu sai vào sổ lỗi sai ở mục Phát âm, và dưới câu sai có nút mở lại bài.
- **Nghe**: máy đọc bằng giọng Mỹ, tốc độ 0,85. Câu nghe tự đọc khi vừa hiện nếu đang bật tự đọc từ. Câu có đáp án là từ tiếng Anh thì nhấn giữ đáp án để nghe, chạm nhanh là chọn.
- Máy không có giọng đọc thì các nút nghe ẩn đi, câu nghe hiện phiên âm để vẫn làm được. Có giọng mà đang ở chỗ ồn thì bấm "Không nghe được?".
- Câu phát âm không tính vào Part 5, đề thi, boss, điểm ước tính hay nhiệm vụ ở TOEIC Town.

Luật nằm trong `js/phonics.js`.

### Nói thử

Nút micro ở mỗi thẻ âm, mỗi cặp từ dễ lẫn, câu ví dụ của bài phát âm và mặt sau flashcard. Bấm micro, đọc, app cho biết máy nghe ra gì.

- **Máy chấm**: dùng nhận dạng giọng nói có sẵn của trình duyệt. Kết quả là đúng, gần đúng hoặc chưa đúng; chỗ lệch được tô màu, kèm âm cần luyện khi đoán được. Máy chỉ đoán ra từ, không chấm từng âm. Ở cặp từ dễ lẫn, máy nghe ra từ kia thì là chưa đúng.
- **Lần đầu trên iPhone**: máy hỏi quyền micro, chọn Cho phép. Để máy khỏi hỏi lại: Cài đặt > Ứng dụng > Safari > Micrô > Cho phép. Lần đầu hay hỏng trong lúc máy đang hỏi quyền, nên app mời bấm lại chứ chưa đổi cách.
- **Micro trên bàn phím iPhone**: dùng khi nhận dạng hỏng hai lần liền, hoặc khi bạn tự chọn. Bấm vào ô nhập, chọn bàn phím English, bấm micro trên bàn phím rồi đọc. Mở lại app thì máy lại tự chấm như thường.
- **Ghi âm rồi tự nghe lại**: chỉ có ở máy tính và Android, vì trên iPhone cách này từng làm đơ app.
- Mỗi bước mở micro đều có giới hạn giờ, và nút dừng luôn có tác dụng.
- Không có cách nào thì nút micro được ẩn.
- Mỗi từ đọc đúng được 1 vàng, tối đa 10 lần một ngày. Không tính vào chuỗi ngày, nhiệm vụ, sổ lỗi sai hay điểm ước tính. Lần đầu đọc đúng một từ có thêm điểm kinh nghiệm.
- Giọng nói do dịch vụ nhận dạng của trình duyệt xử lý (Apple, Google hoặc Microsoft). App không gửi đi đâu khác và không lưu; đoạn ghi chỉ nằm trong bộ nhớ tạm.
- Tắt nút trên flashcard ở **Luyện tập > Phát âm**.

Luật chấm ở `js/say-check.js`, micro ở `js/voice-in.js`, bảng ở `js/view-say.js`.

## Lộ trình 0 → 990

Mở từ thẻ **Màn hôm nay** ở trang Học. Lộ trình có 4 chặng (0–350, 350–550, 550–750, 750–990) và 32 màn, mỗi màn ứng với một hoặc nhiều tuần.

- **Đường đi** là các ô tròn nối nhau, mỗi ô một màn, cuối mỗi chặng là rương lớn. Trang mở ngay tại ô đang học, có nhân vật đứng trên; vòng quanh ô là số việc đã xong. Bấm một ô để xem việc cần làm và nút Bắt đầu, bấm dải tên chặng để xem mục tiêu, điều kiện qua chặng và nút đổi chặng. Qua màn rồi mở lại trang thì nhân vật nhảy sang ô mới, trừ khi máy bật giảm chuyển động.
- **Bắt đầu**: làm bài thi ngắn 20 phút để app xếp chặng, hoặc tự chọn. Đổi chặng lúc nào cũng được, các màn đã qua vẫn giữ.
- **Một màn** gồm các việc như học từ, bài ngữ pháp, luyện part, làm đề, đánh boss, mỗi việc có nút mở thẳng bài. Từ và câu của các màn không trùng nhau. Từ, câu và bài ngữ pháp đã làm trước đây được tính luôn; sổ lỗi, câu ngữ pháp yếu và lần thi thử tính từ lúc vào màn. Bài ngữ pháp gặp lại ở chặng sau phải đúng 80%.
- **Qua màn**: xong hết việc thì màn sau tự mở và có rương 30–60 vàng, 2–5 kim cương, 2 vé. Có thể bỏ qua một màn, khi đó không có rương.
- **Qua chặng**: đạt đủ số lần thi liên tiếp theo mức ghi ở màn cuối. Đạt sớm thì qua chặng luôn. Rương có 400–600 vàng, 40–60 kim cương, 15 vé.
- **Màn hôm nay** chia bốn bước theo màn đang chơi: ôn 10 phút, từ mới 15 phút, ngữ pháp 15 phút, luyện part 20 phút. Chủ nhật chỉ ôn 20 phút. Khi theo lộ trình, thẻ này thay cho Kế hoạch 1 giờ.
- Việc ghi **Sắp có** (chép chính tả, nhại theo, bài đọc thêm) là phần app chưa làm. Việc thiếu sách thì có nút **Nạp sách**. Cả hai không chặn qua màn.

Sách ghi `stage` 1 tới 4 trong từng phần thì được chia vào đúng chặng. Số từ, số câu mỗi tuần và phần thưởng nằm ở `ROAD` trong `js/config.js`.

## Mục tiêu 700 điểm

- **Kế hoạch 1 giờ** ở trang Học chia ba phần 20 phút: từ vựng, part đang yếu, và nghe. Part yếu là part có tỉ lệ đúng thấp nhất trong bốn tuần gần đây, chốt một lần mỗi ngày; part làm còn ít câu được thử sớm. Mỗi lượt luyện part gồm một phần tư là câu từng làm sai, còn lại là câu mới, nghiêng về các dạng đang sai nhiều. Thời gian tự cộng dù bắt đầu học từ trang nào; để máy yên quá 3 phút hoặc chuyển sang app khác thì ngừng tính.
- **Sổ lỗi sai** gom các câu từng làm sai, theo part rồi theo dạng: thì và dạng động từ, từ loại, giới từ, liên từ, câu hỏi Who, câu hỏi suy luận… Mỗi câu là một con quái: đúng 3 lần liên tiếp thì diệt được, sai lại thì đếm từ đầu, đúng nhờ gợi ý thì không tính. Mỗi ngày app chọn 10 câu để săn, tối đa 7 câu sắp diệt xong đứng trước, rồi tới câu sai nhiều lần và câu để lâu. Câu vừa làm hôm nay để tới mai mới hỏi. Bấm vào một dạng để làm lại riêng dạng đó, rồi luyện thêm câu mới cùng dạng.
- **Thi thử bấm giờ** (trang Luyện tập) có hai loại: bài ngắn 30 câu trong 20 phút, và cả đề 200 câu với 45 phút nghe, 75 phút đọc. Băng nghe dài hơn 45 phút một chút thì vẫn chạy hết câu 100 rồi mới sang phần đọc. Phần nghe chỉ phát một lần và không quay lại được. Phần đọc có phiếu trả lời để nhảy tới câu bất kỳ. Hết giờ thì tự nộp. Thoát ra thì đồng hồ dừng, lần sau làm tiếp. Số câu mỗi part theo [đề hiện nay](https://www.iibc-global.org/english/toeic/test/lr/about/format.html), nhưng câu hỏi lấy từ sách đã nạp.
- **Bài thi ngắn** có đủ bảy part: 3 câu Part 1, 5 câu Part 2, một hội thoại, một bài nói, một đoạn Part 6, một hoặc hai đoạn Part 7, còn lại là Part 5. Không cắt dở đoạn nào. Đề ưu tiên câu có file nghe thật, câu chưa làm trong 7 ngày qua và câu thuộc bài đã học (có từ đã học, đúng chủ đề ngữ pháp đã làm bài, hoặc nằm trong phần sách đã học quá nửa). Kết quả cho biết đúng bao nhiêu câu thuộc bài đã học, đúng bao nhiêu câu ngoài bài, và mỗi câu đọc mất bao nhiêu giây so với nhịp nên có.
- **Thưởng theo mốc điểm**: nộp cả đề đạt 450, 550, 650, 750, 850, 990 điểm ước tính thì được rương, mốc càng cao rương càng lớn (5 tới 100 vé). Mốc 990 có 2.000 vàng, 200 kim cương, 100 vé, huy hiệu Điểm tuyệt đối và bộ Đỉnh 990 gồm 8 món có hiệu ứng riêng; bộ này không bán và không quay được. Mỗi mốc thưởng một lần, đạt lại mốc cũ thì được rương nhỏ 5 vé. Đề phải có ít nhất 140 câu chưa làm trong 30 ngày qua thì điểm mới tính vào mốc. Theo bảng quy đổi đang dùng, 990 điểm cần đúng cả 200 câu.
- **Thống kê** mở đầu bằng điểm ước tính so với mục tiêu, điểm sáu tuần gần đây, tỉ lệ đúng từng part và các lần thi thử.
- **Bẫy** chỉ hiện khi thấy được trong chính câu Part 2 đó, như đáp án lặp lại từ của câu hỏi. Không có mẹo chung chung theo dạng câu.
- **Tra từ ngay tại câu hỏi:** chạm vào một từ tiếng Anh trong câu, đoạn văn hoặc lời thoại để xem nghĩa. Với đáp án chưa chọn thì nhấn giữ. Nghĩa lấy từ các gói đang có, rồi tới từ điển nhỏ đi kèm (`js/common-words.js`), nên không cần mạng. Trong hộp nghĩa, chạm thêm từ bên cạnh để ghép thành cụm như "out of order" rồi tra hoặc lưu cả cụm. Từ chưa có nghĩa thì app nói rõ, cho tự ghi nghĩa và có nút mở từ điển Cambridge. Đang thi hoặc đang đánh boss thì phải trả lời xong mới tra được.
- **Sổ từ vựng** (Luyện tập → Sổ từ vựng): các từ đã lưu kèm câu gốc và ngày lưu. Từ trong sổ đứng đầu lượt flashcard chung và ôn theo cùng lịch.

Điểm chỉ là **ước tính**. ETS không công bố bảng quy đổi và mỗi đề một khác, nên app dùng các mốc của [bảng này](https://lumetest.com/blog/toeic/toeic-score-chart-conversion) và luôn ghi kèm một khoảng. Điểm theo tuần tính từ các câu làm lần đầu hoặc đã hơn 30 ngày chưa gặp, mỗi part góp theo số câu của nó trong đề thật, và cần ít nhất 20 câu nghe, 20 câu đọc.

App nhận dạng câu bằng quy tắc trong `js/forms.js`, nên có câu bị xếp sai dạng. Mục tiêu điểm, số phút của kế hoạch và số câu làm lại nằm trong `js/config.js`.

## Cấp độ, huy hiệu và trò chơi với câu hỏi

- **Điểm kinh nghiệm**: câu đúng được 10 điểm, bài luyện từ đúng được 5, mỗi phút học được 5. Điểm tính lại từ kết quả đã lưu nên những gì học trước khi có mục này cũng được tính. Các cấp 5, 10, 15, 20 là mốc 400, 500, 600, 700, tới mốc được một rương 10–30 kim cương. Cấp nói lên công sức học, không phải điểm thi.
- **Huy hiệu** (21 cái, trang Thưởng, mục Thành tích) tự trao khi đủ điều kiện và không bị lấy lại: sạch lỗi từng part, số từ đã thuộc, chuỗi ngày, đúng 10 câu nghe liên tiếp ở tốc độ từ 1,25×, các mốc về boss, đấu nhanh, thi thử và số câu đã diệt.
- **Đánh boss** (trang Luyện tập): bảy màn ứng với bảy part, hạ boss màn trước mới mở màn sau. Boss có 120 máu, câu đúng gây 10 sát thương và tăng dần tới 20 khi đúng liên tiếp. Bạn có 3 tim, sai một câu mất một tim. Boss còn nửa máu thì dùng chiêu riêng của part đó, ví dụ hình chỉ hiện 8 giây, câu hỏi chỉ phát một lần, mỗi câu chỉ có 20 giây. Mỗi trận tối đa 12 câu, không có gợi ý. Hạ mỗi boss lần đầu được một rương 20–50 vàng và 1–5 kim cương. Part nào máy chưa đủ câu thì được bỏ qua.
  - *Trên sân*: boss và nhân vật của bạn đứng đối diện nhau. Đúng thì nhân vật lao tới chém, boss giật lùi và số sát thương bật lên. Sai thì boss tung đòn của nó (tia mắt, mưa lông vũ, lửa, sóng âm, cú đớp…). Còn nửa máu thì boss đổi sang màu đỏ, bốc lửa và báo chiêu bằng một dải cắt ngang màn hình, chạm để bỏ qua. Hết trận hiện **VICTORY** hoặc **GAME OVER**; thua thì có nút đánh lại và nút ôn các câu vừa sai. Kết quả được lưu ngay khi phân thắng bại, không cần đợi diễn xong.
  - *Vật phẩm*: khiên đỡ một câu sai, kính lúp bớt đáp án sai ở một câu, kẹo ngủ làm boss không dùng chiêu trong 3 câu.
  - *Chế độ khó* mở sau khi hạ boss: 150 máu, boss dùng chiêu ngay từ đầu, rương lần đầu 40–100 vàng và 5–12 kim cương.
  - *Boss tuần*: sáu con thay phiên, đề là các câu từng làm sai, câu để lâu nhất đứng trước. Cần ít nhất 6 câu trong sổ lỗi sai. Mỗi tuần một rương 30–60 vàng và 3–8 kim cương.
- **Đấu nhanh Part 5** (trang Luyện tập): 60 giây, trả lời càng nhiều câu càng tốt, app giữ kỷ lục. Câu sai vào sổ lỗi sai, nhưng kết quả không tính vào điểm ước tính vì trả lời vội.

Luật cấp và huy hiệu nằm trong `js/feats.js`, luật đánh boss trong `js/fight.js`, các con số trong `js/config.js`.

## TOEIC Town

Chế độ nhập vai, mở từ trang Học hoặc trang Luyện tập. Bạn đi quanh một thị trấn năm khu (văn phòng, nhà hàng, sân bay, khách sạn, khu trung tâm), gặp 13 nhân vật ngoài phố và 10 nhân vật trong nhà, làm việc họ nhờ.

- **Đi**: giữ nút mũi tên, chạm vào nơi muốn tới, hoặc dùng phím mũi tên và WASD trên máy tính. Bấm thanh vàng ở trên cùng thì nhân vật tự đi tới việc nên làm tiếp.
- **Nhiệm vụ** sinh từ các phần đã nạp, không viết sẵn câu nào. Phần từ vựng và phần bài tập cùng tên ("Bài 1", "Bài 1 - Part 5") gộp thành một bài. Mỗi nhiệm vụ khoảng 6 từ hoặc 3–6 câu; các câu chung một đoạn văn luôn đi cùng nhau. Nạp tài liệu mới là có thêm nhiệm vụ, nhiệm vụ đã xong không bị đổi.
- **Ai giao việc**: tên bài có từ chỉ chủ đề (hotel, airline, restaurant, ngân hàng…) thì thuộc về nhân vật hợp với chủ đề đó. Bài không có chủ đề thì chia lần lượt theo thứ tự trong sách. Tài liệu mới nên đặt `title` có chủ đề, tiếng Anh hoặc tiếng Việt.
- **Dạng câu**: nghĩa của từ, điền từ vào câu ví dụ, nghe rồi chọn từ (máy không có giọng đọc thì thay bằng đọc nghĩa chọn từ), và mọi câu Part 1–7 trong sách. Từ chưa học được cho xem trước. Đúng từ 2/3 số câu thì qua.
- **Nút Dịch** hiện câu dịch của câu ví dụ và lời thoại. Câu hỏi trong sách không có bản dịch, nên nút **Dịch từ** chỉ dịch các từ có trong kho từ vựng.
- **Thẻ mở khu**: xong 4 việc ở văn phòng hoặc nhà hàng thì được thẻ vào sân bay, xong 4 việc ở sân bay thì được thẻ khách sạn.
- **Dùng chung tiến độ**: từ mới gặp trong trò chơi được thêm vào lịch ôn, từ đến hạn mà trả lời đúng thì tính là đã ôn, sai thì đến hạn ngay. Câu trong sách ghi vào phiếu trả lời và sổ lỗi sai như khi làm quiz. Vàng, chuỗi ngày, cấp độ là một. Mỗi nhiệm vụ xong lần đầu được thêm 30 điểm kinh nghiệm.
- **Nhiệm vụ phụ**: từ và câu sai ở bất cứ đâu trong app quay lại bảng tin của khu sau 3 ngày, đến khi đúng ba lần liên tiếp.
- **Tự đọc**: mở hộp nói chuyện thì nhân vật tự đọc lời thoại tiếng Anh. Tắt hoặc bật bằng công tắc **Tự đọc** cạnh nút Nghe, hoặc ở mục **Phát âm** của trang Luyện tập.
- **Truyện "Lễ hội Bến Cảng"**: tám chương, kể bằng hội thoại. Tới lượt mình thì chọn câu đáp hợp, như Part 2; đáp hợp thì thân với nhân vật hơn. Chương 1 mở sẵn. Mỗi tuần thêm một chương, mở khi đủ 600 điểm kinh nghiệm trong tuần. Tuần nào lỡ thì chương đó vẫn còn: tuần sau đủ 1.200 điểm thì mở cả hai. Đọc xong một chương được rương 30–60 vàng và 2–5 kim cương. Đọc lại từ túi đồ thì không có thưởng.
- **Bạn bè**: mỗi ngày trò chuyện với mỗi nhân vật một lần. Trò chuyện, làm việc và trả đồ giúp thì được điểm thân. Đủ 4, 10, 20, 34, 50 điểm thì thêm một tim và được tặng vàng, tới tim thứ ba được tặng ảnh treo phòng.
- **Chuyện bất ngờ**: mỗi ngày một chuyện, như khách lạc đường, trời mưa có người trú tạm, nhặt được đồ phải tìm đúng chủ, hoặc ngày đồ trang trí giảm 30%. Xong thì được rương 20–50 vàng và 1–2 kim cương, trừ ngày giảm giá.
- **Phòng của bạn**: căn nhà mái tím. Mua đồ bằng vàng rồi chạm để đặt; đổi được giấy dán tường và sàn. Một số món chỉ có khi đọc truyện hoặc khi đủ thân.
- **Nơi vào được**: văn phòng, nhà hàng, nhà ga sân bay, ngân hàng, bệnh viện. Mỗi nơi có một người hỏi từ vựng (12 từ, chia hai lượt) và một người đóng vai (hai cuộc, mỗi cuộc ba câu đáp). Văn phòng và nhà hàng mở sẵn; nhà ga cần qua 1 màn của lộ trình (và có thẻ sân bay), ngân hàng 2 màn, bệnh viện 3 màn. Lần đầu xong mỗi việc được một rương: 30–60 vàng, 2–4 kim cương, 1 vé. Từ có trong sách của bạn thì dùng thẻ của sách và tính vào lịch ôn; từ khác chỉ để luyện, không thêm vào lịch ôn.
- **Công viên** ở khu trung tâm: bảng *Câu hỏi hôm nay* (mỗi ngày một câu từ kho của bạn), hộp thư giftcode, đài phun nước dẫn tới trang quay thưởng, và ghế đá để ngồi.
- **Cử động**: đi bộ 8 nhịp, đứng thì thở và chớp mắt, vẫy tay khi gặp người, nhảy mừng khi đáp đúng, lắc đầu khi đáp sai; thú cưng chạy theo sau. Máy bật *Giảm chuyển động* thì chỉ còn dáng đi.
- **Ngày đêm theo giờ thật**: tối từ 18:30 tới 5:30. Tắt trong túi đồ thì thị trấn sáng tối theo giao diện của app.

Chủ đề và lời thoại của nhân vật nằm trong `js/town-cast.js`, truyện và chuyện bất ngờ trong `js/town-story.js`, đồ trong phòng trong `js/town-room.js`, bản đồ trong `js/town-map.js`, các con số trong `js/config.js`. Truyện do app viết sẵn, không lấy từ sách.

## Giao diện

App có hai kiểu, đổi theo trang:

- **Phần học** (Học, Luyện tập, Thống kê, Dữ liệu, flashcard, quiz): nền kem, bo tròn, nút dày. Nút **Giao diện** ở trang Học có 5 bảng màu: Pastel (mặc định), Coban, Giấy ấm, Lá trà và Đêm dịu. Ba bảng nữa (Biển sớm, Gạch nung, Mận chín) mở trong Cửa hàng. Các bảng tự chuyển sáng hoặc tối theo máy, trừ Đêm dịu luôn tối.
- **Phần trò chơi** (TOEIC Town, phòng riêng, đánh boss, đấu nhanh, 60 giây, ô chữ, trang Thưởng): luôn là kiểu pixel nền tối, không đổi theo bảng màu. Trang nào thuộc phần này thì có `skin: 'game'` trong `js/app.js`.

Vào hoặc ra khỏi phần trò chơi thì có màn chuyển cảnh khoảng một giây. Trả lời sai thì đáp án rung, đúng thì số điểm bật lên, hạ boss thì có mảnh vuông rơi. Máy bật **Giảm chuyển động** thì các hiệu ứng này tắt, chuyển trang chỉ hiện dần; trong trận đánh boss thì boss vẫn đổi nét mặt và đổi màu nhưng đứng yên.

Màu nằm ở đầu `css/style.css`; thêm bảng mới thì thêm một dòng trong `js/view-look.js`. Biểu tượng điểm ảnh vẽ bằng chữ trong `js/pixels.js`; boss, cây và khu rừng được đổi sang điểm ảnh ngay trên máy từ hình vẽ gốc. Phông `fonts/toeic-pixel.ttf` do `node fonts/make-pixel.mjs` tạo ra, chỉ có chữ tiếng Anh, số và dấu câu, nên chữ tiếng Việt dùng phông của máy.

## Bộ sách và bài tập

Trang Học gom các phần theo tên sách. Bấm vào một bộ thì có hai mục:

- **Từ vựng**: các topic theo thứ tự trong sách, và flashcard chung cho cả bộ.
- **Bài tập**: các bài trong sách, để riêng với từ vựng. Mỗi bài có phiếu trả lời tô câu đúng, câu sai và câu chưa làm; làm dở thì lần sau **Làm tiếp**. Bài đọc hiện đoạn văn ngay trên câu hỏi.

**Đổi tên** ở góc trên trang bộ sách. Đặt trùng tên một bộ đang có thì hai bộ gộp làm một. Đổi tên, gộp hay xóa bộ đều không mất tiến độ học. Phần cũ chưa có tên sách thì app lấy tên từ tên file PDF đã tạo ra nó.

## Luyện tập và phát âm

Trang **Luyện tập** dựng bài từ các từ vựng đang có, không cần nạp thêm dữ liệu:

| Dạng | Cách làm |
| --- | --- |
| Nghe, chọn nghĩa | nghe một từ, chọn nghĩa |
| Nghe câu, điền từ | nghe câu ví dụ, chọn từ còn thiếu giữa các từ viết gần giống |
| Nghe, ghép chữ | nghe một từ, ghép lại từ các chữ cái |
| Điền vào câu | chọn từ hợp với chỗ trống |
| Nối cặp | nối 5 từ với 5 nghĩa |
| Ghép chữ | nhìn nghĩa, ghép thành từ |
| Xếp câu | sắp các từ thành câu ví dụ |
| Nghe, gõ lại | nghe một từ, gõ lại bằng bàn phím |
| Đúng hay sai | xem từ và nghĩa, bấm đúng hoặc sai trong 7 giây, 20 câu một lượt |
| Từ khác loại | ba từ cùng từ loại, tìm từ còn lại |
| Lật thẻ | lật hai thẻ một lần để tìm từ và nghĩa của nó |

- Câu đúng được 10 điểm, cứ ba bài đúng liền thì hệ số tăng một, tối đa ×4. App giữ kỷ lục riêng cho từng dạng.
- Từ đã học được hỏi trước, ưu tiên từ có mức nhớ thấp. Từ làm sai mà đã có thẻ thì đến hạn ngay trong flashcard; làm đúng không đổi lịch ôn.
- Giọng đọc là giọng có sẵn của máy hoặc trình duyệt (Web Speech API). iPhone có sẵn giọng Mỹ, Anh, Úc. Máy không có giọng tiếng Anh thì app ẩn các bài nghe.
- Tốc độ nghe có 5 mức từ 0,5× đến 1,5×, chọn ngay dưới flashcard, trong bài nghe, hoặc ở mục **Phát âm**. Đổi một chỗ thì áp dụng khắp app.

### Âm thanh hiệu ứng

- Tiếng đúng, sai (đúng liên tiếp thì cao dần), tích tắc ở năm giây cuối (mười giây với trò tính giờ), chém, đòn riêng của từng boss, khiên đỡ, nổi giận, tim đập khi còn một tim, VICTORY, GAME OVER, rung và mở rương, huy hiệu, kết quả. Thi thử và bài kiểm tra tháng chỉ có tiếng báo kết quả.
- App tự tạo các tiếng này bằng Web Audio trong `js/sfx.js`, không có tệp âm thanh nào phải tải, nên chạy được khi mất mạng.
- **Nhường phần nghe**: bài nghe sắp phát, đang phát hoặc máy đang đọc lời thoại thì hiệu ứng tắt hẳn; giọng đọc từ và câu đang nói thì hiệu ứng nhỏ còn 30%. Hiệu ứng không bao giờ làm bài nghe dừng hay nhỏ đi.
- Tắt bật bằng công tắc **Âm thanh hiệu ứng** ở **Luyện tập > Phát âm**, hoặc ngay trước khi vào trận boss. App nhớ lựa chọn trên máy.

### Nhạc nền khi đánh boss

- Chỉ có ở boss Part 5, 6, 7 và boss ngữ pháp. Boss Part 1 đến 4 và boss tuần không có nhạc, vì có thể ra câu nghe.
- Hai bản, mỗi bản 16 nhịp chơi lặp lại, cũng tạo ngay trên máy (`js/music.js`). Boss nổi giận thì nhạc nhanh hơn 20% và cao hơn. Phân thắng bại thì nhạc dừng.
- Có giọng đọc cất lên thì nhạc im hẳn, đọc xong mới trở lại.
- Công tắc riêng **Nhạc nền**: ở **Luyện tập > Phát âm**, trước khi vào trận, và nút nốt nhạc ngay trên sân đấu.

## Thêm nội dung

- **Đi kèm app**: đặt `unit-02.json` vào `data/`, thêm tên vào `data/index.json`, rồi trong app vào **Dữ liệu > Tải từ địa chỉ**.
- **Từ máy**: **Dữ liệu > Chọn file JSON hoặc ZIP**, chọn được nhiều file cùng lúc. Bài nghe và bài có hình cần gói ZIP, xem bên dưới.

Kiểm tra mọi file trong `data/` trước khi đẩy lên:

```
node --test
```

Quy tắc kiểm tra:

- Mọi trường trong định dạng đều bắt buộc, trừ `ipa` (phiên âm của từ, ví dụ `"/əˈɡriːmənt/"`), `book` (tên sách), `passages`, `passage_index` (bài đọc) và `audio`, `image` (file nghe, hình). `source_pages`, `example_en`, `example_vi` và `explanation_vi` được phép là chuỗi rỗng.
- `choices` có từ 2 đến 5 đáp án khác nhau, `answer_index` tính từ 0.
- Bài ngữ pháp là một phần có thêm `grammar`: `lesson` (số thứ tự), `title_vi`, `title_en`, `summary_vi`, `rules` (mỗi mục có `name`, `formula`, `note_vi`; các trường hợp trong một công thức cách nhau bằng ` | `), `examples` (`en`, `vi`) và `tips_vi`. Câu hỏi của bài có thêm `format`: `fill_blank`, `verb_form`, `choose_sentence` hoặc `classify`. App nhận ra chủ đề của bài qua `title_en`.
- Bài phát âm là một phần có thêm `phonics`: `lesson`, `title_vi`, `title_en`, `summary_vi`, `sounds` (mỗi âm có `ipa`, `name_vi`, `kind` là `vowel`, `diphthong` hoặc `consonant`, `voiced`, `mouth_vi`, `vn_hint_vi`, `examples` gồm `word`, `ipa`, `vi`), `minimal_pairs` (`a`, `a_ipa`, `b`, `b_ipa`, `note_vi`), `rules`, `examples`, `tips_vi`. Chỉ `lesson` và `title_vi` là bắt buộc. Câu hỏi của bài có thể thêm `tts_text` (chữ để máy đọc) và `tts_choices: true` (nhấn giữ đáp án để nghe).
- `passages` của một phần là danh sách đoạn văn. Câu hỏi dùng đoạn nào thì ghi `passage_index`, tính từ 0. Bài Part 6 ghi chỗ trống là `____ (6)` trong đoạn văn và `Blank (6)` trong câu hỏi.
- Bài tập để riêng là một phần có `vocabulary` rỗng.
- `id` không trùng trong một phần và giữa các phần.
- Một file có lỗi thì cả file đó không được nạp, dữ liệu đang có giữ nguyên.

Tiến độ gắn với `id`, nên khi sửa nội dung hãy giữ nguyên `id`. Từ chuyển sang phần khác mà giữ `id` thì tiến độ vẫn còn.

Một file có thể gộp nhiều phần: `{ "units": [ … ] }`. Thêm `"replaces": ["unit_id cũ", …]` để gỡ các phần cũ trong cùng một lần nạp, ví dụ khi chia lại một phần lớn thành từng topic. File gộp được nạp trọn vẹn hoặc không nạp gì.

Khi sửa nội dung trong `data/`, tăng `SEED_VERSION` trong `js/app.js` để máy đã cài nhận bản mới.

### Các gói app tự tải: `goi/`

`goi/index.json` liệt kê các gói bài học tự soạn. App xem danh sách này khi mở, tự tải phần chữ của gói mới hoặc gói có bản mới; phần nghe và hình (`-nghe.zip`) chỉ tải khi mở bài nghe của gói đó, hoặc tải trước ở trang **Dữ liệu**. Gói đã xóa khỏi máy thì không tự tải lại. Mã `rev` và `mediaRev` là dấu nội dung, đổi thì máy tải lại, nên không cần tăng phiên bản app khi chỉ thêm gói. Không đặt dữ liệu lấy từ sách vào đây, vì trang là công khai. Cách tải nằm trong `js/packs.js`.

### Bài nghe và hình: gói ZIP

JSON chỉ chứa chữ. Bài có file nghe hoặc hình thì đóng gói tất cả vào một file ZIP:

```
data.json              { "units": [ … ] }
nghe/t-1-1.mp3
hinh/t-1.jpg
```

Câu hỏi ghi đường dẫn trong gói: `"audio": "nghe/t-1-1.mp3"`, `"image": "hinh/t-1.jpg"`. Nhận MP3, M4A, WAV, JPG, PNG, WebP. Các câu chung một đoạn nghe thì ghi cùng một file, app phát liền mạch qua các câu đó.

`type` quyết định cách hiện:

| `type` | Trước khi trả lời |
| --- | --- |
| `part1`, `part2` | chỉ có tiếng (và hình), không hiện câu hỏi và đáp án |
| `part3`, `part4` | hiện câu hỏi và đáp án; lời thoại (đoạn trong `passages`) xem được sau khi trả lời |
| `part5`, `part6`, `part7` | hiện hết |

Bài nghe không có `audio` thì máy đọc lời thoại thay, và dưới nút phát có ghi rõ là sách không có file. Câu có ghi `audio` mà máy chưa nạp file (nạp bằng JSON, hoặc vừa khôi phục bản sao lưu) thì:

- trang Học và trang Dữ liệu báo bộ sách nào thiếu bao nhiêu file, kèm nút nạp gói ZIP;
- lượt trộn, câu làm lại mỗi ngày và nhiệm vụ ở TOEIC Town để dành câu đó tới khi nạp file; boss và đề thi chỉ dùng tới khi không đủ câu có file nghe thật;
- mở đúng bài đó để làm thì máy vẫn đọc thay.

Dòng bắt đầu bằng `M:` đọc giọng trầm, `W:` giọng cao.

File nghe và hình lưu trong máy nên nghe được khi không có mạng. Chúng không có trong bản sao lưu và trong các file JSON app xuất ra; chuyển máy thì nạp lại gói ZIP. Xóa một bộ sách thì file của bộ đó cũng bị xóa.

Bộ sách có từ hai part trở lên thì mục **Bài tập** chia theo từng part của đề, Part 1 đến Part 7.

## Tạo từ PDF bằng Gemini

1. Tạo khóa API tại https://aistudio.google.com/apikey.
2. Trong app, vào **Dữ liệu > Tạo từ PDF**, dán khóa, chọn file PDF (tối đa 50 MB, 1.000 trang), đặt tên sách và chọn khoảng trang. Sách chia thành nhiều file thì đặt cùng một tên.
3. Gemini chia từ vựng theo topic, mỗi topic thành một phần, và để mỗi bài tập thành một phần riêng. Không cần lọc PDF trước. App gửi từng nhóm trang (mặc định 10). Nên thử với 10 trang trước, xem kết quả rồi mới làm cả sách.

Cách hoạt động:

- PDF được tải lên Google một lần, sau đó app hỏi từng nhóm trang. App xóa file trên Google khi xong; nếu xóa không được, Google tự xóa sau 48 giờ.
- Gặp lỗi 429, lỗi máy chủ hoặc mất mạng thì app chờ rồi thử lại, tối đa 6 lần. Mọi model đều hết hạn mức ngày thì app dừng.
- Model chính quá tải (lỗi 503) hoặc hết hạn mức ngày thì app chuyển sang model dự phòng. Mục Tiến trình ghi rõ nhóm trang nào soạn bằng model nào.
- Sách có in tên topic hay bài học thì chia đúng theo sách; không có thì Gemini gom từ theo chủ đề. Topic hay bài tập nằm vắt qua hai nhóm trang được nối lại thành một phần.
- Nhóm trang nào xong được lưu ngay. Bấm tạo lần nữa với cùng file thì app chỉ làm các trang còn thiếu.
- Kết quả quá dài thì app tự chia đôi nhóm trang. Mục sai định dạng bị bỏ, các mục còn lại vẫn dùng được.
- Sách dạng danh sách từ thì Gemini lấy mọi từ có trong trang. Sách khác thì chọn tối đa 30 từ hữu ích cho mỗi nhóm trang.
- Bài tập được chép từ sách, Gemini không soạn thêm câu mới. Bài nghe chỉ lấy khi sách có in lời thoại, câu cần xem ảnh thì bỏ.
- Đáp án lấy theo sách khi đáp án in ngay trong nhóm trang đó. Nếu đáp án nằm ở cuối sách thì Gemini tự giải.

Cần biết:

- **Khóa API** nằm trong localStorage của trình duyệt, không có trong mã nguồn hay bản sao lưu. Các trang khác trên cùng địa chỉ `<tên-tài-khoản>.github.io` đọc được localStorage này, nên chỉ dùng khi bạn tin mọi trang ở đó.
- **Gói miễn phí**: Google có thể dùng nội dung bạn gửi để cải thiện sản phẩm.
- **Đáp án do AI soạn** có thể sai.
- Trên iPhone, giữ app mở và màn hình sáng khi đang tạo.

Đổi model, độ nét đọc trang và thời gian chờ trong `js/config.js`.

## Tạo file bằng ChatGPT hoặc Codex

[docs/loi-nhac-chatgpt.txt](docs/loi-nhac-chatgpt.txt) là lời nhắc soạn sẵn, kèm khuôn file và đoạn tự kiểm tra.

1. Mở một cuộc trò chuyện mới, đính kèm file PDF và file lời nhắc.
2. Nhắn: "Làm theo file lời nhắc, trang 21 đến 30." Mỗi lần chừng 10 đến 30 trang, vì làm quá nhiều một lúc dễ sót từ.
3. Tải file `.json` về, rồi vào **Dữ liệu → Chọn file JSON hoặc ZIP**. File sai khuôn thì app báo rõ lỗi và không thay đổi gì.

## Chuyển dữ liệu sang máy khác

Dữ liệu chỉ nằm trong trình duyệt đang mở, theo từng địa chỉ. Bản chạy ở `localhost`, bản trên GitHub Pages và app trên iPhone không thấy dữ liệu của nhau.

1. Ở máy có dữ liệu: **Dữ liệu > Lưu tất cả phần ra file**.
2. Chuyển file sang máy kia, ví dụ qua iCloud Drive.
3. Ở máy kia: **Dữ liệu > Chọn file JSON hoặc ZIP**. Tiến độ đang có được giữ nguyên.

**Nhập bản sao lưu** thì khác: nó thay toàn bộ dữ liệu và tiến độ.

## Mức nhớ

| Kéo thẻ | Ôn lại |
| --- | --- |
| Sang trái (Quên) | Ngay trong lượt học, rồi sau 10 phút |
| Sang phải (Nhớ) | Vào ngày khả năng nhớ xuống còn 90%, xa nhất 180 ngày |

Trang Thống kê xếp từ theo độ bền: mức 1 vừa quên, mức 2 dưới 7 ngày, mức 3 từ 7 ngày, mức 4 từ 21 ngày, mức 5 từ 60 ngày. Từ mức 4 được tính là đã thuộc. Các con số nằm trong `js/config.js`.

## Cấu trúc

```
index.html              khung trang
manifest.webmanifest    thông tin cài đặt PWA
sw.js                   chạy offline
css/style.css
js/config.js            các giá trị cấu hình
js/app.js               khởi động và điều hướng
js/view-home.js         trang Học, Thống kê
js/view-book.js         trang bộ sách, topic và bài tập
js/pieces.js            các mảnh giao diện dùng chung
js/view-session.js      flashcard và quiz
js/view-practice.js     trang Luyện tập và các dạng bài
js/view-data.js         trang Dữ liệu
js/view-look.js         trang Giao diện
js/view-review.js       trang Ôn tập, danh sách từ sắp quên
js/view-rewards.js      trang Thưởng
js/roadmap.js           dữ liệu lộ trình: 4 chặng, 32 màn
js/road.js              luật lộ trình: chia nội dung, qua màn, qua chặng, xếp chặng
js/road-path.js         chỗ đặt các ô và chấm nối của đường đi
js/view-road.js         trang Lộ trình và thẻ Màn hôm nay
js/view-forest.js       khu rừng
js/view-exam.js         bài kiểm tra cuối tháng
js/view-mock.js         thi thử bấm giờ
js/view-paper.js        khung làm đề, dùng chung cho hai loại bài trên
js/view-errors.js       sổ lỗi sai, trang xem từng câu sai
js/view-grammar.js      danh sách bài ngữ pháp, trang một bài, nút mở bài liên quan
js/view-phonics.js      danh sách bài phát âm, trang một bài
js/sound-parts.js       thẻ từng âm, cặp từ dễ lẫn, nút nghe của câu phát âm
js/view-say.js          bảng Nói thử và nút micro
js/say-check.js         luật chấm Nói thử: so chữ, tìm chỗ lệch, âm cần luyện
js/voice-in.js          nhận dạng giọng nói và ghi âm
js/phonics.js           luật phần Phát âm: thứ tự và mở khóa bài, phiên âm
js/view-tower.js        Tháp Ngữ pháp: các tầng và boss
js/view-goal.js         kế hoạch 1 giờ, điểm ước tính, kết quả từng part
js/view-shop.js         Cửa hàng
js/view-games.js        thử thách 60 giây, đấu nhanh Part 5, ô chữ
js/town-fest.js         ngày treo trang trí ở TOEIC Town, lời chào, từ và công tắc
js/town-fest-draw.js    hình của 13 bộ trang trí và mũ theo dịp
js/view-town.js         TOEIC Town: đi lại, gặp nhân vật, túi đồ
js/view-errand.js       một nhiệm vụ ở TOEIC Town: câu hỏi và kết quả
js/view-talk.js         truyện, trò chuyện và chuyện bất ngờ: lời thoại, chọn câu đáp
js/view-room.js         phòng riêng: mua, đặt và cất đồ
js/view-festival.js     trang Lịch sự kiện
js/view-calendar.js     lịch tháng trong trang Lịch sự kiện
js/view-show.js         trang Trưng bày hiệu ứng
js/town.js              sinh nhiệm vụ từ dữ liệu, chia cho nhân vật, thẻ mở khu, nhiệm vụ phụ
js/town-cast.js         các khu, nhân vật, chủ đề và lời thoại
js/town-map.js          bản đồ và cách tìm đường
js/town-draw.js         vẽ thị trấn
js/town-story.js        truyện tám chương, câu trò chuyện, chuyện bất ngờ
js/town-life.js         luật mở chương, tình bạn, chuyện bất ngờ
js/town-places.js       năm nơi vào được: từ vựng, đóng vai, cửa mở theo lộ trình, rương
js/town-place-draw.js   vẽ bên trong năm nơi đó
js/view-place.js        hộp thoại trong nhà và ở công viên
js/poses.js             dáng đi, thở, vẫy tay, nhảy, ngồi
js/town-room.js         đồ trang trí, giá, luật đặt đồ
js/town-room-draw.js    vẽ phòng
js/view-boss.js         bản đồ bảy màn và trận đánh boss
js/view-medals.js       cấp độ và huy hiệu
js/feats.js             luật tính điểm kinh nghiệm, cấp, huy hiệu
js/grammar.js           chủ đề của từng bài ngữ pháp, dò câu Part 5 và 6 sang bài liên quan
js/tower.js             luật Tháp Ngữ pháp: khi nào mở cửa, ra đề
js/fight.js             luật đánh boss: máu, đòn liên tiếp, vật phẩm, chế độ khó, boss tuần
js/bosses.js            tên, đòn đánh, hình vẽ và nét mặt của boss
js/boss-arena.js        sân đấu, dải giới thiệu, màn VICTORY và GAME OVER
js/boss-fx.js           hiệu ứng bay trên màn hình: đòn chém, chiêu của boss, vụ nổ
js/swipe.js             thao tác kéo thẻ
js/books.js             gom các phần theo tên sách
js/scope.js             số liệu của một phần, một bộ hoặc tất cả
js/ui.js                công cụ dựng giao diện
js/pixels.js            biểu tượng điểm ảnh, đổi hình vẽ sang điểm ảnh
js/scene.js             màn chuyển cảnh, mảnh rơi khi hạ boss
fonts/                  phông điểm ảnh và chương trình tạo ra nó
js/study.js             chấm thẻ, chọn thẻ và câu hỏi
js/memory.js            đường cong quên (FSRS-6)
js/game.js              luật chuỗi ngày, khu rừng, ví
js/quests.js            nhiệm vụ ngày, Chủ nhật và chuỗi nhiệm vụ tuần
js/wares.js             các món trong Cửa hàng và giá
js/crossword.js         xếp ô chữ
js/exam.js              ra đề kiểm tra và đề thi thử từ câu trong sách
js/learned.js           nhận ra câu thuộc nội dung đã học
js/peaks.js             thưởng theo mốc điểm của bài thi cả đề
js/forms.js             nhận ra dạng của câu
js/tips.js              dạng câu và bẫy riêng của câu
js/lookup.js            tra từ: dạng gốc, cụm từ, câu chứa từ
js/common-words.js      từ điển nhỏ đi kèm
js/notes.js             sổ từ vựng
js/view-lookup.js       hộp tra từ
js/view-notes.js        trang sổ từ vựng
js/notebook.js          gom câu sai, chọn câu làm lại
js/score.js             ước tính điểm, tìm part yếu
js/plan.js              kế hoạch trong ngày
js/clock.js             đếm thời gian học
js/chest.js             hình rương, dòng rương ở màn kết quả
js/chest-scene.js       màn mở rương, dùng chung cho quay thưởng
js/gear.js              các món của nhân vật: quay được, bán ở tiệm, tặng kèm huy hiệu
js/deals.js             ưu đãi mỗi ngày
js/festivals.js         các dịp lễ trong năm, mốc và quà
js/lunar.js             đổi qua lại giữa ngày âm lịch Việt Nam và dương lịch
js/gacha.js             luật quay thưởng: tỉ lệ, bảo đảm món hiếm, đủ bộ
js/avatar-draw.js       vẽ nhân vật, đồ mặc, khung và bạn đồng hành; thị trấn và phòng riêng dùng chung hình này
js/everyday-draw.js     vẽ mười bộ thường thêm ở v41
js/epic-draw.js         vẽ mười bộ Sử thi
js/style-draw.js        vẽ kiểu tóc, màu nhuộm, nét mặt, thú cưng và khung ảnh của bảy bộ phong cách
js/festive-draw.js      vẽ quần áo và phụ kiện ngày lễ
js/effects.js           hạt sáng, dấu chân, linh vật bay theo, không khí ngày lễ
js/motion.js            nhịp vẽ chung của các hình cử động
js/view-me.js           trang Nhân vật: tủ đồ, quay thưởng, bộ sưu tập
js/view-wardrobe.js     tiệm phụ kiện
js/view-thing.js        hộp thoại và ô hàng của một món đồ
js/coach.js             chọn việc nên nhắc
js/view-coach.js        nhân vật và bong bóng nhắc học
js/decor.js             khung và kiểu thẻ, hình đeo, pháo giấy
js/forest.js            hình vẽ khoảnh rừng
js/trees.js             hình vẽ các giống cây ở từng mức
js/progress.js          ghi mỗi lượt học vào thẻ, nhật ký và ví
js/practice.js          dựng bài tập từ danh sách từ
js/music.js             nhạc nền khi đánh boss
js/sfx.js               âm thanh hiệu ứng, luật nhường phần nghe
js/speech.js            phát âm
js/listening.js         phát file nghe, hiện hình của câu hỏi
js/zip.js               đọc gói ZIP
js/store.js             trạng thái, nạp dữ liệu, sao lưu
js/db.js                IndexedDB
js/validate.js          kiểm tra dữ liệu
js/pdf-screen.js        màn hình Tạo từ PDF
js/pdf-job.js           lượt tạo: từng nhóm trang, lưu, làm tiếp
js/pdf.js               đếm trang, chia nhóm, lời dặn cho Gemini, dựng file phần
js/gemini.js            gọi Gemini API, chờ và thử lại
data/                   index.json và các file phần
docs/                   lời nhắc cho ChatGPT hoặc Codex
icons/                  icon của app, books.svg là bản gốc để xuất ra PNG
tests/                  chạy bằng: node --test
```

Sau khi đẩy bản mới, app hiện bản cũ ở lần mở đầu và bản mới ở lần mở kế tiếp.
