// Hình vẽ từng giống cây ở bảy mức. Tên và giá của các giống nằm trong js/wares.js.
import { TREE_LEVELS } from './config.js';
import { swarm } from './effects.js';
import { STILL, canMove } from './motion.js';
import { pixelated } from './pixels.js';
import { brush } from './town-draw.js';
import { inGame, svg } from './ui.js';
import { SEEDS } from './wares.js';

export const LEVEL_NAMES = ['Mầm', 'Cây non', 'Cây nhỏ', 'Cây vừa', 'Cây lớn', 'Sắp trưởng thành', 'Trưởng thành'];
export const HEIGHTS = [13, 25, 38, 50, 62, 74, 88];
/** Tên đầy đủ của một giống, ví dụ "Cây sồi". */
export const seedName = (id) => {
  const { title } = SEEDS.find((seed) => seed.id === id) ?? SEEDS[0];
  return `Cây ${title[0].toLowerCase()}${title.slice(1)}`;
};

// Mỗi tông: [màu lá, chỗ khuất sáng, chỗ sáng].
const GREEN = ['#4fa564', '#3a8650', '#74c486'];
const DRY = ['#b5a65c', '#968745', '#cabd7c']; // chuỗi đã đứt
const BARK = '#7f5a3b';

/* Mọi cây đều vẽ quanh gốc (0, 0), ngọn hướng lên trên. */

const path = (d, fill) => svg('path', { d, fill });
const stroke = (d, color, width) => svg('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const ball = (cx, cy, r, fill) => svg('circle', { cx, cy, r, fill });
const dots = (places, r, fill) => places.map(([x, y]) => ball(x, y, r, fill));
const spark = (x, y, r, fill = '#ffffff') => path(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`, fill);
const trunk = (tall, wide, fill = BARK) => path(`M${-wide} 0Q${-wide * 0.45} ${-tall * 0.4} ${-wide * 0.4} ${-tall}h${wide * 0.8}Q${wide * 0.45} ${-tall * 0.4} ${wide} 0z`, fill);
const blade = (x, y, side, size, fill) => path(`M${x} ${y}q${side * size * 0.3} ${-size * 0.75} ${side * size} ${-size * 0.62}q${-side * size * 0.1} ${size * 0.72} ${-side * size} ${size * 0.62}z`, fill);

function sprout(level, [leaf, shade, light]) {
  const tall = HEIGHTS[level];
  const size = level ? 13 : 11;
  return [stroke(`M0 0V${-tall + 4}`, shade, 2.4), blade(0, -tall + 6, -1, size, leaf), blade(0, -tall + 6, 1, size, light),
    level > 0 && [blade(0, -9, 1, 10, leaf), blade(0, -12, -1, 10, light)]];
}

/** Tán ghép từ nhiều cụm lá. `clumps`: [lệch ngang, độ cao, bán kính], tính theo chiều cao cây. */
function crown(tall, clumps, [leaf, shade, light], shines = 3) {
  const all = (dx, dy, dr, fill) => clumps.map(([x, y, r]) => ball(x * tall + dx, -y * tall + dy, r * tall + dr, fill));
  return [all(1, 2, 0, shade), all(-0.5, -0.5, -1.4, leaf),
    clumps.slice(0, shines).map(([x, y, r]) => ball((x - r * 0.3) * tall, -(y + r * 0.32) * tall, r * tall * 0.42, light))];
}
const SPOTS = [[-0.2, 0.62], [0.1, 0.78], [0.26, 0.55], [-0.04, 0.56], [-0.3, 0.44], [0.12, 0.44], [-0.1, 0.86], [0.3, 0.4]];
const spots = (tall, count) => SPOTS.slice(0, count).map(([x, y]) => [x * tall, -y * tall]);

/** Cây tán tròn: `clumps` nhiều dần theo mức. `early`: màu của mức sau, chấm trước vài bông. */
const leafy = (clumps, { bark = BARK, stem, extra } = {}) => (level, colors, { early, grown }) => {
  const tall = HEIGHTS[level];
  return [(stem ?? trunk)(tall * 0.5, 1.8 + level * 0.75, bark), crown(tall, clumps.slice(0, level < 4 ? 3 : level < 5 ? 4 : 6), colors),
    early && dots(clumps.flatMap(([x, y, r], i) => [[x - r * 0.45, y + (i % 2 ? 0.1 : 0.45) * r], [x + r * 0.4, y - r * 0.25]]).filter((_, i) => i % 3 < 2).map(([x, y]) => [x * tall, -y * tall]), 2.7, early[0]), grown && extra?.(tall)];
};
const ROUND = [[0, 0.72, 0.26], [-0.2, 0.53, 0.2], [0.2, 0.53, 0.2], [0, 0.47, 0.2], [-0.3, 0.42, 0.13], [0.3, 0.42, 0.13]];
const WIDE = [[-0.02, 0.76, 0.21], [-0.23, 0.6, 0.19], [0.23, 0.62, 0.19], [0, 0.55, 0.21], [-0.33, 0.45, 0.12], [0.34, 0.47, 0.12]];
const SLIM = [[0, 0.8, 0.18], [-0.12, 0.62, 0.17], [0.13, 0.65, 0.17], [0.01, 0.5, 0.18], [-0.14, 0.42, 0.12], [0.15, 0.44, 0.12]];
const FLAT = [[-0.04, 0.82, 0.15], [-0.24, 0.72, 0.15], [0.22, 0.74, 0.15], [0.02, 0.69, 0.14], [-0.37, 0.64, 0.1], [0.36, 0.66, 0.1]];

function pine(level, [leaf, shade, light], { grown }, cones = true) {
  const tall = HEIGHTS[level];
  const tiers = Math.min(4, level);
  const foot = tall * 0.15;
  const step = (tall - foot) / (tiers + 0.65);
  const parts = [trunk(foot + 6, 2 + level * 0.55)];
  for (let i = 0; i < tiers; i++) {
    const y = -(foot + step * i);
    const half = tall * 0.31 * (1 - (i / tiers) * 0.62);
    const top = i === tiers - 1 ? -tall : y - step * 1.65;
    parts.push(path(`M0 ${top}L${half} ${y - 1}Q${half * 0.5} ${y + 4} 0 ${y + 3.5}z`, shade), path(`M0 ${top}L${-half} ${y - 1}Q${-half * 0.5} ${y + 4} 0 ${y + 3.5}z`, leaf),
      path(`M0 ${top}L${-half} ${y - 1}Q${-half * 0.7} ${y + 1.5} ${-half * 0.55} ${y + 1.4}z`, light));
  }
  if (grown && cones) parts.push(BAUBLES.slice(0, 6).map(([x, y]) => svg('ellipse', { cx: x * tall, cy: -y * tall, rx: 2.3, ry: 3.2, fill: '#a8703d' })));
  return parts;
}
const BAUBLES = [[-0.1, 0.27], [0.09, 0.35], [-0.06, 0.48], [0.07, 0.58], [0.18, 0.2], [-0.2, 0.19], [0.02, 0.2], [-0.01, 0.7], [-0.13, 0.37], [0.15, 0.29]];
const LIGHTS = ['#ffd24a', '#f2545b', '#6cc6f5', '#ff9b4a'];

/** Thông Noel: đèn nhiều dần, mức cuối có sao và hộp quà. */
function noel(level, colors, state) {
  const tall = HEIGHTS[level];
  const star = (r) => Array.from({ length: 10 }, (_, i) => { const a = (Math.PI * i) / 5; const k = i % 2 ? r * 0.45 : r; return `${(k * Math.sin(a)).toFixed(1)} ${(-tall - k * Math.cos(a)).toFixed(1)}`; }).join('L');
  return [pine(level, colors, state, false),
    !state.thirsty && BAUBLES.slice(0, (level - 2) * 2 + 2).map(([x, y], i) => ball(x * tall, -y * tall, 1.6 + level * 0.18, LIGHTS[i % 4])),
    state.grown && [svg('path', { d: `M${star(8)}z`, fill: '#ffd24a', stroke: '#e0a21f', 'stroke-width': 0.8 }),
      path('M12 -10h15v12h-15z', '#e2505a'), path('M18.300 -10h2.600v12h-2.600zM12 -5.500h15v2.400h-15z', '#ffe3a0'), path('M19.600 -10q-7 -1 -4.500 -5q3 -1 4.500 5q1.500 -6 4.500 -5q2.500 4 -4.500 5z', '#ffe3a0')]];
}

function maple(level, [leaf, shade, light], { early }) {
  const tall = HEIGHTS[level];
  const half = tall * 0.29;
  const low = tall * 0.2;
  const drop = (k) => `M0 ${-tall}C${half * 0.75 * k} ${-tall * 0.84} ${half * 1.1 * k} ${-tall * 0.62} ${half * k} ${-tall * 0.42}C${half * 0.92 * k} ${-low} ${half * 0.4 * k} ${-low + 1} 0 ${-low}z`;
  return [trunk(tall * 0.45, 1.6 + level * 0.65), path(drop(1), shade), path(drop(-1), leaf),
    path(`M0 ${-tall}C${half * 0.4} ${-tall * 0.7} ${half * 0.3} ${-tall * 0.4} 0 ${-low}z`, leaf),
    path(`M${-half * 0.3} ${-tall * 0.8}Q${-half * 0.95} ${-tall * 0.56} ${-half * 0.62} ${-tall * 0.4}Q${-half * 0.36} ${-tall * 0.58} ${-half * 0.3} ${-tall * 0.8}z`, light),
    early && dots(spots(tall * 0.8, 5).map(([x, y]) => [x * 0.8, y * 0.95 - 4]), 2.6, early[0])];
}

const birchStem = (tall, wide) => [trunk(tall, wide * 0.85, '#f3f0e8'), [0.12, 0.3, 0.46, 0.64].map((k, i) => stroke(`M${i % 2 ? 0.2 : -wide * 0.42} ${-tall * k}h${wide * 0.4}`, '#4d4a45', 1.5))];

/** Phượng và mai: thân chia nhánh, thấy được giữa các cụm lá. */
const forked = (spread, rise) => (tall, wide) => [trunk(tall * 0.75, wide), stroke(`M0 ${-tall * 0.55}L${-tall * spread} ${-tall * rise}M0 ${-tall * 0.62}L${tall * spread} ${-tall * rise * 1.04}M0 ${-tall * 0.6}L0 ${-tall * rise}`, BARK, Math.max(1.6, wide * 0.55))];
const PUFFS = [[0.03, 0.85, 0.15], [-0.26, 0.68, 0.14], [0.27, 0.63, 0.14], [-0.1, 0.55, 0.11], [0.12, 0.5, 0.1], [-0.34, 0.47, 0.1]];
const blossoms = (tall) => [[0.03, 0.88], [-0.28, 0.7], [0.3, 0.65], [-0.09, 0.56], [0.11, 0.51], [-0.34, 0.48], [-0.19, 0.65], [0.1, 0.81], [0.2, 0.59]].map(([x, y], i) => [
  [0, 72, 144, 216, 288].map((turn) => { const a = ((turn + i * 25) * Math.PI) / 180; return ball(x * tall + 2.5 * Math.sin(a), -y * tall - 2.5 * Math.cos(a), 1.9, '#fff3b8'); }), ball(x * tall, -y * tall, 1.5, '#d9771c')]);

function cactus(level, [leaf, shade, light], { grown }) {
  const tall = HEIGHTS[level] * 0.86;
  const wide = 7 + level * 1.7;
  const arm = (side, low, high, k) => [`M0 ${-tall * low}h${side * wide * 0.8}q${side * wide * 0.35} 0 ${side * wide * 0.35} ${-wide * 0.35}V${-tall * high}`, wide * k];
  const lines = [[`M0 ${-wide / 2}V${-Math.max(wide / 2 + 0.5, tall - wide / 2)}`, wide], level > 2 && arm(-1, 0.34, 0.62, 0.52), level > 3 && arm(1, 0.46, 0.76, 0.48)].filter(Boolean);
  const end = (side, high) => [side * wide * 1.15, -tall * high - wide * 0.3];
  return [lines.map(([d, w]) => svg('g', { transform: 'translate(1.200 .6)' }, stroke(d, shade, w))), lines.map(([d, w]) => stroke(d, leaf, w - 1.2)),
    [-0.2, 0.12].map((x) => level > 0 && stroke(`M${x * wide} ${-wide * 0.35}V${-tall + wide * 0.45}`, light, 1.3)),
    level > 3 && dots([[0.32, 0.3], [-0.36, 0.5], [0.34, 0.62], [-0.3, 0.78]].map(([x, y]) => [x * wide, -y * tall]), 0.9, '#f4f8e6'),
    grown && [[0, -tall - 1], end(-1, 0.62), end(1, 0.76)].map(([x, y]) => [[-3.4, 0, 3.4].map((dx) => ball(x + dx, y - (dx ? 0 : 2), 3.2, '#f56fa1')), ball(x, y, 1.9, '#ffe08a')])];
}

const STALKS = [[0, 1, 0], [-8, 0.84, -4], [8, 0.9, 5], [-15, 0.68, -8], [15, 0.72, 9], [-4, 0.62, -7], [5, 0.58, 8]];
function bamboo(level, [leaf, shade, light], { grown, thirsty }) {
  const tall = HEIGHTS[level];
  if (!level) return [path('M-6 1Q-5 -9 0 -14Q5 -9 6 1z', '#b98d52'), path('M0 -14Q5 -9 6 1H1Q3 -7 0 -14z', '#94693a'), path('M-1.500 -10Q0 -17 3 -18Q3 -12 1 -9z', thirsty ? DRY[0] : leaf)];
  const wide = 2.6 + level * 0.32;
  return STALKS.slice(0, grown ? 7 : Math.min(5, level + 1)).reverse().map(([x, k, lean]) => {
    const h = tall * k;
    const at = (t) => [x + lean * t * t, -h * t];
    const joints = Array.from({ length: Math.floor(h / 11) }, (_, i) => ((i + 1) * 11) / h);
    const [tx, ty] = at(1);
    const twig = (t, side, size, fill) => { const [px, py] = at(t); return path(`M${px} ${py}q${side * size * 0.55} ${-size * 0.42} ${side * size} ${size * 0.16}q${-side * size * 0.55} ${size * 0.12} ${-side * size} ${-size * 0.16}z`, fill); };
    const size = 9 + level * 1.1;
    return [stroke(`M${x} 0Q${x} ${-h * 0.5} ${tx} ${ty}`, thirsty ? shade : '#79a83f', wide),
      joints.map((t) => { const [px, py] = at(t); return stroke(`M${px - wide * 0.42} ${py}h${wide * 0.84}`, '#d8e6a0', 1); }),
      [[1, -1, leaf], [1, 1, light], [0.84, 1, leaf], [0.78, -1, shade], ...(level > 3 ? [[0.62, 1, light], [0.58, -1, leaf]] : [])].map(([t, side, fill]) => twig(t, side, size, fill))];
  });
}

function palm(level, [leaf, shade, light], { grown }) {
  const nuts = level > 4;
  const tall = HEIGHTS[level];
  const [tx, ty] = [tall * 0.03, -tall * 0.72];
  const long = tall * 0.43;
  const wide = 1.6 + level * 0.5;
  const foot = -tall * 0.09; // thân nghiêng, gốc lệch để tán nằm giữa ô
  const frond = (x, y, lift, fill) => path(`M${tx} ${ty}Q${tx + x * long * 0.5} ${ty + (y - lift) * long} ${tx + x * long} ${ty + y * long}Q${tx + x * long * 0.42} ${ty + (y - lift * 0.42) * long} ${tx} ${ty + 3}z`, fill);
  return [path(`M${foot - wide * 1.3} 0Q${foot} ${-tall * 0.4} ${tx - wide * 0.7} ${ty}h${wide * 1.4}Q${foot + wide * 1.9} ${-tall * 0.4} ${foot + wide * 1.3} 0z`, '#a37a50'),
    Array.from({ length: level + 1 }, (_, i) => { const t = (i + 1) / (level + 2); const x = (1 - t) * (1 - t) * (foot - wide * 1.3) + 2 * t * (1 - t) * foot + t * t * (tx - wide * 0.7); return stroke(`M${x + 0.6} ${ty * t}h${wide * 1.3}`, '#7d5835', 1); }),
    [[-0.95, 0.42, 0.75], [1, 0.4, 0.75], [-0.4, 0.62, 0.72], [0.5, 0.62, 0.72]].map(([x, y, lift]) => frond(x, y, lift, shade)),
    [[-1.08, 0.02, 0.6], [1.02, 0.04, 0.6], [-0.7, -0.38, 0.42], [0.72, -0.36, 0.42]].map(([x, y, lift], i) => frond(x, y, lift, i % 2 ? leaf : light)), path(`M${tx} ${ty}q${-long * 0.16} ${-long * 0.42} ${long * 0.12} ${-long * 0.7}q${long * 0.2} ${long * 0.36} ${-long * 0.12} ${long * 0.7}z`, leaf),
    nuts && dots([[-4, 4], [4, 5], [0, 8]].map(([x, y]) => [tx + x, ty + y]), grown ? 4.4 : 3, grown ? '#8b5a2f' : '#9ccc5a'), grown && dots([[-5, 2.5], [3, 3.5]].map(([x, y]) => [tx + x, ty + y]), 1.2, '#c79a66')];
}

function willow(level, [leaf, shade, light], { grown }) {
  const tall = HEIGHTS[level];
  const strand = (x, low, fill, k = 1) => stroke(`M${x * tall * 0.82} ${-tall * 0.72}Q${x * tall * 1.08} ${-tall * 0.6} ${x * tall} ${-tall * low}`, fill, tall * 0.095 * k);
  const tips = [[-0.36, 0.2], [-0.13, 0.17], [0.1, 0.21], [0.35, 0.18]];
  return [trunk(tall * 0.6, 1.8 + level * 0.8),
    [[-0.3, 0.3], [-0.06, 0.32], [0.18, 0.28], [0.3, 0.34]].map(([x, low]) => strand(x, low, shade)),
    svg('ellipse', { cx: 1, cy: -tall * 0.73 + 2, rx: tall * 0.35, ry: tall * 0.25, fill: shade }), svg('ellipse', { cx: 0, cy: -tall * 0.75, rx: tall * 0.34, ry: tall * 0.24, fill: leaf }),
    tips.map(([x, low]) => strand(x, low, leaf)), [[-0.24, 0.27], [0.01, 0.25], [0.24, 0.3]].map(([x, low]) => strand(x, low, light, 0.62)),
    svg('ellipse', { cx: -tall * 0.12, cy: -tall * 0.85, rx: tall * 0.12, ry: tall * 0.07, fill: light }),
    grown && dots([...tips, [-0.24, 0.34], [0.01, 0.33], [0.24, 0.38], [-0.3, 0.5], [0.12, 0.47], [0.33, 0.46], [-0.1, 0.55]].map(([x, y]) => [x * tall, -y * tall]), 2.1, '#fff6c9')];
}

function mushroom(level, [cap, shade, light], { grown }) {
  const one = (x, h, k) => {
    const half = h * 0.46;
    const low = -h * 0.5;
    const dome = (dx, w) => `M${x - w} ${low}Q${x - w} ${-h} ${x + dx} ${-h}Q${x + w} ${-h} ${x + w} ${low}Q${x} ${low + h * 0.13} ${x - w} ${low}z`;
    return [path(`M${x - h * 0.13} 0Q${x - h * 0.09} ${-h * 0.3} ${x - h * 0.12} ${low}h${h * 0.24}Q${x + h * 0.09} ${-h * 0.3} ${x + h * 0.15} 0Q${x} ${h * 0.05} ${x - h * 0.13} 0z`, '#f4e6cc'), path(`M${x + h * 0.03} 0Q${x + h * 0.02} ${-h * 0.3} ${x + h * 0.04} ${low}h${h * 0.08}Q${x + h * 0.09} ${-h * 0.3} ${x + h * 0.15} 0z`, '#dcc8a4'),
      path(dome(0, half), shade), path(`M${x - half} ${low}Q${x - half} ${-h} ${x} ${-h}Q${x + half * 0.72} ${-h * 0.98} ${x + half * 0.66} ${low + h * 0.04}Q${x} ${low + h * 0.12} ${x - half} ${low}z`, cap),
      path(`M${x - half * 0.78} ${low - h * 0.12}Q${x - half * 0.72} ${-h * 0.88} ${x - half * 0.2} ${-h * 0.94}Q${x - half * 0.62} ${-h * 0.78} ${x - half * 0.78} ${low - h * 0.12}z`, light),
      [[-0.16, 0.72, 0.075], [0.1, 0.84, 0.06], [0.2, 0.62, 0.07], [-0.02, 0.6, 0.05], [-0.34, 0.58, 0.045]].slice(0, k).map(([dx, y, r]) => ball(x + dx * h, -y * h, r * h, '#fff8ee'))];
  };
  const tall = HEIGHTS[level] * 0.86;
  return [level > 3 && one(-tall * 0.38, tall * 0.38, 3), one(0, tall, level < 2 ? 3 : 5), level > 4 && one(tall * 0.38, tall * 0.33, 3), grown && one(-tall * 0.16, tall * 0.22, 2)];
}

function crystal(level, [face, shade, light], { grown }) {
  const tall = HEIGHTS[level] * 0.92;
  const shard = (x, h, w, lean) => {
    const top = x + lean * h;
    const [a, b, neck] = [x - w, x + w, -h * 0.74];
    const mid = x + lean * h * 0.7;
    return [path(`M${x} 1L${a} -2L${mid - w} ${neck}L${top} ${-h}L${mid + w * 0.15} ${neck * 0.94}z`, face), path(`M${x} 1L${mid + w * 0.15} ${neck * 0.94}L${top} ${-h}L${mid + w} ${neck}L${b} -2z`, shade), path(`M${mid - w} ${neck}L${top} ${-h}L${mid + w * 0.15} ${neck * 0.94}z`, light)];
  };
  const w = 3.4 + level * 0.95;
  return [level > 1 && shard(-w * 1.5, tall * 0.66, w * 0.72, -0.26), level > 2 && shard(w * 1.5, tall * 0.56, w * 0.7, 0.3), shard(0, tall, w, 0.02),
    level > 3 && shard(-w * 1.1, tall * 0.36, w * 0.6, -0.42), level > 4 && shard(w * 0.95, tall * 0.32, w * 0.56, 0.36), grown && [spark(-20, -70, 6), spark(22, -58, 5), spark(9, -88, 3.5)]];
}

/* Năm giống huyền thoại */

/** Những thứ treo dưới tán. `places`: [lệch ngang, chỗ buộc dây, chỗ treo], tính theo chiều cao cây. */
const hung = (tall, places, color, thing) => places.map(([x, from, to]) => [stroke(`M${x * tall} ${-from * tall}V${-to * tall}`, color, 1.1), thing(x * tall, -to * tall)]);
const cash = (x, y, r = 5) => [ball(x, y, r, '#a8641a'), ball(x - 0.4, y - 0.4, r * 0.8, '#ffe06a'), path(`M${x - r * 0.32} ${y - r * 0.32}h${r * 0.64}v${r * 0.64}h${-r * 0.64}z`, '#8a4f10')];
const lamp = (x, y) => [svg('circle', { cx: x, cy: y, r: 7, fill: '#fff3a8', 'fill-opacity': 0.4 }), ball(x, y, 4, '#ffb93c'), ball(x - 0.6, y - 0.6, 2.2, '#fff6cf')];
/** Huy chương vàng, dải lụa đỏ. */
const award = (x, y) => [path(`M${x - 3} ${y - 9}h6l-1.500 6h-3z`, '#e0404f'), ball(x, y, 5, '#a8641a'), ball(x - 0.3, y - 0.3, 4.1, '#ffd84d'), spark(x, y, 3.2, '#ffffff')];
const LOW = [[-0.34, 0.6, 0.47], [-0.16, 0.6, 0.39], [0.08, 0.58, 0.45], [0.24, 0.62, 0.38], [0.38, 0.6, 0.5]];

function blaze(level, [leaf, shade, light], { grown }) {
  const tall = HEIGHTS[level];
  const foot = tall * 0.18; // phần thân trơ ra dưới tán lửa
  const h = tall - foot;
  const tongue = (x, high, wide, lean, fill) => path(`M${x} ${-foot}C${x - wide} ${-foot - high * 0.06} ${x - wide * 1.2} ${-foot - high * 0.42} ${x - wide * 0.4 + lean * 0.4} ${-foot - high * 0.66}Q${x + lean * 0.6} ${-foot - high * 0.8} ${x + lean} ${-foot - high}Q${x + wide * 0.4 + lean} ${-foot - high * 0.72} ${x + wide * 0.85} ${-foot - high * 0.46}Q${x + wide * 1.15} ${-foot - high * 0.1} ${x} ${-foot}z`, fill);
  const bark = '#5c2c2a';
  return [tongue(-h * 0.2, h * 0.68, h * 0.22, -h * 0.12, shade), tongue(h * 0.22, h * 0.74, h * 0.22, h * 0.12, shade), tongue(0, h, h * 0.38, h * 0.04, shade),
    tongue(-h * 0.14, h * 0.52, h * 0.16, -h * 0.08, leaf), tongue(h * 0.17, h * 0.56, h * 0.16, h * 0.08, leaf), tongue(0, h * 0.8, h * 0.28, h * 0.02, leaf), tongue(0, h * 0.54, h * 0.18, 0, light),
    trunk(foot + h * 0.3, 1.8 + level * 0.75, bark), stroke(`M0 ${-foot - h * 0.1}L${-h * 0.16} ${-foot - h * 0.32}M0 ${-foot - h * 0.16}L${h * 0.17} ${-foot - h * 0.38}`, bark, Math.max(1.4, level * 0.55)),
    grown && [spark(-26, -72, 5, '#ffd84d'), spark(27, -64, 4.5, '#ffd84d'), spark(-31, -44, 3.5, '#ff8a2e'), spark(32, -38, 3.5, '#ff8a2e'), spark(16, -87, 3.5, '#ffd84d')]];
}

/** Tán trời đêm: trăng khuyết, các vì sao và một ngôi sao băng. */
const heavens = (tall) => [spots(tall, 8).map(([x, y], i) => spark(x, y, i % 3 ? 3.4 : 5, i % 2 ? '#ffffff' : '#ffe88a')), ball(-tall * 0.08, -tall * 0.72, 6, '#ffe08a'), ball(-tall * 0.05, -tall * 0.745, 5, '#4a3dae'),
  stroke(`M${tall * 0.44} ${-tall * 0.98}L${tall * 0.3} ${-tall * 0.84}`, '#c9b8ff', 2.4), spark(tall * 0.28, -tall * 0.82, 6, '#ffe88a')];

const KELP = [[0, 1, 1], [-0.17, 0.78, -1], [0.18, 0.86, -1], [-0.31, 0.54, 1], [0.32, 0.6, 1]]; // [lệch ngang, cao, uốn về phía nào]
function kelp(level, [leaf, shade, light], { grown, thirsty }) {
  const tall = HEIGHTS[level];
  const wide = 1.8 + level * 0.45;
  const size = 6 + level * 1.3;
  const fish = (x, y, side, fill) => [path(`M${x - side * 4} ${y}l${-side * 5} -4v8z`, fill), svg('ellipse', { cx: x, cy: y, rx: 6, ry: 4, fill }), ball(x + side * 3, y - 1, 1.1, '#14172b')];
  return [KELP.slice(0, Math.min(5, level)).reverse().map(([at, k, side]) => {
    const [x, h] = [at * tall, tall * k];
    const point = (t) => [x + side * h * (0.6 * (1 - t) ** 2 * t - 0.6 * (1 - t) * t * t + 0.08 * t ** 3), -h * (0.9 * (1 - t) ** 2 * t + 1.86 * (1 - t) * t * t + t ** 3)];
    const count = Math.max(3, Math.floor(h / 9));
    const steps = Array.from({ length: count }, (_, i) => (i + 1) / count);
    return [stroke(`M${x} 0C${x + side * h * 0.2} ${-h * 0.3} ${x - side * h * 0.2} ${-h * 0.62} ${x + side * h * 0.08} ${-h}`, shade, wide), steps.map((t, i) => { const [px, py] = point(t); return blade(px, py + 2, i % 2 ? 1 : -1, size * (1.1 - t * 0.35), i % 3 ? leaf : light); })];
  }), level > 3 && !thirsty && [[-24, 0.8], [26, 0.92], [12, 1.04], [-12, 0.98]].map(([x, y], i) => svg('circle', { cx: x, cy: -y * tall, r: 2 + (i % 2), fill: '#dff8ff', stroke: '#6cc6e0', 'stroke-width': 1 })),
    grown && [fish(-27, -52, 1, '#ff8a5c'), fish(28, -34, -1, '#ffc93c')]];
}

/** Tán trắng vàng của cây vinh danh: huy chương treo dưới, một ngôi sao lớn trên ngọn. */
const honours = (tall) => [hung(tall, LOW, '#c2923a', award), spots(tall, 6).map(([x, y], i) => spark(x, y, i % 2 ? 3 : 4.4, i % 2 ? '#ffffff' : '#ffc93c')), spark(0, -tall * 1.02, 11, '#d9951c'), spark(0, -tall * 1.02, 8.5, '#ffe06a')];

/** Mỗi giống: màu lá, màu khi trưởng thành nếu có, và cách vẽ. `own`: có hình riêng từ mức 0, không dùng mầm chung. */
const SPECIES = {
  oak: { leaf: GREEN, draw: leafy(ROUND, { extra: (tall) => dots(spots(tall, 8), 3, '#f2713f') }) },
  pine: { leaf: ['#3c9079', '#2b705d', '#5fb39b'], draw: pine },
  cherry: { leaf: GREEN, ripe: ['#f3a3c1', '#dc7fa3', '#fbcbdc'], draw: leafy(WIDE, { extra: (tall) => dots(spots(tall, 7), 2.4, '#fff4f8') }) },
  maple: { leaf: ['#77ad48', '#5b8d33', '#9bcb6c'], ripe: ['#ec8038', '#c95f22', '#f9a860'], draw: maple },
  birch: { leaf: ['#a3c652', '#7fa338', '#c6df80'], ripe: ['#f4c542', '#d79d20', '#fbe08c'], draw: leafy(SLIM, { stem: birchStem }) },
  cactus: { leaf: ['#57a35e', '#3c7f44', '#8ac98a'], draw: cactus, own: true },
  bamboo: { leaf: ['#6fae45', '#4f8a30', '#9bd06a'], draw: bamboo, own: true },
  palm: { leaf: ['#4caa5b', '#338345', '#7cc97b'], draw: palm },
  willow: { leaf: ['#8dbe60', '#699a42', '#b6dc88'], draw: willow },
  phuong: { leaf: ['#5cab55', '#41873f', '#86ca78'], ripe: ['#ec4b3a', '#bf3126', '#ff8a72'], draw: leafy(FLAT, { stem: forked(0.42, 1.38) }) },
  mai: { leaf: ['#7db24a', '#5c8f33', '#a6d272'], ripe: ['#f8cd36', '#d9a51b', '#fde58a'], draw: leafy(PUFFS, { stem: forked(0.46, 1.25), extra: blossoms }) },
  mushroom: { leaf: ['#e5503f', '#b53428', '#f58d78'], draw: mushroom, own: true },
  noel: { leaf: ['#2f9159', '#1f6e41', '#57b67d'], draw: noel },
  crystal: { leaf: ['#7cc8f3', '#4a92d6', '#c9eeff'], ripe: ['#b497f7', '#8662da', '#e6daff'], draw: crystal, own: true },
  'dragon-tree': { leaf: ['#a9b84a', '#84922f', '#cfdc7c'], ripe: ['#ffcb3d', '#d9951c', '#ffee9e'], draw: leafy(FLAT, { stem: forked(0.42, 1.38), extra: (tall) => hung(tall, LOW, '#c2353f', cash) }) },
  'phoenix-tree': { leaf: ['#ff9a4a', '#e0602c', '#ffd27a'], ripe: ['#ff7a2e', '#d6321f', '#ffd84d'], draw: blaze },
  'galaxy-tree': { leaf: ['#7f72dc', '#5a4bb4', '#aea3f5'], ripe: ['#4a3dae', '#2d2478', '#7462dc'], draw: leafy(ROUND, { bark: '#3d3470', extra: heavens }) },
  'ocean-tree': { leaf: ['#2fae9a', '#1d7d74', '#7be0c6'], draw: kelp },
  'fairy-tree': { leaf: ['#62c795', '#3f9d74', '#a2ecc4'], ripe: ['#7fe8b8', '#46b98a', '#d6ffe8'], draw: leafy(WIDE, { bark: '#a88f78', extra: (tall) => [hung(tall, LOW, '#8a6f55', lamp), spark(-tall * 0.42, -tall * 0.82, 4, '#fff7a8'), spark(tall * 0.42, -tall * 0.86, 4.5, '#fff7a8'), spark(tall * 0.05, -tall * 1, 4, '#fff7a8')] }) },
  'perfect-tree': { leaf: ['#c9cf6a', '#a3a845', '#ecefa8'], ripe: ['#ffe9a3', '#e6b84a', '#fffbe8'], draw: leafy(ROUND, { bark: '#8a6a3c', extra: honours }) },
};

const shadow = (level) => svg('ellipse', { cx: 3, cy: 1, rx: 6 + level * 3.4, ry: 2.6 + level * 1.3, fill: '#143214', 'fill-opacity': 0.2 });
/** Các nét của một cây, kể cả bóng dưới gốc. Giống lạ (từ bản sao lưu của bản mới hơn) thì vẽ như cây sồi. */
export function treeParts(species, level, thirsty = false) {
  const { leaf, ripe, draw, own } = SPECIES[species] ?? SPECIES.oak;
  const grown = level === TREE_LEVELS;
  const colors = thirsty ? DRY : (grown && ripe) || leaf;
  const early = level === TREE_LEVELS - 1 && !thirsty && ripe; // một mức nữa là đổi màu
  return [shadow(level), level < 2 && !own ? sprout(level, colors) : draw(level, colors, { grown, thirsty, early })];
}

/** Cây của bộ huyền thoại nào, hoặc false. Cây đang khát thì đứng im. */
export const magicOf = (species, thirsty) => !thirsty && species?.endsWith('-tree') && canMove() && species.slice(0, -5);
/** Tán cây ở mức `level`: [mép trái, đỉnh, rộng, cao], tính từ gốc cây. */
const crownOf = (level) => { const tall = HEIGHTS[level]; return [-tall * 0.44, -tall * 1.04, tall * 0.88, tall * 0.98]; };
/** Các hạt của một cây huyền thoại, vẽ lên canvas điểm ảnh. Gốc cây nằm ở `x`, `y`, `k`: số điểm ảnh cho một đơn vị của hình. */
export function treeMotes(ctx, set, t, level, x, y, k, seed = 0) {
  const R = brush(ctx);
  const [left, top, w, h] = crownOf(level).map((n) => Math.round(n * k));
  swarm((i, j, a, b, c) => R(Math.round(x) + left + i, Math.round(y) + top + j, a, b, c), set, t, w, h, { n: 3 + level, seed });
}
/** Bản hình vẽ mịn của cây huyền thoại: cả cây đung đưa và có những đốm sáng bay lên, chuyển động nằm trong css/style.css. */
const MOTES = { dragon: '#ffc93c', phoenix: '#ff8a2e', galaxy: '#a78bf0', ocean: '#7fd3ea', fairy: '#f5d94e', perfect: '#ffd23f' };
export function magicTree(set, level, parts) {
  const [left, top, w, h] = crownOf(level);
  const spots = [[0.1, 0.5, 0], [0.88, 0.62, 1.1], [0.3, 0.12, 2], [0.7, 0.28, 0.6], [0.5, 0.75, 1.6], [0.98, 0.2, 2.5]].slice(0, 2 + level);
  return svg('g', { class: 'magic' }, svg('g', { class: 'swaying' }, parts), spots.map(([x, y, late]) => svg('circle', { class: 'mote', cx: left + x * w, cy: top + y * h, r: 1.4 + level * 0.2, fill: MOTES[set], style: `animation-delay:-${late}s` })));
}

/** Một cây đứng riêng. Mọi mức cùng một tỉ lệ, trừ khi `near`: cây nhỏ được phóng lên cho dễ thấy. */
export function treePicture(species, level, { thirsty = false, near = false, label } = {}) {
  const attrs = { class: 'tree', ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }) };
  const [magic, parts] = [magicOf(species, thirsty), treeParts(species, level, thirsty)];
  const box = near ? [-HEIGHTS[level] * 0.4 - 10, -HEIGHTS[level] - 4, HEIGHTS[level] * 0.8 + 20, HEIGHTS[level] + 14] : [-44, -96, 88, 108];
  const picture = (inside) => svg('svg', { ...attrs, viewBox: box.join(' ') }, inside);
  if (!inGame()) return picture(magic ? magicTree(magic, level, parts) : parts);
  const k = 72 / box[2]; // canvas của cây cử động rộng 72 điểm ảnh
  const live = magic && ((ctx, small, t) => {
    // Từng hàng điểm ảnh lệch dần về phía ngọn, nên cây đung đưa mà gốc vẫn đứng yên.
    for (let y = 0; y < small.height; y++) ctx.drawImage(small, 0, y, small.width, 1, Math.round(Math.sin((t - STILL) * 1.7) * 2.6 * (1 - y / small.height) ** 1.3), y * 2, small.width * 2, 2);
    treeMotes(ctx, magic, t, level, -box[0] * k, -box[1] * k, k);
  });
  const dots = pixelated(`tree-${species}-${level}-${thirsty}-${near}`, picture(parts), { width: 36, live });
  for (const [key, value] of Object.entries(attrs)) dots.setAttribute(key, value);
  return dots;
}
