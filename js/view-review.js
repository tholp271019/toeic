// Ôn tập theo đường cong quên: từ nào sắp quên, lịch bảy ngày tới, và trí nhớ sẽ giảm thế nào nếu không ôn.
import { KEEP_RECALL } from './config.js';
import { memoryOf, recallAfter, recallOf, startOfDay } from './memory.js';
import { missingScreen, moreCards, nextReview } from './pieces.js';
import { wordsIn } from './scope.js';
import { sayButton } from './speech.js';
import { cards } from './store.js';
import { dueWords, forecast } from './study.js';
import { band, h, heading, ipa, linkButton, longList, page } from './ui.js';

const DAY = 86_400_000;
const CURVE_DAYS = 30;
const SHOWN = 6; // danh sách dài thì chỉ hiện sẵn chừng này từ
const percent = (x) => `${Math.round(x * 100)}%`;

/** Khả năng còn nhớ. Từ vừa làm sai thì đến hạn dù con số ước tính còn cao. */
function recallTag(card) {
  const recall = recallOf(card);
  return h('span', { class: 'recall' }, recall > 0.95 ? 'vừa sai' : `còn nhớ ${percent(recall)}`);
}

// Nghĩa của từ được giấu: tự nhớ lại trước khi lật thẻ thì mới nhớ lâu.
const fadingRow = (w) => {
  const say = sayButton(w.word);
  return h('li', { class: `item ${say ? 'with-say' : ''}` }, say,
    h('div', null, h('div', { class: 'item-head' }, h('h3', { class: 'en', lang: 'en' }, w.word), recallTag(cards.get(w.id))),
      w.ipa && h('p', { class: 'small' }, ipa(w))));
};

/** Vài từ dễ quên nhất, dùng ở trang Học. */
export function fadingSection(max) {
  const due = dueWords(wordsIn('*'), cards);
  return due.length > 0 && h('section', null,
    h('div', { class: 'item-head' }, h('h2', null, 'Từ sắp quên'), h('a', { class: 'link small', href: '#/review' }, due.length > max ? `Xem cả ${due.length} từ` : 'Xem lịch ôn')),
    h('ul', { class: 'list' }, due.slice(0, max).map(fadingRow)));
}

function weekAhead(learned) {
  const counts = forecast(learned, 7);
  const top = Math.max(...counts, 1);
  const label = (i) => (i === 0 ? 'Nay' : new Date(startOfDay(Date.now(), i)).toLocaleDateString('vi-VN', { weekday: 'narrow' }));
  return h('section', null, h('h2', null, 'Bảy ngày tới'),
    h('div', { class: 'panel' },
      h('ol', { class: 'columns seven' }, counts.map((n, i) => h('li', null,
        h('div', { class: 'plot' }, String(n), h('i', { style: `height: ${n ? Math.max(4, Math.round((n / top) * 84)) : 0}px` })),
        h('span', null, label(i))))),
      h('p', { class: 'muted small' }, 'Số từ đến hạn ôn mỗi ngày, tính theo lịch lúc này.')));
}

const SVG = 'http://www.w3.org/2000/svg';
function svg(tag, props, text) {
  const el = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(props)) el.setAttribute(key, value);
  if (text) el.textContent = text;
  return el;
}

function curve(learned) {
  const now = Date.now();
  const list = learned.map(memoryOf);
  const average = (days) => list.reduce((sum, m) => sum + recallAfter(m.stability, (now - m.last_at) / DAY + days), 0) / list.length;
  const points = Array.from({ length: CURVE_DAYS + 1 }, (_, day) => average(day));
  const x = (day) => 6 + (day / CURVE_DAYS) * 308;
  const [first, last] = [points[0], points.at(-1)];
  const floor = Math.min(0.5, Math.floor(last * 10) / 10 - 0.1); // trục bắt đầu từ đây, có ghi số trên hình
  const y = (recall) => 146 - ((recall - floor) / (1 - floor)) * 122;
  const picture = svg('svg', { viewBox: '0 0 320 170', class: 'curve', role: 'img', 'aria-label': `Hôm nay nhớ ${percent(first)}, sau ${CURVE_DAYS} ngày không ôn còn ${percent(last)}` });
  picture.append(
    svg('path', { class: 'axis', d: `M6 146H314` }),
    svg('path', { class: 'aim', d: `M6 ${y(KEEP_RECALL)}H314` }),
    svg('text', { class: 'soft', x: 314, y: y(KEEP_RECALL) - 6, 'text-anchor': 'end' }, `Ôn lại ở mức ${percent(KEEP_RECALL)}`),
    svg('path', { class: 'fall', d: points.map((r, day) => `${day ? 'L' : 'M'}${x(day).toFixed(1)} ${y(r).toFixed(1)}`).join('') }),
    svg('text', { class: 'soft', x: 6, y: 140 }, percent(floor)),
    svg('circle', { class: 'dot', cx: x(CURVE_DAYS), cy: y(last), r: 4 }),
    svg('text', { x: 314, y: y(last) + 20, 'text-anchor': 'end' }, percent(last)),
    svg('text', { class: 'soft', x: 6, y: 164 }, 'Hôm nay'),
    svg('text', { class: 'soft', x: 314, y: 164, 'text-anchor': 'end' }, `${CURVE_DAYS} ngày nữa`));
  return h('section', null, h('h2', null, 'Nếu không ôn'),
    h('div', { class: 'panel' }, h('p', null, `Trong ${learned.length} từ đã học, hôm nay bạn nhớ khoảng ${percent(first)}. Bỏ ${CURVE_DAYS} ngày thì còn khoảng ${percent(last)}.`), picture));
}

export function reviewScreen() {
  const words = wordsIn('*');
  if (!words.length) return missingScreen();
  const learned = words.map((w) => cards.get(w.id)).filter(Boolean);
  const due = dueWords(words, cards);
  const shown = due.length > SHOWN + 8 ? SHOWN : due.length; // phần còn lại đủ dài để gập
  return [
    band('under', heading('Ôn tập'), h('p', null, 'App hẹn ôn từng từ vào lúc bạn sắp quên nó.')),
    page(
      h('div', { class: 'card' }, h('div', { class: 'stack' },
        h('p', { class: 'meaning' }, due.length ? `${due.length} từ cần ôn hôm nay` : learned.length ? 'Hôm nay không có từ nào cần ôn' : 'Chưa có từ nào để ôn'),
        due.length ? linkButton('Ôn ngay', '#/cards/*/due', 'primary')
          : [h('p', { class: 'muted' }, learned.length ? nextReview(words) : 'Học vài từ mới trước, app sẽ xếp lịch ôn cho bạn.'), moreCards('*', words)])),
      due.length > 0 && h('section', null, h('h2', null, 'Từ cần ôn'), h('p', { class: 'muted small' }, 'Từ dễ quên nhất đứng đầu. Nghĩa được giấu để bạn tự nhớ lại trước.'),
        h('ul', { class: 'list' }, due.slice(0, shown).map(fadingRow)),
        due.length > shown && longList(`${due.length - shown} từ nữa`, due.slice(shown).map(fadingRow))),
      learned.length > 0 && [weekAhead(learned), curve(learned)],
      h('section', null, h('h2', null, 'App hẹn lịch thế nào'),
        h('div', { class: 'panel' },
          h('p', null, 'Học xong một từ, trí nhớ giảm nhanh lúc đầu rồi chậm dần. Mỗi lần nhớ lại được đúng lúc sắp quên, từ đó bền hơn và lâu hơn mới phải ôn: thường là 2 ngày, rồi 11 ngày, rồi hơn một tháng.'),
          h('p', null, 'Kéo thẻ sang trái (Quên) thì từ đó quay lại sớm. Cứ bấm thật, vàng nhận được như nhau.'),
          h('p', { class: 'muted small' }, 'Phần trăm nhớ là ước tính theo mô hình FSRS, cũng là lịch ôn của Anki.')))),
  ];
}
