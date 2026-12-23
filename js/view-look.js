// Giao diện màu: chọn, lưu, và trang chọn. Bảng màu của từng giao diện nằm trong css/style.css.
import { backLink, band, h, heading, icon, ipa, page } from './ui.js';

const KEY = 'toeic.theme'; // index.html đọc khóa này trước khi vẽ, để không nháy màu
const root = document.documentElement;

const THEMES = [
  ['cobalt', 'Coban', 'Xanh đậm, rõ nét', 'focus', '/ˈfoʊkəs/'],
  ['paper', 'Giấy ấm', 'Ngả vàng như trang sách', 'gentle', '/ˈdʒentl/'],
  ['leaf', 'Lá trà', 'Xanh lá, dịu mắt', 'breathe', '/briːð/'],
  ['night', 'Đêm dịu', 'Nền đen ấm, luôn tối', 'quiet', '/ˈkwaɪət/'],
];

const theme = () => root.dataset.theme ?? THEMES[0][0];

/** Thanh trạng thái của trình duyệt cùng màu với đầu màn hình. */
export function paintBar() {
  const color = getComputedStyle(document.body).getPropertyValue('--band').trim();
  document.querySelector('meta[name="theme-color"]').content = color;
}

function setTheme(name) {
  root.dataset.theme = name;
  localStorage.setItem(KEY, name);
  paintBar();
}

export function lookScreen() {
  return [
    band('', backLink('Học', '#/'), heading('Giao diện'), h('p', null, 'Chọn màu bạn nhìn lâu mà thấy dễ chịu nhất.')),
    page(
      h('fieldset', null, h('legend', { class: 'sr-only' }, 'Màu giao diện'),
        h('div', { class: 'looks' }, THEMES.map(([name, title, detail, word, sound]) => h('label', { class: 'look' },
          h('input', { type: 'radio', name: 'theme', value: name, checked: name === theme(), onchange: () => setTheme(name) }),
          h('span', { class: 'look-desk', 'data-theme': name, 'aria-hidden': 'true' },
            h('span', { class: 'look-card' }, h('b', { class: 'en', lang: 'en' }, word), ipa({ ipa: sound }), h('i'))),
          h('span', { class: 'look-name' }, h('b', null, title), h('span', { class: 'look-check' }, icon('check'))),
          h('span', { class: 'muted small' }, detail))))),
      h('p', { class: 'muted small' }, 'Ba giao diện đầu tự chuyển sáng hoặc tối theo cài đặt của máy.')),
  ];
}
