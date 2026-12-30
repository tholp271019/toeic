// Sáu kỹ năng Huyền thoại, vẽ kiểu game đơn giản: mảng màu phẳng, viền tối, điểm ảnh to bằng điểm ảnh của nhân vật và quái (chủ app chọn). Con vật vẽ theo xương sống (js/skill-bone.js) nên thân trườn, cánh vỗ, đuôi quẫy liền mạch.
// Số đo ở đây tính theo ô nhỏ, mịn gấp FINE lần các kỹ năng khác; DENSE: mỗi ô nhỏ có mấy điểm canvas, nên hình hiện ra vẫn to bằng ô thường. `t` chạy từ 0 tới 1, `now` là số giây.
import { burst, chance, clamp, mix, out, ring, stroke } from './boss-fx.js';
import { bonesOf, ease, onPath, pathOf } from './skill-bone.js';
import { EARTH, FIRE, INK, LEAF, TAU, WATER, WHITE, bolt, boom, dim, disc, flash, floorOf, oval, shade, span } from './skill-pen.js';

export const [FINE, DENSE] = [2, 0.5];
const DEG = Math.PI / 180;
const { sin, cos, min, max, hypot } = Math;

const faded = (at, alpha, draw) => { if (alpha <= 0) return; at.pen.globalAlpha = min(1, alpha); draw(); at.pen.globalAlpha = 1; };
/** Cỡ hình vừa với sân: chân hình ở `foot` (ô, khung rộng 160) chạm sàn. */
const fit = (at, foot) => min(1, (floorOf(at) + 5) / foot);
/** Nền màu loang sau lưng cảnh. */
const glow = (at, x, y, r, colors, alpha) => colors.forEach((color, i) => faded(at, alpha, () => disc(at, x, y, r * (1 - i * 0.24), color)));
/** Bóng trên sàn. */
const shadow = (at, x, r, alpha) => faded(at, alpha, () => disc(at, x, floorOf(at) + 5, max(1, r), '#02030c', 0.16));

/* ---------- Chuyển động ---------- */

/** Đường đi trơn qua các mốc [lúc, giá trị, …]: vận tốc không bao giờ giật. Trả về hàm t → các giá trị. */
function track(...keys) {
  const n = keys.length;
  const speed = keys.map((key, i) => key.slice(1).map((v, k) => { if (i === 0 || i === n - 1) return 0; const [a, b] = [keys[i - 1], keys[i + 1]]; return (b[k + 1] - a[k + 1]) / (b[0] - a[0]); }));
  return (t) => {
    if (t <= keys[0][0]) return keys[0].slice(1);
    if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
    let i = 0;
    while (t > keys[i + 1][0]) i++;
    const [a, b] = [keys[i], keys[i + 1]];
    const w = b[0] - a[0]; const k = (t - a[0]) / w;
    const [h1, h2, h3, h4] = [2 * k ** 3 - 3 * k ** 2 + 1, k ** 3 - 2 * k ** 2 + k, 3 * k ** 2 - 2 * k ** 3, k ** 3 - k ** 2];
    return speed[i].map((v, j) => h1 * a[j + 1] + h2 * w * v + h3 * b[j + 1] + h4 * w * speed[i + 1][j]);
  };
}
/** Rung rồi tắt dần, sau lúc va chạm `k` giây. */
const shake = (k, fast = 42, fade = 7) => (k <= 0 ? 0 : sin(k * fast) * Math.exp(-k * fade));
const px8 = (points) => points.map(([x, y]) => [x / 7.8375, y / 7.8375]); // tọa độ phác trên khung 1254 điểm → ô

/* ---------- Tấm vẽ mềm: mọi hình tô thẳng từng điểm vào đây, nên mép luôn sắc ---------- */

let soft = null;
function begin({ w, h }) {
  const [W, H] = [Math.ceil(w * DENSE), Math.ceil(h * DENSE)];
  if (!soft || soft.W !== W || soft.H !== H) {
    const data = typeof document === 'undefined' || !document.createElement ? null : Object.assign(document.createElement('canvas'), { width: W, height: H });
    const pen = data?.getContext('2d');
    const image = pen?.createImageData(W, H);
    soft = { W, H, data, pen, image, px: image ? new Uint32Array(image.data.buffer) : new Uint32Array(W * H) };
  }
  soft.px.fill(0);
  soft.top = H; soft.low = -1; // những hàng đã có nét vẽ: viền và đặt lên màn hình chỉ cần làm trong đó
  return soft;
}
const touch = (from, to) => { if (from < soft.top) soft.top = max(0, from); if (to > soft.low) soft.low = min(soft.H - 1, to); };
/** Đặt tấm vẽ mềm lên màn hình. */
function lay({ pen, w, h }, { alpha = 1, floor } = {}) {
  if (!soft?.pen || alpha <= 0 || soft.low < soft.top) return;
  pen.globalAlpha = min(1, alpha);
  pen.imageSmoothingEnabled = false;
  const { top } = soft;
  const end = floor === undefined ? soft.low + 1 : min(soft.low + 1, max(0, min(h, Math.round(floor))) * DENSE);
  if (end > top) {
    soft.pen.putImageData(soft.image, 0, 0, 0, top, soft.W, Math.ceil(end) - top);
    pen.drawImage(soft.data, 0, top, w * DENSE, end - top, 0, top / DENSE, w, (end - top) / DENSE);
  }
  pen.globalAlpha = 1;
}
const tint = {};
const colorOf = (hex) => { tint[hex] ??= (0xff000000 | (parseInt(hex.slice(5, 7), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16)) >>> 0; return tint[hex]; };
/** Giọt tròn trên tấm vẽ mềm, (x, y, r) tính bằng ô nhỏ. */
function dot(x, y, r, hex) {
  const { W, H, px } = soft;
  const [cx, cy, R] = [x * DENSE, y * DENSE, r * DENSE];
  if (!(R > 0.4)) return;
  const color = colorOf(hex);
  touch(Math.ceil(cy - R), Math.floor(cy + R));
  for (let j = max(0, Math.ceil(cy - R)); j <= min(H - 1, cy + R); j++) { const wide = Math.sqrt(R * R - (j - cy) ** 2); const to = min(W, Math.round(cx + wide)); const from = max(0, Math.round(cx - wide)); if (from < to) px.fill(color, j * W + from, j * W + to); }
}
/** Chỗ của điểm gắn vào đốt `s`, lệch `a` dọc và `b` ngang. */
const joint = ({ x, y, tx, ty, n }, s, a, b) => {
  const i = max(0, min(n - 1.001, s)); const j = i | 0; const k = i - j;
  const [ux, uy] = [tx[j] + (tx[j + 1] - tx[j]) * k, ty[j] + (ty[j + 1] - ty[j]) * k];
  return [x[j] + (x[j + 1] - x[j]) * k + ux * a - uy * b, y[j] + (y[j + 1] - y[j]) * k + uy * a + ux * b];
};
const turned = (x, y, angle) => [x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle)];



/* ---------- Hình khối: đa giác phẳng, viền tối ---------- */
/** Tô đa giác phẳng lên tấm vẽ mềm. */
function poly(pts, hex) {
  const { W, H, px } = soft; const color = colorOf(hex); const P = pts.map(([x, y]) => [x * DENSE, y * DENSE]);
  const top = max(0, Math.floor(min(...P.map((p) => p[1])))); const low = min(H - 1, Math.ceil(max(...P.map((p) => p[1]))));
  if (low < top) return;
  touch(top, low);
  for (let y = top; y <= low; y++) {
    const cuts = []; const c = y + 0.5;
    for (let i = 0; i < P.length; i++) { const [a, b] = [P[i], P[(i + 1) % P.length]]; if ((a[1] <= c) !== (b[1] <= c)) cuts.push(a[0] + ((c - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) { const [u, v] = [max(0, Math.round(cuts[i])), min(W, Math.round(cuts[i + 1]))]; if (u < v) px.fill(color, y * W + u, y * W + v); }
  }
}
const DARK = '#1a0f24';
/** Viền tối quanh mọi thứ đã vẽ trên tấm. */
function outline(hex = DARK) {
  const { W, H, px } = soft; const src = px.slice(); const color = colorOf(hex); touch(soft.top - 1, soft.low + 1);
  for (let y = soft.top; y <= soft.low; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!src[i] && ((x && src[i - 1]) || (x < W - 1 && src[i + 1]) || (y && src[i - W]) || (y < H - 1 && src[i + W]))) px[i] = color; }
}
const line = (a, b, wide, hex) => { const d = hypot(b[0] - a[0], b[1] - a[1]) || 1; const [nx, ny] = [(-(b[1] - a[1]) / d) * wide / 2, ((b[0] - a[0]) / d) * wide / 2]; poly([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], hex); };
/** Ngôi sao nhiều cánh. */
const star = (x, y, spikes, far, near, turn, hex) => poly(Array.from({ length: spikes * 2 }, (_, i) => { const a = turn + (i / spikes) * Math.PI; const r = i % 2 ? near : far; return [x + cos(a) * r, y + sin(a) * r]; }), hex);
const [RED, RED2, RED3, BELLY, BELLY2, HORN, FUR] = ['#d9402e', '#a3262b', '#f0693a', '#ffd06a', '#e59a3c', '#fff0c4', '#ff9a2e'];
/** Thân dài gồm nhiều dải màu chạy dọc xương. */
function tube(bones, from, to, step, put, radius, bands, each) {
  for (let s = from; s < to; s += step) {
    const [r, q] = [radius(s), radius(min(to, s + step))]; const e = min(to, s + step + 0.6);
    each?.(s, r);
    for (const [a, b, hex, pad = 0] of bands(s)) poly([put(joint(bones, s, 0, a * r - (a < 0 ? pad : -pad))), put(joint(bones, e, 0, a * q - (a < 0 ? pad : -pad))), put(joint(bones, e, 0, b * q + pad)), put(joint(bones, s, 0, b * r + pad))], hex);
  }
}
function drawDragon(bones, nod, gape, ox, oy, size, now) {
  const put = ([x, y]) => [ox + x * size, oy + y * size];
  const radius = (s) => { const u = s / BODY; return 1.5 + 11.5 * ease(u, -0.05, 0.5) - 2.5 * ease(u, 0.8, 1); };
  const at = (s, a, b) => put(joint(bones, s, a, b));
  // chòm lửa ở đuôi
  for (const [a, b, hex] of [[-20, 9, FUR], [-24, -1, BELLY], [-18, -10, FUR]]) poly([at(6, 0, -3), at(0, a + sin(now * 9 + b) * 2, b + sin(now * 11 + a) * 2), at(6, 0, 4)], hex);
  const leg = (s, front) => {
    const r = radius(s); const swing = sin(now * 6 + s) * 5;
    const [hip, knee, foot] = [[0, r * 0.35], [9 + swing * 0.5, r + 7], [-2 + swing, r + 16]];
    line(at(s, ...hip), at(s, ...knee), 11 * size, DARK); line(at(s, ...knee), at(s, ...foot), 9 * size, DARK);
    dot(...at(s, ...hip), 7.5 * size, RED); line(at(s, ...hip), at(s, ...knee), 7.5 * size, front ? RED : RED2); dot(...at(s, ...knee), 3.8 * size, RED); line(at(s, ...knee), at(s, ...foot), 5 * size, front ? RED : RED2);
    for (const c of [-5, 0, 5]) line(at(s, ...foot), at(s, foot[0] + 4 + c * 0.6, foot[1] + 5 - Math.abs(c) * 0.3 + c * 0.5), 2.6 * size, HORN);
  };
  const legs = [Math.round(BODY * 0.4), Math.round(BODY * 0.72)];
  tube(bones, 4, BODY - 2, 4, put, radius, (s) => [[-1, 1, DARK, 2], [-1, -0.45, RED2], [-0.45, 0.35, (s / 4) % 3 < 1 ? RED3 : RED], [0.35, 1, (s / 4) % 2 < 1 ? BELLY : BELLY2]], (s, r) => {
    if ((s / 4) % 3 === 1 && s > 16) { const tip = 6 + r * 0.35; poly([at(s - 4, 0, -r), at(s - 5, -2, -r - tip - 2), at(s + 6, 0, -r)], DARK); poly([at(s - 2, 0, -r + 1), at(s - 4, 0, -r - tip), at(s + 4, 0, -r + 1)], FUR); }
  });
  for (const l of legs) leg(l, true);
  // đầu
  const H = (a, b) => { const [x, y] = turned(a * 1.18, b * 1.18, nod); return at(BODY - 4, x, y); };
  const J = (a, b) => { const [x, y] = turned(a - 8, b - 4, gape + 0.42); return H(x + 8, y + 4); };
  const part = (pts, hex, how = H) => poly(pts.map(([a, b]) => how(a, b)), hex);
  const wind = (k) => sin(now * 10 + k) * 2.5;
  for (const [i, [a, b, w]] of [[-26, -20, 7], [-33, -7, 8], [-30, 7, 7], [-20, 17, 6]].entries()) { part([[2, b * 0.45 - w - 1.5], [a - 3 + wind(i), b + wind(i + 2)], [2, b * 0.45 + w + 1.5]], DARK); part([[2, b * 0.45 - w], [a + wind(i), b + wind(i + 2)], [2, b * 0.45 + w]], i % 2 ? BELLY : FUR); }
  part([[8, 0], [40, 2], [36, 12], [12, 12]], '#5a1020');
  part([[4, 0], [14, 7], [40, 6], [43, 11], [34, 17], [12, 17], [0, 10]], DARK, J);
  part([[4, 1], [14, 8.5], [39, 7.5], [41, 11], [33, 15.5], [12, 15.5], [1, 9]], RED, J); part([[10, 12], [34, 12], [32, 15.5], [12, 15.5]], BELLY, J);
  for (const a of [20, 27, 34]) part([[a, 8.5], [a + 2, 3], [a + 4, 8.5]], HORN, J);
  part([[-6, -14], [6, -20], [20, -18], [29, -11], [40, -13], [49, -9], [51, 1], [46, 5], [14, 6], [-6, 9]], DARK);
  part([[-4, -12], [6, -18], [19, -16], [28, -9], [40, -11], [47, -8], [49, 1], [45, 3], [14, 4], [-4, 7]], RED);
  part([[-4, -12], [6, -18], [19, -16], [28, -9], [22, -9], [8, -12], [-4, -7]], RED3); part([[14, 1], [45, 0], [45, 3], [14, 4]], RED2);
  for (const a of [18, 25, 32, 41]) part([[a, 3], [a + 2.4, a > 38 ? 11 : 8.5], [a + 4.8, 3]], HORN);
  part([[43, -8], [46, -7], [45, -4.5], [42, -5]], DARK);
  part([[15, -13], [27, -7], [25, -3], [16, -5]], DARK); part([[17, -10], [25, -6.5], [23, -4.5], [17, -6]], '#ffe95a'); part([[21, -8.5], [23.4, -7], [22.4, -4.6], [20.4, -5.4]], DARK);
  part([[13, -16], [28, -8.5], [27, -6.5], [14, -12]], RED2);
  for (const [dx, hex] of [[-7, BELLY2], [0, HORN]]) { part([[1 + dx, -16], [-9 + dx, -25], [-20 + dx, -28], [-14 + dx, -20], [-6 + dx, -12]], DARK); part([[0 + dx, -16.5], [-9 + dx, -23.5], [-16 + dx, -26], [-12 + dx, -20.5], [-5 + dx, -13.5]], hex); }
  let last = H(46, 0); for (let i = 1; i <= 12; i++) { const k = i / 12; const next = H(46 + sin(k * 3) * 9 - k * 30, 0 + k * 26 + sin(now * 7 - k * 5) * 4 * k); line(last, next, 2.4 * size, FUR); last = next; }
  outline();
}
const [BL, BL2, BL3, SKY] = ['#3466d6', '#23419c', '#5fa4f5', '#a8e0ff'];
/** Đại bàng bay ngang, đầu hướng phải. `fold`: 0 là xòe cánh, 1 là khép sát thân, đầu vươn thẳng như mũi tên. */
function drawEagle(cx, cy, scale, tilt, beat, power, fold) {
  const heave = -sin(beat - 0.5) * 3.4 * power;
  const E = (x, y) => { const [a, b] = turned(x * scale, (y + heave) * scale, tilt); return [cx + a, cy + b]; };
  const part = (pts, hex) => poly(pts.map(([x, y]) => E(x, y)), hex);
  const wing = (sx, sy, near) => {
    const lift = (lag) => cos(beat - lag); // 1: cánh giơ cao
    const go = (p, angle, d) => [p[0] + cos(angle) * d, p[1] + sin(angle) * d];
    const spread = (lag) => (60 - 36 * lift(lag) * power - (1 - power) * 8) * DEG; // góc cánh mở so với phương thẳng đứng
    const side = near ? -1 : 1; const shut = -Math.PI - (near ? 0.13 : 0.02); // cánh khép thì xuôi về đuôi
    const a1 = mix(-Math.PI / 2 + side * spread(0) * (near ? 1 : 0.86), shut + 0.05, fold); const a2 = mix(-Math.PI / 2 + side * (spread(0.75) * (near ? 1.22 : 1.05) - 0.12), shut - 0.06, fold);
    const short = 1 - fold * 0.24; const e = go([sx, sy], a1, 26 * short); const w = go(e, a2, 24 * short);
    const back = near ? -1 : 1; const [c1, c2, c3] = near ? [BL, BL3, SKY] : [BL2, BL, BL3];
    const F = []; for (let i = 0; i < 9; i++) { const k = i / 8; const root = k < 0.5 ? [mix(sx, e[0], k * 2), mix(sy, e[1], k * 2)] : [mix(e[0], w[0], k * 2 - 1), mix(e[1], w[1], k * 2 - 1)]; const fan = a2 + (near ? back : mix(back, -1, fold)) * (1.75 - k * 1.6) * (1 - fold * 0.86) + back * 0.2 * power * sin(beat - 1.1 - k); F.push([root, fan, (26 + k * 13) * short]); }
    const feather = ([root, fan, long], hex, tip, pad) => { const end = go(root, fan, long + pad); const [n, m] = [go(root, fan + 1.57, 6 + pad), go(root, fan - 1.57, 6 + pad)]; const [p, q] = [go(go(root, fan, long * 0.75), fan + 1.57, 5 + pad), go(go(root, fan, long * 0.75), fan - 1.57, 5 + pad)]; part([n, p, end, q, m], hex); if (tip) part([p, end, q], tip); };
    for (const f of F) { feather(f, DARK, null, 1.7); feather(f, c1, c3, 0); }
    for (const f of F) feather([f[0], f[1], f[2] * 0.5], c2, null, 0);
    line(E(sx, sy), E(...e), 12 * scale, DARK); line(E(...e), E(...w), 10 * scale, DARK); line(E(sx, sy), E(...e), 8 * scale, c1); line(E(...e), E(...w), 6.5 * scale, c1);
  };
  wing(8, -6, false);
  const sway = sin(beat * 0.5) * 3;
  for (const [x, y, hex] of [[-46, 16 + sway, BL2], [-50, 25 + sway, BL], [-44, 33 + sway, BL2]]) { part([[-12, 2], [x - 2, y - 5], [x - 2, y + 5], [-8, 18]], DARK); part([[-13, 5], [x, y - 3], [x, y + 3], [-10, 15]], hex); part([[x + 8, y - 4], [x, y - 3], [x, y + 3], [x + 8, y + 2]], SKY); }
  if (fold < 0.6) for (const [x, hex] of [[6, '#d98a1f'], [-3, '#f7b733']]) { const reach = 1 - fold / 0.6; const [fx, fy] = [x - 13, 13 + 6 * reach]; line(E(x - 4, 12), E(fx, fy), 7 * scale, DARK); line(E(x - 4, 12), E(fx, fy), 4 * scale, hex); for (const c of [-3, 3]) line(E(fx, fy), E(fx - 5, fy + c), 2.8 * scale, hex); } // chân co sát bụng
  part([[-18, 0], [-6, -13], [12, -17], [24, -12], [24, 2], [12, 15], [-4, 20], [-16, 14]], DARK);
  part([[-16, 1], [-5, -11], [12, -15], [22, -11], [22, 1], [11, 13], [-4, 18], [-14, 12]], BL); part([[-6, 10], [10, 0], [22, -4], [20, 4], [11, 13], [-4, 18]], BL3);
  for (const [x, y] of [[0, 9], [8, 5], [6, 12]]) part([[x - 3, y], [x + 3, y - 1], [x, y + 4]], BL);
  const head = (pts, hex) => part(pts.map(([x, y]) => [x + 9 * fold, y + 15 * fold]), hex); // lao xuống thì đầu vươn thẳng theo thân
  head([[8, -13], [14, -27], [27, -33], [39, -28], [41, -19], [33, -10], [25, -3], [19, -7], [13, -2]], DARK);
  head([[10, -13], [15, -25.5], [27, -31], [37, -27], [39, -19], [32, -11.5], [25, -5.5], [19, -9.5], [14, -5]], '#f4f8ff'); head([[10, -13], [15, -25.5], [18, -20], [17, -10], [14, -5]], '#bcd0f0');
  head([[36, -28], [46, -26], [51, -18], [48, -10], [44, -16], [36, -16]], DARK); head([[37, -26], [45, -24.5], [49, -18], [48, -13], [44, -18], [37, -18]], '#f7b733'); head([[37, -20], [44, -19], [44, -17], [37, -16]], '#d98a1f');
  head([[27, -28], [37, -24], [36, -22], [27, -24]], DARK); head([[30, -24.4], [35, -22.6], [34, -20], [30, -21]], '#ffd23a'); head([[32.4, -23.4], [34.4, -22.6], [33.8, -20.4], [32, -21]], DARK);
  wing(-2 + 4 * fold, -6 + 7 * fold, true);
  outline();
}
const [W1, W2, W3, CREAMY] = ['#2f74c9', '#20509c', '#5ba6ea', '#eef7ff'];
function drawWhale(bones, ox, oy, size, now) {
  const at = (s, a, b) => { const [x, y] = joint(bones, s, a, b); return [ox + x * size, oy + y * size]; };
  const put = ([x, y]) => [ox + x * size, oy + y * size];
  const radius = (s) => { const u = s / LONG; return u < 0.55 ? 5 + 22 * ease(u, 0, 0.62) : 5 + 22 * ease(u, 0, 0.62) - 1 - 22 * max(0, (u - 0.72) / 0.28) ** 2.6; };
  const fan = sin(now * 6.2) * 6;
  for (const side of [-1, 1]) { const f = [[6, 0], [-4, side * 9], [-14 + fan, side * 27], [-25 + fan, side * 35], [-22 + fan * 0.6, side * 20], [-13, side * 4], [-12, 0]]; poly(f.map(([a, b]) => at(2, a * 1.06 + 1, b * 1.08)), DARK); poly(f.map(([a, b]) => at(2, a, b)), side > 0 ? W1 : W2); poly([[-13, 5], [-22, 20], [-25, 35], [-18, 25], [-8, 7]].map(([a, b]) => at(2, a + (b > 10 ? fan : 0), side * b)), W3); }
  tube(bones, 0, LONG + 3, 3, put, radius, (s) => [[-1, 1, DARK, 2], [-1, -0.55, W2], [-0.55, 0.3, W1], [0.3, 1, s > LONG * 0.3 ? CREAMY : W1]], (s, r) => { if (Math.abs(s - Math.round(LONG * 0.36 / 3) * 3) < 1) { poly([at(s - 8, 0, -r + 2), at(s - 12, 0, -r - 11), at(s + 10, 0, -r + 2)], DARK); poly([at(s - 6, 0, -r + 3), at(s - 10, 0, -r - 8), at(s + 7, 0, -r + 3)], W2); } });
  for (const b of [0.5, 0.7, 0.88]) for (let s = LONG * 0.52; s < LONG * 0.93; s += 3) line(at(s, 0, b * radius(s)), at(s + 3.4, 0, b * radius(s + 3.4)), 1.8 * size, '#a9c4e6'); // nếp bụng
  for (let s = LONG * 0.62; s < LONG; s += 3) line(at(s, 0, 0.3 * radius(s)), at(s + 3.4, 0, 0.3 * radius(s + 3.4)), 2 * size, DARK); // miệng
  const eye = LONG * 0.68; dot(...at(eye, 0, 1.5), 4.6 * size, DARK); dot(...at(eye + 0.6, 0, 1.2), 3 * size, WHITE); dot(...at(eye + 1.4, 0, 1.6), 1.8 * size, DARK);
  for (const [s, b] of [[0.45, -0.62], [0.53, -0.35], [0.6, -0.68], [0.75, -0.5], [0.83, -0.7], [0.4, -0.2]]) dot(...at(LONG * s, 0, b * radius(LONG * s)), 1.9 * size, W3);
  const flap = sin(now * 5.4) * 0.3; const fin = [[0, -5], [-14, 0], [-30, 12], [-38, 24], [-24, 21], [-6, 11], [4, 5]].map(([a, b]) => turned(a, b, flap));
  const rootAt = LONG * 0.55; poly(fin.map(([a, b]) => at(rootAt, a * 1.1 + 1, b * 1.12 + 8)), DARK); poly(fin.map(([a, b]) => at(rootAt, a, b + 9)), W2); poly([[-14, 2], [-30, 13], [-37, 23], [-26, 16], [-10, 7]].map(([a, b]) => turned(a, b, flap)).map(([a, b]) => at(rootAt, a, b + 9)), W3);
  outline();
}
/** Mây giông tròn trịa. */
function drawCloud(at, x, y, lit) { begin(at); for (const [r, hex] of [[2.5, DARK], [0, lit > 0.85 ? '#8f9af0' : '#4a55b0']]) for (const [a, b, R] of [[-44, 4, 13], [-26, -2, 18], [-4, -6, 22], [20, -2, 19], [40, 4, 13]]) dot(x + a, y + b, R + r, hex); for (const [a, b, R] of [[-28, -8, 11], [-6, -13, 14], [18, -8, 11]]) dot(x + a, y + b, R, '#7d88dc'); lay(at); }
/** Cột nước tóe hai bên chỗ đâm xuống. */
function drawSplash(at, x, y, surge, now) {
  if (surge < 0.03) return;
  const crest = []; for (let c = -96; c <= 96; c += 3) { const k = Math.abs(c); const high = surge * (46 * Math.exp(-(((k - 50) / 19) ** 2)) + 16 * Math.exp(-(((k - 14) / 20) ** 2)) + 12 * Math.exp(-(((k - 80) / 14) ** 2)) + sin(c * 0.16 + now * 11) * 3) * max(0, 1 - (k / 98) ** 8); crest.push([x + c + Math.sign(c) * high * 0.34, high]); }
  for (const [part, hex] of [[1, WHITE], [0.86, '#9fdcf5'], [0.66, '#4fa8e0'], [0.4, '#2f74c9']]) poly([...crest.map(([X, high]) => [X, y - high * part]), [x + 98, y + 8], [x - 98, y + 8]], hex);
  crest.forEach(([X, high], i) => { if (high > 8) dot(X + sin(now * 9 + i) * 1.5, y - high + 1, (2.2 + chance(i, 3) * 3) * surge, WHITE); if (high > 30 && i % 2) dot(X + Math.sign(X - x) * 8, y - high + 9 + chance(i, 5) * 8, 2.6, '#dff6ff'); });
}

/** Nền của hình nhỏ: hai mảng màu. */
const sky = (at, top, low) => { at.box(0, 0, at.w, at.h, top); at.box(0, at.h * 0.72, at.w, at.h * 0.28, low); };

/* ---------- Hỏa long ---------- */

// Xương sống từ đuôi tới gáy. Rồng bay vào theo đường IN, nhập vào khúc thân từ mốc JOIN, bay đi theo đường nối tiếp từ gáy.
const SPINE = px8([[150, 1225], [75, 1195], [62, 1120], [115, 1055], [200, 1050], [290, 1110], [400, 1165], [540, 1190], [680, 1150], [775, 1060], [790, 960], [720, 860], [600, 790], [470, 745], [340, 700], [230, 620], [175, 510], [190, 400], [250, 320], [340, 275], [440, 285], [560, 320]]);
const AWAY = px8([[900, 430], [1300, 380], [1700, 60], [1950, -500], [2050, -1300], [2100, -2600], [2100, -4200]]);
const COME = px8([[-3600, 700], [-2900, 1050], [-2200, 800], [-1500, 1100], [-900, 880], [-350, 1120], [100, 1230]]);
const REST = pathOf([...SPINE, ...AWAY]);
const BODY = REST.marks[SPINE.length - 1]; // thân dài mấy ô
const JOIN = 7; // mốc thứ mấy của SPINE là chỗ đường bay vào nhập vào thân
const ARRIVE = pathOf([...COME, ...SPINE.slice(JOIN), ...AWAY]);
const SHIFT = ARRIVE.marks[COME.length] - REST.marks[JOIN]; // cùng một chỗ trên thân, hai đường lệch nhau chừng này ô
/** Xương sống lúc đầu rồng còn cách chỗ nghỉ `go` ô, `settle`: đuôi đã cuộn về dáng nghỉ tới đâu. */
const slither = (go, settle, now, swing) => bonesOf(BODY, (s) => {
  const a = onPath(REST, s + go);
  const p = settle >= 1 ? a : (() => { const b = onPath(ARRIVE, s + go + SHIFT); return [mix(b[0], a[0], settle), mix(b[1], a[1], settle)]; })();
  const wave = swing * sin(s * 0.062 - now * 7.4) * (0.35 + 0.65 * (1 - s / BODY)); // sóng chạy dọc thân, về phía đầu thì nhỏ dần
  return [p[0] + wave * 0.45, p[1] + wave];
});
const [MAW_A, MAW_B] = [40, 9];
const dragonGo = track([0, -BODY - 70], [0.33, -4], [0.37, -9], [0.42, 6], [0.56, 4], [0.76, 1], [1, BODY + 190]);
const dragonNod = track([0, 0], [0.24, 6], [0.33, -10], [0.37, -17], [0.42, 6], [0.5, 1], [0.6, 8], [0.7, 0], [0.8, -8], [1, 0]); // độ
const dragonJaw = track([0, -34], [0.28, -34], [0.35, -18], [0.41, 6], [0.72, 4], [0.8, -32], [1, -34]);
const dragon = [2500, 0.42, (at, t) => {
  dim(at, t, 0.5, '#12040c');
  const now = t * 2.5;
  const [x, y] = at.to;
  const size = fit(at, 150);
  const [ox, oy] = [x - 176 * size, floorOf(at) - 152 * size];
  const [go] = dragonGo(t);
  const bones = slither(go, ease(t, 0.22, 0.4), now, 5.2 - 2.2 * ease(t, 0.25, 0.4) + 2 * ease(t, 0.76, 0.9));
  const nod = dragonNod(t)[0] * DEG;
  const gape = dragonJaw(t)[0] * DEG + sin(now * 31) * 0.02 * ease(t, 0.4, 0.43);
  const fire = ease(t, 0.385, 0.42) * (1 - ease(t, 0.7, 0.77));
  const [ma, mb] = turned(MAW_A, MAW_B, nod);
  const [mx, my] = joint(bones, BODY, ma, mb).map((v, i) => v * size + [ox, oy][i]);
  shadow(at, ox + 82 * size, 70 * size, 0.4 * ease(t, 0.1, 0.32) * (1 - ease(t, 0.8, 0.95)));
  begin(at);
  drawDragon(bones, nod, gape, ox, oy, size, now);
  // Luồng lửa: hạt rời miệng, nở ra, chậm lại và bốc lên. Lớp ngoài đỏ, trong cùng gần trắng.
  if (t > 0.38 && t < 0.86) {
    const aim = Math.atan2(y + 8 - my, x + 6 - mx) + sin(now * 5) * 0.07;
    const reach = hypot(x - mx, y - my) + 34 * size;
    const n = 150;
    const [open, stop] = [0.385 * 2.5, 0.72 * 2.5];
    const drops = [];
    for (let i = 0; i < n; i++) {
      const life = 0.34 + chance(i, 2) * 0.2;
      const born = open + ((i / n) * life) + Math.floor((now - open - (i / n) * life) / life) * life;
      const p = (now - born) / life;
      if (born < open || born > stop || p < 0 || p > 1) continue;
      const run = 1 - (1 - p) ** 1.7;
      const spread = (chance(i, 3) - 0.5) * 0.62 + sin(now * 9 + i) * 0.05;
      const far = run * reach * (0.86 + chance(i, 4) * 0.3);
      drops.push([mx + cos(aim + spread * run) * far, my + sin(aim + spread * run) * far - p * p * 30 * size, (2.4 + run * (8 + chance(i, 5) * 8) * size) * (1 - ease(p, 0.5, 1)) * (1 - ease(t, 0.75, 0.85))]);
    }
    for (const [part, color] of [[1, FIRE[1]], [0.78, FIRE[2]], [0.54, FIRE[3]], [0.28, FIRE[4]]]) for (const [a, b, r] of drops) { dot(a, b + (1 - part) * r * 0.5, r * part, color); if (r > 5) { dot(a - r * 0.1, b - r * 0.8 * part, r * 0.62 * part, color); dot(a - r * 0.25, b - r * 1.4 * part, r * 0.34 * part, color); dot(a - r * 0.42, b - r * 1.85 * part, r * 0.17 * part, color); } } // đầu ngọn lửa nhọn dần lên trên
  }
  // Cháy trên sàn: từng ngọn cao thấp theo hai nhịp lệch nhau, không nháy.
  const blaze = ease(t, 0.42, 0.52) * (1 - ease(t, 0.76, 0.94));
  if (blaze > 0) for (const [part, color] of [[1, FIRE[1]], [0.72, FIRE[2]], [0.44, FIRE[3]]]) for (let i = 0; i < 19; i++) {
    const [fx, high] = [x + (i - 9) * 6 * size, (15 + chance(i, 2) * 17) * (1 + 0.3 * sin(now * 13 + i * 1.9) + 0.2 * sin(now * 21 + i * 3.1)) * blaze * part * size];
    for (let j = 0; j < 13; j++) { const k = j / 12; dot(fx + sin(now * 11 + i * 2 + k * 3) * k * 3.5, floorOf(at) + 3 - k * high, 4.8 * part * blaze * (1 - k) ** 0.75 + 0.3, color); }
  }
  lay(at);
  const charge = ease(t, 0.29, 0.37) * (1 - ease(t, 0.385, 0.41));
  if (charge > 0) { // hút lửa vào miệng
    for (let i = 0; i < 26; i++) { const p = (now * 2.6 + chance(i, 2)) % 1; const turn = chance(i, 3) * TAU + p * 1.4; at.box(mx + cos(turn) * (1 - p) * 42, my + sin(turn) * (1 - p) * 42, 1 + p * 2, 1 + p * 2, FIRE[2 + (i % 3)]); }
    disc(at, mx, my, 10 * charge, FIRE[2]); disc(at, mx, my, 6.5 * charge, FIRE[3]); disc(at, mx, my, 3.4 * charge, WHITE);
  }
  burst(at, x, y, span(t, 0.42, 0.95), 44 + at.power * 2, 110, FIRE.slice(1), 3, 3);
  flash(at, span(t, 0.42, 0.5), 0.4, FIRE[3]);
}, 0.56, (at) => { sky(at, '#3a1626', '#5c2028'); begin(at); const bones = slither(0, 1, 0.3, 0); drawDragon(bones, 0.04, 0.1, 2, 6, 0.74, 0.3); lay(at); }, FINE, DENSE];

/* ---------- Đại bàng sấm ---------- */

const [VIOLET, ZAP] = ['#6a2be0', '#31c8ff'];
/** Một tia sét gãy khúc từ (x, y) ra hướng `angle`, dài `long`, có nhánh. */
function spark(x, y, angle, long, seed, wide = 1, twig = true) {
  const pts = [[x, y]]; const n = max(3, Math.round(long / 13));
  for (let i = 1; i <= n; i++) { const off = i === n ? 0 : (chance(i, seed) - 0.5) * 17; const d = (long * i) / n; pts.push([x + cos(angle) * d - sin(angle) * off, y + sin(angle) * d + cos(angle) * off]); }
  for (const [w, hex] of [[7, DARK], [5, VIOLET], [3.4, ZAP], [1.8, WHITE]]) for (let i = 0; i < n; i++) line(pts[i], pts[i + 1], w * wide * (1 - (i / n) * 0.55), hex);
  if (twig) for (const at of [0.4, 0.7]) { const p = pts[Math.round(n * at)]; spark(p[0], p[1], angle + (chance(seed, at * 10) > 0.5 ? 0.75 : -0.75), long * 0.34, seed + at * 50, wide * 0.7, false); }
}
const DIVE = 38 * DEG; // góc lao xuống
// Bay vào, lượn lên cao, khép cánh và ngả mình: x tính từ con quái, y, cỡ, góc (độ), khép cánh, sức vỗ.
const eagleWay = track([0, -260, 70, 0.4, -16, 0, 1], [0.1, -190, 50, 0.5, -20, 0, 1], [0.2, -128, 38, 0.62, -8, 0, 1], [0.27, -114, 31, 0.72, 20, 0.55, 0.5], [0.33, -122, 27, 0.82, 38, 1, 0]);
const eagle = [2400, 0.42, (at, t) => {
  dim(at, t, 0.5, '#04031c');
  const now = t * 2.4;
  const [x, y] = at.to;
  const size = fit(at, 150);
  const storm = ease(t, 0, 0.16) * (1 - ease(t, 0.8, 0.98));
  const lit = 0.72 + 0.28 * max(0, sin(now * 9) * sin(now * 23));
  drawCloud(at, x - 96, 6 - (1 - storm) * 60, 0); drawCloud(at, x + 24, 14 - (1 - storm) * 60, lit);
  const hit = span(t, 0.42, 1);
  const since = (t - 0.42) * 2.4;
  const goal = [x - 40 * size, y - 32 * size]; // thân ở đây thì mỏ cắm đúng giữa con quái
  const spot = (when) => { const [gx, gy, big, angle, fold, power] = eagleWay(min(when, 0.33)); const k = span(when, 0.33, 0.42) ** 2.3; return [mix(x + gx * size, goal[0], k), mix(gy, goal[1], k), mix(big, 1, k) * size, mix(angle * DEG, DIVE, k), fold, power, k]; };
  if (t < 0.425) {
    const [cx, cy, big, angle, fold, power, k] = spot(t);
    shadow(at, cx, 44 * big, 0.4);
    if (k > 0) { // luồng điện nhọn bọc quanh thân, đầu mũi ở mỏ
      const [ux, uy] = [cos(DIVE), sin(DIVE)]; const P = (a, b) => [cx + (ux * a - uy * b) * big, cy + (uy * a + ux * b) * big];
      const tail = 70 + 130 * k;
      begin(at);
      for (const [wide, long, hex] of [[25, 1, VIOLET], [19, 0.86, '#2a6cf0'], [13, 0.7, ZAP]]) poly([P(72, 0), P(40, -wide), P(-20, -wide * 1.1), P(-tail * long, sin(now * 60) * 5), P(-20, wide * 1.1), P(40, wide)], hex);
      lay(at, { alpha: 0.55 * min(1, k * 4) });
      for (let i = 0; i < 7; i++) { const b = (chance(i, 3) - 0.5) * 70; const from = -40 - ((now * 9 + chance(i, 4)) % 1) * 130; faded(at, 0.7 * min(1, k * 3), () => stroke(at, ...P(from, b), ...P(from - 34, b), 2, i % 2 ? ZAP : WHITE)); } // vệt gió
    }
    begin(at);
    drawEagle(cx, cy, big, angle, now * 17.5, power, fold);
    lay(at);
    const aim = ease(t, 0.27, 0.33); // tích điện trước khi lao
    if (aim > 0 && k < 0.5) { begin(at); for (let i = 0; i < 4; i++) spark(cx, cy, chance(i, Math.floor(now * 16)) * TAU, 34 * aim * size, i + Math.floor(now * 16) * 5, 0.5, false); lay(at); }
    return;
  }
  // Mỏ vừa cắm vào, sét tỏa ra mọi hướng: lúc đầu bung dài, rồi thưa và ngắn dần.
  const beat = Math.floor(now * 15); const life = (now * 15) % 1;
  const force = (1 - Math.exp(-since * 16)) * (1 - ease(t, 0.62, 0.8));
  boom(at, x, y, span(t, 0.42, 0.8), 88, [ZAP, WHITE, '#8f7bff']);
  if (force > 0.03) {
    begin(at);
    const n = 11;
    for (let i = 0; i < n; i++) { if (chance(i, beat) > 0.45 + force * 0.6) continue; spark(x, y, (i / n) * TAU + (chance(i, beat + 7) - 0.5) * 0.4, (74 + chance(i, beat + 3) * 62) * force * size, i * 13 + beat * 31, 1.15 - life * 0.45); }
    for (const side of [-1, 1]) spark(x + side * 12, floorOf(at) + 2, side < 0 ? Math.PI : 0, 128 * force * size, beat * 17 + side, 0.8); // sét bò trên sàn
    const R = 24 * force * size * (1.1 - life * 0.3); star(x, y, 8, R * 1.7 + 2.5, R * 0.8 + 2.5, now * 3, VIOLET); star(x, y, 8, R * 1.7, R * 0.8, now * 3, ZAP); dot(x, y, R * 0.8, WHITE);
    lay(at);
  }
  const rest = ease(t, 0.6, 0.68) * (1 - ease(t, 0.82, 0.92)); // điện còn râm ran trên người con quái
  if (rest > 0) { begin(at); for (let i = 0; i < 4; i++) { const a = chance(i, beat) * TAU; spark(x + cos(a) * 30 * size, y + sin(a) * 26 * size, a + 1.9, 26 * rest * size, i + beat * 9, 0.5, false); } lay(at); }
  for (let i = 0; i < 16; i++) { const p = span(hit, chance(i, 6) * 0.2, 1); if (p > 0 && p < 1) { const swing = sin(p * 9 + i); const [fx, fy] = [x + (chance(i, 7) - 0.5) * 190 * out(min(1, p * 2)) + swing * 9, y - 70 * chance(i, 8) + p * p * 96]; faded(at, 1 - ease(p, 0.8, 1), () => { stroke(at, fx, fy, fx + 9, fy - 5 * swing, 3, i % 2 ? '#3466d6' : '#5fa4f5'); stroke(at, fx + 5, fy - 2 * swing, fx + 10, fy - 6 * swing, 2, SKY); }); } } // lông vũ lượn xuống
  flash(at, span(t, 0.42, 0.52), 0.65, '#dff6ff');
}, 0.6, (at) => { sky(at, '#1b1f55', '#2c3480'); drawCloud(at, 26, 10, 1); begin(at); for (const [i, a] of [-0.9, -0.1, 0.75, 1.6, 2.4].entries()) spark(98, 92, a, 44, i * 7 + 2, 0.8, false); drawEagle(56, 58, 0.92, DIVE, 0, 0, 1); star(98, 92, 8, 17, 8, 0.2, ZAP); dot(98, 92, 7, WHITE); lay(at); }, FINE, DENSE];

/* ---------- Cá voi giáng thế ---------- */

const [DEEP, SEA, TEAL, FOAM] = ['#062a5e', '#0a4f8f', '#22d8d0', '#e9ffff'];
const KEEL = px8([[420, 130], [400, 235], [400, 350], [470, 490], [600, 620], [760, 740], [910, 850], [1060, 940]]); // từ gốc đuôi tới mũi
const SOUND = px8([[1230, 1070], [1370, 1260], [1450, 1520], [1480, 1900], [1480, 2800], [1480, 4200]]); // lặn xuống
const LEAP = px8([[-1000, 3400], [-980, 2500], [-900, 1700], [-700, 1000], [-380, 520], [0, 300], [340, 380]]); // nhảy khỏi mặt nước rồi lộn xuống
const WHALE_REST = pathOf([...KEEL, ...SOUND]);
const LONG = WHALE_REST.marks[KEEL.length - 1];
const WHALE_IN = pathOf([...LEAP, ...KEEL.slice(4), ...SOUND]);
const WHALE_SHIFT = WHALE_IN.marks[LEAP.length] - WHALE_REST.marks[4];
const whaleGo = track([0.02, -LONG - 190], [0.3, -46], [0.42, 0], [0.56, 24], [0.74, 78], [0.94, LONG + 110]);
const swellOf = track([0, 0], [0.36, 0], [0.41, 0.06], [0.47, 1.12], [0.54, 0.96], [0.62, 1.04], [0.78, 0.9], [0.95, 0], [1, 0]);
const whale = [2700, 0.42, (at, t) => {
  dim(at, t, 0.5, '#020a24');
  const now = t * 2.7;
  const [x, y] = [at.to[0], floorOf(at)];
  const size = fit(at, 142);
  const [ox, oy] = [x - 108 * size, y + 4 - 146 * size];
  const sea = ease(t, 0, 0.16) * (1 - ease(t, 0.88, 1));
  const hit = span(t, 0.42, 1);
  const surge = max(0, swellOf(t)[0]);
  for (let i = 0; i < 30; i++) { const p = (now * (1.1 + chance(i, 4) * 0.5) + chance(i, 2)) % 1; const rx = chance(i, 3) * at.w * 1.2 - 20; faded(at, 0.5 * sea, () => stroke(at, rx + p * 30, p * (y + 10) - 10, rx + p * 30 + 3, p * (y + 10) + 1, 1, i % 3 ? '#1f7fc0' : TEAL)); } // mưa
  const top = (c) => y + 8 - sea * 10 - sin(c * 0.045 + now * 5) * 2.4 - sin(c * 0.021 - now * 3.1) * 3.4 - surge * 7;
  const [go] = whaleGo(t);
  const settle = ease(t, 0.3, 0.43);
  const bones = bonesOf(LONG, (s) => {
    const [a, b] = [onPath(WHALE_IN, s + go + WHALE_SHIFT), onPath(WHALE_REST, s + go)];
    const wave = sin(s * 0.05 - now * 6.2) * 3.2 * (1 - s / LONG) ** 1.2; // quẫy từ đuôi
    return [mix(a[0], b[0], settle) + wave, mix(a[1], b[1], settle) + wave * 0.35];
  });
  begin(at);
  {
    drawWhale(bones, ox, oy, size, now);
    const wet = ease(t, 0.12, 0.2) * (1 - ease(t, 0.5, 0.62)); // nước rơi khỏi thân
    if (wet > 0) for (let i = 0; i < 44; i++) { const p = (now * 1.9 + chance(i, 2)) % 1; const [a, b] = joint(bones, chance(i, 3) * LONG, 0, (chance(i, 4) - 0.35) * 34); dot(ox + a * size - p * 12, oy + b * size + p * p * 60, (2.6 - p * 1.6) * wet, i % 3 ? WATER[3] : FOAM); }
  }
  lay(at, { floor: y + 15 });
  // Chỗ cá voi trồi lên và chỗ nó đâm xuống đều tóe nước, từng giọt bay theo đường ném.
  begin(at);
  if (surge > 0) drawSplash(at, x - 4, y + 4, surge, now);
  const drops = (cx, start, n, high, wide, seed) => { for (let i = 0; i < n; i++) { const [life, born] = [0.7 + chance(i, seed) * 0.5, start + chance(i, seed + 1) * 0.16]; const p = (now - born) / life; if (p <= 0 || p >= 1) continue; const [vx, vy] = [(chance(i, seed + 2) - 0.5) * wide, high * (0.35 + chance(i, seed + 3) * 0.75)]; dot(cx + vx * p, y + 4 - 4 * vy * p * (1 - p), (0.8 + chance(i, seed + 4) ** 2 * 3) * (1 - p * 0.55), [WATER[2], TEAL, FOAM, WATER[3]][i % 4]); } };
  drops(ox - 116 * size, 0.2, 40, 74 * size, 110, 40);
  drops(x, 0.42 * 2.7, 130, 128 * size, 230, 50);
  lay(at);
  if (sea > 0) for (let c = 0; c < at.w; c += 2) { const h = top(c); faded(at, 1 - surge * 0.75, () => { at.box(c, h, 2, at.h - h + 2, SEA); at.box(c, h + 9, 2, at.h - h, DEEP); at.box(c, h, 2, 2, FOAM); at.box(c, h + 3, 2, 1, TEAL); }); }
  for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.1, 0.5 + i * 0.1); if (p > 0 && p < 1) oval(at, x, y + 4, 24 + out(p) * 150, 0.16, 3 * (1 - p) + 1, i % 2 ? FOAM : TEAL); }
  flash(at, span(t, 0.42, 0.52), 0.45, '#c9fbff');
}, 0.52, (at) => { sky(at, '#0f2f66', '#1c4f8f'); begin(at); drawWhale(bonesOf(LONG, (s) => onPath(WHALE_REST, s)), 6, 4, 0.72, 0.2); lay(at); begin(at); drawSplash(at, 66, 116, 0.55, 0); lay(at); }, FINE, DENSE];

/* ---------- Nắm đấm thần rừng ---------- */

const [LIME, MOSS] = ['#b8f52e', '#2c6b46'];
const REACH = 104; // cánh tay dài mấy ô
const [WOOD, WOOD2, WOOD3, MOSS2, MOSS3] = ['#a5683c', '#74422a', '#cf9358', '#3f8a3a', '#86cc46'];
/** Cánh tay gỗ theo xương, nắm đấm ở cuối. */
function drawFist(bones, ox, oy, size) {
  const at = (s, a, b) => { const [x, y] = joint(bones, s, a, b); return [ox + x * size, oy + y * size]; };
  const put = ([x, y]) => [ox + x * size, oy + y * size];
  const radius = (s) => 21 - 8 * ease(s / REACH, 0, 0.9);
  const leaf = (s, side, big) => { const r = radius(s) * side; const L = (a, b) => at(s, a * big, r + b * side * big); poly([L(-5, -3), L(-1, 9), L(8, 17), L(8, 5), L(4, -3)], DARK); poly([L(-3, -2), L(0, 8), L(6, 14), L(6, 5), L(2, -2)], MOSS3); line(L(0, 0), L(5, 11), 1.8 * size, MOSS2); };
  for (const [k, side] of [[0.3, 1], [0.42, -1], [0.66, 1], [0.78, -1]]) leaf(REACH * k, side, 1.1);
  tube(bones, 0, REACH + 6, 4, put, radius, () => [[-1, 1, DARK, 2.4], [-1, -0.42, WOOD2], [-0.42, 0.4, WOOD], [0.4, 1, WOOD3]]);
  for (const b of [-0.42, 0.4]) for (let s = 4; s < REACH; s += 9) line(at(s, 0, b * radius(s)), at(s + 5, 0, (b + 0.12) * radius(s)), 2 * size, WOOD2); // thớ gỗ
  for (const shift of [0, Math.PI]) for (let s = 0; s < REACH; s += 2) { const turn = s * 0.09 + shift; if (cos(turn) > -0.15) { dot(...at(s, 0, sin(turn) * radius(s)), 3.4 * size, DARK); } }
  for (const shift of [0, Math.PI]) for (let s = 0; s < REACH; s += 2) { const turn = s * 0.09 + shift; if (cos(turn) > -0.15) dot(...at(s, 0, sin(turn) * radius(s)), 2.2 * size, MOSS2); } // dây leo quấn quanh
  const gem = REACH * 0.5; for (const [r, hex] of [[9.5, DARK], [7.5, '#2fae6a'], [4, '#a8ffc8']]) poly([[-r * 1.3, 0], [0, -r * 0.8], [r * 1.3, 0], [0, r * 0.8]].map(([a, b]) => at(gem, a, b)), hex);
  // nắm đấm: mu bàn tay, bốn ngón gập, ngón cái vắt ngang
  const F = (a, b) => at(REACH, a * 1.1, b * 1.1); const slab = (a0, b0, a1, b1, c, hex) => poly([[a0 + c, b0], [a1 - c, b0], [a1, b0 + c], [a1, b1 - c], [a1 - c, b1], [a0 + c, b1], [a0, b1 - c], [a0, b0 + c]].map((p) => F(...p)), hex);
  slab(-6, -27, 42, 29, 9, DARK); slab(-4, -25, 40, 27, 8, WOOD); slab(-4, -25, 40, -16, 6, WOOD3); slab(-4, 18, 40, 27, 6, WOOD2);
  for (let i = 0; i < 4; i++) { const b = -29 + i * 14.6; const out2 = [0, 3, 2, -2][i]; slab(25, b - 1.5, 56 + out2, b + 15.5, 5, DARK); slab(27, b, 54 + out2, b + 13.5, 4, WOOD); slab(27, b, 54 + out2, b + 5, 2.4, WOOD3); slab(48 + out2, b + 1, 54 + out2, b + 13, 2.4, WOOD2); line(F(38, b + 1), F(38, b + 12), 1.8 * size, WOOD2); }
  const thumb = [[4, 22], [20, 17], [37, 5]]; for (const [r, hex] of [[9, DARK], [7, WOOD]]) { line(F(...thumb[0]), F(...thumb[1]), r * 2 * size, hex); line(F(...thumb[1]), F(...thumb[2]), r * 1.8 * size, hex); for (const [i, p] of thumb.entries()) dot(...F(...p), r * (i ? 0.92 : 1) * size, hex); }
  line(F(6, 17), F(21, 12), 3 * size, WOOD3); line(F(21, 12), F(34, 2), 3 * size, WOOD3); poly([F(35, 0), F(42, 1), F(41, 7), F(35, 8)], '#f0c088');
  const moss = [[-9, -12], [-7, -29], [4, -35], [16, -33], [28, -36], [40, -32], [42, -23], [35, -20], [31, -13], [25, -21], [18, -11], [11, -21], [4, -9], [-2, -19]]; // mảng rêu phủ lưng tay, mép rủ xuống
  poly(moss.map(([a, b]) => F(16 + (a - 16) * 1.12, -22 + (b + 22) * 1.2)), DARK); poly(moss.map((q) => F(...q)), MOSS2); poly([[-5, -27], [4, -33], [16, -31], [28, -34], [38, -30], [30, -27], [18, -26], [8, -28]].map((q) => F(...q)), MOSS3);
}

// Nắm đấm là một khối cứng: chỉ rơi thẳng xuống rồi nhấc lên, không uốn, không co giãn (chủ app chọn).
const FIST = 62; // từ cổ tay tới đầu ngón
const SLAM = 0.38;
const UPRIGHT = bonesOf(REACH, (s) => [0, s - REACH]); // cánh tay thẳng đứng, nắm đấm chúc xuống
const fist = [2400, SLAM, (at, t) => {
  dim(at, t, 0.45, '#04100c');
  const now = t * 2.4;
  const x = at.to[0];
  const y = floorOf(at);
  const size = fit(at, 142);
  const since = (t - SLAM) * 2.4; // giây kể từ lúc trúng
  const hit = span(t, SLAM, 1);
  // Vòng xoáy lá mở ra trên trời, nắm đấm chui qua đó.
  const gate = ease(t, 0, 0.12) * (1 - ease(t, 0.86, 0.98));
  if (gate > 0) { faded(at, 0.45, () => disc(at, x, 6, 66 * gate * size, LEAF[0], 0.24)); for (const [r, w, hex, spin] of [[64, 4, LIME, 2.4], [50, 3, LEAF[2], -3.2], [36, 3, WHITE, 4]]) oval(at, x, 6, r * gate * size, 0.24, w, hex, now * spin, 2); }
  for (let i = 0; i < 26; i++) { const p = (now * 1.3 + chance(i, 3)) % 1; const a = p * 5 + i; faded(at, gate * (1 - p), () => at.box(x + cos(a) * (66 - p * 40) * size, 8 + sin(a) * 14 + p * 40, 5, 3, i % 2 ? LIME : LEAF[2])); }
  const slam = span(t, 0.17, SLAM) ** 2.2; // rơi nhanh dần
  const away = ease(t, 0.68, 0.94) ** 1.5; // nhấc lên trời
  const front = mix(mix(-34, y + 3, slam), -80, away) - Math.abs(shake(since, 46, 8)) * 5; // đầu nắm đấm; chạm sàn thì nảy nhẹ
  shadow(at, x, (18 + 44 * ease(t, 0.1, 0.36)) * size * (1 - away), 0.5 * ease(t, 0.08, 0.3) * (1 - ease(t, 0.7, 0.85))); // bóng to dần báo trước chỗ rơi
  if (hit > 0) { // sàn nứt ra từ chỗ trúng
    const crack = out(clamp(hit * 7)); const gone = 1 - ease(t, 0.82, 0.96);
    for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1; const far = (40 + chance(i, 2) * 78) * crack; let [cx, cy] = [x, y + 4]; for (let j = 1; j <= 4; j++) { const [nx, ny] = [x + (side * far * j) / 4, y + 4 + (chance(i, j) - 0.35) * 13]; stroke(at, cx, cy, nx, ny, 5 * gone, INK); stroke(at, cx, cy, nx, ny, 2 * gone, LIME); [cx, cy] = [nx, ny]; } }
    for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.06, 0.42 + i * 0.07); if (p > 0 && p < 1) oval(at, x, y + 4, 26 + out(p) * 150 * size, 0.2, 5 * (1 - p) + 1, i % 2 ? WHITE : LIME); }
  }
  if (slam > 0 && since < 0.1) for (let i = 0; i < 9; i++) { const sx = x + (i - 4) * 9 * size; faded(at, 0.75 * min(1, slam * 3), () => stroke(at, sx, front - (70 + chance(i, 5) * 40) * size, sx, front - (150 + chance(i, 6) * 50) * size, 2, i % 2 ? LIME : WHITE)); } // vệt gió
  if (hit > 0 && hit < 0.34) { const k = out(clamp(hit * 6)) * (1 - ease(hit, 0.16, 0.34)); begin(at); for (const [far, near, hex] of [[84, 40, DARK], [80, 37, LIME], [62, 29, '#f4ffd0'], [44, 22, WHITE]]) star(x, y - 14 * size, 11, far * k * size, near * k * size, 0.14, hex); lay(at, { floor: y + 8 }); } // tóe sao sau nắm đấm
  begin(at);
  drawFist(UPRIGHT, x, front - FIST * size, size);
  lay(at, { floor: y + 7 });
  if (hit > 0) {
    begin(at);
    const mound = ease(hit, 0, 0.05) * (1 - ease(t, 0.8, 0.94));
    for (let i = 0; i < 17; i++) dot(x + (i - 8) * 9 * size, y + 8 - (8 - Math.abs(i - 8)) * 0.5 * mound, (3 + chance(i, 5) * 6) * mound, EARTH[i % 3]); // đất đùn quanh chỗ lún
    for (let i = 0; i < 34; i++) { const life = 0.7 + chance(i, 70) * 0.55; const p = since / life; if (p <= 0 || p >= 1) continue; const [a, b, r] = [x + (chance(i, 71) - 0.5) * 250 * p * size, y - 4 * (70 * size) * (0.3 + chance(i, 72) * 0.7) * p * (1 - p), 1.6 + chance(i, 73) * 3.6]; dot(a, b, r + 1.4, DARK); dot(a, b, r, EARTH[i % 2]); dot(a - r * 0.3, b - r * 0.35, r * 0.5, EARTH[2]); }
    lay(at);
    for (let i = 0; i < 26; i++) { const p = span(hit, chance(i, 7) * 0.2, 1); if (p > 0 && p < 1) { const swirl = sin(p * 9 + i); const [a, b] = [x + (chance(i, 8) - 0.5) * 270 * out(p) + swirl * 9, y - 20 - 90 * chance(i, 9) * size * out(p) + p * p * 90]; faded(at, 1 - ease(p, 0.8, 1), () => { stroke(at, a, b, a + 7, b + swirl * 4, 3, i % 3 ? '#6fb81c' : MOSS); at.box(a + 2, b + swirl, 4, 2, LIME); }); } } // lá bay
    burst(at, x, y - 20, hit, 50 + at.power * 2, 150, [LIME, LEAF[3], WHITE], 3);
  }
  flash(at, span(t, SLAM, 0.47), 0.5, LEAF[3]);
}, 0.46, (at) => { sky(at, '#143a2c', '#1f5a3a'); begin(at); for (const [far, near, hex] of [[54, 27, DARK], [50, 24, LIME], [36, 17, '#f4ffd0']]) star(62, 100, 11, far, near, 0.14, hex); drawFist(UPRIGHT, 62, 46, 0.82); lay(at); }, FINE, DENSE];

/* ---------- Siêu tân tinh ---------- */

const [HOT, ROSE, HAZE] = ['#ff0aa0', '#ff8ae6', '#7a08c8'];
const [PLUM, GRAPE, LILAC, SUN] = ['#4a1f8a', '#7d3ac0', '#c078ec', '#ffe45c'];
/** Ngôi sao tròn có tia. */
function drawSun(x, y, r, turn) { if (r < 1) return; star(x, y, 9, r * 1.55 + 2, r + 2, turn, DARK); star(x, y, 9, r * 1.5, r, turn, FIRE[2]); dot(x, y, r, FIRE[3]); dot(x, y, r * 0.72, FIRE[4]); dot(x - r * 0.12, y - r * 0.12, r * 0.42, WHITE); }
/** Vụ nổ: mây cuộn phía sau, vành đai nghiêng, sao nổ nhiều cánh. `open`: nở tới đâu, `keep`: còn lại bao nhiêu. */
function drawNova(x, y, size, open, keep, now) {
  const puffs = Array.from({ length: 26 }, (_, i) => { const a = i * 2.4; const far = (34 + (i / 26) * 40) * open * (0.55 + 0.45 * keep); const roll = sin(now * 3 + i) * 2; return [x + cos(a) * (far * 1.15 + roll) * size, y + sin(a) * (far * 0.9 + roll) * size, (17 + chance(i, 4) * 9) * min(1, open * 1.4) * keep * size]; });
  for (const [grow, up, hex] of [[2.4, 0, DARK], [0, 0, PLUM], [-4.5, 3, GRAPE], [-13, 7, LILAC]]) for (const [a, b, r] of puffs) if (r > 3) dot(a - up * 0.6, b - up, r + grow * (grow > 0 ? 1 : r / 20), hex); // mỗi màu tô hết mọi cụm rồi mới tới màu sau, nên mây liền thành khối
  const orbit = (front) => { for (const [r, hex] of [[4.4, DARK], [2.8, ROSE], [1.2, WHITE]]) for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; if ((sin(a) > 0) !== front) continue; const [u, v] = turned(cos(a) * 92 * open * keep, sin(a) * 26 * open * keep, -0.36); dot(x + u * size, y + v * size, r * keep * size, hex); } };
  orbit(false);
  const beat = 1 + sin(now * 17) * 0.05; const R = open * keep * beat * size;
  for (const [n, far, near, turn, hex] of [[12, 70, 32, 0.1, HOT], [12, 55, 26, 0.36, '#ff6ac0'], [10, 42, 20, 0.2, SUN]]) { star(x, y, n, far * R + 2.4, near * R + 2.4, turn + now * 0.25, hex === HOT ? DARK : hex); star(x, y, n, far * R, near * R, turn + now * 0.25, hex); }
  dot(x, y, 19 * R, '#fff6b8'); dot(x, y, 13 * R, WHITE);
  orbit(true);
}

const starSize = track([0, 0.04], [0.16, 0.34], [0.26, 0.6], [0.33, 0.7], [0.4, 0.06], [0.42, 0]);
const nova = [2400, 0.42, (at, t) => {
  dim(at, t, 0.7, '#04031a');
  const now = t * 2.4;
  const [x, y] = at.to;
  const size = fit(at, 146);
  const night = ease(t, 0, 0.1) * (1 - ease(t, 0.85, 1));
  for (let i = 0; i < 80; i++) faded(at, night * (0.45 + 0.55 * sin(now * (3 + chance(i, 6) * 5) + i)), () => at.box(chance(i, 2) * at.w, chance(i, 3) * at.h, i % 7 ? 1 : 2, i % 7 ? 1 : 2, i % 4 ? WHITE : ROSE));
  if (t < 0.42) { // vật chất xoáy vào ngày một nhanh, ngôi sao phình lên rồi sụp lại
    const pull = 0.5 + 1.9 * (t / 0.42) ** 2;
    begin(at);
    for (let i = 0; i < 150; i++) {
      const p = (now * 0.62 * (0.8 + chance(i, 5) * 0.5) + pull * 0.5 + chance(i, 6)) % 1;
      const r = (1 - p) ** 1.2 * 125 * size + 5; const a = (i / 150) * TAU * 7 + 150 / (r + 16) + now * 1.4;
      for (let j = 0; j < 4; j++) dot(x + cos(a - j * 0.05) * (r + j * 1.5), y + sin(a - j * 0.05) * (r + j * 1.5) * 0.5, (0.8 + p * 1.6) * (1 - j * 0.2) * ease(t, 0, 0.08), [HOT, ROSE, HAZE, '#ffe98a'][i % 4]);
    }
    drawSun(x, y, 42 * starSize(t)[0] * (1 + sin(now * 24) * 0.05) * size, now);
    lay(at);
    return;
  }
  const hit = span(t, 0.42, 1);
  const since = (t - 0.42) * 2.4;
  const beam = ease(since, 0, 0.06) * (1 - ease(since, 0.75, 1.3));
  if (beam > 0) for (const [wide, color] of [[30, HOT], [20, ROSE], [10, WHITE]]) for (let row = 0; row < at.h; row += 1) { const off = (y - row) * 0.335; const w = wide * beam * size * (0.4 + min(1, Math.abs(row - y) / 80)) * (1 + sin(row * 0.09 - now * 26) * 0.07); at.box(x + off - w / 2, row, w, 1, color); }
  begin(at);
  drawNova(x, y, size, 1 - Math.exp(-since * 7) * cos(since * 9), 1 - ease(t, 0.76, 0.98), now);
  lay(at);
  for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.08, 0.5 + i * 0.12); if (p > 0 && p < 1) ring(at, x, y, 20 + out(p) * 200, 4 * (1 - p) + 1, [WHITE, HOT, ROSE][i], i); }
  burst(at, x, y, hit, 50 + at.power * 2, 170, [HOT, ROSE, WHITE, '#ffe98a', HAZE], 3);
  flash(at, span(t, 0.42, 0.54), 0.9);
}, 0.6, (at) => { sky(at, '#160f3c', '#160f3c'); for (let i = 0; i < 22; i++) at.box(chance(i, 2) * at.w, chance(i, 3) * at.h, 2, 2, i % 4 ? WHITE : ROSE); begin(at); drawNova(at.w / 2, at.h / 2, 0.66, 1, 1, 0); lay(at); }, FINE, DENSE];

/* ---------- Vạn Kiếm Quy Tông ---------- */

const [STEEL, CREAM, GOLD, AMBER] = ['#c9d2ee', '#fff3c4', '#ffc62e', '#c97a12'];
const TIP = [80, 142]; // mũi cự kiếm
// Chỗ đứng của các thanh kiếm nhỏ trong thế trận rộng 160 ô: x, y, góc (độ), chiều dài.
const SWORDS = [[11.2, 53, 65, 46], [148.2, 53, 115, 46], [56.8, 109.8, 62, 38], [102.8, 109.8, 118, 38], [25.2, 63, 66, 37], [134.2, 63, 114, 37], [9.8, 76.8, 62, 36], [149.8, 76.8, 118, 36], [23.5, 87.5, 63, 32], [136, 87.5, 117, 32], [35.2, 95, 63, 32], [124.2, 95, 117, 32], [123.5, 71.8, 111, 31], [46, 101.5, 62, 30], [113.5, 101.5, 118, 30], [9.2, 97, 60, 27], [150.2, 97, 120, 27], [44.5, 78.2, 69, 26], [115, 78.2, 111, 26], [36, 75, 63, 25], [20, 103.5, 58, 23], [139.5, 103.5, 122, 23], [30.2, 109.8, 57, 22], [129.2, 109.5, 124, 21], [51.5, 83.5, 69, 20], [108, 83.5, 111, 20], [39.8, 115, 54, 20], [120.2, 114.8, 127, 20], [48.5, 120.2, 55, 20], [111, 120.2, 125, 20], [57.2, 125.5, 55, 19], [102.8, 125.2, 126, 19], [59.8, 106.5, 65, 18], [99.8, 106.5, 115, 18], [57.5, 87.5, 69, 15], [102.2, 87.5, 113, 15]];
/** Một thanh kiếm nhỏ trên tấm vẽ mềm: tâm (x, y), mũi quay về góc `turn` (radian), dài `long` ô. */
function blade(x, y, turn, long) {
  const [ux, uy] = [cos(turn), sin(turn)]; const P = (a, b) => [x + ux * a * long - uy * b, y + uy * a * long + ux * b]; const w = max(1.9, long * 0.085); const guard = max(3.4, long * 0.15);
  line(P(-0.55, 0), P(0.4, 0), w * 2 + 3.6, DARK); poly([P(0.38, -w - 1.8), P(0.56, 0), P(0.38, w + 1.8)], DARK); line(P(-0.22, -guard - 1.6), P(-0.22, guard + 1.6), max(5.2, long * 0.1 + 3), DARK);
  line(P(-0.5, 0), P(-0.2, 0), max(2, w), '#a3262b'); poly([P(-0.2, -w), P(0.36, -w), P(0.5, 0), P(-0.2, 0)], '#f2f6ff'); poly([P(-0.2, 0), P(0.5, 0), P(0.36, w), P(-0.2, w)], '#9fb0dc');
  line(P(-0.22, -guard), P(-0.22, guard), max(2.2, long * 0.07), GOLD);
}
/** Cự kiếm, đo trong khung 160 ô: chuôi ở trên, mũi ở (80, 142). `wide`: bóp bề ngang khi kiếm xoay. */
function great(at, x, y, { size = 1, alpha = 1, wide = 1, turn = 0, pivot = [80, 80] } = {}, now = 0) {
  if (alpha <= 0) return;
  const P = (a, b) => { const [u, v] = turned((80 + (a - 80) * wide - pivot[0]) * size, (b - pivot[1]) * size, turn * DEG); return [x + pivot[0] * size + u, y + pivot[1] * size + v]; };
  const part = (pts, hex) => poly(pts.map((p) => P(...p)), hex); const both = (pts, hex, hex2 = hex) => { part(pts, hex); part(pts.map(([a, b]) => [160 - a, b]), hex2); };
  begin(at);
  const sway = sin(now * 5) * 3; line(P(80, 8), P(92, 14 + sway), 3.4 * size, '#d9402e'); poly([P(90, 12 + sway), P(97, 14 + sway), P(98 + sway * 0.5, 34), P(92 + sway * 0.5, 30), P(88 + sway * 0.5, 33)], '#d9402e'); // tua đỏ
  part([[74, 12], [86, 12], [85, 40], [75, 40]], '#5b3a96'); for (const b of [17, 23, 29]) part([[74.6, b], [85.4, b + 2], [85.4, b + 4], [74.6, b + 2]], '#8f6ad0');
  dot(...P(80, 9), 6 * size, GOLD); dot(...P(79, 8), 2.6 * size, CREAM);
  both([[80, 46], [68, 46], [68, 128], [80, 142]], '#f4f7ff', '#a9b8e2'); both([[80, 52], [76, 52], [76, 118], [80, 126]], '#c6d0ee', '#8795c6');
  both([[80, 34], [66, 36], [50, 26], [40, 30], [44, 42], [58, 50], [70, 50], [80, 58]], GOLD, GOLD); both([[80, 47], [68, 45], [56, 45], [44, 41], [58, 50], [70, 50], [80, 58]], AMBER); both([[66, 37], [51, 28], [44, 31], [54, 35], [66, 41]], CREAM);
  outline(); dot(...P(80, 44), 7 * size, DARK); dot(...P(80, 44), 5.2 * size, '#e0402a'); dot(...P(78.6, 42.4), 2 * size, '#ffc0b0');
  lay(at, { alpha });
}
/** Chùm sáng ở mũi cự kiếm. */
function starAt(at, x, y, size, t, k = 1) { if (k <= 0) return; begin(at); const R = size * k * (1 + sin(t * 45) * 0.08); star(x, y, 8, 34 * R, 9 * R, t * 2, AMBER); star(x, y, 4, 44 * R, 8 * R, Math.PI / 2 + 0.785, GOLD); star(x, y, 4, 36 * R, 6 * R, 0, CREAM); dot(x, y, 8 * R, WHITE); lay(at); }
const [LET_GO, FLY] = [0.36, 0.085]; // lúc thanh đầu tiên rời hàng, và mỗi thanh bay bao lâu
const spinTo = (from, to, k) => { let gap = (to - from) % TAU; if (gap > Math.PI) gap -= TAU; if (gap < -Math.PI) gap += TAU; return from + gap * k; };
/** Điểm và hướng trên đường cong bậc ba. */
const bezier = (p, q, r, s, k) => { const m = 1 - k; const spot = [0, 1].map((i) => m ** 3 * p[i] + 3 * m * m * k * q[i] + 3 * m * k * k * r[i] + k ** 3 * s[i]); const go = [0, 1].map((i) => m * m * (q[i] - p[i]) + 2 * m * k * (r[i] - q[i]) + k * k * (s[i] - r[i])); return [...spot, Math.atan2(go[1], go[0])]; };
const greatRise = track([0.06, -46], [0.24, 0], [0.4, 2], [0.45, 9], [0.56, -250]); // hạ xuống, nhún, rồi vút lên
const myriad = [3300, 0.62, (at, t) => {
  const far = at.wide || 1; // quay lùi xa (js/finale.js) thì cả màn hình là sân, mọi thứ tỏa rộng hơn
  dim(at, t, at.wide ? 0.42 : 0.62, '#03021a');
  const now = t * 3.3;
  const [x, y] = at.to;
  const floor = floorOf(at);
  const size = at.wide ? min(1.75, (at.w * 0.88) / 160, (floor - 34) / 158) : min(1.02, (at.h - 2) / 158);
  const [px, py] = [at.w / 2 - 80 * size, at.wide ? max(30, (floor - 62 - 150 * size) * 0.5) : 2]; // bức tranh dựng giữa sân trong lúc vận chiêu
  const open = ease(t, 0.01, 0.2);
  const calm = 1 - ease(t, 0.46, 0.55);
  glow(at, px + 80 * size, py + 78 * size, 84 * size * open, ['#3a2208', '#5e3a0c'], 0.3 * calm);
  for (const [r, wide, gap, spin] of [[74, 3, 2, 0.6], [62, 2, 3, -0.9]]) faded(at, open * calm, () => oval(at, px + 80 * size, py + 76 * size, r * open * size, 1, wide, wide > 2 ? GOLD : AMBER, now * spin, gap)); // hai vòng trận pháp quay ngược nhau
  for (let i = 0; i < 26; i++) { const p = (now * 1.3 + chance(i, 2)) % 1; faded(at, calm * open * (1 - p), () => at.box(at.w * chance(i, 3), floor - p * 130 * far * far, 1, 9 * far, i % 3 ? GOLD : CREAM)); } // kiếm khí bốc lên

  // Kiếm lượn từ hai bên vào thế trận như trong tranh, bập bềnh, ngả mũi ngắm con quái, rồi lần lượt lao tới.
  const flying = [];
  begin(at);
  SWORDS.forEach(([ax, ay, deg, long], i) => {
    const side = ax < 80 ? -1 : 1;
    const start = 0.02 + chance(i, 1) * 0.12;
    const come = span(t, start, start + 0.17);
    if (come <= 0) return;
    const go = LET_GO + (((i * 31) % SWORDS.length) / SWORDS.length) * 0.17;
    const k = span(t, go, go + FLY);
    const goal = [x + (chance(i, 5) - 0.5) * 56, y + (chance(i, 6) - 0.5) * 60];
    const base = deg * DEG;
    const slot = [px + ax * size, py + ay * size + sin(now * 3.6 + ax * 0.09) * 1.3 * come];
    if (k >= 1) { if (i % 2) burst(at, ...goal, span(t, go + FLY, go + FLY + 0.07), 7, 32, [CREAM, GOLD, WHITE], 2, i); return; }
    if (k <= 0) {
      const e = 1 - (1 - come) ** 3;
      const [a, b, way] = bezier([slot[0] + side * 210, slot[1] - 90], [slot[0] + side * 130, slot[1] + 60], [slot[0] + side * 30 - cos(base) * 26, slot[1] - 40], slot, e);
      const lean = ease(t, go - 0.05, go) * 0.4; // ngắm trước khi bay
      blade(a, b, spinTo(spinTo(way, base, ease(come, 0.45, 1)), Math.atan2(goal[1] - b, goal[0] - a), lean), max(20, long) * size);
      return;
    }
    flying.push([slot, goal, base, k, max(22, long) * size, side]);
  });
  for (const [slot, goal, base, k, long, side] of flying) {
    const first = spinTo(base, Math.atan2(goal[1] - slot[1], goal[0] - slot[0]), 0.4);
    const pull = 46 * size;
    const path = (p) => bezier(slot, [slot[0] + cos(first) * pull, slot[1] + sin(first) * pull], [goal[0] - 70 * (side < 0 ? 1 : 0.2), goal[1] - 58], goal, clamp(p));
    const e = k * k * (1.6 - 0.6 * k); // nhanh dần
    for (let j = 1; j < 6; j++) { const [a, b] = [path(e - j * 0.05), path(e - (j - 1) * 0.05)]; faded(at, (0.9 - j * 0.15) * ease(k, 0.1, 0.4), () => stroke(at, a[0], a[1], b[0], b[1], max(1, 3 - j * 0.5), j < 3 ? GOLD : AMBER)); }
    const [a, b, way] = path(e);
    blade(a, b, spinTo(first, way, ease(k, 0, 0.3)), long);
  }
  // Kiếm từ bốn phương cùng quy về một chỗ.
  for (let i = 0; i < 40; i++) {
    const start = 0.4 + chance(i, 11) * 0.16;
    const k = span(t, start, start + 0.075);
    if (k <= 0 || k >= 1) continue;
    const a = Math.PI + ((i + 0.5) / 40) * Math.PI + (1 - k) * 0.25;
    const gap = (1 - k ** 1.8) * 215 * far;
    const [sx, sy] = [x + (chance(i, 12) - 0.5) * 40 + cos(a) * gap, y + (chance(i, 13) - 0.5) * 40 + sin(a) * gap];
    faded(at, 0.8, () => stroke(at, sx + cos(a) * 46, sy + sin(a) * 46, sx, sy, 2, i % 3 ? AMBER : GOLD));
    blade(sx, sy, a + Math.PI, (24 + chance(i, 14) * 18) * size);
  }
  lay(at);
  if (t > 0.42 && t < 0.62) for (let i = 0; i < 2; i++) { const p = (now * 3 + i / 2) % 1; faded(at, 1 - p, () => ring(at, x, y, 14 + out(p) * 46, 2, i ? AMBER : CREAM)); }

  // Cự kiếm: hiện ra giữa trận, xoay một vòng rồi vút lên, giáng xuống đầu con quái và rung bần bật.
  const fade = 1 - ease(t, 0.88, 0.99);
  if (t < 0.565) {
    const birth = ease(t, 0.06, 0.2);
    const [gx, gy] = [px, py + greatRise(t)[0] * size + sin(now * 3.4) * 1.6];
    const face = cos(ease(t, 0.44, 0.56) * TAU); // xoay quanh trục đứng
    great(at, gx, gy, { size, alpha: birth, wide: Math.abs(face) < 0.12 ? 0.12 : face }, now);
    starAt(at, gx + TIP[0] * size, gy + TIP[1] * size, size, now / 3, ease(t, 0.22, 0.32) * (1 - ease(t, 0.44, 0.5)));
    if (birth > 0 && birth < 1) ring(at, gx + 80 * size, gy + 44 * size, 60 * (1 - birth) + 6, 2, GOLD, now * 3);
  } else if (fade > 0) {
    const fall = span(t, 0.555, 0.62) ** 2.4;
    const big = at.wide ? min(2.1, (floor - at.h * 0.055 - 8) / 138, (at.w - x) / 42, x / 42) : min(1, (floor - 4) / 118); // chuôi vẫn nằm trong sân lúc kiếm cắm xuống
    const since = (t - 0.62) * 3.3;
    const wide = 36 * far * ease(t, 0.55, 0.61) * (1 - ease(t, 0.66, 0.84));
    faded(at, 0.4, () => at.box(x - wide, 0, wide * 2, floor, AMBER)); faded(at, 0.55, () => at.box(x - wide * 0.5, 0, wide, floor, CREAM));
    const [gx, gy] = [x - 80 * big, mix(-max(190, 160 * big), floor + 6 - TIP[1] * big, fall)];
    if (fall > 0.05 && fall < 1) for (let j = 3; j > 0; j--) great(at, gx, gy - j * 16 * big * fall, { size: big, alpha: 0.3 - j * 0.07 });
    great(at, gx, gy, { size: big, alpha: fade, turn: shake(since, 58, 4) * 3.2, pivot: TIP }, now);
    if (fall === 1) disc(at, x, floor + 5, 20, '#1d1634', 0.22);
  }
  const hit = span(t, 0.62, 1);
  if (hit > 0) {
    for (let i = 0; i < 4; i++) { const p = span(hit, i * 0.07, 0.5 + i * 0.08); if (p > 0 && p < 1) oval(at, x, floor + 2, 24 + out(p) * 170 * far, 0.2, 5 * (1 - p) + 1, i % 2 ? GOLD : WHITE); }
    begin(at);
    for (let i = 0; i < 9; i++) { // kiếm nhỏ cắm quanh cự kiếm
      const from = Math.abs(i - 4);
      if (!from || (at.wide && Math.abs(x + (i - 4) * 30 - at.from[0]) < 27)) continue; // chừa chỗ nhân vật đứng
      const drop = span(hit, 0.03 + from * 0.035, 0.12 + from * 0.035);
      const wobble = shake((hit - 0.12 - from * 0.035) * 1.25, 50, 6) * 0.12;
      if (drop > 0) blade(x + (i - 4) * (at.wide ? 30 : 23), mix(-60, floor - 14 + (i % 2) * 5, drop ** 2), Math.PI / 2 + (4 - i) * 0.1 + wobble, 42 * size);
    }
    lay(at, { alpha: fade });
    starAt(at, x, floor, min(1.4, size) * 1.3, now / 3, 1 - ease(hit, 0.3, 0.6));
    for (let i = 0; i < 34; i++) { const p = span(hit, chance(i, 21) * 0.4, 0.5 + chance(i, 21) * 0.5); if (p > 0 && p < 1) faded(at, 1 - p, () => at.box(x + (chance(i, 22) - 0.5) * 180 * far + sin(p * 6 + i) * 4, floor - p * 140 * far * (0.4 + chance(i, 23)), 2, 6, i % 3 ? GOLD : STEEL)); } // kiếm khí tan dần
    burst(at, x, floor - 20, hit, 56 + at.power * 2, 160 * far, [CREAM, WHITE, GOLD, AMBER], 3);
    boom(at, x, floor - 24, span(t, 0.62, 0.84), 104 * far, [CREAM, GOLD, WHITE]);
  }
  flash(at, span(t, 0.62, 0.72), 0.85, '#fff8dc');
}, 0.33, (at) => {
  sky(at, '#2a1c3e', '#3d2a4e');
  const size = at.w / 160;
  oval(at, 62, 58, 54, 1, 3, AMBER, 0, 2);
  begin(at);
  for (const [x, y, deg, long] of SWORDS) if (long > 24) blade(x * size, y * size, deg * DEG, long * 1.1 * size);
  lay(at);
  great(at, 0, 0, { size });
  starAt(at, 80 * size, 142 * size, size * 0.6, 0);
}, FINE, DENSE];

/** [mili giây, lúc trúng đích, hàm vẽ, lúc đẹp nhất, hàm vẽ hình nhỏ trên khung vuông, độ mịn của nét, số điểm trong mỗi ô nhỏ]. */
export const LEGENDS = { 'blaze-dragon': dragon, 'storm-eagle': eagle, 'tide-whale': whale, 'grove-fist': fist, 'cosmos-nova': nova, 'cosmos-myriad': myriad };
