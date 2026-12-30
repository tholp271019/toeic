// Sáu kỹ năng Huyền thoại, dựng từ sáu bức tranh của chủ app: mỗi bức cắt thành từng lớp (docs/ve-ky-nang.py), ở đây cho các lớp cử động.
// Số đo ở đây tính theo ô nhỏ, mịn gấp FINE lần các kỹ năng khác; riêng tranh thì mỗi ô nhỏ chứa DENSE × DENSE điểm. Mỗi bức tranh rộng 160 ô nhỏ.
import { burst, chance, clamp, mix, out, ring, stroke } from './boss-fx.js';
import { ART, SWORDS } from './skill-art.js';
import { EARTH, FIRE, INK, LEAF, TAU, WATER, WHITE, bolt, boom, dim, disc, flame, flash, floorOf, oval, shade, span } from './skill-pen.js';

export const [FINE, DENSE] = [2, 2];
const DEG = Math.PI / 180;

/* ---------- Tranh ---------- */

const sheets = {}; // tên → { image, ready }; chỉ tải khi cần
function sheetOf(name) {
  if (typeof Image === 'undefined') return {};
  if (!sheets[name]) { const image = Object.assign(new Image(), { src: `art/${name}.png` }); sheets[name] = { image, ready: image.decode().catch(() => { delete sheets[name]; }) }; }
  return sheets[name];
}
const NAMES = { 'blaze-dragon': 'dragon', 'storm-eagle': 'eagle', 'tide-whale': 'whale', 'grove-fist': 'fist', 'cosmos-nova': 'nova', 'cosmos-myriad': 'myriad' };
/** Tải sẵn tranh của kỹ năng `id`, trả về lời hứa xong khi tranh đã sẵn sàng. */
export const artReady = (id) => Promise.resolve(NAMES[id] && sheetOf(NAMES[id]).ready);

/**
 * Đặt lớp `layer` của bức tranh `name`, góc trên trái của cả bức ở (x, y). `size`: cỡ của cả bức. `turn` (độ), `grow`: xoay và phóng quanh điểm `pivot` trong tranh.
 * `wave(cột)`: đẩy từng dải dọc lên xuống, cho thân uốn lượn. `floor`: không vẽ phần thấp hơn mức này.
 */
function layer({ pen, w }, name, part, x, y, { size = 1, alpha = 1, turn = 0, grow = 1, tall = grow, pivot = [80, 80], wave, floor, flip = false } = {}) {
  const { image } = sheetOf(name);
  if (!image?.complete || !image.naturalWidth || alpha <= 0 || grow <= 0) return;
  const [cx, cy, cw, ch, ox, oy] = ART[name][part];
  pen.save();
  if (floor !== undefined) { pen.beginPath(); pen.rect(0, 0, w, floor); pen.clip(); }
  pen.globalAlpha = Math.min(1, alpha);
  pen.imageSmoothingEnabled = size * grow < 0.9; // thu nhỏ mà bỏ bớt điểm thì nét đen bị đứt
  pen.translate(x + pivot[0] * size, y + pivot[1] * size);
  pen.rotate(turn * DEG);
  pen.scale((flip ? -grow : grow) * size, tall * size);
  pen.translate(-pivot[0], -pivot[1]);
  const slice = 6; // mỗi dải lấn sang dải sau một điểm, để không hở khe
  if (wave) for (let i = 0; i < cw; i += slice) { const a = Math.min(slice + 1, cw - i); pen.drawImage(image, cx + i, cy, a, ch, (ox + i) / 2, oy / 2 + Math.round(wave((ox + i) / 2) * 2) / 2, a / 2, ch / 2); } else pen.drawImage(image, cx, cy, cw, ch, ox / 2, oy / 2, cw / 2, ch / 2);
  pen.restore();
}
const faded = (at, alpha, draw) => { if (alpha <= 0) return; at.pen.globalAlpha = Math.min(1, alpha); draw(); at.pen.globalAlpha = 1; };
/** Nảy quá đà một chút rồi về 1. */
const spring = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);
/** Cỡ tranh vừa với sân: chân tranh ở `foot` (ô trong tranh) chạm sàn. */
const fit = (at, foot) => Math.min(1, (floorOf(at) + 5) / foot);
/** Nền màu loang sau lưng cảnh. */
const glow = (at, x, y, r, colors, alpha) => colors.forEach((color, i) => faded(at, alpha, () => disc(at, x, y, r * (1 - i * 0.24), color)));

/* ---------- Hỏa long ---------- */

const MAW = [113, 70]; // miệng rồng trong tranh
const dragon = [1750, 0.42, (at, t) => {
  dim(at, t, 0.72, '#12040c');
  const [x, y] = at.to;
  const size = fit(at, 152);
  const [come, leave] = [out(span(t, 0, 0.24)), span(t, 0.84, 1) ** 2];
  const breathing = span(t, 0.38, 0.42) * (1 - span(t, 0.74, 0.82));
  const rear = span(t, 0.25, 0.35) * (1 - span(t, 0.37, 0.41)); // ngả đầu lấy hơi
  const [px, py] = [mix(-190, x - 66 * size - MAW[0] * size, come) - rear * 7 - leave * 60, floorOf(at) - 152 * size - (1 - come) * 40 - rear * 3 - leave * 190];
  const live = { size, turn: (1 - come) * 24 - rear * 7 + breathing * (3 + Math.sin(t * 150) * 0.5) - leave * 26, pivot: [70, 90], wave: (c) => Math.sin(c * 0.055 - t * 34) * (2.6 + (1 - come) * 6 + leave * 5) * (1 - 0.72 * clamp((c - 60) / 60)) };
  const mouth = [px + MAW[0] * size, py + MAW[1] * size];
  glow(at, px + 80 * size, py + 80 * size, 92 * size, ['#5a0f12', '#8f1e12'], 0.3 * come * (1 - leave));
  layer(at, 'dragon', 'aura', px, py, { size, turn: -t * 70, grow: 0.9 + come * 0.16, alpha: come * 0.9 * (1 - leave) });
  layer(at, 'dragon', 'dragon', px, py, live);
  if (rear > 0) { // hút lửa vào miệng
    for (let i = 0; i < 18; i++) { const p = (t * 10 + chance(i, 2)) % 1; const a = chance(i, 3) * TAU; at.box(mouth[0] + 10 + Math.cos(a) * (1 - p) * 44, mouth[1] + Math.sin(a) * (1 - p) * 44, 3, 3, FIRE[2 + (i % 3)]); }
    disc(at, mouth[0] + 8, mouth[1] + 2, 12 * rear, FIRE[2]); disc(at, mouth[0] + 8, mouth[1] + 2, 8 * rear, FIRE[3]); disc(at, mouth[0] + 8, mouth[1] + 2, 4 * rear, WHITE);
  }
  if (breathing > 0) { // luồng lửa trong tranh nối ra tới con quái
    const [n, front] = [70, span(t, 0.38, 0.43)];
    [[1, FIRE[1]], [0.76, FIRE[2]], [0.52, FIRE[3]], [0.28, FIRE[4]]].forEach(([part, color], level) => {
      for (let i = 0; i < n; i++) { const p = (t * 7.5 + i / n) % 1; if (p < 0.16 || p > front || (level === 3 && p > 0.7)) continue; disc(at, mix(mouth[0], x + 26, p) + (chance(i, 3) - 0.5) * 14 * p, mix(mouth[1], y + 6, p) + (chance(i, 4) - 0.5) * 46 * p, (4 + p * 17) * part * breathing, color); }
    });
    const beat = Math.floor(t * 34) % 3;
    layer(at, 'dragon', 'fire', px, py, { size, turn: live.turn + [0, 4, -3][beat] - 4, grow: breathing * [1.12, 1.24, 1.18][beat], tall: breathing * [1, 0.88, 1.08][beat], pivot: MAW });
  }
  if (t > 0.42 && t < 0.92) for (let i = 0; i < 7; i++) flame(at, x + (i - 3) * 17, floorOf(at) + 4 - Math.abs(i - 3), (22 + chance(i, 2) * 36) * Math.min(1, (t - 0.42) * 12) * (1 - span(t, 0.8, 0.92)), t * 60 + i);
  for (let i = 0; i < 4; i++) boom(at, x + (chance(i, 2) - 0.5) * 60, y + (chance(i, 3) - 0.5) * 48, span(t, 0.42 + i * 0.09, 0.64 + i * 0.09), 60, FIRE.slice(1));
  burst(at, x, y, span(t, 0.42, 0.95), 44 + at.power * 2, 110, FIRE.slice(1), 3, 3);
  flash(at, span(t, 0.42, 0.5), 0.5, FIRE[3]);
}, 0.5, (at) => picture(at, 'dragon', ['aura', 'dragon', 'fire'], '#07061c'), FINE, DENSE];

/* ---------- Đại bàng sấm ---------- */

const [NIGHT, VIOLET, ZAP] = ['#0d0a3a', '#6a2be0', '#31c8ff'];
/** Cả con chim, cánh nâng lên hay hạ xuống theo `flap` (độ). */
function bird(at, x, y, how, flap) {
  const { size = 1, grow = 1, alpha, turn = 0 } = how;
  const all = size * grow;
  // Cánh gắn vào vai, nên vẽ từng cánh quay quanh vai rồi tới thân.
  layer(at, 'eagle', 'left', x, y, { size: all, alpha, turn: turn + flap, pivot: [60, 66] });
  layer(at, 'eagle', 'right', x, y, { size: all, alpha, turn: turn - flap, pivot: [108, 62] });
  layer(at, 'eagle', 'body', x, y + flap * 0.12 * all, { size: all, alpha, turn, pivot: [80, 70] });
}
const eagle = [1750, 0.42, (at, t) => {
  dim(at, t, 0.72, '#04031c');
  const [x, y] = at.to;
  const size = fit(at, 150);
  const [come, dive, leave] = [out(span(t, 0, 0.2)), span(t, 0.3, 0.42) ** 2.2, span(t, 0.84, 1) ** 2];
  const beat = Math.floor(t * 24);
  // Mây giông kéo tới, chớp nháy bên trong.
  const storm = span(t, 0, 0.14) * (1 - span(t, 0.82, 0.98));
  const sky = Math.min(x - 78 * size, at.w - 130 * size);
  layer(at, 'eagle', 'cloud', sky + (1 - storm) * 60, -10, { size: size * 1.12, alpha: storm * (beat % 5 ? 0.94 : 0.6) });
  layer(at, 'eagle', 'cloud', sky - 118 * size - (1 - storm) * 60, -16, { size, alpha: storm * (beat % 4 ? 0.8 : 0.5), flip: true });
  // Lượn ở xa rồi lao thẳng vào con quái, càng gần càng to.
  const near = mix(0.34 + come * 0.16, 1, dive);
  const spot = (d) => { const big = size * mix(0.34 + come * 0.16, 1.02, d); const [cx, cy] = [mix(at.w * 0.3 + Math.sin(t * 14) * 5, Math.min(x, at.w - 66 * size), d), mix(mix(-60, 58 * size, come) + Math.sin(t * 24) * 3, y - 34 * size, d) - Math.sin(d * Math.PI) * 16]; return [cx - 80 * big, cy - 78 * big, big]; };
  const hit = span(t, 0.42, 1);
  const flap = dive > 0 && hit <= 0 ? -16 : Math.sin(t * (hit > 0 ? 40 : 62)) * (hit > 0 ? 9 : 15);
  if (t > 0.1 && t < 0.4) for (let i = 0; i < 4; i++) if ((beat + i) % 3 === 0) { const [a, b, big] = spot(dive); bolt(at, a + (30 + chance(i, beat) * 100) * big, -4, a + (i % 2 ? 128 : 32) * big, b + 40 * big, i + beat, 1, i % 2 ? VIOLET : ZAP, 26); }
  if (dive > 0 && hit <= 0) for (let j = 4; j > 0; j--) { const [a, b, big] = spot(Math.max(0, dive - j * 0.13)); bird(at, a, b, { size: big, alpha: 0.32 - j * 0.06 }, -16); }
  if (hit > 0 && hit < 0.66) {
    const [a, b] = [x - 77 * size, floorOf(at) - 146 * size];
    layer(at, 'eagle', 'bolts', a, b, { size, flip: beat % 2 === 1, grow: 1.15, pivot: [77, 146], alpha: beat % 4 === 3 ? 0.3 : 1 });
    for (let i = 0; i < 3; i++) if ((beat + i) % 3) bolt(at, x + (chance(i, beat) - 0.5) * 120, 8, x + (i - 1) * 26, floorOf(at), i + beat * 2, 3, i % 2 ? VIOLET : ZAP, 36);
  }
  boom(at, x, y, hit, 88, [ZAP, WHITE, '#8f7bff']);
  const [a, b, big] = spot(dive);
  if (hit > 0) layer(at, 'eagle', 'aura', a, b, { size: big, alpha: (beat % 3 ? 1 : 0.4) * (1 - span(t, 0.7, 0.84)), grow: 1 + hit * 0.1 });
  bird(at, a, b - leave * (b + 170), { size: big, grow: near > 0.99 ? 1 + 0.12 * Math.sin(clamp(hit * 5) * Math.PI) : 1 }, flap);
  for (let i = 0; i < 14; i++) { const p = span(hit, chance(i, 6) * 0.3, 1); if (p > 0 && p < 1) { const [fx, fy] = [x + (chance(i, 7) - 0.5) * 180 + Math.sin(p * 9 + i) * 9, y - 80 * chance(i, 8) + p * p * 90]; stroke(at, fx, fy, fx + 9, fy - 5, 4, i % 2 ? '#2b32d8' : VIOLET); stroke(at, fx + 5, fy - 3, fx + 10, fy - 6, 2, ZAP); } } // lông vũ rơi
  flash(at, span(t, 0.42, 0.52), 0.75, '#dff6ff');
}, 0.6, (at) => picture(at, 'eagle', ['cloud', 'bolts', 'aura', 'left', 'right', 'body'], '#05031a'), FINE, DENSE];

/* ---------- Cá voi giáng thế ---------- */

const [DEEP, SEA, TEAL, FOAM] = ['#062a5e', '#0a4f8f', '#22d8d0', '#e9ffff'];
const whale = [1750, 0.42, (at, t) => {
  dim(at, t, 0.7, '#020a24');
  const [x, y] = [at.to[0], floorOf(at)];
  const size = fit(at, 146);
  const [px, py] = [x - 108 * size, y + 4 - 146 * size];
  const [swell, sink] = [span(t, 0, 0.18), span(t, 0.76, 1)];
  const fall = span(t, 0.12, 0.42);
  const hit = span(t, 0.42, 1);
  layer(at, 'whale', 'aura', px, py + ((t * 260) % 24) - 12, { size, alpha: 0.9 * swell * (1 - sink) }); // mưa và bọt
  for (let i = 0; i < 26; i++) { const p = (t * 3.4 + chance(i, 2)) % 1; const rx = chance(i, 3) * at.w * 1.2; faded(at, 0.55 * swell * (1 - sink), () => stroke(at, rx + p * 26, p * y, rx + p * 26 + 4, p * y + 11, 2, i % 3 ? '#1f7fc0' : TEAL)); }
  // Cá voi từ trên trời lao chéo xuống, rồi chìm vào sóng.
  const k = fall ** 1.7;
  const [wx, wy] = [px - (1 - k) * 150 + sink * 26, py - (1 - k) * 150 + Math.sin(hit * 26) * 2 * (1 - hit) + sink ** 1.5 * 170 * size];
  const pose = { size, turn: (1 - k) * -16 + sink * 14, pivot: [90, 80], wave: (c) => Math.sin(c * 0.04 + t * 20) * 1.4 * (1 - c / 150) };
  if (fall > 0 && fall < 1) { // vệt nước kéo theo
    for (let j = 3; j > 0; j--) layer(at, 'whale', 'whale', wx - j * 13, wy - j * 13, { ...pose, alpha: 0.26 - j * 0.06 });
    for (let i = 0; i < 30; i++) { const back = chance(i, 4) * 90; disc(at, wx + (40 + chance(i, 5) * 90) * size - back, wy + (70 + chance(i, 6) * 60) * size - back, 1.5 + chance(i, 7) * 3, i % 3 ? WATER[3] : FOAM); }
  }
  if (fall > 0) layer(at, 'whale', 'whale', wx, wy, { ...pose, floor: y + 16 });
  // Mặt biển phủ kín sàn, tới lúc trúng thì sóng trong tranh dựng lên.
  const sea = swell * (1 - span(t, 0.88, 1));
  const surge = hit > 0 ? spring(span(hit, 0, 0.3)) * (1 - span(t, 0.8, 0.97) ** 2) : 0;
  const top = (c) => y + 8 - sea * 10 - Math.sin(c * 0.07 + t * 26) * 2.5 - Math.sin(c * 0.021 - t * 15) * 3 - surge * 6;
  if (sea > 0) for (let c = 0; c < at.w; c += 2) { const h = top(c); at.box(c, h, 2, at.h - h + 2, SEA); at.box(c, h + 9, 2, at.h - h, DEEP); at.box(c, h, 2, 3, (c >> 1) % 9 < 6 ? FOAM : TEAL); if ((c >> 1) % 11 === 0) at.box(c, h + 6 + chance(c, 2) * 12, 8, 2, TEAL); }
  if (surge > 0) {
    layer(at, 'whale', 'wave', px - 163 * size, py, { size, flip: true, grow: 1.04, tall: surge * 1.04, pivot: [80, 160] }); // soi gương, nên hai ngọn sóng liền nhau
    layer(at, 'whale', 'wave', px, py, { size, grow: 1.04, tall: surge * 1.04, pivot: [108, 160] });
    for (let i = 0; i < 60; i++) { // cột nước bắn lên hai bên
      const p = span(hit, chance(i, 4) * 0.22, 0.5 + chance(i, 4) * 0.4);
      if (p <= 0 || p >= 1) continue;
      const side = i % 2 ? 1 : -1;
      disc(at, x + side * (8 + p * (24 + chance(i, 5) * 90)), y - Math.sin(p * Math.PI) * (50 + chance(i, 6) * 105) * size, (1.5 + chance(i, 7) * 4.5) * (1 - p * 0.5), [WATER[2], TEAL, FOAM][i % 3]);
    }
    for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.1, 0.5 + i * 0.1); if (p > 0 && p < 1) oval(at, x, y + 4, 24 + p * 140, 0.16, 5 * (1 - p) + 1, i % 2 ? FOAM : TEAL); }
  }
  burst(at, x, y - 20, hit, 40 + at.power * 2, 120, [FOAM, TEAL, WATER[2]], 3, 5);
  flash(at, span(t, 0.42, 0.52), 0.6, '#c9fbff');
}, 0.55, (at) => picture(at, 'whale', ['aura', 'whale', 'wave'], '#03051c'), FINE, DENSE];

/* ---------- Nắm đấm thần rừng ---------- */

const [LIME, MOSS] = ['#b8f52e', '#2c6b46'];
const fist = [1650, 0.3, (at, t) => {
  dim(at, t, 0.62, '#04100c');
  const y = floorOf(at);
  const size = fit(at, 146);
  const x = Math.min(at.to[0], at.w - 56 * size);
  const [px, py] = [x - 97 * size, y - 138 * size];
  const middle = [px + 97 * size, py + 44 * size]; // giữa nắm đấm
  const [warn, rise, sink] = [span(t, 0, 0.2), spring(span(t, 0.2, 0.36)), span(t, 0.82, 0.98) ** 2];
  const gone = 1 - span(t, 0.88, 1);
  const root = px + 44 * size; // chỗ cánh tay chui lên khỏi đất
  // Đất nứt, ánh sáng xanh lọt lên.
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; const far = (24 + chance(i, 2) * 64) * out(warn); let [cx, cy] = [root, y + 3]; for (let j = 1; j <= 4; j++) { const [nx, ny] = [root + (s * far * j) / 4, y + 3 + (chance(i, j) - 0.4) * 11]; stroke(at, cx, cy, nx, ny, 4 * gone, INK); stroke(at, cx, cy, nx, ny, 2 * gone, LIME); [cx, cy] = [nx, ny]; } }
  if (warn < 1) for (let i = 0; i < 22; i++) { const p = (t * 7 + chance(i, 3)) % 1; at.box(root + (chance(i, 4) - 0.5) * 90, y - p * 60, 2, 6, i % 2 ? LIME : LEAF[2]); }
  const up = rise * (1 - sink);
  const hit = span(t, 0.3, 1);
  if (up > 0) {
    const shake = hit > 0 && t < 0.5 ? Math.sin(t * 240) * 2.4 * (1 - span(t, 0.3, 0.5)) : 0;
    const [fx, fy] = [px + shake - (1 - up) * 84 * size, py + (1 - up) * 150 * size];
    layer(at, 'fist', 'aura', px, py, { size, turn: -t * 60 + 20, grow: 0.86 + out(clamp(hit * 1.4)) * 0.24, alpha: up * (1 - span(t, 0.7, 0.86)) });
    if (hit > 0) layer(at, 'fist', 'burst', fx, fy, { size, pivot: [97, 44], grow: (0.7 + out(clamp(hit * 2.4)) * 0.55) * (1 + Math.sin(t * 90) * 0.03), alpha: 1 - span(hit, 0.35, 0.62), floor: y + 6 });
    for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.07, 0.36 + i * 0.07); if (p > 0 && p < 1) ring(at, ...middle, 40 + out(p) * 110 * size, 4 * (1 - p) + 1, i % 2 ? WHITE : LIME, i); }
    burst(at, ...middle, hit, 50 + at.power * 2, 150, [LIME, LEAF[3], WHITE], 4);
    layer(at, 'fist', 'fist', fx, fy, { size, pivot: [40, 138], turn: (1 - up) * -14, grow: 1 + 0.06 * Math.sin(clamp(hit * 4) * Math.PI), floor: y + 6 });
  }
  if (hit > 0) {
    for (let i = 0; i < 15; i++) disc(at, root + (i - 7) * 10 * size, y + 6 - (7 - Math.abs(i - 7)) * 0.7, (5 + chance(i, 5) * 6) * gone, EARTH[i % 3]); // đất đùn quanh cánh tay
    for (let i = 0; i < 11; i++) { const s = 2 + chance(i, 6) * 3; at.box(root + (i - 5) * 14 * size, y - 1 - s * gone, 5 * gone, s * gone, i % 2 ? LEAF[2] : LEAF[1]); }
    for (let i = 0; i < 22; i++) { const p = span(hit, chance(i, 5) * 0.12, 0.75); if (p > 0 && p < 1) { const s = 5 + chance(i, 6) * 6; const [a, b] = [root + (chance(i, 3) - 0.4) * 280 * p, y - Math.sin(p * Math.PI) * (50 + chance(i, 4) * 100) * size]; disc(at, a, b, s * 0.5 + 1, INK); disc(at, a, b, s * 0.5, EARTH[1 + (i % 3)]); } } // đá văng
    for (let i = 0; i < 24; i++) { const p = span(hit, 0.06 + chance(i, 7) * 0.3, 1); if (p > 0 && p < 1) { const [a, b] = [x + (chance(i, 8) - 0.6) * 240 + Math.sin(p * 8 + i) * 12, y - 140 * chance(i, 9) * size + p * 60]; stroke(at, a, b, a + 8, b + (i % 2 ? 4 : -4), 5, i % 3 ? '#6fb81c' : MOSS); at.box(a + 2, b, 4, 1, LIME); } } // lá bay
  }
  flash(at, span(t, 0.3, 0.4), 0.6, LEAF[3]);
}, 0.45, (at) => picture(at, 'fist', ['aura', 'burst', 'fist'], '#030a1c'), FINE, DENSE];

/* ---------- Siêu tân tinh ---------- */

const [HOT, ROSE, HAZE] = ['#ff0aa0', '#ff8ae6', '#7a08c8'];
const HEART = [82, 77]; // tâm vụ nổ trong tranh
const nova = [1700, 0.4, (at, t) => {
  dim(at, t, 0.84, '#04031a');
  const [x, y] = at.to;
  const size = fit(at, 150);
  const [px, py] = [x - HEART[0] * size, y - HEART[1] * size];
  for (let i = 0; i < 80; i++) { const lit = chance(i, Math.floor(t * 9)); if (t < 0.92 && lit > 0.25) at.box(chance(i, 2) * at.w, chance(i, 3) * at.h, lit > 0.8 ? 2 : 1, lit > 0.8 ? 2 : 1, i % 4 ? WHITE : ROSE); }
  if (t < 0.4) { // ánh sáng bị hút về một điểm, ngôi sao phình lên rồi sụp lại
    const k = t / 0.4;
    for (let i = 0; i < 34; i++) { const p = (k * 2.6 + chance(i, 5)) % 1; const a = (i / 34) * TAU + p * 1.6; const d = (1 - p) ** 1.3 * 130 + 8; stroke(at, x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a - 0.12) * (d + 16 * (1 - p)), y + Math.sin(a - 0.12) * (d + 16 * (1 - p)), 2, [HOT, ROSE, HAZE, '#ffe98a'][i % 4]); }
    for (let i = 0; i < 3; i++) oval(at, x, y, (64 - i * 14) * (1 - k * 0.6), 0.34, 2, [HAZE, HOT, ROSE][i], t * (14 + i * 6));
    const grow = k < 0.76 ? 0.2 + k * 0.62 : 0.68 * (1 - (k - 0.76) / 0.24) + 0.04;
    layer(at, 'nova', 'core', px, py, { size, pivot: HEART, grow: grow * (1 + Math.sin(t * 160) * 0.07), turn: t * 260 });
    return;
  }
  const hit = span(t, 0.4, 1);
  const open = spring(span(hit, 0, 0.26));
  const leave = span(t, 0.8, 1);
  // Tia sáng xuyên suốt sân, cùng chiều với tia trong tranh.
  const beam = span(hit, 0, 0.05) * (1 - span(hit, 0.5, 0.74));
  if (beam > 0) for (const [wide, color] of [[30, HOT], [20, ROSE], [10, WHITE]]) for (let row = 0; row < at.h; row += 2) { const off = (y - row) * 0.335; const w = wide * beam * size * (0.4 + Math.min(1, Math.abs(row - y) / 80)) * (1 + Math.sin(row * 0.3 + t * 90) * 0.08); at.box(x + off - w / 2, row, w, 2, color); }
  layer(at, 'nova', 'nova', px, py, { size, pivot: HEART, grow: open * (1 + hit * 0.1) + leave * 0.35, turn: (1 - open) * -40 + hit * 5, alpha: 1 - leave ** 1.4 });
  layer(at, 'nova', 'aura', px, py, { size, pivot: HEART, grow: 0.4 + out(hit) * 1.05, turn: hit * 12, alpha: 1 - span(hit, 0.6, 1) });
  layer(at, 'nova', 'core', px, py, { size, pivot: HEART, grow: open * (1 + Math.sin(t * 120) * 0.08) * (1 - leave) });
  for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.1, 0.5 + i * 0.12); if (p > 0 && p < 1) ring(at, x, y, 30 + out(p) * 190, 4 * (1 - p) + 1, [WHITE, HOT, ROSE][i], i); }
  burst(at, x, y, hit, 50 + at.power * 2, 170, [HOT, ROSE, WHITE, '#ffe98a', HAZE], 4);
  flash(at, span(t, 0.4, 0.53), 0.95);
}, 0.58, (at) => picture(at, 'nova', ['aura', 'nova'], '#05031a'), FINE, DENSE];

/* ---------- Vạn Kiếm Quy Tông ---------- */

const [STEEL, CREAM, GOLD, AMBER] = ['#c9d2ee', '#fff3c4', '#ffc62e', '#c97a12'];
/** Một thanh kiếm nhỏ, tâm ở (x, y), mũi quay về góc `turn` (radian), dài `long` ô. */
function blade({ pen }, x, y, turn, long, alpha = 1) {
  const { image } = sheetOf('myriad');
  if (!image?.complete || !image.naturalWidth || alpha <= 0) return;
  const [cx, cy, w, tall] = ART.myriad.sword;
  pen.save();
  pen.globalAlpha = Math.min(1, alpha);
  pen.imageSmoothingEnabled = long < 36;
  pen.translate(x, y);
  pen.rotate(turn);
  pen.scale(long / w, long / w);
  pen.drawImage(image, cx, cy, w, tall, -w / 2, -tall / 2, w, tall);
  pen.restore();
}
const [TIP, GEM] = [[80, 142], [80, 40]]; // mũi cự kiếm và viên ngọc trên chuôi, trong tranh
/** Chùm sáng ở mũi cự kiếm. */
const starAt = (at, x, y, size, t, alpha = 1) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + t * 3; const long = (26 + (i % 2) * 22) * size * (1 + Math.sin(t * 70 + i) * 0.15); faded(at, alpha * 0.7, () => stroke(at, x, y, x + Math.cos(a) * long, y + Math.sin(a) * long * 0.7, 2, i % 2 ? GOLD : CREAM)); } layer(at, 'myriad', 'star', x - TIP[0] * size, y - 145 * size, { size, pivot: [80, 145], grow: 1 + Math.sin(t * 80) * 0.08, alpha }); };
const [LET_GO, FLY] = [0.36, 0.1]; // lúc thanh đầu tiên rời hàng, và mỗi thanh bay bao lâu
const myriad = [2700, 0.64, (at, t) => {
  dim(at, t, 0.86, '#03021a');
  const [x, y] = at.to;
  const floor = floorOf(at);
  const size = Math.min(1.02, (at.h - 2) / 158);
  const [px, py] = [at.w / 2 - 80 * size, 2]; // bức tranh dựng giữa sân trong lúc vận chiêu
  const [open, over] = [out(span(t, 0.02, 0.2)), span(t, 0.46, 0.55)];
  const calm = 1 - over;
  // Vầng sáng và vệt gió vàng.
  glow(at, px + 80 * size, py + 78 * size, 84 * size * open, ['#3a2208', '#5e3a0c'], 0.3 * calm);
  layer(at, 'myriad', 'aura', px, py, { size, alpha: open * calm, grow: 0.6 + open * 0.4 + Math.sin(t * 30) * 0.015, turn: (1 - open) * 90 });
  for (let i = 0; i < 26; i++) { const p = (t * 5 + chance(i, 2)) % 1; faded(at, calm * open, () => at.box(at.w * chance(i, 3), floor - p * 130, 2, 10 * (1 - p), i % 3 ? GOLD : CREAM)); } // kiếm khí bốc lên

  // Kiếm từ hai bên bay vào thế trận như trong tranh, rung lên, rồi lần lượt lao tới con quái.
  const goalOf = (i) => [x + (chance(i, 5) - 0.5) * 56, y + (chance(i, 6) - 0.5) * 60];
  SWORDS.forEach(([ax, ay, deg, long], i) => {
    const side = ax < 80 ? -1 : 1;
    const start = 0.04 + chance(i, 1) * 0.13;
    const show = out(span(t, start, start + 0.12));
    if (show <= 0) return;
    const go = LET_GO + (((i * 31) % SWORDS.length) / SWORDS.length) * 0.17;
    const k = span(t, go, go + FLY);
    const goal = goalOf(i);
    if (k >= 1) { if (i % 2) burst(at, ...goal, span(t, go + FLY, go + FLY + 0.09), 7, 32, [CREAM, GOLD, WHITE], 3, i); return; }
    const shiver = span(t, 0.28, LET_GO) * Math.sin(t * 260 + i) * 1.1;
    const [sx, sy] = [px + ax * size + side * (1 - show) * 150 + shiver, py + ay * size - (1 - show) * 50];
    const base = deg * DEG;
    if (k <= 0) return void blade(at, sx, sy, base, Math.max(9, long) * size, show);
    const bend = [sx + side * 26 * size, sy - 34 * size];
    const path = (p) => [0, 1].map((n) => (1 - p) ** 2 * [sx, sy][n] + 2 * p * (1 - p) * bend[n] + p * p * goal[n]);
    const e = k * k * 0.75 + k * 0.25;
    const [here, next] = [path(e), path(Math.min(1, e + 0.03))];
    for (let j = 1; j < 5; j++) stroke(at, ...path(Math.max(0, e - j * 0.06)), ...path(Math.max(0, e - (j - 1) * 0.06)), Math.max(1, 4 - j), j < 3 ? GOLD : AMBER);
    blade(at, ...here, k < 0.12 ? mix(base, Math.atan2(next[1] - here[1], next[0] - here[0]), k / 0.12) : Math.atan2(next[1] - here[1], next[0] - here[0]), Math.max(14, long) * size);
  });
  // Kiếm từ bốn phương cùng quy về một chỗ.
  for (let i = 0; i < 40; i++) {
    const start = 0.4 + chance(i, 11) * 0.17;
    const k = span(t, start, start + 0.08);
    if (k <= 0 || k >= 1) continue;
    const a = Math.PI + ((i + 0.5) / 40) * Math.PI;
    const far = (1 - k * k) * 210;
    const [sx, sy] = [x + (chance(i, 12) - 0.5) * 40 + Math.cos(a) * far, y + (chance(i, 13) - 0.5) * 40 + Math.sin(a) * far];
    stroke(at, sx + Math.cos(a) * 46, sy + Math.sin(a) * 46, sx, sy, 2, i % 3 ? AMBER : GOLD);
    blade(at, sx, sy, a + Math.PI, (22 + chance(i, 14) * 18) * size);
  }
  if (t > 0.44 && t < 0.62) { const p = (t * 16) % 1; ring(at, x, y, 20 + p * 38, 3 * (1 - p) + 1, p > 0.5 ? AMBER : CREAM); }

  // Cự kiếm: hiện ra giữa trận, bay vút lên, rồi giáng xuống đầu con quái.
  const fade = 1 - span(t, 0.88, 0.99);
  if (t < 0.56) {
    const birth = span(t, 0.08, 0.24);
    const [gx, gy] = [px, py - (1 - out(birth)) * 40 + Math.sin(t * 20) * 1.5 - over ** 2 * 230];
    layer(at, 'myriad', 'great', gx, gy, { size, alpha: birth });
    if (birth === 1 && over < 1) starAt(at, gx + TIP[0] * size, gy + TIP[1] * size, size, t, span(t, 0.24, 0.3) * (1 - over));
    if (birth > 0 && birth < 1) ring(at, gx + GEM[0] * size, gy + GEM[1] * size, 60 * (1 - birth) + 6, 2, GOLD, t * 9);
  } else if (fade > 0) {
    const fall = span(t, 0.56, 0.64) ** 2;
    const big = Math.min(1, (floor - 4) / 118); // chuôi vẫn nằm trong sân lúc kiếm cắm xuống
    const wide = 36 * span(t, 0.55, 0.62) * (1 - span(t, 0.7, 0.86));
    faded(at, 0.4, () => at.box(x - wide, 0, wide * 2, floor, AMBER)); faded(at, 0.55, () => at.box(x - wide * 0.5, 0, wide, floor, CREAM));
    layer(at, 'myriad', 'great', x - 80 * big, mix(-170, floor + 6 - TIP[1] * big, fall), { size: big, alpha: fade });
    if (fall === 1) disc(at, x, floor + 5, 20, '#1d1634', 0.22);
  }
  const hit = span(t, 0.64, 1);
  if (hit > 0) {
    for (let i = 0; i < 4; i++) { const p = span(hit, i * 0.08, 0.5 + i * 0.08); if (p > 0 && p < 1) oval(at, x, floor + 2, 24 + out(p) * 160, 0.2, 8 * (1 - p) + 1, i % 2 ? GOLD : WHITE); }
    for (let i = 0; i < 9; i++) { // kiếm nhỏ cắm quanh cự kiếm
      const from = Math.abs(i - 4);
      if (!from) continue;
      const drop = span(hit, 0.05 + from * 0.04, 0.16 + from * 0.04) ** 2;
      if (drop > 0) blade(at, x + (i - 4) * 23, mix(-30, floor - 14 + (i % 2) * 5, drop), Math.PI / 2 + (4 - i) * 0.1, 40 * size, fade);
    }
    starAt(at, x, floor, size * 1.3, t, 1 - span(hit, 0.35, 0.6));
    for (let i = 0; i < 34; i++) { const p = span(hit, chance(i, 21) * 0.4, 0.5 + chance(i, 21) * 0.5); if (p > 0 && p < 1) at.box(x + (chance(i, 22) - 0.5) * 180, floor - p * 140 * (0.4 + chance(i, 23)), 2, 7 * (1 - p) + 1, i % 3 ? GOLD : STEEL); } // kiếm khí tan dần
    burst(at, x, floor - 20, hit, 56 + at.power * 2, 160, [CREAM, WHITE, GOLD, AMBER], 4);
    boom(at, x, floor - 24, span(t, 0.64, 0.84), 104, [CREAM, GOLD, WHITE]);
  }
  flash(at, span(t, 0.64, 0.74), 0.9, '#fff8dc');
}, 0.33, (at) => {
  picture(at, 'myriad', ['aura'], '#04021a');
  const size = at.w / 160;
  for (const [x, y, deg, long] of SWORDS) blade(at, x * size, y * size, deg * DEG, long * size);
  layer(at, 'myriad', 'great', 0, 0, { size });
  layer(at, 'myriad', 'star', 0, 0, { size, grow: 1.1, pivot: [80, 145] });
}, FINE, DENSE];

/** Cả bức tranh, thu vừa khung vuông: hình nhỏ của kỹ năng. */
function picture(at, name, parts, color) {
  shade(at, 1, color);
  for (const part of parts) layer(at, name, part, 0, 0, { size: at.w / 160 });
}

/** [mili giây, lúc trúng đích, hàm vẽ, lúc đẹp nhất, hàm vẽ hình nhỏ trên khung vuông, độ mịn của nét, số điểm trong mỗi ô nhỏ]. */
export const LEGENDS = { 'blaze-dragon': dragon, 'storm-eagle': eagle, 'tide-whale': whale, 'grove-fist': fist, 'cosmos-nova': nova, 'cosmos-myriad': myriad };
