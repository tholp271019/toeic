// Trang một bộ sách, trang một topic từ vựng, và trang một bài tập.
import { LOOSE, PARTS, bookOf, partOf, partsIn } from './books.js';
import { bookLink, bookScope, books, homeOf, partScope, questionsIn, summarize, unitsIn } from './scope.js';
import * as store from './store.js';
import { packsFor } from './packs.js';
import { boxDots, deck, missingScreen, progressPanel, ring, studyTiles, todayText, wordRow } from './pieces.js';
import { sizeText } from './view-pack.js';
import { ask, askText, backLink, band, button, h, heading, icon, linkButton, meter, page, saveFile, toast } from './ui.js';

const { units, cards, answers } = store;
const enc = encodeURIComponent;
const EXERCISES = 'exercises';

const saveJson = (name, data) => saveFile(`${name.replace(/[^\p{L}\p{N}.-]+/gu, '-')}.json`, `${JSON.stringify(data, null, 2)}\n`)
  .catch(() => toast('Không lưu được file. Hãy thử lại.'));

/* ---------- Bộ sách ---------- */

const row = (href, part, title, detail) => h('li', null, h('a', { class: 'unit-link', href }, part,
  h('span', null, h('h3', { class: 'clamp' }, title), h('span', { class: 'muted small' }, detail)), icon('next')));

const topicRow = ({ unit, s }) => row(homeOf(unit.unit_id), ring(s.seen, s.words), unit.title, `${s.seen}/${s.words} từ đã học`);

const exerciseRow = ({ unit, s }) => row(homeOf(unit.unit_id, EXERCISES), ring(s.answered, s.questions), unit.title,
  s.answered ? `Đã làm ${s.answered}/${s.questions} câu, đúng ${s.right}` : `${s.questions} câu`);

/** Mỗi part một dòng, chia thành phần nghe và phần đọc như trong đề. */
function partSections(name, parts) {
  const groups = [['Phần nghe', ['part1', 'part2', 'part3', 'part4']], ['Phần đọc', ['part5', 'part6', 'part7']], ['Ngoài các part', ['other']]];
  return groups.map(([title, own]) => {
    const rows = own.filter((part) => parts.includes(part)).map((part) => {
      const s = summarize(partScope(part, name));
      return row(bookLink(name, part), ring(s.answered, s.questions), PARTS[part],
        s.answered ? `Đã làm ${s.answered}/${s.questions} câu, đúng ${s.right}` : `${unitsIn(partScope(part, name)).length} bài, ${s.questions} câu`);
    });
    return rows.length > 0 && h('section', null, h('h2', null, title), h('ul', { class: 'list' }, rows));
  });
}

const mixButtons = (scope, s) => [
  linkButton('Trộn các câu', `#/quiz/${enc(scope)}`, 'primary'),
  s.wrong > 0 && linkButton(`Làm lại ${s.wrong} câu sai`, `#/quiz/${enc(scope)}/wrong`)];

/** Các bài tập cùng một part của bộ sách. */
function partScreen(name, part) {
  const scope = partScope(part, name);
  const sets = unitsIn(scope).map((unit) => ({ unit, s: summarize(unit.unit_id) }));
  if (!sets.length) return missingScreen();
  const s = summarize(scope);
  return [
    band('under', backLink(name, bookLink(name, EXERCISES)), heading(PARTS[part]), h('p', null, `${sets.length} bài tập, ${s.questions} câu`)),
    page(scoreCard(s, mixButtons(scope, s)),
      h('section', null, h('h2', null, 'Các bài tập'), h('ul', { class: 'list' }, sets.map(exerciseRow)))),
  ];
}

function sideLinks(name, side, s) {
  const link = (to, label, count) => h('a', { href: bookLink(name, to), 'aria-current': to === side && 'page' }, h('b', null, label), h('small', null, count));
  return h('nav', { class: 'sides', 'aria-label': 'Nội dung bộ sách' },
    link('', 'Từ vựng', `${s.words} từ`), link(EXERCISES, 'Bài tập', `${s.questions} câu`));
}

async function rename(name, side) {
  const next = await askText({
    title: 'Đổi tên bộ', label: 'Tên bộ', value: name === LOOSE ? '' : name, options: [...books().keys()].filter((b) => b !== name && b !== LOOSE),
    hint: 'Đặt trùng tên một bộ đang có thì hai bộ gộp làm một.', action: 'Lưu tên',
  });
  if (!next || next === name) return;
  try {
    await store.setBook(books().get(name).map((u) => u.unit_id), next);
    location.replace(bookLink(next, side));
  } catch {
    toast('Chưa đổi được tên. Hãy thử lại.');
  }
}

/** Đổi tên và lưu cả bộ, cho trang có cách trình bày riêng. */
export const bookTools = (name) => h('div', { class: 'stack' }, button('Đổi tên bộ', () => rename(name, '')),
  button('Lưu bộ này thành file JSON', () => saveJson(name, store.makeBundle(books().get(name)))));

export function bookScreen(name = '', wanted = '') {
  const list = books().get(name);
  if (!list) return missingScreen();
  if (Object.hasOwn(PARTS, wanted)) return partScreen(name, wanted);
  const scope = bookScope(name);
  const s = summarize(scope);
  const all = list.map((unit) => ({ unit, s: summarize(unit.unit_id) }));
  const topics = all.filter((x) => x.s.words);
  const sets = all.filter((x) => x.s.questions);
  const side = (wanted === EXERCISES && sets.length) || !topics.length ? EXERCISES : '';
  const parts = partsIn(list);
  const counts = [topics.length && `${topics.length} topic`, sets.length && `${sets.length} bài tập`].filter(Boolean).join(', ');

  return [
    band('under', backLink('Học', '#/'), heading(name), h('p', null, counts),
      topics.length > 0 && sets.length > 0 && sideLinks(name, side, s),
      h('button', { type: 'button', class: 'band-tool', onclick: () => rename(name, side) }, icon('practice'), 'Đổi tên')),
    page(
      ...(side === EXERCISES ? [
        scoreCard(s, mixButtons(scope, s)),
        // Sách chỉ có một part thì vào thẳng danh sách bài.
        parts.length > 1 ? partSections(name, parts) : h('section', null, h('h2', null, 'Các bài tập'), h('ul', { class: 'list' }, sets.map(exerciseRow))),
      ] : [
        deck(scope),
        studyTiles(scope, { ...s, questions: 0, wrong: 0 }),
        progressPanel(s),
        h('section', null, h('h2', null, 'Các topic'), h('ul', { class: 'list' }, topics.map(topicRow))),
      ]),
      button('Lưu bộ này thành file JSON', () => saveJson(name, store.makeBundle(list))),
      withoutMedia(questionsIn(scope))),
  ];
}

/** Nhắc rằng file JSON chỉ có chữ, khi phần được lưu có file nghe hoặc hình. */
const withoutMedia = (questions) => store.mediaOf(questions).length > 0
  && h('p', { class: 'muted small' }, 'File JSON chỉ có chữ, không kèm file nghe và hình. Để chuyển sang máy khác, hãy dùng gói ZIP của sách.');

/* ---------- Bài tập ---------- */

export function scoreCard(s, ...actions) {
  return h('div', { class: 'card score-card' },
    h('div', { class: 'stack' },
      h('p', { class: 'meaning' }, s.answered ? `Đúng ${s.right} trong ${s.answered} câu` : `${s.questions} câu, chưa làm câu nào`),
      meter(s.answered, s.questions),
      s.answered > 0 && h('p', { class: 'muted small' }, s.answered < s.questions ? `Còn ${s.questions - s.answered} câu chưa làm.` : 'Đã làm hết các câu.')),
    h('div', { class: 'stack' }, actions));
}

/** Phiếu trả lời: mỗi câu một ô tròn, tô theo lần làm gần nhất. */
export function answerSheet(questions) {
  const states = { right: 'đúng', wrong: 'sai', none: 'chưa làm' };
  const stateOf = (q) => (answers.has(q.id) ? (answers.get(q.id).last_correct ? 'right' : 'wrong') : 'none');
  return h('section', null, h('h2', null, 'Phiếu trả lời'),
    h('ol', { class: 'panel sheet' }, questions.map((q, i) => h('li', { class: stateOf(q), 'aria-label': `Câu ${i + 1}, ${states[stateOf(q)]}` }, String(i + 1)))));
}

function exerciseScreen(unit) {
  const id = unit.unit_id;
  const s = summarize(id);
  const quiz = (mode) => `#/quiz/${enc(id)}/${mode}`;
  const started = s.answered > 0;
  const unfinished = started && s.answered < s.questions;
  const book = bookOf(unit);
  const part = partOf(unit);
  const back = partsIn(books().get(book)).length > 1 ? [PARTS[part], bookLink(book, part)] : [book, bookLink(book, EXERCISES)];
  const missing = store.missingMedia(unit.questions).length;
  const online = packsFor(unit.questions);
  return [
    band('under', backLink(...back), heading(unit.title),
      h('p', null, unit.source_pages && `Trang ${unit.source_pages}. `, `${s.questions} câu theo thứ tự trong sách.`)),
    page(
      missing > 0 && online.length > 0 && h('p', { class: 'note' }, `Khi bạn bắt đầu, app tải phần nghe của ${online[0].name}, ${sizeText(online)}. Chỉ tải một lần.`),
      missing > 0 && !online.length && h('p', { class: 'note bad' }, `Máy này thiếu ${missing} file nghe hoặc hình của bài. Hãy nạp gói ZIP của sách ở trang Dữ liệu.`),
      scoreCard(s,
        !started && linkButton('Bắt đầu làm', quiz('all'), 'primary'),
        unfinished && linkButton('Làm tiếp', quiz('rest'), 'primary'),
        s.wrong > 0 && linkButton(`Làm lại ${s.wrong} câu sai`, quiz('wrong'), unfinished ? '' : 'primary'),
        started && linkButton('Làm lại từ đầu', quiz('all'))),
      started && answerSheet(questionsIn(id)),
      s.words > 0 && linkButton('Xem từ vựng của topic này', homeOf(id)),
      button('Lưu bài này thành file JSON', () => saveJson(id, unit)),
      withoutMedia(unit.questions)),
  ];
}

/* ---------- Topic từ vựng ---------- */

export function unitScreen(id, side) {
  const unit = units.get(id);
  if (!unit) return missingScreen();
  if (unit.questions.length && (side === EXERCISES || !unit.vocabulary.length)) return exerciseScreen(unit);
  const s = summarize(id);
  const book = bookOf(unit);
  return [
    band('under', backLink(book, bookLink(book)), heading(unit.title),
      h('p', null, unit.source_pages && `Trang ${unit.source_pages}. `, todayText(s))),
    page(
      deck(id),
      studyTiles(id, s),
      progressPanel(s),
      h('section', null, h('h2', null, 'Từ vựng'),
        h('ul', { class: 'list' }, unit.vocabulary.map((w) => wordRow(w, boxDots(cards.get(w.id)?.box ?? 0))))),
      button('Lưu phần này thành file JSON', () => saveJson(id, unit))),
  ];
}

/* ---------- Danh sách bộ sách, dùng ở trang Học ---------- */

export function bookShelf() {
  const list = [...books()].map(([name, parts]) => ({ name, parts, s: summarize(bookScope(name)) }));
  return h('section', null, h('h2', null, 'Bộ sách'),
    h('ul', { class: 'list' }, list.map(({ name, parts, s }) => row(bookLink(name),
      h('span', { class: 'cover', 'aria-hidden': 'true' }, s.words ? `${Math.round((s.seen / s.words) * 100)}%` : icon('file')), name,
      parts.every((u) => u.grammar || u.phonics) ? `${parts.length} bài, ${parts.reduce((sum, u) => sum + u.questions.length, 0)} câu` : [s.words && `${parts.filter((u) => u.vocabulary.length).length} topic, ${s.words} từ`, s.questions && `${s.questions} câu bài tập`].filter(Boolean).join(', ')))));
}

/** Hỏi rồi xóa cả bộ. Trả về true khi đã xóa. */
export async function removeBook(name) {
  const list = books().get(name) ?? [];
  const ok = await ask({
    title: 'Xóa cả bộ này?', body: `"${name}" gồm ${list.length} phần sẽ bị gỡ khỏi máy. Tiến độ học được giữ lại, nạp lại bộ này là học tiếp được.`,
    action: 'Xóa', danger: true,
  });
  if (!ok) return false;
  try {
    await store.deleteUnits(list.map((u) => u.unit_id));
    return true;
  } catch {
    toast('Không xóa được. Hãy thử lại.');
    return false;
  }
}
