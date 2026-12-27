// Thi thử có đồng hồ: chỉ Part 5, hoặc cả đề 200 câu quy đổi ra điểm ước tính. Thoát ra thì đồng hồ dừng, lần sau làm tiếp.
import { PARTS, shortPart } from './books.js';
import { studying } from './clock.js';
import { MOCKS } from './config.js';
import { EXAM_PARTS, buildExam } from './exam.js';
import { stopListening, unlockAudio } from './listening.js';
import { earnings, missingScreen } from './pieces.js';
import { earnedSince, finishMock, mark } from './progress.js';
import { quality, questionsIn } from './scope.js';
import { scoreOf } from './score.js';
import { play } from './sfx.js';
import * as store from './store.js';
import { ask, backLink, band, button, go, h, heading, icon, linkButton, meter, page, toast } from './ui.js';
import { gapText, rangeText } from './view-goal.js';
import { isListening, openPaper } from './view-paper.js';
import { missedSection, sessionHead } from './view-session.js';

const EXIT = '#/mocks';
const WARN_AT = [300, 60]; // báo khi còn năm phút và một phút
const SAVE_EVERY = 5;      // giây
const savedKey = (kind) => `toeic.mock.${kind}`;
const sizeOf = (kind) => Object.values(MOCKS[kind].parts).reduce((a, b) => a + b, 0);
const clockText = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const sectionOf = (q) => (isListening(q) ? 'listening' : 'reading');

/** Bài đang làm dở: { list, picks, page, left }, hoặc null. `left`: số giây còn lại của phần nghe và phần đọc. */
function readSaved(kind) {
  try {
    const { ids, picks, page: at, left } = JSON.parse(localStorage.getItem(savedKey(kind)));
    const known = new Map(questionsIn('*').map((q) => [q.id, q]));
    const list = ids.map((id) => known.get(id));
    return list.includes(undefined) ? null : { list, picks, page: at, left };
  } catch {
    return null; // chưa có bài nào, hoặc dữ liệu hỏng
  }
}
const leftIn = (left) => Object.values(left).reduce((a, b) => a + b, 0);

/* ---------- Trang chọn đề ---------- */

const ABOUT = {
  part5: '30 câu, 10 phút, trung bình 20 giây một câu. Hợp với những ngày ít thời gian.',
  full: '200 câu như đề thật: nghe 45 phút, đọc 75 phút. Nộp bài xong có điểm ước tính.',
};

function mockCard(kind, redraw) {
  const saved = readSaved(kind);
  const { missing } = saved ? { missing: [] } : buildExam(questionsIn('*'), store.answers, quality, MOCKS[kind].parts);
  const drop = async () => {
    if (!await ask({ title: 'Bỏ bài làm dở?', body: 'Các đáp án đã chọn trong bài này sẽ mất.', action: 'Bỏ bài', danger: true })) return;
    localStorage.removeItem(savedKey(kind));
    redraw();
  };
  return h('div', { class: 'card mock-card' },
    h('div', { class: 'stack' }, h('h2', null, MOCKS[kind].title),
      h('p', { class: 'muted' }, saved ? `Đang làm dở: đã trả lời ${Object.keys(saved.picks).length}/${sizeOf(kind)} câu, còn ${Math.ceil(leftIn(saved.left) / 60)} phút.` : ABOUT[kind])),
    missing.length ? h('p', { class: 'note bad' }, `Máy này chưa đủ câu cho ${missing.map(shortPart).join(', ')}. Hãy nạp gói ZIP của sách ở trang Dữ liệu.`)
      : h('div', { class: 'row' }, linkButton(saved ? 'Làm tiếp' : 'Bắt đầu', `#/mock/${kind}`, 'primary'), saved && button('Bỏ bài dở', drop)));
}

/** Các lần thi thử đã làm, lần mới nhất đứng đầu. */
export function mockResults() {
  const list = store.wallet.mocks.filter((m) => MOCKS[m.kind]).toReversed();
  return list.length > 0 && h('section', null, h('h2', null, 'Các lần thi thử'),
    h('ul', { class: 'list' }, list.map((m) => h('li', { class: 'item' },
      h('div', { class: 'item-head' }, h('h3', null, MOCKS[m.kind].title), h('b', null, m.score ? `${m.score.total} điểm` : `${m.right}/${m.total}`)),
      h('p', { class: 'muted small' }, new Date(m.at).toLocaleDateString('vi-VN'), m.score && `. Nghe ${m.score.listening}, đọc ${m.score.reading}, đúng ${m.right}/${m.total} câu`)))));
}

export function mocksScreen() {
  const root = h('div');
  const draw = () => root.replaceChildren(
    band('under', backLink('Luyện tập', '#/practice'), heading('Thi thử bấm giờ'), h('p', null, 'Hết giờ là nộp bài, như khi thi thật.')),
    page(mockCard('part5', draw), mockCard('full', draw), mockResults(),
      h('section', null, h('h2', null, 'Trước khi làm'),
        h('ul', { class: 'panel rules' },
          h('li', null, 'Mỗi đoạn nghe chỉ phát một lần. Sang phần đọc rồi thì không quay lại phần nghe.'),
          h('li', null, 'Thoát ra hoặc chuyển sang app khác thì đồng hồ dừng, lần sau làm tiếp được.'),
          h('li', null, 'Câu trả lời sai vào sổ lỗi sai. Câu bỏ trống tính là sai trong điểm, nhưng không vào sổ.'),
          h('li', null, 'Câu hỏi lấy từ các bộ sách trên máy, ưu tiên câu chưa làm. Sách in theo kiểu đề cũ, nên không có câu xem bảng biểu ở Part 3, 4 và bài ba đoạn văn ở Part 7.')))));
  draw();
  return [root];
}

/* ---------- Làm bài ---------- */

export function mockScreen(kind) {
  if (!Object.hasOwn(MOCKS, kind)) return missingScreen();
  const { parts, minutes } = MOCKS[kind];
  let state = readSaved(kind);
  if (!state) {
    const { questions, missing } = buildExam(questionsIn('*'), store.answers, quality, parts);
    if (missing.length) return mocksScreen();
    state = { list: questions, picks: {}, page: 0, left: Object.fromEntries(Object.entries(minutes).map(([part, n]) => [part, n * 60])) };
  }
  const total = state.list.length;
  const root = h('div', { class: 'session' });
  const clock = h('span', { class: 'clock-left', role: 'timer' });
  const save = () => localStorage.setItem(savedKey(kind), JSON.stringify({ ids: state.list.map((q) => q.id), picks: state.picks, page: state.page, left: state.left }));
  let section;
  let running = true;
  let last = Date.now();
  let unsaved = 0;

  function drawClock() {
    clock.textContent = clockText(state.left[section]);
    clock.classList.toggle('short', state.left[section] <= WARN_AT.at(-1));
  }
  const timer = setInterval(() => {
    const now = Date.now();
    const passed = Math.min(2, (now - last) / 1000); // máy vừa ngủ dậy thì không trừ cả quãng ngủ
    last = now;
    if (!running || !root.isConnected) return root.isConnected ? undefined : stop();
    if (document.hidden) return undefined;
    const before = state.left[section];
    state.left[section] = Math.max(0, before - passed);
    for (const at of WARN_AT) if (before > at && state.left[section] <= at) toast(`Còn ${at / 60} phút${minutes.listening ? ` cho phần ${section === 'listening' ? 'nghe' : 'đọc'}` : ''}.`);
    drawClock();
    if ((unsaved += passed) >= SAVE_EVERY) { unsaved = 0; save(); }
    if (state.left[section] === 0) timeUp();
    return undefined;
  }, 1000);
  function stop() {
    running = false;
    clearInterval(timer);
  }

  function timeUp() {
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
    if (section === 'listening') {
      toast('Hết giờ phần nghe. Chuyển sang phần đọc.');
      return paper.toReading();
    }
    toast('Hết giờ làm bài.');
    return handIn();
  }

  const isBlank = (q) => state.picks[q.id] === undefined;
  const isRight = (q) => state.picks[q.id] === q.answer_index;
  async function submit() {
    const blank = state.list.filter((q) => !isListening(q) && isBlank(q)).length;
    const early = Math.floor(state.left[section] / 60);
    if (!await ask({
      title: 'Nộp bài?', action: 'Nộp bài',
      body: [blank ? `${minutes.listening ? 'Phần đọc còn' : 'Còn'} ${blank} câu bỏ trống, tính là sai.` : `Bạn đã trả lời hết ${minutes.listening ? 'phần đọc' : 'các câu'}.`, early ? ` Còn ${early} phút, bạn có thể xem lại.` : ''].join(''),
    })) return;
    if (running) await handIn();
  }

  async function handIn() {
    running = false;
    const right = state.list.filter(isRight).length;
    const countIn = (name) => state.list.filter((q) => sectionOf(q) === name && isRight(q)).length;
    const score = kind === 'full' ? scoreOf(countIn('listening'), countIn('reading')) : undefined;
    const used = Object.values(minutes).reduce((a, b) => a + b, 0) * 60 - leftIn(state.left);
    const start = mark();
    try {
      await finishMock({ at: Date.now(), kind, right, total, ...(score && { score }) },
        state.list.filter((q) => !isBlank(q)).map((q) => ({ q, right: isRight(q), listened: isListening(q) })));
    } catch {
      running = state.left[section] > 0;
      root.append(h('div', { class: 'wrap note bad' }, h('p', null, 'Chưa lưu được bài.'), button('Nộp lại', handIn)));
      return;
    }
    stop();
    localStorage.removeItem(savedKey(kind));
    stopListening();
    studying(null);
    result({ right, score, used, start });
  }

  function result({ right, score, used, start }) {
    const missed = state.list.filter((q) => !isRight(q));
    const blank = state.list.filter(isBlank).length;
    play('finish', { share: right / total });
    const pace = Math.round(used / Math.max(1, total - blank));
    root.className = 'session';
    root.replaceChildren(
      band('', sessionHead('*', 'Kết quả', null, '', EXIT),
        h('p', { class: 'score' }, score ? String(score.total) : `${right}/${total}`),
        score && [h('p', null, `Điểm ước tính, ${rangeText(score)}. ${gapText(score)}`), h('p', null, `Nghe ${score.listening}, đọc ${score.reading}. Đúng ${right}/${total} câu.`)],
        !score && h('p', null, `Trung bình ${pace} giây một câu. ${state.left.reading > 0 ? `Còn thừa ${clockText(state.left.reading)}.` : 'Đã dùng hết giờ.'}`),
        blank > 0 && h('p', null, `Bỏ trống ${blank} câu.`),
        earnings(earnedSince(start))),
      h('div', { class: 'wrap page' },
        h('div', { class: 'stack' }, linkButton('Xem sổ lỗi sai', '#/errors', 'primary'), button('Làm đề khác', () => { unlockAudio(); go(`#/mock/${kind}`); }), linkButton('Xong', EXIT)),
        score && h('section', null, h('h2', null, 'Kết quả từng part'),
          h('ul', { class: 'list' }, EXAM_PARTS.filter((part) => parts[part]).map((part) => {
            const n = state.list.filter((q) => q.type === part && isRight(q)).length;
            return h('li', { class: 'exam-score' }, h('span', null, PARTS[part]), h('b', null, `${n}/${parts[part]}`), meter(n, parts[part]));
          }))),
        score ? missedByPart(missed) : missedSection(missed)));
    scrollTo(0, 0);
    root.querySelector('h1').focus();
  }

  const cross = () => ask({ title: 'Sang phần đọc?', body: 'Bạn sẽ không quay lại phần nghe được nữa. Đồng hồ 75 phút của phần đọc bắt đầu chạy.', action: 'Sang' });
  save();
  const paper = openPaper(root, {
    state, exit: EXIT, save, submit, clock, cross,
    onpage(q) {
      section = sectionOf(q);
      if (section === 'reading' && state.left.listening) state.left.listening = 0; // giờ nghe còn thừa không cộng sang phần đọc
      studying(q.type);
      drawClock();
    },
  });
  return [root];
}

/** Đề dài có thể sai cả trăm câu: gập lại theo part, mở part nào mới dựng part đó. */
function missedByPart(missed) {
  const rows = EXAM_PARTS.map((part) => [part, missed.filter((q) => q.type === part)]).filter(([, list]) => list.length);
  return rows.length > 0 && h('section', null, h('h2', null, 'Xem lại câu sai'),
    rows.map(([part, list]) => {
      const box = h('details', { class: 'missed-part', ontoggle: () => { if (box.children.length === 1) box.append(missedSection(list, false)); } },
        h('summary', { class: 'action fold' }, h('b', null, `${PARTS[part]}, ${list.length} câu`), icon('next')));
      return box;
    }));
}
