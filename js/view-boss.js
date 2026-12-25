// Đánh boss: bảy màn ứng với bảy part, mỗi màn là một đề mini. Từng câu được chữa ngay và tính như làm quiz.
import { PARTS, shortPart } from './books.js';
import { BOSSES, bossPicture } from './bosses.js';
import { chestReward } from './chest.js';
import { BOSS } from './config.js';
import { buildExam } from './exam.js';
import { HEARTS, fightOf, stagesOf } from './feats.js';
import { unlockAudio } from './listening.js';
import { earnings, missingScreen } from './pieces.js';
import { earnedSince, finishFight, mark } from './progress.js';
import { questionsIn } from './scope.js';
import * as store from './store.js';
import { backLink, band, button, go, h, heading, icon, linkButton, meter, page, toast } from './ui.js';
import { quality } from './view-paper.js';
import { askAll, missedSection, notice, sessionHead } from './view-session.js';

const EXIT = '#/bosses';
const stages = () => stagesOf(questionsIn('*'), quality, store.wallet.bosses);
const wonText = ({ lost }) => (lost ? `Đã hạ, mất ${lost} tim` : 'Đã hạ, không mất tim nào');

/* ---------- Bản đồ các màn ---------- */

/** Một dòng ngắn để ghi ở các trang khác. */
export function bossText() {
  const list = stages();
  const next = list.find((stage) => stage.state === 'open');
  const beaten = list.filter((stage) => stage.state === 'done').length;
  return next ? `Màn ${next.number}: ${BOSSES[next.part].name}, ${shortPart(next.part)}` : beaten ? `Đã hạ ${beaten} boss` : 'Mỗi part một boss';
}

export function bossesScreen() {
  const list = stages();
  const next = list.find((stage) => stage.state === 'open');
  const beaten = list.filter((stage) => stage.state === 'done').length;
  const row = ({ part, number, state, enough }) => {
    const { name } = BOSSES[part];
    const body = [bossPicture(part, state === 'done' ? 'down' : state === 'open' ? '' : 'locked'),
      h('span', null, h('b', null, `Màn ${number}: ${name}`), h('small', null, PARTS[part]),
        h('small', { class: state === 'done' && 'state-done' }, state === 'done' ? wonText(store.wallet.bosses[part]) : state === 'open' ? 'Đang chờ bạn' : state === 'lack' ? 'Máy này chưa đủ câu' : 'Hạ boss trước để mở')),
      state === 'locked' || state === 'lack' ? icon('lock') : icon('next')];
    return h('li', null, enough && (state === 'done' || state === 'open') ? h('a', { class: 'action stage-row', href: `#/boss/${part}` }, body) : h('div', { class: 'action stage-row' }, body));
  };
  return [
    band('under', backLink('Luyện tập', '#/practice'), heading('Đánh boss'), h('p', null, beaten ? `Đã qua ${beaten}/${list.length} màn.` : 'Mỗi part là một màn, có một boss canh cửa.')),
    page(
      next ? h('div', { class: 'card boss-card' }, bossPicture(next.part), h('div', { class: 'stack' },
        h('p', { class: 'meaning' }, `Màn ${next.number}: ${BOSSES[next.part].name}`), h('p', { class: 'muted' }, BOSSES[next.part].habit), chestReward(BOSS)),
      linkButton('Tới trận', `#/boss/${next.part}`, 'primary'))
        : h('div', { class: 'card' }, h('p', { class: 'meaning' }, beaten === list.length ? 'Bạn đã qua cả bảy màn' : 'Không còn màn nào đánh được'),
          h('p', { class: 'muted' }, beaten === list.length ? 'Đánh lại boss nào cũng được, đề lần sau ưu tiên câu khác.' : 'Nạp gói ZIP của sách ở trang Dữ liệu để có đủ câu cho các màn còn lại.')),
      h('section', null, h('h2', null, 'Các màn'), h('ul', { class: 'list' }, list.map(row))),
      h('p', { class: 'muted small' }, `Mỗi trận tối đa ${BOSS.size} câu, đúng ${BOSS.need} câu thì qua màn. Rương chỉ có ở lần hạ đầu tiên của mỗi boss.`)),
  ];
}

/* ---------- Trận đấu ---------- */

const heartsRow = (left) => h('span', { class: 'hearts', role: 'img', 'aria-label': `Còn ${left} tim` }, Array.from({ length: HEARTS }, (_, i) => icon(i < left ? 'heart' : 'lost')));

export function bossScreen(part) {
  const stage = stages().find((s) => s.part === part);
  if (!stage) return missingScreen();
  const { name, habit } = BOSSES[part];
  if (!stage.enough || stage.state === 'locked') {
    return [notice('*', stage.enough ? 'Màn này chưa mở' : 'Chưa đủ câu', stage.enough ? 'Hạ boss của màn trước rồi quay lại.' : `Cần ít nhất ${BOSS.size} câu ${shortPart(part)} dùng được trên máy này. Nạp gói ZIP của sách ở trang Dữ liệu.`,
      linkButton('Về các màn', EXIT, 'marker'))];
  }
  const root = h('div', { class: 'session' });

  function intro() {
    const before = store.wallet.bosses[part];
    root.className = 'session on-band';
    root.replaceChildren(h('div', { class: 'wrap' }, sessionHead('*', `Màn ${stage.number}`, null, '', EXIT),
      h('div', { class: 'finish boss-stage' }, bossPicture(part),
        h('div', { class: 'stack' }, h('p', null, `Màn ${stage.number}, ${PARTS[part]}`), h('h2', null, name), h('p', null, habit)),
        h('ul', { class: 'exam-rules' },
          h('li', null, `Tối đa ${BOSS.size} câu. Đúng ${BOSS.need} câu thì hạ được boss.`), h('li', null, `Bạn có ${HEARTS} tim, sai một câu mất một tim. Hết tim là thua.`),
          !before?.wins && h('li', null, 'Hạ lần đầu được rương. ', chestReward(BOSS))),
        before?.wins > 0 && h('p', null, `${wonText(before)}.`),
        h('div', { class: 'stack' }, button('Vào trận', begin, 'marker'), linkButton('Để sau', EXIT)))));
  }

  function begin() {
    unlockAudio();
    const list = buildExam(questionsIn('*'), store.answers, quality, { [part]: BOSS.size }).questions;
    const start = mark();
    root.className = 'session';
    askAll(root, {
      scope: '*', title: `Đánh boss ${name}`, list, exit: EXIT, hints: false,
      over: (results) => { const { won, lost } = fightOf(results); return won || lost; },
      top: (results, index) => {
        const { life, hearts } = fightOf(results);
        const hit = results.length > index && results[index];
        return [h('span', { class: 'foe', role: 'img', 'aria-label': `${name} còn ${life} máu trên ${BOSS.need}` }, bossPicture(part, life ? hit && 'hit' : 'down'), meter(life, BOSS.need)), heartsRow(hearts)];
      },
      comment: (results) => {
        const { life, hearts, won, lost } = fightOf(results);
        return h('p', { class: 'small' }, results.at(-1) ? (won ? `Đòn cuối, ${name} gục rồi.` : `${name} còn ${life} máu.`) : lost ? 'Bạn hết tim, trận này thua.' : `Bạn còn ${hearts} tim.`);
      },
      finish: (results) => end(list, results, start),
    });
  }

  async function end(list, results, start) {
    const fight = fightOf(results);
    try {
      await finishFight(part, fight);
    } catch {
      toast('Chưa lưu được kết quả trận này.');
    }
    if (!root.isConnected) return;
    const right = results.filter(Boolean).length;
    const next = fight.won && stages().find((s) => s.state === 'open');
    const missed = list.slice(0, results.length).filter((_, i) => !results[i]);
    root.replaceChildren(
      band('boss-end', sessionHead('*', 'Kết quả', null, '', EXIT),
        bossPicture(part, fight.won ? 'down' : ''),
        h('p', { class: 'verdict-line' }, fight.won ? `Đã hạ ${name}` : `${name} vẫn đứng vững`),
        h('p', null, `Đúng ${right}, sai ${missed.length}. `, fight.won ? (missed.length ? `Bạn còn ${fight.hearts} tim.` : 'Bạn không mất tim nào.') : `Còn thiếu ${fight.life} câu đúng nữa.`),
        earnings(earnedSince(start))),
      h('div', { class: 'wrap page' },
        h('div', { class: 'stack' },
          next && linkButton(`Tới màn ${next.number}: ${BOSSES[next.part].name}`, `#/boss/${next.part}`, 'primary'),
          button('Đánh lại', () => go(`#/boss/${part}`), next ? '' : 'primary'), linkButton('Về các màn', EXIT)),
        missedSection(missed)));
    scrollTo(0, 0);
    root.querySelector('h1').focus();
  }

  intro();
  return [root];
}
