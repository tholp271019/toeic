// Màn mở rương phủ kín màn hình: rương rơi xuống, rung, bật nắp, rồi từng phần thưởng bay ra. Luôn vẽ kiểu điểm ảnh, kể cả ở phần học. Quay thưởng ở js/view-me.js cũng dùng màn này.
// Luật của rương nằm trong js/game.js. Phần thưởng được lưu trước khi hiện, nên tắt ngang cũng không mất.
import { party } from './decor.js';
import { drawAir } from './effects.js';
import { PERFECT, PERFECT_SET } from './gear.js';
import { animate } from './motion.js';
import { pixelIcon } from './pixels.js';
import { openBox } from './progress.js';
import { play as sound, silence } from './sfx.js';
import { brush } from './town-draw.js';
import { COINS, button, h, svg, toast } from './ui.js';
import { perfectCards } from './view-thing.js';

const SHAKE = 1000; // mili giây, khớp với css/style.css
const LID = 380; // nắp bật lên bao lâu thì phần thưởng đầu tiên bay ra
const COUNT = 650; // một con số đếm lên trong bao lâu
const GUARD = 300; // vừa chạm để bỏ qua thì chưa nhận ngay, tránh chạm đúp làm đóng luôn

const nap = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Hình rương: mỗi ô vuông rộng 5 đơn vị của tranh ---------- */

const [DARK, GOLD, SHADE, LIGHT] = ['#0c0e1f', '#ffc93c', '#dd9a1c', '#fff1b0'];
const blocks = (list) => list.map(([x, y, w, h, fill]) => svg('rect', { x: x * 5, y: y * 5, width: w * 5, height: h * 5, fill }));
const strap = (x, y, h) => [[x, y, 2, h, GOLD], [x + 2, y, 1, h, SHADE]];
const coin = (x, y) => [[x, y, 4, 4, DARK], [x + 1, y - 1, 2, 1, DARK], [x + 1, y, 2, 3, GOLD], [x + 1, y, 1, 1, LIGHT]];
const BODY = [[2, 11, 20, 11, DARK], [3, 12, 18, 9, '#b86a32'], [3, 18, 18, 3, '#8f4e22'], [3, 12, 18, 1, '#4a2510'], ...strap(5, 13, 8), ...strap(16, 13, 8)];
const LID_SHUT = [[4, 3, 16, 1, DARK], [2, 4, 20, 9, DARK], [4, 4, 16, 1, '#e59a58'], [3, 5, 18, 5, '#cd7c3d'], [3, 10, 18, 2, '#a55c29'], ...strap(5, 4, 8), ...strap(16, 4, 8)];
const LOCK = [[9, 9, 6, 6, DARK], [10, 10, 4, 4, GOLD], [11, 11, 2, 2, '#7a4a00']];
// Nắp đã lật ra sau: nhìn thấy mặt trong tối của nắp, viền gỗ và hai nẹp vàng.
const LID_OPEN = [[4, -5, 16, 1, DARK], [2, -4, 20, 16, DARK], [4, -4, 16, 1, '#e59a58'], [3, -3, 18, 14, '#a55c29'], ...strap(5, -4, 2), ...strap(16, -4, 2), [4, -2, 16, 13, '#4a2510'], [4, -2, 16, 3, '#2f1608'], [5, -2, 2, 13, '#7a4a14'], [17, -2, 2, 13, '#7a4a14'], [3, 9, 18, 3, LIGHT]];
const LOOT = [...coin(3, 8), ...coin(17, 8), ...coin(6, 7), ...coin(14, 7), [9, 5, 6, 7, DARK], [10, 4, 4, 1, DARK], [10, 5, 4, 3, '#8fe0f7'], [11, 8, 2, 2, '#2f9cc2'], [10, 8, 1, 1, '#2f9cc2'], [13, 8, 1, 1, '#2f9cc2'], [10, 5, 1, 1, '#ffffff']];

/** Rương đóng, cỡ nhỏ, cho các danh sách trong phần trò chơi. */
export const pixelChest = () => svg('svg', { class: 'chest pixel', viewBox: '0 0 120 116', 'aria-hidden': 'true' }, blocks([...BODY, ...LID_SHUT, ...LOCK]));

// Rương quay thưởng: cùng hình, gỗ đổi sang tím.
const VIOLET = { '#b86a32': '#6a4fc0', '#8f4e22': '#4b3596', '#4a2510': '#281a5c', '#e59a58': '#b49cf5', '#cd7c3d': '#8465dc', '#a55c29': '#5c42ad', '#2f1608': '#170e3a', '#7a4a14': '#4b3596' };
// Rương của mốc 990 điểm: xanh đêm, viền trắng vàng.
const NAVY = { '#b86a32': '#2f3f9c', '#8f4e22': '#22307c', '#4a2510': '#131b4d', '#e59a58': '#fff3b8', '#cd7c3d': '#4457c4', '#a55c29': '#2b3988', '#2f1608': '#0b1034', '#7a4a14': '#22307c' };
const dyed = (colors) => (list) => list.map(([x, y, w, h, fill]) => [x, y, w, h, colors[fill] ?? fill]);
const violet = dyed(VIOLET);

const bigChest = (dye) => svg('svg', { class: 'chest pixel', viewBox: '0 -30 120 146', 'aria-hidden': 'true', 'shape-rendering': 'crispEdges' },
  svg('g', { class: 'lid-open' }, blocks(dye(LID_OPEN))), svg('g', { class: 'loot' }, blocks(LOOT)), blocks(dye(BODY)),
  svg('g', { class: 'lid' }, blocks(dye(LID_SHUT)), svg('g', { class: 'crack' }, blocks([[3, 12, 18, 1, LIGHT]])), blocks(LOCK)));
/** Rương quay thưởng đang đóng, cho trang Quay thưởng. */
export const giftChest = () => svg('svg', { class: 'chest pixel', viewBox: '0 0 120 116', 'aria-hidden': 'true' }, blocks(violet([...BODY, ...LID_SHUT, ...LOCK])));

/* ---------- Ánh sáng ---------- */

const GRID = 60; // tia sáng vẽ trên lưới 60 × 60 rồi phóng to
const RAYS = 12;
const SUN = [255, 214, 110];
/** Mỗi tia một màu, chỉ dùng khi quay được món huyền thoại. */
export const RAINBOW = [[255, 107, 125], [255, 171, 92], [255, 216, 77], [111, 220, 140], [110, 190, 255], [208, 146, 255]];
/** Chùm tia sáng quay chậm sau rương, và sau người thắng trận boss. `moving` là false thì vẽ một lần rồi đứng yên. Trả về hàm đổi màu ánh sáng. */
export function shine(canvas, moving) {
  let color = SUN;
  let at = 2; // cộng 2 vòng để số luôn dương
  Object.assign(canvas, { width: GRID, height: GRID });
  const pen = canvas.getContext('2d');
  const draw = () => {
    const picture = pen.createImageData(GRID, GRID);
    for (let i = 0; i < GRID * GRID; i++) {
      const [x, y] = [(i % GRID) - GRID / 2 + 0.5, Math.floor(i / GRID) - GRID / 2 + 0.5];
      const far = Math.hypot(x, y) / (GRID / 2);
      const ray = Math.floor((Math.atan2(y, x) / Math.PI + at) * RAYS);
      const lit = ray % 2;
      const alpha = far > 1 ? 0 : (lit ? 0.62 : 0.2) * (far < 0.5 ? 1 : far < 0.75 ? 0.6 : 0.28);
      picture.data.set([...(color === RAINBOW ? RAINBOW[Math.floor(ray / 2) % 6] : color), alpha * 255], i * 4);
    }
    pen.putImageData(picture, 0, 0);
  };
  draw();
  let step = 0;
  const timer = moving && setInterval(() => {
    if (!canvas.isConnected) return clearInterval(timer);
    at = 2 + ((step += 1) % 60) / 60 * (2 / RAYS) * 6;
    draw();
  }, 110);
  return (next) => { color = next; draw(); };
}

/** Pháo hoa sau lưng rương của mốc 990 điểm, vẽ to từng điểm ảnh. */
function fireworks() {
  const [w, h2] = [Math.ceil(innerWidth / 3), Math.ceil(innerHeight / 3)];
  const el = h('canvas', { class: 'fireworks', 'aria-hidden': 'true', width: w, height: h2 });
  const pen = el.getContext('2d');
  return animate(el, (t) => { pen.clearRect(0, 0, w, h2); drawAir(brush(pen), 'firework', t, { x: 0, y: 0 }, w, h2); }, { always: true, fast: true });
}

const SPARKS = 20;
/** Các mảnh vuông bắn ra từ miệng rương. */
const sparks = () => h('div', { class: 'sparks', 'aria-hidden': 'true' }, Array.from({ length: SPARKS }, (_, i) => {
  const angle = Math.PI * (1.08 + (0.84 * i) / (SPARKS - 1)); // nửa vòng phía trên
  const far = 120 + ((i * 47) % 90);
  return h('i', { style: `--x: ${Math.round(Math.cos(angle) * far)}px; --y: ${Math.round(Math.sin(angle) * far)}px; --size: ${6 + (i % 3) * 3}px; animation-delay: ${(i % 4) * 30}ms` });
}));

/* ---------- Diễn biến ---------- */

/** Đếm từ 0 lên `n`. `hurry()` trả về true thì nhảy tới số cuối. */
const countUp = (el, n, hurry) => new Promise((resolve) => {
  const begin = performance.now();
  const step = (now) => {
    const part = hurry() ? 1 : Math.min(1, Math.max(0, now - begin) / COUNT);
    el.textContent = `+${Math.max(1, Math.round(n * part))}`;
    if (part < 1 && el.isConnected) requestAnimationFrame(step);
    else resolve();
  };
  step(begin);
});

/**
 * Diễn lần lượt các rương trong `entries` trước mắt người học, xong khi họ đóng lại. `ready`: họ vừa bấm Mở nên không hỏi nữa; không thì chờ họ chạm, hoặc để sau.
 * Mỗi rương: `caption`, `title`, `gift` (rương quay thưởng), `many` (nhiều món, xếp thành lưới), `mixed` (vàng, vé ở hàng trên, các món xếp lưới bên dưới), `grand` (rương của mốc 990 điểm: có cả huy hiệu và bộ đồ, nằm ở hàng riêng, có pháo hoa), và `open()` để mở rồi lưu.
 * `open()` trả về { cards: [{ el, count, cheer }], say, light, title }: các thẻ phần thưởng (`count`: số đếm lên trong thẻ, `cheer`: ra kèm tiếng nhạc mừng), câu đọc cho trình đọc màn hình, màu ánh sáng, tên mới của màn khi có món đặc biệt. Trả về null là hỏng.
 */
export function playChests(entries, { ready = false, label = 'Mở rương' } = {}) {
  let press = () => {}; // lần chạm kế tiếp làm gì
  let over = false;
  const touch = () => new Promise((resolve) => { press = resolve; });
  const caption = h('p', { class: 'muted' });
  const title = h('h2');
  const prizes = h('div', { class: 'prizes' });
  const stage = h('div', { class: 'chest-stage' });
  const news = h('p', { class: 'sr-only', role: 'status' });
  const act = button('Mở rương', null, 'primary act');
  const later = button('Để sau', () => quit(), 'later');
  const dialog = h('dialog', { class: 'chest-scene', 'data-skin': 'game', 'aria-label': label }, h('header', null, caption, title), prizes, stage, news, h('footer', null, act, later));
  const quit = () => { over = true; dialog.close(); };
  const enter = (step) => { dialog.dataset.step = step; };
  // Đang diễn thì chạm đâu cũng là bỏ qua. Lúc chờ thì chạm vào rương cũng mở.
  dialog.addEventListener('click', ({ target }) => {
    const { step } = dialog.dataset;
    if (target.closest('.act') || (step === 'wait' && target.closest('.chest-stage')) || step === 'shake' || step === 'open') press();
  });

  async function play(entry, i) {
    const last = i === entries.length - 1;
    const glow = h('canvas', { class: 'glow', 'aria-hidden': 'true' });
    dialog.classList.remove('still', 'lucky');
    dialog.classList.toggle('many', Boolean(entry.many));
    dialog.classList.toggle('grand', Boolean(entry.grand));
    dialog.classList.toggle('mixed', Boolean(entry.mixed));
    caption.textContent = entry.caption;
    title.textContent = entry.title;
    news.textContent = '';
    prizes.replaceChildren();
    stage.replaceChildren(glow, bigChest(entry.gift ? violet : entry.grand ? dyed(NAVY) : (list) => list));
    dialog.querySelector('.fireworks')?.remove();
    const relight = shine(glow, !calm());
    if (!ready) {
      enter('wait');
      await touch();
      if (over) return;
    }
    ready = true; // các rương sau thì mở luôn

    let hurried = calm();
    const skip = touch().then(() => { hurried = true; dialog.classList.add('still'); });
    const rest = (ms) => (hurried ? undefined : Promise.race([nap(ms), skip]));
    act.textContent = 'Bỏ qua';
    enter('shake');
    if (!hurried) sound('shake');
    const opening = entry.open().catch((err) => { console.error(err); return null; });
    opening.then((made) => made?.light && relight(made.light)); // màu ánh sáng lộ ra từ lúc rương còn rung
    const [made] = await Promise.all([opening, rest(SHAKE)]);
    if (!made) {
      quit();
      toast('Chưa mở được rương. Hãy thử lại.');
      return;
    }
    if (over) return;

    const { cards, say } = made;
    if (made.title) { title.textContent = made.title; dialog.classList.add('lucky'); }
    prizes.replaceChildren(...cards.map(({ el }) => el));
    if (!hurried) stage.append(sparks());
    if (entry.grand) dialog.prepend(fireworks());
    enter('open');
    silence();
    sound('open');
    party({ host: dialog });
    await rest(LID);
    for (const { el, count, cheer } of cards) {
      el.classList.add('on');
      if (count) await countUp(el.querySelector('b'), count, () => hurried || over);
      if (!hurried && !over) sound(cheer ? 'medal' : 'coin');
      await rest(entry.many ? 120 : 180);
    }
    if (over) return;
    news.textContent = say;
    act.textContent = last ? 'Nhận' : 'Mở rương tiếp theo';
    enter('done');
    act.focus({ preventScroll: true });
    const since = performance.now();
    do await touch(); while (!over && performance.now() - since < GUARD);
  }

  return new Promise((resolve) => {
    addEventListener('hashchange', quit, { once: true }); // sang trang khác, ví dụ vuốt để quay lại, thì không đứng chắn nữa
    dialog.addEventListener('close', () => {
      over = true;
      press();
      removeEventListener('hashchange', quit);
      dialog.remove();
      resolve();
    });
    document.body.append(dialog);
    dialog.showModal();
    (async () => {
      for (const [i, entry] of entries.entries()) if (!over) await play(entry, i);
      if (!over) quit();
    })();
  });
}

/** Mở các rương thưởng. `onopen(box, got)`: gọi khi một rương đã mở và đã lưu. */
export const openChests = (boxes, { ready, onopen } = {}) => playChests(boxes.map((box, i) => ({
  caption: boxes.length > 1 ? `Rương ${i + 1} trên ${boxes.length}` : 'Rương thưởng', title: box.title, grand: Boolean(box.set || box.legend),
  async open() {
    const got = await openBox(box.id);
    if (!got) return null;
    onopen?.(box, got);
    const won = [['gold', got.gold], ['gem', got.gems], ['ticket', got.tickets]].filter(([, n]) => n > 0);
    return {
      cards: [...won.map(([kind, n]) => ({ count: n, el: h('div', { class: 'prize' }, pixelIcon(kind), h('b', { style: `--len: ${String(n).length + 1}` }, `+${n}`), h('small', null, COINS[kind])) })), ...(got.set ? perfectCards().map((el) => ({ el, cheer: true })) : [])],
      say: `Bạn được ${[...won.map(([kind, n]) => `${n} ${COINS[kind]}`), ...(got.set ? [`huy hiệu Điểm tuyệt đối`, `cả bộ ${PERFECT_SET.title} gồm ${PERFECT.map((thing) => thing.title).join(', ')}`] : [])].join(', ')}.`,
      ...(got.set && { title: '990 điểm tuyệt đối!', light: RAINBOW }),
    };
  },
})), { ready });
