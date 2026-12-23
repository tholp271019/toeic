// Các mảnh dùng chung ở trang Học, trang bộ sách và trang topic.
import { wordsIn } from './scope.js';
import { sayButton } from './speech.js';
import { cards } from './store.js';
import { TYPES } from './practice.js';
import { buildDeck, describeWait } from './study.js';
import { band, bigWord, h, heading, icon, ipa, linkButton, page, posName } from './ui.js';

const enc = encodeURIComponent;

export function todayText(s) {
  if (!s.words) return 'Chưa có từ vựng.';
  if (!s.due && !s.fresh) return 'Bạn đã ôn hết thẻ đến hạn.';
  return [s.due && `${s.due} thẻ đến hạn`, s.fresh && `${s.fresh} từ mới`].filter(Boolean).join(', ');
}

/** Chồng thẻ: từ kế tiếp nằm trên cùng, bấm vào là học. */
export function deck(scope) {
  const words = wordsIn(scope);
  if (!words.length) return null;
  const queue = buildDeck(words, cards);
  if (!queue.length) {
    const next = Math.min(...words.map((w) => cards.get(w.id).due));
    return h('div', { class: 'card' },
      h('div', { class: 'stack' },
        h('p', { class: 'meaning' }, 'Xong lượt hôm nay'),
        h('p', { class: 'muted' }, `Thẻ tiếp theo đến hạn sau ${describeWait(next)}.`),
        linkButton('Ôn trước hạn', `#/cards/${enc(scope)}/ahead`)));
  }
  const [word] = queue;
  return h('a', { class: 'deck', href: `#/cards/${enc(scope)}` },
    queue.length > 2 && h('span', { class: 'peek' }), queue.length > 1 && h('span', { class: 'peek' }),
    h('span', { class: 'card' },
      h('span', { class: 'head' }, bigWord(word.word, true), ipa(word)),
      h('span', { class: 'btn primary' }, `Học ${queue.length} từ`)));
}

export function studyTiles(scope, s) {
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

export function progressPanel(s) {
  if (!s.words) return null;
  const parts = [['known', 'đã thuộc', s.mastered], ['learning', 'đang học', s.learning], ['new', 'chưa học', s.fresh]];
  return h('section', null, h('h2', null, 'Tiến độ từ vựng'),
    h('div', { class: 'panel' },
      h('div', { class: 'split', 'aria-hidden': 'true' }, parts.filter(([, , n]) => n > 0).map(([kind, , n]) =>
        h('i', { class: `c-${kind}`, style: `flex: ${n}` }))),
      h('ul', { class: 'key' }, parts.map(([kind, label, n]) =>
        h('li', null, h('i', { class: `c-${kind}` }), h('span', null, h('b', null, String(n)), ` ${label}`))))));
}

export const ring = (value, max) => {
  const part = max ? Math.round((value / max) * 100) : 0;
  return h('span', { class: 'ring', style: `--part: ${part}`, 'aria-hidden': 'true' }, `${part}%`);
};

export const boxDots = (box) => h('span', { class: 'box-dots', role: 'img', 'aria-label': box ? `Hộp ${box} trên 5` : 'Từ mới' },
  [1, 2, 3, 4, 5].map((n) => h('i', { class: n <= box && 'on' })));

/** Một từ trong danh sách: nút loa, từ, nghĩa. */
export const wordRow = (w, extra) => {
  const say = sayButton(w.word);
  return h('li', { class: `item ${say ? 'with-say' : ''}` }, say,
    h('div', null,
      h('div', { class: 'item-head' }, h('h3', { class: 'en', lang: 'en' }, w.word), extra),
      h('p', { class: 'small' }, ipa(w), h('span', { class: 'muted' }, `${posName(w.pos)}. `), w.meaning_vi)));
};

export const missingScreen = () => [band('', heading('Không tìm thấy phần này')), page(linkButton('Về trang Học', '#/', 'primary'))];
