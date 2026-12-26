// Đánh boss: bảy màn ứng với bảy part, chế độ khó, boss tuần dựng từ câu từng sai, và boss của từng bài ngữ pháp ở Tháp Ngữ pháp. Từng câu được chữa ngay và tính như làm quiz.
import { PARTS, shortPart } from './books.js';
import { BOSSES, WEEK_BOSSES, bossPicture, lessonBoss } from './bosses.js';
import { chestReward } from './chest.js';
import { BOSS, CANDY_TURNS, LESSON_BOSS } from './config.js';
import { buildExam } from './exam.js';
import { HEARTS, fightOf, isWeekDone, rulesOf, stagesOf, weekKey, weekList, weekTurn } from './fight.js';
import { dayKey } from './game.js';
import { unlockAudio, whenHeard } from './listening.js';
import { earnings, missingScreen } from './pieces.js';
import { earnedSince, finishFight, mark, spendItem } from './progress.js';
import { bits } from './scene.js';
import { homeOf, lessons, quality, questionsIn } from './scope.js';
import * as store from './store.js';
import { backLink, band, button, fuse, go, h, heading, icon, linkButton, meter, page, toast } from './ui.js';
import { askAll, missedSection, notice, sessionHead } from './view-session.js';
import { floorList, floorOf, floorsOf } from './tower.js';
import { KIT } from './wares.js';

const EXIT = '#/bosses';
const TOWER = '#/tower';
const WEEK = 'week';
const stages = () => stagesOf(questionsIn('*'), quality, store.wallet.bosses);
export const wonText = ({ lost }) => (lost ? `Đã hạ, sai ${lost} câu` : 'Đã hạ, không sai câu nào');
const owned = (id) => store.wallet.kit[id] ?? 0;

/** Boss của tuần này. */
export function weekBoss() {
  const week = weekKey(dayKey());
  return { ...WEEK_BOSSES[weekTurn(week, WEEK_BOSSES.length)], week, done: isWeekDone(store.wallet.bosses, week) };
}
const weekQuestions = (size) => weekList(questionsIn('*'), store.answers, quality, size);

/* ---------- Bản đồ các màn ---------- */

function weekCard() {
  const boss = weekBoss();
  const ready = Boolean(weekQuestions(BOSS.size));
  return h('section', null, h('h2', null, 'Boss tuần này'),
    h('div', { class: 'card boss-card' }, bossPicture(boss.id, boss.done ? 'down' : ready ? '' : 'locked'), h('div', { class: 'stack' },
      h('p', { class: 'meaning' }, boss.name), h('p', { class: 'muted' }, boss.habit),
      boss.done ? h('p', { class: 'state-done small' }, 'Đã hạ. Thứ Hai tới có boss khác.') : chestReward(BOSS.week)),
    ready ? linkButton(boss.done ? 'Đánh lại' : 'Tới trận', `#/boss/${WEEK}`, boss.done ? '' : 'primary')
      : h('p', { class: 'muted small wide' }, `Boss tuần lấy đề từ câu bạn từng làm sai. Cần ít nhất ${BOSS.week.least} câu như vậy, hãy làm thêm bài tập trong sách.`)));
}

/** Các vật phẩm đang có. */
const kitSection = () => h('section', null, h('div', { class: 'item-head' }, h('h2', null, 'Vật phẩm'), h('a', { class: 'link small', href: '#/rewards/shop/kit' }, 'Mua thêm')),
  h('ul', { class: 'kit' }, KIT.map((item) => h('li', { class: owned(item.id) ? '' : 'none' }, icon(item.id), h('b', null, `${item.title} ×${owned(item.id)}`), h('small', null, item.detail)))));

/** Lối sang tháp có boss của từng bài ngữ pháp. */
function towerLine() {
  const floors = floorsOf(lessons(), store.answers, store.wallet.bosses);
  return floors.length > 0 && h('section', null, h('h2', null, 'Boss ngữ pháp'), h('ul', { class: 'list' }, h('li', null, h('a', { class: 'action stage-row', href: TOWER }, lessonBoss(1),
    h('span', null, h('b', null, 'Tháp Ngữ pháp'), h('small', null, `Đã hạ ${floors.filter(({ state }) => state === 'done').length}/${floors.length} boss, mỗi bài một tầng`)), icon('next')))));
}

export function bossesScreen() {
  const list = stages();
  const next = list.find((stage) => stage.state === 'open');
  const beaten = list.filter((stage) => stage.state === 'done').length;
  const row = ({ part, number, state, enough }) => {
    const { name } = BOSSES[part];
    const won = store.wallet.bosses[part];
    const body = [bossPicture(part, state === 'done' ? 'down' : state === 'open' ? '' : 'locked'),
      h('span', null, h('b', null, `Màn ${number}: ${name}`), h('small', null, PARTS[part]),
        h('small', { class: state === 'done' && 'state-done' }, state === 'done' ? wonText(won) : state === 'open' ? 'Đang chờ bạn' : state === 'lack' ? 'Máy này chưa đủ câu' : 'Hạ boss trước để mở'),
        won?.hard > 0 && h('small', { class: 'hard-won' }, icon('crown'), 'Đã thắng chế độ khó')),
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
          h('p', { class: 'muted' }, beaten === list.length ? 'Giờ thử chế độ khó: boss nhiều máu hơn, và dùng chiêu ngay từ đầu.' : 'Nạp gói ZIP của sách ở trang Dữ liệu để có đủ câu cho các màn còn lại.')),
      weekCard(),
      towerLine(),
      h('section', null, h('h2', null, 'Các màn'), h('ul', { class: 'list' }, list.map(row))),
      kitSection(),
      h('p', { class: 'muted small' }, 'Đúng liên tiếp thì đòn mạnh dần. Boss còn nửa máu thì nổi giận và dùng chiêu. Hạ được boss thì mở chế độ khó, có rương riêng.')),
  ];
}

/* ---------- Trận đấu ---------- */

function statusRow({ hearts, shield, run }) {
  const text = [`Còn ${hearts} tim`, shield && 'còn khiên', run > 1 && `${run} đòn liên tiếp`].filter(Boolean).join(', ');
  return h('span', { class: 'hearts', role: 'img', 'aria-label': text }, run > 1 && h('b', { class: 'run' }, icon('combo'), `×${run}`),
    shield && icon('shield'), Array.from({ length: HEARTS }, (_, i) => icon(i < hearts ? 'heart' : 'lost')));
}

/** Che bớt vài từ trong đoạn văn, tránh chỗ trống và các từ sát nó. Từ bị che cách đều nhau. */
function bite(passage, share = 0.07) {
  const FAR = 45; // số chữ tính từ chỗ trống
  const nodes = [...passage.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
  const spots = nodes.flatMap((node, i) => [...node.data.matchAll(/(?<![\w_(])[a-z]{4,}(?![\w_])/g)]
    .filter(({ index, 0: word }) => (i === nodes.length - 1 || index + word.length < node.length - FAR) && (i === 0 || index > FAR) && !/_/.test(node.data.slice(Math.max(0, index - 12), index + word.length + 12)))
    .map(({ index, 0: word }) => ({ node, index, word })));
  const count = Math.min(spots.length, Math.max(3, Math.round(passage.textContent.split(/\s+/).length * share)));
  const step = spots.length / Math.max(1, count);
  const picked = Array.from({ length: count }, (_, i) => spots[Math.floor(i * step + Math.random() * step)]);
  for (const { node, index, word } of picked.reverse()) { // từ cuối lên đầu, để vị trí phía trước không bị xê dịch
    const rest = node.splitText(index);
    rest.data = rest.data.slice(word.length);
    const hole = h('span', { class: 'bitten', role: 'img', 'aria-label': 'từ bị gặm' });
    hole.style.width = `${word.length * 0.5}em`;
    rest.before(hole);
  }
}

/**
 * Đối thủ của một trận: tên, hình, chiêu và nơi quay về. `list(size)` ra đề, `prize` là rương khi hạ lần đầu, `closed` là lý do chưa đánh được.
 * `id`: một part, 'week', hoặc mã của một bài ngữ pháp. Không có boss nào ứng với `id` thì trả về undefined.
 */
function foeFor(id, mode) {
  const before = store.wallet.bosses[id];
  if (id === WEEK) {
    const boss = weekBoss();
    return {
      ...boss, picture: (state) => bossPicture(boss.id, state), place: 'Boss tuần', under: 'Tuần này', exit: EXIT, beaten: boss.done, prize: BOSS.week, how: { week: boss.week },
      first: 'Hạ trong tuần này được rương. ', note: 'Đề gồm các câu bạn từng làm sai, câu để lâu nhất đứng trước.', list: (size) => weekQuestions(size) ?? weekQuestions(BOSS.size),
      closed: !weekQuestions(BOSS.size) && ['Chưa đủ câu', `Boss tuần cần ít nhất ${BOSS.week.least} câu bạn từng làm sai.`],
    };
  }
  const unit = store.units.get(id);
  if (unit?.grammar) {
    const { foe, number, state, left } = floorOf(unit, store.answers, store.wallet.bosses);
    const { title_vi: title } = unit.grammar;
    return {
      ...foe, picture: (now) => lessonBoss(number, now, foe.sign), place: `Tầng ${number}`, under: `Bài ${number}: ${title}`, exit: TOWER, lesson: unit, beaten: before?.wins > 0, prize: LESSON_BOSS,
      how: { title: `Hạ boss ${foe.name}`, prize: LESSON_BOSS }, first: 'Hạ lần đầu được rương. ', note: 'Đề lấy từ bài tập của bài này, câu bạn đang sai đứng trước.', list: (size) => floorList(questionsIn(id), store.answers, size),
      closed: state === 'lack' ? ['Chưa đủ câu', `Bài này có ít hơn ${BOSS.size} câu nên không có boss.`] : state === 'locked' && ['Tầng này chưa mở', `Làm thêm ${left} câu của bài "${title}" rồi quay lại.`],
    };
  }
  const stage = stages().find((s) => s.part === id);
  if (!stage) return undefined;
  const beaten = before?.wins > 0;
  const hard = mode === 'hard' && beaten && stage.hard;
  return {
    ...BOSSES[id], picture: (state) => bossPicture(id, state), place: `Màn ${stage.number}${hard ? ', khó' : ''}`, under: [PARTS[id], hard ? ', chế độ khó' : beaten && `. ${wonText(before)}.`], exit: EXIT, stage, hard, beaten,
    prize: hard ? BOSS.hard : BOSS, how: { hard }, first: hard ? 'Thắng lần đầu ở chế độ khó được rương. ' : 'Hạ lần đầu được rương. ', rewarded: hard ? before.hard > 0 : beaten,
    list: (size) => buildExam(questionsIn('*'), store.answers, quality, { [id]: size }).questions,
    closed: !stage.enough ? ['Chưa đủ câu', `Cần ít nhất ${BOSS.size} câu ${shortPart(id)} dùng được trên máy này. Nạp gói ZIP của sách ở trang Dữ liệu.`] : stage.state === 'locked' && ['Màn này chưa mở', 'Hạ boss của màn trước rồi quay lại.'],
  };
}

/** `id`: một part, 'week' hoặc mã bài ngữ pháp. `mode`: 'hard' là chế độ khó. */
export function bossScreen(id, mode) {
  const foe = foeFor(id, mode);
  if (!foe) return missingScreen();
  const { name, habit, trick, picture, place, exit, stage, lesson, hard = false, beaten, rewarded = beaten } = foe;
  const before = store.wallet.bosses[id];
  const home = exit === TOWER ? 'Về tháp' : 'Về các màn';
  if (foe.closed) {
    const [title, text] = foe.closed;
    return [notice('*', title, text, h('div', { class: 'stack' }, lesson && linkButton('Mở bài học', homeOf(id), 'marker'), linkButton(home, exit, lesson ? '' : 'marker')))];
  }
  const root = h('div', { class: 'session' });
  const bag = new Set(); // vật phẩm mang vào trận
  let stopTimer = () => {};
  addEventListener('hashchange', () => stopTimer(), { once: true });

  function intro() {
    const rules = rulesOf({ hard });
    const kit = KIT.map((item) => {
      const have = owned(item.id);
      const el = h('button', { type: 'button', class: 'kit-pick', 'aria-pressed': 'false', disabled: !have || (item.id === 'candy' && !trick), onclick: () => {
        if (!bag.delete(item.id)) bag.add(item.id);
        el.setAttribute('aria-pressed', String(bag.has(item.id)));
      } }, icon(item.id), h('b', null, item.title), h('small', null, have ? `Có ${have}` : 'Chưa có'));
      return el;
    });
    root.className = 'session on-band';
    root.replaceChildren(h('div', { class: 'wrap' }, sessionHead('*', place, null, '', exit),
      h('div', { class: `finish boss-stage ${hard ? 'rage' : ''}` }, picture(''),
        h('div', { class: 'stack' }, h('p', null, foe.under), h('h2', null, name), h('p', null, habit)),
        h('ul', { class: 'exam-rules' },
          h('li', null, `Boss có ${rules.life} máu. Đúng liên tiếp thì đòn mạnh dần, từ ${BOSS.hits[0]} lên ${BOSS.hits.at(-1)}.`),
          h('li', null, `Bạn có ${HEARTS} tim, sai một câu mất một tim.`),
          trick && h('li', null, h('b', null, `Chiêu "${trick.title}"`), hard ? ', dùng ngay từ đầu. ' : ', dùng khi còn nửa máu. ', trick.detail),
          foe.note && h('li', null, foe.note),
          !rewarded && h('li', null, foe.first, chestReward(foe.prize))),
        h('div', { class: 'kit-bar', role: 'group', 'aria-label': 'Vật phẩm mang theo' }, h('p', { class: 'small' }, 'Mang theo vật phẩm'), h('div', { class: 'kit-picks' }, kit)),
        h('div', { class: 'stack' }, button('Vào trận', begin, 'marker'),
          stage && beaten && (hard ? linkButton('Về chế độ thường', `#/boss/${id}`) : stage.hard && linkButton([icon('crown'), before.hard ? 'Chế độ khó, đã thắng' : 'Chế độ khó'], `#/boss/${id}/hard`)),
          lesson && linkButton('Xem lại bài học', homeOf(id)),
          linkButton('Để sau', exit)))));
  }

  function begin() {
    unlockAudio();
    const rules = rulesOf({ hard, shield: bag.has('shield') });
    const list = foe.list(rules.size);
    const start = mark();
    const fight = (results) => fightOf(results, rules);
    let calm = 0; // kẹo ngủ còn hiệu lực tới trước câu này
    let shielded = rules.shield; // khiên chưa trừ khỏi túi
    const trickAt = (index, results) => (trick && index >= calm && fight(results).rage ? trick : null);
    const useUp = (item) => { bag.delete(item); return spendItem(item).catch(() => toast('Chưa trừ được vật phẩm.')); };
    root.className = 'session';

    /** Chạy đồng hồ cho câu đang hỏi. Hết giờ thì tính là sai. */
    function countdown(seconds, expire) {
      stopTimer();
      const clock = fuse(seconds, expire);
      stopTimer = clock.stop;
      root.querySelector('.quiz')?.prepend(clock.el);
    }

    /** Chiêu của boss và các nút vật phẩm, đặt lên màn hình của một câu. */
    function dress({ q, index, answered, dim, expire, again }, results) {
      stopTimer();
      const image = root.querySelector('.picture');
      image?.classList.remove('blink');
      if (answered) return;
      const now = trickAt(index, results);
      const quiz = root.querySelector('.quiz');
      if (now?.kind === 'clock') countdown(now.seconds, expire);
      if (now?.kind === 'after') whenHeard(() => { if (quiz.isConnected) countdown(now.seconds, expire); });
      if (now?.kind === 'blink' && image) {
        const timer = setTimeout(() => { if (quiz.isConnected) image.classList.add('blink'); }, now.seconds * 1000);
        stopTimer = () => clearTimeout(timer);
      }
      if (now?.kind === 'bite') { const passage = root.querySelector('.passage'); if (passage) bite(passage); }
      const news = now && !trickAt(index - 1, results.slice(0, -1)) && index > 0 && index >= calm;
      if (now) quiz.prepend(h('p', { class: `trick ${news ? 'new' : ''}`, role: news && 'status' }, icon('sword'), h('span', null, h('b', null, news ? `${name} nổi giận: ` : `${now.title}: `), now.detail)));
      const tool = (item, text, use) => h('button', { type: 'button', class: 'btn compact tool', onclick: (e) => { e.currentTarget.disabled = true; use(e.currentTarget); useUp(item); } }, icon(item), text);
      const tools = [
        bag.has('lens') && q.choices.length > 2 && tool('lens', 'Kính lúp', (el) => { dim(); el.remove(); }),
        bag.has('candy') && now && tool('candy', 'Kẹo ngủ', () => { calm = index + CANDY_TURNS; toast(`${name} ngủ gật, không dùng chiêu trong ${CANDY_TURNS} câu.`); again(); }),
      ].filter(Boolean);
      if (tools.length) quiz.append(h('div', { class: 'tools' }, tools));
    }

    askAll(root, {
      scope: '*', title: `Đánh boss ${name}`, list, exit, hints: false, dress,
      play: (q, results) => ({ once: { once: true }, fast: { rate: trick?.rate } }[trickAt(results.length, results)?.kind]),
      over: (results) => { const { won, lost } = fight(results); return won || lost; },
      top: (results, index) => {
        const now = fight(results);
        const fresh = results.length > index;
        if (fresh && now.blocked && shielded) { shielded = false; useUp('shield'); }
        const state = !now.life ? 'down' : fresh && now.hit ? 'hit' : '';
        const life = meter(now.life, rules.life);
        if (fresh && now.hit > 0) life.firstChild.style.setProperty('--from', `${((now.life + now.hit) / rules.life) * 100}%`); // thanh máu tụt dần từ mức trước đòn
        return [h('span', { class: `foe ${now.rage && now.life ? 'rage' : ''}`, role: 'img', 'aria-label': `${name} còn ${now.life} máu trên ${rules.life}` },
          h('span', { class: 'foe-face' }, picture(state), fresh && now.hit > 0 && h('b', { class: 'damage' }, `-${now.hit}`)), life), statusRow(now)];
      },
      comment: (results, late) => {
        const now = fight(results);
        const text = results.at(-1) ? `${now.run > 1 ? `Đòn liên tiếp thứ ${now.run}, trừ` : 'Trừ'} ${now.hit} máu. ${now.won ? `${name} gục rồi.` : `${name} còn ${now.life} máu.`}`
          : `${late ? 'Hết giờ. ' : ''}${now.blocked ? 'Khiên đã đỡ giúp bạn, không mất tim.' : now.lost ? 'Bạn hết tim, trận này thua.' : `Bạn còn ${now.hearts} tim.`}`;
        return h('p', { class: 'small' }, text);
      },
      finish: (results) => end(list, results, start, fight(results)),
    });
  }

  async function end(list, results, start, fight) {
    stopTimer();
    try {
      await finishFight(id, fight, foe.how);
    } catch {
      toast('Chưa lưu được kết quả trận này.');
    }
    if (!root.isConnected) return;
    const right = results.filter(Boolean).length;
    const next = fight.won && stage && !hard && stages().find((s) => s.state === 'open');
    const harder = fight.won && stage && !hard && !next && stage.hard && !store.wallet.bosses[id].hard;
    const above = fight.won && lesson && floorsOf(lessons(), store.answers, store.wallet.bosses).find((floor) => floor.state === 'open');
    const missed = list.slice(0, results.length).filter((_, i) => !results[i]);
    root.replaceChildren(
      band(`boss-end ${fight.won ? 'beaten' : ''}`, fight.won && bits(), sessionHead('*', 'Kết quả', null, '', exit),
        picture(fight.won ? 'down' : ''),
        h('p', { class: 'verdict-line' }, fight.won ? `Đã hạ ${name}` : `${name} vẫn đứng vững`),
        h('p', null, `Đúng ${right}, sai ${missed.length}. `, fight.won ? (missed.length ? `Bạn còn ${fight.hearts} tim.` : 'Bạn không sai câu nào.') : `${name} còn ${fight.life} máu.`),
        fight.best > 2 && h('p', { class: 'doubled' }, icon('combo'), `Chuỗi đòn dài nhất: ${fight.best}`),
        earnings(earnedSince(start))),
      h('div', { class: 'wrap page' },
        h('div', { class: 'stack' },
          next && linkButton(`Tới màn ${next.number}: ${BOSSES[next.part].name}`, `#/boss/${next.part}`, 'primary'),
          harder && linkButton([icon('crown'), 'Thử chế độ khó'], `#/boss/${id}/hard`, 'primary'),
          above && linkButton(`Lên tầng ${above.number}: ${above.foe.name}`, `#/boss/${encodeURIComponent(above.id)}`, 'primary'),
          lesson && !fight.won && linkButton('Xem lại bài học', homeOf(id), 'primary'),
          button('Đánh lại', () => go(`#/boss/${encodeURIComponent(id)}${hard ? '/hard' : ''}`), next || harder || above || (lesson && !fight.won) ? '' : 'primary'), linkButton(home, exit)),
        missedSection(missed)));
    scrollTo(0, 0);
    root.querySelector('h1').focus();
  }

  intro();
  return [root];
}
