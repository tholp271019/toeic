// Hình trang trí ngày lễ ở TOEIC Town, vẽ bằng hình chữ nhật như js/town-draw.js. Mỗi ngày lễ một bộ trong ART; ngày treo và lời chào ở js/town-fest.js.
// Phần đứng yên vẽ một lần lên bản đồ. Phần cử động (`live`) và đèn (`bulb`) vẽ lại từng khung, chỉ những thứ đang nằm trong màn hình.
import { digits } from './effects.js';
import { BUILDINGS, FEST_SPOTS, PROPS, SIZE, ground, trees } from './town-map.js';

const T = 16;
const { round, floor, sin, cos, PI, abs } = Math;
const [INK, WHITE, GOLD, RED, YELLOW, PINK, GREEN] = ['#1f2421', '#ffffff', '#ffd23f', '#d3222a', '#ffe14d', '#f07aa8', '#2f8550'];
const PARTY = ['#e8505b', '#ffd23f', '#4aa8ea', '#5cc97a', '#b48cff'];
const noise = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

/* ---------- Nét vẽ dùng chung. `cx`: giữa, `by`: chân của món đồ ---------- */

function disc(R, cx, cy, r, c) { for (let dy = -r; dy <= r; dy++) { const half = round(Math.sqrt(r * r - dy * dy)); R(cx - half, cy + dy, half * 2, 1, c); } }
const box = (R, x, y, w, h, c, line = INK) => { R(x - 1, y - 1, w + 2, h + 2, line); R(x, y, w, h, c); };
const shade = (R, cx, by, w) => R(cx - w / 2, by - 2, w, 3, 'rgba(0,0,0,.2)');
const star = (R, x, y, c = YELLOW) => { R(x + 3, y, 1, 2, c); R(x, y + 2, 7, 1, c); R(x + 1, y + 3, 5, 1, c); R(x + 2, y + 4, 3, 1, c); R(x + 1, y + 5, 2, 1, c); R(x + 4, y + 5, 2, 1, c); };
const bigStar = (R, x, y, c = YELLOW) => [[5, 1], [5, 1], [4, 3], [4, 3], [0, 11], [1, 9], [2, 7], [3, 5], [2, 7], [2, 7], [1, 3]].forEach(([i, w], j) => { R(x + i, y + j, w, 1, c); if (j === 10) R(x + 7, y + j, 3, 1, c); });
const heart = (R, x, y, c) => { R(x, y + 1, 7, 2, c); R(x + 1, y, 2, 1, c); R(x + 4, y, 2, 1, c); R(x + 1, y + 3, 5, 1, c); R(x + 2, y + 4, 3, 1, c); R(x + 3, y + 5, 1, 1, c); };
const flower = (R, x, y, c, core = YELLOW) => { R(x - 1, y, 3, 1, c); R(x, y - 1, 1, 3, c); R(x, y, 1, 1, core); };
const rose = (R, x, y, c) => { R(x - 1, y - 1, 3, 3, c); R(x, y, 1, 1, 'rgba(0,0,0,.28)'); };
const flag = (R, x, y, w, h) => { R(x, y, w, h, RED); if (w > 11) star(R, x + round(w / 2) - 3, y + round(h / 2) - 3); else R(x + round(w / 2) - 1, y + round(h / 2) - 1, 2, 2, YELLOW); };
const lantern = (R, x, y, c = RED) => { R(x + 2, y - 1, 3, 1, GOLD); R(x + 1, y, 5, 5, c); R(x, y + 1, 7, 3, c); R(x + 3, y, 1, 5, 'rgba(255,220,120,.6)'); R(x + 2, y + 5, 3, 1, GOLD); R(x + 3, y + 6, 1, 2, GOLD); };
const pot = (R, cx, by, c, w = 12) => { shade(R, cx, by, w + 4); box(R, cx - w / 2 + 1, by - 7, w - 2, 6, c); box(R, cx - w / 2, by - 9, w, 2, c); R(cx - w / 2 + 2, by - 6, 1, 4, 'rgba(255,255,255,.3)'); };
const gift = (R, x, y, w, h, c, tie) => { box(R, x, y, w, h, c); R(x + floor(w / 2) - 1, y, 2, h, tie); R(x, y + floor(h / 2) - 1, w, 2, tie); R(x + floor(w / 2) - 3, y - 2, 2, 2, tie); R(x + floor(w / 2) + 1, y - 2, 2, 2, tie); };
const table = (R, cx, by, w, c, cloth) => { shade(R, cx, by, w + 2); box(R, cx - w / 2, by - 10, w, 3, c); R(cx - w / 2 + 1, by - 7, w - 2, 5, cloth); for (let i = 1; i < w - 1; i += 4) R(cx - w / 2 + i, by - 2, 2, 1, cloth); };
const cake = (R, x, y, c) => { box(R, x, y, 12, 5, c); R(x, y, 12, 2, WHITE); box(R, x + 2, y - 5, 8, 4, c); R(x + 2, y - 5, 8, 1, WHITE); };
/** Quả bóng bay buộc dây về một điểm. */
const balloon = (R, x, y, c, [tx, ty]) => { const n = Math.max(1, abs(ty - y - 9)); for (let i = 0; i < n; i++) R(round(x + 3 + ((tx - x - 3) * i) / n), y + 9 + i, 1, 1, 'rgba(255,255,255,.7)'); R(x + 1, y, 5, 8, c); R(x, y + 1, 7, 6, c); R(x + 3, y + 8, 1, 1, c); R(x + 2, y + 2, 1, 2, WHITE); };
const pole = (R, cx, by, h, c, light) => { shade(R, cx, by, 10); R(cx - 1, by - h, 3, h, c); R(cx - 1, by - h, 1, h, light); };
/** Cây thông nhiều tầng. `snow`: phủ tuyết ở mép. */
function fir(R, cx, by, h, w, snow, bulb) {
  shade(R, cx, by, w); R(cx - 2, by - 6, 4, 5, '#6b4423');
  const rows = h - 6;
  const tiers = Math.max(3, round(rows / 15));
  for (let i = 0; i < rows; i++) {
    const tier = (i * tiers) / rows;
    const half = Math.max(1, round((w / 2) * (floor(tier) * 0.55 + (tier % 1)) / ((tiers - 1) * 0.55 + 1)));
    R(cx - half, by - h + i, half * 2, 1, tier % 1 > 0.8 ? '#1b5a30' : '#2a7a40'); R(cx - half, by - h + i, Math.max(1, round(half * 0.6)), 1, '#39934f');
    if (snow && tier % 1 > 0.84) { R(cx - half, by - h + i, round(half * 0.7), 1, '#f4fbff'); R(cx + round(half * 0.4), by - h + i, round(half * 0.5), 1, '#f4fbff'); }
    if (bulb && i % 5 === 4 && half > 3) for (let k = -half + 2; k < half - 1; k += 6) bulb(cx + k + ((i / 5) % 2 ? 2 : 0), by - h + i, PARTY[(i + k + 99) % 5]);
  }
}
/** Cây hoa trong chậu: mai vàng hoặc đào hồng. */
function blossomTree(R, cx, by, size, petals, potColor) {
  pot(R, cx, by, potColor, round(size * 0.55));
  const top = by - 9;
  const high = round(size * 1.3);
  for (let i = 0; i < high * 0.6; i++) R(cx - 1 + round(sin(i / 5) * 2), top - i, 2, 1, '#6b4423');
  for (const [dx, k] of [[-1, 0.3], [1, 0.42], [-1, 0.55], [1, 0.6]]) for (let i = 0; i < size * 0.42; i++) R(cx + round(dx * i), round(top - high * k - i * 0.7), 2, 1, '#6b4423');
  for (let i = 0; i < size * 1.7; i++) { const angle = i * 2.4; const r = Math.sqrt(i / (size * 1.7)); flower(R, round(cx + cos(angle) * r * size * 0.55), round(top - high * 0.62 + sin(angle) * r * size * 0.48), petals[i % petals.length], '#c2571f'); }
}
/** Hai câu đối đỏ hai bên. Nét vàng chỉ gợi chữ, không phải chữ thật. */
const scroll = (R, x, y, h) => { R(x - 1, y - 1, 7, 1, GOLD); R(x, y, 5, h, RED); for (let j = 2; j < h - 2; j += 5) { R(x + 1, y + j, 3, 1, GOLD); R(x + 2, y + j, 1, 3, GOLD); R(x + 1, y + j + 2, 1, 1, GOLD); } R(x - 1, y + h, 7, 1, GOLD); };
/** Cổng chào: hai trụ và một xà. */
function arch(R, cx, by, w, h, c, light) {
  shade(R, cx, by, w + 6);
  for (const x of [cx - w / 2, cx + w / 2 - 6]) { box(R, x, by - h, 6, h - 1, c); R(x, by - h, 1, h - 1, light); }
  box(R, cx - w / 2 - 3, by - h - 12, w + 6, 13, c); R(cx - w / 2 - 3, by - h - 12, w + 6, 2, light);
}
const leafy = (R, cx, by, c = GREEN) => { R(cx - 5, by - 13, 10, 4, c); R(cx - 4, by - 15, 8, 2, c); R(cx - 6, by - 11, 2, 2, c); R(cx + 4, by - 11, 2, 2, c); };
const potOf = (c, paint) => (R, cx, by, bulb, i) => { pot(R, cx, by, c); paint(R, cx, by, i, bulb); };
const tulips = (colors) => (R, cx, by) => [-5, -2, 1, 4].forEach((dx, i) => { const y = by - 19 + (i % 2) * 2; R(cx + dx, y + 4, 1, by - 13 - y, GREEN); R(cx + dx - 1, y, 3, 4, colors[i % colors.length]); R(cx + dx, y - 1, 1, 1, colors[i % colors.length]); R(cx + dx + 1, y + 6, 1, 2, '#5bb04f'); });
const bush = (colors) => (R, cx, by) => { leafy(R, cx, by); [[-4, -13], [0, -15], [3, -12], [-1, -11], [4, -15], [-5, -10]].forEach(([x, y], i) => rose(R, cx + x, by + y, colors[i % colors.length])); };
/** Một bông sen, `k`: cỡ. */
const lotus = (R, cx, by, k = 1, c = '#f58fb5', light = '#ffd3e2') => {
  for (const [dx, h, w, color] of [[-7, 5, 5, c], [7, 5, 5, c], [-4, 8, 5, light], [4, 8, 5, light], [0, 11, 5, c]]) for (let j = 0; j < h * k; j++) { const half = round((w * k * sin(((j + 1) / (h * k + 1)) * PI)) / 2); R(round(cx + dx * k * (0.35 + (j / (h * k)) * 0.65)) - half, by - 1 - j, Math.max(1, half * 2), 1, color); }
  R(cx - 1, round(by - 11 * k), 2, 1, WHITE);
};
const lotusPot = (R, cx, by) => { pot(R, cx, by, '#3f7f8f', 14); R(cx - 8, by - 11, 6, 2, '#3f9f6b'); R(cx + 3, by - 12, 6, 2, '#3f9f6b'); R(cx, by - 14, 1, 5, GREEN); lotus(R, cx, by - 12, 0.75); };
const cart = (colors) => (R, cx, by) => {
  shade(R, cx, by, 32); disc(R, cx - 9, by - 4, 4, INK); disc(R, cx - 9, by - 4, 2, '#a9713d'); disc(R, cx + 9, by - 4, 4, INK); disc(R, cx + 9, by - 4, 2, '#a9713d');
  box(R, cx - 14, by - 13, 28, 6, '#c98a4b'); R(cx - 14, by - 13, 28, 1, '#e8b478');
  for (let i = 0; i < 9; i++) { const [x, y] = [cx - 12 + i * 3, by - 16 - (i % 3) * 2]; R(x, y + 1, 1, 4, GREEN); flower(R, x, y, colors[i % colors.length], i % 2 ? YELLOW : WHITE); }
  for (const x of [cx - 14, cx + 13]) R(x, by - 27, 1, 14, '#8a5a2b');
  for (let i = 0; i < 8; i++) { R(cx - 16 + i * 4, by - 31, 4, 4, i % 2 ? WHITE : colors[0]); R(cx - 15 + i * 4, by - 27, 2, 1, i % 2 ? WHITE : colors[0]); }
};
/** Cột hoa: các vành hoa xếp chồng, nhỏ dần lên trên. */
const flowerTower = (colors) => (R, cx, by) => { shade(R, cx, by, 24); for (let j = 0; j < 5; j++) { const [w, y] = [22 - j * 4, by - 5 - j * 11]; R(cx - 1, y - 9, 3, 11, '#e9e3d2'); R(cx - w / 2, y, w, 4, GREEN); for (let i = 0; i <= w; i += 3) flower(R, cx - w / 2 + i, y - 1 + (i % 2), colors[(i + j) % colors.length], YELLOW); } flower(R, cx, by - 60, colors[0]); };
const balloons = (colors, shape = balloon) => (R, cx, by) => { const spot = [cx, by - 6]; box(R, cx - 4, by - 7, 8, 6, '#c98a4b'); [[-12, -58], [-1, -66], [6, -56], [-7, -50], [2, -46], [-13, -42], [8, -40], [-4, -36]].forEach(([x, y], i) => shape(R, cx + x, by + y, colors[i % colors.length], spot)); };
const heartBalloon = (R, x, y, c, [tx, ty]) => { const n = Math.max(1, ty - y - 9); for (let i = 0; i < n; i++) R(round(x + 5 + ((tx - x - 5) * i) / n), y + 9 + i, 1, 1, 'rgba(255,255,255,.7)'); for (const [i, w, dy] of [[1, 3, 0], [6, 3, 0], [0, 10, 1], [0, 10, 2], [0, 10, 3], [1, 8, 4], [2, 6, 5], [3, 4, 6], [4, 2, 7]]) R(x + i, y + dy, w, 1, c); R(x + 2, y + 2, 1, 2, WHITE); };
/** Lá cờ đang bay. `paint(R, x, y, cột)`: tô một cột của lá cờ. */
const waving = (w, paint) => (R, x, y, t) => { for (let i = 0; i < w; i++) paint(R, x + i, y + round(sin(t * 5 - i * 0.45) * Math.min(1.1, i * 0.12)), i); };
const STAR_ROWS = ['00000100000', '00000100000', '00001110000', '11111111111', '01111111110', '00111111100', '00111111100', '01110001110', '01000000010'];
const vnFlag = waving(26, (R, x, y, i) => { R(x, y, 1, 17, RED); STAR_ROWS.forEach((row, j) => { if (row[i - 8] === '1') R(x, y + 4 + j, 1, 1, YELLOW); }); });
const FIVE = ['#d3222a', '#2f67b8', '#ffd23f', '#2f8550', '#ffffff'];
const fiveFlag = waving(20, (R, x, y, i) => FIVE.forEach((c, k) => { if (i >= k * 2 && i < 20 - k * 2) R(x, y + k * 2, 1, 20 - k * 4, c); }));
const smoke = (R, cx, y, t) => { for (let i = 0; i < 4; i++) { const p = (t * 0.35 + i / 4) % 1; R(round(cx + sin(p * 7 + i) * 2), round(y - p * 16), 1 + round(p), 2, `rgba(235,238,245,${(0.7 * (1 - p)).toFixed(2)})`); } };
/** Con lân hai người múa: đầu gật, mình uốn, chân bước. */
function lion(R, cx, by, t) {
  const beat = floor(t * 4) % 4;
  const up = [0, 2, 3, 1][beat];
  shade(R, cx, by, 34);
  for (const [x, c] of [[cx - 12, 0], [cx - 7, 1], [cx + 3, 1], [cx + 8, 0]]) { R(x, by - 6, 3, 4 + ((beat + c) % 2 ? 0 : 1), RED); R(x, by - 2 - ((beat + c) % 2), 4, 2, GOLD); }
  for (let i = 0; i < 20; i++) { const y = by - 16 + round(sin(i * 0.5 + t * 6) * 1.2); R(cx - 14 + i, y, 1, 10, i % 5 < 2 ? GOLD : RED); R(cx - 14 + i, y, 1, 1, '#fff0b8'); R(cx - 14 + i, y + 9, 1, 2, WHITE); }
  R(cx - 17, by - 18 + (beat % 2) * 2, 4, 5, GOLD); R(cx - 18, by - 20 + (beat % 2) * 2, 2, 3, WHITE);
  const [x, y] = [cx + 3, by - 25 - up];
  box(R, x, y + 3, 14, 13, RED); R(x, y + 3, 14, 3, GOLD); R(x + 5, y - 1, 4, 5, '#2f8550'); R(x + 6, y - 3, 2, 3, GOLD);
  for (const i of [1, 8]) { R(x + i, y + 6, 5, 5, WHITE); R(x + i + 2, y + 7, 2, 3, INK); } R(x + 5, y + 10, 4, 2, GOLD);
  R(x + 1, y + 13, 12, beat % 2 ? 4 : 2, '#5a1015'); R(x + 1, y + 12, 12, 1, WHITE); R(x + 2, y + 16 + (beat % 2), 10, 2, WHITE); R(x - 2, y + 4, 2, 5, WHITE); R(x + 14, y + 4, 2, 5, WHITE);
}

/* ---------- Từng món lớn ---------- */

const clock = (R, cx, by, bulb, i, { year }) => {
  shade(R, cx, by, 40); box(R, cx - 20, by - 8, 40, 7, '#3a3370'); R(cx - 20, by - 8, 40, 2, '#5a4fcf');
  box(R, cx - 18, by - 30, 36, 21, '#241d52');
  [...year].forEach((one, k) => { digits((x, y, w, h, c) => R(cx - 16 + k * 8 + (x - k * 100) * 2, by - 26 + y * 2, 2, 2, c), one, k * 100, 0, GOLD); });
  for (let x = -18; x <= 18; x += 6) { bulb(cx + x, by - 32, PARTY[abs(x / 6) % 5]); bulb(cx + x, by - 9, PARTY[(abs(x / 6) + 2) % 5]); }
  disc(R, cx, by - 48, 16, INK); disc(R, cx, by - 48, 15, GOLD); disc(R, cx, by - 48, 13, '#fffbe6');
  for (let k = 0; k < 12; k++) R(round(cx - 0.5 + sin((k / 6) * PI) * 11), round(by - 48.5 - cos((k / 6) * PI) * 11), k % 3 ? 1 : 2, k % 3 ? 1 : 2, INK);
  R(cx - 1, by - 57, 2, 10, INK); R(cx + 1, by - 56, 1, 8, RED); R(cx - 1, by - 49, 2, 2, RED); bulb(cx, by - 67, GOLD, 2);
};
const moonStand = (R, cx, by, bulb) => {
  shade(R, cx, by, 38); box(R, cx - 14, by - 6, 28, 5, '#7a4a24'); R(cx - 3, by - 14, 6, 8, '#8a5a2b');
  disc(R, cx, by - 36, 24, '#d99a2b'); disc(R, cx, by - 36, 23, '#ffe58a'); disc(R, cx - 3, by - 39, 18, '#fff3b8');
  for (const [x, y, r] of [[-12, -46, 3], [10, -50, 2], [13, -36, 3], [-15, -32, 2]]) disc(R, cx + x, by + y, r, '#f5d774');
  R(cx - 5, by - 47, 3, 10, WHITE); R(cx + 1, by - 47, 3, 10, WHITE); R(cx - 4, by - 45, 1, 7, PINK); R(cx + 2, by - 45, 1, 7, PINK); disc(R, cx, by - 33, 6, WHITE); R(cx - 6, by - 28, 13, 9, WHITE); R(cx - 3, by - 34, 2, 2, INK); R(cx + 2, by - 34, 2, 2, INK); R(cx, by - 31, 1, 1, PINK); R(cx - 3, by - 24, 7, 4, '#c98a4b');
  for (const x of [-19, 14]) { R(cx + x - 4, by - 18, 12, 4, '#dfe8f5'); R(cx + x - 1, by - 21, 6, 4, '#eef4fb'); } bulb(cx, by - 36, '#ffe58a', 0, 34);
};
const templeGate = (R, cx, by) => {
  shade(R, cx, by, 44); for (const x of [-17, -6, 3, 14]) { box(R, cx + x, by - 30, 4, 28, '#a8431a'); R(cx + x, by - 30, 1, 28, '#d9682e'); R(cx + x - 1, by - 3, 6, 2, '#8a8f96'); }
  for (const [y, w] of [[-34, 44], [-47, 32]]) { R(cx - w / 2, by + y, w, 5, '#6b3a24'); R(cx - w / 2 + 1, by + y - 3, w - 2, 4, '#8a4b2a'); for (let i = 2; i < w - 2; i += 3) R(cx - w / 2 + i, by + y - 2, 1, 5, '#5a2f1c'); R(cx - w / 2 - 3, by + y - 3, 4, 3, '#8a4b2a'); R(cx + w / 2 - 1, by + y - 3, 4, 3, '#8a4b2a'); R(cx - w / 2 - 4, by + y - 5, 2, 3, GOLD); R(cx + w / 2 + 2, by + y - 5, 2, 3, GOLD); }
  box(R, cx - 10, by - 43, 20, 7, RED); for (let i = 0; i < 4; i++) R(cx - 8 + i * 5, by - 41, 2, 3, GOLD); disc(R, cx, by - 53, 3, GOLD);
};
const pagoda = (R, cx, by, bulb) => {
  shade(R, cx, by, 38); box(R, cx - 18, by - 5, 36, 4, '#9aa0a6');
  [[30, 5, 15], [22, 24, 13], [14, 41, 12]].forEach(([w, low, h], k) => { box(R, cx - w / 2 + 2, by - low - h + 4, w - 4, h - 4, '#c0452f'); for (let i = 0; i < 3 - k; i++) { const x = cx - (3 - k) * 4 + i * 8 + 1; R(x, by - low - h + 7, 6, 6, '#ffd98a'); bulb(x + 3, by - low - h + 9, '#ffd98a', 1); } R(cx - w / 2 - 4, by - low - h, w + 8, 4, '#3f6f5a'); R(cx - w / 2 - 1, by - low - h - 3, w + 2, 3, '#4f8a70'); for (const x of [cx - w / 2 - 5, cx + w / 2 + 3]) R(x, by - low - h - 2, 2, 3, GOLD); });
  R(cx - 1, by - 66, 2, 11, GOLD); disc(R, cx, by - 62, 2, GOLD);
};
const heartArch = (R, cx, by, bulb) => {
  shade(R, cx, by, 36); R(cx - 4, by - 9, 8, 7, '#e9e3d2'); R(cx - 1, by - 15, 2, 6, '#e9e3d2');
  for (let i = 0; i < 46; i++) { const a = (i / 46) * PI * 2; const [x, y] = [round(cx + 1.25 * 16 * sin(a) ** 3), round(by - 36 - 1.25 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)))]; R(x - 2, y - 2, 5, 5, GREEN); rose(R, x, y, ['#e2356b', '#ff8fb0', WHITE][i % 3]); if (i % 4 === 0) bulb(x, y + 2, '#ffd1dd'); }
  heart(R, cx - 3, by - 38, '#e2356b'); heart(R, cx - 9, by - 31, '#ff8fb0'); heart(R, cx + 3, by - 30, '#ff8fb0');
};
const bouquet = (colors) => (R, cx, by) => {
  shade(R, cx, by, 28); for (let j = 0; j < 34; j++) { const half = 5 + round(j * 0.36); R(cx - half, by - 3 - j, half * 2, 1, j > 30 ? WHITE : '#ffd9e6'); R(cx - half, by - 3 - j, 2, 1, '#f7a9c4'); } R(cx - 8, by - 14, 16, 4, colors[0]); R(cx - 12, by - 12, 5, 8, colors[0]); R(cx + 7, by - 12, 5, 8, colors[0]);
  for (let i = 0; i < 34; i++) { const [a, r] = [i * 2.4, Math.sqrt(i / 34) * 19]; const [x, y] = [round(cx + cos(a) * r), round(by - 47 + sin(a) * r * 0.75)]; R(x - 3, y - 2, 7, 6, i % 4 ? GREEN : '#5bb04f'); }
  for (let i = 0; i < 26; i++) { const [a, r] = [i * 2.4 + 1, Math.sqrt(i / 26) * 17]; const [x, y] = [round(cx + cos(a) * r), round(by - 48 + sin(a) * r * 0.75)]; const c = colors[i % colors.length]; R(x - 2, y - 1, 5, 3, c); R(x - 1, y - 2, 3, 5, c); R(x, y, 1, 1, i % 2 ? YELLOW : 'rgba(0,0,0,.25)'); }
};
const giantLotus = (R, cx, by) => { shade(R, cx, by, 40); disc(R, cx, by - 4, 6, '#2c6fa6'); for (const x of [-20, 4]) { R(cx + x, by - 12, 16, 6, '#2f8550'); R(cx + x + 2, by - 14, 12, 2, '#3f9f6b'); R(cx + x + 7, by - 12, 1, 6, '#1f6b3f'); } R(cx - 1, by - 24, 3, 20, '#3f9f6b'); lotus(R, cx, by - 21, 2.6); lotus(R, cx, by - 23, 1.6, '#ff9fc0', '#ffe6ee'); disc(R, cx, by - 30, 3, GOLD); };
const dateArch = (text) => (R, cx, by, bulb) => {
  arch(R, cx, by, 34, 52, RED, '#f0565c'); const w = text.length * 8 - 2;
  [...text].forEach((one, k) => digits((x, y, a, b, c) => R(round(cx - w / 2) + k * 8 + (x - k * 100) * 2, by - 63 + y * 2, 2, 2, c), one, k * 100, 0, YELLOW));
  bigStar(R, cx - 5, by - 80); for (const x of [-15, 11]) for (let j = 0; j < 4; j++) R(cx + x + 1, by - 47 + j * 11, 2, 6, YELLOW);
  for (let x = -14; x <= 14; x += 4) { const drop = round(6 * (1 - (x / 14) ** 2)); R(cx + x - 1, by - 50 + drop, 3, 3, (x / 4) % 2 ? YELLOW : '#f0565c'); } for (let x = -20; x <= 20; x += 5) bulb(cx + x, by - 66, YELLOW);
};
const starTower = (R, cx, by, bulb) => { shade(R, cx, by, 40); [[38, 6, 0], [30, 6, 6], [22, 30, 12]].forEach(([w, h, up], i) => { box(R, cx - w / 2, by - up - h - 1, w, h, i === 2 ? RED : '#e6dcc6'); if (i < 2) R(cx - w / 2, by - up - h - 1, w, 1, WHITE); }); bigStar(R, cx - 5, by - 37); [...'2/9'].forEach((one, k) => digits(R, one, cx - 5 + k * 4, by - 22, YELLOW)); R(cx - 13, by - 47, 26, 4, GOLD); disc(R, cx, by - 54, 8, '#f58fb5'); lotus(R, cx, by - 45, 1.3); for (const x of [-16, -8, 0, 8, 16]) { bush([RED, YELLOW])(R, cx + x, by + 6); } bulb(cx, by - 62, YELLOW, 1); };
const blackboard = (R, mid, by) => {
  const cx = mid + 4; // tránh tấm biển của tháp
  shade(R, cx, by, 44); for (const x of [-17, 14]) R(cx + x, by - 16, 3, 15, '#8a5a2b'); box(R, cx - 21, by - 50, 42, 33, '#a9713d'); R(cx - 18, by - 47, 36, 27, '#24513f'); R(cx - 21, by - 18, 42, 2, '#d9a566');
  const words = { T: ['111', '010', '010', '010', '010'], H: ['101', '101', '111', '101', '101'], A: ['010', '101', '111', '101', '101'], N: ['111', '101', '101', '101', '101'], K: ['101', '101', '110', '101', '101'], Y: ['101', '101', '010', '010', '010'], O: ['111', '101', '101', '101', '111'], U: ['101', '101', '101', '101', '111'] };
  const write = (text, x, y, c) => [...text].forEach((one, i) => words[one].forEach((row, j) => [...row].forEach((bit, k) => { if (bit === '1') R(x + i * 5 + k, y + j, 1, 1, c); })));
  write('THANK', cx - 12, by - 44, WHITE); write('YOU', cx - 7, by - 36, '#ffe58a'); heart(R, cx - 3, by - 28, '#ff9fb8'); flower(R, cx - 14, by - 26, '#ffd23f', RED); flower(R, cx + 13, by - 26, '#ffd23f', RED);
  R(cx + 9, by - 20, 5, 2, WHITE); R(cx - 13, by - 54, 26, 3, GREEN); for (let i = 0; i < 6; i++) flower(R, cx - 12 + i * 5, by - 54, ['#ffd23f', '#e8505b', WHITE][i % 3], '#c2571f');
};
const bookStack = (R, cx, by) => { shade(R, cx, by, 26); ['#e8505b', '#3f8fd6', '#ffd23f', '#5cc97a', '#8a63c9', '#e07a2f'].forEach((c, i) => { const [w, x] = [22 - (i % 3) * 2, cx - 11 + ((i * 5) % 4)]; const y = by - 9 - i * 8; box(R, x, y, w, 6, c); R(x + 2, y + 1, 1, 4, 'rgba(255,255,255,.6)'); R(x + w - 3, y + 1, 3, 4, '#fffbe6'); }); disc(R, cx, by - 55, 5, RED); R(cx, by - 62, 1, 3, '#6b4423'); R(cx + 1, by - 62, 3, 2, '#5bb04f'); R(cx - 3, by - 58, 2, 2, '#ff8a8a'); };
const treePole = (R, cx, by) => { // cây nêu
  shade(R, cx, by, 12); for (let i = 0; i < 74; i++) { const bend = i > 56 ? round(((i - 56) ** 2) / 26) : 0; R(cx - 1 + bend, by - i - (i > 66 ? 0 : 1), 2, 1, i % 9 === 0 ? '#5f8a2f' : '#8fb84a'); }
  for (let i = 0; i < 7; i++) R(cx - 5 + (i % 3) * 3, by - 58 - i * 2, 4, 1, '#5bb04f'); R(cx + 11, by - 74, 1, 6, INK); lantern(R, cx + 8, by - 67); R(cx + 1, by - 52, 10, 7, RED); R(cx + 3, by - 50, 6, 3, GOLD); for (const [y, c] of [[-40, GOLD], [-32, RED], [-24, GOLD]]) { R(cx + 1, by + y, 3, 4, c); R(cx - 4, by + y + 3, 3, 4, c === RED ? GOLD : RED); } R(cx - 6, by - 4, 13, 3, RED); R(cx - 6, by - 4, 13, 1, GOLD);
};
const starLantern = (R, cx, by, bulb) => { // đèn ông sao trên cọc
  pole(R, cx, by, 34, '#a9713d', '#d9a566'); disc(R, cx, by - 46, 17, GOLD); disc(R, cx, by - 46, 15, '#6b1f3a'); disc(R, cx, by - 46, 14, '#8a2a4a');
  for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i / 5) * PI * 2; for (let k = 0; k < 15; k++) { const w = Math.max(1, round((15 - k) / 2.2)); R(round(cx + cos(a) * k - w / 2), round(by - 46 + sin(a) * k - w / 2), w, w, i % 2 ? '#ff5a4e' : '#ff7a3c'); } } disc(R, cx, by - 46, 4, YELLOW);
  for (const [x, y] of [[-15, -28], [13, -28]]) { R(cx + x, by + y - 5, 1, 5, GOLD); for (let i = 0; i < 6; i++) R(cx + x - 1 + (i % 3), by + y + i, 1, 3, PARTY[i % 5]); } bulb(cx, by - 46, '#ffb35a', 0, 26);
};
const lanternPole = (R, cx, by, bulb) => { pole(R, cx - 9, by, 66, '#7a3a24', '#a8583a'); R(cx - 9, by - 66, 18, 2, '#7a3a24'); R(cx + 6, by - 64, 1, 4, INK); for (let i = 0; i < 4; i++) { const y = by - 58 + i * 13; disc(R, cx + 6, y + 4, 6, [RED, '#e8742a'][i % 2]); R(cx + 2, y + 1, 1, 7, 'rgba(255,220,120,.7)'); R(cx + 6, y - 1, 1, 11, 'rgba(255,220,120,.7)'); R(cx + 3, y - 3, 7, 1, GOLD); R(cx + 3, y + 10, 7, 1, GOLD); bulb(cx + 6, y + 4, '#ffb35a', 1, 11); } };
const candyPole = (R, cx, by, bulb) => { shade(R, cx, by, 16); const c = (i) => (floor(i / 5) % 2 ? RED : WHITE); for (let i = 0; i < 48; i++) { R(cx - 5, by - 2 - i, 8, 1, INK); R(cx - 4, by - 2 - i, 6, 1, c(i)); } for (let i = 0; i <= 28; i++) { const a = PI - (i / 28) * PI; const [x, y] = [cx + 7 + cos(a) * 8, by - 50 - sin(a) * 10]; disc(R, round(x), round(y), 4, INK); } for (let i = 0; i <= 28; i++) { const a = PI - (i / 28) * PI; disc(R, round(cx + 7 + cos(a) * 8), round(by - 50 - sin(a) * 10), 3, c(i)); } disc(R, cx - 1, by - 26, 8, '#1b5a30'); disc(R, cx - 1, by - 26, 7, '#2a7a40'); disc(R, cx - 1, by - 26, 3, WHITE); R(cx - 4, by - 20, 7, 4, RED); for (const [x, y] of [[-6, -30], [3, -31], [-7, -23], [4, -23]]) bulb(cx + x, by + y, GOLD); };
const carousel = (R, cx, by, bulb) => { shade(R, cx, by, 44); box(R, cx - 20, by - 7, 40, 5, '#e8505b'); R(cx - 20, by - 7, 40, 1, GOLD); R(cx - 2, by - 42, 4, 35, GOLD); for (let i = 0; i < 16; i++) { const half = 3 + round(i * 1.2); for (let k = -half; k < half; k += 4) R(cx + k, by - 60 + i, Math.min(4, half - k), 1, floor((k + half) / 4) % 2 ? WHITE : '#4aa8ea'); } for (let i = 0; i < 11; i++) { R(cx - 22 + i * 4, by - 44, 4, 4, i % 2 ? GOLD : '#e8505b'); bulb(cx - 20 + i * 4, by - 40, PARTY[i % 5]); } R(cx - 1, by - 66, 2, 6, INK); R(cx + 1, by - 66, 6, 4, RED); };
const horses = (R, cx, by, t) => { for (let i = 0; i < 4; i++) { const a = t * 0.9 + (i / 4) * PI * 2; if (sin(a) < -0.2) continue; const [x, y] = [round(cx + cos(a) * 16), round(by - 19 + sin(t * 3 + i * 2) * 2)]; const c = ['#fffbe6', '#f7b6cd', '#bfe3f5', '#ffe58a'][i]; R(x, by - 40, 1, 33, '#c9951c'); R(x - 5, y, 9, 4, c); R(x - 7, y - 4, 4, 5, c); R(x - 7, y - 3, 1, 1, INK); R(x - 4, y - 4, 1, 4, RED); R(x - 1, y - 1, 3, 2, RED); for (const k of [-5, -2, 2]) R(x + k, y + 4, 1, 3, c); R(x + 4, y, 1, 4, RED); } };
const train = (R, cx, by) => { shade(R, cx, by, 34); box(R, cx - 15, by - 12, 9, 8, '#4aa8ea'); box(R, cx - 4, by - 12, 8, 8, '#ffd23f'); box(R, cx + 6, by - 17, 6, 13, '#e8505b'); box(R, cx + 11, by - 11, 6, 7, '#e8505b'); R(cx + 13, by - 16, 3, 5, INK); R(cx + 7, by - 15, 4, 4, '#bfe3f5'); for (const x of [-13, -8, -2, 2, 8, 14]) { disc(R, cx + x, by - 3, 2, INK); R(cx + x - 1, by - 4, 1, 1, WHITE); } R(cx - 13, by - 17, 5, 4, '#a9713d'); disc(R, cx - 11, by - 19, 3, '#a9713d'); R(cx - 12, by - 20, 1, 1, INK); R(cx - 3, by - 15, 3, 3, '#5cc97a'); R(cx + 1, by - 16, 3, 4, '#b48cff'); };
const santa = (R, cx, by) => {
  shade(R, cx, by, 34); R(cx - 16, by - 3, 31, 1, '#7a4a10'); R(cx + 14, by - 6, 2, 4, '#7a4a10'); for (const x of [-10, 6]) R(cx + x, by - 6, 1, 4, '#7a4a10'); box(R, cx - 15, by - 13, 26, 7, RED); R(cx - 15, by - 13, 26, 1, GOLD); box(R, cx - 16, by - 18, 4, 11, RED);
  disc(R, cx - 7, by - 17, 7, '#8a5a2b'); disc(R, cx - 8, by - 18, 5, '#a9713d'); R(cx - 9, by - 25, 5, 3, '#8a5a2b'); gift(R, cx - 5, by - 27, 5, 4, '#5cc97a', RED);
  R(cx + 1, by - 19, 9, 7, RED); R(cx + 4, by - 19, 2, 7, WHITE); R(cx + 1, by - 27, 8, 8, '#f3d0a8'); R(cx, by - 23, 10, 6, WHITE); R(cx + 2, by - 25, 1, 2, INK); R(cx + 6, by - 25, 1, 2, INK); R(cx + 4, by - 23, 2, 1, '#e08a7a'); R(cx, by - 29, 10, 3, WHITE); R(cx + 1, by - 33, 7, 4, RED); R(cx + 7, by - 32, 4, 2, RED); R(cx + 10, by - 31, 3, 3, WHITE);
};
const santaArm = (R, cx, by, t) => { const up = floor(t * 3) % 2; R(cx + 10, by - 20 - up * 3, 3, 5 + up * 2, RED); R(cx + 10, by - 23 - up * 4, 3, 3, WHITE); };
const snowman = (R, cx, by) => { shade(R, cx, by, 16); disc(R, cx, by - 7, 7, '#dfeaf2'); disc(R, cx - 1, by - 8, 6, WHITE); disc(R, cx, by - 18, 5, WHITE); R(cx - 5, by - 14, 10, 2, RED); R(cx + 2, by - 13, 3, 5, RED); R(cx - 2, by - 20, 1, 1, INK); R(cx + 2, by - 20, 1, 1, INK); R(cx, by - 18, 4, 1, '#ff8a2e'); R(cx - 5, by - 23, 10, 1, INK); R(cx - 3, by - 28, 6, 5, INK); R(cx - 3, by - 24, 6, 1, RED); for (const y of [-10, -6]) R(cx, by + y, 1, 1, INK); R(cx - 10, by - 12, 4, 1, '#6b4423'); R(cx + 6, by - 12, 4, 1, '#6b4423'); };
const drum = (R, cx, by) => { shade(R, cx, by, 30); disc(R, cx, by - 14, 13, '#6b4a1c'); disc(R, cx, by - 15, 12, '#c98f3a'); for (const [r, c] of [[10, '#8a5f24'], [9, '#d9a64f'], [6, '#8a5f24'], [5, '#e0b361']]) disc(R, cx, by - 15, r, c); star(R, cx - 3, by - 18, '#6b4a1c'); for (let i = 0; i < 12; i++) R(round(cx - 0.5 + cos((i / 6) * PI) * 7.5), round(by - 15.5 + sin((i / 6) * PI) * 7.5), 1, 1, '#5a3c14'); for (const x of [-12, 9]) R(cx + x, by - 5, 3, 4, '#6b4423'); };
const band = (R, cx, by) => { shade(R, cx, by, 32); box(R, cx - 14, by - 15, 16, 12, RED); R(cx - 14, by - 15, 16, 2, WHITE); R(cx - 14, by - 5, 16, 2, WHITE); for (const x of [-13, 0]) R(cx + x, by - 13, 1, 8, GOLD); star(R, cx - 9, by - 13); R(cx - 14, by - 19, 9, 1, '#d9a566'); R(cx - 6, by - 20, 2, 2, WHITE); R(cx + 5, by - 14, 10, 2, GOLD); R(cx + 13, by - 17, 3, 8, GOLD); R(cx + 4, by - 11, 7, 2, GOLD); R(cx + 7, by - 17, 1, 3, GOLD); R(cx + 9, by - 17, 1, 3, GOLD); R(cx + 9, by - 9, 1, 7, INK); };
const teddy = (R, cx, by) => { const c = '#b57b45'; shade(R, cx, by, 30); disc(R, cx - 5, by - 8, 7, c); disc(R, cx - 5, by - 20, 6, c); for (const x of [-11, 0]) { disc(R, cx + x, by - 25, 2, c); } disc(R, cx - 5, by - 18, 3, '#e8c39a'); R(cx - 6, by - 19, 2, 1, INK); R(cx - 8, by - 22, 1, 2, INK); R(cx - 3, by - 22, 1, 2, INK); heart(R, cx - 8, by - 12, '#e2356b'); R(cx - 12, by - 4, 5, 3, '#9a6434'); R(cx - 3, by - 4, 5, 3, '#9a6434'); gift(R, cx + 5, by - 12, 10, 10, '#ff8fb0', WHITE); };
const desk = (R, cx, by) => { shade(R, cx, by, 32); box(R, cx - 15, by - 12, 30, 3, '#a9713d'); R(cx - 13, by - 9, 3, 7, '#8a5a2b'); R(cx + 10, by - 9, 3, 7, '#8a5a2b'); disc(R, cx - 8, by - 19, 5, '#4aa8ea'); R(cx - 11, by - 21, 4, 3, '#5cc97a'); R(cx - 7, by - 18, 3, 3, '#5cc97a'); R(cx - 10, by - 14, 5, 1, '#6b4423'); R(cx + 1, by - 17, 5, 4, '#bfe3f5'); for (const [x, y, c] of [[0, -21, RED], [3, -23, '#ffd23f'], [6, -21, PINK]]) { R(cx + x, by + y, 1, 5, GREEN); flower(R, cx + x, by + y, c); } box(R, cx + 8, by - 15, 6, 2, RED); R(cx + 8, by - 17, 6, 2, '#ffd23f'); };
const party = (R, cx, by) => { table(R, cx, by, 28, '#5a4fcf', '#7a6fe8'); cake(R, cx - 11, by - 16, '#f7b6cd'); for (const x of [-8, -5, -2]) { R(cx + x, by - 25, 1, 3, WHITE); R(cx + x, by - 26, 1, 1, '#ff9a2e'); } box(R, cx + 5, by - 20, 3, 9, '#2f6b3f'); R(cx + 5, by - 23, 3, 3, GOLD); R(cx + 11, by - 15, 2, 2, YELLOW); R(cx + 11, by - 13, 1, 2, WHITE); };
const offering = (R, cx, by) => { table(R, cx, by, 28, '#7a3a24', '#a8431a'); disc(R, cx - 8, by - 14, 4, '#e8742a'); disc(R, cx - 4, by - 13, 3, '#ffd23f'); disc(R, cx - 7, by - 18, 3, '#5bb04f'); box(R, cx - 1, by - 15, 5, 4, GOLD); for (const i of [0, 2, 4]) R(cx - 1 + i, by - 21, 1, 6, '#a8431a'); R(cx + 8, by - 18, 2, 7, GOLD); R(cx + 8, by - 20, 2, 2, '#ff9a2e'); };
const mooncakes = (R, cx, by) => { table(R, cx, by, 16, '#7a4a24', '#d9831c'); for (const [x, y] of [[-6, -14], [0, -14], [-3, -18]]) { box(R, cx + x, by + y, 6, 3, '#d9983c', '#7a4a10'); R(cx + x + 1, by + y + 1, 4, 1, '#f5c25c'); } };
const banhChung = (R, x, y) => { box(R, x, y, 10, 9, '#3f8f3c', '#1b4a24'); R(x + 3, y, 1, 9, '#f0e6c0'); R(x + 6, y, 1, 9, '#f0e6c0'); R(x, y + 3, 10, 1, '#f0e6c0'); R(x, y + 6, 10, 1, '#f0e6c0'); };
const kumquat = (R, cx, by) => { for (let j = 0; j < 17; j++) { const half = 1 + round(j * 0.42); R(cx - half, by - 28 + j, half * 2, 1, j % 5 > 3 ? '#1f6b3a' : '#2f8a45'); } for (const [x, y] of [[0, -24], [-3, -20], [3, -19], [-1, -16], [-5, -13], [5, -13], [2, -12], [-3, -11]]) { R(cx + x - 1, by + y, 3, 3, '#ff9a2e'); R(cx + x - 1, by + y, 1, 1, '#ffd98a'); } };
const pinwheel = (R, cx, by) => { R(cx, by - 22, 1, 14, '#a9713d'); };
const spin = (R, cx, by, t) => { for (let i = 0; i < 4; i++) { const a = t * 3 + (i / 4) * PI * 2; for (let k = 1; k < 7; k++) { const w = k > 1 && k < 6 ? 3 : 2; R(round(cx + cos(a) * k + cos(a + 1.6) * 1.5) - 1, round(by - 23 + sin(a) * k + sin(a + 1.6) * 1.5) - 1, w, w, PARTY[i]); } } R(cx - 1, by - 24, 2, 2, WHITE); };
const sparkler = (R, cx, by, t) => { const n = floor(t * 9); for (let i = 0; i < 9; i++) { const s = noise(n + i, i * 3); const p = ((t * 1.4 + i / 9) % 1); R(round(cx + ((s % 13) - 6) * p), round(by - 11 - sin(p * PI * 0.75) * 17), 1, 2, [GOLD, WHITE, '#ff9a2e'][i % 3]); } };

/* ---------- Dây treo dưới mái, dọc hàng rào ---------- */

/** `at(R, x, y, i, bulb)`: một món trên dây. `gap`: khoảng cách. `cord`: màu dây. */
const HANG = {
  lights: { gap: 6, cord: '#3a4a3f', at: (R, x, y, i, bulb) => { R(x, y, 2, 2, PARTY[i % 5]); bulb(x, y, PARTY[i % 5]); } },
  gold: { gap: 5, cord: '#4a4470', at: (R, x, y, i, bulb) => { const c = [GOLD, '#fff3b8', '#9fd8ff'][i % 3]; R(x, y, 2, 2, c); bulb(x, y, c); } },
  lanterns: { gap: 12, cord: '#7a1f24', at: (R, x, y, i, bulb) => { lantern(R, x - 3, y + 1, i % 2 ? '#e8501f' : RED); bulb(x, y + 3, '#ffb35a', 0, 7); } },
  stars: { gap: 12, cord: '#a9713d', at: (R, x, y, i, bulb) => { if (i % 2) { lantern(R, x - 3, y + 1, ['#e8742a', '#4aa8ea', '#5cc97a'][i % 3]); bulb(x, y + 3, '#ffb35a', 0, 7); } else { star(R, x - 3, y + 1, '#ff5a4e'); R(x, y + 4, 1, 1, YELLOW); bulb(x, y + 3, '#ff9a5a', 0, 6); } } },
  hearts: { gap: 10, cord: '#c23a70', at: (R, x, y, i) => heart(R, x - 3, y, ['#e2356b', '#ff8fb0', WHITE][i % 3]) },
  flowers: { gap: 6, cord: GREEN, at: (R, x, y, i) => { R(x - 2, y, 4, 2, '#5bb04f'); flower(R, x, y + 1, ['#f07aa8', WHITE, '#c7adf5', '#ffd23f'][i % 4]); } },
  lotus: { gap: 9, cord: GREEN, at: (R, x, y, i) => { R(x - 3, y + 3, 7, 1, '#3f9f6b'); R(x - 2, y + 1, 5, 2, i % 2 ? '#ffd3e2' : '#f58fb5'); R(x - 1, y, 1, 1, '#f58fb5'); R(x + 1, y, 1, 1, '#f58fb5'); } },
  flags: { gap: 11, cord: '#f2e6c8', at: (R, x, y) => { flag(R, x - 4, y, 9, 6); } },
  five: { gap: 10, cord: '#6b4a1c', at: (R, x, y) => FIVE.slice(0, 4).forEach((c, k) => R(x - 4 + k, y + k, 8 - k * 2, 8 - k * 2, c)) },
  bunting: { gap: 7, cord: WHITE, at: (R, x, y, i) => { const c = PARTY[i % 5]; R(x - 2, y, 5, 2, c); R(x - 1, y + 2, 3, 2, c); R(x, y + 4, 1, 1, c); } },
  leaves: { gap: 8, cord: '#8a5a2b', at: (R, x, y, i) => { const c = ['#e0a92e', '#c96a2a', '#d9483a'][i % 3]; if (i % 4 === 3) { box(R, x - 2, y + 1, 5, 4, '#3f8fd6'); R(x, y + 1, 1, 4, WHITE); } else { R(x - 1, y, 3, 4, c); R(x - 2, y + 1, 5, 2, c); } } },
};
function hang(R, kind, x, y, w, sag, bulb) {
  const { gap, cord, at } = HANG[kind];
  const span = w / Math.max(1, round(w / 34));
  const low = (i) => round(sag * (1 - ((((i % span) / span) * 2 - 1) ** 2)));
  for (let i = 0; i < w; i++) R(x + i, y + low(i), 1, 1, cord);
  for (let i = round(gap / 2), n = 0; i < w; i += gap, n++) at(R, x + i, y + low(i) + 1, n, bulb);
}

/* ---------- Mỗi ngày lễ một bộ ---------- */

const FLAG_POLE = (R, cx, by) => { pole(R, cx - 10, by, 72, '#c9ced6', WHITE); disc(R, cx - 9, by - 73, 2, GOLD); box(R, cx - 14, by - 4, 11, 3, '#9aa0a6'); };
const BLOSSOM = { leaf: ['#3a7a3a', '#4f9a48', '#7cc065'] };
/**
 * `tree(n)`: màu tán cây và hoa trên cây thứ `n`. `rope`: dây dưới mái. `ground`: màu những thứ rơi trên đất, `snow`: phủ tuyết.
 * `west`, `north`, `stage`, `side`, `pot`: hình ở các chỗ bày trong FEST_SPOTS. `live`: phần cử động của chỗ cùng tên.
 * `bright`: các chỗ tự sáng trong đêm. `lamp`: thứ treo trên cột đèn, `door`: thứ hai bên cửa nhà, `water`: đèn thả trên hồ, `hat`: mũ của mọi người, xem HATS.
 */
export const ART = {
  newyear: { rope: 'gold', tree: () => ({ bulbs: [GOLD, '#9fd8ff', WHITE] }), ground: PARTY, north: clock, west: balloons([GOLD, '#e6ecf5', '#8f6be0', '#4aa8ea']), stage: party, side: (R, cx, by) => { gift(R, cx - 7, by - 10, 9, 8, '#8f6be0', GOLD); gift(R, cx, by - 17, 7, 6, '#4aa8ea', WHITE); shade(R, cx, by, 16); },
    pot: potOf('#5a4fcf', (R, cx, by) => { box(R, cx - 2, by - 13, 4, 5, GOLD); }), live: { pot: sparkler }, bright: ['north'], lamp: (R, x, y) => star(R, x - 3, y, GOLD), hat: 'party' },
  tet: { rope: 'lanterns', tree: (n) => ({ ...BLOSSOM, dots: n % 2 ? ['#ff9fbb', '#ffd1dd', '#f2739a'] : ['#ffd23f', '#ffe88a', '#f7b21e'] }), ground: ['#ff9fbb', '#ffd23f', '#ffd1dd', '#e8303a'],
    north: (R, cx, by) => { blossomTree(R, cx, by, 34, ['#ffd23f', '#ffe88a', '#f7b21e'], '#a8242c'); for (const [x, y] of [[-15, -38], [12, -40], [-8, -26], [7, -28], [-1, -46]]) { R(cx + x + 2, by + y - 3, 1, 3, INK); box(R, cx + x, by + y, 4, 7, '#e8303a', '#7a1015'); R(cx + x + 1, by + y + 2, 2, 2, GOLD); } scroll(R, cx - 24, by - 36, 32); scroll(R, cx + 19, by - 36, 32); },
    west: treePole, stage: null, side: (R, cx, by) => { shade(R, cx, by, 18); banhChung(R, cx - 8, by - 12); banhChung(R, cx - 4, by - 22); disc(R, cx + 5, by - 6, 5, '#2f7a3a'); R(cx + 3, by - 10, 1, 8, '#1b4a24'); R(cx + 6, by - 10, 1, 8, '#1b4a24'); R(cx + 3, by - 7, 4, 3, RED); },
    pot: (R, cx, by, bulb, i) => { if (i % 2) blossomTree(R, cx, by, 17, ['#ff9fbb', '#f2739a', '#ffd1dd'], '#2f67b8'); else { pot(R, cx, by, '#a8242c'); kumquat(R, cx, by); } }, live: { stage: lion }, lamp: (R, x, y, bulb) => { lantern(R, x - 3, y - 1); bulb(x, y + 1, '#ffb35a', 0, 7); }, door: 'scroll', hat: 'turban' },
  lantern: { rope: 'lanterns', tree: () => ({ bulbs: ['#ffb35a', '#ffd98a'] }), ground: null, north: pagoda, west: lanternPole, stage: offering, side: (R, cx, by) => { shade(R, cx, by, 16); R(cx - 7, by - 26, 14, 2, '#7a3a24'); R(cx - 7, by - 26, 2, 24, '#7a3a24'); R(cx + 5, by - 26, 2, 24, '#7a3a24'); R(cx - 3, by - 22, 6, 9, '#b8862e'); R(cx - 4, by - 14, 8, 3, '#d9a64f'); R(cx - 1, by - 11, 2, 2, '#6b4a1c'); },
    pot: (R, cx, by, bulb) => { shade(R, cx, by, 16); R(cx - 8, by - 5, 16, 3, '#3f9f6b'); lotus(R, cx, by - 4, 1); bulb(cx, by - 9, '#ffd98a', 1, 9); }, live: { stage: (R, cx, by, t) => smoke(R, cx + 1, by - 22, t) }, water: true, lamp: (R, x, y, bulb) => { lantern(R, x - 3, y - 1, '#e8742a'); bulb(x, y + 1, '#ffb35a', 0, 7); }, hat: 'turban' },
  valentine: { rope: 'hearts', tree: () => ({ dots: ['#e2356b', '#ff8fb0', '#ffd1dd'] }), ground: ['#e2356b', '#ff8fb0', '#ffd1dd'], north: heartArch, west: balloons(['#e2356b', '#ff8fb0', '#ffb0c8', '#c23a70'], heartBalloon), stage: teddy, side: (R, cx, by) => { shade(R, cx, by, 14); R(cx - 1, by - 9, 3, 8, '#8a5a2b'); box(R, cx - 7, by - 20, 14, 11, '#e2356b'); R(cx - 7, by - 20, 14, 2, '#ff8fb0'); R(cx - 4, by - 15, 8, 1, INK); heart(R, cx - 3, by - 28, WHITE); },
    pot: potOf('#fffbe6', bush(['#e2356b', '#ff8fb0', '#e2356b'])), lamp: (R, x, y) => heart(R, x - 3, y, '#e2356b'), hat: 'hearts' },
  women: { rope: 'flowers', tree: () => ({ dots: ['#f07aa8', WHITE, '#c7adf5'] }), ground: ['#f07aa8', '#c7adf5', WHITE], north: bouquet(['#f07aa8', '#c7adf5', '#ffd23f', WHITE]), west: flowerTower(['#f07aa8', '#c7adf5', WHITE]), stage: cart(['#f07aa8', '#ffd23f', '#c7adf5']), side: (R, cx, by) => { shade(R, cx, by, 16); gift(R, cx - 7, by - 12, 14, 10, '#c7adf5', '#f07aa8'); },
    pot: potOf('#fffbe6', tulips(['#f07aa8', '#ffd23f', '#c7adf5'])), lamp: (R, x, y) => { R(x - 4, y, 8, 5, GREEN); for (const [i, c] of [[-3, PINK], [0, WHITE], [3, '#c7adf5']]) flower(R, x + i, y + 2, c); }, hat: 'flower' },
  kings: { rope: 'five', tree: () => ({ leaf: ['#4a6b2a', '#6b8f3a', '#a9b84a'] }), ground: ['#e0a92e', '#8fbf4a'], north: templeGate, west: FLAG_POLE, stage: drum, side: (R, cx, by) => { shade(R, cx, by, 14); R(cx - 5, by - 8, 10, 6, '#b8862e'); R(cx - 7, by - 11, 14, 3, '#d9a64f'); R(cx - 5, by - 3, 2, 2, '#6b4a1c'); R(cx + 3, by - 3, 2, 2, '#6b4a1c'); for (const x of [-2, 0, 2]) R(cx + x, by - 18, 1, 7, '#a8431a'); },
    pot: (R, cx, by, bulb, i) => { shade(R, cx, by, 16); R(cx - 7, by - 6, 14, 4, '#a8431a'); R(cx - 7, by - 6, 14, 1, GOLD); if (i % 2) { disc(R, cx, by - 9, 5, '#cfc7b4'); disc(R, cx, by - 10, 4, '#fffbe6'); } else banhChung(R, cx - 5, by - 16); }, live: { west: (R, cx, by, t) => fiveFlag(R, cx - 7, by - 70, t), side: (R, cx, by, t) => smoke(R, cx, by - 18, t) }, lamp: (R, x, y) => HANG.five.at(R, x, y), hat: 'feather' },
  reunion: { rope: 'flags', tree: () => ({ dots: ['#e8303a', '#ffd23f'] }), ground: ['#e8303a', '#ffd23f'], north: dateArch('30/4'), west: FLAG_POLE, stage: band, side: (R, cx, by) => { shade(R, cx, by, 14); box(R, cx - 5, by - 7, 10, 5, '#4aa8ea'); R(cx - 4, by - 14, 8, 5, WHITE); R(cx + 3, by - 17, 4, 4, WHITE); R(cx + 7, by - 16, 2, 1, '#ff9a2e'); R(cx + 5, by - 16, 1, 1, INK); R(cx - 8, by - 12, 5, 2, WHITE); R(cx - 3, by - 20, 5, 7, '#eef4fb'); R(cx - 5, by - 22, 4, 4, '#eef4fb'); R(cx - 1, by - 9, 1, 2, '#ff9a2e'); },
    pot: potOf(RED, bush(['#ffd23f', '#ff9a2e', '#ffd23f'])), live: { west: (R, cx, by, t) => vnFlag(R, cx - 7, by - 70, t) }, lamp: (R, x, y) => flag(R, x - 6, y, 13, 9), hat: 'headband' },
  children: { rope: 'bunting', tree: () => ({ dots: PARTY }), ground: PARTY, north: carousel, west: balloons(PARTY), stage: train, side: (R, cx, by) => { shade(R, cx, by, 16); disc(R, cx - 4, by - 3, 2, INK); disc(R, cx + 4, by - 3, 2, INK); box(R, cx - 7, by - 13, 14, 9, '#bfeaf7'); R(cx - 3, by - 11, 6, 4, '#ffb0c8'); R(cx - 1, by - 7, 2, 2, '#c98a4b'); R(cx, by - 23, 1, 10, INK); for (let i = 0; i < 4; i++) R(cx - 8 + i * 4, by - 26, 4, 4, i % 2 ? WHITE : '#e8505b'); },
    pot: potOf('#ffd23f', pinwheel), live: { north: horses, pot: spin }, lamp: (R, x, y) => HANG.bunting.at(R, x, y, 0), hat: 'propeller' },
  national: { rope: 'flags', tree: () => ({ dots: ['#ffd23f', '#e8303a'] }), ground: ['#e8303a', '#ffd23f'], north: starTower, west: FLAG_POLE, stage: band, side: lotusPot,
    pot: (R, cx, by, bulb, i) => { if (i % 2) lotusPot(R, cx, by); else potOf(RED, bush(['#ffd23f', '#e8303a']))(R, cx, by); }, live: { west: (R, cx, by, t) => vnFlag(R, cx - 7, by - 70, t) }, lamp: (R, x, y) => flag(R, x - 6, y, 13, 9), hat: 'headband' },
  moon: { rope: 'stars', tree: () => ({ bulbs: ['#ffb35a', '#ff7a5a', '#ffe58a'] }), ground: null, north: moonStand, west: starLantern, stage: null, side: mooncakes,
    pot: (R, cx, by, bulb, i) => { const c = ['#e8742a', RED, '#5cc97a', '#4aa8ea'][i % 4]; shade(R, cx, by, 14); R(cx - 6, by - 4, 12, 2, GOLD); box(R, cx - 5, by - 17, 10, 12, c); for (const x of [-3, 1]) R(cx + x, by - 14, 2, 6, '#ffe9a3'); R(cx - 7, by - 20, 14, 2, GOLD); R(cx - 4, by - 22, 8, 2, c); R(cx - 1, by - 24, 2, 2, GOLD); bulb(cx, by - 11, '#ffd98a', 0, 11); }, live: { stage: lion }, bright: ['north', 'west', 'pot'], water: true, lamp: (R, x, y, bulb) => { lantern(R, x - 3, y - 1); bulb(x, y + 1, '#ffb35a', 0, 7); }, hat: 'rabbit' },
  vnwomen: { rope: 'lotus', tree: () => ({ dots: ['#f58fb5', '#ffd3e2', WHITE] }), ground: ['#f58fb5', '#ffd3e2'], north: giantLotus, west: (R, cx, by) => { pole(R, cx - 9, by, 66, '#8fb84a', '#c3df8a'); R(cx - 9, by - 66, 19, 2, '#8fb84a'); R(cx + 5, by - 64, 1, 50, '#d9a566'); for (let k = 0; k < 4; k++) for (let j = 0; j < 7; j++) { R(cx + 5 - j, by - 62 + k * 13 + j, j * 2 + 1, 1, j === 5 ? '#c49a55' : '#f3dfa2'); } flower(R, cx + 5, by - 9, '#f58fb5'); },
    stage: cart(['#f58fb5', WHITE, '#ffd3e2']), side: (R, cx, by) => { shade(R, cx, by, 16); gift(R, cx - 7, by - 12, 14, 10, '#5fb89c', '#ffd3e2'); }, pot: lotusPot, lamp: (R, x, y) => HANG.lotus.at(R, x, y, 0), hat: 'conical' },
  teachers: { rope: 'leaves', tree: (n) => ({ leaf: n % 2 ? ['#a8541a', '#d97a2a', '#f0a94a'] : ['#b8801a', '#e0a92e', '#f7d060'] }), ground: ['#e0a92e', '#c96a2a', '#d9483a'], north: blackboard, west: bookStack, stage: desk, side: (R, cx, by) => { shade(R, cx, by, 14); box(R, cx - 5, by - 10, 10, 9, '#3f8fd6'); for (const [x, h, c] of [[-4, 9, '#ffd23f'], [-1, 12, '#e8505b'], [2, 8, '#5cc97a']]) { R(cx + x, by - 10 - h, 3, h, c); R(cx + x, by - 12 - h, 3, 2, '#f3d0a8'); R(cx + x + 1, by - 13 - h, 1, 1, INK); } },
    pot: potOf('#8a5a2b', (R, cx, by) => { for (const [x, y] of [[-4, -19], [3, -23]]) { R(cx + x, by + y, 1, -9 - y, GREEN); disc(R, cx + x, by + y, 4, '#ffd23f'); disc(R, cx + x, by + y, 2, '#6b4423'); } R(cx - 2, by - 13, 5, 2, '#5bb04f'); }), lamp: (R, x, y) => { flower(R, x, y + 2, '#ffd23f', '#c2571f'); R(x - 1, y + 4, 3, 4, '#c96a2a'); }, hat: 'grad' },
  noel: { rope: 'lights', snow: true, tree: () => ({ leaf: ['#1b5a30', '#2a7a40', '#39934f'], snow: true, bulbs: PARTY }), ground: null, north: (R, cx, by, bulb) => { fir(R, cx, by, 72, 42, true, bulb); bigStar(R, cx - 5, by - 81, GOLD); bulb(cx, by - 76, GOLD, 1, 10); gift(R, cx - 18, by - 9, 9, 7, RED, GOLD); gift(R, cx + 8, by - 11, 10, 9, '#4aa8ea', WHITE); gift(R, cx - 8, by - 7, 7, 5, '#5cc97a', RED); }, west: candyPole, stage: santa, side: snowman,
    pot: (R, cx, by, bulb, i) => { if (i % 2) { shade(R, cx, by, 14); gift(R, cx - 7, by - 9, 8, 7, RED, GOLD); gift(R, cx - 3, by - 17, 7, 6, '#5cc97a', WHITE); for (let j = 0; j < 16; j++) R(cx + 4, by - 2 - j, 2, 1, floor(j / 3) % 2 ? RED : WHITE); R(cx + 4, by - 20, 5, 2, RED); R(cx + 7, by - 19, 2, 3, WHITE); } else { pot(R, cx, by, RED); fir(R, cx, by - 7, 24, 15, true, bulb); } }, live: { stage: santaArm }, lamp: (R, x, y) => { disc(R, x, y + 3, 4, '#2a7a40'); disc(R, x, y + 3, 1, WHITE); R(x - 2, y + 6, 4, 2, RED); }, hat: 'santa' },
};

/** Chân của từng chỗ bày, theo điểm ảnh: { west: [[cx, by]], …, pots: [[cx, by], …] }. */
const foot = ([x, y, w = 1, h = 1]) => [x * T + (w * T) / 2, (y + h) * T];
const PLACES = Object.entries(FEST_SPOTS).flatMap(([name, box]) => (name === 'pots' ? box.map((spot, i) => ['pot', ...foot(spot), i]) : [[name, ...foot(box), 0]]));

function paintTree(R, [x, y], n, { leaf = ['#2e7a33', '#3a8f3c', '#5bb04f'], dots, bulbs, snow }, bulb) {
  const [px, py] = [x * T, y * T];
  disc(R, px + 8, py + 6, 7, leaf[0]); disc(R, px + 7, py + 5, 5, leaf[1]); disc(R, px + 6, py + 3, 2, leaf[2]);
  if (snow) { R(px + 4, py - 1, 8, 2, WHITE); R(px + 2, py + 1, 6, 2, WHITE); R(px + 10, py + 2, 3, 1, WHITE); R(px + 1, py + 6, 4, 1, WHITE); }
  const spots = [[4, 2], [10, 1], [7, 5], [12, 6], [3, 8], [9, 9], [6, 11], [13, 9], [1, 5]];
  if (dots) spots.forEach(([i, j], k) => { R(px + i, py + j, 2, 2, dots[(k + n) % dots.length]); if (k % 3 === 0) R(px + i + 3, py + j + 1, 1, 1, dots[(k + 1) % dots.length]); });
  if (bulbs) spots.filter((_, k) => (k + n) % 2).forEach(([i, j], k) => { R(px + i, py + j, 1, 1, bulbs[k % bulbs.length]); bulb(px + i, py + j, bulbs[k % bulbs.length]); });
}

/**
 * Phần đất của bộ `id`: tuyết phủ, hoa và giấy màu rơi. Vẽ trước hàng rào, cây và nhà để không đè lên chúng.
 */
export function dressGround(R, id) {
  const art = ART[id];
  for (let y = 0; y < SIZE.h; y++) {
    for (let x = 0; x < SIZE.w; x++) {
      const [px, py, kind, n] = [x * T, y * T, ground[y][x], noise(x + 3, y + 7)];
      const soft = ['grass', 'garden', 'fence', 'gate'].includes(kind);
      if (art.snow && soft) { R(px, py, T, T, (x + y) % 2 ? '#eaf2f8' : '#f3f8fc'); if (n % 3 === 0) R(px + (n % 11), py + (n % 13), 4, 1, '#d3e2ee'); if (n % 5 === 0) R(px + (n % 9) + 3, py + (n % 7) + 5, 2, 2, WHITE); }
      if (art.snow && kind === 'plaza' && n % 3 === 0) { R(px + (n % 8), py + (n % 10), 7, 3, '#f3f8fc'); R(px + (n % 8) + 1, py + (n % 10) - 1, 4, 1, '#f3f8fc'); }
      if (art.ground && ['grass', 'plaza', 'garden', 'road'].includes(kind) && n % 3) for (let k = 0; k < (soft ? 2 : 1); k++) { const m = noise(x + k * 31, y + k * 17); R(px + (m % 14), py + ((m >>> 4) % 14), m % 2 ? 2 : 1, m % 2 ? 1 : 2, art.ground[(m >>> 8) % art.ground.length]); }
    }
  }
}
/**
 * Vẽ phần đứng yên của bộ `id` đè lên bản đồ đã vẽ sẵn. `year`: năm của sự kiện, để ghi lên đồng hồ. Trả về các bóng đèn: [{ x, y, c, r, glow, n }].
 * `leaf`: hàm tô của ô rừng ngoài rìa bản đồ, để cả rừng cũng đổi theo.
 */
export function dressTown(R, leaf, id, year) {
  const art = ART[id];
  const bulbs = [];
  const bulb = (x, y, c, r = 0, glow = 0) => bulbs.push({ x, y, c, r, glow, n: bulbs.length });
  // Trời tuyết thì trên thanh rào cũng đọng tuyết.
  if (art.snow) for (let y = 0; y < SIZE.h; y++) for (let x = 0; x < SIZE.w; x++) if (ground[y][x] === 'fence') { const [px, py] = [x * T, y * T]; if (ground[y][x - 1] === 'fence' || ground[y][x + 1] === 'fence') R(px, py + 4, T, 2, WHITE); else R(px + 6, py, 4, 2, WHITE); }
  const [nx, ny, nw, nh] = FEST_SPOTS.north;
  for (const [x, y] of trees) if (x >= nx && x < nx + nw && y >= ny && y < ny + nh) for (const [i, c] of [[0, art.snow ? '#eaf2f8' : '#74b94f']]) R(x * T, y * T - 2, T, T + 2 + i, c); // cây ở chỗ bày món lớn thì nhổ tạm
  trees.forEach(([x, y], n) => { if (!(x >= nx && x < nx + nw && y >= ny && y < ny + nh)) { if (art.snow) R(x * T + 2, y * T + 14, 12, 2, '#d3e2ee'); paintTree(R, [x, y], n, art.tree(n), bulb); } });
  if (leaf) { if (art.snow) leaf(0, 0, T, T, '#dfeaf2'); leaf(6, 10, 4, 6, '#6b4423'); paintTree(leaf, [0, 0], 0, art.tree(0), () => {}); }
  for (const b of BUILDINGS) {
    const [px, py, w, h] = [b.x * T, b.y * T, b.w * T, b.h * T];
    const eave = b.id === 'tower' ? py + 19 : py + round(h * 0.42);
    if (art.snow) { R(px - 2, py - 4, w + 4, 5, WHITE); for (let i = 0; i < w + 2; i += 7) R(px - 2 + i, py + 1, 4 + (noise(i, b.x) % 3), 1 + (noise(i, b.y) % 3), WHITE); R(px - 2, eave - 1, w + 4, 2, '#e3eef6'); }
    hang(R, art.rope, px - 2, eave + 1, w + 4, 2, bulb);
    if (art.door === 'scroll' && b.id !== 'tower') for (const x of [px + w / 2 - 15, px + w / 2 + 10]) scroll(R, x, py + h - 16, 14);
  }
  for (const [x, w] of [[1, 12], [15, 12]]) hang(R, art.rope, x * T, 12 * T + 3, w * T, 2, bulb);
  for (const p of PROPS) if (p.kind === 'lamp') art.lamp(R, p.x * T + 8, p.y * T - 3, bulb);
  for (const [name, cx, by, i] of PLACES) art[name]?.(R, cx, by, bulb, i, { year });
  return bulbs;
}

const POND = [[23, 18.6], [24.4, 19.3], [22.6, 19.4]];
/** Phần cử động dưới chân mọi người. `seen(cx, by)`: chỗ đó có trong màn hình không. */
export function drawFest(R, id, t, seen) {
  const { live = {}, water } = ART[id];
  for (const [name, cx, by, i] of PLACES) if (live[name] && seen(cx, by)) live[name](R, cx, by, name === 'pot' ? t + i * 0.7 : t);
  if (water) POND.forEach(([x, y], i) => { const [cx, cy] = [round(x * T + sin(t * 0.5 + i * 2) * 4), round(y * T + sin(t * 1.3 + i) * 1)]; if (!seen(cx, cy)) return; disc(R, cx, cy, 8, 'rgba(255,190,90,.2)'); R(cx - 4, cy + 2, 9, 2, '#3f9f6b'); lotus(R, cx, cy + 3, 0.6); R(cx, cy - 2, 1, 2, '#fff3b8'); });
}
/** Ban đêm các món tự sáng (`bright`) được vẽ lại trên lớp tối, trừ phần chân, vì có thể có người đứng trước. */
export function drawBright(R, id, year, seen) {
  const { bright = [] } = ART[id];
  for (const [name, cx, by, i] of PLACES) if (bright.includes(name) && seen(cx, by)) ART[id][name]((x, y, w, h, c) => y + h < by - 8 && R(x, y, w, h, c), cx, by, () => {}, i, { year });
}
/** Đèn, vẽ sau lớp tối của ban đêm. Đèn dây thay nhau sáng, đèn lớn thì thở nhẹ. */
export function drawBulbs(R, bulbs, t, dark, seen) {
  for (const { x, y, c, r, glow, n } of bulbs) {
    if (!seen(x, y)) continue;
    if (glow && dark) disc(R, x, y, round(glow + sin(t * 2 + n) * 0.8), `${c}3a`);
    if (glow && !r) continue;
    const on = (n + floor(t * 2.2)) % 3 > 0;
    if (dark && on) R(x - 1, y - 1, 4 + r, 4 + r, `${c}55`);
    R(x - r, y - r, 1 + r * 2, 1 + r * 2, on ? c : `${c}88`);
    if (on) R(x, y, 1, 1, WHITE);
  }
}

/* ---------- Mũ của mọi người trong thị trấn ---------- */

/** Dáng của người thứ `n` khi đội mũ của bộ `id`. */
export const withHat = (look, id, n) => (id ? { ...look, fest: ART[id].hat, nth: n } : look);

/** Đầu của một người nằm ở x + 4…11, y…y + 8, xem paintPerson trong js/town-draw.js. */
export const HATS = {
  santa: (R, x, y) => { R(x + 3, y + 1, 10, 2, WHITE); R(x + 4, y - 2, 8, 3, RED); R(x + 6, y - 4, 5, 2, RED); R(x + 11, y - 3, 2, 3, RED); R(x + 12, y, 2, 2, WHITE); },
  party: (R, x, y, n) => { const c = PARTY[n % 5]; for (let i = 0; i < 7; i++) R(x + 8 - ((i + 2) >> 1), y - 5 + i, 1 + ((i + 1) >> 1) * 2, 1, i % 3 === 1 ? WHITE : c); R(x + 7, y - 7, 3, 2, GOLD); },
  turban: (R, x, y, n) => { const c = ['#22508c', RED, '#1f7a5b', '#8a2a6b'][n % 4]; R(x + 3, y, 10, 3, c); R(x + 4, y - 2, 8, 2, c); R(x + 3, y + 1, 10, 1, GOLD); R(x + 7, y - 1, 2, 1, GOLD); },
  hearts: (R, x, y) => { R(x + 4, y, 8, 1, '#c23a70'); for (const i of [3, 10]) { R(x + i + 1, y - 2, 1, 2, '#c23a70'); R(x + i - 1, y - 5, 2, 2, '#ff5a8a'); R(x + i + 2, y - 5, 2, 2, '#ff5a8a'); R(x + i - 1, y - 4, 5, 1, '#ff5a8a'); R(x + i, y - 3, 3, 1, '#ff5a8a'); } },
  flower: (R, x, y, n) => { const c = ['#f07aa8', '#c7adf5', '#ffd23f', '#ff8a6b'][n % 4]; R(x + 3, y + 1, 10, 1, '#5bb04f'); for (const i of [4, 8, 12]) { R(x + i - 1, y, 3, 1, i === 8 ? WHITE : c); R(x + i, y - 1, 1, 3, i === 8 ? WHITE : c); R(x + i, y, 1, 1, YELLOW); } },
  feather: (R, x, y) => { R(x + 3, y + 1, 10, 2, '#9c5426'); R(x + 3, y + 1, 10, 1, GOLD); for (const [i, h, c] of [[4, 5, '#f3dfa2'], [6, 7, '#e8505b'], [8, 8, WHITE], [10, 6, '#e8505b']]) R(x + i, y + 1 - h, 2, h, c); },
  headband: (R, x, y) => { R(x + 3, y + 2, 10, 2, RED); R(x + 7, y + 2, 2, 2, YELLOW); R(x + 13, y + 3, 2, 1, RED); R(x + 14, y + 4, 1, 2, RED); },
  propeller: (R, x, y) => { ['#e8505b', '#4aa8ea', '#ffd23f', '#5cc97a'].forEach((c, i) => R(x + 4 + i * 2, y - 1, 2, 3, c)); R(x + 3, y + 2, 10, 1, '#33406a'); R(x + 7, y - 3, 2, 2, INK); R(x + 4, y - 4, 4, 1, '#e8505b'); R(x + 8, y - 4, 4, 1, '#ffd23f'); },
  rabbit: (R, x, y) => { R(x + 4, y, 8, 1, WHITE); for (const i of [4, 9]) { R(x + i, y - 6, 3, 7, WHITE); R(x + i + 1, y - 5, 1, 5, '#ffb0c8'); } },
  conical: (R, x, y) => { for (let i = 0; i < 6; i++) R(x + 7 - i - (i > 4 ? 1 : 0), y - 4 + i, 2 + i * 2 + (i > 4 ? 2 : 0), 1, i % 2 ? '#e3c57f' : '#f3dfa2'); R(x + 7, y - 4, 2, 1, WHITE); },
  grad: (R, x, y) => { R(x + 4, y, 8, 3, '#22283a'); R(x + 2, y - 2, 12, 2, '#33406a'); R(x + 5, y - 3, 6, 1, '#33406a'); R(x + 13, y - 1, 1, 5, GOLD); },
};
