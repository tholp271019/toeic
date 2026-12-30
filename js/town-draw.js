// Vẽ TOEIC Town trên canvas bằng các hình chữ nhật, một đơn vị là một điểm ảnh của tranh. Không có file hình, nên chạy được khi mất mạng.
import { BUILDINGS, GATES, PROPS, SIZE, ground, placeOf, trees } from './town-map.js';
import { BOARDS, SPOTS } from './town-cast.js';
import { drawAir } from './effects.js';
import { STAND } from './poses.js';
import { HATS, dressGround, dressTown, drawBright, drawBulbs, drawFest } from './town-fest-draw.js';

export const TILE = 16;
const [W, H] = [SIZE.w * TILE, SIZE.h * TILE];
const WATERS = ground.flatMap((row, y) => row.flatMap((kind, x) => (kind === 'water' ? [{ x, y }] : [])));
const PLAIN = 'ui-monospace, Menlo, Consolas, monospace';
const PIXEL = '"Toeic Pixel"'; // không có dấu tiếng Việt, xem fonts/make-pixel.mjs
const [INK, GOLD_FLAG] = ['#1f2421', '#f2b632'];
const BASE = { grass: '#74b94f', garden: '#84c65b', road: '#7c828b', plaza: '#e3d6b8', tarmac: '#9aa6b2', water: '#3b8fd1' };

const themeIsDark = () => getComputedStyle(document.documentElement).colorScheme === 'dark' || matchMedia('(prefers-color-scheme: dark)').matches;
const KEY_CLOCK = 'toeic.town.clock';
/** Ngày đêm theo giờ thật (mặc định), hoặc theo giao diện sáng tối của app. */
export const clockOn = () => { try { return localStorage.getItem(KEY_CLOCK) !== 'off'; } catch { return true; } };
export const setClockOn = (on) => { try { localStorage.setItem(KEY_CLOCK, on ? 'on' : 'off'); } catch { /* bộ nhớ đầy thì giữ như cũ */ } };
export const hourNow = () => { const now = new Date(); return now.getHours() + now.getMinutes() / 60; };
/** Trời đang tối: từ 18 giờ 30 tới 5 giờ 30. */
export const isDark = (hour = hourNow()) => (clockOn() ? hour >= 18.5 || hour < 5.5 : themeIsDark());
/** Rạng đông hoặc hoàng hôn, trời ánh cam. */
export const isDusk = (hour = hourNow()) => clockOn() && ((hour >= 17.25 && hour < 18.5) || (hour >= 5.5 && hour < 6.5));
/** Trả về hàm tô một hình chữ nhật: (x, y, rộng, cao, màu). */
export const brush = (ctx) => (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
// Số cố định cho mỗi ô, để cỏ và hoa rải đều mà lần nào vẽ cũng như nhau.
const noise = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
export function disc(R, cx, cy, r, color) {
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    R(cx - half, cy + dy, half * 2, 1, color);
  }
}

/* ---------- Phần đứng yên: vẽ một lần vào canvas nhỏ, rồi phóng to ---------- */

const kindAt = (x, y) => ground[y]?.[x];
function under(x, y) {
  const kind = kindAt(x, y);
  if (kind === 'gate') return 'road';
  if (kind !== 'fence') return kind;
  return y > 12 && x === 12 ? 'tarmac' : 'grass';
}

function paintTile(R, x, y) {
  const kind = under(x, y);
  const [px, py, n] = [x * TILE, y * TILE, noise(x, y)];
  R(px, py, TILE, TILE, BASE[kind]);
  if (kind === 'grass') {
    if ((x + y) % 2) R(px, py, TILE, TILE, '#70b44c');
    if (n % 4 === 0) for (const [i, j] of [[n % 11, n % 13], [(n % 7) + 5, (n % 9) + 4]]) { R(px + i, py + j, 1, 2, '#5f9f3d'); R(px + i + 1, py + j + 1, 1, 1, '#5f9f3d'); }
  }
  if (kind === 'garden' && n % 5 === 0) {
    const [i, j, petal] = [(n % 9) + 3, (n % 8) + 4, ['#f19ac0', '#fff3b0', '#ffffff'][n % 3]];
    R(px + i - 1, py + j, 3, 1, petal); R(px + i, py + j - 1, 1, 3, petal); R(px + i, py + j, 1, 1, '#e2902c');
  }
  if (kind === 'plaza') { R(px, py + 15, TILE, 1, '#d1c29f'); R(px + (y % 2 ? 7 : 15), py, 1, TILE, '#d1c29f'); }
  if ((kind === 'road' || kind === 'tarmac') && n % 5 === 0) R(px + (n % 12), py + (n % 13), 2, 1, kind === 'road' ? '#70767e' : '#8e99a5');
  if (kind === 'water' && kindAt(x, y - 1) !== 'water') R(px, py, TILE, 3, '#2c6fa6');
}

function paintRoads(R) {
  for (let y = 1; y < 21; y++) if (y % 2 && (y < 9 || y > 12)) R(14 * TILE - 1, y * TILE + 4, 2, 8, '#e9e3c9');
  for (let x = 1; x < 41; x++) if (x % 2 && (x < 12 || x > 15)) R(x * TILE + 4, 11 * TILE - 1, 8, 2, '#e9e3c9');
  // Vạch qua đường ở bốn phía ngã tư.
  for (let i = 0; i < 5; i++) {
    R(13 * TILE + 2 + i * 6, 9 * TILE + 4, 3, 9, '#eef0f2'); R(13 * TILE + 2 + i * 6, 12 * TILE + 3, 3, 9, '#eef0f2');
    R(12 * TILE + 3, 10 * TILE + 2 + i * 6, 9, 3, '#eef0f2'); R(15 * TILE + 4, 10 * TILE + 2 + i * 6, 9, 3, '#eef0f2');
  }
}

function paintFence(R, x, y) {
  const [px, py] = [x * TILE, y * TILE];
  const joins = (i, j) => ['fence', 'gate'].includes(kindAt(i, j));
  if (joins(x - 1, y) || joins(x + 1, y)) { R(px, py + 6, TILE, 2, '#9b6a3a'); R(px, py + 11, TILE, 2, '#9b6a3a'); for (const i of [2, 11]) R(px + i, py + 4, 2, 11, '#7a4f26'); }
  if (joins(x, y - 1) || joins(x, y + 1)) { R(px + 7, py, 2, TILE, '#9b6a3a'); R(px + 9, py, 1, TILE, '#6d4522'); for (const j of [1, 9]) { R(px + 6, py + j, 4, 5, '#7a4f26'); R(px + 6, py + j, 4, 1, '#b07d48'); } }
}

function paintTree(R, x, y) {
  const [px, py] = [x * TILE, y * TILE];
  R(px + 3, py + 14, 10, 2, 'rgba(0,0,0,.16)');
  R(px + 6, py + 10, 4, 6, '#6b4423'); R(px + 6, py + 10, 1, 6, '#83562f');
  disc(R, px + 8, py + 6, 7, '#2e7a33'); disc(R, px + 7, py + 5, 5, '#3a8f3c'); disc(R, px + 6, py + 3, 2, '#5bb04f');
}

const windowsOf = ({ x, y, w, h }) => {
  const top = y * TILE + Math.round(h * TILE * 0.42) + 5;
  return Array.from({ length: w }, (_, i) => i).filter((i) => Math.abs(i - (w - 1) / 2) >= 1).map((i) => [x * TILE + i * TILE + 4, top]);
};
/** Tháp ngữ pháp: thân hẹp mà cao, mái có răng cưa, cửa sổ xếp dọc. */
function paintTower(R, b) {
  const [px, py, w, h] = [b.x * TILE, b.y * TILE, b.w * TILE, b.h * TILE];
  R(px - 1, py + h, w + 2, 3, 'rgba(0,0,0,.2)');
  R(px + 2, py, w - 4, h, b.wall); R(px + w - 7, py, 5, h, 'rgba(0,0,0,.1)');
  for (let j = 22; j < h - 4; j += 7) for (let i = j % 2 ? 4 : 9; i < w - 8; i += 11) R(px + i, py + j, 5, 1, 'rgba(0,0,0,.1)');
  R(px - 1, py + 2, w + 2, 16, b.roof); R(px - 1, py + 2, w + 2, 2, 'rgba(255,255,255,.25)'); R(px - 1, py + 16, w + 2, 3, 'rgba(0,0,0,.25)');
  for (let i = -1; i < w; i += 7) R(px + i, py - 3, 5, 6, b.roof);
  R(px + w / 2 - 1, py - 15, 2, 13, '#3d434b'); R(px + w / 2 + 1, py - 15, 9, 6, '#ffc93c');
  R(px + w / 2 - 5, py + 21, 10, 11, '#4a4a4a'); R(px + w / 2 - 4, py + 22, 8, 9, '#ffe9a3'); R(px + w / 2 - 1, py + 22, 2, 9, '#4a4a4a');
  const [dx, dy] = [px + w / 2 - 6, py + h - 16];
  R(dx - 1, dy - 1, 14, 17, '#3a3a3a'); R(dx, dy, 12, 16, b.door); R(dx + 9, dy + 8, 1, 2, '#f2d675');
}
function paintBuilding(R, b) {
  if (b.id === 'tower') return paintTower(R, b);
  const [px, py, w, h] = [b.x * TILE, b.y * TILE, b.w * TILE, b.h * TILE];
  const roof = Math.round(h * 0.42);
  R(px - 1, py + h, w + 2, 3, 'rgba(0,0,0,.18)');
  R(px, py, w, h, b.wall); R(px, py + h - 3, w, 3, 'rgba(0,0,0,.14)');
  R(px - 2, py - 2, w + 4, roof + 2, b.roof);
  for (let j = 3; j < roof - 2; j += 5) R(px - 2, py + j, w + 4, 1, 'rgba(255,255,255,.13)');
  R(px - 2, py - 2, w + 4, 2, 'rgba(255,255,255,.25)'); R(px - 2, py + roof - 2, w + 4, 3, 'rgba(0,0,0,.25)');
  for (const [i, j] of windowsOf(b)) { R(i - 1, j - 1, 10, 9, '#4a4a4a'); R(i, j, 8, 7, '#bfe3f5'); R(i, j, 3, 3, '#e8f6fd'); R(i - 1, j + 8, 10, 1, '#ffffff'); }
  const [dx, dy] = [px + w / 2 - 7, py + h - 13];
  R(dx - 1, dy - 1, 16, 14, '#3a3a3a'); R(dx, dy, 14, 13, b.door); R(dx + 6, dy, 2, 13, '#3a3a3a');
  R(dx + 4, dy + 6, 1, 2, '#f2d675'); R(dx + 9, dy + 6, 1, 2, '#f2d675');
}

const PAINT_PROP = {
  plane(R, x, y) {
    R(x + 8, y + 24, 66, 3, 'rgba(0,0,0,.16)');
    R(x + 10, y + 9, 60, 12, '#f7f9fb'); R(x + 70, y + 11, 5, 9, '#f7f9fb'); R(x + 75, y + 13, 2, 5, '#dbe2e8'); R(x + 10, y + 18, 62, 3, '#cfd8e0');
    R(x + 4, y + 1, 8, 13, '#2b6cb0'); R(x + 2, y + 9, 10, 4, '#2b6cb0'); R(x + 10, y + 15, 60, 2, '#2b6cb0');
    for (let i = 0; i < 9; i++) R(x + 18 + i * 5, y + 11, 3, 3, '#5d7f9c');
    R(x + 69, y + 11, 4, 3, '#35506a'); R(x + 34, y + 18, 18, 8, '#b9c5cf'); R(x + 30, y + 24, 14, 3, '#a4b2bd');
  },
  table(R, x, y) {
    R(x + 2, y + 13, 12, 2, 'rgba(0,0,0,.18)'); R(x + 7, y + 3, 2, 11, '#8a8f96');
    disc(R, x + 8, y + 4, 7, '#d8443a'); for (const i of [3, 7, 11]) R(x + i, y - 1, 2, 10, '#fbf3e4'); R(x + 7, y - 3, 2, 2, '#8a8f96');
  },
  bench(R, x, y) {
    R(x + 2, y + 13, 28, 2, 'rgba(0,0,0,.18)'); for (const j of [3, 6]) R(x + 2, y + j, 28, 2, '#a9713d');
    R(x + 1, y + 9, 30, 3, '#8a5a2b'); for (const i of [3, 27]) R(x + i, y + 4, 2, 10, '#4a4f57');
  },
  lamp(R, x, y) {
    R(x + 4, y + 14, 8, 2, 'rgba(0,0,0,.2)'); R(x + 7, y - 6, 2, 20, '#3d434b'); R(x + 5, y + 12, 6, 2, '#3d434b');
    R(x + 4, y - 11, 8, 6, '#3d434b'); R(x + 5, y - 10, 6, 4, '#ffe9a3');
  },
};

// Đài phun nước: phần đá. Nước vẽ lại từng khung, xem paintWater.
PAINT_PROP.fountain = (R, x, y) => {
  R(x + 2, y + 30, 28, 2, 'rgba(0,0,0,.2)'); R(x, y + 12, 32, 17, '#7f8b99'); R(x + 1, y + 11, 30, 16, '#c9d2da'); R(x + 3, y + 13, 26, 11, '#3b8fd1'); R(x + 1, y + 25, 30, 3, '#a4b0be');
  R(x + 13, y + 2, 6, 15, '#a4b0be'); R(x + 14, y + 2, 2, 15, '#dfe5ef'); R(x + 9, y, 14, 4, '#c9d2da'); R(x + 9, y + 3, 14, 1, '#7f8b99'); R(x + 14, y - 5, 4, 5, '#c9d2da');
};
function paintWater(R, x, y, t) {
  R(x + 15, y - 9 - (Math.floor(t * 6) % 2), 2, 5, '#d8f3ff');
  for (let i = 0; i < 5; i++) { const k = (t * 1.1 + i / 5) % 1; for (const side of [-1, 1]) R(Math.round(x + 15 + side * (2 + k * 11)), Math.round(y - 6 + k * k * 24), 2, 2, i % 2 ? '#8fcaf2' : '#e6f7ff'); }
  const shift = Math.floor(t * 3) % 5;
  for (const [i, j] of [[4, 16], [20, 17], [9, 21], [21, 22]]) R(x + i + shift, y + j, 4, 1, '#8fcaf2');
  for (const [i, j] of [[8, 19], [22, 20], [12, 22]]) R(x + i, y + j, 2, 1, '#ffd23f'); // những đồng xu người ta đã ném
}

const PAINT_BOARD = {
  daily(R, x, y) {
    R(x, y - 5, 16, 14, '#5a3fb0'); R(x + 1, y - 4, 14, 12, '#fff6dc'); R(x + 1, y - 4, 14, 3, '#d1453b'); for (const i of [4, 10]) R(x + i, y - 6, 2, 3, INK);
    R(x + 6, y, 4, 1, INK); R(x + 9, y + 1, 1, 2, INK); R(x + 7, y + 3, 2, 1, INK); R(x + 7, y + 4, 1, 1, INK); R(x + 7, y + 6, 1, 1, INK);
  },
  mail(R, x, y) { R(x + 1, y - 7, 14, 17, INK); R(x + 2, y - 6, 12, 15, '#d1453b'); R(x + 2, y - 6, 12, 3, '#ee6a5e'); R(x + 4, y - 1, 8, 2, INK); R(x + 4, y + 3, 8, 5, '#fff6dc'); R(x + 5, y + 4, 2, 1, '#d1453b'); R(x + 9, y + 4, 2, 1, '#d1453b'); R(x + 7, y + 5, 2, 1, '#d1453b'); R(x + 15, y - 4, 2, 5, GOLD_FLAG); },
  bulletin(R, x, y) {
    R(x, y - 3, 16, 12, '#7a4f26'); R(x + 1, y - 2, 14, 10, '#d9b67c');
    for (const [i, j, w, h, c] of [[2, -1, 5, 5, '#fff'], [9, -1, 5, 4, '#ffe58a'], [3, 5, 4, 2, '#bfe3f5'], [9, 4, 5, 3, '#fff']]) R(x + i, y + j, w, h, c);
  },
  menu(R, x, y) {
    R(x + 1, y - 3, 14, 13, '#6b4423'); R(x + 2, y - 2, 12, 11, '#2d3b33');
    for (const [j, w, c] of [[0, 7, '#fff'], [2, 5, '#f2b632'], [4, 8, '#fff'], [6, 6, '#f2b632']]) R(x + 4, y + j, w, 1, c);
  },
  flights(R, x, y) {
    R(x, y - 5, 16, 14, '#333'); R(x + 1, y - 4, 14, 12, '#111');
    for (let i = 0; i < 4; i++) { R(x + 2, y - 3 + i * 3, 7, 1, '#f2b632'); R(x + 11, y - 3 + i * 3, 3, 1, i ? '#4fd08a' : '#ff5a4e'); }
  },
  notice(R, x, y) {
    R(x + 1, y - 3, 14, 13, '#8a5a2b'); R(x + 2, y - 2, 12, 11, '#c9a46a');
    R(x + 3, y - 1, 5, 8, '#fff'); R(x + 9, y, 4, 6, '#fffbe6'); R(x + 4, y + 1, 3, 1, '#8b949e'); R(x + 4, y + 3, 3, 1, '#8b949e'); R(x + 5, y - 1, 1, 1, '#d23b2f');
  },
};
function paintBoard(R, id, x, y) {
  R(x + 2, y + 14, 12, 2, 'rgba(0,0,0,.2)');
  for (const i of [4, 10]) R(x + i, y + 8, 2, 8, '#6b4423');
  PAINT_BOARD[id](R, x, y);
}

/** Món đồ ai đó đánh rơi, vẽ trong một ô. */
const PAINT_THING = {
  keys(R, x, y) {
    disc(R, x + 6, y + 6, 3, '#d9a520'); disc(R, x + 6, y + 6, 1, '#7c5a10'); R(x + 8, y + 7, 6, 2, '#d9a520'); R(x + 11, y + 9, 1, 2, '#d9a520'); R(x + 13, y + 9, 1, 2, '#d9a520');
    R(x + 5, y + 9, 2, 5, '#b9c1c9'); R(x + 7, y + 11, 1, 1, '#b9c1c9'); R(x + 7, y + 13, 1, 1, '#b9c1c9');
  },
  notebook(R, x, y) { R(x + 3, y + 3, 10, 12, '#1f4e79'); R(x + 5, y + 3, 8, 11, '#2f6fa8'); R(x + 6, y + 5, 6, 3, '#f4f1ea'); for (let j = 4; j < 14; j += 3) R(x + 2, y + j, 3, 1, '#d5dbe0'); },
  glasses(R, x, y) {
    R(x + 1, y + 5, 14, 8, '#7a3b52'); R(x + 1, y + 5, 14, 2, '#96506a'); disc(R, x + 5, y + 9, 2, '#dff2ff'); disc(R, x + 11, y + 9, 2, '#dff2ff'); R(x + 7, y + 8, 2, 1, '#20242b');
  },
  folder(R, x, y) { R(x + 2, y + 3, 6, 3, '#d99a2b'); R(x + 2, y + 5, 12, 9, '#f0b544'); R(x + 4, y + 2, 9, 5, '#fff'); R(x + 5, y + 3, 6, 1, '#9aa5b0'); R(x + 2, y + 7, 12, 7, '#f7c767'); R(x + 5, y + 9, 6, 2, '#fff'); },
  recipe(R, x, y) { R(x + 3, y + 2, 10, 13, '#fff6dc'); R(x + 3, y + 2, 10, 1, '#e4d5a5'); R(x + 5, y + 4, 6, 1, '#c0452f'); for (const j of [7, 9, 11]) R(x + 5, y + j, j === 11 ? 4 : 6, 1, '#8b8468'); disc(R, x + 11, y + 12, 1, '#d8443a'); },
};
function paintThing(R, id, x, y) {
  R(x + 2, y + 14, 12, 2, 'rgba(0,0,0,.2)');
  PAINT_THING[id](R, x, y);
}

function canvas(w, h) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el;
}
let painted;
/**
 * Cả thị trấn, trừ người, cổng và chữ. `woods`: một ô rừng, lặp lại ở ngoài rìa bản đồ.
 * `fest`: { id, main } ngày lễ đang trang trí, khi đó có thêm `fest` và `bulbs`, xem js/town-fest-draw.js. Chỉ giữ bản vẽ gần nhất.
 */
export function paintTown(fest) {
  const key = fest?.key ?? '';
  if (painted?.key === key) return painted;
  const woods = canvas(TILE, TILE);
  const leaf = brush(woods.getContext('2d'));
  leaf(0, 0, TILE, TILE, '#5b9f43');
  paintTree(leaf, 0, 0);
  const el = canvas(W, H);
  const R = brush(el.getContext('2d'));
  for (let y = 0; y < SIZE.h; y++) for (let x = 0; x < SIZE.w; x++) paintTile(R, x, y);
  if (fest) dressGround(R, fest.id);
  paintRoads(R);
  for (let y = 0; y < SIZE.h; y++) for (let x = 0; x < SIZE.w; x++) if (kindAt(x, y) === 'fence') paintFence(R, x, y);
  for (const [x, y] of [...trees].sort((a, b) => a[1] - b[1])) paintTree(R, x, y);
  for (const b of BUILDINGS) paintBuilding(R, b);
  for (const p of PROPS) PAINT_PROP[p.kind](R, p.x * TILE, p.y * TILE);
  for (const { id } of [...BOARDS, ...SPOTS].filter((board) => PAINT_BOARD[board.id])) { const { x, y } = placeOf(id); paintBoard(R, id, x * TILE, y * TILE); }
  const year = fest?.main.slice(0, 4);
  const bulbs = fest ? dressTown(R, leaf, fest.id, year) : [];
  painted = { key, town: el, woods, fest: fest?.id, year, bulbs };
  return painted;
}

/* ---------- Phần đổi theo thời gian ---------- */

/**
 * Một người trong thị trấn. Mũ `cap`: `flat` thì không có lưỡi trai, `tall` thì cao như mũ đầu bếp.
 * `pose`: { bob: 1 là đang thở ra, blink, wave: 0 hoặc 1 là hai nhịp vẫy tay, walk: khung bước chân từ 0 tới 7 }.
 */
export function paintPerson(R, x, top, look, dir, { bob = 0, blink = false, wave = -1, walk = -1 } = {}) {
  const feet = top - 3;
  const dark = 'rgba(0,0,0,.16)';
  const beat = walk < 0 ? 0 : Math.sin((walk / 8) * 2 * Math.PI);
  const sweep = walk < 0 ? 0 : Math.round(Math.cos((walk / 8) * 2 * Math.PI) * 1.6);
  const side = dir === 'left' || dir === 'right';
  const y = feet + (walk < 0 ? bob : Math.abs(beat) > 0.8 ? -1 : 0);
  R(x + 3, top + 14, 10, 2, 'rgba(0,0,0,.22)');
  // Đi ngang thì hai chân sải trước sau, đi dọc thì thay nhau nhấc lên.
  for (const [i, one] of [[5, 1], [9, -1]]) { const up = Math.max(0, Math.round(beat * one * (side ? 1.2 : 2))); R(x + i + (side ? sweep * one - (one < 0 ? 1 : -1) : 0), feet + 13, 2, 4 - up, look.pants); }
  R(x + 4, y + 8, 8, 6 - (y - feet), look.shirt); R(x + 4, feet + 12, 8, 2, dark);
  const swing = side || walk < 0 ? 0 : Math.round(beat);
  R(x + 3 - (side ? sweep : 0), y + 9 + Math.max(0, -swing), 1, 4, look.skin);
  if (wave < 0) R(x + 12 + (side ? sweep : 0), y + 9 + Math.max(0, swing), 1, 4, look.skin);
  R(x + 4, y + 1, 8, 8, look.skin); R(x + 4, y + 8, 8, 1, dark);
  R(x + 4, y, 8, 3, look.hair); R(x + 3, y + 1, 1, 3, look.hair); R(x + 12, y + 1, 1, 3, look.hair);
  if (dir === 'up') R(x + 4, y, 8, look.long ? 11 : 8, look.hair);
  if (dir === 'down') { R(x + 4, y + 3, 1, look.long ? 8 : 2, look.hair); R(x + 11, y + 3, 1, look.long ? 8 : 2, look.hair); }
  if (dir === 'left') R(x + 9, y + 1, 3, look.long ? 10 : 6, look.hair);
  if (dir === 'right') R(x + 4, y + 1, 3, look.long ? 10 : 6, look.hair);
  const eyes = { down: [6, 9], left: [5], right: [10], up: [] }[dir];
  for (const i of eyes) R(x + i, y + (blink ? 6 : 5), 1, blink ? 1 : 2, '#1b1b1b');
  if (look.beard && dir !== 'up') R(x + (dir === 'right' ? 7 : 4), y + 7, dir === 'down' ? 8 : 5, 2, look.hair);
  if (look.cap) {
    R(x + 3, y - 1, 10, 3, look.cap);
    if (look.tall) { R(x + 2, y - 5, 12, 5, look.cap); R(x + 2, y - 1, 12, 1, dark); }
    if (dir !== 'up' && !look.flat) R(x + { down: 4, left: 1, right: 11 }[dir], y + 2, dir === 'down' ? 8 : 4, 1, look.cap);
    if (look.wide) R(x + 1, y + 1, 14, 2, look.cap);
    R(x + 3, y + 1, 10, 1, dark);
  }
  if (look.fest) HATS[look.fest](R, x, y, look.nth ?? 0);
  if (wave >= 0) { R(x + 12, y + 7, 2, 3, look.shirt); R(x + 13 + wave, y + 3, 1, 5, look.skin); R(x + 13 + wave, y + 2, 2, 2, look.skin); }
}

/** Người học, vẽ từ chính hình ở trang Nhân vật. `look`: xem townLook trong js/avatar-draw.js, `pose`: dáng của khung này, xem js/poses.js. Nhảy lên thì bóng nhỏ lại. */
export function paintPlayer(ctx, x, top, look, dir, { pose = STAND, time = 0, scale, mood } = {}) {
  const small = Math.min(3, pose.lift / 3);
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  if (!pose.sit) ctx.fillRect(x + 3 + small, top + 14, 10 - small * 2, 2);
  look.walk(ctx, x, top, dir, pose, time, scale, mood);
}

/** Bạn đồng hành, vẽ nhỏ hơn người. Cỡ được làm tròn theo điểm ảnh của máy để nét không nhòe. `hop`, `squash`: xem matePose trong js/poses.js, `left`: quay mặt sang trái. */
export function paintMate(ctx, sprite, x, y, scale, { hop = 0, squash = 0, left = false } = {}) {
  const px = Math.max(1, Math.round(scale * 0.62)) / scale;
  const size = 16 * px;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.fillRect(x + 1 + hop / 3, y + size - 1, size - 2 - hop / 1.5, 1.5);
  const [high, top] = [size - squash * px, y + squash * px - Math.round(hop * scale) / scale];
  if (!left) return ctx.drawImage(sprite, x, top, size, high);
  ctx.save();
  ctx.translate(x + size, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(sprite, 0, top, size, high);
  ctx.restore();
}

function paintGate(R, { x, y }, open) {
  const [px, py] = [x * TILE, y * TILE];
  if (open) { R(px + 3, py - 1, 3, 3, '#d23b2f'); R(px + 3, py + 14, 3, 3, '#d23b2f'); return; }
  R(px + 5, py - 1, 6, 18, '#6b3a34');
  for (let i = 0; i < 4; i++) R(px + 6, py + i * 4, 4, 4, i % 2 ? '#fff' : '#d23b2f');
  R(px + 4, py + 6, 8, 7, INK); R(px + 5, py + 7, 6, 5, '#f2b632'); R(px + 6, py + 3, 1, 3, INK); R(px + 9, py + 3, 1, 3, INK); R(px + 6, py + 2, 4, 1, INK); R(px + 7, py + 9, 2, 2, INK);
}

function paintBubble(R, x, y, kind) {
  const color = { next: '#ffd23f', work: '#ffffff', side: '#8fe0ff', story: '#ffb3d1', event: '#b9f08a' }[kind];
  R(x + 4, y, 8, 11, INK); R(x + 3, y + 1, 10, 9, INK); R(x + 4, y + 1, 8, 9, color); R(x + 7, y + 11, 2, 2, INK);
  if (kind === 'story') for (const i of [4, 7, 10]) R(x + i, y + 5, 2, 2, INK);
  else if (kind === 'side') { R(x + 6, y + 2, 4, 1, INK); R(x + 9, y + 3, 1, 2, INK); R(x + 7, y + 5, 2, 1, INK); R(x + 7, y + 6, 1, 1, INK); R(x + 7, y + 8, 1, 1, INK); } else { R(x + 7, y + 2, 2, 4, INK); R(x + 7, y + 7, 2, 2, INK); }
}

function label(ctx, text, x, y, size, back, color) {
  ctx.font = `700 ${size}px ${/^[\x20-\x7e]+$/.test(text) ? `${PIXEL}, ` : ''}${PLAIN}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + size;
  ctx.fillStyle = back;
  ctx.fillRect(x - w / 2, y - size * 0.72, w, size * 1.44);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + size * 0.06);
}

/**
 * Vẽ một khung hình. `scale`: số điểm ảnh của máy cho một điểm ảnh của tranh, `cam`: góc trên bên trái, tính theo điểm ảnh của tranh.
 * `room`: đang ở trong phòng, `base` là hình của phòng đó, khi ấy không có cây cỏ, cổng, nhà và đồ ngày lễ.
 * `thing`: { x, y, id, bubble } món đồ rơi, `rain`: đang mưa, `air`: thứ bay trong không khí ngày lễ, `wake`: những gì đi theo người chơi, xem js/effects.js.
 * `lively`: đồ ngày lễ có cử động và đèn có nhấp nháy không. `sign`: { text, back } chữ trên băng rôn ngang đường. `dusk`: đang rạng đông hoặc hoàng hôn.
 * `people`: [{ x, y, look, dir, name, bubble, pose }], `boards`: [{ x, y, bubble }], `player`: { x, y, dir, pose, look, mood }, x và y tính theo ô, có thể lẻ.
 * `mate`: bạn đồng hành { x, y, dir, hop, squash }, hình lấy từ `player.look.mate`.
 */
export function drawTown(ctx, { base, scale, cam, people, boards, player, mate, room = false, isOpen, target, time, dark, dusk, still, thing, rain, air, wake, lively, sign }) {
  const { width, height } = ctx.canvas;
  const [vw, vh] = [width / scale, height / scale];
  ctx.setTransform(scale, 0, 0, scale, Math.round(-cam.x * scale), Math.round(-cam.y * scale));
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = room ? '#1b1f2e' : ctx.createPattern(base.woods, 'repeat');
  ctx.fillRect(cam.x - 1, cam.y - 1, vw + 2, vh + 2);
  // Chỉ vẽ phần nằm trong màn hình.
  const [left, top] = [Math.max(0, Math.floor(cam.x)), Math.max(0, Math.floor(cam.y))];
  const [w, h] = [Math.min(base.town.width - left, Math.ceil(vw) + 2), Math.min(base.town.height - top, Math.ceil(vh) + 2)];
  if (w > 0 && h > 0) ctx.drawImage(base.town, left, top, w, h, left, top, w, h);
  const R = brush(ctx);
  const seen = ({ x, y }) => x * TILE > cam.x - 40 && x * TILE < cam.x + vw + 24 && y * TILE > cam.y - 40 && y * TILE < cam.y + vh + 40;
  const near = (x, y) => x > cam.x - 40 && x < cam.x + vw + 40 && y > cam.y - 20 && y < cam.y + vh + 80;
  const pulse = still || !lively ? 0.6 : time;

  if (!room) {
    for (const { x, y } of WATERS) if (seen({ x, y })) { const shift = Math.floor(time * 2 + x + y) % 4; R(x * TILE + 2 + shift, y * TILE + 6, 4, 1, '#8fcaf2'); R(x * TILE + 9 - shift, y * TILE + 12, 4, 1, '#8fcaf2'); }
    for (const prop of PROPS) if (prop.kind === 'fountain' && seen(prop)) paintWater(R, prop.x * TILE, prop.y * TILE, still ? 0.6 : time);
    for (const gate of GATES) paintGate(R, gate, isOpen(gate.zone));
  }
  if (target) { const [x, y] = [target.x * TILE, target.y * TILE]; for (const [i, j] of [[2, 2], [10, 2], [2, 13], [10, 13]]) R(x + i, y + j, 4, 1, '#fff'); for (const [i, j] of [[2, 2], [13, 2], [2, 10], [13, 10]]) R(x + i, y + j, 1, 4, '#fff'); }
  if (base.fest) drawFest(R, base.fest, pulse, near);
  if (thing) paintThing(R, thing.id, thing.x * TILE, thing.y * TILE);
  const cast = [...people, player, ...(mate ? [{ ...mate, pet: true }] : [])].filter(seen).sort((a, b) => a.y - b.y);
  wake?.under(R, time);
  for (const p of cast) {
    if (p.pet) paintMate(ctx, player.look.mate, p.x * TILE + 3, p.y * TILE + 5, scale, { hop: p.hop, squash: p.squash, left: p.dir === 'left' });
    else if (p.look.walk) paintPlayer(ctx, p.x * TILE, p.y * TILE, p.look, p.dir, { pose: p.pose, time, scale, mood: p.mood });
    else paintPerson(R, Math.round(p.x * TILE), Math.round(p.y * TILE), p.look, p.dir, p.pose);
  }

  if (!room && dusk && !dark) R(cam.x - 1, cam.y - 1, vw + 2, vh + 2, 'rgba(255,140,60,.16)');
  if (!room && dark) {
    R(cam.x - 1, cam.y - 1, vw + 2, vh + 2, 'rgba(14,18,58,.42)');
    for (const b of BUILDINGS) for (const [i, j] of windowsOf(b)) R(i, j, 8, 7, '#ffd98a');
    for (const p of PROPS) if (p.kind === 'lamp') { R(p.x * TILE + 5, p.y * TILE - 10, 6, 4, '#fff0b8'); disc(R, p.x * TILE + 8, p.y * TILE - 2, 13, 'rgba(255,221,130,.16)'); }
  }
  if (base.fest) { if (dark) drawBright(R, base.fest, base.year, near); drawBulbs(R, base.bulbs, pulse, dark, near); }
  wake?.over(R, time);
  if (!room && air && !still) drawAir(R, air, time, cam, vw, vh);
  if (!room && rain) {
    R(cam.x - 1, cam.y - 1, vw + 2, vh + 2, 'rgba(40,58,96,.2)');
    const fall = still ? 0 : time * 190;
    for (let i = 0; i < (vw * vh) / 420; i++) R(cam.x + ((i * 61 + Math.floor(fall / 9)) % vw), cam.y + ((i * 97 + fall * (1 + (i % 3) / 6)) % (vh + 8)) - 8, 1, 5, 'rgba(214,232,255,.6)');
  }
  if (!room) for (const b of BUILDINGS) if (seen(b) || seen({ x: b.x + b.w, y: b.y + 2 })) label(ctx, b.label, (b.x + b.w / 2) * TILE, b.y * TILE + (b.id === 'tower' ? 35 : // mái tháp hay bị các bảng ở đầu màn hình che, nên tên nằm ngay trên cửa
     Math.round(b.h * TILE * 0.42) - 9), 7, INK, '#fff');
  if (!room && sign) { const [x, y] = [14 * TILE, 8 * TILE - 4]; for (const i of [-24, 24]) R(x + i - 1, y, 2, 10, '#3b4046'); label(ctx, sign.text, x, y, sign.text.length > 15 ? 5.5 : 6.5, sign.back, '#fff'); }
  for (const p of cast) if (p.name) label(ctx, p.name, p.x * TILE + 8, p.y * TILE + 20, 5.5, 'rgba(20,24,40,.78)', '#fff');
  for (const p of [...people, ...boards, ...(thing ? [thing] : [])].filter((x) => x.bubble && seen(x))) {
    const hop = still || p.bubble === 'work' ? 0 : Math.round(Math.sin(time * 5) * 1.5);
    paintBubble(R, p.x * TILE, p.y * TILE - 17 + hop, p.bubble);
  }
}

/** Một góc thị trấn, làm hình cho thẻ mở trò chơi và để xem trước đồ trang trí. `people`: như trong drawTown, `look`: nhân vật của người học, `fest`: như trong paintTown. */
export function postcard(people, dark, look, { fest, sign, cam = { x: 18, y: 60 }, player = { x: 6, y: 7, dir: 'left' }, scale = 4, width = 896, height = 304 } = {}) {
  const base = paintTown(fest);
  const el = canvas(width, height);
  el.setAttribute('aria-hidden', 'true');
  const paint = () => drawTown(el.getContext('2d'), { base, scale, cam, people, boards: [], player: { ...player, pose: STAND, look }, mate: look.mate && { x: player.x + (player.dir === 'left' ? 0.75 : 0), y: player.y + (player.dir === 'left' ? 0.05 : -0.7), hop: 0, squash: 0 }, isOpen: () => false, time: 0, dark, still: true, sign });
  paint();
  // Lần mở app đầu tiên phông điểm ảnh có thể chưa nạp xong: có rồi thì vẽ lại chữ trên bảng tên.
  if (!document.fonts.check(`7px ${PIXEL}`)) document.fonts.load(`7px ${PIXEL}`).then(paint, () => {});
  return el;
}

/** Hình nhỏ của một người, một món đồ rơi (`thing`) hoặc bảng tin, đặt trong hộp thoại. */
export function portrait(who) {
  const wide = who.id === 'wish' ? 2 : 1; // đài phun nước to gấp đôi một ô
  const el = canvas(TILE * wide, TILE * wide);
  el.className = 'town-face';
  el.setAttribute('aria-hidden', 'true');
  const R = brush(el.getContext('2d'));
  R(0, 0, TILE * wide, TILE * wide, '#a9d3e8');
  if (wide > 1) { PAINT_PROP.fountain(R, 0, 6); paintWater(R, 0, 6, 0.6); }
  else if (who.look) paintPerson(R, 0, 5, who.look, 'down');
  else if (who.thing) PAINT_THING[who.thing](R, 0, 0);
  else paintBoard(R, who.id, 0, 5);
  return el;
}
