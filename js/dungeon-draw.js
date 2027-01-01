// Vẽ hang của TOEIC Dungeon theo lối điểm ảnh của thị trấn. Nền mỗi tầng vẽ một lần, 32 điểm một ô; đuốc, rương, nhân vật và bóng tối vẽ lại từng khung.
import { CAVE } from './dungeon.js';
import { TILE, brush, paintMate, paintPlayer } from './town-draw.js';
import { FINE, oval, pill, tone } from './town-paint.js';

const INK = '#1a1230';
const DARK = '#110b24'; // chỗ chưa soi tới
/** Máy quay đi theo nhân vật mà không ra ngoài hang. `w`, `h`: màn hình rộng và cao mấy ô. */
export function camOf({ x, y }, w, h) {
  const one = (at, view, all) => (view >= all ? (all - view) / 2 : Math.min(all - view, Math.max(0, at + 0.5 - view / 2)));
  return { x: one(x, w, CAVE.w), y: one(y, h, CAVE.h) };
}
/** Màu của từng tầng: đá, mặt tường, nền, viền sáng trên đá, đồ mọc trong hang, và quầng sáng. */
const LOOKS = [
  { rock: '#3f4a63', wall: '#5d6a85', floor: '#8f8674', edge: '#62b85c', grow: 'moss', glow: '255,190,90' },
  { rock: '#3a3568', wall: '#5a5196', floor: '#7f86b4', edge: '#8fd8ff', grow: 'crystal', glow: '150,200,255' },
  { rock: '#40222e', wall: '#6d3a3c', floor: '#8a6a62', edge: '#ff8a3c', grow: 'lava', glow: '255,140,70' },
];
const luck = (x, y = 0, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const isOpen = (plan, x, y) => plan.open.has(`${x},${y}`);

function paintRock(P, plan, look, x, y) {
  const [px, py] = [x * FINE, y * FINE];
  P(px, py, FINE, FINE, look.rock);
  for (let i = 0; i < 3; i++) { // vài tảng đá to trên đỉnh tường
    const [a, b, w] = [luck(x, y, i) * 18, luck(x, y, i + 5) * 20, 8 + luck(x, y, i + 9) * 6].map(Math.round);
    pill(P, px + a, py + b, w, 7, 2, tone(look.rock, 0.07)); P(px + a + 2, py + b + 7, w - 4, 2, tone(look.rock, -0.25));
  }
}
/** Mặt tường nhìn thấy được ở phía trên lối đi: gạch đá so le, mép trên có rêu, pha lê hoặc dung nham. */
function paintWall(P, look, x, y) {
  const [px, py] = [x * FINE, y * FINE];
  P(px, py + 10, FINE, FINE - 10, tone(look.wall, -0.35));
  for (let row = 0; row < 2; row++) for (let i = -1; i < 2; i++) {
    const at = i * 16 + (row ? 8 : 0);
    const [from, to] = [Math.max(0, at), Math.min(FINE, at + 15)];
    if (to <= from) continue;
    const c = tone(look.wall, luck(x * 3 + i, y, row) * 0.16 - 0.06);
    P(px + from, py + 11 + row * 10, to - from, 9, c); P(px + from, py + 11 + row * 10, to - from, 2, tone(c, 0.2));
  }
  P(px, py + FINE - 2, FINE, 2, INK);
  P(px, py + 7, FINE, 3, INK); P(px, py + 4, FINE, 4, look.edge);
  for (let i = 0; i < FINE; i += 5) { const drip = Math.round(luck(x, y, i) * 5); P(px + i, py + 8, 3, drip, look.edge); }
  P(px, py + 4, FINE, 1, tone(look.edge, 0.4));
}
function paintFloor(P, plan, look, x, y) {
  const [px, py] = [x * FINE, y * FINE];
  P(px, py, FINE, FINE, tone(look.floor, luck(x, y) * 0.06 - 0.03));
  for (let i = 0; i < 4; i++) { const [a, b] = [luck(x, y, i + 1) * 26, luck(x, y, i + 21) * 26].map(Math.round); P(px + a, py + b, 4, 2, tone(look.floor, i % 2 ? 0.14 : -0.14)); }
  if (!isOpen(plan, x, y - 1)) P(px, py, FINE, 5, tone(look.floor, -0.3)); // bóng của tường
  const [left, right, down] = [[x - 1, y], [x + 1, y], [x, y + 1]].map(([i, j]) => !isOpen(plan, i, j));
  if (left) P(px, py, 3, FINE, INK);
  if (right) P(px + FINE - 3, py, 3, FINE, INK);
  if (down) { P(px, py + FINE - 3, FINE, 3, INK); P(px, py + FINE, FINE, 3, tone(look.rock, 0.16)); }
}
/** Đồ mọc ở ngõ cụt, mỗi tầng một kiểu. */
function paintGrowth(P, kind, x, y, n) {
  const [px, py] = [x * FINE, y * FINE];
  if (n % 3 === 2) { // đống xương
    oval(P, px + 16, py + 21, 10, 5, 'rgba(0,0,0,.25)'); pill(P, px + 8, py + 10, 15, 12, 5, INK); pill(P, px + 9, py + 11, 13, 10, 4, '#f3ead6');
    P(px + 11, py + 14, 3, 4, INK); P(px + 17, py + 14, 3, 4, INK); P(px + 12, py + 20, 7, 2, '#cdbf9f'); pill(P, px + 20, py + 20, 9, 4, 2, INK); P(px + 21, py + 21, 7, 2, '#f3ead6');
    return;
  }
  if (kind === 'moss') for (const [i, j, c] of [[6, 14, '#e8604f'], [17, 9, '#b88cff']]) {
    P(px + i + 3, py + j + 6, 5, 9, INK); P(px + i + 4, py + j + 6, 3, 8, '#fff3dc'); pill(P, px + i - 1, py + j, 13, 8, 4, INK); pill(P, px + i, py + j + 1, 11, 6, 3, c); P(px + i + 2, py + j + 2, 2, 2, '#fff'); P(px + i + 7, py + j + 3, 2, 2, '#fff');
  }
  else if (kind === 'crystal') for (const [i, tall, c] of [[6, 13, '#7fe0ff'], [13, 20, '#c79bff'], [21, 11, '#7fe0ff']]) {
    P(px + i - 1, py + 26 - tall, 8, tall, INK); P(px + i + 1, py + 23 - tall, 4, 4, INK); P(px + i, py + 27 - tall, 6, tall - 2, c); P(px + i + 2, py + 25 - tall, 2, 3, c); P(px + i + 1, py + 28 - tall, 2, tall - 6, '#fff');
  }
  else { oval(P, px + 16, py + 17, 13, 9, INK); oval(P, px + 16, py + 17, 11, 7, '#e8432c'); oval(P, px + 15, py + 17, 8, 5, '#ff8a2c'); oval(P, px + 14, py + 16, 4, 2, '#ffe066'); }
}

/** Nền của một tầng: { plan, look, picture, torches }. */
export function paintCave(plan, floor) {
  const look = LOOKS[floor - 1];
  const picture = document.createElement('canvas');
  [picture.width, picture.height] = [CAVE.w * FINE, CAVE.h * FINE];
  const P = brush(picture.getContext('2d'));
  const torches = [];
  for (let y = 0; y < CAVE.h; y++) for (let x = 0; x < CAVE.w; x++) {
    if (isOpen(plan, x, y)) continue;
    paintRock(P, plan, look, x, y);
    if (!isOpen(plan, x, y + 1)) continue;
    paintWall(P, look, x, y);
    if (luck(x, y, 40) > 0.72 && !torches.some((t) => Math.abs(t.x - x) + Math.abs(t.y - y) < 3)) torches.push({ x, y });
  }
  for (let y = 0; y < CAVE.h; y++) for (let x = 0; x < CAVE.w; x++) if (isOpen(plan, x, y)) paintFloor(P, plan, look, x, y);
  plan.ends.forEach((end, i) => paintGrowth(P, look.grow, end.x, end.y, i));
  for (const { x, y } of torches) { const [px, py] = [x * FINE + 16, y * FINE + 16]; P(px - 3, py, 6, 13, INK); P(px - 2, py + 1, 4, 11, '#cf9560'); P(px - 5, py - 1, 10, 3, INK); }
  // Cầu thang ở cửa tầng.
  const [sx, sy] = [plan.start.x * FINE, plan.start.y * FINE];
  for (let i = 0; i < 4; i++) { P(sx + 5, sy + 4 + i * 6, 22, 6, INK); P(sx + 6, sy + 5 + i * 6, 20, 4, tone('#b9b2a2', i * 0.12 - 0.2)); }
  return { plan, look, picture, torches };
}

/** Con rồng canh rương, thấy được từ xa. */
function paintBoss(R, x, y, time, still) {
  const up = still ? 0 : Math.round(Math.sin(time * 3) * 2) / 2;
  const B = (a, b, w, h, c) => R(x + a / 2, y + b / 2 - 3, w / 2, h / 2, c);
  const [edge, skin, light] = ['#3a0c22', '#c43a5e', '#ff9a6b'];
  R(x + 1, y + 13, 14, 2, 'rgba(0,0,0,.35)');
  for (const s of [0, 1]) { const at = (a, w) => (s ? 32 - a - w : a); B(at(-5, 12), 6 - up * 2, 12, 12, edge); B(at(-3, 9), 8 - up * 2, 9, 8, light); B(at(-3, 3), 14 - up * 2, 3, 6, edge); }
  B(6, 12, 20, 22, edge); B(8, 14, 16, 18, skin); B(11, 22, 10, 9, '#ffd98a'); B(11, 25, 10, 1, '#c9822c'); B(11, 28, 10, 1, '#c9822c');
  for (const a of [5, 22]) { B(a, -6 + up, 5, 9, edge); B(a + 1, -5 + up, 3, 7, '#ffe08a'); }
  B(5, 1 + up, 22, 17, edge); B(7, 3 + up, 18, 13, skin); B(14, 3 + up, 4, 4, light);
  for (const a of [9, 18]) { B(a, 7 + up, 5, 4, '#fff3a8'); B(a + (a < 12 ? 2 : 1), 8 + up, 2, 3, '#e8212c'); }
  B(10, 12 + up, 12, 3, edge); for (const a of [11, 15, 19]) B(a, 12 + up, 2, 2, '#fff');
}
function paintChest(R, x, y, open, glint) {
  const B = (a, b, w, h, c) => R(x + a / 2, y + b / 2, w / 2, h / 2, c);
  B(4, 25, 24, 4, 'rgba(0,0,0,.3)');
  if (open) {
    B(4, 2, 24, 10, INK); B(6, 4, 20, 7, '#8a4a22'); B(6, 9, 20, 3, '#3a1c10');
    B(4, 12, 24, 16, INK); B(6, 14, 20, 12, '#b8692e'); B(7, 11, 18, 4, '#ffd23f'); B(10, 9, 4, 3, '#fff2a8'); B(17, 9, 5, 3, '#fff2a8');
  } else {
    B(4, 7, 24, 21, INK); B(6, 9, 20, 7, '#d07f3a'); B(6, 9, 20, 2, '#f0a95c'); B(6, 18, 20, 8, '#b8692e'); B(4, 15, 24, 3, INK);
  }
  for (const a of [6, 23]) B(a, open ? 14 : 9, 3, open ? 12 : 17, '#ffd23f');
  B(13, 15, 6, 7, INK); B(14, 16, 4, 5, '#ffd23f');
  if (!open && glint < 1) { const s = glint < 0.5 ? 1 : 0; B(23, 4 - s, 1 + s, 5 + s * 2, '#fff'); B(21 - s, 6, 5 + s * 2, 1 + s, '#fff'); }
}

/**
 * Một khung hình. `cave`: xem paintCave. `scale`: số điểm của màn hình cho một trong 16 điểm của ô. `hero`: { x, y, dir, pose }, `look`: xem townLook.
 * `seen(x, y)`: ô đó đã sáng mấy phần, từ 0 tới 1. `target`: ô vừa chạm. `beaten`: chỗ các con quái đã hạ. `time`: giây.
 * `cam`: góc trên bên trái của màn hình, tính theo ô, xem camOf.
 */
export function drawCave(ctx, { cave, scale, cam, hero, mate, look, seen, target, beaten, opened, time, still }) {
  const { plan, picture, torches, look: { glow } } = cave;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = DARK;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(scale, 0, 0, scale, Math.round(-cam.x * TILE * scale), Math.round(-cam.y * TILE * scale));
  ctx.imageSmoothingEnabled = (scale * TILE) % FINE > 0;
  ctx.drawImage(picture, 0, 0, CAVE.w * TILE, CAVE.h * TILE);
  const R = brush(ctx);
  for (const { x, y } of torches) { // lửa nhảy ba dáng
    const [px, py, n] = [x * TILE + 8, y * TILE + 7, still ? 0 : Math.floor(time * 9 + x * 3 + y) % 3];
    const lean = [0, 0.5, -0.5][n];
    R(px - 2.5, py - 3, 5, 4, '#ff7a2c'); R(px - 1.5 + lean, py - 5 - n / 2, 3, 3 + n / 2, '#ff7a2c'); R(px - 1.5, py - 2.5, 3, 3, '#ffe066'); R(px - 0.5 + lean, py - 4, 1, 2, '#ffe066');
  }
  for (const { x, y } of beaten) { const [px, py] = [x * TILE, y * TILE]; R(px + 4, py + 9, 9, 2, 'rgba(0,0,0,.28)'); R(px + 6, py + 7, 4, 2, 'rgba(0,0,0,.22)'); R(px + 11, py + 5, 1.5, 1.5, '#ffd23f'); R(px + 3, py + 11, 1.5, 1.5, '#ffd23f'); }
  if (target) { const [x, y] = [target.x * TILE, target.y * TILE]; for (const [i, j, w, h] of [[2, 2, 4, 1], [10, 2, 4, 1], [2, 13, 4, 1], [10, 13, 4, 1], [2, 2, 1, 4], [13, 2, 1, 4], [2, 10, 1, 4], [13, 10, 1, 4]]) R(x + i, y + j, w, h, '#fff'); }
  paintChest(R, plan.chest.x * TILE, plan.chest.y * TILE, opened, still ? 2 : (time * 1.4) % 3);
  const guard = plan.foes.at(-1);
  if (guard.boss && beaten.length < plan.foes.length) paintBoss(R, guard.x * TILE, guard.y * TILE, time, still);
  const people = [{ ...hero }, ...(mate ? [{ ...mate, pet: true }] : [])].sort((a, b) => a.y - b.y);
  for (const p of people) {
    if (p.pet) paintMate(ctx, look.mate, p.x * TILE + 3, p.y * TILE + 3, scale, { hop: p.hop, squash: p.squash, left: p.dir === 'left' });
    else paintPlayer(ctx, p.x * TILE, p.y * TILE - 2, look, p.dir, { pose: p.pose, time, scale });
  }
  // Quầng đuốc quanh nhân vật, rồi bóng tối ở những ô chưa tới.
  const [cx, cy] = [hero.x * TILE + 8, hero.y * TILE + 6];
  const reach = TILE * (4.6 + (still ? 0 : Math.sin(time * 5) * 0.06));
  const light = ctx.createRadialGradient(cx, cy, TILE, cx, cy, reach);
  light.addColorStop(0, `rgba(${glow},.10)`);
  light.addColorStop(0.45, 'rgba(14,8,34,.12)');
  light.addColorStop(1, 'rgba(14,8,34,.58)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, CAVE.w * TILE, CAVE.h * TILE);
  for (let y = 0; y < CAVE.h; y++) for (let x = 0; x < CAVE.w; x++) {
    const dark = 1 - seen(x, y);
    if (dark <= 0) continue;
    R(x * TILE, y * TILE, TILE, TILE, dark < 1 ? `rgba(17,11,36,${dark})` : DARK);
    if (dark < 1) continue;
    for (const [i, j, w, h, a, b] of [[0, 0, TILE, 2, 0, -1], [0, TILE - 2, TILE, 2, 0, 1], [0, 0, 2, TILE, -1, 0], [TILE - 2, 0, 2, TILE, 1, 0]]) if (seen(x + a, y + b) > 0.5) R(x * TILE + i, y * TILE + j, w, h, '#2a2050');
  }
}
