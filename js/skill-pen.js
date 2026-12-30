// Nét vẽ dùng chung của các kỹ năng, xem js/skill-fx.js và js/skill-legend.js. `at` xem js/boss-fx.js.
import { burst, chance, clamp, mix, out, ring, stroke } from './boss-fx.js';

export const [WHITE, INK] = ['#ffffff', '#0c0e1f'];
export const FIRE = ['#8f2a1b', '#ff3b30', '#ff8a2a', '#ffd24a', '#fff3a8'];
export const WATER = ['#123f8a', '#2a78d6', '#4fb4f2', '#a9e6ff', WHITE];
export const ICE = ['#3f7fc4', '#7cc4f2', '#c4ecff', WHITE];
export const SPARK = ['#4a3bb5', '#8f7bff', '#ffe45c', WHITE];
export const WIND = ['#3fa89a', '#8fe6d2', '#dcfff4'];
export const LEAF = ['#1f6b3a', '#3fa35a', '#7fd06a', '#d8f59a'];
export const EARTH = ['#3f2a1e', '#6e4a30', '#a5764a', '#d9b27c'];
export const STAR = ['#5a3fc0', '#b06bff', '#ff8fd6', '#ffe45c', WHITE];
export const TAU = Math.PI * 2;
export const FEET = 17; // từ tâm con quái xuống tới sàn, tính bằng ô

/* ---------- Nét vẽ dùng chung ---------- */

/** Phần của `t` nằm từ `a` tới `b`, đổi thành 0 tới 1. */
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const floorOf = ({ to, fine = 1, floor }) => floor ?? to[1] + FEET * fine;
export function disc({ box }, x, y, r, color, flat = 1) {
  const tall = r * flat;
  for (let row = -Math.floor(tall); row <= tall; row++) { const wide = Math.sqrt(Math.max(0, 1 - (row / Math.max(tall, 1)) ** 2)) * r; box(x - wide, y + row, wide * 2, 1, color); }
}
/** Quả cầu nhiều lớp, màu ngoài cùng đứng trước. */
export const orb = (at, x, y, r, colors) => colors.forEach((color, i) => disc(at, x, y, r * (1 - i / colors.length), color));
export function oval({ box }, x, y, r, flat, size, color, turn = 0, gap = 1) {
  const n = Math.max(12, Math.round((r * 4.6) / size));
  for (let i = 0; i < n; i += gap) { const a = (i / n) * TAU + turn; box(x + Math.cos(a) * r - size / 2, y + Math.sin(a) * r * flat - size / 2, size, size, color); }
}
/** Hình từ các hàng chữ, mỗi chữ một màu trong `colors`, dấu chấm là trống. (x, y) là tâm. */
export function sprite({ box }, rows, colors, x, y, size = 1) {
  const [left, top] = [x - (rows[0].length * size) / 2, y - (rows.length * size) / 2];
  const cut = (from, i) => Math.round(from + i * size); // mép ô làm tròn trước, để cỡ lẻ không hở khe
  rows.forEach((row, j) => [...row].forEach((key, i) => { const [a, b] = [cut(left, i), cut(top, j)]; if (key !== '.') box(a, b, cut(left, i + 1) - a, cut(top, j + 1) - b, colors[key]); }));
}
/** Phủ tối cả màn hình cho kỹ năng lớn. */
export function shade({ pen, w, h }, alpha, color = '#0b0a24') {
  if (alpha <= 0) return;
  pen.globalAlpha = alpha;
  pen.fillStyle = color;
  pen.fillRect(0, 0, w, h);
  pen.globalAlpha = 1;
}
/** Tối dần lúc đầu, sáng lại lúc cuối. */
export const dim = (at, t, most, color) => shade(at, most * Math.min(span(t, 0, 0.1), 1 - span(t, 0.78, 1)), color);
/** Lóe trắng cả màn hình trong chốc lát. */
export const flash = (at, t, most = 0.7, color = WHITE) => { if (t > 0 && t < 1) shade(at, most * (1 - t), color); };
export function boom(at, x, y, t, size, colors) {
  if (t <= 0 || t >= 1) return;
  if (t < 0.26) { disc(at, x, y, size * (0.2 + t * 1.2), colors[0]); disc(at, x, y, size * (0.13 + t * 0.9), WHITE); }
  ring(at, x, y, out(t) * size, Math.max(1, 5 * (1 - t)), colors[0]);
  burst(at, x, y, t, 10 + at.power * 2 + Math.round(size / 3), size, colors, 3, 4);
}
/** Ngọn lửa nhỏ, chân ở (x, y), cao `tall`. */
export function flame({ box }, x, y, tall, beat, colors = FIRE) {
  for (let i = 0; i < 4; i++) {
    const high = tall * (1 - i * 0.22);
    const wide = Math.max(1, tall * 0.55 * (1 - i * 0.24));
    for (let row = 0; row < high; row += 2) { const k = row / high; const w = wide * Math.sin((0.25 + k * 0.75) * Math.PI); box(x - w / 2 + Math.sin(beat + row * 0.5) * k * 2, y - row - 2, w + 1, 2, colors[Math.min(i + 1, colors.length - 1)]); }
  }
}
/** Tia sét gãy khúc. */
export function bolt(at, x0, y0, x1, y1, seed, size, color, bend = 14) {
  const n = 7;
  let [px, py] = [x0, y0];
  const points = [];
  for (let i = 1; i <= n; i++) { const off = i === n ? 0 : (chance(i, seed) - 0.5) * bend; const next = [mix(x0, x1, i / n) + off, mix(y0, y1, i / n) + off * 0.3]; points.push([px, py, ...next]); [px, py] = next; }
  for (const p of points) stroke(at, ...p, size + 3, color);
  for (const p of points) stroke(at, ...p, Math.max(1, size - 1), WHITE);
}
/** Điểm trên đường bay từ nhân vật tới quái. */
export const along = ({ from, to }, k, lift = 0) => [mix(from[0], to[0], k), mix(from[1], to[1], k) - Math.sin(k * Math.PI) * lift];
