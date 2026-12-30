// Vẽ từng khung hình của TOEIC Town trên canvas bằng các hình chữ nhật. Không có file hình, nên chạy được khi mất mạng.
// Một ô là 16 đơn vị. Cảnh đứng yên (js/town-paint.js) và người (js/town-people.js) vẽ ở nửa đơn vị, nên `scale` luôn là số chẵn để nét không nhòe.
import { BUILDINGS, GATES, PROPS, SIZE, ground, placeOf, trees } from './town-map.js';
import { BOARDS, SPOTS } from './town-cast.js';
import { drawAir } from './effects.js';
import { STAND } from './poses.js';
import { brightOf, bulbsOf, dressGround, dressTown, drawBright, drawBulbs, drawFest, hasSnow, treeOf } from './town-fest-draw.js';
import { FINE, LINE, PAINT_PROP, hasBoard, oval, paintBoard, paintFences, paintGround, paintHouse, paintRoads, paintShades, paintTree, pill, smooth } from './town-paint.js';
import { faceOf, paintPerson } from './town-people.js';

export const TILE = 16;
const [W, H] = [SIZE.w * TILE, SIZE.h * TILE];
const WATERS = ground.flatMap((row, y) => row.flatMap((kind, x) => (kind === 'water' ? [{ x, y }] : [])));
const PLAIN = 'ui-monospace, Menlo, Consolas, monospace';
const PIXEL = '"Toeic Pixel"'; // không có dấu tiếng Việt, xem fonts/make-pixel.mjs

const themeIsDark = () => getComputedStyle(document.documentElement).colorScheme === 'dark' || matchMedia('(prefers-color-scheme: dark)').matches;
const KEY_CLOCK = 'toeic.town.clock';
/** Ngày đêm theo giờ thật (mặc định), hoặc theo giao diện sáng tối của app. */
export const clockOn = () => { try { return localStorage.getItem(KEY_CLOCK) !== 'off'; } catch { return true; } };
export const setClockOn = (on) => { try { localStorage.setItem(KEY_CLOCK, on ? 'on' : 'off'); } catch { /* bộ nhớ đầy thì giữ như cũ */ } };
export const hourNow = () => { const now = new Date(); return now.getHours() + now.getMinutes() / 60; };
/** Trời đang tối: từ 18 giờ 30 tới 5 giờ 30. */
export const isDark = (hour = hourNow()) => (clockOn() ? hour >= 18.5 || hour < 5.5 : themeIsDark());
/** Rạng đông hoặc hoàng hôn, trời ánh cam. */
export const isDusk = (hour = hourNow()) => clockOn() && ((hour >= 17.25 && hour < 18.5) || (hour >= 5.5 && hour < 6.5));
/** Trả về hàm tô một hình chữ nhật: (x, y, rộng, cao, màu). */
export const brush = (ctx) => (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
export function disc(R, cx, cy, r, color) {
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    R(cx - half, cy + dy, half * 2, 1, color);
  }
}

/* ---------- Phần đứng yên: vẽ một lần rồi giữ ---------- */

/** Món đồ ai đó đánh rơi, vẽ trong một ô. */
const PAINT_THING = {
  keys(R, x, y) {
    disc(R, x + 6, y + 6, 3, '#d9a520'); disc(R, x + 6, y + 6, 1, '#7c5a10'); R(x + 8, y + 7, 6, 2, '#d9a520'); R(x + 11, y + 9, 1, 2, '#d9a520'); R(x + 13, y + 9, 1, 2, '#d9a520');
    R(x + 5, y + 9, 2, 5, '#b9c1c9'); R(x + 7, y + 11, 1, 1, '#b9c1c9'); R(x + 7, y + 13, 1, 1, '#b9c1c9');
  },
  notebook(R, x, y) { R(x + 3, y + 3, 10, 12, '#1f4e79'); R(x + 5, y + 3, 8, 11, '#2f6fa8'); R(x + 6, y + 5, 6, 3, '#f4f1ea'); for (let j = 4; j < 14; j += 3) R(x + 2, y + j, 3, 1, '#d5dbe0'); },
  glasses(R, x, y) {
    R(x + 1, y + 5, 14, 8, '#7a3b52'); R(x + 1, y + 5, 14, 2, '#96506a'); disc(R, x + 5, y + 9, 2, '#dff2ff'); disc(R, x + 11, y + 9, 2, '#dff2ff'); R(x + 7, y + 8, 2, 1, '#20242b');
  },
  folder(R, x, y) { R(x + 2, y + 3, 6, 3, '#d99a2b'); R(x + 2, y + 5, 12, 9, '#f0b544'); R(x + 4, y + 2, 9, 5, '#fff'); R(x + 5, y + 3, 6, 1, '#9aa5b0'); R(x + 2, y + 7, 12, 7, '#f7c767'); R(x + 5, y + 9, 6, 2, '#fff'); },
  recipe(R, x, y) { R(x + 3, y + 2, 10, 13, '#fff6dc'); R(x + 3, y + 2, 10, 1, '#e4d5a5'); R(x + 5, y + 4, 6, 1, '#c0452f'); for (const j of [7, 9, 11]) R(x + 5, y + j, j === 11 ? 4 : 6, 1, '#8b8468'); disc(R, x + 11, y + 12, 1, '#d8443a'); },
};
const things = new Map();
function paintThing(ctx, id, x, y) {
  if (!things.has(id)) { const el = canvas(TILE, TILE); PAINT_THING[id](brush(el.getContext('2d')), 0, 0); things.set(id, smooth(el)); }
  ctx.fillStyle = 'rgba(20,26,74,.25)';
  ctx.fillRect(x + 2, y + 14, 12, 2);
  ctx.drawImage(things.get(id), x, y, TILE, TILE);
}

function canvas(w, h) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el;
}
let painted;
const HEAD = 8; // chừa trên đầu bản đồ cho ngọn của hàng cây trên cùng
/**
 * Cả thị trấn, trừ người, cổng và chữ. `town`: bản đồ, mỗi đơn vị `fine` điểm ảnh, phía trên thừa ra `head` đơn vị. `woods`: một ô rừng, lặp lại ở ngoài rìa bản đồ.
 * `panes`: các ô kính sáng đèn ban đêm, `signs`: chỗ của các biển tên.
 * `fest`: { id, main } ngày lễ đang trang trí, khi đó có thêm `fest`, `bulbs` và `bright`, xem js/town-fest-draw.js. Chỉ giữ bản vẽ gần nhất.
 */
export function paintTown(fest) {
  const key = fest?.key ?? '';
  if (painted?.key === key) return painted;
  const snow = hasSnow(fest?.id);
  const year = fest?.main.slice(0, 4);
  const [bulbs, bulb] = bulbsOf();
  const el = canvas(SIZE.w * FINE, (SIZE.h * TILE + HEAD) * 2);
  const ctx = el.getContext('2d');
  ctx.translate(0, HEAD * 2);
  const P = brush(ctx);
  /** Vẽ ở cỡ bản đồ trên một lớp trong suốt, làm mịn, rồi đặt lên. */
  const layer = (paint) => { const one = canvas(W, H); paint(brush(one.getContext('2d'))); ctx.drawImage(smooth(one), 0, 0); };
  paintGround(P, { snow });
  if (fest) layer((R) => dressGround(R, fest.id));
  paintRoads(P);
  const spots = [...BOARDS, ...SPOTS].filter(({ id }) => hasBoard(id)).map(({ id }) => ({ id, ...placeOf(id) }));
  // Rừng ngoài rìa mọc tiếp một hàng ở trên và ở dưới, để ngọn cây ở mép bản đồ không bị cắt ngang.
  const edge = Array.from({ length: SIZE.w }, (_, x) => [x, SIZE.h]);
  const grown = [...trees, ...edge].map(([x, y], n) => ({ x, y, spec: fest ? treeOf(fest.id, x, y, n) : {} })).filter(({ spec }) => spec);
  const shade = canvas(W * 2, H * 2);
  paintShades(brush(shade.getContext('2d')), { buildings: BUILDINGS, props: PROPS, trees: grown.map(({ x, y }) => [x, y]), spots });
  ctx.globalAlpha = 0.2; ctx.drawImage(shade, 0, 0); ctx.globalAlpha = 1;
  paintFences(P, snow);
  const into = { panes: [], signs: [], snow };
  // Vẽ từ xa tới gần, để thứ ở phía dưới che thứ ở phía trên.
  const inPark = (x, y) => ground[y + 1]?.[x] === 'garden' || ground[y][x] === 'garden';
  const all = [
    ...grown.map(({ x, y, spec }) => [y + 1, () => paintTree(P, x * FINE + 16, y * FINE + 31, { ...spec, round: !snow && Boolean(spec.leaf || spec.dots || (y < SIZE.h && y > 0 && y < SIZE.h - 1 && x > 0 && x < SIZE.w - 1 && inPark(x, y))) }, bulb)]),
    ...BUILDINGS.map((b) => [b.y + b.h, () => paintHouse(P, b, into)]),
    ...PROPS.map((p) => [p.y + p.h, () => PAINT_PROP[p.kind](P, p.x * FINE, p.y * FINE)]),
    ...spots.map(({ id, x, y }) => [y + 1, () => paintBoard(P, id, x * FINE, y * FINE)]),
  ];
  for (const [, paint] of all.sort((a, b) => a[0] - b[0])) paint();
  if (fest) layer((R) => dressTown(R, fest.id, year, bulb));

  const woods = canvas(FINE, FINE);
  const leaf = brush(woods.getContext('2d'));
  leaf(0, 0, FINE, FINE, snow ? '#dfeaf2' : '#6cc163');
  const spec = fest ? { ...treeOf(fest.id, 0, 0, 0), n: 0 } : {};
  for (const y of [-1, 31, 63]) paintTree(leaf, 16, y, { ...spec, round: !snow && Boolean(spec.leaf || spec.dots) });
  painted = { key, town: el, fine: 2, head: HEAD, woods, panes: into.panes.map((box) => box.map((v) => v / 2)), signs: into.signs, fest: fest?.id, year, bulbs, bright: fest ? brightOf(fest.id, year) : [] };
  return painted;
}

/* ---------- Phần đổi theo thời gian ---------- */

/** Bóng dưới chân. */
const shadeOf = (ctx, x, y, w) => { ctx.fillStyle = 'rgba(20,26,74,.24)'; ctx.fillRect(x + 1, y, w - 2, 2); ctx.fillRect(x, y + 0.5, w, 1); };
/** Vẽ ở nửa đơn vị. */
const finely = (R) => (x, y, w, h, c) => R(x / 2, y / 2, w / 2, h / 2, c);
function paintWater(R, x, y, t) {
  R(x + 15, y - 9 - (Math.floor(t * 6) % 2), 2, 5, '#e6f7ff');
  for (let i = 0; i < 5; i++) { const k = (t * 1.1 + i / 5) % 1; for (const side of [-1, 1]) R(Math.round((x + 15 + side * (2 + k * 10)) * 2) / 2, Math.round((y - 6 + k * k * 24) * 2) / 2, 1.5, 2, i % 2 ? '#b8e4fb' : '#ffffff'); }
  const shift = Math.floor(t * 3) % 5;
  for (const [i, j] of [[5, 16], [19, 17], [9, 21], [19, 21]]) R(x + i + shift, y + j, 4, 1, '#c9ecff');
  for (const [i, j] of [[8, 19], [22, 19], [12, 20]]) R(x + i, y + j, 1.5, 1.5, '#ffd23f'); // những đồng xu người ta đã ném
}

/** Người học, vẽ từ chính hình ở trang Nhân vật. `look`: xem townLook trong js/avatar-draw.js, `pose`: dáng của khung này, xem js/poses.js. Nhảy lên thì bóng nhỏ lại. */
export function paintPlayer(ctx, x, top, look, dir, { pose = STAND, time = 0, scale, mood } = {}) {
  const small = Math.min(3, pose.lift / 3);
  if (!pose.sit) shadeOf(ctx, x + 3 + small, top + 14, 10 - small * 2);
  look.walk(ctx, x, top, dir, pose, time, scale, mood);
}

/** Bạn đồng hành, vẽ nhỏ hơn người. Cỡ được làm tròn theo điểm ảnh của máy để nét không nhòe. `hop`, `squash`: xem matePose trong js/poses.js, `left`: quay mặt sang trái. */
export function paintMate(ctx, sprite, x, y, scale, { hop = 0, squash = 0, left = false } = {}) {
  const px = Math.max(1, Math.round(scale * 0.62)) / scale;
  const size = 16 * px;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.fillRect(x + 1 + hop / 3, y + size - 1, size - 2 - hop / 1.5, 1.5);
  const [high, top] = [size - squash * px, y + squash * px - Math.round(hop * scale) / scale];
  if (!left) return ctx.drawImage(sprite, x, top, size, high);
  ctx.save();
  ctx.translate(x + size, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(sprite, 0, top, size, high);
  ctx.restore();
}

function paintGate(R, { x, y }, open) {
  const P = finely(R);
  const [px, py] = [x * FINE, y * FINE];
  const post = (j) => { pill(P, px + 5, py + j, 9, 9, 3, LINE); pill(P, px + 7, py + j + 2, 5, 5, 2, '#f0584a'); };
  if (open) { post(-3); post(27); return; }
  pill(P, px + 11, py - 2, 11, 36, 4, LINE);
  for (let i = 0; i < 4; i++) P(px + 13, py + i * 8, 7, 8, i % 2 ? '#ffffff' : '#f0584a');
  P(px + 11, py + 3, 10, 12, LINE); P(px + 13, py + 5, 6, 10, '#ffffff'); pill(P, px + 7, py + 11, 19, 16, 4, LINE); pill(P, px + 9, py + 13, 15, 12, 3, '#ffd23f'); P(px + 15, py + 16, 3, 6, LINE);
}

function paintBubble(R, x, y, kind) {
  const P = finely(R);
  const color = { next: '#ffd23f', work: '#ffffff', side: '#8fe0ff', story: '#ffb3d1', event: '#b9f08a' }[kind];
  const [px, py] = [Math.round(x * 2), Math.round(y * 2)];
  pill(P, px + 5, py, 22, 22, 6, LINE); P(px + 13, py + 22, 6, 2, LINE); P(px + 14, py + 24, 4, 2, LINE); pill(P, px + 7, py + 2, 18, 18, 4, color); P(px + 14, py + 19, 4, 3, color); P(px + 10, py + 4, 5, 2, 'rgba(255,255,255,.7)');
  if (kind === 'story') for (const i of [10, 14, 18]) P(px + i, py + 10, 3, 3, LINE);
  else if (kind === 'side') { P(px + 12, py + 5, 8, 2, LINE); P(px + 18, py + 7, 3, 4, LINE); P(px + 14, py + 11, 5, 2, LINE); P(px + 14, py + 12, 3, 2, LINE); P(px + 14, py + 16, 3, 3, LINE); } else { P(px + 14, py + 5, 4, 8, LINE); P(px + 14, py + 15, 4, 3, LINE); }
}

/** Biển tên trên mái nhà. */
function plate(ctx, { text, x, y }) {
  ctx.font = `700 6.5px ${PIXEL}, ${PLAIN}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = Math.ceil(ctx.measureText(text).width) + 7;
  const P = finely(brush(ctx));
  const [px, py] = [Math.round(x * 2 - w), Math.round(y * 2)];
  pill(P, px, py, w * 2, 20, 3, LINE); P(px + 2, py + 2, w * 2 - 4, 16, '#f0b840'); P(px + 3, py + 3, w * 2 - 6, 14, '#fff8e0');
  ctx.fillStyle = LINE;
  ctx.fillText(text, px / 2 + w / 2, py / 2 + 5.3);
}

/* ---------- Ánh đèn ban đêm ---------- */

const glows = new Map();
/** Quầng sáng bốn nấc, vẽ một lần rồi giữ. `r`: bán kính theo đơn vị. */
function glow(ctx, x, y, r, color, strength) {
  const key = `${r} ${color}`;
  if (!glows.has(key)) {
    const el = canvas(r * 4, r * 4);
    const P = brush(el.getContext('2d'));
    for (const k of [1, 0.78, 0.56, 0.34]) oval(P, r * 2, r * 2, Math.round(r * 2 * k), Math.round(r * 1.72 * k), `rgba(${color},${strength})`);
    glows.set(key, el);
  }
  ctx.drawImage(glows.get(key), Math.round(x * 2) / 2 - r, Math.round(y * 2) / 2 - r, r * 2, r * 2);
}
/** Trời tối: cả cảnh ngả xanh tím, rồi đèn đường và cửa sổ sáng lên. */
function drawNight(ctx, base, cam, vw, vh, near, time) {
  const R = brush(ctx);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  R(cam.x - 1, cam.y - 1, vw + 2, vh + 2, '#808bd6');
  ctx.globalCompositeOperation = 'screen';
  const lamps = PROPS.filter((p) => p.kind === 'lamp' && near(p.x * TILE, p.y * TILE));
  const panes = base.panes.filter(([x, y]) => near(x, y));
  for (const { x, y } of lamps) { glow(ctx, x * TILE + 8, y * TILE + 1, 39, '255,196,110', 0.1); glow(ctx, x * TILE + 8, y * TILE - 8, 8, '255,196,110', 0.26); }
  for (const [x, y, w, h] of panes) glow(ctx, x + w / 2, y + h / 2 + 4, 13, '255,190,110', 0.075);
  ctx.restore();
  for (const [x, y, w, h] of panes) { R(x, y, w, h, '#ffe09a'); R(x, y, w, Math.round(h * 0.8) / 2, '#fff2c8'); R(x + Math.floor(w) / 2 - 0.5, y, 1, h, '#7a5648'); }
  // Đom đóm trên cỏ, thay nhau sáng.
  for (let i = 0; i < 60; i++) {
    const [x, y] = [(i * 131.7) % W, (i * 57.3 + 20) % H];
    if (!near(x, y) || !['grass', 'garden'].includes(ground[Math.floor(y / TILE)]?.[Math.floor(x / TILE)]) || Math.sin(time * 1.3 + i) < -0.2) continue;
    const [fx, fy] = [Math.round((x + Math.sin(time * 0.6 + i) * 4) * 2) / 2, Math.round((y + Math.cos(time * 0.5 + i * 2) * 3) * 2) / 2];
    R(fx - 0.5, fy - 0.5, 2, 2, 'rgba(226,255,140,.35)'); R(fx, fy, 1, 1, '#f4ffb0');
  }
}

function label(ctx, text, x, y, size, back, color) {
  ctx.font = `700 ${size}px ${/^[\x20-\x7e]+$/.test(text) ? `${PIXEL}, ` : ''}${PLAIN}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + size;
  ctx.fillStyle = back;
  ctx.fillRect(x - w / 2, y - size * 0.72, w, size * 1.44);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + size * 0.06);
}

/**
 * Vẽ một khung hình. `scale`: số điểm ảnh của máy cho một điểm ảnh của tranh, `cam`: góc trên bên trái, tính theo điểm ảnh của tranh.
 * `room`: đang ở trong phòng, `base` là hình của phòng đó, khi ấy không có cây cỏ, cổng, nhà và đồ ngày lễ.
 * `thing`: { x, y, id, bubble } món đồ rơi, `rain`: đang mưa, `air`: thứ bay trong không khí ngày lễ, `wake`: những gì đi theo người chơi, xem js/effects.js.
 * `lively`: đồ ngày lễ có cử động và đèn có nhấp nháy không. `sign`: { text, back } chữ trên băng rôn ngang đường. `dusk`: đang rạng đông hoặc hoàng hôn.
 * `people`: [{ x, y, look, dir, name, bubble, pose }], `boards`: [{ x, y, bubble }], `player`: { x, y, dir, pose, look, mood }, x và y tính theo ô, có thể lẻ.
 * `mate`: bạn đồng hành { x, y, dir, hop, squash }, hình lấy từ `player.look.mate`.
 */
export function drawTown(ctx, { base, scale, cam, people, boards, player, mate, room = false, isOpen, target, time, dark, dusk, still, thing, rain, air, wake, lively, sign }) {
  const { width, height } = ctx.canvas;
  const [vw, vh] = [width / scale, height / scale];
  const { fine, head = 0 } = base;
  ctx.setTransform(scale, 0, 0, scale, Math.round(-cam.x * scale), Math.round(-cam.y * scale));
  ctx.imageSmoothingEnabled = false;
  if (room) ctx.fillStyle = '#1b1f2e';
  else { const woods = ctx.createPattern(base.woods, 'repeat'); woods.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0])); ctx.fillStyle = woods; }
  ctx.fillRect(cam.x - 1, cam.y - 1, vw + 2, vh + 2);
  // Chỉ vẽ phần nằm trong màn hình.
  const [left, top] = [Math.max(0, Math.floor(cam.x)), Math.max(-head, Math.floor(cam.y))];
  const [w, h] = [Math.min(base.town.width / fine - left, Math.ceil(vw) + 2), Math.min(base.town.height / fine - head - top, Math.ceil(vh) + 2)];
  if (w > 0 && h > 0) ctx.drawImage(base.town, left * fine, (top + head) * fine, w * fine, h * fine, left, top, w, h);
  const R = brush(ctx);
  const seen = ({ x, y }) => x * TILE > cam.x - 40 && x * TILE < cam.x + vw + 24 && y * TILE > cam.y - 40 && y * TILE < cam.y + vh + 40;
  const near = (x, y) => x > cam.x - 40 && x < cam.x + vw + 40 && y > cam.y - 20 && y < cam.y + vh + 80;
  const pulse = still || !lively ? 0.6 : time;

  if (!room) {
    for (const { x, y } of WATERS) if (seen({ x, y })) { const shift = Math.floor(time * 2 + x + y) % 4; R(x * TILE + 3 + shift, y * TILE + 6, 4, 1, '#c9ecff'); R(x * TILE + 9 - shift, y * TILE + 11, 3, 1, '#c9ecff'); }
    for (const prop of PROPS) if (prop.kind === 'fountain' && seen(prop)) paintWater(R, prop.x * TILE, prop.y * TILE, still ? 0.6 : time);
    for (const gate of GATES) paintGate(R, gate, isOpen(gate.zone));
  }
  if (target) { const [x, y] = [target.x * TILE, target.y * TILE]; for (const [i, j] of [[2, 2], [10, 2], [2, 13], [10, 13]]) R(x + i, y + j, 4, 1, '#fff'); for (const [i, j] of [[2, 2], [13, 2], [2, 10], [13, 10]]) R(x + i, y + j, 1, 4, '#fff'); }
  if (base.fest) drawFest(R, base.fest, pulse, near);
  if (thing) paintThing(ctx, thing.id, thing.x * TILE, thing.y * TILE);
  const cast = [...people, player, ...(mate ? [{ ...mate, pet: true }] : [])].filter(seen).sort((a, b) => a.y - b.y);
  wake?.under(R, time);
  for (const p of cast) {
    if (p.pet) paintMate(ctx, player.look.mate, p.x * TILE + 3, p.y * TILE + 5, scale, { hop: p.hop, squash: p.squash, left: p.dir === 'left' });
    else if (p.look.walk) paintPlayer(ctx, p.x * TILE, p.y * TILE, p.look, p.dir, { pose: p.pose, time, scale, mood: p.mood });
    else paintPerson(ctx, Math.round(p.x * TILE * 2) / 2, Math.round(p.y * TILE * 2) / 2, p.look, p.dir, p.pose, scale);
  }

  if (!room && dusk && !dark) R(cam.x - 1, cam.y - 1, vw + 2, vh + 2, 'rgba(255,140,60,.16)');
  if (!room && dark) drawNight(ctx, base, cam, vw, vh, near, still ? 0.6 : time);
  if (base.fest) { if (dark) drawBright(ctx, base.bright, near); drawBulbs(R, base.bulbs, pulse, dark, near); }
  wake?.over(R, time);
  if (!room && air && !still) drawAir(R, air, time, cam, vw, vh);
  if (!room && rain) {
    R(cam.x - 1, cam.y - 1, vw + 2, vh + 2, 'rgba(40,58,96,.2)');
    const fall = still ? 0 : time * 190;
    for (let i = 0; i < (vw * vh) / 420; i++) R(cam.x + ((i * 61 + Math.floor(fall / 9)) % vw), cam.y + ((i * 97 + fall * (1 + (i % 3) / 6)) % (vh + 8)) - 8, 1, 5, 'rgba(214,232,255,.6)');
  }
  if (!room) for (const one of base.signs) if (one.x > cam.x - 50 && one.x < cam.x + vw + 50 && near(cam.x, one.y)) plate(ctx, one);
  if (!room && sign) { const [x, y] = [14 * TILE, 8 * TILE - 4]; for (const i of [-24, 24]) R(x + i - 1, y, 2, 10, '#3b4046'); label(ctx, sign.text, x, y, sign.text.length > 15 ? 5.5 : 6.5, sign.back, '#fff'); }
  for (const p of cast) if (p.name) label(ctx, p.name, p.x * TILE + 8, p.y * TILE + 20, 5.5, 'rgba(20,24,40,.78)', '#fff');
  for (const p of [...people, ...boards, ...(thing ? [thing] : [])].filter((x) => x.bubble && seen(x))) {
    const hop = still || p.bubble === 'work' ? 0 : Math.round(Math.sin(time * 5) * 1.5);
    paintBubble(R, p.x * TILE, p.y * TILE - 17 + hop, p.bubble);
  }
}

/** Một góc thị trấn, làm hình cho thẻ mở trò chơi và để xem trước đồ trang trí. `people`: như trong drawTown, `look`: nhân vật của người học, `fest`: như trong paintTown. */
export function postcard(people, dark, look, { fest, sign, cam = { x: 18, y: 68 }, player = { x: 6, y: 7, dir: 'left' }, scale = 4, width = 896, height = 304 } = {}) {
  const base = paintTown(fest);
  const el = canvas(width, height);
  el.setAttribute('aria-hidden', 'true');
  const paint = () => drawTown(el.getContext('2d'), { base, scale, cam, people, boards: [], player: { ...player, pose: STAND, look }, mate: look.mate && { x: player.x + (player.dir === 'left' ? 0.75 : 0), y: player.y + (player.dir === 'left' ? 0.05 : -0.7), hop: 0, squash: 0 }, isOpen: () => false, time: 0, dark, still: true, sign });
  paint();
  // Lần mở app đầu tiên phông điểm ảnh có thể chưa nạp xong: có rồi thì vẽ lại chữ trên bảng tên.
  if (!document.fonts.check(`7px ${PIXEL}`)) document.fonts.load(`7px ${PIXEL}`).then(paint, () => {});
  return el;
}

/** Hình nhỏ của một người, một món đồ rơi (`thing`) hoặc bảng tin, đặt trong hộp thoại. */
export function portrait(who) {
  const size = who.id === 'wish' ? 80 : 48; // đài phun nước to gấp đôi một ô
  const el = canvas(size, size);
  el.className = 'town-face';
  el.setAttribute('aria-hidden', 'true');
  const ctx = el.getContext('2d');
  const P = brush(ctx);
  P(0, 0, size, size, '#bfe6fa');
  if (who.id === 'wish') { PAINT_PROP.fountain(P, 8, 16); paintWater((x, y, w, h, c) => P(x * 2, y * 2, w * 2, h * 2, c), 4, 8, 0.6); }
  else if (who.look) faceOf(ctx, who.look);
  else if (who.thing) { ctx.scale(2.5, 2.5); PAINT_THING[who.thing](P, 1.6, 1.2); }
  else paintBoard(P, who.id, 8, 18);
  return el;
}
