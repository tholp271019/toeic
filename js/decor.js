// Các món trang trí: kiểu chữ và nền thẻ, huy hiệu, pháo giấy, cây lớn theo ngày học.
import * as store from './store.js';
import { h, icon, svg } from './ui.js';
import { BADGES, PARTY } from './wares.js';

export const has = (item) => !item.price || store.wallet.items.includes(item.id);

/** Kiểu chữ và nền thẻ đang dùng, cho mọi thẻ trong app. Hình của từng mẫu nằm trong css/style.css. */
export function applyWear() {
  const { font = 'plain', pattern = 'plain' } = store.wallet.wear;
  document.body.dataset.font = font;
  document.body.dataset.pattern = pattern;
}

/** Huy hiệu đang đeo, đứng cạnh chuỗi ngày. */
export function badge() {
  const worn = BADGES.find((b) => b.id === store.wallet.wear.badge);
  return worn && h('span', { class: 'badge', role: 'img', 'aria-label': `Huy hiệu ${worn.title}` }, icon(worn.id));
}

/* ---------- Pháo giấy ---------- */

const PIECES = 110;
const SECONDS = 2.2;

/** Tung pháo giấy một lần. `asked`: người dùng bấm xem thử, nên không cần đang bật. */
export function party({ asked = false } = {}) {
  if (!asked && (!has(PARTY) || store.wallet.wear.party === false)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelector('.party')?.remove();
  const canvas = h('canvas', { class: 'party', 'aria-hidden': 'true' });
  const scale = Math.min(devicePixelRatio || 1, 2);
  const [width, height] = [innerWidth, innerHeight];
  canvas.width = width * scale;
  canvas.height = height * scale;
  document.body.append(canvas);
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

/* ---------- Cây ---------- */

const GROUND = 176;
const MIDDLE = 120;
const LEAF = ['#4fa564', '#3b8a52', '#6bbd7b'];
const DRY = ['#b5a65c', '#988a48', '#cabd7c'];

// Mỗi bậc: chiều cao thân, bề ngang gốc, và các cụm lá [lệch ngang, cao so với ngọn, bán kính].
const SHAPES = [
  null, null, null,
  [58, 6, [[0, -4, 19], [-15, 10, 13], [15, 11, 13]]],
  [72, 8, [[0, -8, 24], [-22, 9, 18], [22, 9, 18], [0, 13, 18]]],
  [84, 11, [[0, -14, 28], [-28, 4, 23], [28, 4, 23], [-13, 18, 20], [15, 19, 20]]],
  [92, 13, [[0, -18, 31], [-32, 0, 27], [32, 0, 27], [-46, 21, 18], [46, 21, 18], [0, 17, 26]]],
  [98, 15, [[0, -20, 34], [-36, -3, 30], [36, -3, 30], [-54, 21, 22], [54, 21, 22], [-18, 20, 25], [20, 21, 25]]],
];
const DOTS = [[-30, -8], [10, -28], [34, 6], [-8, 6], [-50, 20], [50, 22], [-14, -36], [22, 24], [-26, 26], [38, -18]];
export const TREE_NAMES = ['Hạt vừa gieo', 'Mầm non', 'Cây con', 'Cây nhỏ', 'Cây đang lớn', 'Cây xanh tốt', 'Cây nở hoa', 'Cây trĩu quả'];

const SKY = [128, 118, 96, 70, 48, 20, 6, 0]; // cắt bớt phần trống phía trên khi cây còn thấp

/** Hình cây ở một bậc. `thirsty`: chuỗi vừa đứt nên lá ngả vàng. */
export function treePicture(level, thirsty) {
  const [leaf, shade, light] = thirsty ? DRY : LEAF;
  const parts = [
    svg('ellipse', { cx: MIDDLE, cy: GROUND + 5, rx: 84, ry: 11, class: 'soil' }),
    svg('path', { d: `M${MIDDLE - 26} ${GROUND + 3}q26 -15 52 0z`, fill: '#8a6242' }),
  ];
  const blade = (x, y, side, size, fill) => svg('path', { d: `M${x} ${y}q${side * size * 0.3} ${-size * 0.75} ${side * size} ${-size * 0.62}q${-side * size * 0.1} ${size * 0.72} ${-side * size} ${size * 0.62}z`, fill });
  if (level === 0) parts.push(svg('ellipse', { cx: MIDDLE, cy: GROUND - 7, rx: 7, ry: 5, fill: '#c79a5e', stroke: '#8a6242', 'stroke-width': 1.5 }));
  else if (level < 3) {
    const tall = level === 1 ? 26 : 48;
    const top = GROUND - tall;
    parts.push(svg('path', { d: `M${MIDDLE} ${GROUND - 3}V${top}`, stroke: shade, 'stroke-width': 3.5, 'stroke-linecap': 'round' }),
      blade(MIDDLE, top + 3, -1, 21, leaf), blade(MIDDLE, top + 3, 1, 21, light));
    if (level === 2) parts.push(blade(MIDDLE, top + 24, 1, 18, leaf), blade(MIDDLE, top + 30, -1, 18, light));
  } else {
    const [tall, wide, clumps] = SHAPES[level];
    const top = GROUND - tall;
    parts.push(svg('path', { d: `M${MIDDLE - wide} ${GROUND - 1}Q${MIDDLE - wide / 2.4} ${GROUND - tall * 0.4} ${MIDDLE - wide / 3} ${top}h${(wide * 2) / 3}Q${MIDDLE + wide / 2.4} ${GROUND - tall * 0.4} ${MIDDLE + wide} ${GROUND - 1}z`, fill: '#8a6242' }));
    for (const [x, y, r] of clumps) parts.push(svg('circle', { cx: MIDDLE + x, cy: top + y + 3, r, fill: shade }));
    for (const [x, y, r] of clumps) parts.push(svg('circle', { cx: MIDDLE + x, cy: top + y, r: r - 1.5, fill: leaf }));
    for (const [x, y, r] of clumps.slice(0, 3)) parts.push(svg('circle', { cx: MIDDLE + x - r * 0.25, cy: top + y - r * 0.3, r: r * 0.42, fill: light }));
    if (level >= 6) for (const [x, y] of DOTS) parts.push(svg('circle', { cx: MIDDLE + x, cy: top + y, r: level === 6 ? 4.2 : 5.6, fill: level === 6 ? '#ffd0e0' : '#ff8a4c', stroke: level === 6 ? '#e4849f' : '#b84a00', 'stroke-width': 1.4 }));
  }
  return svg('svg', { class: 'tree', viewBox: `0 ${SKY[level]} 240 ${194 - SKY[level]}`, role: 'img', 'aria-label': `${TREE_NAMES[level]}${thirsty ? ', đang thiếu nước' : ''}` }, parts);
}
