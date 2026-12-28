// Vẽ phòng riêng và từng món đồ bằng các hình chữ nhật, cùng cỡ điểm ảnh với bản đồ thị trấn.
import { digits, swarm } from './effects.js';
import { STILL, animate, canMove } from './motion.js';
import { STAND, idlePose, matePose } from './poses.js';
import { PEOPLE } from './town-cast.js';
import { TILE, brush, disc, paintMate, paintPlayer } from './town-draw.js';
import { ROOM, decorOf } from './town-room.js';

const [W, H, WALL] = [ROOM.w * TILE, ROOM.h * TILE, ROOM.wall * TILE];
const SHADE = 'rgba(0,0,0,.2)';
const motes = (R, set, t, x, y, w, h, n, more) => swarm((i, j, a, b, c) => R(x + i, y + j, a, b, c), set, t, w, h, { n, ...more });

const PAPERS = {
  'paper-cream': (R) => R(0, 0, W, WALL, '#f3e7cf'),
  'paper-mint': (R) => { R(0, 0, W, WALL, '#cfe9dc'); for (let y = 6; y < WALL; y += 12) for (let x = (y % 24 ? 4 : 12); x < W; x += 16) R(x, y, 2, 2, '#b2dac8'); },
  'paper-sky': (R) => { R(0, 0, W, WALL, '#bfe0f5'); for (const [x, y] of [[14, 10], [70, 20], [122, 8]]) { R(x, y + 2, 18, 4, '#eaf6fd'); R(x + 4, y, 9, 3, '#eaf6fd'); } },
  'paper-line': (R) => { R(0, 0, W, WALL, '#f6d9d2'); for (let x = 0; x < W; x += 12) R(x, 0, 6, WALL, '#f0c4ba'); },
  'paper-brick': (R) => { R(0, 0, W, WALL, '#8e4a38'); for (let y = 0; y < WALL; y += 6) for (let x = (y % 12 ? -6 : 0); x < W; x += 12) R(x + 1, y + 1, 11, 5, (x + y) % 5 ? '#b5644c' : '#c1755b'); },
  'paper-night': (R) => { R(0, 0, W, WALL, '#28305e'); for (let i = 0; i < 34; i++) R((i * 47) % W, (i * 29) % (WALL - 6), i % 5 ? 1 : 2, i % 5 ? 1 : 2, i % 3 ? '#fff4c2' : '#9fb0ff'); disc(R, 140, 13, 6, '#ffe9a3'); disc(R, 143, 11, 5, '#28305e'); },
  'paper-wood': (R) => { R(0, 0, W, WALL, '#b98350'); for (let x = 0; x < W; x += 10) { R(x, 0, 1, WALL, '#8f5f35'); R(x + 1, 0, 1, WALL, '#cf9d6a'); R(x + 5, (x * 7) % 30, 1, 9, '#a87443'); } R(0, 30, W, 2, '#8f5f35'); R(0, 32, W, 1, '#cf9d6a'); },
  'paper-city': (R) => {
    R(0, 0, W, WALL, '#8fb8f0'); R(0, 0, W, 14, '#6f97dd'); R(0, 26, W, 10, '#f6cfa8'); disc(R, 118, 24, 7, '#ffe9a3');
    const high = [14, 24, 18, 32, 20, 27, 15, 36, 22, 29, 17, 25, 34, 19, 28, 16];
    high.forEach((n, i) => { R(i * 10, WALL - n, 9, n, i % 2 ? '#3a4a78' : '#4c5f95'); for (let y = WALL - n + 3; y < WALL - 5; y += 4) for (const x of [2, 5]) R(i * 10 + x, y, 2, 2, (y + i + x) % 3 ? '#ffe08a' : '#2b3862'); });
    for (let x = 0; x < W; x += 40) R(x, 0, 2, WALL, '#e8edf5'); R(0, 0, W, 2, '#e8edf5');
  },
  'room-plaid': (R) => { R(0, 0, W, WALL, '#f4ead9'); for (let x = 2; x < W; x += 16) R(x, 0, 7, WALL, 'rgba(196,72,72,.28)'); for (let y = 2; y < WALL; y += 16) R(0, y, W, 7, 'rgba(196,72,72,.28)'); for (let x = 13; x < W; x += 16) R(x, 0, 1, WALL, '#6f8f7a'); for (let y = 13; y < WALL; y += 16) R(0, y, W, 1, '#6f8f7a'); },
  'room-leaf': (R) => { R(0, 0, W, WALL, '#2f6b52'); for (let y = 0, i = 0; y < WALL; y += 9, i++) for (let x = i % 2 ? -6 : 0; x < W; x += 13) { const c = (x + i * 3) % 4 ? '#4c9670' : '#79bd86'; R(x + 1, y + 2, 9, 3, c); R(x + 3, y + 1, 5, 5, c); R(x + 1, y + 3, 9, 1, '#25573f'); } },
  'room-sea': (R) => {
    R(0, 0, W, WALL, '#9fd8f2'); R(0, 0, W, 10, '#7cc4ea'); disc(R, 34, 13, 6, '#fff0b0'); R(0, 25, W, 12, '#2f8fc4'); R(0, 25, W, 1, '#d8f3ff'); R(0, 37, W, WALL - 37, '#f2dba6');
    for (let i = 0; i < 16; i++) R((i * 43) % W, 28 + ((i * 5) % 8), 7, 1, '#7cc9ec');
    R(92, 23, 14, 3, '#b8433a'); R(94, 26, 10, 1, '#8a2f28'); R(98, 11, 1, 12, '#5a3a22'); for (let i = 0; i < 9; i++) R(99, 13 + i, 1 + i, 1, '#ffffff'); for (const [x, y] of [[62, 9], [70, 13], [130, 10]]) { R(x, y, 3, 1, '#ffffff'); R(x + 3, y + 1, 2, 1, '#ffffff'); R(x + 5, y, 3, 1, '#ffffff'); }
    for (let x = 0; x < W; x += 52) R(x, 0, 3, WALL, '#f7f8fc'); R(0, 0, W, 2, '#f7f8fc');
  },
  'room-ship': (R) => {
    R(0, 0, W, WALL, '#aeb9d0'); for (let x = 0; x < W; x += 32) { R(x, 0, 1, WALL, '#7f8cab'); R(x + 1, 0, 1, WALL, '#cfd8ea'); } R(0, 36, W, 3, '#5b6b94'); for (let x = 4; x < W; x += 10) R(x, 37, 4, 1, (x / 10 | 0) % 3 ? '#27d3e8' : '#ff8a3c');
    for (const [x, c] of [[24, '#f2b45a'], [80, '#5fb0ea'], [136, '#c7adf5']]) { disc(R, x, 18, 14, '#5b6b94'); disc(R, x, 18, 12, '#141833'); for (let i = 0; i < 7; i++) R(x - 8 + ((i * 7) % 17), 11 + ((i * 5) % 14), 1, 1, '#ffffff'); disc(R, x + 3, 20, 4, c); R(x - 3, 20, 13, 1, 'rgba(255,255,255,.55)'); R(x - 9, 12, 3, 1, '#8fe0f7'); }
  },
};
const planks = (R, base, line) => { R(0, WALL, W, H - WALL, base); for (let y = WALL, i = 0; y < H; y += 8, i++) { R(0, y + 7, W, 1, line); for (let x = (i % 2 ? 24 : 0); x < W; x += 48) R(x, y, 1, 7, line); } };
const GROUNDS = {
  'room-hex': (R) => { R(0, WALL, W, H - WALL, '#dfe7ea'); for (let y = WALL, i = 0; y < H; y += 9, i++) for (let x = i % 2 ? -8 : 0; x < W; x += 16) { const c = ['#8fc4c0', '#f3f6f7', '#e9b98f'][(((x + 8) >> 4) + i * 2) % 3]; R(x + 4, y, 7, 11, c); R(x + 2, y + 2, 11, 7, c); R(x + 1, y + 4, 13, 3, c); } },
  'room-sand': (R) => { R(0, WALL, W, H - WALL, '#f0d9a2'); for (let i = 0; i < 26; i++) { const [x, y] = [(i * 53) % W, WALL + 4 + ((i * 31) % (H - WALL - 8))]; R(x, y, 9, 1, '#dcc083'); R(x + 9, y + 1, 5, 1, '#dcc083'); } for (const [x, y, c] of [[24, 84, '#f58fb5'], [118, 66, '#ff9a5c'], [84, 124, '#f7f8fc']]) { R(x + 1, y, 3, 5, c); R(x, y + 1, 5, 3, c); R(x + 2, y + 1, 1, 3, '#b87a5a'); } },
  'room-snow': (R) => { R(0, WALL, W, H - WALL, '#eaf3fb'); for (let i = 0; i < 40; i++) { const [x, y] = [(i * 67) % W, WALL + 3 + ((i * 41) % (H - WALL - 6))]; R(x, y, i % 3 ? 2 : 6, 1, '#c4d9ec'); if (i % 8 === 0) { R(x + 8, y - 1, 1, 3, '#8fc4ea'); R(x + 7, y, 3, 1, '#8fc4ea'); } } },
  'room-cloud': (R) => { R(0, WALL, W, H - WALL, '#a5cdf0'); for (let y = WALL, i = 0; y < H + 8; y += 13, i++) for (let x = i % 2 ? -16 : 0; x < W; x += 32) { disc(R, x + 8, y + 8, 7, '#d3e6f8'); disc(R, x + 18, y + 6, 9, '#d3e6f8'); disc(R, x + 8, y + 6, 6, '#ffffff'); disc(R, x + 18, y + 4, 8, '#ffffff'); R(x + 3, y + 8, 24, 4, '#ffffff'); } },
  'ground-wood': (R) => planks(R, '#d9a869', '#c08f52'),
  'ground-dark': (R) => planks(R, '#80563a', '#694429'),
  'ground-tile': (R) => { for (let y = WALL; y < H; y += TILE) for (let x = 0; x < W; x += TILE) R(x, y, TILE, TILE, (x + y) / TILE % 2 ? '#f0f2f4' : '#a9bccb'); },
  'ground-mat': (R) => { R(0, WALL, W, H - WALL, '#c9cf8f'); for (let y = WALL; y < H; y += 2) R(0, y, W, 1, '#bfc583'); for (let x = 0; x < W; x += 40) R(x, WALL, 2, H - WALL, '#5f7a4a'); R(0, WALL + 47, W, 2, '#5f7a4a'); },
  'ground-soft': (R) => { R(0, WALL, W, H - WALL, '#9c8fc4'); for (let y = WALL; y < H; y += 4) for (let x = (y % 8 ? 0 : 3); x < W; x += 6) R(x, y + 1, 1, 1, '#8b7db6'); },
  'ground-grass': (R) => { R(0, WALL, W, H - WALL, '#7fc46a'); for (let i = 0; i < 90; i++) { const [x, y] = [(i * i * 11 + i * 37) % W, WALL + 3 + ((i * i * 7 + i * 23) % (H - WALL - 6))]; R(x, y, 1, 3, '#5fa84e'); R(x + 2, y + 1, 1, 2, '#5fa84e'); if (i % 9 === 0) { R(x + 5, y, 3, 1, '#fff'); R(x + 6, y - 1, 1, 3, '#fff'); R(x + 6, y, 1, 1, '#ffd23f'); } } },
  'ground-marble': (R) => { for (let y = WALL; y < H; y += TILE) for (let x = 0; x < W; x += TILE) { R(x, y, TILE, TILE, '#f3f0ec'); R(x, y, TILE, 1, '#d8d2ca'); R(x, y, 1, TILE, '#d8d2ca'); const k = (x * 3 + y * 5) / TILE % 4; for (let i = 0; i < 7; i++) R(x + 3 + i, y + 3 + k + (i >> 1), 1, 1, '#c9c1b8'); R(x + 9 - k, y + 11, 4, 1, '#ded7ce'); R(x + 14, y + 14, 2, 2, '#b99f6a'); } },
};

const poster = (R, x, y, w, h, back) => { R(x, y + h, w, 1, SHADE); R(x, y, w, h, '#6b4423'); R(x + 2, y + 2, w - 4, h - 4, back); };
/** Vẽ một hình viết bằng chữ, mỗi chữ là một điểm ảnh. */
const sprite = (R, x, y, rows, colors) => rows.split('/').forEach((row, j) => [...row].forEach((key, i) => key !== '.' && R(x + i, y + j, 1, 1, colors[key])));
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
  'clinic-cabinet'(R, x, y) { R(x + 1, y + 14, 14, 2, SHADE); R(x + 1, y - 13, 14, 28, '#eef3f7'); R(x + 1, y - 13, 14, 1, '#fff'); R(x + 14, y - 12, 1, 27, '#b7c4cf'); R(x + 3, y - 8, 10, 12, '#a9d9ea'); R(x + 3, y - 3, 10, 1, '#eef3f7'); for (const [i, j, c] of [[4, -6, '#d1453b'], [7, -7, '#f2b632'], [10, -6, '#3f9f6b'], [4, 0, '#8f6bd8'], [7, 1, '#fff'], [10, 0, '#d9784f']]) R(x + i, y + j, 2, j % 2 ? 4 : 3, c); R(x + 7, y - 12, 2, 4, '#d1453b'); R(x + 6, y - 11, 4, 2, '#d1453b'); R(x + 3, y + 6, 10, 7, '#dbe4eb'); R(x + 7, y + 8, 2, 1, '#6d7a85'); },
  'tet-kumquat'(R, x, y) { R(x + 2, y + 14, 12, 2, SHADE); R(x + 3, y + 7, 10, 8, '#d1303b'); R(x + 2, y + 6, 12, 2, '#e8545e'); R(x + 6, y + 9, 4, 4, '#ffc93c'); R(x + 7, y + 10, 2, 2, '#d1303b'); R(x + 7, y + 2, 2, 5, '#7a4a2e'); for (const [i, j, r] of [[8, -1, 6], [8, -6, 5], [8, -10, 3]]) disc(R, x + i, y + j, r, '#3f9150'); disc(R, x + 6, y - 6, 2, '#62b560'); for (const [i, j] of [[4, 0], [8, 2], [11, -1], [6, -4], [10, -5], [4, -6], [8, -9], [7, -1], [11, -8]]) { R(x + i, y + j, 2, 2, '#ff9a2e'); R(x + i, y + j, 1, 1, '#ffd98a'); } },
  cooler(R, x, y) { R(x + 2, y + 14, 12, 2, SHADE); R(x + 3, y, 10, 15, '#e8edf2'); R(x + 3, y, 10, 1, '#fff'); R(x + 12, y + 1, 1, 14, '#c3ced8'); R(x + 4, y + 3, 8, 5, '#5d6b7a'); R(x + 5, y + 3, 2, 2, '#3f8fd6'); R(x + 9, y + 3, 2, 2, '#d1453b'); R(x + 4, y - 12, 8, 11, '#7cc4ee'); R(x + 5, y - 13, 6, 1, '#7cc4ee'); R(x + 5, y - 11, 1, 9, '#d5eefb'); R(x + 4, y - 7, 8, 1, '#a8daf6'); R(x + 6, y - 1, 4, 1, '#4a9fd6'); },
  cabinet(R, x, y) { R(x + 1, y + 14, 14, 2, SHADE); R(x + 2, y - 11, 12, 26, '#8794a3'); R(x + 2, y - 11, 12, 1, '#b5c0cc'); for (const j of [-9, -1, 7]) { R(x + 3, y + j, 10, 7, '#a7b5c3'); R(x + 3, y + j + 6, 10, 1, '#73808f'); R(x + 6, y + j + 1, 4, 2, '#fff'); R(x + 6, y + j + 4, 4, 1, '#3f4a59'); } },
  whiteboard(R, x, y) { R(x + 2, y + 14, 28, 2, SHADE); for (const i of [5, 25]) { R(x + i, y - 16, 2, 30, '#8b949e'); R(x + i - 2, y + 13, 6, 2, '#5d636c'); } R(x + 1, y - 17, 30, 21, '#8b949e'); R(x + 2, y - 16, 28, 19, '#fbfcfe'); R(x + 5, y - 13, 9, 2, '#3579bd'); for (const [j, w] of [[-9, 11], [-6, 8], [-3, 10]]) R(x + 5, y + j, w, 1, '#97a5b0'); R(x + 19, y - 5, 2, 5, '#d1453b'); R(x + 22, y - 8, 2, 8, '#f2b632'); R(x + 25, y - 12, 2, 12, '#3f9f6b'); R(x + 18, y, 10, 1, '#3a4157'); R(x + 8, y + 4, 16, 1, '#5d636c'); R(x + 10, y + 3, 3, 1, '#d1453b'); R(x + 15, y + 3, 3, 1, '#3579bd'); },
  easel(R, x, y) { R(x + 2, y + 14, 12, 2, SHADE); R(x + 7, y - 12, 2, 26, '#8a5a2b'); R(x + 3, y + 4, 1, 11, '#8a5a2b'); R(x + 12, y + 4, 1, 11, '#8a5a2b'); R(x + 1, y - 10, 14, 14, '#c08a50'); R(x + 2, y - 9, 12, 12, '#f6b98a'); R(x + 2, y - 9, 12, 4, '#d98fa8'); disc(R, x + 8, y - 3, 2, '#ffe17a'); R(x + 2, y - 1, 12, 4, '#2c6fa6'); R(x + 6, y, 4, 1, '#ffe9a3'); R(x + 1, y + 4, 14, 2, '#8a5a2b'); },
  bench(R, x, y) { R(x + 1, y + 14, 46, 2, SHADE); for (const i of [1, 17, 33]) { R(x + i, y - 5, 14, 10, '#2c5aa0'); R(x + i + 1, y - 4, 12, 7, '#4a86cf'); R(x + i + 1, y - 4, 12, 1, '#8cbcf0'); R(x + i, y + 5, 14, 4, '#22457e'); R(x + i, y + 5, 14, 1, '#4a86cf'); } R(x + 1, y + 9, 46, 2, '#aab4bf'); for (const i of [7, 39]) { R(x + i, y + 11, 2, 4, '#5d636c'); R(x + i - 1, y + 14, 4, 1, '#5d636c'); } },
  treadmill(R, x, y) { R(x + 1, y + 14, 30, 2, SHADE); R(x + 1, y + 8, 28, 6, '#2b2f3a'); R(x + 2, y + 9, 22, 3, '#5d636c'); for (let i = 4; i < 24; i += 4) R(x + i, y + 9, 1, 3, '#787f89'); R(x + 1, y + 12, 28, 1, '#d1453b'); R(x + 25, y - 8, 3, 18, '#aab4bf'); R(x + 16, y - 3, 11, 2, '#aab4bf'); R(x + 15, y - 4, 3, 4, '#2b2f3a'); R(x + 20, y - 11, 10, 6, '#2b2f3a'); R(x + 21, y - 10, 8, 3, '#6be38f'); R(x + 22, y - 9, 3, 1, '#1f5c38'); },
  peach(R, x, y) {
    R(x + 2, y + 14, 12, 2, SHADE); R(x + 4, y + 8, 8, 7, '#3a62b5'); R(x + 3, y + 7, 10, 2, '#5b87d8'); R(x + 5, y + 10, 6, 1, '#fff'); R(x + 7, y - 8, 2, 16, '#6b4028');
    for (const [i, j, w, k] of [[4, -2, 4, 1], [3, -6, 1, 5], [9, -4, 4, 1], [12, -10, 1, 7], [5, -12, 3, 1], [9, -14, 1, 6]]) R(x + i, y + j, w, k, '#6b4028');
    for (const [i, j] of [[1, -9], [4, -15], [8, -19], [11, -14], [12, -7], [6, -10], [1, -3], [10, -2]]) { R(x + i, y + j + 1, 4, 2, '#f4849f'); R(x + i + 1, y + j, 2, 4, '#f4849f'); R(x + i + 1, y + j + 1, 1, 1, '#fff3b0'); R(x + i + 2, y + j, 1, 1, '#ffc4d2'); } R(x + 5, y - 5, 2, 2, '#ffc93c'); R(x + 11, y - 9, 2, 2, '#ffc93c');
  },
  checkin(R, x, y) { R(x + 1, y + 14, 30, 2, SHADE); R(x + 1, y, 30, 15, '#2b6cb0'); R(x + 1, y + 10, 30, 2, '#ffc93c'); R(x, y - 3, 32, 4, '#e8edf2'); R(x, y, 32, 1, '#b7c4cf'); R(x + 3, y - 11, 10, 7, '#22262f'); R(x + 4, y - 10, 8, 5, '#8fd0f0'); R(x + 7, y - 4, 2, 1, '#22262f'); R(x + 20, y - 9, 9, 6, '#d9784f'); R(x + 20, y - 9, 9, 1, '#f0a27e'); R(x + 23, y - 11, 3, 2, '#7a3f22'); R(x + 11, y + 5, 10, 2, '#fff'); R(x + 14, y + 3, 2, 6, '#fff'); R(x + 11, y + 4, 1, 2, '#fff'); },
  vending(R, x, y) { R(x + 1, y + 14, 14, 2, SHADE); R(x + 1, y - 15, 14, 30, '#d1453b'); R(x + 1, y - 15, 14, 2, '#f07a70'); R(x + 14, y - 13, 1, 28, '#9c2d26'); R(x + 2, y - 11, 8, 17, '#26324a'); const c = ['#ffc93c', '#6fd08a', '#6cc7ea', '#ff9a2e', '#fff']; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) R(x + 3 + i * 2 + (i > 1 ? 1 : 0), y - 10 + j * 4, 1, 3, c[(i + j * 2) % 5]); R(x + 11, y - 9, 3, 3, '#8fd0f0'); R(x + 11, y - 4, 3, 1, '#fff'); R(x + 12, y - 2, 1, 2, '#ffc93c'); R(x + 3, y + 9, 9, 3, '#22262f'); },
  telescope(R, x, y) { R(x + 2, y + 14, 12, 2, SHADE); for (const [i, j] of [[7, 4], [6, 7], [5, 10], [4, 13], [9, 7], [10, 10], [11, 13]]) R(x + i, y + j, 2, 3, '#8a5a2b'); for (let i = 0; i < 11; i++) { R(x + 2 + i, y + 3 - i, 3, 5, i > 8 ? '#ffc93c' : '#3a62b5'); R(x + 2 + i, y + 3 - i, 3, 1, i > 8 ? '#ffe9a3' : '#7ea6dd'); } R(x + 1, y + 5, 2, 3, '#ffc93c'); R(x + 7, y + 3, 3, 2, '#ffc93c'); },
  reception(R, x, y) { R(x + 1, y + 14, 46, 2, SHADE); R(x + 1, y, 46, 15, '#8a5a2b'); for (const i of [3, 17, 31]) { R(x + i, y + 3, 14, 10, '#a9713d'); R(x + i, y + 3, 14, 1, '#c89058'); } R(x + 20, y + 5, 8, 6, '#ffc93c'); R(x + 21, y + 6, 1, 4, '#8a5a2b'); R(x + 26, y + 6, 1, 4, '#8a5a2b'); R(x + 22, y + 8, 4, 1, '#8a5a2b'); R(x, y - 2, 48, 3, '#f4ead6'); R(x, y, 48, 1, '#cbbd9f'); R(x + 6, y - 4, 7, 2, '#ffc93c'); R(x + 7, y - 6, 5, 2, '#ffc93c'); R(x + 9, y - 7, 1, 1, '#d9951c'); R(x + 18, y - 4, 10, 2, '#fff'); R(x + 23, y - 4, 1, 2, '#97a5b0'); R(x + 36, y - 9, 8, 4, '#3f9f6b'); R(x + 37, y - 9, 6, 1, '#7ed0a2'); R(x + 39, y - 5, 2, 3, '#d9951c'); },
  fireplace(R, x, y) { R(x + 1, y + 14, 30, 2, SHADE); R(x + 1, y - 14, 30, 29, '#a8553f'); for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) R(x + 2 + i * 8 - (j % 2 ? 3 : 0) * (i > 0 ? 1 : 0), y - 13 + j * 4, i === 3 ? 5 : 7, 3, (i + j) % 3 ? '#c06a51' : '#b35f47'); R(x, y - 17, 32, 4, '#f1e6cf'); R(x, y - 14, 32, 1, '#cbbd9f'); R(x + 7, y - 3, 18, 18, '#6f3426'); R(x + 8, y - 2, 16, 16, '#2b1d1a'); R(x + 11, y + 4, 10, 9, '#ff7a1f'); R(x + 13, y + 1, 2, 3, '#ff7a1f'); R(x + 17, y - 1, 2, 5, '#ff7a1f'); R(x + 13, y + 7, 6, 6, '#ffd23f'); R(x + 15, y + 5, 2, 2, '#ffd23f'); R(x + 10, y + 12, 12, 2, '#8a5a2b'); },
  arcade(R, x, y) { R(x + 1, y + 14, 14, 2, SHADE); R(x + 2, y - 13, 12, 28, '#6b4fc0'); R(x + 2, y - 13, 1, 28, '#8f76dc'); R(x + 13, y - 13, 1, 28, '#4b3599'); R(x + 3, y - 12, 10, 3, '#ffc93c'); R(x + 5, y - 11, 6, 1, '#d1453b'); R(x + 3, y - 8, 10, 8, '#14172b'); for (const [i, j, c] of [[5, -7, '#6be38f'], [9, -7, '#6be38f'], [7, -5, '#6be38f'], [7, -2, '#8fe0f7'], [4, -4, '#ff8db4'], [11, -4, '#ff8db4']]) R(x + i, y + j, i === 7 ? 2 : 1, 1, c); R(x + 1, y + 1, 14, 3, '#2f3452'); R(x + 4, y - 1, 1, 3, '#cfd6e0'); R(x + 3, y - 2, 3, 2, '#d1453b'); R(x + 9, y + 2, 2, 1, '#6be38f'); R(x + 12, y + 2, 2, 1, '#ffc93c'); R(x + 5, y + 8, 6, 4, '#4b3599'); R(x + 7, y + 9, 2, 1, '#ffc93c'); },
  'rug-lawn'(R, x, y) { for (let j = -14; j <= 14; j++) { const half = Math.round(Math.sqrt(196 - j * j) * 1.6) + (j % 2 ? 1 : 0); R(x + 24 - half, y + 16 + j, half * 2, 1, j > 11 ? '#4f9a45' : '#74bd5f'); } for (const [i, j] of [[12, 9], [22, 6], [33, 11], [9, 18], [19, 22], [30, 20], [38, 17], [26, 14]]) { R(x + i, y + j, 1, 3, '#4f9a45'); R(x + i + 2, y + j + 1, 1, 2, '#4f9a45'); } for (const [i, j, c] of [[16, 12, '#fff'], [34, 22, '#ffd23f'], [28, 7, '#ff9fc0'], [12, 23, '#ff9fc0']]) { R(x + i - 1, y + j, 3, 1, c); R(x + i, y + j - 1, 1, 3, c); R(x + i, y + j, 1, 1, '#e08a1e'); } },
  'rug-runway'(R, x, y) { R(x + 1, y + 2, 46, 28, '#4a5060'); R(x + 1, y + 4, 46, 1, '#fff'); R(x + 1, y + 27, 46, 1, '#fff'); for (let i = 12; i < 46; i += 9) R(x + i, y + 15, 5, 2, '#fff'); for (const j of [7, 10, 13, 17, 20, 23]) R(x + 3, y + j, 6, 2, '#fff'); for (let i = 3; i < 47; i += 6) { R(x + i, y + 2, 2, 1, '#ffd23f'); R(x + i, y + 29, 2, 1, '#6be38f'); } R(x + 26, y + 9, 2, 14, '#cfe0f5'); R(x + 21, y + 14, 14, 3, '#fff'); R(x + 34, y + 15, 3, 1, '#fff'); R(x + 20, y + 12, 2, 7, '#cfe0f5'); },
  calendar(R, x, y) { R(x + 3, y + 15, 11, 1, SHADE); R(x + 2, y + 2, 12, 13, '#fff'); R(x + 2, y + 2, 12, 4, '#d1453b'); R(x + 5, y + 1, 1, 3, '#3a4157'); R(x + 10, y + 1, 1, 3, '#3a4157'); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) R(x + 4 + i * 2 + (i > 1 ? 1 : 0), y + 7 + j * 2 + (j > 1 ? 1 : 0), 1, 1, i === 2 && j === 1 ? '#d1453b' : '#8b949e'); R(x + 8, y + 8, 3, 3, 'rgba(209,69,59,.35)'); },
  lantern(R, x, y) { R(x + 7, y, 2, 6, '#8a5a2b'); R(x + 5, y + 5, 6, 2, '#ffc93c'); for (const [j, w] of [[7, 8], [8, 11], [9, 13], [10, 14], [15, 14], [16, 13], [17, 11], [18, 8]]) R(x + 8 - Math.floor(w / 2), y + j, w, 1, '#d1303b'); R(x + 1, y + 10, 14, 6, '#d1303b'); for (const i of [4, 8, 11]) R(x + i, y + 7, 1, 12, '#a81f2b'); R(x + 5, y + 9, 2, 7, '#f0646e'); R(x + 5, y + 19, 6, 2, '#ffc93c'); for (const i of [5, 7, 9]) R(x + i, y + 21, 1, 6, '#ffc93c'); R(x + 8, y + 21, 1, 8, '#d9951c'); },
  skyline(R, x, y) { poster(R, x + 1, y + 2, 30, 27, '#2b3566'); R(x + 3, y + 4, 26, 6, '#4a3f80'); disc(R, x + 24, y + 9, 3, '#ffe9a3'); for (const [i, n, w, c] of [[4, 11, 4, '#5b6aa8'], [8, 16, 5, '#43508a'], [13, 9, 4, '#5b6aa8'], [17, 19, 4, '#6f7fc0'], [21, 12, 4, '#43508a'], [25, 8, 4, '#5b6aa8']]) { R(x + i, y + 27 - n, w, n, c); for (let j = 28 - n; j < 25; j += 3) R(x + i + 1 + (j % 2), y + j + 1, 1, 1, '#ffd98a'); } R(x + 18, y + 5, 1, 3, '#d1453b'); },
  departures(R, x, y) { R(x + 1, y + 15, 46, 1, SHADE); R(x + 1, y + 1, 46, 14, '#22262f'); R(x + 1, y + 1, 46, 3, '#ffc93c'); R(x + 4, y + 2, 7, 1, '#22262f'); R(x + 40, y + 2, 4, 1, '#22262f'); [[6, '#6be38f'], [9, '#6be38f'], [12, '#ff7a6e']].forEach(([j, c], k) => { R(x + 4, y + j, 5, 1, '#ffe08a'); R(x + 12, y + j, 13 - k * 3, 1, '#fff'); R(x + 29, y + j, 4, 1, '#ffe08a'); R(x + 37, y + j, 7, 1, c); }); },
  chandelier(R, x, y) { R(x + 15, y, 2, 8, '#d9a520'); R(x + 13, y, 6, 1, '#d9a520'); R(x + 14, y + 7, 4, 9, '#ffc93c'); for (const [i, j, w] of [[4, 17, 24], [3, 15, 2], [27, 15, 2], [9, 13, 2], [21, 13, 2]]) R(x + i, y + j, w, 2, '#d9a520'); for (const [i, j] of [[3, 9], [27, 9], [9, 7], [21, 7]]) { R(x + i, y + j + 3, 2, 3, '#fff'); R(x + i, y + j, 2, 3, '#ffb23f'); R(x + i, y + j, 1, 2, '#fff3b0'); } for (const [i, n] of [[5, 5], [10, 7], [15, 10], [20, 7], [25, 5]]) { R(x + i, y + 19, 2, n, '#bfe3f5'); R(x + i, y + 19, 1, n - 1, '#fff'); } },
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
  // Năm món huyền thoại nhận thêm giây `t` để cử động.
  'dragon-statue'(R, x, y, t) {
    R(x + 1, y + 15, 14, 1, SHADE); R(x + 1, y + 6, 14, 9, '#5c1420'); R(x + 2, y + 7, 12, 7, '#a82436'); R(x + 1, y + 6, 14, 2, '#ffc93c'); R(x + 2, y + 13, 12, 1, '#d9951c'); R(x + 6, y + 9, 4, 3, '#ffc93c'); R(x + 7, y + 10, 2, 1, '#a82436');
    sprite(R, x + 1, y - 14, '......k..k..../.....kYkkYk.../.....kyyyyk.../....kyyyyyyk../....kykyyyyykk/....kyyyyyyyyk/...kyyyyykllk./..kyyYkyyykk../.kyyYk.kkk..../.kylyk......../.kylyykkkk..../..kylyyyyyk.../...kkylllyyk../.....kkkylyyk./.kkk....kylyk./kyyyk...kylyk./kyYyykkkyllyk./.kykyyyyllyk../..kkylllyyk.../....kkkkkk....', { k: '#6b3d08', y: '#ffc93c', Y: '#d9951c', l: '#fff0a8' });
    R(x + 7, y - 8, 1, 1, '#fff'); const shine = Math.sin((t - STILL) * 3); disc(R, x + 13, y - 3, shine > 0.3 ? 3 : 2, shine > 0.3 ? '#48c7ad' : '#2f9a86'); R(x + 12, y - 4, 1, 1, '#d8fff4');
    motes(R, 'dragon', t, x - 2, y - 17, 20, 26, 5);
  },
  'phoenix-torch'(R, x, y, t) {
    R(x + 3, y + 15, 10, 1, SHADE); R(x + 6, y + 4, 4, 9, '#8a5a2b'); R(x + 7, y + 4, 1, 9, '#c08a50'); R(x + 3, y + 12, 10, 3, '#6b3d1a'); R(x + 3, y + 12, 10, 1, '#d9951c');
    [5, 9, 8, 12, 16, 13, 17, 14, 15, 10, 12, 7, 8, 4].map((n, i) => n + Math.round(Math.sin((t - STILL) * 9 + i * 1.9) * 1.8)).forEach((n, i) => { R(x + 1 + i, y - n + 1, 1, n, '#d63a1f'); if (n > 6) R(x + 1 + i, y - n + 5, 1, n - 4, '#ff8a2e'); if (n > 9) R(x + 1 + i, y - n + 9, 1, n - 8, '#ffd84d'); });
    R(x + 7, y - 8, 2, 7, '#fff6cf'); R(x + 4, y - 6, 3, 2, '#fff6cf'); R(x + 9, y - 6, 3, 2, '#fff6cf'); R(x + 3, y - 8, 2, 2, '#fff6cf'); R(x + 11, y - 8, 2, 2, '#fff6cf'); R(x + 7, y - 10, 2, 2, '#fff6cf'); R(x + 9, y - 9, 1, 1, '#d9771c');
    R(x, y, 16, 4, '#6b3d1a'); R(x, y, 16, 1, '#ffc93c'); R(x + 1, y + 1, 14, 2, '#c98a12'); R(x + 3, y + 4, 10, 1, '#6b3d1a');
    motes(R, 'phoenix', t, x - 1, y - 24, 18, 24, 6);
  },
  'galaxy-orrery'(R, x, y, t) {
    const [cx, cy] = [x + 16, y - 3];
    const planets = (near) => [[15, 7, -0.62, 0.7, 2, '#5fb0ea', '#d8f0ff'], [9, 4, 2.4, 1.5, 2, '#ff8a5c', '#ffd0b5'], [15, 7, 0.98, 0.7, 3, '#6fd08a', '#c9f5d6'], [15, 7, 3.7, 0.7, 2, '#e0b8ff', '#ffffff']].forEach(([wide, high, turn, speed, r, color, light]) => {
      const a = turn + (t - STILL) * speed;
      if (Math.sin(a) > 0 !== near) return;
      const [px, py] = [Math.round(cx + Math.cos(a) * wide), Math.round(cy + Math.sin(a) * high)];
      disc(R, px, py, r, color); R(px - r + 1, py - 1, r, 1, light);
    });
    const ring = (wide, high, side) => { for (let i = -wide; i <= wide; i++) { const near = Math.round(high * Math.sqrt(1 - (i / wide) ** 2)); R(cx + i, cy + side * near, 1, 1, '#c9b8ff'); } };
    R(x + 8, y + 15, 16, 1, SHADE); R(x + 7, y + 12, 18, 3, '#3a2f7a'); R(x + 7, y + 12, 18, 1, '#8f7df0'); R(x + 11, y + 9, 10, 3, '#4b3f9a'); R(x + 15, y, 2, 9, '#d9951c');
    ring(15, 7, -1); ring(9, 4, -1); planets(false);
    disc(R, cx, cy, 5, '#d9771c'); disc(R, cx, cy, 4, '#ffc93c'); R(cx - 2, cy - 3, 3, 2, '#fff0a8');
    ring(15, 7, 1); ring(9, 4, 1); planets(true);
    motes(R, 'galaxy', t, x, y - 16, 32, 24, 5);
    for (const [i, j] of [[2, -11], [28, -13], [21, -10], [7, -12]]) R(x + i, y + j, 1, 1, '#fff6cf');
  },
  'perfect-podium'(R, x, y, t) {
    R(x + 1, y + 15, 30, 1, SHADE);
    const step = (i, top, w, one) => { R(x + i, y + top, w, 15 - top, '#8a5a00'); R(x + i + 1, y + top + 1, w - 2, 13 - top, '#fff6df'); R(x + i + 1, y + top + 1, w - 2, 1, '#ffd84d'); if (one) digits(R, one, x + i + 2, y + top + 4, '#2b3580'); };
    step(0, 5, 10); step(22, 7, 10); step(8, 0, 16, '990');
    const lift = Math.round(Math.sin((t - STILL) * 2.4) * 1); // cúp khẽ bồng lên
    const [cx, cy] = [x + 16, y - 17 + lift];
    R(cx - 4, y - 3, 8, 3, '#6b3d08'); R(cx - 3, y - 3, 6, 2, '#2b3580'); R(cx - 1, cy + 8, 2, 6 - lift, '#d9951c');
    R(cx - 8, cy, 16, 6, '#8a5a00'); R(cx - 7, cy + 1, 14, 4, '#ffd84d'); R(cx - 6, cy + 2, 12, 2, '#8a5a00'); R(cx - 5, cy - 2, 10, 11, '#8a5a00'); R(cx - 4, cy - 1, 8, 8, '#ffd84d'); R(cx - 3, cy + 7, 6, 1, '#d9951c'); R(cx - 3, cy - 1, 1, 7, '#fff3b8'); R(cx - 4, cy - 1, 8, 1, '#fff3b8');
    R(cx, cy + 1, 1, 5, '#fff'); R(cx - 1, cy + 3, 3, 1, '#fff');
    motes(R, 'perfect', t, x - 1, y - 21, 34, 30, 5, { edge: true });
  },
  'ocean-pearl'(R, x, y, t) {
    const shell = (rows, top, fold, color, line) => rows.forEach((half, j) => { R(x + 16 - half - 1, top + j, half * 2 + 2, 1, line); R(x + 16 - half, top + j, half * 2, 1, color); for (let i = -12; i <= 12; i += 6) if (Math.abs(i) < half) R(x + 16 + Math.round(i * (fold ? 1 - j / 14 : 0.6 + j / 26)), top + j, 1, 1, line); });
    R(x + 3, y + 15, 26, 1, SHADE); R(x + 10, y - 9, 12, 1, '#8a3f66'); shell([5, 8, 10, 12, 13, 14, 14, 14, 13, 12, 11], y - 8, false, '#f58fb5', '#c25c88');
    R(x + 4, y + 2, 24, 5, '#8a3f66'); R(x + 5, y + 3, 22, 4, '#ffe3ee'); if (Math.sin((t - STILL) * 2.4) > 0.4) disc(R, x + 16, y + 1, 7, 'rgba(255,255,255,.45)'); disc(R, x + 16, y + 2, 5, '#8fa6c9'); disc(R, x + 16, y + 2, 4, '#f4f9ff'); disc(R, x + 15, y + 1, 1, '#ffffff'); R(x + 17, y + 4, 2, 1, '#c3d6ee');
    shell([14, 14, 13, 12, 11, 9, 6], y + 7, true, '#e8719d', '#a84a75'); R(x + 11, y + 14, 10, 1, '#8a3f66');
    motes(R, 'ocean', t, x, y - 18, 32, 24, 6);
  },
  'fairy-fountain'(R, x, y, t) {
    const bowl = (left, top, wide) => { R(x + left, y + top, wide, 4, '#5f8f80'); R(x + left + 1, y + top + 1, wide - 2, 2, '#dff2e8'); R(x + left + 1, y + top, wide - 2, 1, '#7be0e0'); };
    R(x + 3, y + 15, 26, 1, SHADE); R(x + 14, y - 8, 4, 16, '#5f8f80'); R(x + 15, y - 8, 2, 16, '#dff2e8');
    for (const [i, top, high] of [[9, -7, 7], [22, -7, 7], [4, -1, 9], [27, -1, 9]]) { R(x + i, y + top, 1, high, '#a9ecf0'); R(x + i, y + top + (Math.floor(t * 9 + i) % (high - 1)), 1, 2, '#ffffff'); }
    bowl(10, -8, 12); bowl(5, -2, 22); R(x + 1, y + 6, 30, 9, '#5f8f80'); R(x + 2, y + 7, 28, 7, '#dff2e8'); R(x + 2, y + 6, 28, 3, '#7be0e0'); R(x + 6, y + 7, 6, 1, '#e4ffff'); R(x + 19, y + 7, 7, 1, '#e4ffff'); R(x + 3, y + 12, 26, 1, '#b4d8c9');
    const jet = Math.round(Math.sin((t - STILL) * 5) * 1.4); // tia nước giữa nhô lên hạ xuống
    for (const [i, j, w, h] of [[15, -15 - jet, 2, 7 + jet], [12, -13 - jet, 2, 2], [18, -13 - jet, 2, 2], [11, -11, 1, 3], [20, -11, 1, 3]]) R(x + i, y + j, w, h, '#d8fbff');
    for (const [i, c] of [[1, '#ff9fc0'], [6, '#ffe17a'], [23, '#c7adf5'], [28, '#ff9fc0']]) { R(x + i, y + 11, 3, 3, c); R(x + i + 1, y + 12, 1, 1, '#fff'); R(x + i + 1, y + 14, 1, 2, '#3f9f6b'); }
    motes(R, 'fairy', t, x, y - 18, 32, 26, 5);
  },
};
/** Ảnh một người bạn, chỉ lấy khuôn mặt. */
function paintPhoto(R, x, y, look) {
  R(x + 1, y + 15, 14, 1, SHADE); R(x + 1, y + 1, 14, 14, '#d9a520'); R(x + 2, y + 2, 12, 12, '#a9d3e8');
  R(x + 4, y + 11, 8, 3, look.shirt); R(x + 5, y + 4, 6, 7, look.skin); R(x + 5, y + 3, 6, 2, look.cap ?? look.hair); R(x + 4, y + 4, 1, look.long ? 8 : 3, look.hair); R(x + 11, y + 4, 1, look.long ? 8 : 3, look.hair);
  R(x + 6, y + 7, 1, 1, '#1b1b1b'); R(x + 9, y + 7, 1, 1, '#1b1b1b'); if (look.beard) R(x + 5, y + 9, 6, 2, look.hair);
}
function paintDecor(R, id, x, y, t = STILL) {
  if (PAINT[id]) return PAINT[id](R, x, y, t);
  paintPhoto(R, x, y, PEOPLE.find((person) => `photo-${person.id}` === id).look);
}

const LIVELY = ['dragon-statue', 'phoenix-torch', 'galaxy-orrery', 'ocean-pearl', 'fairy-fountain', 'perfect-podium'];
const LAYERS = ['wall', 'rug', 'floor'];
const GLOW = { lamp: [8, -8], lights: [24, 8], tv: [16, -5], fish: [16, -2], fireplace: [16, 6], arcade: [8, -4], vending: [6, -3], lantern: [8, 13], chandelier: [16, 11], 'dragon-statue': [8, -4], 'phoenix-torch': [8, -6], 'galaxy-orrery': [16, -3], 'ocean-pearl': [16, 2], 'fairy-fountain': [16, -2], 'perfect-podium': [16, -10] };
/**
 * Vẽ cả phòng lên canvas rộng ROOM.w × ROOM.h ô. `room`: xem roomOf trong js/town-room.js. `picked`: món đang chọn, được viền vàng.
 * `t`: giây, cho những món cử động. Trả về chính canvas đó.
 */
export function drawRoom(canvas, room, { picked, dark, look, scale = 4, t = STILL } = {}) {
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
      paintPlayer(ctx, p.x * TILE, p.y * TILE, look, 'down', { pose: t === STILL ? STAND : idlePose(t), time: t, scale });
      if (look.mate) paintMate(ctx, look.mate, p.x * TILE + 17, p.y * TILE + 5, scale, matePose(t, 0, false, look.lively));
    }
    else paintDecor(R, p.id, p.x * TILE, p.y * TILE, canMove() ? t : STILL);
  }
  if (dark) {
    R(0, 0, W, H, 'rgba(14,18,58,.36)');
    for (const { id, x, y } of room.put) if (GLOW[id]) for (const r of [22, 14]) disc(R, x * TILE + GLOW[id][0], y * TILE + GLOW[id][1], r, 'rgba(255,221,130,.14)');
  }
  if (look.wake?.glow) motes(R, look.wake.set, t, 4 * TILE - 5, (ROOM.h - 1) * TILE - 11, 26, 28, 6, { edge: true });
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
  const wash = () => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, el.width, el.height); ctx.restore(); };
  if (on === 'ground') ctx.translate(0, -WALL);
  else if (on !== 'paper') ctx.translate(2, 2 + up);
  const R = brush(ctx);
  if (on === 'paper') PAPERS[id](R);
  else if (on === 'ground') GROUNDS[id](R);
  else animate(el, (t) => { wash(); paintDecor(R, id, 0, 0, t); }, { on: LIVELY.includes(id) });
  return el;
}
