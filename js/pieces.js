// Các mảnh dùng chung ở trang Học, trang bộ sách và trang topic.
import { chestReward, markChests, wonChest } from './chest.js';
import { DAY_GEMS, SUNDAY_CHEST } from './config.js';
import { frame, party } from './decor.js';
import { goldOf, isDouble, questGold } from './game.js';
import { deckOf, today } from './progress.js';
import { wordsIn } from './scope.js';
import { sayButton } from './speech.js';
import { answers, cards, wallet } from './store.js';
import { blockName } from './plan.js';
import { TYPES } from './practice.js';
import { describeWait, rowKind } from './study.js';
import { redoText } from './view-errors.js';
import { forestNews } from './view-forest.js';
import { bossPicture } from './bosses.js';
import { MEDALS } from './feats.js';
import { PEOPLE } from './town-cast.js';
import { isDark, postcard } from './town-draw.js';
import { placeOf } from './town-map.js';
import { medalPicture } from './view-medals.js';
import { amount, band, bigWord, h, heading, icon, ipa, linkButton, meter, page, posName } from './ui.js';

const enc = encodeURIComponent;

export function todayText(s) {
  if (!s.words) return 'Chưa có từ vựng.';
  if (!s.due && !s.fresh) return 'Bạn đã ôn hết thẻ đến hạn.';
  return [s.due && `${s.due} thẻ đến hạn`, s.fresh && `${s.fresh} từ mới`].filter(Boolean).join(', ');
}

/** Khi nào có thẻ tiếp theo, chỉ xét các từ đã học. */
export function nextReview(words) {
  const next = Math.min(...words.map((w) => cards.get(w.id)?.due ?? Infinity));
  return next < Infinity ? `Thẻ tiếp theo đến hạn sau ${describeWait(next)}.` : 'Chưa học từ nào.';
}
/** Các nút học tiếp khi đã hết phần của hôm nay. */
export const moreCards = (scope, words) => [
  words.some((w) => !cards.has(w.id)) && linkButton('Học thêm từ mới', `#/cards/${enc(scope)}/new`, 'primary'),
  words.some((w) => cards.has(w.id)) && linkButton('Ôn trước hạn', `#/cards/${enc(scope)}/ahead`)];

/** Chồng thẻ: từ kế tiếp nằm trên cùng, bấm vào là học. */
export function deck(scope) {
  const words = wordsIn(scope);
  if (!words.length) return null;
  const queue = deckOf(scope);
  if (!queue.length) {
    return h('div', { class: 'card' },
      h('div', { class: 'stack' },
        h('p', { class: 'meaning' }, 'Xong phần từ vựng hôm nay'),
        h('p', { class: 'muted' }, nextReview(words)),
        moreCards(scope, words)));
  }
  const [word] = queue;
  return h('a', { class: 'deck', href: `#/cards/${enc(scope)}` },
    queue.length > 2 && h('span', { class: 'peek' }), queue.length > 1 && h('span', { class: 'peek' }),
    h('span', { class: 'card' }, frame(),
      h('span', { class: 'head' }, bigWord(word.word, true), ipa(word)),
      h('span', { class: 'btn primary' }, `Học ${queue.length} từ`)));
}

/** Lối vào TOEIC Town. */
export function townCard() {
  const done = [...answers.values()].filter((a) => rowKind(a.id) === 'quest' && a.correct && !a.id.startsWith('quest:side:')).length;
  const people = PEOPLE.map((p) => ({ ...placeOf(p.id), look: p.look, dir: 'down', bubble: p === PEOPLE[0] && 'next' }));
  return h('a', { class: 'town-card', href: '#/town' }, postcard(people, isDark()),
    h('span', null, h('span', null, h('b', null, 'TOEIC Town'), h('span', { class: 'muted small' }, done ? `Đã giúp mọi người ${done} việc` : 'Đi quanh thị trấn, gặp mọi người và làm nhiệm vụ')), icon('next')));
}
/** Hai trò chơi dùng câu hỏi trong sách. */
export const questionGames = () => [
  h('a', { class: 'tile', href: '#/bosses' }, h('span', { class: 'tile-boss' }, bossPicture('part5')), h('span', null, h('b', null, 'Đánh boss'), h('span', { class: 'muted small' }, 'Bảy màn, mỗi part một boss'))),
  h('a', { class: 'tile', href: '#/blitz' }, h('span', { class: 'action-icon' }, icon('sword')),
    h('span', null, h('b', null, 'Đấu nhanh Part 5'), h('span', { class: 'muted small' }, wallet.records.blitz ? `Kỷ lục: ${wallet.records.blitz} câu` : 'Đúng thật nhiều trong 60 giây')))];

export function studyTiles(scope, s) {
  if (!s.questions && !s.words) return null;
  return h('div', { class: 'tiles' },
    s.words > 0 && h('a', { class: 'tile', href: `#/practice/${enc(scope)}` },
      h('span', { class: 'mix-icons' }, ['listen', 'spell', 'match'].map((t) => h('span', { class: 'action-icon' }, icon(t)))),
      h('span', null, h('b', null, 'Luyện tập'), h('span', { class: 'muted small' }, `${Object.keys(TYPES).length} dạng bài nghe, đọc`))),
    s.questions > 0 && h('a', { class: 'tile', href: `#/quiz/${enc(scope)}` },
      h('span', { class: 'bubbles', 'aria-hidden': 'true' }, [...'ABCD'].map((c) =>
        h('span', { class: `bubble ${c === 'C' ? 'filled' : ''}` }, c))),
      h('span', null, h('b', null, 'Làm quiz'), h('span', { class: 'muted small' }, `${s.questions} câu hỏi`))),
    scope !== '*' && s.wrong > 0 && h('a', { class: 'tile', href: `#/quiz/${enc(scope)}/wrong` },
      h('span', { class: 'count' }, String(s.wrong)),
      h('span', null, h('b', null, 'Làm lại câu sai'), h('span', { class: 'muted small' }, 'Đến khi đúng thì thôi'))),
    scope === '*' && s.questions > 0 && [
      h('a', { class: 'tile', href: '#/errors' }, s.wrong ? h('span', { class: 'count' }, String(s.wrong)) : h('span', { class: 'action-icon' }, icon('restore')),
        h('span', null, h('b', null, 'Sổ lỗi sai'), h('span', { class: 'muted small' }, redoText()))),
      h('a', { class: 'tile', href: '#/mocks' }, h('span', { class: 'action-icon' }, icon('sprint')),
        h('span', null, h('b', null, 'Thi thử'), h('span', { class: 'muted small' }, 'Có đồng hồ, có điểm ước tính'))),
      questionGames()]);
}

export function progressPanel(s) {
  if (!s.words) return null;
  const parts = [['known', 'đã thuộc', s.mastered], ['learning', 'đang học', s.learning], ['new', 'chưa học', s.fresh]];
  return h('section', null, h('h2', null, 'Tiến độ từ vựng'),
    h('div', { class: 'panel' },
      h('div', { class: 'split', 'aria-hidden': 'true' }, parts.filter(([, , n]) => n > 0).map(([kind, , n]) =>
        h('i', { class: `c-${kind}`, style: `flex: ${n}` }))),
      h('ul', { class: 'key' }, parts.map(([kind, label, n]) =>
        h('li', null, h('i', { class: `c-${kind}` }), h('span', null, h('b', null, String(n)), ` ${label}`))))));
}

/* ---------- Nhiệm vụ trong ngày ---------- */

const QUESTS = {
  review: { icon: 'curve', title: (n) => `Ôn ${n} từ sắp quên`, href: '#/review' },
  fresh: { icon: 'book', title: (n) => `Học ${n} từ mới`, href: '#/cards/*/new' },
  quiz: { icon: 'file', title: (n) => `Đúng ${n} câu về từ đã học`, href: '#/drill/*/learned' },
  drill: { icon: 'practice', title: (n) => `Làm ${n} bài luyện tập`, href: '#/drill/*/mix' },
  fixed: { icon: 'bug', title: (n) => `Đúng ${n} câu trong sổ lỗi sai`, href: '#/quiz/*/wrong' },
  moves: { icon: 'check', title: (n) => `Học đủ ${n} lượt bất kỳ`, href: '#/practice' },
};
/** Nhiệm vụ Chủ nhật có hai loại chỉ gặp ở đây. */
const EXTRA = {
  moves: { ...QUESTS.moves, title: (n) => `Học đủ ${n} lượt trong ngày` }, quiz: QUESTS.quiz, drill: QUESTS.drill,
  hear: { icon: 'listen', title: (n) => `Đúng ${n} bài nghe`, href: '#/drill/*/listen' },
};
export const questTitle = (quest) => QUESTS[quest.key].title(quest.target);

/** Một dòng nhiệm vụ hoặc cột mốc: tên, thanh tiến độ và phần thưởng. Có `href` thì bấm vào là làm. `unit`: đơn vị đứng sau con số. */
export function goalRow({ name, title, value, target, reward, href, paid, unit = '' }) {
  const done = paid ?? value >= target;
  const body = [
    h('span', { class: `action-icon ${done ? 'done' : ''}` }, icon(done ? 'check' : name)),
    h('span', { class: 'goal' }, h('span', { class: 'item-head' }, h('b', null, title), reward),
      meter(done ? target : value, target), h('small', null, done ? 'Đã xong' : `${value}/${target}${unit}`))];
  return h('li', null, href && !done ? h('a', { class: 'action goal-row', href }, body) : h('div', { class: 'action goal-row' }, body));
}

/** Vàng trong ngày so với mức tối đa. */
function goldRow(day) {
  const { moves, movesMax, quests, questsMax } = goldOf(day);
  return h('li', null, h('div', { class: 'action goal-row' }, h('span', { class: 'action-icon' }, icon('gold')),
    h('span', { class: 'goal' }, h('span', { class: 'item-head' }, h('b', null, 'Vàng hôm nay'), h('b', { class: 'count' }, `${moves + quests}/${movesMax + questsMax}`)),
      meter(moves + quests, movesMax + questsMax),
      h('small', null, `Lượt học ${moves}/${movesMax}, nhiệm vụ ${quests}/${questsMax}.${isDouble(day) ? ' Hôm nay nhân đôi.' : ''}`))));
}

/** Nhiệm vụ thưởng thêm của Chủ nhật. */
export function sundaySection() {
  const day = today();
  if (!day.extra) return null;
  const done = day.extra.filter((q) => (day[q.key] ?? 0) >= q.target).length;
  return h('section', null, h('h2', null, 'Nhiệm vụ Chủ nhật'),
    h('ul', { class: 'list' },
      day.extra.map((q) => goalRow({ name: EXTRA[q.key].icon, title: EXTRA[q.key].title(q.target), href: EXTRA[q.key].href, value: Math.min(day[q.key] ?? 0, q.target), target: q.target })),
      goalRow({ name: 'gift', title: `Xong cả ${day.extra.length} để nhận rương`, value: done, target: day.extra.length, paid: Boolean(day.extraDone), reward: chestReward({ gems: SUNDAY_CHEST }) })));
}

export function questSection(title, extra) {
  const day = today();
  if (!day.quests.length) return null;
  const paid = day.quests.filter((q) => q.paid).length;
  return h('section', null, h('div', { class: 'item-head' }, h('h2', null, title), extra),
    h('ul', { class: 'list' },
      goldRow(day),
      day.quests.map((quest) => goalRow({
        ...quest, name: QUESTS[quest.key].icon, title: questTitle(quest), href: QUESTS[quest.key].href,
        value: Math.min(day[quest.key], quest.target), reward: amount('gold', questGold(quest, day), '+'),
      })),
      day.quests.length > 1 && goalRow({ name: 'gift', title: `Xong cả ${day.quests.length} nhiệm vụ`, value: paid, target: day.quests.length, paid: day.bonus, reward: amount('gem', DAY_GEMS, '+') })));
}

/** Những gì vừa được sau một lượt học, xem earnedSince trong js/progress.js. Xong nhiệm vụ thì tung pháo giấy, nếu đã mở món đó. */
export function earnings({ gold, gems, xp, level, medals, chests, quests, streak, planted, grown, timed }) {
  markChests();
  if (!gold && !gems && !xp && !medals.length && !chests.length && !streak && !planted.length && !timed.length) return null;
  if (quests.length || level || medals.length) party();
  return h('div', { class: 'earned' },
    h('div', { class: 'row' }, gold > 0 && amount('gold', gold, '+'), gems > 0 && amount('gem', gems, '+'), xp > 0 && amount('xp', xp, '+')),
    level > 0 && h('p', null, icon('xp'), `Lên cấp ${level}`),
    MEDALS.filter((medal) => medals.includes(medal.id)).map((medal) => h('div', { class: 'won medal-won' }, medalPicture(medal), h('span', null, h('b', null, 'Huy hiệu mới'), h('small', null, medal.title)))),
    streak > 0 && h('p', null, icon('check'), streak > 1 ? `Chuỗi ${streak} ngày liên tiếp` : 'Hôm nay đã được tính vào chuỗi'),
    quests.map((quest) => h('p', null, icon('check'), `Xong nhiệm vụ: ${questTitle(quest)}`)),
    timed.map((block) => h('p', null, icon(block.done ? 'check' : 'sprint'), `${blockName(block)}: ${block.minutes}/${block.target} phút trong kế hoạch hôm nay`)),
    chests.map(wonChest), forestNews({ planted, grown }));
}

/* ---------- Từ vựng ---------- */

export const ring = (value, max) => {
  const part = max ? Math.round((value / max) * 100) : 0;
  return h('span', { class: 'ring', style: `--part: ${part}`, 'aria-hidden': 'true' }, `${part}%`);
};

export const boxDots = (box) => h('span', { class: 'box-dots', role: 'img', 'aria-label': box ? `Mức nhớ ${box} trên 5` : 'Từ mới' },
  [1, 2, 3, 4, 5].map((n) => h('i', { class: n <= box && 'on' })));

/** Một từ trong danh sách: nút loa, từ, nghĩa. */
export const wordRow = (w, extra) => {
  const say = sayButton(w.word);
  return h('li', { class: `item ${say ? 'with-say' : ''}` }, say,
    h('div', null,
      h('div', { class: 'item-head' }, h('h3', { class: 'en', lang: 'en' }, w.word), extra),
      h('p', { class: 'small' }, ipa(w), h('span', { class: 'muted' }, `${posName(w.pos)}. `), w.meaning_vi)));
};

export const missingScreen = () => [band('', heading('Không tìm thấy phần này')), page(linkButton('Về trang Học', '#/', 'primary'))];
