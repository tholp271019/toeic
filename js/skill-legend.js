// Bốn kỹ năng Huyền thoại có hình vẽ riêng: Hỏa long, Đại bàng sấm, Nắm đấm thần rừng, và chiêu cuối Vạn Kiếm Quy Tông.
// Tranh ở đây mịn gấp FINE lần các kỹ năng khác: `at.from`, `at.to`, `at.w`, `at.h` đều tính theo ô nhỏ. Hình ở js/skill-art.js, do docs/ve-ky-nang.py vẽ ra.
import { burst, chance, clamp, mix, out, ring, stroke } from './boss-fx.js';
import { CUTS, SHEET } from './skill-art.js';
import { EARTH, FIRE, INK, LEAF, SPARK, TAU, WHITE, bolt, boom, dim, disc, flame, flash, floorOf, oval, shade, span } from './skill-pen.js';

export const FINE = 2;
const sheet = typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: SHEET });
/** Xong khi hình đã sẵn sàng, để hình nhỏ vẽ một lần thì chờ cho đủ. */
export const artReady = sheet ? sheet.decode().catch(() => undefined) : Promise.resolve();

/** Đặt hình `name` với tâm ở (x, y). `n`: khung thứ mấy, `show`: chỉ hiện phần trên, từ 0 tới 1. */
function stamp({ pen }, name, x, y, { n = 0, size = 1, alpha = 1, show = 1 } = {}) {
  if (!sheet || alpha <= 0 || show <= 0) return;
  const [cx, cy, w, tall] = CUTS[name][n];
  const cut = Math.max(1, Math.round(tall * show));
  pen.globalAlpha = Math.min(1, alpha);
  pen.imageSmoothingEnabled = false;
  pen.drawImage(sheet, cx, cy, w, cut, Math.round(x - (w * size) / 2), Math.round(y - (tall * size) / 2), Math.round(w * size), Math.round(cut * size));
  pen.globalAlpha = 1;
}
const faded = (at, alpha, draw) => { if (alpha <= 0) return; at.pen.globalAlpha = Math.min(1, alpha); draw(); at.pen.globalAlpha = 1; };
/** Điểm trên đường cong đi qua các điểm `pts`, `k` từ 0 tới 1. */
function curve(pts, k) {
  const at = clamp(k) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(at));
  const t = at - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map((s) => pts[Math.min(pts.length - 1, Math.max(0, i + s))]);
  return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3));
}

/* ---------- Hỏa long ---------- */

const [HIDE, HIDE_LIT, BELLY, BELLY_LOW, FIN] = ['#c9241f', '#ef4a2a', '#ffb469', '#d9823c', '#ffc23d'];
/** Thân rồng dọc theo các điểm `spine` [[x, y, bán kính]], từ đuôi tới cổ. */
function dragonBody(at, spine) {
  const list = spine.map(([x, y, r], i) => {
    const [a, b] = [spine[Math.max(0, i - 1)], spine[Math.min(spine.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { x, y, r, i, nx: (b[1] - a[1]) / long, ny: -(b[0] - a[0]) / long };
  }).filter(({ x, y, r }) => x > -r - 8 && x < at.w + r + 8 && y > -r - 8);
  for (const { x, y, r } of list) disc(at, x, y, r + 1.4, INK);
  for (const { x, y, r, i, nx, ny } of list) if (i % 3 === 0 && i < 0.8 * spine.length) { // vây lưng, tới gần cổ thì bờm che
    const [tx, ty] = [x + nx * (r + 7) + ny * 5, y + ny * (r + 7) - nx * 5];
    stroke(at, x + nx * r * 0.7, y + ny * r * 0.7, tx, ty, 5, INK);
    stroke(at, x + nx * r * 0.7, y + ny * r * 0.7, tx, ty, 3, FIN);
  }
  for (const { x, y, r } of list) disc(at, x, y, r, HIDE);
  for (const { x, y, r, i, nx, ny } of list) {
    disc(at, x - nx * r * 0.62, y - ny * r * 0.62, r * 0.4, i % 2 ? BELLY : BELLY_LOW);
    disc(at, x + nx * r * 0.42, y + ny * r * 0.42, r * 0.42, HIDE_LIT);
  }
  for (const { x, y, r, i, nx, ny } of list) if (i % 2 === 0) at.box(x + nx * r * (i % 4 ? 0.5 : 0.05), y + ny * r * (i % 4 ? 0.5 : 0.05), 3, 2, '#8c1620'); // vảy
}
/** Luồng lửa từ miệng rồng tới con quái. */
function breath(at, t, [mx, my], [x, y], from, till) {
  const n = 74;
  const parts = Array.from({ length: n }, (_, i) => { const born = mix(from, till, i / n); return { i, p: span(t, born, born + 0.12) }; }).filter(({ p }) => p > 0 && p < 1);
  [[1, FIRE[1]], [0.76, FIRE[2]], [0.52, FIRE[3]], [0.26, WHITE]].forEach(([size, color], layer) => {
    for (const { i, p } of parts) if (layer < 3 || p < 0.7) disc(at, mix(mx, x, p) + (chance(i, 3) - 0.5) * 12 * p, mix(my, y, p) + (chance(i, 4) - 0.5) * 30 * p, (4 + p * 15) * size, color);
  });
}
const dragon = [1750, 0.42, (at, t) => {
  dim(at, t, 0.66, '#1a0610');
  const [x, y] = at.to;
  const [hx, hy] = [mix(at.from[0], x, 0.28), Math.max(44, y - 52)];
  const [come, leave] = [out(span(t, 0, 0.3)), span(t, 0.82, 1) ** 2];
  const pts = [[-330, hy - 10], [-250, hy + 34], [-180, hy - 24], [-110, hy + 40], [-52, hy - 16], [hx - 92, hy - 24], [hx - 62, hy + 36], [hx - 30, hy + 38], [hx - 9, hy + 13]];
  const [ox, oy] = [leave * 150, -leave * (hy + 90)];
  const tip = 0.34 + come * 0.66;
  const spot = (k) => { const [a, b] = curve(pts, k); return [a + ox, b + oy + Math.sin(k * 17 - t * 26) * 4 * (1 - k * 0.7)]; };
  const spine = [];
  for (let i = 0; i <= 96; i++) { const k = (tip * i) / 96; spine.push([...spot(k), 2 + 9.5 * Math.min(1, (i / 96) * 2.6)]); }
  dragonBody(at, spine);
  const rear = span(t, 0.28, 0.36) * (1 - span(t, 0.37, 0.41)) * 7; // ngả đầu ra sau lấy hơi
  const [cx, cy] = spot(tip);
  const [a, b] = [cx + 9 - rear + (t > 0.38 && t < 0.76 ? Math.sin(t * 160) : 0), cy - 13 - rear * 0.6];
  const mouth = [a + 34, b + 12];
  const charge = span(t, 0.24, 0.36);
  stamp(at, 'dragon', a, b);
  if (charge > 0 && t < 0.4) { disc(at, ...mouth, 11 * charge, FIRE[2]); disc(at, ...mouth, 7 * charge, FIRE[3]); disc(at, ...mouth, 3.5 * charge, WHITE); for (let i = 0; i < 10; i++) { const p = (t * 9 + chance(i, 2)) % 1; const turn = chance(i, 3) * TAU; at.box(mouth[0] + Math.cos(turn) * (1 - p) * 30, mouth[1] + Math.sin(turn) * (1 - p) * 30, 2, 2, FIRE[3]); } }
  breath(at, t, mouth, [x, y + 4], 0.36, 0.7);
  if (t > 0.42 && t < 0.9) for (let i = 0; i < 9; i++) flame(at, x + (i - 4) * 11, floorOf(at) + 2 - Math.abs(i - 4) * 0.6, (26 + chance(i, 2) * 26) * Math.min(1, (t - 0.42) * 12) * (1 - span(t, 0.76, 0.9)), t * 60 + i);
  for (let i = 0; i < 4; i++) boom(at, x + (chance(i, 2) - 0.5) * 60, y + (chance(i, 3) - 0.5) * 48, span(t, 0.42 + i * 0.09, 0.66 + i * 0.09), 62, FIRE.slice(1));
  burst(at, x, y, span(t, 0.42, 0.95), 34 + at.power * 2, 96, FIRE.slice(1), 5, 3);
  flash(at, span(t, 0.42, 0.5), 0.5, FIRE[3]);
}, 0.5, (at) => {
  dragonBody(at, Array.from({ length: 26 }, (_, i) => { const [a, b] = curve([[-20, 60], [10, 110], [48, 104], [50, 72]], i / 25); return [a, b, 11]; }));
  stamp(at, 'dragon', 62, 56);
  breath(at, 0.5, [97, 68], [128, 104], 0.36, 0.7);
}, FINE];

/* ---------- Đại bàng sấm ---------- */

const FLAP = [0, 1, 2, 1];
const eagle = [1750, 0.42, (at, t) => {
  dim(at, t, 0.62, '#070a26');
  const [x, y] = at.to;
  const [px, py] = [mix(at.from[0], x, 0.32), Math.max(56, y - 58)]; // chỗ lượn trước khi bổ xuống
  const [ex, ey] = [Math.min(x, at.w - 66), Math.max(52, y - 46)];
  const [come, dive, leave] = [out(span(t, 0, 0.18)), span(t, 0.32, 0.42) ** 2, span(t, 0.82, 1) ** 2];
  const spot = (d) => [mix(px, ex, d), mix(mix(-80, py, come), ey, d) + Math.sin(d * Math.PI) * 16 + Math.sin(t * 38) * 3 * (1 - d) - leave * (ey + 90)];
  const diving = dive > 0 && dive < 1;
  const n = diving ? 0 : FLAP[Math.floor(t * 21) % 4];
  const [a, b] = spot(dive);
  // Sét rạch quanh đôi cánh lúc lấy đà, rồi đánh từ trời xuống con quái.
  if (t > 0.12 && t < 0.34) for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; const f = Math.floor(t * 26); bolt(at, a + s * (30 + chance(i, f) * 50), b - 16, a + s * (46 + chance(i, f + 3) * 60), b - 60 + i * 24, i + f, 1, SPARK[1], 18); }
  if (diving) for (let j = 5; j > 0; j--) stamp(at, 'eagle', ...spot(Math.max(0, dive - j * 0.11)), { alpha: 0.34 - j * 0.055 });
  const hit = span(t, 0.42, 1);
  if (hit > 0 && hit < 0.62) {
    const beat = Math.floor(t * 18);
    for (let i = 0; i < 3; i++) if ((beat + i) % 3) bolt(at, x + (chance(i, beat) - 0.5) * 120, -4, x + (i - 1) * 24, floorOf(at), i + beat * 2, 4, i % 2 ? SPARK[1] : SPARK[2], 36);
    for (let i = 0; i < 8; i++) { const turn = (i / 8) * TAU + beat; const r = 40 + out(hit) * 50; bolt(at, x, y, x + Math.cos(turn) * r, y + Math.sin(turn) * r * 0.7, i + beat, 2, i % 2 ? SPARK[1] : SPARK[2], 22); }
  }
  boom(at, x, y, hit, 84, [SPARK[2], WHITE, SPARK[1]]);
  stamp(at, 'eagle', a, b, { n });
  for (let i = 0; i < 14; i++) { const p = span(hit, chance(i, 6) * 0.3, 1); if (p > 0 && p < 1) { const [fx, fy] = [x + (chance(i, 7) - 0.5) * 170 + Math.sin(p * 9 + i) * 9, y - 70 * chance(i, 8) + p * p * 90]; stroke(at, fx, fy, fx + 9, fy - 5, 4, '#7a431c'); stroke(at, fx + 6, fy - 3, fx + 10, fy - 6, 3, FIN); } } // lông vũ rơi
  flash(at, span(t, 0.42, 0.52), 0.65);
}, 0.6, (at) => {
  bolt(at, 14, 0, 26, 122, 3, 2, SPARK[1], 26); bolt(at, 112, 0, 100, 122, 8, 2, SPARK[2], 26);
  stamp(at, 'eagle', 62, 62, { n: 1, size: 0.72 });
}, FINE];

/* ---------- Nắm đấm thần rừng ---------- */

const fist = [1650, 0.3, (at, t) => {
  dim(at, t, 0.52, '#06170d');
  const [x, y] = [at.to[0], floorOf(at)];
  const size = Math.min(1, (y - 2) / 124);
  const [warn, rise, sink] = [span(t, 0, 0.2), out(span(t, 0.2, 0.32)), span(t, 0.8, 0.97) ** 2];
  // Đất nứt, ánh sáng xanh lọt lên.
  const gone = 1 - span(t, 0.86, 1);
  for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1; const far = (18 + chance(i, 2) * 52) * out(warn); let [cx, cy] = [x, y + 3]; for (let j = 1; j <= 4; j++) { const [nx, ny] = [x + (s * far * j) / 4, y + 3 + (chance(i, j) - 0.4) * 10]; stroke(at, cx, cy, nx, ny, 4 * gone, INK); stroke(at, cx, cy, nx, ny, 2 * gone, LEAF[3]); [cx, cy] = [nx, ny]; } }
  if (warn < 1) for (let i = 0; i < 16; i++) { const p = (t * 7 + chance(i, 3)) % 1; at.box(x + (chance(i, 4) - 0.5) * 70, y - p * 44, 2, 5, LEAF[2 + (i % 2)]); }
  const up = rise * (1 - sink);
  if (up > 0) {
    const shake = t > 0.3 && t < 0.5 ? Math.sin(t * 240) * 2 * (1 - span(t, 0.3, 0.5)) : 0;
    faded(at, 0.3 * up, () => { disc(at, x, y - 78 * size * up, 62 * size, LEAF[1]); disc(at, x, y - 78 * size * up, 48 * size, LEAF[2]); }); // quầng sáng sau nắm đấm
    const tall = 132 * size;
    stamp(at, 'fist', x + shake, y + 6 + tall / 2 - tall * up, { size, show: up });
  }
  const hit = span(t, 0.3, 1);
  if (hit > 0) {
    for (let i = 0; i < 13; i++) disc(at, x + (i - 6) * 9, y + 5 - (6 - Math.abs(i - 6)) * 0.6, (5 + chance(i, 5) * 5) * gone, EARTH[i % 3]); // đất đùn quanh cổ tay
    for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.09, 0.5 + i * 0.09); if (p > 0 && p < 1) oval(at, x, y + 2, 40 + out(p) * 120, 0.2, 7 * (1 - p) + 1, i % 2 ? WHITE : LEAF[2]); }
    for (let i = 0; i < 20; i++) { const p = span(hit, chance(i, 5) * 0.12, 0.75); if (p > 0 && p < 1) { const s = 5 + chance(i, 6) * 6; const [a, b] = [x + (chance(i, 3) - 0.5) * 230 * p + (chance(i, 3) > 0.5 ? 26 : -26), y - Math.sin(p * Math.PI) * (50 + chance(i, 4) * 96)]; disc(at, a, b, s * 0.5 + 1, INK); disc(at, a, b, s * 0.5, EARTH[1 + (i % 3)]); } } // đá văng
    for (let i = 0; i < 18; i++) { const p = span(hit, 0.1 + chance(i, 7) * 0.3, 1); if (p > 0 && p < 1) { const [a, b] = [x + (chance(i, 8) - 0.5) * 200 + Math.sin(p * 8 + i) * 12, y - 120 * chance(i, 9) + p * 60]; stroke(at, a, b, a + 7, b + (i % 2 ? 4 : -4), 4, LEAF[1 + (i % 2)]); at.box(a + 2, b, 3, 1, LEAF[3]); } } // lá bay
    for (let i = 0; i < 10; i++) { // hoa mọc quanh chỗ đấm
      const dx = (i < 5 ? -58 : 58) + (i % 5) * 13 * (i < 5 ? -1 : 1) * 0.8;
      const high = (12 + chance(i, 2) * 20) * out(span(hit, 0.2 + chance(i, 3) * 0.2, 0.6)) * (1 - span(hit, 0.85, 1));
      if (high < 1) continue;
      at.box(x + dx, y - high, 3, high, LEAF[1]);
      const color = ['#ff8fb8', '#ffe45c', WHITE][i % 3];
      for (let j = 0; j < 5; j++) disc(at, x + dx + 1 + Math.cos((j / 5) * TAU) * 4, y - high + Math.sin((j / 5) * TAU) * 4, 2.6, color);
      disc(at, x + dx + 1, y - high, 2, '#ff8a2a');
    }
    burst(at, x, y - 70 * size, hit, 30 + at.power * 2, 110, [LEAF[2], LEAF[3], WHITE], 6);
  }
  flash(at, span(t, 0.3, 0.4), 0.5, LEAF[3]);
}, 0.45, (at) => {
  faded(at, 0.4, () => { disc(at, 62, 54, 54, LEAF[1]); disc(at, 62, 54, 42, LEAF[2]); });
  stamp(at, 'fist', 62, 74, { size: 0.98 });
}, FINE];

/* ---------- Vạn Kiếm Quy Tông ---------- */

const [STEEL, STEEL_LOW, GOLD, GOLD_LOW] = ['#bfeaff', '#4f9bf0', '#ffd95a', '#e09a1e'];
const blade = (at, x, y, turn, how) => stamp(at, 'sword', x, y, { ...how, n: ((Math.round((turn / TAU) * 32) % 32) + 32) % 32 });
/** Các vòng kiếm sau lưng nhân vật: [số kiếm, bán kính, chiều quay]. */
const WHEEL = [[8, 25, 1], [14, 45, -1], [20, 66, 1]].flatMap(([n, r, spin], layer) => Array.from({ length: n }, (_, i) => ({ turn: (i / n) * TAU, r, spin, layer })));
const [LET_GO, FLY] = [0.33, 0.1]; // lúc thanh đầu tiên rời vòng, và mỗi thanh bay bao lâu
function sigil(at, x, y, size, t) { // trận pháp tròn
  if (size <= 0) return;
  ring(at, x, y, 82 * size, 2, GOLD, t * 2); ring(at, x, y, 76 * size, 1, STEEL, -t * 3); ring(at, x, y, 15 * size, 2, GOLD, t * 4);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + t * 1.6; at.box(x + Math.cos(a) * 79 * size - 1, y + Math.sin(a) * 79 * size - 1, i % 3 ? 2 : 5, i % 3 ? 2 : 5, i % 3 ? STEEL : GOLD); }
}
const myriad = [2700, 0.64, (at, t) => {
  dim(at, t, 0.78, '#060a26');
  const [x, y] = at.to;
  const floor = floorOf(at);
  const small = Math.min(1, at.h / 150);
  const [cx, cy] = [mix(at.from[0], x, 0.26), Math.max(50 * small, at.from[1] - 34)];
  const open = out(span(t, 0.03, 0.2)) * (1 - span(t, 0.5, 0.58)) * small;
  sigil(at, cx, cy, open, t);
  oval(at, at.from[0], floor + 2, 26 * open, 0.24, 2, GOLD, t * 9);
  if (t < 0.6) for (let i = 0; i < 12; i++) { const p = (t * 6 + chance(i, 2)) % 1; at.box(at.from[0] - 14 + (chance(i, 3) - 0.5) * 44, floor - p * 84, 2, 8 * (1 - p), i % 2 ? STEEL : GOLD); } // kiếm khí bốc lên

  // Kiếm hiện ra thành ba vòng, quay mũi về phía quái, rồi lần lượt lao tới.
  const aim = span(t, 0.27, LET_GO);
  WHEEL.forEach(({ turn, r, spin, layer }, i) => {
    const show = span(t, 0.05 + layer * 0.05 + (i % 7) * 0.008, 0.13 + layer * 0.05 + (i % 7) * 0.008);
    if (show <= 0) return;
    const start = LET_GO + (((i * 17) % WHEEL.length) / WHEEL.length) * 0.19;
    const angle = turn + spin * Math.min(t, LET_GO) * 3.4;
    const wide = r * small * (0.4 + 0.6 * out(show));
    const [sx, sy] = [cx + Math.cos(angle) * wide, cy + Math.sin(angle) * wide];
    const k = span(t, start, start + FLY);
    const goal = [x + (chance(i, 5) - 0.5) * 50, y + (chance(i, 6) - 0.5) * 56];
    if (k >= 1) return burst(at, ...goal, span(t, start + FLY, start + FLY + 0.09), 7, 30, [STEEL, WHITE, GOLD], 3, i);
    const bend = [mix(sx, goal[0], 0.3) + Math.cos(angle) * 46, mix(sy, goal[1], 0.3) + Math.sin(angle) * 46 - 16];
    const path = (p) => [0, 1].map((n) => (1 - p) ** 2 * [sx, sy][n] + 2 * p * (1 - p) * bend[n] + p * p * goal[n]);
    const e = k * k * (3 - 2 * k) * 0.4 + k * k * 0.6;
    const here = path(e);
    if (k <= 0) { const want = Math.atan2(bend[1] - sy, bend[0] - sx); let gap = (want - angle) % TAU; if (gap > Math.PI) gap -= TAU; if (gap < -Math.PI) gap += TAU; return blade(at, sx, sy, angle + gap * aim, { size: small, alpha: show }); }
    const next = path(Math.min(1, e + 0.03));
    for (let j = 1; j < 5; j++) { const old = path(Math.max(0, e - j * 0.07)); stroke(at, ...old, ...path(Math.max(0, e - (j - 1) * 0.07)), Math.max(1, 4 - j), j < 3 ? STEEL : STEEL_LOW); }
    return blade(at, ...here, Math.atan2(next[1] - here[1], next[0] - here[0]), { size: small });
  });
  // Kiếm từ bốn phương cùng quy về một chỗ.
  for (let i = 0; i < 34; i++) {
    const start = 0.37 + chance(i, 11) * 0.18;
    const k = span(t, start, start + 0.08);
    if (k <= 0 || k >= 1) continue;
    const a = Math.PI + ((i + 0.5) / 34) * Math.PI;
    const [ex, ey] = [x + (chance(i, 12) - 0.5) * 40, y + (chance(i, 13) - 0.5) * 40];
    const far = (1 - k * k) * 210;
    const [sx, sy] = [ex + Math.cos(a) * far, ey + Math.sin(a) * far];
    stroke(at, sx + Math.cos(a) * 44, sy + Math.sin(a) * 44, sx, sy, 2, i % 3 ? STEEL_LOW : GOLD_LOW);
    blade(at, sx, sy, a + Math.PI, { size: small });
  }
  if (t > 0.42 && t < 0.62) { const p = (t * 16) % 1; ring(at, x, y, 20 + p * 34, 3 * (1 - p) + 1, p > 0.5 ? STEEL_LOW : WHITE); }

  // Cự kiếm giáng xuống.
  const fall = span(t, 0.56, 0.64) ** 2;
  const fade = 1 - span(t, 0.88, 0.99);
  if (t > 0.54 && fade > 0) {
    const wide = 34 * span(t, 0.54, 0.62) * (1 - span(t, 0.7, 0.86));
    faded(at, 0.4, () => at.box(x - wide, 0, wide * 2, floor, STEEL_LOW)); faded(at, 0.55, () => at.box(x - wide * 0.5, 0, wide, floor, STEEL));
    stamp(at, 'great', x, mix(-110, floor + 10 - 88, fall), { alpha: fade });
    if (fall === 1) disc(at, x, floor + 5, 24, '#2b2347', 0.22);
  }
  const hit = span(t, 0.64, 1);
  if (hit > 0) {
    for (let i = 0; i < 4; i++) { const p = span(hit, i * 0.08, 0.5 + i * 0.08); if (p > 0 && p < 1) oval(at, x, floor + 2, 24 + out(p) * 150, 0.2, 8 * (1 - p) + 1, i % 2 ? GOLD : WHITE); }
    for (let i = 0; i < 7; i++) { // kiếm nhỏ cắm quanh cự kiếm
      const dx = (i - 3) * 23;
      if (i === 3) continue;
      const drop = span(hit, 0.05 + Math.abs(i - 3) * 0.05, 0.16 + Math.abs(i - 3) * 0.05) ** 2;
      if (drop > 0) blade(at, x + dx, mix(-30, floor - 15 + (i % 2) * 5, drop), Math.PI / 2 + (3 - i) * 0.1, { alpha: fade });
    }
    for (let i = 0; i < 30; i++) { const p = span(hit, chance(i, 21) * 0.4, 0.5 + chance(i, 21) * 0.5); if (p > 0 && p < 1) at.box(x + (chance(i, 22) - 0.5) * 170, floor - p * 130 * (0.4 + chance(i, 23)), 2, 6 * (1 - p) + 1, i % 3 ? STEEL : GOLD); } // kiếm khí tan dần
    burst(at, x, floor - 20, hit, 46 + at.power * 2, 150, [STEEL, WHITE, GOLD, STEEL_LOW], 6);
    boom(at, x, floor - 24, span(t, 0.64, 0.86), 100, [WHITE, STEEL, GOLD]);
  }
  flash(at, span(t, 0.64, 0.74), 0.9);
}, 0.69, (at) => {
  shade(at, 0.55, '#060a26');
  sigil(at, 62, 56, 0.66, 0.4);
  for (let i = 0; i < 12; i++) blade(at, 62 + Math.cos((i / 12) * TAU) * 40, 56 + Math.sin((i / 12) * TAU) * 40, (i / 12) * TAU, { size: 0.8 });
  stamp(at, 'great', 62, 62, { size: 0.64 });
}, FINE];

/** [mili giây, lúc trúng đích, hàm vẽ, lúc đẹp nhất, hàm vẽ hình nhỏ trên khung 124 ô, độ mịn]. */
export const LEGENDS = { 'blaze-dragon': dragon, 'storm-eagle': eagle, 'grove-fist': fist, 'cosmos-myriad': myriad };
