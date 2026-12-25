// Khung làm một đề: hiện từng trang, ghi đáp án đã chọn, và chỉ chấm khi nộp. Dùng cho bài kiểm tra tháng và thi thử.
import { PARTS } from './books.js';
import { LISTENING, pagesOf } from './exam.js';
import { listening, picture, stopListening } from './listening.js';
import * as store from './store.js';
import { canSpeak } from './speech.js';
import { band, button, h, icon, meter } from './ui.js';
import { passageBox, questionText, sessionHead } from './view-session.js';

const LETTERS = 'ABCD';
const HOW = {
  part3: 'Đọc trước các câu hỏi, nghe hội thoại rồi trả lời.', part4: 'Đọc trước các câu hỏi, nghe bài nói rồi trả lời.',
  part5: 'Chọn từ hợp với chỗ trống.', part6: 'Chọn từ hợp với chỗ trống được tô trong đoạn văn.', part7: 'Đọc đoạn văn rồi trả lời.',
};

/** Máy này ra được câu đó không: 2 là có đủ file nghe và hình, 1 là máy đọc thay file nghe, 0 là không. */
export function quality(q) {
  if (q.type === 'part1' && !store.media.has(q.image)) return 0;
  if (!LISTENING.includes(q.type) || store.media.has(q.audio)) return 2;
  return canSpeak() && (q.passage || !['part3', 'part4'].includes(q.type)) ? 1 : 0;
}
export const isListening = (q) => LISTENING.includes(q.type);

/**
 * `state`: { list, picks, page }, được đổi tại chỗ. `save`: gọi sau mỗi thay đổi. `submit`: gọi khi bấm Nộp bài ở câu cuối.
 * `clock`: phần tử đồng hồ, có thì hiện ở góc trên và có thêm phiếu trả lời để nhảy câu. `onpage`: gọi với câu đầu của mỗi trang.
 * `cross`: hỏi trước khi sang phần đọc, trả về false là ở lại.
 */
export function openPaper(root, { state, exit, save, submit, clock, onpage, cross }) {
  const pages = pagesOf(state.list);
  const total = state.list.length;
  const numberOf = (index) => pages.slice(0, index).flat().length + 1;
  const reading = (page) => page && !isListening(page[0]);

  function goTo(index) {
    state.page = index;
    save();
    show();
  }

  function choices(q, hidden) {
    const items = q.choices.map((text, i) => h('button', {
      type: 'button', class: 'choice en', 'aria-label': hidden && `Đáp án ${LETTERS[i]}`, onclick: () => { state.picks[q.id] = i; save(); draw(); },
    }, h('span', { class: 'bubble' }, LETTERS[i]), !hidden && h('span', { lang: 'en' }, text)));
    const draw = () => items.forEach((el, i) => {
      el.classList.toggle('picked', state.picks[q.id] === i);
      el.setAttribute('aria-pressed', String(state.picks[q.id] === i));
    });
    draw();
    return h('div', { class: `choices ${hidden ? 'letters' : ''}` }, items);
  }

  /** Phiếu trả lời của phần đọc: câu nào đã làm, câu nào còn trống, bấm số để tới câu đó. */
  function openSheet() {
    const dialog = h('dialog', { class: 'sheet-dialog', 'aria-label': 'Phiếu trả lời' },
      h('div', { class: 'item-head' }, h('h2', null, 'Phiếu trả lời'),
        h('button', { type: 'button', class: 'close', 'aria-label': 'Đóng', onclick: () => dialog.close() }, icon('close'))),
      h('ol', { class: 'sheet' }, pages.map((page, i) => reading(page) && page.map((q) => {
        const done = state.picks[q.id] !== undefined;
        return h('li', { class: `${done ? 'filled' : ''} ${i === state.page ? 'here' : ''}` }, h('button', {
          type: 'button', 'aria-label': `Câu ${numberOf(i)}, ${done ? 'đã làm' : 'còn trống'}`, onclick: () => { dialog.close(); goTo(i); },
        }, String(numberOf(i))));
      }))));
    dialog.addEventListener('close', () => dialog.remove());
    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector('.here')?.scrollIntoView({ block: 'center' });
  }

  async function next() {
    const following = pages[state.page + 1];
    if (!following) return submit();
    if (cross && !reading(pages[state.page]) && reading(following) && !await cross()) return undefined;
    return goTo(state.page + 1);
  }

  function show() {
    const page = pages[state.page];
    const [first] = page;
    const from = numberOf(state.page);
    const hear = listening(first, { once: true });
    if (!hear) stopListening();
    const where = page.length > 1 ? `${from}–${from + page.length - 1}/${total}` : `${from}/${total}`;
    onpage?.(first);

    root.className = 'session';
    root.replaceChildren(
      band('slim', sessionHead('*', PARTS[first.type], meter(from + page.length - 1, total), clock ?? where, exit)),
      h('div', { class: 'wrap fill quiz exam' },
        h('h2', { class: 'exam-part', tabindex: '-1' }, PARTS[first.type], h('small', null, clock && `Câu ${where}. `, hear?.prompt ?? HOW[first.type])),
        first.image && picture(first.image),
        hear ? hear.player : first.passage && passageBox(first, false),
        page.map((q, i) => h('section', { class: 'exam-question' },
          !hear?.prompt && h('p', { class: 'question', lang: 'en' }, page.length > 1 && h('span', { class: 'exam-no' }, `${from + i}. `), questionText(q, false)),
          choices(q, Boolean(hear?.prompt)))),
        h('div', { class: `session-foot exam-foot ${clock ? 'with-sheet' : ''}` },
          reading(page) && reading(pages[state.page - 1]) && button('Câu trước', () => goTo(state.page - 1)),
          clock && reading(page) && h('button', { type: 'button', class: 'btn sheet-button', 'aria-label': 'Phiếu trả lời', onclick: openSheet }, icon('file')),
          button(state.page === pages.length - 1 ? 'Nộp bài' : 'Tiếp theo', next, 'primary'))));
    root.querySelector('.exam-part').focus({ preventScroll: true });
    scrollTo(0, 0);
  }

  show();
  /** Sang câu đầu của phần đọc, khi hết giờ phần nghe. */
  return { toReading: () => goTo(pages.findIndex(reading)) };
}
