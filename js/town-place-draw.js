// Hình của những nơi vào được ở TOEIC Town: sàn, tường và đồ đạc bên trong, cùng cỡ điểm ảnh với bản đồ. Danh sách nằm trong js/town-places.js.
import { TILE, brush, disc } from './town-draw.js';
import { smooth } from './town-paint.js';
import { ROOM_SIZE } from './town-places.js';

const T = TILE;
const [W, H, WALL] = [ROOM_SIZE.w * T, ROOM_SIZE.h * T, ROOM_SIZE.wall * T];
const [INK, WHITE, GOLD, SHADE] = ['#1f2421', '#ffffff', '#f2b632', 'rgba(0,0,0,.18)'];
/** Khối có viền tối, mặt trên sáng hơn: bàn, quầy, tủ. */
const block = (R, x, y, w, h, top, front, lip = 4) => { R(x, y, w, h, INK); R(x + 1, y + 1, w - 2, lip, top); R(x + 1, y + 1 + lip, w - 2, h - lip - 2, front); };

const FLOORS = {
  carpet: (R, x, y) => { R(x, y, T, T, '#8fa3b0'); R(x, y + 15, T, 1, '#8296a3'); R(x + 15, y, 1, T, '#8296a3'); R(x + 5, y + 6, 1, 1, '#9fb2be'); R(x + 11, y + 11, 1, 1, '#7a8e9b'); },
  check: (R, x, y) => { const on = (x + y) / T % 2; R(x, y, T, T, on ? '#e9cfa3' : '#c98a5a'); R(x, y, T, 1, on ? '#f3dfbb' : '#d79a6a'); },
  tile: (R, x, y) => { R(x, y, T, T, '#dfe6ea'); R(x, y + 15, T, 1, '#c3cfd6'); R(x + 15, y, 1, T, '#c3cfd6'); R(x + 3, y + 3, 5, 1, '#eef3f5'); },
  marble: (R, x, y) => { R(x, y, T, T, (x + y) / T % 2 ? '#efe9da' : '#ddd3bd'); R(x + 3, y + 5, 6, 1, '#cfc4ab'); R(x + 9, y + 6, 3, 1, '#cfc4ab'); },
  clean: (R, x, y) => { R(x, y, T, T, '#e6f2f0'); R(x, y + 15, T, 1, '#c9dfdb'); if ((x + y) / T % 3 === 0) { R(x + 7, y + 5, 2, 6, '#d5e8e5'); R(x + 5, y + 7, 6, 2, '#d5e8e5'); } },
};

const legs = (R, x, y, w, color) => { for (const i of [1, w - 3]) R(x + i, y, 2, 4, color); };
const chair = (R, x, y, c) => { R(x, y, 8, 3, c); R(x, y - 5, 8, 5, c); R(x + 1, y - 4, 6, 3, 'rgba(255,255,255,.22)'); R(x + 1, y + 3, 2, 4, INK); R(x + 5, y + 3, 2, 4, INK); };
const THINGS = {
  /* treo tường */
  window: (R, x, y) => { R(x + 1, y + 5, 30, 19, '#6b7780'); R(x + 3, y + 7, 26, 15, '#a9dcf5'); R(x + 3, y + 16, 26, 6, '#8fcf7a'); R(x + 6, y + 9, 8, 2, WHITE); R(x + 15, y + 7, 2, 15, '#6b7780'); R(x, y + 24, 32, 2, '#f7f8fc'); },
  bigwindow: (R, x, y) => {
    R(x, y + 3, 104, 24, '#6b7780'); R(x + 2, y + 5, 100, 20, '#a9dcf5'); R(x + 2, y + 19, 100, 6, '#9aa6b2'); R(x + 8, y + 8, 14, 2, WHITE); R(x + 76, y + 7, 12, 2, WHITE);
    R(x + 36, y + 12, 40, 7, '#f7f9fb'); R(x + 76, y + 13, 4, 5, '#f7f9fb'); R(x + 34, y + 7, 5, 8, '#2b6cb0'); R(x + 36, y + 15, 40, 1, '#2b6cb0'); for (let i = 0; i < 7; i++) R(x + 43 + i * 5, y + 13, 2, 2, '#5d7f9c'); R(x + 50, y + 18, 12, 3, '#b9c5cf');
    for (let i = 34; i < 100; i += 34) R(x + i, y + 5, 2, 20, '#6b7780');
  },
  board: (R, x, y) => { R(x, y + 4, 48, 21, '#7b8790'); R(x + 2, y + 6, 44, 17, WHITE); for (const [i, h, c] of [[5, 5, '#e8505b'], [10, 8, '#4aa8ea'], [15, 11, '#5cc97a']]) R(x + i, y + 21 - h, 4, h, c); for (const [i, w] of [[8, 18], [11, 14], [14, 17], [17, 9]]) R(x + 25, y + i, w, 1, '#8b949e'); },
  menuboard: (R, x, y) => { R(x, y + 4, 40, 21, '#6b4423'); R(x + 2, y + 6, 36, 17, '#2d3b33'); for (let i = 0; i < 4; i++) { R(x + 5, y + 9 + i * 3, 13 + (i % 2) * 5, 1, i ? WHITE : GOLD); R(x + 30, y + 9 + i * 3, 5, 1, GOLD); } },
  flights: (R, x, y) => { R(x, y + 3, 44, 23, '#333'); R(x + 1, y + 4, 42, 21, '#111'); for (let i = 0; i < 6; i++) { R(x + 4, y + 6 + i * 3, 18, 1, GOLD); R(x + 26, y + 6 + i * 3, 5, 1, WHITE); R(x + 35, y + 6 + i * 3, 5, 1, i === 1 ? '#ff5a4e' : '#4fd08a'); } },
  clock: (R, x, y) => { disc(R, x + 8, y + 14, 9, INK); disc(R, x + 8, y + 14, 7, WHITE); R(x + 7, y + 9, 2, 6, INK); R(x + 8, y + 13, 5, 2, INK); },
  cross: (R, x, y) => { disc(R, x + 8, y + 15, 10, '#2f9d8f'); R(x + 6, y + 9, 4, 12, WHITE); R(x + 2, y + 13, 12, 4, WHITE); },
  /* đứng trên sàn */
  shelf: (R, x, y) => { R(x, y - 14, 32, 29, INK); R(x + 1, y - 13, 30, 27, '#9b6a3a'); for (const j of [-11, -2, 7]) { R(x + 3, y + j, 26, 7, '#6d4522'); for (let i = 0; i < 8; i++) R(x + 4 + i * 3, y + j + (i * 5 % 3), 2, 7 - (i * 5 % 3), ['#d1453b', '#4aa8ea', GOLD, '#5cc97a', '#c7adf5'][(i + j + 11) % 5]); } },
  cooler: (R, x, y) => { R(x + 3, y + 1, 10, 14, INK); R(x + 4, y + 2, 8, 12, '#eef3f5'); R(x + 4, y - 9, 8, 11, '#8fd3f5'); R(x + 5, y - 8, 2, 8, '#d8f3ff'); R(x + 6, y + 5, 2, 2, '#4aa8ea'); R(x + 9, y + 5, 2, 2, '#e8505b'); },
  desk: (R, x, y) => { block(R, x, y + 1, 32, 11, '#c99a62', '#a87443'); legs(R, x, y + 11, 32, '#6d4522'); R(x + 9, y - 9, 14, 10, INK); R(x + 10, y - 8, 12, 8, '#7fc4ec'); R(x + 12, y - 6, 6, 1, WHITE); R(x + 12, y - 4, 8, 1, WHITE); R(x + 14, y + 1, 4, 2, INK); R(x + 3, y + 1, 5, 3, WHITE); R(x + 26, y, 3, 4, '#e8505b'); },
  copier: (R, x, y) => { block(R, x, y - 5, 16, 20, '#eef3f5', '#aeb9cc', 5); R(x + 3, y + 3, 10, 2, INK); R(x + 4, y + 4, 8, 3, WHITE); R(x + 11, y - 3, 3, 2, '#5cc97a'); },
  plant: (R, x, y) => { R(x + 2, y + 14, 12, 2, SHADE); R(x + 4, y + 7, 8, 8, '#b5643c'); R(x + 3, y + 6, 10, 3, '#cf7c50'); disc(R, x + 8, y, 6, '#2e7a33'); disc(R, x + 6, y - 2, 3, '#4fa84c'); disc(R, x + 11, y - 1, 2, '#5bb04f'); },
  counter: (R, x, y) => { block(R, x, y, 32, 15, '#f0dcb8', '#8f4a34', 5); for (let i = 5; i < 30; i += 8) R(x + i, y + 8, 1, 5, '#6d3425'); R(x + 5, y - 3, 6, 5, WHITE); R(x + 6, y - 5, 4, 2, '#e8853a'); R(x + 20, y - 4, 4, 6, '#4aa8ea'); R(x + 25, y - 2, 4, 4, '#5cc97a'); },
  stove: (R, x, y) => { block(R, x, y - 4, 32, 19, '#dfe5ef', '#8c97a8', 6); for (const i of [4, 18]) { R(x + i, y - 3, 10, 3, INK); R(x + i + 1, y + 6, 8, 5, '#3b4046'); R(x + i + 2, y + 7, 6, 2, '#ff9a3c'); } R(x + 5, y - 9, 8, 6, '#aeb9cc'); R(x + 3, y - 8, 12, 1, INK); R(x + 7, y - 13, 1, 3, WHITE); R(x + 10, y - 15, 1, 4, WHITE); },
  dining: (R, x, y) => { chair(R, x - 1, y + 4, '#b5432f'); chair(R, x + 25, y + 4, '#b5432f'); R(x + 14, y + 8, 4, 7, '#6d4522'); disc(R, x + 16, y + 4, 9, INK); disc(R, x + 16, y + 3, 9, '#fff6e8'); disc(R, x + 13, y + 3, 2, '#dfe5ef'); disc(R, x + 19, y + 3, 2, '#dfe5ef'); R(x + 15, y - 3, 2, 4, '#e8505b'); R(x + 15, y + 1, 2, 2, '#5cc97a'); },
  checkin: (R, x, y) => { block(R, x, y, 32, 15, '#eef3f5', '#2b6cb0', 5); R(x + 12, y + 7, 9, 2, WHITE); R(x + 15, y + 5, 2, 6, WHITE); R(x + 3, y - 7, 11, 8, INK); R(x + 4, y - 6, 9, 6, '#7fc4ec'); R(x + 22, y - 1, 7, 3, '#5b7d99'); },
  scanner: (R, x, y) => { R(x, y + 5, 32, 10, INK); R(x + 1, y + 6, 30, 3, '#5a636c'); R(x + 1, y + 10, 30, 4, '#8c97a8'); R(x + 8, y - 8, 16, 18, INK); R(x + 9, y - 7, 14, 11, '#aeb9cc'); R(x + 11, y + 1, 10, 6, '#22262b'); R(x + 12, y - 5, 3, 2, '#5cc97a'); R(x + 1, y + 1, 6, 5, '#b5643c'); R(x + 3, y, 2, 1, INK); },
  belt: (R, x, y) => { R(x, y + 2, 48, 28, INK); R(x + 1, y + 3, 46, 26, '#8c97a8'); R(x + 5, y + 6, 38, 19, '#2f353b'); R(x + 13, y + 11, 22, 9, '#aeb9cc'); for (let i = 7; i < 42; i += 6) { R(x + i, y + 6, 1, 5, '#49525b'); R(x + i, y + 20, 1, 5, '#49525b'); } for (const [i, j, c] of [[8, 4, '#d1453b'], [27, 3, '#2b6cb0'], [18, 18, '#e0a94a']]) { R(x + i, y + j, 10, 7, INK); R(x + i + 1, y + j + 1, 8, 5, c); R(x + i + 3, y + j - 1, 4, 1, INK); } },
  seats: (R, x, y) => { for (const i of [2, 18, 34]) { R(x + i, y - 3, 12, 8, INK); R(x + i + 1, y - 2, 10, 6, '#3f8f86'); R(x + i, y + 5, 12, 4, INK); R(x + i + 1, y + 5, 10, 3, '#59b0a5'); } R(x + 2, y + 9, 44, 2, '#5a636c'); for (const i of [5, 39]) R(x + i, y + 11, 2, 4, '#5a636c'); },
  teller: (R, x, y) => { block(R, x, y, 32, 15, '#f3e3b8', '#7a5a34', 5); R(x + 2, y + 8, 28, 5, '#8f6b40'); R(x + 2, y - 12, 28, 13, 'rgba(190,228,245,.75)'); for (const i of [0, 30]) R(x + i, y - 13, 2, 14, '#b98018'); R(x, y - 13, 32, 2, GOLD); R(x + 11, y - 2, 10, 3, INK); },
  vault: (R, x, y) => { R(x, y - 8, 32, 39, INK); R(x + 1, y - 7, 30, 37, '#7f8b99'); R(x + 1, y - 7, 30, 3, '#a4b0be'); disc(R, x + 16, y + 11, 13, INK); disc(R, x + 16, y + 11, 11, '#b9c5cf'); disc(R, x + 16, y + 11, 5, '#7f8b99'); R(x + 15, y + 2, 2, 18, INK); R(x + 7, y + 10, 18, 2, INK); disc(R, x + 16, y + 11, 2, GOLD); },
  rope: (R, x, y) => { for (const i of [1, 22, 43]) { R(x + i, y + 1, 3, 13, '#b98018'); R(x + i, y, 3, 3, GOLD); R(x + i - 2, y + 13, 7, 2, '#8a5a00'); } for (const i of [4, 25]) { R(x + i, y + 4, 18, 2, '#c2353f'); R(x + i + 3, y + 6, 12, 2, '#c2353f'); } },
  atm: (R, x, y) => { R(x, y - 12, 16, 27, INK); R(x + 1, y - 11, 14, 25, '#33506a'); R(x + 1, y - 11, 14, 4, GOLD); R(x + 3, y - 5, 10, 6, '#8fe0f7'); R(x + 4, y + 3, 8, 4, '#aeb9cc'); R(x + 4, y + 9, 8, 1, INK); R(x + 5, y + 10, 6, 2, '#7ccb6b'); },
  bed: (R, x, y) => { R(x, y + 1, 32, 12, INK); R(x + 1, y + 2, 30, 7, WHITE); R(x + 2, y, 8, 7, INK); R(x + 3, y + 1, 6, 5, '#dff2ff'); R(x + 13, y + 2, 18, 7, '#6fc3df'); R(x + 13, y + 2, 2, 7, '#a9dcf5'); R(x + 1, y + 9, 30, 3, '#aeb9cc'); for (const i of [2, 28]) R(x + i, y + 12, 2, 3, '#5a636c'); R(x, y - 5, 2, 9, '#8c97a8'); },
  cabinet: (R, x, y) => { R(x, y - 14, 32, 29, INK); R(x + 1, y - 13, 30, 27, '#f4f8f8'); R(x + 3, y - 11, 26, 12, '#a9dcf5'); for (let i = 0; i < 5; i++) R(x + 5 + i * 5, y - 7 + (i % 2) * 2, 3, 7 - (i % 2) * 2, ['#e8505b', GOLD, '#5cc97a', '#8f6be0', '#4aa8ea'][i]); R(x + 15, y + 2, 2, 12, '#c3cfd6'); R(x + 7, y + 5, 4, 1, '#d1453b'); R(x + 8, y + 4, 2, 3, '#d1453b'); },
  reception: (R, x, y) => { block(R, x, y, 48, 15, WHITE, '#2f9d8f', 5); R(x + 22, y + 7, 2, 6, WHITE); R(x + 20, y + 9, 6, 2, WHITE); R(x + 32, y - 7, 11, 8, INK); R(x + 33, y - 6, 9, 6, '#7fc4ec'); R(x + 5, y - 1, 8, 3, '#fffbe6'); R(x + 16, y - 4, 2, 4, '#e8505b'); },
  scale: (R, x, y) => { R(x + 3, y + 11, 10, 4, INK); R(x + 4, y + 12, 8, 1, '#aeb9cc'); R(x + 7, y - 9, 2, 20, '#8c97a8'); R(x + 3, y - 11, 10, 6, INK); R(x + 4, y - 10, 8, 4, WHITE); R(x + 8, y - 9, 1, 3, '#d1453b'); },
};

const kept = new Map();
/** Cả căn phòng, vẽ một lần rồi giữ. Trả về như paintTown: { town, fine }. */
export function paintPlace(place) {
  if (kept.has(place.id)) return kept.get(place.id);
  const el = Object.assign(document.createElement('canvas'), { width: W, height: H + 6 });
  const R = brush(el.getContext('2d'));
  for (let y = WALL; y < H; y += T) for (let x = 0; x < W; x += T) FLOORS[place.floor](R, x, y);
  R(0, 0, W, WALL, place.wall); R(0, 0, W, 3, 'rgba(0,0,0,.25)'); R(0, WALL - 4, W, 4, '#6d5a48'); R(0, WALL, W, 3, 'rgba(0,0,0,.14)');
  // Tấm thảm trước cửa ra.
  const door = Math.floor(ROOM_SIZE.w / 2) * T;
  R(door - 3, H - T + 2, T + 6, T - 2, '#7a2f2a'); R(door - 1, H - T + 4, T + 2, T - 6, '#b5432f'); R(door - 3, H, T + 6, 6, '#3a2a24'); for (let i = 0; i < 4; i++) R(door + 8 - 4 + i, H - 8 + i, 8 - i * 2, 1, '#ffe9c9');
  for (const [kind, x, y] of [...place.things].sort((a, b) => a[2] - b[2])) THINGS[kind](R, x * T, y * T);
  kept.set(place.id, { town: smooth(el), fine: 2 });
  return kept.get(place.id);
}
export const hasThing = (kind) => Boolean(THINGS[kind]);
export const hasFloor = (id) => Boolean(FLOORS[id]);
