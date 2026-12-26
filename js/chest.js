// Rương thưởng: hình vẽ, dòng "chưa mở" và màn mở rương. Luật nằm trong js/game.js.
import { party } from './decor.js';
import { openBox } from './progress.js';
import * as store from './store.js';
import { amount, button, h, icon, inGame, svg, toast } from './ui.js';

const GOLD = '#ffc93c';
const EDGE = '#8a4b1f';
const path = (d, fill, more = {}) => svg('path', { d, fill, ...more });

const smoothChest = () => svg('svg', { class: 'chest', viewBox: '0 0 120 116', 'aria-hidden': 'true' },
  svg('g', { class: 'rays' }, [-52, -26, 0, 26, 52].map((turn) => path('M-5 0L-13 -62H13L5 0z', '#ffe28a', { transform: `translate(60 58) rotate(${turn})`, opacity: turn % 52 ? 0.55 : 0.8 }))),
  svg('ellipse', { cx: 60, cy: 107, rx: 46, ry: 6, fill: 'rgb(0 0 0 / .18)' }),
  path('M18 58H102V64H18z', '#4a2510'),
  svg('g', { class: 'loot' }, [[36, 57, 8], [52, 52, 9], [70, 53, 9], [85, 58, 7]].map(([cx, cy, r]) => svg('circle', { cx, cy, r, fill: GOLD, stroke: '#a86a00', 'stroke-width': 1.6 })),
    path('M60 35L70 45L60 58L50 45z', '#5fc4f0', { stroke: '#0f6a94', 'stroke-width': 1.6, 'stroke-linejoin': 'round' })),
  path('M16 60H104V98Q104 105 97 105H23Q16 105 16 98z', '#b86a32'), path('M16 60H104V68H16z', '#8f4e22'),
  path('M27 60H39V105H27zM81 60H93V105H81z', GOLD), path('M35 60H39V105H35zM89 60H93V105H89z', '#dd9a1c'),
  path('M16 60H104V98Q104 105 97 105H23Q16 105 16 98z', 'none', { stroke: EDGE, 'stroke-width': 2.4 }),
  svg('g', { class: 'lid' },
    path('M14 60V46Q14 24 36 24H84Q106 24 106 46V60z', '#cd7c3d'), path('M14 60V52H106V60z', '#a55c29'),
    path('M27 60V46Q27 27 36 24H48Q39 28 39 46V60zM81 60V46Q81 28 72 24H84Q93 27 93 46V60z', GOLD),
    path('M14 60V46Q14 24 36 24H84Q106 24 106 46V60z', 'none', { stroke: EDGE, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
    svg('rect', { x: 50, y: 50, width: 20, height: 22, rx: 5, fill: GOLD, stroke: '#a86a00', 'stroke-width': 2 }), path('M60 56a3.400 3.400 0 0 1 1.800 6.300V67h-3.600v-4.700A3.400 3.400 0 0 1 60 56z', '#7a4a00')));

// Bản điểm ảnh: mỗi ô vuông rộng 5 đơn vị của tranh.
const DARK = '#0c0e1f';
const blocks = (list) => list.map(([x, y, w, h, fill]) => svg('rect', { x: x * 5, y: y * 5, width: w * 5, height: h * 5, fill }));
const pixelChest = () => svg('svg', { class: 'chest pixel', viewBox: '0 0 120 116', 'aria-hidden': 'true' },
  svg('g', { class: 'rays' }, blocks([[11, -3, 2, 3], [11, 1, 2, 3], [5, 0, 2, 2], [6, 2, 2, 2], [8, 4, 2, 2], [17, 0, 2, 2], [16, 2, 2, 2], [14, 4, 2, 2], [1, 4, 2, 2], [3, 6, 2, 2], [21, 4, 2, 2], [19, 6, 2, 2]].map((b) => [...b, '#ffe28a']))),
  blocks([[2, 11, 20, 11, DARK], [3, 12, 18, 9, '#b86a32'], [3, 18, 18, 3, '#8f4e22'], [3, 12, 18, 1, '#4a2510'], [5, 13, 2, 8, GOLD], [7, 13, 1, 8, '#dd9a1c'], [16, 13, 2, 8, GOLD], [18, 13, 1, 8, '#dd9a1c']]),
  svg('g', { class: 'loot' }, blocks([[5, 9, 4, 4, DARK], [6, 9, 2, 3, GOLD], [15, 9, 4, 4, DARK], [16, 9, 2, 3, GOLD], [9, 8, 6, 5, DARK], [10, 9, 4, 2, '#8fe0f7'], [11, 11, 2, 1, '#2f9cc2'], [10, 9, 1, 1, '#ffffff']])),
  svg('g', { class: 'lid' }, blocks([[4, 3, 16, 1, DARK], [2, 4, 20, 9, DARK], [4, 4, 16, 1, '#e59a58'], [3, 5, 18, 5, '#cd7c3d'], [3, 10, 18, 2, '#a55c29'], [5, 4, 2, 8, GOLD], [7, 4, 1, 8, '#dd9a1c'], [16, 4, 2, 8, GOLD], [18, 4, 1, 8, '#dd9a1c'],
    [9, 9, 6, 6, DARK], [10, 10, 4, 4, GOLD], [11, 11, 2, 2, '#7a4a00']])));
/** Hình rương đóng. Nắp và ánh sáng nằm trong nhóm riêng, để mở ra bằng lớp `open` trong css/style.css. */
export const chestPicture = () => (inGame() ? pixelChest() : smoothChest());

const span = ([least, most]) => `${least}–${most}`;
/** Phần thưởng là một rương: hình rương và khoảng có thể nhận. */
export const chestReward = ({ gold, gems }) => h('span', { class: 'chest-reward' }, icon('chest'), h('span', { class: 'sr-only' }, 'Rương ngẫu nhiên, '),
  gold && amount('gold', span(gold)), gems && amount('gem', span(gems)));

/** Chấm báo ở mục Thưởng khi còn rương chưa mở. */
export const markChests = () => document.querySelector('#tabs a[href="#/rewards"]')?.classList.toggle('has-chest', store.wallet.chests.length > 0);

const loot = ({ gold, gems }) => h('div', { class: 'row' }, gold > 0 && amount('gold', gold, '+'), gems > 0 && amount('gem', gems, '+'));

/** Mở một rương trước mắt người học. Phần thưởng được lưu trước rồi mới hiện, nên đóng ngang cũng không mất. */
export async function showChest(box) {
  const got = await openBox(box.id).catch(() => null);
  if (!got) {
    toast('Chưa mở được rương. Hãy thử lại.');
    return null;
  }
  markChests();
  await new Promise((resolve) => {
    const picture = chestPicture();
    const result = h('div', { class: 'loot-text', role: 'status' });
    const dialog = h('dialog', { class: 'chest-box', 'aria-label': `Mở rương: ${box.title}` },
      h('form', { method: 'dialog', class: 'stack' }, h('h2', null, box.title), picture, result, h('button', { class: 'btn primary' }, 'Nhận')));
    dialog.addEventListener('close', () => { dialog.remove(); resolve(); });
    document.body.append(dialog);
    dialog.showModal();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => {
      picture.classList.add('open');
      result.replaceChildren(loot(got));
      party();
    }, calm ? 0 : 750);
  });
  return got;
}

/** Một rương vừa nhận, hiện ở màn kết quả. Mở xong thì thay bằng số đã được. */
export function wonChest(box) {
  const row = h('div', { class: 'won' }, chestPicture(), h('span', null, h('b', null, 'Bạn được một rương'), h('small', null, box.title)),
    button('Mở', async (e) => {
      e.target.disabled = true;
      const got = await showChest(box);
      if (got) e.target.replaceWith(loot(got));
      else e.target.disabled = false;
    }, 'marker compact'));
  return row;
}

/** Các rương chưa mở, ở đầu trang Nhiệm vụ. */
export function chestSection(redraw) {
  const { chests } = store.wallet;
  return chests.length > 0 && h('section', null, h('h2', null, chests.length > 1 ? `${chests.length} rương chưa mở` : 'Rương chưa mở'),
    h('ul', { class: 'list' }, chests.map((box) => h('li', { class: 'action chest-row' }, chestPicture(), h('span', null, h('b', null, box.title), chestReward(box)),
      button('Mở', () => showChest(box).then(redraw), 'primary compact')))));
}
