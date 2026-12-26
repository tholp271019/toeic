// Tháp Ngữ pháp: mỗi tầng là một bài ngữ pháp, có một boss canh. Trận đấu chạy trong js/view-boss.js.
import { lessonBoss } from './bosses.js';
import { chestReward } from './chest.js';
import { LESSON_BOSS } from './config.js';
import { homeOf, lessons } from './scope.js';
import * as store from './store.js';
import { floorsOf } from './tower.js';
import { backLink, band, h, heading, icon, linkButton, page } from './ui.js';
import { wonText } from './view-boss.js';

const fightLink = (id) => `#/boss/${encodeURIComponent(id)}`;

/** Một tầng. Tầng chưa mở thì bấm vào là tới bài học, vì làm bài mới mở được cửa. */
function floorRow({ unit, id, number, foe, state, left }) {
  const closed = state === 'locked' || state === 'lack';
  const text = state === 'done' ? wonText(store.wallet.bosses[id]) : state === 'open' ? 'Đang chờ bạn' : state === 'lack' ? 'Bài này ít câu quá nên không có boss' : `Làm thêm ${left} câu của bài để mở`;
  return h('li', null, h('a', { class: 'action stage-row', href: closed ? homeOf(id) : fightLink(id) },
    lessonBoss(number, state === 'done' ? 'down' : closed ? 'locked' : ''),
    h('span', null, h('b', null, `Tầng ${number}: ${foe.name}`), h('small', null, unit.grammar.title_vi), h('small', { class: state === 'done' && 'state-done' }, text)),
    icon(closed ? 'lock' : 'next')));
}

export function towerScreen() {
  const floors = floorsOf(lessons(), store.answers, store.wallet.bosses);
  const head = (text) => band('under', backLink('Thị trấn', '#/town'), heading('Tháp Ngữ pháp'), h('p', null, text));
  if (!floors.length) {
    return [head('Tháp đang trống.'), page(h('p', null, 'Mỗi bài ngữ pháp là một tầng có boss canh. Nạp gói ngữ pháp ở trang Dữ liệu thì tháp mới có người ở.'), linkButton('Mở trang Dữ liệu', '#/data', 'primary'))];
  }
  const done = floors.filter(({ state }) => state === 'done').length;
  const next = floors.find(({ state }) => state === 'open');
  const locked = floors.find(({ state }) => state === 'locked');
  const card = ({ id, number, foe, left }, shut) => h('div', { class: 'card boss-card' }, lessonBoss(number, shut ? 'locked' : '', foe.sign),
    h('div', { class: 'stack' }, h('p', { class: 'meaning' }, `Tầng ${number}: ${foe.name}`), h('p', { class: 'muted' }, shut ? `Làm thêm ${left} câu của bài thì boss này ra mặt.` : foe.habit), !shut && chestReward(LESSON_BOSS)),
    linkButton(shut ? 'Học bài này' : 'Tới trận', shut ? homeOf(id) : fightLink(id), 'primary'));
  return [
    head(done ? `Đã hạ ${done}/${floors.length} boss.` : 'Mỗi bài ngữ pháp là một tầng, có một boss canh.'),
    page(
      next ? card(next) : locked ? card(locked, true) : h('div', { class: 'card' }, h('p', { class: 'meaning' }, 'Bạn đã hạ hết boss trong tháp'), h('p', { class: 'muted' }, 'Đánh lại tầng nào cũng được, đề mỗi lần một khác.')),
      h('section', null, h('h2', null, 'Các tầng'), h('ul', { class: 'list' }, floors.map(floorRow))),
      h('p', { class: 'muted small' }, `Làm đủ ${LESSON_BOSS.open} câu của một bài thì boss của bài đó ra mặt. Đề lấy từ chính bài đó. Boss còn nửa máu thì chỉ cho ${LESSON_BOSS.seconds} giây mỗi câu.`)),
  ];
}
