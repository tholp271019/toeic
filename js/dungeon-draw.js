// Vẽ hang của TOEIC Dungeon theo lối điểm ảnh của thị trấn. Nền mỗi tầng vẽ một lần, 32 điểm một ô; đuốc, rương, nhân vật và bóng tối vẽ lại từng khung.
import { bossSprite } from './bosses.js';
import { TILE, brush, paintMate, paintPlayer } from './town-draw.js';
import { FINE, oval, pill, tone } from './town-paint.js';

const INK = '#1a1230';
const DARK = '#110b24'; // chỗ chưa soi tới
/** Máy quay đi theo nhân vật mà không ra ngoài hang. `w`, `h`: màn hình rộng và cao mấy ô, `plan`: tầng đang đi. */
export function camOf({ x, y }, w, h, plan) {
  const one = (at, view, all) => (view >= all ? (all - view) / 2 : Math.min(all - view, Math.max(0, at + 0.5 - view / 2)));
  return { x: one(x, w, plan.w), y: one(y, h, plan.h) };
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

/** Đồ gắn trên đỉnh tường: mạng nhện, mầm pha lê, khe dung nham, tùy tầng. */
function paintCrag(P, kind, x, y) {
  const [px, py] = [x * FINE, y * FINE];
  if (kind === 'moss') { for (const [i, j, w] of [[5, 7, 12], [14, 13, 11], [8, 19, 9]]) { pill(P, px + i, py + j, w, 6, 3, '#3f7f45'); P(px + i + 2, py + j + 1, w - 6, 2, '#7ccb6a'); } }
  else if (kind === 'crystal') { for (const [i, tall, c] of [[9, 12, '#7fe0ff'], [16, 17, '#c79bff']]) { P(px + i - 1, py + 24 - tall, 7, tall, INK); P(px + i, py + 25 - tall, 5, tall - 2, c); P(px + i + 1, py + 26 - tall, 1, tall - 6, '#fff'); } }
  else for (const [i, j, w, h] of [[6, 10, 9, 3], [13, 12, 3, 7], [14, 17, 10, 3], [21, 12, 3, 6]]) { P(px + i - 1, py + j - 1, w + 2, h + 2, INK); P(px + i, py + j, w, h, '#ff7a2c'); P(px + i, py + j, w, 1, '#ffe066'); }
}
/** Nền phòng rộng: vòng đá cổ khắc dưới sàn. */
function paintHall(P, look, { x, y }) {
  const [cx, cy] = [x * FINE + 16, y * FINE + 16];
  const ring = (r, c) => oval(P, cx, cy, r, Math.round(r * 0.86), c);
  ring(38, tone(look.floor, -0.28)); ring(35, tone(look.floor, 0.12)); ring(27, tone(look.floor, -0.2)); ring(25, tone(look.floor, 0.02)); ring(9, tone(look.floor, -0.28)); ring(7, look.edge); ring(4, tone(look.edge, 0.5));
  for (const [i, j] of [[0, -26], [0, 26], [-30, 0], [30, 0], [-21, -18], [21, -18], [-21, 18], [21, 18]]) { P(cx + i - 3, cy + j - 3, 6, 6, tone(look.floor, -0.35)); P(cx + i - 2, cy + j - 2, 4, 4, look.edge); }
}

/** Nền của một tầng: { plan, look, picture, torches, guards }. `guards`: hình nhỏ của những con canh rương phụ. */
export function paintCave(plan, floor) {
  const look = LOOKS[floor - 1];
  const picture = document.createElement('canvas');
  [picture.width, picture.height] = [plan.w * FINE, plan.h * FINE];
  const P = brush(picture.getContext('2d'));
  const torches = [];
  for (let y = 0; y < plan.h; y++) for (let x = 0; x < plan.w; x++) {
    if (isOpen(plan, x, y)) continue;
    paintRock(P, plan, look, x, y);
    if (!isOpen(plan, x, y + 1)) { if (luck(x, y, 60) > 0.72) paintCrag(P, look.grow, x, y); continue; }
    paintWall(P, look, x, y);
    if (luck(x, y, 40) > 0.72 && !torches.some((t) => Math.abs(t.x - x) + Math.abs(t.y - y) < 3)) torches.push({ x, y });
  }
  for (let y = 0; y < plan.h; y++) for (let x = 0; x < plan.w; x++) if (isOpen(plan, x, y)) paintFloor(P, plan, look, x, y);
  for (const room of plan.rooms) paintHall(P, look, room);
  plan.ends.forEach((end, i) => paintGrowth(P, look.grow, end.x, end.y, i));
  for (const { x, y } of torches) { const [px, py] = [x * FINE + 16, y * FINE + 16]; P(px - 3, py, 6, 13, INK); P(px - 2, py + 1, 4, 11, '#cf9560'); P(px - 5, py - 1, 10, 3, INK); }
  // Cầu thang ở cửa tầng.
  const [sx, sy] = [plan.start.x * FINE, plan.start.y * FINE];
  for (let i = 0; i < 4; i++) { P(sx + 5, sy + 4 + i * 6, 22, 6, INK); P(sx + 6, sy + 5 + i * 6, 20, 4, tone('#b9b2a2', i * 0.12 - 0.2)); }
  const guards = plan.sides.map(({ guard, mimic }) => guard && !mimic && bossSprite(guard));
  return { plan, look, picture, torches, guards };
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
/** Màu rương: thân, mặt trên, viền sáng của nắp, và đai. Rương lớn, rương phụ có quái canh, rương phụ thường. */
const BOXES = { big: ['#b8692e', '#d07f3a', '#f0a95c', '#ffd23f'], held: ['#7a4fb0', '#9a6fd6', '#c9a6f5', '#ffd23f'], free: ['#6f7a8c', '#8c98ab', '#b9c4d4', '#e8eef7'] };
function paintChest(R, x, y, open, glint, [body, lid, shine, band] = BOXES.big) {
  const B = (a, b, w, h, c) => R(x + a / 2, y + b / 2, w / 2, h / 2, c);
  B(4, 25, 24, 4, 'rgba(0,0,0,.3)');
  if (open) {
    B(4, 2, 24, 10, INK); B(6, 4, 20, 7, '#8a4a22'); B(6, 9, 20, 3, '#3a1c10');
    B(4, 12, 24, 16, INK); B(6, 14, 20, 12, body); B(7, 11, 18, 4, '#ffd23f'); B(10, 9, 4, 3, '#fff2a8'); B(17, 9, 5, 3, '#fff2a8');
  } else {
    B(4, 7, 24, 21, INK); B(6, 9, 20, 7, lid); B(6, 9, 20, 2, shine); B(6, 18, 20, 8, body); B(4, 15, 24, 3, INK);
  }
  for (const a of [6, 23]) B(a, open ? 14 : 9, 3, open ? 12 : 17, band);
  B(13, 15, 6, 7, INK); B(14, 16, 4, 5, band);
  if (!open && glint < 1) { const s = glint < 0.5 ? 1 : 0; B(23, 4 - s, 1 + s, 5 + s * 2, '#fff'); B(21 - s, 6, 5 + s * 2, 1 + s, '#fff'); }
}

/** Bản đồ nhỏ ở góc: chỉ hiện những chỗ đã thấy. */
function paintChart(ctx, { plan, scale, seen, hero, boxes, free, opened }) {
  const one = Math.max(2, Math.round(scale * 0.95));
  const [left, top] = [ctx.canvas.width - plan.w * one - one * 3, one * 3];
  ctx.setTransform(1, 0, 0, 1, left, top);
  const R = brush(ctx);
  R(-one, -one, (plan.w + 2) * one, (plan.h + 2) * one, 'rgba(10,6,26,.72)');
  const dot = ({ x, y }, c) => seen(x, y) > 0.5 && R(x * one, y * one, one, one, c);
  for (let y = 0; y < plan.h; y++) for (let x = 0; x < plan.w; x++) if (isOpen(plan, x, y)) dot({ x, y }, '#7d76a8');
  plan.sides.forEach((side, i) => { dot(side, boxes.includes(i) ? '#4b4570' : side.guard ? '#d9a8ff' : '#e8eef7'); if (side.guard && !side.mimic && !free.includes(i)) dot(side.at, '#ff5a5a'); });
  dot(plan.chest, opened ? '#4b4570' : '#ffd23f');
  R(Math.round(hero.x) * one - one / 2, Math.round(hero.y) * one - one / 2, one * 2, one * 2, '#5df08a');
}

/**
 * Một khung hình. `cave`: xem paintCave. `scale`: số điểm của màn hình cho một trong 16 điểm của ô. `hero`: { x, y, dir, pose }, `look`: xem townLook.
 * `seen(x, y)`: ô đó đã sáng mấy phần, từ 0 tới 1. `target`: ô vừa chạm. `beaten`: chỗ các con quái đã hạ. `time`: giây.
 * `free`, `boxes`: số thứ tự các rương phụ đã hạ quái canh và đã mở.
 * `cam`: góc trên bên trái của màn hình, tính theo ô, xem camOf.
 */
export function drawCave(ctx, { cave, scale, cam, hero, mate, look, seen, target, beaten, free, boxes, opened, time, still }) {
  const { plan, picture, torches, guards, look: { glow } } = cave;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = DARK;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(scale, 0, 0, scale, Math.round(-cam.x * TILE * scale), Math.round(-cam.y * TILE * scale));
  ctx.imageSmoothingEnabled = (scale * TILE) % FINE > 0;
  ctx.drawImage(picture, 0, 0, plan.w * TILE, plan.h * TILE);
  const R = brush(ctx);
  for (const { x, y } of torches) { // lửa nhảy ba dáng
    const [px, py, n] = [x * TILE + 8, y * TILE + 7, still ? 0 : Math.floor(time * 9 + x * 3 + y) % 3];
    const lean = [0, 0.5, -0.5][n];
    R(px - 2.5, py - 3, 5, 4, '#ff7a2c'); R(px - 1.5 + lean, py - 5 - n / 2, 3, 3 + n / 2, '#ff7a2c'); R(px - 1.5, py - 2.5, 3, 3, '#ffe066'); R(px - 0.5 + lean, py - 4, 1, 2, '#ffe066');
  }
  for (const { x, y } of [...beaten, ...free.filter((i) => !plan.sides[i].mimic).map((i) => plan.sides[i].at)]) { const [px, py] = [x * TILE, y * TILE]; R(px + 4, py + 9, 9, 2, 'rgba(0,0,0,.28)'); R(px + 6, py + 7, 4, 2, 'rgba(0,0,0,.22)'); R(px + 11, py + 5, 1.5, 1.5, '#ffd23f'); R(px + 3, py + 11, 1.5, 1.5, '#ffd23f'); }
  if (target) { const [x, y] = [target.x * TILE, target.y * TILE]; for (const [i, j, w, h] of [[2, 2, 4, 1], [10, 2, 4, 1], [2, 13, 4, 1], [10, 13, 4, 1], [2, 2, 1, 4], [13, 2, 1, 4], [2, 10, 1, 4], [13, 10, 1, 4]]) R(x + i, y + j, w, h, '#fff'); }
  paintChest(R, plan.chest.x * TILE, plan.chest.y * TILE, opened, still ? 2 : (time * 1.4) % 3);
  plan.sides.forEach(({ x, y, at, guard }, i) => {
    paintChest(R, x * TILE, y * TILE, boxes.includes(i), still ? 2 : (time * 1.4 + i * 0.7) % 3, guard ? BOXES.held : BOXES.free);
    const sprite = !free.includes(i) && guards[i];
    if (!sprite) return;
    const hop = still ? 0 : Math.abs(Math.sin(time * 2.6 + i)) * 1.5;
    R(at.x * TILE + 3, at.y * TILE + 13, 10, 2, 'rgba(0,0,0,.35)');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, at.x * TILE - 1, at.y * TILE - 2.5 - hop, 18, 17.4);
  });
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
  ctx.fillRect(0, 0, plan.w * TILE, plan.h * TILE);
  for (let y = 0; y < plan.h; y++) for (let x = 0; x < plan.w; x++) {
    const dark = 1 - seen(x, y);
    if (dark <= 0) continue;
    R(x * TILE, y * TILE, TILE, TILE, dark < 1 ? `rgba(17,11,36,${dark})` : DARK);
    if (dark < 1) continue;
    for (const [i, j, w, h, a, b] of [[0, 0, TILE, 2, 0, -1], [0, TILE - 2, TILE, 2, 0, 1], [0, 0, 2, TILE, -1, 0], [TILE - 2, 0, 2, TILE, 1, 0]]) if (seen(x + a, y + b) > 0.5) R(x * TILE + i, y * TILE + j, w, h, '#2a2050');
  }
  paintChart(ctx, { plan, scale, seen, hero, boxes, free, opened });
}
