// Trang Học và trang Thống kê.
import { LEVEL_DAYS, MASTERED_BOX, VERSION } from './config.js';
import { newLeft, streak } from './progress.js';
import { bookScope, books, summarize, wordsIn } from './scope.js';
import * as store from './store.js';
import { TYPES } from './practice.js';
import { chainRow, deck, gapNote, progressPanel, questSection, studyTiles, sundaySection, townCard } from './pieces.js';
import { bookShelf } from './view-book.js';
import { coachHead } from './view-coach.js';
import { examNote } from './view-exam.js';
import { forestCard } from './view-forest.js';
import { grammarSection } from './view-grammar.js';
import { phonicsSection } from './view-phonics.js';
import { goalSections, planSection } from './view-goal.js';
import { mockResults } from './view-mock.js';
import { isStarted } from './road.js';
import { roadCard } from './view-road.js';
import { festCard } from './view-festival.js';
import { fadingSection } from './view-review.js';
import { purse } from './view-rewards.js';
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

/** Hôm nay cần làm gì: số từ phải ôn và số từ mới theo mục tiêu. */
function planText({ words, due, fresh }) {
  if (!words) return 'Chưa có từ vựng.';
  const learn = Math.min(fresh, newLeft());
  const parts = [due && `ôn ${due} từ`, learn && `học ${learn} từ mới`].filter(Boolean);
  return parts.length ? `Cần ${parts.join(', ')}.` : 'Bạn đã xong phần từ vựng hôm nay.';
}

export function homeScreen() {
  if (!units.size) {
    return [band('', heading('Chưa có dữ liệu'), h('p', null, 'Nạp một bộ từ vựng và câu hỏi để bắt đầu.')),
      page(linkButton('Mở trang Dữ liệu', '#/data', 'primary'))];
  }
  const all = summarize('*');
  const date = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
  return [
    band(all.words ? 'under' : '', h('p', { class: 'today-line' }, date, h('span', { class: 'version' }, VERSION)), heading('Hôm nay'), coachHead(planText(all)), purse({ href: '#/rewards' }),
      h('a', { class: 'band-tool', href: '#/look' }, icon('look'), 'Giao diện')),
    page(
      deck('*'),
      installHint(),
      festCard(7),
      gapNote(linkButton('Mở trang Dữ liệu', '#/data', 'compact'), true),
      examNote(),
      roadCard(),
      questSection('Nhiệm vụ hôm nay', h('a', { class: 'link small', href: '#/rewards/quests' }, 'Xem thưởng'), chainRow()),
      sundaySection(),
      !isStarted(store.wallet) && planSection(), // theo lộ trình thì đã có Màn hôm nay
      phonicsSection(),
      grammarSection(),
      townCard(),
      all.words > 0 && forestCard(),
      fadingSection(3),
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
  const [week, month, long] = LEVEL_DAYS;
  const spans = ['vừa quên', `dưới ${week} ngày`, `${week}–${month - 1} ngày`, `${month}–${long - 1} ngày`, `từ ${long} ngày`];
  return h('section', null,
    h('div', { class: 'item-head' }, h('h2', null, 'Nhớ được bao lâu'), h('a', { class: 'link small', href: '#/review' }, 'Xem lịch ôn')),
    h('div', { class: 'panel' },
      top === 0
        ? h('p', { class: 'muted' }, 'Chưa có gì để xem. Học lượt flashcard đầu tiên để bắt đầu.')
        : h('ol', { class: 'columns' }, counts.map((n, i) => h('li', null,
          h('div', { class: 'plot' }, String(n), h('i', { style: `height: ${n ? Math.max(4, Math.round((n / top) * 84)) : 0}px` })),
          h('span', null, `Mức ${i + 1}`, h('small', null, spans[i]))))),
      h('p', { class: 'muted small' }, `Số từ ở mỗi mức, theo số ngày mà khả năng nhớ còn trên 90%. Nhớ lại đúng lúc sắp quên thì từ lên mức cao hơn, quên thì về mức 1. Từ mức ${MASTERED_BOX} được tính là đã thuộc.`)));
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
        h('div', null, h('dt', null, 'ngày học liên tiếp'), h('dd', null, String(streak()))),
        h('div', null, h('dt', null, `trong ${all.words} từ đã thuộc`), h('dd', null, String(all.mastered))),
        h('div', null, h('dt', null, all.attempts ? `đúng trong ${all.attempts} lượt quiz` : 'câu quiz nào được làm'),
          h('dd', null, all.percent === null ? 'Chưa' : `${all.percent}%`)))),
    page(
      goalSections(),
      mockResults(),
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
