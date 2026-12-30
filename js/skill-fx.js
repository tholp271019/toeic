// Ba mươi kỹ năng đánh quái: hiệu ứng điểm ảnh của từng món slot 'skill' trong js/gear.js. Sát thương không đổi, chỉ khác hình.
// Mỗi kỹ năng là [mili giây, lúc trúng đích, hàm vẽ, lúc đẹp nhất để làm hình nhỏ]. Nét vẽ và `at` xem js/boss-fx.js.
import { SLASH, burst, cast, chance, clamp, mix, out, ring, stroke, volley } from './boss-fx.js';
import { play } from './sfx.js';

const [WHITE, INK] = ['#ffffff', '#0c0e1f'];
const FIRE = ['#8f2a1b', '#ff3b30', '#ff8a2a', '#ffd24a', '#fff3a8'];
const WATER = ['#123f8a', '#2a78d6', '#4fb4f2', '#a9e6ff', WHITE];
const ICE = ['#3f7fc4', '#7cc4f2', '#c4ecff', WHITE];
const SPARK = ['#4a3bb5', '#8f7bff', '#ffe45c', WHITE];
const WIND = ['#3fa89a', '#8fe6d2', '#dcfff4'];
const LEAF = ['#1f6b3a', '#3fa35a', '#7fd06a', '#d8f59a'];
const EARTH = ['#3f2a1e', '#6e4a30', '#a5764a', '#d9b27c'];
const STAR = ['#5a3fc0', '#b06bff', '#ff8fd6', '#ffe45c', WHITE];
const TAU = Math.PI * 2;
const FEET = 17; // từ tâm con quái xuống tới sàn, tính bằng ô

/* ---------- Nét vẽ dùng chung ---------- */

/** Phần của `t` nằm từ `a` tới `b`, đổi thành 0 tới 1. */
const span = (t, a, b) => clamp((t - a) / (b - a));
const floorOf = ({ to }) => to[1] + FEET;
function disc({ box }, x, y, r, color, flat = 1) {
  const tall = r * flat;
  for (let row = -Math.floor(tall); row <= tall; row++) { const wide = Math.sqrt(Math.max(0, 1 - (row / Math.max(tall, 1)) ** 2)) * r; box(x - wide, y + row, wide * 2, 1, color); }
}
/** Quả cầu nhiều lớp, màu ngoài cùng đứng trước. */
const orb = (at, x, y, r, colors) => colors.forEach((color, i) => disc(at, x, y, r * (1 - i / colors.length), color));
function oval({ box }, x, y, r, flat, size, color, turn = 0, gap = 1) {
  const n = Math.max(12, Math.round((r * 4.6) / size));
  for (let i = 0; i < n; i += gap) { const a = (i / n) * TAU + turn; box(x + Math.cos(a) * r - size / 2, y + Math.sin(a) * r * flat - size / 2, size, size, color); }
}
/** Hình từ các hàng chữ, mỗi chữ một màu trong `colors`, dấu chấm là trống. (x, y) là tâm. */
function sprite({ box }, rows, colors, x, y, size = 1) {
  const [left, top] = [x - (rows[0].length * size) / 2, y - (rows.length * size) / 2];
  const cut = (from, i) => Math.round(from + i * size); // mép ô làm tròn trước, để cỡ lẻ không hở khe
  rows.forEach((row, j) => [...row].forEach((key, i) => { const [a, b] = [cut(left, i), cut(top, j)]; if (key !== '.') box(a, b, cut(left, i + 1) - a, cut(top, j + 1) - b, colors[key]); }));
}
/** Phủ tối cả màn hình cho kỹ năng lớn. */
function shade({ pen, w, h }, alpha, color = '#0b0a24') {
  if (alpha <= 0) return;
  pen.globalAlpha = alpha;
  pen.fillStyle = color;
  pen.fillRect(0, 0, w, h);
  pen.globalAlpha = 1;
}
/** Tối dần lúc đầu, sáng lại lúc cuối. */
const dim = (at, t, most, color) => shade(at, most * Math.min(span(t, 0, 0.1), 1 - span(t, 0.78, 1)), color);
/** Lóe trắng cả màn hình trong chốc lát. */
const flash = (at, t, most = 0.7, color = WHITE) => { if (t > 0 && t < 1) shade(at, most * (1 - t), color); };
function boom(at, x, y, t, size, colors) {
  if (t <= 0 || t >= 1) return;
  if (t < 0.26) { disc(at, x, y, size * (0.2 + t * 1.2), colors[0]); disc(at, x, y, size * (0.13 + t * 0.9), WHITE); }
  ring(at, x, y, out(t) * size, Math.max(1, 5 * (1 - t)), colors[0]);
  burst(at, x, y, t, 10 + at.power * 2 + Math.round(size / 3), size, colors, 3, 4);
}
/** Ngọn lửa nhỏ, chân ở (x, y), cao `tall`. */
function flame({ box }, x, y, tall, beat, colors = FIRE) {
  for (let i = 0; i < 4; i++) {
    const high = tall * (1 - i * 0.22);
    const wide = Math.max(1, tall * 0.55 * (1 - i * 0.24));
    for (let row = 0; row < high; row += 2) { const k = row / high; const w = wide * Math.sin((0.25 + k * 0.75) * Math.PI); box(x - w / 2 + Math.sin(beat + row * 0.5) * k * 2, y - row - 2, w + 1, 2, colors[Math.min(i + 1, colors.length - 1)]); }
  }
}
/** Tia sét gãy khúc. */
function bolt(at, x0, y0, x1, y1, seed, size, color, bend = 14) {
  const n = 7;
  let [px, py] = [x0, y0];
  const points = [];
  for (let i = 1; i <= n; i++) { const off = i === n ? 0 : (chance(i, seed) - 0.5) * bend; const next = [mix(x0, x1, i / n) + off, mix(y0, y1, i / n) + off * 0.3]; points.push([px, py, ...next]); [px, py] = next; }
  for (const p of points) stroke(at, ...p, size + 3, color);
  for (const p of points) stroke(at, ...p, Math.max(1, size - 1), WHITE);
}
/** Điểm trên đường bay từ nhân vật tới quái. */
const along = ({ from, to }, k, lift = 0) => [mix(from[0], to[0], k), mix(from[1], to[1], k) - Math.sin(k * Math.PI) * lift];

const STAR_ROWS = ['...s...', '..sss..', 'sssssss', '.sssss.', '..sss..', '.ss.ss.', '.s...s.'];
const DRAGON = [
  '.hh...hh........', '..hh...hh.......', '...hhmmmhhm.....', '..mmmmmmmmmm....', 'mmmmmmmwwkmmmm..', 'mmmmmmmwwkmmmmmm', 'gmmmmmmmmmmmmnmm', 'ggmmmmmmmmmmmmmm', '.ggmmmmmtwtwtwt.', '..ggmmmoooooo...', '...ggmmmmtwtwt..', '....ggmmmmmmm...'];
const WHALE = [
  'bb..........bbbbbb......', 'bbbb......bbbbbbbbbbb...', '.bbbb...bbbbbbbbbbbbbb..', '..bbbbbbbbbllbbbbbbbbbb.', '...bbbbbbbbbbbbbbbbwkbbb', '..bbbbbbbbbbbbbbbbbkkbbb', '.bbbb.bbbbbbbbbbbbbbbbbb', 'bbbb...bbbbbbbbddddddddd', 'bb......wbbbbbwwwwwwwww.', '..........wbbdwwwwwww...', '...........bbbd.........', '............bbb.........'];
const EAGLE = [
  'y.........................y', 'yy.......................yy', 'yyy.........www.........yyy', 'yyyy.......wwwww.......yyyy', 'yyyyy......wkwkw......yyyyy', 'yyyyyyy....wwoww....yyyyyyy', '.yyyyyyyy..wwoww..yyyyyyyy.', '.dyyyyyyyyyyyoyyyyyyyyyyyd.', '..dyyyyyyyyyyyyyyyyyyyyyd..', '..d.dyyyyyydyyydyyyyyyd.d..', '....d.dyyyydyyydyyyyd.d....', '......d.dyyydydyyyd.d......', '..........dyyyyyd..........', '.........oo.ddd.oo.........', '.........o.ddddd.o.........', '..........wwwwwww..........'];

/* ---------- Lửa ---------- */

const BLAZE = {
  'blaze-ball': [660, 0.46, (at, t) => {
    const k = span(t, 0, 0.46);
    if (k < 1) {
      for (let j = 7; j > 0; j--) { const [x, y] = along(at, Math.max(0, k - j * 0.045), 12); disc(at, x, y, 7 - j * 0.7, FIRE[j > 4 ? 0 : j > 2 ? 1 : 2]); }
      orb(at, ...along(at, k, 12), 8, FIRE.slice(1));
    }
    boom(at, ...at.to, span(t, 0.46, 1), 26, FIRE.slice(1));
  }, 0.4],
  'blaze-ring': [780, 0.36, (at, t) => {
    const [x, y] = [at.to[0], floorOf(at)];
    const [k, fade] = [span(t, 0, 0.36), span(t, 0.62, 1)];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + t * 2.4;
      if (i / 14 > k) continue;
      flame(at, x + Math.cos(a) * 21, y + Math.sin(a) * 6, (13 + chance(i, 2) * 7) * (1 - fade), t * 30 + i);
    }
    burst(at, ...at.to, span(t, 0.36, 1), 16 + at.power * 2, 24, FIRE.slice(1), 3);
  }, 0.5],
  'blaze-pillar': [840, 0.32, (at, t) => {
    const [x, y] = [at.to[0], floorOf(at)];
    oval(at, x, y, 18 * span(t, 0, 0.2), 0.3, 3, FIRE[3], t * 6);
    const [rise, thin] = [span(t, 0.16, 0.34), 1 - span(t, 0.66, 1)];
    if (rise <= 0) return;
    const high = rise * 74;
    FIRE.forEach((color, i) => {
      for (let row = 0; row < high; row += 2) { const w = (15 - i * 3.2) * thin * (1 - (row / 74) * 0.35) + Math.sin(row * 0.4 - t * 60 + i) * 1.6; if (w > 0) at.box(x - w, y - row - 2, w * 2, 2, color); }
    });
    for (let i = 0; i < 16; i++) { const k = (t * 2.2 + chance(i, 3)) % 1; at.box(x + (chance(i, 4) - 0.5) * 44, y - k * 70, 2, 3, FIRE[2 + (i % 3)]); }
    burst(at, x, y, span(t, 0.3, 1), 16 + at.power * 2, 30, FIRE.slice(1), 4);
  }, 0.5],
  'blaze-lava': [920, 0.36, (at, t) => {
    const [x, y] = [at.to[0], floorOf(at)];
    const [wide, fade] = [span(t, 0, 0.26) * 25, 1 - span(t, 0.75, 1)];
    disc(at, x, y, wide * fade, FIRE[0], 0.28);
    disc(at, x, y, wide * fade * 0.8, FIRE[1], 0.24);
    disc(at, x, y, wide * fade * 0.55, FIRE[3], 0.2);
    for (let i = 0; i < 15 + at.power; i++) {
      const k = span(t, 0.2 + chance(i, 2) * 0.24, 0.62 + chance(i, 2) * 0.3);
      if (k <= 0 || k >= 1) continue;
      const side = (chance(i, 5) - 0.5) * 66;
      const [a, b] = [x + side * k, y - Math.sin(k * Math.PI) * (30 + chance(i, 6) * 36)];
      disc(at, a, b, 4.6, FIRE[1]); disc(at, a, b, 3, FIRE[2 + (i % 2)]);
    }
    burst(at, ...at.to, span(t, 0.36, 0.9), 14, 26, FIRE.slice(2), 3);
  }, 0.52],
  'blaze-rocks': [1080, 0.32, (at, t) => {
    dim(at, t, 0.34, '#2a0b12');
    const y = floorOf(at);
    for (let i = 0; i < 9; i++) {
      const [start, x] = [i * 0.055, at.to[0] + (i ? (chance(i, 3) - 0.5) * 84 : 0)];
      const k = span(t, start, start + 0.32);
      const spot = (p) => [x - (1 - p) * 62, y - (1 - p) * 118];
      const r = i % 3 ? 5 : 8;
      if (k > 0 && k < 1) {
        for (let j = 9; j > 0; j--) disc(at, ...spot(Math.max(0, k - j * 0.035)), r * (1 - j * 0.08), FIRE[j > 6 ? 0 : j > 3 ? 1 : 2]);
        disc(at, ...spot(k), r, EARTH[0]); disc(at, spot(k)[0] - 1, spot(k)[1] - 1, r * 0.6, EARTH[2]);
      }
      boom(at, x, y, span(t, start + 0.32, start + 0.62), r * 3.4, FIRE.slice(1));
    }
  }, 0.42],
  'blaze-dragon': [1400, 0.34, (at, t) => {
    dim(at, t, 0.62, '#1d0710');
    const [x, y] = at.to;
    // Bay từ nhân vật tới quái, quấn quanh hai vòng rồi vút lên.
    const path = (k) => {
      if (k < 0.34) { const p = k / 0.34; return [mix(at.from[0], x - 26, p), mix(at.from[1], y, p) - Math.sin(p * Math.PI) * 26]; }
      const p = (k - 0.34) / 0.5;
      const a = Math.PI + p * TAU * 1.5;
      return [x + Math.cos(a) * 26, y + Math.sin(a) * 15 - Math.max(0, p - 0.7) * 190];
    };
    const k = t * 0.98;
    for (let j = 26; j > 0; j--) {
      const p = k - j * 0.0125;
      if (p <= 0) continue;
      const [a, b] = path(p);
      const r = 7.5 * (1 - j / 34);
      disc(at, a, b, r + 1.5, FIRE[1]); disc(at, a, b, r, FIRE[2]); disc(at, a, b - 1, r * 0.5, FIRE[3]);
      if (j % 4 === 0) flame(at, a, b - r + 2, 8, t * 40 + j);
    }
    if (k < 0.9) sprite(at, DRAGON, { h: '#fff3a8', m: '#ff5a2a', g: '#c22a1d', w: WHITE, k: INK, n: '#8f2a1b', t: '#ffb0a0', o: '#5a0f16' }, ...path(k), 1.8);
    flash(at, span(t, 0.34, 0.46), 0.5, FIRE[3]);
    for (let i = 0; i < 4; i++) boom(at, x + (chance(i, 2) - 0.5) * 34, y + (chance(i, 3) - 0.5) * 28, span(t, 0.34 + i * 0.12, 0.62 + i * 0.12), 34, FIRE.slice(1));
  }, 0.72],
};

/* ---------- Nước và băng ---------- */

const TIDE = {
  'tide-drops': [680, 0.42, (at, t) => volley(at, t, 5, { spread: 16, lift: 14, land: 0.56, gap: 0.3, colors: WATER.slice(1) }, (x, y) => {
    disc(at, x, y, 4.6, WATER[1]); disc(at, x + 1, y - 1, 2.8, WATER[2]); at.box(x - 8, y, 5, 2, WATER[1]); at.box(x + 1, y - 3, 2, 2, WHITE);
  }), 0.34],
  'tide-snowball': [680, 0.46, (at, t) => {
    const k = span(t, 0, 0.46);
    if (k < 1) {
      const [x, y] = along(at, k, 26);
      const r = 5 + k * 6;
      for (let i = 0; i < 8; i++) { const [a, b] = along(at, Math.max(0, k - 0.05 - i * 0.05), 26); at.box(a + (chance(i, 2) - 0.5) * 9, b + (chance(i, 3) - 0.5) * 9, 2, 2, ICE[2]); }
      disc(at, x, y, r + 1, ICE[1]); disc(at, x, y, r, '#eaf7ff'); disc(at, x - r * 0.3, y - r * 0.3, r * 0.5, WHITE);
      at.box(x + Math.cos(k * 12) * r * 0.5, y + Math.sin(k * 12) * r * 0.5, 2, 2, ICE[1]);
    }
    boom(at, ...at.to, span(t, 0.46, 1), 28, [WHITE, ICE[2], ICE[1]]);
  }, 0.4],
  'tide-spikes': [820, 0.32, (at, t) => {
    const [x, y] = [at.to[0], floorOf(at)];
    const gone = span(t, 0.7, 1);
    [[-24, 20], [22, 22], [-13, 32], [12, 36], [0, 46]].forEach(([dx, tall], i) => {
      const high = tall * out(span(t, 0.05 + i * 0.055, 0.22 + i * 0.055)) * (1 - gone);
      for (let row = 0; row < high; row++) { const w = 6.5 * (1 - row / high) + 0.6; const lean = dx * 0.012 * row; at.box(x + dx + lean - w, y - row, w * 2, 1, ICE[0]); at.box(x + dx + lean - w + 1, y - row, w * 0.9, 1, ICE[2]); at.box(x + dx + lean + w * 0.1, y - row, w * 0.5, 1, ICE[1]); }
    });
    oval(at, x, y, 30 * span(t, 0, 0.3), 0.22, 2, ICE[2], 0, 2);
    burst(at, x, y - 14, span(t, 0.32, 0.8), 18 + at.power * 2, 30, ICE, 3);
    burst(at, x, y - 20, gone, 24, 34, ICE, 4, 7);
  }, 0.55],
  'tide-pool': [960, 0.3, (at, t) => {
    const [x, y] = [at.to[0], floorOf(at)];
    const [k, fade] = [out(span(t, 0, 0.3)), 1 - span(t, 0.72, 1)];
    for (let layer = 0; layer < 9; layer++) {
      const r = (30 - layer * 1.4 * (1 - layer * 0.05)) * k * fade * (0.55 + layer * 0.055);
      const high = y - layer * 5.2 * k;
      oval(at, x + Math.sin(t * 14 + layer * 0.7) * 2, high, r, 0.28, 4, WATER[layer % 3], t * 16 + layer);
      for (let i = 0; i < 4; i++) { const a = t * 18 + layer * 0.8 + i * (TAU / 4); at.box(x + Math.cos(a) * r, high + Math.sin(a) * r * 0.28, 4, 2, i % 2 ? WHITE : WATER[3]); }
    }
    burst(at, x, y - 22, span(t, 0.3, 0.95), 18 + at.power * 2, 36, WATER.slice(2), 3);
  }, 0.5],
  'tide-wave': [1150, 0.42, (at, t) => {
    dim(at, t, 0.3, '#06183a');
    const y = floorOf(at) + 4;
    const front = mix(-24, at.w + 34, span(t, 0, 0.84));
    for (let x = 0; x < Math.min(at.w, front); x += 2) {
      const back = front - x; // cách đầu sóng bao xa
      const high = back < 16 ? 26 + back * 2 : Math.max(0, 58 - (back - 16) * 0.72);
      if (high <= 0) continue;
      const top = y - high + Math.sin(x * 0.18 + t * 20) * 2;
      [WATER[2], WATER[1], WATER[0]].forEach((color, i) => at.box(x, top + i * high * 0.24, 2, Math.max(0, y - top - i * high * 0.24), color));
      at.box(x, top - 2, 2, 5, WHITE);
      if ((x >> 1) % 5 === 0) at.box(x, top + 9 + chance(x, 2) * high * 0.5, 4, 2, WATER[3]);
    }
    for (let i = 0; i < 22; i++) { const a = -Math.PI * 0.75 + (i / 21) * Math.PI * 1.35; const [cx, cy] = [front - 8, y - 46]; disc(at, cx + Math.cos(a) * 13, cy + Math.sin(a) * 12, 4.5 * (1 - i / 34), WATER[2]); at.box(cx + Math.cos(a) * 15 - 2, cy + Math.sin(a) * 14 - 2, 4, 4, i % 4 ? WHITE : WATER[3]); } // ngọn sóng cuộn
    for (let i = 0; i < 22; i++) at.box(front - 4 + chance(i, Math.floor(t * 30)) * 20, y - 62 + chance(i, 3) * 40, 2, 2, i % 2 ? WHITE : WATER[3]);
    burst(at, ...at.to, span(t, 0.42, 0.9), 20 + at.power * 2, 38, WATER.slice(2), 4);
  }, 0.44],
  'tide-whale': [1450, 0.36, (at, t) => {
    dim(at, t, 0.58, '#04122e');
    const [x, y] = [at.to[0], floorOf(at)];
    const sea = span(t, 0, 0.14) * (1 - span(t, 0.82, 1));
    const k = span(t, 0.06, 0.36);
    if (k > 0 && k < 1) {
      const [a, b] = [mix(-34, x, k), mix(y + 10, y - 16, k) - Math.sin(k * Math.PI) * Math.min(62, y - 19)];
      sprite(at, WHALE, { b: '#2f6fd0', l: '#6fb0f5', d: '#173f86', w: '#e4f4ff', k: INK }, a, b, 2.6);
      for (let i = 0; i < 12; i++) at.box(a - 30 - i * 3, b + (chance(i, 2) - 0.5) * 26 + i, 3, 3, WATER[2 + (i % 3)]);
    }
    const hit = span(t, 0.36, 1);
    if (hit > 0) { // hai cánh nước dựng lên hai bên
      for (let i = 0; i < 40; i++) {
        const side = i % 2 ? 1 : -1;
        const p = clamp(hit * 1.5 - chance(i, 4) * 0.35);
        if (p <= 0 || p >= 1) continue;
        disc(at, x + side * (6 + p * (18 + chance(i, 5) * 46)), y - Math.sin(p * Math.PI) * (34 + chance(i, 6) * 66), 4.5 * (1 - p * 0.5), WATER[1 + (i % 4)]);
      }
      if (hit < 0.55) sprite(at, WHALE.slice(0, Math.max(1, Math.round(12 * (1 - hit / 0.55)))), { b: '#2f6fd0', l: '#6fb0f5', d: '#173f86', w: '#e4f4ff', k: INK }, x, y - 16 + hit * 22, 2.6);
      for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.14, 0.6 + i * 0.14); if (p > 0 && p < 1) oval(at, x, y, p * 74, 0.2, 3, i % 2 ? WHITE : WATER[3], 0); }
    }
    for (let px = 0; px < at.w && sea > 0; px += 2) { const top = y + 4 - sea * 7 + Math.sin(px * 0.16 + t * 22) * 2; at.box(px, top, 2, y + 12 - top, WATER[1]); at.box(px, top, 2, 2, WATER[3]); }
    flash(at, span(t, 0.36, 0.46), 0.45, WATER[3]);
  }, 0.34],
};

/* ---------- Sấm và gió ---------- */

const STORM = {
  'storm-bolt': [560, 0.14, (at, t) => {
    const [x, y] = at.to;
    if (t < 0.14) { at.box(x - 5, 0, 10, 3, SPARK[2]); return; }
    if (t < 0.6 && Math.floor((t - 0.14) * 26) % 4 !== 3) { bolt(at, x - 14, 0, x, y, 3 + Math.floor(t * 9), 4, SPARK[2]); bolt(at, x - 6, y * 0.55, x + 22, y * 0.8, 8, 1, SPARK[1], 8); }
    flash(at, span(t, 0.14, 0.3), 0.35);
    boom(at, x, y, span(t, 0.14, 1), 26, [SPARK[2], WHITE, SPARK[1]]);
  }, 0.36],
  'storm-blade': [660, 0.42, (at, t) => {
    for (let i = 0; i < 3; i++) {
      const k = span(t, i * 0.1, 0.42 + i * 0.1);
      const [x, y] = along(at, k, i === 1 ? 14 : -6);
      if (k > 0 && k < 1) for (let s = -9; s <= 9; s++) { // lưỡi liềm
        const bend = Math.sqrt(1 - (s / 10) ** 2) * 9;
        at.box(x + bend - 7, y + s * 1.3, 7 - Math.abs(s) * 0.5, 2, WIND[0]); at.box(x + bend - 4, y + s * 1.3, 5 - Math.abs(s) * 0.4, 2, WIND[2]);
        if (s % 4 === 0) at.box(x - 16 - i * 2, y + s * 1.3, 12, 1, WIND[1]);
      }
      const p = span(t, 0.42 + i * 0.1, 0.8 + i * 0.1);
      if (p > 0 && p < 1) stroke(at, at.to[0] - 20 * (1 - p), at.to[1] + (i - 1) * 9 + 9, at.to[0] + 20, at.to[1] + (i - 1) * 9 - 9, 5 * (1 - p), i % 2 ? WIND[2] : WIND[1]);
    }
    burst(at, ...at.to, span(t, 0.42, 1), 14 + at.power * 2, 28, WIND, 3);
  }, 0.4],
  'storm-twister': [1020, 0.36, (at, t) => {
    const y = floorOf(at);
    const x = mix(at.from[0], at.to[0], out(span(t, 0, 0.36)));
    const size = Math.min(span(t, 0, 0.2), 1 - span(t, 0.82, 1));
    for (let row = 0; row < 15; row++) {
      const r = (4 + row * 1.9) * size;
      const [cx, cy] = [x + Math.sin(t * 20 + row * 0.5) * (1 + row * 0.35), y - row * 4.2 * size];
      disc(at, cx, cy, r, row % 2 ? '#7fb8c0' : '#a9d6d6', 0.3);
      oval(at, cx, cy, r, 0.3, 2, WHITE, t * 24 + row, 3);
    }
    for (let i = 0; i < 14; i++) { const a = t * 17 + i * 1.7; const row = (i * 5) % 14; const r = (9 + row * 2.1) * size; at.box(x + Math.cos(a) * r, y - row * 4.2 + Math.sin(a) * r * 0.3, 3, 3, i % 3 ? LEAF[2] : EARTH[2]); }
    burst(at, ...at.to, span(t, 0.36, 0.9), 14 + at.power * 2, 32, WIND, 3);
  }, 0.5],
  'storm-orb': [880, 0.4, (at, t) => {
    const k = span(t, 0, 0.4);
    const [x, y] = k < 1 ? along(at, k, 8) : at.to;
    const r = k < 1 ? 5 + k * 5 : 10 * (1 - span(t, 0.62, 0.85));
    if (r > 0) {
      orb(at, x, y, r, ['#4a3bb5', '#8f7bff', '#c9f0ff', WHITE]);
      for (let i = 0; i < 4; i++) { const a = chance(i, Math.floor(t * 24)) * TAU; bolt(at, x, y, x + Math.cos(a) * (r + 9), y + Math.sin(a) * (r + 9), i + Math.floor(t * 20), 1, '#8f7bff', 6); }
    }
    if (t > 0.4 && t < 0.84) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + Math.floor(t * 18) * 0.5; bolt(at, ...at.to, at.to[0] + Math.cos(a) * 32, at.to[1] + Math.sin(a) * 25, i + Math.floor(t * 18), 2, i % 2 ? '#7fd8ff' : '#8f7bff', 12); }
    burst(at, ...at.to, span(t, 0.4, 1), 14 + at.power * 2, 30, ['#7fd8ff', WHITE, '#8f7bff'], 3);
  }, 0.55],
  'storm-cloud': [1200, 0.3, (at, t) => {
    dim(at, t, 0.45);
    const [x, y] = [at.to[0], floorOf(at)];
    const sky = Math.max(12, at.to[1] - 48);
    const grow = out(span(t, 0, 0.24)) * (1 - span(t, 0.86, 1));
    const lit = [0.3, 0.42, 0.52, 0.64, 0.74].findIndex((s) => t > s && t < s + 0.09);
    if (lit >= 0) { const to = x + [0, -22, 18, -8, 6][lit]; bolt(at, to + (lit % 2 ? 9 : -9), sky + 4, to, y, lit * 3 + 2, 4, SPARK[2], 16); boom(at, to, y, span(t, [0.3, 0.42, 0.52, 0.64, 0.74][lit], [0.3, 0.42, 0.52, 0.64, 0.74][lit] + 0.13), 22, [SPARK[2], WHITE]); }
    for (const [dx, dy, r] of [[-26, 3, 11], [26, 3, 12], [-12, -5, 14], [12, -4, 15], [0, 4, 14]]) disc(at, x + dx * grow, sky + dy + 2, r * grow, lit >= 0 ? '#6b62a8' : '#3a3560', 0.75);
    for (const [dx, dy, r] of [[-26, 0, 9], [25, 0, 10], [-12, -8, 11], [12, -7, 12]]) disc(at, x + dx * grow, sky + dy, r * grow, lit >= 0 ? '#b9b0ee' : '#5b558c', 0.7);
    for (let i = 0; i < 26 && t > 0.2 && t < 0.9; i++) { const k = (t * 5 + chance(i, 2)) % 1; at.box(x + (chance(i, 3) - 0.5) * 76 - k * 5, mix(sky + 8, y, k), 1, 5, '#8fb4e8'); }
    flash(at, span(t, 0.3, 0.38), 0.45); flash(at, span(t, 0.64, 0.7), 0.3);
  }, 0.33],
  'storm-eagle': [1350, 0.36, (at, t) => {
    dim(at, t, 0.6);
    const [x, y] = at.to;
    const k = span(t, 0.06, 0.36);
    const spot = (p) => [mix(at.from[0] - 10, x, p), mix(y - 84, y - 8, p ** 1.5)];
    if (k > 0 && k < 1) {
      for (let j = 10; j > 0; j--) for (const wing of [-26, 0, 26]) { const [a, b] = spot(Math.max(0, k - j * 0.03)); at.box(a + wing, b - (wing ? 14 : 0), 4, 6, j > 6 ? SPARK[0] : j > 3 ? SPARK[1] : SPARK[2]); }
      for (let i = 0; i < 3; i++) { const [a, b] = spot(k); bolt(at, a, b - 8, a - 34 + i * 34, b - 36 + chance(i, Math.floor(t * 30)) * 16, i + Math.floor(t * 30), 1, SPARK[1], 10); }
      sprite(at, EAGLE, { w: WHITE, y: Math.floor(t * 40) % 2 ? '#ffd24a' : '#ffe98a', d: '#c9811f', k: INK, o: '#ff6a2a' }, ...spot(k), 2.4);
    }
    const hit = span(t, 0.36, 1);
    if (hit > 0) {
      if (hit < 0.6) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; const r = 26 + out(hit) * 34; bolt(at, x, y, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, i + Math.floor(t * 20) * 2, 3 * (1 - hit), i % 2 ? SPARK[1] : SPARK[2], 14); }
      for (let i = 0; i < 16; i++) { const p = span(hit, chance(i, 6) * 0.25, 1); if (p > 0 && p < 1) { const [a, b] = [x + (chance(i, 7) - 0.5) * 100 + Math.sin(p * 9 + i) * 5, y - 46 * out(p) * chance(i, 8) + p * p * 40]; stroke(at, a, b, a + 7, b - 4, 3, i % 3 ? SPARK[2] : WHITE); } } // lông vũ rơi
      boom(at, x, y, hit, 44, [SPARK[2], WHITE, SPARK[1]]);
    }
    flash(at, span(t, 0.36, 0.47), 0.6);
  }, 0.35],
};

/* ---------- Đất và cây ---------- */

const GROVE = {
  'grove-leaves': [740, 0.42, (at, t) => volley(at, t, 9, { spread: 26, lift: 18, land: 0.58, gap: 0.36, colors: LEAF.slice(1) }, (x, y, i, k) => {
    const a = k * 16 + i;
    const [dx, dy] = [Math.cos(a) * 5, Math.sin(a) * 5];
    stroke(at, x - dx, y - dy, x + dx, y + dy, 4, LEAF[i % 2 ? 1 : 2]); stroke(at, x - dx * 0.7, y - dy * 0.7, x + dx * 0.7, y + dy * 0.7, 1, LEAF[3]);
  }), 0.36],
  'grove-stones': [720, 0.42, (at, t) => volley(at, t, 4, { spread: 18, lift: 34, land: 0.56, gap: 0.3, colors: [EARTH[3], EARTH[2], '#c9ced8'] }, (x, y, i) => {
    const r = 4.5 + (i % 2) * 1.5;
    disc(at, x, y, r + 1, INK); disc(at, x, y, r, '#8d93a6'); disc(at, x - 1, y - 1, r * 0.55, '#c9ced8');
  }), 0.36],
  'grove-vines': [960, 0.34, (at, t) => {
    const [x, y] = [at.to[0], floorOf(at)];
    const [k, fade] = [out(span(t, 0, 0.36)), span(t, 0.76, 1)];
    for (let v = 0; v < 5; v++) {
      const dx = (v - 2) * 11;
      const high = (38 + (v % 2) * 8) * k * (1 - fade);
      for (let row = 0; row < high; row += 2) {
        const p = row / 46;
        const cx = x + dx * (1 - p * 0.55) + Math.sin(row * 0.22 + v * 2) * 5 * p;
        at.box(cx - 2, y - row, 5, 3, LEAF[0]); at.box(cx - 1, y - row, 2, 3, LEAF[1]);
        if (row % 12 === v * 2 % 12) { const s = v % 2 ? 1 : -1; at.box(cx + s * 3, y - row - 2, 5 * s < 0 ? 5 : 5, 3, LEAF[2]); at.box(cx + s * 4, y - row - 3, 3, 2, LEAF[3]); }
      }
    }
    for (let i = 0; i < 2; i++) if (t > 0.34 && !fade) oval(at, x, y - 14 - i * 13, 17 - span(t, 0.34, 0.5) * 3, 0.3, 4, LEAF[i], 0); // siết lại
    burst(at, x, y - 18, span(t, 0.36, 0.95), 16 + at.power * 2, 30, LEAF.slice(1), 3);
  }, 0.5],
  'grove-mushroom': [920, 0.42, (at, t) => {
    const [x, y] = [at.to[0], floorOf(at)];
    const k = span(t, 0, 0.4);
    const size = t < 0.42 ? out(k) * (1 + Math.sin(k * 20) * 0.06) : 0;
    if (size > 0) {
      const top = y - 24 * size;
      at.box(x - 6 * size, top, 12 * size, 24 * size, '#f2e3c6'); at.box(x + 2 * size, top, 4 * size, 24 * size, '#d6bf96');
      for (let row = 0; row < 18 * size; row++) { const w = Math.sqrt(1 - (row / (18 * size)) ** 2) * 24 * size; at.box(x - w, top - row, w * 2, 1, row > 12 * size ? '#ff6b5e' : '#e03a3a'); }
      for (const [dx, dy, r] of [[-12, 6, 3.4], [2, 11, 4], [13, 5, 3]]) disc(at, x + dx * size, top - dy * size, r * size, WHITE);
    }
    const pop = span(t, 0.42, 1);
    if (pop > 0 && pop < 1) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const d = out(pop) * (26 + chance(i, 2) * 14); disc(at, x + Math.cos(a) * d, y - 24 + Math.sin(a) * d * 0.8, 8 * (1 - pop) + 1, ['#f7a8d0', '#c98af0', '#ffe0a0'][i % 3]); }
    boom(at, x, y - 22, pop, 34, ['#ff8fb8', WHITE, '#ffe0a0', '#c98af0']);
  }, 0.36],
  'grove-quake': [1080, 0.32, (at, t) => {
    dim(at, t, 0.26, '#1e120a');
    const [x, y] = [at.to[0], floorOf(at)];
    const reach = span(t, 0, 0.3);
    const fade = 1 - span(t, 0.76, 1);
    let [px, py] = [at.from[0], y];
    for (let i = 1; i <= 12 && i / 12 <= reach + 0.01; i++) { const nx = mix(at.from[0], x, i / 12); const ny = y + (i % 2 ? 4 : -2); stroke(at, px, py, nx, ny, 5 * fade, INK); stroke(at, px, py, nx, ny, 2 * fade, FIRE[2]); [px, py] = [nx, ny]; }
    [[-34, 17, 8], [33, 20, 9], [-19, 31, 10], [18, 34, 10], [0, 44, 12]].forEach(([dx, tall, half], i) => { // các phiến đá trồi lên, mặt trên vát
      const from = 0.24 + (4 - i) * 0.025;
      const high = tall * out(span(t, from, from + 0.13)) * fade;
      for (let col = -half; col < half; col++) {
        const top = high - (i % 2 ? half - col : col + half) * 0.8 - (chance(col, i) > 0.7 ? 2 : 0);
        if (top <= 0) continue;
        const cx = x + dx + col;
        at.box(cx, y + 5 - top, 1, top, col < -half + 2 || col > half - 3 ? '#2f2833' : col < half * 0.25 ? '#8a7a80' : '#5f5360');
        at.box(cx, y + 5 - top, 1, 4, i % 2 ? LEAF[1] : EARTH[3]);
      }
      for (let k = 0; k < 3; k++) at.box(x + dx - half * 0.5 + k * 3, y - high * (0.25 + k * 0.17), 5, 1, '#2f2833');
    });
    for (let i = 0; i < 16; i++) { const p = span(t, 0.3 + chance(i, 5) * 0.2, 0.9); if (p > 0 && p < 1) { const s = 4.5 * (1 - p) + 1; at.box(x + (chance(i, 3) - 0.5) * 90 * (0.5 + p * 0.5), y - Math.sin(p * Math.PI) * (30 + chance(i, 4) * 40), s, s, EARTH[1 + (i % 3)]); } }
    burst(at, x, y - 12, span(t, 0.32, 0.9), 16 + at.power * 2, 38, [EARTH[3], EARTH[2], WHITE], 4);
  }, 0.52],
  'grove-fist': [1400, 0.32, (at, t) => {
    dim(at, t, 0.55, '#07190f');
    const [x, y] = [at.to[0], floorOf(at)];
    const fall = span(t, 0.1, 0.32) ** 2;
    const up = span(t, 0.74, 0.95);
    const low = mix(-10, y, fall) - up * (y + 40); // mặt dưới của nắm đấm
    if (t < 0.12) oval(at, x, y, 34 * span(t, 0, 0.12), 0.24, 3, LEAF[2], t * 9);
    if (t > 0.08) {
      const { box } = at;
      box(x - 13, 0, 26, Math.max(0, low - 28), INK); box(x - 11, 0, 22, Math.max(0, low - 28), EARTH[1]); box(x - 11, 0, 6, Math.max(0, low - 28), EARTH[2]);
      for (let b = low - 40; b > 0; b -= 13) { box(x - 13, b, 26, 4, LEAF[1]); box(x - 9, b - 2, 8, 3, LEAF[2]); }
      box(x - 23, low - 32, 46, 32, INK); box(x - 21, low - 30, 42, 28, EARTH[1]); box(x - 21, low - 30, 42, 8, EARTH[2]);
      for (let i = 0; i < 4; i++) { box(x - 21 + i * 11, low - 15, 9, 13, EARTH[2]); box(x - 21 + i * 11, low - 15, 9, 3, EARTH[3]); box(x - 12 + i * 11, low - 15, 2, 13, EARTH[0]); }
      box(x - 27, low - 26, 7, 15, EARTH[1]); box(x - 27, low - 26, 7, 4, EARTH[3]);
      for (let i = 0; i < 9; i++) box(x - 22 + i * 5, low - 33 - (i % 2) * 2, 6, 5, LEAF[1 + (i % 2)]); // rêu
      box(x - 5, low - 27, 10, 6, LEAF[3]); box(x - 3, low - 25, 6, 2, WHITE); // ấn cổ phát sáng
    }
    const hit = span(t, 0.32, 1);
    for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.1, 0.55 + i * 0.1); if (p > 0 && p < 1) oval(at, x, y, 20 + out(p) * 62, 0.22, 5 * (1 - p) + 1, i % 2 ? WHITE : LEAF[2]); }
    for (let i = 0; i < 11 && hit > 0; i++) { // cây và hoa mọc lên quanh chỗ đấm
      const [dx, high] = [(i - 5) * 12, (12 + chance(i, 2) * 14) * out(span(hit, 0.16 + chance(i, 3) * 0.2, 0.55)) * (1 - span(hit, 0.85, 1))];
      if (high < 1) continue;
      at.box(x + dx, y - high, 2, high, LEAF[1]);
      disc(at, x + dx + 1, y - high, 4, ['#ff8fb8', '#ffe45c', WHITE][i % 3]); at.box(x + dx, y - high - 1, 2, 2, '#ff8a2a');
    }
    burst(at, x, y - 6, hit, 30 + at.power * 2, 60, [LEAF[2], LEAF[3], EARTH[3], WHITE], 5);
    flash(at, span(t, 0.32, 0.42), 0.45, LEAF[3]);
  }, 0.31],
};

/* ---------- Ánh sáng ---------- */

function sword({ box }, x, tip, size = 1) {
  const len = 24 * size;
  box(x - 3, tip - len, 6, len - 3, '#ffd24a'); box(x - 2, tip - len, 4, len, '#fff6c8'); box(x - 1, tip - len, 1, len - 1, WHITE);
  box(x - 7, tip - len - 3, 14, 3, '#e09a2a'); box(x - 1.5, tip - len - 10, 3, 7, '#8f5bd6'); box(x - 2, tip - len - 12, 4, 3, '#ffd24a');
}
const COSMOS = {
  'cosmos-stars': [740, 0.42, (at, t) => volley(at, t, 7, { spread: 26, lift: 22, land: 0.58, gap: 0.36, colors: STAR.slice(2) }, (x, y, i, k) => {
    for (let j = 1; j < 5; j++) at.box(x - j * 5, y + j * 1.5, 4 - j * 0.6, 2, STAR[1 + (j % 3)]);
    sprite(at, STAR_ROWS, { s: i % 2 ? '#ffe45c' : '#ff9fe0' }, x, y + Math.sin(k * 20) * 1, 1.6);
  }), 0.36],
  'cosmos-laser': [600, 0.24, (at, t) => {
    const k = span(t, 0.12, 0.24);
    if (t < 0.12) return orb(at, ...at.from, 9 * (t / 0.12), ['#ff5fd0', WHITE]);
    const wide = 7 * (1 - span(t, 0.66, 0.95)) + Math.sin(t * 90);
    const end = along(at, k);
    if (wide > 0.5) { stroke(at, ...at.from, ...end, wide + 4, '#c22aa8'); stroke(at, ...at.from, ...end, wide, '#ff8fe4'); stroke(at, ...at.from, ...end, Math.max(1, wide - 4), WHITE); }
    if (k === 1 && wide > 1) ring(at, ...at.to, 9 + ((t * 40) % 8), 2, '#ff8fe4', t * 8);
    burst(at, ...at.to, span(t, 0.24, 1), 16 + at.power * 2, 28, ['#ff8fe4', WHITE, '#ffe45c'], 3);
  }, 0.4],
  'cosmos-swords': [1000, 0.34, (at, t) => {
    const [x, y] = [at.to[0], floorOf(at)];
    const fade = span(t, 0.84, 1);
    [0, -20, 20, -10, 10].forEach((dx, i) => {
      const [show, fall] = [span(t, i * 0.03, 0.14 + i * 0.03), span(t, 0.22 + i * 0.07, 0.34 + i * 0.07) ** 2];
      if (!show || fade > chance(i, 2) * 0.6 + 0.4) return;
      const hang = Math.max(14, y - 58 - Math.abs(dx) * 0.4);
      sword(at, x + dx, mix(hang + 26, y + 2 - (i % 2) * 4, fall), show);
      if (fall > 0 && fall < 1) at.box(x + dx - 1, hang - 20, 2, 26, '#fff6c8');
      burst(at, x + dx, y, span(t, 0.34 + i * 0.07, 0.7 + i * 0.07), 9 + at.power, 18, ['#ffd24a', WHITE], 3, i);
    });
    oval(at, x, y, 30 * span(t, 0, 0.2) * (1 - fade), 0.26, 2, '#ffd24a', t * 5, 2);
  }, 0.7],
  'cosmos-portal': [1040, 0.4, (at, t) => {
    const [x, y] = at.to;
    const size = out(span(t, 0, 0.26)) * (1 - span(t, 0.82, 1));
    const turn = t * 5;
    ring(at, x, y, 30 * size, 3, STAR[1], turn); ring(at, x, y, 25 * size, 1, STAR[2], -turn);
    for (const spin of [0, Math.PI / 4]) for (let i = 0; i < 4; i++) { const [a, b] = [turn + spin + (i * TAU) / 4, turn + spin + ((i + 1) * TAU) / 4]; stroke(at, x + Math.cos(a) * 25 * size, y + Math.sin(a) * 25 * size, x + Math.cos(b) * 25 * size, y + Math.sin(b) * 25 * size, 2, spin ? STAR[1] : STAR[2]); }
    for (let i = 0; i < 8; i++) { const a = -turn + (i * TAU) / 8; at.box(x + Math.cos(a) * 34 * size - 2, y + Math.sin(a) * 34 * size - 2, 4, 4, i % 2 ? STAR[3] : WHITE); }
    for (let i = 0; i < 8; i++) { const k = span(t, 0.28 + i * 0.045, 0.42 + i * 0.045); if (k <= 0 || k >= 1) continue; const a = (i * 3 * TAU) / 8; const d = (1 - k) * 32; stroke(at, x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a) * (d + 11), y + Math.sin(a) * (d + 11), 3, i % 2 ? STAR[3] : WHITE); }
    boom(at, x, y, span(t, 0.4, 0.95), 32, [STAR[1], STAR[2], WHITE, STAR[3]]);
  }, 0.38],
  'cosmos-hole': [1250, 0.44, (at, t) => {
    dim(at, t, 0.5, '#0a0420');
    const [x, y] = at.to;
    const size = t < 0.62 ? out(span(t, 0, 0.36)) : 1 - span(t, 0.62, 0.7);
    for (let i = 0; i < 46; i++) { const k = (t * 1.9 + chance(i, 2)) % 1; if (t > 0.64) break; const a = chance(i, 3) * TAU + k * 4.5; const d = (1 - k) * 66 + 8; at.box(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.62, 3 - k, 3 - k, STAR[1 + (i % 4)]); }
    if (size > 0) {
      oval(at, x, y, 33 * size, 0.34, 5, '#5a2ac0', t * 12); oval(at, x, y, 28 * size, 0.32, 4, '#ff7a3a', t * 16); oval(at, x, y, 23 * size, 0.3, 3, '#ffe45c', t * 20);
      disc(at, x, y, 16.5 * size, '#ffb04a'); disc(at, x, y, 15 * size, '#05030f');
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI; at.box(x + Math.cos(a) * 27 * size - 2, y + Math.sin(a) * 9 * size, 4, 3, i % 3 ? '#ff7a3a' : '#ffe45c'); } // nửa đĩa phía trước
    }
    const pop = span(t, 0.68, 1);
    flash(at, span(t, 0.68, 0.78), 0.6, '#d9b8ff');
    if (pop > 0 && pop < 1) { ring(at, x, y, out(pop) * 70, 5 * (1 - pop) + 1, '#b06bff'); ring(at, x, y, out(pop) * 48, 3 * (1 - pop) + 1, WHITE); }
    burst(at, x, y, pop, 30 + at.power * 2, 54, STAR.slice(1), 4);
  }, 0.5],
  'cosmos-nova': [1550, 0.38, (at, t) => {
    dim(at, t, 0.78, '#050312');
    const [x, y] = at.to;
    for (let i = 0; i < 60; i++) { const lit = chance(i, Math.floor(t * 8)); if (t < 0.9 && lit > 0.25) at.box(chance(i, 2) * at.w, chance(i, 3) * Math.min(at.h, y + 50), lit > 0.8 ? 2 : 1, lit > 0.8 ? 2 : 1, i % 4 ? WHITE : STAR[2]); }
    if (t < 0.38) { // ngôi sao co lại, hút ánh sáng vào
      const k = t / 0.38;
      for (let i = 0; i < 18; i++) { const p = (k * 2.4 + chance(i, 5)) % 1; const a = (i / 18) * TAU; const d = (1 - p) * 60 + 7; stroke(at, x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a) * (d + 9 * (1 - p)), y + Math.sin(a) * (d + 9 * (1 - p)), 2, STAR[1 + (i % 4)]); }
      const r = k < 0.75 ? 7 + k * 9 : 14 * (1 - (k - 0.75) / 0.25) + 2;
      orb(at, x, y, r + Math.sin(t * 80), ['#ff8a2a', '#ffe45c', WHITE]);
      return;
    }
    const k = span(t, 0.38, 1);
    const big = out(clamp(k * 1.5)) * 62;
    const hollow = span(k, 0.2, 0.8) * 64; // giữa quả cầu rỗng dần
    ['#5a3fc0', '#b06bff', '#ff7ac0', '#ffb04a', '#ffe98a', WHITE].forEach((color, i) => { const r = big * (1 - i * 0.13) ; if (r > hollow) for (let ringAt = Math.max(hollow, r - 7); ringAt < r; ringAt += 2.4) ring(at, x, y, ringAt, 3.4, color, i); });
    if (hollow < 6) disc(at, x, y, big * 0.42, WHITE);
    for (let i = 0; i < 4; i++) { const long = out(k) * 96 * (1 - k); const a = (i * TAU) / 4; stroke(at, x, y, x + Math.cos(a) * long, y + Math.sin(a) * long, 4 * (1 - k) + 1, WHITE); }
    burst(at, x, y, k, 46 + at.power * 2, 84, STAR.slice(1), 5);
    for (let i = 0; i < 7; i++) { const p = span(k, 0.25 + i * 0.05, 1); if (p > 0 && p < 1) sprite(at, STAR_ROWS, { s: STAR[2 + (i % 3)] }, x + Math.cos(i * 2.4) * (26 + p * 34), y + Math.sin(i * 2.4) * (18 + p * 24), 1.6); }
    flash(at, span(t, 0.38, 0.5), 0.85);
  }, 0.56],
};

/** Kỹ năng theo id. Chưa mang kỹ năng nào thì là nhát chém. */
export const SKILLS = { ...BLAZE, ...TIDE, ...STORM, ...GROVE, ...COSMOS };
const effectOf = (id) => SKILLS[id] ?? SLASH;
/** Lúc đẹp nhất để làm hình nhỏ. */
export const peakOf = (id) => effectOf(id)[3] ?? 0.32;
/** Kỹ năng chạy bao lâu, tính bằng mili giây. */
export const lengthOfSkill = (id) => effectOf(id)[0];
/** Bao nhiêu mili giây thì trúng đích, để máu trừ đúng lúc. */
export const landOf = (id) => effectOf(id)[0] * effectOf(id)[1];
/** Vẽ một khung của kỹ năng lên `at`. */
export const drawSkill = (id, at, t) => effectOf(id)[2](at, t);
/** Tung kỹ năng trong trận: vẽ, phát tiếng. Trả về số mili giây tới lúc trúng, 0 khi máy đang tắt chuyển động. */
export function useSkill(id, how) {
  if (SKILLS[id]) play('skill', { set: id.split('-')[0], late: landOf(id) / 1000, power: how.power }); else play('slash', { power: how.power });
  return cast(effectOf(id), how);
}
