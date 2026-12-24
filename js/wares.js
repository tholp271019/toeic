// Các món bán trong Cửa hàng: tên, giá và số liệu. Đổi giá ở đây.
// `kind` quyết định cách mua, xem buy trong js/game.js. Loại 'item' mua một lần, dùng mãi.

export const SWAP = { kind: 'swap', title: 'Vé đổi nhiệm vụ', price: 50, coin: 'gold', max: 3 };
export const LEAVE = { kind: 'leave', title: 'Vé nghỉ phép', price: 500, coin: 'gold', days: 3, ahead: 14 }; // đặt trước tối đa chừng này ngày
export const REPAIR = { kind: 'repair', title: 'Nối lại chuỗi', price: 15, coin: 'gem', within: 2, min: 3 }; // chuỗi ngắn hơn `min` ngày thì học lại còn nhanh hơn
export const DOUBLE = { kind: 'double', title: 'Nhân đôi vàng', price: 5, coin: 'gem', ahead: 7 };
export const HINT = { kind: 'hint', title: 'Gợi ý trong quiz', price: 20, coin: 'gold' };

export const SPRINT = { kind: 'item', id: 'sprint', title: 'Thử thách 60 giây', price: 300, coin: 'gold', seconds: 60, words: 10 }; // cần ít nhất chừng này từ đã học
export const CROSS = { kind: 'item', id: 'cross', title: 'Ô chữ', price: 500, coin: 'gold', size: 10, words: 8 }; // lưới tối đa size × size ô

export const PARTY = { kind: 'item', id: 'party', title: 'Pháo giấy ăn mừng', price: 300, coin: 'gold' };

// Mẫu đầu tiên của mỗi loại là mẫu gốc, không mất gì. Hình của từng mẫu nằm trong css/style.css.
const frame = (id, title, detail, price, coin = 'gold') => ({ kind: 'item', id, title, detail, price, coin });
export const FRAMES = [
  { id: 'plain', title: 'Không khung', detail: 'Mặt thẻ gốc' },
  frame('line', 'Viền kép', 'Hai nét mảnh, gọn gàng', 200), frame('stitch', 'Chỉ khâu', 'Như miếng vải may tay', 200),
  frame('mail', 'Thư máy bay', 'Sọc đỏ xanh của phong bì', 400), frame('film', 'Cuộn phim', 'Hai dải lỗ hai bên', 400),
  frame('wood', 'Khung gỗ', 'Như bức tranh treo tường', 400), frame('vine', 'Dây leo', 'Lá xanh quấn bốn góc', 600),
  frame('bloom', 'Hoa anh đào', 'Hai cành hoa ở góc', 600), frame('night', 'Trời sao', 'Viền đêm, trăng và sao', 15, 'gem'),
  frame('gold', 'Mạ vàng', 'Góc trang trí cổ điển', 20, 'gem'),
];
const font = (id, title, detail) => ({ kind: 'item', id, title, detail, price: 300, coin: 'gold' });
export const FONTS = [
  { id: 'plain', title: 'Có chân', detail: 'Kiểu gốc, như chữ in sách' },
  font('round', 'Nét tròn', 'Mềm, dễ đọc'), font('type', 'Máy chữ', 'Như gõ trên giấy'), font('hand', 'Viết tay', 'Như ghi vào sổ'),
];
const pattern = (id, title, detail) => ({ kind: 'item', id, title, detail, price: 400, coin: 'gold' });
export const PATTERNS = [
  { id: 'plain', title: 'Trơn', detail: 'Mặt thẻ gốc' },
  pattern('grid', 'Ô ly', 'Giấy vở học sinh'), pattern('dots', 'Chấm bi', 'Nhẹ và vui'), pattern('wave', 'Sóng nước', 'Từng lớp xếp chồng'),
];
const badge = (id, title) => ({ kind: 'item', id, title, price: 10, coin: 'gem' });
export const BADGES = [badge('star', 'Ngôi sao'), badge('clover', 'Cỏ bốn lá'), badge('owl', 'Cú đêm'), badge('rocket', 'Tên lửa'), badge('cup', 'Cúp vàng'), badge('crown', 'Vương miện')];
