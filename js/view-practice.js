// Trang Luyện tập và các dạng bài dựng từ từ vựng.
import { TYPES, buildPractice, isArranged, withoutAudio } from './practice.js';
import { earnedSince, finishDrill, mark, today } from './progress.js';
import { homeOf, scopeTitle, summarize, unitsIn, wordsIn } from './scope.js';
import { accent, accents, autoSpeak, canSpeak, newVoice, onVoicesReady, sayButton, setAccent, setAutoSpeak, setSpeed, speak, speaksOffline, speed, speedPicker, SPEEDS, speedText } from './speech.js';
import * as store from './store.js';
import { action, amount, backLink, band, button, go, h, heading, icon, ipa, linkButton, page, posName, toast } from './ui.js';
import { earnings, missingScreen, questionGames, townCard, wordRow } from './pieces.js';
import { studying } from './clock.js';
import { redoText } from './view-errors.js';
import { answerStrip, choiceList, exampleLines, notice, sessionHead } from './view-session.js';
import { has } from './decor.js';
import { CROSS, SPRINT } from './wares.js';

const { cards, units } = store;
const enc = encodeURIComponent;
const MIX_TITLE = 'Trộn các dạng';
const MIN_WORDS = 4; // đủ cho bốn lựa chọn khác nhau
const LEARNED = 'learned'; // lượt trộn chỉ gồm từ đã học
const LEARNED_POOL = 12; // từ mức này thì các lựa chọn sai cũng lấy trong số từ đã học

/* ---------- Trang chọn dạng bài ---------- */

const typeTile = (scope, type) => h('a', { class: 'tile', href: `#/drill/${enc(scope)}/${type}` },
  h('span', { class: 'action-icon' }, icon(type)),
  h('span', null, h('b', null, TYPES[type].title), h('span', { class: 'muted small' }, TYPES[type].detail)));

const typeSection = (scope, title, audio) => h('section', null, h('h2', null, title),
  h('div', { class: 'tiles' }, Object.keys(TYPES).filter((t) => Boolean(TYPES[t].audio) === audio).map((t) => typeTile(scope, t))));

// Trò chơi chưa mở thì bấm vào là tới Cửa hàng.
const gameTile = (item, name, detail, href) => h('a', { class: 'tile', href: has(item) ? href : '#/rewards/shop' },
  h('span', { class: 'action-icon' }, icon(name)),
  h('span', null, h('b', null, item.title), h('span', { class: 'muted small' }, has(item) ? detail : 'Mở trong Cửa hàng'), !has(item) && amount(item.coin, item.price)));

/** `words`, `questions`: máy có đủ từ, có câu hỏi hay không. */
function gameSection(words, questions) {
  const best = store.wallet.records.sprint;
  return h('section', null, h('h2', null, 'Trò chơi'),
    h('div', { class: 'tiles' },
      questions && questionGames(),
      words && gameTile(SPRINT, 'sprint', best ? `Kỷ lục: ${best} từ` : 'Chọn nghĩa thật nhanh', '#/sprint'),
      words && gameTile(CROSS, 'cross', 'Dựng từ các từ đã học', '#/cross')));
}

function voicePanel() {
  const panel = h('div', { class: 'panel' });
  const sample = 'Please listen carefully to the announcement.';
  const choose = (title, name, options, chosen, save) => h('fieldset', null, h('legend', null, title),
    h('div', { class: 'segments' }, options.map(([value, label, spoken]) => h('label', null,
      h('input', {
        type: 'radio', name, value, checked: value === chosen, 'aria-label': spoken,
        onchange: () => { save(value); speak(sample, { asked: true }); },
      }), h('span', null, label)))));
  const draw = () => {
    const found = accents();
    const options = found.length > 1 ? [...found, ['mix', 'Trộn']] : found;
    panel.replaceChildren(
      ...[
        options.length > 1 && choose('Giọng', 'accent', options, accent(), setAccent),
        choose('Tốc độ', 'speed', SPEEDS.map(([value, name]) => [value, speedText(value), `${speedText(value)} ${name}`]), speed(), setSpeed),
      ].filter(Boolean),
      h('label', { class: 'switch' }, h('span', null, 'Tự đọc từ khi học flashcard'),
        h('input', { type: 'checkbox', role: 'switch', checked: autoSpeak(), onchange: (e) => setAutoSpeak(e.target.checked) })),
      h('div', { class: 'row' }, sayButton(sample, { label: 'Nghe thử' })),
      h('p', { class: 'muted small' }, speaksOffline() ? 'Giọng có sẵn trong máy, dùng được khi không có mạng. ' : 'Giọng đọc của trình duyệt này cần có mạng. ',
        'Không nghe thấy thì tăng âm lượng và thử tắt chế độ im lặng.'));
  };
  draw();
  onVoicesReady(draw);
  return h('section', null, h('h2', null, 'Phát âm'), panel);
}

export function practiceScreen(scope = '*') {
  if (scope !== '*' && !unitsIn(scope).length) return missingScreen();
  const s = summarize(scope);
  const top = (...rest) => [scope !== '*' && backLink(units.has(scope) ? 'Về topic này' : 'Về bộ này', homeOf(scope)), heading('Luyện tập'), rest];
  const ready = s.words > 0 && wordsIn('*').length >= MIN_WORDS;
  const quizzes = s.questions > 0 && h('section', null, h('h2', null, 'Câu hỏi soạn sẵn'),
    h('ul', { class: 'list' },
      h('li', null, action('file', 'Làm quiz', `${s.questions} câu hỏi`, `#/quiz/${enc(scope)}`)),
      scope !== '*' && s.wrong > 0 && h('li', null, action('restore', 'Làm lại câu sai', `${s.wrong} câu`, `#/quiz/${enc(scope)}/wrong`)),
      scope === '*' && [
        h('li', null, action('restore', 'Sổ lỗi sai', redoText(), '#/errors')),
        h('li', null, action('sprint', 'Thi thử bấm giờ', 'Part 5 trong 10 phút, hoặc cả đề 120 phút', '#/mocks'))]));
  if (!ready) {
    return [band('', top(h('p', null, 'Cần ít nhất 4 từ vựng để dựng bài tập.'))),
      page(scope === '*' && s.questions > 0 && [townCard(), gameSection(false, true)], quizzes, linkButton('Mở trang Dữ liệu', '#/data', quizzes ? '' : 'primary'))];
  }
  return [
    band('under', top(h('p', null, scope === '*' ? 'Ưu tiên từ đã học, từ yếu trước.' : scopeTitle(scope)))),
    page(
      h('a', { class: 'card mix', href: `#/drill/${enc(scope)}/mix` },
        h('span', { class: 'mix-icons' }, Object.keys(TYPES).filter((t) => canSpeak() || !TYPES[t].audio).map((t) => h('span', { class: 'action-icon' }, icon(t)))),
        h('span', null, h('b', null, MIX_TITLE), h('span', { class: 'muted' }, canSpeak() ? '10 bài, nghe và đọc xen kẽ' : '10 bài khác nhau')),
        h('span', { class: 'btn primary' }, 'Bắt đầu')),
      scope === '*' && townCard(),
      canSpeak() ? typeSection(scope, 'Luyện nghe', true)
        : h('div', { class: 'note' }, h('p', null, 'Trình duyệt này không có giọng đọc tiếng Anh, nên các bài nghe đang ẩn. Trên máy tính, hãy thử mở bằng Microsoft Edge.')),
      typeSection(scope, 'Luyện từ và câu', false),
      scope === '*' && gameSection(true, s.questions > 0),
      scope === '*' && h('ul', { class: 'list' }, h('li', null, action('curve', 'Ôn từ sắp quên', s.due ? `${s.due} từ đến hạn hôm nay` : 'Lịch ôn theo đường cong quên', '#/review'))),
      quizzes,
      canSpeak() && voicePanel(),
      h('p', { class: 'muted small' }, 'Từ làm sai mà bạn đã học sẽ quay lại trong lượt flashcard kế tiếp.')),
  ];
}

/* ---------- Từng dạng bài: vẽ vào `body`, xong thì gọi finish(đúng?, các từ sai) ---------- */

const ask = (text) => h('h2', { class: 'ask', tabindex: '-1' }, text);
const audioRow = (text) => h('div', { class: 'audio-row' },
  sayButton(text, { kind: 'big' }),
  h('div', { class: 'audio-side' }, sayButton(text, { label: 'Nghe chậm', slow: true }), speedPicker(text)));

function choiceView(ex, { body, finish }) {
  const listen = ex.type === 'listen';
  const draw = (picked) => {
    const answered = picked !== undefined;
    body.replaceChildren(...[
      ask({ listen: 'Từ này có nghĩa là gì?', hear: 'Bạn nghe thấy từ nào?', cloze: 'Từ nào còn thiếu?' }[ex.type]),
      ex.type !== 'cloze' && !answered && audioRow(listen ? ex.word.word : ex.word.example_en),
      ex.parts && h('p', { class: 'question', lang: 'en' }, ex.parts[0],
        answered ? h('mark', null, ex.parts[1]) : h('span', { class: 'gap', role: 'img', 'aria-label': 'chỗ trống' }), ex.parts[2]),
      ex.type === 'cloze' && !answered && h('p', { class: 'muted' }, ex.word.example_vi),
      choiceList(ex.choices, ex.answer, picked, (i) => { draw(i); finish(i === ex.answer); }, listen ? 'vi' : 'en'),
      ex.parts && !answered && ex.parts[1].toLowerCase() !== ex.word.word.toLowerCase()
        && h('p', { class: 'muted small' }, 'Các lựa chọn ở dạng gốc, trong câu từ có thể được chia.'),
    ].filter(Boolean));
  };
  draw();
}

// Từ ghép ("balance sheet") chỉ xuống dòng ở dấu cách hoặc gạch nối, không ngắt giữa từ.
function chunks(row) {
  const out = [[]];
  for (const el of row) {
    out.at(-1).push(el);
    if (el.classList.contains('fixed')) out.push([]);
  }
  return out.filter((c) => c.length).map((c) => h('span', { class: 'chunk' }, c));
}

function arrangeView(ex, { body, finish }) {
  const words = ex.type === 'order';
  const need = ex.slots.filter((s) => s === null).length;
  let placed = []; // chỉ số trong ex.bank
  let done = false;

  const line = h('div', { class: words ? 'line' : 'slots', lang: 'en' });
  if (!words) line.style.setProperty('--len', Math.max(...ex.word.word.trim().split(/[ -]/).map((w) => w.length + 1)));
  const pieces = ex.bank.map((text, i) => h('button', { type: 'button', class: 'piece', lang: 'en', onclick: () => put(i) }, text));
  const check = button('Kiểm tra', submit, 'primary');
  const foot = h('div', { class: 'session-foot' }, check);
  const bank = h('div', { class: 'bank' }, pieces);
  const board = h('div', { class: `board ${words ? 'of-words' : ''}`, tabindex: '-1', onkeydown: onKey }, line, bank);

  function draw() {
    let next = 0;
    const row = ex.slots.map((fixed) => {
      if (fixed !== null) return h('span', { class: 'fixed' }, fixed === ' ' ? '\u00a0' : fixed);
      const at = next++;
      if (at >= placed.length) return words ? '' : h('span', { class: 'slot' });
      return h('button', { type: 'button', class: 'piece', disabled: done, 'aria-label': `Bỏ ${ex.bank[placed[at]]}`, onclick: () => take(at) }, ex.bank[placed[at]]);
    });
    line.replaceChildren(...(words ? [...row, placed.length ? h('span', { class: 'fixed' }, ex.end) : ''] : chunks(row)));
    pieces.forEach((el, i) => { el.disabled = placed.includes(i); });
    check.disabled = placed.length < need;
    if (!done && !board.contains(document.activeElement) && document.activeElement !== check) board.focus({ preventScroll: true });
  }
  function put(i) {
    if (done || i < 0 || placed.includes(i) || placed.length === need) return;
    placed = [...placed, i];
    draw();
  }
  function take(at) {
    if (done) return;
    placed = placed.filter((_, i) => i !== at);
    draw();
  }
  function onKey(e) {
    if (words || done || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Backspace') take(placed.length - 1);
    else if (e.key === 'Enter' && e.target === board && !check.disabled) submit();
    else if (e.key.length === 1) put(ex.bank.findIndex((c, i) => c.toLowerCase() === e.key.toLowerCase() && !placed.includes(i)));
    else return;
    if (e.key !== ' ') e.preventDefault();
  }
  function submit() {
    if (done) return;
    done = true;
    const ok = isArranged(ex, placed);
    draw();
    board.classList.add(ok ? 'right' : 'wrong');
    bank.remove();
    foot.remove();
    finish(ok);
  }

  body.replaceChildren(...[
    ask({ dictate: 'Ghép lại từ bạn nghe', spell: 'Từ nào có nghĩa này?', order: 'Xếp thành câu tiếng Anh' }[ex.type]),
    ex.type === 'dictate' && audioRow(ex.word.word),
    ex.type === 'spell' && h('p', { class: 'meaning' }, ex.word.meaning_vi, h('span', { class: 'muted small' }, ` ${posName(ex.word.pos)}`)),
    words && h('p', { class: 'meaning' }, ex.word.example_vi),
    board, foot,
  ].filter(Boolean));
  draw();
}

function matchView(ex, { body, finish }) {
  const wrong = new Set();
  const picked = { en: null, vi: null };
  let left = ex.words.length;

  const pair = (word, side) => {
    const el = h('button', {
      type: 'button', class: `pair ${side}`, lang: side, 'aria-pressed': 'false',
      onclick: () => {
        if (side === 'en') speak(word.word);
        const before = picked[side];
        before?.el.setAttribute('aria-pressed', 'false');
        picked[side] = before?.el === el ? null : { el, word };
        if (picked[side]) el.setAttribute('aria-pressed', 'true');
        if (picked.en && picked.vi) compare();
      },
    }, side === 'en' ? word.word : word.meaning_vi);
    el.style.setProperty('--len', Math.max(...word.word.split(/[\s-]/).map((w) => w.length)));
    return el;
  };

  function compare() {
    const { en, vi } = picked;
    picked.en = picked.vi = null;
    const ok = en.word === vi.word;
    for (const { el } of [en, vi]) {
      el.setAttribute('aria-pressed', 'false');
      if (ok) {
        el.disabled = true;
      } else {
        el.classList.remove('miss');
        void el.offsetWidth; // chạy lại hiệu ứng khi sai liên tiếp ở cùng một ô
        el.classList.add('miss');
        el.addEventListener('animationend', () => el.classList.remove('miss'), { once: true });
      }
    }
    if (!ok) wrong.add(en.word);
    else if (--left === 0) finish(!wrong.size, [...wrong]);
  }

  body.replaceChildren(ask('Nối từ với nghĩa'),
    h('div', { class: 'pairs' },
      h('div', null, ex.words.map((w) => pair(w, 'en'))),
      h('div', null, ex.meanings.map((w) => pair(w, 'vi')))));
}

const VIEWS = {
  listen: choiceView, hear: choiceView, cloze: choiceView,
  dictate: arrangeView, spell: arrangeView, order: arrangeView, match: matchView,
};

/* ---------- Lượt luyện tập ---------- */

/** `type`: một dạng trong TYPES, 'mix' (trộn các dạng) hoặc 'learned' (trộn, chỉ hỏi từ đã học). */
export function drillScreen(scope, type) {
  const all = wordsIn('*');
  const isLearned = type === LEARNED;
  const words = wordsIn(scope).filter((w) => !isLearned || cards.has(w.id));
  if (isLearned && !words.length && all.length) {
    return [notice(scope, 'Chưa có từ nào đã học', 'Các câu ở đây chỉ hỏi về từ bạn đã học. Học vài từ mới trước, rồi quay lại.',
      h('div', { class: 'stack' }, linkButton('Học từ mới', `#/cards/${enc(scope)}/new`, 'marker'), linkButton('Để sau', homeOf(scope))))];
  }
  const known = isLearned || type === 'mix' || Object.hasOwn(TYPES, type);
  if (!known || !words.length || all.length < MIN_WORDS) return missingScreen();
  const pool = isLearned && words.length >= LEARNED_POOL ? words : all;
  const mixed = isLearned || type === 'mix';
  const exit = isLearned ? homeOf(scope) : `#/practice/${enc(scope)}`;

  const root = h('div', { class: 'session' });
  let exercises;
  let results;
  let missed;
  let start;

  function begin(from, kind) {
    start = mark();
    studying('words');
    exercises = buildPractice(kind, from, pool, { cards, audio: canSpeak(), repeat: isLearned && from === words });
    results = [];
    missed = new Map();
    if (exercises.length) return show(0);
    root.replaceChildren(...notice(scope, 'Chưa đủ từ', 'Phần này chưa có từ nào hợp với dạng bài đã chọn.',
      linkButton('Chọn dạng khác', `#/practice/${enc(scope)}`, 'marker')).childNodes);
    root.className = 'session on-band';
  }

  let saving;
  // Lưu ngầm: lỗi lưu không được chặn lượt học.
  function save(ex, ok, wrongWords) {
    // Xếp sai câu chưa chắc là quên từ.
    saving = finishDrill(ex.type, ok, ex.type === 'order' ? [] : wrongWords, { learned: (ex.words ?? [ex.word]).every((w) => cards.has(w.id)), listened: TYPES[ex.type].audio }).catch(() => toast('Chưa lưu được kết quả bài này.'));
  }

  function show(index) {
    newVoice();
    const ex = exercises[index];
    const { audio, title } = type === 'match' ? TYPES.match : TYPES[ex.type];
    const last = index === exercises.length - 1;
    const body = h('div', { class: 'wrap fill quiz' });
    const top = h('div');
    const drawTop = () => top.replaceChildren(
      band('slim', sessionHead(scope, title, answerStrip(results, exercises.length, index), `${index + 1}/${exercises.length}`, exit)));

    function finish(ok, wrongWords = ok ? [] : [ex.word]) {
      results.push(ok);
      for (const w of wrongWords) missed.set(w.id, w);
      save(ex, ok, wrongWords);
      drawTop();
      const note = h('div', { class: `note answer ${ok ? 'good' : 'bad'}`, tabindex: '-1' });
      if (ex.type === 'match') {
        note.append(h('b', null, ok ? 'Đúng hết' : `Nối nhầm ${wrongWords.length} từ`), ...wrongWords.map((w) =>
          h('p', null, h('b', { class: 'en', lang: 'en' }, w.word), `: ${w.meaning_vi}`)));
      } else {
        note.append(h('b', null, ok ? 'Đúng' : ex.type === 'order' ? 'Chưa khớp câu mẫu' : 'Chưa đúng'),
          h('p', null, h('b', { class: 'en headword', lang: 'en' }, ex.word.word), ipa(ex.word), h('span', null, ex.word.meaning_vi)),
          exampleLines(ex.word) ?? '',
          h('div', { class: 'row says' }, sayButton(ex.word.word, { label: 'Nghe từ' }), ex.word.example_en && sayButton(ex.word.example_en, { label: 'Nghe câu' })));
        // Bài đọc thì nghe lại đáp án; bài nghe thì vừa nghe rồi.
        if (!audio && autoSpeak()) speak(ex.type === 'spell' ? ex.word.word : ex.word.example_en);
      }
      body.querySelector('.skip')?.remove();
      body.append(note, h('div', { class: 'session-foot' },
        button(last ? 'Xem kết quả' : 'Tiếp tục', () => (last ? result() : show(index + 1)), 'primary')));
      note.focus({ preventScroll: true });
      note.scrollIntoView({ block: 'nearest' });
    }

    drawTop();
    root.className = 'session';
    root.replaceChildren(top, body);
    VIEWS[ex.type](ex, { body, finish });
    if (audio && mixed) {
      body.append(h('button', {
        type: 'button', class: 'skip', onclick: () => {
          exercises = exercises.map((e, i) => (i < index ? e : withoutAudio(e, pool)));
          show(index);
        },
      }, 'Lúc này không nghe được'));
    }
    if (audio) speak(ex.type === 'hear' ? ex.word.example_en : ex.word.word);
    if (!body.contains(document.activeElement)) body.querySelector('.ask').focus({ preventScroll: true });
    scrollTo(0, 0);
  }

  async function result() {
    studying(null);
    await saving; // chờ ghi xong bài cuối rồi mới tính thưởng
    const right = results.filter(Boolean).length;
    const review = [...missed.values()];
    const day = today();
    const quest = isLearned && day.quests.find((q) => q.key === 'quiz' && !q.paid);
    root.replaceChildren(
      band('', sessionHead(scope, 'Kết quả', null, '', exit),
        h('p', { class: 'score' }, `${right}/${results.length}`),
        answerStrip(results, results.length, -1),
        h('p', null, review.length ? 'Luyện lại các từ sai ngay thì dễ nhớ hơn.' : 'Bạn làm đúng tất cả.'),
        quest && h('p', null, `Nhiệm vụ hôm nay: đúng ${day.quiz}/${quest.target} câu.`),
        earnings(earnedSince(start))),
      h('div', { class: 'wrap page' },
        h('div', { class: 'stack' },
          review.length > 0 && button('Luyện lại từ sai', () => begin(review, 'mix'), 'primary'),
          button('Làm lượt mới', () => go(`#/drill/${enc(scope)}/${type}`), review.length ? '' : 'primary'),
          linkButton(isLearned ? 'Xong' : 'Chọn dạng khác', exit)),
        review.length > 0 && h('section', null, h('h2', null, 'Từ cần xem lại'),
          h('ul', { class: 'list' }, review.map((w) => wordRow(w))))));
    scrollTo(0, 0);
    root.querySelector('h1').focus();
  }

  begin(words, isLearned ? 'mix' : type);
  return [root];
}
