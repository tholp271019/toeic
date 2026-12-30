// Hai kiểu lượt học: flashcard và quiz.
import { studying } from './clock.js';
import { HITS, QUESTIONS_PER_SESSION } from './config.js';
import { frame, paper } from './decor.js';
import { groupsOf } from './exam.js';
import { canPay, dayKey } from './game.js';
import { bossPicture } from './bosses.js';
import { makeHunt } from './hunt-arena.js';
import { focusOn, redoToday } from './notebook.js';
import { answerQuestion, deckOf, earnedSince, gradeWord, mark, newLeft, purchase, today, undoWord, xpNow } from './progress.js';
import { packsFor } from './packs.js';
import { homeOf, isRoad, mixable, oneDownload, quality, questionsIn, usable, wordsIn } from './scope.js';
import { freeListening, listening, loadPicture, picture, stopListening } from './listening.js';
import { play as sound } from './sfx.js';
import * as store from './store.js';
import { autoSpeak, canSpeak, newVoice, sayButton, speak, speedPicker } from './speech.js';
import { findWord, isWrong, leftOf, pickQuestions, shuffle } from './study.js';
import { PHONICS } from './phonics.js';
import { holdToHear, promptSound, replay } from './sound-parts.js';
import { swipeable } from './swipe.js';
import { noteOf } from './tips.js';
import { coachNext } from './view-coach.js';
import { packGate } from './view-pack.js';
import { lessonButton } from './view-grammar.js';
import { holdToLook, lookHint, lookable } from './view-lookup.js';
import { nextSoundButton } from './view-phonics.js';
import { talkButton } from './view-say.js';
import { talkOnCards } from './voice-in.js';
import { amount, band, bigWord, button, go, h, heading, icon, ipa, linkButton, meter, posName, toast } from './ui.js';
import { earnings, missingScreen, moreCards, nextReview } from './pieces.js';
import { HINT } from './wares.js';

const { answers } = store;
const LETTERS = 'ABCDE';
const SMALLEST = 55; // % cỡ chữ nhỏ nhất trên thẻ
const enc = encodeURIComponent;

export const sessionHead = (scope, title, middle, right, exit = homeOf(scope)) => h('div', { class: 'session-head' },
  h('a', { class: 'close', href: exit, 'aria-label': 'Thoát' }, icon('close')), heading(title),
  middle ?? h('span'), h('span', null, right));

/** Màn hình kết thúc hoặc thông báo trên nền xanh. */
export const notice = (scope, title, text, ...rest) => h('div', { class: 'session on-band' }, h('div', { class: 'wrap' },
  sessionHead(scope, title, null, ''),
  h('div', { class: 'finish' }, h('div', { class: 'stack' }, h('h2', null, title), h('p', null, text)), rest)));

/** Một chấm cho mỗi câu. `results`: đúng hay sai của các câu đã làm. */
export const answerStrip = (results, total, current) => h('div', { class: 'answer-strip', 'aria-hidden': 'true' },
  Array.from({ length: total }, (_, i) =>
    h('i', { class: i < results.length ? (results[i] ? 'right' : 'wrong') : i === current && 'now' })));

// Đáp án để trống (bài nghe chưa trả lời) thì chỉ hiện chữ cái, xếp thành một hàng.
// Trả lời xong thì đáp án tiếng Anh không còn là nút bấm, để chạm vào từng từ mà tra nghĩa.
// `how`: xem lookable trong js/view-lookup.js.
export function choiceList(choices, answer, picked, onpick, lang = 'en', how) {
  const answered = picked !== undefined;
  const list = h('div', { class: `choices ${choices.some(Boolean) ? '' : 'letters'}` }, choices.map((text, i) => {
    const right = answered && i === answer;
    const wrong = answered && i === picked && !right;
    return h(answered ? 'div' : 'button', {
      ...(!answered && { type: 'button', onclick: () => onpick(i) }),
      class: `choice ${lang} ${answered ? 'done' : ''} ${right ? 'right' : ''} ${wrong ? 'wrong' : ''} ${i === picked ? 'picked' : ''}`,
    },
    h('span', { class: 'bubble' }, LETTERS[i]), text && h('span', { lang }, text),
    right && h('span', { class: 'verdict' }, 'Đáp án đúng'), wrong && h('span', { class: 'verdict' }, 'Bạn chọn'));
  }));
  return answered && lang === 'en' ? lookable(list, how) : list;
}

/** Tiếng đúng hay sai của câu vừa trả lời, đúng liên tiếp thì tiếng cao dần. `results`: đúng hay sai của các câu đã làm. */
export function markSound(results) {
  if (!results.at(-1)) return sound('wrong');
  return sound('right', { run: results.length - 1 - results.lastIndexOf(false) });
}

/* ---------- Flashcard ---------- */

/** Câu ví dụ có đánh dấu từ đang học, kèm câu dịch. */
export function exampleLines(word) {
  if (!word.example_en && !word.example_vi) return null;
  const found = findWord(word.example_en, word.word);
  return h('span', { class: 'example' },
    h('span', { class: 'en', lang: 'en' }, found ? [found[0], h('mark', null, found[1]), found[2]] : word.example_en),
    h('span', { class: 'muted' }, word.example_vi));
}

/** Thu nhỏ dần nội dung cho đến khi vừa mặt thẻ, vì màn hình thẻ không cuộn. */
function fit(faces) {
  for (const face of faces) {
    for (let size = 100; size >= SMALLEST; size -= 5) {
      face.style.setProperty('--fit', size / 100);
      if (face.scrollHeight <= face.clientHeight) break;
    }
  }
}

/** `only`: 'due', 'new' hoặc 'ahead', xem buildDeck. Không có thì ôn từ đến hạn trước rồi học từ mới. */
export function cardsScreen(scope, only) {
  const words = wordsIn(scope);
  if (!words.length) return missingScreen();
  const queue = deckOf(scope, only);
  const total = queue.length;
  if (!total) {
    return [notice(scope, only === 'new' ? 'Hết từ mới' : 'Đã ôn hết', nextReview(words),
      h('div', { class: 'stack' }, only !== 'new' && moreCards(scope, words), linkButton('Xong', homeOf(scope))))];
  }
  const start = mark();
  studying('words');

  const root = h('div', { class: 'session on-band still' });
  // iPhone vẫn nảy trang khi kéo dọc, kể cả lúc không có gì để cuộn.
  root.addEventListener('touchmove', (e) => {
    if (root.classList.contains('still') && e.cancelable) e.preventDefault();
  }, { passive: false });
  // Lượt đầu đi hết `list`. Các từ quên dồn vào `missed` rồi thành vòng ôn lại, đến khi nhớ hết.
  let state = { list: queue, index: 0, missed: [] };
  const forgotten = new Set();
  const undo = [];
  let busy = false;
  let card; // thẻ đang hiện: { word, flip, drag }

  async function grade(side) {
    if (busy) return;
    busy = true;
    const { word, drag } = card;
    const before = { state, wasForgotten: forgotten.has(word.id), side };
    const good = side > 0;
    let saved;
    try {
      [saved] = await Promise.all([gradeWord(word, good), drag.leave(side)]);
    } catch {
      drag.reset();
      toast('Chưa lưu được tiến độ. Hãy kéo lại.');
      busy = false;
      return;
    }
    undo.push({ ...before, saved });
    if (!good) forgotten.add(word.id);
    const missed = good ? state.missed : [...state.missed, word];
    const index = state.index + 1;
    if (index < state.list.length) state = { ...state, index, missed };
    else state = { list: missed, index: 0, missed: [], again: true };
    busy = false;
    if (state.list.length) show('dealt');
    else finish();
  }

  async function goBack() {
    if (busy) return;
    busy = true;
    const last = undo.at(-1);
    try {
      await undoWord(last.saved);
      undo.pop();
      state = last.state;
      if (!last.wasForgotten) forgotten.delete(last.saved.id);
      show(last.side > 0 ? 'from-right' : 'from-left');
    } catch {
      toast('Chưa hoàn tác được. Hãy thử lại.');
    } finally {
      busy = false;
    }
  }

  function guide() {
    if (state.index) return null;
    if (state.again) return `Ôn lại ${state.list.length} từ vừa quên`;
    return matchMedia('(hover: hover)').matches
      ? 'Bấm vào thẻ để lật. Kéo phải là nhớ, trái là quên, hoặc dùng phím ← →.'
      : 'Chạm để lật. Kéo phải là nhớ, trái là quên.';
  }

  function show(motion = '') {
    const { list, index } = state;
    const word = list[index];
    const left = list.length - index;
    const head = () => h('span', { class: 'head' }, bigWord(word.word), ipa(word));
    const front = h('div', { class: 'card face' }, paper(), frame(), h('div', { class: 'card-body' }, head()),
      h('div', { class: 'face-audio' }, sayButton(word.word, { kind: 'round' })));
    const back = h('div', { class: 'card face back', inert: true }, paper(), frame(),
      h('div', { class: 'card-body' }, head(),
        h('div', { class: 'sense' }, h('span', { class: 'pos' }, posName(word.pos)), h('p', { class: 'meaning' }, word.meaning_vi)),
        exampleLines(word)),
      h('div', { class: 'face-audio' }, sayButton(word.word, { label: 'Nghe từ' }),
        word.example_en && sayButton(word.example_en, { label: 'Nghe câu' }),
        talkOnCards() && talkButton([{ text: word.word, ipa: word.ipa, vi: word.meaning_vi }, { text: word.example_en, short: 'Câu ví dụ', vi: word.example_vi }], { label: 'Nói thử' })));
    const flip = h('div', { class: 'flip' }, front, back);
    const swipe = h('div', {
      class: `swipe ${motion}`, tabindex: '-1', role: 'group', 'aria-label': `Thẻ ${index + 1} trên ${list.length}`,
      onclick: (e) => { if (!e.target.closest('button')) turn(); },
    }, flip, h('span', { class: 'stamp good', 'aria-hidden': 'true' }, 'Nhớ'), h('span', { class: 'stamp bad', 'aria-hidden': 'true' }, 'Quên'));

    root.replaceChildren(h('div', { class: 'wrap' },
      sessionHead(scope, 'Flashcard', meter(index, list.length), `${index + 1}/${list.length}`),
      h('div', { class: 'stage' }, left > 2 && h('span', { class: 'peek' }), left > 1 && h('span', { class: 'peek' }), swipe),
      h('div', { class: 'under-card' },
        h('p', null, guide()),
        undo.length > 0 && h('button', { type: 'button', class: 'quiet', onclick: goBack }, icon('restore'), 'Hoàn tác'),
        speedPicker(word.word),
        // Cho VoiceOver và bàn phím: chỉ hiện ra khi được chọn.
        h('div', { class: 'aids' }, button('Lật thẻ', turn), button('Quên', () => grade(-1)), button('Nhớ', () => grade(1))))));
    card = { word, flip, front, back, drag: swipeable(swipe, grade) };
    new ResizeObserver(() => fit([front, back])).observe(swipe); // chạy ngay lần đầu, trước khi thẻ hiện ra
    swipe.focus({ preventScroll: true });
    newVoice();
    if (autoSpeak()) speak(word.word);
  }

  function turn() {
    const open = card.flip.classList.toggle('open');
    card.front.inert = open;
    card.back.inert = !open;
  }

  const KEYS = { ArrowLeft: () => grade(-1), ArrowRight: () => grade(1), ' ': turn };
  document.addEventListener('keydown', function onkey(e) {
    if (!root.isConnected) return document.removeEventListener('keydown', onkey);
    if (!root.querySelector('.swipe') || !KEYS[e.key] || e.repeat || document.querySelector('dialog[open]') || e.target.closest('select')
      || (e.key === ' ' && e.target.closest('button, a'))) return;
    e.preventDefault();
    KEYS[e.key]();
  });

  function finish() {
    studying(null);
    sound('finish');
    // Đủ mục tiêu từ mới trong ngày thì không mời học thêm.
    const enough = only === 'ahead' || (only === 'new' && (scope === '*' || isRoad(scope)) && !newLeft());
    const more = enough ? 0 : deckOf(scope, only).length;
    root.classList.remove('still');
    root.replaceChildren(...notice(scope, `Xong ${total} từ`,
      more ? 'Vẫn còn từ đang chờ. Học tiếp hoặc nghỉ một lát đều được.' : nextReview(words),
      earnings(earnedSince(start)),
      h('ul', { class: 'tally' },
        h('li', { class: 'good' }, h('b', null, String(total - forgotten.size)), 'Nhớ ngay'),
        h('li', { class: 'bad' }, h('b', null, String(forgotten.size)), 'Phải ôn lại')),
      h('div', { class: 'stack' },
        more > 0 && button('Học tiếp', () => go(`#/cards/${enc(scope)}${only ? `/${only}` : ''}`), 'marker'),
        linkButton('Xong', homeOf(scope))),
      coachNext('due', 'learn', 'streak')).childNodes);
    root.querySelector('h1').focus();
  }

  show();
  return [root];
}

/* ---------- Quiz ---------- */

/** Chỗ trống mà câu Part 6 đang hỏi: "Blank (6)" ứng với "____ (6)" trong đoạn văn. */
function findBlank(q) {
  const number = q.passage && /^\D*\((\d+)\)\W*$/.exec(q.question)?.[1];
  const found = number && new RegExp(`_{2,}\\s*\\(${number}\\)|\\(${number}\\)\\s*_{2,}`).exec(q.passage);
  return found && { number, text: found[0], before: q.passage.slice(0, found.index), after: q.passage.slice(found.index + found[0].length) };
}

/** Câu có đáp án đúng đã điền vào, để xem lại. */
function solvedText(q) {
  const blank = findBlank(q);
  if (!blank) return questionText(q, true);
  return [/[^.!?\n]*$/.exec(blank.before)[0].trimStart(), h('mark', null, q.choices[q.answer_index]), /^[^.!?\n]*[.!?]?/.exec(blank.after)[0]];
}

/** Chữ điền vào từng chỗ trống. Câu có `n` chỗ trống thì đáp án ghi liền nhau, như "rose/ set" hay "was – called". */
function fillsOf(choice, n) {
  if (n === 1) return [choice];
  for (const cut of [/\s*\/\s*|\s+[-–—]\s+/, /\s*[-–—/]\s*/]) {
    const bits = choice.trim().split(cut);
    if (bits.length === n) return bits;
  }
  return null;
}
// Trả lời xong thì điền đáp án đúng vào chỗ trống của câu. Chữ gợi ý trong ngoặc ngay sau chỗ trống, như "____ (go)", thì bỏ đi.
export function questionText(q, answered) {
  const blank = findBlank(q);
  if (blank) return h('span', { class: 'ask-blank', lang: 'vi' }, `Chỗ trống (${blank.number})`);
  const parts = q.question.split(/_{2,}/);
  const fills = answered && parts.length > 1 && fillsOf(q.choices[q.answer_index], parts.length - 1);
  return fills ? parts.flatMap((part, i) => (i ? [h('mark', null, fills[i - 1]), q.format ? part.replace(/^\s*\([^)]*\)/, '') : part] : [part])) : q.question;
}
/** Lời dẫn cho câu của bài ngữ pháp mà không có chỗ trống, như câu đổi sang bị động. */
export const askLine = (q) => q.lesson && q.type !== PHONICS && !/_{2,}/.test(q.question) && h('p', { class: 'ask-line' }, `${q.topic}: chọn đáp án đúng`);

/** Đoạn văn của câu. Bài Part 6 có nhiều chỗ trống đánh số: tô đúng chỗ đang hỏi, trả lời xong thì điền vào. */
export function passageBox(q, answered) {
  const blank = findBlank(q);
  const text = blank ? [blank.before, h('mark', null, answered ? q.choices[q.answer_index] : blank.text), blank.after] : q.passage;
  return h('div', { class: 'passage', lang: 'en', tabindex: '0', role: 'region', 'aria-label': 'Đoạn văn' }, text);
}

function thumbnail(name) {
  const el = h('img', { class: 'picture small', alt: 'Hình của câu hỏi' });
  loadPicture(el, name);
  return el;
}

/** Bẫy riêng của câu, không có thì thôi. */
const trapLine = (note) => note?.trap && h('p', { class: 'trap' }, h('b', null, 'Bẫy: '), note.trap);

/** Lời chữa hiện ngay sau khi trả lời một câu. `extra`: các dòng thêm ngay dưới kết quả. */
export function answerNote(q, right, ...extra) {
  const note = noteOf(q);
  const parts = questionText(q, true);
  const spoken = Array.isArray(parts) && !findBlank(q) && parts.map((part) => part.textContent ?? part).join(' ').replace(/\s+/g, ' ');
  return h('div', { class: `note answer ${right ? 'good' : 'bad'}`, tabindex: '-1' },
    h('b', null, right ? 'Đúng' : `Sai. Đáp án đúng là ${LETTERS[q.answer_index]}`), extra,
    note && h('p', { class: 'small' }, `Dạng câu: ${note.form}`),
    q.explanation_vi && h('p', null, q.explanation_vi),
    trapLine(note),
    !right && lessonButton(q),
    q.type === PHONICS ? replay(q) : spoken && h('div', { class: 'row says' }, sayButton(spoken, { label: 'Nghe câu' })));
}
/** Lời thoại của bài nghe. Câu sau có thể chung đoạn nghe này, nên chỉ hiện khi bấm xem. */
export const scriptBox = (q) => q.passage && h('details', { class: 'script' },
  h('summary', null, 'Xem lời thoại'), lookable(h('div', { class: 'passage', lang: 'en' }, q.passage)));

/** Đề của bài phát âm viết bằng tiếng Việt, đề của các bài khác là tiếng Anh. */
/** Câu gốc của một từ khi lưu vào sổ: câu có chỗ trống thì điền đáp án đúng. */
export const sourceOf = (q) => ({ fill: q.choices[q.answer_index], context: /_{2,}/.test(q.question) ? q.question : undefined });
const look = (q, el) => (q.type === PHONICS ? el : lookable(el, sourceOf(q)));
const textKind = (q) => (q.type === PHONICS ? { lang: 'vi' } : { class: 'en', lang: 'en' });
/** Câu đã điền đáp án đúng, kèm lời giải. */
const solvedLines = (q) => [
  look(q, h('p', textKind(q), solvedText(q))),
  !Array.isArray(questionText(q, true)) && !findBlank(q) && look(q, h('p', null, `${LETTERS[q.answer_index]}. `, h('b', { class: 'en', lang: 'en' }, q.choices[q.answer_index]))),
  h('p', { class: 'muted small' }, q.explanation_vi),
  q.type === PHONICS && replay(q),
  trapLine(noteOf(q))];
const pictureOf = (q) => q.image && store.media.has(q.image) && thumbnail(q.image);

/** Các câu sai kèm đáp án đúng và lời giải, ở cuối trang kết quả. */
export const missedSection = (missed, titled = true) => missed.length > 0 && h('section', null, titled && h('h2', null, 'Xem lại câu sai'),
  h('ul', { class: 'list' }, missed.map((q) => h('li', { class: 'item' }, pictureOf(q), solvedLines(q), lessonButton(q)))));

/** Một câu trong sổ lỗi sai: đề bài, nút mở bài ngữ pháp liên quan, còn đáp án thì gập lại để tự nghĩ trước. */
export function wrongItem(q) {
  const row = answers.get(q.id);
  const spoken = q.type === 'part1' || q.type === 'part2'; // đề thi không in chữ của hai part này
  return h('li', { class: 'item wrong-item' },
    pictureOf(q), askLine(q),
    spoken ? h('p', null, 'Câu nghe, bấm bên dưới để xem lời.') : [
      look(q, h('p', textKind(q), questionText(q, false))),
      look(q, h('ul', { class: 'en picks', lang: 'en' }, q.choices.map((text, i) => h('li', null, `${LETTERS[i]}. ${text}`))))],
    h('p', { class: 'muted small' }, `Đã sai ${row.attempts - row.correct} lần. Đúng ${leftOf(row)} lần liên tiếp nữa là ra khỏi sổ.`),
    q.type === PHONICS && promptSound(q, store.units.get(q.lesson)?.phonics),
    lessonButton(q),
    h('details', { class: 'script' }, h('summary', null, 'Xem đáp án và lời giải'), h('div', { class: 'solved' }, solvedLines(q))));
}

const QUIZ = { all: 'Bài tập', rest: 'Bài tập', next: 'Lộ trình', wrong: 'Săn lỗi sai', daily: 'Săn lỗi sai hôm nay', focus: 'Luyện theo part' };
const EXITS = { daily: '#/errors', focus: '#/' };
const EMPTY = {
  next: ['Việc này đã xong', 'Bạn đã làm hết các câu của việc này. Xem lộ trình để biết việc tiếp theo.'],
  rest: ['Đã làm hết', 'Bài này không còn câu nào chưa làm.'],
  daily: ['Hôm nay đã săn xong', 'Những câu còn lại trong sổ để dành cho ngày mai.'],
};
const MAX_DOTS = 20; // nhiều câu hơn thì thay dãy chấm bằng thanh tiến độ

/** Các câu đầu danh sách, chừng `size` câu, không cắt dở đoạn nghe hay đoạn văn. */
function nextGroups(questions, size) {
  const out = [];
  for (const group of groupsOf(questions)) if (out.length < size) out.push(...group); else break;
  return out;
}
/** Câu hỏi của một lượt: 'daily' là các câu trong sổ lỗi sai của hôm nay, 'focus' là luyện một part, 'next' là các câu chưa làm kế tiếp, còn lại xem pickQuestions. */
function listFor(mode, pool) {
  if (mode === 'daily') return redoToday(pool.filter(usable), answers, today());
  if (mode === 'focus') return focusOn(mixable(pool), answers, QUESTIONS_PER_SESSION, dayKey());
  if (mode === 'next') return nextGroups(pool.filter((q) => !answers.has(q.id)), QUESTIONS_PER_SESSION);
  return pickQuestions(mode ? pool : mixable(pool), answers, mode);
}

/** Câu trong sổ lỗi sai vừa trúng đòn, vừa bị diệt, hay hồi lại. `before`, `now`: số lần đúng còn thiếu, trước và sau khi trả lời.
 * `bug`: vẽ kèm con quái, cho những lượt làm bài không có sân săn quái. `force`: câu này tính bằng mấy lần trúng. */
function huntLine(before, now, right, bug, force = 1) {
  if (!before) return null;
  const text = !right ? `${before < HITS ? 'Quái hồi đủ máu' : 'Quái còn nguyên máu'}, cần đúng ${HITS} lần liên tiếp.` : !now ? 'Đã diệt, câu này ra khỏi sổ lỗi sai.'
    : now < before ? `${force > 1 ? 'Chiêu cuối trúng gấp đôi.' : 'Trúng đòn.'} Đúng ${now} lần liên tiếp nữa là diệt.` : 'Dùng gợi ý nên không tính là trúng đòn.';
  return h('p', { class: 'hunt' }, bug && h('span', { class: 'hunt-bug' }, bossPicture('bug', now ? '' : 'down')), h('span', { class: 'hits', 'aria-hidden': 'true' }, Array.from({ length: HITS }, (_, i) => h('i', { class: i < HITS - now && 'on' }))), text);
}

/**
 * Hỏi lần lượt các câu trong `list`, trả lời xong câu nào thì chữa ngay câu đó.
 * `top(results, index)`: phần giữa và phần phải của đầu trang; `results` là đúng hay sai của các câu đã làm.
 * `over(results)`: đã phân thắng bại thì dừng sớm. `comment(results, late)`: lời thêm dưới lời chữa. `finish(results)`: gọi khi hết câu.
 * `play(q, results)`: cách phát của câu nghe, xem listening. `dress(view, results)`: thêm thắt cho màn hình của một câu, xem js/view-boss.js;
 * `view`: { q, index, answered, dim, expire, again, end }, `dim()` bớt đáp án sai, `expire()` là hết giờ mà chưa chọn, `again()` hỏi lại câu này từ đầu, `end()` sang phần kết quả.
 * `scene(view, results)`: diễn trên sân săn quái, xem js/hunt-arena.js; `view`: { q, index, answered, right, before, now, run, force }.
 * `strength(run)`: câu đúng thứ `run` liên tiếp mà không dùng gợi ý thì tính bằng mấy lần trúng, xem js/hunt-arena.js.
 * Không có `top` thì phần đầu trang do nơi gọi tự lo.
 */
export function askAll(root, { scope, title, list, exit, top, over = () => false, comment, hints = true, play = () => undefined, dress, scene, strength = () => 1, finish }) {
  const picks = []; // chỉ số đáp án đã chọn, theo thứ tự câu
  const results = [];
  const lefts = list.map((q) => leftOf(answers.get(q.id)));
  const hinted = new Set(); // các câu đã dùng gợi ý
  const dimmed = new Map(); // câu → các đáp án sai đã bớt
  const runs = []; // sau từng câu, đang đúng liên tiếp mấy câu; câu đúng nhờ gợi ý thì không cộng, cũng không làm đứt
  const forces = []; // từng câu tính bằng mấy lần trúng
  const gains = []; // điểm kinh nghiệm của từng câu
  const plays = []; // cách phát của từng câu, giữ nguyên khi vẽ lại câu đó

  function show(index) {
    const q = list[index];
    studying(q.type);
    const picked = picks[index];
    const answered = picked !== undefined;
    const right = results[index];
    const last = index === list.length - 1 || over(results);
    // Câu sau chung đoạn văn thì giữ nguyên chỗ đang đọc.
    const readTo = root.querySelector('.passage')?.scrollTop ?? 0;
    if (!answered) plays[index] = play(q, results);
    const hear = listening(q, plays[index]);
    if (!hear) stopListening();
    else if (answered) freeListening();
    const hidden = hear?.prompt && !answered; // chưa trả lời thì chưa cho xem chữ
    const samePassage = !hear && q.passage && (answered || list[index - 1]?.passage === q.passage);
    let busy = false;

    async function pick(i) {
      if (busy) return;
      busy = true;
      const before = xpNow();
      const own = i === q.answer_index && !hinted.has(q);
      const run = i === q.answer_index ? (runs.at(-1) ?? 0) + (own ? 1 : 0) : 0;
      const force = own ? strength(run) : 1;
      try {
        await answerQuestion(q, i === q.answer_index, { force, hinted: hinted.has(q), listened: Boolean(hear), rushed: i < 0 });
        picks.push(i);
        runs.push(run);
        forces.push(force);
        results.push(i === q.answer_index);
        gains.push(xpNow() - before);
        show(index);
        markSound(results);
      } catch {
        toast('Chưa lưu được kết quả. Hãy chọn lại.');
        busy = false;
      }
    }

    // Gợi ý chỉ làm mờ các đáp án ngay tại chỗ, để đoạn nghe và chỗ đang đọc không bị đụng tới.
    const extra = q.choices.length - 2;
    function dim() {
      hinted.add(q);
      if (!dimmed.has(q)) dimmed.set(q, shuffle(q.choices.map((_, i) => i).filter((i) => i !== q.answer_index)).slice(0, extra));
      const options = root.querySelectorAll('.choice');
      for (const i of dimmed.get(q)) { options[i].disabled = true; options[i].classList.add('out'); }
    }
    async function hint() {
      hintButton.disabled = true;
      if (!await purchase(HINT).catch(() => false)) {
        hintButton.disabled = false;
        return toast('Chưa mua được gợi ý. Hãy thử lại.');
      }
      dim();
      hintButton.replaceWith(h('p', { class: 'muted small', role: 'status' }, 'Đã bớt đáp án sai. Câu này không được cộng vàng.'));
    }
    const hintButton = hints && !answered && extra > 0 && h('button', {
      type: 'button', class: 'btn compact price', disabled: !canPay(store.wallet, HINT), onclick: hint,
    }, icon('hint'), `Bớt ${extra} đáp án sai`, amount(HINT.coin, HINT.price));

    const sounds = q.type === PHONICS;
    const choices = choiceList(hidden ? q.choices.map(() => '') : q.choices, q.answer_index, picked, pick, 'en', sourceOf(q));
    const holds = sounds && q.tts_choices && !answered && canSpeak();
    if (holds) holdToHear(choices, q.choices);
    // Đang đánh boss thì phải tự làm, trả lời xong mới tra được từ.
    const looks = !sounds && !hidden && (answered || !dress);
    const canLook = (el) => (looks ? lookable(el, sourceOf(q)) : el);
    if (looks && !answered) holdToLook(choices, sourceOf(q));
    root.replaceChildren(
      ...(top ? [band('slim', sessionHead(scope, title, ...top(results, index), exit))] : []),
      h('div', { class: 'wrap fill quiz' },
        q.image && picture(q.image),
        hear ? hear.player : q.passage && canLook(passageBox(q, answered)),
        askLine(q),
        canLook(h('h2', { class: `question ${sounds ? 'vi' : ''}`, lang: sounds ? 'vi' : 'en', tabindex: '-1' }, hidden ? h('span', { class: 'prompt', lang: 'vi' }, hear.prompt) : questionText(q, answered))),
        looks && lookHint(!answered),
        sounds && !answered && promptSound(q, store.units.get(q.lesson)?.phonics),
        choices,
        holds && h('p', { class: 'muted small hold-hint' }, 'Nhấn giữ một đáp án để nghe.'),
        hintButton,
        hints && !answered && lefts[index] > 0 && lessonButton(q), // câu đang nằm trong sổ lỗi sai thì được xem lại bài trước khi làm
        answered && answerNote(q, right, right && gains[index] > 0 && h('span', { class: 'gain' }, amount('xp', gains[index], '+')), comment?.(results, picked < 0), huntLine(lefts[index], leftOf(answers.get(q.id)), right, !dress && !scene, forces[index])),
        answered && hear && scriptBox(q),
        answered && h('div', { class: 'session-foot' },
          button(last ? 'Xem kết quả' : 'Câu tiếp theo', () => (last ? end() : show(index + 1)), 'primary'))));

    if (samePassage) root.querySelector('.passage').scrollTop = readTo;
    if (!answered && dimmed.has(q)) dim(); // vẽ lại câu thì các đáp án đã bớt vẫn mờ
    dress?.({ q, index, answered, dim, expire: () => pick(-1), again: () => show(index), end }, results);
    scene?.({ q, index, answered, right, before: lefts[index], now: leftOf(answers.get(q.id)), run: runs.at(-1) ?? 0, force: forces[index] }, results);
    if (answered) root.querySelector('.note').focus();
    else {
      root.querySelector('.question').focus({ preventScroll: true });
      if (sounds && q.tts_text && autoSpeak() && canSpeak()) speak(q.tts_text, { clear: true });
      scrollTo(0, 0);
    }
  }

  let ended = false;
  function end() {
    if (ended || !root.isConnected) return;
    ended = true;
    stopListening();
    studying(null);
    finish(results);
  }

  show(0);
}

/** `mode`: 'all', 'rest', 'next', 'wrong', 'daily' hoặc 'focus'. Không có thì là một lượt trộn. */
/** `anyway`: làm luôn, không chờ tải phần nghe. */
export function quizScreen(scope, mode, anyway) {
  const pool = questionsIn(scope);
  if (!pool.length) return missingScreen();
  const title = QUIZ[mode] ?? 'Quiz';
  const inOrder = mode === 'all' || mode === 'rest';
  const exit = EXITS[mode] ?? homeOf(scope, inOrder && 'exercises');
  const again = `#/quiz/${enc(scope)}${inOrder ? '/all' : ['focus', 'next'].includes(mode) ? `/${mode}` : ''}`;
  let list = listFor(mode, pool);
  if (!inOrder && mode !== 'next' && packsFor(list).length > 1) list = listFor(mode, oneDownload(pool));
  if (!list.length) {
    const [headline, text] = EMPTY[mode] ?? ['Hết câu sai', 'Không còn câu sai nào cần làm lại.'];
    return [notice(scope, headline, text,
      h('div', { class: 'stack' }, mode !== 'next' && linkButton(inOrder ? 'Làm lại từ đầu' : 'Làm quiz', again, 'marker'), linkButton(mode === 'next' ? 'Xem màn này' : 'Xong', exit, mode === 'next' ? 'marker' : '')))];
  }
  const lacks = anyway === true ? [] : packsFor(list);
  if (lacks.length) return packGate(lacks, { title, exit, next: () => quizScreen(scope, mode, true), skip: list.every((q) => quality(q) > 0) });

  const root = h('div', { class: 'session' });
  const start = mark();
  const hunted = list.filter((q) => isWrong(answers.get(q.id)));
  const strip = (results, current) => (list.length > MAX_DOTS ? meter(results.length, list.length) : answerStrip(results, list.length, current));

  function finish(results) {
    const missed = list.filter((_, i) => !results[i]);
    root.className = 'session';
    sound('finish', { share: 1 - missed.length / list.length });
    const killed = hunted.filter((q) => !isWrong(answers.get(q.id))).length;
    const left = mode === 'wrong' ? pool.filter((q) => isWrong(answers.get(q.id))).length : 0;
    const onward = mode !== 'daily' && nextSoundButton(scope, missed.length || left ? '' : 'primary'); // xong bài phát âm thì mời sang bài kế
    root.replaceChildren(
      band('', sessionHead(scope, 'Kết quả', null, '', exit),
        h('p', { class: 'score' }, `${list.length - missed.length}/${list.length}`),
        list.length <= MAX_DOTS && strip(results, -1),
        h('p', null, missed.length ? `Câu sai nằm trong sổ lỗi sai đến khi bạn làm đúng ${HITS} lần liên tiếp.` : 'Bạn làm đúng tất cả.', left > 0 && ` Còn ${left} câu trong sổ.`),
        killed > 0 && h('p', { class: 'doubled' }, icon('bug'), `Đã diệt ${killed} câu trong sổ lỗi sai`),
        earnings(earnedSince(start))),
      h('div', { class: 'wrap page' },
        h('div', { class: 'stack' },
          mode === 'daily' ? linkButton('Về sổ lỗi sai', exit, 'primary') : [
            left > 0 ? button('Săn tiếp', () => go(`#/quiz/${enc(scope)}/wrong`), 'primary')
              : missed.length > 0 && button('Làm lại câu sai', () => go(`#/quiz/${enc(scope)}/wrong`), 'primary'),
            onward,
            button(inOrder ? 'Làm lại từ đầu' : mode === 'next' ? 'Làm tiếp' : mode === 'focus' ? 'Luyện tiếp' : 'Làm lượt mới', () => go(again), missed.length || left || onward ? '' : 'primary'),
            linkButton(mode === 'next' ? 'Xem màn này' : 'Xong', exit)]),
        coachNext(...(mode === 'daily' ? ['redo'] : mode === 'wrong' ? ['redo', 'grammar'] : ['weak'])),
        missedSection(missed)));
    scrollTo(0, 0);
    root.querySelector('h1').focus();
  }

  const top = (results, index) => [strip(results, index), `${index + 1}/${list.length}`];
  if (mode === 'wrong' || mode === 'daily') { // làm lại câu sai thì ra sân săn quái
    const hunt = makeHunt((results, index) => sessionHead(scope, title, ...top(results, index), exit));
    const body = h('div', { class: 'fight-body' });
    root.className = 'session fight';
    root.replaceChildren(hunt.el, body);
    askAll(body, { scope, title, list, exit, scene: hunt.scene, strength: hunt.strength, finish });
  } else askAll(root, { scope, title, list, exit, top, finish });
  return [root];
}
