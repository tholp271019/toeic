// Bài kiểm tra cuối tháng: 35 câu, đủ bảy part. Làm dở thì lưu trong máy để làm tiếp.
import { PARTS } from './books.js';
import { chestReward } from './chest.js';
import { EXAM } from './config.js';
import { EXAM_PARTS, LISTENING, buildExam, pagesOf } from './exam.js';
import { addDays, dayKey, daysTo, examDay, isPass } from './game.js';
import { listening, picture, stopListening, unlockAudio } from './listening.js';
import { earnings } from './pieces.js';
import { earnedSince, finishExam, mark } from './progress.js';
import { questionsIn } from './scope.js';
import { canSpeak } from './speech.js';
import * as store from './store.js';
import { ask, band, button, go, h, linkButton, meter, toast } from './ui.js';
import { missedSection, passageBox, questionText, sessionHead } from './view-session.js';

const SAVED = 'toeic.exam';
const EXIT = '#/rewards/quests';
const TOTAL = EXAM.each * EXAM_PARTS.length;
const NEED = Math.floor(TOTAL * EXAM.pass) + 1;
const LETTERS = 'ABCD';
const HOW = {
  part3: 'Đọc trước các câu hỏi, nghe hội thoại rồi trả lời.', part4: 'Đọc trước các câu hỏi, nghe bài nói rồi trả lời.',
  part5: 'Chọn từ hợp với chỗ trống.', part6: 'Chọn từ hợp với chỗ trống được tô trong đoạn văn.', part7: 'Đọc đoạn văn rồi trả lời.',
};
const shortDate = (key) => key.split('-').slice(1).reverse().map(Number).join('/');
const number = (part) => part.at(-1);

/** Máy này ra được câu đó không: 2 là có đủ file nghe và hình, 1 là máy đọc thay file nghe, 0 là không. */
function quality(q) {
  if (q.type === 'part1' && !store.media.has(q.image)) return 0;
  if (!LISTENING.includes(q.type) || store.media.has(q.audio)) return 2;
  return canSpeak() && (q.passage || !['part3', 'part4'].includes(q.type)) ? 1 : 0;
}

/** Bài đang làm dở: { day, list, picks, page }, hoặc null. Qua nửa đêm vẫn được làm nốt. */
function readSaved() {
  try {
    const { day, ids, picks, page } = JSON.parse(localStorage.getItem(SAVED));
    const today = dayKey();
    const known = new Map(questionsIn('*').map((q) => [q.id, q]));
    const list = ids.map((id) => known.get(id));
    if (list.includes(undefined) || ![today, addDays(today, -1)].includes(day)) return null;
    return { day, list, picks, page };
  } catch {
    return null; // chưa có bài nào, hoặc dữ liệu hỏng
  }
}

/** Tình trạng bài kiểm tra tháng này. */
export function examState() {
  const today = dayKey();
  const saved = readSaved();
  const day = saved?.day ?? examDay(today);
  const result = store.wallet.exams[day.slice(0, 7)];
  return { day, saved, result, left: daysTo(today, day), open: Boolean(saved) || (day === today && !result?.passed) };
}

/** Lời nhắc trong ngày kiểm tra, ở trang Học và trang Nhiệm vụ. */
export function examNote() {
  const { open, saved } = examState();
  return open && h('div', { class: 'note exam-note' }, h('p', null, h('b', null, saved ? 'Bạn còn bài kiểm tra làm dở. ' : 'Hôm nay có bài kiểm tra cuối tháng. '),
    saved ? `Đã trả lời ${Object.keys(saved.picks).length}/${TOTAL} câu.` : `${TOTAL} câu, đủ bảy part. Đúng từ ${NEED} câu thì được rương.`),
    chestReward(EXAM), linkButton(saved ? 'Làm tiếp bài kiểm tra' : 'Vào bài kiểm tra', '#/exam', 'primary'));
}

export function examScreen() {
  const root = h('div', { class: 'session' });
  let state; // { day, list, picks, page }
  const save = () => localStorage.setItem(SAVED, JSON.stringify({ day: state.day, ids: state.list.map((q) => q.id), picks: state.picks, page: state.page }));

  function intro() {
    const { day, saved, result, left, open } = examState();
    const { missing } = saved ? { missing: [] } : buildExam(questionsIn('*'), store.answers, quality);
    const when = saved ? `Bạn đã trả lời ${Object.keys(saved.picks).length}/${TOTAL} câu.`
      : result?.passed && left === 0 ? `Tháng này bạn đã đạt, đúng ${result.right}/${result.total} câu.`
        : left > 0 ? `Mở vào ngày ${shortDate(day)}, ${left === 1 ? 'tức là ngày mai' : `còn ${left} ngày nữa`}.` : 'Mở trong hôm nay. Nên dành khoảng 30 phút ở chỗ yên tĩnh.';
    root.className = 'session on-band';
    root.replaceChildren(h('div', { class: 'wrap' }, sessionHead('*', 'Bài kiểm tra cuối tháng', null, '', EXIT),
      h('div', { class: 'finish' },
        h('div', { class: 'stack' }, h('h2', null, 'Bài kiểm tra cuối tháng'), h('p', null, when)),
        h('ul', { class: 'exam-parts' }, EXAM_PARTS.map((part) => h('li', { class: missing.includes(part) && 'lack' }, h('b', null, PARTS[part]), h('span', null, missing.includes(part) ? 'chưa đủ câu' : `${EXAM.each} câu`)))),
        h('ul', { class: 'exam-rules' },
          h('li', null, 'Mỗi đoạn nghe chỉ phát một lần, như khi thi thật.'), h('li', null, 'Nộp bài xong mới biết đúng sai. Phần đọc quay lại câu trước được.'),
          h('li', null, `Đúng từ ${NEED} câu (trên ${EXAM.pass * 100}%) thì đạt và được rương. `, chestReward(EXAM))),
        missing.length > 0 && h('p', null, `Máy này chưa đủ câu cho Part ${missing.map(number).join(', ')}. Hãy nạp gói ZIP của sách ở trang Dữ liệu.`),
        h('div', { class: 'stack' },
          open && !missing.length && button(saved ? 'Làm tiếp' : result ? 'Làm đề khác' : 'Bắt đầu', () => begin(saved), 'marker'),
          missing.length > 0 && linkButton('Mở trang Dữ liệu', '#/data', 'marker'),
          linkButton(open ? 'Để sau' : 'Quay lại', EXIT)))));
  }

  function begin(saved) {
    unlockAudio();
    state = saved ?? { day: dayKey(), list: buildExam(questionsIn('*'), store.answers, quality).questions, picks: {}, page: 0 };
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

  function show() {
    const pages = pagesOf(state.list);
    const page = pages[state.page];
    const [first] = page;
    const before = pages.slice(0, state.page).flat().length;
    const last = state.page === pages.length - 1;
    const reading = (list) => list && !LISTENING.includes(list[0].type);
    const hear = listening(first, { once: true });
    if (!hear) stopListening();
    const where = page.length > 1 ? `${before + 1}–${before + page.length}/${TOTAL}` : `${before + 1}/${TOTAL}`;
    const turn = (step) => { state.page += step; save(); show(); };

    root.className = 'session';
    root.replaceChildren(
      band('slim', sessionHead('*', PARTS[first.type], meter(before + page.length, TOTAL), where, EXIT)),
      h('div', { class: 'wrap fill quiz exam' },
        h('h2', { class: 'exam-part', tabindex: '-1' }, PARTS[first.type], h('small', null, hear?.prompt ?? HOW[first.type])),
        first.image && picture(first.image),
        hear ? hear.player : first.passage && passageBox(first, false),
        page.map((q, i) => h('section', { class: 'exam-question' },
          !hear?.prompt && h('p', { class: 'question', lang: 'en' }, page.length > 1 && h('span', { class: 'exam-no' }, `${before + i + 1}. `), questionText(q, false)),
          choices(q, Boolean(hear?.prompt)))),
        h('div', { class: 'session-foot exam-foot' },
          reading(page) && reading(pages[state.page - 1]) && button('Câu trước', () => turn(-1)),
          button(last ? 'Nộp bài' : 'Tiếp theo', () => (last ? submit() : turn(1)), 'primary'))));
    root.querySelector('.exam-part').focus({ preventScroll: true });
    scrollTo(0, 0);
  }

  let sending = false;
  async function submit() {
    if (sending) return;
    const blank = state.list.filter((q) => state.picks[q.id] === undefined).length;
    if (blank && !await ask({ title: 'Nộp bài?', body: `Còn ${blank} câu chưa trả lời. Câu bỏ trống tính là sai.`, action: 'Nộp bài' })) return;
    sending = true;
    const isRight = (q) => state.picks[q.id] === q.answer_index;
    const start = mark();
    try {
      await finishExam(state.day, state.list.map((q) => ({ id: q.id, right: isRight(q), listened: LISTENING.includes(q.type) })));
    } catch {
      sending = false;
      return toast('Chưa lưu được bài. Hãy bấm nộp lại.');
    }
    localStorage.removeItem(SAVED);
    stopListening();
    result(isRight, start);
  }

  function result(isRight, start) {
    const right = state.list.filter(isRight).length;
    const passed = isPass(right, TOTAL);
    const missed = state.list.filter((q) => !isRight(q));
    const again = examState().open;
    root.replaceChildren(
      band('', sessionHead('*', 'Kết quả', null, '', EXIT),
        h('p', { class: 'score' }, `${right}/${TOTAL}`),
        h('p', null, passed ? `Đạt, đúng ${Math.round((right / TOTAL) * 100)}%.` : `Chưa đạt, cần đúng từ ${NEED} câu.${again ? ' Hôm nay bạn còn làm lại được với đề khác.' : ''}`),
        earnings(earnedSince(start))),
      h('div', { class: 'wrap page' },
        h('div', { class: 'stack' },
          again && button('Làm đề khác', () => go('#/exam'), 'primary'),
          missed.length > 0 && linkButton('Làm lại câu sai', '#/quiz/*/wrong'), linkButton('Xong', EXIT, again ? '' : 'primary')),
        h('section', null, h('h2', null, 'Kết quả từng part'),
          h('ul', { class: 'list' }, EXAM_PARTS.map((part) => {
            const n = state.list.filter((q) => q.type === part && isRight(q)).length;
            return h('li', { class: 'exam-score' }, h('span', null, PARTS[part]), h('b', null, `${n}/${EXAM.each}`), meter(n, EXAM.each));
          }))),
        missedSection(missed)));
    scrollTo(0, 0);
    root.querySelector('h1').focus();
  }

  intro();
  return [root];
}
