// Thi thử có đồng hồ: bài ngắn đủ bảy part, hoặc cả đề 200 câu quy đổi ra điểm ước tính và thưởng theo mốc điểm. Thoát ra thì đồng hồ dừng, lần sau làm tiếp.
import { stayAwake } from './awake.js';
import { PARTS, shortPart } from './books.js';
import { chestReward } from './chest.js';
import { studying } from './clock.js';
import { FRESH_DAYS, MOCKS, MOCK_FRESH, PACE, PEAKS, PEAK_AGAIN, TAPE } from './config.js';
import { party } from './decor.js';
import { EXAM_PARTS, buildExam, buildShort, pagesOf } from './exam.js';
import { learnedIn } from './learned.js';
import { stopListening, unlockAudio } from './listening.js';
import { bestScore, nextPeak } from './peaks.js';
import { packsFor } from './packs.js';
import { earnings, missingScreen } from './pieces.js';
import { earnedSince, finishMock, mark } from './progress.js';
import { isStarted } from './road.js';
import { papers, quality, questionsIn } from './scope.js';
import { freshIn, scoreOf, tally } from './score.js';
import { play } from './sfx.js';
import * as store from './store.js';
import { ask, backLink, band, button, go, h, heading, icon, linkButton, meter, page, toast } from './ui.js';
import { gapText, rangeText } from './view-goal.js';
import { packGate, sizeText } from './view-pack.js';
import { isListening, openPaper } from './view-paper.js';
import { missedSection, sessionHead } from './view-session.js';

const EXIT = '#/mocks';
const WARN_AT = [300, 60]; // báo khi còn năm phút và một phút
const SAVE_EVERY = 5;      // giây
const savedKey = (kind) => `toeic.mock.${kind}`;
const clockText = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const sectionOf = (q) => (isListening(q) ? 'listening' : 'reading');

/** Số giây còn lại của bài thi như thật, tính theo giờ đồng hồ treo tường. */
const wallLeft = ({ ends, left }, now = Date.now()) => (ends.reading ? (ends.reading - now) / 1000 : hideSpare((ends.listening - now) / 1000) + left.reading);
/** Giờ nghe hiện trên màn hình: không tính phần chừa thêm cho băng chạy hết. */
const hideSpare = (left) => (left > 0 ? Math.max(0, left - TAPE.spare) : left);

/** Ra một đề mới: { questions, missing, known }. `known`: các câu thuộc bài đã học, chỉ có ở bài ngắn. */
function makePaper(kind, id) {
  const mock = MOCKS[kind];
  if (id) return { questions: papers().find((one) => one.id === id)?.questions ?? [], missing: [] };
  if (!mock.filler) return buildExam(questionsIn('*'), store.answers, quality, mock.parts);
  const learned = learnedIn({ units: [...store.units.values()], cards: store.cards, answers: store.answers });
  const paper = buildShort(questionsIn('*'), store.answers, mock, { quality, learned });
  return { ...paper, known: paper.questions.filter((q) => learned(q) > 0).map((q) => q.id) };
}

/**
 * Bài đang làm dở: { list, picks, page, left, spent, known, fresh, paper, ends, tape }, hoặc null. `left`: số giây còn lại của phần nghe và phần đọc, hoặc `all` khi chung một đồng hồ.
 * `spent`: số giây đã dùng cho từng part. `known`: mã các câu thuộc bài đã học. `fresh`: số câu mới lúc ra đề.
 * Bài thi như thật có thêm `paper`: mã đề trọn vẹn, `ends`: { listening, reading } giờ hết từng phần, `tape`: chỗ băng nghe đang tới.
 */
function readSaved(kind) {
  try {
    const { ids, picks, page: at, left, spent = {}, known: learned, fresh, paper, ends, tape } = JSON.parse(localStorage.getItem(savedKey(kind)));
    const known = new Map(questionsIn('*').map((q) => [q.id, q]));
    const list = ids.map((id) => known.get(id));
    return list.includes(undefined) ? null : { list, picks, page: at, left, spent, known: learned, fresh, paper, ends, tape };
  } catch {
    return null; // chưa có bài nào, hoặc dữ liệu hỏng
  }
}
const leftIn = (left) => Object.values(left).reduce((a, b) => a + b, 0);

/* ---------- Trang chọn đề ---------- */

const ABOUT = {
  short: '30 câu trong 20 phút, đủ cả bảy part, ưu tiên bài bạn đã học. Làm xong biết mình hiểu nhanh tới đâu và còn nhớ bài không.',
  full: '200 câu như trong phòng thi: băng nghe tự chạy, 45 phút nghe rồi 75 phút đọc. Thoát ra thì đồng hồ vẫn chạy.',
};

function mockCard(kind, redraw) {
  const saved = readSaved(kind);
  if (kind === 'full' && !saved) return fullCard();
  const { questions, missing } = saved ? { questions: saved.list, missing: [] } : makePaper(kind);
  const fresh = saved?.fresh ?? freshIn(questions, store.answers);
  const rest = saved && Math.ceil((saved.ends ? wallLeft(saved) : leftIn(saved.left)) / 60);
  const drop = async () => {
    if (!await ask({ title: 'Bỏ bài làm dở?', body: 'Các đáp án đã chọn trong bài này sẽ mất.', action: 'Bỏ bài', danger: true })) return;
    localStorage.removeItem(savedKey(kind));
    redraw();
  };
  return h('div', { class: 'card mock-card' },
    h('div', { class: 'stack' }, h('h2', null, MOCKS[kind].title), saved?.paper && h('p', null, h('b', null, paperName(saved.paper))),
      h('p', { class: 'muted' }, !saved ? ABOUT[kind] : `Đang làm dở: đã trả lời ${Object.keys(saved.picks).length}/${saved.list.length} câu, ${rest <= 0 ? 'đã hết giờ' : `còn ${rest} phút`}.${saved.ends && rest > 0 ? ' Đồng hồ vẫn đang chạy.' : ''}`)),
    missing.length ? h('p', { class: 'note bad' }, `Máy này chưa đủ câu cho ${missing.map(shortPart).join(', ')}. Hãy nạp gói ZIP của sách ở trang Dữ liệu.`)
      : kind === 'full' && fresh < MOCK_FRESH && h('p', { class: 'note' }, `Đề này chỉ có ${fresh} câu mới, nên điểm lần này chưa tính vào mốc thưởng. Cần ${MOCK_FRESH} câu chưa làm trong ${FRESH_DAYS} ngày qua.`),
    !missing.length && h('div', { class: 'row' }, linkButton(!saved ? 'Bắt đầu' : rest <= 0 ? 'Nộp bài, xem điểm' : 'Làm tiếp', `#/mock/${kind}`, 'primary'), saved && button('Bỏ bài dở', drop)));
}

const paperName = (id) => papers().find((one) => one.id === id)?.name;
const MIXED = '';

/** Chọn đề cho bài thi 120 phút: thi trọn một đề của một cuốn, hoặc đề trộn câu từ mọi sách. */
function fullCard() {
  const list = papers();
  const { mocks } = store.wallet;
  const lastOf = (id) => mocks.findLast((m) => m.kind === 'full' && m.paper === id);
  const mixed = makePaper('full');
  const options = [
    ...list.map(({ id, name, questions }) => ({ id, name, fresh: freshIn(questions, store.answers), last: lastOf(id), lacks: packsFor(questions) })),
    ...(mixed.missing.length ? [] : [{ id: MIXED, name: 'Đề trộn từ mọi sách', fresh: freshIn(mixed.questions, store.answers) }]),
  ];
  const note = h('p', { class: 'note' });
  const start = linkButton('Bắt đầu', '#/mock/full', 'primary');
  const show = (id) => {
    const { fresh, last, lacks = [] } = options.find((one) => one.id === id);
    start.setAttribute('href', `#/mock/full${id && `/${id}`}`);
    const text = [lacks.length > 0 && `Lần đầu mở đề này, app tải phần nghe ${sizeText(lacks)}, xong mới bấm giờ.`, last && `Lần gần nhất: ${last.score.total} điểm, ngày ${new Date(last.at).toLocaleDateString('vi-VN')}.`,
      fresh < MOCK_FRESH && `Đề này chỉ có ${fresh} câu mới, nên điểm lần này chưa tính vào mốc thưởng. Cần ${MOCK_FRESH} câu chưa làm trong ${FRESH_DAYS} ngày qua.`].filter(Boolean).join(' ');
    note.textContent = text;
    note.hidden = !text;
  };
  const pick = h('select', { id: 'pick-paper', onchange: () => show(pick.value) }, options.map(({ id, name, last }) => h('option', { value: id }, `${name}${last ? ' (đã thi)' : ''}`)));
  const first = options.find(({ id, fresh, last }) => id && !last && fresh >= MOCK_FRESH) ?? options.at(-1);
  if (first) { pick.value = first.id; show(first.id); }
  return h('div', { class: 'card mock-card' },
    h('div', { class: 'stack' }, h('h2', null, MOCKS.full.title), h('p', { class: 'muted' }, ABOUT.full)),
    first ? [h('div', { class: 'field' }, h('label', { for: 'pick-paper', class: 'small' }, 'Đề'), pick), note, h('div', { class: 'row' }, start)]
      : h('p', { class: 'note bad' }, `Máy này chưa đủ câu cho ${mixed.missing.map(shortPart).join(', ')}. Hãy nạp gói ZIP của sách ở trang Dữ liệu.`));
}

/** Các mốc điểm của bài thi thật: mốc nào đã đạt, mốc sau được gì. */
function peakSection() {
  const { wallet } = store;
  const best = bestScore(wallet);
  const next = nextPeak(wallet);
  return h('section', null, h('h2', null, 'Thưởng theo mốc điểm'),
    h('p', { class: 'muted' }, best ? `Cao nhất của bạn: ${best} điểm. ` : 'Thi cả đề 120 phút để có điểm. ', !next ? 'Bạn đã qua mọi mốc.' : best ? `Còn ${next[0] - best} điểm nữa tới mốc ${next[0]}.` : `Mốc đầu là ${next[0]}.`),
    h('ul', { class: 'list peaks' }, PEAKS.map(([points, prize]) => {
      const day = wallet.peaks[points];
      return h('li', { class: `peak ${day ? 'done' : ''} ${next?.[0] === points ? 'next' : ''}` }, h('b', { class: 'peak-no' }, String(points)),
        h('span', null, chestReward(prize), prize.set && h('a', { class: 'small', href: `#/show/${prize.set}` }, 'Kèm huy hiệu Điểm tuyệt đối. Xem bộ đồ'), h('small', { class: 'muted' }, day ? `Đã đạt ngày ${new Date(`${day}T12:00`).toLocaleDateString('vi-VN')}` : next?.[0] === points ? 'Mốc kế tiếp' : 'Chưa đạt')),
        day && icon('check'));
    })),
    h('p', { class: 'muted small' }, `Mỗi mốc thưởng một lần, qua nhiều mốc cùng lúc thì nhận hết. Đạt lại mốc cũ thì được rương nhỏ có ${PEAK_AGAIN.tickets} vé. Đây là điểm ước tính, không phải điểm chính thức của ETS; mốc 990 cần đúng cả 200 câu.`));
}

const counted = (parts, names) => names.reduce(([n, good], part) => [n + (parts[part]?.[0] ?? 0), good + (parts[part]?.[1] ?? 0)], [0, 0]);
const ratio = ([n, good]) => `${good}/${n}`;
/** Một dòng tóm tắt của một lần thi đã làm. */
function sumUp({ score, right, total, parts, known }) {
  if (score) return `Nghe ${score.listening}, đọc ${score.reading}, đúng ${right}/${total} câu`;
  if (!parts || total !== MOCKS.short.total) return '';
  return `Nghe ${ratio(counted(parts, EXAM_PARTS.slice(0, 4)))}, đọc ${ratio(counted(parts, EXAM_PARTS.slice(4)))}${known?.[0] ? `, bài đã học ${ratio(known)}` : ''}`;
}

/** Các lần thi thử đã làm, lần mới nhất đứng đầu. */
export function mockResults() {
  const list = store.wallet.mocks.filter((m) => MOCKS[m.kind]).toReversed();
  return list.length > 0 && h('section', null, h('h2', null, 'Các lần thi thử'),
    h('ul', { class: 'list' }, list.map((m) => h('li', { class: 'item' },
      h('div', { class: 'item-head' }, h('h3', null, (m.paper && paperName(m.paper)) ?? MOCKS[m.kind].title), h('b', null, m.score ? `${m.score.total} điểm` : `${m.right}/${m.total}`)),
      h('p', { class: 'muted small' }, new Date(m.at).toLocaleDateString('vi-VN'), sumUp(m) && `. ${sumUp(m)}`)))));
}

export function mocksScreen() {
  const root = h('div');
  const draw = () => root.replaceChildren(
    band('under', backLink('Luyện tập', '#/practice'), heading('Thi thử bấm giờ'), h('p', null, 'Hết giờ là nộp bài, như khi thi thật.')),
    page(mockCard('short', draw), readSaved('part5') && mockCard('part5', draw), mockCard('full', draw), peakSection(), mockResults(),
      h('section', null, h('h2', null, 'Trước khi làm'),
        h('ul', { class: 'panel rules' },
          h('li', null, 'Mỗi đoạn nghe chỉ phát một lần. Sang phần đọc rồi thì không quay lại phần nghe.'),
          h('li', null, 'Cả đề 120 phút: băng nghe tự chạy và tự sang câu, thoát ra thì băng và đồng hồ vẫn chạy. Hãy để máy đủ pin và tắt thông báo trước khi làm.'),
          h('li', null, 'Thi ngắn: thoát ra hoặc chuyển sang app khác thì đồng hồ dừng, lần sau làm tiếp được.'),
          h('li', null, 'Câu trả lời sai vào sổ lỗi sai. Câu bỏ trống tính là sai trong điểm, nhưng không vào sổ.'),
          h('li', null, 'Thi ngắn và đề trộn lấy câu từ các bộ sách trên máy, ưu tiên câu chưa làm. Sách in theo kiểu đề cũ thì không có câu xem bảng biểu ở Part 3, 4 và bài ba đoạn văn ở Part 7.')))));
  draw();
  return [root];
}

/* ---------- Làm bài ---------- */

export function mockScreen(kind, id) {
  if (!Object.hasOwn(MOCKS, kind)) return missingScreen();
  const { parts, minutes, real } = MOCKS[kind];
  let state = readSaved(kind);
  // Đồng hồ chỉ chạy sau khi có đủ phần nghe. Bài đang dở thì chỉ chờ khi thật sự thiếu file.
  const lacks = id && !state ? packsFor(makePaper(kind, id).questions) : state && store.missingMedia(state.list).length ? packsFor(state.list) : [];
  if (lacks.length) return packGate(lacks, { title: MOCKS[kind].title, exit: EXIT, next: () => mockScreen(kind, id), wait: true });
  if (!state) {
    const { questions, missing, known } = makePaper(kind, id);
    if (missing.length || !questions.length || kind === 'part5') return mocksScreen();
    state = { list: questions, paper: id, picks: {}, page: 0, spent: {}, known, fresh: freshIn(questions, store.answers), left: Object.fromEntries(Object.entries(minutes).map(([part, n]) => [part, n * 60 + (real && part === 'listening' ? TAPE.spare : 0)])) };
  }
  const total = state.list.length;
  if (real) {
    const pages = pagesOf(state.list);
    // Bài dở từ bản cũ của app chưa có giờ kết thúc: tính từ bây giờ.
    state.ends ??= isListening(pages[state.page][0]) ? { listening: Date.now() + state.left.listening * 1000 } : { reading: Date.now() + state.left.reading * 1000 };
    // Phần nghe đã hết giờ trong lúc app bị đóng.
    if (!state.ends.reading && Date.now() > state.ends.listening) state.page = pages.findIndex(([q]) => !isListening(q));
  }
  const root = h('div', { class: 'session' });
  const clock = h('span', { class: 'clock-left', role: 'timer' });
  const save = () => localStorage.setItem(savedKey(kind), JSON.stringify({ ids: state.list.map((q) => q.id), picks: state.picks, page: state.page, left: state.left, spent: state.spent, known: state.known, fresh: state.fresh, paper: state.paper, ends: state.ends, tape: state.tape }));
  let section;
  let part;
  const pot = () => (minutes.all ? 'all' : section); // đồng hồ đang chạy
  let running = true;
  let last = Date.now();
  let unsaved = 0;

  const shown = (left) => (real && section === 'listening' ? hideSpare(left) : left);
  function drawClock() {
    const left = shown(state.left[pot()]);
    clock.textContent = clockText(left);
    clock.classList.toggle('short', left <= WARN_AT.at(-1));
  }
  const timer = setInterval(() => {
    const now = Date.now();
    const passed = Math.min(2, (now - last) / 1000); // máy vừa ngủ dậy thì không trừ cả quãng ngủ
    last = now;
    if (!running || !root.isConnected) return root.isConnected ? undefined : stop();
    if (document.hidden && !real) return undefined;
    paper.tick();
    if (!running) return undefined;
    const before = state.left[pot()];
    const rest = Math.max(0, real ? (state.ends[section] - now) / 1000 : before - passed);
    state.left[pot()] = rest;
    state.spent[part] = (state.spent[part] ?? 0) + Math.min(passed, before - rest);
    for (const at of WARN_AT) if (shown(before) > at && shown(rest) <= at) toast(`Còn ${at / 60} phút${minutes.listening ? ` cho phần ${section === 'listening' ? 'nghe' : 'đọc'}` : ''}.`);
    drawClock();
    if ((unsaved += passed) >= SAVE_EVERY) { unsaved = 0; save(); }
    if (rest === 0) timeUp();
    return undefined;
  }, 1000);
  const sleep = real ? stayAwake() : () => {};
  function stop() {
    running = false;
    clearInterval(timer);
    sleep();
  }

  function timeUp() {
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
    if (section === 'listening' && !minutes.all) {
      toast('Hết giờ phần nghe. Chuyển sang phần đọc.');
      return paper.toReading(real ? (Date.now() - state.ends.listening) / 1000 : 0);
    }
    toast('Hết giờ làm bài.');
    return handIn();
  }

  const isBlank = (q) => state.picks[q.id] === undefined;
  const isRight = (q) => state.picks[q.id] === q.answer_index;
  async function submit() {
    const blank = state.list.filter((q) => !isListening(q) && isBlank(q)).length;
    const early = Math.floor(state.left[pot()] / 60);
    if (!await ask({
      title: 'Nộp bài?', action: 'Nộp bài',
      body: [blank ? `${parts.part1 ? 'Phần đọc còn' : 'Còn'} ${blank} câu bỏ trống, tính là sai.` : `Bạn đã trả lời hết ${parts.part1 ? 'phần đọc' : 'các câu'}.`, early ? ` Còn ${early} phút, bạn có thể xem lại.` : ''].join(''),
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
    const peaks = store.wallet.peaks;
    const byPart = state.list.reduce((all, q) => tally(all, q.type, isRight(q)), {});
    const old = state.list.filter((q) => state.known?.includes(q.id));
    const known = state.known && [old.length, old.filter(isRight).length];
    try {
      await finishMock({ at: Date.now(), kind, ...(state.paper && { paper: state.paper }), right, total, parts: byPart, ...(score && { score, fresh: state.fresh ?? freshIn(state.list, store.answers) }), ...(known && { known }) },
        state.list.filter((q) => !isBlank(q)).map((q) => ({ q, right: isRight(q), listened: isListening(q) })));
    } catch {
      running = state.left[pot()] > 0;
      root.append(h('div', { class: 'wrap note bad' }, h('p', null, 'Chưa lưu được bài.'), button('Nộp lại', handIn)));
      return;
    }
    stop();
    localStorage.removeItem(savedKey(kind));
    stopListening();
    studying(null);
    result({ right, score, used, start, byPart, known, won: PEAKS.filter(([points]) => store.wallet.peaks[points] && !peaks[points]).map(([points]) => points) });
  }

  function result({ right, score, used, start, byPart, known, won }) {
    const missed = state.list.filter((q) => !isRight(q));
    const blank = state.list.filter(isBlank).length;
    play('finish', { share: right / total });
    root.className = 'session';
    root.replaceChildren(
      band('', sessionHead('*', 'Kết quả', null, '', EXIT),
        h('p', { class: 'score' }, score ? String(score.total) : `${right}/${total}`),
        score && [h('p', null, `Điểm ước tính, ${rangeText(score)}. ${gapText(score)}`), h('p', null, `Nghe ${score.listening}, đọc ${score.reading}. Đúng ${right}/${total} câu.`)],
        won.length > 0 && h('p', { class: 'peak-won' }, icon('cup'), h('b', null, `Qua mốc ${won.join(', ')}!`)),
        !score && h('p', null, `Làm trong ${clockText(used)}. ${leftIn(state.left) > 0 ? `Còn thừa ${clockText(leftIn(state.left))}.` : 'Đã dùng hết giờ.'}`),
        known?.[0] > 0 && h('p', null, `Câu thuộc bài đã học: đúng ${ratio(known)}. ${known[0] < total ? `Câu ngoài bài: đúng ${right - known[1]}/${total - known[0]}.` : ''}`),
        blank > 0 && h('p', null, `Bỏ trống ${blank} câu.`),
        earnings(earnedSince(start))),
      h('div', { class: 'wrap page' },
        h('div', { class: 'stack' }, linkButton(isStarted(store.wallet) ? 'Xem lộ trình' : 'Xem bạn hợp với chặng nào', '#/road', 'primary'), linkButton('Xem sổ lỗi sai', '#/errors'), button('Làm đề khác', () => { unlockAudio(); go(real ? EXIT : `#/mock/${kind}`); }), linkButton('Xong', EXIT)),
        kind !== 'part5' && h('section', null, h('h2', null, 'Kết quả từng part'),
          h('ul', { class: 'list' }, EXAM_PARTS.filter((one) => byPart[one]).map((one) => {
            const [n, good] = byPart[one];
            return h('li', { class: 'exam-score' }, h('span', null, PARTS[one]), h('b', null, `${good}/${n}`), meter(good, n), paceLine(one));
          }))),
        score && peakSection(),
        score ? missedByPart(missed) : missedSection(missed)));
    scrollTo(0, 0);
    root.querySelector('h1').focus();
    if (won.length) party();
  }

  /** Tốc độ đọc của một part so với nhịp nên có. Phần nghe theo băng nên không tính. */
  function paceLine(one) {
    const done = state.list.filter((q) => q.type === one && !isBlank(q)).length;
    if (!PACE[one] || !done || !state.spent[one]) return null;
    const each = Math.round(state.spent[one] / done);
    return h('small', { class: `pace ${each > PACE[one] * 1.2 ? 'slow' : ''}` }, `${each} giây một câu, nên trong ${PACE[one]} giây. ${each > PACE[one] * 1.2 ? 'Hơi chậm.' : 'Kịp giờ.'}`);
  }

  if (real) root.addEventListener('click', async (event) => {
    if (!running || !event.target.closest('a.close')) return;
    event.preventDefault();
    if (await ask({ title: 'Thoát bài thi?', body: `${section === 'listening' ? 'Băng nghe và đồng hồ' : 'Đồng hồ'} vẫn chạy khi bạn ở ngoài, như trong phòng thi.`, action: 'Thoát' })) go(EXIT);
  });
  const cross = () => ask({ title: 'Sang phần đọc?', body: `Bạn sẽ không quay lại phần nghe được nữa.${minutes.all ? '' : ` Đồng hồ ${minutes.reading} phút của phần đọc bắt đầu chạy.`}`, action: 'Sang' });
  save();
  const paper = openPaper(root, {
    state, exit: EXIT, save, submit, clock, cross: real ? undefined : cross, tape: real && { spoken: Boolean(state.paper) },
    onpage(q, late = 0) {
      section = sectionOf(q);
      part = q.type;
      // Băng hết lúc nào thì phần đọc tính giờ từ lúc đó, dù app đang bị đóng.
      if (real && section === 'reading') state.ends.reading ??= Math.min(state.ends.listening, Date.now() - late * 1000) + minutes.reading * 60000;
      if (real) state.left[section] = Math.max(0, (state.ends[section] - Date.now()) / 1000);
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
