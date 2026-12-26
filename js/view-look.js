// Giao diện màu: chọn, lưu, và trang chọn. Bảng màu của từng giao diện nằm trong css/style.css.
import * as store from './store.js';
import { backLink, band, h, heading, icon, ipa, linkButton, page } from './ui.js';

const KEY = 'toeic.theme'; // index.html đọc khóa này trước khi vẽ, để không nháy màu
const root = document.documentElement;

/** Các giao diện có `price` thì mở bằng vàng hoặc kim cương trong Cửa hàng. */
export const LOOKS = [
  { id: 'pastel', title: 'Pastel', detail: 'Kem ấm, bo tròn, nhẹ mắt', word: 'allocate', sound: '/ˈæləkeɪt/' },
  { id: 'cobalt', title: 'Coban', detail: 'Xanh đậm, rõ nét', word: 'focus', sound: '/ˈfoʊkəs/' },
  { id: 'paper', title: 'Giấy ấm', detail: 'Ngả vàng như trang sách', word: 'gentle', sound: '/ˈdʒentl/' },
  { id: 'leaf', title: 'Lá trà', detail: 'Xanh lá, dịu mắt', word: 'breathe', sound: '/briːð/' },
  { id: 'night', title: 'Đêm dịu', detail: 'Nền đen ấm, luôn tối', word: 'quiet', sound: '/ˈkwaɪət/' },
  { id: 'sea', title: 'Biển sớm', detail: 'Xanh nước, trong và mát', word: 'harbor', sound: '/ˈhɑːrbər/', price: 600, coin: 'gold' },
  { id: 'clay', title: 'Gạch nung', detail: 'Đỏ đất, ấm và chắc', word: 'steady', sound: '/ˈstedi/', price: 1000, coin: 'gold' },
  { id: 'plum', title: 'Mận chín', detail: 'Tím rượu, trầm và sang', word: 'reward', sound: '/rɪˈwɔːrd/', price: 25, coin: 'gem' },
];
export const owns = (look) => !look.price || store.wallet.looks.includes(look.id);

export const theme = () => root.dataset.theme ?? LOOKS[0].id;

/** Mẫu thu nhỏ của một giao diện: tấm thẻ trên mặt bàn. */
export const lookSample = ({ id, word, sound }) => h('span', { class: 'look-desk', 'data-theme': id, 'aria-hidden': 'true' },
  h('span', { class: 'look-card' }, h('b', { class: 'en', lang: 'en' }, word), ipa({ ipa: sound }), h('i')));

/** Thanh trạng thái của trình duyệt cùng màu với đầu màn hình. */
export function paintBar() {
  const color = getComputedStyle(document.body).getPropertyValue('--band').trim();
  document.querySelector('meta[name="theme-color"]').content = color;
}

export function setTheme(name) {
  root.dataset.theme = name;
  localStorage.setItem(KEY, name);
  paintBar();
}

export function lookScreen() {
  return [
    band('', backLink('Học', '#/'), heading('Giao diện'), h('p', null, 'Chọn màu cho phần học. TOEIC Town, đánh boss và trang Thưởng luôn giữ kiểu pixel.')),
    page(
      h('fieldset', null, h('legend', { class: 'sr-only' }, 'Màu giao diện'),
        h('div', { class: 'looks' }, LOOKS.filter(owns).map((look) => h('label', { class: 'look' },
          h('input', { type: 'radio', name: 'theme', value: look.id, checked: look.id === theme(), onchange: () => setTheme(look.id) }),
          lookSample(look),
          h('span', { class: 'look-name' }, h('b', null, look.title), h('span', { class: 'look-check' }, icon('check'))),
          h('span', { class: 'muted small' }, look.detail))))),
      !LOOKS.every(owns) && linkButton('Mở thêm màu trong Cửa hàng', '#/rewards/shop'),
      h('p', { class: 'muted small' }, 'Các giao diện tự chuyển sáng hoặc tối theo cài đặt của máy, trừ Đêm dịu luôn tối.')),
  ];
}
