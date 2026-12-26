// Màn chuyển cảnh giữa phần học và phần trò chơi: các ô vuông phủ kín màn hình, đổi trang ở phía sau, rồi mở ra.
import { h } from './ui.js';

const [COLUMNS, ROWS] = [8, 12];
const STEP = 14; // mili giây giữa hai đường chéo
const GROW = 200; // một ô lớn ra trong bao lâu, khớp với css/style.css
const COVER = (COLUMNS + ROWS - 2) * STEP + GROW;
const TITLE = 420; // tên màn chơi đứng yên bao lâu trước khi mở ra
const nap = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Trang mới hiện dần trong chốc lát. Dùng khi chỉ đổi mục, hoặc khi máy đang tắt chuyển động. */
function fade(swap) {
  swap();
  const screen = document.getElementById('screen');
  screen.classList.remove('fade');
  void screen.offsetWidth; // bắt trình duyệt chạy lại hiệu ứng
  screen.classList.add('fade');
}

let running; // lần chuyển đang chạy
let swapped = false; // trang mới đã được vẽ, chỉ còn mở các ô ra

/**
 * `into`: đang vào trò chơi thì ô màu đêm và có tên màn, ra ngoài thì ô màu kem. `title`: tên tiếng Anh, không có thì chỉ hiện dần.
 * `swap()`: vẽ trang mới. Đang chuyển mà địa chỉ đổi tiếp thì `swap` tự vẽ đúng trang của địa chỉ mới nhất.
 */
export function cross({ into, title, swap }) {
  if (running) {
    if (swapped) swap();
    return running;
  }
  if (!title || calm()) { fade(swap); return undefined; }
  running = (async () => {
    const tiles = Array.from({ length: COLUMNS * ROWS }, (_, i) => h('i', { style: `--d: ${((i % COLUMNS) + Math.floor(i / COLUMNS)) * STEP}ms` }));
    const cover = h('div', { class: `scene ${into ? 'into' : 'out'}`, 'aria-hidden': 'true' }, tiles, into && h('b', null, title));
    document.body.append(cover);
    try {
      await nap(COVER + (into ? TITLE : 0));
      swapped = true;
      swap();
      cover.classList.add('open');
      await nap(COVER);
    } finally {
      cover.remove();
      running = undefined;
      swapped = false;
    }
  })();
  return running;
}

const BITS = 22;
/** Mảnh vuông rơi xuống khi hạ được boss. Khác với pháo giấy mua trong Cửa hàng, cái này chỉ có ở màn thắng boss. */
export const bits = () => h('div', { class: 'bits', 'aria-hidden': 'true' }, Array.from({ length: BITS }, (_, i) =>
  h('i', { style: `left: ${(i * 41 + 7) % 96}%; --size: ${8 + (i % 3) * 4}px; --far: ${46 + ((i * 29) % 50)}vh; --turn: ${(i * 53) % 180}deg; animation-delay: ${(i % 6) * 0.08}s` })));
