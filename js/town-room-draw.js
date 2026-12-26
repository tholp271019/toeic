// Vẽ phòng riêng và từng món đồ bằng các hình chữ nhật, cùng cỡ điểm ảnh với bản đồ thị trấn.
import { PEOPLE } from './town-cast.js';
import { TILE, brush, disc, paintMate, paintPerson } from './town-draw.js';
import { ROOM, decorOf } from './town-room.js';

const [W, H, WALL] = [ROOM.w * TILE, ROOM.h * TILE, ROOM.wall * TILE];
const SHADE = 'rgba(0,0,0,.2)';

const PAPERS = {
  'paper-cream': (R) => R(0, 0, W, WALL, '#f3e7cf'),
  'paper-mint': (R) => { R(0, 0, W, WALL, '#cfe9dc'); for (let y = 6; y < WALL; y += 12) for (let x = (y % 24 ? 4 : 12); x < W; x += 16) R(x, y, 2, 2, '#b2dac8'); },
  'paper-sky': (R) => { R(0, 0, W, WALL, '#bfe0f5'); for (const [x, y] of [[14, 10], [70, 20], [122, 8]]) { R(x, y + 2, 18, 4, '#eaf6fd'); R(x + 4, y, 9, 3, '#eaf6fd'); } },
  'paper-line': (R) => { R(0, 0, W, WALL, '#f6d9d2'); for (let x = 0; x < W; x += 12) R(x, 0, 6, WALL, '#f0c4ba'); },
  'paper-brick': (R) => { R(0, 0, W, WALL, '#8e4a38'); for (let y = 0; y < WALL; y += 6) for (let x = (y % 12 ? -6 : 0); x < W; x += 12) R(x + 1, y + 1, 11, 5, (x + y) % 5 ? '#b5644c' : '#c1755b'); },
  'paper-night': (R) => { R(0, 0, W, WALL, '#28305e'); for (let i = 0; i < 34; i++) R((i * 47) % W, (i * 29) % (WALL - 6), i % 5 ? 1 : 2, i % 5 ? 1 : 2, i % 3 ? '#fff4c2' : '#9fb0ff'); disc(R, 140, 13, 6, '#ffe9a3'); disc(R, 143, 11, 5, '#28305e'); },
};
const planks = (R, base, line) => { R(0, WALL, W, H - WALL, base); for (let y = WALL, i = 0; y < H; y += 8, i++) { R(0, y + 7, W, 1, line); for (let x = (i % 2 ? 24 : 0); x < W; x += 48) R(x, y, 1, 7, line); } };
const GROUNDS = {
  'ground-wood': (R) => planks(R, '#d9a869', '#c08f52'),
  'ground-dark': (R) => planks(R, '#80563a', '#694429'),
  'ground-tile': (R) => { for (let y = WALL; y < H; y += TILE) for (let x = 0; x < W; x += TILE) R(x, y, TILE, TILE, (x + y) / TILE % 2 ? '#f0f2f4' : '#a9bccb'); },
  'ground-mat': (R) => { R(0, WALL, W, H - WALL, '#c9cf8f'); for (let y = WALL; y < H; y += 2) R(0, y, W, 1, '#bfc583'); for (let x = 0; x < W; x += 40) R(x, WALL, 2, H - WALL, '#5f7a4a'); R(0, WALL + 47, W, 2, '#5f7a4a'); },
  'ground-soft': (R) => { R(0, WALL, W, H - WALL, '#9c8fc4'); for (let y = WALL; y < H; y += 4) for (let x = (y % 8 ? 0 : 3); x < W; x += 6) R(x, y + 1, 1, 1, '#8b7db6'); },
};

const poster = (R, x, y, w, h, back) => { R(x, y + h, w, 1, SHADE); R(x, y, w, h, '#6b4423'); R(x + 2, y + 2, w - 4, h - 4, back); };
const legs = (R, x, y, w, color) => { R(x + 2, y + 12, 2, 4, color); R(x + w - 4, y + 12, 2, 4, color); };
/** Mỗi món vẽ từ góc trên bên trái của chỗ đứng. Phần cao thì vẽ lên trên, tức là tung độ âm. */
const PAINT = {
  bed(R, x, y) {
    R(x + 1, y + 45, 30, 3, SHADE); R(x + 1, y, 30, 46, '#8a5a2b'); R(x + 1, y, 30, 5, '#a9713d'); R(x + 3, y + 5, 26, 38, '#f7f4ee');
    R(x + 6, y + 7, 20, 8, '#fff'); R(x + 6, y + 14, 20, 1, '#d8d3c8'); R(x + 3, y + 19, 26, 24, '#3f6fb5'); R(x + 3, y + 19, 26, 4, '#e8eef8'); for (let j = 27; j < 42; j += 6) R(x + 3, y + j, 26, 2, '#5585c9');
  },
  desk(R, x, y) {
    R(x + 1, y + 14, 30, 2, SHADE); legs(R, x, y, 32, '#6b4423'); R(x, y + 2, 32, 4, '#c08a50'); R(x, y + 6, 32, 6, '#a9713d'); R(x + 20, y + 7, 9, 4, '#8a5a2b'); R(x + 24, y + 8, 2, 1, '#f2d675');
    R(x + 4, y - 9, 13, 9, '#2b3140'); R(x + 5, y - 8, 11, 7, '#8fd0f0'); R(x + 6, y - 7, 5, 1, '#fff'); R(x + 9, y, 3, 2, '#2b3140'); R(x + 21, y - 2, 7, 2, '#c0452f'); R(x + 22, y - 4, 6, 2, '#2f7f73'); R(x + 21, y, 8, 2, '#f2b632');
  },
  'office-copier'(R, x, y) { R(x + 1, y + 14, 14, 2, SHADE); R(x + 1, y - 2, 14, 17, '#cfd6e0'); R(x + 1, y - 2, 14, 1, '#fff'); R(x, y - 6, 16, 5, '#eef1f6'); R(x + 1, y - 5, 9, 2, '#9fd3ef'); R(x + 11, y - 5, 4, 3, '#3a4157'); R(x + 12, y - 4, 1, 1, '#6be38f'); R(x + 3, y + 2, 10, 2, '#3a4157'); R(x + 4, y + 3, 8, 3, '#fff'); R(x + 3, y + 8, 10, 1, '#97a5b0'); R(x + 3, y + 11, 10, 1, '#97a5b0'); },
  'airport-suitcase'(R, x, y) { R(x + 2, y + 14, 12, 2, SHADE); R(x + 5, y - 4, 1, 6, '#4a4f57'); R(x + 10, y - 4, 1, 6, '#4a4f57'); R(x + 5, y - 4, 6, 1, '#4a4f57'); R(x + 2, y + 1, 12, 13, '#1f8a85'); R(x + 2, y + 1, 12, 1, '#5cc7c1'); for (const i of [5, 8, 11]) R(x + i, y + 3, 1, 9, '#176a66'); R(x + 9, y + 4, 4, 3, '#ffc93c'); R(x + 3, y + 14, 2, 2, '#22262f'); R(x + 11, y + 14, 2, 2, '#22262f'); },
  'food-oven'(R, x, y) { R(x + 1, y + 14, 14, 2, SHADE); R(x + 1, y - 5, 14, 20, '#dfe5ea'); R(x + 1, y - 5, 14, 1, '#fff'); R(x + 1, y - 2, 14, 1, '#97a5b0'); for (const i of [3, 7, 11]) R(x + i, y - 4, 2, 1, '#d1453b'); R(x + 3, y + 2, 10, 9, '#2b2f3a'); R(x + 4, y + 3, 8, 7, '#7a3618'); R(x + 5, y + 7, 6, 2, '#ffb23f'); R(x + 6, y + 5, 4, 2, '#e8c07a'); R(x + 3, y, 10, 1, '#6d7a85'); },
  'hotel-cart'(R, x, y) { R(x + 2, y + 14, 28, 2, SHADE); for (const i of [2, 28]) R(x + i, y - 12, 2, 25, '#d9a520'); R(x + 2, y - 13, 28, 2, '#ffd866'); R(x + 14, y - 15, 4, 2, '#d9a520'); R(x + 1, y + 10, 30, 3, '#a02c38'); R(x + 1, y + 12, 30, 1, '#d9a520'); for (const i of [4, 25]) R(x + i, y + 13, 3, 3, '#22262f'); R(x + 5, y + 1, 11, 9, '#8a5a2b'); R(x + 5, y + 1, 11, 1, '#b07d48'); R(x + 9, y - 1, 3, 2, '#5b3a1e'); R(x + 17, y - 3, 9, 13, '#3f6fb5'); R(x + 17, y - 3, 9, 1, '#7ea6dd'); R(x + 20, y - 5, 3, 2, '#22314f'); R(x + 7, y - 5, 7, 4, '#d9784f'); },
  'site-toolbox'(R, x, y) { R(x + 1, y + 14, 14, 2, SHADE); R(x + 5, y + 2, 6, 1, '#4a4f57'); R(x + 5, y + 2, 1, 4, '#4a4f57'); R(x + 10, y + 2, 1, 4, '#4a4f57'); R(x + 1, y + 5, 14, 10, '#c0392b'); R(x + 1, y + 5, 14, 2, '#e8655a'); R(x + 1, y + 9, 14, 1, '#8f2525'); R(x + 6, y + 8, 4, 3, '#ffc93c'); },
  chair(R, x, y) { R(x + 3, y + 14, 10, 2, SHADE); R(x + 3, y - 5, 10, 11, '#2f7f73'); R(x + 4, y - 4, 8, 9, '#45a394'); R(x + 3, y + 6, 10, 4, '#2f7f73'); R(x + 4, y + 10, 2, 5, '#4a4f57'); R(x + 10, y + 10, 2, 5, '#4a4f57'); },
  plant(R, x, y) { R(x + 3, y + 14, 10, 2, SHADE); R(x + 4, y + 8, 8, 7, '#c4633f'); R(x + 3, y + 7, 10, 2, '#d9784f'); disc(R, x + 8, y + 3, 5, '#2e7a33'); disc(R, x + 6, y + 2, 3, '#4fa34a'); disc(R, x + 10, y, 2, '#5bb04f'); },
  table(R, x, y) { R(x + 2, y + 14, 28, 2, SHADE); legs(R, x, y - 1, 32, '#7a4f26'); R(x + 1, y + 5, 30, 4, '#d3a064'); R(x + 1, y + 9, 30, 3, '#b07d48'); R(x + 7, y + 1, 5, 5, '#fff'); R(x + 12, y + 2, 1, 3, '#fff'); R(x + 8, y + 1, 3, 1, '#7a4a24'); R(x + 18, y + 3, 9, 3, '#e07a2f'); R(x + 19, y + 3, 7, 1, '#fff'); },
  lamp(R, x, y) { R(x + 4, y + 14, 8, 2, SHADE); R(x + 7, y - 4, 2, 18, '#4a4f57'); R(x + 5, y + 13, 6, 2, '#4a4f57'); R(x + 4, y - 14, 8, 3, '#ffe9a3'); R(x + 3, y - 11, 10, 4, '#ffdf85'); R(x + 2, y - 7, 12, 3, '#f7cf66'); },
  palm(R, x, y) {
    R(x + 3, y + 14, 10, 2, SHADE); R(x + 4, y + 8, 8, 7, '#e8e4da'); R(x + 3, y + 7, 10, 2, '#fff'); R(x + 7, y - 6, 2, 13, '#8a5a2b');
    for (const [i, j, w] of [[1, -10, 6], [9, -10, 6], [0, -7, 5], [11, -7, 5], [4, -14, 4], [8, -14, 4]]) { R(x + i, y + j, w, 3, '#3a8f3c'); R(x + i + 1, y + j, w - 2, 1, '#6cc05c'); } R(x + 6, y - 12, 4, 6, '#3a8f3c');
  },
  globe(R, x, y) { R(x + 4, y + 14, 8, 2, SHADE); R(x + 5, y + 13, 6, 2, '#8a5a2b'); R(x + 7, y + 9, 2, 4, '#8a5a2b'); disc(R, x + 8, y + 3, 7, '#d9a520'); disc(R, x + 8, y + 3, 6, '#3b8fd1'); R(x + 4, y, 4, 3, '#5bb04f'); R(x + 5, y + 3, 3, 3, '#5bb04f'); R(x + 10, y + 1, 3, 4, '#5bb04f'); R(x + 9, y + 6, 2, 1, '#5bb04f'); },
  coffee(R, x, y) { R(x + 1, y + 14, 14, 2, SHADE); R(x + 1, y + 2, 14, 13, '#8a5a2b'); R(x + 1, y + 1, 14, 3, '#c08a50'); R(x + 3, y + 7, 10, 6, '#a9713d'); R(x + 3, y - 10, 9, 11, '#33383f'); R(x + 4, y - 9, 7, 3, '#c0452f'); R(x + 5, y - 4, 5, 5, '#fff'); R(x + 6, y - 4, 3, 1, '#7a4a24'); R(x + 13, y - 2, 2, 3, '#f2b632'); },
  fridge(R, x, y) { R(x + 1, y + 14, 14, 2, SHADE); R(x + 1, y - 15, 14, 30, '#dfe7ec'); R(x + 1, y - 15, 14, 2, '#fff'); R(x + 1, y - 4, 14, 1, '#97a5b0'); R(x + 12, y - 11, 1, 5, '#6d7a85'); R(x + 12, y - 1, 1, 7, '#6d7a85'); R(x + 3, y - 12, 4, 3, '#f2b632'); R(x + 5, y, 3, 3, '#d8443a'); },
  shelf(R, x, y) {
    R(x + 1, y + 14, 30, 2, SHADE); R(x + 1, y - 19, 30, 34, '#8a5a2b'); R(x + 3, y - 17, 26, 30, '#5b3a1e');
    const books = ['#d8443a', '#f2b632', '#2f7f73', '#3f6fb5', '#f4f1ea', '#a05fb8'];
    for (let row = 0; row < 3; row++) { const top = y - 16 + row * 10; for (let i = 0; i < 8; i++) if ((i + row * 3) % 7 !== 5) R(x + 4 + i * 3, top + ((i * 5 + row) % 3), 2, 8 - ((i * 5 + row) % 3), books[(i + row * 2) % 6]); R(x + 3, top + 8, 26, 2, '#a9713d'); }
  },
  sofa(R, x, y) { R(x + 1, y + 14, 46, 2, SHADE); R(x + 2, y - 7, 44, 14, '#c2574a'); R(x + 2, y - 7, 44, 2, '#d87566'); R(x + 6, y + 3, 18, 8, '#dd7a6b'); R(x + 24, y + 3, 18, 8, '#dd7a6b'); R(x + 24, y + 3, 1, 8, '#a8463b'); R(x, y, 6, 13, '#b04a3f'); R(x + 42, y, 6, 13, '#b04a3f'); R(x + 6, y + 11, 36, 3, '#a8463b'); R(x + 9, y - 2, 8, 7, '#f7d27a'); },
  fish(R, x, y) { R(x + 1, y + 14, 30, 2, SHADE); R(x + 1, y + 5, 30, 10, '#4a4f57'); R(x + 3, y + 7, 26, 6, '#5d636c'); R(x + 1, y - 9, 30, 15, '#2b3140'); R(x + 2, y - 7, 28, 12, '#6cc7ea'); R(x + 2, y + 2, 28, 3, '#e8d7a5'); R(x + 5, y - 3, 1, 5, '#2e7a33'); R(x + 7, y - 1, 1, 3, '#2e7a33'); R(x + 25, y - 4, 1, 6, '#2e7a33'); R(x + 11, y - 4, 4, 2, '#ff8a3c'); R(x + 15, y - 5, 1, 4, '#ff8a3c'); R(x + 18, y, 4, 2, '#ffd23f'); R(x + 17, y - 1, 1, 4, '#ffd23f'); R(x + 2, y - 7, 28, 1, '#b9e6f7'); },
  tv(R, x, y) { R(x + 1, y + 14, 30, 2, SHADE); R(x + 1, y + 5, 30, 10, '#a9713d'); R(x + 3, y + 7, 12, 6, '#8a5a2b'); R(x + 17, y + 7, 12, 6, '#8a5a2b'); R(x + 13, y + 2, 6, 3, '#22262f'); R(x + 1, y - 13, 30, 16, '#22262f'); R(x + 3, y - 11, 26, 12, '#3fa0d8'); R(x + 3, y - 4, 26, 5, '#5bb04f'); disc(R, x + 23, y - 8, 2, '#ffe17a'); R(x + 8, y - 6, 6, 4, '#f7f4ee'); R(x + 9, y - 8, 4, 2, '#d8443a'); },
  piano(R, x, y) { R(x + 1, y + 14, 46, 2, SHADE); R(x + 1, y - 11, 46, 26, '#23262f'); R(x + 1, y - 11, 46, 2, '#3c4150'); R(x + 5, y - 6, 38, 5, '#2f3440'); R(x + 18, y - 7, 12, 6, '#fff'); R(x + 20, y - 5, 8, 1, '#8b949e'); R(x + 3, y + 3, 42, 6, '#fff'); for (let i = 0; i < 14; i++) { R(x + 5 + i * 3, y + 3, 1, 6, '#c9ced4'); if (i % 7 !== 2 && i % 7 !== 6) R(x + 5 + i * 3, y + 3, 2, 3, '#111'); } },
  cup(R, x, y) { R(x + 1, y + 14, 14, 2, SHADE); R(x + 1, y - 15, 14, 30, '#7a4f26'); R(x + 3, y - 13, 10, 18, '#cfe8f5'); R(x + 3, y - 4, 10, 1, '#7a4f26'); R(x + 3, y + 7, 10, 6, '#8a5a2b'); R(x + 6, y - 11, 4, 4, '#ffc53d'); R(x + 5, y - 11, 6, 1, '#ffc53d'); R(x + 7, y - 7, 2, 2, '#d99a1b'); R(x + 5, y - 1, 2, 5, '#c9d2da'); R(x + 9, y, 3, 4, '#e0935a'); },
  cat(R, x, y) { R(x + 2, y + 14, 12, 2, SHADE); R(x + 4, y + 7, 9, 8, '#f09a45'); R(x + 13, y + 6, 2, 7, '#f09a45'); R(x + 13, y + 4, 2, 2, '#c8712a'); R(x + 2, y + 1, 9, 7, '#f6ab5b'); R(x + 2, y - 1, 2, 3, '#f09a45'); R(x + 9, y - 1, 2, 3, '#f09a45'); R(x + 4, y + 4, 1, 2, '#1b1b1b'); R(x + 8, y + 4, 1, 2, '#1b1b1b'); R(x + 6, y + 6, 1, 1, '#c0452f'); R(x + 6, y + 1, 1, 2, '#c8712a'); R(x + 4, y + 13, 3, 2, '#fff'); R(x + 9, y + 9, 3, 1, '#c8712a'); R(x + 9, y + 11, 3, 1, '#c8712a'); },
  dog(R, x, y) { R(x + 2, y + 14, 12, 2, SHADE); R(x + 4, y + 7, 9, 8, '#f4f1ea'); R(x + 13, y + 5, 2, 4, '#f4f1ea'); R(x + 2, y + 1, 9, 7, '#fff'); R(x + 1, y + 1, 2, 6, '#b58a63'); R(x + 10, y + 1, 2, 6, '#b58a63'); R(x + 4, y + 3, 1, 2, '#1b1b1b'); R(x + 8, y + 3, 1, 2, '#1b1b1b'); R(x + 5, y + 5, 3, 2, '#1b1b1b'); R(x + 4, y + 8, 7, 1, '#d8443a'); R(x + 7, y + 9, 1, 2, '#f2b632'); R(x + 5, y + 13, 2, 2, '#d8d3c8'); R(x + 10, y + 13, 2, 2, '#d8d3c8'); },
  'rug-round'(R, x, y) { for (const [r, c] of [[15, '#2f7f73'], [12, '#f4e7c8'], [8, '#e0935a'], [4, '#f4e7c8']]) for (let j = -r; j <= r; j++) { const half = Math.round(Math.sqrt(r * r - j * j) * 1.5); R(x + 24 - half, y + 16 + j, half * 2, 1, c); } },
  'rug-line'(R, x, y) { R(x + 1, y + 2, 46, 28, '#3a4a78'); for (const [i, c] of [[5, '#f2b632'], [12, '#f4f1ea'], [19, '#d8443a'], [26, '#f4f1ea'], [33, '#f2b632']]) R(x + i + 2, y + 2, 4, 28, c); for (let j = 3; j < 30; j += 3) { R(x - 1, y + j, 2, 1, '#e8e4da'); R(x + 47, y + j, 2, 1, '#e8e4da'); } },
  'rug-star'(R, x, y) {
    R(x + 1, y + 1, 46, 30, '#8c2f45'); R(x + 3, y + 3, 42, 26, '#c4475f'); R(x + 5, y + 5, 38, 22, '#8c2f45'); R(x + 6, y + 6, 36, 20, '#e9c46a');
    R(x + 22, y + 8, 4, 16, '#c4475f'); R(x + 14, y + 14, 20, 4, '#c4475f'); R(x + 18, y + 11, 12, 10, '#c4475f'); R(x + 22, y + 14, 4, 4, '#fff3cf'); for (const i of [9, 37]) for (const j of [9, 21]) R(x + i, y + j, 3, 3, '#2f7f73');
  },
  clock(R, x, y) { disc(R, x + 8, y + 9, 7, SHADE); disc(R, x + 8, y + 8, 7, '#c0452f'); disc(R, x + 8, y + 8, 5, '#fff'); R(x + 8, y + 4, 1, 5, '#22262f'); R(x + 8, y + 8, 4, 1, '#22262f'); },
  rack(R, x, y) { R(x + 1, y + 11, 30, 3, '#8a5a2b'); R(x + 1, y + 14, 30, 1, SHADE); R(x + 4, y + 4, 3, 7, '#d8443a'); R(x + 8, y + 5, 3, 6, '#3f6fb5'); R(x + 12, y + 3, 3, 8, '#f2b632'); R(x + 20, y + 7, 7, 4, '#e8e4da'); disc(R, x + 23, y + 4, 3, '#4fa34a'); },
  cork(R, x, y) { R(x + 1, y + 1, 30, 14, '#7a4f26'); R(x + 3, y + 3, 26, 10, '#d9b67c'); R(x + 5, y + 4, 6, 6, '#ffe58a'); R(x + 13, y + 5, 6, 6, '#fff'); R(x + 21, y + 4, 6, 5, '#bfe3f5'); for (const i of [7, 15, 23]) R(x + i, y + 4, 1, 1, '#d23b2f'); R(x + 14, y + 7, 4, 1, '#8b949e'); R(x + 14, y + 9, 3, 1, '#8b949e'); },
  lights(R, x, y) { const c = ['#ff6b5e', '#ffd23f', '#6fd08a', '#6cc7ea', '#d78bf0']; for (let i = 0; i < 48; i++) R(x + i, y + 3 + Math.round(4 * Math.sin((Math.PI * (i % 16)) / 16)), 1, 1, '#3a3f49'); for (let i = 0; i < 9; i++) { const at = 3 + i * 5; const drop = y + 4 + Math.round(4 * Math.sin((Math.PI * (at % 16)) / 16)); R(x + at - 1, drop, 3, 4, c[i % 5]); R(x + at, drop + 1, 1, 1, '#fff'); } },
  window(R, x, y) { R(x + 1, y + 1, 30, 27, '#fff'); R(x + 3, y + 3, 26, 23, '#9fd6f5'); R(x + 3, y + 18, 26, 8, '#3b8fd1'); R(x + 6, y + 20, 5, 1, '#8fcaf2'); R(x + 18, y + 23, 6, 1, '#8fcaf2'); disc(R, x + 23, y + 8, 3, '#ffe17a'); R(x + 7, y + 7, 8, 3, '#fff'); R(x + 15, y + 3, 2, 23, '#fff'); R(x + 3, y + 14, 26, 2, '#fff'); R(x - 1, y + 28, 34, 3, '#e3dccb'); },
  map(R, x, y) { poster(R, x + 1, y + 3, 46, 25, '#a9d7ee'); for (const [i, j, w, h] of [[6, 7, 9, 6], [9, 13, 4, 3], [12, 16, 5, 7], [22, 7, 6, 5], [22, 12, 7, 9], [28, 6, 13, 8], [33, 14, 4, 3], [38, 19, 5, 4]]) R(x + i, y + j, w, h, '#62ab5c'); R(x + 36, y + 9, 2, 2, '#d23b2f'); },
  'poster-lighthouse'(R, x, y) { poster(R, x + 2, y + 1, 28, 29, '#f6b98a'); R(x + 4, y + 3, 24, 8, '#8e7cc3'); R(x + 4, y + 11, 24, 5, '#d98fa8'); R(x + 4, y + 21, 24, 7, '#2c6fa6'); R(x + 8, y + 23, 5, 1, '#8fcaf2'); R(x + 14, y + 19, 12, 6, '#4b4f57'); R(x + 17, y + 9, 6, 12, '#fff'); R(x + 17, y + 12, 6, 2, '#d23b2f'); R(x + 17, y + 16, 6, 2, '#d23b2f'); R(x + 16, y + 6, 8, 3, '#ffe17a'); R(x + 17, y + 4, 6, 2, '#d23b2f'); R(x + 5, y + 7, 11, 1, '#fff0b8'); },
  'poster-festival'(R, x, y) { poster(R, x + 2, y + 1, 28, 29, '#274b7a'); const u = (i, j, c) => { R(x + i + 2, y + j, 5, 1, c); R(x + i, y + j + 1, 9, 3, c); R(x + i + 4, y + j + 4, 1, 4, '#f4f1ea'); }; u(5, 5, '#ff6b5e'); u(17, 7, '#ffd23f'); u(10, 14, '#6fd08a'); u(19, 17, '#d78bf0'); R(x + 6, y + 25, 20, 2, '#f4f1ea'); for (const [i, j] of [[16, 5], [6, 16], [26, 14]]) R(x + i, y + j, 1, 1, '#fff'); },
};
/** Ảnh một người bạn, chỉ lấy khuôn mặt. */
function paintPhoto(R, x, y, look) {
  R(x + 1, y + 15, 14, 1, SHADE); R(x + 1, y + 1, 14, 14, '#d9a520'); R(x + 2, y + 2, 12, 12, '#a9d3e8');
  R(x + 4, y + 11, 8, 3, look.shirt); R(x + 5, y + 4, 6, 7, look.skin); R(x + 5, y + 3, 6, 2, look.cap ?? look.hair); R(x + 4, y + 4, 1, look.long ? 8 : 3, look.hair); R(x + 11, y + 4, 1, look.long ? 8 : 3, look.hair);
  R(x + 6, y + 7, 1, 1, '#1b1b1b'); R(x + 9, y + 7, 1, 1, '#1b1b1b'); if (look.beard) R(x + 5, y + 9, 6, 2, look.hair);
}
function paintDecor(R, id, x, y) {
  if (PAINT[id]) return PAINT[id](R, x, y);
  paintPhoto(R, x, y, PEOPLE.find((person) => `photo-${person.id}` === id).look);
}

const LAYERS = ['wall', 'rug', 'floor'];
const GLOW = { lamp: [8, -8], lights: [24, 8], tv: [16, -5], fish: [16, -2] };
/**
 * Vẽ cả phòng lên canvas rộng ROOM.w × ROOM.h ô. `room`: xem roomOf trong js/town-room.js. `picked`: món đang chọn, được viền vàng.
 * Trả về chính canvas đó.
 */
export function drawRoom(canvas, room, { picked, dark, look, scale = 4 } = {}) {
  if (canvas.width !== W * scale) [canvas.width, canvas.height] = [W * scale, H * scale];
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const R = brush(ctx);
  GROUNDS[room.ground](R);
  PAPERS[room.paper](R);
  R(0, WALL - 4, W, 4, '#fbf7ee'); R(0, WALL, W, 2, SHADE);
  if (picked) for (let y = 0; y < ROOM.h; y++) for (let x = 0; x < ROOM.w; x++) if ((decorOf(picked).on === 'wall') === (y < ROOM.wall)) R(x * TILE + 7, y * TILE + 7, 2, 2, 'rgba(255,255,255,.65)');
  const list = [...room.put, { id: 'me', x: 4, y: ROOM.h - 1 }].map((p) => ({ ...p, layer: p.id === 'me' ? 2 : LAYERS.indexOf(decorOf(p.id).on), foot: p.y + (decorOf(p.id)?.h ?? 1) }));
  for (const p of list.sort((a, b) => a.layer - b.layer || a.foot - b.foot)) {
    if (p.id === 'me') {
      paintPerson(R, p.x * TILE, p.y * TILE, look, 'down');
      if (look.mate) paintMate(ctx, look.mate, p.x * TILE + 17, p.y * TILE + 5, scale);
    }
    else paintDecor(R, p.id, p.x * TILE, p.y * TILE);
  }
  if (dark) {
    R(0, 0, W, H, 'rgba(14,18,58,.36)');
    for (const { id, x, y } of room.put) if (GLOW[id]) for (const r of [22, 14]) disc(R, x * TILE + GLOW[id][0], y * TILE + GLOW[id][1], r, 'rgba(255,221,130,.14)');
  }
  const mark = room.put.find((p) => p.id === picked);
  if (mark) {
    const { w, h, up } = decorOf(picked);
    const [x, y, wide, high] = [mark.x * TILE, mark.y * TILE - up, w * TILE, h * TILE + up];
    for (const [i, j, a, b] of [[0, 0, wide, 1], [0, high - 1, wide, 1], [0, 0, 1, high], [wide - 1, 0, 1, high]]) R(x + i, y + j, a, b, '#ffd23f');
  }
  return canvas;
}
/** Hình một món đồ, hoặc một mẫu tường và sàn, để đặt trong danh sách. */
export function decorPicture(thing) {
  const el = document.createElement('canvas');
  const { id, on, w = 3, h = 2, up = 0 } = thing;
  [el.width, el.height] = [w * TILE + 4, h * TILE + up + 4];
  const zoom = Math.max(1, Math.min(3, Math.floor(60 / Math.max(el.width, el.height)))); // phóng số nguyên lần để nét không nhòe
  el.style.width = `${el.width * zoom}px`;
  el.className = 'decor-face';
  el.setAttribute('aria-hidden', 'true');
  const ctx = el.getContext('2d');
  if (on === 'ground') ctx.translate(0, -WALL);
  else if (on !== 'paper') ctx.translate(2, 2 + up);
  const R = brush(ctx);
  if (on === 'paper') PAPERS[id](R);
  else if (on === 'ground') GROUNDS[id](R);
  else paintDecor(R, id, 0, 0);
  return el;
}
