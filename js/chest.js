// Rương thưởng: hình rương đóng, dòng ở màn kết quả và danh sách chưa mở. Luật nằm trong js/game.js, màn mở rương trong js/chest-scene.js.
import { openChests, pixelChest } from './chest-scene.js';
import { PERFECT_SET } from './gear.js';
import * as store from './store.js';
import { amount, button, h, icon, inGame, svg } from './ui.js';

const GOLD = '#ffc93c';
const EDGE = '#8a4b1f';
const path = (d, fill, more = {}) => svg('path', { d, fill, ...more });

const smoothChest = () => svg('svg', { class: 'chest', viewBox: '0 0 120 116', 'aria-hidden': 'true' },
  svg('ellipse', { cx: 60, cy: 107, rx: 46, ry: 6, fill: 'rgb(0 0 0 / .18)' }),
  path('M16 60H104V98Q104 105 97 105H23Q16 105 16 98z', '#b86a32'), path('M16 60H104V68H16z', '#8f4e22'),
  path('M27 60H39V105H27zM81 60H93V105H81z', GOLD), path('M35 60H39V105H35zM89 60H93V105H89z', '#dd9a1c'),
  path('M16 60H104V98Q104 105 97 105H23Q16 105 16 98z', 'none', { stroke: EDGE, 'stroke-width': 2.4 }),
  svg('g', {},
    path('M14 60V46Q14 24 36 24H84Q106 24 106 46V60z', '#cd7c3d'), path('M14 60V52H106V60z', '#a55c29'),
    path('M27 60V46Q27 27 36 24H48Q39 28 39 46V60zM81 60V46Q81 28 72 24H84Q93 27 93 46V60z', GOLD),
    path('M14 60V46Q14 24 36 24H84Q106 24 106 46V60z', 'none', { stroke: EDGE, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
    svg('rect', { x: 50, y: 50, width: 20, height: 22, rx: 5, fill: GOLD, stroke: '#a86a00', 'stroke-width': 2 }), path('M60 56a3.400 3.400 0 0 1 1.800 6.300V67h-3.600v-4.700A3.400 3.400 0 0 1 60 56z', '#7a4a00')));

/** Hình rương đóng, theo phong cách của trang đang mở. */
export const chestPicture = () => (inGame() ? pixelChest() : smoothChest());

const span = ([least, most]) => (least === most ? least.toLocaleString('vi-VN') : `${least}–${most}`);
/** Phần thưởng là một rương: hình rương và khoảng có thể nhận. */
export const chestReward = ({ gold, gems, tickets, set }) => h('span', { class: 'chest-reward' }, icon('chest'), h('span', { class: 'sr-only' }, set ? 'Rương có ' : 'Rương ngẫu nhiên, '),
  gold && amount('gold', span(gold)), gems && amount('gem', span(gems)), tickets && amount('ticket', tickets), set && h('span', { class: 'tier', 'data-tier': 'perfect' }, `Bộ ${PERFECT_SET.title}`));

/** Chấm báo ở mục Thưởng khi còn rương chưa mở. */
export const markChests = () => document.querySelector('#tabs a[href="#/rewards"]')?.classList.toggle('has-chest', store.wallet.chests.length > 0);

const loot = ({ gold, gems, tickets, set }) => h('div', { class: 'row won-loot' }, gold > 0 && amount('gold', gold, '+'), gems > 0 && amount('gem', gems, '+'), tickets > 0 && amount('ticket', tickets, '+'), set && h('b', null, `Bộ ${PERFECT_SET.title}`));

const PAUSE = 1100; // xem kết quả một lát rồi màn mở rương mới hiện, tính bằng mili giây
/** Có gì đang che màn hình không: hộp thoại khác, hoặc màn chuyển cảnh. */
const busy = () => document.querySelector('dialog[open], .scene');

/**
 * Các rương vừa nhận, hiện ở màn kết quả: mỗi rương một dòng, rồi màn mở rương tự hiện. Bấm Để sau thì vẫn mở được ở đây hoặc ở trang Thưởng. `pause`: chờ bao lâu.
 * Mở xong thì nút được thay bằng số đã được.
 */
export function wonChests(boxes, pause = PAUSE) {
  if (!boxes.length) return null;
  const ends = new Map();
  const open = (list, options) => openChests(list, { ...options, onopen: (box, got) => { markChests(); ends.get(box.id).replaceWith(loot(got)); } });
  const rows = boxes.map((box) => {
    const end = button('Mở', () => open([box], { ready: true }), 'marker compact');
    ends.set(box.id, end);
    return h('div', { class: 'won' }, chestPicture(), h('span', null, h('b', null, 'Bạn được một rương'), h('small', null, box.title)), end);
  });
  setTimeout(() => {
    const left = boxes.filter((box) => store.wallet.chests.some((c) => c.id === box.id));
    if (left.length && rows[0].isConnected && !busy()) open(left);
  }, pause);
  return rows;
}

/** Các rương chưa mở, ở đầu trang Nhiệm vụ. */
export function chestSection(redraw) {
  const { chests } = store.wallet;
  return chests.length > 0 && h('section', null, h('h2', null, chests.length > 1 ? `${chests.length} rương chưa mở` : 'Rương chưa mở'),
    h('ul', { class: 'list' }, chests.map((box) => h('li', { class: 'action chest-row' }, chestPicture(), h('span', null, h('b', null, box.title), chestReward(box)),
      button('Mở', () => openChests([box], { ready: true }).then(() => { markChests(); redraw(); }), 'primary compact')))));
}
