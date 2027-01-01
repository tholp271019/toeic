// Cảnh quay chiêu cuối: khung sân mở ra cả màn hình, máy quay lùi xa cho thấy trọn thế trận, đòn trúng thì rung, rồi máy quay lướt về đúng chỗ cũ. Nhân vật bay lên theo lời `lift` của js/skill-sword.js.
// Dùng chung cho trận boss và sân săn quái. Ở đây chỉ diễn: máu và tim do sân đấu tự đổi trong `land`. Máy bật Giảm chuyển động thì nơi gọi không dùng cảnh này.
import { CELL, chance } from './boss-fx.js';
import { silence } from './sfx.js';
import { STINGS } from './skill-sword.js';
import { landOf, lengthOfSkill, useSkill } from './skill-fx.js';
import { h } from './ui.js';

export const ZOOM = 1.6; // lùi xa thì mọi thứ nhỏ đi chừng ấy lần
const GROUND = 0.76; // mặt sân nằm ở đâu trên màn hình lúc lùi xa
const EDGE = 0.1; // cảnh nền rộng hơn màn hình mỗi phía, để lúc rung không hở mép
const [OUT, BACK, HOLD] = [560, 460, 350]; // lùi ra, lướt về, và lúc đầu chạm chưa tính là bỏ qua (mili giây)

/** Ống kính: `floor` là đáy sân đấu trên màn hình rộng `w`, cao `h`. `place`: một điểm của sân nằm ở đâu lúc lùi xa. `near`: phép biến hình đưa cảnh lùi xa về khớp với sân. */
export function lensOf({ w, h: tall, floor }) {
  const [x, y] = [w / 2, tall * GROUND];
  return { pivot: [x, y], place: ([a, b]) => [x + (a - x) / ZOOM, y + (b - floor) / ZOOM], near: `translate(0px, ${floor - y}px) scale(${ZOOM})`, far: `translate(0px, ${y - floor}px) scale(${1 / ZOOM})` };
}

const HILLS = [['#2a316f', 34, 0.021, 1.3], ['#222860', 20, 0.034, 4.1]]; // màu, cao, độ dày của đỉnh, lệch
/** Cảnh nền lúc lùi xa: trời sao, trăng, hai dãy núi, mặt sân nối tiếp mặt sân của trận đấu. `ground`: mặt đất ở ô thứ mấy. */
function world(w, tall, ground) {
  const canvas = h('canvas', { width: w, height: tall });
  const pen = canvas.getContext('2d');
  let last;
  const box = (x, y, a, b, color) => { if (color !== last) pen.fillStyle = last = color; pen.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
  const sky = ['#0b0e2c', '#10143a', '#161b49', '#1c2257', '#232a66', '#2b3375', '#343d87'];
  sky.forEach((color, i) => box(0, (ground * i) / sky.length, w, ground / sky.length + 1, color));
  for (let i = 0; i < 90; i++) { const size = i % 9 ? 1 : 2; box(chance(i, 2) * w, chance(i, 3) * ground * 0.8, size, size, i % 4 ? '#aab4e0' : '#ffe08a'); }
  const [mx, my] = [w * 0.78, ground * 0.24];
  for (let row = -11; row <= 11; row++) { const half = Math.sqrt(121 - row * row); box(mx - half, my + row, half * 2, 1, '#fff3c4'); }
  for (const [x, y, r] of [[-4, -3, 3], [3, 4, 2], [5, -5, 2]]) box(mx + x, my + y, r, r, '#e6cf8f');
  for (const [color, high, thick, off] of HILLS) for (let x = 0; x < w; x += 2) { const up = high * (0.62 + 0.38 * Math.sin(x * thick + off) + 0.16 * Math.sin(x * thick * 3.1 + off * 2)); box(x, ground - up, 2, up, color); }
  box(0, ground, w, tall - ground, '#3a4292');
  [['#6d78d6', 0, 1], ['#4a53ad', 1, 2]].forEach(([color, y, b]) => box(0, ground + y, w, b, color));
  [[8, '#343b86'], [16, '#2d3478'], [27, '#262c69'], [42, '#1f245a'], [62, '#181c4a']].forEach(([y, color]) => box(0, ground + y, w, tall, color)); // xa dần thì tối dần
  for (let i = -14; i <= 14; i++) for (let y = 3; ground + y < tall; y += 3) box(w / 2 + i * (9 + y * 0.34), ground + y, 1, i ? 2 : 3, '#ffffff16'); // đường kẻ sân tỏa về phía người xem
  return canvas;
}

/**
 * Quay cảnh chiêu cuối `move`. `arena`: cả khung sân, `field`: mặt sân, `hero`, `foe`: hai nhân vật đang đứng trên sân, `twins`: [nhân vật, quái] vẽ riêng cho cảnh này.
 * `name`: tên chiêu, `text`: số sát thương, `power`: chuỗi đúng, `won`: đòn này hạ gục. `land`: gọi một lần lúc đòn trúng.
 * Trả về Promise, xong khi máy quay đã về chỗ cũ. Chạm hoặc bấm phím để bỏ qua.
 */
export function finale({ arena, field, hero, foe, twins: [me, it], move, name, text, power, won, land }) {
  const [w, tall] = [innerWidth, innerHeight];
  const [frame, ground] = [arena.getBoundingClientRect(), field.getBoundingClientRect().bottom];
  const lens = lensOf({ w, h: tall, floor: ground });
  const pivot = `${lens.pivot[0]}px ${lens.pivot[1]}px`;
  const spot = (box, dx, dy) => lens.place([box.x + box.width * (0.5 + dx), box.y + box.height * (0.5 + dy)]);
  const [mine, its] = [hero.getBoundingClientRect(), foe.getBoundingClientRect()];
  const stand = (el, box) => { el.style.cssText += `; position: absolute; left: ${box.x}px; top: ${box.y}px; width: ${box.width}px`; return el; };
  const [edgeX, edgeY] = [Math.round(w * EDGE), Math.round(tall * EDGE)];
  const scenery = world(Math.ceil((w + edgeX * 2) / CELL), Math.ceil((tall + edgeY * 2) / CELL), Math.round((lens.place([0, ground - 34])[1] + edgeY) / CELL));
  scenery.style.cssText = `position: absolute; left: ${-edgeX}px; top: ${-edgeY}px; width: ${scenery.width * CELL}px`;

  const cast = h('div', { class: 'finale-cast', style: `--foe: ${its.width}px; transform-origin: ${w / 2}px ${ground}px; transform: ${lens.far}` }, stand(me.el, mine), stand(it.el, its));
  const cam = h('div', { class: 'finale-cam', style: `transform-origin: ${pivot}` }, scenery, cast);
  const stage = h('div', { class: 'finale-stage' }, cam);
  const el = h('div', { class: 'finale', 'aria-hidden': 'true' }, stage, h('b', { class: 'finale-name' }, name), h('i', { class: 'finale-bar' }), h('i', { class: 'finale-bar low' }, 'Chạm để bỏ qua'));
  document.body.append(el);

  const [strike, length] = [landOf(move), lengthOfSkill(move) + 150];
  const at = (ms) => ms / length;
  const shut = `inset(${Math.max(0, frame.top)}px 0 ${Math.max(0, tall - frame.bottom)}px 0)`;
  const still = 'translate(0px, 0px) scale(1)';
  cam.animate([
    { transform: lens.near, easing: 'cubic-bezier(.45, 0, .1, 1)' },
    { offset: at(OUT), transform: 'translate(0px, 0px) scale(1.07)', easing: 'ease-in-out' }, // còn trôi thêm một chút cho cảnh không đứng yên
    { offset: at(strike * 0.88), transform: still },
    { offset: at(strike), transform: still, easing: 'ease-out' },
    { offset: at(strike + 90), transform: 'translate(0px, 0px) scale(1.06)', easing: 'ease-in-out' },
    { offset: at(strike + 520), transform: still },
    { offset: at(length - BACK), transform: still, easing: 'cubic-bezier(.6, 0, .2, 1)' },
    { transform: lens.near }], { duration: length, fill: 'both' });
  el.animate([
    { clipPath: shut, opacity: 0, easing: 'cubic-bezier(.45, 0, .1, 1)' }, { offset: at(110), opacity: 1 }, { offset: at(OUT), clipPath: 'inset(0px 0 0px 0)' },
    { offset: at(length - BACK), clipPath: 'inset(0px 0 0px 0)', easing: 'cubic-bezier(.6, 0, .2, 1)' }, { offset: at(length - 110), opacity: 1 }, { clipPath: shut, opacity: 0 }], { duration: length, fill: 'both' });

  const [rig, dark] = [me.el.querySelector('.rig'), me.el.querySelector('.shade')];
  const lift = (x, y, size, turn) => { // `cast` đang thu nhỏ ZOOM lần nên quãng đường phải nhân lên
    rig.style.cssText = `translate: ${x * ZOOM}px ${y * ZOOM}px; scale: ${size}; rotate: ${turn}deg; transform-origin: 50% 50%`;
    dark.style.opacity = Math.max(0, 1 + y / 90);
  };
  useSkill(move, { host: cam, behind: cast, lift, hero: [...spot(mine, 0, 0), mine.height / ZOOM], from: spot(mine, 0.3, 0), to: spot(its, 0, 0.05), floor: spot(its, 0, 0.5)[1], wide: ZOOM, power });

  return new Promise((resolve) => {
    const begin = performance.now();
    let landed = false;
    const hit = () => {
      if (landed) return;
      landed = true;
      land();
      const [x, y] = spot(its, 0, -0.42);
      cam.append(h('b', { class: 'over-fx number', style: `left: ${x}px; top: ${y}px` }, text));
      stage.classList.add('hit');
      if (won) it.rest('beaten');
      it.act('hit', 520);
      timers.push(setTimeout(() => me.rest('cheer'), 800)); // đáp xuống rồi mới ăn mừng
    };
    const close = () => {
      timers.forEach(clearTimeout);
      removeEventListener('hashchange', close);
      document.removeEventListener('keydown', key, true);
      hit();
      el.remove();
      resolve();
    };
    const skip = () => { if (performance.now() - begin < HOLD) return; silence(); close(); };
    const key = (event) => { event.preventDefault(); event.stopPropagation(); if (!event.repeat) skip(); };
    const timers = [setTimeout(hit, strike), setTimeout(close, length), ...STINGS.map((ms) => setTimeout(() => it.act('hit', 420), ms))];
    addEventListener('hashchange', close);
    document.addEventListener('keydown', key, true);
    el.addEventListener('click', skip);
  });
}
