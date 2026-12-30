// Các mảnh dùng chung ở trang Học, trang bộ sách và trang topic.
import { gearPicture, townLook } from './avatar-draw.js';
import { chestReward, markChests, wonChests } from './chest.js';
import { CHAIN_CHEST, DAY_CHEST, STEP_GOLD, SUNDAY_CHEST } from './config.js';
import { frame, paper, party } from './decor.js';
import { dayKey, daysTo, goldOf, isDouble, questGold } from './game.js';
import { chain, deckOf, story, today } from './progress.js';
import { kindOf, minutesOf, weekTotals } from './quests.js';
import { gapText } from './books.js';
import { isStarted } from './road.js';
import { mediaByBook, wordsIn } from './scope.js';
import { startMusic, stopMusic } from './music.js';
import { musicOn, play, ringing, setMusic, setSound, soundOn } from './sfx.js';
import { sayButton } from './speech.js';
import { answers, cards, days, wallet } from './store.js';
import { blockName } from './plan.js';
import { TYPES } from './practice.js';
import { describeWait, rowKind } from './study.js';
import { redoText } from './view-errors.js';
import { forestNews } from './view-forest.js';
import { bossPicture } from './bosses.js';
import { MEDALS } from './feats.js';
import { avatarOf, honorOf } from './gear.js';
import { PEOPLE } from './town-cast.js';
import { isDark, postcard } from './town-draw.js';
import { TOWN_FESTS, festOn, setFestOn, townFest } from './town-fest.js';
import { withHat } from './town-fest-draw.js';
import { placeOf } from './town-map.js';
import { CHAPTERS } from './town-story.js';
import { medalPicture } from './view-medals.js';
import { amount, band, bigWord, h, heading, icon, ipa, linkButton, meter, page, posName } from './ui.js';

const enc = encodeURIComponent;

/** Các bộ sách còn thiếu file nghe hoặc hình trên máy này, và cách nạp. `action`: nút để nạp, `brief`: bỏ phần giải thích. Đủ cả thì là false. */
export function gapNote(action, brief = false) {
  const gaps = mediaByBook().filter(({ lacks }) => lacks);
  return gaps.length > 0 && h('div', { class: 'note bad gap-note' },
    h('p', null, h('b', null, 'Máy này thiếu file nghe và hình của sách. ')),
    h('ul', null, gaps.map((gap) => h('li', null, h('b', null, gap.name), `: thiếu ${gapText(gap)}`, gap.pack && `, cần gói ZIP tên có chữ "${gap.pack}"`))),
    !brief && h('p', null, 'File JSON và bản sao lưu chỉ có chữ. Nạp lại gói ZIP là đủ, tiến độ học vẫn giữ nguyên. Trong lúc chờ, các câu này do máy đọc.'),
    action);
}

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
    h('span', { class: 'card' }, paper(), frame(),
      h('span', { class: 'head' }, bigWord(word.word, true), ipa(word)),
      h('span', { class: 'btn primary' }, `Học ${queue.length} từ`)));
}

/** Truyện tuần đang ở đâu, một câu. */
export function storyText({ ready, opened, total, goal }) {
  if (ready >= 0) return `Chương ${ready + 1} đã mở. Gặp ${PEOPLE.find((p) => p.id === CHAPTERS[ready].who).name} để đọc.`;
  if (goal) return `Chương ${opened + 1} mở khi đủ ${goal.need} điểm kinh nghiệm trong tuần, đang có ${goal.have}.`;
  return opened < total ? `Chương ${opened + 1} chờ bạn vào tuần sau.` : 'Bạn đã đọc hết truyện của thị trấn.';
}
const townPeople = (fest) => PEOPLE.map((p, i) => ({ ...placeOf(p.id), look: withHat(p.look, fest?.id, i + 1), dir: 'down' }));
const nightIn = (fest) => Boolean(fest && TOWN_FESTS[fest.id].night);
/** Hình xem trước thị trấn khi trang trí cho ngày lễ `fest`. */
export const decorCard = (fest) => postcard(townPeople(fest), nightIn(fest), townLook(wallet), { fest, sign: { text: TOWN_FESTS[fest.id].sign, back: fest.tone }, scale: 2, width: 672, height: 392, cam: { x: 62, y: 2 }, player: { x: 13, y: 10, dir: 'down' } });
/** Ba công tắc của đồ trang trí ngày lễ ở TOEIC Town. `onchange`: gọi sau khi đổi. */
export function festSwitches(onchange = () => {}) {
  const line = (what, label, on, set) => h('label', { class: 'switch' }, h('span', null, label),
    h('input', { type: 'checkbox', role: 'switch', checked: on, 'data-fest-switch': what, onchange: ({ target }) => { set(target.checked); onchange(what); } }));
  return h('div', { class: 'fest-switches' },
    line('decor', 'Đồ trang trí', festOn('decor'), (on) => setFestOn('decor', on)),
    line('air', 'Tuyết, pháo hoa, đèn nhấp nháy', festOn('air'), (on) => setFestOn('air', on)),
    // Nhạc ngày lễ cũng là nhạc nền: đang tắt hết nhạc mà bật ở đây thì bật lại cả nhạc nền.
    line('music', 'Nhạc ngày lễ', festOn('music') && musicOn(), (on) => { setFestOn('music', on); if (on) setMusic(true); }));
}
/** Lối vào TOEIC Town. */
export function townCard() {
  const done = [...answers.values()].filter((a) => rowKind(a.id) === 'quest' && a.correct && !a.id.startsWith('quest:side:')).length;
  const decor = townFest(dayKey());
  const people = townPeople(decor).map((p, i) => ({ ...p, bubble: !i && 'next' }));
  return h('a', { class: 'town-card', href: '#/town' }, postcard(people, isDark() || nightIn(decor), townLook(wallet), { fest: decor }),
    h('span', null, h('span', null, h('b', null, 'TOEIC Town'), h('span', { class: 'muted small' }, done ? storyText(story()) : 'Đi quanh thị trấn, gặp mọi người và làm nhiệm vụ')), icon('next')));
}
/** Hai trò chơi dùng câu hỏi trong sách. */
export const questionGames = () => [
  h('a', { class: 'tile', href: '#/bosses' }, h('span', { class: 'tile-boss' }, bossPicture('part5', '', true)), h('span', null, h('b', null, 'Đánh boss'), h('span', { class: 'muted small' }, 'Bảy màn, mỗi part một boss'))),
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
  hear: { icon: 'listen', title: (n) => `Đúng ${n} bài nghe`, href: '#/drill/*/listen' },
  combo: { icon: 'combo', title: (n) => `${n} lần đúng liền 5 bài`, href: '#/drill/*/mix' },
  race: { icon: 'sword', title: (n) => `Chơi ${n} lượt Đấu nhanh Part 5`, href: '#/blitz' },
  errand: { icon: 'town', title: (n) => `Xong ${n} việc ở TOEIC Town`, href: '#/town' },
  fight: { icon: 'bug', title: (n) => `Đánh ${n} trận boss`, href: '#/bosses' },
  // Hai loại chỉ có trong chuỗi nhiệm vụ tuần.
  days: { icon: 'sprout', title: (n) => `Học ${n} ngày trong tuần`, href: '#/' },
  full: { icon: 'gift', title: (n) => (n > 1 ? `${n} ngày xong cả ba nhiệm vụ` : 'Một ngày xong cả ba nhiệm vụ'), href: '#/rewards/quests' },
};
/** Tên, hình và nơi làm của một loại nhiệm vụ. Mỗi dạng bài luyện tập cũng là một loại. */
function questInfo(key) {
  const type = kindOf(key);
  return type ? { icon: type, title: (n) => `${TYPES[type].title}: ${n} bài`, href: `#/drill/*/${type}` } : QUESTS[key];
}
/** Nhiệm vụ Chủ nhật có một loại đặt tên khác. */
const EXTRA = { ...QUESTS, moves: { ...QUESTS.moves, title: (n) => `Học đủ ${n} lượt trong ngày` } };
export const questLink = (key) => questInfo(key).href;
export const questTitle = (quest) => questInfo(quest.key).title(quest.target);
/** Một mốc của sự kiện ngày lễ, xem js/festivals.js. */
export const stepTitle = ({ key, target }) => (key === 'days' ? `Học ${target} ngày trong dịp lễ` : questTitle({ key, target }));
export const stepLink = ({ key }) => questLink(key);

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
      goalRow({ name: 'gift', title: `Xong cả ${day.extra.length} để nhận rương`, value: done, target: day.extra.length, paid: Boolean(day.extraDone), reward: chestReward(SUNDAY_CHEST) })));
}

/** `rows`: các dòng thêm ở cuối danh sách. */
export function questSection(title, extra, ...rows) {
  const day = today();
  if (!day.quests.length) return null;
  const paid = day.quests.filter((q) => q.paid).length;
  return h('section', null, h('div', { class: 'item-head' }, h('h2', null, title), extra),
    paid < day.quests.length && h('p', { class: 'muted small' }, `Khoảng ${minutesOf(day.quests.filter((q) => !q.paid))} phút là xong.`),
    h('ul', { class: 'list' },
      day.quests.map((quest) => goalRow({
        ...quest, name: questInfo(quest.key).icon, title: questTitle(quest), href: questInfo(quest.key).href,
        value: Math.min(day[quest.key] ?? 0, quest.target), reward: amount('gold', questGold(quest, day), '+'),
      })),
      day.quests.length > 1 && goalRow({ name: 'gift', title: `Xong cả ${day.quests.length}`, value: paid, target: day.quests.length, paid: day.bonus, reward: chestReward(DAY_CHEST) }),
      goldRow(day), rows));
}

/* ---------- Chuỗi nhiệm vụ tuần ---------- */

/** Bước đang làm của tuần này, một dòng trong danh sách nhiệm vụ. */
export function chainRow() {
  const { steps, paid } = chain();
  const step = steps[paid];
  if (!step) return goalRow({ name: 'link', title: 'Chuỗi nhiệm vụ tuần', value: 1, target: 1 });
  const value = Math.min(weekTotals(days, dayKey())(step.key), step.target);
  return goalRow({ name: 'link', title: `Tuần này, bước ${paid + 1}/${steps.length}: ${questTitle(step)}`, value, target: step.target, href: '#/rewards/quests', paid: false });
}
/** Cả chuỗi của tuần: các bước nối nhau, cuối cùng là rương lớn. */
export function chainSection() {
  const { week, steps, paid } = chain();
  const total = weekTotals(days, dayKey());
  const left = 6 - daysTo(week, dayKey());
  const row = (step, i) => {
    const info = questInfo(step.key);
    const [state, value] = i < paid ? ['done', step.target] : [i === paid ? 'now' : 'later', Math.min(total(step.key), step.target)];
    const body = [h('i', { class: 'dot' }, state === 'done' ? icon('check') : String(i + 1)),
      h('span', null, h('b', null, questTitle(step)), state === 'now' && [meter(value, step.target), h('small', null, `${value}/${step.target}`)]),
      amount('gold', STEP_GOLD, '+')];
    return h('li', { class: state }, state === 'now' ? h('a', { class: 'step', href: info.href }, body) : h('div', { class: 'step' }, body));
  };
  return h('section', null, h('div', { class: 'item-head' }, h('h2', null, 'Chuỗi nhiệm vụ tuần'), h('span', { class: 'muted small' }, left ? `Còn ${left} ngày` : 'Hết hôm nay')),
    h('ol', { class: 'panel chain' }, steps.map(row),
      h('li', { class: paid === steps.length ? 'done' : 'later' }, h('div', { class: 'step' }, h('i', { class: 'dot' }, icon(paid === steps.length ? 'check' : 'gift')),
        h('span', null, h('b', null, paid === steps.length ? 'Đã nhận rương lớn' : 'Rương lớn')), chestReward(CHAIN_CHEST)))));
}

/** Những gì vừa được sau một lượt học, xem earnedSince trong js/progress.js. Xong nhiệm vụ thì tung pháo giấy, nếu đã mở món đó. `pause`: chờ bao nhiêu mili giây rồi màn mở rương mới hiện. */
export function earnings({ gold, gems, xp, level, medals, chests, quests, steps, gifts, streak, planted, grown, timed }, { pause } = {}) {
  markChests();
  if (!gold && !gems && !xp && !medals.length && !chests.length && !gifts.length && !streak && !planted.length && (isStarted(wallet) || !timed.length)) return null;
  const el = h('div', { class: 'earned' },
    h('div', { class: 'row' }, gold > 0 && amount('gold', gold, '+'), gems > 0 && amount('gem', gems, '+'), xp > 0 && amount('xp', xp, '+')),
    level > 0 && h('p', null, icon('xp'), `Lên cấp ${level}`),
    MEDALS.filter((medal) => medals.includes(medal.id)).map((medal) => h('div', { class: 'won medal-won' }, medalPicture(medal), h('span', null, h('b', null, 'Huy hiệu mới'), h('small', null, medal.title, honorOf(medal.id) && `. Tặng kèm cho nhân vật: ${honorOf(medal.id).title}`)))),
    gifts.map((thing) => h('div', { class: 'won gift-won' }, h('span', { class: 'got-face' }, gearPicture(thing, avatarOf(wallet))), h('span', null, h('b', null, `Quà ngày lễ: ${thing.title}`), h('small', { lang: 'en' }, `${thing.en} ${thing.ipa}`)))),
    streak > 0 && h('p', null, icon('check'), streak > 1 ? `Chuỗi ${streak} ngày liên tiếp` : 'Hôm nay đã được tính vào chuỗi'),
    quests.map((quest) => h('p', null, icon('check'), `Xong nhiệm vụ: ${questTitle(quest)}`)),
    steps > 0 && h('p', null, icon('link'), `Qua ${steps} bước của chuỗi nhiệm vụ tuần`),
    !isStarted(wallet) && timed.map((block) => h('p', null, icon(block.done ? 'check' : 'sprint'), `${blockName(block)}: ${block.minutes}/${block.target} phút trong kế hoạch hôm nay`)),
    wonChests(chests, pause), forestNews({ planted, grown }));
  if (quests.length || level || medals.length) {
    party();
    setTimeout(() => setTimeout(() => { if (el.isConnected) play('medal'); }, ringing() + 150)); // chờ tiếng báo kết quả dứt rồi mới tới tiếng này
  }
  return el;
}

/** Công tắc âm thanh hiệu ứng. Bật lên thì nghe thử một tiếng ngay. */
export const soundSwitch = (label = 'Âm thanh hiệu ứng') => h('label', { class: 'switch' }, h('span', null, label),
  h('input', { type: 'checkbox', role: 'switch', checked: soundOn(), onchange: ({ target }) => { setSound(target.checked); play('right', { run: 5 }); } }));

/** Công tắc nhạc nền khi đánh boss. Bật lên thì nghe thử bốn nhịp của bản `tune`. */
export const musicSwitch = (label = 'Nhạc nền', tune = { name: 'fight' }) => h('label', { class: 'switch' }, h('span', null, label),
  h('input', { type: 'checkbox', role: 'switch', checked: musicOn(), onchange: ({ target }) => {
    setMusic(target.checked);
    if (target.checked) startMusic(tune.name, { ...tune, el: target, bars: 4 }); else stopMusic();
  } }));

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
