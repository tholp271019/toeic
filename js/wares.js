// Các món bán trong Cửa hàng: tên, giá và số liệu. Đổi giá ở đây.
// `kind` quyết định cách mua, xem buy trong js/game.js. Loại 'item' mua một lần, dùng mãi.

export const SWAP = { kind: 'swap', title: 'Vé đổi nhiệm vụ', price: 50, coin: 'gold', max: 3 };
export const LEAVE = { kind: 'leave', title: 'Vé nghỉ phép', price: 500, coin: 'gold', days: 3, ahead: 14 }; // đặt trước tối đa chừng này ngày
export const REPAIR = { kind: 'repair', title: 'Nối lại chuỗi', price: 15, coin: 'gem', within: 2, min: 3 }; // chuỗi ngắn hơn `min` ngày thì học lại còn nhanh hơn
export const DOUBLE = { kind: 'double', title: 'Nhân đôi vàng', price: 5, coin: 'gem', ahead: 7 };
export const HINT = { kind: 'hint', title: 'Gợi ý trong quiz', price: 20, coin: 'gold' };

/** Vật phẩm đánh boss. Giữ tối đa `max` món mỗi loại, mỗi trận dùng tối đa một món mỗi loại. */
export const KIT = [
  { kind: 'kit', id: 'shield', title: 'Khiên', detail: 'Đỡ một câu sai, không mất tim', price: 80, coin: 'gold', max: 5 },
  { kind: 'kit', id: 'lens', title: 'Kính lúp', detail: 'Bớt đáp án sai ở một câu', price: 50, coin: 'gold', max: 5 },
  { kind: 'kit', id: 'candy', title: 'Kẹo ngủ', detail: 'Boss không dùng chiêu trong 3 câu', price: 50, coin: 'gold', max: 5 },
];
export const kitOf = (id) => KIT.find((item) => item.id === id);

export const SPRINT = { kind: 'item', id: 'sprint', title: 'Thử thách 60 giây', price: 300, coin: 'gold', seconds: 60, words: 10 }; // cần ít nhất chừng này từ đã học
export const CROSS = { kind: 'item', id: 'cross', title: 'Ô chữ', price: 500, coin: 'gold', size: 10, words: 8 }; // lưới tối đa size × size ô

export const PARTY = { kind: 'item', id: 'party', title: 'Pháo giấy ăn mừng', price: 300, coin: 'gold' };

/** Món huyền thoại: không bán, chỉ có trong lượt quay. Xem GEAR trong js/gear.js. */
const legend = (id, title, detail) => ({ id, title, detail, tier: 'legend' });
/** Món của bộ 990 điểm: không bán, không quay được. Xem PERFECT trong js/gear.js. */
const perfect = (id, title, detail) => ({ id, title, detail, tier: 'perfect' });

// Mẫu đầu tiên của mỗi loại là mẫu gốc, không mất gì. Hình của từng mẫu nằm trong css/style.css.
// Giống cây cho khu rừng, hình vẽ nằm trong js/trees.js. Bốn giống đầu có sẵn.
const seed = (id, title, detail, price, coin = 'gold') => ({ kind: 'item', id, title, detail, price, coin });
export const SEEDS = [
  { id: 'oak', title: 'Sồi' }, { id: 'pine', title: 'Thông' }, { id: 'cherry', title: 'Anh đào' }, { id: 'maple', title: 'Phong' },
  seed('birch', 'Bạch dương', 'Thân trắng, lá vàng rực', 300), seed('cactus', 'Xương rồng', 'Càng lớn càng thêm nhánh', 300),
  seed('bamboo', 'Tre', 'Từ mụt măng thành cả bụi', 400), seed('palm', 'Dừa', 'Tàu lá xòe, sai quả', 500),
  seed('willow', 'Liễu rủ', 'Cành mềm buông xuống', 500), seed('phuong', 'Phượng vĩ', 'Đỏ rực như mùa hè', 700),
  seed('mai', 'Mai vàng', 'Nở vàng như ngày Tết', 700), seed('mushroom', 'Nấm khổng lồ', 'Mũ đỏ chấm trắng', 15, 'gem'),
  seed('noel', 'Thông Noel', 'Có đèn, sao và hộp quà', 20, 'gem'), seed('crystal', 'Pha lê', 'Đổi sang tím khi trưởng thành', 30, 'gem'),
  legend('dragon-tree', 'Kim tiền', 'Lá vàng, sai trĩu đồng tiền cổ'), legend('phoenix-tree', 'Tái sinh', 'Tán lửa cháy mãi không tàn'), legend('galaxy-tree', 'Sao băng', 'Mang cả bầu trời đêm'),
  legend('ocean-tree', 'Rong biển', 'Có cá bơi và bong bóng'), legend('fairy-tree', 'Thần tiên', 'Treo đèn, đom đóm bay quanh'),
  perfect('perfect-tree', 'Vinh danh', 'Lá trắng vàng, treo đầy huy chương'),
];
/** Thứ tự trồng khi người học chưa chọn giống lần nào. */
export const FIRST_SEEDS = ['oak', 'pine', 'cherry', 'oak', 'maple', 'pine', 'maple', 'oak', 'cherry', 'pine', 'cherry'];

const frame = (id, title, detail, price, coin = 'gold') => ({ kind: 'item', id, title, detail, price, coin });
export const FRAMES = [
  { id: 'plain', title: 'Không khung', detail: 'Mặt thẻ gốc' },
  frame('line', 'Viền kép', 'Hai nét mảnh, gọn gàng', 200), frame('stitch', 'Chỉ khâu', 'Như miếng vải may tay', 200),
  frame('mail', 'Thư máy bay', 'Sọc đỏ xanh của phong bì', 400), frame('film', 'Cuộn phim', 'Hai dải lỗ hai bên', 400),
  frame('wood', 'Khung gỗ', 'Như bức tranh treo tường', 400), frame('vine', 'Dây leo', 'Lá xanh quấn bốn góc', 600),
  frame('bloom', 'Hoa anh đào', 'Hai cành hoa ở góc', 600), frame('stub', 'Vé máy bay', 'Dải xanh và mã vạch', 500),
  frame('tet', 'Thiệp Tết', 'Viền đỏ, hoa mai ở góc', 500), frame('night', 'Trời sao', 'Viền đêm, trăng và sao', 15, 'gem'),
  frame('gold', 'Mạ vàng', 'Góc trang trí cổ điển', 20, 'gem'),
  legend('dragon-card', 'Khung vảy rồng', 'Vảy vàng óng, mây cuộn ở góc'), legend('phoenix-card', 'Khung than hồng', 'Lông vũ lửa ở bốn góc'), legend('galaxy-card', 'Khung chòm sao', 'Sao nối thành hình trên nền tím'),
  legend('ocean-card', 'Khung san hô', 'San hô và bong bóng nước'), legend('fairy-card', 'Khung đom đóm', 'Dây lá, hoa nhỏ và đom đóm'),
  perfect('perfect-card', 'Khung nguyệt quế', 'Cành lá vàng, huy chương 990 ở góc'),
];
const font = (id, title, detail) => ({ kind: 'item', id, title, detail, price: 300, coin: 'gold' });
export const FONTS = [
  { id: 'plain', title: 'Theo giao diện', detail: 'Chữ gốc của màu đang dùng' }, { id: 'serif', title: 'Có chân', detail: 'Như chữ in trong sách' },
  font('round', 'Nét tròn', 'Mềm, dễ đọc'), font('type', 'Máy chữ', 'Như gõ trên giấy'), font('hand', 'Viết tay', 'Như ghi vào sổ'),
];
const pattern = (id, title, detail) => ({ kind: 'item', id, title, detail, price: 400, coin: 'gold' });
export const PATTERNS = [
  { id: 'plain', title: 'Trơn', detail: 'Mặt thẻ gốc' },
  pattern('grid', 'Ô ly', 'Giấy vở học sinh'), pattern('dots', 'Chấm bi', 'Nhẹ và vui'), pattern('wave', 'Sóng nước', 'Từng lớp xếp chồng'),
  pattern('stripe', 'Kẻ chéo', 'Nghiêng đều như vải sọc'), pattern('plaid', 'Ca rô', 'Như khăn trải bàn'),
  legend('dragon-paper', 'Nền đồng tiền cổ', 'Tiền vàng lỗ vuông'), legend('phoenix-paper', 'Nền tia lửa', 'Đốm lửa bay lên'), legend('galaxy-paper', 'Nền ngân hà', 'Hành tinh và các vì sao'),
  legend('ocean-paper', 'Nền bong bóng', 'Bóng nước và đàn cá'), legend('fairy-paper', 'Nền tán lá', 'Lá nhỏ đan nhau'),
  perfect('perfect-paper', 'Nền pháo giấy', 'Sao vàng và giấy màu ngày vinh danh'),
];
const badge = (id, title) => ({ kind: 'item', id, title, price: 10, coin: 'gem' });
export const BADGES = [badge('star', 'Ngôi sao'), badge('clover', 'Cỏ bốn lá'), badge('owl', 'Cú đêm'), badge('rocket', 'Tên lửa'), badge('cup', 'Cúp vàng'), badge('crown', 'Vương miện'),
  badge('plane', 'Máy bay'), badge('mug', 'Cốc cà phê'), badge('bulb', 'Bóng đèn'), badge('fire', 'Ngọn lửa')];
