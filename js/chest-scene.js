// Màn mở rương phủ kín màn hình: rương rơi xuống, rung, bật nắp, rồi từng phần thưởng bay ra và đếm lên. Luôn vẽ kiểu điểm ảnh, kể cả ở phần học.
// Luật của rương nằm trong js/game.js. Phần thưởng được lưu trước khi hiện, nên tắt ngang cũng không mất.
import { party } from './decor.js';
import { pixelIcon } from './pixels.js';
import { openBox } from './progress.js';
import { COINS, button, h, svg, toast } from './ui.js';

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

const bigChest = () => svg('svg', { class: 'chest pixel', viewBox: '0 -30 120 146', 'aria-hidden': 'true', 'shape-rendering': 'crispEdges' },
  svg('g', { class: 'lid-open' }, blocks(LID_OPEN)), svg('g', { class: 'loot' }, blocks(LOOT)), blocks(BODY),
  svg('g', { class: 'lid' }, blocks(LID_SHUT), svg('g', { class: 'crack' }, blocks([[3, 12, 18, 1, LIGHT]])), blocks(LOCK)));

/* ---------- Ánh sáng ---------- */

const GRID = 60; // tia sáng vẽ trên lưới 60 × 60 rồi phóng to
const RAYS = 12;
/** Chùm tia sáng quay chậm sau rương. `moving` là false thì vẽ một lần rồi đứng yên. */
function shine(canvas, moving) {
  Object.assign(canvas, { width: GRID, height: GRID });
  const pen = canvas.getContext('2d');
  const draw = (turn) => {
    const picture = pen.createImageData(GRID, GRID);
    for (let i = 0; i < GRID * GRID; i++) {
      const [x, y] = [(i % GRID) - GRID / 2 + 0.5, Math.floor(i / GRID) - GRID / 2 + 0.5];
      const far = Math.hypot(x, y) / (GRID / 2);
      const lit = Math.floor((Math.atan2(y, x) / Math.PI + turn) * RAYS) % 2;
      const alpha = far > 1 ? 0 : (lit ? 0.62 : 0.2) * (far < 0.5 ? 1 : far < 0.75 ? 0.6 : 0.28);
      picture.data.set([255, 214, 110, alpha * 255], i * 4);
    }
    pen.putImageData(picture, 0, 0);
  };
  draw(2); // cộng 2 vòng để số luôn dương
  if (!moving) return;
  let step = 0;
  const timer = setInterval(() => {
    if (!canvas.isConnected) clearInterval(timer);
    else draw(2 + ((step += 1) % 60) / 60 * (2 / RAYS) * 6);
  }, 110);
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
 * Mở lần lượt các rương trước mắt người học, xong khi họ đóng lại. `ready`: họ vừa bấm Mở nên không hỏi nữa; không thì chờ họ chạm, hoặc để sau.
 * `onopen(box, got)`: gọi khi một rương đã mở và đã lưu.
 */
export function openChests(boxes, { ready = false, onopen } = {}) {
  let press = () => {}; // lần chạm kế tiếp làm gì
  let over = false;
  const touch = () => new Promise((resolve) => { press = resolve; });
  const caption = h('p', { class: 'muted' });
  const title = h('h2');
  const prizes = h('div', { class: 'prizes', 'aria-hidden': 'true' });
  const stage = h('div', { class: 'chest-stage' });
  const news = h('p', { class: 'sr-only', role: 'status' });
  const act = button('Mở rương', null, 'primary act');
  const later = button('Để sau', () => quit(), 'later');
  const dialog = h('dialog', { class: 'chest-scene', 'data-skin': 'game', 'aria-label': 'Mở rương' }, h('header', null, caption, title), prizes, stage, news, h('footer', null, act, later));
  const quit = () => { over = true; dialog.close(); };
  const enter = (step) => { dialog.dataset.step = step; };
  // Đang diễn thì chạm đâu cũng là bỏ qua. Lúc chờ thì chạm vào rương cũng mở.
  dialog.addEventListener('click', ({ target }) => {
    const { step } = dialog.dataset;
    if (target.closest('.act') || (step === 'wait' && target.closest('.chest-stage')) || step === 'shake' || step === 'open') press();
  });

  async function play(box, i) {
    const last = i === boxes.length - 1;
    const glow = h('canvas', { class: 'glow', 'aria-hidden': 'true' });
    dialog.classList.remove('still');
    caption.textContent = boxes.length > 1 ? `Rương ${i + 1} trên ${boxes.length}` : 'Rương thưởng';
    title.textContent = box.title;
    news.textContent = '';
    prizes.replaceChildren();
    stage.replaceChildren(glow, bigChest());
    shine(glow, !calm());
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
    const [got] = await Promise.all([openBox(box.id).catch(() => null), rest(SHAKE)]);
    if (!got) {
      quit();
      toast('Chưa mở được rương. Hãy thử lại.');
      return;
    }
    onopen?.(box, got);
    if (over) return;

    const won = [['gold', got.gold], ['gem', got.gems]].filter(([, n]) => n > 0);
    const cards = won.map(([kind, n]) => h('div', { class: 'prize' }, pixelIcon(kind), h('b', { style: `--len: ${String(n).length + 1}` }, `+${n}`), h('small', null, COINS[kind])));
    prizes.replaceChildren(...cards);
    if (!hurried) stage.append(sparks());
    enter('open');
    party({ host: dialog });
    await rest(LID);
    for (const [k, card] of cards.entries()) {
      card.classList.add('on');
      await countUp(card.querySelector('b'), won[k][1], () => hurried || over);
      await rest(180);
    }
    if (over) return;
    news.textContent = `Bạn được ${won.map(([kind, n]) => `${n} ${COINS[kind]}`).join(' và ')}.`;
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
      for (const [i, box] of boxes.entries()) if (!over) await play(box, i);
      if (!over) quit();
    })();
  });
}
