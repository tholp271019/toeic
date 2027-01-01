// Cảnh TOEIC Town kiểu máy chơi game cầm tay: nét viền rõ, mảng màu sạch, ít hoa văn. Chỉ là phần đứng yên, vẽ một lần; phần cử động ở js/town-draw.js, người ở js/town-people.js.
// Mọi số ở đây tính theo điểm ảnh nhỏ: một ô là 32, gấp đôi số điểm ảnh của bản đồ. `P(x, y, rộng, cao, màu)`: hàm tô.
import { SIZE, ground } from './town-map.js';

export const FINE = 32;
export const LINE = '#38305a'; // màu nét viền
const [CREAM, WHITE, GOLD, WOOD] = ['#fff3dc', '#ffffff', '#ffd23f', '#cf9560'];
const { round, sqrt, floor, abs, min, max } = Math;

/* ---------- Nét vẽ dùng chung ---------- */

const mix = (a, b, k) => { const [p, q] = [a, b].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))); return `#${p.map((v, i) => round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; };
/** Màu sáng lên (k dương, ngả vàng) hoặc tối đi (k âm, ngả tím). */
export const tone = (c, k) => (k > 0 ? mix(c, '#fff4cc', k) : mix(c, '#1c1e4c', -k));
/** Số cố định từ 0 tới 1 cho mỗi chỗ, để lần nào vẽ cũng như nhau. */
const luck = (x, y = 0, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - floor(v); };
/** Hình chữ nhật bo góc `r`. */
export const pill = (P, x, y, w, h, r, c) => { for (let j = 0; j < h; j++) { const e = min(j, h - 1 - j); const k = e < r ? round(r - sqrt(r * r - (r - e - 0.5) ** 2)) : 0; P(x + k, y + j, w - k * 2, 1, c); } };
/** Hình bầu dục, `cx` và `cy` là tâm. */
export const oval = (P, cx, cy, rx, ry, c) => { for (let j = -ry; j < ry; j++) { const k = round(rx * sqrt(1 - ((j + 0.5) / ry) ** 2)); if (k) P(cx - k, cy + j, k * 2, 1, c); } };
/** Khối có viền: viền ngoài rồi tới màu bên trong. */
const block = (P, x, y, w, h, r, c, t = 2) => { pill(P, x, y, w, h, r, LINE); pill(P, x + t, y + t, w - t * 2, h - t * 2, max(1, r - t), c); };
const star = (P, x, y, c) => { P(x + 4, y, 2, 3, c); P(x, y + 3, 10, 2, c); P(x + 2, y + 5, 6, 2, c); P(x + 1, y + 7, 3, 2, c); P(x + 6, y + 7, 3, 2, c); };

/* ---------- Đất ---------- */

const kindAt = (x, y) => ground[y]?.[x];
function under(x, y) {
  const kind = kindAt(x, y);
  if (kind === 'gate') return 'road';
  if (kind !== 'fence') return kind;
  return y > 12 && x === 12 ? 'tarmac' : 'grass';
}
const isGreen = (x, y) => ['grass', 'garden'].includes(under(x, y) ?? 'grass');
const SIDES = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const PETALS = ['#ff7f8f', '#ffe066', '#ffffff', '#c9a6ff'];

function paintGreen(P, x, y, px, py, snow) {
  const garden = under(x, y) === 'garden';
  const [base, blade, light] = snow ? ['#eef5fb', '#cfdfee', WHITE] : garden ? ['#93db7c', '#66c062', '#c2f0a4'] : ['#82d273', '#5cb95c', '#b0ec95'];
  P(px, py, FINE, FINE, base);
  for (const [i, j] of [[5, 7], [21, 23]]) if (luck(x, y, i) > (snow ? 0.75 : 0.45)) { P(px + i, py + j, 2, 4, blade); P(px + i + 3, py + j - 2, 2, 6, blade); P(px + i + 6, py + j, 2, 4, blade); P(px + i, py + j + 4, 8, 1, blade); P(px + i + 3, py + j - 2, 1, 3, light); }
  if (!snow && luck(x, y, 9) > (garden ? 0.72 : 0.87)) for (const [i, j] of [[8, 14], [19, 8], [14, 22]]) { const c = PETALS[floor(luck(y, x) * 4)]; P(px + i, py + j, 6, 2, c); P(px + i + 2, py + j - 2, 2, 6, c); P(px + i + 2, py + j, 2, 2, c === GOLD ? WHITE : '#ffb13d'); P(px + i + 2, py + j + 4, 2, 3, '#3f9b52'); }
}
/** Cả mặt đất: cỏ, sân, đường, sân đỗ máy bay, hồ nước, rồi viền và bo góc chỗ hai loại đất gặp nhau. `snow`: tuyết phủ. */
export function paintGround(P, { snow = false } = {}) {
  const each = (run) => { for (let y = 0; y < SIZE.h; y++) for (let x = 0; x < SIZE.w; x++) run(x, y, under(x, y), x * FINE, y * FINE); };
  each((x, y, kind, px, py) => {
    if (isGreen(x, y)) return paintGreen(P, x, y, px, py, snow);
    P(px, py, FINE, FINE, { plaza: '#f3e2ae', road: '#949cb2', tarmac: '#b3bccb', water: '#58b4ee' }[kind]);
    if (kind === 'plaza') for (let i = 0; i < 3; i++) { const [a, b] = [4 + floor(luck(x, y, i) * 22), 6 + floor(luck(y, x, i) * 20)]; P(px + a, py + b, 4, 2, snow ? WHITE : '#dcc383'); P(px + a, py + b - 1, 3, 1, '#fdf4cf'); }
    if (kind === 'tarmac') { P(px + 31, py, 1, FINE, '#a5afc0'); P(px, py + 31, FINE, 1, '#a5afc0'); }
  });
  // Vạch vàng dẫn máy bay vào chỗ đỗ.
  for (let i = 0; i < 9; i++) P(2 * FINE + i * FINE, 18 * FINE + 8, 20, 3, '#ffd95e');
  const corner = snow ? '#eef5fb' : '#82d273';
  each((x, y, kind, px, py) => {
    if (isGreen(x, y)) return;
    for (const [dx, dy] of SIDES) {
      const next = under(x + dx, y + dy) ?? 'grass';
      if (next === kind) continue;
      const put = (from, thick, c) => (dy ? P(px, dy < 0 ? py + from : py + FINE - from - thick, FINE, thick, c) : P(dx < 0 ? px + from : px + FINE - from - thick, py, thick, FINE, c));
      if (kind === 'road') { put(0, 2, '#6d7489'); put(2, 4, '#f2f4f8'); put(6, 1, '#b9c0d0'); }
      else if (kind === 'water') { put(0, 3, '#d9c08a'); put(3, 3, dy < 0 ? '#3a86c4' : '#c9ecff'); }
      else if (kind === 'tarmac') { put(0, 2, '#7f889c'); put(2, 2, '#e4e8f0'); }
      else { put(0, 2, '#b89a58'); put(2, 2, '#e0c88b'); }
    }
  });
  each((x, y, kind, px, py) => {
    if (isGreen(x, y) || kind === 'road') return;
    const [r, line] = [kind === 'water' ? 14 : 10, { plaza: '#b89a58', water: '#d9c08a', tarmac: '#7f889c' }[kind]];
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) if (isGreen(x + dx, y) && isGreen(x, y + dy)) for (let j = 0; j < r; j++) {
      const n = round(r - sqrt(r * r - (r - j - 0.5) ** 2));
      const [row, wide] = [dy < 0 ? py + j : py + 31 - j, max(kind === 'water' ? 2 : 1, round((r - j) / 4))];
      P(dx < 0 ? px : px + FINE - n, row, n, 1, corner); P(dx < 0 ? px + n : px + FINE - n - wide, row, wide, 1, line);
    }
  });
}
/** Vạch giữa đường và vạch qua đường ở bốn phía ngã tư. */
export function paintRoads(P) {
  const [dash, stripe] = ['#f3ead0', '#f7f8fb'];
  for (let y = 1; y < 21; y++) if (y % 2 && (y < 9 || y > 12)) P(14 * FINE - 2, y * FINE + 8, 4, 16, dash);
  for (let x = 1; x < 41; x++) if (x % 2 && (x < 12 || x > 15)) P(x * FINE + 8, 11 * FINE - 2, 16, 4, dash);
  for (let i = 0; i < 5; i++) {
    for (const y of [9 * FINE + 8, 12 * FINE + 6]) P(13 * FINE + 4 + i * 12, y, 6, 18, stripe);
    for (const x of [12 * FINE + 6, 15 * FINE + 8]) P(x, 10 * FINE + 4 + i * 12, 18, 6, stripe);
  }
}
export function paintFences(P, snow) {
  const joins = (i, j) => ['fence', 'gate'].includes(kindAt(i, j));
  for (let y = 0; y < SIZE.h; y++) for (let x = 0; x < SIZE.w; x++) {
    if (kindAt(x, y) !== 'fence') continue;
    const [px, py] = [x * FINE, y * FINE];
    const post = (i, j) => { block(P, px + i, py + j, 10, 24, 3, WOOD); P(px + i + 2, py + j + 2, 2, 19, '#e8b98a'); if (snow) pill(P, px + i, py + j - 2, 10, 5, 2, WHITE); };
    if (joins(x, y - 1) || joins(x, y + 1)) { P(px + 11, py, 10, FINE, LINE); P(px + 13, py, 6, FINE, WOOD); P(px + 13, py, 2, FINE, '#e8b98a'); }
    if (joins(x - 1, y) || joins(x + 1, y)) {
      const [from, wide] = [joins(x - 1, y) ? 0 : 14, joins(x - 1, y) && joins(x + 1, y) ? FINE : 18];
      for (const j of [10, 20]) { P(px + from, py + j, wide, 7, LINE); P(px + from, py + j + 2, wide, 3, WOOD); P(px + from, py + j + 2, wide, 1, '#e8b98a'); if (snow) P(px + from, py + j - 1, wide, 3, WHITE); }
    }
    post(11, 5);
  }
}
/** Bóng đổ. `P` tô lên một lớp riêng, lớp đó đè lên đất một lần nên chỗ bóng chồng nhau không đậm lên. */
export function paintShades(P, { buildings, props, trees, spots }) {
  const c = '#141a4a';
  for (const b of buildings) {
    const [x, y, w, h] = [b.x, b.y, b.w, b.h].map((v) => v * FINE);
    const from = round(y + h * 0.45);
    for (let i = 0; i < 9; i++) P(x + w, from + i, i + 1, 1, c);
    P(x + w, from + 9, 9, y + h + 6 - from - 9, c); P(x + 6, y + h, w + 3, 6, c);
  }
  for (const [x, y] of trees) oval(P, x * FINE + 19, y * FINE + 30, 14, 4, c);
  for (const { kind, x, y, w, h } of props) oval(P, x * FINE + w * 16 + 3, (y + h) * FINE - 3, kind === 'lamp' ? 8 : kind === 'fountain' ? 33 : w * 15, 3, c);
  for (const { x, y } of spots) oval(P, x * FINE + 18, y * FINE + 30, 14, 3, c);
}

/* ---------- Cây ---------- */

const PINE = ['#1d5744', '#2f8a55', '#52b45c', '#9fe07c'];
const ROUND = ['#24613f', '#3b9a4f', '#66c45c', '#b4ea84'];
const TWIGS = [[-7, -12], [7, -15], [-2, -21], [9, -24], [-10, -23], [3, -30], [-4, -34], [1, -10], [-1, -27]];
/**
 * `cx`: giữa, `by`: chân. `round`: tán tròn, không thì là cây thông ba tầng. Ngày lễ có thêm `leaf`: ba màu lá, `dots`: hoa, `bulbs`: đèn, `snow`: phủ tuyết, xem ART trong js/town-fest-draw.js.
 * `bulb(x, y, màu)`: nhận chỗ của các bóng đèn. `n`: cây thứ mấy.
 */
export function paintTree(P, cx, by, { round: ball = false, leaf, dots, bulbs, snow, n = 0 } = {}, bulb = () => {}) {
  pill(P, cx - 5, by - 9, 10, 9, 2, '#4b2f3a'); P(cx - 3, by - 9, 6, 8, '#a86b42'); P(cx - 3, by - 9, 2, 8, WOOD);
  const [edge, dark, body, light] = leaf ? [tone(leaf[0], -0.4), leaf[0], leaf[1], leaf[2]] : ball ? ROUND : PINE;
  if (ball) {
    oval(P, cx, by - 22, 15, 14, edge); oval(P, cx, by - 23, 13, 12, dark); oval(P, cx - 1, by - 25, 11, 9, body); oval(P, cx - 4, by - 29, 6, 3, light); P(cx + 5, by - 20, 4, 2, light); P(cx - 8, by - 19, 3, 2, light);
    if (snow) { oval(P, cx - 1, by - 32, 10, 4, WHITE); P(cx - 9, by - 23, 6, 3, WHITE); }
  } else for (const [j, rx, ry] of [[-14, 15, 9], [-23, 13, 9], [-32, 9, 8]]) {
    oval(P, cx, by + j, rx, ry, edge); oval(P, cx, by + j - 1, rx - 2, ry - 2, dark); oval(P, cx - 1, by + j - 2, rx - 4, ry - 4, body);
    if (snow) { oval(P, cx - 1, by + j - ry + 4, round(rx * 0.72), 3, WHITE); P(cx + round(rx * 0.3), by + j, 5, 2, '#dcebf7'); } else oval(P, cx - 3, by + j - 4, round(rx * 0.45), 2, light);
  }
  if (dots) TWIGS.forEach(([i, j], k) => { const c = dots[(k + n) % dots.length]; P(cx + i - 2, by + j, 5, 1, c); P(cx + i - 1, by + j - 1, 3, 3, c); P(cx + i, by + j - 2, 1, 5, c); P(cx + i, by + j, 1, 1, '#fff6c9'); });
  if (bulbs) TWIGS.filter((_, k) => (k + n) % 2).forEach(([i, j], k) => { P(cx + i, by + j, 2, 2, bulbs[k % bulbs.length]); bulb((cx + i) / 2, (by + j) / 2, bulbs[k % bulbs.length]); });
}
/** Bụi cây thấp hai bên chân nhà. */
function paintBush(P, x, y, snow) {
  pill(P, x, y - 10, 24, 14, 6, '#1d5744'); pill(P, x + 2, y - 8, 20, 10, 5, '#2f8a55'); pill(P, x + 3, y - 8, 17, 6, 3, snow ? WHITE : '#52b45c'); if (!snow) P(x + 6, y - 7, 6, 2, '#9fe07c');
}

/* ---------- Nhà ---------- */

/** Mái cao bao nhiêu, và mép dưới của mái nằm ở đâu so với nóc nhà. */
const roofOf = (b) => { const high = round(b.h * FINE * 0.44); return [high, high + 6]; };
/** Mép dưới của mái, theo điểm ảnh của bản đồ, để treo đèn và dây cờ. */
export const eaveOf = (b) => (b.y * FINE + roofOf(b)[0] + 2) / 2;
const EMBLEM = {
  bistro(P, x, y) { P(x - 7, y - 3, 12, 8, WHITE); P(x - 5, y + 5, 8, 2, WHITE); P(x + 5, y - 1, 3, 2, WHITE); P(x + 7, y + 1, 2, 2, WHITE); P(x + 5, y + 3, 3, 2, WHITE); for (const i of [-5, -1, 3]) P(x + i, y - 8, 1, 3, WHITE); },
  terminal(P, x, y) { P(x - 9, y - 1, 18, 4, WHITE); P(x + 9, y, 2, 2, WHITE); P(x - 10, y - 6, 3, 6, WHITE); for (let i = 0; i < 6; i++) { P(x - 1 - i, y + 2 + i, 5, 1, WHITE); P(x - 1 - i, y - 2 - i, 5, 1, WHITE); } },
  hotel(P, x, y) { for (const i of [-17, -5, 7]) star(P, x + i, y - 4, GOLD); },
  bank(P, x, y) { oval(P, x, y, 9, 9, LINE); oval(P, x, y, 7, 7, GOLD); oval(P, x - 1, y - 1, 5, 5, '#ffe58a'); P(x - 1, y - 5, 2, 10, '#b8801a'); P(x - 3, y - 3, 6, 2, '#b8801a'); P(x - 3, y + 1, 6, 2, '#b8801a'); },
  hospital(P, x, y) { oval(P, x, y, 10, 10, LINE); oval(P, x, y, 8, 8, WHITE); P(x - 2, y - 6, 4, 12, '#f0584a'); P(x - 6, y - 2, 12, 4, '#f0584a'); },
  office(P, x, y) { oval(P, x, y, 9, 9, LINE); oval(P, x, y, 7, 7, CREAM); P(x - 1, y - 5, 2, 6, LINE); P(x, y, 5, 2, LINE); },
};
const AWNING = { bistro: '#f0584a', hotel: '#35a595' };
/** Các ô cửa sổ, bỏ chừa chỗ cho cửa ra vào: tâm theo chiều ngang. */
const windowsOf = (b) => Array.from({ length: b.w }, (_, i) => i).filter((i) => abs(i - (b.w - 1) / 2) >= 1).map((i) => (b.x + i) * FINE + 16);

/** Cửa hang TOEIC Dungeon: gò đá phủ rêu, miệng hang tối, hai bó đuốc và vài viên pha lê. */
function paintCave(P, b, { panes, signs, snow }) {
  const [x, y, w, h] = [b.x, b.y, b.w, b.h].map((v) => v * FINE);
  const [mid, foot, stone] = [x + w / 2, y + h, b.wall];
  const rock = (cx, cy, rx, ry, c) => { oval(P, cx, cy, rx + 2, ry + 2, LINE); oval(P, cx, cy, rx, ry, c); oval(P, cx - 2, cy - 3, rx - 4, ry - 5, tone(c, 0.16)); };
  rock(x + 22, foot - 26, 22, 24, tone(stone, -0.12)); rock(x + w - 22, foot - 28, 22, 26, tone(stone, -0.12)); rock(mid, y + 42, 40, 38, stone);
  P(x + 4, foot - 22, w - 8, 21, LINE); P(x + 6, foot - 22, w - 12, 19, stone); P(x + 6, foot - 8, w - 12, 5, tone(stone, -0.25));
  // Vết nứt và các mảng sáng.
  for (const [i, j, long] of [[20, 26, 10], [66, 22, 9], [14, 62, 8], [76, 58, 9], [30, 12, 12]]) { P(x + i, y + j, long, 2, tone(stone, -0.34)); P(x + i + 2, y + j + 2, 2, 5, tone(stone, -0.34)); P(x + i + 1, y + j - 3, long - 3, 2, tone(stone, 0.42)); }
  const moss = snow ? WHITE : '#5fb85a';
  for (const [i, j, long] of [[28, 5, 38], [20, 9, 18], [60, 9, 16], [6, 40, 14], [76, 38, 14]]) { pill(P, x + i, y + j, long, 7, 3, moss); for (let k = 2; k < long - 3; k += 6) P(x + i + k, y + j + 6, 3, 3 + (k % 4), snow ? '#dfeaf2' : '#3f9150'); }
  // Miệng hang.
  pill(P, mid - 21, foot - 48, 42, 48, 18, LINE); pill(P, mid - 18, foot - 45, 36, 45, 16, '#2a2145'); pill(P, mid - 13, foot - 38, 26, 38, 12, '#150f26'); P(mid - 18, foot - 10, 36, 10, '#150f26');
  for (const i of [-15, -6, 4, 12]) { P(mid + i, foot - 44, 4, 7, tone(stone, -0.3)); P(mid + i + 1, foot - 37, 2, 4, tone(stone, -0.3)); }
  for (const i of [-7, 4]) { P(mid + i, foot - 22, 4, 4, '#ffd23f'); P(mid + i + 1, foot - 21, 2, 2, '#fff6c8'); } // có ai nhìn ra
  for (let i = 0; i < 3; i++) { P(mid - 17 + i * 2, foot - 8 + i * 3, 34 - i * 4, 2, tone(stone, -0.2)); }
  for (const side of [-1, 1]) { // đuốc
    const tx = mid + side * 30;
    P(tx - 2, foot - 32, 5, 18, LINE); P(tx - 1, foot - 32, 3, 17, WOOD); oval(P, tx, foot - 38, 6, 8, LINE); oval(P, tx, foot - 38, 5, 7, '#ff8a2c'); oval(P, tx, foot - 36, 3, 4, '#ffe066');
    panes.push([tx - 5, foot - 45, 10, 14]);
  }
  for (const [i, c] of [[6, '#7fe0ff'], [84, '#d9a0ff']]) { P(x + i, foot - 14, 8, 13, LINE); P(x + i + 2, foot - 17, 4, 4, LINE); P(x + i + 1, foot - 13, 6, 11, c); P(x + i + 3, foot - 15, 2, 3, c); P(x + i + 2, foot - 12, 2, 7, WHITE); }
  signs.push({ text: b.label, x: mid / 2, y: (y + 24) / 2 });
}

/** Một ngôi nhà. Ghi thêm vào `panes` các ô kính sẽ sáng đèn ban đêm và vào `signs` chỗ của biển tên. */
export function paintHouse(P, b, { panes, signs, snow }) {
  if (b.id === 'cave') return paintCave(P, b, { panes, signs, snow });
  const [x, y, w, h] = [b.x, b.y, b.w, b.h].map((v) => v * FINE);
  const [rh, roof] = roofOf(b);
  const [tower, mid] = [b.id === 'tower', x + w / 2];
  const inset = tower ? 5 : 2;
  const wall = { office: '#fbeed2', terminal: '#e6eef6', bank: '#f3ead6', hospital: '#f4fafa', hotel: '#fbf0dc' }[b.id] ?? tone(b.wall, 0.3);
  // Tường.
  P(x + inset, y + rh - 4, w - inset * 2, h - rh + 4, LINE); P(x + inset + 2, y + rh, w - inset * 2 - 4, h - rh - 2, wall); P(x + w - inset - 10, y + rh, 8, h - rh - 2, tone(wall, -0.1));
  P(x + inset + 2, y + h - 10, w - inset * 2 - 4, 8, tone(wall, -0.2)); P(x + inset + 2, y + h - 11, w - inset * 2 - 4, 1, tone(wall, -0.4));
  // Thứ nhô lên sau mái.
  if (b.id === 'home') { block(P, x + w - 30, y - 14, 16, 24, 1, '#d9705c'); P(x + w - 28, y - 10, 4, 18, '#f09a80'); block(P, x + w - 32, y - 16, 20, 6, 1, snow ? WHITE : CREAM); }
  if (b.id === 'terminal') { // đài kiểm soát
    block(P, x + 34, y - 20, 20, 30, 1, '#dfe6f0'); P(x + 36, y - 18, 5, 26, WHITE); block(P, x + 26, y - 40, 36, 22, 4, '#58a8e8'); P(x + 28, y - 38, 32, 6, '#a5dcfa'); for (const i of [38, 49]) P(x + i, y - 38, 2, 18, LINE); block(P, x + 24, y - 46, 40, 9, 3, snow ? WHITE : b.roof); P(x + 43, y - 56, 2, 11, LINE); P(x + 42, y - 58, 4, 4, '#f0584a'); panes.push([x + 28, y - 36, 32, 14]);
  }
  if (b.id === 'office') { P(x + 30, y - 32, 3, 32, LINE); block(P, x + 32, y - 32, 24, 16, 1, '#58a8e8'); P(x + 34, y - 30, 20, 4, '#a5dcfa'); }
  // Mái: nửa trên sáng, nửa dưới tối dần, vài gờ dọc.
  const r = tower ? 16 : 12;
  pill(P, x - 4, y - 4, w + 8, roof, r, LINE); pill(P, x - 2, y - 2, w + 4, roof - 4, r - 2, b.roof); pill(P, x - 2, y - 2, w + 4, round(roof * 0.45), r - 2, tone(b.roof, 0.24)); pill(P, x + 4, y + 1, w - 8, 4, 2, tone(b.roof, 0.55));
  for (let i = 12; i < w - 4; i += 12) { P(x + i, y + 6, 2, roof - 14, tone(b.roof, -0.22)); P(x + i + 2, y + 6, 1, roof - 14, tone(b.roof, 0.4)); }
  P(x - 2, y + roof - 11, w + 4, 5, tone(b.roof, -0.34)); P(x - 2, y + roof - 12, w + 4, 1, tone(b.roof, 0.45)); P(x + inset + 2, y + rh + 2, w - inset * 2 - 4, 5, tone(wall, -0.3));
  if (snow) { pill(P, x - 4, y - 7, w + 8, 12, r - 6, LINE); pill(P, x - 2, y - 5, w + 4, 11, r - 7, WHITE); for (let i = 4; i < w - 12; i += 14) pill(P, x + i, y + 3, 11, 5 + floor(luck(i, b.x) * 7), 3, WHITE); for (let i = 0; i < w; i += 18) pill(P, x + i, y + roof - 13, 14, 5, 2, '#e9f2fa'); }
  EMBLEM[b.id]?.(P, mid, y + 14);
  // Cửa sổ.
  const shine = (cx, top, wide, high) => { P(cx - wide / 2 + 1, top + 1, wide - 2, high - 2, '#58a8e8'); P(cx - wide / 2 + 1, top + 1, wide - 2, round(high * 0.4), '#8fd0fa'); for (let i = 0; i < 6; i++) P(cx - wide / 2 + 3 + i, top + 8 - i, 4, 1, '#e4f7ff'); panes.push([cx - wide / 2 + 1, top + 1, wide - 2, high - 2]); };
  const casement = (cx, top) => { pill(P, cx - 10, top - 2, 20, 20, 2, LINE); P(cx - 8, top, 16, 16, WHITE); shine(cx, top, 16, 16); P(cx - 1, top + 1, 2, 14, WHITE); P(cx - 11, top + 17, 22, 4, LINE); P(cx - 9, top + 17, 18, 2, WHITE); };
  const glass = (cx, top) => { pill(P, cx - 13, top - 2, 26, 26, 2, LINE); P(cx - 11, top, 22, 22, WHITE); shine(cx, top, 22, 22); };
  const top = y + rh + 14;
  if (tower) casement(mid, y + rh + 10);
  else for (const cx of windowsOf(b)) (['terminal', 'office', 'hospital'].includes(b.id) ? glass : casement)(cx, top);
  if (['home', 'hotel'].includes(b.id)) for (const cx of windowsOf(b)) { block(P, cx - 12, top + 18, 24, 7, 2, WOOD); for (let i = 0; i < 5; i++) { P(cx - 10 + i * 4, top + 14 + (i % 2), 4, 4, '#3f9b52'); P(cx - 9 + i * 4, top + 13 + (i % 2) * 2, 2, 2, PETALS[(i + b.x) % 3]); } }
  if (b.id === 'bank') for (const i of [0, 2, 4, 6]) { const px = x + 4 + (i / 6) * (w - 18); if (abs(px + 5 - mid) < 24) continue; block(P, round(px), y + rh + 4, 10, h - rh - 4, 1, WHITE); P(round(px) + 5, y + rh + 6, 3, h - rh - 8, '#d9d3e2'); block(P, round(px) - 2, y + h - 8, 14, 8, 1, WHITE); block(P, round(px) - 2, y + rh + 1, 14, 7, 1, WHITE); }
  // Cửa ra vào.
  const [dx, foot] = [mid - 15, y + h];
  if (['terminal', 'hospital'].includes(b.id)) { block(P, dx - 6, foot - 36, 42, 36, 2, WHITE); for (const i of [0, 17]) { P(dx - 2 + i, foot - 32, 15, 32, '#8fd0fa'); P(dx - 2 + i, foot - 32, 15, 11, '#c5ecff'); for (let k = 0; k < 6; k++) P(dx + i + k, foot - 16 - k, 3, 1, '#e4f7ff'); } P(dx + 14, foot - 32, 2, 32, LINE); block(P, dx - 10, foot - 42, 50, 9, 3, b.roof); P(dx - 8, foot - 40, 46, 2, tone(b.roof, 0.5)); panes.push([dx - 2, foot - 32, 15, 32], [dx + 15, foot - 32, 15, 32]); }
  else { pill(P, dx - 2, foot - 34, 34, 34, 8, LINE); pill(P, dx, foot - 32, 30, 32, 7, tone(b.door, 0.18)); P(dx, foot - 25, 4, 25, tone(b.door, 0.45)); P(dx + 14, foot - 32, 2, 32, LINE); P(dx + 10, foot - 16, 3, 4, GOLD); P(dx + 17, foot - 16, 3, 4, GOLD); }
  P(dx - 4, foot - 2, 38, 5, LINE); P(dx - 2, foot - 1, 34, 3, CREAM);
  if (AWNING[b.id]) { P(x + 4, y + rh + 1, w - 8, 12, LINE); for (let i = 0, k = 0; i < w - 12; i += 12, k++) { const c = k % 2 ? WHITE : AWNING[b.id]; const wide = min(12, w - 12 - i); P(x + 6 + i, y + rh + 1, wide, 9, c); P(x + 7 + i, y + rh + 10, wide - 2, 2, c); } }
  if (tower) { P(x + 31, y - 32, 3, 30, LINE); block(P, x + 32, y - 32, 22, 14, 0, '#ffcf3f'); P(x + 34, y - 30, 18, 3, '#fff0a0'); }
  else for (const i of [2, w - 28]) paintBush(P, x + i, foot + 2, snow);
  signs.push({ text: b.label, x: mid / 2, y: (y + roof - (tower ? 22 : 30)) / 2 });
}

/* ---------- Đồ vật và bảng ---------- */

export const PAINT_PROP = {
  lamp(P, x, y) { block(P, x + 9, y + 24, 14, 6, 2, '#8a94b8', 1); P(x + 13, y - 8, 6, 33, LINE); P(x + 15, y - 8, 2, 32, '#8a94b8'); pill(P, x + 7, y - 26, 18, 18, 6, LINE); pill(P, x + 9, y - 24, 14, 14, 5, '#ffe690'); P(x + 11, y - 22, 4, 4, WHITE); },
  table(P, x, y) {
    P(x + 14, y + 4, 4, 24, LINE); oval(P, x + 16, y + 23, 11, 6, LINE); oval(P, x + 16, y + 22, 9, 4, '#e8b070');
    const half = (j) => round(sqrt(1 - ((15.5 - j) / 16) ** 2) * 18);
    for (let j = 0; j < 16; j++) P(x + 15 - half(j), y - 10 + j, half(j) * 2 + 2, 1, LINE);
    for (let j = 0; j < 16; j++) for (let n = half(j), i = -n; i < n; i++) P(x + 16 + i, y - 9 + j, 1, 1, floor((i / n + 1) * 2.5) % 2 ? WHITE : i < -n * 0.6 ? '#ff8a78' : '#f0584a');
    P(x - 3, y + 6, 38, 2, LINE);
  },
  bench(P, x, y) { for (const i of [6, 52]) P(x + i, y + 8, 6, 22, LINE); block(P, x + 2, y + 2, 60, 9, 3, WOOD); P(x + 5, y + 4, 54, 2, '#e8b98a'); block(P, x, y + 15, 64, 10, 3, WOOD); P(x + 3, y + 17, 58, 3, '#e8b98a'); },
  plane(P, x, y) {
    block(P, x + 6, y - 2, 22, 34, 5, '#f0584a'); P(x + 10, y + 1, 5, 26, '#ff8a78'); // đuôi đứng
    pill(P, x + 10, y + 16, 146, 32, 14, LINE); pill(P, x + 12, y + 18, 142, 28, 12, WHITE); pill(P, x + 12, y + 35, 141, 11, 9, '#cfd8ea'); P(x + 20, y + 32, 131, 4, '#f0584a');
    for (let i = 0; i < 9; i++) { pill(P, x + 36 + i * 10, y + 22, 7, 8, 2, LINE); P(x + 37 + i * 10, y + 23, 5, 5, '#8fd0fa'); } pill(P, x + 134, y + 20, 17, 11, 4, LINE); P(x + 136, y + 22, 11, 6, '#8fd0fa'); block(P, x + 126, y + 20, 7, 14, 1, '#dfe6f0', 1);
    for (let i = 0; i < 16; i++) { P(x + 62 + i - 2, y + 38 + i, 46 - i, 1, LINE); } for (let i = 0; i < 13; i++) P(x + 64 + i, y + 39 + i, 40 - i, 1, i < 3 ? WHITE : '#aebad2'); block(P, x + 74, y + 47, 22, 10, 4, '#dfe6f0'); block(P, x + 2, y + 24, 26, 8, 3, '#ff8a78'); for (const i of [40, 130]) { P(x + i, y + 46, 3, 8, LINE); oval(P, x + i + 1, y + 56, 5, 5, LINE); P(x + i, y + 55, 3, 2, '#aebad2'); }
  },
  // Phần đá của đài phun nước. Nước vẽ lại từng khung, xem paintWater trong js/town-draw.js.
  fountain(P, x, y) {
    pill(P, x - 1, y + 22, 66, 40, 14, LINE); pill(P, x + 1, y + 24, 62, 36, 12, '#a9b4cc'); pill(P, x + 1, y + 24, 62, 30, 12, '#dfe6f2'); pill(P, x + 6, y + 27, 52, 22, 9, LINE); pill(P, x + 8, y + 29, 48, 18, 7, '#58b4ee'); P(x + 14, y + 30, 36, 2, '#3a86c4');
    P(x + 26, y + 4, 12, 32, LINE); P(x + 28, y + 4, 8, 30, '#c5cfe2'); P(x + 28, y + 4, 3, 30, WHITE); pill(P, x + 16, y - 2, 32, 11, 5, LINE); pill(P, x + 18, y, 28, 7, 3, '#dfe6f2'); block(P, x + 27, y - 12, 10, 12, 3, '#c5cfe2');
  },
};

const LEGS = (P, x, y) => { for (const i of [5, 23]) { P(x + i, y + 10, 5, 21, LINE); P(x + i + 1, y + 10, 2, 20, WOOD); } };
const frame = (P, x, y, c, back) => { LEGS(P, x, y); block(P, x - 3, y - 10, 38, 26, 3, c); P(x + 2, y - 5, 28, 16, back); };
const PAINT_BOARD = {
  bulletin(P, x, y) { frame(P, x, y, WOOD, CREAM); for (const [i, c] of [[4, '#ff9aa8'], [13, '#8fd0fa'], [22, '#ffe066']]) { P(x + i, y - 2, 7, 9, LINE); P(x + i + 1, y - 1, 5, 7, c); } },
  menu(P, x, y) { frame(P, x, y, WOOD, '#2f6a58'); for (const [j, n, c] of [[-2, 18, '#ffe066'], [2, 22, WHITE], [6, 14, WHITE]]) P(x + 5, y + j, n, 2, c); },
  flights(P, x, y) { frame(P, x, y, '#6a7396', '#22264a'); for (let i = 0; i < 4; i++) { P(x + 4, y - 3 + i * 4, 14, 2, '#ffe066'); P(x + 22, y - 3 + i * 4, 6, 2, i ? '#6fe0a0' : '#ff8a78'); } },
  notice(P, x, y) { frame(P, x, y, '#35a595', CREAM); P(x + 5, y - 3, 11, 12, LINE); P(x + 6, y - 2, 9, 10, WHITE); for (const j of [0, 3, 6]) P(x + 8, y + j, 5, 1, '#8a94b8'); P(x + 19, y - 2, 9, 7, '#ffe066'); P(x + 21, y + 7, 6, 2, '#ff9aa8'); },
  daily(P, x, y) { LEGS(P, x, y); block(P, x - 3, y - 16, 38, 32, 4, CREAM); P(x - 1, y - 14, 34, 8, '#f0584a'); P(x - 1, y - 14, 34, 2, '#ff8a78'); for (const i of [5, 23]) block(P, x + i, y - 20, 5, 10, 2, WHITE, 1); P(x + 11, y - 3, 10, 3, LINE); P(x + 18, y, 3, 4, LINE); P(x + 14, y + 4, 5, 3, LINE); P(x + 14, y + 9, 3, 3, LINE); },
  mail(P, x, y) { P(x + 12, y + 14, 8, 17, LINE); P(x + 14, y + 14, 3, 16, WOOD); block(P, x + 2, y - 18, 28, 35, 9, '#f0584a'); pill(P, x + 5, y - 15, 21, 6, 3, '#ff8a78'); P(x + 8, y - 5, 16, 4, LINE); block(P, x + 7, y + 2, 18, 11, 2, CREAM, 1); for (let i = 0; i < 5; i++) { P(x + 9 + i, y + 4 + i, 2, 1, '#f0584a'); P(x + 21 - i, y + 4 + i, 2, 1, '#f0584a'); } P(x + 30, y - 10, 3, 14, LINE); P(x + 30, y - 10, 7, 6, GOLD); },
};
export const hasBoard = (id) => Boolean(PAINT_BOARD[id]);
export const paintBoard = (P, id, x, y) => PAINT_BOARD[id](P, x, y);

/* ---------- Làm mịn hình cũ ---------- */

/** Phóng một hình điểm ảnh lên gấp đôi và làm tròn các bậc thang (phép Scale2x), để đồ ngày lễ và đồ trong nhà cùng độ nét với thị trấn. */
export function smooth(src) {
  const { width: w, height: h } = src;
  const from = new Uint32Array(src.getContext('2d').getImageData(0, 0, w, h).data.buffer);
  const out = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 });
  const ctx = out.getContext('2d');
  const image = ctx.createImageData(w * 2, h * 2);
  const to = new Uint32Array(image.data.buffer);
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : from[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [one, up, right, left, down] = [at(x, y), at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)];
    const i = (y * w * 2 + x) * 2;
    to[i] = left === up && left !== down && up !== right ? up : one;
    to[i + 1] = up === right && up !== left && right !== down ? right : one;
    to[i + w * 2] = down === left && down !== right && left !== up ? left : one;
    to[i + w * 2 + 1] = right === down && right !== up && down !== left ? down : one;
  }
  ctx.putImageData(image, 0, 0);
  return out;
}
