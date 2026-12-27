// Hiệu ứng vẽ bằng điểm ảnh: ánh sáng của năm bộ huyền thoại và bộ 990, dấu chân và linh vật theo sau ở TOEIC Town, và thứ bay trong không khí những ngày lễ.
// Vị trí mọi hạt tính thẳng từ thời gian nên không phải nhớ gì. `R(x, y, rộng, cao, màu)` là hàm tô của js/town-draw.js.

const frac = (x) => x - Math.floor(x);
/** Số trong khoảng 0–1, cố định theo `n`. */
const hash = (n) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const mod = (n, size) => ((n % size) + size) % size;
/** Màu `#rrggbb` với độ đậm từ 0 tới 1. */
const fade = (hex, a) => hex + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
const { round, floor, sin, cos, PI } = Math;
const WHITE = '#ffffff';

const cross = (R, x, y, r, c) => { R(x, y - r, 1, r * 2 + 1, c); R(x - r, y, r * 2 + 1, 1, c); };
const twinkle = (R, x, y, p, c) => { const r = p < 0.2 || p > 0.8 ? 0 : p < 0.38 || p > 0.62 ? 1 : 2; cross(R, x, y, r, c); if (r) R(x, y, 1, 1, WHITE); };
/** Đồng tiền cổ đang xoay. */
const coin = (R, x, y, turn) => { const w = [4, 3, 1, 3][floor(turn * 8) % 4]; const left = round(x - w / 2); R(left, y, w, 4, '#a8641a'); R(left, y, Math.max(1, w - 1), 3, '#ffd84d'); if (w > 2) R(left + 1, y + 1, 1, 1, '#8a4f10'); };
const ring = (R, x, y, big) => { const n = big ? 2 : 1; R(x + 1, y, n, 1, '#bfeaf7'); R(x + 1, y + n + 1, n, 1, '#7fc8e4'); R(x, y + 1, 1, n, '#bfeaf7'); R(x + n + 1, y + 1, 1, n, '#7fc8e4'); R(x + 1, y + 1, 1, 1, WHITE); };
const bug = (R, x, y, glow) => { R(x - 1, y - 1, 4, 4, fade('#fff07a', glow * 0.35)); R(x, y, 2, 2, fade('#fffbc9', glow)); };

const DIGITS = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'],
  5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'],
  '-': ['000', '000', '111', '000', '000'], '/': ['001', '001', '010', '100', '100'],
};
/** Viết số bằng chữ số rộng 3, cao 5 điểm ảnh, cách nhau 1 điểm ảnh. */
export const digits = (R, text, x, y, color) => [...text].forEach((one, i) => DIGITS[one].forEach((row, j) => [...row].forEach((bit, k) => { if (bit === '1') R(x + i * 4 + k, y + j, 1, 1, color); })));
const PAPERS = ['#ff6f7d', '#6ebeff', '#6fdc8c', '#d092ff', '#ffd84d'];

/* ---------- Ánh sáng quanh người, quanh cây ---------- */

/** Mỗi hạt sống `life` giây rồi mọc lại chỗ khác. `p`: 0 lúc mới có, 1 lúc tắt. `a`, `b`: hai số ngẫu nhiên của hạt trong lần sống này. */
const SETS = {
  dragon: { life: 2.6, dot: (R, { p, a, b, x, h, i }) => { if (i % 3 === 0) return twinkle(R, round(x), round(b * h), p, '#ffd84d'); return coin(R, x + sin(p * 7 + a * 6) * 2, round((1 - p) * (h + 4)) - 4, p * 2 + b); } },
  phoenix: { life: 1.9, dot: (R, { p, a, b, x, h, i }) => {
    const y = round((1 - p) * (h + 2));
    if (i % 5 === 4) { const at = round(x + sin(p * 8) * 3); const down = round(p * h); R(at, down, 1, 4, '#ff7a2e'); R(at + 1, down, 1, 3, '#ffd84d'); return; }
    const size = p < 0.55 ? 2 : 1;
    R(round(x + sin(p * 9 + b * 6) * 2), y, size, size + (a > 0.6 ? 1 : 0), p < 0.3 ? '#fff0a0' : p < 0.65 ? '#ffa02e' : '#e8501f');
  } },
  galaxy: { life: 2.3, dot: (R, { p, a, b, x, w, h, i }) => {
    if (i === 0) { if (p > 0.4) return; const k = p / 0.4; const [hx, hy] = [round(w * (1.15 - 1.3 * k)), round(h * (0.02 + 0.4 * k))]; for (let j = 1; j < 9; j++) R(hx + j, hy - round(j * 0.35), 1, 1, fade('#c9b8ff', 1 - j / 9)); R(hx - 1, hy, 2, 2, WHITE); return; }
    twinkle(R, round(x), round(b * h), p, a > 0.5 ? '#c9b8ff' : a > 0.25 ? '#8fe0f7' : '#ffe88a');
  } },
  ocean: { life: 3, dot: (R, { p, b, x, h, i }) => ring(R, round(x + sin(p * 10 + b * 6) * 1.6), round((1 - p) * (h + 4)) - 4, i % 3 === 0) },
  fairy: { life: 3.4, dot: (R, { p, a, b, x, h, i }) => {
    if (i % 3 === 2) { const [at, down] = [round(x + sin(p * 11 + a * 6) * 3), round(p * h)]; const flat = floor(p * 14) % 2; R(at, down, flat ? 3 : 2, flat ? 1 : 2, b > 0.5 ? '#8fe0a6' : '#ff9fc0'); return; }
    bug(R, round(x + sin(p * 6 + a * 6) * 4), round(b * h * 0.9 + cos(p * 5 + b * 6) * 3), sin(p * PI));
  } },
  // Bộ 990: giấy màu rơi, sao vàng, và số 990 bay lên bên cạnh người (trên cây thì không, vì cả rừng sẽ đầy số).
  perfect: { life: 2.8, dot: (R, { p, a, b, x, w, h, i, edge }) => {
    if (i === 0 && edge) { const at = round(b > 0.5 ? w * 0.86 - 5 : w * 0.14 - 5); const up = round(h * (0.86 - p * 0.8)); digits(R, '990', at, up + 1, fade('#7a4a00', sin(p * PI) * 0.8)); digits(R, '990', at, up, fade('#ffe06a', sin(p * PI) * 1.6)); return; }
    if (i % 3 === 1) return twinkle(R, round(x), round(b * h), p, a > 0.5 ? '#ffd84d' : '#fff3b8');
    const flat = floor(p * 16 + b * 4) % 2; R(round(x + sin(p * 9 + a * 6) * 2), round(p * (h + 2)), flat ? 3 : 2, flat ? 1 : 2, PAPERS[floor(b * 5)]);
  } },
};
/**
 * Ánh sáng của một bộ trong khung `w` × `h`, tính từ góc trên bên trái. `n`: số hạt, `seed`: để hai hình cạnh nhau không giống hệt nhau.
 * `edge`: dồn các hạt về hai bên cho khỏi che mặt.
 */
export function swarm(R, set, t, w, h, { n = 9, seed = 0, edge = false } = {}) {
  const { life, dot } = SETS[set];
  for (let i = 0; i < n; i++) {
    const turn = t / life + hash(i * 7.3 + seed);
    const key = floor(turn) * 17 + i + seed * 3;
    const [a, b] = [hash(key), hash(key + 0.37)];
    const side = edge ? (a < 0.5 ? a * 0.56 : 1 - (1 - a) * 0.56) : a;
    dot(R, { p: frac(turn), a, b, x: side * w, w, h, i, t, edge });
  }
}

const RAYS = { dragon: '#ffd84d', phoenix: '#ff8a2e', galaxy: '#a98bff', ocean: '#5fd0ee', fairy: '#8fe08a', perfect: '#ffe27a' };
/** Mười hai tia sáng xoay chậm quanh điểm `x`, `y`, vẽ sau lưng người đã sưu tập đủ bộ. */
export function halo(R, set, t, x, y) {
  for (let i = 0; i < 12; i++) {
    const angle = (i / 6) * PI + t * 0.4;
    for (let r = 12; r < (i % 2 ? 25 : 20); r++) R(round(x + cos(angle) * r), round(y + sin(angle) * r), 2, 2, fade(RAYS[set], 0.55 * (1 - (r - 12) / 14)));
  }
}

/* ---------- Dấu chân ---------- */

const PRINT = 3.2; // số giây một dấu chân còn thấy
const PRINTS = {
  dragon: (R, x, y, k, up) => { R(x - 1, y, 3, 2, fade('#ffc93c', k)); for (const i of [-2, 0, 2]) R(x + i, y + (up ? -2 : 3), 1, 1, fade('#ffe88a', k)); R(x, y, 1, 1, fade('#a8641a', k)); },
  phoenix: (R, x, y, k, up, age) => { R(x - 1, y, 3, 2, fade('#d63a1f', k)); R(x, y, 1, 1, fade('#ffe88a', k)); if (age < 1.4) { const high = 2 + (floor(age * 9) % 3); R(x, y - high, 1, high, fade('#ff9a2e', k)); R(x - 1, y - 1, 1, 1, fade('#ff7a2e', k)); R(x + 1, y - 1, 1, 1, fade('#ffd84d', k)); } },
  galaxy: (R, x, y, k, up, age) => { cross(R, x, y, floor(age * 4) % 2 ? 1 : 2, fade('#b48cff', k)); R(x, y, 1, 1, fade(WHITE, k)); },
  ocean: (R, x, y, k, up, age) => { const half = Math.min(5, 1 + floor(age * 2.2)); R(x - half, y - 1, half * 2 + 1, 1, fade('#bfeaf7', k)); R(x - half, y + 1, half * 2 + 1, 1, fade('#4fb4d6', k)); R(x - half - 1, y, 1, 1, fade('#8fe0f7', k)); R(x + half + 1, y, 1, 1, fade('#8fe0f7', k)); },
  fairy: (R, x, y, k, up, age, n) => { if (age < 0.25) return R(x, y, 1, 1, fade('#3f9f6b', k)); const c = ['#ff9fc0', WHITE, '#ffd84d', '#c7adf5'][n % 4]; R(x, y + 1, 1, 2, fade('#2f8550', k)); R(x - 1, y - 1, 3, 1, fade(c, k)); R(x, y - 2, 1, 3, fade(c, k)); R(x, y - 1, 1, 1, fade('#d9771c', k)); return undefined; },
  // Ba bước liền nhau in ra 9, 9, 0.
  perfect: (R, x, y, k, up, age, n) => { const one = '990'[(n - 1) % 3]; digits(R, one, x - 1, y - 1, fade('#8a5a00', k)); digits(R, one, x - 1, y - 2, fade('#ffd84d', k)); if (age < 0.5) cross(R, x, y - 4, floor(age * 6), fade('#fff3b8', 1 - age * 2)); },
};

/* ---------- Linh vật bay lượn theo sau ---------- */

/** `at(s)`: chỗ của linh vật `s` giây trước đây, { x, y, over }: `over` là đang ở phía trước người. `only(over)`: phần này có vẽ trong lượt này không. */
const SPIRITS = {
  dragon: (R, at, only, t) => {
    for (let i = 26; i >= 0; i--) {
      const { x, y, over } = at(i * 0.034);
      if (!only(over)) continue;
      const wave = round(sin(t * 7 - i * 0.45) * 1.5);
      if (i > 22) { R(round(x), round(y) + wave, 2, 1, '#ff8a2e'); continue; }
      R(round(x) - 1, round(y) + wave - 1, 3, 3, i % 4 > 1 ? '#f0ac1e' : '#ffc93c'); R(round(x), round(y) + wave + 2, 1, 1, '#fff07a'); if (i % 5 === 2) R(round(x), round(y) + wave - 2, 1, 1, '#d1453b');
    }
    const head = at(0);
    if (!only(head.over)) return;
    const [x, y, side] = [round(head.x), round(head.y) + round(sin(t * 7) * 1.5), at(0).x >= at(0.08).x ? 1 : -1];
    R(x - 2, y - 2, 5, 4, '#ffc93c'); R(x + side * 3, y, 2, 2, '#ffe06a'); R(x + side, y - 1, 1, 1, '#14172b'); R(x - side * 2, y - 4, 1, 2, '#d9951c'); R(x, y - 4, 1, 2, '#d9951c'); R(x + side * 5, y + 1, 2, 1, '#fff0a0');
  },
  phoenix: (R, at, only, t) => {
    for (let i = 9; i > 0; i--) { const { x, y, over } = at(0.05 + i * 0.07); if (only(over)) R(round(x + sin(i * 2 + t * 5)), round(y + i * 0.4), i < 4 ? 2 : 1, i < 4 ? 2 : 1, i < 3 ? '#ffd84d' : i < 6 ? '#ff9a2e' : fade('#e8501f', 1.4 - i * 0.12)); }
    const { x: fx, y: fy, over } = at(0);
    if (!only(over)) return;
    const [x, y, side, up] = [round(fx), round(fy), fx >= at(0.08).x ? 1 : -1, floor(t * 7) % 2];
    R(x - 2, y - 1, 5, 3, '#ff7a2e'); R(x + side * 2, y - 3, 2, 3, '#ffa02e'); R(x + side * 2, y - 2, 1, 1, '#14172b'); R(x + side * 4, y - 2, 1, 1, '#ffd84d'); R(x + side, y - 4, 1, 1, '#d63a1f');
    if (up) { R(x - 3, y - 4, 2, 4, '#ffb03a'); R(x + 1, y - 4, 2, 4, '#ffb03a'); R(x - 4, y - 5, 2, 2, '#ffe88a'); R(x + 2, y - 5, 2, 2, '#ffe88a'); } else { R(x - 3, y + 1, 2, 3, '#ffb03a'); R(x + 1, y + 1, 2, 3, '#ffb03a'); R(x - 4, y + 3, 2, 1, '#ffe88a'); R(x + 2, y + 3, 2, 1, '#ffe88a'); }
    R(x - side * 4, y, 2, 1, '#ffd84d'); R(x - side * 5, y + 1, 2, 1, '#d63a1f');
  },
  galaxy: (R, at, only) => {
    for (const [shift, color] of [[0, '#c9b8ff'], [1.35, '#ffe88a']]) {
      for (let i = 12; i > 0; i--) { const { x, y, over } = at(shift + i * 0.05); if (only(over)) R(round(x), round(y), i < 5 ? 2 : 1, i < 5 ? 2 : 1, fade(color, 1 - i / 13)); }
      const { x, y, over } = at(shift);
      if (only(over)) { cross(R, round(x), round(y), 2, color); R(round(x) - 1, round(y) - 1, 3, 3, WHITE); }
    }
  },
  ocean: (R, at, only, t) => [[0, '#ff9142', '#ffd1a0'], [0.9, '#4aa8ea', '#bfe3f5'], [1.8, '#ffd84d', '#fff6c9']].forEach(([shift, color, light], i) => {
    const { x: fx, y: fy, over } = at(shift);
    if (!only(over)) return;
    const [x, y, side, flick] = [round(fx), round(fy + sin(t * 3 + i * 2)), fx >= at(shift + 0.08).x ? 1 : -1, floor(t * 6 + i) % 2];
    R(x - 2, y - 1, 5, 3, color); R(x - 1, y - 2, 3, 1, color); R(x - 1, y, 3, 1, light); R(x + side * 2, y - 1, 1, 1, '#14172b'); R(x - side * 3, y - 1 + flick, 1, 2, color); R(x - side * 4, y - 2 + flick, 1, 4, color);
    const p = frac(t * 0.7 + i * 0.33);
    R(x + side * 3, y - 2 - round(p * 9), 1, 1, fade('#dff8ff', 1 - p));
  }),
  fairy: (R, at, only, t) => [[0, '#ff9fc0'], [1, '#c7adf5'], [2, '#ffe17a']].forEach(([shift, color], i) => {
    for (let k = 7; k > 0; k--) { const { x, y, over } = at(shift + k * 0.09); if (only(over)) R(round(x), round(y + k * 0.7), 1, 1, fade('#fff7a8', 1 - k / 8)); }
    const { x: fx, y: fy, over } = at(shift);
    if (!only(over)) return;
    const [x, y] = [round(fx), round(fy + sin(t * 4 + i * 2))];
    R(x - 3, y - 3, 7, 7, fade('#fff07a', 0.16)); R(x, y - 1, 1, 4, '#5a3a22');
    if (floor(t * 8 + i) % 2) { R(x - 3, y - 2, 3, 3, color); R(x + 1, y - 2, 3, 3, color); R(x - 2, y + 1, 2, 2, WHITE); R(x + 1, y + 1, 2, 2, WHITE); } else { R(x - 1, y - 2, 1, 3, color); R(x + 1, y - 2, 1, 3, color); }
  }),
  // Ba đồng vàng mang số 9, 9, 0 bay thành hàng, kéo theo bụi sao.
  perfect: (R, at, only, t) => [...'990'].forEach((one, i) => {
    const shift = i * 0.27;
    if (i === 2) for (let k = 9; k > 0; k--) { const { x, y, over } = at(shift + 0.12 + k * 0.06); if (only(over)) R(round(x + sin(k * 3 + t * 6)), round(y + cos(k * 2) * 1.5), k < 4 ? 2 : 1, k < 4 ? 2 : 1, fade(k % 2 ? '#ffe88a' : '#ffffff', 1 - k / 10)); }
    const { x: fx, y: fy, over } = at(shift);
    if (!only(over)) return;
    const [x, y] = [round(fx), round(fy + sin(t * 5 - i) * 1)];
    R(x - 2, y - 4, 5, 9, '#8a5a00'); R(x - 3, y - 3, 7, 7, '#8a5a00'); R(x - 2, y - 3, 5, 7, '#ffd84d'); R(x - 2, y - 3, 5, 1, '#fff3b8'); digits(R, one, x - 1, y - 2, '#6b3d08');
  }),
};

/**
 * Những gì đi theo một người đang đi lại, tính theo điểm ảnh của bản đồ và giây. `fx`: { set, glow, steps, trail }, xem fxOf trong js/gear.js.
 * Gọi `stand(x, y, now)` mỗi lần vẽ với góc trên bên trái của ô người đang đứng, `step(x, y, dir, now)` mỗi khi bước sang ô mới, rồi `under` trước khi vẽ người và `over` sau đó.
 */
export function makeWake({ set, glow, steps, trail }) {
  let track = [];
  let prints = [];
  let count = 0;
  const placeAt = (time) => {
    const i = track.findLastIndex((spot) => spot.at <= time);
    if (i < 0) return track[0];
    const [a, b] = [track[i], track[i + 1]];
    if (!b) return a;
    const k = (time - a.at) / (b.at - a.at || 1);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  };
  /** Linh vật lượn một vòng dẹt quanh người: qua trước mặt thì bay thấp, ngang chân, để không che mặt. Luôn chậm hơn người một nhịp nên khi đi thì bay theo sau. */
  const orbit = (now) => (ago) => {
    const time = now - ago;
    const { x, y } = placeAt(time - 0.35);
    return { x: x + 8 + cos(time * 2.1) * 17, y: y + 7 + sin(time * 2.1) * 8 + sin(time * 3.3) * 1.5, over: sin(time * 2.1) > 0 };
  };
  const spirit = (R, now, over) => trail && track.length > 0 && SPIRITS[set](R, orbit(now), (side) => side === over, now);
  return {
    stand(x, y, now) { track.push({ x, y, at: now }); track = track.filter((spot, i) => spot.at > now - 4.2 || i === track.length - 1); },
    step(x, y, dir, now) {
      count += 1;
      const side = count % 2 ? 3 : -3;
      const flat = dir === 'left' || dir === 'right';
      prints = [...prints, { x: x + 8 + (flat ? 0 : side), y: y + 13 + (flat ? side / 3 : 0), up: dir !== 'down', at: now, n: count }].slice(-14);
    },
    under(R, now) {
      if (steps) for (const { x, y, up, at, n } of prints) { const age = now - at; if (age >= 0 && age < PRINT) PRINTS[set](R, round(x), round(y), Math.min(1, (PRINT - age) / 1.4), up, age, n); }
      spirit(R, now, false);
    },
    over(R, now) {
      spirit(R, now, true);
      const here = track.at(-1);
      if (glow && here) swarm((x, y, w, h, c) => R(round(here.x) - 4 + x, round(here.y) - 10 + y, w, h, c), set, now, 24, 27, { n: 6, edge: true });
    },
  };
}

/* ---------- Không khí ngày lễ ở TOEIC Town ---------- */

const heart = (R, x, y, c) => { R(x, y, 2, 2, c); R(x + 3, y, 2, 2, c); R(x, y + 1, 5, 2, c); R(x + 1, y + 3, 3, 1, c); R(x + 2, y + 4, 1, 1, c); };
const pick = (list, n) => list[floor(n * list.length)];
/** `fall`: số điểm ảnh rơi mỗi giây, âm là bay lên. `sway`: đung đưa. `space`: mỗi hạt chiếm chừng này điểm ảnh vuông. */
const AIR = {
  snow: { fall: 14, sway: 5, space: 480, dot: (R, x, y, n) => { const size = n > 0.7 ? 2 : 1; R(x, y, size, size, WHITE); if (n > 0.9) cross(R, x, y, 2, WHITE); } },
  blossom: { fall: 11, sway: 9, space: 1500, dot: (R, x, y, n, t) => { const flat = floor(t * 3 + n * 9) % 2; R(x, y, flat ? 3 : 2, flat ? 1 : 2, pick(['#ff9fbb', '#ffd1dd', '#ffd84d'], n)); } },
  petal: { fall: 11, sway: 9, space: 1700, dot: (R, x, y, n, t) => { const flat = floor(t * 3 + n * 9) % 2; R(x, y, flat ? 3 : 2, flat ? 1 : 2, pick(['#f07aa8', '#c7adf5', '#ffffff'], n)); } },
  leaf: { fall: 13, sway: 11, space: 1900, dot: (R, x, y, n, t) => { const flat = floor(t * 2.4 + n * 9) % 2; R(x, y, flat ? 3 : 1, flat ? 1 : 3, pick(['#e0a92e', '#c96a2a', '#8fbf4a'], n)); } },
  confetti: { fall: 17, sway: 6, space: 1500, dot: (R, x, y, n, t) => R(x, y, floor(t * 6 + n * 9) % 2 ? 2 : 1, 3, pick(['#e0303a', '#ffd84d', '#ffd84d'], n)) },
  heart: { fall: -10, sway: 6, space: 2600, dot: (R, x, y, n) => heart(R, x, y, n > 0.5 ? '#ff6f9a' : '#ffb0c8') },
  lantern: { fall: -7, sway: 5, space: 4200, dot: (R, x, y, n, t) => { R(x - 3, y - 2, 12, 12, 'rgba(255,190,80,.16)'); R(x, y, 6, 7, '#e8742a'); R(x + 1, y + 1, 4, 5, '#ffc25c'); R(x + 1, y + 7, 4, 1, '#a8431a'); R(x + 2, y + 4 - (floor(t * 5 + n * 9) % 2), 2, 2, '#fff6cf'); } },
  balloon: { fall: -11, sway: 5, space: 4200, dot: (R, x, y, n) => { const c = pick(['#e8505b', '#4aa8ea', '#ffd84d', '#5cc97a'], n); R(x + 1, y, 5, 7, c); R(x, y + 1, 7, 5, c); R(x + 2, y + 1, 1, 2, WHITE); for (let j = 0; j < 6; j++) R(x + 3 + (j % 4 > 1 ? 1 : 0), y + 7 + j, 1, 1, '#f7f8fc'); } },
};
function fireworks(R, t, cam, w, h) {
  for (let i = 0; i < 4; i++) {
    const turn = t / 2.4 + i * 0.27;
    const [p, n] = [frac(turn), floor(turn) * 13 + i];
    const [cx, cy] = [cam.x + (0.1 + hash(n) * 0.8) * w, cam.y + (0.18 + hash(n + 0.4) * 0.5) * h];
    const c = pick(['#ffd84d', '#ff6f9a', '#6fd0ff', '#9fe88a', '#c9b8ff'], hash(n + 0.7));
    if (p < 0.25) { R(round(cx), round(cy + (1 - p / 0.25) * 60), 1, 5, '#fff0b0'); continue; }
    const k = (p - 0.25) / 0.75;
    for (let j = 0; j < 22; j++) { const [angle, far] = [(j / 11) * PI, (j % 2 ? 22 : 13) * (1 - (1 - k) ** 3)]; R(round(cx + cos(angle) * far), round(cy + sin(angle) * far + k * k * 9), 2, 2, fade(j % 2 ? c : WHITE, 1.15 - k)); }
  }
}
export const AIRS = ['firework', ...Object.keys(AIR)];
/** Thứ bay trong không khí, vẽ lên phần bản đồ đang thấy: góc `cam`, rộng `w`, cao `h`. */
export function drawAir(R, kind, t, cam, w, h) {
  if (kind === 'firework') return fireworks(R, t, cam, w, h);
  const { fall, sway, space, dot } = AIR[kind];
  const [wide, high] = [w + 20, h + 20];
  for (let i = 0; i < (wide * high) / space; i++) {
    const n = hash(i * 3.1);
    const x = cam.x - 10 + mod(hash(i) * wide * 3 + sin(t * 0.8 + i) * sway - cam.x, wide);
    const y = cam.y - 10 + mod(hash(i + 0.5) * high * 3 + t * fall * (0.7 + n * 0.6) - cam.y, high);
    dot(R, round(x), round(y), n, t);
  }
  return undefined;
}
