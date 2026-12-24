// Rương thưởng: hình vẽ, dòng "chưa mở" và màn mở rương. Luật nằm trong js/game.js.
import { party } from './decor.js';
import { openBox } from './progress.js';
import * as store from './store.js';
import { amount, button, h, icon, svg, toast } from './ui.js';

const GOLD = '#ffc93c';
const EDGE = '#8a4b1f';
const path = (d, fill, more = {}) => svg('path', { d, fill, ...more });

/** Hình rương đóng. Nắp và ánh sáng nằm trong nhóm riêng, để mở ra bằng lớp `open` trong css/style.css. */
export const chestPicture = () => svg('svg', { class: 'chest', viewBox: '0 0 120 116', 'aria-hidden': 'true' },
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
