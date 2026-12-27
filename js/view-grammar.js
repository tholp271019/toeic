// Ngữ pháp: danh sách bài, trang một bài (lý thuyết rồi tới bài tập), và nút mở bài liên quan tới một câu hỏi.
import { bookOf } from './books.js';
import { LESSON_BOSS } from './config.js';
import { topicFor, topicOf } from './grammar.js';
import { ring } from './pieces.js';
import { soundTheory } from './sound-parts.js';
import { floorOf } from './tower.js';
import { homeOf, lessons, questionsIn, summarize } from './scope.js';
import * as store from './store.js';
import { sayButton } from './speech.js';
import { talkButton } from './view-say.js';
import { pickQuestions } from './study.js';
import { answerSheet, bookTools, scoreCard } from './view-book.js';
import { backLink, band, h, heading, icon, linkButton, meter, page } from './ui.js';

const enc = encodeURIComponent;
export const PASS = 80; // làm hết các câu và đúng từ chừng này phần trăm thì coi là đã nắm bài

const isLearned = (s) => s.answered === s.questions && s.right * 100 >= s.questions * PASS;
const rowsOf = (list) => list.map((unit) => ({ unit, s: summarize(unit.unit_id) }));
/** Bài nên học tiếp: bài đầu tiên chưa nắm, hoặc undefined khi đã nắm hết. */
export const nextLesson = () => rowsOf(lessons()).find(({ s }) => !isLearned(s))?.unit;

const badge = ({ grammar }, s) => (isLearned(s) ? h('span', { class: 'lesson-no done' }, icon('check'))
  : h('span', { class: 'ring', style: `--part: ${s.questions ? Math.round((s.answered / s.questions) * 100) : 0}` }, String(grammar.lesson)));
const stateText = (s) => (s.answered ? `Đã làm ${s.answered}/${s.questions} câu, đúng ${s.right}` : `${s.questions} câu`);
const lessonRow = ({ unit, s }) => h('li', null, h('a', { class: 'unit-link', href: homeOf(unit.unit_id), 'aria-label': `Bài ${unit.grammar.lesson}: ${unit.grammar.title_vi}. ${stateText(s)}` },
  badge(unit, s), h('span', null, h('h3', null, unit.grammar.title_vi), h('span', { class: 'muted small' }, stateText(s), s.wrong > 0 && `, ${s.wrong} câu cần sửa`)), icon('next')));

/** Danh sách bài. `name`: chỉ các bài của một bộ sách. */
export function grammarScreen(name) {
  const rows = rowsOf(lessons().filter((unit) => !name || bookOf(unit) === name));
  if (!rows.length) {
    return [band('', backLink('Học', '#/'), heading('Ngữ pháp'), h('p', null, 'Máy này chưa có bài ngữ pháp nào.')),
      page(h('p', null, 'Nạp gói ngữ pháp (file ZIP) ở trang Dữ liệu, các bài sẽ hiện ở đây.'), linkButton('Mở trang Dữ liệu', '#/data', 'primary'))];
  }
  const learned = rows.filter(({ s }) => isLearned(s)).length;
  const next = rows.find(({ s }) => !isLearned(s));
  return [
    band('under', backLink('Học', '#/'), heading('Ngữ pháp'), h('p', null, `Đã nắm ${learned}/${rows.length} bài.`)),
    page(
      next && h('div', { class: 'card score-card' },
        h('div', { class: 'stack' }, h('p', { class: 'muted small' }, next.s.answered ? 'Học tiếp' : 'Bài tiếp theo'),
          h('p', { class: 'meaning' }, `Bài ${next.unit.grammar.lesson}: ${next.unit.grammar.title_vi}`),
          next.s.answered > 0 && [meter(next.s.right, next.s.questions), h('p', { class: 'muted small' }, `Đúng ${next.s.right}/${next.s.questions} câu. Làm hết và đúng từ ${PASS}% là nắm bài.`)]),
        linkButton(next.s.answered ? 'Mở bài' : 'Bắt đầu học', homeOf(next.unit.unit_id), 'primary')),
      h('section', null, h('h2', null, 'Các bài'), h('ul', { class: 'list' }, rows.map(lessonRow))),
      name && bookTools(name)),
  ];
}

/** Lối vào phần ngữ pháp ở trang Học. */
export function grammarSection() {
  const rows = rowsOf(lessons());
  if (!rows.length) return null;
  const learned = rows.filter(({ s }) => isLearned(s)).length;
  const next = rows.find(({ s }) => !isLearned(s));
  return h('section', null, h('div', { class: 'item-head' }, h('h2', null, 'Ngữ pháp'), h('a', { class: 'link small', href: '#/grammar' }, `Xem cả ${rows.length} bài`)),
    h('ul', { class: 'list' }, next ? lessonRow(next)
      : h('li', null, h('a', { class: 'unit-link', href: '#/grammar' }, ring(learned, rows.length), h('span', null, h('h3', null, 'Đã nắm hết các bài'), h('span', { class: 'muted small' }, 'Mở lại một bài để ôn')), icon('next')))));
}

/* ---------- Lý thuyết của một bài ---------- */

/** Một công thức: mỗi trường hợp một dòng, dấu cộng và mũi tên nhạt hơn chữ. */
const formulaBox = (text) => h('ul', { class: 'formula' }, text.split(/\s+\|\s+/).map((line) => h('li', null,
  line.split(/(\s(?:\+|→|=)\s)/).map((bit, i) => (i % 2 ? h('i', null, bit) : bit)))));

const textOf = ({ grammar, phonics }) => grammar ?? phonics;
export const leadOf = (unit) => textOf(unit).summary_vi && h('p', { class: 'lead' }, textOf(unit).summary_vi);
/** Quy tắc, ví dụ và mẹo. Bài phát âm thì có thêm thẻ từng âm và các cặp từ dễ lẫn. */
export function theory(unit) {
  const { rules = [], examples = [], tips_vi: tips = [] } = textOf(unit);
  const clear = Boolean(unit.phonics);
  return [
    ...(unit.phonics ? soundTheory(unit.phonics) : []),
    rules.length > 0 && h('section', null, h('h2', null, 'Quy tắc'), h('ol', { class: 'rules' }, rules.map((rule) => h('li', { class: 'panel' },
      h('h3', null, rule.name), rule.formula && formulaBox(rule.formula), rule.note_vi && h('p', null, rule.note_vi))))),
    examples.length > 0 && h('section', null, h('h2', null, 'Ví dụ'), h('ul', { class: 'list' }, examples.map(({ en, vi }) => h('li', { class: 'item sample' },
      h('div', null, h('p', { class: 'en', lang: 'en' }, en), h('p', { class: 'muted small' }, vi)), clear ? h('div', { class: 'sample-tools' }, sayButton(en, { clear }), talkButton([{ text: en, vi }])) : sayButton(en))))),
    tips.length > 0 && h('section', null, h('h2', null, clear ? 'Mẹo' : 'Mẹo làm bài'), h('ul', { class: 'panel lesson-tips' }, tips.map((tip) => h('li', null, icon('hint'), h('span', null, tip))))),
  ];
}

/* ---------- Trang một bài ---------- */

function practiceCard(unit, s) {
  const quiz = (mode) => `#/quiz/${enc(unit.unit_id)}${mode ? `/${mode}` : ''}`;
  const size = pickQuestions(unit.questions, store.answers).length;
  const written = unit.questions.filter((q) => q.source === 'generated').length;
  const fresh = s.questions - s.answered;
  return h('section', null, h('h2', null, 'Bài tập'),
    scoreCard(s,
      s.wrong > 0 && linkButton(`Làm lại ${s.wrong} câu sai`, quiz('wrong'), 'primary'),
      fresh > 0 && linkButton(s.answered ? `Làm ${fresh} câu còn lại` : `Luyện ${size} câu`, quiz(s.answered ? 'rest' : ''), s.wrong ? '' : 'primary'),
      !fresh && linkButton(`Luyện lại ${size} câu`, quiz(''), s.wrong ? '' : 'primary')),
    s.answered > 0 && answerSheet(questionsIn(unit.unit_id)),
    written > 0 && written < s.questions && h('p', { class: 'muted small' }, `${s.questions - written} câu lấy từ sách, ${written} câu viết thêm theo kiểu Part 5.`));
}

/** Boss của bài, ở Tháp Ngữ pháp trong TOEIC Town. */
function bossLine(unit) {
  const { state, left, foe } = floorOf(unit, store.answers, store.wallet.bosses);
  if (state === 'lack') return null;
  const locked = state === 'locked';
  const text = locked ? `Làm thêm ${left} câu của bài để mở` : state === 'done' ? 'Đã hạ, đánh lại lúc nào cũng được' : `Đang chờ bạn, hạ lần đầu được rương có ${LESSON_BOSS.tickets} vé quay`;
  const body = [h('span', { class: 'action-icon' }, icon(locked ? 'lock' : 'sword')), h('span', null, h('b', null, `Boss ${foe.name}`), h('small', null, text)), !locked && icon('next')];
  return h('section', null, h('h2', null, 'Boss của bài'), h('ul', { class: 'list' }, h('li', null, locked ? h('div', { class: 'action' }, body) : h('a', { class: 'action', href: `#/boss/${enc(unit.unit_id)}` }, body))));
}

/** Trang một bài ngữ pháp, hoặc undefined khi `id` không phải bài ngữ pháp. */
export function lessonScreen(id) {
  const unit = store.units.get(id);
  if (!unit?.grammar) return undefined;
  const s = summarize(id);
  const all = lessons();
  const at = all.indexOf(unit);
  const { lesson, title_vi: title, title_en: english } = unit.grammar;
  const step = (other, name, kind) => (other ? h('a', { class: `btn ${kind}`, href: homeOf(other.unit_id) }, h('small', null, name), h('span', null, other.grammar.title_vi)) : h('span'));
  const work = practiceCard(unit, s);
  return [
    band('', backLink('Ngữ pháp', '#/grammar'), heading(title),
      h('p', null, `Bài ${lesson}`, english && ['. ', h('span', { lang: 'en' }, english)], unit.source_pages && `. Trang ${unit.source_pages}`), leadOf(unit)),
    page(
      s.answered > 0 && work, // đã học rồi thì vào lại là để làm tiếp
      ...theory(unit),
      !s.answered && work,
      bossLine(unit),
      h('nav', { class: 'lesson-steps', 'aria-label': 'Bài khác' }, step(all[at - 1], 'Bài trước', ''), step(all[at + 1], 'Bài sau', ''))),
  ];
}

/* ---------- Bài liên quan tới một câu hỏi ---------- */

/** Bài ngữ pháp nói về câu này: chính bài của câu, hoặc bài cùng chủ đề. Không có thì trả về undefined. */
export function lessonFor(q) {
  if (q.lesson) return store.units.get(q.lesson);
  const key = topicFor(q);
  return key && lessons().find((unit) => topicOf(unit.grammar)?.key === key);
}

const subjectOf = ({ phonics }) => (phonics ? 'Phát âm' : 'Ngữ pháp');
/** Mở lý thuyết của một bài ngay trên màn hình đang làm, để không mất lượt học. */
function openLesson(unit) {
  const close = () => dialog.close();
  const { lesson, title_vi: title } = textOf(unit);
  const dialog = h('dialog', { class: 'lesson-dialog', 'aria-label': title },
    h('div', { class: 'lesson-top' }, h('div', null, h('p', { class: 'muted small' }, `${subjectOf(unit)}, bài ${lesson}`), h('h2', { tabindex: '-1' }, title)),
      h('button', { type: 'button', class: 'close', 'aria-label': 'Đóng', onclick: close }, icon('close'))),
    h('div', { class: 'lesson-body page' }, leadOf(unit), theory(unit)),
    h('div', { class: 'lesson-foot' }, h('button', { type: 'button', class: 'btn primary', onclick: close }, 'Quay lại câu hỏi')));
  dialog.addEventListener('close', () => dialog.remove());
  addEventListener('hashchange', close, { once: true });
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector('h2').focus();
}

/** Nút mở bài ngữ pháp hoặc phát âm liên quan tới câu, hoặc null khi câu không hỏi ngữ pháp hay máy chưa có bài đó. */
export function lessonButton(q) {
  const unit = lessonFor(q);
  return unit ? h('button', { type: 'button', class: 'lesson-link', onclick: () => openLesson(unit) }, icon(unit.phonics ? 'sound' : 'grammar'),
    h('span', null, h('small', null, `Mở bài ${subjectOf(unit).toLowerCase()}`), h('b', null, textOf(unit).title_vi)), icon('next')) : null;
}
