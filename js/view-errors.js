// Sổ lỗi sai: các câu làm sai gom theo part và dạng câu, trang xem từng câu, và mười câu làm lại mỗi ngày. Mỗi câu là một con quái, đúng ba lần liên tiếp thì diệt được.
import { bossPicture } from './bosses.js';
import { HITS, REDO_DAILY } from './config.js';
import { killedIn } from './feats.js';
import { formName } from './forms.js';
import { formKey, notebook, partKey, partName, redoGoal } from './notebook.js';
import { today } from './progress.js';
import { formScope, questionsIn, usable } from './scope.js';
import * as store from './store.js';
import { isWrong, leftOf } from './study.js';
import { backLink, band, h, heading, icon, linkButton, longList, meter, page } from './ui.js';
import { missingScreen } from './pieces.js';
import { wrongItem } from './view-session.js';

const enc = encodeURIComponent;
const SHOWN = 4; // mỗi part hiện sẵn chừng này dạng, còn lại bấm mới mở
const wrongLink = (part, form) => `#/quiz/${enc(formScope(part, form))}/wrong`;

/** Việc làm lại hôm nay, một câu ngắn để ghi ở các trang khác. */
export function redoText() {
  const { done, target } = redoGoal(questionsIn('*').filter(usable), store.answers, today());
  if (target > done) return `Săn ${target - done} câu hôm nay`;
  return done ? 'Hôm nay đã săn xong' : 'Gom theo part và dạng câu';
}

function dailyCard(questions, wrong) {
  const { done, target } = redoGoal(questions.filter(usable), store.answers, today());
  const left = target - done;
  const kept = questions.filter((q) => isWrong(store.answers.get(q.id)) && !usable(q)).length; // chờ nạp file nghe
  const near = questions.filter((q) => leftOf(store.answers.get(q.id)) === 1).length;
  return h('div', { class: 'card hunt-card' }, h('div', { class: 'stack' },
    h('div', { class: 'hunt-head' }, bossPicture('bug', wrong ? '' : 'down'),
      h('p', { class: 'meaning' }, left ? `Săn ${left} câu hôm nay` : done ? `Hôm nay đã săn ${done} câu` : wrong ? 'Hôm nay chưa có câu để săn' : 'Sổ đang sạch')),
    target > 0 && meter(done, target),
    h('p', { class: 'muted' }, left ? `Đúng ${HITS} lần liên tiếp thì diệt được một câu. Sai lại thì phải đếm từ đầu.`
      : wrong ? `Câu vừa làm hôm nay để tới mai mới hỏi lại, mỗi ngày ${REDO_DAILY} câu.` : 'Câu nào làm sai sẽ tự vào đây.'),
    near > 0 && h('p', null, h('b', null, `${near} câu`), ' chỉ cần đúng thêm một lần.'),
    kept > 0 && h('p', { class: 'muted small' }, `${kept} câu nghe trong sổ chưa có file nghe trên máy này, nạp gói ZIP ở trang Dữ liệu rồi săn tiếp.`),
    left > 0 && linkButton('Bắt đầu', '#/quiz/*/daily', 'primary')));
}

const nameOf = (part, { form, name }) => name ?? formName(part, form);
const formRow = (part) => ({ form, name, wrong, right, done }) => h('li', null,
  h('a', { class: 'unit-link', href: wrongLink(part, form) },
    h('span', { class: 'count small-count' }, String(wrong)),
    h('span', null, h('h3', null, nameOf(part, { form, name })), h('span', { class: 'muted small' }, `Đã nắm ${right}/${done} câu đã làm`)), icon('next')));

const opened = new Set(); // các part đang mở hết danh sách, để làm xong một dạng quay lại vẫn thấy như cũ
function formList(part, forms) {
  const rows = forms.map(formRow(part));
  if (rows.length <= SHOWN + 1) return h('ul', { class: 'list' }, rows);
  return h('div', { class: 'list' }, h('ul', null, rows.slice(0, SHOWN)),
    h('details', { open: opened.has(part), ontoggle: (e) => (e.target.open ? opened.add(part) : opened.delete(part)) }, h('summary', { class: 'action fold' }, h('b', null, `${rows.length - SHOWN} dạng nữa`), icon('next')), h('ul', null, rows.slice(SHOWN))));
}

/** Từng câu sai của một part, gom theo dạng. */
function wrongScreen(part) {
  const questions = questionsIn('*').filter((q) => partKey(q) === part && isWrong(store.answers.get(q.id)));
  const [row] = notebook(questions, store.answers);
  if (!row) return missingScreen();
  return [
    band('under', backLink('Sổ lỗi sai', '#/errors'), heading(partName(part)), h('p', null, `${row.wrong} câu đang chờ làm lại.`)),
    page(row.forms.map((found) => {
      const list = questions.filter((q) => formKey(q) === found.form);
      return h('section', null, h('div', { class: 'item-head' }, h('h2', null, nameOf(part, found)), h('a', { class: 'link small', href: wrongLink(part, found.form) }, `Làm lại ${list.length} câu`)),
        longList(`${list.length} câu, bấm để xem`, list.map(wrongItem)));
    })),
  ];
}

/** `part`: xem từng câu sai của một part, không có thì là cả sổ. */
export function errorsScreen(part) {
  if (part) return wrongScreen(part);
  const questions = questionsIn('*');
  const rows = notebook(questions, store.answers);
  const wrong = rows.reduce((n, row) => n + row.wrong, 0);
  const killed = killedIn(store.answers.values());
  return [
    band('under', backLink('Luyện tập', '#/practice'), heading('Sổ lỗi sai'), h('p', null, wrong ? `${wrong} câu sai đang chờ. ` : 'Không còn câu sai nào. ', killed > 0 && `Đã diệt ${killed} câu.`)),
    page(dailyCard(questions, wrong),
      rows.map(({ part, forms, wrong: count }) => h('section', null,
        h('div', { class: 'item-head' }, h('h2', null, partName(part)), forms.length > 1 && h('a', { class: 'link small', href: wrongLink(part, '') }, `Làm cả ${count} câu`)),
        formList(part, forms),
        h('a', { class: 'link small see-all', href: `#/errors/${part}` }, 'Xem từng câu', icon('next'))))),
  ];
}
