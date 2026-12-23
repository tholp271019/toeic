// Trang Học, trang của một phần, và trang Thống kê.
import { BOX_DAYS, FORGOT_MINUTES, MASTERED_BOX } from './config.js';
import { homeOf, summarize, wordsIn } from './scope.js';
import { sayButton } from './speech.js';
import * as store from './store.js';
import { TYPES } from './practice.js';
import { buildDeck, describeWait } from './study.js';
import { backLink, band, bigWord, button, h, heading, icon, ipa, linkButton, longList, meter, page, saveFile, toast } from './ui.js';

const { units, cards, answers } = store;
const enc = encodeURIComponent;
const FLAG_HINT = 'toeic.installHintClosed';

const boxLabel = (word) => (cards.has(word.id) ? `Hộp ${cards.get(word.id).box}` : 'Từ mới');

function todayText(s) {
  if (!s.words) return 'Chưa có từ vựng.';
  if (!s.due && !s.fresh) return 'Bạn đã ôn hết thẻ đến hạn.';
  return [s.due && `${s.due} thẻ đến hạn`, s.fresh && `${s.fresh} từ mới`].filter(Boolean).join(', ');
}

/** Chồng thẻ: từ kế tiếp nằm trên cùng, bấm vào là học. */
function deck(scope) {
  const words = wordsIn(scope);
  if (!words.length) return null;
  const queue = buildDeck(words, cards);
  if (!queue.length) {
    const next = Math.min(...words.map((w) => cards.get(w.id).due));
    return h('div', { class: 'card' },
      h('div', { class: 'card-top' }, h('span', null, 'Xong lượt hôm nay')),
      h('div', { class: 'stack', style: 'padding-top: 18px' },
        h('p', { class: 'meaning' }, `Thẻ tiếp theo đến hạn sau ${describeWait(next)}.`),
        linkButton('Ôn trước hạn', `#/cards/${enc(scope)}/ahead`)));
  }
  const [word] = queue;
  return h('a', { class: 'deck', href: `#/cards/${enc(scope)}` },
    queue.length > 2 && h('span', { class: 'peek' }), queue.length > 1 && h('span', { class: 'peek' }),
    h('span', { class: 'card' },
      h('span', { class: 'card-top' }, h('span', null, word.pos), h('span', null, boxLabel(word))),
      h('span', { class: 'head' }, bigWord(word.word, true), ipa(word)),
      h('span', { class: 'btn primary' }, `Học ${queue.length} thẻ`)));
}

function studyTiles(scope, s) {
  if (!s.questions && !s.words) return null;
  return h('div', { class: 'tiles' },
    s.words > 0 && h('a', { class: 'tile', href: `#/practice/${enc(scope)}` },
      h('span', { class: 'mix-icons' }, ['listen', 'spell', 'match'].map((t) => h('span', { class: 'action-icon' }, icon(t)))),
      h('span', null, h('b', null, 'Luyện tập'), h('span', { class: 'muted small' }, `${Object.keys(TYPES).length} dạng bài nghe, đọc`))),
    s.questions > 0 && h('a', { class: 'tile', href: `#/quiz/${enc(scope)}` },
      h('span', { class: 'bubbles', 'aria-hidden': 'true' }, [...'ABCD'].map((c) =>
        h('span', { class: `bubble ${c === 'C' ? 'filled' : ''}` }, c))),
      h('span', null, h('b', null, 'Làm quiz'), h('span', { class: 'muted small' }, `${s.questions} câu hỏi`))),
    s.wrong > 0 && h('a', { class: 'tile', href: `#/quiz/${enc(scope)}/wrong` },
      h('span', { class: 'count' }, String(s.wrong)),
      h('span', null, h('b', null, 'Làm lại câu sai'), h('span', { class: 'muted small' }, 'Đến khi đúng thì thôi'))));
}

function progressPanel(s) {
  if (!s.words) return null;
  const parts = [['known', 'đã thuộc', s.mastered], ['learning', 'đang học', s.learning], ['new', 'chưa học', s.fresh]];
  return h('section', null, h('h2', null, 'Tiến độ từ vựng'),
    h('div', { class: 'panel' },
      h('div', { class: 'split', 'aria-hidden': 'true' }, parts.filter(([, , n]) => n > 0).map(([kind, , n]) =>
        h('i', { class: `c-${kind}`, style: `flex: ${n}` }))),
      h('ul', { class: 'key' }, parts.map(([kind, label, n]) =>
        h('li', null, h('i', { class: `c-${kind}` }), h('span', null, h('b', null, String(n)), ` ${label}`))))));
}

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

const ring = (value, max) => {
  const part = max ? Math.round((value / max) * 100) : 0;
  return h('span', { class: 'ring', style: `--part: ${part}`, 'aria-hidden': 'true' }, `${part}%`);
};

const unitRow = ({ unit, s }) => h('li', null, h('a', { class: 'unit-link', href: `#/unit/${enc(unit.unit_id)}` },
  ring(s.seen, s.words),
  h('span', null, h('h3', { class: 'clamp' }, unit.title),
    h('span', { class: 'muted small' }, [s.words && `${s.seen}/${s.words} từ đã học`, s.questions && `${s.questions} câu hỏi`].filter(Boolean).join(', '))),
  icon('next')));

const NEXT_UNITS = 4;
function unitSections() {
  const all = store.sortedUnits().map((unit) => ({ unit, s: summarize(unit.unit_id) }));
  const list = longList(`Tất cả ${all.length} phần`, all.map(unitRow));
  if (list.tagName === 'UL') return h('section', null, h('h2', null, 'Các phần'), list);
  // Nhiều phần: đưa phần đang học dở lên trước, rồi tới phần chưa học.
  const open = all.filter(({ s }) => s.seen < s.words).sort((a, b) => (b.s.seen > 0) - (a.s.seen > 0));
  return h('section', null, h('h2', null, 'Các phần'),
    open.length > 0 && h('ul', { class: 'list' }, open.slice(0, NEXT_UNITS).map(unitRow)), list);
}

export function homeScreen() {
  if (!units.size) {
    return [band('', heading('Chưa có dữ liệu'), h('p', null, 'Nạp một bộ từ vựng và câu hỏi để bắt đầu.')),
      page(linkButton('Mở trang Dữ liệu', '#/data', 'primary'))];
  }
  const all = summarize('*');
  const date = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
  return [
    band(all.words ? 'under' : '', h('p', null, date), heading('Hôm nay'), h('p', null, todayText(all))),
    page(
      deck('*'),
      installHint(),
      studyTiles('*', all),
      progressPanel(all),
      unitSections()),
  ];
}

const boxDots = (box) => h('span', { class: 'box-dots', role: 'img', 'aria-label': box ? `Hộp ${box} trên 5` : 'Từ mới' },
  [1, 2, 3, 4, 5].map((n) => h('i', { class: n <= box && 'on' })));

/** Một từ trong danh sách: nút loa, từ, nghĩa. */
export const wordRow = (w, extra) => {
  const say = sayButton(w.word);
  return h('li', { class: `item ${say ? 'with-say' : ''}` }, say,
    h('div', null,
      h('div', { class: 'item-head' }, h('h3', { class: 'en', lang: 'en' }, w.word), extra),
      h('p', { class: 'small' }, ipa(w), h('span', { class: 'muted' }, `${w.pos}. `), w.meaning_vi)));
};

export function unitScreen(id) {
  const unit = units.get(id);
  if (!unit) return missingScreen();
  const s = summarize(id);
  return [
    band(s.words ? 'under' : '', backLink('Các phần', homeOf('*')), heading(unit.title),
      h('p', null, unit.source_pages && `Trang ${unit.source_pages}. `, todayText(s))),
    page(
      deck(id),
      studyTiles(id, s),
      progressPanel(s),
      s.words > 0 && h('section', null, h('h2', null, 'Từ vựng'),
        h('ul', { class: 'list' }, unit.vocabulary.map((w) => wordRow(w, boxDots(cards.get(w.id)?.box ?? 0))))),
      button('Lưu phần này thành file JSON', () =>
        saveFile(`${unit.unit_id.replace(/[^\w.-]+/g, '-')}.json`, `${JSON.stringify(unit, null, 2)}\n`)
          .catch(() => toast('Không lưu được file. Hãy thử lại.')))),
  ];
}

export const missingScreen = () => [band('', heading('Không tìm thấy phần này')), page(linkButton('Về trang Học', '#/', 'primary'))];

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
      h('p', { class: 'muted small' }, `Bấm "Nhớ" thì thẻ lên một hộp và lâu hơn mới gặp lại. Từ hộp ${MASTERED_BOX} được tính là đã thuộc.`)));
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
      units.size > 0 && h('section', null, h('h2', null, 'Theo từng phần'),
        longList(`Xem ${units.size} phần`, store.sortedUnits().map((u) => {
          const s = summarize(u.unit_id);
          return h('li', { class: 'item' },
            h('h3', { class: 'clamp' }, u.title),
            h('div', { class: 'item-head small' }, h('span', { class: 'muted' }, 'Từ đã thuộc'), h('b', null, `${s.mastered}/${s.words}`)),
            meter(s.mastered, s.words),
            h('div', { class: 'item-head small' }, h('span', { class: 'muted' }, 'Quiz đúng'),
              h('b', null, s.percent === null ? 'Chưa làm' : `${s.percent}% (${s.correct}/${s.attempts} lượt)`)),
            meter(s.correct, s.attempts));
        })))),
  ];
}
