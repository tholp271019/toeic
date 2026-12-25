// Sổ lỗi sai: các câu làm sai gom theo part và dạng câu, và mười câu làm lại mỗi ngày.
import { PARTS } from './books.js';
import { REDO_DAILY } from './config.js';
import { formName } from './forms.js';
import { notebook, redoGoal } from './notebook.js';
import { today } from './progress.js';
import { formScope, questionsIn } from './scope.js';
import * as store from './store.js';
import { backLink, band, h, heading, icon, linkButton, meter, page } from './ui.js';

const enc = encodeURIComponent;
const SHOWN = 4; // mỗi part hiện sẵn chừng này dạng, còn lại bấm mới mở
const wrongLink = (part, form) => `#/quiz/${enc(formScope(part, form))}/wrong`;

/** Việc làm lại hôm nay, một câu ngắn để ghi ở các trang khác. */
export function redoText() {
  const { done, target } = redoGoal(questionsIn('*'), store.answers, today());
  if (target > done) return `${target - done} câu cần làm lại hôm nay`;
  return done ? 'Hôm nay đã làm lại xong' : 'Gom theo part và dạng câu';
}

function dailyCard(questions, wrong) {
  const { done, target } = redoGoal(questions, store.answers, today());
  const left = target - done;
  return h('div', { class: 'card' }, h('div', { class: 'stack' },
    h('p', { class: 'meaning' }, left ? `Làm lại ${left} câu hôm nay` : done ? `Đã làm lại ${done} câu hôm nay` : 'Hôm nay chưa có câu phải làm lại'),
    target > 0 && meter(done, target),
    h('p', { class: 'muted' }, left ? 'Câu sai nhiều lần và câu để lâu đứng trước. Làm đúng thì câu ra khỏi sổ.'
      : wrong ? `Câu sai trong hôm nay để tới mai mới hỏi lại, mỗi ngày ${REDO_DAILY} câu.` : 'Câu nào làm sai sẽ tự vào đây.'),
    left > 0 && linkButton('Bắt đầu', '#/quiz/*/daily', 'primary')));
}

const formRow = (part) => ({ form, wrong, right, done }) => h('li', null,
  h('a', { class: 'unit-link', href: wrongLink(part, form) },
    h('span', { class: 'count small-count' }, String(wrong)),
    h('span', null, h('h3', null, formName(part, form)), h('span', { class: 'muted small' }, `Đang đúng ${right}/${done} câu đã làm`)), icon('next')));

const opened = new Set(); // các part đang mở hết danh sách, để làm xong một dạng quay lại vẫn thấy như cũ
function formList(part, forms) {
  const rows = forms.map(formRow(part));
  if (rows.length <= SHOWN + 1) return h('ul', { class: 'list' }, rows);
  return h('div', { class: 'list' }, h('ul', null, rows.slice(0, SHOWN)),
    h('details', { open: opened.has(part), ontoggle: (e) => (e.target.open ? opened.add(part) : opened.delete(part)) }, h('summary', { class: 'action fold' }, h('b', null, `${rows.length - SHOWN} dạng nữa`), icon('next')), h('ul', null, rows.slice(SHOWN))));
}

export function errorsScreen() {
  const questions = questionsIn('*');
  const rows = notebook(questions, store.answers);
  const wrong = rows.reduce((n, row) => n + row.wrong, 0);
  const fixed = questions.filter((q) => { const a = store.answers.get(q.id); return a?.last_correct && a.correct < a.attempts; }).length;
  return [
    band('under', backLink('Luyện tập', '#/practice'), heading('Sổ lỗi sai'), h('p', null, wrong ? `${wrong} câu sai đang chờ. ` : 'Không còn câu sai nào. ', fixed > 0 && `Đã sửa được ${fixed} câu.`)),
    page(dailyCard(questions, wrong),
      rows.map(({ part, forms, wrong: count }) => h('section', null,
        h('div', { class: 'item-head' }, h('h2', null, PARTS[part]), forms.length > 1 && h('a', { class: 'link small', href: wrongLink(part, '') }, `Làm cả ${count} câu`)),
        formList(part, forms)))),
  ];
}
