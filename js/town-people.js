// Người trong TOEIC Town, vẽ trên cùng khuôn 32 × 38 với nhân vật của người học (js/avatar-draw.js) nên đứng cạnh nhau cùng cỡ và cùng nét. Danh sách người ở js/town-cast.js và js/town-places.js.
import { CYCLE, FRAMES, STAND, walkPose } from './poses.js';
import { HATS } from './town-fest-draw.js';
import { smooth, tone } from './town-paint.js';

const [INK, WHITE, GOLD] = ['#14172b', '#f7f8fc', '#ffc93c'];
const [WIDE, HIGH, LEFT, OVER] = [48, 62, 8, 22]; // khuôn có chừa chỗ cho mũ và tay vẫy
const make = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
const pen = (ctx) => (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
/** Khối có viền đậm, bốn góc khuyết. */
const box = (P, x, y, w, h, c) => { P(x + 1, y, w - 2, h, INK); P(x, y + 1, w, h - 2, INK); P(x + 1, y + 1, w - 2, h - 2, c); };

/** Đồ mặc ngoài áo, theo nghề. */
const WEAR = {
  tie: (P) => { P(14, 23, 4, 2, WHITE); P(15, 24, 2, 6, '#e8505b'); },
  blazer: (P, c) => { P(13, 23, 6, 7, WHITE); P(12, 23, 2, 8, tone(c, -0.3)); P(18, 23, 2, 8, tone(c, -0.3)); P(15, 25, 2, 1, GOLD); },
  apron: (P) => { P(11, 25, 10, 6, WHITE); P(12, 23, 1, 2, WHITE); P(19, 23, 1, 2, WHITE); P(13, 28, 6, 1, '#e8505b'); },
  coat: (P) => { P(10, 23, 3, 8, WHITE); P(19, 23, 3, 8, WHITE); P(20, 26, 1, 2, '#e8505b'); },
  vest: (P, c) => { P(10, 23, 4, 8, tone(c, -0.35)); P(18, 23, 4, 8, tone(c, -0.35)); P(15, 25, 2, 1, GOLD); P(15, 28, 2, 1, GOLD); },
  badge: (P) => { P(18, 24, 3, 3, GOLD); P(19, 25, 1, 1, INK); },
  scarf: (P) => { P(10, 22, 12, 2, '#ffd23f'); P(18, 24, 2, 4, '#ffd23f'); },
};

function paint(P, look, dir, pose) {
  const { skin, hair, shirt, pants, long, beard, cap, wear } = look;
  const [side, back] = [dir === 'left' || dir === 'right', dir === 'up'];
  const turn = { left: -2, right: 2 }[dir] ?? 0;
  const Q = (x, y, w, h, c) => P(x, y + pose.bob, w, h, c); // thân và đầu nhích theo nhịp
  const walking = pose !== STAND && pose.key.startsWith('walk');
  P(7, 37, 18, 1, 'rgba(20,26,74,.3)');
  if (long && !back) { box(Q, 5, 11, 22, 18, hair); Q(7, 27, 18, 1, tone(hair, -0.3)); }
  (side && walking ? [13, 13] : [10, 16]).forEach((x, i) => { const [dx, dy] = pose.legs[i]; box(P, x + dx, 30 + dy, 6, 7, pants); P(x + dx, 35 + dy, 6, 2, INK); P(x + 1 + dx, 35 + dy, 4, 1, '#5a4334'); });
  [6, 22].forEach((x, i) => { if (pose.up[i] !== null) return; const [dx, dy] = pose.arms[i]; box(Q, x + dx, 23 + dy, 4, 8, shirt); Q(x + 1 + dx, 28 + dy, 2, 2, skin); });
  box(Q, 9, 22, 14, 10, shirt); Q(10, 30, 12, 1, tone(shirt, -0.25)); if (!back) WEAR[wear]?.(Q, shirt); else if (wear === 'coat') Q(10, 23, 12, 7, WHITE);
  if (!back) for (const [x, i] of [[6, 7], [24, 24]]) { Q(x, 16, 2, 4, INK); Q(i, 17, 1, 2, skin); }
  box(Q, 7, 8, 18, 15, skin); Q(8, 21, 16, 1, 'rgba(10,12,30,.2)');
  if (back) { box(Q, 6, 7, 20, long ? 20 : 14, hair); Q(9, 8, 6, 1, 'rgba(255,255,255,.25)'); Q(8, long ? 25 : 19, 16, 1, 'rgba(10,12,30,.2)'); } else {
    const F = (x, y, w, h, c) => Q(x + turn, y, w, h, c);
    if (beard) { Q(8, 18, 16, 4, hair); Q(8, 16, 2, 2, hair); Q(22, 16, 2, 2, hair); F(14, 19, 4, 1, '#a8483c'); } else { F(9, 19, 2, 1, 'rgba(235,80,90,.4)'); F(21, 19, 2, 1, 'rgba(235,80,90,.4)'); F(14, 19, 4, 1, '#7a2f2a'); F(15, 20, 2, 1, '#e8636b'); }
    for (const x of [12, 18]) if (pose.blink) F(x - (x < 15 ? 1 : 0), 17, 3, 1, INK); else { F(x, 15, 2, 3, INK); F(x, 15, 1, 1, WHITE); }
    box(Q, 6, 6, 20, 8, hair); Q(7, 12, 18, 2, hair); for (const [x, w] of [[8, 3], [13, 2], [18, 5]]) Q(x, 14, w, 1, hair);
    Q(6, 12, 1, 5, INK); Q(25, 12, 1, 5, INK); Q(7, 13, 1, 4, hair); Q(24, 13, 1, 4, hair); Q(9, 8, 6, 1, 'rgba(255,255,255,.25)');
    if (long) for (const [x, i] of [[5, 6], [25, 24]]) { Q(x, 13, 2, 13, INK); Q(i, 13, 2, 12, hair); }
  }
  if (cap) {
    if (look.tall) { box(Q, 5, -3, 22, 9, cap); box(Q, 7, 4, 18, 6, cap); for (const x of [11, 16, 21]) Q(x, 0, 1, 5, tone(cap, -0.12)); } else { box(Q, 6, 4, 20, 8, cap); Q(9, 5, 8, 1, tone(cap, 0.4)); Q(7, 10, 18, 1, tone(cap, -0.25)); }
    if (!look.flat && !look.tall && !back) { const [x, w] = { down: [7, 18], left: [1, 12], right: [19, 12] }[dir]; box(Q, x, 10, w, 4, tone(cap, -0.12)); }
  }
  pose.up.forEach((tilt, i) => { if (tilt === null) return; const [x, out] = i ? [24, 1] : [4, -1]; box(Q, x, 17, 4, 8, shirt); box(Q, x + out * (1 + tilt), 11, 4, 8, shirt); Q(x + out * (1 + tilt) + 1, 12, 2, 3, skin); });
}
/** Mũ ngày lễ vẽ trên lưới to gấp đôi: làm mịn, thêm viền rồi đội lên đầu. */
function festHat(ctx, look, bob) {
  const raw = make(24, 24);
  HATS[look.fest](pen(raw.getContext('2d')), 4, 12, look.nth ?? 0);
  const fine = smooth(raw);
  const ink = make(48, 48);
  const c = ink.getContext('2d');
  c.drawImage(fine, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = INK; c.fillRect(0, 0, 48, 48);
  // Đầu ở khuôn cũ rộng 8 từ cột 4, ở khuôn mới rộng 18 từ cột 7.
  for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(ink, i - 8, j - 18 + bob);
  ctx.drawImage(fine, -8, -18 + bob);
}

const kept = new Map();
const KEEP = 240; // số hình giữ lại, mỗi hình chừng 12 KB
/** `pose` của người trong thị trấn: { bob, blink, wave: 0 hoặc 1 là hai nhịp vẫy tay, walk: khung bước chân từ 0 tới 7 }. */
function poseOf({ bob = 0, blink = false, wave = -1, walk = -1 } = {}, dir) {
  if (walk >= 0) return walkPose((walk / FRAMES) * CYCLE, dir);
  if (wave >= 0) return { ...STAND, key: `wave ${wave}${bob}`, bob, up: [null, wave ? 2 : -1] };
  return bob || blink ? { ...STAND, key: `idle ${bob}${blink}`, bob, blink } : STAND;
}
function sprite(look, dir, pose) {
  const key = `${Object.values(look).join()}|${Object.keys(look).length} ${dir} ${pose.key}`;
  let el = kept.get(key);
  if (el) return el;
  if (kept.size >= KEEP) kept.delete(kept.keys().next().value);
  el = make(WIDE, HIGH);
  const ctx = el.getContext('2d');
  ctx.translate(LEFT, OVER);
  paint(pen(ctx), look, dir, pose);
  if (look.fest) festHat(ctx, look, pose.bob);
  kept.set(key, el);
  return el;
}
/** Vẽ một người đứng trong ô có góc trên bên trái là `x`, `top`, theo điểm ảnh của bản đồ. `scale`: số điểm ảnh của máy cho một điểm ảnh của bản đồ. */
export function paintPerson(ctx, x, top, look, dir, pose, scale) {
  const unit = Math.max(1, Math.round(scale / 2)) / scale;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite(look, dir, poseOf(pose, dir)), x + 8 - (LEFT + 16) * unit, top + 15 - (OVER + 37) * unit, WIDE * unit, HIGH * unit);
}
/** Hình một người trên khung vuông 48 điểm ảnh, cho hộp thoại. */
export const faceOf = (ctx, look) => ctx.drawImage(sprite(look, 'down', STAND), 8 - LEFT, 9 - OVER);
