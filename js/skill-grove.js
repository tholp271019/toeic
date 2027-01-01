// Hai kỹ năng Đất và cây do chủ app chọn mẫu: Động đất (hàng cột đá trồi lên) và Nấm nổ (nấm phồng to rồi nổ thành mây).
// Vẽ kiểu game đơn giản bằng js/skill-soft.js, số đo theo ô nhỏ. `t` chạy từ 0 tới 1, `s` là số giây.
import { chance, mix, out } from './boss-fx.js';
import { ease } from './skill-bone.js';
import { TAU, dim, flash, floorOf, span } from './skill-pen.js';
import { DARK, DENSE, FINE, begin, dot, fit, lay, line, outline, poly, shake, sky, star, track } from './skill-soft.js';

const { sin, cos, min, max, PI } = Math;
const [ROCK, ROCK2, ROCK3, GRASS, GRASS2] = ['#8b8296', '#5b5369', '#b9b2c4', '#55b04a', '#8ad860'];

/** Tảng đá nhiều cạnh, ba mặt sáng tối. */
function rock(x, y, r, turn, seed = 0) {
  if (r < 1.5) return;
  const P = Array.from({ length: 7 }, (_, i) => { const a = turn + (i / 7) * TAU; const d = r * (0.84 + chance(i, seed + 3) * 0.3); return [x + cos(a) * d, y + sin(a) * d]; });
  poly(P, ROCK);
  poly(P.map(([a, b]) => [mix(a, x + r * 0.28, 0.42), mix(b, y + r * 0.36, 0.42)]), ROCK2);
  poly(P.map(([a, b]) => [mix(a, x - r * 0.3, 0.62), mix(b, y - r * 0.38, 0.62)]), ROCK3);
}
/** Đá văng theo đường ném, rơi chạm sàn thì nảy nhỏ rồi chìm. `s`: số giây từ lúc văng. */
function chunks(x, y, s, n, { wide = 90, high = 150, size = 8, seed = 1 } = {}) {
  if (s <= 0 || s > 1.1) return;
  for (let i = 0; i < n; i++) {
    const vx = (((i + 0.5) / n) * 2 - 1) * wide * (0.7 + chance(i, seed) * 0.6); const vy = high * (0.6 + chance(i, seed + 1) * 0.6);
    const fly = (2 * vy) / 420; const k = s < fly ? s : s - fly; const hop = s < fly ? 1 : 0.3;
    const yy = max(0, vy * hop * k - 210 * k * k); const r = size * (0.55 + chance(i, seed + 2) * 0.6) * (1 - ease(s, 0.7, 1.1));
    rock(x + vx * min(s, fly + 0.25), y - yy - r * 0.5, r, s * (4 + chance(i, 8) * 5) * (i % 2 ? 1 : -1), i);
  }
}
let puffs = [];
/** Bụi nở ra hai bên rồi tan. Các đám gom vào `puffs`, layDust vẽ một lượt. */
function dust(x, y, k, far, size) { if (k > 0 && k < 1) puffs.push([x, y, k, far, size]); }
function layDust(at, floor) {
  if (!puffs.length) return;
  begin(at);
  for (const [dy, grow, hex] of [[0, 1, '#a98a66'], [-2, 0.72, '#d8b98e']]) for (const [x, y, k, far, size] of puffs) for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1; dot(x + side * out(k) * far * (0.15 + chance(i, 4) * 0.9), y - 2 + dy - out(k) * (3 + chance(i, 5) * 16), size * 0.62 * grow * (0.5 + chance(i, 6) * 0.6) * (1 - ease(k, 0.25, 1)), hex);
  }
  puffs = []; lay(at, { alpha: 0.85, floor });
}

/* ---------- Động đất ---------- */

const rise = track([0, 0], [0.09, 1.14], [0.14, 0.97], [0.18, 1]);
function pillar(x, y, half, tall, lean, grass) {
  if (tall < 2) return;
  const top = y - tall; const L = lean * tall; const d = half * 0.42;
  poly([[x - half, y + 16], [x - half + L, top + d], [x + half * 0.25 + L, top + d * 1.9], [x + half * 0.25, y + 16]], ROCK);
  poly([[x + half * 0.25, y + 16], [x + half * 0.25 + L, top + d * 1.9], [x + half + L, top + d * 0.6], [x + half, y + 16]], ROCK2);
  poly([[x - half, y + 16], [x - half + L, top + d], [x - half * 0.62 + L, top + d * 1.3], [x - half * 0.62, y + 16]], ROCK3);
  poly([[x - half + L, top + d], [x - half * 0.2 + L, top - d * 0.5], [x + half + L, top + d * 0.6], [x + half * 0.25 + L, top + d * 1.9]], grass ? GRASS2 : '#d6d0de');
  if (grass) poly([[x - half + L, top + d], [x + half * 0.25 + L, top + d * 1.9], [x + half + L, top + d * 0.6], [x + half + L, top + d * 0.6 + 5], [x + half * 0.5 + L, top + d * 1.7 + 8], [x + half * 0.25 + L, top + d * 1.9 + 4], [x - half * 0.3 + L, top + d * 1.5 + 8], [x - half + L, top + d + 4]], GRASS);
  for (let k = 1; k < 4; k++) { const yy = top + d * 2 + (tall * k) / 4; if (yy < y + 8) { const m = L * (1 - k / 4); line([x - half + m + 3, yy], [x - half * 0.1 + m, yy + 2], 2.2, ROCK2); } }
}
/** Ba cột lớn đã trồi hết, cho hình nhỏ. */
const draw3 = (at) => { begin(at); pillar(34, 104, 17, 56, 0.22, 1); pillar(94, 104, 17, 50, -0.24, 1); pillar(63, 106, 21, 82, 0, 1); rock(14, 104, 8, 0.4, 2); rock(110, 106, 7, 1, 3); rock(104, 30, 6, 2, 5); rock(20, 40, 5, 1, 6); outline(); lay(at); };
const quake = [1600, 0.5, (at, t) => {
  const [x, y] = [at.to[0], floorOf(at)]; const s = t * 1.6; dim(at, t, 0.26, '#1e120a'); const jolt = shake(s - 0.8, 50, 8) * 3;
  const row = []; const N = 6; for (let i = 0; i < N; i++) { const k = i / N; row.push({ x: mix(at.from[0] + 26, x - 40, k), when: 0.02 + k * 0.38, tall: 16 + i * 7, half: 10 + i, stay: 0.14, lean: 0.12 }); }
  const last = [{ x: x - 30, when: 0.42, tall: 62, half: 15, stay: 0.3, lean: 0.24, grass: 1 }, { x: x + 32, when: 0.45, tall: 56, half: 15, stay: 0.28, lean: -0.26, grass: 1 }, { x, when: 0.43, tall: 84, half: 18, stay: 0.3, lean: 0, grass: 1 }];
  begin(at);
  for (const c of [...row, ...last]) { const k = t - c.when; if (k <= 0) continue; const up = rise(k)[0] * (1 - ease(k, c.stay, c.stay + 0.2)); const big = c.grass ? jolt : 0; pillar(c.x + big, y + 6, c.half, (c.tall + 12) * up - 12, c.lean, c.grass); }
  outline(); lay(at, { floor: floorOf(at) + 8 });
  const hit = s - 0.82;
  if (hit > 0 && hit < 0.15) { begin(at); star(x, y - 82, 7, 34 * out(hit * 9), 13, 0.3, DARK); star(x, y - 82, 7, 30 * out(hit * 9), 11, 0.3, '#fff3c4'); lay(at); }
  begin(at);
  for (const c of row) { const k = (t - c.when) / 0.22; if (k > 0 && k < 1) dust(c.x, y + 7, k, 18, 6); }
  dust(x, y + 7, span(t, 0.43, 0.75), 80, 9); chunks(x, y, hit, 9, { wide: 120, high: 200, size: 8, seed: 4 }); outline(); lay(at, { floor: floorOf(at) + 14 }); layDust(at, floorOf(at) + 14);
}, 0.56, (at) => { sky(at, '#2c2438', '#463a4e'); draw3(at); }, FINE, DENSE];

/* ---------- Nấm nổ ---------- */

const CAPS = { red: ['#e8413c', '#b02433', '#ff7a66', '#fff6e0'], gold: ['#ffb52e', '#cf7414', '#ffdc78', '#fff6e0'] };
/** Cây nấm có mặt. (x, y) là chân, `sx`, `sy`: bóp ngang dọc. */
function shroom(x, y, size, { sx = 1, sy = 1, cap = 'red', face = 'open' } = {}) {
  const [c1, c2, c3, spot] = CAPS[cap]; const put = (a, b) => [x + a * size * sx, y + b * size * sy];
  const P = (list) => list.map(([a, b]) => put(a, b)); const egg = (a, b, rx, ry, hex, from = 0, to = TAU) => poly(P(Array.from({ length: 22 }, (_, i) => { const k = from + ((to - from) * i) / 21; return [a + cos(k) * rx, b + sin(k) * ry]; })), hex);
  poly(P([[-9, -22], [-10, -8], [-8, -1], [0, 0], [8, -1], [10, -8], [9, -22]]), '#fbeccb'); poly(P([[4, -22], [5, -8], [3, -1], [8, -1], [10, -8], [9, -22]]), '#dcc194');
  egg(0, -20, 23, 6, c2); egg(0, -21, 24, 23, c1, PI, TAU); egg(0, -21, 24, 4, c1); // mũ
  egg(-7, -29, 12, 10, c3, PI * 0.95, PI * 1.9); egg(0, -18.5, 19, 2.6, '#f3dcae');
  egg(-13, -28, 4.2, 3.6, spot); egg(2, -36, 5.2, 4, spot); egg(14, -28, 3.8, 3.8, spot); egg(0, -25, 2.6, 2, spot);
  for (const d of [-1, 1]) { if (face === 'shut') { poly(P([[d * 7, -14], [d * 2.5, -11.5], [d * 7, -9], [d * 6.6, -10.6], [d * 4.4, -11.5], [d * 6.6, -12.4]]), DARK); } else egg(d * 4, -12, 1.7, 2.5, DARK); egg(d * 7, -7.5, 1.9, 1.3, '#ff8f8f'); } egg(0, -6.6, face === 'shut' ? 1.6 : 2.2, face === 'shut' ? 1.6 : 1.4, DARK);
}
/** Đám mây nổ hình nấm, `k` từ 0 tới 1. */
function cloud(at, x, y, k, size, [a, b, c]) {
  if (k <= 0 || k >= 1) return;
  const grow = out(min(1, k * 1.7)); const up = y - 20 * size - grow * 52 * size - k * 12 * size; const thin = 1 - ease(k, 0.45, 1); begin(at);
  const puff = [[-26, 4, 15], [26, 4, 15], [-14, -12, 17], [14, -12, 17], [0, -18, 18], [0, 4, 18]];
  for (let i = 0; i < 6; i++) dot(x + sin(i * 2 + k * 5) * 3, mix(y, up, i / 6), (9 + (i < 2 ? 7 : 0)) * size * grow * thin, b);
  for (const [dx, dy, r] of puff) dot(x + dx * size * grow, up + dy * size * grow, r * size * grow * thin, a);
  for (const [dx, dy, r] of puff) dot(x + (dx * 0.9 - 3) * size * grow, up + (dy - 4) * size * grow, r * 0.62 * size * grow * thin, c);
  for (const d of [-1, 1]) for (let i = 0; i < 4; i++) dot(x + d * (14 + i * 15) * size * grow, y - 2, (11 - i * 2) * size * thin * grow, i % 2 ? b : a);
  outline(); lay(at);
}
/** Bào tử: chấm tròn bay lên, lượn rồi nhỏ dần. */
function spores(x, y, s, n, { far = 70, seed = 1, colors = ['#ffd6ee', '#ff9ccf', '#ffe6a0'] } = {}) {
  if (s <= 0 || s > 1) return;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + chance(i, seed); const d = out(min(1, s * 1.5)) * far * (0.5 + chance(i, seed + 1) * 0.7); dot(x + cos(a) * d + sin(s * 6 + i) * 4, y + sin(a) * d * 0.8 - s * 16, (3 + chance(i, seed + 2) * 3) * (1 - s), colors[i % 3]); }
}
const pow = (at, x, y, s, R, hex) => { if (s <= 0 || s > 0.15) return; begin(at); const k = out(min(1, s * 9)); star(x, y, 9, R * k * 1.1, R * 0.5 * k, 0.2, DARK); star(x, y, 9, R * k, R * 0.44 * k, 0.2, hex); star(x, y, 9, R * 0.55 * k, R * 0.26 * k, 0.5, '#ffffff'); lay(at); };
const plump = track([0, 0, 0.5, 1.4], [0.1, 1.15, 0.86, 1.16], [0.16, 1, 1.1, 0.9], [0.22, 1, 1, 1], [0.3, 0.96, 1.14, 0.84], [0.42, 1.34, 1.1, 1.04], [0.52, 1.72, 1.22, 1.1]);
const mushroom = [1600, 0.52, (at, t) => {
  const [x, y] = [at.to[0], floorOf(at) + 6]; const s = t * 1.6; const hit = s - 0.52 * 1.6; const big = fit(at, 146);
  if (hit < 0) { const [z, sx, sy] = plump(t); const hot = ease(t, 0.3, 0.52); begin(at); shroom(x + sin(s * 70) * hot * 2.4, y, max(0, z) * 1.5 * big, { sx, sy, face: t > 0.28 ? 'shut' : 'open', cap: hot > 0.5 && sin(s * 55) > 0 ? 'gold' : 'red' }); outline(); lay(at); dust(x, y, span(t, 0, 0.2), 40, 9); layDust(at, y + 4); return; }
  flash(at, hit / 0.14, 0.35, '#ffe9f4'); cloud(at, x, y, min(1, hit / 0.72), 1.15 * big, ['#f26fae', '#b83c86', '#ffc2de']); pow(at, x, y - 40 * big, hit, 74 * big, '#ffd24a');
  begin(at); spores(x, y - 54 * big, hit / 0.75, 16, { far: 84 * big }); outline(); lay(at);
}, 0.4, (at) => { sky(at, '#262d66', '#3a4292'); begin(at); shroom(62, 112, 1.95, { sx: 1.04 }); outline(); lay(at); }, FINE, DENSE];

export const GROWN = { 'grove-quake': quake, 'grove-mushroom': mushroom };
