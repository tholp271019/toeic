// Hình nhỏ và sân diễn thử của các kỹ năng, dùng ở Tủ đồ, Tiệm, Sưu tập và hộp thoại của một món. Hiệu ứng vẽ ở js/skill-fx.js.
import { fighter, heroFigure } from './boss-arena.js';
import { boxer } from './boss-fx.js';
import { bugArt } from './bosses.js';
import { animate, isCalm } from './motion.js';
import { denseOf, drawSkill, faceOf, fineOf, fliesOf, landOf, lengthOfSkill, peakOf } from './skill-fx.js';
import { h } from './ui.js';

const FACE = 62; // cạnh của hình nhỏ, tính bằng ô
const [W, H] = [140, 84]; // sân diễn thử; chỗ đứng của hai bên khớp với .skill-stage trong css/style.css
const REST = 800; // nghỉ chừng này mili giây rồi diễn lại

const sheet = (w, tall, name, dense = 1) => { const el = h('canvas', { class: name, width: w * dense, height: tall * dense, 'aria-hidden': 'true' }); const pen = el.getContext('2d'); pen.scale(dense, dense); return { el, at: { w, h: tall, pen, box: boxer(pen, dense), power: 2, colors: ['#ffd24a'] } }; };

/** Khung hình đẹp nhất của kỹ năng. */
export function skillPicture({ id }) {
  const face = faceOf(id);
  if (face) { // kỹ năng Huyền thoại có hình nhỏ riêng
    const { el, at } = sheet(FACE * 2, FACE * 2, 'skill-face', denseOf(id));
    face({ ...at, still: true });
    return el;
  }
  const { el, at } = sheet(FACE, FACE, 'skill-face');
  at.box(0, 0, FACE, FACE, '#262d66');
  at.box(0, 50, FACE, 12, '#3a4292');
  drawSkill(id, { ...at, from: [-6, 38], to: [33, 34] }, peakOf(id));
  return el;
}

/** Sân nhỏ: nhân vật của bạn tung kỹ năng `id` vào một con quái, diễn đi diễn lại. Bỏ trống `id` thì là nhát chém. */
export function skillStage(id) {
  const [hero, foe] = [heroFigure(), fighter(bugArt(0))];
  const fine = fineOf(id);
  const { el: canvas, at } = sheet(W * fine, H * fine, 'skill-play', denseOf(id));
  const spots = { ...at, fine, from: [26 * fine, 56 * fine], to: [101 * fine, 57 * fine] };
  const back = fliesOf(id) && sheet(W * fine, H * fine, 'skill-play', denseOf(id)); // lớp nằm sau lưng nhân vật
  const rig = back && hero.el.querySelector('.rig');
  if (back) { spots.back = back.at; spots.hero = [26 * fine, 56 * fine, 27 * fine]; spots.lift = (x, y, size, turn) => { const cqw = 100 / (W * fine); rig.style.cssText = `translate: ${x * cqw}cqw ${y * cqw}cqw; scale: ${size}; rotate: ${turn}deg; transform-origin: 50% 50%`; }; }
  const [long, land] = [lengthOfSkill(id), landOf(id)];
  let begin = null;
  let beat = -1; // đang diễn lần thứ mấy, và đã tới đâu
  animate(canvas, (now) => {
    at.pen.clearRect(0, 0, at.w, at.h);
    back?.at?.pen.clearRect(0, 0, at.w, at.h);
    if (isCalm()) return drawSkill(id, spots, peakOf(id));
    begin ??= now;
    const ms = (now - begin) * 1000;
    const [turn, t] = [Math.floor(ms / (long + REST)), ms % (long + REST)];
    if (t < long) drawSkill(id, spots, t / long);
    const step = turn * 2 + (t >= land ? 1 : 0);
    if (step === beat) return undefined;
    beat = step;
    if (step % 2) foe.act('hit', 520); else if (!back) hero.act('attack', 420);
    return undefined;
  }, { always: true, fast: true });
  return h('div', { class: 'skill-stage', 'data-skin': 'game' }, back && back.el, hero.el, foe.el, canvas);
}
