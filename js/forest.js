// Khoảnh rừng nhìn chéo từ trên xuống. Hình từng cây nằm trong js/trees.js, luật trồng và lớn nằm trong js/game.js.
import { animate } from './motion.js';
import { HEIGHTS, magicOf, treeMotes, treeParts } from './trees.js';
import { pixelated } from './pixels.js';
import { h, inGame, svg } from './ui.js';

const SIDE = 5; // mỗi khoảnh 5 × 5 cây
export const PLOT = SIDE * SIDE;
const [HALF, SHORT] = [34, 19]; // nửa bề ngang và nửa bề cao của một ô đất
const [MIDDLE, TOP, DEEP] = [176, 74, 17];
const spot = (row, col) => [MIDDLE + (col - row) * HALF, TOP + (col + row + 1) * SHORT];
const diamond = ([x, y], k = 1) => `M${x} ${y - SHORT * k}L${x + HALF * k} ${y}L${x} ${y + SHORT * k}L${x - HALF * k} ${y}z`;

// Trồng từ giữa khoảnh ra ngoài, để ít cây trông vẫn đẹp.
const CELLS = Array.from({ length: PLOT }, (_, i) => [Math.floor(i / SIDE), i % SIDE])
  .sort((a, b) => Math.hypot(a[0] - 2, a[1] - 2.1) - Math.hypot(b[0] - 2, b[1] - 2.1));

// Màu đất và cỏ của khu rừng nằm trong css/style.css; hình điểm ảnh được vẽ riêng nên phải chép màu theo.
function landStyle() {
  const look = getComputedStyle(document.documentElement);
  const color = (name) => look.getPropertyValue(name).trim();
  return `.grass{fill:${color('--grass')}}.odd{fill:${color('--grass-odd')}}.turf{fill:${color('--turf')}}.dirt,.dug{fill:${color('--dirt')}}.dirt.far{fill:${color('--dirt-far')}}.dug{stroke:${color('--dirt-far')};stroke-width:2}.cell{fill:none}`;
}

/**
 * Một khoảnh rừng. `trees`: các cây của khoảnh theo thứ tự trồng, tối đa PLOT cây. `next`: hiện chỗ đất đã xới cho cây kế tiếp.
 * `tall`: luôn chừa chỗ cho cây cao nhất; không thì cắt bớt khoảng trống phía trên khi cây còn thấp.
 * `onpick(tree)`: có thì bấm vào cây được; `nameOf(tree)` là tên đọc cho VoiceOver.
 */
export function plotPicture(trees, { next = false, tall = false, onpick, nameOf } = {}) {
  const far = SIDE * HALF;
  const [left, right] = [MIDDLE - far, MIDDLE + far];
  const [side, bottom] = [TOP + SIDE * SHORT, TOP + 2 * SIDE * SHORT];
  const peak = tall ? 0 : Math.min(TOP, ...trees.map((item, i) => spot(...CELLS[i])[1] - HEIGHTS[item.level])) - 6;
  const wall = (x, depth, name) => svg('path', { d: `M${x} ${side}L${MIDDLE} ${bottom}v${depth}L${x} ${side + depth}z`, class: name });
  const picture = svg('svg', { class: 'plot', viewBox: `0 ${peak} ${2 * MIDDLE} ${bottom + DEEP + 4 - peak}`, ...(!onpick && { 'aria-hidden': 'true' }) },
    wall(left, DEEP, 'dirt'), wall(right, DEEP, 'dirt far'), wall(left, 5, 'turf'), wall(right, 5, 'turf far'),
    svg('path', { d: `M${MIDDLE} ${TOP}L${right} ${side}L${MIDDLE} ${bottom}L${left} ${side}z`, class: 'grass' }),
    CELLS.filter(([row, col]) => (row + col) % 2).map(([row, col]) => svg('path', { d: diamond(spot(row, col)), class: 'grass odd' })),
    next && trees.length < PLOT && svg('path', { d: diamond(spot(...CELLS[trees.length]), 0.6), class: 'dug' }));
  // Vẽ từ xa tới gần, để cây gần che cây xa.
  const placed = trees.map((item, i) => ({ item, cell: CELLS[i] })).sort((a, b) => a.cell[0] + a.cell[1] - b.cell[0] - b.cell[1]);
  for (const { item, cell } of placed) {
    const at = spot(...cell);
    const [x, y] = at;
    const group = svg('g', { ...(onpick && { role: 'button', tabindex: 0, 'aria-label': nameOf(item), 'aria-pressed': 'false' }) },
      svg('path', { d: diamond(at), class: 'cell' }),
      svg('g', { transform: `translate(${x} ${y + 3})` }, treeParts(item.species, item.level, item.thirsty)));
    if (onpick) {
      const pick = () => {
        for (const other of picture.querySelectorAll('[aria-pressed="true"]')) other.setAttribute('aria-pressed', 'false');
        group.setAttribute('aria-pressed', 'true');
        onpick(item);
      };
      group.addEventListener('click', pick);
      group.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    }
    picture.append(group);
  }
  // Các hạt bay quanh cây huyền thoại, trên một lưới rộng 288 điểm ảnh.
  const magic = placed.map(({ item, cell }, i) => ({ i, level: item.level, at: spot(...cell), set: magicOf(item.species, item.thirsty) })).filter((tree) => tree.set);
  const k = 288 / (2 * MIDDLE);
  const sparkle = (ctx, t) => { for (const { i, level, at: [x, y], set } of magic) treeMotes(ctx, set, t, level, x * k, (y + 3 - peak) * k, k, i); };
  if (!inGame()) {
    if (!magic.length) return picture;
    const layer = h('canvas', { width: 288, height: Math.round((bottom + DEEP + 4 - peak) * k), 'aria-hidden': 'true' });
    const ctx = layer.getContext('2d');
    return h('div', { class: 'plot-magic' }, picture, animate(layer, (t) => { ctx.clearRect(0, 0, layer.width, layer.height); sparkle(ctx, t); }));
  }
  // Hình điểm ảnh nằm dưới, còn hình gốc trong suốt nằm trên để vẫn chạm được từng cây.
  const style = landStyle();
  const key = JSON.stringify([trees.map((item) => [item.species, item.level, item.thirsty]), next, peak, style]);
  const live = magic.length > 0 && ((ctx, small, t) => { ctx.drawImage(small, 0, 0, small.width * 2, small.height * 2); sparkle(ctx, t); });
  return h('div', { class: 'plot-dots' }, pixelated(key, picture.cloneNode(true), { width: 144, style, live }), picture);
}
