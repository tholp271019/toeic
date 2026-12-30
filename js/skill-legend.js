// Sáu kỹ năng Huyền thoại, dựng từ sáu bức tranh của chủ app. Mỗi bức cắt thành lớp (docs/ve-ky-nang.py); con vật thì gắn xương rồi uốn (js/skill-mesh.js), nên thân trườn, cánh vỗ, đuôi quẫy liền mạch.
// Số đo ở đây tính theo ô nhỏ, mịn gấp FINE lần các kỹ năng khác; mỗi ô nhỏ chứa DENSE × DENSE điểm canvas. Mỗi bức tranh rộng 160 ô nhỏ. `t` chạy từ 0 tới 1, `now` là số giây.
import { burst, chance, clamp, mix, out, ring, stroke } from './boss-fx.js';
import { ART, SWORDS } from './skill-art.js';
import { SPLIT, bind, bonesOf, ease, meshOf, onPath, pathOf, raster, trim } from './skill-mesh.js';
import { EARTH, FIRE, INK, LEAF, TAU, WATER, WHITE, bolt, boom, dim, disc, flash, floorOf, oval, shade, span } from './skill-pen.js';

export const [FINE, DENSE] = [2, 2];
const DEG = Math.PI / 180;
const { sin, cos, min, max, hypot } = Math;

/* ---------- Tranh ---------- */

const sheets = {}; // tên → { image, ready }; chỉ tải khi cần
function sheetOf(name) {
  if (typeof Image === 'undefined') return {};
  if (!sheets[name]) { const image = Object.assign(new Image(), { src: `art/${name}.png` }); sheets[name] = { image, ready: image.decode().then(() => { rigOf(name); }).catch(() => { delete sheets[name]; }) }; }
  return sheets[name];
}
const NAMES = { 'blaze-dragon': 'dragon', 'storm-eagle': 'eagle', 'tide-whale': 'whale', 'grove-fist': 'fist', 'cosmos-nova': 'nova', 'cosmos-myriad': 'myriad' };
/** Tải sẵn tranh của kỹ năng `id`, trả về lời hứa xong khi tranh đã sẵn sàng. */
export const artReady = (id) => Promise.resolve(NAMES[id] && sheetOf(NAMES[id]).ready);

/**
 * Đặt lớp `layer` của bức tranh `name`, góc trên trái của cả bức ở (x, y). `size`: cỡ của cả bức. `turn` (độ), `grow`: xoay và phóng quanh điểm `pivot` trong tranh.
 * `wide`: bóp bề ngang, như vật đang quay quanh trục đứng. `floor`: không vẽ phần thấp hơn mức này.
 */
function layer({ pen, w }, name, part, x, y, { size = 1, alpha = 1, turn = 0, grow = 1, tall = grow, pivot = [80, 80], wide = 1, floor, flip = false } = {}) {
  const { image } = sheetOf(name);
  if (!image?.complete || !image.naturalWidth || alpha <= 0 || grow <= 0) return;
  const [cx, cy, cw, ch, ox, oy] = ART[name][part];
  pen.save();
  if (floor !== undefined) { pen.beginPath(); pen.rect(0, 0, w, floor); pen.clip(); }
  pen.globalAlpha = Math.min(1, alpha);
  pen.imageSmoothingEnabled = size * grow < 0.9; // thu nhỏ mà bỏ bớt điểm thì nét đen bị đứt
  pen.translate(x + pivot[0] * size, y + pivot[1] * size);
  pen.rotate(turn * DEG);
  pen.scale((flip ? -grow : grow) * wide * size, tall * size);
  pen.translate(-pivot[0], -pivot[1]);
  pen.drawImage(image, cx, cy, cw, ch, ox / 2, oy / 2, cw / 2, ch / 2);
  pen.restore();
}
const faded = (at, alpha, draw) => { if (alpha <= 0) return; at.pen.globalAlpha = min(1, alpha); draw(); at.pen.globalAlpha = 1; };
/** Cỡ tranh vừa với sân: chân tranh ở `foot` (ô trong tranh) chạm sàn. */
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
const px8 = (points) => points.map(([x, y]) => [x / 7.8375, y / 7.8375]); // tọa độ đo trên tranh gốc 1254 điểm → ô

/* ---------- Tấm vẽ mềm: con vật đã uốn và các hạt lửa, nước tô thẳng vào đây ---------- */

let soft = null;
let sharp = DENSE; // mỗi ô nhỏ có mấy điểm trên tấm vẽ mềm; máy vẽ không kịp thì tự hạ xuống 1, giữ cho mượt
function begin({ w, h }) {
  const [W, H] = [w * sharp, h * sharp];
  if (!soft || soft.W !== W || soft.H !== H) {
    const data = typeof document === 'undefined' || !document.createElement ? null : Object.assign(document.createElement('canvas'), { width: W, height: H });
    const pen = data?.getContext('2d');
    const image = pen?.createImageData(W, H);
    soft = { W, H, data, pen, image, px: image ? new Uint32Array(image.data.buffer) : new Uint32Array(W * H) };
  }
  soft.px.fill(0);
  return soft;
}
/** Đặt tấm vẽ mềm lên màn hình. */
function lay({ pen, w, h }, { alpha = 1, floor } = {}) {
  if (!soft?.pen || alpha <= 0) return;
  soft.pen.putImageData(soft.image, 0, 0);
  pen.globalAlpha = min(1, alpha);
  pen.imageSmoothingEnabled = false;
  const tall = floor === undefined ? h : max(0, min(h, Math.round(floor)));
  if (tall) pen.drawImage(soft.data, 0, 0, w * sharp, tall * sharp, 0, 0, w, tall);
  pen.globalAlpha = 1;
}
const tint = {};
const colorOf = (hex) => { tint[hex] ??= (0xff000000 | (parseInt(hex.slice(5, 7), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16)) >>> 0; return tint[hex]; };
/** Giọt tròn trên tấm vẽ mềm, (x, y, r) tính bằng ô nhỏ. */
function dot(x, y, r, hex) {
  const { W, H, px } = soft;
  const [cx, cy, R] = [x * sharp, y * sharp, r * sharp];
  if (!(R > 0.4)) return;
  const color = colorOf(hex);
  for (let j = max(0, Math.ceil(cy - R)); j <= min(H - 1, cy + R); j++) { const wide = Math.sqrt(R * R - (j - cy) ** 2); const to = min(W, Math.round(cx + wide)); const from = max(0, Math.round(cx - wide)); if (from < to) px.fill(color, j * W + from, j * W + to); }
}
/** Tô lưới lên tấm vẽ mềm; `place(nút)` trả về chỗ mới của nút, tính bằng ô nhỏ. `size`: cỡ của con vật, để biết mảnh nào bị kéo rách. */
function paint(mesh, place, size = 1) {
  mesh.most = (mesh.step * size * 1.7 * sharp) ** 2;
  for (let k = 0; k < mesh.n; k++) { const [x, y] = place(k); mesh.px[k] = x * sharp; mesh.py[k] = y * sharp; }
  raster(soft.px, soft.W, soft.H, mesh);
}
function textureOf(image, [x, y, w, h]) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  pen.drawImage(image, x, y, w, h, 0, 0, w, h);
  return { w, h, px: new Uint32Array(pen.getImageData(0, 0, w, h).data.buffer) };
}
const rigs = {};
/** Lưới đã gắn xương của một con vật, dựng một lần. Tranh chưa tải xong thì chưa có. */
function rigOf(name) {
  if (rigs[name] || !BUILD[name]) return rigs[name];
  const { image } = sheetOf(name);
  if (!image?.complete || !image.naturalWidth) return undefined;
  rigs[name] = BUILD[name]((part, step) => { const cut = ART[name][part]; return meshOf(textureOf(image, cut), cut[4], cut[5], step); });
  return rigs[name];
}
/** Chỗ của điểm gắn vào đốt `s`, lệch `a` dọc và `b` ngang. */
const joint = ({ x, y, tx, ty, n }, s, a, b) => {
  const i = max(0, min(n - 1.001, s)); const j = i | 0; const k = i - j;
  const [ux, uy] = [tx[j] + (tx[j + 1] - tx[j]) * k, ty[j] + (ty[j + 1] - ty[j]) * k];
  return [x[j] + (x[j + 1] - x[j]) * k + ux * a - uy * b, y[j] + (y[j + 1] - y[j]) * k + uy * a + ux * b];
};
const turned = (x, y, angle) => [x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle)];

const BUILD = {};

/* ---------- Hỏa long ---------- */

// Xương sống từ đuôi tới gáy trong tranh. Rồng bay vào theo đường IN, nhập vào khúc thân từ mốc JOIN, bay đi theo đường nối tiếp từ gáy.
const SPINE = px8([[150, 1225], [75, 1195], [62, 1120], [115, 1055], [200, 1050], [290, 1110], [400, 1165], [540, 1190], [680, 1150], [775, 1060], [790, 960], [720, 860], [600, 790], [470, 745], [340, 700], [230, 620], [175, 510], [190, 400], [250, 320], [340, 275], [440, 285], [560, 320]]);
const AWAY = px8([[900, 430], [1300, 380], [1700, 60], [1950, -500], [2050, -1300], [2100, -2600], [2100, -4200]]);
const COME = px8([[-3600, 700], [-2900, 1050], [-2200, 800], [-1500, 1100], [-900, 880], [-350, 1120], [100, 1230]]);
const REST = pathOf([...SPINE, ...AWAY]);
const BODY = REST.marks[SPINE.length - 1]; // thân dài mấy ô
const JOIN = 7; // mốc thứ mấy của SPINE là chỗ đường bay vào nhập vào thân
const ARRIVE = pathOf([...COME, ...SPINE.slice(JOIN), ...AWAY]);
const SHIFT = ARRIVE.marks[COME.length] - REST.marks[JOIN]; // cùng một chỗ trên thân, hai đường lệch nhau chừng này ô
/** Xương sống lúc đầu rồng còn cách chỗ nghỉ `go` ô, `settle`: đuôi đã cuộn về dáng trong tranh tới đâu. */
const slither = (go, settle, now, swing) => bonesOf(BODY, (s) => {
  const a = onPath(REST, s + go);
  const p = settle >= 1 ? a : (() => { const b = onPath(ARRIVE, s + go + SHIFT); return [mix(b[0], a[0], settle), mix(b[1], a[1], settle)]; })();
  const wave = swing * sin(s * 0.062 - now * 7.4) * (0.35 + 0.65 * (1 - s / BODY)); // sóng chạy dọc thân, về phía đầu thì nhỏ dần
  return [p[0] + wave * 0.45, p[1] + wave];
});
const HINGE = [800 / 7.8375, 492 / 7.8375]; // khớp hàm
BUILD.dragon = (load) => {
  const mesh = load('dragon', 8);
  const rest = bonesOf(BODY, (s) => onPath(REST, s));
  const tie = bind(mesh, rest, (k, i) => (mesh.x[k] > 72 && mesh.y[k] < 88 && i < BODY - 40 ? 60 : 0)); // cả cái đầu gắn vào gáy
  trim(mesh, (p, q) => Math.abs(tie.s[p] - tie.s[q]) > SPLIT, (k) => tie.s[k]);
  const jaw = new Float32Array(mesh.n);
  for (let k = 0; k < mesh.n; k++) { const [dx, dy] = [mesh.x[k] - HINGE[0], mesh.y[k] - HINGE[1]]; const angle = Math.atan2(dy, dx) / DEG; const far = hypot(dx, dy); jaw[k] = ease(angle, 14, 52) * (1 - ease(angle, 92, 140)) * ease(far, 1, 8) * (1 - ease(far, 40, 56)); }
  mesh.firm = Uint8Array.from({ length: mesh.n }, (_, k) => (Math.abs(tie.b[k]) < 17 ? 1 : 0)); // thân gập thì kéo giãn chứ không hở
  return { mesh, tie, jaw };
};
/** Đầu rồng nằm trong khung của đốt gáy: điểm (x, y) của tranh lệch bao nhiêu so với đốt cuối. */
const neckFrame = bonesOf(BODY, (s) => onPath(REST, s));
const inNeck = (x, y) => { const i = BODY; const [dx, dy] = [x - neckFrame.x[i], y - neckFrame.y[i]]; return [dx * neckFrame.tx[i] + dy * neckFrame.ty[i], -dx * neckFrame.ty[i] + dy * neckFrame.tx[i]]; };
const [HINGE_A, HINGE_B] = inNeck(...HINGE);
const [MAW_A, MAW_B] = inNeck(116, 71);
const dragonGo = track([0, -BODY - 70], [0.33, -4], [0.37, -9], [0.42, 6], [0.56, 4], [0.76, 1], [1, BODY + 190]);
const dragonNod = track([0, 0], [0.24, 6], [0.33, -10], [0.37, -17], [0.42, 6], [0.5, 1], [0.6, 8], [0.7, 0], [0.8, -8], [1, 0]); // độ
const dragonJaw = track([0, -34], [0.28, -34], [0.35, -18], [0.41, 6], [0.72, 4], [0.8, -32], [1, -34]);
const dragon = [2500, 0.42, (at, t) => {
  dim(at, t, 0.7, '#12040c');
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
  if (fire > 0) glow(at, x, y, 92 * size, ['#7a1a08', '#b8380c'], 0.16 * fire * (0.8 + 0.2 * sin(now * 40)));
  layer(at, 'dragon', 'aura', ox, oy, { size, turn: -now * 46, grow: 0.9 + 0.14 * ease(t, 0.1, 0.4), alpha: 0.85 * ease(t, 0.12, 0.34) * (1 - ease(t, 0.76, 0.88)) });
  const rig = rigOf('dragon');
  begin(at);
  if (rig) paint(rig.mesh, (k) => {
    const s = rig.tie.s[k]; let [a, b] = [rig.tie.a[k], rig.tie.b[k]];
    if (rig.jaw[k]) { const [da, db] = turned(a - HINGE_A, b - HINGE_B, gape * rig.jaw[k]); a = HINGE_A + da; b = HINGE_B + db; }
    const loose = ease(Math.abs(b), 11, 26); // bờm và vây lửa ở ngoài thân thì phất phơ
    if (loose) { const wind = now * 15 - s * 0.16 + a * 0.13; a -= loose * (1.4 + 1.6 * sin(wind)); b += loose * 1.9 * sin(wind * 0.83 + b * 0.09); }
    if (s >= BODY - 1) [a, b] = turned(a, b, nod * ease(a, -14, 12));
    const [X, Y] = joint(bones, s, a, b);
    return [ox + X * size, oy + Y * size];
  }, size);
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
}, 0.56, (at) => picture(at, 'dragon', ['aura', 'dragon', 'fire'], '#07061c'), FINE, DENSE];

/* ---------- Đại bàng sấm ---------- */

const [VIOLET, ZAP] = ['#6a2be0', '#31c8ff'];
const [LEFT, RIGHT, HIP_L, HIP_R, NECK, RUMP] = [[56, 71], [112, 64], [55, 100], [101, 100], [86, 74], [72, 100]]; // vai, hông, cổ, gốc đuôi trong tranh
BUILD.eagle = (load) => {
  const mesh = load('bird', 8);
  const parts = Array.from({ length: mesh.n }, (_, k) => {
    const [x, y] = [mesh.x[k], mesh.y[k]];
    const wingL = -(x - LEFT[0]) * 0.85 - (y - LEFT[1]) * 0.5; const wingR = (x - RIGHT[0]) * 0.85 - (y - RIGHT[1]) * 0.5;
    const foot = ease(y, 99, 109);
    return { l: ease(wingL, 0, 16) * (1 - ease(y, 100, 106)), r: ease(wingR, 0, 16) * (1 - ease(y, 100, 106)), far: max(0, wingL, wingR), legL: foot * (1 - ease(x, 58, 65)), legR: foot * ease(x, 88, 95), tail: foot * ease(x, 58, 66) * (1 - ease(x, 86, 94)), head: 1 - ease(hypot(x - 88, y - 60), 16, 31) };
  });
  trim(mesh, () => false, (k) => (parts[k].l || parts[k].r ? 0 : 1)); // cánh vẽ trước, thân đè lên
  return { mesh, parts };
};
/** Chỗ của nút `k` trong tranh khi cánh ở nhịp `beat` (radian), vỗ mạnh `power`, cánh xếp `lift` độ, chân duỗi `grab` (0: co, 1: vươn vuốt). */
function wingPose({ mesh, parts }, { beat, power, lift, grab, now }) {
  const heave = -sin(beat - 0.5) * 3.4 * power; // cánh đập xuống thì thân nhô lên
  return (k) => {
    let [x, y] = [mesh.x[k], mesh.y[k]];
    const p = parts[k];
    for (const [w, [sx, sy], side] of [[p.l, LEFT, -1], [p.r, RIGHT, 1]]) if (w) {
      const down = 0.5 - 0.5 * cos(beat - p.far * 0.021); // 0: cánh giơ cao, 1: cánh hạ hết; đầu cánh trễ hơn gốc cánh
      const angle = (lift + down * 58 * power) * (0.62 + 0.38 * ease(p.far, 0, 60)) * w * DEG * side;
      const slim = 1 - w * power * 0.2 * sin(beat) ** 2; // cánh hướng về phía người xem thì trông ngắn lại
      const [dx, dy] = turned((x - sx) * slim, (y - sy) * slim, angle);
      x = sx + dx; y = sy + dy + w * sin(p.far * 0.3 - now * 16) * p.far * 0.012;
    }
    for (const [w, [sx, sy], side] of [[p.legL, HIP_L, 1], [p.legR, HIP_R, -1]]) if (w) { // co chân lên, hay vươn vuốt ra
      const [dx, dy] = turned((x - sx) * (0.72 + 0.4 * grab), (y - sy) * (0.5 + 0.66 * grab), ((1 - grab) * 26 + sin(beat) * 5) * DEG * side);
      x = mix(x, sx + dx, w); y = mix(y, sy + dy, w);
    }
    if (p.tail) { const [dx, dy] = turned(x - RUMP[0], (y - RUMP[1]) * (1 + 0.08 * sin(beat)), sin(beat * 0.5 + 1) * 9 * DEG); x = mix(x, RUMP[0] + dx, p.tail); y = mix(y, RUMP[1] + dy, p.tail); }
    if (p.head) { const [dx, dy] = turned(x - NECK[0], y - NECK[1], (sin(beat * 0.5) * 5 + grab * 6) * DEG * p.head); x = NECK[0] + dx; y = NECK[1] + dy - heave * 0.6 * p.head; } // đầu giữ yên hơn thân
    return [x, y + heave];
  };
}
const eagleWay = (at, x, y, size) => track([0, -70, 20, 0.34, 0.9], [0.14, at.w * 0.22, 74 * size, 0.46, 1], [0.27, at.w * 0.44, 38 * size, 0.6, 1], [0.34, at.w * 0.56, 26 * size, 0.7, 0.45], [0.42, min(x, at.w - 62 * size), y - 34 * size, 1.04, 0.35], [0.5, min(x, at.w - 64 * size), y - 32 * size, 1, 1], [0.7, min(x, at.w - 64 * size), y - 42 * size, 1, 1], [0.84, at.w - 40, y - 90 * size, 1.05, 1.1], [1, at.w + 60, -150, 1.1, 1.1]);
const eagleLift = track([0, 2], [0.24, 0], [0.34, -14], [0.4, -20], [0.46, 14], [0.56, 0], [1, 0]); // cánh dựng lên lúc bổ xuống, xòe ra lúc hãm lại
const eagleGrab = track([0, 0], [0.3, 0], [0.41, 1.12], [0.5, 1], [0.7, 1], [0.86, 0.2], [1, 0]);
const eagle = [2400, 0.42, (at, t) => {
  dim(at, t, 0.7, '#04031c');
  const now = t * 2.4;
  const [x, y] = at.to;
  const size = fit(at, 150);
  const way = eagleWay(at, x, y, size);
  // Mây giông trôi vào, sáng tối êm, thi thoảng lóe.
  const storm = ease(t, 0, 0.16) * (1 - ease(t, 0.8, 0.98));
  const sky = min(x - 78 * size, at.w - 130 * size);
  const lit = 0.72 + 0.28 * max(0, sin(now * 9) * sin(now * 23));
  layer(at, 'eagle', 'cloud', sky + (1 - storm) * 80 - now * 5, -10, { size: size * 1.12, alpha: storm * lit });
  layer(at, 'eagle', 'cloud', sky - 118 * size - (1 - storm) * 80 + now * 5, -16, { size, alpha: storm * (1.5 - lit) * 0.9, flip: true });
  const hit = span(t, 0.42, 1);
  const beatNo = Math.floor(now * 11);
  const strikes = ease(t, 0.415, 0.43) * (1 - ease(t, 0.66, 0.74));
  if (strikes > 0) {
    const [a, b] = [x - 77 * size, floorOf(at) - 146 * size];
    layer(at, 'eagle', 'bolts', a, b, { size, flip: beatNo % 2 === 1, grow: 1.15, pivot: [77, 146], alpha: strikes * (1 - ((now * 11) % 1) * 0.6) }); // mỗi tia lóe rồi tắt dần
    for (let i = 0; i < 2; i++) faded(at, strikes * (1 - ((now * 11) % 1)), () => bolt(at, x + (chance(i, beatNo) - 0.5) * 120, 4, x + (i - 0.5) * 40, floorOf(at), i + beatNo * 2, 2, i % 2 ? VIOLET : ZAP, 36));
  }
  boom(at, x, y, hit, 88, [ZAP, WHITE, '#8f7bff']);
  layer(at, 'eagle', 'aura', x - 80 * size, y - 112 * size, { size, alpha: strikes * (0.6 + 0.4 * sin(now * 26)), grow: 1 + hit * 0.14 });
  const rig = rigOf('eagle');
  const fly = (when, alpha) => {
    const sec = when * 2.4;
    const [cx, cy, big, power] = way(when);
    const [bx, by] = way(when - 0.012);
    const tilt = max(-0.5, min(0.5, (cx - bx) * 0.05)) * (1 - ease(when, 0.36, 0.42)); // nghiêng theo hướng bay
    const pose = wingPose(rig, { beat: sec * 17.5, power, lift: eagleLift(when)[0], grab: eagleGrab(when)[0], now: sec });
    const scale = big * size;
    begin(at);
    paint(rig.mesh, (k) => { const [X, Y] = pose(k); const [dx, dy] = turned((X - 80) * scale, (Y - 78) * scale, tilt); return [cx + dx, cy + dy + shake((when - 0.42) * 2.4) * 3]; }, scale);
    lay(at, { alpha });
  };
  if (rig) {
    const [cx, , big] = way(t);
    shadow(at, cx, 52 * big * size, 0.4 * big);
    if (t > 0.35 && t < 0.44) for (let j = 2; j > 0; j--) fly(t - j * 0.011, 0.3 / j); // bổ nhanh quá thì nhòe
    fly(t, 1);
  }
  for (let i = 0; i < 16; i++) { const p = span(hit, chance(i, 6) * 0.3, 1); if (p > 0 && p < 1) { const swing = sin(p * 9 + i); const [fx, fy] = [x + (chance(i, 7) - 0.5) * 180 + swing * 11, y - 84 * chance(i, 8) + p * p * 100]; faded(at, 1 - ease(p, 0.8, 1), () => { stroke(at, fx, fy, fx + 9, fy - 5 * swing, 3, i % 2 ? '#2b32d8' : VIOLET); stroke(at, fx + 4, fy - 2 * swing, fx + 10, fy - 6 * swing, 1, ZAP); }); } } // lông vũ lượn xuống
  flash(at, span(t, 0.42, 0.52), 0.65, '#dff6ff');
}, 0.6, (at) => picture(at, 'eagle', ['cloud', 'bolts', 'aura', 'bird'], '#05031a'), FINE, DENSE];

/* ---------- Cá voi giáng thế ---------- */

const [DEEP, SEA, TEAL, FOAM] = ['#062a5e', '#0a4f8f', '#22d8d0', '#e9ffff'];
const KEEL = px8([[420, 130], [400, 235], [400, 350], [470, 490], [600, 620], [760, 740], [910, 850], [1060, 940]]); // từ gốc đuôi tới mũi
const SOUND = px8([[1230, 1070], [1370, 1260], [1450, 1520], [1480, 1900], [1480, 2800], [1480, 4200]]); // lặn xuống
const LEAP = px8([[-1000, 3400], [-980, 2500], [-900, 1700], [-700, 1000], [-380, 520], [0, 300], [340, 380]]); // nhảy khỏi mặt nước rồi lộn xuống
const WHALE_REST = pathOf([...KEEL, ...SOUND]);
const LONG = WHALE_REST.marks[KEEL.length - 1];
const WHALE_IN = pathOf([...LEAP, ...KEEL.slice(4), ...SOUND]);
const WHALE_SHIFT = WHALE_IN.marks[LEAP.length] - WHALE_REST.marks[4];
const [FIN, FIN_X, FIN_Y] = [[74, 97], -0.876, -0.482]; // gốc vây ngực và hướng của vây
BUILD.whale = (load) => {
  const mesh = load('whale', 8);
  const tie = bind(mesh, bonesOf(LONG, (s) => onPath(WHALE_REST, s)));
  const fin = Float32Array.from({ length: mesh.n }, (_, k) => { const [dx, dy] = [mesh.x[k] - FIN[0], mesh.y[k] - FIN[1]]; return ease(dx * FIN_X + dy * FIN_Y, 20, 52) * (1 - ease(Math.abs(dx * FIN_Y - dy * FIN_X), 13, 20)); });
  trim(mesh, (p, q) => Math.abs(tie.s[p] - tie.s[q]) > SPLIT, (k) => fin[k]);
  return { mesh, tie, fin, wave: load('wave', 10) };
};
const whaleGo = track([0.02, -LONG - 190], [0.3, -46], [0.42, 0], [0.56, 24], [0.74, 78], [0.94, LONG + 110]);
const swellOf = track([0, 0], [0.36, 0], [0.41, 0.06], [0.47, 1.12], [0.54, 0.96], [0.62, 1.04], [0.78, 0.9], [0.95, 0], [1, 0]);
const whale = [2700, 0.42, (at, t) => {
  dim(at, t, 0.7, '#020a24');
  const now = t * 2.7;
  const [x, y] = [at.to[0], floorOf(at)];
  const size = fit(at, 142);
  const [ox, oy] = [x - 108 * size, y + 4 - 146 * size];
  const sea = ease(t, 0, 0.16) * (1 - ease(t, 0.88, 1));
  const hit = span(t, 0.42, 1);
  const surge = max(0, swellOf(t)[0]);
  layer(at, 'whale', 'aura', ox, oy, { size, alpha: 0.85 * ease(t, 0.3, 0.44) * (1 - ease(t, 0.7, 0.88)) });
  for (let i = 0; i < 30; i++) { const p = (now * (1.1 + chance(i, 4) * 0.5) + chance(i, 2)) % 1; const rx = chance(i, 3) * at.w * 1.2 - 20; faded(at, 0.5 * sea, () => stroke(at, rx + p * 30, p * (y + 10) - 10, rx + p * 30 + 3, p * (y + 10) + 1, 1, i % 3 ? '#1f7fc0' : TEAL)); } // mưa
  const top = (c) => y + 8 - sea * 10 - sin(c * 0.045 + now * 5) * 2.4 - sin(c * 0.021 - now * 3.1) * 3.4 - surge * 7;
  const [go] = whaleGo(t);
  const settle = ease(t, 0.3, 0.43);
  const bones = bonesOf(LONG, (s) => {
    const [a, b] = [onPath(WHALE_IN, s + go + WHALE_SHIFT), onPath(WHALE_REST, s + go)];
    const wave = sin(s * 0.05 - now * 6.2) * 3.2 * (1 - s / LONG) ** 1.2; // quẫy từ đuôi
    return [mix(a[0], b[0], settle) + wave, mix(a[1], b[1], settle) + wave * 0.35];
  });
  const rig = rigOf('whale');
  begin(at);
  if (rig) {
    const flap = sin(now * 5.4 + 0.6) * 15 * DEG;
    paint(rig.mesh, (k) => {
      const s = rig.tie.s[k]; let [a, b] = [rig.tie.a[k], rig.tie.b[k]];
      if (s < 22) { const w = 1 - ease(s, 4, 22); b *= 1 - w * 0.22 * (1 + sin(now * 6.2 - 1)); a += w * Math.abs(b) * 0.24 * sin(now * 6.2); } // hai thùy đuôi quạt nước
      let [X, Y] = joint(bones, s, a, b);
      if (rig.fin[k]) { const [rx, ry] = joint(bones, LONG * 0.55, -4, 12); const [dx, dy] = turned(X - rx, Y - ry, flap * rig.fin[k]); X = rx + dx; Y = ry + dy; }
      return [ox + X * size, oy + Y * size];
    }, size);
    const wet = ease(t, 0.12, 0.2) * (1 - ease(t, 0.5, 0.62)); // nước rơi khỏi thân
    if (wet > 0) for (let i = 0; i < 44; i++) { const p = (now * 1.9 + chance(i, 2)) % 1; const [a, b] = joint(bones, chance(i, 3) * LONG, 0, (chance(i, 4) - 0.35) * 34); dot(ox + a * size - p * 12, oy + b * size + p * p * 60, (2.6 - p * 1.6) * wet, i % 3 ? WATER[3] : FOAM); }
  }
  lay(at, { floor: y + 15 });
  // Chỗ cá voi trồi lên và chỗ nó đâm xuống đều tóe nước, từng giọt bay theo đường ném.
  begin(at);
  if (rig && surge > 0) for (const flip of [true, false]) paint(rig.wave, (k) => {
    const up = 160 - rig.wave.y[k];
    const X = flip ? 160 - rig.wave.x[k] - 156 : rig.wave.x[k]; // đo theo sân, nên hai ngọn sóng kề nhau cùng dập dềnh
    const roll = now * 4.6 - X * 0.05;
    const [a, b] = [X + up * 0.07 * sin(roll) + sin(roll * 1.3 + up * 0.08) * 0.9, 160 - up * surge * (1 + 0.07 * sin(roll + 1)) + sin(X * 0.11 + now * 7) * 0.8];
    return [ox + a * size, oy + b * size];
  });
  const drops = (cx, start, n, high, wide, seed) => { for (let i = 0; i < n; i++) { const [life, born] = [0.7 + chance(i, seed) * 0.5, start + chance(i, seed + 1) * 0.16]; const p = (now - born) / life; if (p <= 0 || p >= 1) continue; const [vx, vy] = [(chance(i, seed + 2) - 0.5) * wide, high * (0.35 + chance(i, seed + 3) * 0.75)]; dot(cx + vx * p, y + 4 - 4 * vy * p * (1 - p), (0.8 + chance(i, seed + 4) ** 2 * 3) * (1 - p * 0.55), [WATER[2], TEAL, FOAM, WATER[3]][i % 4]); } };
  drops(ox - 116 * size, 0.2, 40, 74 * size, 110, 40);
  drops(x, 0.42 * 2.7, 130, 128 * size, 230, 50);
  lay(at);
  if (sea > 0) for (let c = 0; c < at.w; c += 2) { const h = top(c); faded(at, 1 - surge * 0.75, () => { at.box(c, h, 2, at.h - h + 2, SEA); at.box(c, h + 9, 2, at.h - h, DEEP); at.box(c, h, 2, 2, FOAM); at.box(c, h + 3, 2, 1, TEAL); }); }
  for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.1, 0.5 + i * 0.1); if (p > 0 && p < 1) oval(at, x, y + 4, 24 + out(p) * 150, 0.16, 3 * (1 - p) + 1, i % 2 ? FOAM : TEAL); }
  flash(at, span(t, 0.42, 0.52), 0.45, '#c9fbff');
}, 0.52, (at) => picture(at, 'whale', ['aura', 'whale', 'wave'], '#03051c'), FINE, DENSE];

/* ---------- Nắm đấm thần rừng ---------- */

const [LIME, MOSS] = ['#b8f52e', '#2c6b46'];
const ARM = px8([[250, 1254], [370, 1050], [500, 850], [620, 680], [720, 500]]); // từ gốc tới cổ tay
const ARM_PATH = pathOf(ARM);
const REACH = ARM_PATH.n - 1;
const AIM = -61; // cổ tay trong tranh hướng về góc này (độ)
BUILD.fist = (load) => {
  const mesh = load('fist', 8);
  const tie = bind(mesh, bonesOf(REACH, (s) => onPath(ARM_PATH, s)), (k, i) => ((mesh.x[k] - 80) * 0.485 - (mesh.y[k] - 86) * 0.875 > 0 && i < REACH - 2 ? 90 : 0), 8); // cả nắm đấm là một khối gắn vào cổ tay
  return { mesh: trim(mesh, () => false, (k) => tie.s[k] + tie.a[k]), tie };
};
// Cổ tay ở đâu (ô trong tranh), hướng về góc nào, gốc cánh tay chìm bao sâu.
const punch = track([0.06, 40, 250, -88, 110], [0.2, 50, 78, -92, 10], [0.27, 26, 74, -118, 0], [0.325, 14, 84, -134, 0], [0.38, 62, 74, 16, 0], [0.44, 66, 80, 22, 0], [0.56, 58, 68, 4, 0], [0.7, 58, 58, -50, 0], [0.78, 56, 64, -68, 4], [0.97, 44, 250, -88, 110]);
const fist = [2400, 0.38, (at, t) => {
  dim(at, t, 0.6, '#04100c');
  const now = t * 2.4;
  const y = floorOf(at);
  const size = fit(at, 142);
  const [ox, oy] = [min(at.to[0], at.w - 40 * size) - 100 * size, y - 150 * size];
  const root = ox + 30 * size;
  const since = (t - 0.38) * 2.4; // giây kể từ lúc trúng
  const hit = span(t, 0.38, 1);
  const crack = ease(t, 0, 0.16); const gone = 1 - ease(t, 0.88, 1);
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; const far = (24 + chance(i, 2) * 64) * crack; let [cx, cy] = [root, y + 3]; for (let j = 1; j <= 4; j++) { const [nx, ny] = [root + (s * far * j) / 4, y + 3 + (chance(i, j) - 0.4) * 11]; stroke(at, cx, cy, nx, ny, 4 * gone, INK); stroke(at, cx, cy, nx, ny, 2 * gone, LIME); [cx, cy] = [nx, ny]; } }
  for (let i = 0; i < 26; i++) { const p = (now * 1.5 + chance(i, 3)) % 1; faded(at, (1 - p) * (1 - ease(t, 0.2, 0.36)), () => at.box(root + (chance(i, 4) - 0.5) * 100, y - p * 66, 2, 5, i % 2 ? LIME : LEAF[2])); }
  const [wx, wy, angle, deep] = punch(t);
  const kick = shake(since, 46, 6);
  const [tipX, tipY, dir] = [wx - max(0, kick) * 5, wy + kick * 2.5, (angle + kick * 5) * DEG];
  // Cánh tay là đường cong từ gốc dưới đất tới cổ tay, ra khỏi đất thì thẳng đứng, tới cổ tay thì theo hướng nắm đấm.
  const [bx, by] = [30, 160 + deep];
  const lean = hypot(tipX - bx, tipY - by) * 0.42;
  const curve = (k) => { const m = 1 - k; const [c1, c2] = [[bx + 4, by - lean], [tipX - cos(dir) * lean, tipY - sin(dir) * lean]]; return [0, 1].map((i) => m ** 3 * [bx, by][i] + 3 * m * m * k * c1[i] + 3 * m * k * k * c2[i] + k ** 3 * [tipX, tipY][i]); };
  const bones = bonesOf(REACH, (s) => { const k = clamp(s / REACH); const over = s - k * REACH; const [a, b] = curve(k); return [a + (s < 0 ? 0 : cos(dir)) * over, b + (s < 0 ? -1 : sin(dir)) * over]; });
  const middle = joint(bones, REACH, 26, 0).map((v, i) => v * size + [ox, oy][i]); // giữa nắm đấm
  const front = joint(bones, REACH, 58, 4).map((v, i) => v * size + [ox, oy][i]);
  const up = ease(t, 0.14, 0.24) * (1 - ease(t, 0.82, 0.92));
  shadow(at, middle[0], 50 * size, 0.45 * up);
  layer(at, 'fist', 'aura', ox, oy, { size, turn: -now * 34 + 20, grow: 0.86 + 0.2 * ease(t, 0.14, 0.5), alpha: up * (1 - ease(t, 0.72, 0.86)) });
  if (hit > 0) {
    layer(at, 'fist', 'burst', middle[0] - 97 * size, middle[1] - 44 * size, { size, pivot: [97, 44], turn: angle - AIM, grow: 0.75 + out(clamp(hit * 2.2)) * 0.6, alpha: 1 - ease(hit, 0.16, 0.46) });
    for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.05, 0.4 + i * 0.06); if (p > 0 && p < 1) ring(at, ...front, 12 + out(p) * 130 * size, 4 * (1 - p) + 1, i % 2 ? WHITE : LIME, i); }
  }
  const rig = rigOf('fist');
  begin(at);
  if (rig) {
    const clench = 1 + 0.13 * ease(t, 0.16, 0.26) * (1 - ease(t, 0.29, 0.35)); // ngón tay hơi mở ra rồi siết lại trước khi đấm
    const squash = 1 - 0.2 * max(0, 1 - Math.abs(since - 0.03) / 0.07) + 0.12 * ease(t, 0.345, 0.375) * (1 - ease(t, 0.38, 0.39)); // vươn dài lúc lao tới, bẹp lại lúc va
    paint(rig.mesh, (k) => {
      const s = rig.tie.s[k]; let [a, b] = [rig.tie.a[k], rig.tie.b[k]];
      const finger = ease(a, 22, 46);
      a *= mix(1, clench * squash, ease(a, 0, 20)); b *= 1 + (1 - squash) * 0.6 * ease(a, 0, 20) + (clench - 1) * finger;
      const loose = ease(Math.abs(b), 24, 38); // lá và rêu rung
      if (loose) { a += loose * sin(now * 13 + b * 0.2) * 1.3; b += loose * sin(now * 10 + s * 0.1) * 1.3; }
      const [X, Y] = joint(bones, s, a, b);
      return [ox + X * size, oy + Y * size];
    });
  }
  lay(at, { floor: y + 7 });
  begin(at);
  const mound = ease(t, 0.1, 0.22) * gone;
  if (mound > 0) for (let i = 0; i < 17; i++) dot(root + (i - 8) * 8 * size, y + 7 - (8 - Math.abs(i - 8)) * 0.8 * mound, (3 + chance(i, 5) * 6) * mound, EARTH[i % 3]); // đất đùn quanh cánh tay
  const rocks = (cx, cy, start, n, high, wide, seed) => { for (let i = 0; i < n; i++) { const life = 0.75 + chance(i, seed) * 0.5; const p = (now - start) / life; if (p <= 0 || p >= 1) continue; const [a, b, r] = [cx + (chance(i, seed + 1) - 0.42) * wide * p, cy - 4 * high * (0.4 + chance(i, seed + 2) * 0.6) * p * (1 - p) + p * (y - cy), 1.4 + chance(i, seed + 3) * 3.2]; dot(a, b, r + 0.8, INK); dot(a, b, r, EARTH[i % 2]); dot(a - r * 0.3, b - r * 0.35, r * 0.5, EARTH[2]); } };
  rocks(root, y, 0.14 * 2.4, 18, 60 * size, 150, 60);
  rocks(front[0], front[1], 0.38 * 2.4, 24, 46 * size, 230, 70);
  lay(at);
  if (hit > 0) {
    for (let i = 0; i < 26; i++) { const p = span(hit, chance(i, 7) * 0.25, 1); if (p > 0 && p < 1) { const swirl = sin(p * 9 + i); const [a, b] = [front[0] + (chance(i, 8) - 0.6) * 260 * out(p) + swirl * 9, front[1] - 60 * chance(i, 9) * size * out(p) + p * p * 80]; faded(at, 1 - ease(p, 0.8, 1), () => { stroke(at, a, b, a + 7, b + swirl * 4, 3, i % 3 ? '#6fb81c' : MOSS); at.box(a + 2, b + swirl, 4, 1, LIME); }); } } // lá bay
    burst(at, ...front, hit, 50 + at.power * 2, 140, [LIME, LEAF[3], WHITE], 3);
  }
  flash(at, span(t, 0.38, 0.47), 0.5, LEAF[3]);
}, 0.46, (at) => picture(at, 'fist', ['aura', 'burst', 'fist'], '#030a1c'), FINE, DENSE];

/* ---------- Siêu tân tinh ---------- */

const [HOT, ROSE, HAZE] = ['#ff0aa0', '#ff8ae6', '#7a08c8'];
const HEART = [82, 77]; // tâm vụ nổ trong tranh
BUILD.nova = (load) => {
  const mesh = load('nova', 10);
  const [far, angle] = [new Float32Array(mesh.n), new Float32Array(mesh.n)];
  for (let k = 0; k < mesh.n; k++) { far[k] = hypot(mesh.x[k] - HEART[0], mesh.y[k] - HEART[1]); angle[k] = Math.atan2(mesh.y[k] - HEART[1], mesh.x[k] - HEART[0]); }
  trim(mesh, (k) => Math.abs(mesh.x[k] - HEART[0] + (mesh.y[k] - HEART[1]) * 0.335) < 17 && Math.abs(mesh.y[k] - HEART[1]) > 46); // tia sáng trong tranh cụt hai đầu, vẽ riêng cho dài hết sân
  return { mesh, far, angle };
};
const starSize = track([0, 0.04], [0.16, 0.34], [0.26, 0.6], [0.33, 0.7], [0.4, 0.06], [0.42, 0]);
const nova = [2400, 0.42, (at, t) => {
  dim(at, t, 0.84, '#04031a');
  const now = t * 2.4;
  const [x, y] = at.to;
  const size = fit(at, 146);
  const [ox, oy] = [x - HEART[0] * size, y - HEART[1] * size];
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
    lay(at);
    layer(at, 'nova', 'core', ox, oy, { size, pivot: HEART, grow: starSize(t)[0] * (1 + sin(now * 24) * 0.05), turn: now * 60 });
    return;
  }
  const hit = span(t, 0.42, 1);
  const since = (t - 0.42) * 2.4;
  const fade = 1 - ease(t, 0.8, 1);
  const beam = ease(since, 0, 0.06) * (1 - ease(since, 0.75, 1.3));
  if (beam > 0) for (const [wide, color] of [[30, HOT], [20, ROSE], [10, WHITE]]) for (let row = 0; row < at.h; row += 1) { const off = (y - row) * 0.335; const w = wide * beam * size * (0.4 + min(1, Math.abs(row - y) / 80)) * (1 + sin(row * 0.09 - now * 26) * 0.07); at.box(x + off - w / 2, row, w, 1, color); }
  const rig = rigOf('nova');
  begin(at);
  if (rig) paint(rig.mesh, (k) => { // mỗi vòng nở ra trễ hơn vòng trong một chút, xoáy rồi duỗi thẳng, mây cuộn chậm
    const [far, angle] = [rig.far[k], rig.angle[k]];
    const s = max(0, since - far * 0.0016);
    const open = 1 - Math.exp(-s * 10) * cos(s * 8);
    const r = far * open * (1 + since * 0.13) + far * 0.035 * sin(angle * 4 + now * 3.4 + far * 0.09);
    const a = angle - 2 * Math.exp(-s * 9) + 0.03 * sin(far * 0.12 - now * 4);
    return [x + cos(a) * r * size, y + sin(a) * r * size];
  });
  lay(at, { alpha: fade });
  layer(at, 'nova', 'aura', ox, oy, { size, pivot: HEART, grow: 0.35 + (1 - Math.exp(-since * 2.6)) * 1.15, turn: since * 9, alpha: 1 - ease(hit, 0.6, 1) });
  layer(at, 'nova', 'core', ox, oy, { size, pivot: HEART, grow: (1 - Math.exp(-since * 14)) * (1 + sin(now * 19) * 0.06) * (1 - ease(t, 0.72, 0.98)), alpha: fade });
  for (let i = 0; i < 3; i++) { const p = span(hit, i * 0.08, 0.5 + i * 0.12); if (p > 0 && p < 1) ring(at, x, y, 20 + out(p) * 200, 4 * (1 - p) + 1, [WHITE, HOT, ROSE][i], i); }
  burst(at, x, y, hit, 50 + at.power * 2, 170, [HOT, ROSE, WHITE, '#ffe98a', HAZE], 3);
  flash(at, span(t, 0.42, 0.54), 0.9);
}, 0.6, (at) => picture(at, 'nova', ['aura', 'nova'], '#05031a'), FINE, DENSE];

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
const starAt = (at, x, y, size, t, alpha = 1) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + t * 3; const long = (26 + (i % 2) * 22) * size * (1 + Math.sin(t * 40 + i) * 0.15); faded(at, alpha * 0.7, () => stroke(at, x, y, x + Math.cos(a) * long, y + Math.sin(a) * long * 0.7, 2, i % 2 ? GOLD : CREAM)); } layer(at, 'myriad', 'star', x - TIP[0] * size, y - 145 * size, { size, pivot: [80, 145], grow: 1 + Math.sin(t * 45) * 0.06, alpha }); };
const [LET_GO, FLY] = [0.36, 0.085]; // lúc thanh đầu tiên rời hàng, và mỗi thanh bay bao lâu
const spinTo = (from, to, k) => { let gap = (to - from) % TAU; if (gap > Math.PI) gap -= TAU; if (gap < -Math.PI) gap += TAU; return from + gap * k; };
/** Điểm và hướng trên đường cong bậc ba. */
const bezier = (p, q, r, s, k) => { const m = 1 - k; const spot = [0, 1].map((i) => m ** 3 * p[i] + 3 * m * m * k * q[i] + 3 * m * k * k * r[i] + k ** 3 * s[i]); const go = [0, 1].map((i) => m * m * (q[i] - p[i]) + 2 * m * k * (r[i] - q[i]) + k * k * (s[i] - r[i])); return [...spot, Math.atan2(go[1], go[0])]; };
const greatRise = track([0.06, -46], [0.24, 0], [0.4, 2], [0.45, 9], [0.56, -250]); // hạ xuống, nhún, rồi vút lên
const myriad = [3300, 0.62, (at, t) => {
  dim(at, t, 0.86, '#03021a');
  const now = t * 3.3;
  const [x, y] = at.to;
  const floor = floorOf(at);
  const size = min(1.02, (at.h - 2) / 158);
  const [px, py] = [at.w / 2 - 80 * size, 2]; // bức tranh dựng giữa sân trong lúc vận chiêu
  const open = ease(t, 0.01, 0.2);
  const calm = 1 - ease(t, 0.46, 0.55);
  glow(at, px + 80 * size, py + 78 * size, 84 * size * open, ['#3a2208', '#5e3a0c'], 0.3 * calm);
  layer(at, 'myriad', 'aura', px, py, { size, alpha: open * calm, grow: 0.6 + open * 0.4 + sin(now * 5) * 0.015, turn: (1 - open) * 120 + sin(now * 2) * 2 });
  for (let i = 0; i < 26; i++) { const p = (now * 1.3 + chance(i, 2)) % 1; faded(at, calm * open * (1 - p), () => at.box(at.w * chance(i, 3), floor - p * 130, 1, 9, i % 3 ? GOLD : CREAM)); } // kiếm khí bốc lên

  // Kiếm lượn từ hai bên vào thế trận như trong tranh, bập bềnh, ngả mũi ngắm con quái, rồi lần lượt lao tới.
  const flying = [];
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
      blade(at, a, b, spinTo(spinTo(way, base, ease(come, 0.45, 1)), Math.atan2(goal[1] - b, goal[0] - a), lean), max(9, long) * size, ease(come, 0, 0.3));
      return;
    }
    flying.push([slot, goal, base, k, max(14, long) * size, side]);
  });
  for (const [slot, goal, base, k, long, side] of flying) {
    const first = spinTo(base, Math.atan2(goal[1] - slot[1], goal[0] - slot[0]), 0.4);
    const pull = 46 * size;
    const path = (p) => bezier(slot, [slot[0] + cos(first) * pull, slot[1] + sin(first) * pull], [goal[0] - 70 * (side < 0 ? 1 : 0.2), goal[1] - 58], goal, clamp(p));
    const e = k * k * (1.6 - 0.6 * k); // nhanh dần
    for (let j = 1; j < 6; j++) { const [a, b] = [path(e - j * 0.05), path(e - (j - 1) * 0.05)]; faded(at, (0.9 - j * 0.15) * ease(k, 0.1, 0.4), () => stroke(at, a[0], a[1], b[0], b[1], max(1, 3 - j * 0.5), j < 3 ? GOLD : AMBER)); }
    const [a, b, way] = path(e);
    blade(at, a, b, spinTo(first, way, ease(k, 0, 0.3)), long);
  }
  // Kiếm từ bốn phương cùng quy về một chỗ.
  for (let i = 0; i < 40; i++) {
    const start = 0.4 + chance(i, 11) * 0.16;
    const k = span(t, start, start + 0.075);
    if (k <= 0 || k >= 1) continue;
    const a = Math.PI + ((i + 0.5) / 40) * Math.PI + (1 - k) * 0.25;
    const far = (1 - k ** 1.8) * 215;
    const [sx, sy] = [x + (chance(i, 12) - 0.5) * 40 + cos(a) * far, y + (chance(i, 13) - 0.5) * 40 + sin(a) * far];
    faded(at, 0.8, () => stroke(at, sx + cos(a) * 46, sy + sin(a) * 46, sx, sy, 2, i % 3 ? AMBER : GOLD));
    blade(at, sx, sy, a + Math.PI, (22 + chance(i, 14) * 18) * size);
  }
  if (t > 0.42 && t < 0.62) for (let i = 0; i < 2; i++) { const p = (now * 3 + i / 2) % 1; faded(at, 1 - p, () => ring(at, x, y, 14 + out(p) * 46, 2, i ? AMBER : CREAM)); }

  // Cự kiếm: hiện ra giữa trận, xoay một vòng rồi vút lên, giáng xuống đầu con quái và rung bần bật.
  const fade = 1 - ease(t, 0.88, 0.99);
  if (t < 0.565) {
    const birth = ease(t, 0.06, 0.2);
    const [gx, gy] = [px, py + greatRise(t)[0] * size + sin(now * 3.4) * 1.6];
    const face = cos(ease(t, 0.44, 0.56) * TAU); // xoay quanh trục đứng
    layer(at, 'myriad', 'great', gx, gy, { size, alpha: birth, wide: Math.abs(face) < 0.08 ? 0.08 : face });
    starAt(at, gx + TIP[0] * size, gy + TIP[1] * size, size, now / 3, ease(t, 0.22, 0.32) * (1 - ease(t, 0.44, 0.5)));
    if (birth > 0 && birth < 1) ring(at, gx + GEM[0] * size, gy + GEM[1] * size, 60 * (1 - birth) + 6, 2, GOLD, now * 3);
  } else if (fade > 0) {
    const fall = span(t, 0.555, 0.62) ** 2.4;
    const big = min(1, (floor - 4) / 118); // chuôi vẫn nằm trong sân lúc kiếm cắm xuống
    const since = (t - 0.62) * 3.3;
    const wide = 36 * ease(t, 0.55, 0.61) * (1 - ease(t, 0.66, 0.84));
    faded(at, 0.4, () => at.box(x - wide, 0, wide * 2, floor, AMBER)); faded(at, 0.55, () => at.box(x - wide * 0.5, 0, wide, floor, CREAM));
    const [gx, gy] = [x - 80 * big, mix(-190, floor + 6 - TIP[1] * big, fall)];
    if (fall > 0.05 && fall < 1) for (let j = 3; j > 0; j--) layer(at, 'myriad', 'great', gx, gy - j * 16 * fall, { size: big, alpha: 0.3 - j * 0.07 });
    layer(at, 'myriad', 'great', gx, gy, { size: big, alpha: fade, turn: shake(since, 58, 4) * 3.2, pivot: TIP });
    if (fall === 1) disc(at, x, floor + 5, 20, '#1d1634', 0.22);
  }
  const hit = span(t, 0.62, 1);
  if (hit > 0) {
    for (let i = 0; i < 4; i++) { const p = span(hit, i * 0.07, 0.5 + i * 0.08); if (p > 0 && p < 1) oval(at, x, floor + 2, 24 + out(p) * 170, 0.2, 5 * (1 - p) + 1, i % 2 ? GOLD : WHITE); }
    for (let i = 0; i < 9; i++) { // kiếm nhỏ cắm quanh cự kiếm
      const from = Math.abs(i - 4);
      if (!from) continue;
      const drop = span(hit, 0.03 + from * 0.035, 0.12 + from * 0.035);
      const wobble = shake((hit - 0.12 - from * 0.035) * 1.25, 50, 6) * 0.12;
      if (drop > 0) blade(at, x + (i - 4) * 23, mix(-60, floor - 14 + (i % 2) * 5, drop ** 2), Math.PI / 2 + (4 - i) * 0.1 + wobble, 40 * size, fade);
    }
    starAt(at, x, floor, size * 1.3, now / 3, 1 - ease(hit, 0.3, 0.6));
    for (let i = 0; i < 34; i++) { const p = span(hit, chance(i, 21) * 0.4, 0.5 + chance(i, 21) * 0.5); if (p > 0 && p < 1) faded(at, 1 - p, () => at.box(x + (chance(i, 22) - 0.5) * 180 + sin(p * 6 + i) * 4, floor - p * 140 * (0.4 + chance(i, 23)), 2, 6, i % 3 ? GOLD : STEEL)); } // kiếm khí tan dần
    burst(at, x, floor - 20, hit, 56 + at.power * 2, 160, [CREAM, WHITE, GOLD, AMBER], 3);
    boom(at, x, floor - 24, span(t, 0.62, 0.84), 104, [CREAM, GOLD, WHITE]);
  }
  flash(at, span(t, 0.62, 0.72), 0.85, '#fff8dc');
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

const TOO_SLOW = 11; // mili giây trung bình cho một khung; quá mức này thì hụt nhịp 60 khung mỗi giây
let pace = 0;
/** Ghi lại một khung vẽ mất `ms`; chậm kéo dài thì hạ độ nét. Trả về độ nét đang dùng. */
export function keepPace(ms) { pace += (ms - pace) * 0.08; if (pace > TOO_SLOW && sharp > 1) { sharp = 1; pace = 0; } return sharp; }
for (const legend of Object.values(LEGENDS)) { const draw = legend[2]; legend[2] = (at, t) => { const start = performance.now(); draw(at, t); keepPace(performance.now() - start); }; }
