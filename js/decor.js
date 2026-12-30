// Các món trang trí: khung, kiểu chữ và nền thẻ, hình đeo, pháo giấy.
import * as store from './store.js';
import { h, icon, svg } from './ui.js';
import { BADGES, FRAMES, PARTY } from './wares.js';

export const has = (item) => (!item.price && !item.tier) || store.wallet.items.includes(item.id);

/** Kiểu chữ và nền thẻ đang dùng, cho mọi thẻ trong app. Hình của từng mẫu nằm trong css/style.css. */
export function applyWear() {
  const { font = 'plain', pattern = 'plain' } = store.wallet.wear;
  document.body.dataset.font = font;
  document.body.dataset.pattern = pattern;
  document.body.classList.toggle('calm', store.wallet.fx?.move === false); // khung và nền thẻ huyền thoại đứng yên
}

/** Hình đang đeo cạnh chuỗi ngày, mua trong Cửa hàng. Huy hiệu tự đạt nằm trong js/feats.js. */
export function badge() {
  const worn = BADGES.find((b) => b.id === store.wallet.wear.badge);
  return worn && h('span', { class: 'badge', role: 'img', 'aria-label': `Hình đeo: ${worn.title}` }, icon(worn.id));
}

/* ---------- Khung thẻ ---------- */

// Hình ở góc, vẽ cho góc trên bên trái trong ô 80 × 80; ba góc kia là hình lật lại. Viền giữa các góc nằm trong css/style.css.
const leaf = (x, y, turn, size, fill) => svg('path', { d: `M0 0Q${size * 0.45} ${-size * 0.48} ${size} 0Q${size * 0.45} ${size * 0.48} 0 0z`, transform: `translate(${x} ${y}) rotate(${turn})`, fill });
const flower = (x, y, size, [petal, edge, core] = ['#f6a9c6', '#df7ea4', '#c94f7c']) => [
  [0, 72, 144, 216, 288].map((turn) => svg('ellipse', { cx: 0, cy: -size * 0.56, rx: size * 0.37, ry: size * 0.5, transform: `translate(${x} ${y}) rotate(${turn + x})`, fill: petal, stroke: edge, 'stroke-width': 0.8 })),
  svg('circle', { cx: x, cy: y, r: size * 0.22, fill: core })];
const line = (d, stroke, width) => svg('path', { d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const spark = (x, y, r, fill) => svg('path', { d: `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`, fill });
const NIGHT = '#3f3a97';
const dot = (cx, cy, r, fill) => svg('circle', { cx, cy, r, fill });
const bubble = (cx, cy, r) => svg('circle', { cx, cy, r, fill: '#dff8ff', stroke: '#4fb4d6', 'stroke-width': 1.4 });

const CORNERS = {
  vine: () => [
    line('M9 78V26Q9 9 26 9H78M26 9Q29 27 17 29Q11 28 14 21', '#4f9a58', 2),
    [[9, 34, 20], [9, 48, -28], [9, 62, 20]].map(([x, y, turn], i) => [leaf(x, y, turn, 13 - i, '#5fb46b'), i < 2 && leaf(x, y + 5, 180 - turn, 8, '#3f8a4f')]),
    [[34, 9, 70], [48, 9, 118], [62, 9, 70]].map(([x, y, turn], i) => [leaf(x, y, turn, 13 - i, '#5fb46b'), i < 2 && leaf(x + 5, y, -turn, 8, '#3f8a4f')]),
    leaf(13, 13, 45, 17, '#7cc985')],
  bloom: (place) => (place === 'tr' || place === 'bl'
    ? [line('M2 74Q8 44 24 26Q42 12 76 5M24 26Q34 28 41 36M14 47Q22 48 26 55', '#8a5f45', 2.4),
      flower(15, 47, 10), flower(27, 23, 13), flower(52, 12, 10), flower(43, 38, 7), svg('circle', { cx: 73, cy: 6, r: 3.6, fill: '#f6a9c6' }), svg('circle', { cx: 5, cy: 68, r: 3.6, fill: '#f6a9c6' }), svg('circle', { cx: 27, cy: 57, r: 3, fill: '#f6a9c6' })]
    : [leaf(18, 26, 30, 9, '#f6a9c6'), leaf(38, 17, 100, 8, '#f3bccf'), leaf(17, 48, 75, 7, '#f3bccf')]),
  tet: (place) => {
    const mai = ['#ffd23f', '#d99a1b', '#c2353f'];
    return place === 'tr' || place === 'bl'
      ? [line('M4 66Q10 40 26 26Q44 12 70 6M26 26Q36 30 40 40', '#7a4a2e', 2.4), flower(16, 46, 9, mai), flower(27, 24, 12, mai), flower(50, 13, 9, mai), flower(41, 41, 6, mai), svg('circle', { cx: 68, cy: 7, r: 3.2, fill: '#ffd23f' }), svg('circle', { cx: 5, cy: 62, r: 3.2, fill: '#ffd23f' }), leaf(30, 38, 60, 9, '#6fae5c')]
      : [line('M14 40V26Q14 14 26 14H40', '#d99a1b', 1.6), flower(20, 20, 7, mai)];
  },
  night: (place) => (place === 'tr'
    ? [svg('path', { d: 'M0 0H46Q46 46 0 46z', fill: NIGHT }), svg('path', { d: 'M27 9A12 12 0 1 0 30 29A10 10 0 0 1 27 9z', fill: '#ffe08a' }), spark(34, 14, 4, '#fff')]
    : [svg('path', { d: 'M0 0H34Q34 34 0 34z', fill: NIGHT }), spark(16, 16, 9, '#ffe08a')]),
  // Khung của các bộ huyền thoại: viền do css/style.css vẽ, ở đây là hình ở góc.
  'dragon-card': (place) => [
    line('M14 74V34Q14 14 34 14H74', '#c98a12', 2.6), line('M22 60V40Q22 22 40 22H60', '#e0b04c', 1.6),
    line('M31 47A9 9 0 1 1 45 38A5.500 5.500 0 1 1 36 36', '#c98a12', 2.6), line('M22 66q9 -2 8 -10M66 22q-2 9 -10 8', '#e0b04c', 2),
    place === 'tr' || place === 'bl' ? [dot(19, 19, 9, '#a8641a'), dot(18.4, 18.4, 7.4, '#ffe06a'), svg('path', { d: 'M15.500 15.500h6v6h-6z', fill: '#8a4f10' })] : [dot(19, 19, 7, '#d1303b'), dot(17, 17, 2.4, '#ffb3b8')]],
  'phoenix-card': () => [
    [[4, 34, '#d6321f'], [86, 34, '#d6321f'], [17, 48, '#ff7a2e'], [73, 48, '#ff7a2e'], [31, 58, '#ffab35'], [59, 58, '#ffab35'], [45, 66, '#ffd84d']].map(([turn, size, fill]) => leaf(4, 4, turn, size, fill)),
    [31, 45, 59].map((turn) => { const a = (turn * Math.PI) / 180; return [line(`M10 10L${4 + 44 * Math.cos(a)} ${4 + 44 * Math.sin(a)}`, '#fff3c4', 1.2), dot(4 + 47 * Math.cos(a), 4 + 47 * Math.sin(a), 3, '#d6321f')]; }), dot(8, 8, 7, '#fff0a0'), dot(8, 8, 4, '#d6321f')],
  'galaxy-card': (place) => (place === 'tr' || place === 'bl'
    ? [svg('path', { d: 'M0 0H50Q50 50 0 50z', fill: '#3a2a86' }), dot(22, 22, 11, '#ffb25c'), dot(19, 19, 4, '#ffd9a0'), svg('ellipse', { cx: 22, cy: 22, rx: 19, ry: 5, transform: 'rotate(-24 22 22)', fill: 'none', stroke: '#c9b8ff', 'stroke-width': 2.4 }), spark(43, 9, 5, '#fff'), spark(9, 42, 4, '#ffe08a'), spark(64, 20, 4, '#8f6be0')]
    : [svg('path', { d: 'M0 0H42Q42 42 0 42z', fill: '#3a2a86' }), line('M10 34L20 18L36 12L58 20L72 13M20 18L26 34L22 56', '#a78bf0', 1.6),
      [[10, 34], [36, 12], [26, 34]].map(([x, y]) => spark(x, y, 5, '#ffe08a')), [[20, 18], [58, 20], [72, 13], [22, 56]].map(([x, y]) => spark(x, y, 5.5, x > 40 || y > 40 ? '#8257d6' : '#fff'))]),
  'ocean-card': (place) => {
    const [main, soft] = place === 'tr' || place === 'bl' ? ['#ff7f7a', '#ffb0a4'] : ['#f0a13c', '#ffcf85'];
    return [line('M2 2Q14 22 12 44M8 18Q20 20 26 34M10 30Q18 36 17 52M2 2Q22 14 44 12M18 8Q20 20 34 26M30 10Q36 18 52 17', main, 6), line('M4 6Q14 24 12 42M6 4Q24 14 42 12', soft, 1.8),
      [[12, 47], [27, 37], [18, 55], [47, 12], [36, 28], [55, 18]].map(([x, y]) => dot(x, y, 4, main)), bubble(40, 42, 6), bubble(52, 33, 3.4), bubble(30, 54, 3), bubble(66, 14, 3.4), bubble(13, 68, 3)];
  },
  'fairy-card': (place) => [
    line('M7 78Q12 44 22 28Q34 13 78 7', '#3f9d6b', 2.4), [[9, 62, -30], [12, 48, 200], [16, 38, -20], [38, 16, 250], [50, 12, 60], [63, 9, 230]].map(([x, y, turn], i) => leaf(x, y, turn, 14, i % 2 ? '#8fdcae' : '#55b97f')),
    place === 'tr' || place === 'bl' ? [flower(25, 25, 13, ['#fff', '#b9a3e8', '#ffc93c']), flower(43, 28, 7, ['#ffd1e2', '#e58fb0', '#ffc93c'])] : flower(23, 25, 9, ['#ffd1e2', '#e58fb0', '#ffc93c']),
    [[30, 50], [54, 27], [15, 14]].map(([x, y]) => [svg('circle', { cx: x, cy: y, r: 6, fill: '#ffe45c', 'fill-opacity': 0.35 }), dot(x, y, 2.6, '#f5c518')])],
  // Bộ 990 điểm: hai cành nguyệt quế ôm góc. Chỉ góc trên bên trái mang số, vì ba góc kia là hình lật lại.
  'perfect-card': (place) => [
    line('M7 76Q9 44 24 27Q42 10 77 7', '#c2923a', 2.4),
    [[8, 66, -50], [10, 53, 215], [14, 42, -40], [41, 14, 230], [53, 10, 40], [66, 8, 215]].map(([x, y, turn], i) => leaf(x, y, turn, 15, i % 2 ? '#ffe06a' : '#e0a92e')),
    dot(21, 21, 15.500, '#8a5a00'), dot(21, 21, 13.500, '#ffd84d'), dot(21, 21, 10.800, '#2b3580'),
    place === 'tl' ? svg('text', { x: 21, y: 25, 'text-anchor': 'middle', 'font-size': 10.500, 'font-weight': 800, 'font-family': 'system-ui, sans-serif', fill: '#ffe88a' }, '990') : spark(21, 21, 9, '#ffe88a')],
  gold: () => [
    line('M7 78V7H78', '#c2923a', 3), line('M13 78V32H20V20H32V13H78', '#c2923a', 1.4),
    [18, 32, 45, 58, 72].map((deg) => { const a = (deg * Math.PI) / 180; return line(`M${10 + 3 * Math.cos(a)} ${10 + 3 * Math.sin(a)}L${10 + 15 * Math.cos(a)} ${10 + 15 * Math.sin(a)}`, '#dcb25c', 1.4); }),
    svg('path', { d: 'M29 23L35 29L29 35L23 29z', fill: '#dcb25c', stroke: '#a97b26', 'stroke-width': 1 })],
};

/** Những đốm sáng quanh viền của khung huyền thoại: [trái %, trên %, lệch nhịp]. Chuyển động nằm trong css/style.css. */
const FLECKS = [[4, 30, 0], [94, 22, 1.3], [5, 68, 2.1], [95, 60, 0.7], [30, 96, 1.7], [66, 95, 2.8], [38, 3, 2.4], [74, 4, 0.4]];
/** Khung của thẻ từ: một lớp nằm dưới chữ. Không truyền `id` thì là khung đang dùng; không có khung thì trả về null. */
export function frame(id = store.wallet.wear.frame) {
  if (!FRAMES.slice(1).some((item) => item.id === id)) return null; // mẫu đầu tiên là không khung
  return h('span', { class: 'frame', 'data-frame': id, 'aria-hidden': 'true' },
    CORNERS[id] && ['tl', 'tr', 'br', 'bl'].map((place) => svg('svg', { class: `corner ${place}`, viewBox: '0 0 80 80' }, CORNERS[id](place))),
    id.endsWith('-card') && [h('span', { class: 'glint' }, h('i')), FLECKS.map(([x, y, late], i) => h('i', { class: 'fleck', style: `left:${x}%;top:${y}%;animation-delay:-${late}s`, 'data-odd': i % 2 ? '' : null }))]);
}

/** Hoa văn của nền thẻ huyền thoại: một lớp riêng dưới chữ, trượt cả lớp bằng `transform` để không giật. Nền thường nằm yên nên không cần, trả về null. */
export const paper = (id = store.wallet.wear.pattern) => (id?.endsWith('-paper') ? h('span', { class: 'paper-flow', 'aria-hidden': 'true' }, h('span')) : null);

/* ---------- Pháo giấy ---------- */

const PIECES = 110;
const SECONDS = 2.2;

/** Tung pháo giấy một lần. `asked`: người dùng bấm xem thử, nên không cần đang bật. `host`: tung trong hộp thoại đang mở, vì hộp thoại che hết phần còn lại. */
export function party({ asked = false, host = document.body } = {}) {
  if (!asked && (!has(PARTY) || store.wallet.wear.party === false)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelector('.party')?.remove();
  const canvas = h('canvas', { class: 'party', 'aria-hidden': 'true' });
  const scale = Math.min(devicePixelRatio || 1, 2);
  const [width, height] = [innerWidth, innerHeight];
  canvas.width = width * scale;
  canvas.height = height * scale;
  host.append(canvas);
  const pen = canvas.getContext('2d');
  pen.scale(scale, scale);
  const colors = ['#ffd84d', '#ff8a5c', '#5cc98b', '#5aa9f2', '#e77ab8'];
  const between = (a, b) => a + Math.random() * (b - a);
  // Bắn lên từ hai góc dưới rồi rơi xuống.
  const pieces = Array.from({ length: PIECES }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return {
      x: width / 2 - side * (width / 2 + 10), y: height * 0.78, vx: side * between(0.35, 1.25) * width, vy: -between(0.75, 1.45) * height,
      w: between(6, 11), h: between(8, 15), turn: between(0, 6), spin: between(-9, 9), color: colors[i % colors.length],
    };
  });
  const begin = performance.now();
  const draw = (now) => {
    const t = (now - begin) / 1000;
    if (t > SECONDS || !canvas.isConnected) return canvas.remove();
    pen.clearRect(0, 0, width, height);
    pen.globalAlpha = Math.min(1, (SECONDS - t) / 0.5);
    for (const p of pieces) {
      const slow = 1 - Math.exp(-2.2 * t); // giấy nhẹ nên chậm lại rất nhanh vì sức cản của không khí
      pen.save();
      pen.translate(p.x + (p.vx * slow) / 2.2, p.y + (p.vy * slow) / 2.2 + 0.32 * height * t * t);
      pen.rotate(p.turn + p.spin * t);
      pen.scale(1, Math.cos(p.turn + p.spin * 1.3 * t));
      pen.fillStyle = p.color;
      pen.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      pen.restore();
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
