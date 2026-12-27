// Mục Thành tích ở trang Thưởng: cấp độ và huy hiệu. Luật nằm trong js/feats.js.
import { LEVEL_MARKS, XP } from './config.js';
import { MEDALS, levelOf, nextMark, xpFor } from './feats.js';
import { honorOf } from './gear.js';
import { feats, xpNow } from './progress.js';
import * as store from './store.js';
import { amount, h, icon, longList, meter } from './ui.js';

const dateOf = (key) => key.split('-').reverse().map(Number).join('/');
const count = (n) => n.toLocaleString('vi-VN');

/** Hình một huy hiệu. */
export const medalPicture = ({ mark, tone }, state = '') => h('span', { class: `medal ${tone} ${state}`, 'aria-hidden': 'true' }, /^\d+$/.test(mark) ? h('b', null, mark) : icon(mark));

function levelCard() {
  const xp = xpNow();
  const level = levelOf(xp);
  const [from, to] = [xpFor(level), xpFor(level + 1)];
  const aim = nextMark(level);
  return h('section', null, h('h2', null, 'Cấp độ'),
    h('div', { class: 'panel' },
      h('div', { class: 'item-head' }, h('p', { class: 'level-now' }, `Cấp ${level}`), amount('xp', xp)),
      meter(xp - from, to - from),
      h('p', { class: 'small' }, `Còn ${count(to - xp)} điểm nữa lên cấp ${level + 1}.`, aim && ` Mốc ${aim[1]} ở cấp ${aim[0]}, tới nơi được một rương.`),
      h('ol', { class: 'marks' }, LEVEL_MARKS.map(([n, points]) => h('li', { class: level >= n ? 'passed' : n === aim?.[0] ? 'next' : '' },
        h('i', null, level >= n ? icon('check') : ''), h('b', null, String(points)), h('small', null, `Cấp ${n}`)))),
      h('p', { class: 'muted small' }, `Mỗi câu đúng được ${XP.right} điểm kinh nghiệm, mỗi bài luyện từ đúng ${XP.drill} điểm, mỗi phút học ${XP.minute} điểm. Cấp tính theo công sức học, không phải điểm thi; điểm thi ước tính nằm ở trang Thống kê.`)));
}

export function medalsSide() {
  const now = feats();
  const { medals } = store.wallet;
  const have = MEDALS.filter((medal) => medals[medal.id]);
  const share = (medal) => { const [n, need] = medal.at(now); return n / need; };
  const rest = MEDALS.filter((medal) => !medals[medal.id]).sort((a, b) => share(b) - share(a));
  const row = (medal) => {
    const [n, need] = medal.at(now);
    return h('li', { class: 'action medal-row' }, medalPicture(medal, 'dim'),
      h('span', { class: 'goal' }, h('b', null, medal.title), h('small', null, medal.detail, honorOf(medal.id) && `. Tặng kèm: ${honorOf(medal.id).title}`), meter(n, need), h('small', { class: 'count-text' }, `${count(n)}/${count(need)}`)));
  };
  return [
    levelCard(),
    h('section', null, h('h2', null, have.length ? `Huy hiệu đã đạt: ${have.length}/${MEDALS.length}` : 'Huy hiệu'),
      have.length ? h('ul', { class: 'medals' }, have.map((medal) => h('li', null, medalPicture(medal), h('b', null, medal.title), h('small', { class: 'muted' }, dateOf(medals[medal.id])))))
        : h('p', { class: 'panel muted' }, 'Chưa có huy hiệu nào. Huy hiệu tự trao khi bạn đủ điều kiện dưới đây.')),
    rest.length > 0 && h('section', null, h('h2', null, 'Đang tới'),
      h('ul', { class: 'list' }, rest.slice(0, 5).map(row)), rest.length > 5 && longList(`${rest.length - 5} huy hiệu nữa`, rest.slice(5).map(row))),
  ];
}
