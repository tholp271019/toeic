// Phát âm: danh sách bài, trang một bài (thẻ từng âm, cặp từ dễ lẫn, mẹo rồi tới bài tập). Luật nằm ở js/phonics.js.
import { bookOf } from './books.js';
import { nextSound, soundStates } from './phonics.js';
import { homeOf, questionsIn, soundLessons, summarize } from './scope.js';
import { talkCount } from './progress.js';
import * as store from './store.js';
import { canSpeak } from './speech.js';
import { answerSheet, bookTools, scoreCard } from './view-book.js';
import { leadOf, theory } from './view-grammar.js';
import { backLink, band, h, heading, icon, linkButton, meter, page } from './ui.js';

const enc = encodeURIComponent;
const HOME = '#/phonics';
const statesNow = () => soundStates(soundLessons(), store.answers);
/** Bài phát âm nên học tiếp, hoặc undefined khi đã xong hết hay máy chưa có bài nào. */
export const soundNow = () => nextSound(soundLessons(), store.answers);
const ipaRow = ({ phonics }) => (phonics.sounds ?? []).map(({ ipa }) => ipa.replace(/[/[\]]/g, '')).join('  ');

function lessonRow({ unit, state, done }) {
  const { lesson, title_vi: title } = unit.phonics;
  const total = unit.questions.length;
  const text = state === 'locked' ? 'Xong bài trước thì mở' : done ? `Đã làm ${done}/${total} câu, đúng ${summarize(unit.unit_id).right}` : `${total} câu`;
  const body = [state === 'done' ? h('span', { class: 'lesson-no done' }, icon('check')) : state === 'locked' ? h('span', { class: 'lesson-no shut' }, icon('lock')) : h('span', { class: 'ring', style: `--part: ${total ? Math.round((done / total) * 100) : 0}` }, String(lesson)),
    h('span', null, h('h3', null, title), ipaRow(unit) && h('span', { class: 'ipa sound-list' }, ipaRow(unit)), h('span', { class: 'muted small' }, text))];
  return h('li', null, state === 'locked' ? h('div', { class: 'unit-link shut' }, body, h('span')) : h('a', { class: 'unit-link', href: homeOf(unit.unit_id), 'aria-label': `Bài ${lesson}: ${title}. ${text}` }, body, icon('next')));
}

/** Danh sách bài. `name`: tên bộ sách, khi mở từ mục Bộ sách. */
export function phonicsScreen(name) {
  const rows = statesNow().filter(({ unit }) => !name || bookOf(unit) === name);
  if (!rows.length) {
    return [band('', backLink('Học', '#/'), heading('Phát âm'), h('p', null, 'Máy này chưa có bài phát âm nào.')),
      page(h('p', null, 'Nạp gói phát âm (file ZIP) ở trang Dữ liệu, các bài sẽ hiện ở đây.'), linkButton('Mở trang Dữ liệu', '#/data', 'primary'))];
  }
  const done = rows.filter(({ state }) => state === 'done').length;
  const next = rows.find(({ state }) => state === 'open');
  const { all: spoken } = talkCount();
  return [
    band('under', backLink('Học', '#/'), heading('Phát âm'), h('p', null, `Đã xong ${done}/${rows.length} bài.`, spoken > 0 && ` Đã nói đúng ${spoken} từ và câu.`)),
    page(
      next && h('div', { class: 'card score-card' },
        h('div', { class: 'stack' }, h('p', { class: 'muted small' }, next.done ? 'Học tiếp' : 'Bài tiếp theo'), h('p', { class: 'meaning' }, `Bài ${next.unit.phonics.lesson}: ${next.unit.phonics.title_vi}`),
          meter(done, rows.length)),
        linkButton(next.done ? 'Mở bài' : 'Bắt đầu học', homeOf(next.unit.unit_id), 'primary')),
      !canSpeak() && noVoice(),
      h('section', null, h('h2', null, 'Các bài'), h('ul', { class: 'list' }, rows.map(lessonRow))),
      name && bookTools(name)),
  ];
}

/** Lối vào ở trang Học, chỉ hiện khi máy có gói phát âm và chưa học xong. */
export function phonicsSection() {
  const rows = statesNow();
  const next = rows.find(({ state }) => state === 'open');
  return next ? h('section', null, h('div', { class: 'item-head' }, h('h2', null, 'Phát âm'), h('a', { class: 'link small', href: HOME }, `Xem cả ${rows.length} bài`)), h('ul', { class: 'list' }, lessonRow(next))) : null;
}

const noVoice = () => h('p', { class: 'note' }, 'Máy này không có giọng đọc tiếng Anh, nên các nút nghe được ẩn đi. Bài tập vẫn làm được bằng phiên âm.');

function practiceCard(unit, state, before) {
  const id = unit.unit_id;
  if (state === 'locked') {
    return h('section', null, h('h2', null, 'Bài tập'), h('div', { class: 'card' }, h('p', null, `Làm hết các câu của bài ${before.phonics.lesson} thì bài tập này mở.`), linkButton(`Mở bài ${before.phonics.lesson}`, homeOf(before.unit_id), 'primary')));
  }
  const s = summarize(id);
  const quiz = (mode) => `#/quiz/${enc(id)}/${mode}`;
  const fresh = s.questions - s.answered;
  return h('section', null, h('h2', null, 'Bài tập'),
    scoreCard(s,
      fresh > 0 && linkButton(s.answered ? `Làm ${fresh} câu còn lại` : 'Làm bài', quiz('rest'), 'primary'),
      s.wrong > 0 && linkButton(`Làm lại ${s.wrong} câu sai`, quiz('wrong'), fresh ? '' : 'primary'),
      !fresh && linkButton('Làm lại từ đầu', quiz('all'))),
    s.answered > 0 && answerSheet(questionsIn(id)));
}

/** Nút sang bài kế, sau khi làm xong bài `id`. Không có bài nào nữa thì là null. */
export function nextSoundButton(id, kind = '') {
  const rows = statesNow();
  const at = rows.findIndex(({ unit }) => unit.unit_id === id);
  const next = rows[at + 1];
  return at >= 0 && next && rows[at].state === 'done' ? linkButton(`Sang bài ${next.unit.phonics.lesson}: ${next.unit.phonics.title_vi}`, homeOf(next.unit.unit_id), kind) : null;
}

/** Trang một bài phát âm, hoặc undefined khi `id` không phải bài phát âm. */
export function soundScreen(id) {
  const unit = store.units.get(id);
  if (!unit?.phonics) return undefined;
  const rows = statesNow();
  const at = rows.findIndex((row) => row.unit === unit);
  const { state, done } = rows[at];
  const { lesson, title_vi: title, title_en: english } = unit.phonics;
  const work = practiceCard(unit, state, rows[at - 1]?.unit);
  return [
    band('', backLink('Phát âm', HOME), heading(title), h('p', null, `Bài ${lesson}/${rows.length}`, english && ['. ', h('span', { lang: 'en' }, english)]), leadOf(unit)),
    page(
      state === 'done' && nextSoundButton(id, 'primary'),
      done > 0 && work, // đã học rồi thì vào lại là để làm tiếp
      !canSpeak() && noVoice(),
      ...theory(unit),
      !done && work,
      rows.length > 1 && linkButton(`Xem cả ${rows.length} bài`, HOME)),
  ];
}
