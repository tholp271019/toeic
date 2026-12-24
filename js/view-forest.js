// Khu rừng của người học: khoảnh đất ở trang Thưởng, thẻ nhỏ ở trang Học, và cây vừa trồng sau một lượt học.
import { GROW_DAYS, TREE_LEVELS, TREE_WORDS } from './config.js';
import { LEVEL_NAMES, PLOT, plotPicture, speciesName, speciesOf, treePicture } from './forest.js';
import { forest } from './progress.js';
import { summarize } from './scope.js';
import { h, icon, linkButton, meter } from './ui.js';

const dateOf = (key) => key.split('-').slice(1).reverse().map(Number).join('/');
const grownOf = (trees) => trees.filter((tree) => tree.level === TREE_LEVELS).length;
const countText = (trees) => `${trees.length} cây${grownOf(trees) ? `, ${grownOf(trees)} đã trưởng thành` : ''}`;

/** Cây còn bao lâu nữa thì lớn thêm. */
function growText({ level, days, thirsty }) {
  if (level === TREE_LEVELS) return 'Cây đã trưởng thành và sẽ xanh tốt mãi.';
  if (thirsty) return 'Lá ngả vàng vì chuỗi đã đứt. Học lại hôm nay là cây xanh lại và lớn tiếp.';
  return `Còn ${GROW_DAYS - days} ngày chuỗi nữa thì cây lên mức ${level + 1}.`;
}

/** Tiến độ tới cây kế tiếp. */
const nextTree = (words) => h('div', { class: 'stack next-tree' },
  h('div', { class: 'item-head small' }, h('span', null, 'Từ mới cho cây kế tiếp'), h('b', null, `${words}/${TREE_WORDS}`)), meter(words, TREE_WORDS));

/** Khu rừng xem được từng khoảnh, chạm vào cây thì hiện mức và ngày trồng. */
export function forestSection() {
  const { trees, words } = forest();
  const plots = Math.max(1, Math.ceil(trees.length / PLOT));
  let plot = plots - 1; // mở ra là khoảnh đang trồng
  const room = h('div', { class: 'plot-room' });
  const info = h('div', { class: 'tree-info', 'aria-live': 'polite' });

  function describe(tree) {
    info.replaceChildren(...(tree
      ? [h('b', null, `${speciesName(tree.number)} số ${tree.number}: ${LEVEL_NAMES[tree.level].toLowerCase()}, mức ${tree.level}/${TREE_LEVELS}`),
        h('p', { class: 'muted small' }, `Trồng ngày ${dateOf(tree.planted)}. ${growText(tree)}`)]
      : [h('b', null, trees.length ? countText(trees) : 'Chưa có cây nào'),
        h('p', { class: 'muted small' }, trees.length ? 'Chạm vào một cây để xem cây lớn tới đâu.' : `Học ${TREE_WORDS - words} từ mới để trồng cây đầu tiên.`)]));
  }
  function draw() {
    const move = (step, name, label) => h('button', { type: 'button', class: 'step', 'aria-label': label, disabled: plot + step < 0 || plot + step >= plots, onclick: () => { plot += step; draw(); } }, icon(name));
    room.replaceChildren(
      plotPicture(trees.slice(plot * PLOT, (plot + 1) * PLOT), {
        next: plot === plots - 1, tall: plots > 1, onpick: describe, nameOf: (tree) => `${speciesName(tree.number)} số ${tree.number}, mức ${tree.level} trên ${TREE_LEVELS}`,
      }),
      ...(plots > 1 ? [h('div', { class: 'plots' }, move(-1, 'back', 'Khoảnh trước'), h('span', null, `Khoảnh ${plot + 1} trên ${plots}`), move(1, 'next', 'Khoảnh sau'))] : []));
    describe();
  }
  draw();
  return h('section', null, h('h2', null, 'Khu rừng của bạn'),
    h('div', { class: 'panel forest' }, room, info, nextTree(words)),
    summarize('*').fresh > 0 && linkButton('Học từ mới để trồng cây', '#/cards/*/new', 'primary'));
}

/** Bảy mức của cây, để biết cây của mình sẽ lớn thành gì. */
export const levelsSection = () => h('section', null, h('h2', null, 'Cây lớn theo chuỗi ngày'),
  h('div', { class: 'panel' },
    h('ol', { class: 'levels' }, LEVEL_NAMES.map((name, level) => h('li', null,
      treePicture('cherry', level, { label: name }), h('b', null, String(level * GROW_DAYS))))),
    h('p', { class: 'small' }, `Số dưới mỗi cây là số ngày chuỗi. Cứ ${GROW_DAYS} ngày chuỗi thì mọi cây trong rừng lớn thêm một mức, đủ ${GROW_DAYS * TREE_LEVELS} ngày là trưởng thành.`),
    h('p', { class: 'muted small' }, 'Đứt chuỗi thì cây chưa trưởng thành ngả vàng và phải góp lại từ đầu mức đang lên. Mức đã đạt thì không mất.')));

/** Khu rừng thu nhỏ ở trang Học, bấm vào là mở. */
export function forestCard() {
  const { trees, words } = forest();
  const plot = trees.slice(trees.length ? Math.floor((trees.length - 1) / PLOT) * PLOT : 0);
  return h('a', { class: 'panel forest-card', href: '#/rewards' }, plotPicture(plot, { next: true }),
    h('span', { class: 'stack' }, h('b', null, 'Khu rừng'), h('span', { class: 'muted small' }, trees.length ? countText(trees) : 'Chưa có cây nào'),
      meter(words, TREE_WORDS), h('span', { class: 'muted small' }, `${TREE_WORDS - words} từ mới nữa là có thêm cây`)));
}

const SHOWN = 5;
/** Cây vừa trồng và cây vừa lớn sau một lượt học. */
export function forestNews({ planted, grown }) {
  if (!planted.length && !grown.length) return null;
  return [
    h('div', { class: 'grove', 'aria-hidden': 'true' }, [...planted, ...grown].slice(0, SHOWN).map((tree) => treePicture(speciesOf(tree.number), tree.level, { near: true }))),
    planted.length > 0 && h('p', null, icon('sprout'), `Trồng được ${planted.length} cây mới trong khu rừng`),
    grown.length > 0 && h('p', null, icon('sprout'), `${grown.length} cây lớn thêm một mức`)];
}
