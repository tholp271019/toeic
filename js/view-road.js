// Lộ trình 0 → 990: bản đồ các chặng, trang một màn, và thẻ Màn hôm nay ở trang Học. Luật nằm ở js/road.js.
import { avatarBody, matePicture } from './avatar-draw.js';
import { bookOf, shortPart } from './books.js';
import { chestPicture, chestReward } from './chest.js';
import { MOCKS, MOCK_FRESH, ROAD, TARGET } from './config.js';
import { EXAM_PARTS, LISTENING } from './exam.js';
import { dayKey, isSunday } from './game.js';
import { avatarOf } from './gear.js';
import { isCalm } from './motion.js';
import { redoGoal } from './notebook.js';
import { goalRow } from './pieces.js';
import { comeBack, newLeft, passOver, roadFacts, startStage, today } from './progress.js';
import { LEVELS, gateOf, isStarted, levelNow, levelOf, levelsIn, placement, roadOf, stateOf, statesOf } from './road.js';
import { pathOf } from './road-path.js';
import { DAILY, LIGHT, STAGES } from './roadmap.js';
import { homeOf, lessons, questionsIn, soundLessons, summarize, usable } from './scope.js';
import * as store from './store.js';
import { nextLesson } from './view-grammar.js';
import { focusLink } from './view-goal.js';
import { action, ask, backLink, band, button, go, h, heading, icon, linkButton, meter, page, toast } from './ui.js';

const enc = encodeURIComponent;
const levelLink = ({ id }) => `#/road/${id}`;
const range = ({ from, to }) => `${from}–${to}`;
const weeksText = ({ weeks }) => (weeks.length > 1 ? `Tuần ${weeks[0]}–${weeks.at(-1)}` : `Tuần ${weeks[0]}`);
const isReal = ({ state }) => state === 'open' || state === 'done';
/** Các việc của một màn. Màn đã qua thì coi như xong hết; màn còn khóa thì việc đếm từ lúc vào màn chưa bắt đầu đếm. */
function rowsOf(level, facts = roadFacts()) {
  const state = stateOf(store.wallet, level);
  return statesOf(level, facts, roadOf(store.wallet).since).map((row) => {
    if (isReal(row) && state === 'done') return { ...row, value: row.target, state: 'done' };
    return state === 'locked' && ['fix', 'weak', 'test'].includes(row.job.kind) ? { ...row, value: 0, target: row.job.need ?? row.job.times, state: 'open' } : row;
  });
}

/* ---------- Một việc của màn ---------- */

const SOON = { dictation: 'Nghe chép chính tả Part 3', shadowing: 'Nhại theo bài nghe Part 3 và 4', reading: 'Bài đọc tiếng Anh thật' };
/** Bài ngữ pháp đang đúng ít nhất trong số bài đã làm; chưa làm bài nào thì là bài nên học tiếp. */
function weakLesson() {
  const done = lessons().map((unit) => ({ unit, s: summarize(unit.unit_id) })).filter(({ s }) => s.answered);
  return done.sort((a, b) => a.s.right / a.s.answered - b.s.right / b.s.answered)[0]?.unit ?? nextLesson();
}
/** Tên các sách góp câu cho việc này. */
const booksOf = (units) => [...new Set(units.map(bookOf))].slice(0, 2).join(', ');

/** Cách hiện một việc: { name, title, href, unit }. `unit`: chữ đứng sau con số. */
function jobInfo({ job, target, unit }, facts) {
  const { units = [] } = facts.dealt?.get(job.id) ?? {};
  switch (job.kind) {
    case 'soon': return { name: 'lock', title: SOON[job.name] };
    case 'words': return { name: 'book', title: job.from ? `Từ vựng ${job.from}–${job.to}` : `Học ${target || ''} từ mới`.replace('  ', ' '), href: `#/cards/${enc(job.id)}/new`, unit: ' từ' };
    case 'part': {
      const text = job.parts.length > 1 ? 'Nghe Part 1 tới Part 4' : job.basics ? 'Câu cơ bản, dạng Part 5' : `Luyện ${shortPart(job.parts[0])}${{ single: ', bài một đoạn', multi: ', bài nhiều đoạn' }[job.passages] ?? ''}`;
      return { name: LISTENING.includes(job.parts[0]) ? 'listen' : 'practice', title: text, href: `#/quiz/${enc(job.id)}/next`, unit: ` câu. ${booksOf(units)}` };
    }
    case 'paper': return { name: 'file', title: units.length ? `${job.times > 1 ? `${job.times} đề` : 'Cả đề'} trong ${booksOf(units)}` : 'Đề hoàn chỉnh trong sách', href: `#/quiz/${enc(job.id)}/next`, unit: ' câu' };
    case 'sounds': return { name: 'sound', title: unit ? `Phát âm bài ${unit.phonics.lesson}: ${unit.phonics.title_vi}` : 'Bài phát âm 44 âm', href: unit ? homeOf(unit.unit_id) : '#/phonics', unit: ' bài' };
    case 'lesson': return { name: 'grammar', title: unit ? `${job.again ? 'Ôn bài' : 'Bài'} ${job.lesson}: ${unit.grammar.title_vi}` : `Bài ngữ pháp ${job.lesson}`, href: unit && homeOf(unit.unit_id), unit: job.again && target < unit?.questions.length ? ' câu đúng' : ' câu' };
    case 'weak': { const weak = weakLesson(); return { name: 'grammar', title: `Đúng ${job.need} câu ngữ pháp ở các bài yếu`, href: weak && homeOf(weak.unit_id), unit: ' câu' }; }
    case 'fix': return { name: 'bug', title: `Đúng ${job.need} câu trong sổ lỗi sai`, href: '#/quiz/*/wrong', unit: ' câu' };
    case 'boss': return job.who === 'part' ? { name: 'sword', title: `Hạ boss của ${target} Part`, href: '#/bosses' } : { name: 'sword', title: `Hạ ${target || job.times} boss ngữ pháp`, href: '#/tower' };
    case 'test': return { name: 'sprint', title: job.times > 1 ? `Thi ${job.times} đề đầy đủ 120 phút` : MOCKS[job.test].title, href: '#/mocks', unit: ' lần' };
    default: return { name: 'cup', title: 'Qua bài kiểm tra của chặng', href: '#/mocks', unit: ' lần đạt' };
  }
}

/** `open`: màn này làm được chưa; màn còn khóa thì chỉ xem. */
function jobRow(row, facts, open) {
  const info = jobInfo(row, facts);
  if (isReal(row)) return goalRow({ ...info, value: row.value, target: row.target, paid: row.state === 'done', href: open && info.href });
  const soon = row.state === 'soon';
  return h('li', null, h('div', { class: 'action idle' }, h('span', { class: 'action-icon' }, icon(info.name)),
    h('span', null, h('b', null, info.title), h('small', null, soon ? 'App chưa có phần này, không tính vào điều kiện qua màn' : 'Máy này chưa có sách cho việc này, nên tạm bỏ qua')),
    soon ? h('span', { class: 'soon' }, 'Sắp có') : h('a', { class: 'link small', href: '#/data' }, 'Nạp sách')));
}

/* ---------- Bản đồ ---------- */

let visited = null; // màn vừa xem ở trang riêng, để lúc quay ra thì đứng đúng chỗ đó
async function move(change, text) {
  try {
    const level = await change();
    visited = null;
    if (text) toast(text);
    go(level ? `#/road/${level.stage + 1}` : '#/road');
  } catch {
    toast('Chưa lưu được. Hãy thử lại.');
  }
}
const start = (stage) => move(() => startStage(stage), `Bắt đầu từ Chặng ${stage + 1}.`);

/** Chưa bắt đầu: xếp chặng theo lần thi gần nhất, hoặc tự chọn. */
function startCard() {
  const found = placement(store.wallet);
  return [
    h('div', { class: 'card' }, h('div', { class: 'stack' },
      h('p', { class: 'meaning' }, found ? `Bạn hợp với Chặng ${found.stage + 1}` : 'Bạn nên bắt đầu ở đâu?'),
      h('p', { class: 'muted' }, found ? `Lần thi gần nhất (${MOCKS[found.mock.kind].title}, ${new Date(found.mock.at).toLocaleDateString('vi-VN')}) được khoảng ${found.score} điểm.`
        : 'Làm bài thi ngắn 30 câu trong 20 phút, app sẽ xếp chặng theo kết quả. Biết trình độ rồi thì tự chọn bên dưới.')),
    h('div', { class: 'stack road-start' }, found ? [button(`Bắt đầu từ Chặng ${found.stage + 1}`, () => start(found.stage), 'primary'), linkButton('Thi lại để xếp chặng', '#/mock/short')] : linkButton('Làm bài xếp chặng', '#/mock/short', 'primary'))),
    h('section', null, h('h2', null, 'Tự chọn chặng'), h('ul', { class: 'list' }, STAGES.map((stage, i) => h('li', null,
      action('road', `Chặng ${i + 1}: ${range(stage)}`, `${stage.title}, ${stage.weeks} tuần.${stage.from < TARGET && TARGET <= stage.to ? ` Mục tiêu ${TARGET} của bạn nằm ở chặng này.` : ''}`, () => start(i)))))),
  ];
}

/** Bốn trạm trên một đường: bấm thì cuộn tới chặng đó. */
function stations() {
  const road = roadOf(store.wallet);
  const jump = (event, i) => { event.preventDefault(); document.getElementById(`stage-${i + 1}`)?.scrollIntoView({ behavior: isCalm() ? 'auto' : 'smooth' }); };
  return h('nav', { class: 'stations', 'aria-label': 'Các chặng' }, STAGES.map((stage, i) => {
    const done = road.stages[i + 1];
    return h('a', { href: `#/road/${i + 1}`, 'data-stage': i + 1, 'aria-current': i === road.stage && 'step', class: done ? 'done' : i === road.stage ? 'now' : '', onclick: (event) => jump(event, i) },
      h('span', { class: 'dot' }, done ? icon('check') : String(i + 1)), h('b', null, `Chặng ${i + 1}`), h('small', null, range(stage)));
  }));
}

const STATE = { done: 'Đã qua', skip: 'Đã bỏ qua', now: 'Đang học', free: 'Ôn thêm lúc nào cũng được', locked: 'Chưa mở' };
/** Hình trên ô, theo việc chính của màn. */
function faceOf({ last, jobs }) {
  const has = (...kinds) => jobs.some(({ kind }) => kinds.includes(kind));
  if (last) return 'cup';
  if (has('boss')) return 'sword';
  if (has('lesson', 'weak')) return 'grammar';
  if (has('test')) return 'sprint';
  if (has('paper')) return 'file';
  return jobs.some(({ parts }) => LISTENING.includes(parts?.[0])) ? 'listen' : 'book';
}

/** Nhân vật đứng trên ô đang học, kèm bạn đồng hành nếu có. */
function hero() {
  const avatar = avatarOf(store.wallet);
  return h('span', { class: 'road-me', 'aria-hidden': 'true' }, avatarBody(avatar, 'happy'), avatar.mate && h('i', null, matePicture(avatar.mate)));
}

const at = ({ x, y }) => `left: ${x}%; top: ${y}px`;
/** Một ô tròn trên đường. Chưa bắt đầu lộ trình thì mọi ô đều hiện hình của mình, để xem trước. */
function levelNode(level, node, facts) {
  const started = isStarted(store.wallet);
  const state = started ? stateOf(store.wallet, level) : 'free';
  const rows = state === 'now' ? rowsOf(level, facts).filter(isReal) : [];
  const done = rows.filter((row) => row.state === 'done').length;
  const text = state === 'now' && rows.length ? `Xong ${done}/${rows.length} việc` : started && state !== 'locked' && state !== 'free' ? STATE[state] : '';
  return h('li', { class: `node ${state === 'skip' ? 'passed' : state}`, 'data-level': level.id, style: `--x: ${node.x}%; top: ${node.y}px` },
    h('button', { type: 'button', 'aria-current': state === 'now' && 'step', onclick: () => openLevel(level) },
      h('span', { class: 'disc', style: `--part: ${rows.length ? done / rows.length : 0}` }, icon(state === 'done' ? 'check' : state === 'locked' ? 'lock' : faceOf(level))),
      h('span', { class: `node-text ${node.side}` }, h('small', null, `Màn ${level.number}`), h('b', null, level.focus), text ? h('small', { class: 'node-state' }, text) : h('span', { class: 'sr-only' }, started ? STATE[state] : ''))),
    state === 'now' && hero());
}

/** Một chặng: dải tên dính ở đầu màn hình khi cuộn, đường đi các màn và rương lớn ở cuối. */
function stageSection(index, facts) {
  const { wallet } = store;
  const road = roadOf(wallet);
  const stage = STAGES[index];
  const levels = levelsIn(index);
  const passed = levels.filter(({ id }) => road.cleared[id]).length;
  const finished = road.stages[index + 1];
  const { nodes, height } = pathOf(levels.length, levels.indexOf(levelNow(wallet)), index % 2 === 1);
  const isPast = ({ id }) => road.cleared[id] || road.skips.includes(id);
  return h('section', { class: 'road-stage', id: `stage-${index + 1}`, 'data-stage': index + 1, 'aria-label': `Chặng ${index + 1}` },
    h('button', { type: 'button', class: 'stage-band', onclick: () => openStage(index) },
      h('span', null, h('small', null, `Chặng ${index + 1} · ${range(stage)} điểm`), h('b', null, stage.title)), h('span', { class: 'stage-count' }, finished ? icon('check') : `${passed}/${levels.length}`), icon('next')),
    h('div', { class: 'road-trail', style: `height: ${height}px` },
      h('div', { 'aria-hidden': 'true' }, nodes.flatMap(({ dots }, i) => dots.map((dot) => h('i', { class: levels[i] && isPast(levels[i]) ? 'road-dot past' : 'road-dot', style: at(dot) })))),
      h('ol', null, levels.map((level, i) => levelNode(level, nodes[i], facts)),
        h('li', { class: `node road-end ${finished ? 'done' : ''}`, style: `--x: 50%; top: ${nodes.at(-1).y}px` },
          h('span', { class: 'prize-box' }, chestPicture(), finished && h('i', null, icon('check'))), h('b', null, finished ? 'Đã qua chặng' : 'Rương lớn khi qua chặng'), !finished && chestReward(ROAD.stageChest)))));
}

/* ---------- Bảng thông tin mở từ một ô ---------- */

/** Bảng trượt lên từ dưới. Bấm ra ngoài, bấm Đóng hoặc sang trang khác thì đóng lại. */
function sheet(label, title, stage, body, foot) {
  const close = () => dialog.close();
  const dialog = h('dialog', { class: 'lesson-dialog road-sheet', 'aria-label': title, 'data-stage': stage + 1, onclick: (event) => { if (event.target === dialog) close(); } },
    h('div', { class: 'lesson-top' }, h('div', null, h('p', { class: 'small' }, label), h('h2', { tabindex: '-1' }, title)),
      h('button', { type: 'button', class: 'close', 'aria-label': 'Đóng', onclick: close }, icon('close'))),
    h('div', { class: 'lesson-body page' }, body), h('div', { class: 'lesson-foot' }, foot(close)));
  dialog.addEventListener('close', () => { removeEventListener('hashchange', close); dialog.remove(); });
  addEventListener('hashchange', close);
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector('h2').focus();
}

function openLevel(level) {
  const facts = roadFacts();
  const started = isStarted(store.wallet);
  const state = stateOf(store.wallet, level);
  const open = started && state !== 'locked';
  const rows = started ? rowsOf(level, facts) : [];
  const real = rows.filter(isReal);
  const next = real.find((row) => row.state === 'open' && jobInfo(row, facts).href);
  const href = level.last ? '#/mocks' : next && jobInfo(next, facts).href;
  sheet(`Màn ${level.number} · ${weeksText(level)} · ${started ? STATE[state] : 'Xem trước'}`, level.focus, level.stage, [
    h('section', null, h('h3', null, 'Trọng tâm'), h('ul', { class: 'road-tasks' }, level.tasks.map((text) => h('li', null, text))),
      !open && h('p', { class: 'muted small' }, started ? 'Màn này mở khi bạn qua các màn trước.' : 'Chọn chặng bắt đầu ở đầu trang thì màn mới mở.')),
    level.last ? gateSection(level.stage) : rows.length > 0 && h('section', null, h('div', { class: 'item-head' }, h('h3', null, 'Việc cần làm'), real.length > 0 && h('b', { class: 'count-text' }, `${real.filter((row) => row.state === 'done').length}/${real.length}`)),
      h('ul', { class: 'list' }, rows.map((row) => jobRow(row, facts, open)))),
    !level.last && h('p', { class: 'road-prize' }, h('b', null, state === 'done' ? 'Đã nhận rương' : 'Qua màn được'), chestReward(ROAD.levelChest)),
  ], (close) => [
    open && href ? linkButton(level.last ? 'Vào thi' : state !== 'now' ? 'Học tiếp phần còn lại' : real.some((row) => row.value > 0) ? 'Học tiếp' : 'Bắt đầu', href, 'primary') : button('Đóng', close, 'primary'),
    started && !level.last && h('a', { class: 'link small', href: levelLink(level) }, 'Mở trang của màn'),
  ]);
}

function openStage(index) {
  const { wallet } = store;
  const stage = STAGES[index];
  const road = roadOf(wallet);
  const canMove = levelNow(wallet) && index !== road.stage && !road.stages[index + 1];
  const change = async (close) => {
    close();
    if (await ask({ title: `Chuyển sang Chặng ${index + 1}?`, body: 'Các màn đã qua vẫn được giữ. Bạn đổi lại lúc nào cũng được.', action: 'Chuyển' })) start(index);
  };
  sheet(`Chặng ${index + 1} · ${range(stage)} điểm · ${stage.weeks} tuần`, stage.title, index, [
    h('section', null, h('h3', null, 'Mục tiêu'), h('p', null, stage.goal), stage.note && h('p', { class: 'muted small' }, stage.note)),
    gateSection(index),
    h('p', { class: 'road-prize' }, h('b', null, road.stages[index + 1] ? 'Đã nhận rương' : 'Qua chặng được'), chestReward(ROAD.stageChest)),
  ], (close) => (canMove ? button('Chuyển sang chặng này', () => change(close), 'primary') : button('Đóng', close, 'primary')));
}

/* ---------- Nhân vật nhảy sang ô mới ---------- */

const KEY_AT = 'toeic.roadAt'; // ô nhân vật đứng ở lần xem trước, chỉ để biết có cần nhảy hay không
/** Qua màn rồi mở lại trang: ô cũ sáng lên, nhân vật nhảy sang ô mới, ô mới bật ra. */
function hop(from, to) {
  const node = (id) => document.querySelector(`.node[data-level="${id}"]`);
  const [old, next] = [node(from), node(to)];
  const me = next?.querySelector('.road-me');
  if (!old || !me || isCalm()) return;
  const [a, b] = [old, next].map((el) => el.querySelector('.disc').getBoundingClientRect());
  const [dx, dy] = [a.x + a.width / 2 - b.x - b.width / 2, a.y - b.y];
  if (Math.abs(dy) > innerHeight * 1.5) return; // xa quá thì nhảy cũng không thấy
  old.querySelector('.disc').animate([{ transform: 'none', filter: 'none' }, { transform: 'scale(1.18)', filter: 'brightness(1.5)' }, { transform: 'none', filter: 'none' }], { duration: 600, delay: 250, easing: 'ease-out' });
  me.animate([
    { translate: `${dx}px ${dy}px`, easing: 'ease-out' },
    { translate: `${dx * 0.45}px ${Math.min(dy, 0) - 56}px`, offset: 0.5, easing: 'ease-in' },
    { translate: '0 0' }], { duration: 760, delay: 700, fill: 'backwards' });
  next.querySelector('.disc').animate([{ transform: 'scale(.72)', filter: 'grayscale(1)' }, { transform: 'scale(1.16)', filter: 'none', offset: 0.6 }, { transform: 'none', filter: 'none' }], { duration: 480, delay: 1380, fill: 'backwards', easing: 'ease-out' });
}

function mapScreen(shown) {
  const { wallet } = store;
  const road = roadOf(wallet);
  const now = levelNow(wallet);
  const started = isStarted(wallet);
  const all = Object.keys(road.cleared).length;
  const facts = roadFacts();
  const stages = STAGES.map((_, i) => stageSection(i, facts));

  // Chỗ trang cuộn tới khi mở, xem render() trong js/app.js.
  const back = shown === undefined || visited?.stage !== shown ? undefined : visited;
  const target = back ?? (shown === undefined || shown === road.stage ? now : undefined);
  visited = null;
  if (target) stages[target.stage].querySelector(`[data-level="${target.id}"]`).dataset.here = 'center';
  else if (shown !== undefined) stages[shown].dataset.here = 'start';

  if (now) {
    const before = localStorage.getItem(KEY_AT);
    localStorage.setItem(KEY_AT, now.id);
    if (before && before !== now.id && levelOf(before) && ['done', 'skip'].includes(stateOf(wallet, levelOf(before)))) requestAnimationFrame(() => hop(before, now.id));
  }
  return [
    band('under', backLink('Học', '#/'), heading('Lộ trình 0 → 990'),
      h('p', null, now ? `Bạn đang ở Chặng ${now.stage + 1}, màn ${now.number}. Đã qua ${all}/${LEVELS.length} màn.` : started ? 'Bạn đã đi hết lộ trình.' : `${STAGES.length} chặng, ${LEVELS.length} màn, mỗi ngày 60 phút.`)),
    page(
      !started && startCard(),
      h('div', { class: 'card road-head' }, stations(), h('div', { class: 'stack' }, meter(all, LEVELS.length), h('p', { class: 'muted small' }, 'Bấm vào một ô để xem việc cần làm. Bấm vào tên chặng để xem mục tiêu và điều kiện qua chặng.'))),
      stages,
      h('p', { class: 'muted small' }, 'Xong hết việc của một màn thì màn sau tự mở. Từ và câu bạn đã làm trước đây được tính luôn. Điểm trong lộ trình là điểm ước tính.')),
  ];
}

/* ---------- Trang một màn ---------- */

const CHECKS = { score: 'Điểm cả đề', listening: 'Đúng phần nghe', reading: 'Đúng phần đọc', part5: 'Đúng Part 5' };
/** Điều kiện qua chặng, so với lần thi gần nhất. */
function gateSection(stage) {
  const { gate } = STAGES[stage];
  const { run, need, words, last } = gateOf(stage, roadFacts());
  const row = (title, have, target, sign = '') => h('li', { class: 'exam-score' }, h('span', null, title), h('b', null, have === null ? `cần ${target}${sign}` : `${have}${sign} / ${target}${sign}`), meter(Math.min(have ?? 0, target), target));
  const checks = last ?? ['score', 'listening', 'reading', 'part5'].filter((key) => gate[key]).map((key) => ({ key, have: null, need: gate[key] }));
  return h('section', null, h('h2', null, 'Điều kiện qua chặng'),
    h('ul', { class: 'list' }, goalRow({ name: 'cup', title: `Đạt ${need} lần liên tiếp: ${MOCKS[gate.kind].title}`, value: run, target: need, unit: ' lần đạt' }),
      checks.map(({ key, have, need: target }) => row(CHECKS[key], have, target, key === 'score' ? '' : '%')),
      words && row('Từ vựng đã nhớ', words.have, words.need)),
    h('p', { class: 'muted small' }, last ? 'Các số trên là của lần thi gần nhất. ' : 'Chưa có lần thi nào được tính. ', gate.kind === 'full' && `Đề phải có từ ${MOCK_FRESH} câu mới thì mới tính. `,
      gate.guesses && `Tự nhớ thêm: đoán mò không quá ${gate.guesses} câu, app không đo được phần này. `, 'Đạt sớm thì qua chặng luôn, không cần xong hết các màn.'));
}

function levelScreen(level) {
  visited = level;
  const { wallet } = store;
  const state = stateOf(wallet, level);
  const facts = roadFacts();
  const started = isStarted(wallet);
  const rows = started ? rowsOf(level, facts) : [];
  const open = state !== 'locked';
  const real = rows.filter(isReal);
  const skip = async () => {
    if (await ask({ title: 'Bỏ qua màn này?', body: 'Màn bỏ qua không có rương. Bạn mở lại được lúc nào cũng được khi còn ở chặng này.', action: 'Bỏ qua' })) move(() => passOver(level.id), 'Đã bỏ qua màn.');
  };
  return [
    band('under', backLink(`Chặng ${level.stage + 1}`, `#/road/${level.stage + 1}`), heading(level.focus), h('p', null, `Màn ${level.number}/${levelsIn(level.stage).length}. ${weeksText(level)}. ${STATE[state]}.`)),
    page(
      h('div', { class: 'card' }, h('div', { class: 'stack' }, h('p', { class: 'muted small' }, 'Trọng tâm'), h('ul', { class: 'road-tasks' }, level.tasks.map((text) => h('li', null, text))),
        !open && h('p', { class: 'muted' }, started ? 'Màn này mở khi bạn qua các màn trước.' : 'Chọn chặng bắt đầu thì màn mới mở.')),
      !started && linkButton('Chọn chặng bắt đầu', '#/road', 'primary')),
      level.last ? [gateSection(level.stage), open && linkButton('Vào thi', '#/mocks', 'primary')]
        : started && h('section', null, h('div', { class: 'item-head' }, h('h2', null, 'Nhiệm vụ'), real.length > 0 && h('b', { class: 'count-text' }, `${real.filter((row) => row.state === 'done').length}/${real.length}`)),
          h('ul', { class: 'list' }, rows.map((row) => jobRow(row, facts, open)),
            h('li', null, h('div', { class: 'action' }, h('span', { class: 'action-icon' }, icon(state === 'done' ? 'check' : 'gift')), h('span', null, h('b', null, state === 'done' ? 'Đã nhận rương' : 'Rương khi qua màn'), chestReward(ROAD.levelChest)))))),
      !real.length && started && !level.last && h('p', { class: 'note' }, 'Máy này chưa có nội dung nào cho màn này. Hãy nạp gói sách, hoặc bỏ qua màn.'),
      state === 'now' && !level.last && button('Bỏ qua màn này', skip),
      state === 'skip' && level.stage === roadOf(wallet).stage && button('Mở lại màn này', () => move(() => comeBack(level.id), 'Đã mở lại màn.'), 'primary')),
  ];
}

export function roadScreen(arg) {
  const level = levelOf(arg);
  if (level) return levelScreen(level);
  return mapScreen(/^[1-9]$/.test(arg ?? '') && STAGES[arg - 1] ? Number(arg) - 1 : undefined);
}

/* ---------- Màn hôm nay, ở trang Học ---------- */

const doneToday = (questions) => { const now = dayKey(); return questions.filter((q) => { const row = store.answers.get(q.id); return row && dayKey(row.last_at) === now; }).length; };

/** Các bước của bài học hôm nay, theo màn đang chơi. */
function stepsToday(level, facts) {
  const day = today();
  const rows = rowsOf(level, facts);
  const first = (...kinds) => rows.find(({ job, state }) => state === 'open' && kinds.includes(job.kind));
  const { due, fresh } = summarize('*');
  const redo = redoGoal(questionsIn('*').filter(usable), store.answers, day);
  const left = redo.target - redo.done;
  const waiting = [due && `${due} từ đến hạn`, left > 0 && `${left} câu sai`].filter(Boolean).join(', ');
  const review = { name: 'curve', title: waiting ? `Ôn ${waiting}` : 'Ôn từ đến hạn và sổ lỗi sai', value: 0, target: 1, paid: !waiting, href: due ? '#/cards/*/due' : '#/quiz/*/daily', unit: ' phần' };
  if (isSunday(day.day)) {
    return [{ ...review, minutes: LIGHT.review }, { name: 'town', title: 'Làm một việc ở TOEIC Town', value: Math.min(1, day.errand ?? 0), target: 1, href: '#/town', unit: ' việc', minutes: LIGHT.town }];
  }

  const words = first('words');
  const goal = Math.min(store.wallet.goal, day.fresh + fresh);
  const learn = goal > 0 && { name: 'book', title: `Học ${goal} từ mới, nghe và đọc to`, value: Math.min(day.fresh, goal), target: goal, paid: !newLeft() || day.fresh >= goal, href: words ? jobInfo(words, facts).href : '#/cards/*/new', unit: ' từ', minutes: DAILY.words };

  const lesson = first('lesson')?.unit ?? weakLesson();
  const asked = doneToday(lessons().flatMap((unit) => unit.questions));
  const grammar = lesson && { name: 'grammar', title: `Ngữ pháp bài ${lesson.grammar.lesson}: ${lesson.grammar.title_vi}`, value: Math.min(asked, ROAD.today.lesson), target: ROAD.today.lesson, href: homeOf(lesson.unit_id), unit: ' câu', minutes: DAILY.grammar };

  return [{ ...review, minutes: DAILY.review }, learn, soundStep(first('sounds')?.unit) ?? grammar, practiceStep(first('part', 'paper', 'test', 'boss', 'gate'), rows, facts, day)].filter(Boolean);
}
/** Màn có bài phát âm chưa xong thì học phát âm thay cho ngữ pháp. */
function soundStep(unit) {
  if (!unit) return undefined;
  const done = doneToday(soundLessons().flatMap(({ questions }) => questions));
  return { name: 'sound', title: `Phát âm bài ${unit.phonics.lesson}: ${unit.phonics.title_vi}`, value: Math.min(done, ROAD.today.lesson), target: ROAD.today.lesson, href: homeOf(unit.unit_id), unit: ' câu', minutes: DAILY.grammar };
}
/** Bước luyện Part: việc còn dở của màn, hoặc part yếu khi màn không có việc nào như vậy. */
function practiceStep(row, rows, facts, day) {
  const base = { minutes: DAILY.practice, unit: ' câu' };
  if (row && ['test', 'gate'].includes(row.job.kind)) {
    const kind = row.job.test;
    const count = store.wallet.mocks.filter((mock) => mock.kind === kind && dayKey(mock.at) === day.day).length;
    return { name: 'sprint', title: MOCKS[kind].title, value: Math.min(1, count), target: 1, href: '#/mocks', unit: ' lần', minutes: Object.values(MOCKS[kind].minutes).reduce((a, b) => a + b, 0) };
  }
  if (row?.job.kind === 'boss') return { ...base, ...jobInfo(row, facts), title: 'Đánh một trận boss', value: Math.min(1, day.fight ?? 0), target: 1, unit: ' trận' };
  const own = rows.filter(({ job }) => ['part', 'paper'].includes(job.kind)).flatMap(({ job }) => questionsIn(job.id));
  const done = doneToday(own);
  if (row) return { ...base, ...jobInfo(row, facts), value: Math.min(done, ROAD.today.practice), target: Math.min(ROAD.today.practice, done + row.target - row.value), unit: ' câu' };
  const { weak } = day.plan ?? {};
  if (!weak) return null;
  const any = doneToday(questionsIn('*').filter((q) => EXAM_PARTS.includes(q.type) && !q.format));
  return { ...base, name: 'practice', title: `Luyện ${shortPart(weak)}`, value: Math.min(any, ROAD.today.practice), target: ROAD.today.practice, href: focusLink(weak) };
}

/** Thẻ ở trang Học: bài học hôm nay theo màn đang chơi, hoặc lời mời khi chưa bắt đầu. */
export function roadCard() {
  const level = levelNow(store.wallet);
  if (!level) {
    const done = isStarted(store.wallet);
    return h('ul', { class: 'list' }, h('li', null, action('road', 'Lộ trình 0 → 990', done ? 'Bạn đã đi hết lộ trình. Mở lại để ôn.' : `${STAGES.length} chặng, ${LEVELS.length} màn. Chọn chỗ bắt đầu để có bài học mỗi ngày.`, '#/road')));
  }
  const facts = roadFacts();
  const rows = rowsOf(level, facts).filter(isReal);
  const steps = stepsToday(level, facts);
  const minutes = steps.reduce((sum, step) => sum + step.minutes, 0);
  return h('section', null, h('div', { class: 'item-head' }, h('h2', null, 'Màn hôm nay'), h('a', { class: 'link small', href: '#/road' }, 'Xem lộ trình')),
    h('ul', { class: 'list' },
      h('li', null, h('a', { class: 'stop now road-now', href: levelLink(level) }, h('span', { class: 'stop-no' }, level.last ? icon('cup') : String(level.number)),
        h('span', null, h('small', null, `Chặng ${level.stage + 1}, màn ${level.number}`), h('b', null, level.focus), h('small', null, `Xong ${rows.filter((row) => row.state === 'done').length}/${rows.length} việc của màn`)), icon('next'))),
      steps.map((step) => goalRow({ ...step, paid: step.paid ?? step.value >= step.target, reward: h('small', { class: 'muted' }, `${step.minutes} phút`) }))),
    h('p', { class: 'muted small' }, isSunday(dayKey()) ? `Chủ nhật ôn nhẹ, khoảng ${minutes} phút.` : `Khoảng ${minutes} phút. Làm xong các bước này là đủ bài hôm nay.`));
}
