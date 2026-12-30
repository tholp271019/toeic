// Cảnh ngoài trời nhìn từ phòng riêng: cửa sổ, tường kính, khoang tàu và các bức tranh phong cảnh. Trời đổi theo giờ thật và theo chuyện hôm nay ở thị trấn.
// Mỗi cảnh chỉ tính theo giây `t` và `air`, không giữ trạng thái, nên vẽ lại lúc nào cũng ra đúng khung đó.
import { disc } from './town-draw.js';

const { PI, abs, floor, max, min, round, sin, cos, sqrt } = Math;
const mod = (n, m) => ((n % m) + m) % m;
const fine = (n) => round(n * 4) / 4; // canvas của phòng phóng 4 lần, nên trôi từng phần tư điểm ảnh vẫn nét
const pick = (i, n) => mod(floor(sin(i * 127.1 + 11.7) * 43758.5), n); // số "ngẫu nhiên" cố định cho mỗi i

/** Cọ vẽ trong một ô chữ nhật: gốc tọa độ ở góc ô, phần thừa ra ngoài bị cắt. */
const pane = (R, x, y, w, h) => (i, j, a, b, color) => {
  const [left, top, right, foot] = [max(0, i), max(0, j), min(w, i + a), min(h, j + b)];
  if (right > left && foot > top) R(x + left, y + top, right - left, foot - top, color);
};
/** Cọ vẽ trong một ô tròn bán kính `r`, gốc tọa độ ở tâm. */
const porthole = (R, cx, cy, r) => (i, j, a, b, color) => {
  for (let k = max(round(j), -r); k < min(round(j + b), r + 1); k++) {
    const half = round(sqrt(r * r - k * k));
    const [left, right] = [max(i, -half), min(i + a, half)];
    if (right > left) R(cx + left, cy + k, right - left, 1, color);
  }
};

/** Buổi trưa đẹp trời, dùng khi không biết giờ. `phase`: 'day', 'dusk' hoặc 'night'. `hour`: giờ trong ngày, có phần lẻ. */
export const NOON = { phase: 'day', hour: 10, rain: false };
const SKIES = {
  day: ['#63aee8', '#7fc0f0', '#a3d5f7', '#cdeafb'], dusk: ['#5a5899', '#a0689b', '#ea8d6f', '#ffcb8c'], night: ['#10183a', '#18224c', '#222e60', '#303d75'],
  wet: ['#74838f', '#8593a0', '#97a4b0', '#abb7c1'], wetNight: ['#151b30', '#1c2338', '#242c42', '#2d364d'],
};
const skyOf = ({ phase, rain }) => SKIES[rain ? (phase === 'night' ? 'wetNight' : 'wet') : phase];
function sky(B, w, h, air) {
  const colors = skyOf(air);
  const step = h / colors.length;
  colors.forEach((c, i) => B(0, floor(i * step), w, Math.ceil(step) + 1, c));
  colors.slice(1).forEach((c, i) => { const y = floor((i + 1) * step) - 1; for (let x = i % 2; x < w; x += 2) B(x, y, 1, 1, c); });
}
function stars(B, w, h, t, n) {
  for (let i = 0; i < n; i++) {
    const glow = 0.55 + 0.45 * sin(t * (0.7 + pick(i + 40, 9) / 6) + i * 2.3);
    const big = i % 6 === 0;
    B(pick(i, w), pick(i + 90, h), big ? 2 : 1, big ? 2 : 1, i % 3 ? `rgba(255,246,214,${glow.toFixed(2)})` : `rgba(176,196,255,${glow.toFixed(2)})`);
  }
  const at = mod(t, 13); // thỉnh thoảng một ngôi sao băng
  if (at < 0.9) { const k = floor(t / 13); const [x, y] = [pick(k, w - 30) + at * 46, pick(k + 7, floor(h / 3)) + at * 15]; for (let i = 0; i < 9; i++) B(fine(x - i * 1.6), fine(y - i * 0.5), 2, 1, `rgba(255,255,255,${((1 - i / 9) * (1 - at)).toFixed(2)})`); }
}
/** Mặt trời hoặc mặt trăng đi từ trái sang phải theo giờ. Trả về hoành độ để rọi xuống nước. */
function orb(B, w, h, { phase, hour }, r = 4) {
  const night = phase === 'night';
  const k = night ? mod(hour - 18.5, 24) / 11 : (hour - 5.5) / 13;
  const [x, y] = [round(w * (0.12 + 0.76 * min(1, max(0, k)))), round(h * (0.72 - 0.5 * sin(PI * min(1, max(0, k)))))];
  if (night) { disc(B, x, y, r, '#fff0c4'); B(x - 1, y - 1, 2, 1, '#e6d49c'); B(x + 1, y + 1, 1, 1, '#e6d49c'); disc(B, x, y, r + 3, 'rgba(255,240,196,.12)'); } else { disc(B, x, y, r + 3, 'rgba(255,238,170,.28)'); disc(B, x, y, r, phase === 'dusk' ? '#ffb45c' : '#ffe98c'); }
  return x;
}
const PUFF = { day: ['#ffffff', '#dfeefa'], dusk: ['#ffd9c2', '#d99aa6'], night: ['#3c4a80', '#2f3b6c'] };
function clouds(B, w, top, deep, t, { phase, rain }, n = 3) {
  const [light, shade] = rain ? (phase === 'night' ? ['#39435c', '#2b344b'] : ['#c5ced6', '#98a5b1']) : PUFF[phase];
  const count = rain ? n * 2 : n;
  const span = w + 34;
  for (let i = 0; i < count; i++) {
    const wide = 12 + pick(i + 3, 9);
    const x = fine(mod((i * span) / count + pick(i, 14) + t * (0.9 + (i % 3) * 0.55), span) - 28);
    const y = top + pick(i + 20, max(1, deep));
    B(x, y + 3, wide, 3, light); B(x + 3, y + 1, wide - 7, 3, light); B(x + 5, y, max(3, wide - 13), 2, light); B(x + 1, y + 6, wide - 2, 1, shade);
  }
}
/** Chim vỗ cánh bay ngang. Đêm và lúc mưa thì không có. */
function birds(B, w, y, t, { phase, rain }, color = '#3c4a63', n = 3) {
  if (phase === 'night' || rain) return;
  const x = mod(t * 7, w * 2.4) - 16;
  for (let i = 0; i < n; i++) {
    const [a, b] = [fine(x - i * 8), fine(y + (i % 2) * 4 + sin(t * 1.3 + i) * 1.5)];
    const up = sin(t * 9 + i * 1.7) > 0;
    B(a + 2, b, 1, 1, color); B(a, b + (up ? -1 : 1), 2, 1, color); B(a + 3, b + (up ? -1 : 1), 2, 1, color);
  }
}
/** Mưa rơi chéo bên ngoài và vài giọt trườn xuống mặt kính. */
function rainfall(B, w, h, t, { rain }, glass = true) {
  if (!rain) return;
  for (let i = 0; i < (w * h) / 90; i++) { const drop = mod(t * (70 + pick(i, 30)) + pick(i + 5, h * 3), h + 6) - 6; B(fine(mod(pick(i + 50, w) - drop * 0.18, w)), fine(drop), 1, 4, 'rgba(214,230,244,.5)'); }
  if (glass) for (let i = 0; i < w / 9; i++) { const slide = mod(t * (1.5 + pick(i, 4)) + pick(i + 9, 60), h + 14); const [x, y] = [pick(i + 70, w), slide - 6]; B(x, fine(y), 1, 2, 'rgba(255,255,255,.75)'); B(x, fine(y - 5), 1, 5, 'rgba(255,255,255,.2)'); }
}
const SEA = { day: ['#2f8fc4', '#7cc9ec', '#ffffff'], dusk: ['#5a5f9e', '#e79a7e', '#ffd9a0'], night: ['#17305c', '#33558c', '#dfe6ff'], wet: ['#55707f', '#8399a6', '#a9b9c3'] };
/** Mặt biển từ hàng `y`: sóng lăn tăn, và vệt sáng dưới mặt trời ở hoành độ `shine`. */
function sea(B, w, y, h, t, air, shine) {
  const [base, wave, spark] = SEA[air.rain && air.phase !== 'night' ? 'wet' : air.phase];
  B(0, y, w, h, base); B(0, y, w, 1, wave);
  for (let i = 0; i < (w * h) / 40; i++) { const j = 2 + pick(i, max(1, h - 2)); B(fine(mod(pick(i + 30, w) + t * (1 + j / 5) + sin(t + i) * 1.5, w + 8) - 8), y + j, 3 + floor(j / 2), 1, wave); }
  if (!air.rain) for (let j = 1; j < h; j++) if (sin(t * 3 + j * 2.1) > -0.35) B(shine - 1 - floor(j / 3) + round(sin(t * 2 + j * 1.7) * 1.4), y + j, 2 + floor(j / 2), 1, spark);
}
/** Thuyền buồm trôi ngang, bập bềnh theo sóng. Ban đêm có đèn. */
function boat(B, w, y, t, { phase }, big = false) {
  const x = fine(mod(t * 1.6 + w * 0.55, w + 30) - 18);
  const at = fine(y + sin(t * 1.5) * 0.75);
  const n = big ? 9 : 6;
  for (let i = 0; i < n; i++) B(x + n * 0.75, at - n - 1 + i, 1 + i * 0.75, 1, phase === 'night' ? '#aeb9dc' : '#ffffff');
  B(x + n * 0.75 - 1, at - n - 2, 1, n + 2, '#5a3a22'); B(x, at, n * 1.8, 2, '#b8433a'); B(x + 1, at + 2, n * 1.8 - 2, 1, '#8a2f28');
  if (phase === 'night') { B(x + n * 0.75 - 1, at - n - 3, 1, 1, '#ffe08a'); B(x + n * 0.75 - 2, at + 3, 3, 1, 'rgba(255,224,138,.5)'); }
}
function hills(B, w, y, t, { phase, rain }) {
  const tone = rain ? 'wet' : phase;
  const [far, near] = { day: ['#8cc7a5', '#5faf6b'], dusk: ['#8b6a93', '#5d5878'], night: ['#24325c', '#1b2748'], wet: ['#7f9a97', '#5f8276'] }[tone];
  for (let x = 0; x < w; x += 2) { const a = round(5 + 3 * sin(x / 17) + 2 * sin(x / 7 + 2)); B(x, y - a, 2, 30, far); }
  for (let x = 0; x < w; x += 2) { const b = round(1 + 3 * sin(x / 23 + 4)); B(x, y - b + 4, 2, 30, near); }
}

/* ---------- Tường kính, vẽ kín cả bức tường rộng W cao H ---------- */

export const VIEWS = {
  'paper-night'(R, W, H, t) {
    const B = pane(R, 0, 0, W, H);
    B(0, 0, W, H, '#1c2450'); B(0, 18, W, 12, '#232c5e'); B(0, 30, W, 18, '#2c376e');
    for (let i = 0; i < 40; i++) { const x = i * 4.2; B(x, 20 + sin(i / 5 + t * 0.12) * 7, 5, 5, 'rgba(150,160,255,.10)'); B(x, 23 + sin(i / 5 + 0.6 + t * 0.12) * 7, 4, 3, 'rgba(236,190,255,.10)'); }
    stars(B, W, H - 6, t, 52); disc(B, 140, 13, 9, 'rgba(255,233,163,.12)'); disc(B, 140, 13, 6, '#ffe9a3'); disc(B, 143, 11, 5, '#1c2450');
  },
  'paper-city'(R, W, H, t, air) {
    const B = pane(R, 0, 0, W, H);
    const { phase, rain } = air;
    const night = phase === 'night';
    sky(B, W, H, air); if (night && !rain) stars(B, W, 22, t, 22); if (!rain) orb(B, W, 34, air, 5); clouds(B, W, 1, 12, t, air, 3); birds(B, W, 12, t, air);
    if (!rain) { const x = fine(W + 20 - mod(t * 5 + 30, W * 2.2)); B(x, 7, 7, 1, night ? '#8b97c4' : '#ffffff'); B(x + 5, 5, 2, 2, night ? '#8b97c4' : '#ffffff'); B(x + 3, 8, 2, 1, night ? '#6b77a4' : '#cfdcec'); if (mod(t, 1.2) < 0.25) B(x, 7, 1, 1, '#ff5a4f'); }
    const tone = rain && !night ? ['#8593a3', '#5f6e80', '#4f5d6f'] : { day: ['#9db8dc', '#6b84b8', '#56709f'], dusk: ['#a07a9e', '#5d4f80', '#4a4070'], night: ['#26305c', '#2f3b6d', '#252f5a'] }[phase];
    [20, 27, 16, 31, 23, 18, 29, 21, 25, 17, 30, 22].forEach((n, i) => B(i * 14 - 3, H - n, 12, n, tone[0]));
    [14, 24, 18, 32, 20, 27, 15, 36, 22, 29, 17, 25, 34, 19, 28, 16].forEach((n, i) => {
      B(i * 10, H - n, 9, n, tone[1 + (i % 2)]);
      for (let y = H - n + 3; y < H - 13; y += 4) for (const x of [2, 5]) {
        const key = i * 31 + y * 7 + x;
        const lit = pick(key + floor(t / 11 + pick(key, 11) / 11), 10) < (night ? 6 : phase === 'dusk' || rain ? 4 : 1); // người ta bật rồi tắt đèn
        B(i * 10 + x, y, 2, 2, lit ? (pick(key, 4) ? '#ffe08a' : '#ffc46b') : night ? '#1a2246' : phase === 'dusk' ? '#4a3f68' : '#a9c4e6');
      }
      if (n > 33 && mod(t + i, 2) < 1) B(i * 10 + 4, H - n - 2, 1, 2, '#ff5a4f');
    });
    B(0, H - 13, W, 1, night ? '#59658f' : '#d5dde8'); B(0, H - 12, W, 2, night ? '#454f78' : '#aab6c6'); for (let x = 6; x < W; x += 22) B(x, H - 10, 2, 6, night ? '#39426a' : '#93a0b2');
    const train = fine(mod(t * 24, W * 3.4) - 60); // tàu trên cao
    if (train < W) { B(train, H - 18, 50, 5, '#f2f5f9'); B(train, H - 15, 50, 1, '#e0523f'); for (let i = 3; i < 48; i += 5) B(train + i, H - 17, 3, 2, night || phase === 'dusk' ? '#ffe08a' : '#5d7ea8'); B(train + 50, H - 16, 2, 3, '#f2f5f9'); if (night) B(train + 52, H - 15, 7, 1, 'rgba(255,240,180,.6)'); }
    B(0, H - 9, W, 5, night ? '#1d2440' : '#727d8d'); for (let x = 0; x < W; x += 9) B(x, H - 7, 4, 1, night ? '#4a5478' : '#c9d1db');
    for (let i = 0; i < 7; i++) { const right = i % 2; const x = fine(mod((right ? 1 : -1) * t * (9 + pick(i, 6)) + i * 41, W + 16) - 8); const y = right ? H - 6 : H - 9; B(x, y, 6, 2, ['#d8443a', '#f2b632', '#f4f1ea', '#3f8fd6'][i % 4]); B(x + 1, y - 1, 3, 1, '#cfe3f3'); if (night) { B(right ? x + 6 : x - 2, y + 1, 2, 1, '#fff3b0'); B(right ? x - 1 : x + 6, y + 1, 1, 1, '#ff5a4f'); } }
    rainfall(B, W, H, t, air);
    for (let x = 0; x < W; x += 40) R(x, 0, 2, H, '#e8edf5'); R(0, 0, W, 2, '#e8edf5');
  },
  'room-sea'(R, W, H, t, air) {
    const B = pane(R, 0, 0, W, H);
    const night = air.phase === 'night';
    sky(B, W, 26, air); if (night && !air.rain) stars(B, W, 20, t, 26);
    const x = air.rain ? 0 : orb(B, W, 30, air, 5);
    clouds(B, W, 1, 9, t, air, 3); birds(B, W, 13, t, air, '#ffffff', 4); sea(B, W, 24, H - 24, t, air, x);
    const cape = night ? '#1b2748' : air.phase === 'dusk' ? '#6b5a84' : '#6fa58c'; B(W - 22, 21, 22, 3, cape); B(W - 15, 19, 15, 2, cape); B(W - 9, 12, 3, 8, night ? '#8d97bd' : '#ffffff'); B(W - 9, 15, 3, 1, '#d23b2f'); B(W - 9, 10, 3, 2, '#ffe17a');
    if (night) { const turn = cos(t * 0.9); const long = round(abs(turn) * 60); for (let i = 0; i < long; i += 3) B(turn > 0 ? W - 9 - i - 3 : W - 6 + i, 10 - floor(i / 14), 3, 2 + floor(i / 10), `rgba(255,236,160,${(0.42 * (1 - i / 64)).toFixed(2)})`); }
    boat(B, W, 28, t, air, true);
    const sand = night ? ['#6b6a7c', '#575a72'] : air.phase === 'dusk' ? ['#e3b58c', '#c4937a'] : air.rain ? ['#c3b697', '#a69c84'] : ['#f2dba6', '#d9bd82'];
    for (let i = 0; i < W; i += 4) { const edge = fine(37 + sin(t * 0.8 + i / 19) * 1.6 + sin(t * 1.7 + i / 7) * 0.6); B(i, edge, 4, H, sand[1]); B(i, fine(40 + sin(i / 19) * 1.2), 4, H, sand[0]); B(i, edge - 1, 4, 1, night ? '#a9b8dc' : '#ffffff'); B(i, edge - 3, 3, 1, 'rgba(255,255,255,.35)'); }
    rainfall(B, W, H, t, air);
    for (let i = 0; i < W; i += 52) R(i, 0, 3, H, '#f7f8fc'); R(0, 0, W, 2, '#f7f8fc');
  },
  'room-ship'(R, W, H, t) {
    R(0, 0, W, H, '#aeb9d0'); for (let x = 0; x < W; x += 32) { R(x, 0, 1, H, '#7f8cab'); R(x + 1, 0, 1, H, '#cfd8ea'); } R(0, 36, W, 3, '#5b6b94');
    for (let x = 4, i = 0; x < W; x += 10, i++) R(x, 37, 4, 1, sin(t * 3 + i * 1.9) > 0.2 ? '#27d3e8' : i % 3 ? '#1d6f8a' : '#ff8a3c');
    [[24, '#f2b45a', '#d18a35'], [80, '#5fb0ea', '#3f86c4'], [136, '#c7adf5', '#9c7fd6']].forEach(([cx, color, dark], k) => {
      disc(R, cx, 18, 14, '#5b6b94'); disc(R, cx, 18, 12, '#0f1330');
      const B = porthole(R, cx, 18, 12);
      for (let i = 0; i < 16; i++) { const speed = 2 + (i % 4) * 3; B(fine(mod(pick(i + k * 20, 30) - t * speed, 30) - 15), pick(i + k * 9, 23) - 11, speed > 7 ? 2 : 1, 1, speed > 7 ? '#ffffff' : '#8f9bd0'); }
      const x = fine(mod(70 - t * 1.6 + k * 26, 96) - 30); // hành tinh trôi qua
      disc(B, round(x), 3, 6, dark); disc(B, round(x) - 1, 2, 5, color); B(round(x) - 9, 3, 18, 1, 'rgba(255,255,255,.5)');
      B(-8, -7, 3, 1, 'rgba(143,224,247,.8)'); B(-9, -6, 1, 3, 'rgba(143,224,247,.8)');
    });
  },
  'paper-garden'(R, W, H, t, air) {
    const B = pane(R, 0, 0, W, H);
    const { phase, rain } = air;
    const night = phase === 'night';
    sky(B, W, 34, air); if (night && !rain) stars(B, W, 26, t, 34); if (!rain) orb(B, W, 34, air, 5); clouds(B, W, 1, 12, t, air, 4); birds(B, W, 11, t, air);
    if (!night && !rain) { const [x, y] = [fine(mod(t * 1.1 + 40, W + 40) - 20), fine(9 + sin(t * 0.5) * 2)]; disc(B, round(x), round(y), 4, '#e0523f'); B(round(x) - 1, round(y) - 4, 3, 8, '#ffd23f'); B(round(x) - 1, round(y) + 6, 3, 2, '#8a5a2b'); }
    hills(B, W, 31, t, air);
    const leaf = night ? ['#1d3a3a', '#28504a'] : phase === 'dusk' ? ['#4d5a4a', '#75794f'] : ['#3a8f3c', '#6cc05c'];
    for (const [x, n, r] of [[14, 12, 7], [58, 9, 5], [104, 13, 8], [148, 10, 6]]) { const sway = fine(sin(t * 1.1 + x) * (rain ? 1.6 : 0.8)); B(x - 1, 40 - n, 3, n + 4, night ? '#2a2438' : '#7a5230'); disc(B, x + sway, 40 - n - r + 2, r, leaf[0]); disc(B, x - 1 + sway * 1.4, 39 - n - r, r - 3, leaf[1]); }
    B(0, 40, W, 8, night ? '#1f3d38' : phase === 'dusk' ? '#647048' : '#74bd5f');
    const plank = night ? ['#7f8ab0', '#5f6a92'] : ['#ffffff', '#d5dbe2'];
    B(0, 35, W, 2, plank[1]); B(0, 41, W, 2, plank[1]); for (let x = 1; x < W; x += 8) { B(x, 32, 5, 13, plank[0]); B(x + 1, 31, 3, 1, plank[0]); B(x + 4, 32, 1, 13, plank[1]); }
    if (night) { if (!rain) for (let i = 0; i < 9; i++) { const glow = sin(t * 1.6 + i * 2.1); if (glow > 0) B(fine(pick(i, W) + sin(t * 0.5 + i) * 7), fine(24 + pick(i + 4, 18) + cos(t * 0.7 + i) * 4), 1, 1, `rgba(226,255,130,${glow.toFixed(2)})`); } } else if (!rain) for (let i = 0; i < 3; i++) { const [x, y] = [fine(mod(t * 3 + i * 60, W + 12) - 6 + sin(t * 1.4 + i) * 5), fine(26 + i * 3 + sin(t * 2.2 + i * 2) * 4)]; const open = sin(t * 11 + i) > 0 ? 2 : 1; const c = ['#ff8a3c', '#ff9fc0', '#8fd0f0'][i]; B(x - open, y - 1, open, 3, c); B(x + 1, y - 1, open, 3, c); B(x, y - 1, 1, 3, '#3a2a22'); }
    rainfall(B, W, H, t, air, false);
  },
};

/* ---------- Đồ treo tường có phong cảnh, góc trên bên trái ở (x, y) ---------- */

export const SIGHTS = {
  window(R, x, y, t, air) {
    R(x + 1, y + 1, 30, 27, '#fff');
    const B = pane(R, x + 3, y + 3, 26, 23);
    sky(B, 26, 16, air); if (air.phase === 'night' && !air.rain) stars(B, 26, 12, t, 9);
    const shine = air.rain ? 0 : orb(B, 26, 17, air, 2);
    clouds(B, 26, 0, 7, t, air, 2); birds(B, 26, 6, t, air, '#3c4a63', 2); hills(B, 26, 15, t, air); sea(B, 26, 15, 8, t, air, shine); boat(B, 26, 18, t, air); rainfall(B, 26, 23, t, air);
    R(x + 15, y + 3, 2, 23, '#fff'); R(x + 3, y + 14, 26, 2, '#fff'); R(x - 1, y + 28, 34, 3, '#e3dccb');
  },
  skyline(R, x, y, t) {
    const B = pane(R, x + 3, y + 4, 26, 23);
    B(0, 0, 26, 23, '#2b3566'); B(0, 0, 26, 6, '#4a3f80'); stars(B, 26, 11, t, 9); disc(B, 21, 5, 3, '#ffe9a3');
    for (const [i, n, w, c] of [[1, 11, 4, '#5b6aa8'], [5, 16, 5, '#43508a'], [10, 9, 4, '#5b6aa8'], [14, 19, 4, '#6f7fc0'], [18, 12, 4, '#43508a'], [22, 8, 4, '#5b6aa8']]) { B(i, 23 - n, w, n, c); for (let j = 24 - n; j < 21; j += 3) for (const k of [1, 3]) if (k < w && pick(i * 9 + j * 5 + k + floor(t / 5 + pick(j + k + i, 5) / 5), 5) < 3) B(i + k, j + 1, 1, 1, '#ffd98a'); }
    if (mod(t, 1.6) < 0.8) B(15, 1, 1, 3, '#d1453b');
  },
  'poster-lighthouse'(R, x, y, t) {
    const B = pane(R, x + 4, y + 3, 24, 25);
    B(0, 0, 24, 8, '#8e7cc3'); B(0, 8, 24, 5, '#d98fa8'); B(0, 13, 24, 6, '#f6b98a'); B(0, 18, 24, 7, '#2c6fa6');
    for (let i = 0; i < 6; i++) B(fine(mod(pick(i, 24) + t * (1 + (i % 3) * 0.6), 30) - 6), 19 + (i % 5), 5, 1, '#8fcaf2');
    B(fine(mod(t * 0.9, 40) - 8), 17, 5, 1, '#5a3a22'); B(fine(mod(t * 0.9, 40) - 8) + 2, 14, 2, 3, '#ffffff');
    const turn = cos(t * 1.1); const long = round(abs(turn) * 15); // đèn quay
    for (let i = 0; i < long; i++) B(turn > 0 ? 12 - i : 19 + i, 4 - floor(i / 6), 1, 2 + floor(i / 3), `rgba(255,240,184,${(0.85 - i / 22).toFixed(2)})`);
    B(10, 16, 12, 6, '#4b4f57'); B(13, 6, 6, 12, '#fff'); B(13, 9, 6, 2, '#d23b2f'); B(13, 13, 6, 2, '#d23b2f'); B(12, 3, 8, 3, '#ffe17a'); B(13, 1, 6, 2, '#d23b2f');
  },
  'poster-festival'(R, x, y, t) {
    const B = pane(R, x + 4, y + 3, 24, 25);
    const lamp = (i, j, c, k) => { const [a, b] = [i + round(sin(t * 1.3 + k) * 1.2), j + (sin(t * 0.9 + k * 2) > 0 ? 1 : 0)]; B(a + 2, b, 5, 1, c); B(a, b + 1, 9, 3, c); B(a + 4, b + 4, 1, 4, '#f4f1ea'); };
    B(0, 0, 24, 25, '#274b7a'); stars(B, 24, 20, t, 8);
    const at = mod(t, 3.2); if (at < 1.4) { const k = floor(t / 3.2); const [cx, cy, r] = [5 + pick(k, 14), 4 + pick(k + 3, 8), 1 + at * 5]; const c = ['#ffd23f', '#ff9fc0', '#8fe0f7'][mod(k, 3)]; for (let i = 0; i < 8; i++) B(round(cx + cos((i * PI) / 4) * r), round(cy + sin((i * PI) / 4) * r), 1, 1, c); }
    lamp(1, 2, '#ff6b5e', 0); lamp(13, 4, '#ffd23f', 1); lamp(6, 11, '#6fd08a', 2); lamp(15, 14, '#d78bf0', 3); B(2, 22, 20, 2, '#f4f1ea');
  },
};
/** Nắng hoặc trăng hắt xuống sàn dưới một ô kính rộng `w`. */
export function daylight(R, x, y, w, { phase, rain }) {
  if (rain) return;
  const color = { day: 'rgba(255,246,200,.2)', dusk: 'rgba(255,170,100,.18)', night: 'rgba(170,190,255,.08)' }[phase];
  for (let j = 0; j < 15; j++) R(x + 3 + floor(j / 2), y + j, w, 1, color);
}
