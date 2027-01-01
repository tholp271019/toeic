// Bộ vẽ mềm của các kỹ năng kiểu B: hình khối phẳng, viền tối, điểm ảnh to bằng điểm ảnh của nhân vật và quái.
// Số đo tính theo ô nhỏ, mịn gấp FINE lần các kỹ năng khác; DENSE: mỗi ô nhỏ có mấy điểm canvas, nên hình hiện ra vẫn to bằng ô thường.
import { disc, floorOf } from './skill-pen.js';

export const [FINE, DENSE] = [2, 0.5];
export const DEG = Math.PI / 180;
const { sin, cos, min, max, hypot } = Math;

export const faded = (at, alpha, draw) => { if (alpha <= 0) return; at.pen.globalAlpha = min(1, alpha); draw(); at.pen.globalAlpha = 1; };
/** Cỡ hình vừa với sân: chân hình ở `foot` (ô, khung rộng 160) chạm sàn. */
export const fit = (at, foot) => min(1, (floorOf(at) + 5) / foot);
/** Nền màu loang sau lưng cảnh. */
export const glow = (at, x, y, r, colors, alpha) => colors.forEach((color, i) => faded(at, alpha, () => disc(at, x, y, r * (1 - i * 0.24), color)));
/** Bóng trên sàn. */
export const shadow = (at, x, r, alpha) => faded(at, alpha, () => disc(at, x, floorOf(at) + 5, max(1, r), '#02030c', 0.16));

/* ---------- Chuyển động ---------- */

/** Đường đi trơn qua các mốc [lúc, giá trị, …]: vận tốc không bao giờ giật. Trả về hàm t → các giá trị. */
export function track(...keys) {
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
export const shake = (k, fast = 42, fade = 7) => (k <= 0 ? 0 : sin(k * fast) * Math.exp(-k * fade));
export const px8 = (points) => points.map(([x, y]) => [x / 7.8375, y / 7.8375]); // tọa độ phác trên khung 1254 điểm → ô

/* ---------- Tấm vẽ mềm: mọi hình tô thẳng từng điểm vào đây, nên mép luôn sắc ---------- */

let soft = null; // lớp đang tô
let sheets = []; // các tấm canvas để chép lên màn hình, tấm lâu chưa dùng nhất đứng đầu
const AGAIN = 60; // mili giây
export function begin({ w, h }) {
  const [W, H] = [Math.ceil(w * DENSE), Math.ceil(h * DENSE)];
  if (!soft || soft.W !== W || soft.H !== H) {
    const image = typeof ImageData === 'undefined' ? null : new ImageData(W, H);
    soft = { W, H, image, px: image ? new Uint32Array(image.data.buffer) : new Uint32Array(W * H) };
  }
  soft.px.fill(0);
  soft.top = H; soft.low = -1; // những hàng đã có nét vẽ: viền và đặt lên màn hình chỉ cần làm trong đó
  return soft;
}
/**
 * Một tấm canvas để chép. iPhone chép chậm hơn lệnh một nhịp: viết đè lên tấm vừa chép thì chỗ chép trước hiện hình sau (v60: ô Hỏa long hiện cá voi).
 * Nên hình nhỏ đứng yên (`still`) có tấm riêng, còn khi diễn thì tấm đã nghỉ AGAIN mili giây mới được dùng lại.
 */
function sheetOf({ W, H }, still) {
  const fresh = () => { const el = Object.assign(document.createElement('canvas'), { width: W, height: H }); return { el, pen: el.getContext('2d'), when: 0 }; };
  if (still) return fresh();
  const now = performance.now();
  if (sheets.length && (sheets[0].el.width !== W || sheets[0].el.height !== H)) sheets = [];
  const sheet = sheets.length && now - sheets[0].when > AGAIN ? sheets.shift() : fresh();
  sheet.when = now;
  sheets.push(sheet);
  return sheet;
}
const touch = (from, to) => { if (from < soft.top) soft.top = max(0, from); if (to > soft.low) soft.low = min(soft.H - 1, to); };
/** Đặt tấm vẽ mềm lên màn hình. */
export function lay({ pen, w, h, still }, { alpha = 1, floor } = {}) {
  if (!soft?.image || alpha <= 0 || soft.low < soft.top) return;
  const { top } = soft;
  const end = floor === undefined ? soft.low + 1 : min(soft.low + 1, max(0, min(h, Math.round(floor))) * DENSE);
  if (end <= top) return;
  const sheet = sheetOf(soft, still);
  sheet.pen.putImageData(soft.image, 0, 0, 0, top, soft.W, Math.ceil(end) - top);
  pen.globalAlpha = min(1, alpha);
  pen.imageSmoothingEnabled = false;
  pen.drawImage(sheet.el, 0, top, w * DENSE, end - top, 0, top / DENSE, w, (end - top) / DENSE);
  pen.globalAlpha = 1;
}
const tint = {};
const colorOf = (hex) => { tint[hex] ??= (0xff000000 | (parseInt(hex.slice(5, 7), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16)) >>> 0; return tint[hex]; };
/** Giọt tròn trên tấm vẽ mềm, (x, y, r) tính bằng ô nhỏ. */
export function dot(x, y, r, hex) {
  const { W, H, px } = soft;
  const [cx, cy, R] = [x * DENSE, y * DENSE, r * DENSE];
  if (!(R > 0.4)) return;
  const color = colorOf(hex);
  touch(Math.ceil(cy - R), Math.floor(cy + R));
  for (let j = max(0, Math.ceil(cy - R)); j <= min(H - 1, cy + R); j++) { const wide = Math.sqrt(R * R - (j - cy) ** 2); const to = min(W, Math.round(cx + wide)); const from = max(0, Math.round(cx - wide)); if (from < to) px.fill(color, j * W + from, j * W + to); }
}
/** Chỗ của điểm gắn vào đốt `s`, lệch `a` dọc và `b` ngang. */
export const joint = ({ x, y, tx, ty, n }, s, a, b) => {
  const i = max(0, min(n - 1.001, s)); const j = i | 0; const k = i - j;
  const [ux, uy] = [tx[j] + (tx[j + 1] - tx[j]) * k, ty[j] + (ty[j + 1] - ty[j]) * k];
  return [x[j] + (x[j + 1] - x[j]) * k + ux * a - uy * b, y[j] + (y[j + 1] - y[j]) * k + uy * a + ux * b];
};
export const turned = (x, y, angle) => [x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle)];

/* ---------- Hình khối: đa giác phẳng, viền tối ---------- */
const cuts = []; // chỗ các cạnh cắt hàng đang tô, dùng lại để khỏi cấp phát mỗi khung hình
/** Tô đa giác phẳng lên tấm vẽ mềm. */
export function poly(pts, hex) {
  const { W, H, px } = soft; const color = colorOf(hex); const n = pts.length;
  let [high, deep] = [Infinity, -Infinity];
  for (const p of pts) { const y = p[1] * DENSE; if (y < high) high = y; if (y > deep) deep = y; }
  const top = max(0, Math.floor(high)); const low = min(H - 1, Math.ceil(deep));
  if (!(low >= top)) return;
  touch(top, low);
  for (let y = top; y <= low; y++) {
    const c = y + 0.5; let many = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i]; const b = pts[i + 1 < n ? i + 1 : 0]; const ay = a[1] * DENSE; const by = b[1] * DENSE;
      if ((ay <= c) === (by <= c)) continue;
      const x = a[0] * DENSE + ((c - ay) / (by - ay)) * (b[0] - a[0]) * DENSE;
      let k = many++; while (k > 0 && cuts[k - 1] > x) { cuts[k] = cuts[k - 1]; k--; } // xếp dần từ trái sang phải
      cuts[k] = x;
    }
    for (let i = 0; i + 1 < many; i += 2) { const u = max(0, Math.round(cuts[i])); const v = min(W, Math.round(cuts[i + 1])); for (let x = y * W + u, end = y * W + v; x < end; x++) px[x] = color; }
  }
}
export const DARK = '#1a0f24';
/** Viền tối quanh mọi thứ đã vẽ trên tấm. */
export function outline(hex = DARK) {
  const { W, H, px } = soft; if (soft.low < soft.top) return; const color = colorOf(hex);
  const [first, last] = [max(0, soft.top - 1), min(H - 1, soft.low + 1)]; const from = max(0, first - 1) * W; const src = px.slice(from, min(H, last + 2) * W); // chỉ chép những hàng có nét vẽ
  touch(soft.top - 1, soft.low + 1);
  for (let y = first; y <= last; y++) for (let x = 0, i = y * W - from; x < W; x++, i++) if (!src[i] && ((x && src[i - 1]) || (x < W - 1 && src[i + 1]) || (y && src[i - W]) || (y < H - 1 && src[i + W]))) px[i + from] = color;
}
export const line = (a, b, wide, hex) => { const d = hypot(b[0] - a[0], b[1] - a[1]) || 1; const [nx, ny] = [(-(b[1] - a[1]) / d) * wide / 2, ((b[0] - a[0]) / d) * wide / 2]; poly([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], hex); };
/** Ngôi sao nhiều cánh. */
export const star = (x, y, spikes, far, near, turn, hex) => poly(Array.from({ length: spikes * 2 }, (_, i) => { const a = turn + (i / spikes) * Math.PI; const r = i % 2 ? near : far; return [x + cos(a) * r, y + sin(a) * r]; }), hex);
/** Nền và sàn của hình nhỏ. */
export const sky = (at, top, low) => { at.box(0, 0, at.w, at.h, top); at.box(0, at.h * 0.72, at.w, at.h * 0.28, low); };
