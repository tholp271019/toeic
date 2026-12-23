// Trang Học và trang Thống kê.
import { BOX_DAYS, FORGOT_MINUTES, MASTERED_BOX } from './config.js';
import { bookScope, books, summarize, wordsIn } from './scope.js';
import * as store from './store.js';
import { TYPES } from './practice.js';
import { deck, progressPanel, studyTiles, todayText } from './pieces.js';
import { bookShelf } from './view-book.js';
import { band, button, h, heading, icon, linkButton, meter, page } from './ui.js';

const { units, cards, answers } = store;
const FLAG_HINT = 'toeic.installHintClosed';

function installHint() {
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (!isIos || installed || localStorage.getItem(FLAG_HINT)) return null;
  const note = h('div', { class: 'note' },
    h('p', null, h('b', null, 'Cài app trước khi học. '),
      'Trong Safari, bấm Chia sẻ rồi chọn "Thêm vào MH chính". Dữ liệu và tiến độ trong Safari không tự chuyển sang app đã cài.'),
    button('Đã hiểu', () => { localStorage.setItem(FLAG_HINT, '1'); note.remove(); }, 'compact'));
  return note;
}

export function homeScreen() {
  if (!units.size) {
    return [band('', heading('Chưa có dữ liệu'), h('p', null, 'Nạp một bộ từ vựng và câu hỏi để bắt đầu.')),
      page(linkButton('Mở trang Dữ liệu', '#/data', 'primary'))];
  }
  const all = summarize('*');
  const date = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
  return [
    band(all.words ? 'under' : '', h('p', null, date), heading('Hôm nay'), h('p', null, todayText(all)),
      h('a', { class: 'band-tool', href: '#/look' }, icon('look'), 'Giao diện')),
    page(
      deck('*'),
      installHint(),
      studyTiles('*', all),
      bookShelf(),
      progressPanel(all)),
  ];
}

/* ---------- Thống kê ---------- */

function boxChart() {
  const words = wordsIn('*');
  const counts = [1, 2, 3, 4, 5].map((box) => words.filter((w) => cards.get(w.id)?.box === box).length);
  const top = Math.max(...counts);
  const wait = (box) => (box === 1 ? `${FORGOT_MINUTES} phút` : `${BOX_DAYS[box]} ngày`);
  return h('section', null,
    h('h2', null, 'Năm hộp thẻ'),
    h('div', { class: 'panel' },
      top === 0
        ? h('p', { class: 'muted' }, 'Các hộp còn trống. Học lượt flashcard đầu tiên để bắt đầu.')
        : h('ol', { class: 'columns' }, counts.map((n, i) => h('li', null,
          h('div', { class: 'plot' }, String(n), h('i', { style: `height: ${n ? Math.max(4, Math.round((n / top) * 84)) : 0}px` })),
          h('span', null, `Hộp ${i + 1}`, h('small', null, wait(i + 1)))))),
      h('p', { class: 'muted small' }, `Kéo thẻ sang phải (Nhớ) thì thẻ lên một hộp và lâu hơn mới gặp lại, sang trái (Quên) thì về hộp 1. Từ hộp ${MASTERED_BOX} được tính là đã thuộc.`)));
}

function practiceStats() {
  const rows = Object.entries(TYPES).map(([type, { title }]) => ({ title, done: answers.get(`practice:${type}`) })).filter((r) => r.done);
  return rows.length > 0 && h('section', null, h('h2', null, 'Theo dạng bài luyện tập'),
    h('ul', { class: 'list' }, rows.map(({ title, done }) => h('li', { class: 'item' },
      h('div', { class: 'item-head' }, h('h3', null, title), h('b', { class: 'small' }, `${Math.round((done.correct / done.attempts) * 100)}% (${done.correct}/${done.attempts} bài)`)),
      meter(done.correct, done.attempts)))));
}

export function statsScreen() {
  const all = summarize('*');
  return [
    band('', heading('Thống kê'),
      h('dl', { class: 'figures' },
        h('div', null, h('dt', null, `trong ${all.words} từ đã thuộc`), h('dd', null, String(all.mastered))),
        h('div', null, h('dt', null, all.attempts ? `đúng trong ${all.attempts} lượt trả lời quiz` : 'câu quiz nào được làm'),
          h('dd', null, all.percent === null ? 'Chưa' : `${all.percent}%`)))),
    page(
      boxChart(),
      practiceStats(),
      units.size > 0 && h('section', null, h('h2', null, 'Theo từng bộ sách'),
        h('ul', { class: 'list' }, [...books().keys()].map((name) => {
          const s = summarize(bookScope(name));
          return h('li', { class: 'item' },
            h('h3', { class: 'clamp' }, name),
            s.words > 0 && [
              h('div', { class: 'item-head small' }, h('span', { class: 'muted' }, 'Từ đã thuộc'), h('b', null, `${s.mastered}/${s.words}`)),
              meter(s.mastered, s.words)],
            s.questions > 0 && [
              h('div', { class: 'item-head small' }, h('span', { class: 'muted' }, 'Bài tập đúng'),
                h('b', null, s.percent === null ? 'Chưa làm' : `${s.percent}% (${s.correct}/${s.attempts} lượt)`)),
              meter(s.correct, s.attempts)]);
        })))),
  ];
}
