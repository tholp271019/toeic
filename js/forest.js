// Hình vẽ của khu rừng: cây ở từng mức, và khoảnh đất nhìn chéo từ trên xuống. Luật trồng và lớn nằm trong js/game.js.
import { TREE_LEVELS } from './config.js';
import { svg } from './ui.js';

// Mỗi tông: [màu lá, chỗ khuất sáng, chỗ sáng].
const GREEN = ['#4fa564', '#3a8650', '#74c486'];
const TEAL = ['#3c9079', '#2b705d', '#5fb39b'];
const LIME = ['#77ad48', '#5b8d33', '#9bcb6c'];
const PINK = ['#f3a3c1', '#dc7fa3', '#fbcbdc'];
const EMBER = ['#ec8038', '#c95f22', '#f9a860'];
const DRY = ['#b5a65c', '#968745', '#cabd7c']; // chuỗi vừa đứt
const BARK = '#7f5a3b';

const SPECIES = {
  oak: { name: 'Cây sồi', leaf: GREEN, fruit: '#f2713f' },
  pine: { name: 'Cây thông', leaf: TEAL, fruit: '#a8703d' },
  cherry: { name: 'Cây anh đào', leaf: GREEN, ripe: PINK },
  maple: { name: 'Cây phong', leaf: LIME, ripe: EMBER },
};
const ORDER = ['oak', 'pine', 'cherry', 'oak', 'maple', 'pine', 'maple', 'oak', 'cherry', 'pine', 'cherry'];
/** Loài của cây thứ `number`: xếp xen kẽ để khoảnh rừng nào cũng đủ màu. */
export const speciesOf = (number) => ORDER[(number - 1) % ORDER.length];
export const speciesName = (number) => SPECIES[speciesOf(number)].name;
export const LEVEL_NAMES = ['Mầm', 'Cây non', 'Cây nhỏ', 'Cây vừa', 'Cây lớn', 'Sắp trưởng thành', 'Trưởng thành'];

const HEIGHTS = [13, 25, 38, 50, 62, 74, 88];

/* Mọi cây đều vẽ quanh gốc (0, 0), ngọn hướng lên trên. */

const blade = (x, y, side, size, fill) => svg('path', { d: `M${x} ${y}q${side * size * 0.3} ${-size * 0.75} ${side * size} ${-size * 0.62}q${-side * size * 0.1} ${size * 0.72} ${-side * size} ${size * 0.62}z`, fill });
const trunk = (tall, wide) => svg('path', { d: `M${-wide} 0Q${-wide * 0.45} ${-tall * 0.4} ${-wide * 0.4} ${-tall}h${wide * 0.8}Q${wide * 0.45} ${-tall * 0.4} ${wide} 0z`, fill: BARK });
const dots = (places, r, fill) => places.map(([x, y]) => svg('circle', { cx: x, cy: y, r, fill }));

function sprout(level, [leaf, shade, light]) {
  const tall = HEIGHTS[level];
  const size = level ? 13 : 11;
  return [
    svg('path', { d: `M0 0V${-tall + 4}`, stroke: shade, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
    blade(0, -tall + 6, -1, size, leaf), blade(0, -tall + 6, 1, size, light),
    level > 0 && [blade(0, -9, 1, 10, leaf), blade(0, -12, -1, 10, light)]];
}

/** Tán tròn ghép từ nhiều cụm lá. `clumps`: [lệch ngang, độ cao, bán kính], tính theo chiều cao cây. */
function crown(tall, clumps, [leaf, shade, light]) {
  const all = (dx, dy, dr, fill, list = clumps) => list.map(([x, y, r]) => svg('circle', { cx: x * tall + dx, cy: -y * tall + dy, r: r * tall + dr, fill }));
  return [all(1, 2, 0, shade), all(-0.5, -0.5, -1.4, leaf),
    clumps.slice(0, 3).map(([x, y, r]) => svg('circle', { cx: (x - r * 0.3) * tall, cy: -(y + r * 0.32) * tall, r: r * tall * 0.42, fill: light }))];
}
const ROUND = [[0, 0.72, 0.26], [-0.2, 0.53, 0.2], [0.2, 0.53, 0.2], [0, 0.47, 0.2], [-0.3, 0.42, 0.13], [0.3, 0.42, 0.13]];
const WIDE = [[-0.02, 0.76, 0.21], [-0.23, 0.6, 0.19], [0.23, 0.62, 0.19], [0, 0.55, 0.21], [-0.33, 0.45, 0.12], [0.34, 0.47, 0.12]];
const SPOTS = [[-0.2, 0.62], [0.1, 0.78], [0.26, 0.55], [-0.04, 0.56], [-0.3, 0.44], [0.12, 0.44], [-0.1, 0.86], [0.3, 0.4]];
const spots = (tall, count) => SPOTS.slice(0, count).map(([x, y]) => [x * tall, -y * tall]);

function pine(level, [leaf, shade, light], fruit) {
  const tall = HEIGHTS[level];
  const tiers = Math.min(4, level);
  const foot = tall * 0.15;
  const step = (tall - foot) / (tiers + 0.65);
  const parts = [trunk(foot + 6, 2 + level * 0.55)];
  for (let i = 0; i < tiers; i++) {
    const y = -(foot + step * i);
    const half = tall * 0.31 * (1 - (i / tiers) * 0.62);
    const top = i === tiers - 1 ? -tall : y - step * 1.65;
    parts.push(
      svg('path', { d: `M0 ${top}L${half} ${y - 1}Q${half * 0.5} ${y + 4} 0 ${y + 3.5}z`, fill: shade }),
      svg('path', { d: `M0 ${top}L${-half} ${y - 1}Q${-half * 0.5} ${y + 4} 0 ${y + 3.5}z`, fill: leaf }),
      svg('path', { d: `M0 ${top}L${-half} ${y - 1}Q${-half * 0.7} ${y + 1.5} ${-half * 0.55} ${y + 1.4}z`, fill: light }));
  }
  if (fruit) parts.push([[-9, 0.27], [8, 0.35], [-5, 0.48], [6, 0.58], [16, 0.2], [-17, 0.19]].map(([x, y]) => svg('ellipse', { cx: x, cy: -y * tall, rx: 2.3, ry: 3.2, fill: fruit })));
  return parts;
}

function maple(level, [leaf, shade, light]) {
  const tall = HEIGHTS[level];
  const half = tall * 0.29;
  const low = tall * 0.2;
  const drop = (k) => `M0 ${-tall}C${half * 0.75 * k} ${-tall * 0.84} ${half * 1.1 * k} ${-tall * 0.62} ${half * k} ${-tall * 0.42}C${half * 0.92 * k} ${-low} ${half * 0.4 * k} ${-low + 1} 0 ${-low}`;
  return [trunk(tall * 0.45, 1.6 + level * 0.65),
    svg('path', { d: `${drop(1)}z`, fill: shade }), svg('path', { d: `${drop(-1)}z`, fill: leaf }),
    svg('path', { d: `M0 ${-tall}C${half * 0.4} ${-tall * 0.7} ${half * 0.3} ${-tall * 0.4} 0 ${-low}z`, fill: leaf }),
    svg('path', { d: `M${-half * 0.3} ${-tall * 0.8}Q${-half * 0.95} ${-tall * 0.56} ${-half * 0.62} ${-tall * 0.4}Q${-half * 0.36} ${-tall * 0.58} ${-half * 0.3} ${-tall * 0.8}z`, fill: light })];
}

/** Các nét của một cây. Mức cuối thì ra quả, nở hoa hoặc đổi màu lá, tùy loài. */
function treeParts(species, level, thirsty) {
  const { leaf, ripe, fruit } = SPECIES[species];
  const grown = level === TREE_LEVELS;
  const colors = thirsty ? DRY : (grown && ripe) || leaf;
  if (level < 2) return sprout(level, thirsty ? DRY : GREEN);
  if (species === 'pine') return pine(level, colors, grown && fruit);
  const tall = HEIGHTS[level];
  const early = level === TREE_LEVELS - 1 && !thirsty && ripe; // một mức nữa là đổi màu
  if (species === 'maple') return [maple(level, colors), early && dots(spots(tall * 0.8, 5).map(([x, y]) => [x * 0.8, y * 0.95 - 4]), 2.6, ripe[0])];
  const clumps = (species === 'cherry' ? WIDE : ROUND).slice(0, level < 4 ? 3 : level < 5 ? 4 : 6);
  return [trunk(tall * 0.5, 1.8 + level * 0.75), crown(tall, clumps, colors),
    early && dots(spots(tall, 7), 2.8, ripe[0]), grown && fruit && dots(spots(tall, 8), 3, fruit), grown && ripe && dots(spots(tall, 7), 2.4, '#fff4f8')];
}
const shadow = (level) => svg('ellipse', { cx: 3, cy: 1, rx: 6 + level * 3.4, ry: 2.6 + level * 1.3, class: 'shadow' });
const tree = (species, level, thirsty) => [shadow(level), treeParts(species, level, thirsty)];

/** Một cây đứng riêng. Mọi mức cùng một tỉ lệ, trừ khi `near`: cây nhỏ được phóng lên cho dễ thấy. */
export const treePicture = (species, level, { thirsty = false, near = false, label } = {}) => svg('svg', {
  class: 'tree', viewBox: near ? `${-HEIGHTS[level] * 0.4 - 10} ${-HEIGHTS[level] - 4} ${HEIGHTS[level] * 0.8 + 20} ${HEIGHTS[level] + 14}` : '-44 -92 88 104', ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }),
}, tree(species, level, thirsty));

/* ---------- Khoảnh rừng ---------- */

const SIDE = 5; // mỗi khoảnh 5 × 5 cây
export const PLOT = SIDE * SIDE;
const [HALF, SHORT] = [34, 19]; // nửa bề ngang và nửa bề cao của một ô đất
const [MIDDLE, TOP, DEEP] = [176, 74, 17];
const spot = (row, col) => [MIDDLE + (col - row) * HALF, TOP + (col + row + 1) * SHORT];
const diamond = ([x, y], k = 1) => `M${x} ${y - SHORT * k}L${x + HALF * k} ${y}L${x} ${y + SHORT * k}L${x - HALF * k} ${y}z`;

// Trồng từ giữa khoảnh ra ngoài, để ít cây trông vẫn đẹp.
const CELLS = Array.from({ length: PLOT }, (_, i) => [Math.floor(i / SIDE), i % SIDE])
  .sort((a, b) => Math.hypot(a[0] - 2, a[1] - 2.1) - Math.hypot(b[0] - 2, b[1] - 2.1));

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
      svg('g', { transform: `translate(${x} ${y + 3})` }, tree(speciesOf(item.number), item.level, item.thirsty)));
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
  return picture;
}
