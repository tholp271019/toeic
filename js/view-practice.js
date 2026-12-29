// Trang Luyện tập và các dạng bài dựng từ từ vựng.
import { FLIP, JUDGE } from './config.js';
import { TYPES, buildPractice, isArranged, isTyped, scoreOf, shortMeaning, timesOf, withoutAudio } from './practice.js';
import { canTalk, setTalkOnCards, talkOnCards } from './voice-in.js';
import { earnedSince, finishDrill, finishRound, mark, today } from './progress.js';
import { homeOf, scopeTitle, summarize, unitsIn, wordsIn } from './scope.js';
import { play } from './sfx.js';
import { accent, accents, autoSpeak, autoTalk, canSpeak, newVoice, onVoicesReady, sayButton, setAccent, setAutoSpeak, setAutoTalk, setSpeed, speak, speaksOffline, speed, speedPicker, SPEEDS, speedText } from './speech.js';
import * as store from './store.js';
import { coachNext } from './view-coach.js';
import { action, amount, backLink, band, bigWord, button, fuse, go, h, heading, icon, ipa, linkButton, meter, page, posName, toast } from './ui.js';
import { earnings, missingScreen, musicSwitch, questionGames, soundSwitch, townCard, wordRow } from './pieces.js';
import { studying } from './clock.js';
import { redoText } from './view-errors.js';
import { notesText } from './view-notes.js';
import { answerStrip, choiceList, exampleLines, markSound, notice, sessionHead } from './view-session.js';
import { has } from './decor.js';
import { CROSS, SPRINT } from './wares.js';

const { cards, units } = store;
const enc = encodeURIComponent;
const MIX_TITLE = 'Trộn các dạng';
const MAX_DOTS = 12; // nhiều bài hơn thì thay dãy chấm bằng thanh tiến độ
const MIN_WORDS = 4; // đủ cho bốn lựa chọn khác nhau
const LEARNED = 'learned'; // lượt trộn chỉ gồm từ đã học
const LEARNED_POOL = 12; // từ mức này thì các lựa chọn sai cũng lấy trong số từ đã học

/* ---------- Trang chọn dạng bài ---------- */

const typeTile = (scope, type) => h('a', { class: 'tile', href: `#/drill/${enc(scope)}/${type}` },
  h('span', { class: 'action-icon' }, icon(type)),
  h('span', null, h('b', null, TYPES[type].title), h('span', { class: 'muted small' }, TYPES[type].detail),
    store.wallet.records[type] > 0 && h('span', { class: 'record small' }, icon('cup'), `${store.wallet.records[type]} điểm`)));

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
      h('label', { class: 'switch' }, h('span', null, 'Nhân vật ở TOEIC Town tự đọc lời thoại'),
        h('input', { type: 'checkbox', role: 'switch', checked: autoTalk(), onchange: (e) => setAutoTalk(e.target.checked) })),
      canTalk() ? h('label', { class: 'switch' }, h('span', null, 'Nút Nói thử trên flashcard'),
        h('input', { type: 'checkbox', role: 'switch', checked: talkOnCards(), onchange: (e) => setTalkOnCards(e.target.checked) })) : '',
      soundSwitch(),
      musicSwitch('Nhạc nền khi đánh boss'),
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
        h('li', null, action('book', 'Sổ từ vựng', notesText(), '#/notes')),
        h('li', null, action('sprint', 'Thi thử bấm giờ', 'Đủ 7 Part trong 20 phút, hoặc cả đề 120 phút', '#/mocks'))]));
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
      canSpeak() ? voicePanel() : h('section', null, h('h2', null, 'Âm thanh'), h('div', { class: 'panel' }, soundSwitch(), musicSwitch('Nhạc nền khi đánh boss'))),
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
      ask({ listen: 'Từ này có nghĩa là gì?', hear: 'Bạn nghe thấy từ nào?', cloze: 'Từ nào còn thiếu?', odd: 'Ba từ cùng từ loại, từ nào khác?' }[ex.type]),
      ['listen', 'hear'].includes(ex.type) && !answered && audioRow(listen ? ex.word.word : ex.word.example_en),
      ex.parts && h('p', { class: 'question', lang: 'en' }, ex.parts[0],
        answered ? h('mark', null, ex.parts[1]) : h('span', { class: 'gap', role: 'img', 'aria-label': 'chỗ trống' }), ex.parts[2]),
      ex.type === 'cloze' && !answered && h('p', { class: 'muted' }, ex.word.example_vi),
      choiceList(ex.choices, ex.answer, picked, (i) => { draw(i); finish(i === ex.answer); }, listen ? 'vi' : 'en'),
      ex.parts && !answered && ex.parts[1].toLowerCase() !== ex.word.word.toLowerCase()
        && h('p', { class: 'muted small' }, 'Các lựa chọn ở dạng gốc, trong câu từ có thể được chia.'),
      ex.type === 'odd' && answered && h('p', { class: 'small' }, h('b', { class: 'en', lang: 'en' }, ex.word.word), ` là ${posName(ex.own)}. Ba từ kia là ${posName(ex.pos)}: `,
        ex.others.map((w, i) => [i ? ', ' : '', h('span', { class: 'en', lang: 'en' }, w.word), ` (${shortMeaning(w)})`]), '.'),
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

/** Nghe rồi gõ lại bằng bàn phím. */
function typingView(ex, { body, finish }) {
  const input = h('input', { type: 'text', id: 'typed', lang: 'en', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', maxlength: 40, 'aria-label': 'Từ bạn nghe được' });
  const count = [...ex.word.word].filter((c) => /\p{L}/u.test(c)).length;
  const form = h('form', { class: 'typing', onsubmit: (e) => {
    e.preventDefault();
    if (!input.value.trim() || input.disabled) return;
    const ok = isTyped(ex.word, input.value);
    input.disabled = true;
    input.classList.add(ok ? 'right' : 'wrong');
    form.querySelector('.btn').remove();
    finish(ok);
  } }, input, h('p', { class: 'muted small' }, `${count} chữ cái, ${posName(ex.word.pos)}`), h('button', { class: 'btn primary' }, 'Kiểm tra'));
  body.replaceChildren(ask('Gõ lại từ bạn nghe'), audioRow(ex.word.word), form);
  input.focus({ preventScroll: true });
}

/** Đúng hay sai. `ex.seconds`: có thì phải trả lời trước khi hết giờ. */
function judgeView(ex, { body, finish }) {
  let done = false;
  const clock = ex.seconds && fuse(ex.seconds, () => answer(null));
  const choice = (value, text) => h('button', { type: 'button', class: `btn verdict-btn ${value ? 'yes' : 'no'}`, onclick: () => answer(value) }, icon(value ? 'check' : 'close'), text);
  const buttons = h('div', { class: 'verdicts' }, choice(false, 'Sai'), choice(true, 'Đúng'));
  function answer(value) {
    if (done) return;
    done = true;
    if (clock) { clock.stop(); clock.el.remove(); }
    buttons.remove();
    if (!ex.truth) body.querySelector('.claim-text').classList.add('struck');
    finish(value === ex.truth, undefined, { late: value === null });
  }
  body.replaceChildren(...[clock && clock.el, ask('Nghĩa này đúng hay sai?'),
    h('div', { class: 'claim' }, bigWord(ex.word.word), ipa(ex.word), h('p', { class: 'meaning claim-text' }, ex.shown)), buttons].filter(Boolean));
}

/** Lật thẻ: tìm từ và nghĩa của nó, nhớ vị trí các thẻ đã lật. */
function flipView(ex, { body, finish }) {
  let turns = 0;
  let left = ex.words.length;
  let open = [];
  let closing;
  const status = h('p', { class: 'muted small', role: 'status' });
  const draw = () => { status.textContent = `${turns} lần lật. Tìm hết trong ${FLIP.turns} lần thì được tính là qua.`; };
  const cards = ex.cards.map(({ word, side }, i) => {
    const text = side === 'en' ? word.word : shortMeaning(word);
    const face = h('span', { class: `flip-face ${side}`, lang: side }, text);
    const el = h('button', { type: 'button', class: 'flip-card', 'aria-label': `Thẻ ${i + 1}, đang úp`, onclick: () => turn({ el, word, side, i, text }) }, h('span', { class: 'flip-inner' }, h('span', { class: 'flip-back', 'aria-hidden': 'true' }, icon('star')), face));
    face.style.setProperty('--len', Math.max(...text.split(/[\s-]/).map((part) => part.length)));
    return el;
  });
  const close = () => {
    clearTimeout(closing);
    closing = undefined;
    for (const card of open) { card.el.classList.remove('up'); card.el.setAttribute('aria-label', `Thẻ ${card.i + 1}, đang úp`); }
    open = [];
  };
  function turn(card) {
    if (closing) close(); // bấm thẻ mới thì hai thẻ sai úp lại ngay
    if (card.el.classList.contains('up')) return;
    card.el.classList.add('up');
    card.el.setAttribute('aria-label', card.text);
    if (card.side === 'en') speak(card.word.word);
    open.push(card);
    if (open.length < 2) return;
    turns++;
    draw();
    const [a, b] = open;
    if (a.word !== b.word) { closing = setTimeout(close, 1100); return; }
    for (const { el } of open) { el.classList.add('found'); el.disabled = true; }
    open = [];
    if (left > 1) play('pair');
    if (--left === 0) finish(turns <= FLIP.turns, [], { turns });
  }
  draw();
  body.replaceChildren(ask('Tìm từ và nghĩa của nó'), h('div', { class: 'flips' }, cards), status);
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
    if (!ok || left > 1) play(ok ? 'pair' : 'wrong');
    if (!ok) wrong.add(en.word);
    else if (--left === 0) finish(!wrong.size, [...wrong]);
  }

  body.replaceChildren(ask('Nối từ với nghĩa'),
    h('div', { class: 'pairs' },
      h('div', null, ex.words.map((w) => pair(w, 'en'))),
      h('div', null, ex.meanings.map((w) => pair(w, 'vi')))));
}

const VIEWS = {
  listen: choiceView, hear: choiceView, cloze: choiceView, odd: choiceView, typing: typingView, judge: judgeView, flip: flipView,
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
  let round; // tên trong wallet.records, trống khi đang luyện lại từ sai

  function begin(from, kind) {
    start = mark();
    round = from === words ? type : null;
    studying('words');
    exercises = buildPractice(kind, from, pool, { cards, audio: canSpeak(), repeat: isLearned && from === words });
    // Lượt chỉ gồm câu đúng sai thì có đồng hồ.
    if (kind === 'judge') for (const ex of exercises) ex.seconds = JUDGE.seconds;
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
    saving = finishDrill(ex.type, ok, ex.type === 'order' ? [] : wrongWords, { learned: (ex.words ?? [ex.word]).every((w) => cards.has(w.id)), listened: TYPES[ex.type].audio, run: scoreOf(results).run }).catch(() => toast('Chưa lưu được kết quả bài này.'));
  }

  const headCount = (index) => {
    const { run } = scoreOf(results);
    return [run > 1 && h('span', { class: 'run', role: 'img', 'aria-label': `${run} bài đúng liên tiếp` }, icon('combo'), `×${run}`), `${index + 1}/${exercises.length}`];
  };

  function show(index) {
    newVoice();
    const ex = exercises[index];
    const { audio, title } = TYPES[ex.type];
    const last = index === exercises.length - 1;
    const body = h('div', { class: 'wrap fill quiz' });
    const top = h('div');
    const drawTop = () => top.replaceChildren(
      band('slim', sessionHead(scope, title, exercises.length > MAX_DOTS ? meter(results.length, exercises.length) : answerStrip(results, exercises.length, index), headCount(index), exit)));

    /** `late`: hết giờ mà chưa trả lời. `turns`: số lần lật của trò lật thẻ. */
    function finish(ok, wrongWords = ok ? [] : [ex.word], { late, turns } = {}) {
      results.push(ok);
      markSound(results);
      for (const w of wrongWords) missed.set(w.id, w);
      save(ex, ok, wrongWords);
      drawTop();
      const { run } = scoreOf(results);
      const next = () => (last ? result() : show(index + 1));
      const note = h('div', { class: `note answer ${ok ? 'good' : 'bad'}`, tabindex: '-1' });
      const points = () => ok && h('span', { class: 'points' }, timesOf(run) > 1 && [icon('combo'), `${run} bài liền, ×${timesOf(run)}`], h('b', null, `+${10 * timesOf(run)}`));
      if (ex.seconds && ok) { // đang chơi nhanh: đúng thì sang câu sau luôn
        note.append(h('div', { class: 'item-head' }, h('b', null, 'Đúng'), points()));
        body.append(note);
        setTimeout(() => { if (note.isConnected) next(); }, 650);
        return;
      }
      if (ex.type === 'flip') {
        note.append(h('div', { class: 'item-head' }, h('b', null, `Tìm hết trong ${turns} lần lật`), points() || ''), ok ? '' : h('p', null, `Lần sau thử trong ${FLIP.turns} lần nhé.`));
      } else if (ex.type === 'match') {
        note.append(h('div', { class: 'item-head' }, h('b', null, ok ? 'Đúng hết' : `Nối nhầm ${wrongWords.length} từ`), points() || ''), ...wrongWords.map((w) =>
          h('p', null, h('b', { class: 'en', lang: 'en' }, w.word), `: ${w.meaning_vi}`)));
      } else {
        note.append(h('div', { class: 'item-head' }, h('b', null, ok ? 'Đúng' : late ? 'Hết giờ' : ex.type === 'order' ? 'Chưa khớp câu mẫu' : 'Chưa đúng'), points() || ''),
          h('p', null, h('b', { class: 'en headword', lang: 'en' }, ex.word.word), ipa(ex.word), h('span', null, ex.word.meaning_vi)),
          exampleLines(ex.word) ?? '',
          h('div', { class: 'row says' }, sayButton(ex.word.word, { label: 'Nghe từ' }), ex.word.example_en && sayButton(ex.word.example_en, { label: 'Nghe câu' })));
        // Bài đọc thì nghe lại đáp án; bài nghe thì vừa nghe rồi.
        if (!audio && autoSpeak()) speak(['spell', 'judge', 'odd'].includes(ex.type) ? ex.word.word : ex.word.example_en);
      }
      body.querySelector('.skip')?.remove();
      body.append(note, h('div', { class: 'session-foot' },
        button(last ? 'Xem kết quả' : 'Tiếp tục', next, 'primary')));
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
    const { score, best } = scoreOf(results);
    const record = store.wallet.records[round] ?? 0;
    if (round) await finishRound(round, score, best).catch(() => toast('Chưa lưu được kỷ lục.'));
    const right = results.filter(Boolean).length;
    play('finish', { share: right / results.length });
    const review = [...missed.values()];
    const day = today();
    const quest = isLearned && day.quests.find((q) => q.key === 'quiz' && !q.paid);
    root.replaceChildren(
      band('', sessionHead(scope, 'Kết quả', null, '', exit),
        h('p', { class: 'score' }, `${right}/${results.length}`),
        answerStrip(results, results.length, -1),
        h('p', { class: 'doubled' }, icon(score > record && round ? 'cup' : 'combo'), [`${score} điểm`, best > 1 && `đúng liền ${best} bài`, round && (score > record ? (record ? 'kỷ lục mới' : '') : `kỷ lục ${record}`)].filter(Boolean).join(', ')),
        h('p', null, review.length ? 'Luyện lại các từ sai ngay thì dễ nhớ hơn.' : 'Bạn làm đúng tất cả.'),
        quest && h('p', null, `Nhiệm vụ hôm nay: đúng ${day.quiz}/${quest.target} câu.`),
        earnings(earnedSince(start))),
      h('div', { class: 'wrap page' },
        h('div', { class: 'stack' },
          review.length > 0 && button('Luyện lại từ sai', () => begin(review, 'mix'), 'primary'),
          button('Làm lượt mới', () => go(`#/drill/${enc(scope)}/${type}`), review.length ? '' : 'primary'),
          linkButton(isLearned ? 'Xong' : 'Chọn dạng khác', exit)),
        coachNext(),
        review.length > 0 && h('section', null, h('h2', null, 'Từ cần xem lại'),
          h('ul', { class: 'list' }, review.map((w) => wordRow(w))))));
    scrollTo(0, 0);
    root.querySelector('h1').focus();
  }

  begin(words, isLearned ? 'mix' : type);
  return [root];
}
