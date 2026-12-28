// Khung làm một đề: hiện từng trang, ghi đáp án đã chọn, và chỉ chấm khi nộp. Dùng cho bài kiểm tra tháng và thi thử.
import { PARTS } from './books.js';
import { LISTENING, pagesOf } from './exam.js';
import { listening, picture, playStep, promptOf, stopListening, tapeCut } from './listening.js';
import * as store from './store.js';
import { runTape, stepsOf } from './tape.js';
import { band, button, h, icon, meter } from './ui.js';
import { passageBox, questionText, sessionHead } from './view-session.js';

const LETTERS = 'ABCD';
const HOW = {
  part3: 'Đọc trước các câu hỏi, nghe hội thoại rồi trả lời.', part4: 'Đọc trước các câu hỏi, nghe bài nói rồi trả lời.',
  part5: 'Chọn từ hợp với chỗ trống.', part6: 'Chọn từ hợp với chỗ trống được tô trong đoạn văn.', part7: 'Đọc đoạn văn rồi trả lời.',
};

export const isListening = (q) => LISTENING.includes(q.type);

/**
 * `state`: { list, picks, page }, được đổi tại chỗ. `save`: gọi sau mỗi thay đổi. `submit`: gọi khi bấm Nộp bài ở câu cuối.
 * `clock`: phần tử đồng hồ, có thì hiện ở góc trên và có thêm phiếu trả lời để nhảy câu. `onpage`: gọi với câu đầu của mỗi trang.
 * `cross`: hỏi trước khi sang phần đọc, trả về false là ở lại.
 * `tape`: { spoken }, có thì phần nghe tự chạy như băng trong phòng thi và phiếu trả lời có đủ mọi câu để tô. `spoken`: đề trọn vẹn nên phát cả lời dẫn.
 *   Chỗ băng đang tới nằm trong state.tape: { page, step, at }.
 */
export function openPaper(root, { state, exit, save, submit, clock, onpage, cross, tape }) {
  const pages = pagesOf(state.list);
  const total = state.list.length;
  const numberOf = (index) => pages.slice(0, index).flat().length + 1;
  const reading = (page) => page && !isListening(page[0]);

  const order = new Map(pages.flat().map((q, i) => [q.id, i + 1]));
  const marks = new Map(); // mã câu → vẽ lại các ô đáp án của câu đó ở trang đang mở
  let running;             // băng đang chạy
  let redraw;              // vẽ lại phiếu trả lời đang mở

  function pick(q, i) {
    state.picks[q.id] = i;
    save();
    marks.get(q.id)?.();
    redraw?.();
  }

  /** `late`: đáng lẽ đã sang trang này từ mấy giây trước, khi băng vẫn trôi lúc app bị đóng. */
  function goTo(index, late = 0) {
    const crossed = tape && reading(pages[index]) && !reading(pages[state.page]);
    if (crossed) for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close(); // phiếu đổi phần được tô
    state.page = index;
    if (tape) state.tape = null;
    save();
    show(late);
    redraw?.();
  }

  const panel = tape && tapePanel();
  function tapePanel() {
    const text = h('b');
    const count = h('span', { class: 'time' });
    const again = button('Nghe tiếp', () => running?.resume(), 'primary');
    const el = h('div', { class: 'player tape' }, h('span', { class: 'tape-mark' }, icon('sound')), h('p', null, text), count, again);
    const say = (words, blocked = false) => { text.textContent = words; again.hidden = !blocked; el.classList.toggle('pick', false); tick(); };
    const tick = () => { const left = running?.left(); count.textContent = left ? `${left} giây` : ''; };
    return { el, say, tick, picking: () => el.classList.add('pick') };
  }

  /** Cho băng chạy từ đầu trang này, hoặc từ chỗ dở khi mở lại app. */
  function roll(page, late) {
    running?.stop();
    const saved = state.tape?.page === state.page ? state.tape : null;
    const before = pages[state.page - 1];
    const steps = stepsOf(page, { has: (file) => store.media.has(file), spoken: tape.spoken, first: before?.[0].type !== page[0].type });
    const mine = state.page;
    running = runTape(steps, {
      index: saved?.step ?? 0, at: saved?.at ?? Date.now() - late * 1000,
      play: playStep, cut: tapeCut, alive: () => root.isConnected && state.page === mine,
      onstep(step, index, at) {
        state.tape = { page: mine, step: index, at };
        save();
        const no = order.get(step.id);
        for (const el of root.querySelectorAll('[data-asked]')) el.dataset.asked = el.id === `ask-${step.id}` && page.length > 1 ? 'yes' : 'no';
        panel.say({ lead: promptOf(page[0]) ? 'Lời dẫn.' : 'Lời dẫn. Đọc trước câu hỏi trên màn hình.', main: 'Đang phát, chỉ một lần.', ask: `Nghe câu hỏi ${no}.`, pick: `Chọn đáp án câu ${no}.` }[step.kind]);
        if (step.kind === 'pick') panel.picking();
      },
      ondone: (over) => goTo(mine + 1, over),
      onblock: () => panel.say('Băng đang dừng. Bấm để nghe tiếp.', true),
    });
    const tapeNow = running;
    queueMicrotask(tapeNow.start); // chờ trang được gắn vào màn hình
    panel.tick();
  }

  function choices(q, hidden) {
    const items = q.choices.map((text, i) => h('button', {
      type: 'button', class: 'choice en', 'aria-label': hidden && `Đáp án ${LETTERS[i]}`, onclick: () => pick(q, i),
    }, h('span', { class: 'bubble' }, LETTERS[i]), !hidden && h('span', { lang: 'en' }, text)));
    const draw = () => items.forEach((el, i) => {
      el.classList.toggle('picked', state.picks[q.id] === i);
      el.setAttribute('aria-pressed', String(state.picks[q.id] === i));
    });
    draw();
    marks.set(q.id, draw);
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

  /** Phiếu tô của bài thi thật: đủ mọi câu, mỗi câu một hàng ô A–D. Chỉ tô được phần đang thi, bấm số câu của phần đọc thì tới câu đó. */
  function openAnswerSheet() {
    const isOpen = (q) => isListening(q) !== Boolean(reading(pages[state.page]));
    const rows = [];
    const row = (q, index) => {
      const no = order.get(q.id);
      const live = isOpen(q);
      const bubbles = q.choices.map((_, i) => h('button', { type: 'button', class: 'fill-in', disabled: !live, 'aria-label': `Câu ${no}, ${LETTERS[i]}`, onclick: () => pick(q, i) }, LETTERS[i]));
      const el = h('li', null, isListening(q) || !live ? h('b', null, String(no)) : h('button', { type: 'button', class: 'sheet-no', 'aria-label': `Tới câu ${no}`, onclick: () => { dialog.close(); goTo(index); } }, String(no)), bubbles);
      rows.push(() => {
        el.classList.toggle('here', index === state.page);
        bubbles.forEach((b, i) => { b.classList.toggle('on', state.picks[q.id] === i); b.setAttribute('aria-pressed', String(state.picks[q.id] === i)); });
      });
      return el;
    };
    const done = h('span', { class: 'muted small' });
    const parts = [...new Set(pages.map(([q]) => q.type))];
    const dialog = h('dialog', { class: 'sheet-dialog answer-sheet', 'aria-label': 'Phiếu trả lời' },
      h('div', { class: 'item-head' }, h('h2', null, 'Phiếu trả lời'), done,
        h('button', { type: 'button', class: 'close', 'aria-label': 'Đóng', onclick: () => dialog.close() }, icon('close'))),
      h('div', { class: 'sheet-scroll' }, parts.map((part) => h('section', null, h('h3', null, PARTS[part]),
        h('ol', null, pages.map((page, i) => page[0].type === part && page.map((q) => row(q, i))))))));
    redraw = () => { rows.forEach((run) => run()); done.textContent = `${Object.keys(state.picks).length}/${total} câu`; };
    redraw();
    dialog.addEventListener('close', () => { redraw = undefined; dialog.remove(); });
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

  function show(late = 0) {
    const page = pages[state.page];
    const [first] = page;
    const from = numberOf(state.page);
    const rolling = tape && !reading(page);
    const hear = rolling ? { prompt: promptOf(first), player: panel.el } : listening(first, { once: true });
    if (!hear) { running?.stop(); stopListening(); }
    marks.clear();
    const where = page.length > 1 ? `${from}–${from + page.length - 1}/${total}` : `${from}/${total}`;
    onpage?.(first, late);

    root.className = 'session';
    root.replaceChildren(
      band('slim', sessionHead('*', PARTS[first.type], meter(from + page.length - 1, total), clock ?? where, exit)),
      h('div', { class: 'wrap fill quiz exam' },
        h('h2', { class: 'exam-part', tabindex: '-1' }, PARTS[first.type], h('small', null, clock && `Câu ${where}. `, hear?.prompt ?? HOW[first.type])),
        first.image && picture(first.image),
        hear ? hear.player : first.passage && passageBox(first, false),
        page.map((q, i) => h('section', { class: 'exam-question', id: `ask-${q.id}`, 'data-asked': rolling && 'no' },
          !hear?.prompt && h('p', { class: 'question', lang: 'en' }, page.length > 1 && h('span', { class: 'exam-no' }, `${from + i}. `), questionText(q, false)),
          choices(q, Boolean(hear?.prompt)))),
        h('div', { class: `session-foot exam-foot ${clock ? 'with-sheet' : ''}` },
          reading(page) && reading(pages[state.page - 1]) && button('Câu trước', () => goTo(state.page - 1)),
          clock && reading(page) && h('button', { type: 'button', class: 'btn sheet-button', 'aria-label': 'Phiếu trả lời', onclick: tape ? openAnswerSheet : openSheet }, icon('file')),
          rolling ? h('button', { type: 'button', class: 'btn', onclick: openAnswerSheet }, icon('file'), 'Phiếu trả lời') : button(state.page === pages.length - 1 ? 'Nộp bài' : 'Tiếp theo', next, 'primary'))));
    root.querySelector('.exam-part').focus({ preventScroll: true });
    scrollTo(0, 0);
    if (rolling) roll(page, late);
  }

  show();
  /** Sang câu đầu của phần đọc, khi hết giờ phần nghe. */
  return { toReading: (late) => goTo(pages.findIndex(reading), late), tick: () => { running?.check(); panel?.tick(); } };
}
