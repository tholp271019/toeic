// Đánh boss: bảy màn ứng với bảy part, chế độ khó, boss tuần dựng từ câu từng sai, và boss của từng bài ngữ pháp ở Tháp Ngữ pháp. Từng câu được chữa ngay và tính như làm quiz.
import { avatarOf } from './gear.js';
import { PARTS, shortPart } from './books.js';
import { cutIn, endScene, fighter, makeArena } from './boss-arena.js';
import { calm, clearFx } from './boss-fx.js';
import { BOSSES, WEEK_BOSSES, bossArt, bossPicture, lessonArt, lessonBoss, lessonStrike } from './bosses.js';
import { chestReward } from './chest.js';
import { BOSS, CANDY_TURNS, LESSON_BOSS, ULT } from './config.js';
import { buildExam } from './exam.js';
import { HEARTS, fightOf, isWeekDone, rulesOf, stagesOf, weekKey, weekList, weekTurn } from './fight.js';
import { dayKey } from './game.js';
import { unlockAudio, whenHeard } from './listening.js';
import { startMusic, stopMusic } from './music.js';
import { earnings, missingScreen, musicSwitch, soundSwitch } from './pieces.js';
import { earnedSince, finishFight, mark, spendItem } from './progress.js';
import { homeOf, lessons, quality, questionsIn } from './scope.js';
import * as store from './store.js';
import { backLink, band, button, fuse, go, h, heading, icon, linkButton, page, toast } from './ui.js';
import { askAll, missedSection, notice, sessionHead } from './view-session.js';
import { floorList, floorOf, floorsOf } from './tower.js';
import { KIT } from './wares.js';

const EXIT = '#/bosses';
const TOWER = '#/tower';
const WEEK = 'week';
const stages = () => stagesOf(questionsIn('*'), quality, store.wallet.bosses);
export const wonText = ({ lost }) => (lost ? `Đã hạ, sai ${lost} câu` : 'Đã hạ, không sai câu nào');
const owned = (id) => store.wallet.kit[id] ?? 0;
/** Nhạc nền: chỉ có ở boss phần đọc và boss ngữ pháp, mỗi part một tông. Boss tuần có thể ra câu nghe nên không có. */
const TUNE = { part5: { name: 'fight' }, part6: { name: 'fight', shift: 3 }, part7: { name: 'fight', shift: -2 } };
const nap = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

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

/** Đòn liên tiếp, khiên và số tim. `broke`: vừa mất một tim, trái tim đó vỡ ra. */
function statusRow({ hearts, shield, run }, broke = false) {
  const text = [`Còn ${hearts} tim`, shield && 'còn khiên', run > 1 && `${run} đòn liên tiếp`].filter(Boolean).join(', ');
  return h('span', { class: 'hearts', role: 'img', 'aria-label': text }, run > 1 && h('b', { class: 'run' }, icon('combo'), `×${run}`),
    shield && icon('shield'), Array.from({ length: HEARTS }, (_, i) => h('i', { class: broke && i === hearts && 'broke' }, icon(i < hearts ? 'heart' : 'lost'))));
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
  for (const [i, { node, index, word }] of picked.reverse().entries()) { // từ cuối lên đầu, để vị trí phía trước không bị xê dịch
    const rest = node.splitText(index);
    rest.data = rest.data.slice(word.length);
    const hole = h('span', { class: 'bitten', role: 'img', 'aria-label': 'từ bị gặm' });
    hole.style.width = `${word.length * 0.5}em`;
    hole.style.setProperty('--i', picked.length - i); // các từ bị gặm lần lượt từ trên xuống
    rest.before(hole);
  }
}

/**
 * Đối thủ của một trận: tên, hình (`art`, xem bossArt), chiêu và nơi quay về. `list(size)` ra đề, `prize` là rương khi hạ lần đầu, `closed` là lý do chưa đánh được.
 * `id`: một part, 'week', hoặc mã của một bài ngữ pháp. Không có boss nào ứng với `id` thì trả về undefined.
 */
function foeFor(id, mode) {
  const before = store.wallet.bosses[id];
  if (id === WEEK) {
    const boss = weekBoss();
    return {
      ...boss, art: bossArt(boss.id), place: 'Boss tuần', under: 'Tuần này', exit: EXIT, beaten: boss.done, prize: BOSS.week, how: { week: boss.week },
      first: 'Hạ trong tuần này được rương. ', note: 'Đề gồm các câu bạn từng làm sai, câu để lâu nhất đứng trước.', list: (size) => weekQuestions(size) ?? weekQuestions(BOSS.size),
      closed: !weekQuestions(BOSS.size) && ['Chưa đủ câu', `Boss tuần cần ít nhất ${BOSS.week.least} câu bạn từng làm sai.`],
    };
  }
  const unit = store.units.get(id);
  if (unit?.grammar) {
    const { foe, number, state, left } = floorOf(unit, store.answers, store.wallet.bosses);
    const { title_vi: title } = unit.grammar;
    return {
      ...foe, art: lessonArt(number, foe.sign), strike: lessonStrike(number), place: `Tầng ${number}`, under: `Bài ${number}: ${title}`, exit: TOWER, lesson: unit, beaten: before?.wins > 0, prize: LESSON_BOSS,
      how: { title: `Hạ boss ${foe.name}`, prize: LESSON_BOSS }, first: 'Hạ lần đầu được rương. ', note: 'Đề lấy từ bài tập của bài này, câu bạn đang sai đứng trước.', list: (size) => floorList(questionsIn(id), store.answers, size),
      closed: state === 'lack' ? ['Chưa đủ câu', `Bài này có ít hơn ${BOSS.size} câu nên không có boss.`] : state === 'locked' && ['Tầng này chưa mở', `Làm thêm ${left} câu của bài "${title}" rồi quay lại.`],
    };
  }
  const stage = stages().find((s) => s.part === id);
  if (!stage) return undefined;
  const beaten = before?.wins > 0;
  const hard = mode === 'hard' && beaten && stage.hard;
  return {
    ...BOSSES[id], art: bossArt(id), place: `Màn ${stage.number}${hard ? ', khó' : ''}`, under: [PARTS[id], hard ? ', chế độ khó' : beaten && `. ${wonText(before)}.`], exit: EXIT, stage, hard, beaten,
    prize: hard ? BOSS.hard : BOSS, how: { hard }, first: hard ? 'Thắng lần đầu ở chế độ khó được rương. ' : 'Hạ lần đầu được rương. ', rewarded: hard ? before.hard > 0 : beaten,
    list: (size) => buildExam(questionsIn('*'), store.answers, quality, { [id]: size }).questions,
    closed: !stage.enough ? ['Chưa đủ câu', `Cần ít nhất ${BOSS.size} câu ${shortPart(id)} dùng được trên máy này. Nạp gói ZIP của sách ở trang Dữ liệu.`] : stage.state === 'locked' && ['Màn này chưa mở', 'Hạ boss của màn trước rồi quay lại.'],
  };
}

/** `id`: một part, 'week' hoặc mã bài ngữ pháp. `mode`: 'hard' là chế độ khó. */
export function bossScreen(id, mode) {
  const foe = foeFor(id, mode);
  if (!foe) return missingScreen();
  const { name, habit, trick, strike, art, place, exit, stage, lesson, hard = false, beaten, rewarded = beaten } = foe;
  const before = store.wallet.bosses[id];
  const tune = lesson ? { name: 'tower' } : TUNE[id];
  const home = exit === TOWER ? 'Về tháp' : 'Về các màn';
  if (foe.closed) {
    const [title, text] = foe.closed;
    return [notice('*', title, text, h('div', { class: 'stack' }, lesson && linkButton('Mở bài học', homeOf(id), 'marker'), linkButton(home, exit, lesson ? '' : 'marker')))];
  }
  const root = h('div', { class: 'session' });
  const bag = new Set(); // vật phẩm mang vào trận
  let stopTimer = () => {};
  let gone = false; // đã rời màn này, đừng bật nhạc lại
  addEventListener('hashchange', () => { gone = true; stopTimer(); clearFx(); stopMusic(); }, { once: true });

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
      h('div', { class: 'finish boss-stage' }, fighter(art, { tone: hard ? 'rage' : '' }).el,
        h('div', { class: 'stack' }, h('p', null, foe.under), h('h2', null, name), h('p', null, habit)),
        h('ul', { class: 'exam-rules' },
          h('li', null, `Boss có ${rules.life} máu. Đúng liên tiếp thì đòn mạnh dần, từ ${BOSS.hits[0]} lên ${BOSS.hits.at(-1)}.`),
          h('li', null, `Bạn có ${HEARTS} tim. Sai một câu thì trúng đòn `, h('b', null, `"${strike.title}"`), ' và mất một tim.'),
          trick && h('li', null, h('b', null, `Chiêu "${trick.title}"`), hard ? ', dùng ngay từ đầu. ' : ', dùng khi còn nửa máu. ', trick.detail),
          foe.note && h('li', null, foe.note),
          !rewarded && h('li', null, foe.first, chestReward(foe.prize))),
        h('div', { class: 'kit-bar', role: 'group', 'aria-label': 'Vật phẩm mang theo' }, h('p', { class: 'small' }, 'Mang theo vật phẩm'), h('div', { class: 'kit-picks' }, kit)),
        h('div', null, soundSwitch(), tune && musicSwitch('Nhạc nền', tune)),
        h('div', { class: 'stack' }, button('Vào trận', begin, 'marker'),
          stage && beaten && (hard ? linkButton('Về chế độ thường', `#/boss/${id}`) : stage.hard && linkButton([icon('crown'), before.hard ? 'Chế độ khó, đã thắng' : 'Chế độ khó'], `#/boss/${id}/hard`)),
          lesson && linkButton('Xem lại bài học', homeOf(id)),
          linkButton('Để sau', exit)))));
  }

  async function begin() {
    unlockAudio();
    const rules = rulesOf({ hard, shield: bag.has('shield'), ult: Boolean(avatarOf(store.wallet).ult) });
    const list = foe.list(rules.size);
    const start = mark();
    const fight = (results) => fightOf(results, rules);
    let calmTill = 0; // kẹo ngủ còn hiệu lực tới trước câu này
    let shielded = rules.shield; // khiên chưa trừ khỏi túi
    const trickAt = (index, results) => (trick && index >= calmTill && fight(results).rage ? trick : null);
    const useUp = (item) => { bag.delete(item); return spendItem(item).catch(() => toast('Chưa trừ được vật phẩm.')); };
    const arena = makeArena({ name, art, strike, rules, status: statusRow, music: Boolean(tune), title: `Đánh boss ${name}`, exit });
    const field = h('div', { class: 'fight-body' });
    let saved; // kết quả được lưu ngay khi phân thắng bại, chưa diễn xong mà thoát app thì cũng không mất
    root.className = 'session fight';
    root.replaceChildren(arena.el, field);
    arena.show(fight([]));
    await cutIn({ tag: hard ? 'HARD MODE' : 'BOSS FIGHT', title: name, text: hard && trick ? `Dùng chiêu "${trick.title}" ngay từ đầu.` : stage ? PARTS[id] : lesson ? foe.under : place, art, tone: hard ? 'rage' : '', ms: 1500 });
    if (!root.isConnected) return;
    arena.enter();
    const music = (rage) => { if (tune && !gone) startMusic(tune.name, { ...tune, rage, el: root }); };
    music(fight([]).rage);

    /** Chạy đồng hồ cho câu đang hỏi. Hết giờ thì tính là sai. */
    function countdown(seconds, expire) {
      stopTimer();
      const clock = fuse(seconds, expire);
      stopTimer = clock.stop;
      arena.clock(clock.el);
    }

    /** Diễn lại câu vừa trả lời: chém, trúng đòn, nổi giận, hay kết thúc trận. */
    async function perform(results, end) {
      const [before, now] = [fight(results.slice(0, -1)), fight(results)];
      if (now.blocked && shielded) { shielded = false; useUp('shield'); }
      const over = now.won || now.lost;
      if (over) saved = finishFight(id, now, foe.how).catch(() => toast('Chưa lưu được kết quả trận này.'));
      const wait = results.at(-1) ? arena.hit(now) : arena.strike(now);
      const here = () => root.isConnected && field.querySelector('.note'); // vẫn còn ở câu này, chưa bấm sang câu sau
      const note = here();
      await arena.filmed();
      const late = now.won && !calm() ? Math.max(0, wait - 520) : 0; // đòn cuối trúng rồi boss mới ngã
      if (now.won) arena.fall(late);
      if (over) stopMusic();
      const news = !over && now.rage && !before.rage;
      if (!over && !news) return;
      await nap(over ? (now.won ? 1900 + late : 2000) : wait + 150);
      if (here() !== note) return;
      if (news) {
        arena.rage(now);
        stopMusic();
        await cutIn({ tag: 'RAGE MODE', title: `${name} nổi giận!`, text: trick ? `Chiêu "${trick.title}": ${trick.detail}` : 'Còn nửa máu nữa là hạ được.', art, tone: 'rage', ms: 3200 });
        music(true);
        note.focus({ preventScroll: true });
      } else if (!calm()) end(); // máy tắt chuyển động thì để người học tự bấm Xem kết quả
    }

    /** Chiêu của boss và các nút vật phẩm, đặt lên màn hình của một câu. */
    function dress({ q, index, answered, dim, expire, again, end }, results) {
      stopTimer();
      arena.clock();
      const image = root.querySelector('.picture');
      image?.classList.remove('blink');
      arena.low(q.image || q.passage);
      if (answered) { perform(results, end); return; }
      const asleep = Boolean(trick) && index < calmTill && fight(results).rage;
      arena.show(fight(results), asleep);
      const now = trickAt(index, results);
      if (now && now.kind !== 'blink') arena.cast(now.title); // chiêu nhắm mắt thì niệm đúng lúc hình mờ đi
      const quiz = root.querySelector('.quiz');
      if (now?.kind === 'clock') countdown(now.seconds, expire);
      if (now?.kind === 'after') whenHeard(() => { if (quiz.isConnected) countdown(now.seconds, expire); });
      if (now?.kind === 'blink' && image) {
        const timer = setTimeout(() => { if (quiz.isConnected) { image.classList.add('blink'); arena.cast(now.title); } }, now.seconds * 1000);
        stopTimer = () => clearTimeout(timer);
      }
      if (now?.kind === 'bite') { const passage = root.querySelector('.passage'); if (passage) bite(passage); }
      const news = now && !trickAt(index - 1, results.slice(0, -1)) && index > 0 && index >= calmTill;
      if (now) quiz.prepend(h('p', { class: `trick ${news ? 'new' : ''}`, role: news && 'status' }, icon('sword'), h('span', null, h('b', null, news ? `${name} nổi giận: ` : `${now.title}: `), now.detail)));
      const tool = (item, text, use) => h('button', { type: 'button', class: 'btn compact tool', onclick: (e) => { e.currentTarget.disabled = true; use(e.currentTarget); useUp(item); } }, icon(item), text);
      const tools = [
        bag.has('lens') && q.choices.length > 2 && tool('lens', 'Kính lúp', (el) => { dim(); el.remove(); }),
        bag.has('candy') && now && tool('candy', 'Kẹo ngủ', () => { calmTill = index + CANDY_TURNS; toast(`${name} ngủ gật, không dùng chiêu trong ${CANDY_TURNS} câu.`); again(); }),
      ].filter(Boolean);
      if (tools.length) quiz.append(h('div', { class: 'tools' }, tools));
    }

    askAll(field, {
      scope: '*', list, hints: false, dress,
      play: (q, results) => ({ once: { once: true }, fast: { rate: trick?.rate } }[trickAt(results.length, results)?.kind]),
      over: (results) => { const { won, lost } = fight(results); return won || lost; },
      comment: (results, late) => {
        const now = fight(results);
        const text = results.at(-1) ? `${now.ult ? `Chiêu cuối! Sát thương x${ULT.force}, trừ` : now.run > 1 ? `Đòn liên tiếp thứ ${now.run}, trừ` : 'Trừ'} ${now.hit} máu. ${now.won ? `${name} gục rồi.` : `${name} còn ${now.life} máu.`}`
          : `${late ? 'Hết giờ. ' : ''}${name} tung "${strike.title}". ${now.blocked ? 'Khiên đã đỡ giúp bạn, không mất tim.' : now.lost ? 'Bạn hết tim, trận này thua.' : `Bạn còn ${now.hearts} tim.`}`;
        return h('p', { class: 'small' }, text);
      },
      finish: (results) => showEnd(list, results, start, fight(results), saved),
    });
  }

  async function showEnd(list, results, start, fight, saved) {
    stopTimer();
    await saved;
    if (!root.isConnected) return;
    const right = results.filter(Boolean).length;
    const next = fight.won && stage && !hard && stages().find((s) => s.state === 'open');
    const harder = fight.won && stage && !hard && !next && stage.hard && !store.wallet.bosses[id].hard;
    const above = fight.won && lesson && floorsOf(lessons(), store.answers, store.wallet.bosses).find((floor) => floor.state === 'open');
    const missed = list.slice(0, results.length).filter((_, i) => !results[i]);
    const review = missedSection(missed) || null;
    const again = button('Đánh lại', () => go(`#/boss/${encodeURIComponent(id)}${hard ? '/hard' : ''}`), next || harder || above ? '' : 'primary');
    root.className = 'session';
    root.replaceChildren(
      endScene({ won: fight.won, art, exit },
        h('p', { class: 'verdict-line' }, fight.won ? `Đã hạ ${name}` : `${name} vẫn đứng vững`),
        h('p', null, `Đúng ${right}, sai ${missed.length}. `, fight.won ? (missed.length ? `Bạn còn ${fight.hearts} tim.` : 'Bạn không sai câu nào.') : `${name} còn ${fight.life} máu.`),
        fight.best > 2 && h('p', { class: 'doubled' }, icon('combo'), `Chuỗi đòn dài nhất: ${fight.best}`),
        earnings(earnedSince(start), { pause: calm() ? undefined : 2600 }), // để chữ VICTORY hiện xong rồi mới tới rương
      ),
      h('div', { class: 'wrap page' },
        h('div', { class: 'stack' },
          !fight.won && again,
          !fight.won && review && button(`Ôn ${missed.length} câu sai`, () => { review.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); review.querySelector('h2').focus({ preventScroll: true }); }),
          next && linkButton(`Tới màn ${next.number}: ${BOSSES[next.part].name}`, `#/boss/${next.part}`, 'primary'),
          harder && linkButton([icon('crown'), 'Thử chế độ khó'], `#/boss/${id}/hard`, 'primary'),
          above && linkButton(`Lên tầng ${above.number}: ${above.foe.name}`, `#/boss/${encodeURIComponent(above.id)}`, 'primary'),
          lesson && !fight.won && linkButton('Xem lại bài học', homeOf(id)),
          fight.won && again, linkButton(home, exit)),
        review));
    review?.querySelector('h2').setAttribute('tabindex', '-1');
    scrollTo(0, 0);
    root.querySelector('h1').focus();
  }

  intro();
  return [root];
}
