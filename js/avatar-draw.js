// Vẽ nhân vật của người học, các món mặc lên người và bạn đồng hành, bằng các hình chữ nhật như js/town-draw.js. Danh sách món nằm trong js/gear.js.
import { digits, halo, swarm } from './effects.js';
import { epicArt } from './epic-draw.js';
import { everydayArt } from './everyday-draw.js';
import { festiveArt } from './festive-draw.js';
import { GEAR, HAIRS, PERFECT, SHIRTS, SKINS, TINTS, avatarOf, fxOf } from './gear.js';
import { STILL, animate, canMove } from './motion.js';
import { FRAMES as BEATS, STAND, idlePose } from './poses.js';
import { styleArt } from './style-draw.js';
import { brush, disc } from './town-draw.js';

const [INK, GOLD, WHITE, SHADE] = ['#14172b', '#ffc93c', '#f7f8fc', 'rgba(10,12,30,.2)'];
/** Một khối có viền đậm, bốn góc khuyết. */
const box = (R, x, y, w, h, color) => { R(x + 1, y, w - 2, h, INK); R(x, y + 1, w, h - 2, INK); R(x + 1, y + 1, w - 2, h - 2, color); };

/** Món huyền thoại nhận thêm giây `t` để cử động. Dao động quanh hình lúc đứng yên. */
const sway = (t, speed, size) => Math.round(Math.sin((t - STILL) * speed) * size);
/** Hạt của một bộ trong khung `w` × `h` đặt ở `x`, `y`. */
const motes = (R, set, t, x, y, w, h, n, more) => swarm((i, j, a, b, c) => R(x + i, y + j, a, b, c), set, t, w, h, { n, ...more });

/* ---------- Tóc: khuôn 32 × 38, đầu nằm ở x 7–24, y 8–22 ---------- */

const cap = (R, c) => {
  box(R, 6, 6, 20, 9, c); R(7, 13, 18, 2, c);
  for (const [x, w] of [[8, 3], [13, 2], [18, 5]]) R(x, 15, w, 1, c);
  R(6, 12, 1, 5, INK); R(25, 12, 1, 5, INK); R(7, 13, 1, 4, c); R(24, 13, 1, 4, c); R(9, 8, 6, 1, 'rgba(255,255,255,.25)');
};
const sides = (R, c, down) => { for (const [x, edge] of [[5, 5], [24, 26]]) { R(x, 11, 3, down, INK); R(edge === 5 ? 6 : 24, 11, 2, down - 1, c); } };
/** `back` vẽ trước thân, `front` vẽ sau mặt, `top` là phần nhô lên vẽ sau cùng, bỏ đi khi đội mũ. */
const HAIR = {
  short: { front: cap },
  bob: { front: (R, c) => { cap(R, c); sides(R, c, 11); } },
  long: { back: (R, c) => box(R, 4, 11, 24, 19, c), front: (R, c) => { cap(R, c); sides(R, c, 12); } },
  bun: { top: (R, c) => { box(R, 11, 0, 10, 8, c); R(13, 2, 4, 1, 'rgba(255,255,255,.25)'); }, front: cap },
  curly: { back: (R, c) => { for (const [x, y] of [[2, 14], [3, 18], [24, 14], [23, 18]]) box(R, x, y, 6, 6, c); }, front: (R, c) => { cap(R, c); for (const [x, y] of [[2, 9], [24, 9]]) box(R, x, y, 6, 7, c); },
    top: (R, c) => { for (const [x, y] of [[4, 5], [22, 5], [8, 2], [18, 2], [13, 1]]) box(R, x, y, 6, 6, c); R(7, 7, 18, 6, c); for (const [x, y] of [[9, 4], [14, 3], [19, 4], [6, 7], [23, 7], [11, 8], [17, 9]]) R(x, y, 2, 1, 'rgba(255,255,255,.28)'); } },
  spiky: { front: cap, top: (R, c) => { const tips = [[6, 3], [10, 0], [14, 2], [18, 0], [22, 3]]; for (const [x, y] of tips) { R(x, y + 2, 4, 6, INK); R(x + 1, y, 2, 2, INK); } for (const [x, y] of tips) { R(x + 1, y + 1, 2, 2, c); R(x, y + 3, 4, 6, c); } R(5, 6, 1, 4, INK); R(26, 6, 1, 4, INK); R(9, 8, 5, 1, 'rgba(255,255,255,.25)'); } },
};

/* ---------- Đồ mặc ---------- */

/** `body`, `sleeve`, `pants`: màu nền. `over`: phần vẽ thêm lên thân, thân nằm ở x 9–22, y 23–31. */
const OUTFITS = {
  'office-shirt': { body: WHITE, sleeve: WHITE, pants: '#2f3a55', over: (R) => { R(13, 23, 2, 2, '#cfd6e4'); R(17, 23, 2, 2, '#cfd6e4'); R(15, 23, 2, 2, '#a82f2f'); R(15, 25, 2, 6, '#d1453b'); R(19, 26, 2, 1, '#9aa6bd'); } },
  'airport-uniform': { body: '#2c5aa0', sleeve: '#2c5aa0', pants: '#22335c', over: (R) => { R(13, 23, 6, 2, '#ffb23f'); R(14, 25, 2, 3, '#ffb23f'); R(16, 25, 2, 2, '#e08a1e'); for (const y of [27, 29]) R(18, y, 1, 1, GOLD); R(7, 28, 2, 1, GOLD); R(23, 28, 2, 1, GOLD); } },
  'food-apron': { pants: '#3b3f52', over: (R) => { R(11, 23, 1, 3, WHITE); R(20, 23, 1, 3, WHITE); R(11, 25, 10, 10, INK); R(11, 25, 10, 9, WHITE); R(13, 28, 6, 3, '#dde2ec'); R(13, 28, 6, 1, '#d1453b'); } },
  'hotel-robe': { body: '#f0bfd4', sleeve: '#f0bfd4', pants: '#f0bfd4', over: (R) => { box(R, 9, 30, 14, 6, '#f0bfd4'); R(10, 30, 12, 2, '#f0bfd4'); for (let i = 0; i < 4; i++) { R(12 + i, 23 + i, 2, 2, WHITE); R(18 - i, 23 + i, 2, 2, WHITE); } R(10, 28, 12, 2, '#c4698f'); R(14, 30, 2, 3, '#c4698f'); R(16, 32, 1, 3, 'rgba(120,40,80,.35)'); } },
  'site-vest': { pants: '#3c4a6b', over: (R) => { R(10, 24, 12, 7, '#ff7a1f'); R(10, 23, 3, 1, '#ff7a1f'); R(19, 23, 3, 1, '#ff7a1f'); R(12, 23, 2, 8, '#fff07a'); R(18, 23, 2, 8, '#fff07a'); R(10, 28, 12, 1, '#fff07a'); R(16, 24, 1, 7, INK); } },
  'clinic-coat': { body: WHITE, sleeve: WHITE, pants: '#6f9cc4', over: (R) => { box(R, 9, 30, 14, 6, WHITE); R(10, 30, 12, 2, WHITE); R(13, 23, 6, 2, '#6fc3df'); R(14, 25, 4, 1, '#6fc3df'); R(15, 26, 2, 1, '#6fc3df'); R(16, 27, 1, 8, '#b9c4d6'); R(18, 28, 3, 1, '#b9c4d6'); R(19, 26, 1, 2, '#d1453b'); R(11, 32, 3, 1, '#b9c4d6'); R(18, 32, 3, 1, '#b9c4d6'); } },
  'tet-dress': { body: '#d1303b', sleeve: '#d1303b', pants: '#f7e7b5', over: (R) => { box(R, 10, 30, 12, 7, '#d1303b'); R(11, 29, 10, 2, '#d1303b'); R(13, 23, 6, 1, GOLD); R(17, 24, 1, 1, GOLD); R(19, 25, 1, 1, GOLD); for (const [x, y] of [[12, 26], [18, 29], [12, 33], [17, 34]]) { R(x, y + 1, 3, 1, GOLD); R(x + 1, y, 1, 3, GOLD); R(x + 1, y + 1, 1, 1, WHITE); } } },
  'wear-sweater': { body: '#c2574a', sleeve: '#c2574a', pants: '#3b4668', over: (R) => { R(12, 23, 8, 1, '#8f3a30'); for (let x = 10; x < 22; x++) { R(x, x % 4 < 2 ? 25 : 26, 1, 1, WHITE); R(x, x % 4 < 2 ? 28 : 27, 1, 1, '#ffd9a0'); } R(10, 30, 12, 1, '#8f3a30'); } },
  'wear-raincoat': { body: '#f2c230', sleeve: '#f2c230', pants: '#3f8f6b', over: (R) => { box(R, 9, 30, 14, 5, '#f2c230'); R(10, 30, 12, 2, '#f2c230'); R(11, 23, 10, 2, '#d99a1b'); R(15, 25, 1, 9, '#d99a1b'); for (const y of [26, 29, 32]) R(17, y, 1, 1, INK); R(18, 31, 3, 1, '#d99a1b'); R(11, 31, 3, 1, '#d99a1b'); } },
  'wear-suit': { body: '#33406a', sleeve: '#33406a', pants: '#2a3454', over: (R) => { R(13, 23, 6, 2, WHITE); R(14, 25, 4, 2, WHITE); R(15, 27, 2, 1, WHITE); R(15, 23, 2, 5, '#3fa7d6'); R(12, 23, 1, 3, '#1f2947'); R(19, 23, 1, 3, '#1f2947'); R(13, 25, 1, 2, '#1f2947'); R(18, 25, 1, 2, '#1f2947'); R(16, 29, 1, 1, GOLD); R(19, 27, 2, 1, WHITE); } },
  'perfect-gown': { body: '#2b3580', sleeve: '#2b3580', pants: '#2b3580', over: (R) => {
    box(R, 8, 30, 16, 7, '#2b3580'); R(9, 29, 14, 2, '#2b3580'); R(9, 34, 14, 2, GOLD); R(9, 34, 14, 1, '#fff0b0');
    R(9, 23, 3, 9, '#fff6df'); R(20, 23, 3, 9, '#fff6df'); R(12, 23, 1, 11, GOLD); R(19, 23, 1, 11, GOLD); R(9, 31, 3, 3, '#fff6df'); R(20, 31, 3, 3, '#fff6df');
    R(13, 23, 6, 1, WHITE); digits(R, '990', 10, 27, INK); digits(R, '990', 10, 26, '#ffe06a');
  } },
};
/** `under`: vẽ trước đầu, `over`: vẽ sau tóc. */
const ACCS = {
  'office-glasses': { over: (R) => { for (const x of [10, 16]) { R(x, 15, 6, 6, '#23263a'); R(x + 1, 16, 4, 4, '#dff1ff'); R(x + 2, 16, 2, 3, INK); R(x + 2, 16, 1, 1, WHITE); } R(8, 16, 2, 1, '#23263a'); R(22, 16, 2, 1, '#23263a'); } },
  'office-headset': { over: (R) => { box(R, 8, 4, 16, 4, '#4a5170'); box(R, 3, 12, 5, 8, '#4a5170'); box(R, 24, 12, 5, 8, '#4a5170'); R(4, 14, 1, 4, '#8fe0f7'); R(27, 14, 1, 4, '#8fe0f7'); R(5, 20, 1, 2, INK); R(5, 21, 5, 1, INK); R(9, 20, 3, 2, INK); R(10, 20, 1, 1, '#8fe0f7'); } },
  'airport-pillow': { under: (R) => { box(R, 4, 19, 24, 8, '#5b9bd8'); R(6, 21, 20, 1, '#9cc9f0'); R(15, 25, 2, 2, INK); } },
  'food-bow': { under: (R) => { box(R, 10, 23, 6, 5, '#d1453b'); box(R, 16, 23, 6, 5, '#d1453b'); R(15, 24, 2, 3, '#8f2525'); } },
  'hotel-mask': { over: (R) => { R(6, 11, 20, 2, '#4b3f9a'); box(R, 8, 9, 16, 6, '#7a67d8'); R(11, 12, 3, 1, WHITE); R(18, 12, 3, 1, WHITE); R(11, 11, 1, 1, WHITE); R(20, 11, 1, 1, WHITE); } },
  'site-goggles': { over: (R) => { R(6, 16, 20, 2, '#23263a'); box(R, 9, 14, 14, 7, '#ff9142'); R(11, 16, 4, 3, '#d8f3ff'); R(17, 16, 4, 3, '#d8f3ff'); for (const x of [12, 18]) R(x, 16, 2, 3, INK); } },
  'clinic-scope': { under: (R) => { for (const x of [11, 20]) { R(x - 1, 23, 3, 4, WHITE); R(x, 23, 1, 4, INK); } R(11, 26, 10, 3, WHITE); R(12, 27, 8, 1, INK); R(15, 28, 2, 1, INK); box(R, 13, 28, 6, 4, '#aeb9cc'); R(15, 29, 2, 1, WHITE); } },
  'wear-badge': { under: (R) => { for (const [x, y] of [[11, 23], [12, 24], [13, 25]]) { R(x, y, 1, 1, '#3f8fd6'); R(31 - x, y, 1, 1, '#3f8fd6'); } box(R, 12, 25, 8, 6, WHITE); R(13, 26, 2, 3, '#f1c6a0'); R(13, 26, 2, 1, '#5a3a22'); R(16, 27, 2, 1, '#3f8fd6'); R(16, 29, 2, 1, '#9aa6bd'); } },
  'wear-scarf': { under: (R) => { box(R, 7, 21, 18, 6, '#3f9f6b'); box(R, 17, 25, 6, 9, '#3f9f6b'); R(18, 25, 4, 1, '#3f9f6b'); R(8, 24, 16, 1, '#c9f0d8'); R(18, 28, 4, 1, '#c9f0d8'); R(18, 31, 4, 1, '#c9f0d8'); } },
  'wear-shades': { over: (R) => { R(7, 15, 18, 1, INK); for (const x of [9, 17]) { R(x, 15, 6, 4, INK); R(x + 1, 19, 4, 1, INK); R(x + 1, 16, 2, 1, '#7f8ec4'); R(x + 1, 17, 1, 1, '#7f8ec4'); } } },
};
const HATS = {
  'airport-cap': (R) => { box(R, 5, 2, 22, 8, '#2f4478'); R(6, 7, 20, 2, '#1b2950'); R(14, 3, 4, 4, GOLD); R(12, 4, 8, 1, GOLD); box(R, 7, 9, 18, 4, '#0f1220'); R(9, 10, 8, 1, '#4a5170'); },
  'food-hat': (R) => { box(R, 4, -2, 10, 10, WHITE); box(R, 18, -2, 10, 10, WHITE); box(R, 9, -5, 14, 13, WHITE); R(6, 4, 20, 4, WHITE); box(R, 7, 6, 18, 6, WHITE); R(8, 10, 16, 1, '#cfd6e4'); for (const x of [11, 15, 19]) R(x, 7, 1, 3, '#dde2ec'); },
  'hotel-cap': (R) => { box(R, 8, 0, 16, 11, '#c2353f'); R(9, 1, 4, 5, '#d95560'); R(9, 7, 14, 2, GOLD); R(14, -1, 4, 2, GOLD); },
  'site-helmet': (R) => { box(R, 6, 1, 20, 10, '#f7c531'); R(8, 3, 5, 2, '#ffe88a'); box(R, 13, -1, 6, 11, '#ffdf5e'); box(R, 4, 9, 24, 4, '#f7c531'); },
  'clinic-cap': (R) => { box(R, 6, 1, 20, 11, '#48ad94'); R(8, 2, 6, 1, '#8fdcc8'); R(7, 9, 18, 2, '#8fdcc8'); R(15, 3, 2, 5, WHITE); R(13, 4, 6, 2, WHITE); },
  'tet-hat': (R) => { for (let i = 0; i < 15; i++) { const half = Math.min(15, 1 + i); R(16 - half - 1, i - 4, half * 2 + 2, 1, INK); R(16 - half, i - 4, half * 2, 1, i % 3 === 2 ? '#d9bd74' : '#f3dfa2'); } R(1, 10, 30, 1, '#b98f45'); R(0, 11, 32, 1, INK); for (const x of [7, 24]) R(x, 12, 1, 9, '#d1303b'); R(12, 1, 1, 4, '#fff6d8'); R(10, 5, 1, 4, '#fff6d8'); },
  'fairy-wreath': (R, t) => {
    const ear = Math.max(0, sway(t, 2.3, 1.4)); // đôi sừng khẽ vươn lên
    for (const [x, side] of [[8, -1], [20, 1]]) for (const [i, y, w, h] of [[side * 4, -3 - ear, 4, 5 + ear], [side * 2, -6, 4, 7], [0, -1, 4, 9]]) box(R, x + i, y, w, h, '#e9d3a8');
    box(R, 5, 6, 22, 6, '#4fae6b'); for (let x = 6; x < 26; x += 3) { R(x, 7, 2, 1, '#8fe0a6'); R(x + 1, 9, 2, 1, '#2f8550'); }
    for (const [x, y, c] of [[5, 6, '#ff9fc0'], [11, 7, WHITE], [17, 6, '#ffc93c'], [22, 7, '#c7adf5']]) { R(x, y + 1, 5, 3, c); R(x + 1, y, 3, 5, c); R(x + 2, y + 2, 1, 1, '#d9771c'); }
    motes(R, 'fairy', t, -2, -8, 36, 22, 5);
    for (let i = 0; i < 3; i++) { const a = (t - STILL) * 1.5 + 3.5 + i * 2.1; R(Math.round(15 + Math.cos(a) * 16), Math.round(1 + Math.sin(a) * 6), 2, 2, '#fff7a8'); }
  },
  'perfect-crown': (R, t) => {
    const tips = [[4, -1], [10, -4], [18, -4], [24, -1]];
    for (const [x, y] of tips) { box(R, x, y, 5, 10, GOLD); R(x + 1, y + 1, 1, 6, '#fff0b0'); }
    box(R, 12, -7, 8, 15, GOLD); R(13, -6, 2, 8, '#fff0b0');
    box(R, 4, 4, 25, 8, GOLD); R(5, 4, 23, 2, GOLD); R(6, 5, 20, 1, '#fff0b0'); R(5, 10, 23, 1, '#d9951c');
    for (const [x, c] of [[6, '#4aa8ea'], [24, '#4aa8ea']]) { R(x, 7, 2, 2, c); R(x, 7, 1, 1, WHITE); }
    R(10, 5, 13, 7, '#2b3580'); digits(R, '990', 11, 6, '#ffe88a');
    const lit = Math.floor((t - STILL) * 3) % 4; // bốn viên ngọc sáng lần lượt
    tips.forEach(([x, y], i) => { box(R, x, y - 3, 5, 5, i === lit ? WHITE : '#ff7f8c'); R(x + 1, y - 2, 1, 1, WHITE); });
    disc(R, 16, -6, 4, INK); disc(R, 16, -6, 3, '#8fe0f7'); R(14, -8, 2, 2, WHITE);
    if (Math.sin((t - STILL) * 4) > -0.2) { R(16, -12, 1, 3, WHITE); R(21, -7, 3, 1, WHITE); R(9, -7, 3, 1, WHITE); }
  },
  'wear-beanie': (R) => { box(R, 13, -5, 6, 6, WHITE); box(R, 7, -1, 18, 11, '#3f8fd6'); R(8, 3, 16, 2, WHITE); R(10, 0, 5, 1, '#8cc4f2'); box(R, 5, 7, 22, 6, '#2b6cb0'); for (let x = 8; x < 26; x += 3) R(x, 8, 1, 4, '#5d9be0'); },
  'wear-beret': (R) => { R(17, -1, 3, 3, INK); R(18, -1, 1, 3, '#b8364e'); box(R, 4, 1, 25, 8, '#b8364e'); box(R, 6, 7, 20, 4, '#8c2338'); R(6, 8, 21, 1, '#b8364e'); R(8, 2, 9, 1, '#e07a8e'); },
  'wear-straw': (R) => { box(R, 8, -2, 16, 12, '#f0cf7a'); for (const y of [0, 2]) R(9, y, 14, 1, '#d9b357'); R(9, 4, 14, 3, '#d1453b'); box(R, 1, 7, 30, 5, '#f0cf7a'); for (let x = 3; x < 30; x += 4) R(x, 9, 2, 1, '#d9b357'); },
  'wear-tophat': (R) => { box(R, 8, -6, 16, 15, '#2f3452'); R(10, -4, 2, 8, '#5b6491'); R(9, 4, 14, 3, '#8a63c9'); box(R, 4, 7, 24, 4, '#2f3452'); R(6, 8, 8, 1, '#5b6491'); },
  'medal-crown': (R) => { for (const x of [6, 13, 20]) box(R, x, x === 13 ? -4 : -2, 6, 9, GOLD); box(R, 6, 3, 20, 8, GOLD); R(7, 3, 18, 3, GOLD); R(8, 0, 1, 5, '#fff0b0'); R(7, 8, 18, 1, '#d9951c'); R(15, 5, 2, 3, '#d1453b'); R(9, 6, 2, 2, '#5fb0ea'); R(21, 6, 2, 2, '#5fb0ea'); R(15, -2, 2, 1, WHITE); },
  'medal-cap': (R) => { box(R, 8, 3, 16, 9, '#23263a'); box(R, 12, -4, 8, 4, '#33406a'); box(R, 7, -2, 18, 4, '#33406a'); box(R, 2, 0, 28, 5, '#33406a'); R(5, 1, 10, 1, '#5b6aa3'); R(15, 0, 2, 1, GOLD); R(16, 2, 11, 1, GOLD); R(27, 2, 1, 9, GOLD); R(26, 10, 3, 4, GOLD); R(26, 12, 3, 1, '#d9951c'); },
};
/** Cầm ở bàn tay bên trái hình, tay nằm ở x 7–8, y 28–29. Bên phải là chỗ của bạn đồng hành. */
const HANDS = {
  'clinic-note': (R) => { box(R, 0, 19, 10, 13, '#a9713d'); R(2, 21, 6, 9, WHITE); R(3, 18, 4, 3, INK); R(4, 19, 2, 1, '#cfd6e0'); R(3, 22, 1, 3, '#d1453b'); R(2, 23, 3, 1, '#d1453b'); for (const y of [23, 26, 28]) R(y === 23 ? 6 : 3, y, y === 23 ? 1 : 4, 1, '#9aa6bd'); },
  'tet-envelope': (R) => { box(R, 0, 18, 10, 14, '#d1303b'); R(1, 19, 8, 3, '#a81f2b'); R(2, 22, 6, 1, '#a81f2b'); R(4, 23, 2, 6, GOLD); R(3, 24, 4, 4, GOLD); R(4, 25, 2, 2, '#a81f2b'); },
  'ocean-trident': (R, t) => {
    box(R, 4, 8, 4, 30, '#2f9a9a'); R(5, 9, 1, 27, '#8fe3dc');
    for (const [x, y] of [[-2, 0], [10, 0], [4, -4]]) { box(R, x, y, 4, x === 4 ? 14 : 9, GOLD); R(x + 1, y + 1, 1, 6, '#fff0b0'); R(x + 1, y - 1, 2, 1, INK); }
    box(R, -2, 7, 16, 4, GOLD); R(-1, 9, 14, 1, '#d9951c'); disc(R, 6, 11, 3, INK); disc(R, 6, 11, 2, Math.sin((t - STILL) * 4) > 0.5 ? WHITE : '#bfeaf7'); R(5, 10, 1, 1, WHITE);
    R(5, 12 + (Math.floor(t * 12) % 24), 1, 3, WHITE);
    motes(R, 'ocean', t, -6, -6, 22, 30, 5);
  },
  'perfect-diploma': (R, t) => {
    box(R, -5, 13, 16, 19, GOLD); R(-3, 15, 12, 15, '#fff8e6'); R(-4, 14, 14, 1, '#fff0b0');
    digits(R, '990', -2, 17, '#b06a00'); R(-1, 23, 8, 1, '#9aa6bd'); R(0, 25, 6, 1, '#9aa6bd');
    disc(R, 7, 28, 3, INK); disc(R, 7, 28, 2, '#e0404f'); R(6, 27, 1, 1, WHITE); R(5, 31, 2, 4, '#e0404f'); R(8, 31, 2, 4, '#c2303f');
    const at = Math.floor((t * 10) % 34); // một vệt sáng lướt qua mặt giấy
    for (let i = 0; i < 15; i++) { const x = at - i - 3; if (x >= -3 && x < 8) R(x, 15 + i, 2, 1, 'rgba(255,255,255,.75)'); }
  },
  'wear-pen': (R) => { box(R, 3, 11, 5, 10, '#2b6cb0'); R(4, 12, 1, 7, '#7fb8f0'); R(7, 13, 1, 6, GOLD); box(R, 3, 19, 5, 12, '#23407a'); R(4, 20, 3, 1, GOLD); R(4, 31, 3, 2, GOLD); R(4, 33, 1, 1, INK); R(6, 33, 1, 1, INK); R(5, 31, 1, 4, INK); },
  'wear-drink': (R) => { R(1, 22, 9, 10, INK); R(2, 22, 7, 9, WHITE); R(2, 25, 7, 4, '#c08a50'); R(4, 26, 3, 2, '#e9c79a'); box(R, 0, 19, 11, 4, '#6b4423'); R(2, 20, 5, 1, '#a9713d'); R(3, 15, 1, 2, WHITE); R(4, 13, 1, 2, WHITE); R(7, 16, 1, 2, WHITE); },
  'wear-case': (R) => { R(3, 27, 6, 1, INK); R(3, 28, 1, 2, INK); R(8, 28, 1, 2, INK); box(R, -1, 29, 13, 9, '#a9713d'); R(0, 30, 11, 1, '#d09a5e'); R(0, 33, 11, 1, '#7a4f26'); R(4, 32, 3, 3, GOLD); },
  'wear-umbrella': (R) => { R(2, 17, 4, 1, INK); R(2, 18, 1, 2, INK); R(5, 17, 2, 7, INK); R(5, 18, 1, 5, '#a9713d'); for (let i = 0; i < 12; i++) { const half = i < 2 ? 2 + i : Math.max(1, 4 - Math.floor((i - 1) / 3)); R(6 - half - 1, 23 + i, half * 2 + 1, 1, INK); R(6 - half, 23 + i, half * 2 - 1, 1, i % 4 === 3 ? '#f7f8fc' : '#d1453b'); } R(5, 35, 1, 2, INK); },
  'wear-mic': (R) => { box(R, 1, 14, 8, 8, '#aeb9cc'); for (const [x, y] of [[3, 16], [5, 16], [4, 18], [6, 18], [3, 20]]) R(x, y, 1, 1, '#5d6b86'); R(2, 15, 2, 1, WHITE); box(R, 2, 21, 6, 3, '#d1453b'); box(R, 3, 23, 4, 11, '#33384f'); R(4, 24, 1, 8, '#5d6b86'); R(5, 27, 1, 1, '#6be38f'); },
  'wear-flowers': (R) => { for (let i = 0; i < 9; i++) { const half = Math.max(1, 5 - Math.floor(i / 2)); R(5 - half - 1, 24 + i, half * 2 + 2, 1, INK); R(5 - half, 24 + i, half * 2, 1, i === 4 ? '#e8636b' : '#fbe3ea'); } for (const [x, y, c] of [[0, 19, '#f4647d'], [4, 16, '#ffc93c'], [7, 19, '#a06fe0'], [3, 21, '#ff9fc0']]) { box(R, x - 1, y - 1, 6, 6, c); R(x + 1, y + 1, 2, 2, WHITE); } R(9, 24, 1, 1, '#3f9f6b'); R(1, 25, 1, 1, '#3f9f6b'); },
  'medal-sword': (R) => { box(R, 3, 7, 5, 19, '#d3a064'); R(4, 6, 3, 2, INK); R(5, 6, 1, 2, '#d3a064'); R(4, 9, 1, 14, '#f0cf98'); box(R, -1, 24, 13, 4, '#8a5a2b'); box(R, 3, 27, 5, 6, '#6b4423'); R(4, 29, 3, 1, '#a9713d'); },
  'medal-trophy': (R) => { box(R, -1, 16, 12, 6, GOLD); R(1, 18, 8, 2, INK); box(R, 1, 14, 8, 11, GOLD); R(2, 14, 6, 1, '#fff0b0'); R(3, 16, 1, 6, '#fff0b0'); R(4, 25, 2, 3, '#d9951c'); R(3, 25, 1, 3, INK); R(6, 25, 1, 3, INK); box(R, 1, 28, 8, 4, '#8a5a2b'); },
};
/** Đeo sau lưng. `under`: vẽ trước cả người, `over`: dây đeo vẽ lên thân. */
const BACKS = {
  'phoenix-wings': { under: (R, t) => {
    // Từng cột từ đầu cánh vào vai: mép trên, rồi mép dưới lượn theo bốn chiếc lông.
    const top = [1, 0, 0, 2, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17, 18, 19];
    const tip = [12, 15, 16, 13, 18, 22, 23, 19, 23, 28, 29, 25, 28, 33, 33, 30];
    const beat = Math.sin((t - STILL) * 3.4) * 0.24; // đầu cánh đập, vai đứng yên
    const column = (i, y, h, color, grow = 0) => { for (const x of [i - 7, 38 - i]) R(x - grow, y - grow + Math.round((15 - i) * beat), 1 + grow * 2, h + grow * 2, color); };
    top.forEach((y, i) => column(i, y, tip[i] - y, INK, 1));
    top.forEach((y, i) => {
      const h = tip[i] - y;
      ['#d63a1f', '#ff7a2e', '#ffb03a', '#ffe88a'].forEach((color, band) => column(i, y + Math.round(h * band * 0.27), h - Math.round(h * band * 0.27), color));
      if (i % 4 === 3) column(i, y + 5, h - 5, '#b32c1a');
      if (i % 4 === 1) column(i, y + 2, 4, '#ff9a6a');
    });
    for (const [x, y] of [[-8, -3], [-5, 18], [0, 1]]) for (const at of [x, 31 - x]) R(at, y, 1, 2, '#ffd84d');
    motes(R, 'phoenix', t, -8, -4, 48, 38, 8, { edge: true });
  } },
  'wear-backpack': { under: (R) => { box(R, 2, 19, 28, 15, '#e08a1e'); R(3, 20, 26, 2, '#ffb95c'); for (const x of [3, 25]) { box(R, x - 2, 26, 6, 8, '#c46f12'); } }, over: (R) => { for (const x of [11, 19]) R(x, 23, 2, 7, '#8a4d0c'); R(13, 27, 6, 1, '#8a4d0c'); } },
  'wear-cape': { under: (R) => { for (let i = 0; i < 16; i++) { const half = Math.min(15, 9 + Math.floor(i / 2)); R(16 - half - 1, 21 + i, half * 2 + 2, 1, INK); R(16 - half, 21 + i, half * 2, 1, '#c2353f'); R(16 - half + 1, 21 + i, 1, 1, '#e8747c'); R(16 + half - 4, 21 + i, 1, 1, '#8f2430'); R(16 - half + 4, 21 + i, 1, 1, '#8f2430'); } }, over: (R) => { R(10, 22, 12, 2, '#c2353f'); R(9, 22, 2, 4, '#c2353f'); R(21, 22, 2, 4, '#c2353f'); R(15, 23, 2, 2, GOLD); } },
  'wear-guitar': { under: (R) => { for (let i = 0; i < 13; i++) { R(21 + Math.floor(i * 0.7), 21 - i, 5, 1, INK); R(22 + Math.floor(i * 0.7), 21 - i, 3, 1, '#7a4a24'); } box(R, 28, 4, 5, 6, '#5b3a1e'); disc(R, 5, 30, 7, INK); disc(R, 5, 30, 6, '#d98a3a'); disc(R, 5, 30, 2, INK); R(1, 26, 3, 1, '#f3b873'); }, over: (R) => { for (let i = 0; i < 9; i++) R(11 + i, 23 + i, 2, 1, '#5b3a1e'); } },
  'wear-wings': { under: (R) => { for (const [x, y, w, h] of [[0, 12, 9, 6], [-1, 16, 9, 6], [1, 20, 8, 6], [3, 24, 6, 5]]) { box(R, x, y, w, h, WHITE); R(x + 1, y + h - 2, w - 2, 1, '#bcd2ee'); box(R, 32 - x - w, y, w, h, WHITE); R(33 - x - w, y + h - 2, w - 2, 1, '#bcd2ee'); } } },
  'medal-shield': { under: (R) => { for (const [r, c] of [[15, INK], [14, GOLD], [12, INK], [11, '#3f8fd6'], [5, GOLD]]) disc(R, 16, 23, r, c); R(4, 18, 1, 6, '#8cc4f2'); }, over: (R) => { for (let i = 0; i < 9; i++) R(20 - i, 23 + i, 2, 1, '#7a4f26'); } },
};
const spark = (R, x, y, c, core = WHITE) => { R(x, y - 2, 1, 5, c); R(x - 2, y, 5, 1, c); R(x, y, 1, 1, core); R(x - 1, y - 1, 3, 3, c); R(x, y, 1, 1, core); };
/** Nửa vòng quỹ đạo quanh người. `side`: -1 là nửa ở sau lưng, 1 là nửa ở trước mặt. */
const orbit = (R, side) => {
  const drop = (x) => Math.round(6 * Math.sqrt(Math.max(0, 1 - (x / 20) ** 2)));
  for (const line of [true, false]) {
    for (let x = -20; x <= 20; x++) {
      const near = drop(x);
      const high = Math.max(1, near - drop(Math.abs(x) + 1)); // hai đầu vòng dốc nên phải nối dọc cho liền
      const y = 25 + (side < 0 ? -near : near - high + 1);
      if (line) R(15 + x, y - 1, 1, high + 2, INK);
      else R(15 + x, y, 1, high, x % 5 ? '#b48cff' : '#ffe88a');
    }
  }
};
/** Hai hành tinh chạy trên quỹ đạo. `near`: chỉ vẽ hành tinh đang ở trước mặt. */
const planets = (R, t, near) => {
  for (const [turn, r, color, light] of [[2.45, 3, '#ff8a5c', '#ffc09a'], [5.6, 2, '#8fe0f7', WHITE]]) {
    const a = turn + (t - STILL) * 1.3;
    if (Math.sin(a) > 0 !== near) continue;
    const [x, y] = [Math.round(15 + Math.cos(a) * 19), Math.round(25 + Math.sin(a) * 6)];
    disc(R, x, y, r + 1, INK); disc(R, x, y, r, color); R(x - r + 1, y - 1, r, 1, light);
  }
};
/** Hào quang quanh người. `back`: vẽ trước mọi thứ, `front`: vẽ sau cùng. */
const AURAS = {
  'wear-sparkle': { front: (R) => { for (const [x, y] of [[2, 4], [29, 1], [30, 21]]) spark(R, x, y, GOLD); for (const [x, y] of [[4, 13], [27, 10], [1, 34], [16, -4], [29, 33]]) { R(x, y, 2, 2, '#ffe88a'); R(x, y, 1, 1, WHITE); } } },
  'wear-petals': { front: (R) => { for (const [x, y, c] of [[2, 1, 0], [27, -2, 1], [30, 9, 0], [0, 13, 1], [28, 19, 0], [3, 23, 0], [26, 30, 1], [1, 33, 0], [14, -4, 0]]) { R(x, y, 3, 2, c ? '#ffb8cf' : '#f4849f'); R(x + 1, y + 2, 2, 1, c ? '#ffb8cf' : '#f4849f'); R(x, y, 1, 1, '#ffe3ec'); } } },
  'wear-snow': { front: (R) => { for (const [x, y] of [[2, 2], [29, 5], [1, 22], [29, 26]]) { R(x - 1, y - 1, 1, 1, WHITE); R(x + 1, y - 1, 1, 1, WHITE); R(x - 1, y + 1, 1, 1, WHITE); R(x + 1, y + 1, 1, 1, WHITE); R(x, y - 2, 1, 5, WHITE); R(x - 2, y, 5, 1, WHITE); R(x, y, 1, 1, '#6fb4ea'); } for (const [x, y] of [[12, -4], [25, -3], [4, 11], [30, 15], [3, 34], [27, 35]]) { R(x, y, 2, 2, WHITE); R(x + 1, y + 1, 1, 1, '#b8dcf5'); } } },
  'wear-melody': { front: (R) => { for (const [x, y, c] of [[2, 1, '#7a4fd0'], [29, -1, '#e0457a'], [30, 16, '#1f7fc4'], [1, 17, '#1f8a5c']]) { R(x, y, 1, 7, c); R(x - 2, y + 5, 3, 3, c); R(x + 1, y, 2, 2, c); R(x + 2, y + 2, 1, 1, c); } } },
  'galaxy-orbit': {
    back: (R, t) => { orbit(R, -1); planets(R, t, false); },
    front: (R, t) => { orbit(R, 1); planets(R, t, true); if (Math.floor(t * 2) % 3) spark(R, 2, 3, '#b48cff'); if (Math.floor(t * 2 + 1) % 3) spark(R, 30, 1, GOLD); motes(R, 'galaxy', t, -6, -6, 44, 26, 4, { edge: true }); },
  },
  // Hai cành nguyệt quế ôm quanh người, ánh sáng chạy từ gốc lên ngọn.
  'perfect-laurel': { back: (R, t) => {
    const lit = Math.floor(t * 9) % 16;
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * (0.56 + i * 0.083);
      for (const side of [1, -1]) {
        const [x, y] = [Math.round(15.5 + side * Math.cos(a) * 20.5), Math.round(17 + Math.sin(a) * 21)];
        const [leaf, light] = i === lit ? [WHITE, WHITE] : [GOLD, '#fff0b0'];
        const out = side * Math.sign(Math.cos(a) || -1);
        R(x - 1, y - 1, 4, 4, '#8a5a00'); R(x, y, 2, 2, '#d9951c');
        R(x + out * 3 - 1, y - 4, 4, 5, '#8a5a00'); R(x + out * 3, y - 3, 2, 3, leaf); R(x + out * 3, y - 3, 1, 1, light);
        R(x - out * 3 - 1, y - 3, 4, 4, '#8a5a00'); R(x - out * 3, y - 2, 2, 2, leaf);
      }
    }
  }, front: (R, t) => motes(R, 'perfect', t, -7, -7, 46, 42, 5, { edge: true, seed: 3 }) },
  'medal-flame': { back: (R) => { const high = [12, 18, 15, 24, 30, 26, 34, 38, 33, 40, 36, 41, 38, 42, 39, 43]; for (let x = 0; x < 32; x++) { const n = high[x < 16 ? x : 31 - x]; R(x, 37 - n, 1, n, '#e8501f'); R(x, 41 - n, 1, n - 4, '#ff9a2e'); if (n > 14) R(x, 47 - n, 1, n - 10, '#ffd84d'); } }, front: (R) => { for (const [x, y] of [[2, 12], [28, 9], [5, 3], [25, 0]]) { R(x, y, 2, 2, '#ff9a2e'); R(x, y, 1, 1, '#fff0b0'); } } },
  'medal-rainbow': { back: (R) => { ['#e8505b', '#ff9a3c', '#ffd84d', '#5cc97a', '#4aa8ea', '#8f6be0'].forEach((c, i) => { const r = 20 - i * 1.5; for (let y = -Math.floor(r); y <= 10; y++) { const half = Math.round(Math.sqrt(r * r - y * y)); R(16 - half, 17 + y, half * 2, 1, c); } }); for (const x of [-3, 25]) { R(x + 1, 27, 8, 4, WHITE); R(x + 3, 25, 4, 2, WHITE); R(x, 29, 10, 3, WHITE); R(x + 1, 31, 8, 1, '#cfe0f5'); } } },
};

/* ---------- Màu nhuộm và nét mặt, xem js/style-draw.js ---------- */

const DYES = {};
const FACES = {};
const DYED = 'nhuộm'; // tên màu để cọ tô tóc biết chỗ nào thay bằng màu của món nhuộm
/** Màu tóc và cọ để vẽ tóc. Món nhuộm nhiều màu thì cọ tự tô từng điểm theo vị trí. */
function dyeOf(R, tint) {
  const at = DYES[tint] ?? TINTS[tint];
  if (typeof at === 'string') return [at, R];
  return [DYED, (x, y, w, h, color) => {
    if (color !== DYED) return R(x, y, w, h, color);
    for (let j = y; j < y + h; j++) for (let i = x, from = x; i < x + w; i++) if (i + 1 === x + w || at(i + 1, j) !== at(i, j)) { R(from, j, i + 1 - from, 1, at(i, j)); from = i + 1; }
  }];
}

/* ---------- Mặt ---------- */

const MOODS = {
  calm: (R) => { for (const x of [12, 18]) { R(x, 16, 2, 3, INK); R(x, 16, 1, 1, WHITE); } R(15, 20, 2, 1, '#8a3f35'); },
  happy: (R) => { for (const x of [12, 18]) { R(x, 15, 2, 4, INK); R(x, 15, 1, 2, WHITE); } R(14, 19, 4, 1, '#7a2f2a'); R(15, 20, 2, 1, '#e8636b'); },
  worried: (R) => { for (const x of [12, 18]) { R(x, 16, 2, 3, INK); R(x, 16, 1, 1, WHITE); } R(11, 15, 1, 1, INK); R(12, 14, 2, 1, INK); R(20, 15, 1, 1, INK); R(18, 14, 2, 1, INK); R(15, 20, 2, 2, '#7a2f2a'); R(22, 14, 1, 3, '#8fe0f7'); R(23, 15, 1, 2, '#8fe0f7'); },
  sleepy: (R) => { for (const x of [11, 18]) R(x, 18, 3, 1, INK); R(15, 20, 2, 1, '#8a3f35'); },
};

/** Đồ đeo lưng mềm thì bay khi đi, đồ cứng chỉ nảy nhẹ theo bước chân. */
const SOFT = new Set(['knight-cape', 'frost-wings', 'phoenix-wings']);
const LEGS = [[10, 16], [13, 13]]; // chỗ của hai chân khi nhìn thẳng, và khi đi ngang thì chung một chỗ rồi sải ra hai bên
/**
 * Cọ biết dáng: mọi món vẽ trên khuôn 32 × 38 như lúc đứng yên, cọ tự dời từng phần theo `pose`, nên món nào cũng cử động mà không phải vẽ thêm khung.
 * `R`: phần thân và đầu. `limb`: đồ mặc, phần nằm gọn trên tay hoặc chân thì theo tay chân đó, tà áo thì đung đưa. `flap`: đồ mềm, càng xuống dưới càng bay nhiều.
 */
function posed(ink, pose) {
  let [ox, oy] = [0, pose.bob];
  let skirt = false; // áo có tà dài: hoa văn trên tà theo tà, không theo chân
  const wind = (y, k) => (pose.flow < 0 ? 0 : Math.sin((pose.flow / BEATS) * 2 * Math.PI + y * 0.3) * pose.soft * 0.6 * k + pose.drag * k);
  const R = (x, y, w, h, c) => ink(x + ox, y + oy, w, h, c);
  const by = ([dx, dy], paint) => { [ox, oy] = [ox + dx, oy + dy]; paint(); [ox, oy] = [ox - dx, oy - dy]; };
  return {
    R, by,
    ground: (paint) => { const keep = oy; oy = 0; paint(); oy = keep; },
    limb(x, y, w, h, c) {
      const arm = x >= 5 && x + w <= 9 ? 0 : x >= 23 && x + w <= 27 ? 1 : -1;
      if (arm >= 0 && y >= 22 && y + h <= 32) return pose.up[arm] === null ? ink(x + ox + pose.arms[arm][0], y + oy + pose.arms[arm][1], w, h, c) : undefined;
      if (y >= 28 && w >= 10 && y + h >= 33) skirt = true;
      const leg = skirt || y < 30 ? -1 : x >= 10 && x + w <= 16 ? 0 : x >= 16 && x + w <= 22 ? 1 : -1;
      if (leg >= 0) return pose.sit ? undefined : ink(x + pose.legs[leg][0], y + pose.legs[leg][1], w, h, c);
      const high = pose.sit ? Math.min(h, 36 - y - oy) : h; // ngồi thì tà áo trùm tới đất là hết
      return high > 0 ? ink(x + ox + (y >= 30 ? Math.round(wind(32, 0.6)) : 0), y + oy, w, high, c) : undefined;
    },
    flap(x, y, w, h, c) {
      if (pose.flow < 0) return R(x, y, w, h, c);
      for (let j = 0; j < h; j += 3) { const k = Math.max(0, Math.min(1, (y + j - 12) / 20)); R(x + Math.round(wind(y + j, k)), y + j, w, Math.min(3, h - j), c); }
    },
  };
}

/** Nhìn từ sau lưng. Đồ ở trước ngực vẽ trước thân nên chỉ còn phần ló ra: tà áo, khăn, tai nghe. Đồ đeo lưng thì vẽ sau thân. */
function paintBehind(pen, avatar, t, { legs, arms, body, skin, tint, dip, bounce }) {
  const { R, by, limb } = pen;
  const [hair, outfit, acc, back, hand] = [HAIR[avatar.hair], OUTFITS[avatar.outfit], ACCS[avatar.acc], BACKS[avatar.back], HANDS[avatar.hand]];
  by(bounce.arm, () => hand?.(R, t));
  acc?.under?.(R);
  legs();
  outfit?.over?.(limb);
  arms();
  box(R, 9, 22, 14, 10, body);
  by(bounce.back, () => back?.under(SOFT.has(avatar.back) ? pen.flap : R, t));
  acc?.over?.(R);
  box(R, 7, 8, 18, 15, skin); R(8, 21, 16, 1, SHADE);
  hair.back?.(dip, tint);
  hair.front(dip, tint);
  if (!hair.shaved) { box(dip, 6, 8, 20, 13, tint); dip(7, 7, 18, 4, tint); R(9, 8, 6, 1, 'rgba(255,255,255,.25)'); R(8, 19, 16, 1, SHADE); }
  const hat = HATS[avatar.hat];
  if (!hat) hair.top?.(dip, tint);
  hair.nape?.(dip, tint);
  hat?.(R, t);
}
/** Nhắm mắt: phủ da lên hai mắt rồi vẽ hai nét ngang. */
const shut = (R, skin) => { for (const x of [12, 18]) { R(x, 15, 2, 4, skin); R(x - (x < 15 ? 1 : 0), 18, 3, 1, INK); } };
/**
 * Vẽ cả người lên khuôn 32 × 38. Mũ và hào quang có thể nhô ra ngoài mép khuôn vài điểm ảnh. `now`: giây, cho những phần cử động.
 * `dir`: 'down' là nhìn thẳng, 'left' và 'right' thì mặt đưa sang một bên, 'up' là quay lưng. `pose`: dáng của khung này, xem js/poses.js.
 */
function paintAvatar(ink, avatar, mood = 'calm', now = STILL, { dir = 'down', pose = STAND } = {}) {
  const t = canMove() ? now : STILL;
  const pen = posed(ink, pose);
  const { R, by, limb } = pen;
  const [skin, shirt] = [SKINS[avatar.skin], SHIRTS[avatar.shirt]];
  const [tint, dip] = dyeOf(R, avatar.tint);
  const [hair, outfit, acc, hat] = [HAIR[avatar.hair], OUTFITS[avatar.outfit] ?? {}, ACCS[avatar.acc] ?? {}, HATS[avatar.hat]];
  const [back, aura, hand] = [BACKS[avatar.back], AURAS[avatar.aura], HANDS[avatar.hand]];
  const { body = shirt, sleeve = shirt, pants = '#3b4668' } = outfit;
  const side = dir === 'left' || dir === 'right';
  const legs = () => pen.ground(() => LEGS[side && pose !== STAND ? 1 : 0].forEach((x, i) => by(pose.legs[i], () => {
    // Ngồi thì thấy đầu gối và bàn chân thả xuống, ngắn hơn lúc đứng.
    const y = pose.sit ? 32 : 30;
    box(R, x, y, 6, 37 - y, pants); R(x, 35, 6, 2, INK); R(x + 1, 35, 4, 1, '#5a4334');
  })));
  const arms = () => [6, 22].forEach((x, i) => {
    const tilt = pose.up[i];
    if (tilt === null) return by(pose.arms[i], () => { box(R, x, 23, 4, 8, sleeve); R(x + 1, 28, 2, 2, skin); });
    // Tay giơ lên: nằm ngoài mép đầu, bàn tay ở trên. Vẽ sau cùng để không bị tóc che, xem `raised`.
    if (dir === 'up') raise(i, tilt);
  });
  const raise = (i, tilt) => { const out = i ? 1 : -1; const x = i ? 24 : 4; box(R, x, 17, 4, 8, sleeve); box(R, x + out * (1 + tilt), 11, 4, 8, sleeve); R(x + out * (1 + tilt) + 1, 12, 2, 3, skin); };
  const raised = () => pose.up.forEach((tilt, i) => tilt !== null && raise(i, tilt));
  const bounce = { arm: pose.up[0] === null ? pose.arms[0] : [0, -6], back: [0, pose.bob < 0 ? 1 : 0] };
  if (avatar.fx) halo(R, avatar.fx, now, 15, 17);
  aura?.back?.(R, t);
  if (!pose.lift) ink(7, 37, 18, 1, SHADE);
  if (dir === 'up') paintBehind(pen, avatar, t, { legs, arms, body, skin, tint, dip, bounce });
  else {
    const turn = { left: -2, right: 2 }[dir] ?? pose.glance;
    const face = turn ? (x, ...rest) => R(x + turn, ...rest) : R;
    const backR = SOFT.has(avatar.back) ? pen.flap : R;
    by(bounce.back, () => back?.under(backR, t));
    hair.back?.(dip, tint);
    legs();
    arms();
    box(R, 9, 22, 14, 10, body);
    outfit.over?.(limb);
    back?.over?.(R);
    acc.under?.(R);
    R(6, 16, 2, 4, INK); R(24, 16, 2, 4, INK); R(7, 17, 1, 2, skin); R(24, 17, 1, 2, skin);
    box(R, 7, 8, 18, 15, skin); R(8, 21, 16, 1, SHADE);
    face(9, 19, 2, 1, 'rgba(235,80,90,.4)'); face(21, 19, 2, 1, 'rgba(235,80,90,.4)');
    MOODS[mood](face);
    if (pose.blink) shut(face, skin);
    FACES[avatar.face]?.(face, skin);
    hair.front(dip, tint);
    if (!hat) hair.top?.(dip, tint);
    acc.over?.(face);
    hat?.(R, t);
    raised();
    if (hand) by(bounce.arm, () => { hand(R, t); if (pose.up[0] === null) { R(7, 27, 3, 1, INK); R(9, 28, 1, 2, INK); R(7, 28, 2, 2, skin); R(7, 30, 2, 1, INK); } });
  }
  aura?.front?.(R, t);
  if (avatar.fx) motes(R, avatar.fx, now, -6, -6, 44, 44, 11, { edge: true });
}

/* ---------- Khung: nền sau lưng nhân vật ---------- */

const rim = (R, w, h, color, light) => { R(0, 0, w, 3, color); R(0, h - 3, w, 3, color); R(0, 0, 3, h, color); R(w - 3, 0, 3, h, color); R(0, 0, w, 1, light); R(0, 0, 1, h, light); };
const FRAMES = {
  'office-board': (R, w, h) => { R(0, 0, w, h, '#d9b67c'); for (let i = 0; i < 40; i++) R((i * 37) % w, (i * 23) % h, 1, 1, '#b98f55'); R(5, 6, 8, 9, WHITE); R(8, 5, 2, 2, '#d1453b'); R(w - 13, 5, 8, 7, '#ffe58a'); R(w - 10, 4, 2, 2, '#3f8fd6'); R(5, h - 16, 6, 7, '#bfe3f5'); rim(R, w, h, '#7a4f26', '#a9713d'); },
  'airport-pass': (R, w, h) => { R(0, 0, w, h, '#eaf3fb'); R(0, 0, w, 9, '#2b6cb0'); for (let x = 5; x < 20; x += 5) R(x, 4, 3, 1, WHITE); R(w - 13, 3, 8, 2, WHITE); R(w - 10, 2, 2, 4, WHITE); for (let y = 11; y < h - 6; y += 4) { R(4, y, 1, 2, '#2b6cb0'); R(w - 5, y, 1, 2, '#2b6cb0'); } for (let x = 4; x < w - 4; x += 3) R(x, h - 5, x % 2 ? 1 : 2, 4, INK); rim(R, w, h, '#1d4f8a', '#5d9be0'); },
  'food-menu': (R, w, h) => { R(0, 0, w, h, '#2d3b33'); for (let i = 0; i < 6; i++) { R(6, 7 + i * 6, 6 + ((i * 3) % 4), 1, i % 2 ? '#f2b632' : '#dfe8e2'); R(w - 13, 7 + i * 6, 6, 1, i % 2 ? '#dfe8e2' : '#f2b632'); } rim(R, w, h, '#8a5a2b', '#c08a50'); },
  'hotel-key': (R, w, h) => { R(0, 0, w, h, '#efe3cb'); R(0, h - 14, w, 6, '#3a2f55'); R(5, 6, 8, 7, GOLD); R(5, 9, 8, 1, '#b98018'); R(8, 6, 1, 7, '#b98018'); R(w - 12, 7, 7, 2, '#b39b6d'); R(w - 9, 11, 4, 2, '#b39b6d'); rim(R, w, h, '#b98018', '#ffe08a'); },
  'site-plan': (R, w, h) => { R(0, 0, w, h, '#2a5fa8'); for (let x = 5; x < w; x += 6) R(x, 0, 1, h, '#4779bd'); for (let y = 5; y < h; y += 6) R(0, y, w, 1, '#4779bd'); for (const [x, y, a, b] of [[5, 8, 7, 1], [5, 8, 1, 12], [5, 20, 7, 1], [w - 12, 6, 7, 1], [w - 6, 6, 1, 9], [w - 12, 15, 7, 1]]) R(x, y, a, b, WHITE); rim(R, w, h, '#dfeaf7', WHITE); },
  'tet-blossom': (R, w, h) => {
    R(0, 0, w, h, '#fff1d6'); R(0, h - 11, w, 11, '#f7c9a0');
    for (const [x, y, a, b] of [[3, 14, 7, 2], [8, 12, 5, 2], [12, 9, 2, 4], [6, 8, 2, 6], [w - 9, 7, 6, 2], [w - 13, 5, 5, 2], [w - 7, 9, 2, 9]]) R(x, y, a, b, '#7a4a2e');
    for (const [x, y] of [[4, 5], [10, 7], [6, 14], [w - 15, 4], [w - 8, 4], [w - 8, 14]]) { R(x, y + 1, 5, 3, '#f4849f'); R(x + 1, y, 3, 5, '#f4849f'); R(x + 2, y + 2, 1, 1, '#fff3b0'); R(x + 1, y + 1, 1, 1, '#ffc4d2'); }
    rim(R, w, h, '#c2353f', '#ffc93c');
  },
};
const plain = (R, w, h) => { R(0, 0, w, h, '#a9d3e8'); R(0, h - 10, w, 10, '#8cc379'); R(0, h - 10, w, 1, '#a9d98f'); R(5, 7, 8, 3, '#d6ecf6'); R(7, 5, 4, 2, '#d6ecf6'); R(w - 14, 12, 9, 3, '#d6ecf6'); };

/* ---------- Bạn đồng hành: 16 × 16, viết nửa trái rồi lật sang phải ---------- */

const PALETTE = {
  k: INK, w: WHITE, y: GOLD, Y: '#d9951c', r: '#d1453b', o: '#f3a24f', O: '#cf7527', i: '#ffb6c4', b: '#5fb0ea', B: '#3579bd', g: '#dfe5ef', n: '#a8713f', N: '#70451f', f: '#ecc391', t: '#3a62b5',
  I: '#ef8aa0', s: '#aeb9cc', S: '#6d7a94', d: '#4a5170', c: '#8fe0f7', P: '#8f6bd8', p: '#c7adf5', m: '#c2353f', v: '#ff7a1f', l: '#fff07a', e: '#7ccb6b', E: '#3f9150',
};
const MATES = {
  'office-cat': { half: '......../.kk...../.kokk.../.koiokkk/.koooooo/koooooOo/koooooOo/koowkooo/kookkooo/kiioooik/koooookw/.koooooo/..kkkwwt/..koowwt/..kooowt/..kkkkkk' },
  'airport-bird': { half: '....kkkk/...ktttt/..kttttt/..kkkkkk/..kbbbbb/.kbbbbbb/.kbwkbbb/.kbkkbkk/.kbbbkyy/kkbbbbkY/kBkbbwww/kBBkwwww/kBBkwwww/.kkbwwww/...kkkkk/....kYk.', over: (R) => { R(7, 1, 2, 1, GOLD); R(6, 2, 4, 1, GOLD); } },
  'food-bear': { half: '...kkkkk/..kwwwww/..kwwwww/..kwgwwg/.kkkkkkk/knNknnnn/knnnnnnn/.knnnnnn/.knnwknn/.knnkkff/.knnnffk/.knnnfff/..kknnnn/.kkwwwww/.knkwwwk/..kkkkkk' },
  'hotel-owl': { half: '.kk...../.kPkkkkk/.kPPPPPP/kPPwwwPP/kPwwwwwP/kPwwkkwP/kPwwkkwy/kPPwwwPy/kPPPPPPP/kkmmmmmm/kPkmmymm/kPkmmmmm/kPkmmymm/.kkmmmmm/..kkkkkk/...kYk..' },
  'site-beaver': { half: '...kkkkk/..kyyyyl/..kyyyyl/.kyyyyyy/.kkkkkkk/.knnnnnn/kNknnnnn/kknwknnn/.knkkfff/.knnnffk/.knnnfkw/..knnnkw/..kvlvvv/.knvlvvv/.knvllll/..kkkkkk', over: (R) => { R(1, 13, 1, 2, '#70451f'); } },
  'clinic-rabbit': { half: '...kk.../..kwwk../..kwik../..kwik../..kwwkkk/.kwwwwww/.kwwwwww/.kwwkwww/.kwwkwwi/.kwiwwwk/..kwwwww/...kkkkk/..kwwkbb/.kwkwkbb/.kwkwwkk/..kkkkkk', over: (R) => { R(5, 4, 6, 1, '#3579bd'); R(7, 3, 2, 2, '#dfe5ef'); } },
  'tet-goat': { half: '....kk../...kYYk./...kYYk./....kYkk/..kkkwww/kkfwwwww/kffwkwww/.kkwkwww/..kwwwww/...kwwfk/...kwwff/....kkww/..krrkww/.kwkrrkk/.kwkwwyy/..kkkkkk', over: (R) => { R(7, 4, 2, 2, '#ecc391'); } },
  'dragon-mate': { half: '..k...../..kk.k../..kYkkkk/...kYyyy/..kyyyyy/.kyyyyyy/.kykwyyy/.kykkyyy/.kyyyyll/..kyylkl/k..kylll/kk.kkkkk/krkkyyll/krrkyyll/.kkyyyll/..kkkkkk', over: (R) => { R(7, 1, 2, 2, '#d1453b'); R(6, 3, 4, 1, '#ff7a1f'); } },
  'wear-turtle': { half: '......../....kkkk/...keeee/..keeeee/..keekee/..keekee/..keeeee/...keeek/.kkkkeee/kEEEkkkk/kEeEflff/kEEEffff/kEeEflff/kkEEffff/keekkkkk/kkkk....' },
  'wear-puppy': { half: '......../...kkkkk/.kkwwwww/kNNkwwww/kNNkwwww/kNNkkwww/kNNkkwww/kNNwwwwk/.kkwwwkk/..kwwwww/..kkwwwi/..krrrrr/.kwwwwwy/.kwkwwww/.kwkwwww/..kkkkkk', over: (R) => { R(8, 3, 4, 5, '#a8713f'); R(10, 5, 1, 2, INK); } },
  'medal-ladybug': { half: '..kk..../....k.../....kkkk/...kkkkk/..kkwwkk/..kkwkkk/..kkkkkk/.krrrrrk/krrkkrrk/krrkkrrk/krrrrrrk/krkkrrrk/krkkrrrk/.krrrrrk/..kkrrrk/...kkkkk' },
};
const sprites = new Map();
/** Hình bạn đồng hành, một canvas 16 × 16 vẽ một lần rồi dùng lại. */
export function mateSprite(id) {
  if (sprites.has(id)) return sprites.get(id);
  const el = Object.assign(document.createElement('canvas'), { width: 16, height: 16 });
  const R = brush(el.getContext('2d'));
  MATES[id].half.split('/').forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { R(x, y, 1, 1, PALETTE[c]); R(15 - x, y, 1, 1, PALETTE[c]); } }));
  MATES[id].over?.(R);
  sprites.set(id, el);
  return el;
}

/** Bạn đồng hành trong hình của người. Rồng con thì nhún nhảy và thỉnh thoảng phun lửa. */
function drawMate(R, ctx, id, x, y, now) {
  const t = canMove() ? now : STILL;
  const live = id === 'dragon-mate';
  ctx.drawImage(mateSprite(id), x, y - (live ? Math.max(0, sway(t, 5, 2)) : 0));
  if (!live) return;
  const puff = Math.floor(((t + 1.5) % 2.6) * 9);
  if (puff < 7) for (let i = 0; i < Math.min(puff + 1, 5); i++) R(x - 1 - i, y + 8 - (i > 1 ? 1 : 0), 2, 2 + Math.min(i, 2), ['#fff6cf', '#ffe88a', '#ffb03a', '#ff7a2e', '#d63a1f'][i]);
  motes(R, 'dragon', t, x - 1, y - 3, 18, 18, 3, { seed: 5, edge: true });
}

/* ---------- Hình để đặt lên trang ---------- */

const CARD = 48; // cả người: khuôn vuông 48, nhân vật đứng giữa
const FACE = 34; // chân dung: đầu và vai
const LIVELY = new Set([...GEAR, ...PERFECT].filter((thing) => ['legend', 'perfect'].includes(thing.tier)).map((thing) => thing.id));
/** Nhân vật có gì cử động không: 'fx' là có hiệu ứng của cả bộ, true là có món huyền thoại. */
const alive = (avatar) => (avatar.fx ? 'fx' : Object.values(avatar).some((id) => LIVELY.has(id)));
/**
 * Một canvas `w` × `h` điểm ảnh của tranh. Cỡ hiện ra do CSS quyết định. `paint(R, ctx, giây, dáng)`, `live`: xem `alive`.
 * `idle`: người đứng thở và chớp mắt; dáng không đổi thì không vẽ lại.
 */
function picture(w, h, kind, paint, live = false, idle = false) {
  const el = Object.assign(document.createElement('canvas'), { width: w, height: h, className: `avatar ${kind}` });
  el.setAttribute('aria-hidden', 'true');
  const ctx = el.getContext('2d');
  const R = brush(ctx);
  let drawn;
  return animate(el, (t) => {
    const pose = idle && t !== STILL ? idlePose(t) : STAND;
    if (!live && drawn === pose.key) return;
    drawn = pose.key;
    ctx.clearRect(0, 0, w, h); ctx.save(); paint(R, ctx, t, { pose }); ctx.restore();
  }, { on: idle || Boolean(live), always: idle || live === 'fx' });
}

/** Cả nhân vật với khung và bạn đồng hành. */
export const avatarCard = (avatar, mood) => picture(CARD, CARD, 'card-face', (R, ctx, t, how) => {
  (FRAMES[avatar.frame] ?? plain)(R, CARD, CARD);
  ctx.save();
  ctx.translate(avatar.mate ? 5 : 8, 8);
  paintAvatar(R, avatar, mood, t, how);
  ctx.restore();
  if (avatar.mate) drawMate(R, ctx, avatar.mate, CARD - 19, CARD - 20, t);
}, alive(avatar), true);
/** Chân dung: đầu và vai trên khung đang dùng. */
export const avatarFace = (avatar, mood) => picture(FACE, FACE, 'face-only', (R, ctx, t, how) => {
  (FRAMES[avatar.frame] ?? plain)(R, FACE, FACE);
  ctx.beginPath();
  ctx.rect(avatar.frame ? 3 : 0, 0, avatar.frame ? FACE - 6 : FACE, avatar.frame ? FACE - 3 : FACE);
  ctx.clip();
  ctx.translate(1, 6);
  paintAvatar(R, avatar, mood, t, how);
}, alive(avatar), true);
/** Riêng người, không khung không nền, để đứng trên sân đấu boss. Chừa 6 điểm ảnh phía trên cho mũ, 8 điểm ảnh mỗi bên cho cánh và hào quang. */
export const avatarBody = (avatar, mood) => picture(48, 44, 'body-only', (R, ctx, t, how) => { ctx.translate(8, 6); paintAvatar(R, avatar, mood, t, how); }, alive(avatar), true);
export const matePicture = (id) => picture(16, 16, 'body-only', (R, ctx, t) => drawMate(R, ctx, id, 0, 0, t), LIVELY.has(id));
/** Món to hơn các món cùng chỗ thì lấy khung hình rộng hơn: [trái, trên, cạnh]. */
const CROPS = { 'hair-hero': [-4, -12, 40], 'hair-ringlets': [-4, -6, 40], 'hair-afro': [-2, -8, 36], 'hair-mohawk': [-2, -8, 36], 'phoenix-wings': [-8, -3, 48], 'ocean-trident': [-9, -6, 46], 'fairy-wreath': [-1, -8, 34], 'perfect-crown': [-1, -13, 34], 'perfect-diploma': [-8, 7, 34], 'perfect-laurel': [-8, -7, 48],
  'beach-snorkel': [0, -9, 32], 'bakery-cake': [0, -9, 32], 'beach-board': [-2, -10, 50], 'bank-card': [-6, -5, 44], 'post-parcel': [-4, 0, 40], 'farm-basket': [-4, 0, 40], 'camp-roll': [-5, -2, 42],
  'knight-helm': [-1, -10, 34], 'wizard-hat': [-1, -11, 34], 'pharaoh-crown': [-2, -10, 38], 'viking-helm': [-2, -9, 36], 'robot-antenna': [-1, -12, 34], 'frost-crown': [-1, -10, 34], 'space-helmet': [-1, -9, 34],
  'knight-lance': [-9, -9, 46], 'wizard-staff': [-9, -8, 46], 'pharaoh-crook': [-9, -9, 46], 'viking-axe': [-9, 2, 36], 'frost-scepter': [-9, -7, 46],
  'ninja-swords': [-5, -6, 44], 'space-pack': [-4, 0, 40], 'viking-shield': [-3, 3, 38], 'robot-arms': [-7, -2, 46], 'idol-speakers': [-8, -5, 48], 'frost-wings': [-9, -7, 50], 'pharaoh-sun': [-10, -12, 52], 'idol-lights': [-8, -9, 48] };
/** Hình của một món, mặc thử lên chính nhân vật `avatar` để thấy hợp hay không. Đồ trang trí phòng thì xem decorPicture trong js/town-room-draw.js. */
export function gearPicture({ id, slot }, avatar) {
  if (slot === 'mate') return picture(20, 20, 'gear-face', (R, ctx, t) => drawMate(R, ctx, id, 2, 3, t), LIVELY.has(id));
  if (slot === 'frame') return picture(CARD, CARD, 'gear-face', (R) => FRAMES[id](R, CARD, CARD));
  const { skin, hair, tint, shirt } = avatar;
  const [left, top, size] = CROPS[id] ?? { hat: [0, -7, 32], acc: [2, 6, 28], outfit: [5, 19, 22], hand: [-5, 5, 34], back: [-2, 2, 36], aura: [-4, -5, 44], face: [5, 7, 22], hair: [-2, -6, 36], tint: [2, 0, 28] }[slot];
  return picture(size, size, 'gear-face', (R, ctx, t) => { ctx.translate(-left, -top); paintAvatar(R, { skin, hair, tint, shirt, [slot]: id }, 'calm', t); }, LIVELY.has(id));
}
export const hairPicture = (hair, avatar) => picture(28, 28, 'gear-face', (R, ctx) => { ctx.translate(-2, 1); paintAvatar(R, { ...avatar, hair, hat: undefined, acc: undefined, hand: undefined, back: undefined, aura: undefined, fx: undefined }); });

/* ---------- Trong thị trấn và phòng riêng ---------- */

// Ghép các món vẽ ở tệp khác vào những bảng ở trên.
for (const art of [festiveArt, everydayArt, epicArt, styleArt]) {
  const { outfits, accs, hats, hands, backs, auras, frames, mates, hairs, dyes, faces } = art({ box, disc, spark, rim, cap, sides, INK, GOLD, WHITE });
  for (const [table, more] of [[OUTFITS, outfits], [ACCS, accs], [HATS, hats], [HANDS, hands], [BACKS, backs], [AURAS, auras], [FRAMES, frames], [MATES, mates], [HAIR, hairs], [DYES, dyes], [FACES, faces]]) Object.assign(table, more);
}

const [WIDE, HIGH, LEFT, OVER] = [54, 56, 11, 15]; // khuôn cho cả cánh và vương miện: rộng, cao, lề trái, chừa trên đầu
const KEEP = 72; // số khung giữ lại cho một nhân vật, mỗi khung chừng 12 KB
/**
 * Nhân vật khi đi lại: chính hình ở trang Nhân vật, thu còn một nửa cho vừa một ô. Trả về `walk(ctx, x, top, hướng, dáng, giây, tỉ lệ, tâm trạng)`, `x` và `top` như paintPerson trong js/town-draw.js.
 * Mỗi khung vẽ một lần rồi giữ lại, vì thị trấn vẽ 60 lần mỗi giây. Có món huyền thoại cử động thì vẽ lại 12 lần mỗi giây, khi đó chỉ giữ một khung.
 */
function walker(avatar) {
  const live = Boolean(alive(avatar));
  const kept = new Map();
  return (ctx, x, top, dir, pose, time, scale, mood = 'calm') => {
    const t = live && canMove() ? Math.floor(time * 12) / 12 : STILL;
    const key = `${dir} ${pose.key} ${mood} ${t}`;
    let el = kept.get(key);
    if (!el) {
      const old = kept.size >= (t === STILL ? KEEP : 1) && kept.keys().next().value;
      el = old ? kept.get(old) : Object.assign(document.createElement('canvas'), { width: WIDE, height: HIGH });
      if (old) kept.delete(old);
      const own = el.getContext('2d');
      own.clearRect(0, 0, WIDE, HIGH);
      own.save();
      own.translate(LEFT, OVER);
      paintAvatar(brush(own), avatar, mood, t, { dir, pose });
      own.restore();
      kept.set(key, el);
    }
    const unit = Math.max(1, Math.round(scale / 2)) / scale; // mỗi điểm ảnh của tranh là số nguyên điểm ảnh của máy, để nét không nhòe
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(el, x + 8 - (LEFT + 16) * unit, top + 15 - (OVER + 37 + pose.lift) * unit, WIDE * unit, HIGH * unit);
  };
}
/** Nhân vật cho thị trấn và phòng riêng: { walk, mate, lively, wake }. `wake`: hiệu ứng của bộ huyền thoại, xem makeWake trong js/effects.js. `trying`: các món mặc thử, { chỗ mặc: id }. */
export function townLook(wallet, trying) {
  const { fx: _, ...avatar } = { ...avatarOf(wallet), ...trying }; // hào quang của bộ đã có trong `wake`
  const fx = fxOf(wallet);
  return { walk: walker(avatar), mate: avatar.mate && mateSprite(avatar.mate), lively: LIVELY.has(avatar.mate) && canMove(), wake: fx.set && fx };
}
if (Object.keys(HAIRS).some((key) => !HAIR[key])) throw new Error('Thiếu hình của một kiểu tóc');
