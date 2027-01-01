// Hiệu ứng điểm ảnh của trận đánh boss: đòn chém, các chiêu của boss, khiên đỡ, vụ nổ. Vẽ trên một canvas thưa ô phủ cả màn hình, chạm vẫn xuyên qua được.
// Máy bật Giảm chuyển động thì không chạy hiệu ứng nào ở đây.
import { h } from './ui.js';

export const CELL = 3; // một ô của tranh rộng mấy điểm trên màn hình
const [WHITE, GOLD, FLAME, RED, INK, MAW] = ['#ffffff', '#ffd24a', '#ff8a2a', '#ff3b30', '#0c0e1f', '#5a1030'];
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Số "ngẫu nhiên" từ 0 đến 1, cố định theo `i`, để khung hình sau vẽ tiếp đúng mảnh của khung trước. */
export const chance = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (t) => Math.min(1, Math.max(0, t));
export const out = (t) => 1 - (1 - t) ** 3; // nhanh lúc đầu, chậm dần

/* ---------- Nét vẽ: mọi thứ đều là ô vuông ---------- */

export function stroke({ box }, x0, y0, x1, y1, size, color) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(1, size * 0.6)));
  for (let i = 0; i <= n; i++) box(mix(x0, x1, i / n) - size / 2, mix(y0, y1, i / n) - size / 2, size, size, color);
}
export function ring({ box }, x, y, r, size, color, turn = 0) {
  const n = Math.max(10, Math.round((r * 4.4) / size));
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + turn; box(x + Math.cos(a) * r - size / 2, y + Math.sin(a) * r - size / 2, size, size, color); }
}
/** Mảnh vụn văng ra từ một điểm rồi rơi xuống. */
export function burst({ box }, x, y, t, n, far, colors, size = 3, seed = 0) {
  if (t <= 0 || t >= 1) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + chance(i, seed + 2);
    const d = out(t) * far * (0.45 + chance(i, seed + 3) * 0.75);
    const s = Math.max(1, size * (1.25 - t));
    box(x + Math.cos(a) * d, y + Math.sin(a) * d + t * t * far * 0.5, s, s, colors[i % colors.length]);
  }
}
export const glare = (at, x, y, t, r = 13) => { if (t > 0 && t < 0.3) { ring(at, x, y, r * (0.5 + t * 2), 4, WHITE); at.box(x - 6, y - 6, 12, 12, WHITE); } };

/** Đường bay của vật thứ `i`: tới đích lúc t = 1, cong lên trên. `spread`: tản ra bao xa quanh đích. */
export function flight({ from, to }, i, t, spread, lift) {
  const [ex, ey] = [to[0] + (chance(i, 5) - 0.5) * spread, to[1] + (chance(i, 6) - 0.5) * spread];
  return [mix(from[0], ex, t), mix(from[1], ey, t) - Math.sin(t * Math.PI) * lift * (0.6 + chance(i, 7) * 0.8)];
}
/** Ném `n` vật lần lượt về phía người chơi. `draw(x, y, i, t)` vẽ một vật. */
export function volley(at, t, n, { spread = 14, lift = 16, land = 0.62, gap = 0.3, colors }, draw) {
  for (let i = 0; i < n; i++) {
    const mine = (t - (gap * i) / n) / (land - gap * 0.5);
    if (mine <= 0) continue;
    const [x, y] = flight(at, i, Math.min(1, mine), spread, lift);
    if (mine < 1) draw(x, y, i, mine);
    else burst(at, x, y, (mine - 1) * 1.7, 9, 18, colors, 3, i);
  }
}

const book = ({ box }, x, y, i) => { const c = ['#d1453b', '#3f8fd6', '#4cae5b', '#8257d6'][i % 4]; const flat = i % 2; const [w, t] = flat ? [13, 9] : [9, 13]; box(x - w / 2 - 1, y - t / 2 - 1, w + 2, t + 2, INK); box(x - w / 2, y - t / 2, w, t, c); if (flat) box(x - w / 2 + 1, y + t / 2 - 3, w - 1, 2, '#fff6df'); else box(x + w / 2 - 3, y - t / 2 + 1, 2, t - 1, '#fff6df'); };
const scrap = ({ box }, x, y, i) => { const [w, t] = [6 + (i % 3) * 2, 5 + (i % 2) * 2]; box(x, y, w, t, i % 5 ? '#fffaf0' : '#d9cfe8'); box(x + 1, y + 2, w - 3, 1, '#8d93b5'); if (t > 5) box(x + 1, y + 4, w - 4, 1, '#8d93b5'); };

/** Mép màn hình lóe đỏ lúc trúng đòn. */
function sting({ box, w, h: tall }, t) {
  if (t <= 0 || t >= 1) return;
  const size = Math.round(7 * (1 - t));
  for (const [x, y, a, b] of [[0, 0, w, size], [0, tall - size, w, size], [0, 0, size, tall], [w - size, 0, size, tall]]) box(x, y, a, b, RED);
}

/* ---------- Các hiệu ứng: [mili giây, lúc trúng đích, hàm vẽ] ---------- */

const STRIKES = {
  beam: [820, 0.42, (at, t) => {
    const { from: [x, y], to: [ex, ey], colors: [color] } = at;
    if (t < 0.36) {
      ring(at, x, y, 26 * (1 - t / 0.36) + 3, 3, color, t * 9);
      at.box(x - 9 * t, y - 9 * t, 18 * t + 1, 18 * t + 1, WHITE);
      return;
    }
    const go = clamp((t - 0.36) / 0.08);
    const thick = t > 0.82 ? 2 : 9 + Math.round(Math.sin(t * 90) * 2) + at.power * 2;
    stroke(at, x, y, mix(x, ex, go), mix(y, ey, go), thick + 4, color);
    stroke(at, x, y, mix(x, ex, go), mix(y, ey, go), Math.max(1, thick - 3), WHITE);
    if (go === 1) { glare(at, ex, ey, ((t * 7) % 1) * 0.3); burst(at, ex, ey, (t - 0.44) / 0.56, 22, 34, [color, WHITE, GOLD]); }
  }],
  feathers: [860, 0.5, (at, t) => volley(at, t, 9 + at.power * 5, { spread: 34, lift: 20, land: 0.66, gap: 0.34, colors: ['#5cc06c', GOLD, '#f2745c'] }, (x, y, i, k) => {
    const c = ['#5cc06c', '#ffd24a', '#5aa9f2', '#f2745c'][i % 4];
    const lean = Math.sin(k * 14 + i) * 2;
    stroke(at, x, y, x + 9, y - 5 + lean, 4, c);
    stroke(at, x - 2, y + 1, x + 8, y - 4 + lean, 1, WHITE);
  })],
  fire: [880, 0.55, (at, t) => volley(at, t, at.power * 2, { spread: 10, lift: 30, gap: 0.24, colors: [RED, FLAME, GOLD] }, (x, y, i, k) => {
    for (let j = 6; j >= 0; j--) { const [a, b] = j ? flight(at, i, Math.max(0, k - j * 0.045), 10, 30) : [x, y]; const s = 13 - j * 1.6; at.box(a - s / 2 + chance(i + j, Math.floor(k * 20)) * 2, b - s / 2, s, s, j > 4 ? '#8f2a1b' : j > 2 ? RED : FLAME); }
    at.box(x - 3, y - 3, 6, 6, '#fff3a8');
  })],
  rings: [840, 0.45, (at, t) => {
    const { from: [x, y], to: [ex, ey], colors: [color] } = at;
    const reach = Math.hypot(ex - x, ey - y) * 1.7;
    for (let i = 0; i < 3 + at.power; i++) { const k = (t - i * 0.12) / 0.62; if (k > 0 && k < 1) ring(at, x, y, 6 + out(k) * reach, k > 0.7 ? 2 : 5, i % 2 ? WHITE : color, i); }
    burst(at, ex, ey, (t - 0.45) / 0.55, 16, 30, [color, WHITE]);
  }],
  bite: [820, 0.34, (at, t) => {
    const { box, w, h: tall } = at;
    const shut = t < 0.34 ? (t / 0.34) ** 2 : t < 0.46 ? 1 : 1 - out((t - 0.46) / 0.54);
    const [tooth, high] = [w / 7, w / 7 * 1.05];
    const edge = shut * (tall / 2 + high * 0.5);
    for (const up of [true, false]) {
      const base = up ? edge - high : tall - edge + high; // chân răng
      box(0, up ? 0 : base, w, Math.max(0, up ? base : tall - base), MAW);
      box(0, up ? base - 5 : base, w, 5, '#f4647d');
      for (let i = -1; i < 8; i++) for (let row = 0; row < high; row += 2) {
        const wide = tooth * (1 - row / high);
        box((i + (up ? 0.5 : 1)) * tooth - wide / 2, up ? base + row : base - row - 2, wide, 2, row > high - 5 ? '#dfe5ef' : WHITE);
      }
    }
    if (t > 0.34) burst(at, w / 2, tall / 2, (t - 0.34) / 0.5, 26, 80, [WHITE, '#f4647d', GOLD], 5);
  }],
  paper: [980, 0.45, (at, t) => {
    const { from: [x, y], w, h: tall } = at;
    for (let i = 0; i < 34 + at.power * 14; i++) {
      const k = (t - chance(i, 9) * 0.4) / 0.6;
      if (k <= 0 || k >= 1) continue;
      const a = Math.PI * (0.72 + chance(i, 4) * 0.72); // tỏa về phía người chơi và xuống dưới
      const d = k * Math.max(w, tall * 0.7) * (0.7 + chance(i, 8) * 0.6);
      scrap(at, x + Math.cos(a) * d, y - Math.sin(a) * d * 0.9 + Math.sin(k * 11 + i) * 5, i);
    }
  }],
  books: [900, 0.52, (at, t) => volley(at, t, 2 + at.power * 2, { spread: 26, lift: 44, gap: 0.36, colors: ['#fffaf0', '#d1453b', '#3f8fd6'] }, (x, y, i) => book(at, x, y, i))],
  claws: [720, 0.3, (at, t) => {
    const { w, h: tall, to: [, ey] } = at;
    const top = Math.max(0, ey - w * 0.62);
    for (let i = 0; i < 3; i++) {
      const k = (t - i * 0.07) / 0.24;
      if (k <= 0) continue;
      const fade = clamp((t - 0.4) / 0.6);
      if (fade > chance(i, 3) * 0.4 + 0.6) continue;
      const x0 = w * (0.98 - i * 0.24);
      const end = Math.min(1, k);
      for (let s = 0; s <= 26 * end; s++) { // vệt cào phình ở giữa, nhọn hai đầu
        const p = s / 26;
        const wide = Math.sin(p * Math.PI) * (8 + at.power * 2) * (1 - fade) + 1;
        const [x, y] = [x0 - p * w * 0.52, top + p * Math.min(tall, w * 1.25)];
        at.box(x - wide, y, wide * 2, 7, RED);
        at.box(x - wide * 0.4, y, wide * 0.8, 7, WHITE);
      }
    }
  }],
  words: [940, 0.56, (at, t) => {
    const letters = [...(at.text || 'ABC').replace(/\s+/g, '')].slice(0, 9);
    const list = at.power > 1 ? [...letters, ...letters].slice(0, 12) : letters;
    at.pen.textBaseline = 'middle';
    at.pen.font = `18px "Toeic Pixel", monospace`; // phông cao 9 ô, nên cỡ 18 là gấp đôi, nét vẫn thẳng ô
    volley(at, t, list.length, { spread: 22, lift: 30, gap: 0.4, colors: ['#fff6d8', GOLD, WHITE] }, (x, y, i) => {
      const [a, b] = [Math.round(x) - 5, Math.round(y)];
      at.pen.fillStyle = INK;
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [2, 2]]) at.pen.fillText(list[i], a + dx, b + dy);
      at.pen.fillStyle = '#fff6d8';
      at.pen.fillText(list[i], a, b);
    });
  }],
};

const OTHERS = {
  /** Đòn của người chơi. `power` là số câu đúng liên tiếp: càng dài càng nhiều nhát, từ đòn thứ tư thì có lửa. */
  slash: [520, 0.2, (at, t) => {
    const { to: [x, y], power } = at;
    const reach = 19 + Math.min(6, power) * 2.5;
    for (let i = 0; i < Math.min(3, 1 + Math.floor(power / 2)); i++) {
      const k = (t - i * 0.15) / 0.22;
      if (k <= 0 || k > 2) continue;
      const side = i % 2 ? -1 : 1;
      const [a, b] = [clamp(k - 0.8), clamp(k * 1.3)];
      const spot = (p) => [x + side * mix(-reach, reach, p), y + mix(-reach, reach, p) * (i === 2 ? 0.1 : 0.85)];
      stroke(at, ...spot(a), ...spot(b), 7, power > 3 ? FLAME : GOLD);
      stroke(at, ...spot(a), ...spot(b), 3, WHITE);
    }
    burst(at, x, y, (t - 0.18) / 0.82, 9 + power * 3, 24 + power * 4, power > 3 ? [WHITE, FLAME, RED, GOLD] : [WHITE, GOLD]);
  }],
  guard: [620, 0, (at, t) => { const { to: [x, y] } = at; for (const [r, c, s] of [[20, '#7fb2f5', 5], [15, WHITE, 3]]) if (t < 0.75) ring(at, x, y, r + t * 8, s * (1 - t * 0.6), c, t); burst(at, x, y, t, 18, 34, ['#7fb2f5', WHITE, '#d8f0ff']); }],
  /** Boss niệm chiêu: các chấm tím xoáy vào người nó. */
  spell: [720, 0.6, (at, t) => { const { from: [x, y] } = at; for (let i = 0; i < 26; i++) { const k = clamp(t * 1.5 - chance(i, 2) * 0.5); if (k <= 0 || k >= 1) continue; const a = chance(i, 3) * 6.3 + k * 3; const d = (1 - k) * 46 + 4; at.box(x + Math.cos(a) * d, y + Math.sin(a) * d, 3, 3, i % 3 ? '#cdb0ff' : WHITE); } if (t > 0.6) ring(at, x, y, (t - 0.6) * 130, 3, '#a274ff'); }],
  burst: [760, 0, (at, t) => { const { to: [x, y], colors } = at; glare(at, x, y, t, 16); burst(at, x, y, t, 30, 46, [...colors, WHITE, GOLD], 5, at.power); }],
  dust: [460, 0, (at, t) => { const { to: [x, y] } = at; for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1; at.box(x + side * (12 + out(t) * (16 + chance(i) * 26)), y - chance(i, 2) * 9 * (1 - t), 5 * (1 - t) + 1, 5 * (1 - t) + 1, i % 3 ? '#aab4e0' : WHITE); } }],
};
export const STRIKE_KINDS = Object.keys(STRIKES);
/** Nhát chém mặc định, khi nhân vật chưa mang kỹ năng nào. */
export const SLASH = OTHERS.slash;

/** Bút vẽ ô vuông trên canvas có `pen`. `dense`: mỗi ô chứa mấy điểm canvas, chỗ đặt làm tròn theo điểm nên vật trôi mượt hơn. */
export const boxer = (pen, dense = 1) => (x, y, a, b, color) => { const snap = (v) => Math.round(v * dense) / dense; pen.fillStyle = color; pen.fillRect(snap(x), snap(y), Math.max(0, snap(a)), Math.max(0, snap(b))); };

/**
 * Chạy một hiệu ứng. `from`, `to`: hai điểm trên màn hình. `power`: sức mạnh, từ 1. `colors`: màu riêng. `text`: chữ boss ném ra.
 * Trả về số mili giây tới lúc trúng đích, 0 khi máy đang tắt chuyển động.
 */
export const fx = (kind, how) => cast(STRIKES[kind] ?? OTHERS[kind], how, Boolean(STRIKES[kind]));
/** Như fx, với một hiệu ứng [mili giây, lúc trúng đích, hàm vẽ]; phần tử thứ sáu, nếu có, là tranh mịn gấp mấy lần, khi đó `at` tính theo ô nhỏ; phần tử thứ bảy là số điểm canvas trong mỗi ô nhỏ. `bottom`: chỉ vẽ từ mép trên màn hình xuống tới đây, để không che chữ đang đọc. `hurts`: mép màn hình lóe đỏ lúc trúng, dùng cho đòn của boss. */
// `host`: đặt canvas vào phần tử này. `floor`: mặt sàn, nếu không theo lệ thường. `wide`: đang quay lùi xa chừng ấy lần, xem js/finale.js. `behind`: phần tử của `host` mà lớp vẽ sau lưng phải nằm dưới. `lift(x, y, cỡ, nghiêng)`: nơi gọi dời nhân vật đi, tính bằng điểm màn hình. `hero`: tâm và chiều cao của nhân vật.
export function cast([ms, land, draw, , , fine = 1, dense = 1], { from = [0, 0], to = from, power = 1, colors = [GOLD], text, bottom, host = document.body, floor, wide = 0, behind, lift, hero } = {}, hurts = false) {
  if (calm()) return 0;
  const cell = CELL / fine;
  const whole = (v) => Math.ceil(v * Math.min(1, dense)) / Math.min(1, dense); // số ô phải chia hết cho điểm canvas
  const [w, tall] = [whole(innerWidth / cell), whole(Math.min(innerHeight, bottom || innerHeight) / cell)];
  if (tall < 1) return ms * land; // sân đấu đã cuộn khỏi màn hình: không có chỗ vẽ, trận vẫn đi đúng nhịp
  const sheet = () => {
    const el = h('canvas', { class: 'fx', width: w * dense, height: tall * dense, 'aria-hidden': 'true', style: `width: ${w * cell}px; height: ${tall * cell}px` });
    const ink = el.getContext('2d');
    ink.scale(dense, dense);
    return [el, ink];
  };
  const [canvas, pen] = sheet();
  const at = { w, h: tall, pen, box: boxer(pen, dense), power, colors, text, fine, wide, floor: floor && floor / cell, from: from.map((v) => v / cell), to: to.map((v) => v / cell), hero: hero?.map((v) => v / cell) };
  if (lift) at.lift = (x, y, size, turn) => lift(x * cell, y * cell, size, turn);
  const [under, ink] = behind ? sheet() : [];
  if (under) { at.back = { pen: ink, box: boxer(ink, dense) }; under.style.zIndex = 0; host.insertBefore(under, behind); }
  host.append(canvas);
  const begin = performance.now();
  const step = (now) => {
    const t = Math.max(0, now - begin) / ms;
    if (t >= 1 || !canvas.isConnected) { under?.remove(); return canvas.remove(); }
    pen.clearRect(0, 0, w, tall);
    ink?.clearRect(0, 0, w, tall);
    draw(at, t);
    if (hurts) sting(at, (t - land) / 0.3);
    return requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return ms * land;
}
/** Dọn các hiệu ứng đang chạy, khi rời trận. */
export const clearFx = () => { for (const el of document.querySelectorAll('.fx')) el.remove(); };
