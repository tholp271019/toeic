// Vạn Kiếm Quy Tông, chiêu cuối: nhân vật bay lên, bảo kiếm xoay quanh người rồi xòe thành vòng, lần lượt lao vào kẻ địch, cự kiếm giáng xuống chốt hạ.
// Vẽ kiểu game đơn giản bằng js/skill-soft.js, số đo theo ô nhỏ; mọi mốc thời gian ở đây là giây kể từ lúc tung chiêu.
// `at.back`: lớp nằm sau lưng nhân vật (pen, box), `at.lift(x, y, cỡ, nghiêng)`: dời nhân vật đi. Nơi gọi không có hai thứ này thì vẽ chung một lớp, nhân vật đứng yên.
import { burst, chance, clamp, mix, out, ring } from './boss-fx.js';
import { ease } from './skill-bone.js';
import { TAU, WHITE, boom, disc, flash, floorOf, oval, shade, span } from './skill-pen.js';
import { DARK, DEG, DENSE, FINE, begin, dot, faded, glow, lay, line, outline, poly, shake, sky, star, track, turned } from './skill-soft.js';

const { sin, cos, min, max, PI } = Math;
const [LONG, LAND] = [4.9, 3.55]; // dài bao lâu, cự kiếm trúng lúc nào
const [ICE, CYAN, DEEP, NIGHT] = ['#e9fbff', '#7fe3ff', '#2b9be0', '#1d4f8f'];
const [GOLD, AMBER, CREAM, JADE, SILK, SILK2] = ['#ffcf4a', '#c4801c', '#fff3c4', '#3fd9a4', '#e0402f', '#a3262b'];

/* ---------- Bảo kiếm ---------- */

/** Một thanh kiếm nhỏ: lưỡi thẳng mảnh hai cạnh, chắn kiếm hình mây, chuôi có tua đỏ. (x, y) là giữa thanh, mũi quay về góc `turn`, dài `long` ô. */
function jian(x, y, turn, long, sway = 0) {
  const [ux, uy] = [cos(turn), sin(turn)];
  const P = (a, b) => [x + ux * a * long - uy * b, y + uy * a * long + ux * b];
  const w = max(1.9, long * 0.052); const g = max(4, long * 0.13);
  const tail = [P(-0.5, 0), P(-0.6, 2 + sway * 2), P(-0.74, 3 + sway * 6)];
  if (long > 30) { line(tail[0], tail[1], 2, SILK2); line(tail[1], tail[2], 3.4, SILK); }
  line(P(-0.52, 0), P(-0.2, 0), 6.4, DARK); // viền tối
  poly([P(-0.24, -w - 2), P(0.4, -w - 1.8), P(0.55, 0), P(0.4, w + 1.8), P(-0.24, w + 2)], DARK);
  poly([P(-0.32, -g * 0.5), P(-0.24, -g - 2), P(-0.13, -g - 1), P(-0.17, 0), P(-0.13, g + 1), P(-0.24, g + 2), P(-0.32, g * 0.5)], DARK);
  poly([P(-0.24, -w), P(0.37, -w), P(0.5, 0), P(-0.24, 0)], ICE); poly([P(-0.24, 0), P(0.5, 0), P(0.37, w), P(-0.24, w)], '#8ec4ec'); // lưỡi: mặt sáng, mặt tối
  line(P(-0.48, 0), P(-0.26, 0), 2.6, '#1f6f74');
  poly([P(-0.29, 0), P(-0.23, -g), P(-0.15, -g + 0.5), P(-0.19, 0), P(-0.15, g - 0.5), P(-0.23, g)], GOLD); // chắn kiếm cong về phía mũi
  dot(...P(-0.49, 0), 2.4, GOLD);
}

const TIP = 160; // cự kiếm đo dọc thân: núm chuôi ở 0, mũi ở 160
const DIPPER = [[58, 2.4], [68, 1.2], [78, 1.6], [88, 0], [96, -2.4], [112, -2.2], [113, 1.8]]; // bảy ngôi sao Bắc Đẩu khảm trên lưỡi
/** Cự kiếm. (x, y): mũi kiếm, `turn`: mũi quay về góc nào (độ), `wide`: bóp bề ngang khi kiếm xoay quanh trục. */
function great(at, x, y, { size = 1, turn = 90, alpha = 1, wide = 1, halo = 1, now = 0, floor } = {}) {
  if (alpha <= 0) return;
  const P = (a, b) => { const [u, v] = turned((a - TIP) * size, b * size * wide, turn * DEG); return [x + u, y + v]; };
  const part = (pts, hex) => poly(pts.map((p) => P(...p)), hex);
  const both = (pts, hex, hex2 = hex) => { part(pts, hex); part(pts.map(([a, b]) => [a, -b]), hex2); };
  for (const [pad, hex, light] of [[9, DEEP, 0.3], [4.6, CYAN, 0.42]]) { begin(at); part([[40, -6 - pad], [146, -6 - pad], [160 + pad * 1.6, 0], [146, 6 + pad], [40, 6 + pad]], hex); lay(at, { alpha: alpha * light * halo * (0.86 + 0.14 * sin(now * 17)), floor }); }
  begin(at);
  const wave = (k) => sin(now * 7 - k * 1.7) * 3.4 * k; // tua kiếm bay
  const silk = [0, 1, 2, 3].map((k) => [-k * 7 - 2, wave(k * 0.6)]);
  for (let k = 0; k < 3; k++) line(P(...silk[k]), P(...silk[k + 1]), (k < 1 ? 1.8 : 4.4) * size, k < 1 ? SILK2 : SILK);
  for (const b of [-3, 0, 3]) line(P(...silk[3]), P(silk[3][0] - 11, silk[3][1] + b + wave(2.4) * 0.5), 1.9 * size, b ? SILK : SILK2);
  dot(...P(-3, 0), 3 * size, JADE);
  part([[4, -2.9], [30, -2.5], [30, 2.5], [4, 2.9]], '#1f6f74'); for (let a = 6; a < 28; a += 5) part([[a, -2.9], [a + 2, -2.9], [a + 4.5, 2.9], [a + 2.5, 2.9]], GOLD); // chuôi quấn chỉ vàng
  dot(...P(3, 0), 4.6 * size, GOLD); dot(...P(2.4, -0.8), 2 * size, CREAM);
  both([[38, 0], [38, 6.3], [90, 5.5], [144, 6.2], [160, 0]], '#8ec4ec', ICE); // lưỡi
  both([[42, 0], [42, 2.1], [138, 1.7], [150, 0]], '#5d9fd6', '#a9dcf6'); // rãnh giữa lưỡi
  both([[28, 0], [28, 4], [25, 9], [27, 15], [32, 18], [38, 17], [40, 13], [36, 11.5], [38, 8], [44, 6.6], [50, 0]], AMBER, GOLD); // chắn kiếm hình mây
  both([[31, 3], [29, 10], [31, 14], [34, 15], [33, 9], [38, 4]], GOLD, CREAM);
  outline();
  for (let i = 0; i < 6; i++) line(P(...DIPPER[i]), P(...DIPPER[i + 1]), max(1.4, 0.7 * size), '#3b7fc0');
  DIPPER.forEach((p, i) => { dot(...P(...p), (1.5 + 0.5 * sin(now * 9 - i * 0.9)) * size, '#ffb52e'); });
  dot(...P(37, 0), 4.6 * size, DARK); dot(...P(37, 0), 3.5 * size, JADE); dot(...P(36.2, -0.9), 1.3 * size, '#d6ffee');
  lay(at, { alpha, floor });
}
/** Vòng bát quái: tám quẻ, mỗi quẻ ba vạch liền hoặc đứt. Vẽ lên tấm đang mở. */
function bagua(x, y, r, turn, flat, hex, thick = 2.2) {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
    const a = turn + (i / 8) * TAU; const far = r + j * thick * 2; const half = 0.27;
    const Q = (k) => [x + cos(a + k) * far, y + sin(a + k) * far * flat];
    if ((i >> j) & 1) line(Q(-half), Q(half), thick, hex); else { line(Q(-half), Q(-0.07), thick, hex); line(Q(0.07), Q(half), thick, hex); }
  }
}
/** Chùm sáng nhiều cánh. */
function spark(at, x, y, size, now, k = 1) { if (k <= 0) return; begin(at); const R = size * k * (1 + sin(now * 42) * 0.08); star(x, y, 8, 34 * R, 9 * R, now * 2, DEEP); star(x, y, 4, 46 * R, 8 * R, PI / 4, CYAN); star(x, y, 4, 38 * R, 6 * R, 0, ICE); dot(x, y, 8 * R, WHITE); lay(at); }

/* ---------- Chuyển động ---------- */

const spinTo = (from, to, k) => { let gap = (to - from) % TAU; if (gap > PI) gap -= TAU; if (gap < -PI) gap += TAU; return from + gap * k; };
/** Điểm và hướng trên đường cong bậc ba. */
const bezier = (p, q, r, s, k) => { const m = 1 - k; const spot = [0, 1].map((i) => m ** 3 * p[i] + 3 * m * m * k * q[i] + 3 * m * k * k * r[i] + k ** 3 * s[i]); const go = [0, 1].map((i) => m * m * (q[i] - p[i]) + 2 * m * k * (r[i] - q[i]) + k * k * (s[i] - r[i])); return [...spot, Math.atan2(go[1], go[0])]; };

// Nhân vật: nhún, bay vút lên, lơ lửng, lùi sang bên nhường chỗ cho cự kiếm, rồi đáp xuống. Cột: lên cao bao nhiêu phần, phóng to bao nhiêu phần, lùi bao nhiêu phần, nghiêng (độ).
const HERO = track([0, 0, 0, 0, 0], [0.2, -0.03, 0, 0, 0], [0.55, 0.62, 0.6, 0, -5], [0.95, 1, 1, 0, 0], [2.5, 1, 1, 0, 0], [3.05, 1.05, 1, 1, -7], [3.55, 0.96, 1, 1, 9], [3.8, 0.92, 0.9, 0.95, 3], [4.5, 0, 0, 0, 0]);
const [INNER, OUTER] = [14, 20]; // số kiếm ở vòng trong, vòng ngoài
const [LET_GO, LAST_GO, FLY] = [1.75, 2.85, 0.32]; // thanh đầu và thanh cuối rời vòng lúc nào, bay bao lâu
const SWORDS = Array.from({ length: INNER + OUTER }, (_, i) => {
  const inner = i < INNER; const n = inner ? INNER : OUTER; const k = inner ? i : i - INNER;
  const order = ((i * 13) % (INNER + OUTER)) / (INNER + OUTER); // rời vòng theo thứ tự xáo trộn, mỗi lúc một dồn dập
  return { angle: ((k + (inner ? 0 : 0.5)) / n) * TAU, hilt: inner ? 54 : 86, long: inner ? 50 : 42, born: 0.34 + k * 0.022 + (inner ? 0 : 0.16), go: LET_GO + (LAST_GO - LET_GO) * order ** 0.72, off: [chance(i, 5) - 0.5, chance(i, 6) - 0.5] };
});
const whirl = (s) => 0.55 * s - 3.1 * Math.exp(-max(0, s - 0.3) / 0.55); // vòng kiếm xoay nhanh rồi chậm dần
// Cự kiếm trước lúc giáng: tâm theo bề ngang, theo bề cao, hướng mũi (độ), cỡ.
const GREAT = track([2.2, 0, 0.52, -90, 0.2], [2.6, 0, 0.46, -90, 0.6], [2.82, 0, 0.42, -90, 0.66], [3.06, 0.35, 0.02, -30, 0.84], [3.3, 1, -0.3, 78, 1]);
const FALL = 3.3;

/** Mọi chỗ đứng của một khung sân: cỡ vẽ, chỗ nhân vật lúc này, chỗ cự kiếm cắm xuống. */
function stageOf(at, s) {
  const floor = floorOf(at); const [x] = at.to; const home = at.hero ?? at.from;
  const k = clamp(min(at.w / 260, floor / 330), 0.55, 2);
  const [up, grow, aside, tilt] = HERO(s);
  const top = [mix(home[0], x, 0.42), floor * 0.47];
  const left = max(at.w * 0.2, 30 * k);
  const me = [mix(mix(home[0], top[0], clamp(up)), min(left, top[0]), aside), mix(home[1], top[1], up) + sin(s * 4.2) * 3 * k * ease(s, 0.8, 1.2) * (1 - ease(s, 3.7, 4.1))];
  return { floor, x, home, k, me, grow, tilt, top };
}
/** Thanh kiếm thứ `i` ở giây `s` khi còn trong vòng: [x, y, hướng, có nằm sau lưng nhân vật không]. */
function slotOf({ angle, hilt, long, born }, s, { me, k }) {
  const open = ease(s, 1.05, 1.62); // vòng nghiêng quanh người xòe thành vòng đứng
  const e = 1 - (1 - span(s, born, born + 0.75)) ** 3;
  const a = angle + whirl(s); const flat = mix(0.4, 1, open);
  const r = mix(hilt > 60 ? 104 : 74, hilt + long / 2, open) * k * (0.25 + 0.75 * e) * (1 + 0.025 * sin(s * 5 + angle * 3));
  const rise = (1 - e) * 92 * k - (1 - open) * sin(angle * 2 + s * 3) * 15 * k; // xoắn ốc từ dưới chân bay lên
  const along = Math.atan2(cos(a) * flat, -sin(a));
  return [me[0] + cos(a) * r, me[1] + sin(a) * r * flat + rise, spinTo(along, a, open), open > 0.5 || sin(a) < 0, e];
}

function draw(at, t) {
  const s = t * LONG;
  const back = at.back ? { ...at, ...at.back } : at;
  const scene = stageOf(at, s);
  const { floor, x, home, k, me, grow, tilt } = scene;
  const far = at.wide || 1;
  const y = at.to[1];
  at.lift?.(me[0] - home[0], me[1] - home[1], 1 + grow * (clamp(((86 * k) / (home[2] || 86 * k) - 0.8) / 1.8) * 1.8 - 0.2), tilt);

  shade(back, (at.wide ? 0.5 : 0.6) * ease(s, 0, 0.45) * (1 - ease(s, 3.95, 4.7)), '#050a26');
  // Gió cuốn dưới chân lúc bay lên.
  for (let i = 0; i < 3; i++) { const p = span(s, 0.2 + i * 0.1, 0.85 + i * 0.12); if (p > 0 && p < 1) oval(back, home[0], floor, (10 + out(p) * 62) * k, 0.24, 4 * (1 - p) + 1, i % 2 ? CYAN : WHITE); }
  const calm = ease(s, 0.5, 1) * (1 - ease(s, 2.6, 3.1));
  for (let i = 0; i < 24; i++) { const p = (s * 0.9 + chance(i, 2)) % 1; faded(back, calm * (1 - p) * 0.9, () => back.box(me[0] + (chance(i, 3) - 0.5) * 230 * k, floor - p * floor * 0.9, 2, (8 + chance(i, 4) * 14) * k, i % 3 ? DEEP : CYAN)); }
  // Hào quang và trận bát quái sau lưng.
  glow(back, me[0], me[1], 92 * k * ease(s, 0.6, 1.3), ['#123a78', '#1b5aa6', '#2f86d0'], 0.34 * calm);
  if (calm > 0) {
    begin(back);
    bagua(me[0], me[1], 42 * k * ease(s, 0.7, 1.35), -s * 0.7, 1, CYAN, max(2, 2.4 * k));
    lay(back, { alpha: calm * 0.85 });
    faded(back, calm, () => oval(back, me[0], me[1], 126 * k * ease(s, 1.05, 1.7), 1, 2, DEEP, s * 0.5, 2));
  }

  // Kiếm còn trong vòng: nửa sau lưng nhân vật vẽ trước, nửa trước mặt vẽ sau cùng.
  const [ahead, flying] = [[], []];
  begin(back);
  SWORDS.forEach((sword, i) => {
    if (k < 0.8 && i >= INNER && i % 2) return; // sân nhỏ thì bớt kiếm cho đỡ rối
    if (s <= sword.born || s >= sword.go + FLY + 0.35) return;
    const goal = [x + sword.off[0] * 62 * k, y + sword.off[1] * 54 * k];
    if (s >= sword.go) { flying.push([sword, goal, i]); return; }
    const [a, b, way, behind, e] = slotOf(sword, s, scene);
    const aim = ease(s, sword.go - 0.3, sword.go); // ngắm: lùi lại một chút, mũi quay về kẻ địch
    const to = Math.atan2(goal[1] - b, goal[0] - a);
    const one = [a - cos(to) * 13 * k * aim, b - sin(to) * 13 * k * aim, spinTo(way, to, aim), max(27, sword.long * k) * (0.35 + 0.65 * e), sin(s * 8 + i)];
    if (behind) jian(...one); else ahead.push(one);
  });
  lay(back);
  if (ahead.length) { begin(at); for (const one of ahead) jian(...one); lay(at); }

  // Kiếm lao vào kẻ địch, vệt sáng kéo theo.
  begin(at);
  for (const [sword, goal] of flying) {
    const p = span(s, sword.go, sword.go + FLY);
    if (p >= 1) continue;
    const [a0, b0] = slotOf(sword, sword.go, stageOf(at, sword.go));
    const to = Math.atan2(goal[1] - b0, goal[0] - a0);
    const from = [a0 - cos(to) * 13 * k, b0 - sin(to) * 13 * k];
    const bow = 42 * k * (sword.off[0] > 0 ? 1 : -1);
    const path = (q) => bezier(from, [from[0] + cos(to) * 50 * k, from[1] + sin(to) * 50 * k], [goal[0] - cos(to) * 60 * k - sin(to) * bow, goal[1] - sin(to) * 60 * k + cos(to) * bow], goal, clamp(q));
    const e = p * p * (1.7 - 0.7 * p);
    const long = max(26, (sword.long + 6) * k);
    for (const [wide, tail, hex] of [[7, 0.3, DEEP], [3.6, 0.2, CYAN]]) { // dải sáng thon dần về đuôi
      const [l, r] = [[], []];
      for (let j = 0; j <= 5; j++) { const [u, v, way] = path(e - (tail * j) / 5); const half = (wide * max(0.7, k) * (1 - j / 5)) / 2; l.push([u - sin(way) * half, v + cos(way) * half]); r.unshift([u + sin(way) * half, v - cos(way) * half]); }
      if (e > 0.02) poly([...l, ...r], hex);
    }
    const [a, b, way] = path(e);
    jian(a, b, way, long, sin(s * 30));
  }
  // Vạn kiếm: kiếm ở phía xa cũng kéo về, thành một cơn mưa.
  for (let i = 0; i < 46; i++) {
    const start = 2.05 + (i / 46) ** 0.8 * 0.95; const p = span(s, start, start + 0.36);
    if (p <= 0 || p >= 1) continue;
    const a = PI * (1.06 + 0.72 * chance(i, 11)); const gap = (1 - p ** 1.7) * 300 * k * far * 0.8;
    const [u, v] = [x + (chance(i, 12) - 0.5) * 56 * k + cos(a) * gap, y + (chance(i, 13) - 0.5) * 46 * k + sin(a) * gap];
    line([u + cos(a) * 44 * k, v + sin(a) * 44 * k], [u, v], 2, i % 3 ? DEEP : CYAN);
    jian(u, v, a + PI, max(20, (24 + chance(i, 14) * 12) * k));
  }
  lay(at);
  for (const [sword, goal, i] of flying) burst(at, ...goal, span(s, sword.go + FLY, sword.go + FLY + 0.34), 7, 34 * k, [ICE, CYAN, GOLD], 3, i);
  if (s > LET_GO + FLY && s < LAND) for (let i = 0; i < 2; i++) { const p = (s * 2.6 + i / 2) % 1; faded(at, 1 - p, () => ring(at, x, y, (12 + out(p) * 44) * k, 2, i ? DEEP : ICE)); }

  // Cự kiếm.
  const turn = 78; const foot = [x + 4 * k, floor + 7];
  const full = min((floor - at.h * (at.wide ? 0.07 : 0.02)) / (TIP + 4), (at.w * 0.3) / 36, 4.4);
  const [tx, ty] = [cos(turn * DEG), sin(turn * DEG)];
  const start = (foot[1] + 0.3 * floor) / ty - 0.5 * TIP * full; // lúc bắt đầu giáng, mũi còn cách chỗ cắm bao xa
  const fade = 1 - ease(s, 4.25, 4.7);
  if (s > 2.2 && s < FALL) {
    const [aside, high, way, size] = GREAT(s); const [c, d] = [cos(way * DEG), sin(way * DEG)];
    const mid = [mix(mix(x, at.w / 2, 0.5), foot[0] - tx * (start + full * TIP * 0.5), aside), high * floor]; const half = (TIP / 2) * full * size;
    const face = cos(ease(s, 2.2, 2.72) * TAU); // xoay quanh trục đứng lúc hiện hình
    for (let i = 0; i < 22; i++) { const p = span(s, 2.2 + chance(i, 31) * 0.25, 2.5 + chance(i, 31) * 0.3); if (p > 0 && p < 1) { const a = chance(i, 32) * TAU; const r = (1 - p) * 150 * k; faded(at, p, () => at.box(mid[0] + cos(a) * r, mid[1] + sin(a) * r, 3, 3, i % 3 ? CYAN : CREAM)); } } // linh khí tụ lại
    great(at, mid[0] + c * half, mid[1] + d * half, { size: full * size, turn: way, alpha: ease(s, 2.2, 2.42), wide: Math.abs(face) < 0.14 ? 0.14 : face, now: s });
  } else if (s >= FALL && fade > 0) {
    const p = span(s, FALL, LAND) ** 2.3; const way = turn + shake(s - LAND, 58, 4) * 2.4;
    const [c, d, gap] = [tx, ty, (1 - p) * start];
    const beam = 30 * k * far * ease(s, FALL + 0.04, LAND) * (1 - ease(s, LAND + 0.1, LAND + 0.7));
    if (beam > 0) for (const [wide, hex, light] of [[1, DEEP, 0.4], [0.5, ICE, 0.6]]) { begin(at); const w = beam * wide; poly([[foot[0] - c * 900 - w, foot[1] - d * 900], [foot[0] - c * 900 + w, foot[1] - d * 900], [foot[0] + w, foot[1]], [foot[0] - w, foot[1]]], hex); lay(at, { alpha: light, floor: floor + 4 }); }
    if (p > 0.03 && p < 1) for (let j = 3; j > 0; j--) great(at, foot[0] - c * (gap + j * 20 * k * p), foot[1] - d * (gap + j * 20 * k * p), { size: full, turn, alpha: 0.3 - j * 0.07, halo: 0, now: s });
    const where = s > LAND + 0.05 ? back : at; // cắm xuống rồi thì đứng sau con quái, đổi lớp lúc màn hình còn lóe sáng
    great(where, foot[0] - c * gap, foot[1] - d * gap, { size: full, turn: way, alpha: fade, now: s, floor: floor + 8 });
    if (p === 1) faded(where, fade, () => disc(where, foot[0], floor + 6, 22 * k, '#0d1236', 0.22));
  }

  // Nổ, kiếm cắm quanh, rồi tan thành linh khí.
  const hit = span(s, LAND, LONG);
  if (hit > 0) {
    for (let i = 0; i < 4; i++) { const p = span(hit, i * 0.08, 0.5 + i * 0.08); if (p > 0 && p < 1) oval(at, x, floor + 2, 24 + out(p) * 150 * k * far, 0.2, 4 * (1 - p) + 2.6, i % 2 ? CYAN : WHITE); }
    begin(at);
    for (let i = 0; i < 9; i++) {
      const from = Math.abs(i - 4); const spot = x + (i - 4) * 27 * k;
      if (!from || Math.abs(spot - home[0]) < 27 * k) continue; // chừa chỗ nhân vật đáp xuống
      const drop = span(s, LAND + 0.05 + from * 0.05, LAND + 0.2 + from * 0.05);
      if (drop > 0) jian(spot, mix(-60, floor - 15 * k + (i % 2) * 5, drop ** 2), PI / 2 + (4 - i) * 0.09 + shake(s - LAND - 0.2 - from * 0.05, 50, 6) * 0.12, 46 * max(0.7, k));
    }
    lay(at, { alpha: fade });
    spark(at, foot[0], floor, 1.35 * k, s, 1 - ease(hit, 0.3, 0.6));
    for (let i = 0; i < 40; i++) { const p = span(hit, chance(i, 21) * 0.4, 0.5 + chance(i, 21) * 0.5); if (p > 0 && p < 1) faded(at, 1 - p, () => at.box(x + (chance(i, 22) - 0.5) * 200 * k * far + sin(p * 6 + i) * 4, floor - p * 150 * k * far * (0.4 + chance(i, 23)), 2, 6, i % 3 ? CYAN : CREAM)); }
    burst(at, x, floor - 20 * k, hit, 56 + at.power * 2, 160 * k * far, [ICE, WHITE, CYAN, GOLD], 3);
    boom(at, x, floor - 24 * k, span(s, LAND, LAND + 0.75), 104 * k * far, [CYAN, ICE, WHITE]);
  }
  flash(at, span(s, LAND, LAND + 0.34), 0.85, ICE);
}

/** Hình nhỏ: cự kiếm chúc mũi xuống giữa vòng kiếm. */
function face(at) {
  sky(at, '#132a5e', '#132a5e');
  const [x, y] = [at.w / 2, at.h / 2];
  disc(at, x, y, 52, '#1b4488'); disc(at, x, y, 34, '#2a68b4');
  begin(at);
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU; jian(x + cos(a) * 44, y + sin(a) * 44, a, 36); }
  lay(at);
  great(at, x, at.h - 4, { size: 0.72, halo: 1 });
}

/** Xem js/skill-legend.js; phần tử cuối: kỹ năng có lớp sau lưng và dời được nhân vật. */
export const myriad = [LONG * 1000, LAND / LONG, draw, 1.7 / LONG, face, FINE, DENSE, true];
/** Những lúc kẻ địch giật mình vì mưa kiếm, tính bằng mili giây. */
export const STINGS = [2120, 2680];
