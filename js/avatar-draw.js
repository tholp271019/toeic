// Vẽ nhân vật của người học, các món mặc lên người và bạn đồng hành, bằng các hình chữ nhật như js/town-draw.js. Danh sách món nằm trong js/gear.js.
import { HAIRS, SHIRTS, SKINS, TINTS, avatarOf } from './gear.js';
import { brush } from './town-draw.js';

const [INK, GOLD, WHITE, SHADE] = ['#14172b', '#ffc93c', '#f7f8fc', 'rgba(10,12,30,.2)'];
/** Một khối có viền đậm, bốn góc khuyết. */
const box = (R, x, y, w, h, color) => { R(x + 1, y, w - 2, h, INK); R(x, y + 1, w, h - 2, INK); R(x + 1, y + 1, w - 2, h - 2, color); };

/* ---------- Tóc: khuôn 32 × 38, đầu nằm ở x 7–24, y 8–22 ---------- */

const cap = (R, c) => {
  box(R, 6, 6, 20, 9, c); R(7, 13, 18, 2, c);
  for (const [x, w] of [[8, 3], [13, 2], [18, 5]]) R(x, 15, w, 1, c);
  R(6, 12, 1, 5, INK); R(25, 12, 1, 5, INK); R(7, 13, 1, 4, c); R(24, 13, 1, 4, c); R(9, 8, 6, 1, 'rgba(255,255,255,.25)');
};
const sides = (R, c, down) => { for (const [x, edge] of [[5, 5], [24, 26]]) { R(x, 11, 3, down, INK); R(edge === 5 ? 6 : 24, 11, 2, down - 1, c); } };
/** `back` vẽ trước thân, `front` vẽ sau mặt, `top` là phần nhô lên vẽ sau cùng, bỏ đi khi đội mũ. */
const HAIR = {
  short: { front: cap },
  bob: { front: (R, c) => { cap(R, c); sides(R, c, 11); } },
  long: { back: (R, c) => box(R, 4, 11, 24, 19, c), front: (R, c) => { cap(R, c); sides(R, c, 12); } },
  bun: { top: (R, c) => { box(R, 11, 0, 10, 8, c); R(13, 2, 4, 1, 'rgba(255,255,255,.25)'); }, front: cap },
  curly: { back: (R, c) => { for (const [x, y] of [[2, 14], [3, 18], [24, 14], [23, 18]]) box(R, x, y, 6, 6, c); }, front: (R, c) => { cap(R, c); for (const [x, y] of [[2, 9], [24, 9]]) box(R, x, y, 6, 7, c); },
    top: (R, c) => { for (const [x, y] of [[4, 5], [22, 5], [8, 2], [18, 2], [13, 1]]) box(R, x, y, 6, 6, c); R(7, 7, 18, 6, c); for (const [x, y] of [[9, 4], [14, 3], [19, 4], [6, 7], [23, 7], [11, 8], [17, 9]]) R(x, y, 2, 1, 'rgba(255,255,255,.28)'); } },
  spiky: { front: cap, top: (R, c) => { const tips = [[6, 3], [10, 0], [14, 2], [18, 0], [22, 3]]; for (const [x, y] of tips) { R(x, y + 2, 4, 6, INK); R(x + 1, y, 2, 2, INK); } for (const [x, y] of tips) { R(x + 1, y + 1, 2, 2, c); R(x, y + 3, 4, 6, c); } R(5, 6, 1, 4, INK); R(26, 6, 1, 4, INK); R(9, 8, 5, 1, 'rgba(255,255,255,.25)'); } },
};

/* ---------- Đồ mặc ---------- */

/** `body`, `sleeve`, `pants`: màu nền. `over`: phần vẽ thêm lên thân, thân nằm ở x 9–22, y 23–31. */
const OUTFITS = {
  'office-shirt': { body: WHITE, sleeve: WHITE, pants: '#2f3a55', over: (R) => { R(13, 23, 2, 2, '#cfd6e4'); R(17, 23, 2, 2, '#cfd6e4'); R(15, 23, 2, 2, '#a82f2f'); R(15, 25, 2, 6, '#d1453b'); R(19, 26, 2, 1, '#9aa6bd'); } },
  'airport-uniform': { body: '#2c5aa0', sleeve: '#2c5aa0', pants: '#22335c', over: (R) => { R(13, 23, 6, 2, '#ffb23f'); R(14, 25, 2, 3, '#ffb23f'); R(16, 25, 2, 2, '#e08a1e'); for (const y of [27, 29]) R(18, y, 1, 1, GOLD); R(7, 28, 2, 1, GOLD); R(23, 28, 2, 1, GOLD); } },
  'food-apron': { pants: '#3b3f52', over: (R) => { R(11, 23, 1, 3, WHITE); R(20, 23, 1, 3, WHITE); R(11, 25, 10, 10, INK); R(11, 25, 10, 9, WHITE); R(13, 28, 6, 3, '#dde2ec'); R(13, 28, 6, 1, '#d1453b'); } },
  'hotel-robe': { body: '#f0bfd4', sleeve: '#f0bfd4', pants: '#f0bfd4', over: (R) => { box(R, 9, 30, 14, 6, '#f0bfd4'); R(10, 30, 12, 2, '#f0bfd4'); for (let i = 0; i < 4; i++) { R(12 + i, 23 + i, 2, 2, WHITE); R(18 - i, 23 + i, 2, 2, WHITE); } R(10, 28, 12, 2, '#c4698f'); R(14, 30, 2, 3, '#c4698f'); R(16, 32, 1, 3, 'rgba(120,40,80,.35)'); } },
  'site-vest': { pants: '#3c4a6b', over: (R) => { R(10, 24, 12, 7, '#ff7a1f'); R(10, 23, 3, 1, '#ff7a1f'); R(19, 23, 3, 1, '#ff7a1f'); R(12, 23, 2, 8, '#fff07a'); R(18, 23, 2, 8, '#fff07a'); R(10, 28, 12, 1, '#fff07a'); R(16, 24, 1, 7, INK); } },
};
/** `under`: vẽ trước đầu, `over`: vẽ sau tóc. */
const ACCS = {
  'office-glasses': { over: (R) => { for (const x of [10, 16]) { R(x, 15, 6, 6, '#23263a'); R(x + 1, 16, 4, 4, '#dff1ff'); R(x + 2, 16, 2, 3, INK); R(x + 2, 16, 1, 1, WHITE); } R(8, 16, 2, 1, '#23263a'); R(22, 16, 2, 1, '#23263a'); } },
  'office-headset': { over: (R) => { box(R, 8, 4, 16, 4, '#4a5170'); box(R, 3, 12, 5, 8, '#4a5170'); box(R, 24, 12, 5, 8, '#4a5170'); R(4, 14, 1, 4, '#8fe0f7'); R(27, 14, 1, 4, '#8fe0f7'); R(5, 20, 1, 2, INK); R(5, 21, 5, 1, INK); R(9, 20, 3, 2, INK); R(10, 20, 1, 1, '#8fe0f7'); } },
  'airport-pillow': { under: (R) => { box(R, 4, 19, 24, 8, '#5b9bd8'); R(6, 21, 20, 1, '#9cc9f0'); R(15, 25, 2, 2, INK); } },
  'food-bow': { under: (R) => { box(R, 10, 23, 6, 5, '#d1453b'); box(R, 16, 23, 6, 5, '#d1453b'); R(15, 24, 2, 3, '#8f2525'); } },
  'hotel-mask': { over: (R) => { R(6, 11, 20, 2, '#4b3f9a'); box(R, 8, 9, 16, 6, '#7a67d8'); R(11, 12, 3, 1, WHITE); R(18, 12, 3, 1, WHITE); R(11, 11, 1, 1, WHITE); R(20, 11, 1, 1, WHITE); } },
  'site-goggles': { over: (R) => { R(6, 16, 20, 2, '#23263a'); box(R, 9, 14, 14, 7, '#ff9142'); R(11, 16, 4, 3, '#d8f3ff'); R(17, 16, 4, 3, '#d8f3ff'); for (const x of [12, 18]) R(x, 16, 2, 3, INK); } },
};
const HATS = {
  'airport-cap': (R) => { box(R, 5, 2, 22, 8, '#2f4478'); R(6, 7, 20, 2, '#1b2950'); R(14, 3, 4, 4, GOLD); R(12, 4, 8, 1, GOLD); box(R, 7, 9, 18, 4, '#0f1220'); R(9, 10, 8, 1, '#4a5170'); },
  'food-hat': (R) => { box(R, 4, -2, 10, 10, WHITE); box(R, 18, -2, 10, 10, WHITE); box(R, 9, -5, 14, 13, WHITE); R(6, 4, 20, 4, WHITE); box(R, 7, 6, 18, 6, WHITE); R(8, 10, 16, 1, '#cfd6e4'); for (const x of [11, 15, 19]) R(x, 7, 1, 3, '#dde2ec'); },
  'hotel-cap': (R) => { box(R, 8, 0, 16, 11, '#c2353f'); R(9, 1, 4, 5, '#d95560'); R(9, 7, 14, 2, GOLD); R(14, -1, 4, 2, GOLD); },
  'site-helmet': (R) => { box(R, 6, 1, 20, 10, '#f7c531'); R(8, 3, 5, 2, '#ffe88a'); box(R, 13, -1, 6, 11, '#ffdf5e'); box(R, 4, 9, 24, 4, '#f7c531'); },
};

/* ---------- Mặt ---------- */

const MOODS = {
  calm: (R) => { for (const x of [12, 18]) { R(x, 16, 2, 3, INK); R(x, 16, 1, 1, WHITE); } R(15, 20, 2, 1, '#8a3f35'); },
  happy: (R) => { for (const x of [12, 18]) { R(x, 15, 2, 4, INK); R(x, 15, 1, 2, WHITE); } R(14, 19, 4, 1, '#7a2f2a'); R(15, 20, 2, 1, '#e8636b'); },
  worried: (R) => { for (const x of [12, 18]) { R(x, 16, 2, 3, INK); R(x, 16, 1, 1, WHITE); } R(11, 15, 1, 1, INK); R(12, 14, 2, 1, INK); R(20, 15, 1, 1, INK); R(18, 14, 2, 1, INK); R(15, 20, 2, 2, '#7a2f2a'); R(22, 14, 1, 3, '#8fe0f7'); R(23, 15, 1, 2, '#8fe0f7'); },
  sleepy: (R) => { for (const x of [11, 18]) R(x, 18, 3, 1, INK); R(15, 20, 2, 1, '#8a3f35'); },
};

/** Vẽ cả người lên khuôn 32 × 38. Mũ có thể nhô lên trên mép khuôn vài điểm ảnh. */
function paintAvatar(R, avatar, mood = 'calm') {
  const [skin, tint, shirt] = [SKINS[avatar.skin], TINTS[avatar.tint], SHIRTS[avatar.shirt]];
  const [hair, outfit, acc, hat] = [HAIR[avatar.hair], OUTFITS[avatar.outfit] ?? {}, ACCS[avatar.acc] ?? {}, HATS[avatar.hat]];
  const { body = shirt, sleeve = shirt, pants = '#3b4668' } = outfit;
  R(7, 37, 18, 1, SHADE);
  hair.back?.(R, tint);
  for (const x of [10, 16]) { box(R, x, 30, 6, 7, pants); R(x, 35, 6, 2, INK); R(x + 1, 35, 4, 1, '#5a4334'); }
  for (const x of [6, 22]) { box(R, x, 23, 4, 8, sleeve); R(x + 1, 28, 2, 2, skin); }
  box(R, 9, 22, 14, 10, body);
  outfit.over?.(R);
  acc.under?.(R);
  R(6, 16, 2, 4, INK); R(24, 16, 2, 4, INK); R(7, 17, 1, 2, skin); R(24, 17, 1, 2, skin);
  box(R, 7, 8, 18, 15, skin); R(8, 21, 16, 1, SHADE);
  R(9, 19, 2, 1, 'rgba(235,80,90,.4)'); R(21, 19, 2, 1, 'rgba(235,80,90,.4)');
  MOODS[mood](R);
  hair.front(R, tint);
  if (!hat) hair.top?.(R, tint);
  acc.over?.(R);
  hat?.(R);
}

/* ---------- Khung: nền sau lưng nhân vật ---------- */

const rim = (R, w, h, color, light) => { R(0, 0, w, 3, color); R(0, h - 3, w, 3, color); R(0, 0, 3, h, color); R(w - 3, 0, 3, h, color); R(0, 0, w, 1, light); R(0, 0, 1, h, light); };
const FRAMES = {
  'office-board': (R, w, h) => { R(0, 0, w, h, '#d9b67c'); for (let i = 0; i < 40; i++) R((i * 37) % w, (i * 23) % h, 1, 1, '#b98f55'); R(5, 6, 8, 9, WHITE); R(8, 5, 2, 2, '#d1453b'); R(w - 13, 5, 8, 7, '#ffe58a'); R(w - 10, 4, 2, 2, '#3f8fd6'); R(5, h - 16, 6, 7, '#bfe3f5'); rim(R, w, h, '#7a4f26', '#a9713d'); },
  'airport-pass': (R, w, h) => { R(0, 0, w, h, '#eaf3fb'); R(0, 0, w, 9, '#2b6cb0'); for (let x = 5; x < 20; x += 5) R(x, 4, 3, 1, WHITE); R(w - 13, 3, 8, 2, WHITE); R(w - 10, 2, 2, 4, WHITE); for (let y = 11; y < h - 6; y += 4) { R(4, y, 1, 2, '#2b6cb0'); R(w - 5, y, 1, 2, '#2b6cb0'); } for (let x = 4; x < w - 4; x += 3) R(x, h - 5, x % 2 ? 1 : 2, 4, INK); rim(R, w, h, '#1d4f8a', '#5d9be0'); },
  'food-menu': (R, w, h) => { R(0, 0, w, h, '#2d3b33'); for (let i = 0; i < 6; i++) { R(6, 7 + i * 6, 6 + ((i * 3) % 4), 1, i % 2 ? '#f2b632' : '#dfe8e2'); R(w - 13, 7 + i * 6, 6, 1, i % 2 ? '#dfe8e2' : '#f2b632'); } rim(R, w, h, '#8a5a2b', '#c08a50'); },
  'hotel-key': (R, w, h) => { R(0, 0, w, h, '#efe3cb'); R(0, h - 14, w, 6, '#3a2f55'); R(5, 6, 8, 7, GOLD); R(5, 9, 8, 1, '#b98018'); R(8, 6, 1, 7, '#b98018'); R(w - 12, 7, 7, 2, '#b39b6d'); R(w - 9, 11, 4, 2, '#b39b6d'); rim(R, w, h, '#b98018', '#ffe08a'); },
  'site-plan': (R, w, h) => { R(0, 0, w, h, '#2a5fa8'); for (let x = 5; x < w; x += 6) R(x, 0, 1, h, '#4779bd'); for (let y = 5; y < h; y += 6) R(0, y, w, 1, '#4779bd'); for (const [x, y, a, b] of [[5, 8, 7, 1], [5, 8, 1, 12], [5, 20, 7, 1], [w - 12, 6, 7, 1], [w - 6, 6, 1, 9], [w - 12, 15, 7, 1]]) R(x, y, a, b, WHITE); rim(R, w, h, '#dfeaf7', WHITE); },
};
const plain = (R, w, h) => { R(0, 0, w, h, '#a9d3e8'); R(0, h - 10, w, 10, '#8cc379'); R(0, h - 10, w, 1, '#a9d98f'); R(5, 7, 8, 3, '#d6ecf6'); R(7, 5, 4, 2, '#d6ecf6'); R(w - 14, 12, 9, 3, '#d6ecf6'); };

/* ---------- Bạn đồng hành: 16 × 16, viết nửa trái rồi lật sang phải ---------- */

const PALETTE = {
  k: INK, w: WHITE, y: GOLD, Y: '#d9951c', r: '#d1453b', o: '#f3a24f', O: '#cf7527', i: '#ffb6c4', b: '#5fb0ea', B: '#3579bd', g: '#dfe5ef', n: '#a8713f', N: '#70451f', f: '#ecc391', t: '#3a62b5',
  P: '#8f6bd8', p: '#c7adf5', m: '#c2353f', v: '#ff7a1f', l: '#fff07a',
};
const MATES = {
  'office-cat': { half: '......../.kk...../.kokk.../.koiokkk/.koooooo/koooooOo/koooooOo/koowkooo/kookkooo/kiioooik/koooookw/.koooooo/..kkkwwt/..koowwt/..kooowt/..kkkkkk' },
  'airport-bird': { half: '....kkkk/...ktttt/..kttttt/..kkkkkk/..kbbbbb/.kbbbbbb/.kbwkbbb/.kbkkbkk/.kbbbkyy/kkbbbbkY/kBkbbwww/kBBkwwww/kBBkwwww/.kkbwwww/...kkkkk/....kYk.', over: (R) => { R(7, 1, 2, 1, GOLD); R(6, 2, 4, 1, GOLD); } },
  'food-bear': { half: '...kkkkk/..kwwwww/..kwwwww/..kwgwwg/.kkkkkkk/knNknnnn/knnnnnnn/.knnnnnn/.knnwknn/.knnkkff/.knnnffk/.knnnfff/..kknnnn/.kkwwwww/.knkwwwk/..kkkkkk' },
  'hotel-owl': { half: '.kk...../.kPkkkkk/.kPPPPPP/kPPwwwPP/kPwwwwwP/kPwwkkwP/kPwwkkwy/kPPwwwPy/kPPPPPPP/kkmmmmmm/kPkmmymm/kPkmmmmm/kPkmmymm/.kkmmmmm/..kkkkkk/...kYk..' },
  'site-beaver': { half: '...kkkkk/..kyyyyl/..kyyyyl/.kyyyyyy/.kkkkkkk/.knnnnnn/kNknnnnn/kknwknnn/.knkkfff/.knnnffk/.knnnfkw/..knnnkw/..kvlvvv/.knvlvvv/.knvllll/..kkkkkk', over: (R) => { R(1, 13, 1, 2, '#70451f'); } },
};
const sprites = new Map();
/** Hình bạn đồng hành, một canvas 16 × 16 vẽ một lần rồi dùng lại. */
export function mateSprite(id) {
  if (sprites.has(id)) return sprites.get(id);
  const el = Object.assign(document.createElement('canvas'), { width: 16, height: 16 });
  const R = brush(el.getContext('2d'));
  MATES[id].half.split('/').forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { R(x, y, 1, 1, PALETTE[c]); R(15 - x, y, 1, 1, PALETTE[c]); } }));
  MATES[id].over?.(R);
  sprites.set(id, el);
  return el;
}

/* ---------- Hình để đặt lên trang ---------- */

const CARD = 48; // cả người: khuôn vuông 48, nhân vật đứng giữa
const FACE = 34; // chân dung: đầu và vai
/** Một canvas `w` × `h` điểm ảnh của tranh. Cỡ hiện ra do CSS quyết định. */
function picture(w, h, kind, paint) {
  const el = Object.assign(document.createElement('canvas'), { width: w, height: h, className: `avatar ${kind}` });
  el.setAttribute('aria-hidden', 'true');
  const ctx = el.getContext('2d');
  paint(brush(ctx), ctx);
  return el;
}

/** Cả nhân vật với khung và bạn đồng hành. */
export const avatarCard = (avatar, mood) => picture(CARD, CARD, 'card-face', (R, ctx) => {
  (FRAMES[avatar.frame] ?? plain)(R, CARD, CARD);
  ctx.save();
  ctx.translate(avatar.mate ? 5 : 8, 8);
  paintAvatar(R, avatar, mood);
  ctx.restore();
  if (avatar.mate) ctx.drawImage(mateSprite(avatar.mate), CARD - 19, CARD - 20);
});
/** Chân dung: đầu và vai trên khung đang dùng. */
export const avatarFace = (avatar, mood) => picture(FACE, FACE, 'face-only', (R, ctx) => {
  (FRAMES[avatar.frame] ?? plain)(R, FACE, FACE);
  ctx.beginPath();
  ctx.rect(avatar.frame ? 3 : 0, 0, avatar.frame ? FACE - 6 : FACE, avatar.frame ? FACE - 3 : FACE);
  ctx.clip();
  ctx.translate(1, 6);
  paintAvatar(R, avatar, mood);
});
/** Riêng người, không khung không nền, để đứng trên sân đấu boss. Chừa 6 điểm ảnh phía trên cho mũ. */
export const avatarBody = (avatar, mood) => picture(32, 44, 'body-only', (R, ctx) => { ctx.translate(0, 6); paintAvatar(R, avatar, mood); });
export const matePicture = (id) => picture(16, 16, 'body-only', (R, ctx) => ctx.drawImage(mateSprite(id), 0, 0));
/** Hình của một món, mặc thử lên chính nhân vật `avatar` để thấy hợp hay không. Đồ trang trí phòng thì xem decorPicture trong js/town-room-draw.js. */
export function gearPicture({ id, slot }, avatar) {
  if (slot === 'mate') return picture(20, 20, 'gear-face', (R, ctx) => ctx.drawImage(mateSprite(id), 2, 2));
  if (slot === 'frame') return picture(CARD, CARD, 'gear-face', (R) => FRAMES[id](R, CARD, CARD));
  const { skin, hair, tint, shirt } = avatar;
  const [left, top, size] = { hat: [2, -6, 28], acc: [2, 2, 28], outfit: [5, 19, 22] }[slot];
  return picture(size, size, 'gear-face', (R, ctx) => { ctx.translate(-left, -top); paintAvatar(R, { skin, hair, tint, shirt, [slot]: id }); });
}
export const hairPicture = (hair, avatar) => picture(28, 28, 'gear-face', (R, ctx) => { ctx.translate(-2, 1); paintAvatar(R, { ...avatar, hair, hat: undefined, acc: undefined }); });

/* ---------- Trong thị trấn và phòng riêng ---------- */

const SMALL_HATS = { 'airport-cap': { cap: '#2f4478' }, 'site-helmet': { cap: '#f7c531' }, 'hotel-cap': { cap: '#c2353f', flat: true }, 'food-hat': { cap: WHITE, flat: true, tall: true } };
/** Bản nhỏ của nhân vật cho bản đồ: xem paintPerson trong js/town-draw.js. */
export function townLook(wallet) {
  const avatar = avatarOf(wallet);
  const { body, pants = '#34495e' } = OUTFITS[avatar.outfit] ?? {};
  const over = { 'food-apron': WHITE, 'site-vest': '#ff7a1f' }[avatar.outfit];
  return { skin: SKINS[avatar.skin], hair: TINTS[avatar.tint], shirt: over ?? body ?? SHIRTS[avatar.shirt], pants, long: avatar.hair === 'long', ...SMALL_HATS[avatar.hat], mate: avatar.mate && mateSprite(avatar.mate) };
}
if (Object.keys(HAIRS).some((key) => !HAIR[key])) throw new Error('Thiếu hình của một kiểu tóc');
